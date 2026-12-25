import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {plan,piers,marks,spacing,span,width,deck,suspended,depth,assumed,relief} from '../research/history/model/data.js'
import {bridge,survey,race,past} from '../research/history/model/scene.js'

function checkMesh(root){
 let count=0
 for(const mesh of root.children){
  const g=mesh.geometry
  g.computeBoundingBox()
  for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite))
  count+=g.attributes.position.count
 }
 assert.ok(count>0)
 return count
}
test('옛 성수대교의 도면상 위치와 구조 제원을 구분한다',()=>{
 assert.equal(piers.length,5)
 assert.deepEqual(spacing.map(n=>+n.toFixed(1)),[119.6,119.5,117.4,119.5])
 assert.equal(span,120)
 assert.equal(suspended,48)
 assert.equal(width,19.4)
 assert.equal(depth((span-suspended)/2),assumed.midDepth)
 assert.equal(depth(span),assumed.steelDepth)
 assert.ok(marks[0][0]<-240&&marks[1][0]<240)
 for(const [x,h] of marks)assert.equal(deck(x),h)
})
test('교각, 개구부, 상판과 다섯 기호의 경계를 독립 검사한다',()=>{
 const root=new T.Group(),raw=new T.Group()
 bridge(root);survey(raw)
 assert.ok(checkMesh(root)>checkMesh(raw))
 const bounds=color=>root.children.find(m=>m.material.color.getHex()===color).geometry.boundingBox
 const pier=bounds(0xd0bda0),slab=bounds(0xdbd0b7)
 assert.ok(Math.abs(pier.min.y-assumed.foot)<1e-5)
 assert.ok(pier.max.y<deck(-240)-assumed.slab-assumed.steelDepth)
 assert.equal(pier.max.x,242.5)
 assert.ok(Math.abs(slab.max.z-slab.min.z-width)<.001)
 assert.equal(raw.children.some(m=>m.material.color.getHex()===0xd0bda0),false)
 const concrete=root.children.find(m=>m.material.color.getHex()===0xd0bda0)
 for(const x of [-240,-120,0,120,240]){
  const ray=y=>new T.Raycaster(new T.Vector3(x-10,y,0),new T.Vector3(1,0,0),0,20).intersectObject(concrete)
  assert.equal(ray(6).length,0)
  assert.ok(ray(12).length>0)
 }
})
test('뚝섬 보간은 원래 표고를 통과하고 바깥은 미상이다',()=>{
 for(const [x,z,h] of plan.spotHeights)assert.ok(Math.abs(relief(x,z)-h)<1e-8)
 assert.equal(relief(12100,900),null)
 assert.equal(relief(0,0),null)
 const terrain=new T.Group(),flat=new T.Group(),comparison=new T.Group()
 const points=race(terrain,true)
 race(flat,false,true);past(comparison)
 assert.equal(points.length,6)
 assert.equal(Math.max(...points.map(p=>p[1]))-Math.min(...points.map(p=>p[1])),30)
 assert.equal(terrain.children.filter(m=>m.material.transparent).length,4)
 assert.equal(flat.children.filter(m=>m.material.transparent).length,0)
 for(const group of [terrain,flat,comparison])checkMesh(group)
 assert.ok(flat.children.every(m=>m.geometry.boundingBox.max.y<=6))
})
test('시범 HTML은 외부 실행 자산 없이 열리고 출처 및 한계를 포함한다',()=>{
 const html=readFileSync('public/history/model.html','utf8')
 assert.doesNotMatch(html,/<script[^>]+src=|<link[^>]+href=|<img\s|\/\*SCRIPT\*\//i)
 assert.match(html,/공공누리 제1유형/)
 assert.match(html,/three.js authors/)
 assert.match(html,/46.2 m/)
 assert.match(html,/부재 치수/)
 assert.match(html,/건물 높이는 미상/)
})
