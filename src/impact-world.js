import {meters} from './heights.js'
import {avoidBuildings,obstacles} from './walk-detour.js'
import {route} from './walk-route.js'

export const radius=22,wallHeight=15,minRun=50
const inBounds=([x,z])=>Math.max(Math.abs(x),Math.abs(z))<=800
const mix=([x,z],[u,v],t)=>[x+(u-x)*t,z+(v-z)*t]

function contact(poly,[x,z]){
 let point,best=Infinity
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1]
  const t=((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)
  const p=mix(a,b,Math.min(1,Math.max(0,t))),d=Math.hypot(x-p[0],z-p[1])
  if(d<best){best=d;point=p}
 }
 return point
}

// Only the impact sandbox uses a height in metres and the avatar's torso radius.
export function impactMap(rows){
 const all=rows.map((row,id)=>{
  const poly=row[0],x=poly.map(p=>p[0]),z=poly.map(p=>p[1])
  const height=meters(row)
  return {id,poly,height,tall:height>=wallHeight,
   left:Math.min(...x)-radius,right:Math.max(...x)+radius,
   top:Math.min(...z)-radius,bottom:Math.max(...z)+radius}
 })
 const free=obstacles(all.filter(b=>b.tall).map(b=>b.poly),radius)
 const clear=(a,b=a)=>inBounds(a)&&inBounds(b)&&free(a,b)
 const planner={cancel(){},plan(points,_,done){
  if(!points.every(inBounds))return done('망원 실험 구역 안에서 선택하세요')
  const leg=avoidBuildings(points,clear,radius)
  if(!leg)return done('지나갈 수 있는 길이 없습니다')
  done(null,{...route(leg.path,leg.marks),adjusted:leg.adjusted})
 }}
 // Sweep the whole step, not just the endpoint. Clip the low-rise hits at the
 // first blocking facade, even if another footprint is only a few cm behind it.
 function sweep(a,b){
  const hits=[]
  if(!inBounds(b))return {end:a,edge:true,low:[]}
  const x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),z0=Math.min(a[1],b[1]),z1=Math.max(a[1],b[1])
  for(const row of all){
   if(row.crushed||row.left>x1||row.right<x0||row.top>z1||row.bottom<z0)continue
   row.free??=obstacles([row.poly],radius)
   if(row.free(a,b))continue
   let lo=0,hi=1
   for(let k=0;k<18;k++){
    const mid=(lo+hi)/2
    if(row.free(a,mix(a,b,mid)))lo=mid
    else hi=mid
   }
   hits.push({row,t:lo,point:contact(row.poly,mix(a,b,lo))})
  }
  hits.sort((u,v)=>u.t-v.t||v.row.tall-u.row.tall)
  const wall=hits.find(h=>h.row.tall)
  const low=hits.slice(0,wall?hits.indexOf(wall):hits.length)
  for(const {row} of low)row.crushed=true
  return {wall,low,end:wall?mix(a,b,wall.t):b}
 }
 return {all,planner,sweep}
}

// Count only one continuous, reasonably straight approach. Use the incoming
// speed before clipping to the wall but credit just the distance actually run.
export function approach(){
 let startAngle,length=0
 function reset(){startAngle=undefined;length=0}
 function record(a,end,speed,running,threshold){
  const dx=end[0]-a[0],dz=end[1]-a[1],step=Math.hypot(dx,dz)
  if(!running||speed<threshold)reset()
  else if(step>1e-7){
   const angle=Math.atan2(dz,dx)
   if(startAngle===undefined||Math.cos(angle-startAngle)<Math.cos(Math.PI/6)){
    startAngle=angle
    length=0
   }
   length+=step
  }
  return {length,qualified:length>=minRun}
 }
 return {record,reset}
}
