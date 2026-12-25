import {drivePath,drivingLine,driveProfile,roadCost} from './drive-route.js'
import {obstacles} from './walk-detour.js'

// public/drive.json, made by scripts/viaducts.py: from, to, width, flags and
// x, z, y steps in decimetres. Junctions are shared OSM nodes, never crossings.
export function readRoads(rows){
 const roads=new Map()
 rows.forEach(([from,to,width,flags,...steps],id)=>{
  const points=[]
  let x=0,z=0
  for(let i=0;i<steps.length;i+=3){
   x+=steps[i];z+=steps[i+1]
   points.push([x/10,z/10,steps[i+2]/10])
  }
  roads.set(id,{id,from,to,width,one:!!(flags&1),tunnel:!!(flags&2),points})
 })
 return roads
}
const distance=([x,z],[u,v])=>Math.hypot(x-u,z-v)
function connect(a,b,road,points){
 let metres=0
 for(let i=1;i<points.length;i++)metres+=distance(points[i-1],points[i])
 if(!metres)return
 const {width,one,tunnel,id}=road
 // One carriageway of a divided road counts as half of its width.
 const edge={points,width,one,tunnel,id,cost:roadCost(metres,width*(one?2:1))}
 a.edges.push({...edge,to:b,reverse:false})
 if(!one)b.edges.push({...edge,to:a,reverse:true})
}

export function roadGraph(roads){
 const nodes=new Map()
 function node(key,[x,z]){
  if(!nodes.has(key))nodes.set(key,{x,z,edges:[]})
  return nodes.get(key)
 }
 for(const r of roads.values()){
  r.a=node(r.from,r.points[0]);r.b=node(r.to,r.points.at(-1))
  connect(r.a,r.b,r,r.points)
 }
 return nodes
}

function snap(roads,[x,z],blocked){
 let best=250**2,result
 for(const road of roads.values()){
  if(road.tunnel||blocked.has(road.id))continue
  const {points}=road
  for(let i=1;i<points.length;i++){
   const [a,b,y]=points[i-1],next=points[i][2],dx=points[i][0]-a,dz=points[i][1]-b
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
   const u=a+t*dx,v=b+t*dz,d=(u-x)**2+(v-z)**2
   if(d>=best)continue
   best=d
   result={road,index:i-1+t,point:[u,v,y&&next?y+t*(next-y):0],gap:Math.sqrt(d)}
  }
 }
 return result
}
// Split only the selected roads. Never connect an interior waypoint to an
// unrelated road sharing its coordinates. Multiple stops may share one edge.
function split(road,cuts){
 const {a,b,points,id}=road
 for(const p of [a,b])p.edges=p.edges.filter(e=>e.id!==id)
 let from=a,begin=0,start=points[0]
 for(const cut of cuts.sort((l,r)=>l.index-r.index)){
  if(cut.index===begin){cut.node=from;continue}
  const [x,z,y]=cut.point
  const to=cut.index===points.length-1?b:{x,z,edges:[]}
  connect(from,to,road,[start,...points.slice(Math.floor(begin)+1,Math.ceil(cut.index)),cut.point])
  cut.node=to;from=to;begin=cut.index;start=[x,z,y]
 }
 if(begin<points.length-1)connect(from,b,road,[start,...points.slice(Math.floor(begin)+1)])
}

export function traceRoads(stops,blocked){
 const points=[],segments=[],marks=[0]
 let until=0
 for(let i=1;i<stops.length;i++){
  const edges=drivePath(stops[i-1],stops[i],blocked)
  if(!edges?.length)return {error:i+'번과 '+(i+1)+'번 사이의 연결 도로를 찾지 못했습니다.'}
  const start=until
  for(const {points:part,width,id,reverse,one,tunnel} of edges){
   const path=reverse?[...part].reverse():part
   if(!points.length)points.push(path[0])
   if(distance(path[0],points.at(-1))>.001)throw Error('도로 접속 오류')
   for(const p of path.slice(1)){
    const d=distance(points.at(-1),p)
    if(!d)continue
    until+=d;points.push(p)
   }
   segments.push({end:points.length-1,width,id,until,one,tunnel})
  }
  if(until-start<1)return {error:i+'번과 '+(i+1)+'번 지점을 더 멀리 지정하세요.'}
  marks.push(points.length-1)
 }
 return {points,segments,marks}
}

export function roadPlanner(roads){
 roadGraph(roads)
 const blocked=new Set()
 return (locations,conflicts=[])=>{
  for(const id of conflicts)blocked.add(id)
  const cuts=new Map(),stops=[]
  for(const p of locations){
   const stop=snap(roads,p,blocked)||snap(roads,p,new Set())
   if(!stop)return {error:(stops.length+1)+'번 지점 250 m 안에 연결된 큰길이 없습니다. 도로 가까이 옮겨 주세요.'}
   if(!cuts.has(stop.road))cuts.set(stop.road,[])
   cuts.get(stop.road).push(stop)
   stops.push(stop)
  }
  for(const [road,items] of cuts)split(road,items)
  return {...traceRoads(stops.map(s=>s.node),blocked),gaps:stops.map(s=>s.gap)}
 }
}

// Follow the offset driver's position rather than testing the centreline.
// Buildings can stand below a deck or above a tunnel.
export function driveConflicts({points,segments},polygons){
 const line=drivingLine(points,segments),profile=driveProfile(points,segments)
 const clear=obstacles(polygons,1),blocked=new Set()
 let a,part=0
 for(let d=0;d<=Math.ceil(line.length);d++){
  const {x,z}=line.sample(d),b=[x,z]
  while(part+1<segments.length&&d>segments[part].until)part++
  if(a&&!segments[part].tunnel&&!profile.raised(d)&&!clear(a,b))blocked.add(segments[part].id)
  a=b
 }
 return blocked
}
