import test from 'node:test'
import assert from 'node:assert/strict'
import {historyCategory,historyMatches} from '../src/history-search.js'
import {center,raceOrigin,plan} from '../research/history/model/data.js'
import {riverSites} from '../src/han-crossings.js'
import {at} from '../src/metro-grid.js'

test('1986년 검색은 시범 두 장면의 월드 원점과 뷰어로 연결된다',()=>{
 assert.deepEqual(plan.period,{aerial:'1986-08',field:'1986-10'})
 const rows=historyMatches('1986년 모형')
 assert.deepEqual(rows.map(q=>q.name),['옛 성수대교','뚝섬 경마장'])
 for(const [i,[origin,hash]] of [[center,'bridge'],[raceOrigin,'race']].entries()){
  const q=rows[i]
  assert.ok(Math.hypot(q.x-origin[0],q.z-origin[1])<.01)
  assert.equal(at(q.x,q.z).id,'x6z1')
  assert.equal(q.historyUrl,'./history/model.html#'+hash)
 }
 for(const query of ['1986','1986년','1986 모형','1986년 모델']){
  assert.ok(historyCategory(query))
  assert.deepEqual(historyMatches(query),rows)
 }
})

test('현 지명은 일반 검색을 유지하고 띄어쓰기와 연도 순서에 관계없이 과거 항목도 찾는다',()=>{
 const [bridge,race]=historyMatches('1986')
 const modern=riverSites.find(q=>q.id==='seongsu')
 assert.equal(modern.name,'성수대교')
 assert.notEqual(bridge.name,modern.name)
 assert.notDeepEqual([bridge.x,bridge.z],[modern.x,modern.z])
 for(const query of ['성수대교','옛성수 대교','1986년 성수대교','옛 성수대교 1986']){
  assert.ok(!historyCategory(query))
  assert.deepEqual(historyMatches(query),[bridge])
 }
 for(const query of ['뚝섬','경마장','뚝섬경마장','옛 뚝섬 경마장','뚝섬 1986년','1986년 · 뚝섬 경마장']){
  assert.ok(!historyCategory(query))
  assert.deepEqual(historyMatches(query),[race])
 }
})

test('비교선, 다른 연도, 미제작 후보와 현대 시설을 과거 모형으로 등록하지 않는다',()=>{
 for(const query of ['','  ','1957년 뚝섬','1979 성수대교','1988','1986년 잠실','서울숲 군마상','뚝섬역','성수대교 2025']){
  assert.ok(!historyCategory(query))
  assert.deepEqual(historyMatches(query),[])
 }
})
