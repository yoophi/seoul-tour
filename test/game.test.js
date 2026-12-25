import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {OrthographicCamera,Scene} from 'three'
import {destinationMarkers} from '../src/game.js'
import {desktopControls} from '../src/game-desktop.js'
import {gamePlayer,size,turnTowards} from '../src/game-player.js'
import {obstacles,walkingRadius} from '../src/walk-detour.js'
import {walkingSpeed} from '../src/walk-giant.js'

function mockPlans(t){
 const tasks=[]
 const previous=globalThis.Worker
 t.after(()=>{if(previous)globalThis.Worker=previous;else delete globalThis.Worker})
 globalThis.Worker=class {
  postMessage(data){this.data=data;tasks.push(this)}
  terminate(){this.cancelled=true}
  finish(path=this.data.points){this.onmessage({data:{path,marks:[0,path.length-1]}})}
 }
 return tasks
}

test('게임 모드는 150 m로 시작하고 일반 우클릭은 마지막 목적지만 따라간다',t=>{
 const tasks=mockPlans(t)
 const {player,moveTo,advance,pause,stop}=gamePlayer(()=>{})
 assert.equal(size,150)
 moveTo(300,0)
 assert.equal(tasks[0].data.minFloors,15)
 tasks[0].finish()
 advance(1)
 assert.equal(player.x,140+walkingSpeed(150))
 const x=player.x
 moveTo(450,0)
 advance(2)
 assert.equal(player.x,x)
 moveTo(x,50)
 assert.equal(tasks[1].cancelled,true)
 tasks[2].finish()
 tasks[1].finish()
 pause()
 advance(1)
 assert.equal(player.z,0)
 pause()
 advance(1)
 assert.ok(player.z>0)
 assert.equal(player.x,x)
 advance(5)
 assert.equal(player.z,50)
 assert.equal(player.trail,null)
 moveTo(x,80)
 stop()
 tasks[3].finish()
 assert.equal(player.trail,null)
})

function desktopGame(t){
 const tasks=mockPlans(t),game=gamePlayer(()=>{})
 const {moveTo,insertWaypoint}=game
 const events={},canvas={
  addEventListener(type,fn){events[type]=fn},
  setPointerCapture(){},hasPointerCapture(){return true}
 }
 const old=globalThis.window
 globalThis.window={addEventListener:canvas.addEventListener}
 t.after(()=>{if(old)globalThis.window=old;else delete globalThis.window})
 const looks=[]
 desktopControls(canvas,{look:(...delta)=>looks.push(delta),target(x,z,mode){
  if(mode==='insert')insertWaypoint(x,z)
  else if(mode==='append')moveTo(x,z,true)
  else if(mode==='destination')moveTo(x,z)
  else assert.fail(mode)
 }})
 function click(x,z,button,shiftKey){
  const event={clientX:x,clientY:z,button,shiftKey,preventDefault(){}}
  events.pointerdown(event)
  events.pointerup(event)
  if(button===2)events.contextmenu(event)
 }
 return {...game,tasks,events,click,looks}
}

test('N은 이전 목적지를 경유지로 바꾸고 Shift는 마지막 앞에 넣고 우클릭은 모두 교체한다',t=>{
 const {player,tasks,events,click,advance,looks}=desktopGame(t)
 const n={code:'KeyN'}
 const route=()=>player.legs.map(l=>[l.number,...l.point])
 click(160,0,2)
 tasks[0].finish()
 const walk=m=>advance(m/walkingSpeed(size))
 walk(5)
 events.keydown(n)
 click(160,20,0)
 click(200,20,0)
 events.keyup(n)
 click(180,20,0,true)
 assert.equal(player.progress,5)
 assert.deepEqual(route(),[[1,160,0],[2,160,20],[3,180,20],[4,200,20]])
 for(const i of [1,2,3])tasks[i].finish()
 for(const [meters,x,z] of [[15,160,0],[20,160,20],[20,180,20],[20,200,20]]){
  walk(meters)
  assert.deepEqual([player.x,player.z],[x,z])
 }
 assert.equal(player.message,'도착')
 click(220,20,2)
 events.keydown(n)
 events.pointerdown({button:0,clientX:50,clientY:40,altKey:true})
 events.pointermove({clientX:55,clientY:50})
 events.pointerup({button:0,clientX:55,clientY:50})
 assert.deepEqual(looks,[[5,10]])
 click(240,20,0)
 click(260,20,0)
 assert.deepEqual(route(),[[1,220,20],[2,240,20],[3,260,20]])
 click(280,20,2)
 tasks[4].finish()
 assert.equal(tasks[4].cancelled,true)
 events.keyup(n)
 click(310,0,0)
 events.keydown(n)
 events.blur()
 click(320,0,0)
 assert.deepEqual(route(),[[1,280,20]])
})

test('우클릭 이동 중 Shift 클릭은 좌우 버튼 모두 목적지 앞에 삽입한다',t=>{
 const {player,tasks,click,advance}=desktopGame(t)
 click(200,0,2,false)
 tasks[0].finish()
 const walk=m=>advance(m/walkingSpeed(size))
 walk(10)
 click(150,20,0,true)
 click(180,20,2,true)
 assert.deepEqual(tasks[1].data.points,[[150,0],[150,20]])
 assert.deepEqual(player.legs.map(l=>[l.number,...l.point]),[[1,150,20],[2,180,20],[3,200,0]])
 tasks[1].finish()
 tasks[2].finish()
 tasks[3].finish()
 walk(20)
 assert.deepEqual([player.x,player.z],[150,20])
 assert.deepEqual(player.legs.map(l=>l.number),[2,3])
 walk(30)
 assert.deepEqual([player.x,player.z],[180,20])
 assert.deepEqual(player.legs.map(l=>l.number),[3])
 walk(40)
 assert.deepEqual([player.x,player.z],[200,0])
 assert.equal(player.message,'도착')
 click(270,0,2,false)
 click(240,10,0,true)
 click(260,35,2,false)
 assert.deepEqual(player.legs.map(l=>[l.number,...l.point]),[[1,260,35]])
})

test('연속 계획한 지점을 순서대로 지나며 지난 지점만 제거한다',t=>{
 const tasks=mockPlans(t),{player,moveTo,advance,pause}=gamePlayer(()=>{})
 const speed=walkingSpeed(size)
 moveTo(160,0,true)
 moveTo(160,20,true)
 moveTo(180,20,true)
 assert.equal(tasks.length,1)
 assert.deepEqual(player.legs.map(l=>l.point),[[160,0],[160,20],[180,20]])
 assert.deepEqual(player.legs.map(l=>l.number),[1,2,3])
 tasks[0].finish()
 advance(10/speed)
 assert.equal(player.x,150)
 assert.equal(player.legs.length,3)
 assert.deepEqual(tasks[1].data.points,[[160,0],[160,20]])
 tasks[1].finish()
 tasks[2].finish()
 advance(15/speed)
 assert.equal(player.x,160)
 assert.equal(player.z,5)
 assert.deepEqual(player.legs.map(l=>l.point),[[160,20],[180,20]])
 pause()
 moveTo(190,20,true)
 assert.deepEqual(player.legs.map(l=>l.number),[2,3,4])
 tasks[3].finish()
 advance(1)
 assert.equal(player.z,5)
 pause()
 advance(17/speed)
 assert.equal(player.x,162)
 assert.equal(player.z,20)
 advance(10)
 assert.equal(player.x,190)
 assert.equal(player.legs.length,0)
 assert.equal(player.distance,70)
})

test('경유지 번호는 통과한 순서대로 사라지고 새 경로는 1부터 다시 시작한다',t=>{
 const tasks=mockPlans(t),{player,moveTo,advance}=gamePlayer(()=>{})
 const nodes=[]
 const labels={
  ownerDocument:{createElement:()=>({style:{},classList:{toggle(key,on){this[key]=on}},
   remove(){nodes.splice(nodes.indexOf(this),1)}})},
  append(node){nodes.push(node)}
 }
 const camera=new OrthographicCamera(-300,300,300,-300,1,800)
 camera.position.set(150,400,0)
 camera.up.set(0,0,-1)
 camera.lookAt(150,0,0)
 camera.updateMatrixWorld()
 const draw=destinationMarkers(new Scene(),labels)
 const render=()=>draw(player.legs,()=>0,camera)
 const visible=()=>nodes.filter(n=>!n.hidden).map(n=>n.textContent)
 for(const key of ['innerWidth','innerHeight']){
  const old=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{value:600,configurable:true})
  t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
 }
 for(const x of [150,160,170,180]){
  moveTo(x,0,true)
  tasks.at(-1).finish()
  render()
  if(x===150)assert.deepEqual(visible(),[])
  assert.equal(nodes.at(-1).ariaLabel,'최종 목적지 '+nodes.length+'번')
  if(nodes.length>1)assert.equal(nodes.at(-2).ariaLabel,'경유지 '+(nodes.length-1)+'번')
 }
 assert.deepEqual(visible(),['1','2','3','4'])
 assert.equal(new Set(nodes.map(n=>n.style.top)).size,4)
 assert.deepEqual(nodes.map(n=>n.classList.final),[false,false,false,true])
 advance(10/walkingSpeed(size))
 render()
 assert.deepEqual(visible(),['2','3','4'])
 advance(20/walkingSpeed(size))
 render()
 assert.deepEqual(visible(),['4'])
 moveTo(310,0)
 render()
 assert.deepEqual(visible(),[])
 assert.equal(nodes.length,1)
 moveTo(340,0,true)
 render()
 assert.deepEqual(visible(),['1','2'])
})

test('경유지는 클릭 순서대로 목적지 앞에 넣고 목적지 추가는 마지막에 붙인다',t=>{
 const tasks=mockPlans(t),{player,moveTo,insertWaypoint,advance}=gamePlayer(()=>{})
 const stops=()=>player.legs.map(l=>[l.number,...l.point])
 insertWaypoint(150,0)
 assert.equal(tasks.length,0)
 moveTo(180,0)
 insertWaypoint(150,0)
 assert.ok(tasks[0].cancelled)
 tasks[0].finish()
 insertWaypoint(160,0)
 insertWaypoint(160,0)
 insertWaypoint(180,0)
 assert.deepEqual(stops(),[[1,150,0],[2,160,0],[3,180,0]])
 assert.equal(tasks.length,2)
 tasks[1].finish()
 tasks[2].finish()
 assert.deepEqual(tasks[3].data.points,[[160,0],[180,0]])
 tasks[3].finish()
 advance(12/walkingSpeed(size))
 const progress=player.progress,trail=player.trail
 insertWaypoint(170,0)
 moveTo(190,0,true)
 assert.equal(player.trail,trail)
 assert.equal(player.progress,progress)
 assert.deepEqual(stops(),[[2,160,0],[3,170,0],[4,180,0],[5,190,0]])
 for(const i of [4,5,6]){
  const x=120+i*10
  assert.deepEqual(tasks[i].data.points,[[x,0],[x+10,0]])
  assert.equal(tasks[i].data.minFloors,15)
  tasks[i].finish()
 }
 advance(50/walkingSpeed(size))
 assert.equal(player.x,190)
 assert.equal(player.distance,50)
 assert.equal(player.legs.length,0)
})

test('마지막 구간 중간에 삽입하면 현재 위치에서 재계산하고 일시 정지와 기존 도착점을 유지한다',t=>{
 const tasks=mockPlans(t),{player,moveTo,insertWaypoint,advance,pause}=gamePlayer(()=>{})
 moveTo(150,0)
 moveTo(200,0,true)
 tasks[0].finish()
 tasks[1].finish([[150,0],[195,0]])
 advance(20/walkingSpeed(size))
 pause()
 insertWaypoint(175,10)
 assert.deepEqual(tasks[2].data.points,[[160,0],[175,10]])
 assert.equal(player.progress,0)
 tasks[2].finish([[160,0],[170,10]])
 assert.deepEqual(tasks[3].data.points,[[170,10],[195,0]])
 assert.deepEqual(player.legs.map(l=>l.number),[2,3])
 advance(10)
 assert.equal(player.x,160)
 pause()
 advance(2)
 assert.deepEqual([player.x,player.z],[170,10])
 assert.deepEqual(player.legs.map(l=>l.number),[3])
 insertWaypoint(180,20)
 assert.ok(tasks[3].cancelled)
 tasks[3].finish()
 tasks[4].finish()
 tasks[5].finish()
 advance(10)
 assert.deepEqual([player.x,player.z],[195,0])
 assert.equal(player.message,'도착')
})

test('도달 불가능한 경유지만 제외하고 기존 목적지로 다시 계획한다',t=>{
 const tasks=mockPlans(t),{player,moveTo,insertWaypoint,advance}=gamePlayer(()=>{})
 moveTo(150,0)
 moveTo(200,0,true)
 tasks[0].finish()
 insertWaypoint(180,20)
 advance(1)
 tasks[2].onmessage({data:{error:'우회 불가'}})
 assert.deepEqual(player.legs.map(l=>[l.number,l.point]),[[2,[200,0]]])
 assert.deepEqual(tasks[3].data.points,[[150,0],[200,0]])
 moveTo(180,10)
 tasks[3].finish()
 assert.deepEqual(player.legs.map(l=>[l.number,l.point]),[[1,[180,10]]])
})

test('경유지를 향해 미리 회전해도 이동 좌표는 직각 경로와 정확한 통과점을 유지한다',t=>{
 const tasks=mockPlans(t),{player,moveTo,advance}=gamePlayer(()=>{})
 moveTo(160,0)
 moveTo(160,20,true)
 tasks[0].finish()
 tasks[1].finish()
 const step=meters=>advance(meters/walkingSpeed(size))
 step(17)
 assert.deepEqual([player.x,player.z],[157,0])
 assert.ok(player.heading>0&&player.heading<Math.PI/4)
 step(3)
 assert.deepEqual([player.x,player.z],[160,0])
 step(2)
 assert.equal(player.x,160)
 assert.ok(Math.abs(player.z-2)<1e-9)
 assert.equal(player.heading,Math.PI/2)
})

test('회전은 ±180° 경계를 짧게 건너고 프레임당 회전량을 제한한다',()=>{
 const rad=Math.PI/180
 const wrapped=turnTowards(179*rad,-179*rad,.05)
 assert.ok(wrapped>179*rad&&wrapped<181*rad)
 assert.equal(turnTowards(0,Math.PI,0),0)
 let angle=0
 for(let i=0;i<90;i++){
  const next=turnTowards(angle,-Math.PI/2,1/60)
  assert.ok(next<=angle&&angle-next<=3*rad+1e-10)
  angle=next
 }
 assert.equal(angle,-Math.PI/2)
})

test('경유지를 지날 때마다 해당 원만 장면에서 제거하고 최종 목적지는 도착까지 유지한다',t=>{
 const tasks=mockPlans(t),{player,moveTo,advance}=gamePlayer(()=>{})
 const scene=new Scene(),draw=destinationMarkers(scene)
 const render=()=>draw(player.legs,()=>0)
 for(const x of [150,160,170]){
  moveTo(x,0,true)
  tasks.at(-1).finish()
 }
 render()
 const [first,second,goal]=scene.children
 assert.equal(scene.children.length,3)
 const step=10/walkingSpeed(size)
 advance(step)
 render()
 assert.equal(first.parent,null)
 assert.deepEqual(scene.children,[second,goal])
 assert.equal(second.position.x,160)
 assert.equal(goal.position.x,170)
 advance(step)
 render()
 assert.equal(second.parent,null)
 assert.deepEqual(scene.children,[goal])
 advance(step)
 render()
 assert.equal(scene.children.length,0)
})

test('우회 중 추가한 구간은 보정된 도착점에서 시작하며 우클릭으로 전체를 교체한다',t=>{
 const tasks=mockPlans(t),{player,moveTo,advance,stop}=gamePlayer(()=>{})
 moveTo(240,0)
 moveTo(280,30,true)
 tasks[0].finish([[140,0],[155,-20],[230,0]])
 assert.deepEqual(tasks[1].data.points,[[230,0],[280,30]])
 assert.deepEqual(player.legs.map(l=>l.point),[[230,0],[280,30]])
 advance(1)
 const here=[player.x,player.z]
 moveTo(260,20)
 assert.equal(tasks[1].cancelled,true)
 assert.deepEqual(tasks[2].data.points,[here,[260,20]])
 tasks[2].finish()
 tasks[1].finish()
 assert.deepEqual(player.legs.map(l=>l.point),[[260,20]])
 moveTo(290,30,true)
 stop()
 tasks[3].finish()
 assert.equal(player.legs.length,0)
})

test('다음 구간이 늦게 준비되면 경유지에서 기다렸다가 이어 걷는다',t=>{
 const tasks=mockPlans(t),{player,moveTo,advance}=gamePlayer(()=>{})
 moveTo(150,0)
 tasks[0].finish()
 moveTo(160,0,true)
 advance(2)
 assert.equal(player.x,150)
 assert.equal(player.trail,null)
 assert.equal(player.legs.length,1)
 tasks[1].finish()
 advance(2)
 assert.equal(player.x,160)
 assert.equal(player.message,'도착')
})

test('게임 경로 워커가 14층을 통과하고 15층부터 우회한다',async t=>{
 let result,buildings
 globalThis.self={postMessage:r=>{result=r}}
 t.after(()=>{delete globalThis.self})
 t.mock.method(globalThis,'fetch',async url=>new Response(JSON.stringify({
  buildings:url.startsWith('./map.json')?buildings:[]
 })))
 await import('../src/walk-worker.js')
 async function plan(points){
  await self.onmessage({data:{points,height:size,minFloors:15}})
  return result
 }
 const points=[[140,0],[380,0]],block=[[245,-10],[265,-10],[265,10],[245,10]]
 buildings=[[block,14]]
 assert.deepEqual((await plan(points)).path,points)
 buildings=[[block,15]]
 const clear=obstacles([block],walkingRadius(size))
 const route=await plan(points)
 assert.ok(route.adjusted)
 assert.deepEqual(route.path.at(-1),points[1])
 for(let i=1;i<route.path.length;i++)assert.ok(clear(route.path[i-1],route.path[i]))
 assert.ok((await plan([[255,0],[380,0]])).error)
 const nearby=await plan([[140,0],[255,0]])
 assert.ok(nearby.adjusted&&clear(nearby.path.at(-1)))

 buildings=JSON.parse(readFileSync('dist/map.json')).buildings
 const real=obstacles(buildings.filter(b=>b[1]>=15).map(b=>b[0]),walkingRadius(size))
 const actual=[[140,0],[210,-750]]
 assert.equal(real(...actual),false)
 const {path}=await plan(actual)
 assert.deepEqual(path.at(-1),actual[1])
 for(let i=1;i<path.length;i++)assert.ok(real(path[i-1],path[i]))
})
