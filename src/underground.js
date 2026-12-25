import * as T from 'three'
import {clip} from './metro-markings.js'
import mouths from './tunnel-mouths.json' with {type:'json'}

// Carry the dash phase across bends, and clip to the owning chunk instead of
// drawing copies over neighbouring cells. In 3D only main roads show, draped
// on the ground given by h.
const footways=new Set(['footway','steps','path','cycleway','pedestrian'])
const main=/^(motorway|trunk|primary|secondary|tertiary)/
function dashes(d,tunnels,h){
 const positions=[],colors=[]
 const patch=(poly,c)=>{
  if(d.x!=null)for(const [axis,start] of [[0,d.x],[1,d.z]]){
   poly=clip(clip(poly,axis,start,1),axis,start+500,-1)
  }
  for(let i=2;i<poly.length;i++)for(const [x,z] of [poly[0],poly[i-1],poly[i]]){
   positions.push(x,h?h(x,z)+.4:0,z)
   colors.push(c.r,c.g,c.b)
  }
 }
 for(const [points,w,,,kind] of tunnels){
  const path=footways.has(kind)
  const color=new T.Color(path?0x209e90:0x7750af)
  const half=path?1:Math.min(2.6,Math.max(1.4,w*.24))
  let offset=0
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z
   const length=Math.hypot(dx,dz)
   if(!length)continue
   const at=(t,v)=>[x+(dx*t-dz*v)/length,z+(dz*t+dx*v)/length]
   for(let t=-offset;t<length;t+=14){
    const a=Math.max(t,0),b=Math.min(t+9,length)
    if(a<b)patch([at(a,-half),at(b,-half),at(b,half),at(a,half)],color)
   }
   offset=(length+offset)%14
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,depthTest:!!h,depthWrite:false,transparent:!!h,opacity:h?.3:1}))
}
export function tunnelOverlay(parent,d,h){
 if(!d.tunnels?.length)return
 const roads=h?d.tunnels.filter(r=>main.test(r[4])):[]
 let flat,draped
 return layers=>{
  const show=layers.underground&&layers.roads&&!layers.ground,drape=!!(layers.ground&&layers.roads&&roads.length)
  if(show&&!flat){
   flat=dashes(d,d.tunnels);flat.renderOrder=6
   parent.add(flat)
  }
  if(drape&&!draped)parent.add(draped=dashes(d,roads,h))
  if(flat)flat.visible=!!show
  if(draped)draped.visible=drape
 }
}

// The road darkens over the last 22 m and a low wall marks the mouth. The
// ground itself is not cut open.
// tunnel-mouths.json: x, z, direction into the tunnel (dx, dz) and width.
const run=22
export function tunnelMouths([ox,oz],d,h){
 const positions=[],colors=[],color=new T.Color()
 function face(corners,tint,alphas){
  color.set(tint)
  for(const i of [0,1,2,0,2,3]){
   positions.push(...corners[i])
   colors.push(color.r,color.g,color.b,alphas?alphas[i]:1)
  }
 }
 for(const [X,Z,dx,dz,width] of mouths){
  const x=X-ox,z=Z-oz,w=width/2
  if(x<d.x||x>=d.x+500||z<d.z||z>=d.z+500)continue
  // t runs along the road and is 0 at the mouth, u is to the right of it.
  const at=(t,u,y)=>{
   const a=x+dx*t-dz*u,b=z+dz*t+dx*u
   return [a,h(a,b)+y,b]
  }
  for(let k=0;k<4;k++){
   const a=-run*(4-k)/4,b=-run*(3-k)/4,p=.85*(k/4)**1.5,q=.85*((k+1)/4)**1.5
   face([at(a,-w,.3),at(b,-w,.3),at(b,w,.3),at(a,w,.3)],0x0c1114,[p,q,q,p])
   for(const side of [-w,w]){
    const e=side+Math.sign(side)*.5
    face([at(a,side,k/4),at(b,side,(k+1)/4),at(b,e,(k+1)/4),at(a,e,k/4)],0xc9cdc8)
    face([at(a,side,0),at(b,side,0),at(b,side,(k+1)/4),at(a,side,k/4)],0x9da3a0)
    face([at(a,e,0),at(b,e,0),at(b,e,(k+1)/4),at(a,e,k/4)],0x9da3a0)
   }
  }
  const o=w+.5
  face([at(0,-o,0),at(0,o,0),at(0,o,1.3),at(0,-o,1.3)],0x151b1f)
  face([at(0,-o,1.3),at(0,o,1.3),at(.8,o,1.3),at(.8,-o,1.3)],0xd3d6d0)
  face([at(.8,-o,0),at(.8,o,0),at(.8,o,1.3),at(.8,-o,1.3)],0x9da3a0)
 }
 if(!positions.length)return
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 geometry.computeVertexNormals()
 return new T.Mesh(geometry,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,transparent:true}))
}
