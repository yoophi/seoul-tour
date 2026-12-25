import {route} from './walk-route.js'
import {clamp} from './metro-grid.js'

// Relative cost in metres, never below the straight-line A* heuristic.
export const roadCost=(metres,width)=>metres*(width>=22?1:width>=12?1.8:4)

export function drivePath(start,goal,blocked){
 const best=new Map(),heap=[]
 function push(node,cost,prev,edge){
  if(cost>=(best.get(node)??Infinity))return
  best.set(node,cost)
  const rank=cost+Math.hypot(node.x-goal.x,node.z-goal.z)
  let i=heap.length
  while(i&&heap[(i-1)>>1].rank>rank){
   heap[i]=heap[(i-1)>>1];i=(i-1)>>1
  }
  heap[i]={node,rank,cost,prev,edge}
 }
 push(start,0)
 while(heap.length){
  const row=heap[0],last=heap.pop()
  if(heap.length){
   let i=0
   while(2*i+1<heap.length){
    let child=2*i+1
    if(heap[child+1]?.rank<heap[child].rank)child++
    if(last.rank<=heap[child].rank)break
    heap[i]=heap[child];i=child
   }
   heap[i]=last
  }
  if(row.cost!==best.get(row.node))continue
  if(row.node===goal){
   const path=[]
   for(let p=row;p.edge;p=p.prev)path.push(p.edge)
   return path.reverse()
  }
  // A building on the road makes it a last resort: banning it can cut a one-way network.
  for(const edge of row.node.edges)push(edge.to,row.cost+edge.cost*(blocked?.has(edge.id)?20:1),row,edge)
 }
}

export const driveSpeed=40/3.6
export const advanceDrive=(d,seconds,rate,length)=>Math.min(length,d+driveSpeed*seconds*rate)
// Metres right of the centreline, on two-way roads only. The integral over
// the route gives a mean over 30 m, so the car changes sides gradually.
function sideOffset(segments){
 const marks=[[0,0]]
 for(const {until,one} of segments){
  const [d,sum]=marks.at(-1)
  marks.push([until,sum+(one?0:1.8)*(until-d)])
 }
 const total=d=>{
  const i=Math.max(1,marks.findIndex(([end])=>end>=d)),[a,p]=marks[i-1],[b,q]=marks[i]
  return p+(q-p)*(d-a)/(b-a)
 }
 const end=marks.at(-1)[0]
 return d=>{
  const a=Math.max(0,d-15),b=Math.min(end,d+15)
  return (total(b)-total(a))/(b-a)
 }
}
export function drivingLine(points,segments){
 const line=route(points,[0,points.length-1])
 const side=segments?sideOffset(segments):()=>1.8
 function sample(distance){
  // Average the tangent across turns. Positive Z is south, right is clockwise.
  const {x,z,heading}=line.sample(distance,14),w=side(clamp(distance,0,line.length))
  return {x:x-w*Math.sin(heading),z:z+w*Math.cos(heading),heading,rotation:-Math.PI/2-heading}
 }
 return {length:line.length,sample}
}

// Points carry a height only on a deck. Elsewhere the car follows the ground,
// except in a tunnel, which runs straight from one mouth to the other.
export function driveProfile(points,segments){
 const until=[0],spans=[]
 for(let i=1;i<points.length;i++)until.push(until[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
 let from=0
 for(const {end,tunnel} of segments){
  const last=spans.at(-1)
  if(tunnel&&last?.b===from)last.b=end
  else if(tunnel)spans.push({a:from,b:end})
  from=end
 }
 const tunnelAt=d=>spans.find(({a,b})=>d>until[a]&&d<until[b])
 function height(d,ground){
  d=clamp(d,0,until.at(-1))
  const span=tunnelAt(d)
  let lo=0,hi=points.length-1
  if(span){lo=span.a;hi=span.b}
  else while(hi-lo>1){
   const mid=(lo+hi)>>1
   if(until[mid]<=d)lo=mid
   else hi=mid
  }
  const a=points[lo],b=points[hi],t=(d-until[lo])/(until[hi]-until[lo]||1)
  if(!span&&!a[2]&&!b[2])return ground(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
  const y=a[2]||ground(a[0],a[1]),v=b[2]||ground(b[0],b[1])
  return y===undefined||v===undefined?undefined:y+(v-y)*t
 }
 // A mean over 24 m takes the edge off the joints between straight slabs.
 function at(d,ground){
  let sum=0
  for(const k of [-12,-6,0,6,12]){
   const y=height(d+k,ground)
   if(y===undefined)return
   sum+=y/5
  }
  return sum
 }
 const raised=d=>{
  const i=until.findIndex(u=>u>=d)
  return i>0&&!!(points[i-1][2]||points[i][2])
 }
 return {at,raised,tunnel:d=>{
  const s=tunnelAt(d)
  return s&&{start:until[s.a],end:until[s.b]}
 }}
}
