import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {plan,early,marks,span,width,suspended,assumed as A,deck,depth,project,pierPixels,local,triangles} from './data.js'

// Batch architectural components by finish. The two surveys never share a surface.
function kit(root){
 const groups=new Map()
 const v=p=>new T.Vector3(...p)
 function add(color,g){
  if(!groups.has(color))groups.set(color,[])
  groups.get(color).push(g.index?g.toNonIndexed():g)
 }
 function box(color,x,y,z,a,b,c){
  add(color,new T.BoxGeometry(a,b,c).translate(x,y,z))
 }
 function bar(color,p,q,w,h=w){
  const direction=v(q).sub(v(p)),mid=v(q).add(v(p)).multiplyScalar(.5)
  const g=new T.BoxGeometry(w,direction.length(),h)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize()))
  add(color,g.translate(mid.x,mid.y,mid.z))
 }
 function finish(){
  for(const [color,list] of groups){
   const mesh=new T.Mesh(mergeGeometries(list),new T.MeshStandardMaterial({color,roughness:.8,side:T.DoubleSide}))
   mesh.receiveShadow=true;mesh.castShadow=true
   root.add(mesh)
   for(const g of list)g.dispose()
  }
  groups.clear()
 }
 return {add,box,bar,finish}
}

function river(root){
 // The cut sides and fixed water plane are graphic context, not a bathymetric model.
 const {box,finish}=kit(root)
 box(0x316568,0,-4,0,510,12,133)
 box(0x629e99,0,3,0,510,3.6,133)
 const surf=new T.PlaneGeometry(510,133,255,95).rotateX(-Math.PI/2).toNonIndexed()
 const pos=surf.attributes.position,colors=[]
 let seed=317
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<pos.count;i+=3){
  const x=pos.getX(i),z=pos.getZ(i)
  const c=new T.Color(0x65a8a5).lerp(new T.Color(0xa9d4be),.2+.08*Math.sin(z*.21)+.12*rand()+.09*Math.cos(x*.07+z*.09))
  for(let j=0;j<3;j++)colors.push(c.r,c.g,c.b)
 }
 surf.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const water=new T.Mesh(surf,new T.MeshStandardMaterial({vertexColors:true,roughness:.6}))
 water.position.y=A.water;water.receiveShadow=true;root.add(water)
 for(let i=0;i<1300;i++)box(i%4?0x93c6ba:0xd3e4ce,rand()*501-250.5,5.025,rand()*131-65.5,.3+rand()*3.8,.035,.06+rand()*.16)
 finish()
}

function pier(k,x){
 const {add,box}=k,h=deck(x)-A.slab-A.steelDepth-1.1-A.foot
 const r=A.opening/2,b=(A.pierWidth-A.pierDepth)/2
 const arch=new T.Shape()
 arch.moveTo(-b,0);arch.lineTo(-b,h);arch.lineTo(b,h);arch.lineTo(b,0)
 arch.lineTo(r,0);arch.absarc(0,2.7,r,0,Math.PI,false);arch.lineTo(-r,0);arch.closePath()
 const g=new T.ExtrudeGeometry(arch,{depth:A.pierDepth,curveSegments:18,bevelEnabled:false})
 add(0xd0bda0,g.translate(0,0,-A.pierDepth/2).rotateY(Math.PI/2).translate(x,A.foot,0))
 for(const s of [-1,1]){
  const cap=new T.CylinderGeometry(A.pierDepth/2,A.pierDepth/2,h,32,1,false,s===1?-Math.PI/2:Math.PI/2,Math.PI)
  add(0xd0bda0,cap.translate(x,A.foot+h/2,s*b))
 }
 for(const z of [-7,0,7]){
  box(0x42565b,x,deck(x)-A.slab-A.steelDepth-.62,z,1.8,1,1.25)
  box(0x70888a,x,deck(x)-A.slab-A.steelDepth-.23,z,2.1,.26,1.4)
 }
}

export function bridge(root){
 river(root)
 const k=kit(root),{bar,box}=k
 const steel=0x347b82,shadow=0x295563,edge=0x65a5a7
 for(let i=-2;i<=2;i++)pier(k,i*span)
 for(let j=-2;j<2;j++){
  const start=j*span,N=A.panels,step=span/N
  const node=(u,z,bottom=false)=>[start+u,deck(start+u)-A.slab-(bottom?depth(u):0),z]
  for(let i=0;i<N;i++){
   const a=i*step,b=a+step,m=a+step/2
   for(const z of [-7,0,7]){
    bar(steel,node(a,z),node(b,z),.62,.66)
    bar(edge,node(a,z,true),node(b,z,true),.64,.66)
    bar(steel,node(a,z),node(m,z,true),.38,.44)
    bar(steel,node(m,z,true),node(b,z),.38,.44)
    if(i===0||Math.abs(a-span/2)===suspended/2)bar(shadow,node(a,z),node(a,z,true),.52)
   }
   bar(shadow,node(a,-9),node(a,9),.54,.5)
   bar(shadow,node(a,-7,true),node(a,7,true),.35)
   for(const z of [-7,0]){
    bar(shadow,node(a,z,true),node(b,z+7,true),.22)
    bar(shadow,node(a,z+7,true),node(b,z,true),.22)
   }
  }
 }
 for(const z of [-7,0,7])bar(steel,[240,deck(240)-A.slab,z],[240,deck(240)-A.slab-A.steelDepth,z],.52)
 const layer=(color,z,y,w,h,a=-240,b=240)=>bar(color,[a,deck(a)+y,z],[b,deck(b)+y,z],h,w)
 layer(0xdbd0b7,0,-.69,width,1.12)
 layer(0x565f62,0,-.06,15.6,.12)
 for(const s of [-1,1]){
  layer(0xe5b450,s*.12,.03,.13,.05)
  layer(0xfff3d7,s*7.4,.03,.14,.05)
  layer(0xe7deca,s*8.75,.06,1.9,.32)
  layer(0xac4e34,s*9.53,.98,.2,.22)
  layer(0xb25a40,s*9.53,.49,.16,.15)
  for(let x=-240;x<=240;x+=2.5)box(0x934332,x,deck(x)+.58,s*9.53,.12,1,.15)
  for(let x=-240;x<240;x+=10)layer(0xfdf5dd,s*3.83,.03,.16,.04,x,x+4.8)
  for(let x=-220;x<=220;x+=40){
   const z=s*8.72,y=deck(x)
   box(0x536467,x,y+.65,z,.45,1.3,.45)
   bar(0xe6dfc9,[x,y,z],[x,y+A.lamp,z],.19)
   bar(0xe6dfc9,[x,y+A.lamp,z],[x,y+A.lamp+.8,z-s*2.7],.16)
   box(0x46616a,x,y+A.lamp+.8,z-s*2.7,.42,.28,1.1)
  }
 }
 k.finish()
}

export function survey(root){
 const k=kit(root)
 for(let x=-240;x<240;x+=6)k.box(0x748e88,x,0,0,3,.1,.4)
 for(const p of pierPixels){
  const x=project(p)
  k.box(0x1b7669,x,0,0,2.5,.2,width)
  for(const s of [-1,1])k.box(0x185750,x,0,s*width/2,3,.5,3)
 }
 for(const [x] of marks)k.box(0xb04e29,x,.5,0,2,1,2)
 k.finish()
}

function ringPath(ring){
 const points=ring.map(p=>new T.Vector2(...local(p)))
 return new T.Shape(points)
}
export function race(root,showRelief,outlineOnly=false){
 const k=kit(root)
 const face=(p,c,y)=>k.add(c,new T.ShapeGeometry(p).rotateX(Math.PI/2).translate(0,y,0))
 const band=ringPath(plan.track.outer)
 band.holes.push(ringPath(plan.track.inner))
 if(!outlineOnly)face(band,0xd4a16a,.35)
 const line=(ring,c,h,w)=>{
  ring.forEach((p,i)=>{
   const [x,z]=local(p),[a,b]=local(ring[(i+1)%ring.length])
   k.bar(c,[x,h,z],[a,h,b],w)
  })
 }
 for(const r of Object.values(plan.track))line(r,outlineOnly?0x1b7669:0x74522f,.65,1.15)
 for(const r of plan.buildingSymbols){
  face(ringPath(r),0x506568,.5)
  line(r,0x3d5153,.7,.65)
 }
 const spots=plan.spotHeights.map(p=>{
  const [x,z]=local(p)
  return [x,showRelief?12+(p[2]-11.5)*12:2,z]
 })
 if(showRelief){
  for(const indices of triangles){
   const pts=indices.map(i=>new T.Vector3(...spots[i]))
   const g=new T.BufferGeometry().setFromPoints(pts)
   g.computeVertexNormals()
   const m=new T.MeshStandardMaterial({color:0x7cae91,transparent:true,opacity:.54,side:T.DoubleSide,depthWrite:false})
   root.add(new T.Mesh(g,m))
   indices.forEach((n,i)=>k.bar(0x43735e,spots[n],spots[indices[(i+1)%3]],.85))
  }
 }
 for(const p of spots){
  const [x,y,z]=p
  k.bar(0x924329,[x,0,z],p,1.25)
  k.add(0x175651,new T.SphereGeometry(4,14,10).translate(x,y,z))
 }
 k.finish()
 for(const mesh of root.children)mesh.receiveShadow=false
 return spots
}

export function past(root){
 const k=kit(root)
 early.outline.forEach((p,i)=>{
  const [x,z]=local(p),[a,b]=local(early.outline[(i+1)%early.outline.length])
  k.bar(0x874963,[x,2,z],[a,2,b],2.6)
 })
 k.finish()
}
