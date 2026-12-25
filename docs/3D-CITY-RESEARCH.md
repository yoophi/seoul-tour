# 서울 3D 미니어처와 국내외 공개 도시 프로젝트 비교

2026-12-26 KST · 조사와 후속 검증 계획 · 서울 투어 기준 [462054a6](https://github.com/yoophi/seoul-tour/tree/462054a6bc760c25dca6366e7015e7320c399559)

**서울 전역을 작게 내려다보는 경험은 서울 3D Atlas, 지상에서 아는 길을 찾아가는 경험은 Kudowa-Zdrój, 두 시점 사이의 전환은 Warsaw in voxels가 가장 직접적인 비교 대상이다.** 우선 여의도에서 서울달로 본 건물을 산책 중 다시 찾을 수 있는지 확인하자. 서울 투어에는 이미 전망대·거리·수면 시점과 이동 기능이 있어, 장소의 인지와 이동 연속성을 먼저 검토할 수 있다.

| 찾는 답 | 먼저 볼 공개 자료 | 서울 투어에서 확인할 것 |
|---|---|---|
| 같은 서울도 어디까지 사실인가 | [Atlas의 지도 안내](https://seoul-3d-atlas.synabreu.chatgpt.site/), [Slop의 도로 설정](https://github.com/edumgt/Slop-Seoul/blob/main/js/city-config.js) | 높이 강조, 위치, 간판의 근거를 구분할 수 있는가 |
| 낯익은 장소를 어떻게 복원하는가 | [Kudowa의 장소별 근거](https://kudowa-zdroj.kotrys.dev/sources?lang=en), [Warsaw의 자료 대조](https://github.com/stared/warsaw-vibe-voxel) | 측량·사진·추정이 한 건물에 섞일 때 무엇을 알릴 것인가 |
| 다리가 정말 이어졌는가 | [KO-OP의 한강 진입로 검사](https://github.com/yj-yu/koreaworld-rpg/blob/main/tests/han-road-approaches.mjs), [Drive Seoul의 주행면 설계](https://woojinkim.org/projects/drive-seoul/) | 화면상 교차, 실제 연결, 높이 차가 일치하는가 |
| 무엇을 공개할 수 있는가 | [서울 미니어처 릴리스](https://github.com/midagedev/seoul-miniature/releases), [PLATEAU 배포 규격](https://docs.plateauview.mlit.go.jp/) | 코드·변환 자료·화면·원본의 출처와 배포 조건이 따로 기록되는가 |

## 판정 방법

- **확인**은 로컬 코드나 문서, 공개 웹 응답, GitHub 공개 파일에서 직접 읽은 내용이다. 면적·성능·기능에 관한 제작자 설명은 그 사람이 그렇게 설명했다는 뜻이다. 독립 측정치는 없다. **해석·제안**은 아래 비교에서 도출한 판단이다. **미확인**은 근거 부족 또는 이 환경에서 접근하지 못한 경우다.
- **데모**는 제목·로딩 문구, 메뉴·조작 안내, 장면 실행을 나눠 봤다. 공개 웹 도구의 HTML은 수집 시차가 있을 수 있고 숨겨진 조작부도 포함한다. 기존 Chrome 세션을 사용하지 않았으며 어느 외부 데모도 그래픽 프레임·입력·완주·로그인을 시험하지 않았다. 접근 실패를 폐쇄나 로그인 필수로 해석하지 않는다.
- **소스**는 저장소 또는 특정 파일의 열람 범위다. 설치·빌드·대용량 자료 다운로드·운영판 대조는 하지 않았다. 라이선스는 각 출처에 쓰인 표기이며 모든 자산의 이용 허락을 뜻하지 않는다. 공개 웹에서 읽히지 않는 GitHub 파일은 GitHub 연결 도구로 공개 여부와 본문을 대조했다.
- **국내외**는 주로 재현한 지역 기준이다. 제작자 국적과 거주지는 추정하지 않았다. 본인의 개인 프로젝트 표기, 개발 참여 진술, 기업·기관 명의, 정부 사업 주체, 미확인을 구분했다. 계정 유형이나 커밋 수만으로 단독 제작을 판정하지 않았다. 서울 전역의 미니어처 외에 실제 장소·보행·교통·근거 공개 중 일부가 특히 가까운 사례를 포함했다.

## 비교 기준이 된 서울 투어

외부 검색에 앞서 원본 작업 폴더의 README와 코드 및 문서를 읽고 커밋 기준본과 구분했다. [전체 지도](https://yoophi.github.io/seoul-tour/)와 [구 선택](https://yoophi.github.io/seoul-tour/seoul.html)은 README가 안내하는 경로다. 전체 지도는 공개 웹 도구로 읽히지 않았다. 로컬 기능과 공개 배포판의 일치는 검증하지 않았다.

| 축 | 기준 커밋에서 확인한 기능과 한계 |
|---|---|
| 지리 범위 | [범위 집계](../COVERAGE.md)와 [자료 출처](SEOUL-DATA-SOURCES.md)상 서울 25개 구 및 인접 지역을 포함한 2 km 정사각형 304칸이다. 38 × 32 km, 즉 1,216 km²는 타일 사각형의 계산 면적이다. 서울 행정면적이나 보행 가능 면적과 다르다. 건물 716,468 **조각**은 경계 중복을 포함한다. |
| 화면과 성능 | [Three.js](../package.json)의 [정사영 전경](../src/metro.js)과 구별 디오라마에서 회전·이동·확대한다. [LOD 0·1·1.5·2·3](../src/metro-grid.js)은 화면 해상도에 따른 표시 단계다. [로더](../src/metro-stream.js)는 500 m 상세 칸, 이동 방향 사전 준비, 이전 모델 유지, 캐시 목표 256 MiB 또는 작은 창 96 MiB를 쓴다. [거리 상세](../src/metro-detail.js)와 [전환 기준](LOD_TRANSITION.md)을 참고했다. |
| 건물과 거리 | [높이 코드](../src/heights.js)는 개별 높이·캠퍼스 값 등을 우선하고 기본 추정식에 층수 × 3.18 m + 0.5 m를 쓴다. 층수도 없으면 기본 2층이다. 집계상 대장 높이 보유율은 조각 기준 36.1%다. [공동주택](APARTMENTS.md) 등 예외가 있어 나머지 모두가 같은 추정이라는 뜻은 아니다. [건축 투어 100](TOUR100.md), [간판](STORE-SIGNS.md), [궁궐](PALACES.md)에는 별도 모델과 표현 규칙이 있다. |
| 시간과 위치 | [시간 설정](../README.md), [서울 시계](../src/seoul-clock.js), [교통](../src/traffic.js)에서 날짜·계절·일조와 통계 기반 교통을 구분한다. [지하철](SUBWAY.md)은 19개 노선 369개 역의 모의 이동이다. [GPS](../src/metro-gps.js)는 기기 위치다. 도로의 경우 [별도 피드](../src/traffic.js)가 설정되면 표본·만료 데이터를 거르고 방향별 속도를 반영하는 경로도 있다. 배포본 피드 활성화는 미확인이다. |
| 이동과 놀이 | [산책 21구간](SEOUL-WALKS.md), [경유지 편집·재생](../src/metro-walk.js), [건물 우회](WALK-COLLISION.md), 사람·거대 캐릭터와 후방·1인칭·버드뷰, [전망대·서울달](../src/metro-panorama.js), [한강버스·유람선](../src/metro-cruise.js)이 있다. [자전거길](BIKE-ROADS.md)은 경로 표시다. [망원–강남 주행](../src/metro-drive.js)은 [도로 자료가 있을 때 선택하는 데모](../src/metro.js)이고 [망원 RTS](../src/rts-demo.js)에는 사람·차량 선택과 이동이 있다. |
| 자료 판본 | [OSM 및 국내 공공자료의 역할](SEOUL-DATA-SOURCES.md)과 [국토지리정보원 도로 레이어](NGII-ROADS.md)를 분리한다. [도로 정책안](ROAD-SOURCE-POLICY.md)·[렌더링 제안](BUILDING-RENDERING.md)의 장래 계획을 구현 목록에 합치지 않았다. |

**진행 중인 작업** — 조사 시작 시 원본 작업 폴더의 미커밋 `README.md`, `docs/GAME-MODE.md`, `src/metro.js`, `src/game.js` 등에는 150 m 1인칭 시작, 우클릭 목적지 이동, 터치 조이스틱, 멀티플레이 모듈 연결이 있었다. 코드·설명까지만 확인했다. 기준 커밋의 산책·RTS와 별도로 취급했고 이 조사에 가져오지 않았다. 다른 워크트리의 진행 내용도 합산하지 않았다.

## 공개 범위 한눈에 보기

국내 8개와 해외 8개 항목이다. 구성 기술, 직접 비교할 서비스, 기억을 대조할 후보가 섞여 있다. 링크와 세부 근거는 각 항목에 붙였다. 데모 열은 공개 웹에서 **실제로 읽힌 마지막 단계**다.

| 지역 · 대상 | 제작 주체 근거 | 데모 | 확인한 소스 범위 | 서울과 가까운 점 |
|---|---|---|---|---|
| 국내 · Drive Seoul | 개인 명시 | 플레이 주소 미열람 | 게임 코드 미확인 | 입체도로와 이동 방향 로딩 |
| 국내 · 네이버랩스 | 기업·시 협력 | 독립 데모 미확인 | 복원 코드 미확인 | 전역 건물과 지형 정합 |
| 국내 · S-Map | 서울시 | 검색·분석 메뉴 | 운영 코드 미확인 | 전역과 실내·보행 시점 |
| 국내 · Slop-Seoul | 단독 미확인 | 공식 주소 미확인 | 뉴욕 지리·도시 설정·서버 | 간판과 이동 수단 |
| 국내 · 서울 3D Atlas | 단독 미확인 | v1.9 메뉴·지도 안내 | Three.js 뷰어·기하 검사 | 25개 구 미니어처 |
| 국내 · 서울 미니어처 | 단독 미확인 | 다른 지역 제목이 나온 초기 화면 | 뷰어·장면 배포 안내 | 건물 인지·계절 연출 |
| 국내 · KO-OP | 기여자 집단 | 시민·이동 메뉴 | 저장소·교량 검사 | 거리별 건물 표현 |
| 국내 · Bumpinto World | 스튜디오 표기·협업 | 게스트 선택·조작 안내 | 저장소·빌드 설정·이용 조건 | 동네 단위 보행 |
| 해외 · Kudowa-Zdrój | 본인 제작 진술 | 장소·탑승 메뉴 | 자료 출처 공개, 게임 코드 미확인 | 목적지까지 직접 이동 |
| 해외 · Warsaw in voxels | 저작자 명시 | 로딩 문구 | 저장소·명소 생성 | 전경에서 거리로 전환 |
| 해외 · Svrljig Auto Theft | 제작 경위 명시, 단독 미확인 | 별도 포크 미열람 | 저장소·충돌체 관리 | 주행과 하차 |
| 해외 · Helsinki 3D | 헬싱키시 | 뷰어 미열람 | 자료 안내, 뷰어 코드 미확인 | 항공 관측과 한계 |
| 해외 · Mini Tokyo 3D | 개인 참여 확인 | 제목 | 지도·교통 레이어 | 모의 승차와 시간 |
| 해외 · Streets GL | 계정의 개발 참여 | 제목 | 렌더링 순서 관리 | OSM·수목·지형 |
| 해외 · 3D Area Explorer | Google | 장소·회전 메뉴 | 예제 앱 | 명소에서 주변 탐색 |
| 해외 · PLATEAU VIEW | 일본 국토교통성 주도 | 제목 | 플랫폼 저장소·타일 서버 | 공간 자료와 표시 단계 |

## 국내 사례

### 개인 프로젝트라고 밝힌 사례

**Drive Seoul · Woojin Kim** — [본인 사례 연구](https://woojinkim.org/projects/drive-seoul/)에 개인 프로젝트와 담당 범위가 명시된다. [플레이 링크](https://drive-seoul.woojinkim.org/)는 웹 도구로 읽히지 않았다. 공개 게임 소스는 소개 페이지와 저장소 검색에서 찾지 못했다. 기여자가 전혀 없는지는 미확인이다.

- **확인** — 작성자는 Three.js 기반 서울 주행에 OSM 연결망, 국가 표준노드링크의 방향 속성, 서울시 차선·횡단보도, 대장과 Overture 건물, 4 m 지형 격자를 썼다고 설명한다. 512 m 단위로 앞쪽을 우선 로딩하며 택시·경주·다중 접속에 초점을 둔다. 저층 골목에 인접 고층값이 번진 문제도 기록했다. 전 구 동일 밀도는 미확인이다.
- **비교·제안** — 서울 투어에도 전방 준비와 도로 분리가 있다. 주행면의 종단 높이를 별도로 검토하는 방식과 저층 주거지에서 높이 추정 오차를 따로 집계하는 방법이 유용하다. 제작자 측 네트워크 수치를 이 프로젝트의 기대 성능으로 옮길 근거는 없다.

### 기업·기관의 제작 자료

**네이버랩스 서울 3D 모델링 · 서울시 협력** — [네이버의 2020년 발표](https://navercorp.com/media/pressReleasesDetail?seq=30159)에서 서울 약 605 km², 건물 약 60만 동, 항공사진 약 2만 5천 장을 이용한 복원과 서울시 Virtual Seoul 활용을 확인했다. [시 서비스](https://smap.seoul.go.kr/smap/)는 아래에서 따로 확인했다. 네이버랩스 독립 실행 데모, 원본 전체 모델, 복원 코드 및 현 S-Map의 동일 판본 사용 여부는 미확인이다.

- **비교·제안** — 양쪽 모두 도시 규모의 지형과 건물을 정합한다. 네이버랩스는 다방향 영상에서 입체 형상을 복원하고 서울 투어는 건물 윤곽과 속성·개별 모델로 모형을 만든다. 옥상·지면·출입구를 별도 표본으로 나눠 항공 시점에서만 맞는 건물을 찾아볼 만하다. 아래 시 서비스와 공동 데이터 계보가 있어 독립된 두 도시 구축 실적으로 더하지 않는다.

### 정부·지자체 서비스

**서울특별시 S-Map** — 지정된 [정보소통광장 22623718](https://opengov.seoul.go.kr/mediahub/22623718)은 직접 열람하지 못했다. [서울시 2021년 개시 기사](https://mediahub.seoul.go.kr/archives/2001139)와 [시 행정 안내](https://news.seoul.go.kr/gov/archives/528155)를 대신 대조했다. 지정 글과의 본문 동일성은 미확인이다.

- **확인** — 사업 범위는 605.23 km², 건축물 약 60만 동, 교량·지형 및 일부 공공건물·지하철역 실내다. 목적별 단순 상자·지형 반영·실사·실내 정밀 모델을 설명한다. [공개 서비스](https://smap.seoul.go.kr/smap/) HTML에서 주소 검색, 보행자뷰, 화면분할, 일조권·경관, 모바일 서울3D지도 미지원 안내를 읽었다. 분석 실행, 개별 실내 진입, 전체 데이터 내려받기와 운영 소스 공개는 미확인이다.
- **비교·제안** — 서울 전역·검색·눈높이 탐색이 겹친다. S-Map의 분석 목적별 모델과 서울 투어의 줌별 모델에는 서로 다른 선택 기준이 있다. 남산 같은 고도차가 큰 장면에서 동일 방위·축척을 유지한 채 높이 근거와 실제 모형을 나란히 보자. 서울 투어의 햇빛 연출을 일조권 판정 자료로 쓰지 않는다.

### 공개 계정·협업 프로젝트 중 단독 개인 제작 미확인

#### Slop-Seoul · edumgt

- **접근** — [GitHub 저장소](https://github.com/edumgt/Slop-Seoul)는 웹 도구에서 직접 열리지 않았지만 GitHub 메타데이터에서 `public`과 기본 브랜치 `main`을 확인했다. [한국어 설명](https://github.com/edumgt/Slop-Seoul/blob/main/README.ko.md), [시작 페이지](https://github.com/edumgt/Slop-Seoul/blob/main/index.html), [서버 코드](https://github.com/edumgt/Slop-Seoul/blob/main/server.ts), [MIT 표기](https://github.com/edumgt/Slop-Seoul/blob/main/LICENSE)를 읽었다. 문서에 로컬 구동 안내가 있다. 공식 호스팅 주소는 찾지 못했고, 관례로 추정한 [Pages 주소](https://edumgt.github.io/Slop-Seoul/)도 읽히지 않았다. **공개 데모와 단독 개인 제작 모두 미확인**이다.
- **표현** — README는 Slop Korea라는 이름으로 세종·테헤란로·국립중앙박물관 실내를 소개한다. Three.js WebGPU·TSL, 도로별 혼잡 단계 순환, 보행·차량·자전거·헬기 및 [박물관 보행 제한](https://github.com/edumgt/Slop-Seoul/blob/main/js/museum-config.js)을 설명한다. [공주·부여 설정](https://github.com/edumgt/Slop-Seoul/blob/main/js/baekje-museums-config.js)도 있다. 설정 파일만으로 다섯 공간의 이용 가능 여부를 확정하지 않았다.
- **지리 근거** — [뉴욕 지리 파일](https://github.com/edumgt/Slop-Seoul/blob/main/js/nyc-geodata.js)의 주석과 [도로망](https://github.com/edumgt/Slop-Seoul/blob/main/js/road-network.js)의 `GEO.roadGraph` 참조를 확인했다. [도시 설정](https://github.com/edumgt/Slop-Seoul/blob/main/js/city-config.js)은 `5 AVE`를 언주로로 표시하고 뉴욕 랜드마크 키에 서울 명소를 대응시킨다. 서울 전체의 실좌표 복원이라는 근거는 부족하다. 모든 개별 모델이 뉴욕과 동일하다는 뜻도 아니다.
- **비교·제안** — 간판·차량·시간 연출은 겹친다. 서울 투어는 서울 위치에 맞춘 연속 지도를 쓰며, [뉴욕 원작](https://github.com/mrdoob/slop-newyork)을 재구성한 Slop은 장면에 따라 이동 수단을 제한한다. 실내나 좁은 관람 구간을 나중에 다룰 때 메뉴·단축키·터치에 같은 이동 제한을 적용하는 사례로 유용하다.

#### 서울 3D Atlas · synabreu

- **접근·확인** — [v1.9 데모](https://seoul-3d-atlas.synabreu.chatgpt.site/)의 자치구·등산로·자동 비행·날씨·자료 안내를 읽었다. [저장소](https://github.com/synabreu/seoul-3d-atlas), [Three.js 실행 파일](https://github.com/synabreu/seoul-3d-atlas/blob/main/dist/app.js), [환경별 기하 검사](https://github.com/synabreu/seoul-3d-atlas/blob/main/recording/verify_environment.mjs)가 공개돼 있다. 저장소와 v1.9의 일치는 미확인이다.
- **비교·제안** — 서울 25구와 근교, 계절·야경·한강·명소를 다룬다는 점에서 전경이 가장 가깝다. 데모는 OSM 기반 단순화와 높이 추정, 지형·건물의 수직 4배 강조, 샛강 표시 폭 조정, 등산로 통제 정보의 한계를 명시한다. 서울 투어의 산책 재생과 같은 캐릭터 이동은 미확인이다. 한강 하류에서 물이 기반 모형에 가리는지 기하 검사로 찾고 실제 프레임 검증은 별도로 하자는 아이디어가 유용하다.

#### 서울 미니어처 · midagedev

- **접근·확인** — [저장소](https://github.com/midagedev/seoul-miniature), [뷰어](https://github.com/midagedev/seoul-miniature/blob/main/src/main.js), [Blender·glTF 릴리스 안내](https://github.com/midagedev/seoul-miniature/releases)를 읽었다. [여의도 URL](https://midagedev.github.io/seoul-miniature/?map=yeouido)은 경복궁 제목과 이동·확대 안내만 반환했다. [기본 페이지](https://midagedev.github.io/seoul-miniature/)와 [테헤란로](https://midagedev.github.io/seoul-miniature/?map=teheran)는 읽히지 않았다. 지역 전환·바이너리 열람은 미확인이다. 제작자 표기는 코드 MIT, 그림 CC BY 4.0, 장면 ODbL 1.0이다.
- **비교·제안** — 건물·나무·교통·시간 변화는 겹친다. OSM·국가유산 자료 등으로 만든 Blender 장면을 고정 시점에서 구워 표시한다. 경복궁·여의도는 픽셀아트 변환을 거쳤고 테헤란로는 128색 렌더라고 구분한다. 서울 투어처럼 임의 방위·눈높이로 관찰할 수 있는지는 미확인이다. 스타일 변경 전후를 같은 카메라로 고정하고 원래 없던 건물이나 사라진 통로를 세는 방식을 참고하자.

#### KO-OP · KO-OP Contributors

- **접근·확인** — [연구 소개](https://yj-yu.github.io/koreaworld-rpg/project/)는 기여자 집단을 저자로 표기한다. [데모](https://yj-yu.github.io/koreaworld-rpg/?lang=ko)에서 걷기·레이싱·시민 메뉴와 출처, [저장소](https://github.com/yj-yu/koreaworld-rpg)에서 [한강 교량 검사](https://github.com/yj-yu/koreaworld-rpg/blob/main/tests/han-road-approaches.mjs)를 읽었다. 특정 대학·공공기관의 소유 여부는 미확인이다.
- **비교·제안** — 서울과 더 넓은 지역에 국토부 건물·OSM 도로·Overture 보완, 진행 방향 로딩과 워커, 거리별 창·간판을 적용한다. 지형·건물 일부가 추정임을 밝히며 가상 시민 일과를 연구한다. 서울 투어의 교통량 모형과 관찰 단위가 다르다. 교량 진입·횡단·이탈을 각각 검사하는 방식은 산책 경로 검증에도 쓸 수 있다. 자동차 연결을 보행 가능의 증거로 삼지 않는다.

#### Bumpinto World · 정자역에서 출발한 협업 월드

- **접근·확인** — [개발자의 Show GN](https://news.hada.io/topic?go=comments&id=36131)은 근무지 주변을 만든 경위를 설명한다. [공개 화면](https://bumpinto.world/)에서 CrazyLabs 표기, 게스트·로그인 선택과 조작 안내를 확인했다. [저장소](https://github.com/dohoon84/bumpinto-world)의 [자체 라이선스](https://github.com/dohoon84/bumpinto-world/blob/main/LICENSE)는 영리 서비스 사용을 제한한다. 개인 단독 제작이나 법인 형태는 단정하지 않는다.
- **비교·제안** — 첫 공개 지역은 분당 정자역 반경 약 900 m다. Three.js·OSM과 경기버스 정보를 이용해 지역 버스와 상호작용을 구현했다고 설명한다. 정류장·노선·도색은 동네를 알아보는 단서다. 서울 투어도 마을버스 한 노선의 정류장 순서와 행선판부터 대조할 만하다. 실시간 차량 좌표 및 추가 지역 개방 여부는 미확인이다.

## GeekNews의 고향 게임과 북유럽 단서

### Kudowa-Zdrój · 폴란드와 체코 접경 · Bartosz Kotrys

**글의 동일성은 확인했고 기억 속 북유럽 사례와의 동일성은 미확인이다.** [지정 주소](https://news.hada.io/topic?id=38919)로는 본문을 읽지 못했지만 [동일 ID 댓글 포함 페이지](https://news.hada.io/topic?go=comments&id=38919)에서 2026-12-14 발행, 제목과 원문 링크를 확인했다. 제목 링크를 따라가면 12월 10일자 [Kotrys의 Quesma 원문](https://quesma.com/blog/i-talked-my-hometown-into-a-3d-game-with-an-old-echo-dot/)이 열린다. 저자는 체코 국경의 폴란드 온천 마을을 고향으로 명시했다. 데모도 그를 저자로 표기한다. 개인 주도 근거는 강하지만 단독 제작과 회사 소유 여부는 별개의 문제다.

| 확인 항목 | Kudowa에서 확인한 내용 | 서울 투어와의 차이·해석 |
|---|---|---|
| 제작 목표와 입력 | 원문에 따르면 관광 지도로 시작해 자녀가 조부모 집까지 걸어갈 수 있는지 묻자 게임으로 확장했다. Echo Dot은 음성 지시를 전달하는 제작 도구다. | 서울의 코스 선택·추천·명소 이동을 ‘내가 아는 목적지까지 실제로 갈 수 있는가’라는 문제로 재검토할 수 있다. 게임이 음성 조작을 요구한다는 근거는 없다. |
| 면적 | 원문이 밝힌 게임 범위는 144 km²다. [출처 안내](https://kudowa-zdroj.kotrys.dev/sources?lang=en)는 11월 19일 확인한 행정경계 33.886554 km², 주변 240 m 띠와 더 먼 수평선을 구분한다. | 서로 다른 대상과 기록 시점이다. 144 km²의 경계 도형·전부 이동 가능 여부·출처 안내와의 산술 관계는 미확인이다. 서울의 304칸 역시 면적 전체의 자유 보행을 보장하지 않는다. |
| 지형·건물 | 원문은 OSM 길·건물·공원 경로와 국경 양쪽 자료를 Python으로 연결했다고 설명한다. 출처 안내는 폴란드 GUGiK 자료와 지적 외곽선, 시 지형 4 m·공원 원자료 1 m, 지붕·수관용 표면모델과 분류 점군을 구분한다. 체코 자료는 [데모](https://kudowa-zdroj.kotrys.dev/?lang=en)에 ČÚZK로 표시된다. | 서울은 대장·층수·전용 모형과 별도 지표를 조합한다. Kudowa의 지붕면과 서울의 대장 높이는 기준면과 측정 대상이 다를 수 있다. 폴란드 자료의 해상도를 체코 쪽으로 일반화할 수 없다. |
| 렌더링 | 저자는 Blender에서 내보낸 모델을 Three.js가 이동에 따라 읽는다고 설명한다. [원형 음용장 바로가기](https://kudowa-zdroj.kotrys.dev/?lang=en&mode=walk&place=w145640887)도 게임 화면 문구를 반환했다. | 서울의 타일·워커·LOD와 이동 중 로딩 목표가 같다. Kudowa의 조각 크기·캐시·LOD·파일 포맷과 성능은 미확인이다. 첫 산책 약 120 MB라는 안내도 실제 전송 측정치가 아니다. |
| 이동과 게임 | 데모 HTML에 장소·주소 검색, 주변 산책, 도보·자전거·운전·비행, Melex 승하차와 시점, 도로 복귀, 사진첩이 있다. 원문은 자전거 종류에 따른 언덕 주행 차이, 패러글라이더와 체코 비행장 활공기를 설명한다. | 서울은 경로 재생·지하철·유람선·전망 체험에 강점이 있다. 자전거길 표시와 자전거 물리, 서울달 고도 조절과 자유 비행은 별도 기능이다. 미커밋 조이스틱은 자유 보행에 가까운 비교 대상이다. |
| 관측과 추정 | [장소별 기록](https://kudowa-zdroj.kotrys.dev/sources?lang=en)에서 Pająk 음용대의 캐노피는 OSM과 레이저 자료, 가려진 하부는 사진을 참고했다. 도색·가구 치수는 근사다. Łazienki III도 지붕과 달리 창 분할·상점 외관은 근사다. 원문은 누락된 운동길에 조달 설계도를 참고했다고 설명한다. | 서울의 높이 출처에 지붕·입구·외벽·가로시설별 근거와 관측 시점을 더할 이유다. 설계도는 시공 완료나 현재 상태를 보장하지 않는다. |
| 품질 확인 | 원문은 장소별 사진 대조, 계단 보행·보행자 정체·도로·텍스처·교통수단 전환을 반복 검사했다고 밝힌다. | 서울에서는 같은 입구를 전경·후방·1인칭으로 보고 이동이 끊기는 지점을 기록하는 방식이 재현하기 쉽다. 저자가 밝힌 시간·비용은 서울의 예상 공수에서 제외한다. |

**공개 소스의 경계** — [제작자 글](https://quesma.com/blog/i-talked-my-hometown-into-a-3d-game-with-an-old-echo-dot/), [게임 입구](https://kudowa-zdroj.kotrys.dev/?lang=en), [출처 페이지](https://kudowa-zdroj.kotrys.dev/sources?lang=en)는 읽혔다. 출처 페이지에 OSM 파생 지형지물·건물·거리 객체 링크가 있다. 지형지물 압축 파일 본문은 확인하지 못했다. [Hacker News의 작성자 답변](https://news.ycombinator.com/item?id=50876644)에는 공개 기여 관리에 대한 우려와 추후 Jarvis·게임 핵심 일부를 분리해 볼 수 있다는 언급이 함께 있다. 공개 GitHub에서 `kudowa-zdroj game`과 Kotrys 이름으로도 대조했으나 게임 전체나 핵심 구현의 공식 공개 저장소·라이선스는 **미확인**이다. 배포 화면과 자료 출처만으로 코드 재사용 가능성을 판단하지 않았다.

### 다른 후보와 실제로 연결된 작업

GeekNews에서 ‘고향·마을·3D·오픈월드’, ‘북유럽·핀란드·스웨덴·노르웨이·덴마크’, ‘Svrljig’ 조합과 영문 `hometown`·`Show HN` 검색을 병행했다. 같은 단서를 모두 충족하는 북유럽 글은 찾지 못했다. 색인 누락이 있을 수 있다.

| 후보와 연결 근거 | 공개 범위 및 서울에서 얻을 아이디어 |
|---|---|
| **Warsaw in voxels · 폴란드** — Kotrys가 직접 영감의 출처로 연결한 Piotr Migdał의 작업이다. 저작 표기는 확인했고 단독 여부는 미확인이다. | [데모](https://p.migdal.pl/warsaw-vibe-voxel/)는 로딩·JavaScript 안내까지, [저장소](https://github.com/stared/warsaw-vibe-voxel)와 [랜드마크 생성 코드](https://github.com/stared/warsaw-vibe-voxel/blob/main/scripts/landmarks.py)는 열람했다. 도심을 1 m 복셀로 표현하고 LiDAR·OSM·정사영상을 대조한다. 창 위치는 절차적이다. 문서에 확대 후 거리 걷기, 사람·자동차·트램 추적과 축소 복귀가 있다. 서울도 맵에서 고른 지점과 보행 종료 시 복귀 지점의 차이를 재 볼 수 있다. |
| **Svrljig Auto Theft · 세르비아** — ‘고향을 브라우저 게임으로’라는 단서가 맞는다. [Show HN 재게시 검색 단서](https://yavchn.com/story/hn/50728532)의 [HN 원주소](https://news.ycombinator.com/item?id=50728532)는 열리지 않았다. GeekNews 게재와 북유럽 연관은 미확인이다. | GitHub 도구로 [README](https://github.com/comanjoni/svrljig-auto-theft)와 [충돌체 로딩 코드](https://github.com/comanjoni/svrljig-auto-theft/blob/main/src/stream.js)를 읽었다. [제작자가 연결한 별도 포크 데모](https://svrljig-auto-theft.comanjoni.workers.dev/)는 미열람이다. OSM·Copernicus·Sentinel 기반, 일반화한 주택, Three.js·Rapier 주행·하차·배달 과제가 있다. 서울의 화면 LOD와 독립적으로 근처 충돌체에 생성·해제 반경을 다르게 두는 발상이 유용하다. 개인 단독 여부는 미확인이다. |
| **Bumpinto World · 한국** — [별개 GeekNews 글 36131](https://news.hada.io/topic?go=comments&id=36131)이 실제로 있다. 위 국내 사례에서 다뤘다. | 제작 동기는 출퇴근하는 동네다. 지역 생활권을 게임으로 바꿨다는 단서는 맞지만 고향·북유럽 근거는 얻지 못했다. |
| **Helsinki 3D · 핀란드 헬싱키시** — 북유럽에서 자기 집을 찾을 수 있는 도시 모델이다. [시 설명](https://www.hel.fi/en/decision-making/information-on-helsinki/maps-and-geospatial-data/helsinki-3d)은 공공 도시 모델을 다룬다. 개인 고향 게임 또는 해당 GeekNews 글이라는 근거는 없다. | 여름 항공사진 기반 삼각망과 반사·이동 물체의 한계를 명시한다. [뷰어](https://kartta.hel.fi/3d)와 [자료 목록](https://3d.hel.ninja/data/mesh/)은 웹 도구로 읽히지 않았다. 시 안내의 OBJ·CC BY 4.0 표기는 확인했고 뷰어 코드 공개는 미확인이다. 서울 한강의 수면 연출과 촬영 시점의 고정 구조물을 구분하는 예다. |

## 그 밖의 해외 비교 사례

아래 네 데모는 공개 웹에서 받은 HTML을 기준으로 판정했다. Google에서는 조작부 문구까지, 나머지 세 곳에서는 제목만 읽혔다. 네 곳 모두 실제 3D 프레임과 조작 성공은 미확인이다. 동작 설명은 각 제작자가 공개한 문서와 코드에 근거한다.

### Mini Tokyo 3D · 일본 수도권 · 개인 참여 확인

- **주체와 공개 범위** — Akihiko Kusanagi가 [자신의 작업으로 소개](https://github.com/sponsors/nagix)한다. 단독 제작은 미확인이다. [데모](https://minitokyo3d.com/)와 [사용 안내](https://minitokyo3d.com/docs/master/user-guide/overview.html)가 별도다. [MIT 저장소](https://github.com/nagix/mini-tokyo-3d)의 [지도 코드](https://raw.githubusercontent.com/nagix/mini-tokyo-3d/master/src/map.js)에서 Mapbox GL, 시계, 교통 레이어를 확인했다. 자체 빌드에는 ODPT·Challenge·Mapbox 토큰이 필요하다.
- **서울과 비교** — 열차를 따라 도심을 보고 시간에 따라 하늘이 변한다. 도쿄는 시간표와 지연 정보를 반영하고 열차를 단색 상자로 표현한다. 지상·지하를 전환하고 축척에 맞춰 노선 간격을 조절한다. [제공처와 정확도 안내](https://minitokyo3d.com/docs/master/user-guide/about-data.html)도 있다. 모든 이동 프레임이 실측 좌표인지는 미확인이다. [서울의 19개 노선·369개 역](SUBWAY.md)은 지형을 따르는 선로와 [모의 승차·내 기기 GPS](../src/train-ride.js)를 제공한다. GPS를 열차 관제 위치로 해석하면 안 된다.
- **제안** — 합정 환승 구간에서 줌별 노선 간격과 지하 강조를 따로 비교한다. 지하 강조는 실제 터널 깊이를 모사하지 않는 도식으로 설명하고, 현재 시각과 모의 운행의 경과 시간을 별도 표기한다.

### Streets GL · 세계 지도 · 제작자 계정의 개발 참여 확인

- **주체와 공개 범위** — StrandedKitty가 [직접 개발 경위를 쓴 글](https://community.openstreetmap.org/t/streets-gl-a-new-3d-renderer-for-osm/98594)이 있다. 단독 제작과 소속은 미확인이다. [데모](https://streets.gl/)와 [MIT 저장소](https://github.com/StrandedKitty/streets-gl), [렌더링 순서 결정 코드](https://github.com/StrandedKitty/streets-gl/blob/dev/src/lib/render-graph/RenderGraph.ts)를 확인했다. 전 세계 검색을 지원하지만 지역별 상세도와 서울 타일 수신 여부는 미확인이다.
- **서울과 비교** — 건물·도로·수목·시간대·지형 상세도 전환이 겹친다. 초기 글은 Overpass를 소개했으나 저장소는 Planetiler로 만든 OSM 벡터 타일과 Esri 표고 타일을 설명한다. WebGL2에서 도형을 실행 중 생성하고 피사계 심도·주변광 차폐 등을 적용한다. [서울의 준비된 모델 조각 교체](../src/metro-stream.js) 및 개별 명소 연출과 달리 지도 데이터의 시각적 검토가 명시된 목적이다. 추천 산책이나 승차 게임은 확인하지 못했다.
- **제안** — [망원·합정 건물 비교 장면](BUILDING-RENDERING.md)에서 건물 밑 음영만 먼저 비교한다. 미니어처 느낌을 위한 초점 흐림은 별도로 평가한다. 골목·간판 식별률과 모바일 프레임 시간을 함께 기록하면 효과별 대가를 알 수 있다.

### 3D Area Explorer · Google · 기업

- **공개 범위** — [공식 설명](https://developers.google.com/maps/architecture/3d-area-explorer)의 [데모](https://goo.gle/3d-area-explorer-admin)는 리디렉션 뒤 자동 회전과 장소 리뷰 영역이 읽혔다. [Apache-2.0 예제](https://github.com/googlemaps-samples/js-3d-area-explorer)는 데모와 설정 앱을 포함한다. [실행 코드](https://github.com/googlemaps-samples/js-3d-area-explorer/blob/main/src/main.js)는 Cesium 초기화, 목표 지점 비행, 주변 장소 조회, 마커 생성을 순서대로 수행한다. 예제 구동에는 별도 키와 Map Tiles·Places·Maps JavaScript API 활성화가 필요하다. 사진 기반 타일 원본과 서비스 백엔드의 공개는 확인하지 못했다.
- **서울과 비교** — 관심 지점으로 카메라를 옮기고 주변을 둘러본다. Google은 [중심 좌표·카메라·장소 밀도를 설정](https://developers.google.com/maps/architecture/3d-area-explorer-customizations)하는 지역 단위 사진 기반 뷰어다. 서울 시내의 사진 타일 지원 여부는 미확인이다. 서울 투어는 [건축물별로 선택한 시점](TOUR100.md)과 [전망대·서울달](../src/metro-panorama.js)을 자체 모형으로 연출한다.
- **제안** — 여의도 서울달의 한강·국회의사당 등 기존 방향 버튼에 해당 방향에서 보이는 명소와 다음 산책 출발점을 연결한다. 장소를 보고 돌아올 때 원래 높이와 방위가 복원되는지 확인한다.

### Project PLATEAU / PLATEAU VIEW 5.0 · 일본 국토교통성 · 정부 주도

- **공개 범위** — [추진 주체와 일본 전국 사업 범위](https://www.mlit.go.jp/plateau/), [뷰어 소개](https://www.mlit.go.jp/plateau/plateau-view-app/), [웹 앱](https://plateauview.mlit.go.jp/), [배포 규격](https://docs.plateauview.mlit.go.jp/)을 확인했다. [Apache-2.0 저장소](https://github.com/Project-PLATEAU/PLATEAU-VIEW-5.0)는 CMS·편집기·검사/변환 도구·서버 등을 구분한다. [Rust 타일 서버 시작 코드](https://github.com/Project-PLATEAU/PLATEAU-VIEW-5.0/blob/main/tile/src/main.rs)도 읽었다. 운영 환경과 공개 코드의 일치, 전 지역 동일 상세도는 미확인이다.
- **서울과 비교** — 3D 도시를 회전해 보고 여러 공간 레이어를 겹친다. PLATEAU는 CityGML과 시각화용 3D Tiles·MVT, 지형·정사영상의 제공 경로를 구분하며 데이터 재사용과 검사까지 다룬다. 서울의 [줌별 표시 단계](LOD_TRANSITION.md)는 화면에 맞춰 준비할 모델을 고르는 기준이다. 원자료의 기하 상세도나 정확도를 나타내지 않는다.
- **제안** — [높이 근거](../src/heights.js)와 [자료 판본](SEOUL-DATA-SOURCES.md)을 한 건물에서 함께 확인하는 검토 화면을 구상한다. 같은 건물에서 화면의 상세 단계가 바뀌어도 대장값·추정값 표기와 자료 날짜는 유지되어야 한다.

## 서울 투어의 다음 조사와 검증 계획

아래 순서는 제안이다. 이번에는 구현, 런타임 시험, 외부 자료 편입을 하지 않았다. 각 단계가 끝나면 근거와 실패 사례를 먼저 검토하고 다음 단계의 필요성을 결정한다.

| 우선순위 | 비교 장면과 질문 | 진행 방법과 판단 기준 |
|---|---|---|
| 1 · 모형의 근거 | [여의도](YEOUIDO.md) 63빌딩·인근 일반 건물, 망원 주택, 남산 기슭을 택한다. 지붕이 높은 것과 지면이 높은 것을 구별할 수 있는가? | Kudowa·Warsaw·PLATEAU를 참고해 대장 높이·OSM·층수 추정·기본값 표본을 고른다. 각 표본에서 바닥 기준면, 지붕·안테나 구분, 외벽·입구 근거, 날짜, 모르는 부분을 한 줄씩 기록한다. LOD를 바꿔도 같은 건물의 출처가 바뀌지 않아야 한다. 모순은 보류 목록에 둔다. |
| 2 · 한 장소를 여러 시점에서 찾기 | [서울달](SEOULDAL.md)에서 여의도 방향을 고르고 [여의나루역 출발 산책](SEOUL-WALKS.md)으로 63스퀘어 방면을 본 뒤 [한강](HANGANG.md)에서 같은 건물을 찾는다. | 기존 진입점을 따로 열어 목적지까지 필요한 조작 수, 명소가 처음 보이는 위치, 길을 잃은 전환, 돌아왔을 때 방위·높이·선택 상태를 기록한다. 현재 바로 연결되지 않는 구간은 누락으로 표시한다. 한 번에 잇는 방안과 장소별 바로가기 방안 중 복귀 오류가 적은 쪽을 우선한다. |
| 3 · 실제로 이어지는 길 | [망원시장](WALK_MODE.md) 골목, [남산](BUILDING-RENDERING.md) 경사로, 양화대교 진입부에서 통과·우회·상하 교차를 나눠 본다. | Drive Seoul·KO-OP처럼 진입·횡단·이탈을 별개로 표시한다. 각 경로에서 사람 크기와 큰 캐릭터, 통과 설정, 카메라 가림을 분리한다. 강으로 떨어짐·층간 순간이동·서로 다른 층의 잘못된 연결·경계에서의 정지를 각각 기록한다. 확인되지 않은 보행로는 추천 대상에서 보류한다. |
| 4 · 표현과 성능 | [기존 LOD 검증](LOD_TRANSITION.md)의 망원–홍대 왕복과 한강 하류를 재사용한다. 간판·수면·음영을 늘리면 길을 더 쉽게 찾는가? | Atlas·서울 미니어처·Streets GL처럼 고정 카메라에서 한 요소씩 비교한다. 동일 기기·창 크기·시간대에서 최초 방문과 재방문을 분리해 전송량, 첫 조작 시점, 프레임 간격 p95, 캐시 최고치, 물길 가림과 표지 식별 오류를 기록한다. 지형 검사를 통과해도 실제 프레임은 따로 본다. |
| 5 · 교통과 놀이 | 합정 환승과 정류장 한 곳을 택한다. 모의 교통, 현재 위치, 시간표나 관측값을 사용자가 구분할 수 있는가? | Mini Tokyo와 Bumpinto를 참고해 표시마다 자료 종류와 기준 시각을 적고 GPS 중단·피드 만료 상태를 검토한다. 새 물리나 멀티플레이를 검토하기 전에 진행 중인 게임 작업과 겹치는 조작·충돌 범위를 다시 대조한다. |

**재확인할 공개 범위** — Slop은 제작자가 연결한 실제 배포 URL과 제작 주체, Drive Seoul은 데모와 공개 코드, Kudowa는 게임 저장소와 144 km² 경계, S-Map은 지정 기사와 시민용 데이터 배포 조건이 우선이다. 기존 세션·계정·추가 설치 없이 접근되는 공개 경로만 다시 확인한다. 장면이 실제로 열릴 때는 날짜·최종 URL·시작 위치·완료한 조작·표시된 출처를 함께 기록한다. 글에 적힌 수치와 실행 관찰 결과는 서로 다른 열에 남긴다.
