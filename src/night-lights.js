// Simulated occupancy, not measured hours or lamp locations. Time is continuous
// across midnight, with noon as the seam (all artificial light is off then).
export function nightClock({minutes,solar}){
 const t=minutes<720?minutes+1440:minutes
 return [t,t-solar.dusk,solar.dawn+1440-t]
}
export function lightSeed(x,z){
 // Stable for the same footprint in both the borough and city stream.
 let n=Math.imul(Math.round(x*10),73856093)^Math.imul(Math.round(z*10),19349663)
 n=Math.imul(n^(n>>>16),0x45d9f3b)
 return ((n^(n>>>16))&255)/255
}
function fade(a,b,x){
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
 return t*t*(3-2*t)
}
// Retail centres anchored at the local TAIMS stations in subway-data.js.
// Radii and falloff are illustrative. Ordinary streets also use local land use.
const centres=[[11002,6414,850],[1962,-232,750],[7318,-643,650],[14721,1623,550],[1828,3713,650]]
export function activity(x,z,shops=0){
 let level=0
 for(const [a,b,r] of centres){
  const d=(x-a)**2+(z-b)**2
  if(d<r*r)level=Math.max(level,1-fade(0,r*r,d))
 }
 return Math.min(1,.78*level+.65*fade(0,18,shops))
}
export function landmarkLight([time,since,until],seed,busy){
 const offset=-22+seed*44-10*busy
 const dusk=fade(offset-8,offset+8,since)
 const dawn=fade(-20,18,until)
 const late=fade(1330+seed*130,1430+seed*130,time)
 return dusk*dawn*(.72+.28*busy)*(1-late*(.8-.32*busy))
}

// Three compact bytes per vertex. Neighbourhood counts are prepared once,
// before the worker releases its building rows. No per-frame building loop.
export function lightProfiles(d,origin,index,ends,count){
 const bins=new Uint16Array(25)
 const bin=n=>Math.max(0,Math.min(4,Math.floor(n/100)))
 const rows=d.buildings.map(([outline,,,,use,,campus],i)=>{
  const p=d.joins?.[d.buildingRows?.[i]]?.outline??outline
  let x=0,z=0
  for(const [u,v] of p){x+=u;z+=v}
  x/=p.length;z/=p.length
  const a=bin(x-d.x),b=bin(z-d.z)
  const convenience=d.storeSigns?.[i]?.some(r=>['CU','GS25','7-ELEVEN','emart24'].includes(r[2]))
  if(use?.includes('근린생활')||use==='판매시설'||use==='업무시설'||convenience)bins[a+5*b]++
  const kind=convenience?1:campus||use==='교육연구시설'?2:use==='숙박시설'?3:0
  return {x:x+origin.x,z:z+origin.z,a,b,kind}
 })
 const out=new Uint8Array(count*3)
 let start=0
 rows.forEach(({x,z,a,b,kind},i)=>{
  let shops=0
  for(let u=Math.max(0,a-1);u<=Math.min(4,a+1);u++)
   for(let v=Math.max(0,b-1);v<=Math.min(4,b+1);v++)
    shops+=bins[u+v*5]/(1+Math.abs(u-a)+Math.abs(v-b))
  const seed=Math.round(lightSeed(x,z)*255),busy=Math.round(activity(x,z,shops)*255)
  for(;start<ends[i]*3;start++){
   const k=3*index[start]
   out[k]=seed;out[k+1]=busy;out[k+2]=kind
  }
 })
 return out
}

// Custom buildings use a single emissive material, separate from city.js.
// Work in facade metres so the lit rows line up with the existing floors.
// Halls (shops, stations, museums) and every podium light up as a whole.
export function towerWindows(material,[base,pitch,split=1000],seed,hotel,hall=false){
 const time={value:1200}
 material.onBeforeCompile=shader=>{
  shader.uniforms.towerGrid={value:[base,pitch,split,seed]}
  shader.uniforms.towerTime=time
  shader.uniforms.towerHotel={value:hotel}
  shader.uniforms.towerHall={value:hall}
  shader.vertexShader='varying vec3 site;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   site=position;`)
  shader.fragmentShader='varying vec3 site; uniform vec4 towerGrid; uniform float towerTime; uniform bool towerHotel,towerHall;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   // The face normal, not the shared one, keeps panes even on a round tower.
   vec3 facing=normalize(cross(dFdx(site),dFdy(site)));
   vec2 across=facing.zx*vec2(1.,-1.)/max(.001,length(facing.xz));
   bool open=towerHall||site.y<towerGrid.x;
   float start=open?0.:site.y<towerGrid.z?towerGrid.x:towerGrid.z;
   vec2 cell=vec2(dot(site.xz,across)/(open?3.:towerHotel?4.:2.5),(site.y-start)/(open?4.5:towerGrid.y));
   vec2 size=fwidth(cell);
   if(emissive.r>0.){
    float pane=fract(sin(dot(floor(cell)+towerGrid.w,vec2(13.7,27.9)))*377.3);
    // Office tenants take whole floors, so a row mostly switches together.
    float tenant=fract(sin(floor(cell.y)*17.3+towerGrid.w*91.)*431.7);
    float unit=towerHotel?pane:fract(tenant+.25*pane);
    float cutoff=open?1290.+towerGrid.w*90.:towerHotel?1320.+unit*205.:1140.+unit*243.;
    float late=1.-smoothstep(cutoff-14.,cutoff+14.,towerTime);
    float share=max(late,smoothstep(1800.,1880.,towerTime));
    // Panes smaller than a pixel would flicker, so settle on their average.
    // A wall seen at an angle loses its columns first and keeps its floors.
    vec2 f=fract(cell),clear=1.-smoothstep(vec2(.35),vec2(.9),size);
    float column=smoothstep(.02,.07,f.x)*(1.-smoothstep(.93,.98,f.x));
    float row=mix(.68,smoothstep(.12,.2,f.y)*(1.-smoothstep(.82,.9,f.y))*(open?.6+.6*f.y:.5+.8*f.y),clear.y);
    float power=mix(open?.55:.6,(open?.35+.5*pane:mix(.25,1.5,pane*pane))*column,clear.x)*row,lit;
    vec3 tone;
    if(open){
     lit=max(share,.1);tone=vec3(1.,.9,.74);
    }else if(towerHotel){
     lit=mix(max(.58*share,.09),max(share*step(.42,unit),.64*step(.86,unit)),clear.x);
     tone=mix(vec3(1.,.8,.56),vec3(1.,.97,.93),fract(pane*7.3));
    }else{
     lit=mix(max(.52*share,.04),max(share*step(.42,tenant)*mix(.88,step(.12,pane),clear.x),.8*mix(.05,step(.95,pane),clear.x)),clear.y);
     tone=mix(vec3(1.,.86,.66),vec3(.72,1.,1.35),step(.62,tenant));
    }
    lit*=power;
    if(abs(facing.y)>.7){lit=.22*share;tone=vec3(1.,.9,.74);}
    totalEmissiveRadiance*=tone*(.035+lit);
   }`)
 }
 return time
}
