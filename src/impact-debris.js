// Mesh extraction, fracture rendering and dust adapted from blast-demo.js (4aead68c).
import * as T from 'three'
import {cityMaterial} from './city.js'
import {fracturing,launch,seeded,step} from './blast.js'
const concrete=[0xb9b2a6,0xa8a298,0xc6bfb2,0x98938b]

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
 const vertex=k=>channels.flatMap(([name,n])=>Array.from({length:n},(_,c)=>geometry.attributes[name]?.array[k*n+c]??0))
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
  boxes.push([mesh,k])
 }
 return {skin,roofs,base,boxes}
}
const nothing=new T.Matrix4().makeScale(0,0,0)

function* pieces(source,origin,material,random){
 const {chunks,...frame}=yield* fracturing(source,random,72)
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

// Select standing cells locally. A second hit cannot dislodge distant cells
// just because the nearest ones are already gone.
export function detach(building,point,crush,random){
 const {chunks,size}=building
 const standing=chunks.filter(c=>c.body.state==='stand')
 const distance=c=>c.body.p.distanceTo(point)
 const count=Math.min(Math.ceil(chunks.length*.18),standing.length-Math.ceil(chunks.length/2))
 const hit=crush?standing:standing.filter(c=>distance(c)<=Math.max(9,size*1.55))
  .sort((a,b)=>distance(a)-distance(b)).slice(0,Math.max(0,count))
 for(const {body:b} of hit){
  const away=b.p.clone().sub(point).normalize().multiplyScalar(crush?4:10)
  launch(b,away.x+random()*4-2,crush?-4:6+random()*6,away.z+random()*4-2,random)
 }
 return {loose:hit.length,total:chunks.length,left:standing.length-hit.length}
}

export function debris(scene,stream,report){
 const blocks=new Map(),dust=smoke(scene),random=seeded(3425),queue=[]
 // Preserve the original windows without retaining a streamed tile's roof mask.
 const rim=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
 rim.needsUpdate=true
 const material=cityMaterial(p=>new T.MeshLambertMaterial(p),{value:0,clock:{value:new T.Vector3()}},{value:0},rim)
 const matrix=new T.Matrix4(),back=new T.Matrix4(),local=new T.Vector3(),one=new T.Vector3(1,1,1)
 function conceal(unit,id,source){
  const i=unit.rows.indexOf(id)
  if(i<0)return
  unit.filter.hide(i)
  if(unit.trim)for(const [mesh,k] of (source??read(unit,i)).boxes){
   mesh.setMatrixAt(k,nothing)
   mesh.instanceMatrix.needsUpdate=true
  }
 }
 const central=u=>u.rows&&u.region.id==='c'
 const seen=new WeakSet()
 function* split({row,point,crush,kind}){
  const {id}=row
  let b=blocks.get(id)
  if(!b){
   const unit=stream.units().find(u=>central(u)&&u.trim&&u.rows.includes(id))
   if(!unit)return report(kind,row,null)
   const source=read(unit,unit.rows.indexOf(id))
   if(!source.roofs.length)return report(kind,row,null)
   b=yield* pieces(source,unit.root.position.clone(),material,seeded(3425+id))
   blocks.set(id,b)
   for(const u of stream.units())if(central(u))conceal(u,id,u===unit?source:null)
   scene.add(b.mesh)
   for(const c of b.chunks){delete c.skin;delete c.core}
  }
  const result=detach(b,point,crush,random)
  report(kind,row,result)
 }
 function hit(row,point,kind){
  const crush=kind==='walk'
  queue.push(split({row,point,crush,kind}))
  for(let i=0;i<22;i++)dust.add({...point,vx:random()*18-9,vy:random()*13,vz:random()*18-9,
   grow:random()*12+4,size:3,life:1+random()*1.6,alpha:.66})
 }
 let owed=0
 function frame(dt,floor){
  for(const unit of stream.units())if(central(unit)&&!seen.has(unit)){
   for(const id of blocks.keys())conceal(unit,id)
   seen.add(unit)
  }
  const end=performance.now()+7
  while(queue.length&&performance.now()<end)if(queue[0].next().done)queue.shift()
  owed=Math.min(owed+dt,.1)
  const ticks=Math.floor(owed*60)
  owed-=ticks/60
  let moving=false
  for(const b of blocks.values())for(const c of b.chunks){
   if(c.body.state!=='loose')continue
   moving=true
   for(let i=0;i<ticks;i++)step(c.body,1/60,floor)
   local.copy(c.body.p).sub(b.origin)
   matrix.compose(local,c.body.q,one).multiply(back.makeTranslation(-c.rest.x,-c.rest.y,-c.rest.z))
   b.mesh.setMatrixAt(c.id,matrix)
  }
  return dust.draw(dt)||moving||queue.length
 }
 return {hit,frame,blocks}
}
