import {DoubleSide,Group,Mesh,MeshBasicMaterial,RingGeometry,Vector3} from 'three'
import {gameAvatar,size,turnTowards} from './game-player.js'
import {floorHeight} from './walk-camera.js'

function browserId(){
 const key='metro.game.browser'
 const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
 try{
  const saved=localStorage.getItem(key)
  if(saved&&/^[0-9a-f]{32}$/.test(saved))return saved
  localStorage.setItem(key,id)
 }catch{}
 return id
}

function selectionRing(){
 const ring=new Group()
 ring.rotation.x=-Math.PI/2
 ring.visible=false
 for(const [inner,outer,color,order] of [[43,52,0x422e12,18],[45,50,0xffda57,19]]){
  const material=new MeshBasicMaterial({color,side:DoubleSide,transparent:true,depthTest:false,depthWrite:false})
  const band=new Mesh(new RingGeometry(inner,outer,80),material)
  band.renderOrder=order
  ring.add(band)
 }
 return ring
}

export function multiplayer({scene,rig,player,hud,update,height,stop,showcase=false}){
 const label=document.createElement('span'),status=document.createElement('span')
 const range=document.createElement('strong'),name=document.createElement('span')
 range.hidden=true
 label.append(range,name)
 label.className='peerName'
 status.className='roomStatus'
 status.setAttribute('role','status')
 hud.append(status,label)
 const avatar=gameAvatar(),point=new Vector3(),ring=selectionRing()
 avatar.resize(size)
 avatar.body.visible=false
 scene.add(avatar.body,ring)
 label.hidden=true
 const id=browserId(),nick=new URLSearchParams(location.search).get('nick')
 let socket,timer,me,peer,previous,received,shown,seq=0,lastSent=0,lastState
 function display(){
  status.textContent=me.nickname+' (나) · '+(peer?peer.nickname+' (상대)':'상대 대기 중')
 }
 function select(active){
  ring.visible=active
  range.hidden=!active
  label.className=active?'peerName selected':'peerName'
  if(!active)range.textContent=''
  update()
 }
 function clearPeer(){
  peer=previous=shown=null
  select(false)
  label.hidden=true
  avatar.body.visible=false
  delete hud.dataset.peer
 }
 function connect(){
  status.textContent='2인 게임 연결 중…'
  const ws=socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws')
  ws.onopen=()=>ws.send(JSON.stringify({id,nick,showcase}))
  ws.onmessage=e=>{
   if(ws!==socket)return
   const {type,state}=JSON.parse(e.data)
   if(type==='welcome'){
    me=lastState=state
    Object.assign(player,{x:me.x,z:me.z,heading:me.facing,facing:undefined,distance:0,message:''})
    rig.setCharacter(me.character)
   }else if(type==='peer'){
    previous=shown
    peer=state
    received=performance.now()
    avatar.setCharacter(peer.character)
    if(name.textContent!==peer.nickname)name.textContent=peer.nickname
   }else if(type==='left')clearPeer()
   display()
   update()
  }
  ws.onclose=e=>{
   if(ws!==socket)return
   me=null
   stop()
   clearPeer()
   if(e.code===4001)status.textContent='이미 이 브라우저에서 참가 중입니다'
   else if(e.code===4002)status.textContent='2명 모두 참가 중입니다 · 빈자리 대기 중'
   else status.textContent='연결 끊김 · 재연결 중'
   if(e.code!==4001)timer=setTimeout(connect,3000)
  }
 }
 function publish(moving,now){
  if(!me||socket?.readyState!==WebSocket.OPEN)return
  const {x,z,heading,facing=heading,distance}=player
  // A short leg can start and finish within one frame. Publish its endpoint
  // even when there was no intermediate "moving" update.
  if(moving&&lastState.moving&&now-lastSent<100)return
  if(!moving&&!lastState.moving&&x===lastState.x&&z===lastState.z&&
     facing===lastState.facing&&distance===lastState.distance)return
  lastState={x,z,facing,distance,moving,seq:++seq}
  socket.send(JSON.stringify(lastState))
  lastSent=now
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)publish(false,performance.now())
  else update()
 })
 window.addEventListener('pagehide',()=>{clearTimeout(timer);socket?.close();socket=null})
 window.addEventListener('pageshow',e=>{if(e.persisted){me=null;clearPeer();stop();connect()}})
 connect()
 return {
  get joined(){return !!me},
  get spawn(){return me},
  get peer(){return peer},
  select(ray,blocked){
   if(!shown)return
   const hit=ray.intersectObject(avatar.body).find(h=>h.object.visible)
   select(!ring.visible&&!!hit&&!blocked(hit))
  },
  frame(now,moving,floors,dt){
   publish(moving&&!document.hidden,now)
   if(!peer)return
   const t=previous?Math.max(0,Math.min(1,(now-received)/100)):1
   const lerp=k=>t===1?peer[k]:previous[k]+(peer[k]-previous[k])*t
   const facing=turnTowards(shown?.facing??peer.facing,peer.facing,dt)
   shown={x:lerp('x'),z:lerp('z'),distance:lerp('distance'),facing}
   const {x,z,distance}=shown,y=floorHeight(floors,x,z)??height(x,z)
   avatar.body.position.set(x,y,z)
   avatar.body.rotation.y=-Math.PI/2-facing
   avatar.body.visible=true
   avatar.move(distance,peer.moving)
   if(ring.visible){
    ring.position.set(x,y+1,z)
    const meters=Math.round(Math.hypot(x-player.x,z-player.z))+' m'
    if(range.textContent!==meters)range.textContent=meters
   }
   point.set(x,y+size+6,z).project(rig.camera)
   // The head can be outside the viewport while the torso is still visible.
   if(ring.visible&&point.y>1)point.set(x,y+size*.5,z).project(rig.camera)
   label.hidden=Math.abs(point.z)>1||Math.abs(point.x)>1||Math.abs(point.y)>1
   if(!label.hidden){
    const left=(point.x+1)*50+'%',top=(1-point.y)*50+'%'
    label.style.left=ring.visible?'clamp(18vw,'+left+',82vw)':left
    label.style.top=ring.visible?'max(var(--peer-top),'+top+')':top
   }
   hud.dataset.peer=JSON.stringify({nickname:peer.nickname,x,z,distance,moving:peer.moving,seq:peer.seq})
   if(t<1||facing!==peer.facing)update()
  }
 }
}
