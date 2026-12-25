import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readRoads,roadPlanner,driveConflicts} from '../src/drive-network.js'
import {drivingLine,driveProfile} from '../src/drive-route.js'
import {stations} from '../src/subway.js'
import {deckAt} from '../src/elevated.js'

const ONE=1,TUNNEL=2
// Same rows as public/drive.json, with points in metres.
const road=(from,to,path,flags=0,width=12)=>{
 let x=0,z=0
 return [from,to,width,flags,...path.flatMap(([u,v,y=0])=>{
  const step=[u*10-x,v*10-z,y*10]
  x=u*10;z=v*10
  return step
 })]
}
const plan=(...rows)=>roadPlanner(readRoads(rows))
const flat=points=>points.map(([x,z])=>[x,z])

test('교차점은 공유 노드로만 이어지고 일방통행은 한 방향으로만 달린다',()=>{
 const find=plan(road(0,1,[[0,0],[100,0]],ONE),road(1,2,[[100,0],[200,0]],ONE),road(3,4,[[150,-50],[150,50]]))
 assert.deepEqual(flat(find([[0,0],[200,0]]).points),[[0,0],[100,0],[200,0]])
 assert.ok(find([[200,0],[0,0]]).error)
 assert.ok(find([[20,0],[150,40]]).error)
})

test('같은 도로 위 출발·경유·도착을 순서대로 투영하고 역방향에서도 굴곡을 유지한다',()=>{
 const points=[[0,0],[50,0],[50,60],[100,60]]
 const places=[[10,3],[47,30],[90,61]]
 for(const reverse of [false,true]){
  const route=plan(road(0,1,points))(reverse?[...places].reverse():places)
  const expected=[[10,0],[50,0],[50,30],[50,60],[90,60]]
  assert.deepEqual(flat(route.points),reverse?expected.reverse():expected)
  assert.deepEqual(route.marks,[0,2,4])
  assert.deepEqual(route.gaps,reverse?[1,3,3]:[3,3,1])
  assert.equal(route.segments.at(-1).until,140)
 }
})

test('경유지까지의 경로를 이어 붙이고 건물에 걸리는 도로는 다른 길이 없을 때만 지난다',()=>{
 const find=plan(road(0,1,[[0,0],[100,0]]),road(1,2,[[100,0],[200,0]]),
  road(1,2,[[100,0],[100,20],[200,20],[200,0]]),road(2,3,[[200,0],[300,0]]))
 const places=[[30,0],[60,0],[270,0]],first=find(places)
 const buildings=[[[140,1],[160,1],[160,4],[140,4]]]
 const blocked=driveConflicts(first,buildings)
 assert.deepEqual([...blocked],[1])
 const next=find(places,blocked)
 assert.ok(next.segments.some(s=>s.id===2))
 assert.equal(driveConflicts(next,buildings).size,0)
 assert.deepEqual(flat(next.marks.map(i=>next.points[i])),places)
 // Without another way the car still gets there.
 const only=plan(road(0,1,[[0,0],[300,0]],ONE))
 assert.deepEqual(flat(only([[10,0],[290,0]],[0]).points),[[10,0],[290,0]])
})

test('도로가 너무 멀거나 같은 위치에 연결되면 직선 주행으로 대체하지 않는다',()=>{
 const find=plan(road(0,1,[[0,0],[100,0]]))
 assert.match(find([[10,0],[40,300]]).error,/2번 지점/)
 assert.ok(find([[10,2],[10,3]]).error)
})

test('고가와 터널 아래위의 건물은 피하지 않고, 높이는 상판과 지면을 이어서 따른다',()=>{
 const find=plan(road(0,1,[[0,0],[100,0],[200,0,10],[300,0,10]],ONE),road(1,2,[[300,0,10],[400,0,0]],ONE),
  road(2,3,[[400,0],[600,0]],ONE|TUNNEL),road(3,4,[[600,0],[700,0]],ONE))
 const trip=find([[0,0],[700,0]])
 const box=x=>[[x,-3],[x+10,-3],[x+10,3],[x,3]]
 assert.equal(driveConflicts(trip,[box(245),box(500)]).size,0)
 assert.deepEqual([...driveConflicts(trip,[box(50)])],[0])
 const profile=driveProfile(trip.points,trip.segments)
 // A hill of 50 m covers the tunnel.
 const ground=x=>x>400&&x<600?50:2
 assert.equal(profile.at(50,ground),2)
 assert.equal(profile.at(250,ground),10)
 assert.equal(profile.at(500,ground),2)
 assert.deepEqual(profile.tunnel(500),{start:400,end:600})
 assert.equal(profile.tunnel(650),undefined)
 for(let d=1;d<=700;d++)assert.ok(Math.abs(profile.at(d,ground)-profile.at(d-1,ground))<.2,d+' m')
 assert.equal(profile.at(50,()=>undefined),undefined)
})

test('서울 도로망에서 망원역부터 강남역까지 다리와 고가를 건너며 높이가 끊기지 않는다',()=>{
 const find=roadPlanner(readRoads(JSON.parse(readFileSync('public/drive.json'))))
 const places=['망원역','강남역'].map(name=>stations.find(s=>s.name===name)).map(({x,z})=>[x,z])
 const trip=find(places),profile=driveProfile(trip.points,trip.segments),line=drivingLine(trip.points,trip.segments)
 assert.ok(trip.gaps.every(gap=>gap<150))
 assert.equal(trip.segments.at(-1).until,line.length)
 assert.ok(line.length>12000&&line.length<20000)
 let raised=0,near=0
 for(let d=20;d<line.length-20;d+=5){
  if(!profile.raised(d))continue
  raised+=5
  const y=profile.at(d,()=>12),{x,z,heading}=line.sample(d)
  const deck=deckAt(x,z,Math.cos(heading),Math.sin(heading),3)
  if(deck&&Math.abs(deck.y-y)<1)near+=5
 }
 assert.ok(raised>2000)
 assert.ok(near/raised>.95,near+' of '+raised)
})
