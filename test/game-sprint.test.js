import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gameSprint} from '../src/game-sprint.js'
import {desktopControls} from '../src/game-desktop.js'
import {walkingSpeed} from '../src/walk-giant.js'
import {size} from '../src/game-player.js'

const near=(value,expected)=>assert.ok(Math.abs(value-expected)<1e-8,value+' != '+expected)

test('150 m 보행 속도를 유지하고 뛰는 동안에만 1.8배 이동한다',()=>{
 const sprint=gameSprint(),speed=walkingSpeed(size)
 near(speed,1.35*Math.sqrt(150/1.6))
 let distance=0
 const move=dt=>{distance+=dt*speed;return true}
 sprint.step(1,move)
 near(distance,speed)
 sprint.hold('keyboard',true)
 sprint.step(2,move)
 near(distance,speed*4.6)
 near(sprint.fraction,2/3)
 sprint.hold('keyboard',false)
 sprint.step(.8,move)
 near(sprint.fraction,2/3)
 sprint.step(1,move)
 near(sprint.fraction,2/3+.25)
 sprint.hold('touch',true)
 sprint.step(.1,move)
 assert.equal(sprint.state,'running')
 near(distance,speed*6.58)
})

test('완전 소진 후에는 걷고, 완전히 회복한 뒤 새로 눌러야 뛴다',()=>{
 const sprint=gameSprint()
 let distance=0
 const move=dt=>{distance+=dt;return true}
 sprint.hold('keyboard',true)
 for(let i=0;i<60;i++)sprint.step(.1,move)
 assert.equal(sprint.fraction,0)
 assert.equal(sprint.state,'exhausted')
 near(distance,10.8)
 sprint.step(2.8,move)
 near(sprint.fraction,.5)
 sprint.hold('keyboard',false)
 sprint.hold('touch',true)
 sprint.step(1.9,move)
 assert.equal(sprint.state,'exhausted')
 sprint.step(.1,move)
 assert.equal(sprint.fraction,1)
 assert.equal(sprint.state,'release')
 sprint.step(1,move)
 near(distance,16.6)
 sprint.hold('touch',false)
 assert.equal(sprint.state,'ready')
 sprint.hold('touch',true)
 sprint.step(.1,move)
 assert.equal(sprint.state,'running')
})

test('정지·충돌 시 숨을 쓰지 않고 키와 버튼의 해제를 구분한다',()=>{
 const sprint=gameSprint()
 sprint.hold('touch',true)
 sprint.step(7,()=>false)
 assert.equal(sprint.fraction,1)
 sprint.hold('keyboard',true)
 sprint.hold('touch',false)
 sprint.step(3,()=>true)
 near(sprint.fraction,.5)
 sprint.step(2.8,()=>false)
 assert.equal(sprint.fraction,1)
 sprint.hold('keyboard',false)
 sprint.step(1,dt=>{assert.equal(dt,1);return true})
 assert.equal(sprint.state,'ready')
})

test('Space 짧게 누르면 일시 정지, 길게 누르면 뛰기, 포커스 이탈 시 해제',t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const previous=globalThis.window,events={},actions=[]
 globalThis.window={addEventListener(type,fn){events[type]=fn}}
 t.after(()=>{if(previous)globalThis.window=previous;else delete globalThis.window})
 desktopControls({addEventListener(){}},{pause:()=>actions.push('pause'),sprint:on=>actions.push(on)})
 const space={code:'Space',target:{closest:()=>null},preventDefault(){},timeStamp:0}
 events.keydown(space)
 events.keyup({...space,timeStamp:85})
 events.keydown(space)
 events.keydown({...space,repeat:true})
 t.mock.timers.tick(200)
 events.keyup({...space,timeStamp:300})
 assert.deepEqual(actions,['pause',true,false])
 events.keydown(space)
 events.blur()
 events.keyup({...space,timeStamp:30})
 events.keydown(space)
 t.mock.timers.tick(300)
 events.blur()
 events.keyup({...space,timeStamp:400})
 events.keydown({...space,target:{closest:()=>true}})
 t.mock.timers.tick(300)
 assert.deepEqual(actions,['pause',true,false,true,false])
})
