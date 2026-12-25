import * as T from 'three'

const radians=Math.PI/180
export function trajectory(origin,facing,{angle,yaw,speed}){
 const direction=facing+yaw*radians,up=angle*radians
 const v=new T.Vector3(Math.cos(direction)*Math.cos(up),Math.sin(up),Math.sin(direction)*Math.cos(up)).multiplyScalar(speed)
 return t=>{
  const p=origin.clone().addScaledVector(v,t)
  p.y-=4.905*t*t
  return p
 }
}

// Intersect short chords with the currently visible facades, including
// fragments still in place. The displayed arc and released shot use one trace.
function trace(stream,blocks,floor,at){
 const ray=new T.Raycaster(),points=[at(0)]
 const finish=(p,t,id)=>({points:[...points,p],t,id,point:p,at})
 const step=.2
 for(let i=1;i<=80;i++){
  const a=points.at(-1),b=at(i*step)
  ray.set(a,b.clone().sub(a).normalize())
  ray.far=a.distanceTo(b)
  const hit=stream.pickBuilding(ray)
  let point=hit?.point,id=hit?.q?.id==='c'?hit.i:undefined
  for(const [row,block] of blocks){
   if(Math.min(a.y,b.y)>block.top+2)continue
   const piece=ray.intersectObject(block.mesh,false).find(h=>block.chunks[h.batchId]?.body.state==='stand')
   if(piece&&(!point||piece.distance<a.distanceTo(point))){point=piece.point;id=row}
  }
  if(point)return finish(point,(i-1+a.distanceTo(point)/ray.far)*step,id)
  if(b.y<=floor(b.x,b.z)){
   let lo=0,hi=1
   for(let j=0;j<10;j++){
    const t=(lo+hi)/2,p=a.clone().lerp(b,t)
    if(p.y<=floor(p.x,p.z))hi=t
    else lo=t
   }
   return finish(a.clone().lerp(b,hi),(i-1+hi)*step)
  }
  points.push(b)
 }
 return finish(points.at(-1),80*step)
}

export function throwing({scene,stream,avatar,debris,world,ui}){
 const arm=avatar.body.children[0].children.find(o=>o.geometry.name.endsWith('/arm-right'))
 const joint=new T.Matrix4().makeTranslation(0,-1.8,.1)
 const rock=new T.Mesh(new T.DodecahedronGeometry(8),new T.MeshStandardMaterial({color:0x645a50,flatShading:true}))
 const line=new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({color:0xffcf53,dashSize:5,gapSize:3,transparent:true,depthTest:false}))
 const mark=new T.Mesh(new T.RingGeometry(7,9,48),new T.MeshBasicMaterial({color:0xffb321,side:T.DoubleSide,transparent:true,depthTest:false}))
 line.renderOrder=mark.renderOrder=30
 mark.rotation.x=-Math.PI/2
 rock.visible=line.visible=mark.visible=false
 scene.add(rock,line,mark)
 let shot,time,key,preview
 const release=new T.Vector3(-.6,1.8,.88)
 function frame(dt,floor,facing,moving){
  const origin=arm.parent.localToWorld(release.clone())
  const settings=ui.settings()
  const cells=stream.units().filter(u=>u.building).map(u=>u.building.id)
  const value=[...cells,...origin.toArray(),facing,settings.angle,settings.speed,settings.yaw,debris.blocks.size].join(',')
  if(!shot&&!moving&&key!==value){
   key=value
   for(const u of stream.units())u.building?.updateWorldMatrix(true,false)
   preview=trace(stream,debris.blocks,floor,trajectory(origin,facing,settings))
   line.geometry.dispose()
   line.geometry=new T.BufferGeometry().setFromPoints(preview.points)
   line.computeLineDistances()
   mark.position.copy(preview.point)
   const row=world.all[preview.id]
   ui.aim(row)
  }
  ui.fire.disabled=!!shot||moving||!preview
  const label=shot?'투척 중…':moving?'정지 후 투척 가능':'돌 던지기'
  if(ui.fire.textContent!==label)ui.fire.textContent=label
  line.visible=mark.visible=!ui.fire.disabled
  if(!shot)return false
  time+=dt
  if(time<.35){
   const angle=time<0?-Math.PI/2-2*time:-Math.PI/2*(1-time/.35)
   arm.matrix.makeRotationX(angle).setPosition(0,1.8,-.1).multiply(joint)
   arm.matrixWorldNeedsUpdate=true
  }
  rock.rotation.x+=dt*5
  rock.position.copy(time<0?arm.localToWorld(new T.Vector3(-.6,.82,-.1)):shot.at(time))
  if(time>=shot.t){
   const row=world.all[shot.id]
   if(row)debris.hit(row,shot.point,'throw')
   else ui.message('지면 또는 분할 대상 밖에 착지')
   rock.visible=false
   key=shot=null
  }
  return true
 }
 function fire(){
  if(!preview||shot)return
  shot=preview
  ui.fire.disabled=true
  rock.visible=true
  time=-.46
  ui.message('돌을 던지는 중…')
 }
 return {frame,fire}
}
