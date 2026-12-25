import survey from './signature-buildings.json' with {type:'json'}

const details={
 'seoul-library':{
  name:'서울도서관',address:'중구 세종대로 110',alias:'옛 서울시청 구청사 서울시청 본관 하늘뜰 Seoul Metropolitan Library',
  feature:'자료실 등 지상 4개 층 · 5층 옥상정원 · 시계탑 포함 약 26 m 추정',source:'estimate',palette:'cream'
 },
 'post-tower':{
  name:'서울중앙우체국',address:'중구 소공로 70',alias:'포스트타워 서울포스트타워 우표박물관 Post Tower Seoul Central Post Office',
  feature:'지상 21층 · 설계 최고 높이 89.82 m · M자 쌍탑',source:'reference',palette:'steel'
 }
}
export const signatureSites=survey.map(s=>{
 const info=details[s.id]
 return {...s,...info,signature:true,alias:info.alias+' '+info.address,layer:'business',width:100}
})
