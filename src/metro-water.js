import * as T from 'three'
import {width,depth,left,north} from './metro-grid.js'

export const cell=250,samples=40,step=cell/samples,pitch=samples+2,across=64
const cols=width/cell,rows=depth/cell
export function unpackWater(bytes){
 const offset=cols*rows*2
 const height=(bytes.length-offset)/(across*pitch)
 if(height<=0||height%pitch||height>4096)throw Error('서울 수면 자료 크기')
 return {lookup:bytes.subarray(0,offset),field:bytes.subarray(offset),height}
}

// Metres from the shoreline, positive on the water, as the shader's bank term.
// Reads the same bilinear samples so gameplay agrees with the painted river.
export function waterDepth(bytes){
 const {lookup,field}=unpackWater(bytes),row=across*pitch
 const sample=(i,j)=>Math.abs(field[j*row+i]-128)
 return (x,z)=>{
  const px=(x-left)/cell,pz=(z-north)/cell,tx=Math.floor(px),tz=Math.floor(pz)
  if(tx<0||tz<0||tx>=cols||tz>=rows)return -64*step/6
  const k=2*(tz*cols+tx)
  if(!lookup[k])return -64*step/6
  const u=(lookup[k]-1)*pitch+1+(px-tx)*samples-.5,v=(lookup[k+1]-1)*pitch+1+(pz-tz)*samples-.5
  const i=Math.floor(u),j=Math.floor(v),fu=u-i,fv=v-j
  const value=(sample(i,j)*(1-fu)+sample(i+1,j)*fu)*(1-fv)+(sample(i,j+1)*(1-fu)+sample(i+1,j+1)*fu)*fv
  return (value-64)*step/6
 }
}

// The overview terrain is also the fallback beneath LOD 1 blocks. Sampling
// it here lets replaceCells hand water and ground to the detailed tile together.
export function waterSurface(material){
 const enabled={value:false},lookup={value:null},field={value:null}
 const prior=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'-overview-water'
 material.onBeforeCompile=function(s,r){
  prior.call(this,s,r)
  Object.assign(s.uniforms,{waterEnabled:enabled,waterIndex:lookup,waterAtlas:field})
  s.fragmentShader=shader+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   if(waterEnabled){
    vec2 metres=vec2(vMapUv.x,1.-vMapUv.y)*vec2(${width}.,${depth}.);
    diffuseColor.rgb=overviewWater(metres,diffuseColor.rgb,sampledDiffuseColor.a);
   }`)
 }
 async function load(){
  try{
   const response=await fetch('metro-water.bin?v=1')
   if(!response.ok)throw Error(response.status)
   const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
   const data=unpackWater(new Uint8Array(await new Response(stream).arrayBuffer()))
   lookup.value=new T.DataTexture(data.lookup,cols,rows,T.RGFormat)
   const atlas=new T.DataTexture(data.field,across*pitch,data.height,T.RedFormat)
   atlas.minFilter=atlas.magFilter=T.LinearFilter
   atlas.needsUpdate=true
   lookup.value.needsUpdate=true
   field.value=atlas
  }catch(error){console.warn('기본 수면 지도 사용',error)}
 }
 return {load,show(ground){enabled.value=!!field.value&&ground}}
}

const shader=`
uniform bool waterEnabled;
uniform sampler2D waterIndex;
uniform sampler2D waterAtlas;
vec3 overviewWater(vec2 p,vec3 base,float mask){
 vec2 tile=p/${cell}.;
 vec2 slot=floor(texture2D(waterIndex,(floor(tile)+.5)/vec2(${cols}.,${rows}.)).rg*255.+.5)-1.;
 vec2 size=vec2(length(dFdx(p)),length(dFdy(p)));
 float pixel=min(max(size.x,size.y),1.6*min(size.x,size.y));
 if(slot.x<0.)return base;
 vec2 uv=(slot*${pitch}.+1.+fract(tile)*${samples}.)/vec2(textureSize(waterAtlas,0));
 float value=texture2D(waterAtlas,uv).r*255.-128.;
 float bank=(abs(value)-64.)*${step}/6.;
 bool lake=value<0.;
 float extra=lake?0.:min(39.,max(0.,pixel-6.)*.56);
 float edge=clamp(pixel*.61,2.5,23.);
 float cover=smoothstep(-edge,edge,bank+extra);
 float shoal=1.-smoothstep(0.,lake?32.:48.,bank);
 vec3 deep=lake?vec3(.021,.215,.25):vec3(.029,.175,.265);
 vec3 shallow=lake?vec3(.073,.365,.324):vec3(.052,.288,.339);
 vec3 water=mix(deep,shallow,shoal*.88);
 return mix(base,water,cover*clamp(2.*mask-1.,0.,1.));
}
`
