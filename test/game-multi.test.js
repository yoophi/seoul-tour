import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera} from 'three'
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
  document:{createElement:()=>({style:{},setAttribute(){}}),addEventListener(){}},
  performance:{now:()=>100},window:{addEventListener(){}},localStorage:{getItem:()=>'a'.repeat(32)}
 }
 for(const [key,value] of Object.entries(globals)){
  const old=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{value,configurable:true})
  t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
 }
 const scene=new Scene(),player={},hud={dataset:{},append(){}}
 const camera=new PerspectiveCamera(65,1,.6,1530)
 const room=multiplayer({scene,player,hud,rig:{camera,setCharacter(){}},height:()=>5,update(){},stop(){}})
 socket.onopen()
 assert.deepEqual(sent.shift(),{id:'a'.repeat(32),nick:'하늘',showcase:false})
 socket.receive('welcome',{nickname:'하늘',character:'b',x:140,z:0,facing:0,distance:0,moving:false})
 return {socket,player,sent,hud,body:scene.children[0],frame:(now,moving=false)=>room.frame(now,moving,[])}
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
