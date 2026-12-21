import {entrancePlan,world,street,pitch,speed,gateLine} from './donggyo-paths.js'
import {field} from './neighbourhood-ground.js'
import {fits} from './geography.js'
import {path} from './path.js'

// Seongsan's west gate in education-areas.json. u points into the campus,
// v follows the fence to the south. Keep clear of rows 2600 and 3788.
const school=(u,v)=>[630.25+.974*u+.226*v,231.3-.226*u+.974*v]


// Tile c road centrelines and their intersections. Separate the three queues
// on Donggyo-ro (462) and the last approach (139) into the west gate.
const corridors=[
 {
  // Mangwon-ro 3-gil / 4-gil, then either side of the residential blocks.
  from:[[-171.9,-222.1],[-157.2,-164.8],[-128.7,-57.1],[-93.6,79.4],[-96.3,85.5],[-89.4,91.7]],
  choices:[
   [[-62.9,115],[5.2,173.6],[30.1,194.2],[97.4,251.9]],
   [[151.2,28.5],[176.9,127.8]]
  ],
  to:[[232.9,199.2],[254.1,252.1],[345,216.7],[359.4,253],[605.75,154.45]]
 },
 {
  // Mangwon-ro 6-gil or 8-gil, rejoin at World Cup-ro 13-gil.
  from:[[-35.6,-196.7]],
  choices:[
   [[-6.6,-89.2],[112.4,-119.6],[131.8,-46.5],[245.1,-75.3]],
   [[197.4,-257.3],[239.3,-98.1]]
  ],
  to:[[263.9,-1.1],[386.6,-24],[428.3,-31.5],[371.2,106.9],[357.9,141.5],[373.4,177.7],[396.6,236.6],[606.6,152.8]]
 },
 {
  // World Cup-ro 25-gil via Donggyo-ro 9-gil or World Cup-ro.
  from:[[25.5,-273.2],[182.8,-315.2],[319.7,-350.8],[357.2,-299.3]],
  choices:[
   [[405.7,-231],[412.1,-228.6],[434.6,-193.3],[448,-173.9],[475.6,-137.4],[535.6,-50.6]],
   [[426.1,-317.5]]
  ],
  to:[[603.1,-69.2],[637.2,-22.8],[727.6,103.6],[703.5,112.7],[696.8,116],[607.75,152.3]]
 }
]

function routesFor(lane,gate){
 const {from,choices,to}=corridors[lane]
 const offset=(1-lane)*1.24
 const before=[world(gate,street),...from]
 const after=[...to,[615.5-offset,187],school(-4.45-offset,-10),school(-4.45-offset,offset),school(0,offset)]
 const branches=choices.map(q=>[from.at(-1),...q,to[0]])
 // Reserve the same time through the fork on either branch. Nobody overtakes
 // a slower queue when the branches meet, including during fast playback.
 const lengths=branches.map(points=>path(points).length)
 const span=(lengths[0]+lengths[1])/2
 return branches.map((points,i)=>({
  id:2*lane+i,points:[...before,...choices[i],...after],
  before:path(before),branch:path(points),after:path(after),span
 }))
}

function seats(lane){
 const columns=[]
 // Leave aisles by the two trees at (679,231) and (692,238).
 for(let i=0;i<41;i++){
  if(i===29||i===38)continue
  if((i<13?0:i<26?1:2)!==lane)continue
  const u=13.15+1.2*i+(lane===1?.035*Math.max(0,23-i):0),rows=[]
  for(let v=11.5;v<49;v+=1.25)
   if(fits(field,...school(u,v),1.3,1.3,-.228))rows.push([u,v])
  if(rows.length)columns.push(rows)
 }
 return columns
}

export function transferPlan(random=Math.random){
 const source=entrancePlan(random).people
 const people=[],routes=[]
 let duration=0
 for(const [lane,gate] of [0,pitch,2*pitch].entries()){
  const options=routesFor(lane,gate),columns=seats(lane)
  routes.push(...options)
  let next=0
  // Reverse the arrival order in each column so the front row exits first.
  const queue=source.filter(p=>p.gate===gate).reverse()
  for(const p of queue){
   const exit=path([world(p.u,p.v),world(p.u,p.turn),world(gate,p.turn),world(gate,street)])
   const release=Math.max(next,exit.length)
   next=release+2.22+random()*.44
   const route=options[Math.floor(random()*options.length)]
   const k=Math.floor(random()*columns.length),[u,v]=columns[k].pop()
   if(!columns[k].length)columns.splice(k,1)
   const offset=(1-lane)*1.24,turn=[6.35,4.15,2.85][lane]
   const enter=path([school(0,offset),school(.77+lane*1.21,offset),school(2.37+lane*1.21,turn),school(u,turn),school(u,v)])
   const arrival=release+route.before.length+route.span+route.after.length
   const end=arrival+enter.length
   duration=Math.max(duration,end/speed)
   people.push({skin:p.skin,height:p.height,phase:p.phase,exit,release,route,arrival,enter,end})
  }
 }
 return {people,routes,duration:Math.ceil(duration)}
}

export function transferAt(p,seconds){
 const {route,exit,enter,release,arrival,end}=p
 const t=seconds*speed,travel=t-release
 const branch=travel-route.before.length,joined=branch-route.span
 let segment,distance
 if(travel<0){
  segment=exit;distance=Math.max(0,exit.length+travel)
 }else if(branch<0){
  segment=route.before;distance=travel
 }else if(joined<0){
  segment=route.branch;distance=branch*segment.length/route.span
 }else if(t<arrival){
  segment=route.after;distance=joined
 }else{
  segment=enter;distance=Math.min(segment.length,t-arrival)
 }
 const [x,z,a]=segment.at(distance)
 const arrived=t>=end,waiting=travel<=-exit.length
 return {x,z,yaw:arrived?Math.PI+.228:Math.PI/2-a,stride:travel+exit.length,
  passed:travel>=street-gateLine,waiting,arrived}
}
