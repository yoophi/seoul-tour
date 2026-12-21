import test from 'node:test'
import assert from 'node:assert/strict'
import {pick,inBox,formation,step,kinds,advance,passage,order,slack,roadIndex} from '../src/rts.js'
import {inside} from '../src/geography.js'

test('click picks the nearest unit within its screen radius, box picks everything inside',()=>{
 const points=[{x:10,y:10,r:4},{x:40,y:10,r:30},null,{x:200,y:200,r:4}]
 assert.equal(pick(points,12,11),0)
 assert.equal(pick(points,60,20),1)
 assert.equal(pick(points,120,120),-1)
 assert.deepEqual(inBox(points,{x:50,y:0},{x:0,y:50}),[0,1])
})

test('a mixed group gets distinct slots, cars ahead of people, one unit lands on the target',()=>{
 const people=Array.from({length:9},(_,i)=>({kind:'person',x:i,z:0}))
 const cars=Array.from({length:3},(_,i)=>({kind:'car',x:i*6,z:-10}))
 const target={x:0,z:100}
 const goals=formation([...people,...cars],target)
 assert.equal(goals.size,12)
 const keys=new Set([...goals.values()].map(g=>g.x.toFixed(2)+','+g.z.toFixed(2)))
 assert.equal(keys.size,12)
 const lastCar=Math.min(...cars.map(u=>goals.get(u).z)),firstPerson=Math.max(...people.map(u=>goals.get(u).z))
 assert.ok(firstPerson<lastCar-kinds.car.radius-kinds.person.radius,'people line up clear behind the cars when marching south')
 const one={kind:'person',x:5,z:5}
 assert.deepEqual(formation([one],target).get(one),target)
})

test('people and cars arrive, including a car told to go straight behind itself',()=>{
 for(const [kind,goal] of [['person',{x:30,z:-40}],['car',{x:0,z:-40}],['car',{x:3,z:-1}]]){
  const u={kind,x:0,z:0,yaw:0,goal}
  let t=0
  while(u.goal&&t<120){step(u,1/30);t+=1/30}
  assert.equal(u.goal,null,kind+' reaches '+JSON.stringify(goal))
  assert.ok(Math.hypot(u.x-goal.x,u.z-goal.z)<.1)
  assert.ok(t<(kind==='car'?20:40))
 }
 assert.ok(kinds.car.ring>kinds.person.ring)
})

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)-kinds[a.kind].radius-kinds[b.kind].radius
const run=(units,seconds)=>{for(let t=0;t<seconds;t+=1/30)advance(units,1/30)}

test('units never end up overlapping, even when sent to the same spot or through an idle crowd',()=>{
 const crowd=Array.from({length:12},(_,i)=>({kind:'person',x:(i%4)*1.2,z:Math.floor(i/4)*1.2+20,yaw:0,goal:null}))
 const walkers=Array.from({length:6},(_,i)=>({kind:'person',x:i,z:0,yaw:0}))
 const car={kind:'car',x:2,z:-8,yaw:0}
 const units=[...crowd,...walkers,car]
 for(const [u,g] of formation([...walkers,car],{x:2,z:40}))u.goal=g
 run(units,30)
 // A second order to the same point overlaps the first group's slots.
 for(const [u,g] of formation(crowd,{x:2,z:40}))u.goal=g
 run(units,40)
 for(const u of units)assert.equal(u.goal,null,'every order finishes or gives up')
 for(let i=0;i<units.length;i++)for(let j=i+1;j<units.length;j++)
  assert.ok(gap(units[i],units[j])>-.05,`units ${i} and ${j} overlap by ${-gap(units[i],units[j])}`)
})

test('a car making a U-turn is not mistaken for a blocked unit',()=>{
 const car={kind:'car',x:0,z:0,yaw:0,goal:{x:2,z:-30}}
 run([car],15)
 assert.ok(Math.hypot(car.x-2,car.z+30)<.1)
})

test('each unit moves at its own speed, falling back to its kind',()=>{
 const arrival=u=>{let t=0;while(u.goal&&t<60){step(u,1/30);t+=1/30}return t}
 const jog=arrival({kind:'person',speed:2.6,x:0,z:0,yaw:0,goal:{x:0,z:26}})
 const stroll=arrival({kind:'person',speed:1.1,x:0,z:0,yaw:0,goal:{x:0,z:26}})
 const plain=arrival({kind:'person',x:0,z:0,yaw:0,goal:{x:0,z:26}})
 assert.ok(Math.abs(jog-10)<.1&&Math.abs(stroll-26/1.1)<.1&&Math.abs(plain-26/kinds.person.speed)<.1)
 const fast=arrival({kind:'car',speed:13,x:0,z:0,yaw:0,goal:{x:0,z:200}})
 const slow=arrival({kind:'car',speed:6,x:0,z:0,yaw:0,goal:{x:0,z:200}})
 assert.ok(fast<slow*.6)
})

test('units route around buildings, stop at the shore and never stand in either',()=>{
 const wall=[[-20,10],[20,10],[20,12],[-20,12]]
 const depth=x=>x-40 // the river starts at x=40
 const room=r=>({person:passage([wall],depth,kinds.person.radius+r),car:passage([wall],depth,kinds.car.radius+r)})
 const clear=room(slack),stand=room(0)
 const free=(kind,p)=>stand[kind](p)
 const walker={kind:'person',x:0,z:0,yaw:0},car={kind:'car',x:-8,z:-6,yaw:0}
 assert.ok(order(walker,{x:0,z:30},clear.person))
 assert.ok(walker.path.length>0,'the straight line is blocked, so there are waypoints')
 assert.ok(order(car,{x:80,z:-6},clear.car),'a goal in shallow water snaps to the bank')
 const units=[walker,car]
 for(let t=0;t<60;t+=1/30){
  advance(units,1/30,free)
  for(const u of units)assert.ok(!inside([u.x,u.z],wall)&&u.x<40,`${u.kind} at ${u.x},${u.z}`)
 }
 assert.ok(Math.hypot(walker.x,walker.z-30)<.1&&!walker.goal)
 assert.ok(car.x>30&&car.x<=40-kinds.car.radius-slack+.01&&!car.goal)
 // Deep water: go as far as the bank instead of refusing.
 const wader={kind:'person',x:0,z:-20,yaw:0}
 assert.ok(order(wader,{x:300,z:-20},clear.person))
 run([wader],60)
 assert.ok(!wader.goal&&wader.x>40-kinds.person.radius-slack-2.01&&wader.x<40-kinds.person.radius-slack,`stopped at the bank, x=${wader.x}`)
 // Fully enclosed by water: nowhere to go.
 const island=passage([],()=>1,kinds.person.radius)
 assert.equal(order({kind:'person',x:0,z:0},{x:5,z:0},island),false)
})

test('cars keep to the road when it is a short detour, and cross open ground when it is not',()=>{
 const flat=passage([],()=>-99,kinds.car.radius+slack)
 const share=(points,onRoad)=>{
  let on=0,all=0
  for(let k=1;k<points.length;k++){
   const a=points[k-1],b=points[k],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z))
   for(let i=0;i<n;i++){all++;if(onRoad(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))on++}
  }
  return on/all
 }
 const near=roadIndex([[[[-100,-20],[100,-20]],10,'residential'],[[[-100,-5],[100,-5]],4,'footway']])
 const car={kind:'car',x:-60,z:0,yaw:0}
 assert.ok(order(car,{x:60,z:0},flat,near))
 const route=[{x:-60,z:0},car.goal,...car.path]
 assert.ok(route.some(p=>p.z<-15),'leaves the field for the road')
 assert.ok(share(route,near)>.6,'most of the trip is on the carriageway, not the footway')
 const far=roadIndex([[[[-100,-300],[100,-300]],10,'residential']])
 const other={kind:'car',x:-60,z:0,yaw:0}
 assert.ok(order(other,{x:60,z:0},flat,far))
 assert.ok([other.goal,...other.path].every(p=>Math.abs(p.z)<5),'drives straight across')
 const walker={kind:'person',x:-60,z:0,yaw:0}
 order(walker,{x:60,z:0},flat,near)
 assert.ok([walker.goal,...walker.path].every(p=>Math.abs(p.z)<1),'people ignore roads')
})
