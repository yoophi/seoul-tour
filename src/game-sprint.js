// Units are seconds of sprinting. Only movement speed changes, never camera
// timing, network cadence or the rate at which stamina recovers.
const capacity=6,recovery=4,delay=.8,multiplier=1.8

export function gameSprint(){
 const held=new Set()
 let left=capacity,wait=0,exhausted=false,running=false,release=false
 function hold(source,down){
  if(down)held.add(source)
  else held.delete(source)
  if(!held.size)release=false
  else if(exhausted)release=true
 }
 // move receives walking-time equivalent and reports actual displacement.
 function step(dt,move){
  const boost=held.size&&!release&&!exhausted?Math.min(left,dt):0
  const moved=move(dt+boost*(multiplier-1))
  running=boost>0&&moved
  if(running){
   left-=boost
   wait=delay
   if(left<1e-9){
    left=0
    exhausted=release=true
    running=false
   }
  }else if(left<capacity){
   const rest=Math.max(0,dt-wait)
   wait=Math.max(0,wait-dt)
   left=Math.min(capacity,left+rest*capacity/recovery)
   if(left>=capacity-1e-9){
    left=capacity
    exhausted=false
   }
  }
 }
 return {hold,step,
  get fraction(){return left/capacity},
  get state(){return exhausted?'exhausted':release?'release':running?'running':left<capacity?'recovering':'ready'}
 }
}
