// Leave subway stations and arcades that lie under a main road off the surface.
// The city's building layer lists them as footprints without floors or height,
// so they used to stand on the road as 6.9 m blocks.
// Run after a build: node scripts/underground-buildings.js
import {readFileSync,writeFileSync} from 'node:fs'
import {regions} from '../src/regions.js'
import {sites} from '../src/landmark-sites.js'
import {stationData} from '../src/subway-data.js'
import {inside} from '../src/geography.js'

const read=f=>JSON.parse(readFileSync(f))
// Floors copied from a neighbour by the source. The outline is the station's.
const mislabelled=new Set(['e:2715','x4z-1:3759','x4z0:4204','x5z-1:6257'])
// Hanyang Univ., Ttukseom and Nowon (line 4) are on a viaduct and do cover the road.
const raised=new Set(['x6z0:435','x6z0:1823','x7z-6:1359'])
const taken=new Set(sites.flatMap(s=>Object.entries(s.rows||{}).flatMap(([t,ids])=>ids.map(i=>t+':'+i))))
const segments=[],size=100,bins=new Map()
for(const [,,width,flags,...c] of read('public/drive.json')){
 if(flags&2)continue
 let x=0,z=0,last
 for(let i=0;i<c.length;i+=3){
  x+=c[i];z+=c[i+1]
  const p=[x/10,z/10,c[i+2]]
  if(last&&!last[2]&&!p[2]){
   const s={x:last[0],z:last[1],dx:p[0]-last[0],dz:p[1]-last[1],r:width/2+3}
   for(let a=Math.floor((Math.min(p[0],last[0])-30)/size);a<=Math.floor((Math.max(p[0],last[0])+30)/size);a++)
    for(let b=Math.floor((Math.min(p[1],last[1])-30)/size);b<=Math.floor((Math.max(p[1],last[1])+30)/size);b++){
     const k=a+','+b
     if(!bins.has(k))bins.set(k,[])
     bins.get(k).push(s)
    }
   segments.push(s)
  }
  last=p
 }
}
function onRoad(x,z,reach){
 return bins.get(Math.floor(x/size)+','+Math.floor(z/size))?.some(s=>{
  const t=Math.max(0,Math.min(1,((x-s.x)*s.dx+(z-s.z)*s.dz)/(s.dx**2+s.dz**2||1)))
  return Math.hypot(x-s.x-t*s.dx,z-s.z-t*s.dz)<(reach??s.r)
 })
}
const out={},joined=new Set(),later=[]
const add=(tile,i)=>(out[tile]??=[]).push(i)
for(const q of regions){
 const d=read('dist/'+(q.id==='c'?'map':'tiles/'+q.id)+'.json')
 d.buildings.forEach((row,i)=>{
  const id=q.id+':'+i,[p,floors,,height]=row
  if(taken.has(id)||raised.has(id)||row[6]||row[7]||!mislabelled.has(id)&&(floors||height))return
  const join=d.joins?.[i],key=join&&[join.y,join.finish,join.angle].join()
  const xs=p.map(v=>v[0]),zs=p.map(v=>v[1])
  const [a,b,c,e]=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]
  const X=q.x+(a+c)/2,Z=q.z+(b+e)/2
  if(!stationData.some(([,,x,z])=>Math.hypot(x-X,z-Z)<400))return
  const step=Math.max(2,Math.sqrt((c-a)*(e-b)/2500))
  let all=0,road=0,centre=0
  for(let x=a+step/2;x<c;x+=step)for(let z=b+step/2;z<e;z+=step)if(inside([x,z],p)){
   all++
   if(onRoad(q.x+x,q.z+z)){road++;if(onRoad(q.x+x,q.z+z,2))centre++}
  }
  // A small one that only clips the kerb, or has a shop sign, may be a real
  // building. Signs on a large one belong to shops inside the station.
  if(road/all>=.35&&(all*step*step>=500||centre&&!d.storeSigns?.[i])){add(q.id,i);if(key)joined.add(key)}
  else if(key)later.push([key,q.id,i])
 })
}
// The rest of a station that a tile boundary cuts in two.
for(const [key,tile,i] of later)if(joined.has(key))add(tile,i)
for(const list of Object.values(out))list.sort((a,b)=>a-b)
writeFileSync('src/underground-buildings.json',JSON.stringify(out)+'\n')
console.log(Object.values(out).flat().length,'footprints in',Object.keys(out).length,'tiles')
