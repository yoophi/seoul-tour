"""Generate OSM elevated carriageways, excluding the hand-shaped Han crossings.

Run after a build, because the decks must meet the terrain that the app draws:
uv run --no-project --with osmium --with shapely python scripts/viaducts.py seoul.osm.pbf
Then build again. Crossings that cannot get clearance go to the review file.
public/drive.json gets the directed main road graph, with the same heights.
src/tunnel-mouths.json gets the places where main roads go underground.
"""
from collections import Counter,defaultdict
import heapq, json, math, re, subprocess, sys
from pathlib import Path
import osmium
from shapely import LineString, STRtree, Point

STEP=6.1      # height of one layer
CLEAR=5       # deck above the road below, including a 1.4 m slab
ENOUGH=3.5    # do not build a deck that gets less than this
GRADE=.08     # steepest approach
MAIN={'motorway','trunk','primary','secondary','tertiary'}
MINOR={'residential':5.2,'living_street':4.1,'unclassified':5,'service':3.5}

# KICT 2026 bridge inventory, sheet 2025_교량. Reviewed by location, structure
# name and length: OSM label -> (width of one axis, facility number, mean span).
# Directions in one registry entry may have separate OSM axes, so the total
# width is already divided between them.
registry={
    '강남터미널고가도로':(15.4,'700828',24.17), '금천고가교':(15.3,'300223',49.18),
    '광명고가차도':(25.0,'114173',45.71), '모래내고가도로':(8.0,'700710',47.15),
    '봉원고가도로':(7.5,'710794',20.4), '수락고가차도':(12.35,'110247',33.33),
    '이문고가차도':(15.4,'701054',24.71), '잠원고가차도':(10.0,'110454',44.21),
    '탄천2고가교':(13.3,'110440',50.56), '현저고가도로':(7.5,'710934',41.33),
    '서호교':(18.0,'110307',38.19), '청담1교':(18.5,'110453',34.62), '청담2교':(17.4,'110473',35.71),
    '녹천교':(31.5,'110227',32.5), '상계교':(27.0,'110229',30.0), '서울교':(27.75,'110352',29.5),
    '오금교':(36.0,'110333',45.0), '월계1교':(19.5,'110232',25.0), '월릉교':(17.5,'110233',25.0),
    '창동교':(36.5,'110231',37.0), '홍남교':(20.0,'110264',16.25), '행주1교':(11.7,'110317',30.0),
    '용비교':(10.85,'110066',55.0), '개봉교':(25.0,'110324',15.0), '면목교':(26.0,'110123',24.0),
    '수색교':(18.3,'110249',32.2), '사천교':(17.0,'110262',18.0), '홍연2교':(25.0,'110268',21.67),
}

river=json.loads(subprocess.check_output(['node','--input-type=module','-e',
 """import {riverSites} from './src/han-crossings.js'
 console.log(JSON.stringify(riverSites.filter(s=>s.lanes).map(s=>{
  const n=Math.ceil(s.line.length/22)
  return [s.deckWidth/2,...Array.from({length:n+1},(_,j)=>{const t=s.line.length*j/n,[x,z]=s.line.at(t);return [x,z,s.altitude(t)]})]
 })))"""]))
reach=[r.pop(0) for r in river]  # beyond the slab a carriageway needs its own deck
axes=[LineString([p[:2] for p in r]) for r in river]
axis_tree=STRtree(axes)
def altitude(p):
    """Height of the river deck that carries p, or None."""
    best=None
    for i in axis_tree.query(Point(p).buffer(36)):
        d=axes[i].distance(Point(p))
        if d<=reach[i]+8 and (best is None or d<best[0]):best=(d,i)
    if not best:return None
    t=axes[best[1]].project(Point(p))/axes[best[1]].length*(len(river[best[1]])-1)
    r=river[best[1]];k=min(int(t),len(r)-2)
    return r[k][2]+(r[k+1][2]-r[k][2])*(t-k)
def covered(line,extra=0):  # same heading limit as deckAt in src/elevated.js
    p=line.interpolate(.5,normalized=True)
    for i in axis_tree.query(p.buffer(36)):
        axis=axes[i]
        if axis.distance(p)>reach[i]+extra:continue
        t=axis.project(p)
        a,b=axis.interpolate(max(0,t-6)),axis.interpolate(t+6)
        c,d=line.coords[0],line.coords[-1]
        if abs((d[0]-c[0])*(b.x-a.x)+(d[1]-c[1])*(b.y-a.y))>.92*math.dist(c,d)*a.distance(b):return True
    return False

def xy(p):
    return round((p.lon-126.9035)*88360,1),round((37.5552-p.lat)*111000,1)
def number(value,default):
    match=re.fullmatch(r'(\d+(?:\.\d+)?)\s*m?',value or '')
    return float(match[1]) if match else default

# Terrain samples from the same 15.625 m mesh as the renderer.
maps={}
def height(p):
    x,z=p
    i,j=math.floor((x+1000)/2000),math.floor((z+1000)/2000)
    f=(i,j)
    if f not in maps:
        if abs(i)<=1 and abs(j)<=1:
            key=[['nw','n','ne'],['w','c','e'],['sw','s','se']][j+1][i+1]
        else:key=f'x{i}z{j}'
        maps[f]=json.load(open('dist/map.json' if key=='c' else f'dist/tiles/{key}.json'))['terrain']
    g=maps[f]
    u,v=((x-2000*i+1000)*.064,(z-2000*j+1000)*.064)
    a,b=int(u),int(v)
    def row(k):return g[k][a]+(g[k][a+1]-g[k][a])*(u-a)
    return row(b)+(row(b+1)-row(b))*(v-b)

class Way:
    def __init__(self,w):
        t=w.tags
        self.id,self.kind=w.id,t['highway'].removesuffix('_link')
        self.link=t['highway'].endswith('_link')
        self.main=self.kind in MAIN
        self.nodes=[n.ref for n in w.nodes]
        self.pts=[xy(n.location) for n in w.nodes]
        self.line=LineString(self.pts)
        self.bridge=t.get('bridge','no') in ('yes','viaduct')
        self.viaduct=t.get('bridge')=='viaduct'
        layer=int(number(t.get('layer','').lstrip('-'),0))*(-1 if t.get('layer','').startswith('-') else 1)
        self.order=layer or int(self.bridge)
        self.layer=max(1,min(4,layer))
        self.name=t.get('bridge:name') or t.get('name','')
        one=t.get('oneway') in ('yes','1','-1') or self.kind=='motorway'
        self.one=one or t.get('junction')=='roundabout'
        self.reverse=t.get('oneway')=='-1'
        self.open=t.get('access') not in ('no','private')
        self.tunnel=t.get('tunnel','no')!='no'
        self.bored=t.get('tunnel')=='yes'
        self.lanes=int(number(t.get('lanes'),1 if self.link else 2 if one else 4 if self.main else 1))
        self.width=number(t.get('width'),0) if self.main else MINOR[self.kind]
        self.deck=False

ways,tunnels,held=[],[],set()
source=osmium.FileProcessor(sys.argv[1]).with_locations().with_filter(osmium.filter.KeyFilter('highway'))
for w in source:
    if w.is_node():
        # Pedestrians and signals meet the road at grade here.
        if w.tags['highway'] in ('traffic_signals','crossing'):held.add(w.id)
        continue
    if not w.is_way() or len(w.nodes)<2:continue
    kind=w.tags['highway'].removesuffix('_link')
    if kind not in MAIN and kind not in MINOR or w.tags.get('area')=='yes':continue
    if not all(p.location.valid() for p in w.nodes):continue
    way=Way(w)
    if way.line.length>0 and all(-13000<=x<25000 and -17000<=z<15000 for x,z in way.pts):(tunnels if way.tunnel else ways).append(way)
at_node=defaultdict(list)
for way in ways:
    for i,n in enumerate(way.nodes):at_node[n].append((way,i))
ends=lambda way,i:i in (0,len(way.nodes)-1)

for way in ways:
    if not way.bridge or not way.main or '서소문고가' in way.name:continue
    length=way.line.simplify(.85).length
    way.deck=length>=12 and (length>=60 or '고가' in way.name or way.viaduct or way.link)
# A short bridge between two decks continues them.
grew=True
while grew:
    grew=False
    for way in ways:
        if way.deck or not way.bridge or not way.main or '서소문고가' in way.name:continue
        if any(o.deck for n in (way.nodes[0],way.nodes[-1]) for o,i in at_node[n] if o is not way and ends(o,i)):
            way.deck=grew=True

# Every road becomes a chain of samples at most 12 m apart. H is the drawn height.
P,H,graph={},{},defaultdict(list)
fresh=0
for way in ways:
    chain=[way.nodes[0]];P.setdefault(way.nodes[0],way.pts[0])
    along=[0.]
    for (a,b),(m,n) in zip(zip(way.pts,way.pts[1:]),zip(way.nodes,way.nodes[1:])):
        d=math.dist(a,b);k=max(1,math.ceil(d/12))
        for j in range(1,k+1):
            if j==k:i=n;P.setdefault(n,b)
            else:
                fresh-=1;i=fresh;P[i]=(a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k)
            if i==chain[-1]:continue
            if way.kind!='service':
                graph[chain[-1]].append((i,d/k));graph[i].append((chain[-1],d/k))
            chain.append(i);along.append(along[-1]+d/k)
    way.chain,way.along=chain,along
for i,p in P.items():H[i]=height(p)
G=dict(H)

def level(way,t):
    """Height of the way t metres from its start."""
    lo,hi=0,len(way.along)-1
    if hi==0:return H[way.chain[0]]
    while hi-lo>1:
        mid=(lo+hi)//2
        if way.along[mid]<=t:lo=mid
        else:hi=mid
    a,b=way.along[lo],way.along[hi]
    f=min(1,max(0,(t-a)/(b-a or 1)))
    return H[way.chain[lo]]*(1-f)+H[way.chain[hi]]*f

# Split each deck where a river model already draws it.
decks=[w for w in ways if w.deck]
for way in decks:
    way.parts=[]
    line=way.line.simplify(.85)
    line=line.segmentize(8)
    for a,b in zip(line.coords,list(line.coords)[1:]):
        if math.dist(a,b)<.4 or covered(LineString([a,b])):continue
        if not way.parts or way.parts[-1][-1]!=a:way.parts.append([a])
        way.parts[-1].append(b)
    way.parts=[p for p in way.parts if LineString(p).length>=8]
    way.stops={q for p in way.parts for q in (p[0],p[-1])}
# Two bridge axes that meet the river deck share its altitude.
on_river={n for way in decks for n,p in zip(way.nodes,way.pts) if altitude(p) is not None
          and any(covered(LineString([a,b])) for a,b in zip(way.pts,way.pts[1:]) if p in (a,b) and a!=b)}
def top(way,p):
    if p not in (way.pts[0],way.pts[-1]):return altitude(p) or G_at(p)
    n=way.nodes[0 if p==way.pts[0] else -1]
    if n in on_river:return altitude(p)
    others=[(o,i) for o,i in at_node[n] if o.deck and o is not way and (not ends(o,i) or p in o.stops)]
    through=[H[n] for o,i in others if not ends(o,i)]
    if through:return max(through)
    if others:return G[n]+STEP*max([way.layer]+[o.layer for o,_ in others])
    return G[n]+.25
G_at=lambda p:height(p)+.25
# Samples on a river slab have its height, so a slip road does not sag beside it.
slab={}
# Last come the roads that cross an island between two slabs.
for way in decks+[w for w in ways if w.main and not w.deck]:
    if not way.deck and not (way.nodes[0] in slab and way.nodes[-1] in slab):continue
    for i,t in zip(way.chain,way.along):
        a,b=way.line.interpolate(max(0,t-4)),way.line.interpolate(t+4)
        y=altitude(P[i])
        if y is not None and a.distance(b)>.5 and covered(LineString([a,b]),3):slab[i]=y
H.update(slab)
# Ramps depend on the deck they join, so settle the chain in a few passes.
for _ in range(5):
    for way in decks:
        for part in way.parts:
            a,b=way.line.project(Point(part[0])),way.line.project(Point(part[-1]))
            ya,yb,length=top(way,part[0]),top(way,part[-1]),b-a
            if length<=0:continue
            inside=[k for k,t in enumerate(way.along) if a-.5<=t<=b+.5]
            for k in inside:
                i,t=way.chain[k],min(length,max(0,way.along[k]-a))
                near=[G[way.chain[j]] for j in inside if abs(way.along[j]-way.along[k])<=40]
                y=ya+(yb-ya)*t/length
                full=max(sum(near)/len(near)+way.layer*STEP,y)
                if i in slab:continue
                y=max(G[i]+.18,y+(full-y)*min(1,t/95,(length-t)/95))
                # A joint belongs to the deck that passes through it.
                if not (i>0 and k in (0,len(way.chain)-1) and any(o.deck and o is not way and not ends(o,j) for o,j in at_node[i])):
                    H[i]=y

# Junctions with ordinary streets stay on the ground, unless a deck passes.
elevated={i for way in decks for i in way.chain}
expressway=lambda w:w.kind in ('motorway','trunk')
def fixed(n):
    here=at_node[n]
    if n in elevated or any(expressway(w) for w,_ in here):return False
    if n in held:return True
    roads=[(w,i) for w,i in here if w.kind!='service' and not w.link]
    return len(roads)>2 or any(not ends(w,i) for w,i in roads) and len(roads)>1
def spread(seeds,sign,limit=140):
    """Best value at each sample when it may change by GRADE per metre."""
    best={};queue=[(sign*v,0,i) for i,v in seeds.items()];heapq.heapify(queue)
    while queue:
        v,d,i=heapq.heappop(queue)
        if i in best:continue
        best[i]=sign*v
        for j,s in graph[i]:
            if j not in best and d+s<=limit:heapq.heappush(queue,(v+GRADE*s,d+s,j))
    return best
ceiling=spread({n:H[n] for n in at_node if n in graph and (fixed(n))},1)

lines=[w.line for w in ways]
tree=STRtree(lines)
first,second=tree.query(lines,predicate='crosses')
crossings=[]
for i,j in zip(first,second):
    a,b=ways[i],ways[j]
    if i>=j or not (a.bridge or b.bridge) or a.order==b.order:continue
    over,under=(a,b) if a.order>b.order else (b,a)
    if not over.bridge:continue
    shared=[over.pts[over.nodes.index(n)] for n in set(over.nodes)&set(under.nodes)]
    where=lines[i].intersection(lines[j])
    for q in getattr(where,'geoms',[where]):
        if q.geom_type!='Point' or any(math.dist((q.x,q.y),p)<.6 for p in shared):continue
        near=[altitude((q.x,q.y)) is not None and covered(LineString([w.line.interpolate(max(0,w.line.project(q)-4)),w.line.interpolate(w.line.project(q)+4)])) for w in (over,under)]
        if not any(near):crossings.append((over,under,over.line.project(q),under.line.project(q),(round(q.x,1),round(q.y,1))))
crossings.sort(key=lambda c:c[0].order)
gap=lambda c:level(c[0],c[2])-level(c[1],c[3])
before=sum(gap(c)<ENOUGH-.5 for c in crossings)
for _ in range(4):
    seeds={}
    for c in crossings:
        over,under,t,u,_p=c
        if over.kind=='service' or gap(c)>=CLEAR-.05:continue
        k=max(1,next((k for k,d in enumerate(over.along) if d>=t),len(over.along)-1))
        pair=(over.chain[k-1],over.chain[k])
        floor=level(under,u)
        room=min(ceiling.get(i,math.inf) for i in pair)
        want=min(floor+CLEAR,room)
        if want-floor<ENOUGH and not over.deck:continue
        for i in pair:seeds[i]=max(seeds.get(i,-math.inf),want)
    if not seeds:break
    for i,v in spread(seeds,-1).items():
        H[i]=max(H[i],min(v,ceiling.get(i,math.inf)))

out=[];counts=Counter()
def emit(way,part,approach=False):
    width,code,span=way.width,'',0
    if way.name in registry and way.main:width,code,span=registry[way.name]
    pts=[]
    for p in LineString(part).simplify(.1).segmentize(min(24 if approach else 38,span or 38)).coords:
        t=way.line.project(Point(p))
        pts.append([round(p[0],1),round(max(height(p)+.18,level(way,t)),1),round(p[1],1)])
    row=[way.name,width,way.lanes,way.layer,pts]
    if code and not approach:row.extend([code,span])
    elif approach:row.extend(['',0,1])
    out.append(row)
    counts['approach' if approach else 'BTI' if code else 'OSM' if width else 'estimated']+=1
for way in ways:
    if way.deck:
        for part in way.parts:emit(way,part)
        continue
    if way.kind=='service':continue
    raised=[H[i]-G[i]>.3 for i in way.chain]
    if way.bridge and any(raised):
        emit(way,way.line.simplify(.85).coords);continue
    k=0
    while k<len(raised):
        if not raised[k]:k+=1;continue
        j=k
        while j+1<len(raised) and raised[j+1]:j+=1
        a,b=max(0,k-1),min(len(raised)-1,j+1)
        line=LineString([P[i] for i in way.chain[a:b+1]]) if b>a else None
        if line and line.length>=8:emit(way,line.simplify(.85).coords,not way.bridge)
        k=b+1

left=[c for c in crossings if gap(c)<ENOUGH-.5]
print(counts,len(out),'crossings',len(crossings),'too low before',before,'after',len(left))
Path('src/elevated-data.json').write_text('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in out)+'\n]\n')
Path('scripts/crossing-review.json').write_text('[\n'+',\n'.join(json.dumps([*c[4],round(gap(c),1),c[0].id,c[1].id,c[0].kind,c[0].name,c[1].name],ensure_ascii=False,separators=(',',':')) for c in left)+'\n]\n')

# The drive mode routes on this graph. Roads are cut where they share a node.
# Row: from, to, width, 1 one-way + 2 tunnel, then x, z, y in decimetres.
# x and z are steps from the previous point. y is 0 where the road is on the ground.
drive=[w for w in ways+tunnels if w.main and w.open]
uses=Counter(n for w in drive for n in dict.fromkeys(w.nodes))
def surface(way,t,p):
    if way.tunnel:return 0
    y=level(way,t)
    return round(y*10) if y-height(p)>.3 else 0
pieces=[]
for way in drive:
    along=[0.]
    for a,b in zip(way.pts,way.pts[1:]):along.append(along[-1]+math.dist(a,b))
    i=0
    for j in range(1,len(way.nodes)):
        if j<len(way.nodes)-1 and uses[way.nodes[j]]<2:continue
        line=LineString(way.pts[i:j+1])
        if line.length>0:
            points=[(*p,surface(way,along[i]+line.project(Point(p)),p)) for p in line.simplify(.5).segmentize(20).coords]
            keep=[k for k in range(len(points)) if k in (0,len(points)-1) or any(points[m][2] for m in (k-1,k,k+1))]
            corners=set(line.simplify(.5).coords)
            keep=[k for k in range(len(points)) if k in keep or points[k][:2] in corners]
            row=[points[k] for k in keep]
            a,b=way.nodes[i],way.nodes[j]
            if way.reverse:a,b,row=b,a,row[::-1]
            pieces.append((a,b,way.width or round(way.lanes*3.25+1.4,1),way.one+2*way.tunnel,row))
        i=j
def reach_from(start,forward):
    links=defaultdict(list)
    for a,b,_,flags,_p in pieces:
        if forward or not flags&1:links[a].append(b)
        if not forward or not flags&1:links[b].append(a)
    seen={start};queue=[start]
    for n in queue:
        for m in links[n]:
            if m not in seen:seen.add(m);queue.append(m)
    return seen
start=next(w.nodes[0] for w in drive if w.name=='강남대로')
main=reach_from(start,True)&reach_from(start,False)
number_of={};rows=[]
for a,b,width,flags,row in pieces:
    if a not in main or b not in main:continue
    flat=[number_of.setdefault(n,len(number_of)) for n in (a,b)]+[width,flags]
    x=z=0
    for u,v,y in row:
        u,v=round(u*10),round(v*10)
        flat+=[u-x,v-z,y];x,z=u,v
    rows.append(flat)
print('drive roads',len(rows),'of',len(pieces),'junctions',len(number_of))
Path('public/drive.json').write_text('[\n'+',\n'.join(json.dumps(r,separators=(',',':')) for r in rows)+'\n]\n')

# A mouth joins one main road tunnel to a road at ground level.
bored=[w for w in tunnels if w.main and w.bored and w.line.length>=15]
met=Counter(n for w in bored for n in (w.nodes[0],w.nodes[-1]))
above={n for w in ways if w.main for n in (w.nodes[0],w.nodes[-1]) if level(w,w.line.project(Point(w.pts[0 if n==w.nodes[0] else -1])))-height(w.pts[0 if n==w.nodes[0] else -1])<1}
mouths=[]
for w in bored:
    for n,p,q in ((w.nodes[0],w.pts[0],w.line.interpolate(10)),(w.nodes[-1],w.pts[-1],w.line.interpolate(w.line.length-10))):
        if met[n]!=1 or n not in above:continue
        d=math.dist(p,(q.x,q.y))
        mouths.append([round(p[0],1),round(p[1],1),round((q.x-p[0])/d,3),round((q.y-p[1])/d,3),w.width or round(w.lanes*3.25+1.4,1)])
print('tunnel mouths',len(mouths))
Path('src/tunnel-mouths.json').write_text('[\n'+',\n'.join(json.dumps(m,separators=(',',':')) for m in mouths)+'\n]\n')
