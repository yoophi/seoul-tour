import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {stickVector,touchSelection} from '../src/game-touch.js'
import {steer,steeringMap} from '../src/game-steering.js'
import {gamePlayer,size} from '../src/game-player.js'
import {walkCamera} from '../src/walk-camera.js'
import {walkingSpeed} from '../src/walk-giant.js'
import {obstacles,walkingRadius} from '../src/walk-detour.js'

const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,actual+' != '+expected)
const magnitude=({x,y})=>Math.hypot(x,y)

test('기본 지도 탭은 경로를 바꾸지 않고 목적지는 유효한 바닥 탭 한 번만 받는다',()=>{
 const targets=[],modes=[]
 const selection=touchSelection((x,y,mode)=>{
  if(y<100)return false
  targets.push([x,y,mode])
  return true
 },mode=>modes.push(mode))
 selection.tap(20,300)
 assert.deepEqual(targets,[])
 selection.toggle('destination')
 selection.tap(20,10)
 assert.equal(selection.mode,'destination')
 selection.tap(50,230)
 selection.tap(90,310)
 assert.deepEqual(targets,[[50,230,'destination']])
 assert.deepEqual(modes,['destination','camera'])
 selection.toggle('destination')
 selection.toggle('destination')
 selection.tap(20,300)
 assert.equal(targets.length,1)
})

test('경유지는 연속 삽입하고 목적지 교체 또는 초기화하면 삽입을 멈춘다',()=>{
 const calls=[]
 const selection=touchSelection((...args)=>calls.push(args),()=>{})
 selection.toggle('insert')
 selection.tap(1,2)
 selection.tap(3,4)
 selection.toggle('destination')
 selection.tap(5,6)
 selection.toggle('insert')
 selection.reset()
 selection.tap(7,8)
 assert.deepEqual(calls,[[1,2,'insert'],[3,4,'insert'],[5,6,'destination']])
})

test('조이스틱은 가벼운 탭을 무시하고 드래그 길이에 따라 속도를 제한한다',()=>{
 assert.equal(magnitude(stickVector(0,0,40)),0)
 assert.equal(magnitude(stickVector(3,2,40)),0)
 close(magnitude(stickVector(0,22.4,40)),.5)
 const stick=stickVector(-60,80,40)
 close(stick.x,-.6)
 close(stick.y,.8)
})

function setup(mode){
 const {player}=gamePlayer(()=>{})
 const rig=walkCamera(new Scene())
 rig.enter()
 rig.height=size
 rig.mode=mode
 rig.tilt=90
 rig.follow(player,[],.5)
 return {player,rig}
}

for(const mode of ['first','rear','bird']){
 test(mode+' 시점에서 조이스틱은 화면 기준으로 이동하며 이동 방향이 카메라를 돌리지 않는다',()=>{
  const {player,rig}=setup(mode)
  const speed=walkingSpeed(size)
  const step=(x,y)=>{
   rig.follow(player,[],.5)
   assert.equal(steer(player,{x,y},rig.camera,()=>true,.1),true)
  }
  step(1,0)
  step(1,0)
  close(player.z,speed*.2)
  close(player.x,140)
  close(player.facing,Math.PI/2)
  step(0,-1)
  close(player.x,140+speed*.1)
  rig.look(Math.PI/.01,0)
  step(0,-1)
  close(player.z,speed*.3)
  step(1,0)
  close(player.x,140)
  close(player.heading,0)
  close(player.distance,speed*.5)
 })
}

test('건물 자료가 없으면 멈추고, 대각선 이동 중에는 벽을 따라 이동한다',()=>{
 const {player,rig}=setup('first')
 const wall=obstacles([[[193,-100],[220,-100],[220,100],[193,100]]],walkingRadius(size))
 for(const clear of [null,false,wall]){
  assert.equal(steer(player,{x:0,y:-1},rig.camera,clear,.1),false)
  assert.equal(player.distance,0)
 }
 assert.equal(steer(player,{x:.6,y:-.8},rig.camera,wall,.1),true)
 close(player.x,140)
 close(player.z,walkingSpeed(size)*.06)
})

test('직접 이동은 주변 15층 이상 건물만 확인하고 같은 타일을 재사용한다',async t=>{
 const original=globalThis.fetch
 t.after(()=>{globalThis.fetch=original})
 let calls=0
 const block=x=>[[x,0],[x+5,0],[x+5,5],[x,5]]
 globalThis.fetch=async()=>{
  calls++
  return {ok:true,json:async()=>({buildings:[[block(150),14],[block(300),15]]})}
 }
 let done
 const loaded=new Promise(resolve=>{done=resolve})
 const map=steeringMap(done)
 map.start(140,0)
 assert.equal(map.at(140,0),null)
 await loaded
 const clear=map.at(140,0)
 assert.ok(clear([140,0],[170,0]))
 assert.ok(!clear([140,0],[250,0]))
 map.start(145,0)
 assert.equal(calls,1)
})
