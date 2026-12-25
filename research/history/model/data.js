import record from '../ttukseom-1986-registration.json' with {type:'json'}
import plan from '../../../public/history/ttukseom-1986.json' with {type:'json'}
import early from '../../../public/history/ttukseom-1957.json' with {type:'json'}

export {plan,early}
export const pierPixels=[[4625,4946],[4770,5185],[4916,5423],[5059,5657],[5205,5895]]
export const deckPixels=[[4597,4905,30.2],[5146,5795,30.0]]
export const mapPoint=([u,v])=>record.pixelToWorld[2].map((t,i)=>
 t+u*record.pixelToWorld[0][i]+v*record.pixelToWorld[1][i])
export const piers=pierPixels.map(mapPoint)
export const spacing=piers.slice(1).map(([x,z],i)=>Math.hypot(x-piers[i][0],z-piers[i][1]))
export const span=120,width=19.4,suspended=48
export const center=[0,1].map(i=>(piers[0][i]+piers[4][i])/2)
const heading=Math.atan2(piers[4][1]-piers[0][1],piers[4][0]-piers[0][0])
export const axis=[Math.cos(heading),Math.sin(heading)]
export function project(p){
 const [x,z]=mapPoint(p)
 return (x-center[0])*axis[0]+(z-center[1])*axis[1]
}
export const marks=deckPixels.map(p=>[project(p),p[2]])
export const deck=x=>marks[0][1]+(x-marks[0][0])*(marks[1][1]-marks[0][1])/(marks[1][0]-marks[0][0])
// Visual assumptions, not surveyed dimensions. All units in metres.
export const assumed={pierWidth:17,pierDepth:5,opening:6.6,foot:4,water:5,
 steelDepth:10.7,midDepth:4.6,slab:1.25,panels:20,lamp:8}
export function depth(x){
 const d=Math.min(x,span-x)
 return assumed.midDepth+(assumed.steelDepth-assumed.midDepth)*Math.max(0,1-d/36)**2
}
export const triangles=[[0,5,3],[0,1,5],[2,0,4],[2,1,0]]
export const raceOrigin=[12145,1204]
export const local=([x,z])=>[x-raceOrigin[0],z-raceOrigin[1]]
export function relief(x,z){
 for(const [i,j,k] of triangles){
  const [[a,b,h],[c,d,g],[e,f,l]]=[i,j,k].map(n=>plan.spotHeights[n])
  const det=(d-f)*(a-e)+(e-c)*(b-f)
  const u=((d-f)*(x-e)+(e-c)*(z-f))/det
  const v=((f-b)*(x-e)+(a-e)*(z-f))/det
  if(Math.min(u,v,1-u-v)>=-1e-8)return u*h+v*g+(1-u-v)*l
 }
 return null
}
