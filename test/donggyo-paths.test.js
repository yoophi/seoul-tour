import test from 'node:test'
import assert from 'node:assert/strict'
import {inside} from '../src/geography.js'
import {transferPlan,transferAt} from '../src/school-transfer.js'
import {field} from '../src/neighbourhood-ground.js'
import {entrancePlan,walkerAt,speed} from '../src/donggyo-paths.js'
import schools from '../scripts/school-sites.json' with {type:'json'}
import directory from '../src/school-directory.json' with {type:'json'}
import areas from '../src/education-areas.json' with {type:'json'}

const school=directory.findIndex(([id])=>id==='B000001934')
const [court]=schools.c.fields.find(f=>f[4].includes(school))
const [boundary]=areas.areas.find(([p])=>inside([-60,-280],p))
const fence=areas.edges.find(line=>line.some(([x,z])=>x===-88.6&&z===-247.6))
const point=({x,z})=>[x,z]
function seeded(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32)
}

test('Donggyo starts 1,000 outside, passes through the south opening and fills unique court positions',()=>{
 const {people,duration}=entrancePlan(seeded(17))
 assert.equal(people.length,1000)
 assert.ok(Number.isInteger(duration))
 const starts=new Set(),ends=new Set()
 for(const p of people){
  const start=walkerAt(p,0),end=walkerAt(p,duration)
  assert.ok(!start.passed&&!start.arrived&&!inside(point(start),boundary))
  assert.ok(end.passed&&end.arrived&&inside(point(end),court))
  starts.add(point(start).join())
  ends.add(point(end).join())
  // Locate the actual crossing of the mapped school perimeter.
  let lo=0,hi=duration
  for(let k=0;k<20;k++){
   const mid=(lo+hi)/2
   if(inside(point(walkerAt(p,mid)),boundary))hi=mid
   else lo=mid
  }
  const {x,z}=walkerAt(p,hi)
  const [a,b]=fence[0],[c,d]=fence.at(-1)
  assert.ok(x>c+.5&&x<a-.5)
  assert.ok(Math.abs(z-(b+(x-a)*(d-b)/(c-a)))<.1)
  assert.ok(!walkerAt(p,lo-.1).passed&&walkerAt(p,hi+.1).passed)
 }
 assert.equal(starts.size,1000)
 assert.equal(ends.size,1000)
})

test('resampling changes the starts and seeking preserves progress and positions',()=>{
 const {people,duration}=entrancePlan(seeded(72))
 const other=entrancePlan(seeded(122))
 assert.notDeepEqual(point(walkerAt(people[5],0)),point(walkerAt(other.people[5],0)))
 let passed=0,arrived=0
 for(let k=0;k<=20;k++){
  const frame=people.map(p=>walkerAt(p,duration*(k/20)))
  const through=frame.filter(p=>p.passed).length,done=frame.filter(p=>p.arrived).length
  assert.ok(through>=passed&&done>=arrived&&done<=through)
  passed=through;arrived=done
  if(k===10)assert.ok(done>0&&done<through&&through<1000)
 }
 assert.equal(arrived,1000)
 assert.deepEqual(walkerAt(people[50],37),walkerAt(entrancePlan(seeded(72)).people[50],37))
})

test('동교초 1,000명이 남문과 성산초 서문을 거쳐 서로 다른 운동장 자리로 이동한다',()=>{
 const {people,duration,routes}=transferPlan(seeded(23))
 const [destination]=areas.areas.find(([p])=>inside([670,250],p))
 const starts=new Set(),ends=new Set()
 assert.equal(people.length,1000)
 assert.equal(routes.length,6)
 assert.equal(new Set(people.map(p=>p.route.id)).size,6)
 for(const p of people){
  const start=transferAt(p,0),end=transferAt(p,duration)
  assert.ok(inside(point(start),court)&&!start.passed&&!start.arrived)
  assert.ok(inside(point(end),field)&&end.arrived&&end.passed)
  starts.add(point(start).join())
  ends.add(point(end).join())
  for(const [ring,near,outside] of [[boundary,[-52,-257],false],[destination,[630.25,231.3],true]]){
   let lo=0,hi=duration
   for(let i=0;i<18;i++){
    const mid=(lo+hi)/2
    if(inside(point(transferAt(p,mid)),ring)===outside)hi=mid
    else lo=mid
   }
   const {x,z}=transferAt(p,hi)
   assert.ok(Math.hypot(x-near[0],z-near[1])<(outside?1.4:2.7))
  }
 }
 assert.equal(starts.size,1000)
 assert.equal(ends.size,1000)
})

test('경로 섞기는 각 갈림길을 다시 선택하고 배속과 시점 이동에도 좌표가 이어진다',()=>{
 const {people,duration}=transferPlan(seeded(32))
 const other=transferPlan(seeded(64))
 assert.ok(people.filter((p,i)=>p.route.id!==other.people[i].route.id).length>300)
 for(const p of people){
  const {route,release,arrival,end}=p
  for(const d of [release-p.exit.length,release,release+route.before.length,arrival-route.after.length,arrival,end]){
   const a=transferAt(p,d/speed-.001),b=transferAt(p,d/speed+.001)
   assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.004)
  }
  const mid=transferAt(p,duration/2)
  assert.ok(mid.passed&&!mid.arrived)
 }
})
