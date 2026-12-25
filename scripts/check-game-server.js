// Run with bun scripts/check-game-server.js. Use an isolated room on loopback.
import assert from 'node:assert/strict'
import {gameServer} from './game-server.js'

const server=gameServer(0,'127.0.0.1')
const origin='http://127.0.0.1:'+server.port
const sockets=[]
function join(id,nick,showcase=false){
 const ws=new WebSocket(origin.replace('http:','ws:')+'/ws',{headers:{Origin:origin}})
 sockets.push(ws)
 const queue=[],waiting=[]
 function push(data){
  if(waiting.length)waiting.shift()(data)
  else queue.push(data)
 }
 const send=obj=>ws.send(JSON.stringify(obj))
 ws.onopen=()=>send({id:id.repeat(32),nick,showcase})
 ws.onmessage=e=>push(JSON.parse(e.data))
 ws.onclose=e=>push({type:'closed',code:e.code})
 return {send,close:()=>ws.close(),read:()=>queue.length?queue.shift():new Promise(resolve=>waiting.push(resolve))}
}

const timeout=setTimeout(()=>{console.error('Room test timed out');process.exit(1)},8000)
try{
 assert.equal((await fetch(origin+'/?demo=game&multi=1')).status,200)
 assert.equal((await fetch(origin+'/ws',{headers:{Origin:'http://example.invalid'}})).status,403)
 const a=join('a','서울')
 const first=await a.read()
 assert.equal(first.type,'welcome')
 assert.equal(first.state.nickname,'서울')
 assert.equal((await join('a').read()).code,4001)
 const b=join('b','서울')
 const second=await b.read()
 assert.equal(second.type,'welcome')
 assert.notEqual(first.state.nickname,second.state.nickname)
 assert.notEqual(first.state.x,second.state.x)
 assert.deepEqual((await a.read()).state,second.state)
 assert.deepEqual((await b.read()).state,first.state)
 assert.equal((await join('c').read()).code,4002)
 assert.equal((await join('a','중복',true).read()).code,4001)
 const demoA=join('d','시연1',true)
 assert.equal((await demoA.read()).type,'welcome')
 const demoB=join('e','시연2',true)
 assert.equal((await demoB.read()).type,'welcome')
 assert.equal((await demoA.read()).state.nickname,'시연2')
 assert.equal((await demoB.read()).state.nickname,'시연1')
 demoA.send({seq:1,x:140,z:15,distance:15,facing:0,moving:true})
 assert.equal((await demoB.read()).state.z,15)
 // Any leaked presentation packet will break the next play-room assertion.
 for(const [from,to,initial] of [[a,b,first.state],[b,a,second.state]]){
  const move={...initial,seq:1,z:7,distance:7,moving:true}
  from.send({...move,nickname:'forged'})
  assert.deepEqual(await to.read(),{type:'peer',state:move})
  from.send({...move,seq:0,z:12})
  from.send({...move,seq:2,x:null})
  const stopped={...move,seq:3,moving:false}
  from.send(stopped)
  assert.deepEqual(await to.read(),{type:'peer',state:stopped})
 }
 b.close()
 assert.deepEqual(await a.read(),{type:'left'})
 demoA.close()
 assert.deepEqual(await demoB.read(),{type:'left'})
 const c=join('c')
 assert.ok((await c.read()).state.nickname)
 assert.equal((await c.read()).state.z,7)
 assert.equal((await a.read()).type,'peer')
 console.log('PASS · 시연과 플레이 방 분리, 2인 참가, 닉네임, 중복 탭·정원 제한, 양방향 이동·정지, 순서 검사, 퇴장과 재입장')
}finally{
 clearTimeout(timeout)
 for(const ws of sockets)ws.close()
 server.stop(true)
}
