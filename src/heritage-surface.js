// Roof tile, coursed stone and painted eaves, drawn in the shader so they
// cost no triangles. `grain.z` picks one: 1 tile, 2 stone, 3 paint, 0 plain.
// `flood` lights a monument from the ground at night. No light is added.
export function heritageSurface(material,{night={value:0},flood,angle=0}={}){
 const a=angle*Math.PI/180
 material.onBeforeCompile=shader=>{
  shader.uniforms.heritageNight=night
  shader.uniforms.heritageFlood={value:flood||[0,1,1e5]}
  shader.uniforms.heritageTurn={value:[Math.cos(a),Math.sin(a)]}
  shader.vertexShader='attribute vec3 grain; varying vec3 site,vGrain;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   site=position;vGrain=grain;`)
  shader.fragmentShader='varying vec3 site,vGrain; uniform float heritageNight; uniform vec3 heritageFlood; uniform vec2 heritageTurn;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 facing=normalize(cross(dFdx(site),dFdy(site)));
   vec2 along=facing.zx*vec2(1.,-1.)/max(.001,length(facing.xz));
   vec2 wall=vec2(dot(site.xz,along),site.y);
   // Every pattern fades to its own average before it gets finer than a pixel.
   if(vGrain.z>2.5){
    float u=wall.x/.9,fade=1.-smoothstep(.2,.6,fwidth(u)),f=abs(fract(u)-.5);
    vec3 paint=mix(vec3(.05,.17,.13),vec3(.36,.07,.04),smoothstep(.31,.35,f));
    paint=mix(paint,vec3(.62,.42,.13),smoothstep(.24,.27,f)*(1.-smoothstep(.31,.34,f)));
    paint=mix(paint,vec3(.06,.13,.3),1.-smoothstep(.07,.1,f));
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.16,.15,.1),paint,fade),.7);
   }else if(vGrain.z>1.5){
    bool level=abs(facing.y)>.7;
    vec2 q=level?vec2(dot(site.xz,heritageTurn),dot(site.zx,heritageTurn*vec2(1.,-1.)))/vec2(1.7,1.2):wall/vec2(1.45,.72);
    q.x+=.5*mod(floor(q.y),2.);
    vec2 px=fwidth(vec2(level?q.x:wall.x/1.45,level?q.y:wall.y/.72)),f=abs(fract(q)-.5);
    float fade=1.-smoothstep(.15,.5,max(px.x,px.y));
    float joint=max(smoothstep(.465,.49,f.x),smoothstep(.45,.485,f.y));
    float tone=fract(sin(dot(floor(q),vec2(12.7,41.3)))*431.7);
    diffuseColor.rgb*=mix(.95,(.88+.2*tone)*(1.-.38*joint),fade);
   }else if(vGrain.z>.5){
    vec2 q=vGrain.xy/vec2(.62,.8),px=fwidth(q);
    float ridge=smoothstep(.1,.4,abs(fract(q.x)-.5)),lap=smoothstep(.0,.16,fract(q.y));
    diffuseColor.rgb*=mix(1.,mix(1.5,.66,ridge),1.-smoothstep(.25,.7,px.x))*mix(.96,mix(.8,1.,lap),1.-smoothstep(.2,.55,px.y));
   }`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   if(heritageFlood.x>0.){
    float rise=clamp(site.y/heritageFlood.x,0.,1.);
    float wash=facing.y<-.3?1.6:facing.y>.35?(vGrain.z>.5&&vGrain.z<1.5?.09:.12):mix(1.,.55,rise);
    wash*=mix(1.,.3,smoothstep(heritageFlood.y,heritageFlood.z,length(site.xz)));
    // Paper doors glow softly behind the light on the woodwork.
    totalEmissiveRadiance=totalEmissiveRadiance*.5+diffuseColor.rgb*vec3(1.,.76,.47)*wash*.36*heritageNight;
   }`)
 }
}
