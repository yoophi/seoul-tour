import * as T from 'three'

// Spread bright lamps over the finished frame. The scene is still drawn straight
// to the transparent canvas, so its antialiasing and the CSS night sky are kept.
// Halve and re-double the image (dual filter) for a wide halo at a low cost.
const vertexShader='varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}'
const pass=(body,options={})=>new T.ShaderMaterial({
 vertexShader,fragmentShader:'varying vec2 p;uniform sampler2D map;uniform vec2 texel;uniform float gain;'+body,
 uniforms:{map:{value:null},texel:{value:new T.Vector2()},gain:{value:1}},
 depthTest:false,depthWrite:false,toneMapped:false,...options})
const add={transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor}
// Dividing by the peak stops a single hot pixel from flickering as the camera moves.
const bright=pass(`
 vec3 lamp(vec2 q){
  vec3 c=pow(texture2D(map,q).rgb,vec3(2.2));
  float peak=max(c.r,max(c.g,c.b));
  return c*smoothstep(.16,.384,peak)/(1.+peak);
 }
 void main(){
  vec2 h=texel*.5;
  gl_FragColor=vec4((lamp(p+h)+lamp(p-h)+lamp(p+vec2(h.x,-h.y))+lamp(p+vec2(-h.x,h.y)))*.25,1.);
 }`)
const shrink=pass(`void main(){
 vec2 h=texel*.5;
 gl_FragColor=(texture2D(map,p)*4.+texture2D(map,p+h)+texture2D(map,p-h)
  +texture2D(map,p+vec2(h.x,-h.y))+texture2D(map,p+vec2(-h.x,h.y)))/8.;
}`)
const widen=pass(`void main(){
 vec2 h=texel*.5,x=vec2(texel.x,0.),y=vec2(0.,texel.y);
 vec4 sum=texture2D(map,p+x)+texture2D(map,p-x)+texture2D(map,p+y)+texture2D(map,p-y);
 sum+=2.*(texture2D(map,p+h)+texture2D(map,p-h)+texture2D(map,p+vec2(h.x,-h.y))+texture2D(map,p+vec2(-h.x,h.y)));
 gl_FragColor=sum/12.*gain;
}`,{...add,blendDst:T.OneFactor})
// Screen blend. Leave the canvas alpha alone.
const overlay=pass(`void main(){
 gl_FragColor=vec4(pow(1.-exp(-texture2D(map,p).rgb*gain),vec3(1./2.2)),0.);
}`,{...add,blendDst:T.OneMinusSrcColorFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})

const camera=new T.OrthographicCamera(-1,1,1,-1,0,1),scene=new T.Scene()
const quad=new T.Mesh(new T.PlaneGeometry(2,2),bright),size=new T.Vector2()
quad.frustumCulled=false;scene.add(quad)
let frame,levels=[]
export function nightGlow(renderer,strength){
 renderer.getDrawingBufferSize(size)
 const {x,y}=size
 if(frame?.image.width!==x||frame.image.height!==y){
  frame?.dispose();for(const t of levels)t.dispose()
  frame=new T.FramebufferTexture(x,y)
  frame.minFilter=frame.magFilter=T.LinearFilter
  levels=[1,2,3,4,5,6].map(n=>new T.WebGLRenderTarget(Math.max(1,x>>n),Math.max(1,y>>n),{type:T.HalfFloatType,depthBuffer:false}))
 }
 renderer.copyFramebufferToTexture(frame)
 const clear=renderer.autoClear
 function draw(material,from,to,gain=1){
  const {width,height}=from.image
  quad.material=material
  material.uniforms.map.value=from
  material.uniforms.texel.value.set(1/width,1/height)
  material.uniforms.gain.value=gain
  renderer.setRenderTarget(to);renderer.render(scene,camera)
 }
 try{
  renderer.autoClear=false
  draw(bright,frame,levels[0])
  for(let i=1;i<6;i++)draw(shrink,levels[i-1].texture,levels[i])
  for(let i=5;i>0;i--)draw(widen,levels[i].texture,levels[i-1],.7+.05*i)
  draw(overlay,levels[0].texture,null,strength)
 }finally{
  renderer.setRenderTarget(null);renderer.autoClear=clear
 }
}
