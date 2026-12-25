import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Raycaster,Scene,PerspectiveCamera} from 'three'
import {multiplayer} from '../src/game-multi.js'

function client(t){
 const sent=[]
 let socket
 class Socket {
  static OPEN=1
  readyState=1
  constructor(){socket=this}
  send(message){sent.push(JSON.parse(message))}
  receive(type,state){this.onmessage({data:JSON.stringify({type,state})})}
 }
 const globals={
  WebSocket:Socket,location:{protocol:'http:',host:'localhost',search:'?nick=하늘'},
  document:{createElement:()=>({style:{},setAttribute(){},append(...children){this.children=children}}),addEventListener(){}},
  performance:{now:()=>100},window:{addEventListener(){}},localStorage:{getItem:()=>'a'.repeat(32)}
 }
 for(const [key,value] of Object.entries(globals)){
  const old=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{value,configurable:true})
  t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
 }
 const scene=new Scene(),player={},hud={dataset:{},append(status,label){this.label=label}}
 const camera=new PerspectiveCamera(65,1,.6,1530)
 const room=multiplayer({scene,player,hud,rig:{camera,setCharacter(){}},height:()=>5,update(){},stop(){}})
 socket.onopen()
 assert.deepEqual(sent.shift(),{id:'a'.repeat(32),nick:'하늘',showcase:false})
 socket.receive('welcome',{nickname:'하늘',character:'b',x:140,z:0,facing:0,distance:0,moving:false})
 return {socket,player,sent,hud,scene,camera,room,ring:scene.children[1],body:scene.children[0],frame:(now,moving=false)=>room.frame(now,moving,[],.05)}
}

test('짧은 이동도 도착 좌표를 보내며 연속 이동은 100 ms 간격으로 전송한다',t=>{
 const {player,sent,frame}=client(t)
 frame(0)
 assert.equal(sent.length,0)
 player.x+=.75
 player.distance+=.75
 frame(10)
 frame(20)
 assert.equal(sent.length,1)
 assert.equal(sent[0].x,140.75)
 player.facing=1
 frame(30,true)
 frame(80,true)
 frame(130,true)
 frame(140)
 assert.deepEqual(sent.map(p=>[p.seq,p.moving]),[[1,false],[2,true],[3,true],[4,false]])
 assert.equal(sent.at(-1).facing,1)
})

test('상대 좌표를 보간하고 퇴장 시 모델과 위치를 숨긴다',t=>{
 const {socket,body,hud,frame}=client(t)
 const state={nickname:'한강',character:'l',x:350,z:0,facing:Math.PI,distance:0,moving:false,seq:0}
 socket.receive('peer',state)
 frame(performance.now())
 assert.deepEqual(body.position.toArray(),[350,5,0])
 socket.receive('peer',{...state,z:10,distance:10,seq:1})
 const now=performance.now()
 frame(now+40)
 assert.equal(body.position.z,4)
 frame(now+120)
 assert.equal(body.position.z,10)
 assert.equal(JSON.parse(hud.dataset.peer).nickname,'한강')
 socket.receive('left')
 assert.equal(body.visible,false)
 assert.equal(hud.dataset.peer,undefined)
})

test('상대방도 방향이 바뀔 때 즉시 꺾이지 않고 정지 후에도 회전을 마친다',t=>{
 const {socket,body,frame}=client(t)
 const peer={nickname:'한강',character:'l',x:350,z:0,facing:0,distance:0,moving:false,seq:0}
 socket.receive('peer',peer)
 frame(100)
 const initial=body.rotation.y
 socket.receive('peer',{...peer,facing:Math.PI/2,seq:1})
 frame(150)
 assert.ok(body.rotation.y<initial&&body.rotation.y>initial-Math.PI/2)
 for(let now=200;now<=2000;now+=50)frame(now)
 assert.equal(body.rotation.y,-Math.PI)
})

test('상대 선택 원과 이름 위 거리는 두 사람의 위치를 따르고 퇴장 시 초기화된다',t=>{
 const {socket,player,scene,camera,room,ring,frame,hud,sent}=client(t)
 const peer={nickname:'한강',character:'l',x:350,z:0,facing:Math.PI,distance:0,moving:false,seq:0}
 const [range,name]=hud.label.children
 camera.position.set(140,131,0)
 camera.lookAt(350,80,0)
 camera.updateMatrixWorld()
 socket.receive('peer',peer)
 frame(100)
 scene.updateMatrixWorld()
 const ray=new Raycaster()
 ray.setFromCamera({x:0,y:0},camera)
 room.select(ray,()=>true)
 assert.equal(ring.visible,false)
 room.select(ray,()=>false)
 frame(101)
 assert.equal(ring.visible,true)
 assert.deepEqual(ring.position.toArray(),[350,6,0])
 assert.equal(range.textContent,'210 m')
 assert.equal(name.textContent,'한강')
 assert.equal(sent.length,0)
 player.x=150
 frame(102)
 assert.equal(range.textContent,'200 m')
 socket.receive('peer',{...peer,x:370,seq:1})
 frame(150)
 assert.equal(range.textContent,'210 m')
 assert.deepEqual(ring.position.toArray(),[360,6,0])
 frame(200)
 assert.equal(range.textContent,'220 m')
 scene.updateMatrixWorld()
 room.select(ray,()=>false)
 assert.equal(ring.visible,false)
 room.select(ray,()=>false)
 assert.equal(ring.visible,true)
 ray.setFromCamera({x:.99,y:.99},camera)
 room.select(ray,()=>false)
 assert.equal(ring.visible,false)
 ray.setFromCamera({x:0,y:0},camera)
 room.select(ray,()=>false)
 socket.receive('left')
 assert.equal(ring.visible,false)
 assert.equal(range.hidden,true)
 socket.receive('peer',peer)
 frame(210)
 assert.equal(ring.visible,false)
})
