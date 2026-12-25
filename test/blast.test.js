import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ShapeUtils,Vector2} from 'three'
import {clip,fracture,strike,step,seeded,aimAt,shellAt,rubblePile} from '../src/blast.js'

// Same parts as the city mesh: walls down to a foundation and a flat roof cap.
function house(outline,height,base=0){
 const skin=[],roofs=[]
 outline.forEach(([x,z],i)=>{
  const [u,v]=outline[(i+1)%outline.length]
  const a=[x,base,z,0,0],b=[x,height,z,0,4],c=[u,height,v,5,4],d=[u,base,v,5,0]
  skin.push([a,b,c],[a,c,d])
 })
 for(const t of ShapeUtils.triangulateShape(outline.map(p=>new Vector2(...p)),[])){
  roofs.push(t.map(i=>[outline[i][0],height,outline[i][1]]))
  skin.push(t.map(i=>[outline[i][0],height,outline[i][1],-3,0]))
 }
 return {skin,roofs,base}
}
const block=[[0,0],[12,0],[12,9],[0,9]],bent=[[0,0],[20,0],[20,8],[8,8],[8,18],[0,18]]
const area=poly=>{
 let s=0
 for(let i=2;i<poly.length;i++){
  const [a,b]=[poly[i-1],poly[i]].map(p=>[0,1,2].map(k=>p[k]-poly[0][k]))
  s+=Math.hypot(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])/2
 }
 return s
}
function settle(chunks,floor=()=>0,limit=1500){
 let n=0
 while(n<limit&&chunks.some(c=>c.body.state==='loose')){for(const c of chunks)step(c.body,1/60,floor);n++}
 return n/60
}

test('면을 자르면 창문 좌표도 같은 비율로 나뉜다',()=>{
 const cut=clip([[0,0,0,0],[4,0,0,8],[4,4,0,8],[0,4,0,0]],[1,0,0],1)
 assert.equal(Math.max(...cut.map(p=>p[0])),1)
 for(const p of cut)assert(Math.abs(p[3]-p[0]*2)<1e-9)
})
test('조각의 부피와 겉면을 더하면 원래 건물과 같다',()=>{
 for(const [outline,height,volume] of [[block,20,2160],[bent,12,2880]]){
  const source=house(outline,height),{chunks}=fracture(source,seeded(7))
  assert(chunks.length>40&&chunks.length<900,chunks.length+'')
  const sum=chunks.reduce((s,c)=>s+c.volume,0)
  assert(Math.abs(sum/volume-1)<.03,sum+' / '+volume)
  const skin=chunks.reduce((s,c)=>s+c.skin.reduce((n,p)=>n+area(p),0),0),whole=source.skin.reduce((n,p)=>n+area(p),0)
  assert(Math.abs(skin/whole-1)<1e-6,skin+' / '+whole)
  assert(chunks.every(c=>c.body.tips.length>3&&c.links.length))
 }
})
test('한 발은 구멍을 내고, 한 층의 3분의 1을 잃으면 건물이 무너진다',()=>{
 const random=seeded(3),building=fracture(house([[0,0],[30,0],[30,14],[0,14]],36),random)
 const first=strike(building,[15,8,14],[0,0,-1],4.2,random)
 assert(first.loose.length>0&&!first.collapsed)
 const standing=building.chunks.filter(c=>c.body.state==='stand').length
 assert(standing>building.chunks.length*.8)
 // Every standing piece still has a path of standing pieces to the ground.
 const held=new Set(building.chunks.flatMap((c,i)=>c.grounded&&c.body.state==='stand'?[i]:[]))
 for(const i of held)for(const j of building.chunks[i].links)if(building.chunks[j].body.state==='stand')held.add(j)
 assert.equal(held.size,standing)
 let shots=1,fell=false
 while(!fell&&shots<30){shots++;fell=strike(building,[(shots*7)%30,8,14-shots%3*5],[0,0,-1],4.2,random).collapsed}
 assert(fell&&shots>2,shots+'')
 assert(building.chunks.every(c=>c.body.state!=='stand'))
})
test('모든 조각은 바닥 위에 멈추고 같은 조건이면 같은 자리에 떨어진다',()=>{
 const run=()=>{
  const random=seeded(11),building=fracture(house(block,14),random)
  strike(building,[6,3,9],[0,0,-1],7,random)
  strike(building,[6,3,4],[0,0,-1],7,random)
  const seconds=settle(building.chunks)
  assert(seconds<11,seconds+'')
  return building.chunks.map(c=>{
   if(c.body.state==='stand')return ''
   assert.equal(c.body.state,'rest')
   assert(c.body.p.y>0&&c.body.p.y<c.body.r+.1,c.body.p.y+'')
   assert(Math.hypot(c.body.p.x-6,c.body.p.z-4.5)<60)
   return c.body.p.toArray().join()
  }).join('|')
 }
 assert.equal(run(),run())
})
test('잔해 더미는 부피만큼만 쌓이고 탑처럼 솟지 않는다',()=>{
 const random=seeded(5),{chunks,...frame}=fracture(house([[0,0],[40,0],[40,16],[0,16]],36),random),pile=rubblePile()
 assert(strike({chunks,...frame},[20,6,16],[0,0,-1],16,random).collapsed)
 for(let n=0;n<1500&&chunks.some(c=>c.body.state==='loose');n++)for(const c of chunks){
  if(c.body.state!=='loose')continue
  step(c.body,1/60,pile.at)
  if(c.body.state==='rest')pile.add(c.body,c.volume)
 }
 assert(chunks.every(c=>c.body.state==='rest'))
 let sum=0,peak=0
 for(let x=-120;x<160;x++)for(let z=-120;z<160;z++){const y=pile.at(x,z);sum+=y;peak=Math.max(peak,y)}
 assert(Math.abs(sum/(40*16*36*.22)-1)<.05,sum+'')
 assert(peak<36*.4&&Math.max(...chunks.map(c=>c.body.p.y))<36*.5,peak+'')
})
test('포탄은 조준한 곳에 도착한다',()=>{
 for(const to of [[50,3,-30],[-4,30,-107],[0,0,200]]){
  const shot=aimAt([0,4,0],to),end=shellAt(shot,shot.time)
  assert(end.every((v,k)=>Math.abs(v-to[k])<1e-9))
  assert(shellAt(shot,shot.time/2)[1]>(4+to[1])/2)
 }
})
