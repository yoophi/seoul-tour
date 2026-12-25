import {Vector3,Quaternion} from 'three'

// Breaking a building into solid polygons and dropping them. Pure: world metres
// and a caller's random source, so the same hit gives the same rubble.
const gravity=9.81

export function seeded(n){
 let s=n>>>0
 return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
}

// Keep the part of a convex polygon where n·p <= d. Extra numbers after x,y,z
// (colour, window grid…) are carried along the cut.
export function clip(poly,n,d){
 const side=poly.map(p=>n[0]*p[0]+n[1]*p[1]+n[2]*p[2]-d)
 if(side.every(s=>s<=1e-7))return poly
 const out=[]
 for(let i=0;i<poly.length;i++){
  const j=(i+1)%poly.length,a=side[i],b=side[j]
  if(a<=0)out.push(poly[i])
  if(a<0&&b>0||a>0&&b<0)out.push(poly[i].map((v,k)=>v+(poly[j][k]-v)*a/(a-b)))
 }
 return out.length>2?out:[]
}
const flat=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0])
const inTriangle=(p,[a,b,c])=>{
 const u=flat(a,b,p),v=flat(b,c,p),w=flat(c,a,p)
 return u>=0&&v>=0&&w>=0||u<=0&&v<=0&&w<=0
}

// skin: the building's own triangles. roofs: the triangles among them that close
// the top; everything below a roof is solid down to base. A 3D Voronoi pattern
// cuts both the skin and the solid, so each piece is a closed lump that still
// carries its share of the facade. Pauses often, so a large building can be cut
// over several frames.
export function* fracturing({skin,roofs,base},random,limit=320){
 const volume=roofs.reduce((s,t)=>s+Math.abs(flat(...t))/2*(t[0][1]-base),0)
 const size=Math.max(1.7,Math.cbrt(volume/limit))
 const low=[Infinity,base,Infinity],high=[-Infinity,base,-Infinity]
 for(const t of roofs)for(const p of t)for(let k=0;k<3;k++){low[k]=Math.min(low[k],p[k]);high[k]=Math.max(high[k],p[k])}
 const sites=[],count=low.map((v,k)=>Math.max(1,Math.round((high[k]-v)/size)))
 for(let i=0;i<count[0];i++)for(let j=0;j<count[1];j++)for(let k=0;k<count[2];k++){
  const p=[i,j,k].map((n,a)=>low[a]+(n+.5+(random()-.5)*.76)*(high[a]-low[a])/count[a])
  if(roofs.some(t=>p[1]<t[0][1]&&inTriangle(p,t)))sites.push(p)
 }
 if(!sites.length)sites.push([0,1,2].map(k=>(roofs[0][0][k]+roofs[0][1][k]+roofs[0][2][k])/3))
 // Nearest first: once every corner is closer to its own site than half the way
 // to the next one, no later site can cut it.
 const near=sites.map((s,i)=>sites.map((q,j)=>{
  const n=[q[0]-s[0],q[1]-s[1],q[2]-s[2]]
  return {j,n,half:Math.hypot(...n)/2,d:(q[0]**2+q[1]**2+q[2]**2-s[0]**2-s[1]**2-s[2]**2)/2}
 }).filter(o=>o.j!==i).sort((a,b)=>a.half-b.half))
 const reach=(poly,s)=>Math.max(...poly.map(p=>Math.hypot(p[0]-s[0],p[1]-s[1],p[2]-s[2])))
 function own(poly,i,skip){
  let far=reach(poly,sites[i])
  for(const {j,n,d,half} of near[i]){
   if(half>far)break
   if(j===skip)continue
   const next=clip(poly,n,d)
   if(!next.length)return next
   if(next!==poly){poly=next;far=reach(poly,sites[i])}
  }
  return poly
 }
 const pieces=sites.map(()=>({skin:[],core:[],links:new Set()}))
 function spread(poly,to){
  // A site whose nearest possible point is beyond some other site's farthest
  // corner owns nothing here. This skips most sites without cutting.
  const lo=[0,1,2].map(k=>Math.min(...poly.map(p=>p[k]))),hi=[0,1,2].map(k=>Math.max(...poly.map(p=>p[k])))
  const cover=Math.min(...sites.map(s=>reach(poly,s)))
  sites.forEach((s,i)=>{
   if(Math.hypot(...s.map((v,k)=>Math.max(lo[k]-v,0,v-hi[k])))>cover)return
   const part=own(poly,i)
   if(part.length)pieces[i][to].push(part)
  })
 }
 for(const t of skin){spread(t,'skin');yield}
 for(const t of roofs)spread(t.map(p=>[p[0],base,p[2]]),'core')
 // The walls of the prism below each roof triangle, as half-spaces.
 const prisms=roofs.map(t=>({top:t[0][1],sides:t.map((a,i)=>{
  const b=t[(i+1)%3],sign=Math.sign(flat(...t)),n=[(b[2]-a[2])*sign,0,(a[0]-b[0])*sign]
  return [n,n[0]*a[0]+n[2]*a[2]]
 })}))
 const span=Math.hypot(...high.map((v,k)=>v-low[k]))
 for(let i=0;i<sites.length;i++)for(const {j,n,half} of near[i]){
  if(j===near[i][0].j)yield
  if(j<i)continue
  const l=half*2,[a,b,c]=n.map(v=>v/l),u=Math.abs(b)>.9?[1,0,0]:[0,1,0]
  const e=[b*u[2]-c*u[1],c*u[0]-a*u[2],a*u[1]-b*u[0]],m=Math.hypot(...e)
  for(let k=0;k<3;k++)e[k]/=m
  const f=[b*e[2]-c*e[1],c*e[0]-a*e[2],a*e[1]-b*e[0]],mid=sites[i].map((v,k)=>v+n[k]/2)
  let poly=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>mid.map((v,k)=>v+(s*e[k]+t*f[k])*span))
  poly=clip(clip(poly,[0,-1,0],-base),[0,1,0],high[1])
  if(poly.length)poly=own(poly,i,j)
  if(!poly.length)continue
  for(const {top,sides} of prisms){
   let part=clip(poly,[0,1,0],top)
   for(const [side,d] of sides)if(part.length)part=clip(part,side,d)
   if(!part.length)continue
   pieces[i].core.push(part);pieces[j].core.push(part.slice().reverse())
   pieces[i].links.add(j);pieces[j].links.add(i)
  }
 }
 const kept=pieces.map((p,i)=>p.skin.length||p.core.length?i:-1).filter(i=>i>=0)
 const index=new Map(kept.map((i,k)=>[i,k]))
 return {size,base,top:high[1],chunks:kept.map(i=>lump(pieces[i],index,base,size))}
}

export function fracture(...args){
 const job=fracturing(...args)
 for(;;){
  const {done,value}=job.next()
  if(done)return value
 }
}

const corners=[]
for(const x of [-1,0,1])for(const y of [-1,0,1])for(const z of [-1,0,1])if(x||y||z)corners.push([x,y,z])
// Reduce a piece to its centre, volume and the corners it can land on.
function lump({skin,core,links},index,base,size){
 const all=[...skin,...core].flat()
 const tips=[...new Set(corners.map(d=>all.reduce((a,p)=>p[0]*d[0]+p[1]*d[1]+p[2]*d[2]>a[0]*d[0]+a[1]*d[1]+a[2]*d[2]?p:a)))]
 const c=[0,1,2].map(k=>tips.reduce((s,p)=>s+p[k],0)/tips.length)
 let volume=0
 for(const poly of [...skin,...core])for(let i=2;i<poly.length;i++){
  const [a,b,d]=[poly[0],poly[i-1],poly[i]].map(p=>[p[0]-c[0],p[1]-c[1],p[2]-c[2]])
  volume+=Math.abs(a[0]*(b[1]*d[2]-b[2]*d[1])+a[1]*(b[2]*d[0]-b[0]*d[2])+a[2]*(b[0]*d[1]-b[1]*d[0]))/6
 }
 return {skin,core,volume,links:[...links].map(j=>index.get(j)).filter(j=>j!==undefined),
  grounded:Math.min(...tips.map(p=>p[1]))<base+.05,level:Math.max(0,Math.floor((c[1]-base)/size)),
  body:body(c,tips.map(p=>[p[0]-c[0],p[1]-c[1],p[2]-c[2]]))}
}

export function body(p,tips){
 return {p:new Vector3(...p),v:new Vector3(),q:new Quaternion(),w:new Vector3(),tips:tips.map(t=>new Vector3(...t)),
  r:Math.max(...tips.map(t=>Math.hypot(...t))),state:'stand',wait:0,age:0,calm:0}
}
function launch(b,x,y,z,random,wait=0){
 b.v.set(x,y,z)
 b.w.set(random()-.5,random()-.5,random()-.5).multiplyScalar(7/Math.max(1,b.r))
 Object.assign(b,{state:'loose',wait,age:0,calm:0,landed:false})
}

// A shell strikes at a point, flying along aim. Loosens the pieces it reaches,
// then whatever they were holding up. Returns the newly loosened pieces.
export function strike(building,point,aim,radius,random){
 const {chunks,size,base,top}=building,loose=[]
 const flatAim=Math.hypot(aim[0],aim[2])||1,back=[-aim[0]/flatAim,-aim[2]/flatAim]
 const total=new Map(),left=new Map()
 for(const c of chunks){
  const {body:b}=c,d=[b.p.x-point[0],b.p.y-point[1],b.p.z-point[2]],far=Math.hypot(...d)
  if(b.state!=='gone'&&far<Math.max(radius,size*1.1)){
   const push=1-.6*far/Math.max(radius,size*1.1),out=5/Math.max(far,1)
   launch(b,(back[0]*(4+random()*7)+d[0]*out)*push,(3+random()*6)*push,(back[1]*(4+random()*7)+d[2]*out)*push,random)
   loose.push(c)
  }
  total.set(c.level,(total.get(c.level)||0)+c.volume)
  if(b.state==='stand')left.set(c.level,(left.get(c.level)||0)+c.volume)
 }
 // A storey that lost a third of itself cannot carry the ones above it.
 const failed=[...total.keys()].sort((a,b)=>a-b).find(k=>(left.get(k)||0)<total.get(k)*.68)
 const standing=chunks.filter(c=>c.body.state==='stand'),height=top-base
 const cx=chunks.reduce((s,c)=>s+c.body.p.x,0)/chunks.length,cz=chunks.reduce((s,c)=>s+c.body.p.z,0)/chunks.length
 // Only the crown comes off when the break is near the top; otherwise the falling
 // storeys crush what is below them too.
 const crown=failed!==undefined&&failed*size>height*.72
 const collapsed=failed!==undefined&&!crown&&standing.length>0
 if(collapsed)for(const c of standing){
  const above=c.level-failed,lean=2.6*(c.body.p.y-base)/height
  launch(c.body,back[0]*lean+(random()-.5)*2,-random(),back[1]*lean+(random()-.5)*2,random,
   (above>=0?above*.05:.3-above*.07)+random()*.12)
  loose.push(c)
 }else{
  const held=new Set(chunks.map((c,i)=>i).filter(i=>chunks[i].grounded&&chunks[i].body.state==='stand'))
  for(const i of held)for(const j of chunks[i].links)if(chunks[j].body.state==='stand'&&!(crown&&chunks[j].level>=failed))held.add(j)
  chunks.forEach((c,i)=>{
   if(c.body.state!=='stand'||held.has(i))return
   // Throw them clear of the part that still stands.
   const x=c.body.p.x-cx,z=c.body.p.z-cz,l=Math.hypot(x,z)||1,out=3+random()*3
   launch(c.body,x/l*out+back[0]*2,random()*2,z/l*out+back[1]*2,random,random()*.25)
   loose.push(c)
  })
 }
 return {loose,collapsed}
}

const offset=new Vector3(),spin=new Quaternion(),pull=new Vector3(),contact=new Vector3()
// Advance one loose lump. Corners below the floor push back with friction, which
// makes it tumble and settle on a face. Returns the landing speed on first touch.
// shortcut: lumps meet the ground and the pile, not each other or other buildings; use a physics engine if they must stack exactly.
export function step(b,dt,floor){
 if(b.state!=='loose')return 0
 if(b.wait>0){b.wait-=dt;return 0}
 b.age+=dt
 b.v.y-=gravity*dt
 b.p.addScaledVector(b.v,dt)
 spin.set(b.w.x*dt/2,b.w.y*dt/2,b.w.z*dt/2,0).multiply(b.q)
 b.q.set(b.q.x+spin.x,b.q.y+spin.y,b.q.z+spin.z,b.q.w+spin.w).normalize()
 if(b.p.y-b.r>floor(b.p.x,b.p.z)+3)return 0
 const inertia=.4*b.r*b.r
 let lift=0,speed=0
 for(const tip of b.tips){
  offset.copy(tip).applyQuaternion(b.q)
  const depth=floor(b.p.x+offset.x,b.p.z+offset.z)-b.p.y-offset.y
  if(depth<=0)continue
  lift=Math.max(lift,depth)
  contact.copy(b.w).cross(offset).add(b.v)
  if(contact.y>=0)continue
  speed=Math.max(speed,-contact.y)
  const push=-1.12*contact.y/(1+(offset.x**2+offset.z**2)/inertia)
  const slide=Math.hypot(contact.x,contact.z)||1,grip=Math.min(.7*push,slide*.3)/slide
  pull.set(-contact.x*grip,push,-contact.z*grip)
  b.v.add(pull)
  b.w.addScaledVector(contact.copy(offset).cross(pull),1/inertia)
 }
 if(lift){
  b.p.y+=lift*.8
  // Rolling dies out with time, so the last lump does not rock for long.
  const hold=Math.max(.7,.95-b.age*.03)
  b.w.multiplyScalar(hold);b.v.x*=hold+.04;b.v.z*=hold+.04
  b.calm=b.v.lengthSq()+b.w.lengthSq()*b.r*b.r<.5?b.calm+dt:0
 }
 if(b.calm>.3||b.age>7&&lift){b.state='rest';b.v.set(0,0,0);b.w.set(0,0,0)}
 if(!lift||b.landed)return 0
 b.landed=true
 return speed
}

// Settled lumps raise the ground for the ones still falling, by their volume and
// no more. Rooms are mostly air, so only a part of that volume is left.
export function rubblePile(solid=.22){
 const cells=new Map(),key=(x,z)=>Math.round(x)*65536+Math.round(z)
 return {
  at:(x,z)=>cells.get(key(x,z))||0,
  add({p,r},volume){
   const n=Math.ceil(r),share=[]
   for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
    const w=1-Math.hypot(i,j)/(n+1)
    if(w>0)share.push([key(p.x+i,p.z+j),w])
   }
   const total=share.reduce((s,[,w])=>s+w,0)
   for(const [k,w] of share)cells.set(k,(cells.get(k)||0)+volume*solid*w/total)
  },
  clear:()=>cells.clear()
 }
}

// A flat shot that lands on the target. Longer shots fly longer and higher.
export function aimAt(from,to){
 const time=.7+Math.hypot(to[0]-from[0],to[2]-from[2])/75
 return {from,time,v:[(to[0]-from[0])/time,(to[1]-from[1])/time+gravity*time/2,(to[2]-from[2])/time]}
}
export const shellAt=({from,v},t)=>[from[0]+v[0]*t,from[1]+v[1]*t-gravity*t*t/2,from[2]+v[2]*t]
