import * as T from 'three'
import {walkCamera,floorHeight} from './walk-camera.js'
import {renderGiantShadow} from './walk-giant.js'
import {walkSettings} from './walk-settings.js'
import {gameAvatar,gamePlayer,size,turnTowards} from './game-player.js'
import {clamp} from './metro-grid.js'
import {desktopControls} from './game-desktop.js'
import {multiplayer} from './game-multi.js'
import {gamePanel,sprintMeter} from './game-hud.js'
import {gameSprint} from './game-sprint.js'
import {touchControls,touchSelection} from './game-touch.js'
import {steeringMap,steer} from './game-steering.js'

export function destinationMarkers(scene,labels){
 const geometry=new T.RingGeometry(10,14,40)
 const material=color=>new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false,transparent:true,side:T.DoubleSide})
 const outline=material(0x053f42),waypoint=material(0x64caff),destination=material(0x48ffcf)
 const rings=[],screen=new T.Vector3()
 // Keep consecutive numbers readable when several rings line up in perspective.
 const placed=[]
 function positionBadge(badge){
  const x=clamp((screen.x+1)*innerWidth/2,18,innerWidth-18)
  const y=clamp((1-screen.y)*innerHeight/2-18,16,innerHeight-16)
  const nearby=placed.filter(p=>Math.abs(p.x-x)<34)
  let top=y
  for(let offset=0;offset<innerHeight;offset+=28){
   const free=[y-offset,y+offset].find(v=>v>=16&&v<=innerHeight-16&&nearby.every(p=>Math.abs(p.top-v)>=28))
   if(free!==undefined){top=free;break}
  }
  placed.push({x,top})
  badge.style.left=x+'px'
  badge.style.top=top+'px'
 }
 function ring(){
  const group=new T.Group()
  const border=new T.Mesh(geometry,outline),fill=new T.Mesh(geometry,destination)
  border.scale.setScalar(1.23)
  border.renderOrder=20
  fill.renderOrder=21
  group.rotation.x=-Math.PI/2
  group.add(border,fill)
  scene.add(group)
  const badge=labels?.ownerDocument.createElement('span')
  if(badge)labels.append(badge)
  return {group,fill,badge}
 }
 return (legs,ground,camera)=>{
  // The player consumes legs from the front. Remove the corresponding rings
  // from the scene while leaving the remaining markers at their own points.
  while(rings.length>legs.length){
   const {group,badge}=rings.shift()
   group.removeFromParent()
   badge?.remove()
  }
  while(rings.length<legs.length)rings.push(ring())
  const numbered=legs.at(-1)?.number>1
  placed.length=0
  rings.forEach(({group,fill,badge},i)=>{
   const [x,z]=legs[i].point,final=i===legs.length-1
   fill.material=final?destination:waypoint
   group.scale.setScalar(final?1:.85)
   group.position.set(x,ground(x,z)+1,z)
   if(!badge)return
   screen.copy(group.position).project(camera)
   badge.hidden=!numbered||!(Math.abs(screen.z)<=1&&Math.abs(screen.x)<=1&&Math.abs(screen.y)<=1)
   const number=String(legs[i].number)
   if(badge.textContent!==number)badge.textContent=number
   const label=(final?'최종 목적지 ':'경유지 ')+number+'번'
   if(badge.ariaLabel!==label)badge.ariaLabel=label
   badge.classList.toggle('final',final)
   if(!badge.hidden)positionBadge(badge)
  })
 }
}

export function gameMode({scene,stream,environment,layers,renderer,update,canvas,sun,height,ground,impact}){
 document.title='게임 모드 · 서울투어'
 const hud=gamePanel(),output=hud.querySelector('output')
 const pad=hud.querySelector('#gameStick'),hint=hud.querySelector('[data-hint]')
 const destinationButton=hud.querySelector('[data-destination]')
 const destinationLabel=destinationButton.querySelector('span.startPick')
 const insertButton=hud.querySelector('[data-insert]'),pauseButton=hud.querySelector('[data-pause]')
 const resetButton=hud.querySelector('[data-reset]'),cancelButton=hud.querySelector('[data-cancel]')
 const avatar=gameAvatar()
 const params=new URLSearchParams(location.search),multi=!impact&&params.get('multi')==='1'
 const showcase=multi&&params.get('showcase')==='1'
 const rig=walkCamera(scene,{avatar,rearTilt:.88,firstTilt:multi ? .12 : undefined}),settings=walkSettings(params)
 rig.height=size
 rig.setCharacter(settings.character)
 rig.enter()
 rig.tilt=settings.tilt
 const {player,moveTo,insertWaypoint,advance,stop,pause}=gamePlayer(update,impact?.planner)
 if(impact)Object.assign(player,impact.spawn)
 const sprint=gameSprint(),showSprint=sprintMeter(hud)
 const hold=source=>down=>{sprint.hold(source,down);update()}
 const room=multi
  ?multiplayer({scene,rig,player,hud,update,height,stop:cancel,showcase}):null
 const drawDestinations=destinationMarkers(scene,hud.querySelector('.routeNumbers')),ray=new T.Raycaster()
 const buildings=steeringMap(update)
 let ready=false,last,stick=null,heading=player.heading,facing=heading,spawn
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
  insertButton.setAttribute('aria-pressed',mode==='insert')
  update()
 })
 function setStick(vector){
  if(vector&&(!ready||room&&!room.joined))return
  if(vector&&!stick){
   if(demo)endDemo()
   stop('이동 중')
   selection.reset()
   if(impact)impact.halt()
   else buildings.start(player.x,player.z)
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
 view(impact?'bird':'first')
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
 function target(x,y,mode){
  if(!ready||stick||room&&!room.joined)return
  if(mode!=='insert')impact?.halt()
  if(mode==='insert'&&!player.legs.length){
   player.message='먼저 우클릭으로 목적지를 지정하세요'
   update()
   return false
  }
  if(demo)endDemo()
  aim(x,y)
  const hit=ray.intersectObjects(stream.floors(),false)[0]??ray.intersectObject(ground,false)[0]
  if(!hit)return false
  if(mode==='insert'){
   insertWaypoint(hit.point.x,hit.point.z)
   return true
  }
  if(mode==='append'&&player.legs.length){
   moveTo(hit.point.x,hit.point.z,true)
   return true
  }
  // Transfer the free-look offset before restoring forward tracking.
  const offset=rig.faceForward()
  if(rig.mode!=='bird')heading+=offset
  moveTo(hit.point.x,hit.point.z)
  return true
 }
 const look=(dx,dy)=>{rig.look(dx,dy);update()}
 const zoom=factor=>{rig.zoom(factor);update()}
 const reset=()=>{rig.reset();update()}
 const cancelTouch=touchControls(canvas,pad,{look,zoom,steer:setStick,tap,
  sprintButton:hud.querySelector('[data-sprint]'),sprint:hold('touch')})
 function cancel(){impact?.halt();cancelTouch();selection.reset();stop()}
 desktopControls(canvas,{pause:()=>demo?endDemo():pause(),stop:()=>demo?endDemo():cancel(),look,zoom,reset,tap,sprint:hold('keyboard'),
  target(x,y,mode){
   selection.reset()
   if(target(x,y,mode)===false&&mode==='destination')stop('바닥이 보이는 곳을 선택하세요')
  },
  cycle:()=>view(modes[(modes.findIndex(b=>b.dataset.mode===rig.mode)+1)%modes.length].dataset.mode)})
 destinationButton.onclick=()=>selection.toggle('destination')
 insertButton.onclick=()=>{selection.toggle('insert');insertButton.blur()}
 resetButton.onclick=reset
 pauseButton.onclick=pause
 cancelButton.onclick=cancel
 document.addEventListener('visibilitychange',()=>{last=undefined})
 impact?.connect({hud,player,avatar,rig,sprint,cancel,stop})
 function move(dt){
  if(impact?.direct)return impact.forward(dt)
  if(stick)return steer(player,stick,rig.camera,impact?()=>true:buildings.at(player.x,player.z),dt)
  if(player.paused||!player.trail)return false
  const before=player.distance
  advance(dt)
  if(demo&&room.spawn){
   player.facing=player.trail?player.heading:room.spawn.facing
   player.heading=room.spawn.facing
  }
  return player.distance>before
 }
 return now=>{
  const dt=last!==undefined&&ready&&!document.hidden?Math.min(.1,(now-last)/1000):0
  last=now
  const before=player.distance
  if(dt){
   if(demo)move(dt)
   else if(impact)sprint.step(dt,scaled=>impact.travel(dt,scaled,move))
   else sprint.step(dt,move)
  }
  const {x,z,trail,legs,progress,paused,distance}=player
  const direction=player.facing??player.heading
  if(spawn!==room?.spawn){
   spawn=room?.spawn
   heading=player.heading
   facing=direction
  }
  // Hold the view while the worker is finding a replacement route.
  const canTurn=!paused&&(!legs.length||!!trail)
  if(canTurn){
   heading=turnTowards(heading,player.heading,dt)
   facing=turnTowards(facing,direction,dt)
  }
  const shown={x,z,heading,facing}
  const pose={x,z,heading,span:size*4.2,walking:true,sight:rig.follow(shown,stream.floors())}
  const state=stream.sync(rig.area,pose,layers,false,environment,false)
  const floors=stream.floors(),moving=stick||impact?.direct?distance>before:!!trail&&!paused
  ready=rig.place(shown,distance,moving,floors,environment.dark,stream.facades())
  hud.dataset.ready=String(ready)
  if(!ready){
   output.textContent=state.missing?'지형을 다시 불러오는 중…':'거리 모형을 불러오는 중…'
   return
  }
  stream.animate(layers,pose,environment)
  drawDestinations(legs,(a,b)=>floorHeight(floors,a,b)??height(a,b),rig.camera)
  room?.frame(now,moving,floors,dt)
  impact?.frame(dt,floors,facing,moving)
  if(rig.caster)renderGiantShadow(renderer,scene,rig.camera,sun,rig.caster,size)
  else renderer.render(scene,rig.camera)
  const remaining=legs.reduce((sum,leg)=>sum+(leg.trail?.length??0),-progress)
  const waypoints=Math.max(0,legs.length-1)
  showSprint(sprint)
  const meters=legs.at(-1)?.trail?' · '+Math.ceil(remaining)+'\u00a0m 남음':''
  const routed=legs.length>0
  if(!routed&&selection.mode==='insert')selection.reset()
  insertButton.hidden=!routed
  const action=routed?'경로 교체':'목적지'
  if(destinationLabel.textContent!==action)destinationLabel.textContent=action
  hint.hidden=routed||!!stick||selection.mode!=='camera'
  pauseButton.hidden=cancelButton.hidden=!routed
  const pauseLabel=paused?'계속':'일시 정지'
  if(pauseButton.textContent!==pauseLabel)pauseButton.textContent=pauseLabel
  resetButton.hidden=routed
  destinationButton.hidden=!!stick
  const pick=pad.offsetWidth?'탭':'좌클릭'
  const prompt=selection.mode==='destination'?'목적지로 삼을 바닥을 탭하세요':
   selection.mode==='insert'?pick+'으로 경유지 추가':''
  const message=player.message||(pad.offsetWidth?'드래그로 시선 조절':'바닥을 우클릭하면 걷기 시작합니다')
  const caption=demo&&room.spawn?(moving?room.spawn.nickname+' 이동 중':room.peer?.moving?room.peer.nickname+' 이동 중':'대기 중')+' · 자동 시연':''
  const via=waypoints?' · 경유지 '+legs[0].number+(waypoints>1?'~'+legs.at(-2).number:'')+'번':''
  const final=legs.at(-1)?.number>1?' · 최종 목적지 '+legs.at(-1).number+'번':''
  const status=caption||(prompt||(paused?'일시 정지':message))+via+final+meters
  if(output.textContent!==status)output.textContent=status
  Object.assign(hud.dataset,{x,z,heading,moving,mode:rig.mode,steering:!!stick,waypoints,goal:legs.at(-1)?.point.join(',')||''})
  if(moving||stick||sprint.fraction<1||state.blending||canTurn&&(heading!==player.heading||facing!==direction))update()
 }
}
