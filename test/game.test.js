import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene} from 'three'
import {destinationMarkers} from '../src/game.js'
import {gamePlayer,size} from '../src/game-player.js'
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

test('Shift로 빠르게 추가한 지점을 순서대로 지나며 지난 지점만 제거한다',t=>{
 const tasks=mockPlans(t),{player,moveTo,advance,pause}=gamePlayer(()=>{})
 const speed=walkingSpeed(size)
 moveTo(160,0,true)
 moveTo(160,20,true)
 moveTo(180,20,true)
 assert.equal(tasks.length,1)
 assert.deepEqual(player.legs.map(l=>l.point),[[160,0],[160,20],[180,20]])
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
