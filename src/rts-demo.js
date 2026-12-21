import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {carKit,characters,outfits} from './kenney.js'
import {floorHeight} from './walk-camera.js'
import {renderDistrict} from './building-shadows.js'
import {crowdModel} from './school-crowd.js'
import {kinds,pick,inBox,formation,advance,speedOf,passage,order,slack,roadIndex} from './rts.js'
import {walkTiles} from './walk-detour.js'
import {waterDepth} from './metro-water.js'
import {dataVersion} from './metro-grid.js'

// Open sports ground by Mangwon reservoir: no buildings or mapped trees within 40 m.
const home={x:-615,z:-365}
// Walking pace by outfit (m/s). The police officer jogs; the researcher strolls.
const paces={m:1.8,a:1.5,b:1.6,c:1.4,e:1.5,f:1.4,i:1.1,j:2.6,k:1.6,l:1.3,p:1.5,q:1.2}
const sedans=[['빨간 세단',0xd8382f,13],['파란 세단',0x2f6fd8,10],['흰 세단',0xf2f2ee,8],['검은 세단',0x2b2f36,6]]

function spawn(){
 const units=[]
 characters.forEach((id,i)=>{
  for(const k of [0,1])units.push({kind:'person',type:id,name:outfits[id],speed:paces[id],skin:(i+.5)/characters.length,
   x:home.x-14+(i%6)*2.4+k*.9,z:home.z-6+Math.floor(i/6)*2.6+k*5.4,yaw:Math.PI*.75,
   height:1.62+((i*7+k*3)%10)*.025,phase:i+k*2,stride:0,goal:null})
 })
 sedans.forEach(([name,paint,speed],i)=>units.push({kind:'car',type:'car',name,paint,speed,
  x:home.x+12+(i%2)*7,z:home.z-4+Math.floor(i/2)*9,yaw:Math.PI,goal:null}))
 return units
}

function carModel(scene,count){
 const {parts,material}=carKit()
 const meshes=['paint','trim','wheels'].map(name=>{
  const mesh=new T.InstancedMesh(parts[name],material,count)
  mesh.frustumCulled=false
  scene.add(mesh)
  return mesh
 })
 const transform=new T.Object3D(),color=new T.Color()
 return (cars,ground)=>{
  cars.forEach((u,i)=>{
   transform.position.set(u.x,ground(u)+.24,u.z)
   // The sedan faces +X; unit yaw faces +Z.
   transform.rotation.set(0,u.yaw-Math.PI/2,0)
   transform.updateMatrix()
   for(const mesh of meshes)mesh.setMatrixAt(i,transform.matrix)
   meshes[0].setColorAt(i,color.set(u.paint))
  })
  for(const mesh of meshes)mesh.instanceMatrix.needsUpdate=true
  meshes[0].instanceColor.needsUpdate=true
 }
}

function rings(scene,count){
 const geometry=new T.RingGeometry(.84,1,48).rotateX(-Math.PI/2)
 const material=new T.MeshBasicMaterial({color:0x3dff7c,transparent:true,opacity:.95,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4})
 const mesh=new T.InstancedMesh(geometry,material,count)
 mesh.frustumCulled=false
 mesh.renderOrder=3
 scene.add(mesh)
 // The car body and nearby trees hide part of the ring at an angle. Draw it once
 // more through everything, faintly, so the whole outline always reads.
 const ghost=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({color:0x3dff7c,transparent:true,opacity:.45,depthTest:false,depthWrite:false}),count)
 ghost.instanceMatrix=mesh.instanceMatrix
 ghost.frustumCulled=false
 ghost.renderOrder=4
 scene.add(ghost)
 const transform=new T.Object3D()
 return (selected,ground)=>{
  let i=0
  for(const u of selected){
   transform.position.set(u.x,ground(u)+.06,u.z)
   transform.scale.setScalar(kinds[u.kind].ring)
   transform.updateMatrix()
   mesh.setMatrixAt(i++,transform.matrix)
  }
  mesh.count=ghost.count=i
  mesh.instanceMatrix.needsUpdate=true
 }
}

const gunzip=async response=>{
 if(!response.ok)throw Error(response.status)
 return new Response(response.body.pipeThrough(new DecompressionStream('gzip')))
}

// Building footprints and road centrelines per 2 km region (the walk-mode and
// road files) and the overview water field. Fetched on demand, kept for the session.
function obstacleMap(){
 const tiles=new Map(),roads=new Map(),pending=new Map()
 let depth=()=>-99,clear=null,onRoad=null
 const water=fetch('metro-water.bin?v=1').then(gunzip).then(r=>r.arrayBuffer()).then(b=>{depth=waterDepth(new Uint8Array(b));clear=null})
 function tile({id,x,z}){
  const read=name=>fetch('./metro-data/'+id+'-'+name+'.bin'+dataVersion).then(gunzip).then(r=>r.json())
  if(!pending.has(id))pending.set(id,Promise.all([read('walk'),read('roads')]).then(([shapes,{roads:rows}])=>{
   tiles.set(id,shapes.map(p=>p.map(([a,b])=>[a+x,b+z])))
   roads.set(id,rows.map(([points,width,,,kind])=>[points.map(([a,b])=>[a+x,b+z]),width,kind]))
   clear=onRoad=null
  }).catch(error=>{pending.delete(id);throw error}))
  return pending.get(id)
 }
 function passages(){
  if(!clear){
   const polygons=[...tiles.values()].flat()
   const map=r=>Object.fromEntries(Object.keys(kinds).map(k=>[k,passage(polygons,(x,z)=>depth(x,z),kinds[k].radius+r)]))
   clear={plan:map(slack),stand:map(0)}
  }
  return clear
 }
 return {
  async cover(a,b){
   await Promise.all([water,...walkTiles([a,b],kinds.car.radius).map(tile)])
   onRoad??=roadIndex([...roads.values()].flat())
   return {clear:passages().plan,onRoad}
  },
  free:(kind,p)=>passages().stand[kind](p)
 }
}

function panel(){
 const hud=document.createElement('section')
 hud.id='rtsHud'
 hud.innerHTML=`
 <style>
 #rtsHud{position:fixed;inset:0;z-index:2;pointer-events:none;font-variant-numeric:tabular-nums}
 #rtsHud .glass{pointer-events:auto;position:absolute}
 #rtsHud header{top:max(14px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:6px 8px 6px 18px}
 #rtsHud header strong{font-size:16px;white-space:nowrap}
 #rtsHud header a{font-size:22px;padding:0 10px}
 #rtsHud aside{left:14px;bottom:14px;width:300px;padding:12px 16px;border-radius:18px;font-size:12.5px;line-height:1.6;color:#2f4f48}
 #rtsHud aside b{color:#086552}
 #rtsHud dl{display:grid;grid-template-columns:auto 1fr;gap:1px 10px;margin:6px 0 0}
 #rtsHud dt{font-weight:600;color:#0b5b4b;white-space:nowrap}
 #rtsHud dd{margin:0}
 #rtsHud footer{right:14px;bottom:14px;max-width:min(420px,calc(100vw - 360px));padding:10px 14px;border-radius:18px;font-size:13px;color:#2f4f48}
 #rtsHud #rtsGroups{color:#5d7a73;font-size:12px}
 #rtsBox{position:fixed;border:1.5px solid #3dff7c;background:#3dff7c22;pointer-events:none;z-index:3}
 @media(max-width:760px){#rtsHud aside{display:none}#rtsHud footer{max-width:none;left:14px}}
 </style>
 <header class="glass"><strong>RTS 유닛 조작 테스트 · 사람 24 · 차량 4</strong>
 <a href="./#v=${home.x},10,${home.z},0.6,0.8,320" aria-label="테스트 종료">×</a></header>
 <aside class="glass"><b>조작</b><dl>
 <dt>좌클릭</dt><dd>유닛 선택 · 빈 곳은 해제</dd>
 <dt>좌드래그</dt><dd>박스 안 유닛 모두 선택</dd>
 <dt>Shift</dt><dd>선택에 추가·빼기</dd>
 <dt>더블클릭</dt><dd>화면 안 같은 직업·차종 전부</dd>
 <dt>우클릭</dt><dd>대형 이동 · 건물과 물은 돌아감 · 차량은 도로 우선</dd>
 <dt>Ctrl+1~9</dt><dd>부대 지정 · 숫자로 다시 선택</dd>
 <dt>Ctrl+A · S · Esc</dt><dd>전체 선택 · 정지 · 해제</dd>
 <dt>Space+드래그</dt><dd>지도 이동(방향키도 가능)</dd>
 <dt>휠</dt><dd>확대 · 축소</dd>
 <dt>Alt+드래그</dt><dd>시점 회전(가운데 버튼도 가능)</dd>
 </dl></aside>
 <footer class="glass"><div id="rtsSelection">선택 없음</div><div id="rtsGroups"></div></footer>
 <div id="rtsBox" hidden></div>`
 document.body.append(hud)
 return selector=>hud.querySelector(selector)
}

export function rtsDemo({scene,stream,environment,layers,renderer,update,canvas,camera,view,sun,height}){
 document.title='RTS 유닛 조작 테스트 · 망원유수지 운동장'
 const units=spawn(),people=units.filter(u=>u.kind==='person'),cars=units.filter(u=>u.kind==='car')
 const selected=new Set(),groups=new Map()
 const $=panel(),box=$('#rtsBox')
 const orbit=new OrbitControls(camera,canvas)
 // Left is ours for selection; the right button issues orders.
 orbit.mouseButtons={LEFT:null,MIDDLE:T.MOUSE.ROTATE,RIGHT:null}
 orbit.screenSpacePanning=false
 orbit.maxPolarAngle=1.3
 orbit.listenToKeyEvents(window)
 orbit.keyPanSpeed=40
 orbit.addEventListener('change',update)
 function resize(){
  Object.assign(camera,{left:-innerWidth/2,right:innerWidth/2,top:innerHeight/2,bottom:-innerHeight/2})
  orbit.minZoom=innerWidth/1500
  orbit.maxZoom=innerWidth/12
  camera.updateProjectionMatrix()
 }
 resize()
 window.addEventListener('resize',()=>{resize();update()})
 orbit.target.set(home.x,height(home.x,home.z)+1,home.z)
 camera.position.setFromSphericalCoords(80000,Math.PI/2-.85,.6).add(orbit.target)
 camera.zoom=Math.min(innerWidth/80,innerHeight/60)
 camera.updateProjectionMatrix()
 orbit.update()

 let floors=[]
 const obstacles=obstacleMap()
 obstacles.cover([home.x,home.z],[home.x,home.z]).catch(error=>console.warn(error))
 const ground=u=>floorHeight(floors,u.x,u.z)??height(u.x,u.z)
 const crowd=crowdModel(scene,people.length,u=>({x:u.x,z:u.z,yaw:u.yaw,stride:u.stride,arrived:!u.goal}))
 crowd.dress(people)
 const drawCars=carModel(scene,cars.length),drawRings=rings(scene,units.length)
 const marker=new T.Mesh(new T.RingGeometry(.7,1,40).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({color:0x7dffb0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}))
 marker.renderOrder=3;marker.visible=false;scene.add(marker)
 let markedAt=-1

 const point=new T.Vector3()
 function screen(u){
  point.set(u.x,ground(u)+(u.kind==='car'?.8:.9),u.z).project(camera)
  if(point.z>1)return null
  return {x:(point.x+1)*innerWidth/2,y:(1-point.y)*innerHeight/2,r:kinds[u.kind].radius*camera.zoom*1.3}
 }
 const ray=new T.Raycaster()
 // Orthographic rays are parallel, so a few passes against the height field converge.
 function groundAt(x,y){
  ray.setFromCamera({x:x/innerWidth*2-1,y:1-2*y/innerHeight},camera)
  const {origin:o,direction:d}=ray.ray
  let level=orbit.target.y-1,p={x:o.x,z:o.z}
  for(let k=0;k<5;k++){
   const t=(level-o.y)/d.y
   p={x:o.x+d.x*t,z:o.z+d.z*t}
   level=floorHeight(floors,p.x,p.z)??height(p.x,p.z)
  }
  return p
 }
 function refresh(){
  const count=new Map()
  for(const u of selected)count.set(u.name,(count.get(u.name)||0)+1)
  const one=selected.size===1&&[...selected][0]
  $('#rtsSelection').textContent=one?'선택 1 · '+one.name+' · '+(one.kind==='car'?Math.round(speedOf(one)*3.6)+' km/h':speedOf(one)+' m/s'):
   selected.size?'선택 '+selected.size+' · '+[...count].map(([n,c])=>n+' '+c).join(', '):'선택 없음'
  $('#rtsGroups').textContent=groups.size?'부대 '+[...groups].filter(([,g])=>g.length).map(([k,g])=>k+'번 '+g.length).join(' · '):''
  update()
 }
 function choose(list,add){
  if(!add)selected.clear()
  const toggle=add&&list.length===1
  for(const u of list){
   if(toggle&&selected.has(u))selected.delete(u)
   else selected.add(u)
  }
  refresh()
 }

 let drag=null,panning=false
 // The map's CSS default is a grab hand; units want the arrow until Space is held.
 canvas.style.cursor='default'
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.altKey||panning)return
  drag={x:e.clientX,y:e.clientY,moved:false}
 })
 window.addEventListener('pointermove',e=>{
  if(!drag)return
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return
  drag.moved=true
  Object.assign(box.style,{left:Math.min(e.clientX,drag.x)+'px',top:Math.min(e.clientY,drag.y)+'px',
   width:Math.abs(e.clientX-drag.x)+'px',height:Math.abs(e.clientY-drag.y)+'px'})
  box.hidden=false
 })
 window.addEventListener('pointerup',e=>{
  if(!drag||e.button!==0)return
  const points=units.map(screen),start=drag
  drag=null;box.hidden=true
  if(start.moved)choose(inBox(points,start,{x:e.clientX,y:e.clientY}).map(i=>units[i]),e.shiftKey)
  else{
   const i=pick(points,e.clientX,e.clientY)
   choose(i<0?[]:[units[i]],e.shiftKey)
  }
 })
 canvas.addEventListener('dblclick',e=>{
  const points=units.map(screen),i=pick(points,e.clientX,e.clientY)
  if(i<0)return
  choose(units.filter((u,k)=>u.type===units[i].type&&points[k]&&points[k].x>=0&&points[k].x<=innerWidth&&points[k].y>=0&&points[k].y<=innerHeight),e.shiftKey)
 })
 let orders=0
 canvas.addEventListener('contextmenu',async e=>{
  e.preventDefault()
  if(!selected.size)return
  const target=groundAt(e.clientX,e.clientY),group=[...selected],ticket=++orders
  for(const u of group)u.ticket=ticket
  marker.position.set(target.x,(floorHeight(floors,target.x,target.z)??height(target.x,target.z))+.08,target.z)
  marker.material.color.set(0x7dffb0)
  markedAt=performance.now()
  update()
  const cx=group.reduce((s,u)=>s+u.x,0)/group.length,cz=group.reduce((s,u)=>s+u.z,0)/group.length
  let clear,onRoad
  try{({clear,onRoad}=await obstacles.cover([cx,cz],[target.x,target.z]))}
  catch(error){console.warn('장애물 정보를 불러오지 못해 직선으로 이동합니다',error)}
  let reached=0
  for(const [u,goal] of formation(group,target)){
   // A later order to this unit wins over this one.
   if(u.ticket!==ticket)continue
   if(!clear){u.goal=goal;u.path=null;reached++}
   else if(order(u,goal,clear[u.kind],onRoad))reached++
  }
  if(!reached){marker.material.color.set(0xff5a4f);markedAt=performance.now()}
  update()
 })
 window.addEventListener('keydown',e=>{
  if(e.key==='Alt'){orbit.mouseButtons.LEFT=T.MOUSE.ROTATE;return}
  // Space+drag pans, as on the main map. Keep the page from scrolling.
  if(e.code==='Space'){e.preventDefault();panning=true;orbit.mouseButtons.LEFT=T.MOUSE.PAN;canvas.style.cursor='grab';return}
  const ctrl=e.ctrlKey||e.metaKey
  if(/^[1-9]$/.test(e.key)){
   e.preventDefault()
   if(ctrl)groups.set(e.key,[...selected])
   else choose(groups.get(e.key)||[],e.shiftKey)
   refresh()
  }else if(ctrl&&e.key.toLowerCase()==='a'){e.preventDefault();choose(units,false)}
  else if(e.key==='Escape')choose([],false)
  else if(e.key.toLowerCase()==='s'&&!ctrl){for(const u of selected){u.goal=null;u.path=null;u.ticket=0}update()}
 })
 function release(){panning=false;orbit.mouseButtons.LEFT=null;canvas.style.cursor='default'}
 window.addEventListener('keyup',e=>{if(e.key==='Alt'||e.code==='Space')release()})
 window.addEventListener('blur',release)

 let last,ready=false
 return now=>{
  const dt=last===undefined?0:Math.min(.1,(now-last)/1000)
  last=now
  const moving=advance(units,dt,obstacles.free)
  camera.updateMatrixWorld()
  const {x,y,z}=orbit.target
  Object.assign(view,{x,y,z,a:orbit.getAzimuthalAngle(),e:Math.PI/2-orbit.getPolarAngle(),span:innerWidth/camera.zoom})
  const state=stream.sync(camera,view,layers,false,environment,false)
  floors=stream.floors()
  if(!ready&&(floorHeight(floors,home.x,home.z)!==undefined||state.visible&&state.visible===state.wanted))ready=true
  stream.animate(layers,view,environment)
  crowd.draw(people,0,floors,height)
  drawCars(cars,ground)
  drawRings(selected,ground)
  const age=(now-markedAt)/600
  marker.visible=markedAt>=0&&age<1
  if(marker.visible){
   marker.scale.setScalar(.6+age*1.6)
   marker.material.opacity=1-age
  }
  renderDistrict(renderer,scene,camera,sun,view,layers)
  // Read by browser checks to map world metres to screen pixels.
  Object.assign(document.body.dataset,{ready,zoom:camera.zoom})
  if(moving||marker.visible||state.blending||!ready)update()
 }
}
