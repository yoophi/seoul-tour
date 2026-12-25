import {walkPlanner} from './walk-plan.js'
import {giantModel,walkingSpeed} from './walk-giant.js'

export const size=150,minFloors=15

// Draw both players over the ground rings, retaining depth tests against
// the city and between their body parts.
export function gameAvatar(){
 const avatar=giantModel()
 avatar.body.traverse(part=>{
  if(!part.isMesh)return
  part.material.transparent=true
  part.renderOrder=22
 })
 return avatar
}

// One leg per user click. Detour vertices never become visible waypoints.
export function gamePlayer(update){
 const planner=walkPlanner()
 const player={x:140,z:0,heading:0,distance:0,legs:[],progress:0,paused:false,
  get trail(){return this.legs[0]?.trail??null},
  message:''}
 function stop(message='정지'){
  planner.cancel()
  Object.assign(player,{legs:[],progress:0,paused:false,message})
  update()
 }
 // Plan ahead without interrupting the current leg. The next leg starts
 // at the previous safe endpoint, which may differ from the clicked point.
 function planNext(){
  const {legs}=player
  const i=legs.findIndex(leg=>!leg.trail)
  if(i<0)return
  const leg=legs[i],from=i?legs[i-1].point:[player.x,player.z]
  planner.plan([from,leg.point],{height:size,minFloors},(error,trail)=>{
   if(error)return stop(error)
   const [x,z]=leg.point,[a,b]=trail.points.at(-1)
   leg.point=[a,b]
   leg.trail=trail
   leg.message=Math.hypot(x-a,z-b)>.1?'건물 앞까지 이동':trail.adjusted?'고층 건물 우회 중':'이동 중'
   if(legs[0]===leg)player.message=leg.message
   planNext()
   update()
  })
 }
 function moveTo(x,z,append=false){
  player.facing=undefined
  if(!append)stop('경로를 찾는 중…')
  const {legs}=player,previous=legs.at(-1)
  const [a,b]=previous?.point??[player.x,player.z]
  if(Math.hypot(x-a,z-b)<.5){
   if(!previous)stop('도착')
   return
  }
  legs.push({point:[x,z]})
  if(!previous)player.message='경로를 찾는 중…'
  if(!previous||previous.trail)planNext()
  update()
 }
 function advance(dt){
  if(player.paused)return
  let step=dt*walkingSpeed(size)
  while(player.trail&&step>0){
   const {trail,progress,legs}=player
   const travel=Math.min(step,trail.length-progress)
   step-=travel
   player.progress+=travel
   player.distance+=travel
   const {x,z,heading}=trail.sample(player.progress,5)
   Object.assign(player,{x,z,heading})
   if(player.progress<trail.length)break
   legs.shift()
   if(!legs.length)return stop('도착')
   player.progress=0
   player.message=legs[0].message??'경로를 찾는 중…'
  }
 }
 function pause(){
  if(player.legs.length)player.paused=!player.paused
  update()
 }
 return {player,moveTo,advance,stop,pause}
}
