import {clamp} from './metro-grid.js'

// Desktop bindings only. The camera and world-space destination are independent
// of pointer events so another input device can use the same actions.
export function desktopControls(canvas,{target,tap,look,zoom,cycle,reset,pause,stop}){
 let drag
 canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch')return
  if(e.button===2&&e.shiftKey){
   // Firefox can bypass contextmenu for Shift + secondary click.
   target(e.clientX,e.clientY,true)
   return
  }
  if(e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,append:e.shiftKey,tap:true}
 })
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||!drag||!canvas.hasPointerCapture(e.pointerId))return
  if(drag.tap&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return
  look(e.clientX-drag.x,e.clientY-drag.y)
  drag={x:e.clientX,y:e.clientY}
 })
 canvas.addEventListener('pointerup',e=>{
  if(e.pointerType==='touch')return
  if(e.button===0&&drag?.tap&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5){
   if(drag.append)target(e.clientX,e.clientY,true)
   else tap?.(e.clientX,e.clientY)
  }
  drag=null
 })
 canvas.addEventListener('lostpointercapture',e=>{if(e.pointerType!=='touch')drag=null})
 canvas.addEventListener('contextmenu',e=>{
  e.preventDefault()
  if(e.pointerType!=='touch'&&!e.sourceCapabilities?.firesTouchEvents&&!e.shiftKey)target(e.clientX,e.clientY)
 })
 canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  zoom(Math.exp(clamp(e.deltaY,-200,200)*.002))
 },{passive:false})
 const keys={ArrowLeft:()=>look(-25,0),ArrowRight:()=>look(25,0),
  ArrowUp:()=>look(0,-22),ArrowDown:()=>look(0,22),
  KeyC:cycle,KeyR:reset,Space:pause,Escape:stop}
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.isComposing||!keys[e.code])return
  if(e.code==='Space'&&e.target.closest('button,a'))return
  e.preventDefault()
  if(!e.repeat||e.key.startsWith('Arrow'))keys[e.code]()
 })
}
