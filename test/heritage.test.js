import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sites,replacements} from '../src/landmark-sites.js'
import {makeLandmark,lightLandmark} from '../src/landmarks.js'
import {preparePalaces} from '../src/palace-grounds.js'
import {inside,elevation} from '../src/geography.js'
import {regions} from '../src/regions.js'
import {modelKit} from '../src/landmark-kit.js'
import {tiledRoof} from '../src/roofs.js'

const old=sites.filter(s=>s.royal||['sung','east','palace','gilsang','tour-bon','tour-beop','park-tapgol','park-namsan','park-arch'].includes(s.id))
const tiles=new Map()
function tile(q){
 if(!tiles.has(q.id))tiles.set(q.id,JSON.parse(readFileSync('public/'+(q.id==='c'?'map':'tiles/'+q.id)+'.json')))
 return tiles.get(q.id)
}
// Triangles at least 3 m above the ground, seen from above.
function covers(s){
 const list=[]
 for(const {geometry:g} of makeLandmark(s,2).children){
  const p=g.attributes.position.array,index=g.index.array
  for(let i=0;i<index.length;i+=3){
   const t=[0,1,2].map(k=>index[i+k]*3)
   if(t.every(k=>p[k+1]>3))list.push(t.map(k=>[p[k]+s.x,p[k+2]+s.z]))
  }
 }
 return list
}
test('문화재 모형의 지붕 아래에 일반 건물이 남아 있지 않다',()=>{
 assert(old.length>20)
 const found=[]
 for(const s of old){
  const roof=covers(s)
  for(const q of regions){
   if(Math.max(Math.abs(q.x-s.x),Math.abs(q.z-s.z))>1000+s.width/2)continue
   const {buildings}=tile(q),gone=replacements(q.id,buildings)
   buildings.forEach((b,i)=>{
    if(gone.has(b))return
    const n=b[0].length,x=b[0].reduce((a,p)=>a+p[0],0)/n+q.x,z=b[0].reduce((a,p)=>a+p[1],0)/n+q.z
    if(Math.max(Math.abs(x-s.x),Math.abs(z-s.z))<s.width/2&&roof.some(t=>inside([x,z],t)))found.push(s.name+' '+q.id+':'+i)
   })
  }
 }
 assert.deepEqual(found,[])
})
test('지붕면은 처마부터 용마루까지 틈 없이 이어진다',()=>{
 for(const type of ['hip','gablehip','gable'])for(const level of [1,1.5,2,3]){
  const kit=modelKit({angle:0},level),rows=[]
  tiledRoof({...kit,add:g=>g.attributes.grain&&rows.push(g)},{y:5,w:30,d:16,h:5,type})
  // Slopes that meet at the same depth must also meet at the same height.
  const heights=new Map()
  for(const g of rows){
   const p=g.attributes.position.array
   for(let i=0;i<p.length;i+=3){
    assert(p[i+1]>=4.99&&p[i+1]<=10.01,type)
    if(type!=='hip'&&Math.abs(p[i])<14.5)heights.set(p[i+2].toFixed(3),new Set([...heights.get(p[i+2].toFixed(3))||[],p[i+1].toFixed(3)]))
   }
  }
  if(type==='gablehip'){
   const seam=(8*(1-.988*.46)).toFixed(3)
   assert.equal(heights.get(seam)?.size,1,type+' '+level)
  }
 }
})
test('광화문 월대는 경사진 땅 위에 놓이고 앞 도로를 침범하지 않는다',()=>{
 const s=sites.find(s=>s.id==='palace'),q=regions.find(r=>r.id==='x3z-1'),d=structuredClone(tile(q))
 preparePalaces(q,d)
 const group=makeLandmark(s,3)
 const p=group.children[0].geometry.attributes.position.array,a=s.angle*Math.PI/180
 const at=(x,z)=>[s.x+x*Math.cos(a)-z*Math.sin(a)-q.x,s.z+x*Math.sin(a)+z*Math.cos(a)-q.z]
 for(const z of [10,25,40,54])for(const x of [-14,0,14]){
  const gap=s.ground+.25-.037*(z-7)-elevation(d.terrain,...at(x,z))
  assert(gap>0&&gap<.6,`${x},${z} ${gap}`)
 }
 let south=0
 for(let i=2;i<p.length;i+=3)south=Math.max(south,p[i])
 for(const [line,...rest] of d.roads.map(r=>[r.find(v=>Array.isArray(v)&&Array.isArray(v[0])),...r])){
  if(!line||!rest.includes('primary'))continue
  const width=rest.find(v=>typeof v==='number')
  for(const [x,z] of line){
   const u=x+q.x-s.x,v=z+q.z-s.z
   if(Math.abs(u)<16&&v>0)assert(v-width/2>south,`${u},${v}`)
  }
 }
})
test('근정전과 광화문에만 밤 조명이 붙고 어두워질 때만 켜진다',()=>{
 const lit=old.filter(s=>makeLandmark(s,2).userData.flood).map(s=>s.id)
 assert.deepEqual(lit.sort(),['hall','palace'])
 const group=makeLandmark(old.find(s=>s.id==='hall'),2)
 lightLandmark(group,0);assert.equal(group.userData.flood.value,0)
 lightLandmark(group,1);assert.equal(group.userData.flood.value,1)
})
