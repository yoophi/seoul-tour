import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import early from '../../public/history/ttukseom-1957.json' with {type:'json'}
import late from '../../public/history/ttukseom-1986.json' with {type:'json'}

// Preserve the two independent registrations. Only a common viewport translation.
export function comparison(){
 const path=ring=>'M'+ring.map(([x,z])=>[+(x-11670).toFixed(2),+(z-770).toFixed(2)]).join('L')+'Z'
 const link=d=>d.source.catalog.replaceAll('&','&amp;')
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 820" width="880" height="820" lang="ko">
<title>뚝섬 경마장 일대의 두 지도 · 1957년과 1986년</title>
<desc>북쪽이 위다. 1957년 도면에서 판독한 외곽은 주황 점선, 1986년 외곽은 청록 실선이다. 시대별 위치 차이의 원인은 미상이다.</desc>
<style>text{font-family:'Apple SD Gothic Neo','Noto Sans KR',sans-serif;fill:#193839;font-size:16px}</style>
<rect width="880" height="820" fill="#fffdf4"/>
<text x="44" y="54" style="font-size:30px;font-weight:700">뚝섬 경마장 일대　1957 · 1986</text>
<text x="44" y="90">두 지도의 외곽선을 각각 서울 투어 좌표로 옮긴 결과</text>
<path d="M44 117H836M44 707H836" stroke="#a8b5ab"/>
<path d="M44 156h48" stroke="#aa481f" stroke-width="4" stroke-dasharray="9 5"/>
<text x="106" y="162">1957년판 · 1956년 항공측량 수정</text>
<path d="M426 156h48" stroke="#116664" stroke-width="4"/>
<text x="488" y="162">1986년판 · 8월 촬영, 10월 조사</text>
<text x="804" y="222" text-anchor="middle">북</text><path d="M804 230l9 30-9-5-9 5Z" fill="#193839"/>
<path d="${path(late.track.outer)}" stroke="#116664" stroke-width="3" fill="#9cd3c3" fill-opacity=".32"/>
<path d="${path(early.outline)}" stroke="#aa481f" stroke-width="3" stroke-dasharray="9 5" fill="none"/>
<text x="446" y="449" text-anchor="middle" style="font-size:24px;font-weight:700">도형 중심 간 약 46 m</text>
<text x="446" y="480" text-anchor="middle">시설의 실제 이동 여부는 미상</text>
<path d="M48 656v7h100v-7M98 656v7" stroke="#193839" fill="none" stroke-width="2"/>
<text x="160" y="668">100 m</text>
<text x="44" y="740">서울역사박물관 소장 · 공공누리 제1유형 · 외곽 선별 전사와 좌표 변환</text>
<a href="${link(early)}"><text x="44" y="770" text-decoration="underline">1901공병기지측지부대, 서울특별시 지도 제6장 (1957)</text></a>
<a href="${link(late)}"><text x="44" y="796" text-decoration="underline">서울특별시, 한강 서울지구 지형도 제12도엽 (1986)</text></a>
</svg>\n`
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 writeFileSync(new URL('../../public/history/ttukseom-comparison.svg',import.meta.url),comparison())
}
