import * as T from 'three'
import {walkCamera,floorHeight} from './walk-camera.js'
import {renderGiantShadow} from './walk-giant.js'
import {walkSettings} from './walk-settings.js'
import {gameAvatar,gamePlayer,size} from './game-player.js'
import {desktopControls} from './game-desktop.js'
import {multiplayer} from './game-multi.js'
import {gamePanel} from './game-hud.js'
import {touchControls,touchSelection} from './game-touch.js'
import {steeringMap,steer} from './game-steering.js'

export function destinationMarkers(scene){
 const geometry=new T.RingGeometry(10,14,40)
 const material=color=>new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false,transparent:true,side:T.DoubleSide})
 const outline=material(0x053f42),waypoint=material(0x64caff),destination=material(0x48ffcf)
 const rings=[]
 function ring(){
  const group=new T.Group()
  const border=new T.Mesh(geometry,outline),fill=new T.Mesh(geometry,destination)
  border.scale.setScalar(1.23)
  border.renderOrder=20
  fill.renderOrder=21
  group.rotation.x=-Math.PI/2
  group.add(border,fill)
  scene.add(group)
  return {group,fill}
 }
 return (legs,ground)=>{
  // The player consumes legs from the front. Remove the corresponding rings
  // from the scene while leaving the remaining markers at their own points.
  while(rings.length>legs.length)rings.shift().group.removeFromParent()
  while(rings.length<legs.length)rings.push(ring())
  rings.forEach(({group,fill},i)=>{
   const [x,z]=legs[i].point,final=i===legs.length-1
   fill.material=final?destination:waypoint
   group.scale.setScalar(final?1:.85)
   group.position.set(x,ground(x,z)+1,z)
  })
 }
}

export function gameMode({scene,stream,environment,layers,renderer,update,canvas,sun,height,ground}){
 document.title='게임 모드 · 서울투어'
 const hud=gamePanel(),output=hud.querySelector('output')
 const pad=hud.querySelector('#gameStick'),hint=hud.querySelector('[data-hint]')
 const destinationButton=hud.querySelector('[data-destination]')
 const appendButton=hud.querySelector('[data-append]'),pauseButton=hud.querySelector('[data-pause]')
 const resetButton=hud.querySelector('[data-reset]'),cancelButton=hud.querySelector('[data-cancel]')
 const avatar=gameAvatar()
 const params=new URLSearchParams(location.search),multi=params.get('multi')==='1'
 const showcase=multi&&params.get('showcase')==='1'
 const rig=walkCamera(scene,{avatar,rearTilt:.88,firstTilt:multi ? .12 : undefined}),settings=walkSettings(params)
 rig.height=size
 rig.setCharacter(settings.character)
 rig.enter()
 rig.tilt=settings.tilt
 const {player,moveTo,advance,stop,pause}=gamePlayer(update)
 const room=multi
  ?multiplayer({scene,rig,player,hud,update,height,stop:cancel,showcase}):null
 const drawDestinations=destinationMarkers(scene),ray=new T.Raycaster()
 const buildings=steeringMap(update)
 let ready=false,last,stick=null
 // Opt-in presentation for two windows on one computer. Use the normal
 // route planner and network messages, keeping the cameras facing each other.
 let demo=showcase,turn,endDemo
 if(demo){
  const button=document.createElement('button')
  button.textContent='시연 종료'
  button.className='endShow'
  hud.querySelector('footer').append(button)
  hud.classList.add('showcase')
  endDemo=button.onclick=()=>{
   clearInterval(timer)
   hud.classList.remove('showcase')
   button.remove()
   demo=false
   stop()
  }
  const timer=setInterval(()=>{
   const start=room.spawn
   if(!start||!room.peer||!ready||document.hidden)return
   const phase=Math.floor(Date.now()/3600)%4
   if(turn===phase)return
   turn=phase
   if((start.facing===0?0:1)===Math.floor(phase/2))
    moveTo(start.x,start.z+(phase%2?0:36))
  },150)
 }
 const selection=touchSelection(target,mode=>{
  destinationButton.setAttribute('aria-pressed',mode==='destination')
  appendButton.setAttribute('aria-pressed',mode==='append')
  update()
 })
 function setStick(vector){
  if(vector&&(!ready||room&&!room.joined))return
  if(vector&&!stick){
   if(demo)endDemo()
   stop('이동 중')
   selection.reset()
   buildings.start(player.x,player.z)
   last=undefined
  }
  if(!vector&&stick)player.message='정지'
  stick=vector
  update()
 }
 const modes=[...hud.querySelectorAll('[data-mode]')]
 function view(mode){
  rig.mode=mode
  for(const button of modes)button.setAttribute('aria-pressed',button.dataset.mode===mode)
  update()
 }
 for(const button of modes)button.onclick=()=>{view(button.dataset.mode);button.blur()}
 view('first')
 function aim(x,y){
  ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},rig.camera)
  ray.far=rig.camera.far
 }
 function tap(x,y){
  if(selection.mode!=='camera')return selection.tap(x,y)
  if(!ready||stick||!room?.peer)return
  aim(x,y)
  room.select(ray,hit=>{
   if(avatar.body.visible&&ray.intersectObject(avatar.body).some(h=>h.object.visible&&h.distance<hit.distance))return true
   if(ray.intersectObjects(stream.floors(),false)[0]?.distance<hit.distance)return true
   const building=stream.pickBuilding(ray)
   return building&&ray.ray.origin.distanceTo(building.point)<hit.distance
  })
 }
 function target(x,y,append=false){
  if(!ready||stick||room&&!room.joined)return
  if(demo)endDemo()
  aim(x,y)
  const hit=ray.intersectObjects(stream.floors(),false)[0]??ray.intersectObject(ground,false)[0]
  if(!hit)return false
  if(!append||!player.legs.length)rig.faceForward()
  moveTo(hit.point.x,hit.point.z,append)
  return true
 }
 const look=(dx,dy)=>{rig.look(dx,dy);update()}
 const zoom=factor=>{rig.zoom(factor);update()}
 const reset=()=>{rig.reset();update()}
 const cancelTouch=touchControls(canvas,pad,{look,zoom,steer:setStick,tap})
 function cancel(){cancelTouch();selection.reset();stop()}
 desktopControls(canvas,{pause:()=>demo?endDemo():pause(),stop:()=>demo?endDemo():cancel(),look,zoom,reset,tap,
  target(x,y,append){
   selection.reset()
   if(target(x,y,append)===false&&!append)stop('바닥이 보이는 곳을 선택하세요')
  },
  cycle:()=>view(modes[(modes.findIndex(b=>b.dataset.mode===rig.mode)+1)%modes.length].dataset.mode)})
 destinationButton.onclick=()=>selection.toggle('destination')
 appendButton.onclick=()=>selection.toggle('append')
 resetButton.onclick=reset
 pauseButton.onclick=pause
 cancelButton.onclick=cancel
 document.addEventListener('visibilitychange',()=>{last=undefined})
 return now=>{
  const dt=last!==undefined&&ready&&!document.hidden?Math.min(.1,(now-last)/1000):0
  last=now
  let walking=false
  if(stick&&ready)walking=steer(player,stick,rig.camera,buildings.at(player.x,player.z),dt)
  else if(dt){
   const walkingRoute=!!player.trail
   advance(dt)
   if(demo&&room.spawn&&walkingRoute){
    player.facing=player.trail?player.heading:room.spawn.facing
    player.heading=room.spawn.facing
   }
  }
  const {x,z,heading,trail,legs,progress,paused,distance}=player
  const pose={x,z,heading,span:size*4.2,walking:true,sight:rig.follow(player,stream.floors())}
  const state=stream.sync(rig.area,pose,layers,false,environment,false)
  const floors=stream.floors(),moving=walking||!!trail&&!paused
  ready=rig.place(player,distance,moving,floors,environment.dark,stream.facades())
  hud.dataset.ready=String(ready)
  if(!ready){
   output.textContent=state.missing?'지형을 다시 불러오는 중…':'거리 모형을 불러오는 중…'
   return
  }
  stream.animate(layers,pose,environment)
  drawDestinations(legs,(a,b)=>floorHeight(floors,a,b)??height(a,b))
  room?.frame(now,moving,floors)
  if(rig.caster)renderGiantShadow(renderer,scene,rig.camera,sun,rig.caster,size)
  else renderer.render(scene,rig.camera)
  const remaining=legs.reduce((sum,leg)=>sum+(leg.trail?.length??0),-progress)
  const waypoints=Math.max(0,legs.length-1)
  const meters=legs.at(-1)?.trail?' · '+Math.ceil(remaining)+'\u00a0m 남음':''
  const routed=legs.length>0
  hint.hidden=routed||!!stick||selection.mode!=='camera'
  pauseButton.hidden=cancelButton.hidden=!routed
  const pauseLabel=paused?'계속':'일시 정지'
  if(pauseButton.textContent!==pauseLabel)pauseButton.textContent=pauseLabel
  resetButton.hidden=routed
  destinationButton.hidden=appendButton.hidden=!!stick
  const prompt=selection.mode==='destination'?'목적지로 삼을 바닥을 탭하세요':selection.mode==='append'?'경유지를 탭하세요':''
  const message=player.message||(pad.offsetWidth?'드래그로 시선 조절':'바닥을 우클릭하면 걷기 시작합니다')
  const caption=demo&&room.spawn?(moving?room.spawn.nickname+' 이동 중':room.peer?.moving?room.peer.nickname+' 이동 중':'대기 중')+' · 자동 시연':''
  const status=caption||prompt||(paused?'일시 정지':message)+(waypoints?' · 경유지 '+waypoints+'곳':'')+meters
  if(output.textContent!==status)output.textContent=status
  Object.assign(hud.dataset,{x,z,heading,moving,mode:rig.mode,steering:!!stick,waypoints,goal:legs.at(-1)?.point.join(',')||''})
  if(moving||state.blending)update()
 }
}
