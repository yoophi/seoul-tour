import {CircleGeometry} from 'three'
import {rect,reduce,shell} from './tour-shell.js'

// The old City Hall has a long return on the west and a short one on
// the east. Follow each surveyed wall, including the two diagonal corners.
export function seoulLibrary(kit,s){
 const {far,near,fine,solid,join,cap,box,quad,beam,add,flush}=shell(kit,s)
 const stone=0xb9aa98,trim=0xe2d8c4,base=0x827568,glass=0x344851,copper=0x456966
 const p=far?reduce(s.outline,12):s.outline
 join(p,p,-s.depth,1.1,base)
 solid(p,1.1,15.5,stone,0xbab2a3)
 // Set-back fourth floor and the two halves of the roof garden.
 for(const side of [-1,1]){
  box(side*17,17.1,7.5,18,3.2,9,0x968d80)
  box(side*17,18.8,7.5,18.4,.3,9.4,0x758859)
 }
 box(0,16.8,11,17.6,5.8,18,trim)
 box(0,18.5,16,10.6,6.6,10.8,stone)
 const roof=rect(0,16,11.3,11.3),peak=rect(0,16,4.5,4.5)
 const shoulder=rect(0,16,9.4,9.4)
 join(roof,shoulder,21.8,24.1,copper)
 join(shoulder,peak,24.1,s.height,copper)
 cap(peak,s.height,0x608278)
 if(!far){
  for(let i=0;i<p.length;i++){
   const [x,z]=p[i],[u,v]=p[(i+1)%p.length],l=Math.hypot(u-x,v-z)
   const at=(f,y,r)=>[x+(u-x)*f+(z-v)*r/l,y,z+(v-z)*f+(u-x)*r/l]
   const panel=(a,b,y,t,r,c,lit=false)=>quad(at(a,y,r),at(a,t,r),at(b,t,r),at(b,y,r),c,lit)
   beam(at(0,15.5,0),at(1,15.5,0),.55,trim)
   if(near){
    beam(at(0,5.55,0),at(1,5.55,0),.32,trim)
    beam(at(0,14.56,0),at(1,14.56,0),.26,base)
   }
   if(l<3||i===10)continue
   const n=Math.round(l/3.35)
   for(let k=0;k<n;k++){
    const a=(k+.17)/n,b=(k+.83)/n
    for(const y of [1.65,6.05,10.35]){
     const t=y+3.35
     panel(a,b,y,t,.07,glass,(i+k+y*10)%4<2)
     if(!near)continue
     panel(a,b,y+2.38,y+2.53,.13,base)
     if(fine){
      const mid=(a+b)/2
      panel(mid-.025/n,mid+.025/n,y,t,.16,trim)
      beam(at(a,y,.12),at(b,y,.12),.21,trim)
     }
    }
    if(near)beam(at(k/n,5.7,.06),at(k/n,14.5,.06),.45,trim)
   }
  }
  // Projecting central bays, recessed doors and clock facing Seoul Plaza.
  box(0,8,21.35,18.6,14.3,.65,base)
  for(let j=-2;j<=2;j++){
   box(3.45*j,3.4,21.76,2.7,4.4,.2,0x443936)
   box(3.45*j,10.1,21.8,2.68,8.2,.23,glass,true)
   if(near)box(3.45*j,10,21.97,2.7,.58,.24,stone)
  }
  for(let j=-2.5;j<=2.5;j++){
   box(j*3.45,8.15,22,.83,13.9,.96,trim)
   if(near)box(j*3.45,14.66,22,1.19,.55,1.27,stone)
  }
  box(0,5.65,22.15,19.4,.61,2.4,trim)
  box(0,15.45,21.71,19.7,.8,1.95,trim)
  box(0,18.34,21.57,10.7,4.98,.7,stone)
  box(0,21.67,16,11.8,.37,11.8,trim)
  const dial=(radius,z,c,lit=false)=>add(new CircleGeometry(radius,near?48:16).translate(0,18.45,z),c,lit)
  dial(2.19,22,base)
  dial(1.88,22.06,0xfff3d2,true)
  if(near){
   for(const [x,y] of [[-.96,19.06],[1.25,19.32]])beam([0,18.45,22.17],[x,y,22.17],.16,0x253436)
   for(let i=0;i<12;i++){
    const tick=r=>[r*Math.sin(i*Math.PI/6),18.45+r*Math.cos(i*Math.PI/6),22.17]
    beam(tick(1.47),tick(1.76),.12,0x253436)
   }
   for(let j=0;j<7;j++)box(0,.05-j*.18,22.4+j*.44,18,2.5,.55,stone)
   for(const side of [-1,1]){
    for(let j=0;j<6;j++)box(side*(9.9+j*2.87),17.04,12,2.38,2.46,.18,glass,true)
    box(side*17.5,18.99,7,14,.15,2,0xccb89a)
    if(fine)for(let j=0;j<5;j++){
     const x=side*(11+j*3.1)
     kit.oval(x,19.26,4.45,1.85,.8,1.6,0x536e46,.74)
     box(x,19.42,10.8,2.75,.88,.21,trim)
    }
   }
  }
 }
 flush()
}

// Sogong-ro is local +Z. The inner edges recede above the tenth floor,
// leaving a real opening through both the front and back of the tower.
export function postTower(kit,s){
 const {far,near,fine,outline,solid,join,box,quad,beam,flush}=shell(kit,s)
 const glass=0x345e74,trim=0xebe8da,metal=0xb5c1c2,roof=0x839497
 const lobby=9,fork=41,top=s.height-3
 solid(outline,-s.depth,.7,0x757f84)
 solid(outline,.7,lobby,glass,metal,true)
 box(0,(fork+lobby)/2,0,11,fork-lobby,34,0x28495e,true)
 // Sample the arc at the same fractions for each floor. This keeps the
 // mullions continuous along the sloping cut, even at coarse detail.
 const arc=x=>22.9-.0102*x*x
 const bays=far?3:fine?10:near?8:5
 for(const side of [-1,1]){
  function ring(y){
   const edge=1.8+10.8*Math.max(0,(y-fork)/(top-fork))
   const points=[]
   for(let j=0;j<=bays;j++){
    const x=side*(edge+(34-edge)*j/bays)
    points.push([x,arc(x)])
   }
   points.push([side*36,6],[side*35,-23],[side*edge,-23])
   return points
  }
  const tiers=near?[[lobby,fork,8],[fork,top,s.floors-10]]:[[lobby,fork,far?1:3],[fork,top,far?1:4]]
  for(const [low,high,count] of tiers){
   const step=(high-low)/count
   for(let j=0;j<count;j++){
    const y=low+step*j,t=y+step
    const a=ring(y),b=ring(t)
    if(far){join(a,b,y,t,glass);continue}
    const sill=y+(near?.9:1.45)
    const line=ring(sill)
    join(a,line,y,sill,metal)
    for(let k=0;k<a.length;k++){
     const next=(k+1)%a.length
     const point=(p,h,f)=>[p[k][0]*(1-f)+p[next][0]*f,h,p[k][1]*(1-f)+p[next][1]*f]
     const n=k<bays?(fine?2:1):near?Math.ceil(Math.hypot(...b[k].map((x,i)=>x-b[next][i]))/(fine?2.1:5.4)):1
     for(let m=0;m<n;m++){
      const start=m/n,end=(m+1)/n
      const pier=start+(near?.085:0)/n
      if(near)quad(point(line,sill,start),point(b,t,start),point(b,t,pier),point(line,sill,pier),metal)
      const seed=(k*13+j*7+m*3+side+1)%11
      quad(point(line,sill,pier),point(b,t,pier),point(b,t,end),point(line,sill,end),
       seed<3?0x54778a:glass,seed%3===0)
     }
    }
   }
   if(!far)for(let j=0;j<=bays;j++){
    if(!near&&j>0&&j<bays)continue
    const [x,z]=ring(low)[j],[u,v]=ring(high)[j]
    beam([x,low,z],[u,high,v],j===0?1.35:j===bays?1:.31,trim)
   }
  }
  const crown=ring(top)
  solid(crown,top,s.height,metal,roof)
  if(!far){
   for(let j=0;j<bays;j++){
    const [x,z]=crown[j],[u,v]=crown[j+1]
    beam([x,s.height-.75,z],[u,s.height-.75,v],.75,trim)
   }
   box(side*2,(fork+lobby)/2,21,1.2,fork-lobby,3,trim)
   if(near){
    // A pair of stone fins marks the transition to the rear service core.
    for(const z of [-19,-11])box(side*35.4,47,z,1.45,76,3.7,metal)
    for(let j=0;j<8;j++)box(side*2,11+j*4,20,4,.32,5,metal)
   }
  }
 }
 if(!far){
  for(const side of [-1,1])for(let j=0;j<4;j++){
   const x=side*(11+6.7*j)
   box(x,4.8,arc(x)+1,1.12,8.25,1.25,trim)
  }
  // Curved glass entrance canopy with a slender red fascia.
  const canopy=[]
  for(let j=-6;j<=6;j++)canopy.push([j*1.8,29-j*j*.14])
  canopy.push([10.8,21],[-10.8,21])
  solid(canopy,5.4,5.83,0xb33c30,0x80acb4)
  if(near)for(let i=-4;i<=4;i++){
   box(i*2,3,24.3,.15,4.6,.48,metal)
   beam([i*2,5.9,22],[i*2,5.9,29-i*i*.18],.15,trim)
  }
 }
 flush()
}
