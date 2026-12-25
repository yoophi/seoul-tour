import * as T from 'three'
import {dataVersion} from './metro-grid.js'
import {walkingSpeed} from './walk-giant.js'
import {size} from './game-player.js'
import {floorHeight} from './walk-camera.js'
import {approach,impactMap,minRun,wallHeight} from './impact-world.js'
import {debris} from './impact-debris.js'
import {throwing} from './impact-throw.js'

function controls(hud,update){
 document.title='거인 충돌 실험 · 서울투어'
 hud.querySelector('header strong').textContent='충돌 실험'
 const panel=document.createElement('details')
 panel.id='impact'
 panel.open=innerWidth>720&&innerHeight>570
 panel.innerHTML=`<style>
 #impact{position:absolute;top:calc(var(--t) + 60px);left:var(--l);pointer-events:auto;
 width:min(272px,90vw);max-height:calc(100dvh - 170px);overflow:auto;box-sizing:border-box;
 padding:12px 16px;color:#123b38;background:#fffffff5;border-radius:18px;
 box-shadow:0 4px 20px #0a383638;font:600 13px/1.5 system-ui;font-variant-numeric:tabular-nums}
 #impact summary{font-size:15px;cursor:pointer}
 #impact summary span{float:right;color:#127567;font-size:12px}
 #impact label{display:grid;grid-template-columns:54px 1fr 57px;align-items:center;min-height:32px}
 #impact input{width:100%;min-width:0;accent-color:#107666;cursor:pointer}
 #impact b{text-align:right}
 #impact p{margin:6px 0;color:#496864;font-size:12px}
 #impact section{margin-top:12px;padding-top:10px;border-top:1px solid #ceddd8}
 #impact section.sliders{margin:0;padding:0;border:none}
 #impact div{display:flex;gap:5px}
 #impact button{flex:1;background:#e0efe9;color:#0e554d;border-radius:10px;justify-content:center}
 #impact button.primary{background:#096c5b;color:white}
 #impact button:disabled{opacity:.5;cursor:default}
 #impact [data-result]{color:#f4fffc;background:#143d37;padding:9px 11px;border-radius:10px;margin:10px 0 0;word-break:keep-all}
 #impact [data-aim]{color:#975600}
 #impact:not([open]){width:190px}
 @media(any-pointer:coarse),(max-width:720px),(max-height:550px){
  #impact{top:calc(var(--t) + 60px);max-height:calc(100dvh - var(--stick) - var(--b) - var(--t) - 76px);overscroll-behavior:contain}
  #impact summary{position:sticky;top:-12px;z-index:1;background:white;padding:10px 0;margin:-10px 0 0}
 }
 @media(max-width:560px) and (orientation:portrait){#impact{max-height:max(112px,calc(100dvh - var(--t) - var(--b) - 258px))}}
 </style>
 <summary>거인 실험실 <span>망원 · 150 m</span></summary>
 <p data-aim>조준 준비 중…</p>
 <section class="sliders"></section>
 <div><button data-fire class="primary" disabled>돌 던지기</button></div>
 <section>정면 충돌 · <span data-count>저층 0채 파괴</span>
 <p>${wallHeight} m 이상은 우회합니다. 아래 속도 이상으로 ${minRun} m 이상 달리면 충돌 부위만 파괴됩니다.</p>
 <section class="sliders"></section>
 <p data-run></p>
 <div><button data-walk>걷기</button><button data-charge class="primary">돌진</button><button data-stop>정지</button></div>
 <p data-result role="status">노란 원이 예상 착탄점입니다.</p>
 </section>
 <section><div><button data-again>처음부터 다시</button></div></section>`
 hud.append(panel)
 const get=name=>panel.querySelector('[data-'+name+']')
 const inputs={}
 for(const [key,title,min,max,initial,unit] of [
  ['angle','고도각',-55,60,-12,'°'],['yaw','좌우각',-90,90,-12,'°'],
  ['speed','투척 속도',20,65,42,' m/s'],['threshold','돌진 기준',14,30,20,' m/s']]){
  const label=document.createElement('label')
  label.innerHTML=title+'<input type="range"><b></b>'
  const input=inputs[key]=label.querySelector('input')
  Object.assign(input,{min,max,value:initial})
  input.oninput=()=>{label.lastChild.textContent=input.value+unit;update()}
  input.onkeydown=e=>{if(e.key.startsWith('Arrow'))e.stopPropagation()}
  input.onpointerup=()=>input.blur()
  input.oninput()
  panel.querySelectorAll('.sliders')[key==='threshold'?1:0].append(label)
 }
 panel.addEventListener('click',e=>{if(e.target.matches('button'))e.target.blur()})
 get('again').onclick=()=>location.reload()
 return {get,fire:get('fire'),settings:()=>Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,+v.value])),
  message:text=>get('result').textContent=text,
  aim:row=>get('aim').textContent=row?'예상 명중 · '+row.height.toFixed(1)+' m 건물':'예상 착지 · 지면 또는 구역 밖'}
}

export async function createImpact({scene,stream,update,height}){
 const response=await fetch('./map.json'+dataVersion)
 if(!response.ok)throw Error('망원 건물 로드 실패')
 const world=impactMap((await response.json()).buildings)
 const run=approach()
 let player,sprint,stop,ui,destruction,stone,direct,floors=[],crushed=0,blocked=false
 const floor=(x,z)=>floorHeight(floors,x,z)??height(x,z)
 function report(kind,row,result){
  if(!result)return ui.message('분할할 수 없는 건물입니다.')
  if(kind==='walk'){
   ui.get('count').textContent='저층 '+(++crushed)+'채 파괴'
   return
  }
  const label=kind==='throw'?'돌 명중':'돌진 충돌'
  ui.message(label+' · '+row.height.toFixed(1)+' m 건물 · '+result.loose+'조각 분리 · '+result.left+'/'+result.total+' 유지')
 }
 function halt(){
  direct=null
  sprint.hold('charge',false)
  run.reset()
 }
 function connect(options){
  const {hud,avatar,rig,cancel}=options
  player=options.player
  sprint=options.sprint
  stop=options.stop
  rig.tilt=35
  rig.look(-242,0)
  // Keep the starting target inside the right edge on narrow screens.
  if(innerWidth<500)rig.zoom(500/innerWidth)
  ui=controls(hud,update)
  destruction=debris(scene,stream,report)
  stone=throwing({scene,stream,avatar,debris:destruction,world,ui})
  ui.fire.onclick=()=>{stone.fire();update()}
  ui.get('stop').onclick=()=>{cancel();ui.message('정지 · 도움닫기 초기화');ui.get('run').textContent=''}
  for(const action of ['walk','charge'])ui.get(action).onclick=()=>{
   if(hud.dataset.ready!=='true')return
   cancel()
   blocked=false
   direct=action
   player.heading=player.facing??player.heading
   player.facing=undefined
   sprint.hold('charge',action==='charge')
   player.message=action==='charge'?'정면 돌진 중':'정면 걷는 중'
   ui.message('진행 방향의 낮은 건물을 부숩니다.')
   update()
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&direct)cancel()})
 }
 function forward(dt){
  const step=walkingSpeed(size)*dt
  player.x+=Math.cos(player.heading)*step
  player.z+=Math.sin(player.heading)*step
  player.distance+=step
  return true
 }
 function travel(dt,scaled,move){
  const a=[player.x,player.z],before=player.distance
  if(!move(scaled)){
   run.reset()
   if(!blocked)ui.get('run').textContent=''
   return false
  }
  const b=[player.x,player.z],speed=Math.hypot(b[0]-a[0],b[1]-a[1])/dt
  const {wall,low,end,edge}=world.sweep(a,b)
  const {length,qualified}=run.record(a,end,speed,scaled>dt,ui.settings().threshold)
  const contact=({row,point:[x,z]},kind)=>destruction.hit(row,new T.Vector3(x,floor(x,z)+Math.min(10,row.height*.45),z),kind)
  for(const hit of low)contact(hit,'walk')
  if(blocked&&wall&&Math.hypot(end[0]-a[0],end[1]-a[1])<1e-6&&!direct){
   player.x=a[0];player.z=a[1];player.distance=before
   player.message='건물 앞 정지 · 방향을 바꿔 주세요'
   return false
  }
  blocked=!!wall
  ui.get('run').textContent=(wall?'충돌 직전 ':'이동 시 ')+speed.toFixed(1)+' m/s · 유효 질주 '+Math.floor(length)+' m'
  if(wall||edge){
   player.x=end[0];player.z=end[1]
   player.distance=before+Math.hypot(end[0]-a[0],end[1]-a[1])
   halt()
   stop(edge?'실험 구역 경계':'건물 앞 정지 · 우클릭으로 우회')
   if(wall&&qualified)contact(wall,'charge')
   else if(wall)ui.message(wall.row.height.toFixed(1)+' m 건물 · 속도 또는 도움닫기 부족 · 손상 없음')
  }
  return player.distance>before
 }
 function frame(dt,ground,facing,moving){
  floors=ground
  if(direct==='charge'&&sprint.state==='exhausted'){halt();stop('숨이 차서 정지')}
  ui.get('charge').disabled=sprint.state==='exhausted'||!!direct
  ui.get('walk').disabled=!!direct
  const busy=destruction.frame(dt,floor)
  const flight=stone.frame(dt,floor,facing,moving||!!direct||!!player.trail||facing!==(player.facing??player.heading))
  if(busy||flight||direct)update()
 }
 return {spawn:{x:-523.35,z:-203.85,heading:0},planner:world.planner,connect,frame,travel,forward,halt,
  get direct(){return direct}}
}
