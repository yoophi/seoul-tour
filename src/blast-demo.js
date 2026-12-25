import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {floorHeight} from './walk-camera.js'
import {renderDistrict,invalidateShadow} from './building-shadows.js'
import {fracturing,strike,step,seeded,aimAt,shellAt,body,rubblePile} from './blast.js'

// Same open sports ground as the RTS test. Houses, shops and a 13-storey block
// stand 50-160 m away.
const home={x:-615,z:-365},range=260,barrel=6.4,reload=.9,power=5.6
const concrete=[0xb9b2a6,0xa8a298,0xc6bfb2,0x98938b]

function panel(){
 const hud=document.createElement('section')
 hud.id='blastHud'
 hud.innerHTML=`
 <style>
 #blastHud{position:fixed;inset:0;z-index:2;pointer-events:none;font-variant-numeric:tabular-nums}
 #blastHud .glass{pointer-events:auto;position:absolute;left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 20px);display:flex;align-items:center;gap:10px}
 #blastHud header{top:max(14px,env(safe-area-inset-top));padding:6px 8px 6px 18px}
 #blastHud header strong{font-size:16px;white-space:nowrap}
 #blastHud header a{font-size:22px;padding:0 10px}
 #blastHud footer{bottom:max(16px,env(safe-area-inset-bottom));padding:10px 12px 10px 18px;border-radius:20px;font-size:13px;color:#2f4f48}
 #blastHud footer small{display:block;color:#5d7a73;font-size:12px}
 #blastHud button{white-space:nowrap;background:#095f50;color:white;padding:0 14px}
 </style>
 <header class="glass"><strong>건물 폭파 테스트</strong>
 <a href="./#v=${home.x},10,${home.z},0,0.6,320" aria-label="테스트 종료">×</a></header>
 <footer class="glass"><div><span id="blastState" role="status">건물을 누르면 대포를 쏩니다</span>
 <small>누르기 발사 · 드래그 회전 · 휠·두 손가락 확대</small></div>
 <button id="blastReset">다시 세우기</button></footer>`
 document.body.append(hud)
 return selector=>hud.querySelector(selector)
}

// Larger than a real field gun, so that it reads beside a 13-storey block.
function cannon(scene){
 const root=new T.Group(),mount=new T.Group(),tube=new T.Group()
 const part=(parent,g,color,x,y,z)=>{
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({color}))
  mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh)
 }
 // Deep, because the root sits on the highest ground around the rim.
 part(root,new T.CylinderGeometry(5.4,5.8,3,28),0x9a9284,0,-1.15,0)
 for(const s of [-1,1]){
  part(mount,new T.CylinderGeometry(1.5,1.5,.4,20).rotateZ(Math.PI/2),0x2c2f31,s*1.55,1.85,0)
  part(mount,new T.CylinderGeometry(.5,.5,.5,12).rotateZ(Math.PI/2),0x8c7a52,s*1.58,1.85,0)
  part(mount,new T.BoxGeometry(.34,.45,5.4).rotateX(-.27),0x4a5a3c,s*.75,1.35,-2.3)
  part(mount,new T.BoxGeometry(.22,1.5,1.5),0x56683f,s*.82,2.35,0)
 }
 part(mount,new T.BoxGeometry(3.3,1.5,.16),0x56683f,0,2.5,.95)
 part(tube,new T.CylinderGeometry(.36,.58,barrel,18).rotateX(Math.PI/2),0x3f4a3a,0,0,barrel/2-1.2)
 part(tube,new T.CylinderGeometry(.52,.52,.7,18).rotateX(Math.PI/2),0x2e352c,0,0,barrel-1.4)
 tube.position.y=2.7
 mount.add(tube);root.add(mount);scene.add(root)
 return {root,mount,tube}
}

// Soft round puffs that face the camera. heat turns smoke into fire.
function smoke(scene,limit=420){
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
 const place=new T.InstancedBufferAttribute(new Float32Array(limit*4),4),look=new T.InstancedBufferAttribute(new Float32Array(limit*4),4)
 g.setAttribute('place',place);g.setAttribute('look',look)
 const mesh=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:`attribute vec4 place,look;varying vec4 vLook;varying vec2 at;
  void main(){vLook=look;at=position.xy;vec4 p=viewMatrix*vec4(place.xyz,1.);p.xy+=at*place.w;p.z+=place.w*.7;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec4 vLook;varying vec2 at;
  float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4371.7);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  void main(){
   vec2 q=at*1.7+vLook.y*37.;
   float n=noise(q)*.6+noise(q*2.3)*.4,r=length(at)+(n-.5)*.75;
   float a=(1.-smoothstep(.25,.95,r))*vLook.x;
   if(a<.004)discard;
   vec3 dust=mix(vec3(.33,.29,.25),vec3(.72,.67,.6),clamp(.5+at.y*.35+(n-.5)*.9,0.,1.))*vLook.w;
   vec3 fire=mix(vec3(1.,.24,.03),vec3(1.,.9,.55),1.-smoothstep(0.,.6,r));
   gl_FragColor=vec4(mix(dust,fire,vLook.z),a);
   #include <colorspace_fragment>
  }`}))
 mesh.frustumCulled=false;mesh.renderOrder=5;g.instanceCount=0;scene.add(mesh)
 let puffs=[]
 return {
  add(p){if(puffs.length>=limit)puffs.shift();puffs.push({age:0,vx:0,vy:0,vz:0,grow:1,drag:1.6,heat:0,tone:1,seed:Math.random(),...p})},
  clear(){puffs=[]},
  draw(dt){
   puffs=puffs.filter(p=>(p.age+=dt)<p.life)
   puffs.forEach((p,i)=>{
    const slow=Math.exp(-p.drag*dt),t=p.age/p.life
    p.vx*=slow;p.vy*=slow;p.vz*=slow
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt
    place.setXYZW(i,p.x,p.y,p.z,p.size+p.grow*(1-Math.exp(-2.2*p.age)))
    look.setXYZW(i,p.alpha*Math.min(1,p.age*14)*(1-t)**1.4,p.seed,p.heat*Math.max(0,1-p.age*3.2),p.tone)
   })
   g.instanceCount=puffs.length
   place.needsUpdate=look.needsUpdate=true
   return puffs.length
  }
 }
}

// Pull one building out of a streamed cell: its own triangles with every vertex
// attribute, its roof caps, and the small boxes (parapets, awnings, vents) on it.
const channels=[['position',3],['color',3],['uv',2],['finish',1],['lightPlan',3]]
function read(unit,i){
 const {geometry}=unit.building,skin=[],roofs=[]
 let base=Infinity,start=0,end=0,index
 unit.filter.eachRow((row,original,from,to)=>{if(row===i){index=original;start=from;end=to}})
 const vertex=k=>channels.flatMap(([name,n])=>Array.from({length:n},(_,c)=>geometry.attributes[name].array[k*n+c]))
 for(let k=start;k<end;k+=3){
  const t=[index[k],index[k+1],index[k+2]].map(vertex)
  skin.push(t)
  for(const p of t)base=Math.min(base,p[1])
  // Roof caps carry U below -1.5; parapets stop at -1.25.
  if(t.every(p=>p[6]<-1.5))roofs.push(t.map(p=>p.slice(0,3)))
 }
 const over=(x,z)=>roofs.some(t=>{
  const s=t.map((a,k)=>{const b=t[(k+1)%3],l=Math.hypot(b[0]-a[0],b[2]-a[2])||1;return ((b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]))/l})
  return s.every(v=>v>-1)||s.every(v=>v<1)
 })
 const boxes=[],m=new T.Matrix4(),tint=new T.Color(),unitBox=new T.BoxGeometry()
 for(const mesh of Object.values(unit.trim))for(let k=0;k<mesh.count;k++){
  mesh.getMatrixAt(k,m)
  if(!over(m.elements[12],m.elements[14]))continue
  mesh.getColorAt(k,tint)
  const p=unitBox.attributes.position.clone().applyMatrix4(m),id=unitBox.index.array
  for(let j=0;j<id.length;j+=3)skin.push([0,1,2].map(c=>[p.getX(id[j+c]),p.getY(id[j+c]),p.getZ(id[j+c]),tint.r,tint.g,tint.b,-1,-1,0,0,0,0]))
  boxes.push([mesh,k,m.clone()])
 }
 return {skin,roofs,base,boxes}
}
const nothing=new T.Matrix4().makeScale(0,0,0)

function* pieces(source,origin,material,random){
 const {chunks,...frame}=yield* fracturing(source,random)
 const inside=new T.Color(),count=chunks.reduce((n,c)=>n+[...c.skin,...c.core].reduce((s,p)=>s+(p.length-2)*3,0),0)
 const mesh=new T.BatchedMesh(chunks.length,count,0,material)
 mesh.position.copy(origin)
 mesh.castShadow=mesh.receiveShadow=true
 mesh.frustumCulled=mesh.perObjectFrustumCulled=mesh.sortObjects=false
 for(const c of chunks){
  const data=channels.map(()=>[])
  const put=p=>{let at=0;channels.forEach(([,n],k)=>{for(let j=0;j<n;j++)data[k].push(p[at++])})}
  for(const poly of c.skin)for(let i=2;i<poly.length;i++)for(const p of [poly[0],poly[i-1],poly[i]])put(p)
  for(const poly of c.core){
   inside.set(concrete[Math.floor(random()*concrete.length)]).multiplyScalar(.95+random()*.3)
   for(let i=2;i<poly.length;i++)for(const p of [poly[0],poly[i-1],poly[i]])put([p[0],p[1],p[2],inside.r,inside.g,inside.b,-1,-1,0,0,0,0])
  }
  const g=new T.BufferGeometry()
  channels.forEach(([name,n],k)=>g.setAttribute(name,new T.Float32BufferAttribute(data[k],n)))
  g.computeVertexNormals()
  c.id=mesh.addInstance(mesh.addGeometry(g))
  c.rest=c.body.p.clone()
  c.body.p.add(origin)
  g.dispose()
  yield
 }
 return {...frame,base:frame.base+origin.y,top:frame.top+origin.y,chunks,mesh,origin}
}

// Crumbs: small convex stones shared by every impact, oldest reused first.
function rubble(scene,limit){
 const g=new T.IcosahedronGeometry(1,0),p=g.attributes.position,shape=seeded(5),moved=new Map()
 for(let i=0;i<p.count;i++){
  const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join()
  if(!moved.has(key))moved.set(key,.55+shape()*.6)
  const k=moved.get(key);p.setXYZ(i,p.getX(i)*k,p.getY(i)*k*.7,p.getZ(i)*k)
 }
 g.computeVertexNormals()
 const mesh=new T.InstancedMesh(g,new T.MeshLambertMaterial({flatShading:true}),limit)
 mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0;scene.add(mesh)
 const list=[],m=new T.Matrix4(),scale=new T.Vector3(),color=new T.Color()
 let next=0
 return {
  list,
  add(at,velocity,size,random){
   const s=[size*(.7+random()*.6),size*(.6+random()*.5),size*(.7+random()*.6)]
   const b=body(at,[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(t=>t.map((v,k)=>v*s[k]*(k===1?.6:.85))))
   b.v.set(...velocity);b.w.set(random()-.5,random()-.5,random()-.5).multiplyScalar(14)
   b.state='loose';b.scale=s
   list[next]=b
   mesh.setColorAt(next,color.set(concrete[Math.floor(random()*4)]).multiplyScalar(.75+random()*.35))
   mesh.instanceColor.needsUpdate=true
   next=(next+1)%limit;mesh.count=list.length
  },
  draw(){list.forEach((b,i)=>mesh.setMatrixAt(i,m.compose(b.p,b.q,scale.set(...b.scale))));mesh.instanceMatrix.needsUpdate=true},
  clear(){list.length=0;next=0;mesh.count=0}
 }
}

// A thin coat of grey dust over the ground, thicker where lumps land.
function dustCoat(scene,ground,chunks,random){
 const xs=chunks.map(c=>c.body.p.x),zs=chunks.map(c=>c.body.p.z),pad=20
 const x0=Math.floor(Math.min(...xs)-pad),z0=Math.floor(Math.min(...zs)-pad)
 const w=Math.min(110,Math.ceil(Math.max(...xs)+pad-x0)),d=Math.min(110,Math.ceil(Math.max(...zs)+pad-z0))
 const g=new T.PlaneGeometry(w,d,w,d).rotateX(-Math.PI/2).translate(x0+w/2,0,z0+d/2),p=g.attributes.position
 const color=new T.Float32BufferAttribute(new Float32Array(p.count*4),4),level=new Float32Array(p.count)
 for(let i=0;i<p.count;i++){
  level[i]=ground(p.getX(i),p.getZ(i));p.setY(i,level[i]+.05)
  const shade=.56+random()*.14
  color.setXYZW(i,shade,shade*.94,shade*.85,0)
 }
 g.setAttribute('color',color);g.computeVertexNormals()
 const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))
 mesh.receiveShadow=true;mesh.renderOrder=1;scene.add(mesh)
 return {mesh,settle(x,z,radius,amount,pile){
  for(let j=Math.max(0,Math.floor(z-radius-z0));j<=Math.min(d,z+radius-z0);j++)for(let i=Math.max(0,Math.floor(x-radius-x0));i<=Math.min(w,x+radius-x0);i++){
   const k=j*(w+1)+i,far=Math.hypot(i+x0-x,j+z0-z)/radius
   if(far>=1)continue
   // Fade before the edge of the sheet so it never ends in a straight line.
   const edge=Math.min(1,Math.min(i,j,w-i,d-j)/8)
   color.setW(k,Math.min(.9*edge,color.getW(k)+amount*(1-far)**1.5*(.55+random()*.9)))
   p.setY(k,level[k]+.05+pile(i+x0,j+z0)*.8)
  }
  p.needsUpdate=color.needsUpdate=true
 }}
}

export function blastDemo({scene,stream,environment,layers,renderer,update,canvas,camera,view,sun,height}){
 document.title='건물 폭파 테스트 · 망원유수지 운동장'
 const mobile=matchMedia('(max-width:760px)').matches
 const $=panel(),orbit=new OrbitControls(camera,canvas),gun=cannon(scene),puffs=smoke(scene,mobile?200:420),stones=rubble(scene,mobile?500:1500)
 orbit.screenSpacePanning=false
 orbit.maxPolarAngle=1.4
 orbit.addEventListener('change',update)
 function resize(){
  Object.assign(camera,{left:-innerWidth/2,right:innerWidth/2,top:innerHeight/2,bottom:-innerHeight/2})
  // Detailed cells only: a coarser level would swap the broken walls away.
  orbit.minZoom=innerWidth/Math.min(560,innerWidth*.9)
  orbit.maxZoom=innerWidth/30
  camera.updateProjectionMatrix()
 }
 resize()
 window.addEventListener('resize',()=>{resize();update()})
 orbit.target.set(home.x,height(home.x,home.z)+8,home.z-48)
 camera.position.setFromSphericalCoords(80000,Math.PI/2-.5,.42).add(orbit.target)
 camera.zoom=Math.min(innerWidth/190,innerHeight/150)
 camera.updateProjectionMatrix()
 orbit.update()

 let floors=[],random=seeded(20260420),shots=0,seen=new WeakSet()
 const buildings=new Map(),pile=rubblePile()
 const ground=(x,z)=>floorHeight(floors,x,z)??height(x,z)
 const floor=(x,z)=>ground(x,z)+pile.at(x,z)
 const ball=new T.Mesh(new T.SphereGeometry(.62,14,10),new T.MeshLambertMaterial({color:0x24272a}))
 ball.castShadow=true;ball.visible=false;scene.add(ball)

 function hideBoxes(b,unit,i){
  for(const box of read(unit,i).boxes){
   box[0].setMatrixAt(box[1],nothing);box[0].instanceMatrix.needsUpdate=true
   b.boxes.push(box)
  }
 }
 // Streaming rebuilds cells at will, so broken buildings are hidden again each time.
 function conceal(unit){
  if(!unit.filter||seen.has(unit))return
  seen.add(unit)
  for(const b of buildings.values()){
   if(!b.broken||b.region!==unit.region.id)continue
   const i=unit.rows.indexOf(b.row)
   if(i<0)continue
   unit.filter.hide(i)
   if(!unit.trim)continue
   hideBoxes(b,unit,i)
  }
 }
 function* prepare({q,i}){
  const key=q.id+':'+i
  if(buildings.has(key))return buildings.get(key)
  const unit=stream.units().find(u=>u.trim&&u.region.id===q.id&&u.rows.includes(i))
  if(!unit)return
  const source=read(unit,unit.rows.indexOf(i))
  if(!source.roofs.length)return
  const b={...yield* pieces(source,unit.root.position.clone(),unit.building.material,random),region:q.id,row:i,broken:false,boxes:[]}
  buildings.set(key,b)
  return b
 }

 const ray=new T.Raycaster(),direction=new T.Vector3()
 // First thing on the ray: a whole building, a piece of a broken one or the ground.
 function firstHit(){
  const hits=[],whole=stream.pickBuilding(ray)
  if(whole)hits.push({...whole,far:whole.point.distanceTo(ray.ray.origin)})
  for(const b of buildings.values())if(b.broken){
   const part=ray.intersectObject(b.mesh,false)[0]
   if(part)hits.push({building:b,point:part.point,far:part.distance})
  }
  return hits.sort((a,b)=>a.far-b.far)[0]
 }
 function groundAt(){
  const {origin:o,direction:d}=ray.ray
  let level=orbit.target.y,p
  for(let k=0;k<6;k++){const t=(level-o.y)/d.y;p=new T.Vector3(o.x+d.x*t,level,o.z+d.z*t);level=ground(p.x,p.z)}
  p.y=level
  return p
 }
 // The muzzle moves with the barrel, so settle both together.
 function solve(point){
  let from=[home.x,gun.root.position.y+2.7,home.z],shot
  for(let k=0;k<4;k++){
   shot=aimAt(from,point.toArray())
   const [x,y,z]=shot.v,l=Math.hypot(x,y,z),m=barrel-1.1
   from=[home.x+x/l*m,gun.root.position.y+2.7+y/l*m,home.z+z/l*m]
  }
  return aimAt(from,point.toArray())
 }
 // Something nearer may stand in the way of the shell; that is what gets hit.
 function trace(shot){
  const a=new T.Vector3(),b=new T.Vector3(...shot.from),n=14
  for(let k=1;k<=n+1;k++){
   a.copy(b);b.set(...shellAt(shot,shot.time*k/n))
   ray.set(a,direction.subVectors(b,a).normalize());ray.far=a.distanceTo(b)
   const hit=firstHit()
   if(hit)return {...hit,time:shot.time*Math.min(1,(k-1+hit.far/ray.far)/n)}
  }
 }

 const say=text=>{$('#blastState').textContent=text}
 let turn,flight,ready=false,cool=0
 function order(x,y){
  if(turn||flight)return
  ray.setFromCamera({x:x/innerWidth*2-1,y:1-2*y/innerHeight},camera);ray.near=0;ray.far=Infinity
  const point=firstHit()?.point??groundAt(),away=Math.hypot(point.x-home.x,point.z-home.z)
  if(away>range)return say('사거리 '+range+' m 밖입니다')
  if(away<14)return say('대포와 너무 가깝습니다')
  const shot=solve(point),hit=trace(shot)
  const target=hit?.building,job=!target&&hit?.q&&prepare(hit)
  const [vx,vy,vz]=shot.v
  turn={shot,hit,target,job,age:0,yaw0:gun.mount.rotation.y,pitch0:gun.tube.rotation.x,yaw:Math.atan2(vx,vz),pitch:-Math.atan2(vy,Math.hypot(vx,vz))}
  turn.yaw=turn.yaw0+Math.atan2(Math.sin(turn.yaw-turn.yaw0),Math.cos(turn.yaw-turn.yaw0))
  update()
 }
 let press
 canvas.addEventListener('pointerdown',e=>{press=press||e.button||!e.isPrimary?null:{x:e.clientX,y:e.clientY}})
 canvas.addEventListener('pointerup',e=>{
  if(press&&e.isPrimary&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<6)order(e.clientX,e.clientY)
  if(e.isPrimary)press=undefined
 })
 $('#blastReset').onclick=()=>{
  for(const b of buildings.values()){
   for(const u of stream.units())if(b.broken&&u.filter&&u.region.id===b.region&&u.rows.includes(b.row))u.filter.hide(u.rows.indexOf(b.row),false)
   for(const [mesh,k,m] of b.boxes){mesh.setMatrixAt(k,m);mesh.instanceMatrix.needsUpdate=true}
   b.mesh.removeFromParent();b.mesh.dispose()
   if(b.coat){b.coat.mesh.removeFromParent();b.coat.mesh.geometry.dispose();b.coat.mesh.material.dispose()}
  }
  buildings.clear();pile.clear();stones.clear();puffs.clear();stones.draw()
  random=seeded(20260420);shots=0;turn=flight=null;ball.visible=false
  say('건물을 누르면 대포를 쏩니다')
  invalidateShadow(sun);update()
 }

 const around=(s)=>(Math.random()-.5)*s
 function burst(p,n,size,speed,extra={}){
  for(let i=0;i<n;i++)puffs.add({x:p.x+around(size),y:p.y+around(size*.5),z:p.z+around(size),vx:around(speed),vy:Math.random()*speed*.5,vz:around(speed),
   size:size*(.4+Math.random()*.5),grow:size*(1+Math.random()),alpha:.5,life:2.2+Math.random()*2,...extra})
 }
 function land(chunk,speed,b){
  const {p,r}=chunk.body
  b.coat.settle(p.x,p.z,r*3+3,.6,pile.at)
  if(speed<3)return
  if(Math.random()<.8)puffs.add({x:p.x,y:p.y,z:p.z,vx:around(9),vy:.6+Math.random()*1.6,vz:around(9),size:r*.9,grow:3+r*2.4,alpha:.6,life:3+Math.random()*3.5,drag:1.1})
  const crumbs=2+Math.floor(random()*3)
  for(let k=0;k<crumbs;k++)stones.add([p.x+(random()-.5)*r,p.y+random()*r*.5,p.z+(random()-.5)*r],
   [(random()-.5)*speed*.9,random()*speed*.35,(random()-.5)*speed*.9],.16+random()*r*.24,random)
  // Over half of a building is air: many lumps go to crumbs instead of piling up.
  if(speed>6&&random()<.4){chunk.body.state='gone';b.mesh.setVisibleAt(chunk.id,false)}
 }
 function explode({hit,target},point,aim){
  burst(point,7,2.4,9,{heat:1,alpha:.95,life:.9,drag:4})
  burst(point,22,3.6,17,{alpha:.7,tone:.95,life:3.5+Math.random()*2})
  if(!target){
   for(let k=0;k<16;k++)stones.add(point.toArray(),[(random()-.5)*11,4+random()*7,(random()-.5)*11],.12+random()*.25,random)
   return say(hit?.site?hit.site.name+' 명중 · 전용 모형은 부서지지 않습니다':'건물을 맞히지 못했습니다')
  }
  if(!target.broken){
   target.broken=true
   scene.add(target.mesh)
   target.coat=dustCoat(scene,ground,target.chunks,random)
   for(const u of stream.units()){
    const i=u.region.id===target.region?u.rows?.indexOf(target.row)??-1:-1
    if(i<0||!u.filter)continue
    if(u.trim)hideBoxes(target,u,i)
    u.filter.hide(i)
   }
  }
  const {loose,collapsed}=strike(target,point.clone().addScaledVector(direction.set(...aim).normalize(),power*.45).toArray(),aim,power,random)
  for(let k=0;k<26;k++)stones.add(point.toArray(),[-aim[0]*.16+(random()-.5)*13,2+random()*8,-aim[2]*.16+(random()-.5)*13],.12+random()*.35,random)
  if(collapsed)for(const c of loose)if(c.level<2&&Math.random()<.7){
   // Air pushed out of the lower storeys rolls dust along the ground.
   const {p}=c.body,x=p.x-point.x,z=p.z-point.z,l=Math.hypot(x,z)||1
   puffs.add({x:p.x,y:p.y+1,z:p.z,vx:x/l*9+around(6),vy:1+Math.random()*2,vz:z/l*9+around(6),size:3,grow:9,alpha:.75,life:5+Math.random()*4,drag:.8})
  }
  const all=target.chunks.length,left=target.chunks.filter(c=>c.body.state==='stand').length
  const was=target.down;target.down=!left||left/all<.12
  say(target.down&&!was?'건물이 무너졌습니다 · 조각 '+all+'개':target.down?'잔해에 명중':'명중 · 남은 구조 '+Math.round(left/all*100)+'%')
 }

 const matrix=new T.Matrix4(),back=new T.Matrix4(),local=new T.Vector3(),one=new T.Vector3(1,1,1)
 function place(b,c){
  local.copy(c.body.p).sub(b.origin)
  matrix.compose(local,c.body.q,one).multiply(back.makeTranslation(-c.rest.x,-c.rest.y,-c.rest.z))
  b.mesh.setMatrixAt(c.id,matrix)
 }
 // Fixed steps keep the fall the same on slow and fast screens.
 let owed=0
 function simulate(dt){
  owed=Math.min(owed+dt,.1)
  let moving=0
  for(;owed>=1/60;owed-=1/60){
   moving=0
   for(const b of buildings.values())if(b.broken)for(const c of b.chunks){
    if(c.body.state!=='loose')continue
    moving++
    const speed=step(c.body,1/60,floor)
    if(speed)land(c,speed,b)
    if(c.body.state==='rest'){
     const {p,r}=c.body
     if(!c.piled)pile.add(c.body,c.volume)
     c.piled=true
     b.coat.settle(p.x,p.z,r*2+2,.3,pile.at)
    }
    place(b,c)
   }
   for(const s of stones.list)if(s.state==='loose'){moving++;step(s,1/60,floor)}
  }
  if(moving){stones.draw();invalidateShadow(sun)}
  return moving
 }

 let last
 return now=>{
  const dt=last===undefined?0:Math.min(.05,(now-last)/1000)
  last=now
  camera.updateMatrixWorld()
  const {x,y,z}=orbit.target,far=Math.hypot(x-home.x,z-home.z)
  if(far>range){
   const k=1-range/far,dx=(home.x-x)*k,dz=(home.z-z)*k
   orbit.target.x+=dx;orbit.target.z+=dz;camera.position.x+=dx;camera.position.z+=dz;camera.updateMatrixWorld()
  }
  Object.assign(view,{x:orbit.target.x,y,z:orbit.target.z,a:orbit.getAzimuthalAngle(),e:Math.PI/2-orbit.getPolarAngle(),span:innerWidth/camera.zoom})
  const state=stream.sync(camera,view,layers,false,environment,false)
  floors=stream.floors()
  for(const u of stream.units())conceal(u)
  if(!ready&&floorHeight(floors,home.x,home.z)!==undefined){ready=true;gun.root.position.set(home.x,Math.max(...[0,1,2,3,4,5,6,7].map(k=>ground(home.x+5.8*Math.cos(k*Math.PI/4),home.z+5.8*Math.sin(k*Math.PI/4)))),home.z);gun.mount.rotation.y=Math.PI}
  gun.root.visible=ready
  stream.animate(layers,view,environment)
  if(turn){
   // Cut the building a few milliseconds at a time while the barrel turns.
   for(const start=performance.now();turn.job&&performance.now()-start<7;){
    const {done,value}=turn.job.next()
    if(done){turn.target=value;turn.job=null}
   }
   turn.age=Math.min(turn.age+dt,turn.job?.4:1)
   const t=T.MathUtils.smoothstep(turn.age,0,.45)
   gun.mount.rotation.y=T.MathUtils.lerp(turn.yaw0,turn.yaw,t);gun.tube.rotation.x=T.MathUtils.lerp(turn.pitch0,turn.pitch,t)
   if(t===1){
    flight={...turn,age:0};turn=null;shots++;cool=reload
    const p=new T.Vector3(...flight.shot.from)
    direction.set(...flight.shot.v).normalize()
    for(let k=0;k<9;k++)puffs.add({x:p.x,y:p.y,z:p.z,vx:direction.x*(6+k*4)+around(5),vy:direction.y*(6+k*4)+around(4),vz:direction.z*(6+k*4)+around(5),size:.8,grow:2.6,alpha:.6,life:1.6+Math.random(),drag:3.5,heat:k<4?1:0,tone:1.15})
   }
  }
  // The barrel jumps back and creeps forward again.
  cool=Math.max(0,cool-dt)
  const kick=cool/reload,recoil=kick>0?-1.1*kick**2:0
  gun.tube.position.set(0,2.7-Math.sin(gun.tube.rotation.x)*recoil,Math.cos(gun.tube.rotation.x)*recoil)
  if(flight){
   flight.age+=dt
   const end=flight.hit?.time??flight.shot.time,p=shellAt(flight.shot,Math.min(end,flight.age))
   ball.visible=true;ball.position.set(...p)
   if(dt)puffs.add({x:p[0],y:p[1],z:p[2],size:.35,grow:.7,alpha:.35,life:.8,tone:1.1})
   invalidateShadow(sun)
   if(flight.age>=end){
    const {v}=flight.shot,done=flight
    flight=null;ball.visible=false
    explode(done,new T.Vector3(...p),[v[0],v[1]-9.81*end,v[2]])
   }
  }
  const moving=simulate(dt),smoking=puffs.draw(dt)
  renderDistrict(renderer,scene,camera,sun,view,layers)
  // Read by browser checks.
  Object.assign(document.body.dataset,{ready,shots,moving,stones:stones.list.length,busy:!!(turn||flight),
   broken:[...buildings.values()].filter(b=>b.broken).length,down:[...buildings.values()].filter(b=>b.down).length})
  if(moving||smoking||turn||flight||cool||state.blending||!ready)update()
 }
}
