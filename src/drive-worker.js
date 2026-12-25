import {readRoads,roadPlanner,driveConflicts} from './drive-network.js'
import {walkTiles} from './walk-detour.js'
import {dataVersion} from './metro-grid.js'

async function readTiles(tiles,path,accept){
 async function next(){
  while(tiles.length){
   const q=tiles.pop(),r=await fetch(path(q.id))
   if(!r.ok)throw Error(String(r.status))
   const rows=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
   accept(q,rows)
  }
 }
 await Promise.all(Array.from({length:4},next))
}

async function plan(locations){
 const response=await fetch('drive.json'+dataVersion)
 if(!response.ok)throw Error(String(response.status))
 const rows=await response.json(),roads=readRoads(rows)
 const buildings=new Map(),find=roadPlanner(roads)
 const blocked=new Set()
 for(let pass=1;;pass++){
  const trip=find(locations,blocked),known=blocked.size
  if(trip.error)return trip
  const tiles=walkTiles(trip.points,1)
  await readTiles(tiles.filter(q=>!buildings.has(q.id)),id=>'metro-data/'+id+'-walk.bin'+dataVersion,
   (q,rows)=>buildings.set(q.id,rows.map(poly=>poly.map(([x,z])=>[q.x+x,q.z+z]))))
  for(const id of driveConflicts(trip,tiles.flatMap(q=>buildings.get(q.id))))blocked.add(id)
  // Stop when no other way is worth trying, even if a building stays on the road.
  if(blocked.size===known||pass===24)return {path:trip.points,marks:trip.marks,segments:trip.segments,gaps:trip.gaps,streets:nearby(readRoads(rows),trip.points)}
 }
}

// Only the roads that the minimap can reach from this trip.
function nearby(roads,path){
 const cells=new Set()
 for(const [x,z] of path)for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)cells.add((Math.floor(x/500)+i)+','+(Math.floor(z/500)+j))
 return [...roads.values()].map(r=>r.points).filter(p=>p.some(([x,z])=>cells.has(Math.floor(x/500)+','+Math.floor(z/500))))
}

self.onmessage=async({data:{points}})=>{
 try{self.postMessage(await plan(points))}
 catch{self.postMessage({error:'도로 또는 건물 자료를 불러오지 못했습니다. 다시 시도해 주세요.'})}
}
