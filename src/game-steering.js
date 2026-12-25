import {obstacles,walkingRadius,walkTiles} from './walk-detour.js'
import {tallBuildings} from './walk-buildings.js'
import {walkingSpeed} from './walk-giant.js'
import {size,minFloors} from './game-player.js'

// Index nearby buildings once, outside the frame loop. The walk tile search
// includes 180 m of margin, so a 100 m move still has full collision coverage.
export function steeringMap(update){
 const radius=walkingRadius(size)
 let centre,clear,pending,failed=false
 const tiles=new Map()
 function load(x,z){
  if(pending||failed||centre&&Math.hypot(x-centre[0],z-centre[1])<100)return
  const point=[x,z],near=walkTiles([point,point],radius)
  for(const id of tiles.keys())if(!near.some(q=>q.id===id))tiles.delete(id)
  pending=Promise.all(near.map(async q=>{
   if(!tiles.has(q.id))tiles.set(q.id,await tallBuildings(q,minFloors))
   return tiles.get(q.id)
  })).then(parts=>{
   clear=obstacles(parts.flat(),radius)
   centre=point
  }).catch(()=>{failed=true}).finally(()=>{pending=null;update()})
 }
 return {
  start(x,z){failed=false;load(x,z)},
  at(x,z){
   load(x,z)
   if(centre&&Math.hypot(x-centre[0],z-centre[1])<150)return clear
   return failed?false:null
  }
 }
}

// Project the screen's right axis onto the ground. Using the camera instead
// of the moving character also works in a straight-down bird's-eye view.
export function steer(player,stick,camera,clear,dt){
 if(!clear){
  player.message=clear===false?'건물 정보 로딩 실패 · 다시 밀어 주세요':'건물 확인 중…'
  return false
 }
 const axis=camera.matrixWorld.elements
 const right=axis[0],south=axis[2]
 const dx=stick.x*right-stick.y*south,dz=stick.x*south+stick.y*right
 const step=dt*walkingSpeed(size)
 const {x,z}=player,from=[x,z]
 // Slide along a clear axis if a diagonal step would cross a wall.
 const options=[[dx,dz]]
 if(Math.abs(dx)>1e-6&&Math.abs(dz)>1e-6)options.push(...(Math.abs(dx)>Math.abs(dz)?[[dx,0],[0,dz]]:[[0,dz],[dx,0]]))
 for(const [u,v] of options){
  const next=[x+u*step,z+v*step]
  if(!clear(from,next))continue
  player.x=next[0];player.z=next[1]
  player.facing=Math.atan2(v,u)
  player.distance+=Math.hypot(u,v)*step
  player.message='이동 중'
  return true
 }
 player.message='이동 불가 · 방향을 바꿔 주세요'
 return false
}
