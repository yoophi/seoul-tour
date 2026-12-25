// Run after npm run build. Visit each cell independently, as the viewer does.
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {sidewalkGeometry} from '../src/sidewalks.js'
import {groundRoads} from '../src/elevated.js'
import {regions} from '../src/regions.js'

let cells=0,covered=0,tiles=0,triangles=0,peak=0
for(const q of regions){
 let any=false
 for(let i=0;i<16;i++){
  const id=q.id+'-'+i
  const d=JSON.parse(gunzipSync(readFileSync('dist/metro-data/'+id+'.bin')))
  d.roads=groundRoads(q,d.roads)
  cells++
  const g=sidewalkGeometry(d)
  if(!g)continue
  covered++
  any=true
  const {position:p,uv,normal:n}=g.attributes
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),z=p.getZ(j)
   assert.ok(Number.isFinite(x+z+p.getY(j)+uv.getX(j)+uv.getY(j)+n.getX(j)+n.getY(j)+n.getZ(j)),id)
   assert.ok(x>=d.x&&x<=d.x+500&&z>=d.z&&z<=d.z+500,id)
  }
  peak=Math.max(peak,g.index.count/3)
  triangles+=g.index.count/3
 }
 if(any)tiles++
}
assert.ok(covered>0)
console.log({cells,covered,tiles,triangles,peak})
