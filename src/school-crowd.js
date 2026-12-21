import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {blockyParts,blockHeight,footOffset,characters,skinCell} from './kenney.js'
import {transferPlan,transferAt} from './school-transfer.js'
import {floorHeight} from './walk-camera.js'
import {renderDistrict} from './building-shadows.js'
import {bearing,entrancePlan,walkerAt,world} from './donggyo-paths.js'

export function crowdModel(scene,count,positionAt){
 const transform=new T.Object3D(),matrix=new T.Matrix4(),cell=new T.Vector2(),color=new T.Color()
 const parts=blockyParts().map(({geometry,material,pose})=>{
  const mesh=new T.InstancedMesh(geometry,material,count)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  scene.add(mesh)
  return {mesh,pose}
 })
 return {
  dress(people){
   people.forEach(({skin},i)=>{
    skinCell(Math.floor(skin*characters.length),cell)
    color.setRGB(cell.x,cell.y,0)
    for(const {mesh} of parts)mesh.setColorAt(i,color)
   })
   for(const {mesh} of parts)mesh.instanceColor.needsUpdate=true
  },
  draw(people,seconds,floors,height,plot){
   let passed=0,arrived=0
   for(const [i,p] of people.entries()){
    const position=positionAt(p,seconds)
    const {x,z,yaw,stride}=position
    if(position.passed)passed++
    if(position.arrived)arrived++
    const y=floorHeight(floors,x,z)??height(x,z)
    if(plot)plot(x,y,z,p.route.id)
    const swing=position.arrived||position.waiting?0:Math.sin(stride*4.6+p.phase),scale=p.height/blockHeight
    transform.position.set(x,y+.1+footOffset(swing)*scale,z)
    transform.rotation.y=yaw
    transform.scale.setScalar(scale)
    transform.updateMatrix()
    for(const {mesh,pose} of parts)mesh.setMatrixAt(i,matrix.multiplyMatrices(transform.matrix,pose(swing)))
   }
   for(const {mesh} of parts)mesh.instanceMatrix.needsUpdate=true
   return {passed,arrived}
  }
 }
}

function panel(transfer){
 const hud=document.createElement('section')
 hud.id='crowdHud'
 hud.innerHTML=`
 <style>
 #crowdHud{position:fixed;inset:0;z-index:2;pointer-events:none;font-variant-numeric:tabular-nums}
 #crowdHud canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
 #crowdHud .glass{pointer-events:auto;position:absolute;left:50%;transform:translateX(-50%);max-width:calc(100vw - 20px);display:flex;align-items:center;gap:5px}
 #crowdHud header{top:max(14px,env(safe-area-inset-top));padding:5px 6px 5px 18px}
 #crowdHud header strong{padding-right:10px;white-space:nowrap;font-size:16px}
 #crowdHud header button{padding:0 12px}
 #crowdHud a{font-size:22px;padding:0 10px}
 #crowdHud footer{bottom:max(16px,env(safe-area-inset-bottom));border-radius:22px;padding:13px 18px;width:435px;flex-direction:column}
 #crowdHud footer div{display:flex;align-items:center;width:100%;justify-content:space-between;gap:4px}
 #crowdHud small{color:#47675e;font-size:13px}
 #crowdHud b{color:#086552;font-size:17px}
 #crowdHud input{width:100%;margin:0;accent-color:#08735e;cursor:pointer;height:22px}
 #crowdHud footer button{background:#e5f2ec;padding:0 12px;color:#095847}
 #crowdHud #crowdPlay{background:#095f50;color:white;width:40px;padding:0;font-size:16px}
 #crowdHud #crowdRate{min-width:58px}
 #crowdHud time{margin-right:auto;padding:0 6px;color:#345951;font-size:13px}
 @media(max-width:440px){
 #crowdHud header strong{font-size:14px;padding-right:2px}
 #crowdHud header button,#crowdHud a{padding:0 6px;font-size:13px}
 #crowdHud header{gap:1px;padding-left:10px}
 #crowdHud footer{padding:10px 12px}
 #crowdHud small,#crowdHud time{font-size:12px}
 #crowdHud b{font-size:15px}
 #crowdHud #crowdRate{min-width:44px;padding:0 7px}
 }
 </style>
 <header class="glass">
 ${transfer?`<strong>동교초 → 성산초</strong>
 <button data-view="school">출발</button><button data-view="routes">경로</button><button data-view="follow">추적</button><button data-view="yard">도착</button>`:`
 <strong>서울동교초</strong>
 <button data-view="start">출발지</button><button data-view="school">전경</button><button data-view="gate">남문</button><button data-view="yard">운동장</button>`}
 <a href="./#v=-59,15,-273,0.255,0.95,170" aria-label="시뮬레이션 종료">×</a></header>
 <footer class="glass">
 <div><small id="crowdTotal">1,000명</small><small>${transfer?'동교초 출발':'교문 통과'} <b id="crowdPassed">0</b></small><small>${transfer?'성산초 도착':'운동장 도착'} <b id="crowdArrived">0</b></small></div>
 <input type="range" aria-label="입장 진행 시간" value="0" min="0" step="any">
 <div><button id="crowdPlay"></button><time></time><button id="crowdRate" aria-label="재생 배속"></button>
 <button id="crowdReset">${transfer?'경로 섞기':'다시 배치'}</button></div></footer>`
 document.body.append(hud)
 return selector=>hud.querySelector(selector)
}

const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
// Keep walkers legible at district scale. Project the same 3D positions as
// the figures, and leave the close views free of symbols.
function routeOverlay(camera,height){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 document.querySelector('#crowdHud').prepend(canvas)
 const colors=['#ffc55e','#61ffe0','#8ad3ff']
 const point=new T.Vector3()
 function project(x,y,z){
  point.set(x,y,z).project(camera)
  point.x=(point.x+1)*innerWidth/2
  point.y=(1-point.y)*innerHeight/2
  return point
 }
 function plot(x,y,z,id){
  const p=project(x,y+.8,z)
  ctx.fillStyle=colors[Math.floor(id/2)]
  ctx.beginPath();ctx.arc(p.x,p.y,2.1,0,Math.PI*2);ctx.fill()
 }
 return (visible,routes)=>{
  canvas.hidden=!visible
  if(!visible)return
  const scale=Math.min(devicePixelRatio,2)
  if(canvas.width!==Math.round(innerWidth*scale)||canvas.height!==Math.round(innerHeight*scale)){
   canvas.width=Math.round(innerWidth*scale);canvas.height=Math.round(innerHeight*scale)
   ctx.setTransform(scale,0,0,scale,0,0)
  }
  ctx.clearRect(0,0,innerWidth,innerHeight)
  ctx.lineJoin='round'
  for(const route of routes){
   ctx.beginPath()
   for(const [x,z] of route.points){
    const p=project(x,height(x,z),z)
    ctx.lineTo(p.x,p.y)
   }
   ctx.lineWidth=6;ctx.strokeStyle='#0e253ad9';ctx.stroke()
   ctx.lineWidth=1.5;ctx.strokeStyle=colors[Math.floor(route.id/2)]+'ac';ctx.stroke()
  }
  return plot
 }
}

export function schoolCrowd({transfer,scene,stream,environment,layers,renderer,update,canvas,camera,view,sun,height}){
 document.title=transfer?'동교초 → 성산초 · 1,000명 이동':'서울동교초 · 1,000명 운동장 입장'
 const makePlan=transfer?transferPlan:entrancePlan,positionAt=transfer?transferAt:walkerAt
 let plan=makePlan(),seconds=0,playing=true,last,rate=transfer?32:8,ready=false,active
 const $=panel(transfer),orbit=new OrbitControls(camera,canvas)
 orbit.screenSpacePanning=false
 orbit.maxPolarAngle=1.35
 orbit.minPolarAngle=.01
 orbit.addEventListener('change',update)
 function resize(){
  Object.assign(camera,{left:-innerWidth/2,right:innerWidth/2,top:innerHeight/2,bottom:-innerHeight/2})
  orbit.minZoom=transfer?Math.min(innerWidth/1550,innerHeight/1500):Math.min(innerWidth/540,innerHeight/520)
  orbit.maxZoom=innerWidth/14
  camera.updateProjectionMatrix()
 }
 resize()
 window.addEventListener('resize',resize)
 const overlay=transfer?routeOverlay(camera,height):null
 const views=transfer?{
  school:[...world(-2,14),104,99,1.12,bearing],routes:[280,5,1020,1020,1.24,0],
  follow:[0,0,74,72,.94,0],yard:[663,249,105,97,1.1,.228]
 }:{
  start:[...world(0,-122),405,486,1.32,bearing],school:[...world(-2,14),104,99,1.12,bearing],
  gate:[...world(1,4),32,29,.77,bearing],yard:[...world(-4,30),82,65,1.05,bearing]
 }
 function focus(name){
  active=name
  const [x,z,w,h,e,angle]=views[name]
  orbit.target.set(x,height(x,z)+1,z)
  camera.position.setFromSphericalCoords(80000,Math.PI/2-e,angle).add(orbit.target)
  camera.zoom=Math.min(innerWidth/w,innerHeight/h)
  camera.updateProjectionMatrix()
  orbit.update()
  for(const id in views)$('[data-view="'+id+'"]').setAttribute('aria-pressed',id===name)
  update()
 }
 let autoView=transfer
 orbit.addEventListener('start',()=>{autoView=false})
 for(const name in views)$('[data-view="'+name+'"]').onclick=()=>{autoView=false;focus(name)}
 focus('school')
 const crowd=crowdModel(scene,plan.people.length,positionAt),seek=$('input'),play=$('#crowdPlay')
 function reset(){
  crowd.dress(plan.people)
  seconds=0;last=undefined;playing=true
  seek.max=plan.duration
  update()
 }
 reset()
 $('#crowdReset').onclick=()=>{plan=makePlan();reset()}
 $('#crowdRate').onclick=()=>{rate=rate===(transfer?64:16)?1:rate*2;update()}
 play.onclick=()=>{
  if(seconds>=plan.duration)seconds=0
  playing=!playing;last=undefined;update()
 }
 seek.oninput=()=>{playing=false;seconds=Number(seek.value);update()}
 return now=>{
  if(ready&&playing&&last!==undefined)seconds=Math.min(plan.duration,seconds+rate*Math.min(.25,(now-last)/1000))
  last=now
  if(seconds>=plan.duration)playing=false
  if(autoView){
   const name=seconds<plan.duration*.1?'school':seconds<plan.duration*.68?'routes':'yard'
   if(name!==active)focus(name)
  }
  if(active==='follow'){
   // Track the first walker in the middle queue, preserving user rotation and zoom.
   const subject=transferAt(plan.people.find(p=>p.route.id>=2),seconds)
   const target=new T.Vector3(subject.x,height(subject.x,subject.z)+1,subject.z)
   camera.position.sub(orbit.target).add(target)
   orbit.target.copy(target)
  }
  camera.updateMatrixWorld()
  const {x,y,z}=orbit.target
  Object.assign(view,{x,y,z,a:orbit.getAzimuthalAngle(),e:Math.PI/2-orbit.getPolarAngle(),span:innerWidth/camera.zoom})
  const state=stream.sync(camera,view,layers,false,environment,false)
  const floors=stream.floors()
  if(!ready&&(floorHeight(floors,-52,-257)!==undefined||state.visible&&state.visible===state.wanted))ready=true
  environment.elapsed=seconds
  stream.animate(layers,view,environment)
  const plot=overlay?.(active==='routes',plan.routes)
  const {passed,arrived}=crowd.draw(plan.people,seconds,floors,height,plot)
  renderDistrict(renderer,scene,camera,sun,view,layers)
  $('#crowdPassed').textContent=passed.toLocaleString('ko-KR')
  $('#crowdArrived').textContent=arrived.toLocaleString('ko-KR')
  $('#crowdTotal').textContent=arrived===plan.people.length?'도착 완료':'총 1,000명'
  $('#crowdRate').textContent=rate+'×'
  $('time').textContent=ready?clock(seconds)+' / '+clock(plan.duration):'준비 중'
  seek.value=seconds
  play.textContent=playing?'Ⅱ':seconds===plan.duration?'↻':'▶'
  play.setAttribute('aria-label',playing?'일시정지':seconds===plan.duration?'다시 재생':'재생')
  document.body.dataset.ready=String(ready)
  if(playing&&ready||state.blending)update()
 }
}
