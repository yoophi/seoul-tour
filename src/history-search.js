// World x/z (metres) from the two 1986 scene origins in research/history/model/data.js.
// Keep survey records and the comparison year out of the map bundle.
const scenes=[
 {name:'옛 성수대교',x:11622.57,z:1988.42,detail:'수상 4경간 추정',historyUrl:'./history/model.html#bridge'},
 {name:'뚝섬 경마장',x:12145,z:1204,detail:'표고점 6개 보간',historyUrl:'./history/model.html#race'}
]
const normalize=s=>s.normalize('NFC').replace(/[\s·]/g,'')

export const historyCategory=query=>/^1986년?(모형|모델)?$/.test(normalize(query))

export function historyMatches(query){
 const term=normalize(query)
 if(!term)return []
 const name=term.replace(/1986년?|역사|과거|모형|모델/g,'').replace(/^옛/,'')
 return scenes.filter(q=>normalize(q.name).includes(name))
}

export function historyLink(q,label){
 const a=document.createElement('a')
 a.href=q.historyUrl
 a.target='_blank'
 a.rel='noopener'
 a.textContent=label+' ↗'
 a.setAttribute('aria-label','1986년 '+q.name+' 모형 열기 (새 탭)')
 return a
}
