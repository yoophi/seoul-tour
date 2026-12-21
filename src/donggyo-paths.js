import {fits} from './geography.js'

// Metres along the school frontage and inward, from the junction by the south gate.
// The opening in education-areas.json runs from u=-3.56 to +3.57 at v=2.58.
export const bearing=.255
const c=Math.cos(bearing),s=Math.sin(bearing)
export const world=(u,v)=>[-51.8+c*u-s*v,-254.5-s*u-c*v]
export const street=-1.29,pitch=1.22,speed=1.32,gateLine=2.58
// Sand court traced in scripts/schools.py, checked against school-sites.json in tests.
const yard=[[-97,-278],[-85,-286],[-78,-288],[-59,-298],[-42,-309],[-30,-288],
 [-31,-281],[-38,-276],[-54,-269],[-86,-259],[-89,-261]]

function destinations(){
 const groups=[[],[],[]]
 for(let col=-32;col<=25;col++){
  const u=col*pitch,rows=[]
  for(let v=13.6;v<=51;v+=pitch)
   if(fits(yard,...world(u,v),1.25,1.25,-bearing))rows.push({u,v})
  if(rows.length)groups[col<-10?0:col<6?1:2].push(rows)
 }
 return groups
}

export function entrancePlan(random=Math.random){
 const people=[]
 let duration=0
 for(const [lane,columns] of destinations().entries()){
  const gate=lane*pitch,turn=lane===1?11.9:10.3,tracks=lane===1?3:4
  const count=lane===1?334:333
  // Leave random gaps but bound the queue to the checked stretches of road.
  let release=1+random()*2,slot=Math.floor(random()*tracks),gaps=50
  // Randomly interleave columns, always filling the far end of each first.
  for(let i=0;i<count;i++){
   const k=Math.floor(random()*columns.length),{u,v}=columns[k].pop()
   if(!columns[k].length)columns.splice(k,1)
   const side=(slot%tracks-(tracks-1)/2)*1.48+(random()-.5)*.32
   const end=release+v-street+Math.abs(u-gate)
   people.push({gate,turn,u,v,side,release,end,phase:random()*Math.PI*2,skin:random(),height:1.46+random()*.29})
   duration=Math.max(duration,end/speed)
   const gap=gaps>0&&random()<.12?2:1
   if(gap===2)gaps--
   slot+=gap
   release+=gap*(1.64+random()*.21)
  }
 }
 // Integral slider maximum avoids rounding the last arrival down in the browser.
 return {people,duration:Math.ceil(duration)}
}

// Evaluate directly at any time, including after seeking or a dropped frame.
// Each street fans out into several staggered tracks away from the junction.
// Compress distance only beyond the merge so walkers file through at full pace.
export function walkerAt(p,seconds){
 const {gate,turn,side,release,end}=p
 const progress=seconds*speed-release
 let u=gate,v=street+progress,heading=Math.PI,stride=progress
 if(progress<0){
  const straight=gate===pitch,d=-progress
  const offset=side*Math.min(1,Math.max(0,(d-5)/6))
  const distance=d<=12?d:12+(d-12)/(straight?3:4)
  stride=-distance
  if(straight){
   v=street-distance
   // Follow the bend of 망원로6길 south of 망원로.
   u+=offset+Math.min(.82,Math.max(0,(-v-60)*.0074))-Math.max(0,-v-171)*.006
  }else{
   const direction=gate===0?-1:1
   u+=direction*distance
   // 월드컵로25길 bends north on the east approach.
   v=street+offset-.00135*u+.00725*Math.max(0,u-79.52)
   heading=-direction*Math.PI/2
  }
 }else if(v>=turn){
  const across=Math.abs(p.u-gate)
  if(v<turn+across){
   const direction=Math.sign(p.u-gate)
   u+=direction*(v-turn)
   v=turn
   heading=direction*Math.PI/2
  }else{
   u=p.u
   v=Math.min(p.v,v-across)
  }
 }
 const arrived=seconds>=end/speed
 if(arrived)heading=0
 const [x,z]=world(u,v)
 return {x,z,yaw:bearing+heading,arrived,passed:v>=gateLine,stride}
}
