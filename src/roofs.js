import * as T from 'three'

// Traditional tiled roofs, in site-local metres. The ridge runs along x, or
// along z when turned. Every tiled face carries its own `grain`: metres along
// the eave, metres up the slope, and 1 for tile (see heritage-surface.js).
const plaster=0xe9e3d5,grey=0x858983

function face({add},rows,color){
 const p=[],grain=[],index=[],n=rows[0].length
 for(const row of rows)for(const [a,b,c,u,v] of row){p.push(a,b,c);grain.push(u,v,1)}
 for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){
  const a=(j-1)*n+i-1,b=j*n+i-1
  index.push(a,b,a+1,a+1,b,b+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('grain',new T.Float32BufferAttribute(grain,3))
 g.setIndex(index);g.computeVertexNormals();add(g,color)
}
const steps=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)

// hip: 우진각, gablehip: 팔작, gable: 맞배. w and d are the eaves, h the rise.
export function tiledRoof(kit,{x=0,y,z=0,w,d,h,type='hip',turn=false,color=0x35434e,rim=0x387368,gable=0x8f4a35,white=false,ends=false}){
 const {near,fine,level,beam,box,skin}=kit,far=level===1
 const at=(u,v,q)=>turn?[x+q,v,z+u]:[x+u,v,z+q]
 const bar=(u,v,q,a,b,c,tint)=>box(...at(u,v,q),turn?c:a,b,turn?a:c,tint)
 const cut=type==='gable'?0:type==='gablehip'?.46:1
 const lift=type==='gable'?0:.23*h
 const half=t=>type==='gable'?w/2:w/2-.42*d*t,deep=t=>d/2*(1-.988*t)
 // The lift is gone where the gable starts, so both slopes meet on one line.
 const rise=t=>y+h*(.59*t+.41*t*t),curl=(u,t)=>lift*(1-t/(cut||1))*u**4
 const wide=type==='gable'?w/2:half(cut)+.5
 // Side halls get a coarser curve to stay inside the triangle budget.
 const n=type==='gable'?1:!near?2:white||ends?8:4
 const lower=cut?steps(0,cut,far?1:near&&cut===1?3:2):[]
 const upper=cut<1?steps(cut,1,far?1:2):[]
 const front=(f,t,u,a)=>[...at(u*a,rise(t)+curl(u,t),f*deep(t)),u*a,t*d*.6]
 const side=(s,t,u)=>[...at(s*half(t),rise(t)+curl(u,t),u*deep(t)),u*deep(t),t*d*.6]
 const across=steps(-1,1,n),short=steps(-1,1,n===8?4:2)
 for(const f of [-1,1]){
  if(cut)face(kit,lower.map(t=>across.map(u=>front(f,t,u,half(t)))),color)
  if(cut)face(kit,lower.map(t=>short.map(u=>side(f,t,u))),color)
  if(cut<1)face(kit,upper.map(t=>[-1,1].map(u=>[...at(u*wide,rise(t),f*deep(t)),u*wide,t*d*.6])),color)
  // The gable wall follows the sagging slope, so it never pokes through.
  if(cut<1)skin(upper.map(t=>[-1,1].map(u=>at(f*(wide-.6),rise(t)-.06,u*deep(t)))),gable,false)
  if(far)continue
  const edge=cut?across.map(u=>front(f,0,u,half(0))):[-1,1].map(u=>at(u*wide,rise(0),f*deep(0)))
  for(const row of cut?[edge,short.map(u=>side(f,0,u))]:[edge])
   skin([row.map(([a,b,c])=>[a,b-.38,c]),row.map(([a,b,c])=>[a,b,c])],rim,false)
 }
 if(far)return
 const tint=white?plaster:grey,thick=white?.5:.28,span=2*(cut<1?wide:half(1)+.015*d)
 bar(0,y+h+(white?.12:0),0,span,white?.8:.38,white?.62:.46,tint)
 if(!near)return
 if(cut)bar(0,y-.26,0,w-1.6,.48,d-1.5,0x9c402c)
 for(const s of [-1,1]){
  for(const f of [-1,1]){
   for(let j=1;j<lower.length;j++)beam(...[lower[j-1],lower[j]].map(t=>at(s*half(t),rise(t)+curl(1,t)+.05,f*deep(t))),thick,tint)
   if(type==='gablehip')for(let j=1;j<upper.length;j++)beam(...[upper[j-1],upper[j]].map(t=>at(s*(wide-.2),rise(t)+.05,f*deep(t))),thick,tint)
   // Small figures guard the lower end of each hip.
   if(fine&&white&&cut)for(let k=0;k<5;k++){
    const t=.035+.045*k,p=at(s*half(t),rise(t)+curl(1,t)+.38,f*deep(t))
    box(...p,.27,.6,.27,0x6f756f)
   }
  }
  if(ends)bar(s*(span/2-.3),y+h+(white?.75:.5),0,.85,white?1.5:.9,white?.7:.44,tint)
 }
}

// 모임지붕: n sides rise to one point.
export function tentRoof({level,near,fine,beam,skin,oval,ring,add},{n,r,y,h,color,rim,under}){
 const tau=Math.PI*2
 const point=(i,f,dy)=>{
  const a=(i+.5)*tau/n,depth=.5-Math.abs(i-Math.floor(i)-.5)
  const b=Math.cos(Math.PI/n)/Math.cos((1-2*depth)*Math.PI/n)
  return [r*f*b*Math.cos(a),y+dy*h+depth*-.14*h*f,r*f*b*Math.sin(a)]
 }
 const count=near?6:level===1?1:2,edge=2*r*Math.sin(Math.PI/n)
 const row=(f,dy)=>ring((a,i)=>point(i/count,f,dy),count*n)
 for(let i=0;i<n;i++)face({add},[[1,0],[.61,.22],[.066,.87]].map(([f,dy])=>
  steps(0,1,count).map(t=>[...point(i+t,f,dy),(t-.5)*edge*f,(1-f)*r])),color)
 oval(0,y+.925*h,0,r*.15,.15*h,r*.15,0x637675,.6,false,8)
 if(level===1)return
 skin([row(1,-.06),row(1,0)],rim)
 skin([row(.58,-.22),row(1,-.06)],under)
 for(let i=0;i<n;i++){
  beam(point(i,1.03,.03),point(i,.6,.25),r*.034,0x899897)
  beam(point(i,.6,.25),point(i,.053,.88),r*.03,0x899897)
  if(fine)for(let j=1;j<10;j++)beam(point(i+j/10,.61,-.18),point(i+j/10,.98,-.06),r*.024,0xa86140)
 }
}
