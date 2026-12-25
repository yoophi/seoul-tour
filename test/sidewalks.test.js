import test from 'node:test'
import assert from 'node:assert/strict'
import {Raycaster,Vector3,DoubleSide,Mesh,MeshBasicMaterial} from 'three'
import {sidewalkGeometry,sidewalkOpacity,sidewalkWidth} from '../src/sidewalks.js'
import {pavementHeight} from '../src/metro-markings.js'
import widths from '../src/sidewalk-widths.json' with {type:'json'}

const road=[[[10,100],[490,100]],12,'월드컵로',false,'primary']
const cell={x:0,z:0,roads:[road],terrain:[[0,0],[0,0]]}
function surface(d){
 const geometry=sidewalkGeometry(d)
 const mesh=new Mesh(geometry,new MeshBasicMaterial({side:DoubleSide}))
 return (x,z)=>new Raycaster(new Vector3(x,100,z),new Vector3(0,-1,0)).intersectObject(mesh)[0]
}

test('도로별 통계와 모형 폭을 구분하고 미확인 도로·고가·분리차도 안쪽은 건너뛴다',()=>{
 assert.deepEqual(widths['월드컵로'],[256,3.4,145,8,23])
 assert.deepEqual(widths['한글비석로'],[217,3,42,118,11])
 assert.equal(sidewalkWidth(road,1),3)
 assert.equal(sidewalkWidth([road[0],6,'월드컵로',false,'secondary'],1),1.92)
 for(const [i,value] of [[2,'미확인'],[4,'trunk'],[4,'service'],[8,1],[8,-1]]){
  const row=[...road]
  row[i]=value
  assert.equal(sidewalkGeometry({...cell,roads:[row]}),undefined)
 }
 const divided=[...road]
 divided[3]=true
 divided[7]=[3,3,null,null,'divided']
 const hit=surface({...cell,roads:[divided]})
 assert.ok(hit(100,108))
 assert.ok(!hit(100,92))
})

test('차도 폭을 비워 두고 진입로와 겹치는 쪽 보도만 끊는다',()=>{
 const spur=[[[150,106],[150,140]],4,'',true,'service']
 const hit=surface({...cell,roads:[road,spur]})
 for(const z of [94.1,100,105.9])assert.ok(!hit(140,z))
 for(const z of [91.1,93.9,106.1,108.9])assert.ok(hit(140,z))
 assert.ok(!hit(150,108))
 assert.ok(hit(150,92))
 assert.ok(hit(153,108))
})

test('횡단보도 앞은 경계석을 낮추고 점형 패턴을 쓰며 차도를 덮지 않는다',()=>{
 const hit=surface({...cell,crossings:[[200,100,1,0,12,0,4]]})
 assert.ok(!hit(200,105))
 assert.ok(hit(200,106.1).point.y<.06)
 assert.ok(hit(200,106.1).uv.x>3/8)
 assert.ok(hit(204,106.1).uv.x<2/8)
 assert.ok(hit(204,106.1).point.y>.10)
})

test('경사면 삼각형에 밀착하고 두 청크 경계에서 줄눈과 높이가 이어진다',()=>{
 const roads=[[[[440,100],[560,100]],12,'월드컵로',false,'primary']]
 const seam=[]
 for(const x of [0,500]){
  const d={...cell,x,roads,terrain:x?[[5,7],[40,60]]:[[0,5],[10,40]]}
  const g=sidewalkGeometry(d)
  const {position:p,uv}=g.attributes
  const edge=new Set()
  for(let i=0;i<p.count;i++){
   const u=p.getX(i),v=p.getZ(i),h=p.getY(i)-pavementHeight(d,u,v)
   assert.ok(u>=x&&u<=x+500&&v>=0&&v<=500)
   assert.ok(Math.abs(h)<.001||Math.abs(h-.11)<.001)
   if(u===500&&h>.10)edge.add([v,uv.getX(i),uv.getY(i)].join())
  }
  seam.push(edge)
  const hit=surface(d)(x?540:460,107)
  assert.ok(Math.abs(hit.point.y-pavementHeight(d,x?540:460,107)-.11)<.001)
 }
 assert.ok(seam[0].size>=4)
 assert.deepEqual(seam[0],seam[1])
})

test('높은 줌에서만 보이며 축소하면 연속적으로 사라진다',()=>{
 assert.equal(sidewalkOpacity(.08),1)
 assert.ok(sidewalkOpacity(.15)>sidewalkOpacity(.18))
 assert.equal(sidewalkOpacity(.22),0)
})

test('도로명별 점자 기록이 없으면 황색 띠를 생략하고 화강판석이 과반일 때만 큰 판을 쓴다',()=>{
 const sample=name=>surface({...cell,roads:[[[[10,100],[490,100]],12,name,false,'primary']],
  crossings:[[200,100,1,0,12,0,4]]})
 const plain=sample('감일남로')
 assert.ok(plain(200,106.5).uv.x<1/8)
 assert.ok(plain(210,107.5).uv.x<1/8)
 assert.ok(sample('세종대로')(210,107.5).uv.x>4/8)
 assert.ok(sample('월드컵로')(210,107.5).uv.x<2/8)
})
