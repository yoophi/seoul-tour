import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {regions} from '../../src/regions.js'
import {historyLayer} from '../../src/history-layer.js'
import data from '../../public/history/ttukseom-1986.json' with {type:'json'}

export function preview(){
 const features=historyLayer(data)
 const count=k=>features.filter(f=>f.kind===k).length
 const shapes=features.map(f=>{
  const q=regions.find(r=>r.id===f.region)
  const rings=f.rings.map(r=>r.map(([a,b])=>[+(a+q.x-11700).toFixed(2),+(b+q.z-770).toFixed(2)]))
  const [x,y]=rings[0][0]
  if(f.kind==='spot'){
   const left=x>670||x<110
   return `<g transform="translate(${x} ${y})"><path d="M-4 -4L4 4M-4 4L4 -4" stroke="#ac4222" stroke-width="2"/>
<text x="${left?-8:8}" y="5" text-anchor="${left?'end':'start'}" class="height">${f.m.toFixed(1)}</text></g>`
  }
  if(f.kind==='marker')return `<circle cx="${x}" cy="${y}" r="3.2" class="dot"/>`
  return `<path class="${f.kind}" fill-rule="evenodd" d="${rings.map(r=>'M'+r.join('L')+'Z').join('')}"/>`
 }).join('\n')
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 830" width="880" height="830" lang="ko">
<title>1986년 뚝섬 경마장 · 서울 투어 평면 자료</title>
<desc>한강 서울지구 지형도 12번 도엽에서 선별한 윤곽과 표고점. 북쪽이 위이며 모든 위치는 추정이다.</desc>
<style>
text{font-family:'Apple SD Gothic Neo','Noto Sans KR',sans-serif;fill:#193839;font-size:15px}
.track{stroke:#116664;fill:#9cd3c3;stroke-width:1.5}.symbol{fill:#264847}
.dot{fill:#fffdf4;stroke:#264847;stroke-width:1.5}
.height{fill:#ac4222;font-weight:700;paint-order:stroke;stroke:#fffdf4;stroke-width:3px}
</style>
<rect width="880" height="830" fill="#fffdf4"/>
<text x="42" y="48" style="font-size:29px;font-weight:700">1986년 뚝섬 경마장</text>
<text x="42" y="77">8월 항공촬영 · 10월 현지조사</text>
<text x="838" y="47" text-anchor="end" style="font-weight:700">서울 투어　/　위치 추정</text>
<text x="838" y="77" text-anchor="end">현대 건물 중심 ${data.check.count}곳과의 차이　RMS ${data.check.rmseM.toFixed(2)} m</text>
<path d="M42 96H838M42 714H838" stroke="#a8b5ab"/>
<g transform="translate(797 160)"><text x="0" y="-22" text-anchor="middle">북</text><path d="M0 -14L9 15L0 9L-9 15Z" fill="#193839"/></g>
${shapes}
<text x="430" y="430" text-anchor="middle" style="font-size:21px;font-weight:700">경마장</text>
<g transform="translate(56 673)"><path d="M0 -6V0H100V-6M50 0V-6" stroke="#193839" stroke-width="2" fill="none"/><text x="108" y="4">100 m</text></g>
<rect x="42" y="735" width="16" height="11" class="track"/><text x="67" y="746">주로 추정</text>
<rect x="171" y="735" width="16" height="11" class="symbol"/><text x="196" y="746">건물 기호 ${count('symbol')}개</text>
<circle cx="342" cy="740" r="3.2" class="dot"/><text x="354" y="746">작은 기호 ${count('marker')}개</text>
<text x="498" y="746" style="fill:#ac4222">×　표고 ${count('spot')}점 (m) · 인천만 평균해면 기준</text>
<text x="42" y="777">선별 전사 · 단순화 · 좌표 변환　/　빈 곳의 토지 이용과 건물 높이는 미상</text>
<a href="${data.source.catalog.replaceAll('&','&amp;')}"><text x="42" y="804" style="font-size:14px;text-decoration:underline">서울특별시, 한강 서울지구 지형도 제12도엽 (1986) · 서울역사박물관 소장 055810 · 공공누리 제1유형</text></a>
</svg>\n`
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
 writeFileSync(new URL('../../public/history/ttukseom-1986.svg',import.meta.url),preview())
}
