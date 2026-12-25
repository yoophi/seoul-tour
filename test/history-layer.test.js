import early from '../public/history/ttukseom-1957.json' with {type:'json'}
import registration from '../research/history/ttukseom-1957-registration.json' with {type:'json'}
import {comparison} from '../research/history/compare.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import data from '../public/history/ttukseom-1986.json' with {type:'json'}
import report from '../research/history/ttukseom-1986-registration.json' with {type:'json'}
import {preview} from '../research/history/preview.js'
import {regions} from '../src/regions.js'
import {historyLayer} from '../src/history-layer.js'

const project=([u,v])=>[0,1].map(i=>{
 const [a,b,t]=report.pixelToWorld
 return u*a[i]+v*b[i]+t[i]
})
function centroid(ring){
 let area=0,x=0,z=0
 ring.forEach(([a,b],i)=>{
  const [c,d]=ring[(i+1)%ring.length],cross=a*d-b*c
  area+=cross
  x+=(a+c)*cross
  z+=(b+d)*cross
 })
 return [x/(3*area),z/(3*area)]
}
const distance=([a,b],[x,z])=>Math.hypot(a-x,b-z)

test('1986 뚝섬 도면에서 모든 기호와 표고점을 월드 좌표로 재계산한다',()=>{
 assert.equal(data.source.sha256,report.sourceSha256)
 assert.deepEqual(data.period,{aerial:'1986-08',field:'1986-10'})
 assert.equal(data.buildingSymbols.length,37)
 assert.equal(data.spotHeights.length,6)
 const rings=[data.track.outer,data.track.inner,...data.buildingSymbols]
 assert.equal(rings.length,report.pixelRings.length)
 rings.forEach((ring,i)=>{
  assert.equal(ring.length,report.pixelRings[i].length)
  assert.ok(ring.length>=3)
  ring.forEach((v,j)=>assert.ok(distance(project(report.pixelRings[i][j]),v)<.0071))
 })
 data.spotHeights.forEach(([x,z,m],i)=>{
  assert.equal(m,report.spotPixels[i][2])
  assert.ok(distance([x,z],project(report.spotPixels[i]))<.0071)
 })
 const all=rings.flat().concat(data.spotHeights),xs=all.map(p=>p[0]),zs=all.map(p=>p[1])
 assert.deepEqual(data.bounds,[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)])
})

test('정합 5점과 대조 13점은 겹치지 않고 원시 타일 중심에서 오차를 재현한다',()=>{
 const used=new Set(),tiles=new Map()
 for(const group of [report.fit,report.check]){
  const errors=group.samples.map(s=>{
   const key=s.tile+':'+s.row
   assert.ok(!used.has(key))
   used.add(key)
   const q=regions.find(r=>r.id===s.tile)
   if(!tiles.has(s.tile))tiles.set(s.tile,JSON.parse(readFileSync('public/tiles/'+s.tile+'.json')))
   const [x,z]=centroid(tiles.get(s.tile).buildings[s.row][0])
   const current=[x+q.x,z+q.z]
   assert.ok(distance(current,s.world)<1e-5)
   const e=distance(project(s.pixel),current)
   assert.equal(+e.toFixed(3),s.residualM)
   return e
  })
  assert.equal(errors.length,group.count)
  assert.equal(+Math.max(...errors).toFixed(3),group.maxM)
  assert.equal(+Math.sqrt(errors.reduce((sum,e)=>sum+e*e,0)/errors.length).toFixed(3),group.rmseM)
 }
 assert.equal(report.fit.count,5)
 assert.deepEqual(data.check,{count:13,rmseM:2.577,maxM:5.178})
 assert.equal(report.check.rmseM,data.check.rmseM)
 assert.equal(report.check.maxM,data.check.maxM)
 assert.ok(Math.abs(report.scaleBar500m-500)<2)
})

test('경계 양쪽에서 같은 경마장 하나를 찾고 높이와 현대 정보를 섞지 않는다',()=>{
 const items=historyLayer(data)
 assert.equal(new Set(items.map(f=>f.id)).size,44)
 assert.equal(items.length,44)
 assert.equal(items.filter(f=>f.kind==='marker').length,20)
 assert.equal(items.filter(f=>f.kind==='symbol').length,17)
 for(const f of items){
  assert.ok(!('height' in f||'floors' in f||'terrain' in f))
  assert.equal('m' in f,f.kind==='spot')
  const q=regions.find(r=>r.id===f.region)
  const [a,b,c,d]=f.bounds
  const x=(a+c)/2-q.x,z=(b+d)/2-q.z
  assert.ok(Math.abs(x-(f.chunk%4*500-750))<=250)
  assert.ok(Math.abs(z-(Math.floor(f.chunk/4)*500-750))<=250)
 }
 for(const rect of [[11500,500,12000,1000],[12000,1000,12500,1500]]){
  const tracks=historyLayer(data,rect).filter(f=>f.kind==='track')
  assert.equal(tracks.length,1)
  const [f]=tracks
  assert.equal(f.id,'ttukseom-1986/track')
  assert.equal(f.region,'x6z1')
  assert.equal(f.chunk,2)
  f.rings.forEach((ring,i)=>ring.forEach(([x,z],j)=>{
   assert.ok(distance([x+12000,z+2000],[data.track.outer,data.track.inner][i][j])<1e-6)
  }))
 }
 assert.deepEqual(historyLayer(data,[14500,4000,15500,4500]),[])
 assert.deepEqual(historyLayer(null),[])
 assert.deepEqual(historyLayer({...data,id:'ttukseom-1988'}),[])
})

test('정적 미리보기는 현재 자료와 같고 외부 지도·스크립트를 불러오지 않는다',()=>{
 const svg=readFileSync('public/history/ttukseom-1986.svg','utf8')
 assert.equal(preview(),svg)
 assert.doesNotMatch(svg,/<(?:script|image|foreignObject)|NaN|Infinity/)
 assert.match(svg,/서울역사박물관 소장 055810 · 공공누리 제1유형/)
 assert.equal((svg.match(/class="height"/g)||[]).length,6)
})

test('1957년 도면 격자 내부 오차는 지상 정확도와 분리하고 별도 외곽만 반환한다',()=>{
 assert.equal(early.source.sha256,registration.sourceSha256)
 const checks=registration.samples.filter(s=>!s.fit)
 assert.equal(checks.length,8)
 assert.equal(registration.samples.length,12)
 const [a,b,t]=registration.pixelToGrid
 const errors=checks.map(({pixel:[u,v],grid})=>distance(grid,t.map((n,i)=>u*a[i]+v*b[i]+n)))
 assert.equal(+Math.sqrt(errors.reduce((s,e)=>s+e*e,0)/errors.length).toFixed(3),early.gridCheck.rmseM)
 assert.equal(+Math.max(...errors).toFixed(3),early.gridCheck.maxM)
 assert.deepEqual(historyLayer(early).map(f=>f.id),['ttukseom-1957/outline'])
 assert.equal(early.outline.length,34)
 assert.deepEqual(historyLayer(early,[14500,4000,15500,4500]),[])
 assert.equal(Math.round(distance(centroid(early.outline),centroid(data.track.outer))),46)
 assert.equal(comparison(),readFileSync('public/history/ttukseom-comparison.svg','utf8'))
})
