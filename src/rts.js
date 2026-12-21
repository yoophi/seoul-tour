import {avoidBuildings,obstacles,outside} from './walk-detour.js'

// RTS-style selection and move orders. Pure: screen points and world metres only.
// Yaw follows three.js rotation.y with forward along +Z, as for the Kenney figures.
// shortcut: a car is one 2.3 m circle, not its 4.5 × 1.8 m box; use a capsule if people must pass close beside cars.
export const kinds={
 person:{radius:.45,speed:1.5,spacing:1.6,ring:.62,mass:1,reach:1.2},
 car:{radius:2.3,speed:9,spacing:6.5,ring:2.7,turn:2.4,mass:12,reach:1}
}

// Nearest unit under the cursor. r is the unit's own on-screen radius.
export function pick(points,x,y,reach=12){
 let best=-1,score=Infinity
 points.forEach((p,i)=>{
  if(!p)return
  const d=Math.hypot(p.x-x,p.y-y)
  if(d<=Math.max(reach,p.r)&&d<score){best=i;score=d}
 })
 return best
}

export function inBox(points,a,b){
 const x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),y0=Math.min(a.y,b.y),y1=Math.max(a.y,b.y)
 const hits=[]
 points.forEach((p,i)=>{if(p&&p.x>=x0&&p.x<=x1&&p.y>=y0&&p.y<=y1)hits.push(i)})
 return hits
}

// Rows across the direction of travel. Cars take the front rows: they arrive first,
// so later walkers never have to squeeze between parked cars. Units keep
// their left-to-right and front-to-back order so paths cross as little as possible.
export function formation(units,target){
 const goals=new Map()
 if(!units.length)return goals
 const cx=units.reduce((s,u)=>s+u.x,0)/units.length,cz=units.reduce((s,u)=>s+u.z,0)/units.length
 let fx=target.x-cx,fz=target.z-cz
 const len=Math.hypot(fx,fz)
 if(len<1e-6){fx=0;fz=1}else{fx/=len;fz/=len}
 const sx=-fz,sz=fx
 let back=0
 for(const kind of ['car','person']){
  const group=units.filter(u=>u.kind===kind)
  if(!group.length)continue
  const {spacing}=kinds[kind]
  const cols=Math.ceil(Math.sqrt(group.length*(kind==='person'?2:1))),rows=Math.ceil(group.length/cols)
  group.sort((a,b)=>(a.x*sx+a.z*sz)-(b.x*sx+b.z*sz))
  for(let c=0;c<cols;c++){
   const column=group.slice(c*rows,(c+1)*rows).sort((a,b)=>(b.x*fx+b.z*fz)-(a.x*fx+a.z*fz))
   const used=Math.ceil(group.length/rows)
   column.forEach((u,r)=>{
    const side=(c-(used-1)/2)*spacing,depth=back+r*spacing
    goals.set(u,{x:target.x+sx*side-fx*depth,z:target.z+sz*side-fz*depth})
   })
  }
  // Clear the larger radius of the next kind too.
  back+=(rows-1)*spacing+kinds.car.radius+kinds.person.radius+1
 }
 return goals
}

const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))

// A unit's own speed overrides its kind's default.
export const speedOf=u=>u.speed??kinds[u.kind].speed

// Advance one unit towards its goal. People turn on the spot; cars steer with a
// limited turn rate and slow down to turn tightly near the goal.
export function step(u,dt){
 if(!u.goal)return 0
 const k=kinds[u.kind],dx=u.goal.x-u.x,dz=u.goal.z-u.z,d=Math.hypot(dx,dz)
 const want=Math.atan2(dx,dz)
 let moved
 if(u.kind==='car'){
  const diff=wrap(want-u.yaw)
  u.yaw=wrap(u.yaw+Math.sign(diff)*Math.min(Math.abs(diff),k.turn*dt))
  // Pivot on the spot for sharp corners; creeping forward would clip the wall the path hugs.
  const v=Math.abs(diff)>1.2?0:speedOf(u)*Math.min(1,d/10+.25)*Math.cos(diff)
  moved=Math.min(d,v*dt)
  if(d<=moved+.05){u.x=u.goal.x;u.z=u.goal.z;u.goal=null;return moved}
  u.x+=Math.sin(u.yaw)*moved;u.z+=Math.cos(u.yaw)*moved
 }else{
  moved=Math.min(d,speedOf(u)*dt)
  if(d>1e-6)u.yaw=want
  u.x+=dx/(d||1)*moved;u.z+=dz/(d||1)*moved
  if(d-moved<.02)u.goal=null
 }
 u.stride=(u.stride||0)+moved
 return moved
}

// Push overlapping pairs apart, the lighter unit moving further. Idle units are
// shoved aside like in an RTS. O(n²) is fine for a few dozen units.
export function separate(units,passes=2){
 for(let k=0;k<passes;k++)for(let i=0;i<units.length;i++)for(let j=i+1;j<units.length;j++){
  const a=units[i],b=units[j],ka=kinds[a.kind],kb=kinds[b.kind]
  let dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)
  const overlap=ka.radius+kb.radius-d
  if(overlap<=0)continue
  if(d<1e-6){dx=Math.cos(i+j);dz=Math.sin(i+j);d=1}
  const share=kb.mass/(ka.mass+kb.mass)
  a.crowded=b.crowded=true
  a.x-=dx/d*overlap*share;a.z-=dz/d*overlap*share
  b.x+=dx/d*overlap*(1-share);b.z+=dz/d*overlap*(1-share)
 }
}

// One simulation tick. Units walk their waypoint list. free(kind,[x,z]) says whether
// a unit of that kind may stand there; a step or shove into a wall or the river is undone.
// A unit that makes no headway gives up its order (1.5 s against terrain, 8 s in
// a crowd), so two groups sent to the same spot settle instead of jostling forever.
export function advance(units,dt,free=()=>true){
 const before=new Map(),prior=units.map(u=>[u.x,u.z])
 for(const u of units)if(u.goal){
  before.set(u,[u.goal,Math.hypot(u.goal.x-u.x,u.goal.z-u.z)])
  step(u,dt)
  if(!free(u.kind,[u.x,u.z])){const i=units.indexOf(u);u.x=prior[i][0];u.z=prior[i][1]}
  // In a crowd, pass a corner once near it: everyone aiming at one exact point
  // deadlocks. Alone, turn at the corner itself so the shortcut cannot clip a wall.
  if(u.path?.length&&(!u.goal||u.crowded&&Math.hypot(u.goal.x-u.x,u.goal.z-u.z)<kinds[u.kind].reach))u.goal=u.path.shift()
 }
 // Undo only the shove when it lands in a wall, keeping each unit's own step.
 const walked=units.map(u=>{u.crowded=false;return [u.x,u.z]})
 separate(units)
 units.forEach((u,i)=>{if(!free(u.kind,[u.x,u.z])){u.x=walked[i][0];u.z=walked[i][1]}})
 for(const [u,[goal,d]] of before){
  if(!u.goal||u.goal!==goal){u.stuck=0;continue}
  const gain=d-Math.hypot(u.goal.x-u.x,u.goal.z-u.z)
  const pivoting=u.kind==='car'&&Math.abs(wrap(Math.atan2(goal.x-u.x,goal.z-u.z)-u.yaw))>.3
  u.stuck=pivoting||gain>speedOf(u)*dt*.1?0:(u.stuck||0)+dt
  // Queueing behind other units is patient; a wall gives up quickly.
  if(u.stuck>(u.crowded?8:1.5)){u.goal=null;u.path=null;u.stuck=0}
 }
 return before.size>0
}

// Where a unit of this radius may stand or travel: outside building footprints
// and at least its own radius inland from the shore. depth(x,z) is metres into water.
// shortcut: bridges are not in the water field, so units cannot cross the river; add deck polygons as passages to allow it.
// Plan with extra room so a unit that drifts off a waypoint still clears the wall the path hugs.
export const slack=.6
export function passage(polygons,depth,radius){
 const walls=obstacles(polygons,radius)
 return (a,b=a)=>{
  if(!walls(a,b))return false
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2)
  for(let i=0;i<=n;i++){
   const t=n?i/n:0
   if(depth(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)>-radius)return false
  }
  return true
 }
}

// Carriageways from the rendered road rows: [points, width, kind] in world metres.
const drivable=new Set(['motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary','secondary_link',
 'tertiary','tertiary_link','unclassified','residential','living_street','service'])
export function roadIndex(rows,bin=24){
 const grid=new Map(),key=(i,j)=>i*65536+j
 for(const [points,width,kind] of rows){
  if(!drivable.has(kind))continue
  const half=width/2
  for(let k=1;k<points.length;k++){
   const a=points[k-1],b=points[k],segment={a,b,half}
   for(let i=Math.floor((Math.min(a[0],b[0])-half)/bin);i<=Math.floor((Math.max(a[0],b[0])+half)/bin);i++)
    for(let j=Math.floor((Math.min(a[1],b[1])-half)/bin);j<=Math.floor((Math.max(a[1],b[1])+half)/bin);j++){
     const k2=key(i,j)
     if(!grid.has(k2))grid.set(k2,[])
     grid.get(k2).push(segment)
    }
  }
 }
 return (x,z)=>(grid.get(key(Math.floor(x/bin),Math.floor(z/bin)))||[]).some(({a,b,half})=>{
  const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)))
  return Math.hypot(x-a[0]-t*u,z-a[1]-t*v)<=half
 })
}

// Weighted grid A*: a metre off the road costs offRoad metres, so cars keep to
// carriageways unless the detour is long, and still reach goals off the road.
// clear must already hold the car's radius. Returns [from, ...turns, to] or nothing.
export function roadRoute(from,to,clear,onRoad,{cell=4,offRoad=4,margin=200,limit=150000}={}){
 const x0=Math.min(from[0],to[0])-margin,x1=Math.max(from[0],to[0])+margin
 const z0=Math.min(from[1],to[1])-margin,z1=Math.max(from[1],to[1])+margin
 const at=(i,j)=>[from[0]+i*cell,from[1]+j*cell]
 const rate=p=>onRoad(...p)?1:offRoad
 const open=new Map(),best=new Map(),heap=[]
 const free=(i,j)=>{const k=i*100000+j;if(!open.has(k))open.set(k,clear(at(i,j)));return open.get(k)}
 function push(node){
  let i=heap.length
  while(i&&heap[(i-1)>>1].rank>node.rank){heap[i]=heap[(i-1)>>1];i=(i-1)>>1}
  heap[i]=node
 }
 function pop(){
  const first=heap[0],last=heap.pop()
  if(heap.length){
   let i=0
   while(2*i+1<heap.length){
    let c=2*i+1
    if(heap[c+1]?.rank<heap[c].rank)c++
    if(heap[c].rank>=last.rank)break
    heap[i]=heap[c];i=c
   }
   heap[i]=last
  }
  return first
 }
 push({i:0,j:0,p:from,cost:0,rank:0,prev:null})
 best.set(0,0)
 while(heap.length&&best.size<limit){
  const node=pop()
  if(node.cost>best.get(node.i*100000+node.j))continue
  if(Math.hypot(node.p[0]-to[0],node.p[1]-to[1])<cell*1.5&&clear(node.p,to)){
   const nodes=[to]
   for(let v=node;v;v=v.prev)nodes.push(v.p)
   nodes.reverse()
   // Pull the string only where the shortcut is clear and no dearer.
   const cumulative=[0]
   for(let k=1;k<nodes.length;k++)cumulative.push(cumulative[k-1]+Math.hypot(nodes[k][0]-nodes[k-1][0],nodes[k][1]-nodes[k-1][1])*rate([(nodes[k][0]+nodes[k-1][0])/2,(nodes[k][1]+nodes[k-1][1])/2]))
   const along=(a,b)=>{
    const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2))
    let c=0
    for(let k=0;k<n;k++){const t=(k+.5)/n;c+=rate([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}
    return c*Math.hypot(b[0]-a[0],b[1]-a[1])/n
   }
   const path=[from]
   for(let a=0;a<nodes.length-1;){
    let b=a+1
    while(b+1<nodes.length&&clear(nodes[a],nodes[b+1])&&along(nodes[a],nodes[b+1])<=(cumulative[b+1]-cumulative[a])*1.02+.01)b++
    path.push(nodes[b]);a=b
   }
   return path
  }
  for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){
   if(!di&&!dj)continue
   const i=node.i+di,j=node.j+dj,p=at(i,j),k=i*100000+j
   if(p[0]<x0||p[0]>x1||p[1]<z0||p[1]>z1||!free(i,j))continue
   const mid=[(node.p[0]+p[0])/2,(node.p[1]+p[1])/2]
   if(!clear(mid))continue
   const cost=node.cost+cell*(di&&dj?Math.SQRT2:1)*rate(mid)
   if(cost>=(best.get(k)??Infinity))continue
   best.set(k,cost)
   push({i,j,p,cost,prev:node,rank:cost+Math.hypot(p[0]-to[0],p[1]-to[1])})
  }
 }
}

// Route one unit to its slot. clear must be built with the unit's radius plus
// slack. A blocked slot moves to the nearest open ground; when the goal itself is
// out of reach (mid-river, a sealed yard), walk back along the line towards the
// unit and go as far as possible. Cars prefer roads when onRoad is given.
// False only when the unit cannot move at all.
export function order(u,goal,clear,onRoad){
 const radius=kinds[u.kind].radius+slack,from=[u.x,u.z]
 const length=Math.hypot(goal.x-u.x,goal.z-u.z)
 const search=target=>{
  const to=outside(target,clear,radius)
  if(!to)return
  if(u.kind==='car'&&onRoad){
   const road=roadRoute(from,to,clear,onRoad)
   if(road)return road
  }
  return avoidBuildings([from,to],clear,radius)?.path
 }
 let found=search([goal.x,goal.z])
 // Point tests are cheap; only spend a detour search on open ground, three at most.
 for(let back=2,tries=3;!found&&tries&&back<length;back+=2){
  const t=1-back/length,p=[u.x+(goal.x-u.x)*t,u.z+(goal.z-u.z)*t]
  if(clear(p)){found=search(p);tries--;back+=10}
 }
 if(!found){u.goal=null;u.path=null;return false}
 const points=found.map(([x,z])=>({x,z}))
 if(Math.hypot(points[0].x-u.x,points[0].z-u.z)<.1)points.shift()
 u.goal=points.shift()??null;u.path=points;u.stuck=0
 return true
}
