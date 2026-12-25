// Radial dead zone prevents a tap or a tiny thumb movement from starting a walk.
export function stickVector(dx,dy,limit){
 const distance=Math.hypot(dx,dy)
 const speed=Math.max(0,Math.min(1,(distance/limit-.12)/.88))
 const scale=speed/(distance||1)
 return {x:dx*scale,y:dy*scale}
}

// Replacement is one-shot. Waypoint insertion allows consecutive taps.
export function touchSelection(target,changed){
 let mode='camera'
 function set(next){
  if(next===mode)return
  mode=next
  changed(mode)
 }
 return {
  get mode(){return mode},
  toggle(next){set(mode===next?'camera':next)},
  reset(){set('camera')},
  tap(x,y){
   if(mode==='camera')return
   if(target(x,y,mode)&&mode==='destination')set('camera')
  }
 }
}

export function touchControls(canvas,pad,{steer,look,zoom,tap,sprintButton,sprint}){
 const knob=pad.querySelector('.knob'),touches=new Map()
 let stick,runner
 function releaseSprint(){
  if(runner===undefined)return
  runner=undefined
  sprintButton.setAttribute('aria-pressed','false')
  sprint(false)
 }
 sprintButton.addEventListener('pointerdown',e=>{
  if(runner!==undefined||e.button!==0)return
  e.preventDefault()
  runner=e.pointerId
  sprintButton.setPointerCapture(runner)
  sprintButton.setAttribute('aria-pressed','true')
  sprint(true)
 })
 sprintButton.oncontextmenu=e=>e.preventDefault()
 function release(){
  if(!stick)return
  stick=null
  pad.classList.remove('held')
  knob.style.transform=''
  steer(null)
 }
 pad.addEventListener('pointerdown',e=>{
  if(stick||e.button!==0)return
  e.preventDefault()
  for(const p of touches.values())p.tap=false
  pad.setPointerCapture(e.pointerId)
  stick={id:e.pointerId,x:e.clientX,y:e.clientY,limit:(pad.clientWidth-knob.offsetWidth)/2}
  pad.classList.add('held')
 })
 pad.addEventListener('pointermove',e=>{
  if(stick?.id!==e.pointerId)return
  const dx=e.clientX-stick.x,dy=e.clientY-stick.y
  const ratio=stick.limit/Math.max(stick.limit,Math.hypot(dx,dy))
  knob.style.transform='translate('+dx*ratio+'px,'+dy*ratio+'px)'
  const vector=stickVector(dx,dy,stick.limit)
  steer(vector.x||vector.y?vector:null)
 })
 for(const event of ['pointerup','pointercancel','lostpointercapture']){
  pad.addEventListener(event,e=>{if(stick?.id===e.pointerId)release()})
  sprintButton.addEventListener(event,e=>{if(runner===e.pointerId)releaseSprint()})
 }
 pad.oncontextmenu=e=>e.preventDefault()
 const gap=()=>{
  const [a,b]=touches.values()
  return Math.max(2,Math.hypot(a.x-b.x,a.y-b.y))
 }
 canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch')return
  canvas.setPointerCapture(e.pointerId)
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY,tap:!stick})
  if(touches.size>1)for(const p of touches.values())p.tap=false
 })
 canvas.addEventListener('pointermove',e=>{
  const p=touches.get(e.pointerId)
  if(!p)return
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  if(p.tap&&Math.hypot(dx,dy)<7)return
  const before=touches.size===2?gap():0
  p.tap=false;p.x=e.clientX;p.y=e.clientY
  if(before)zoom(before/gap())
  else if(touches.size===1)look(dx,dy)
 })
 canvas.addEventListener('pointerup',e=>{
  const p=touches.get(e.pointerId)
  touches.delete(e.pointerId)
  if(p?.tap&&!stick&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<7)tap(e.clientX,e.clientY)
 })
 for(const event of ['lostpointercapture','pointercancel']){
  canvas.addEventListener(event,e=>touches.delete(e.pointerId))
 }
 function cancel(){touches.clear();release();releaseSprint()}
 window.addEventListener('blur',cancel)
 window.addEventListener('resize',cancel)
 document.addEventListener('visibilitychange',cancel)
 return cancel
}
