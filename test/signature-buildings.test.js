import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Box3,Raycaster,Vector3} from 'three'
import {sites,grounded} from '../src/landmark-sites.js'
import {makeLandmark,sitePlace,lightLandmark} from '../src/landmarks.js'
import {elevation} from '../src/geography.js'
import {regions} from '../src/regions.js'
import {boroughAt} from '../src/boroughs.js'
import {buildingLayer} from '../src/model-layers.js'
import {siteCode,themeColor,estimates} from '../src/building-themes.js'

const owners=JSON.parse(gunzipSync(readFileSync('dist/metro-data/boroughs.bin')))
const cases=[
 ['seoul-library','x3z-1',3241,7,4,26,'하늘뜰',1],
 ['post-tower','x3z0',9342,21,21,89.82,'포스트타워',3]
]
for(const [id,tile,index,rawFloors,floors,height,alias,band] of cases){
 const {buildings,terrain,anchors}=JSON.parse(readFileSync('dist/tiles/'+tile+'.json'))
 const row=buildings[index]
 const s=grounded(sites.find(s=>s.id===id),anchors)
 test(s.name+' 원본 행, 좌표, 중구 소유권과 높이 출처를 보존한다',()=>{
  assert.deepEqual(row,JSON.parse(readFileSync('public/tiles/'+tile+'.json')).buildings[index])
  assert.deepEqual([row[1],row[3],s.floors,s.height],[rawFloors,null,floors,height])
  assert.deepEqual(s.rows,{[tile]:[index]})
  assert.equal(s.layer,buildingLayer(row))
  assert(sitePlace(s).alias.includes(alias)&&sitePlace(s).alias.includes(s.address))
  const gu=boroughAt(s.x,s.z)
  assert.equal(gu.name,'중구')
  assert.equal(owners[tile].charCodeAt(index),65+gu.number)
  assert.equal(themeColor('height',siteCode(s,()=>2)),estimates[band])
  const q=regions.find(q=>q.id===tile),angle=s.angle*Math.PI/180
  assert.equal(s.outline.length,row[0].length)
  for(const [i,[x,z]] of row[0].entries()){
   const [a,b]=s.outline[i],c=Math.cos(angle),d=Math.sin(angle)
   assert(Math.hypot(s.x+a*c-b*d-q.x-x,s.z+a*d+b*c-q.z-z)<.01)
   const y=elevation(terrain,x,z)
   assert(s.ground-s.depth<y&&y<s.ground+3)
  }
 })
 test(s.name+' 모든 단계에서 지붕 단차와 기초를 유지하고 야간 조명을 분리한다',()=>{
  for(const level of [1,1.5,2,3]){
   const group=makeLandmark(s,level),bounds=new Box3().setFromObject(group)
   assert(Math.abs(bounds.min.y-s.ground+s.depth)<.001)
   assert(Math.abs(bounds.max.y-s.ground-height)<.001)
   assert(group.children.length<=2&&group.children.every(m=>m.castShadow&&m.receiveShadow))
   // Raycast the actual roof, so a full slab filling the V fails even if
   // the outer dimensions and the number of vertices stay unchanged.
   function roof(x,z){
    const a=s.angle*Math.PI/180,c=Math.cos(a),d=Math.sin(a)
    const origin=new Vector3(s.x+x*c-z*d,s.ground+100,s.z+x*d+z*c)
    return new Raycaster(origin,new Vector3(0,-1,0)).intersectObject(group)[0].point.y-s.ground
   }
   if(id==='post-tower'){
    assert(Math.abs(roof(0,0)-41)<.01)
    for(const x of [-21,21])assert(Math.abs(roof(x,0)-height)<.01)
   }else{
    assert(Math.abs(roof(0,16)-height)<.01)
    for(const x of [-17,17])assert(roof(x,7)>18&&roof(x,7)<20)
   }
   if(level>1){
    lightLandmark(group,1)
    assert(group.userData.lamp.emissiveIntensity>0)
    lightLandmark(group,0)
    assert.equal(group.userData.lamp.emissiveIntensity,0)
   }
  }
 })
}
