// Flat map symbols only. Never pass them to the modern building height estimator.
import {at} from './metro-grid.js'

function isNarrow(ring,limit){
 return ring.some(([x,z],i)=>{
  const [u,v]=ring[(i+1)%ring.length],dx=u-x,dz=v-z
  const p=ring.map(([a,b])=>a*dz-b*dx)
  return Math.max(...p)-Math.min(...p)<limit*Math.hypot(dx,dz)
 })
}

// One owner per feature, even across 500 m chunk / 2 km region boundaries.
// Cull by feature bounds, not by owner. Coordinates stay relative to the region.
export function historyLayer(data,view=[-Infinity,-Infinity,Infinity,Infinity]){
 if(data?.schema!==1||!['ttukseom-1957','ttukseom-1986'].includes(data.id)||!view)return []
 const [west,north,east,south]=view
 const features=[]
 function add(id,kind,rings,extra={}){
  const p=rings[0],xs=p.map(v=>v[0]),zs=p.map(v=>v[1])
  const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
  if(x1<west||z1<north||x0>=east||z0>=south)return
  const x=(x0+x1)/2,z=(z0+z1)/2,q=at(x,z)
  const chunk=Math.floor((x-q.x+1000)/500)+4*Math.floor((z-q.z+1000)/500)
  features.push({id:data.id+'/'+id,kind,region:q.id,chunk,bounds:[x0,z0,x1,z1],
   rings:rings.map(r=>r.map(([a,b])=>[a-q.x,b-q.z])),...extra})
 }
 if(data.id==='ttukseom-1957'){
  add('outline','outline',[data.outline])
  return features
 }
 add('track','track',[data.track.outer,data.track.inner])
 data.buildingSymbols.forEach((r,i)=>{
  // Avoid showing a precise footprint if a projected width is within twice the largest mismatch.
  if(isNarrow(r,2*data.check.maxM)){
   const center=r.reduce(([x,z],[a,b])=>[x+a/r.length,z+b/r.length],[0,0])
   add('b'+i,'marker',[[center]])
  }else add('b'+i,'symbol',[r])
 })
 data.spotHeights.forEach(([x,z,m],i)=>add('h'+i,'spot',[[[x,z]]],{m}))
 return features
}
