import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {refreshRoads} from '../scripts/road-overlay.js'
import {attachLanes} from '../src/road-lanes.js'
import {roadCandidates,roadPrompt} from '../src/road-prompt.js'
import {travelRoads,vehiclePose} from '../src/road-travel.js'
import {path} from '../src/path.js'
import {groundRoads,deckAt} from '../src/elevated.js'
import {tunnelOverlay,tunnelMouths} from '../src/underground.js'
import mouths from '../src/tunnel-mouths.json' with {type:'json'}
import {Group} from 'three'

function load(x){
 const q={id:'x'+x+'z3',x:x*2000,z:6000}
 const d=refreshRoads(q,JSON.parse(readFileSync('public/tiles/'+q.id+'.json')))
 attachLanes(d)
 return {q,d}
}

test('Hyeonchung traffic spends the tunnel length out of sight, without a surface shortcut',()=>{
 const {q,d}=load(3)
 const trips=[...travelRoads(d)]
 assert.ok(!trips.includes(d.roads[87])&&!trips.includes(d.roads[88]))
 const [route]=d.through
 const [entry,exit]=route[9]
 const car={portals:route[9],line:path(route[0]),lane:0,fraction:.5}
 assert.ok(Math.abs(exit-entry-51.81)<.01)
 assert.ok(vehiclePose(car,entry-.01))
 assert.equal(vehiclePose(car,entry),null)
 assert.equal(vehiclePose(car,exit-.01),null)
 assert.ok(vehiclePose(car,exit))
 const point={x:6730,z:5903,y:0}
 const [road]=roadCandidates(q,d.tunnels,point,2,'tunnels')
 assert.equal(road.osm,248405547)
 const text=roadPrompt({point,road},'도로 연결·끊김','')
 assert.match(text,/지하 통로/)
 assert.match(text,/road-structures.json/)
 assert.doesNotMatch(text,/roads\[0\]/)
})

test('the Isu viaduct and the neighbouring ground road retain different levels across a seam',()=>{
 const {q,d}=load(3),e=load(4).d
 for(const [a,b,level] of [[90,72,3],[174,361,0]]){
  assert.equal(d.roads[a][8],level)
  assert.equal(e.roads[b][8],level)
  assert.equal(d.roads[a][0].at(-1)[1],e.roads[b][0][0][1])
 }
 const high=d.roads[90],low=[...high]
 low[8]=0
 assert.deepEqual(groundRoads(q,[high,low]),[low])
 const [x,z]=high[0][0],a=path(high[0]).at(0)[2]
 assert.ok(deckAt(q.x+x,q.z+z,Math.cos(a),Math.sin(a),0,3))
 assert.equal(deckAt(q.x+x,q.z+z,Math.cos(a),Math.sin(a),0,0),undefined)
})

test('underground dashes are opt-in, clipped to one cell and hidden in 3D',()=>{
 const group=new Group(),show=tunnelOverlay(group,{x:0,z:0,tunnels:[[[[-10,10],[520,10]],8]]})
 show({roads:true})
 assert.equal(group.children.length,0)
 show({roads:true,underground:true})
 const [mesh]=group.children
 const pos=mesh.geometry.attributes.position
 assert.ok(pos.count>0)
 for(let i=0;i<pos.count;i++)assert.ok(pos.getX(i)>=0&&pos.getX(i)<=500)
 show({roads:true,underground:true,ground:true})
 assert.equal(mesh.visible,false)
})
test('main road tunnels show in 3D as dashes on the ground, with a dark mouth at each end',()=>{
 const group=new Group(),h=x=>x/10
 const line=kind=>[[[10,10],[300,10]],12,'',true,kind,1]
 const show=tunnelOverlay(group,{x:0,z:0,tunnels:[line('primary'),line('footway')]},h)
 show({roads:true,ground:true})
 const [mesh]=group.children,pos=mesh.geometry.attributes.position
 assert.ok(mesh.visible&&mesh.material.opacity<.5&&mesh.material.depthTest)
 for(let i=0;i<pos.count;i++)assert.ok(Math.abs(pos.getY(i)-h(pos.getX(i))-.4)<1e-4)
 const once=new Group()
 tunnelOverlay(once,{x:0,z:0,tunnels:[line('primary')]},h)({roads:true,ground:true})
 assert.equal(pos.count,once.children[0].geometry.attributes.position.count)
 show({roads:true,underground:true})
 assert.equal(mesh.visible,false)

 assert.ok(mouths.length>800)
 const [x,z,dx,dz,width]=mouths[0]
 assert.ok(Math.abs(Math.hypot(dx,dz)-1)<.01&&width>2)
 // Only the cell that holds the mouth draws it.
 const cell=(u,v)=>({x:Math.floor(x/500)*500+u,z:Math.floor(z/500)*500+v})
 assert.ok(tunnelMouths([0,0],cell(0,0),()=>5).geometry.attributes.position.count>0)
 assert.equal(tunnelMouths([1e6,0],cell(0,0),()=>5),undefined)
})

test('도로 아래 역과 지하상가는 지상 건물과 보행 장애물에서 빠진다',async()=>{
 const {default:underground}=await import('../src/underground-buildings.json',{with:{type:'json'}})
 const {replacements,sites}=await import('../src/landmark-sites.js')
 const {readFileSync}=await import('node:fs'),{gunzipSync}=await import('node:zlib')
 const read=f=>JSON.parse(readFileSync('dist/'+f))
 for(const [id,rows] of Object.entries(underground)){
  const {buildings}=read((id==='c'?'map':'tiles/'+id)+'.json'),skip=replacements(id,buildings)
  for(const i of rows){
   assert.ok(skip.has(buildings[i]),id+':'+i)
   assert.ok(!sites.some(s=>s.rows?.[id]?.includes(i)),id+':'+i)
  }
 }
 // Hoehyeon arcade. Ttukseom station is on a viaduct and stays.
 assert.ok(underground.x3z0.includes(1013))
 assert.ok(!underground.x6z0?.includes(1823))
 assert.deepEqual(JSON.parse(gunzipSync(readFileSync('dist/metro-data/x3z0-walk.bin')))[1013],[])
})
