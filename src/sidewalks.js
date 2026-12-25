import * as T from 'three'
import widths from './sidewalk-widths.json' with {type:'json'}
import {joinOffsets,offsetPoint} from './tile-surfaces.js'
import {clip,pavementHeight,terrainFaces} from './metro-markings.js'

// Seoul T Data 2142, grouped by road name. Neither the location nor the
// side of the street is surveyed. Stay inside the chunk's 3 m road margin.
export function sidewalkWidth([,w,name,one,kind,,,info,level],side){
 if(w<6||level||!['primary','secondary','tertiary'].includes(kind))return 0
 if(side<0&&(one||info?.[4]==='divided'))return 0
 const median=widths[name]?.[1]
 return median?Math.min(3,median,w*.32):0
}

// Some driveways end at the asphalt edge, without a shared junction.
// Intersect the proposed strip with each nearby road deck in its own
// along/across coordinates and leave that interval open for traffic.
function streetSegments({roads,crossings=[]},visit){
 const boxes=[],runs=[]
 function add(x,z,c,s,len,r,road){
  const u=x+c*len,v=z+s*len
  boxes.push({x,z,c,s,len,r,road,left:Math.min(x,u)-r,right:Math.max(x,u)+r,
   top:Math.min(z,v)-r,bottom:Math.max(z,v)+r})
 }
 for(const road of roads){
  const [p,w,,,,,,,level]=road
  if(level||w<3.5)continue
  const segments=[]
  let start=0
  for(let i=1;i<p.length;i++){
   const [x,z]=p[i-1],dx=p[i][0]-x,dz=p[i][1]-z,len=Math.hypot(dx,dz)
   if(!len)continue
   add(x,z,dx/len,dz/len,len,w/2+.1,road)
   segments.push({x,z,u:dx/len,v:dz/len,start,end:start+len})
   start+=len
  }
  const width=sidewalkWidth(road,1)
  if(!width)continue
  joinOffsets(segments,w/2+width)
  runs.push({road,segments,width})
 }
 for(const [x,z,c,s,w,,span] of crossings)if(span){
  const r=w/2+3
  add(x+s*r,z-c*r,-s,c,r*2,span/2+.2)
 }
 function cutsFor(road,quad){
  const xs=quad.map(p=>p[0]),zs=quad.map(p=>p[1]),cuts=[]
  const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),b=Math.max(...zs)
  for(const box of boxes){
   if(box.road===road||box.left>r||box.right<l||box.top>b||box.bottom<t)continue
   const {x,z,c,s,len,r:radius}=box
   let hit=quad.map(([u,v,,at])=>[(u-x)*c+(v-z)*s,(v-z)*c-(u-x)*s,at])
   hit=clip(clip(hit,0,0,1),0,len,-1)
   hit=clip(clip(hit,1,-radius,1),1,radius,-1)
   if(hit.length<3)continue
   const along=hit.map(p=>p[2])
   cuts.push([Math.min(...along)-.1,Math.max(...along)+.1,!box.road])
  }
  return cuts
 }
 for(const {road,segments,width} of runs)for(const side of [-1,1]){
  if(!sidewalkWidth(road,side))continue
  for(const s of segments){
   const corner=(t,u)=>[...offsetPoint(s,t,side*(road[1]/2+u)),u,t]
   const quad=(a,b)=>[corner(a,0),corner(a,width),corner(b,width),corner(b,0)]
   const cuts=cutsFor(road,quad(s.start,s.end))
   const stops=[s.start,s.end]
   for(const [l,r] of cuts)stops.push(Math.max(l,s.start),Math.min(r,s.end))
   stops.sort((a,b)=>a-b)
   for(let i=1;i<stops.length;i++){
    const a=stops[i-1],b=stops[i],mid=(a+b)/2
    if(b-a<.05)continue
    const hits=cuts.filter(([l,r])=>l<mid&&mid<r)
    if(hits.some(([,,crossing])=>!crossing))continue
    visit(quad(a,b),width,!!hits.length,widths[road[2]])
   }
  }
 }
}

export function sidewalkGeometry(d){
 const pos=[],uv=[],index=[]
 streetSegments(d,(quad,width,crossing,[count,,guides,dots,slabs])=>{
  // Atlas bits select the guide, warning dots and granite. Evidence
  // is road-wide, never a claim about a specific kerb or crossing.
  const band=(slabs>count/2?4:0)+(crossing&&dots?2:0)+(width>=2.5&&guides?1:0)
  const rise=u=>crossing ? .045+.065*u/width : .11
  const a=quad[0][3],b=quad[2][3]
  terrainFaces(quad,d,face=>{
   const first=pos.length/3
   for(const [x,z,u,v] of face){
    pos.push(x,pavementHeight(d,x,z)+rise(u),z)
    uv.push((band*3.2+u+.025)/25.6,v/4.8)
   }
   for(let i=2;i<face.length;i++)index.push(first,first+i-1,first+i)
   // Skirt just the perimeter, never a terrain split or a cell seam.
   for(let i=0;i<face.length;i++){
    const p=face[i],q=face[(i+1)%face.length]
    if(!(p[2]===q[2]&&(p[2]===0||p[2]===width)||
         p[3]===q[3]&&(p[3]===a||p[3]===b)))continue
    const k=pos.length/3
    for(const [x,z,u,v] of [p,q]){
     const y=pavementHeight(d,x,z)
     pos.push(x,y,z,x,y+rise(u),z)
     uv.push(.122,v/4.8,.122,v/4.8)
    }
    index.push(k,k+1,k+2,k+1,k+3,k+2)
   }
  })
 })
 if(!index.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index)
 g.computeVertexNormals()
 return g
}

// Original miniature material, 80 texels per metre. No photographs embedded.
function blocks(){
 const canvas=document.createElement('canvas')
 canvas.width=2048;canvas.height=384
 const ctx=canvas.getContext('2d')
 let seed=2142
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 function rect(x,y,w,h,color){
  ctx.fillStyle=color
  ctx.fillRect(x,y,w,h)
 }
 function stone(x,y,w,h,color){
  rect(x,y,w-1,h-1,color)
  rect(x,y,1,h-1,'#ffffff45');rect(x,y,w-1,1,'#ffffff55')
  rect(x+w-2,y+1,1,h-2,'#22283138')
 }
 rect(0,0,2048,384,'#676765')
 for(let band=0;band<8;band++){
  const left=band*256
  if(band&4){
   for(let x=left+18;x<left+242;x+=32)for(let y=0;y<384;y+=48){
    const tone=187+Math.floor(random()*25)
    stone(x,y,32,48,'rgb('+[tone,tone+1,tone+3].join(',')+')')
   }
  }else for(let i=0;i<14;i++){
   const x=left+18+i*16
   for(let y=i%2?-16:0;y<384;y+=32){
    const n=random(),accent=n<.07?'#878888':n<.15?'#e0ded6':null
    const tone=174+Math.floor(random()*24)
    stone(x,y,16,32,!i||i===13?'#999895':accent||'rgb('+[tone+3,tone+2,tone].join(',')+')')
   }
  }
  for(let y=0;y<384;y+=96)stone(left,y,18,96,'#d9d6cc')
  if(band&1)for(let y=0;y<384;y+=24){
   const x=left+114
   stone(x,y,24,24,'#edb338')
   for(let j=0;j<4;j++){
    rect(x+2+j*5,y+2,3,20,'#ffcf55')
    rect(x+5+j*5,y+2,1,20,'#b87825')
   }
  }
  if(band&2)for(let y=0;y<384;y+=24){
   const x=left+26
   stone(x,y,24,24,'#ebb437')
   for(let i=0;i<6;i++)for(let j=0;j<6;j++){
    rect(x+i*4,y+j*4+1,3,3,'#ad792f')
    rect(x+i*4,y+j*4,3,3,'#ffcb56')
   }
  }
 }
 for(let i=0;i<88000;i++)rect(random()*2048,random()*384,1,1,i%2?'#ffffff42':'#342e283c')
 const map=new T.CanvasTexture(canvas)
 map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

export function sidewalkOpacity(scale){
 return 1-T.MathUtils.smoothstep(scale,.11,.22)
}

// Texture clones share the source while each cell owns its disposal.
let atlas
export function sidewalks(root,d,roads){
 let mesh,built=false
 return (enabled,scale)=>{
  const opacity=enabled?sidewalkOpacity(scale):0
  if(opacity&&!built){
   built=true
   const geometry=sidewalkGeometry({...d,roads})
   if(geometry){
    const material=new T.MeshLambertMaterial({map:(atlas??=blocks()).clone(),side:T.DoubleSide,transparent:true})
    material.forceSinglePass=true
    mesh=new T.Mesh(geometry,material)
    mesh.name='sidewalks'
    mesh.receiveShadow=true
    root.add(mesh)
   }
  }
  if(mesh){
   mesh.visible=opacity>0
   mesh.material.opacity=opacity
  }
 }
}
