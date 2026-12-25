import {clamp} from './metro-grid.js'

// Desktop bindings only. The camera and world-space destination are independent
// of pointer events so another input device can use the same actions.
export function desktopControls(canvas,{target,tap,look,zoom,cycle,reset,pause,stop,sprint}){
 let drag,nextHeld=false
 canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch')return
  if(e.button===2&&e.shiftKey){
   // Firefox can bypass contextmenu for Shift + secondary click.
   target(e.clientX,e.clientY,'insert')
   return
  }
  if(e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  const mode=e.shiftKey?'insert':nextHeld&&!e.altKey&&!e.ctrlKey&&!e.metaKey?'append':null
  drag={x:e.clientX,y:e.clientY,mode,tap:true}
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
   if(drag.mode)target(e.clientX,e.clientY,drag.mode)
   else tap?.(e.clientX,e.clientY)
  }
  drag=null
 })
 canvas.addEventListener('lostpointercapture',e=>{if(e.pointerType!=='touch')drag=null})
 canvas.addEventListener('contextmenu',e=>{
  e.preventDefault()
  if(e.pointerType!=='touch'&&!e.sourceCapabilities?.firesTouchEvents&&!e.shiftKey)target(e.clientX,e.clientY,'destination')
 })
 canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  zoom(Math.exp(clamp(e.deltaY,-200,200)*.002))
 },{passive:false})
 // A tap toggles pause on release. A hold must never toggle it, even when tired.
 let space
 const holdMs=200
 function releaseSpace(event){
  if(!space)return
  clearTimeout(space.timer)
  if(space.held)sprint(false)
  else if(event&&event.timeStamp-space.start<holdMs)pause()
  space=null
 }
 function resetInput(){nextHeld=false;drag=null;releaseSpace()}
 const keys={ArrowLeft:()=>look(-25,0),ArrowRight:()=>look(25,0),
  ArrowUp:()=>look(0,-22),ArrowDown:()=>look(0,22),
  KeyC:cycle,KeyR:reset,Escape:()=>{resetInput();stop()}}
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.isComposing)return
  if(e.code==='KeyN'&&!e.altKey&&!e.repeat)nextHeld=true
  if(e.code==='Space'){
   if(e.altKey||e.target.closest('button,a,input,textarea,select,[contenteditable]'))return
   e.preventDefault()
   if(!space&&!e.repeat){
    space={start:e.timeStamp}
    space.timer=setTimeout(()=>{space.held=true;sprint(true)},holdMs)
   }
   return
  }
  if(!keys[e.code])return
  e.preventDefault()
  if(!e.repeat||e.key.startsWith('Arrow'))keys[e.code]()
 })
 window.addEventListener('keyup',e=>{
  if(e.code==='KeyN')nextHeld=false
  if(e.code==='Space')releaseSpace(e)
 })
 window.addEventListener('blur',resetInput)
 canvas.ownerDocument?.addEventListener('visibilitychange',resetInput)
}
