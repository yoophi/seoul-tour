import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {bridge,race,survey,past} from './scene.js'
import {axis,marks,plan,project,pierPixels,spacing,deck} from './data.js'

const ids={bridge:'siteBridge',race:'siteRace',model:'viewModel',facts:'viewFacts',third:'viewThird'}
const $=id=>document.getElementById(ids[id]||id)
const canvas=document.querySelector('canvas')
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,7000)
let renderer
try{
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
}catch(e){
 $('failure').hidden=false
 throw e
}
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const controls=new OrbitControls(camera,canvas)
controls.maxPolarAngle=Math.PI*.494
controls.minPolarAngle=.002
controls.minZoom=.65;controls.maxZoom=9
controls.screenSpacePanning=true
scene.add(new T.HemisphereLight(0xfff9ed,0xc6e1df,1.83))
const sun=new T.DirectionalLight(0xfff3de,2.07)
sun.position.set(-235,445,275)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-320,right:320,top:300,bottom:-300,near:1,far:1300})
sun.shadow.mapSize.set(2048,2048)
sun.shadow.normalBias=.09
scene.add(sun)
const board=new T.Mesh(new T.PlaneGeometry(1900,1900),new T.ShadowMaterial({opacity:.19}))
board.rotation.x=-Math.PI/2;board.position.y=-10.3;board.receiveShadow=true;scene.add(board)
const groups={}
let site='bridge',mode='model',labels=true,points=[],width,height,ready=false
function flag(id,v){$(id).setAttribute('aria-pressed',String(v))}
function marker(text,p,css='',stem=36){
 const el=document.createElement('div')
 el.className='label '+css
 el.style.setProperty('--stem',stem+'px')
 el.textContent=text
 $('labels').append(el)
 points.push({el,position:new T.Vector3(...p),stem})
}
function draw(){
 if(!ready)return
 renderer.render(scene,camera)
 const direction=site==='bridge'?[-axis[1],-axis[0]]:[0,-1]
 const north=new T.Vector3(direction[0],0,direction[1]).transformDirection(camera.matrixWorldInverse)
 $('north').style.transform='rotate('+Math.atan2(north.x,north.y)+'rad)'
 const occupied=[]
 for(const {el,position,stem} of points){
  const p=position.clone().project(camera),x=(p.x+1)*width/2,y=(1-p.y)*height/2
  const a=el.offsetWidth/2
  const blocked= x<a+8||x>width-a-8||y-stem<36||y>height-65||
   (x-a<Math.min(width*.68,480)&&y-stem<Math.min(172,height*.26))||
   (x>width-130&&y-stem<130)||
   (width<=760&&y>height-150)||
   occupied.some(([u,v,b])=>Math.abs(x-u)<a+b+8&&Math.abs(y-stem-v)<32)
  el.style.visibility=blocked?'hidden':'visible'
  if(!blocked)occupied.push([x,y-stem,a])
  el.style.left=x+'px';el.style.top=y+'px'
 }
 canvas.dataset.drawn=String(renderer.info.render.triangles)
}
function resize(){
 width=canvas.clientWidth;height=canvas.clientHeight
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(width,height,false)
 const small=width<=760,ratio=width/height,detail=site==='bridge'&&mode==='third'
 const across=site==='race'?Math.max(930,ratio*935):detail?Math.max(128,ratio*99):
  mode==='facts'?Math.max(small?665:590,ratio*260):Math.max(small?475:570,ratio*328)
 const up=detail?7:small&&height>520?-(site==='race'?38:22):0
 Object.assign(camera,{left:-across/2,right:across/2,top:across/ratio/2+up,bottom:-across/ratio/2+up})
 camera.updateProjectionMatrix()
 draw()
}
function reset(){
 const raceView=site==='race',detail=!raceView&&mode==='third',flat=mode==='facts'||(raceView&&mode==='third')
 controls.target.set(0,raceView?0:14,0)
 const portrait=canvas.clientWidth<=760
 const angle=flat?0:raceView?.34:detail?1.02:portrait?.96:.66
 const elevation=flat?1.567:raceView?.93:detail?.15:portrait?.62:.34
 camera.position.setFromSphericalCoords(1300,Math.PI/2-elevation,angle).add(controls.target)
 camera.zoom=1
 controls.update();resize()
}
function select(next,view){
 ready=false
 site=next;mode=view
 const isBridge=site==='bridge',flat=mode==='facts',third=mode==='third'
 const key=isBridge?(flat?'survey':'span'):(flat?'map':third?'comparison':'relief')
 if(!groups[key]){
  const g=groups[key]=new T.Group()
  if(isBridge)(flat?survey:bridge)(g)
  else{
   g.userData.spots=race(g,!flat&&!third,flat)
   if(third)past(g)
  }
  scene.add(g)
 }
 for(const [id,g] of Object.entries(groups))g.visible=id===key
 board.visible=isBridge&&!flat
 $('labels').replaceChildren();points=[]
 $('year').textContent=(!isBridge&&third?'1957 × 1986':'1986')+'　/　'+(isBridge?'한강 · 성수동':'뚝섬 · 성수동1가')
 $('title').textContent=isBridge?'옛 성수대교':'뚝섬 경마장'
 $('subtitle').textContent=isBridge?flat?'지형도에 표시된 교각 기호 5개와 교면 표고 2점':'수상 구간 4경간 · 경간 120 m · 교폭 19.4 m':
  third?'1957년판 외곽과 1986년판 주로 해석 비교':'건물 기호 37개 · 표고점 6개 · 인천만 평균해면 기준'
 $('note').innerHTML=isBridge?flat?'<b>도면 판독</b>　긴 선은 투영한 교각 기호, 주황 숫자는 도면상 간격입니다. 실측값과 다를 수 있습니다.':
 '<b>추정 모형</b>　1979년 사진과 1986년 지형도 기반<br>부재 치수와 색, 수위는 추정이며 양끝은 생략했습니다.':
 third?'<b>두 외곽 중심 간 46.2 m</b>　실제 이동 여부는 미상입니다.':
 flat?'<b>기호 전사</b>　위치는 추정이며 건물 높이는 미상입니다.':
 '<b>표고 차이 12배</b>　반투명 면은 여섯 점 사이의 보간입니다.<br>건물은 높이 없이 평면 기호로 표시했습니다.'
 $('third').textContent=isBridge?'트러스 근접':'1957 비교'
 $('model').textContent=isBridge?'입체 모형':'표고 모형'
 $('bridgeInfo').hidden=!isBridge;$('raceInfo').hidden=isBridge
 for(const id of ['bridge','race','model','facts','third'])flag(id,id===site||id===mode)
 if(isBridge){
  if(third){
   marker('아치형 개구부',[2.5,9,0],'estimate',116)
   marker('트러스 · 형태 추정',[59,25,7],'estimate',52)
  }else if(flat){
   for(const [x,y] of marks)marker(y.toFixed(1)+' m',[x,0,0],'',canvas.clientWidth<=760?122:40)
   for(let i=0;i<4;i++){
    const x=(project(pierPixels[i])+project(pierPixels[i+1]))/2
    marker('약 '+spacing[i].toFixed(1)+' m',[x,0,0],'estimate',i%2===0||i===3&&width>760?77:24)
   }
  }else{
   marker('경간 120 m',[60,deck(60),0],'',53)
   marker('30.2 m · 모형 밖',[marks[0][0],30.2,0],'',37)
   marker('아치형 교각 · 추정',[-120,13,5],'estimate',46)
   marker('교면 30.0 m',[marks[1][0],30,0],'',30)
  }
 }else{
  if(third)marker('1957년판 외곽',[-151,2,160],'old',38)
  else groups[key].userData.spots.forEach((p,i)=>marker(plan.spotHeights[i][2].toFixed(1)+' m',p,'',i===4?68:22))
  if(!flat)marker('주로 추정',[85,1,-128],'estimate',29)
 }
 ready=true;reset()
 canvas.dataset.view=key
}
function zoom(scale){camera.zoom=T.MathUtils.clamp(camera.zoom*scale,.65,9);camera.updateProjectionMatrix();draw()}
for(const id of ['bridge','race'])$(id).onclick=()=>select(id,'model')
for(const id of ['model','facts','third'])$(id).onclick=()=>select(site,id)
$('reset').onclick=reset
$('plus').onclick=()=>zoom(1.32)
$('minus').onclick=()=>zoom(1/1.32)
$('labelsBtn').onclick=()=>{labels=!labels;$('labels').hidden=!labels;flag('labelsBtn',!labels);draw()}
$('info').onclick=()=>$('sources').showModal()
$('close').onclick=()=>$('sources').close()
for(const a of document.links){a.target='_blank';a.rel='noopener noreferrer'}
canvas.addEventListener('keydown',e=>{
 if(['+','=','-'].includes(e.key))return zoom(e.key==='-'?.8:1.25)
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault()
 const s=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
 s.theta+=e.key==='ArrowLeft'?.13:e.key==='ArrowRight'?-.13:0
 s.phi+=e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0
 camera.position.setFromSpherical(s).add(controls.target);controls.update()
})
controls.addEventListener('change',draw)
window.addEventListener('resize',resize)
const [initial,view]=location.hash.slice(1).split('/')
select(initial==='race'?'race':'bridge',['facts','third'].includes(view)?view:'model')
if(view==='sources')$('info').click()
