import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
import {approach,impactMap} from '../src/impact-world.js'
import {detach} from '../src/impact-debris.js'
import {trajectory} from '../src/impact-throw.js'
import {fracture,seeded,step} from '../src/blast.js'
import {filterBuildings} from '../src/model-layers.js'
import {walkingSpeed} from '../src/walk-giant.js'
import {gameSprint} from '../src/game-sprint.js'

const house=(x,h)=>[[[x,-5],[x+1,-5],[x+1,5],[x,5]],2,null,h]

test('14.9 m is crushed once, 15 and 15.1 m stop even a long step before the wall',()=>{
 for(const h of [15,15.1]){
  const map=impactMap([house(70,8),house(42,h),house(30,14.9)])
  const {end,wall,low}=map.sweep([0,0],[120,0])
  assert.deepEqual(low.map(t=>t.row.id),[2])
  assert.deepEqual(wall.point,[42,0])
  assert.ok(end[0]<20&&end[0]>19.99)
  assert.equal(map.sweep(end,[120,0]).wall.row.height,h)
  assert.deepEqual(map.sweep(end,[0,0]).low,[])
  assert.equal(map.all[0].crushed,undefined)
 }
})

test('distance and speed thresholds are inclusive, and walking, turning and stopping reset the run',()=>{
 const r=approach()
 const leg=(length,speed=20,run=true,limit=20)=>r.record([0,0],[length,0],speed,run,limit)
 assert.equal(leg(49.99).qualified,false)
 assert.equal(leg(.01).qualified,true)
 assert.equal(leg(100,19.99).length,0)
 assert.equal(leg(100,23.5,true,25).qualified,false)
 assert.equal(leg(100,23.5,false).qualified,false)
 leg(49)
 assert.equal(leg(-10).length,10)
 r.reset()
 assert.equal(leg(-40).qualified,false)
})

test('Mangwon spawn passes three lower houses then hits the same facade walking or running',()=>{
 const {buildings}=JSON.parse(readFileSync('dist/map.json'))
 for(const [running,threshold,expected] of [[false,20,false],[true,25,false],[true,20,true]]){
  const m=impactMap(buildings),sprint=gameSprint(),r=approach(),low=[]
  sprint.hold('charge',running)
  let a=[-523.35,-203.85],wall,qualified
  for(let i=0;i<200&&!wall;i++)sprint.step(.05,scaled=>{
   const dist=walkingSpeed(150)*scaled
   const hit=m.sweep(a,[a[0]+dist,a[1]])
   qualified=r.record(a,hit.end,dist/.05,scaled>.05,threshold).qualified
   low.push(...hit.low.map(t=>t.row.id))
   wall=hit.wall
   a=hit.end
   return true
  })
  assert.equal(wall.row.id,532)
  assert.ok(Math.abs(a[0]+424.049)<.001)
  assert.deepEqual(low,[503,3548,1187])
  assert.equal(qualified,expected)
 }
})

test('planned destinations detour around 15 m footprints and reject out-of-bounds routes',()=>{
 const m=impactMap([house(50,15)])
 m.planner.plan([[0,0],[100,0]],{},(err,r)=>{
  assert.ifError(err)
  assert.ok(r.adjusted)
  for(let i=1;i<r.points.length;i++)assert.equal(m.sweep(r.points[i-1],r.points[i]).wall,undefined)
 })
 m.planner.plan([[0,0],[900,0]],{},err=>assert.ok(err))
})

test('throw follows elevation, bearing and speed in game metres',()=>{
 const origin=new Vector3(0,100,0)
 const p=trajectory(origin,0,{angle:0,yaw:90,speed:30})(2)
 assert.ok(Math.abs(p.x)<1e-8)
 assert.equal(p.z,60)
 assert.equal(p.y,80.38)
 assert.ok(trajectory(origin,0,{angle:20,yaw:0,speed:42})(1).y>100)
 assert.equal(origin.y,100)
})

test('Voronoi hits remain local, leave support on repeat and loose chunks settle',()=>{
 const rand=seeded(713)
 const a=[0,32,0],b=[20,32,0],c=[20,32,20],d=[0,32,20]
 const roofs=[[a,b,c],[a,c,d]]
 const block=fracture({base:0,skin:roofs,roofs},rand,72)
 const point=new Vector3(0,8,10)
 const first=detach(block,point,false,rand)
 assert.ok(first.loose>0&&first.loose<=Math.ceil(first.total*.18))
 for(const {body} of block.chunks)if(body.state==='loose'){
  assert.ok(body.p.distanceTo(point)<=Math.max(9,block.size*1.55))
  for(let j=0;j<600;j++)step(body,1/60,()=>0)
  assert.equal(body.state,'rest')
 }
 assert.equal(detach(block,point,false,rand).loose,0)
 for(const {body} of block.chunks)assert.ok(detach(block,body.p,false,rand).left>=first.total/2)
 assert.equal(detach(block,point,true,rand).left,0)
})

test('a fractured row stays hidden through material re-filtering and picking',()=>{
 const g={index:{array:new Uint32Array([0,1,2,3,4,5])},setDrawRange(_,n){this.count=n}}
 const f=filterBuildings(g,0,[1,2],['homes','homes'])
 f.apply({homes:true})
 f.hide(0)
 assert.equal(g.count,3)
 f.apply({homes:true})
 assert.equal(f.pick(0),1)
 assert.deepEqual([...g.index.array.slice(0,3)],[3,4,5])
})
