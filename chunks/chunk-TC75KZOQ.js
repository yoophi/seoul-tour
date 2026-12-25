import{F as k,e as F,g as M,h as A,na as E,pa as S,ra as y,sa as z}from"./chunk-23GLI46T.js";var i=250,d=40,x=i/d,n=d+2,D=64,h=y/i,g=z/i;function U(t){let a=h*g*2,r=(t.length-a)/(D*n);if(r<=0||r%n||r>4096)throw Error("\uC11C\uC6B8 \uC218\uBA74 \uC790\uB8CC \uD06C\uAE30");return{lookup:t.subarray(0,a),field:t.subarray(a),height:r}}function K(t){let{lookup:a,field:r}=U(t),u=D*n,s=(f,p)=>Math.abs(r[p*u+f]-128);return(f,p)=>{let e=(f-E)/i,c=(p-S)/i,l=Math.floor(e),o=Math.floor(c);if(l<0||o<0||l>=h||o>=g)return-64*x/6;let b=2*(o*h+l);if(!a[b])return-64*x/6;let T=(a[b]-1)*n+1+(e-l)*d-.5,$=(a[b+1]-1)*n+1+(c-o)*d-.5,v=Math.floor(T),m=Math.floor($),w=T-v,C=$-m;return((s(v,m)*(1-w)+s(v+1,m)*w)*(1-C)+(s(v,m+1)*(1-w)+s(v+1,m+1)*w)*C-64)*x/6}}function P(t){let a={value:!1},r={value:null},u={value:null},s=t.onBeforeCompile,f=t.customProgramCacheKey();t.customProgramCacheKey=()=>f+"-overview-water",t.onBeforeCompile=function(e,c){s.call(this,e,c),Object.assign(e.uniforms,{waterEnabled:a,waterIndex:r,waterAtlas:u}),e.fragmentShader=B+e.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
   if(waterEnabled){
    vec2 metres=vec2(vMapUv.x,1.-vMapUv.y)*vec2(${y}.,${z}.);
    diffuseColor.rgb=overviewWater(metres,diffuseColor.rgb,sampledDiffuseColor.a);
   }`)};async function p(){try{let e=await fetch("metro-water.bin?v=1");if(!e.ok)throw Error(e.status);let c=e.body.pipeThrough(new DecompressionStream("gzip")),l=U(new Uint8Array(await new Response(c).arrayBuffer()));r.value=new k(l.lookup,h,g,A);let o=new k(l.field,D*n,l.height,M);o.minFilter=o.magFilter=F,o.needsUpdate=!0,r.value.needsUpdate=!0,u.value=o}catch(e){console.warn("\uAE30\uBCF8 \uC218\uBA74 \uC9C0\uB3C4 \uC0AC\uC6A9",e)}}return{load:p,show(e){a.value=!!u.value&&e}}}var B=`
uniform bool waterEnabled;
uniform sampler2D waterIndex;
uniform sampler2D waterAtlas;
vec3 overviewWater(vec2 p,vec3 base,float mask){
 vec2 tile=p/${i}.;
 vec2 slot=floor(texture2D(waterIndex,(floor(tile)+.5)/vec2(${h}.,${g}.)).rg*255.+.5)-1.;
 vec2 size=vec2(length(dFdx(p)),length(dFdy(p)));
 float pixel=min(max(size.x,size.y),1.6*min(size.x,size.y));
 if(slot.x<0.)return base;
 vec2 uv=(slot*${n}.+1.+fract(tile)*${d}.)/vec2(textureSize(waterAtlas,0));
 float value=texture2D(waterAtlas,uv).r*255.-128.;
 float bank=(abs(value)-64.)*${x}/6.;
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
`;export{K as a,P as b};
