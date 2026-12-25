# 도시 탐험 게임에서 서울의 한 블록까지

2026-12-26 · 공개 자료 비교 · 서울 투어 사람 눈높이 시범을 위한 조사

**첫 시범에서는 1층 입구와 보행면을 같은 좌표에 맞추고, 모퉁이를 돌 때 새로 드러나는 입면이 제때 준비되는지 확인하는 일이 우선이다.** 도시의 크기, 눈앞에 보이는 표면의 세밀함, 실제로 들어가거나 올라갈 수 있는 공간은 각각 따로 평가해야 한다. 창 너머로 방이 보인다는 사실만으로 문이 열리거나 내부에서 이동할 수 있다고 셀 수 없다.

## 비교 기준과 근거의 한계

제작사 설명·패치 노트·개발 기록과 제삼자의 영상 분석·플레이 관찰을 구분했다. 날짜가 없는 문서는 확인일을 기재했다. 별도 게임 설치, 실기 벤치마크, 영상 프레임 직접 계측, 자산 추출은 하지 않았다. 사례마다 제작 시점과 하드웨어가 다르고 공개된 수치의 단위도 다르다. 공개 근거를 찾지 못한 항목은 미확인으로 남겼다. 개발 중인 기능 설명은 해당 시점의 기록으로 읽어야 한다.

| 사례와 기준 시점 | 도시와 탐험 범위 | 눈높이에서 구별되는 것 | 공개된 비용 관리 방식 |
|---|---|---|---|
| GTA III 원작 · 2001 | 리버티 시티의 세 구역을 도보·차량으로 이동 | 가까운 건물과 도로, 멀리서 방향을 알려주는 큰 구조물 | 구역별 모델·텍스처 스트리밍과 원거리 대체 모델 |
| Cyberpunk 2077 · 2022~2023 자료 | 나이트 시티의 거리·실내·교통, 2.1의 열차 탑승 | 돌출된 건물 외벽과 고가 구조 아래 생기는 그늘, 보행과 차창 시야의 차이 | 공간 섹터를 나누고 같은 위치의 실내·외와 퀘스트를 별도 취급 |
| GTA VI · 2025~2026 자료 | 바이스 시티와 레오니다 일대 | 점포 전면·전단·실내 소품·반사 등은 공개 화면과 리뷰의 관찰 | 검토 자료에서 거리별 단계·예산 미확인 |
| Veloren · 2025~2026 개발 기록 | 절차 생성 세계 속 여러 마을, NPC·제작 활동 | 복셀로 만든 길·광장·여관 지하와 작은 가구 | 근거리 복셀과 원경 지형 연결 실험 공개 |
| The Dark Mod · 2026 버전 2.14 | 개별 임무별 거리·건물·옥상 | 문과 모퉁이의 시선 차단, 빛에 반응하는 표면 디테일 | 구역 가시성, 거리별 모델·스킨·그림자 조절 |
| The Matrix Awakens / City Sample · 2021 이후 | 보행·운전·비행이 가능한 가상 도시 기술 데모 | 모듈 건축, 가로등·맨홀·차량, 동적 빛과 반사 | 인스턴싱·World Partition·Nanite |

## 1. GTA III — 이동 속도가 거리에 미친 영향

**공식 자료.** Rockstar의 [10주년 회고](https://media.rockstargames.com/broadcast/20111020/en_US_web.html) (2011-10-20)는 2001년 10월 원작을 리버티 시티의 오픈월드로 소개한다. [PS2판 매뉴얼](https://www.rockstargames.com/img/manuals/en_us/GTATrilogy_GTAIII_PS2_Manual_M01.pdf) (게시일 미표기, 2026-12-26 확인)의 지도·조작에는 Portland, Staunton Island, Shoreside Vale와 보행·차량 조작, 역·다리·경찰서가 구별돼 있다. 이후 리마스터의 그래픽은 비교에서 제외했다.

**개발자 설명과 기술 해설.** [TechRadar의 Obbe Vermeij 인터뷰](https://www.techradar.com/news/gta-3d-how-rockstar-games-took-liberty-city-into-the-open-world) (2021-10-22)에는 PS2가 인근 몇 블록만 유지할 수 있어 빠르게 달리는 Portland의 도로 구성을 바꾼 경위가 나온다. [Game Maker’s Toolkit의 재구성](https://gmtk.substack.com/p/how-rockstar-fit-an-entire-city-into) (2026-05-07)은 가까운 섹터의 건물 모델과 텍스처를 교체하고 먼 곳은 큰 건물·교량·크레인의 저해상도 대체물로 실루엣을 남기는 방식을 설명한다. 모든 벽의 해상도나 실내 진입 비율은 확인되지 않는다.

**서울에 적용할 판단.** 시장 입구의 상징물은 먼 거리에도 보존하고, 점포 무늬는 가까워질 때 받는다. 실제 서울 도로를 바꾸는 대신 경로 앞쪽 미리 읽기, 급회전, 배속 이동과 위치 슬라이더 점프를 시험한다.

## 2. Cyberpunk 2077 — 수직으로 겹치는 도시

**제작 자료.** CD PROJEKT RED의 [GDC 2022 건축·환경 발표](https://media.gdcvault.com/GDC%2B2022/Speaker%2BSlides/BuildingNightCity_Niepokolczycki_Kacper.pdf) 중 ‘Shapes, forms and emotions’ 도판에는 좁은 길 위로 건물이 돌출되고 여러 높이의 구조가 겹친다. 이는 발표 도판 관찰이며 각 층의 접근 가능성을 보여 주지는 않는다. [GDC 2023 기술 발표](https://media.gdcvault.com/gdc2023/Slides/Buildingnightcity_Tremblay_Charles.pdf#page=46)의 ‘Streaming grid development’는 한 변 256 m의 입방 섹터, 같은 위치에 놓일 수 있는 외부·내부·퀘스트 섹터와 로딩 범위를 설명한다. 이 격자 단계 수를 건물 하나의 폴리곤 단계 수로 읽으면 안 된다.

**탐험 범위.** [업데이트 2.1 설명](https://www.cyberpunk.net/en/news/49597/update-2-1-patch-notes) (2023-12-04)은 5개 노선 19개 역에서 빠른 이동 또는 게임 내 열차 탑승과 창밖 감상을 지원한다고 설명한다. 조명과 재질은 [NVIDIA 기술 블로그](https://developer.nvidia.com/blog/generate-groundbreaking-ray-traced-images-with-next-generation-nvidia-dlss) (2023-08-25, DLSS 3.5 소개)의 레이 재구성 사례처럼 렌더링 모드에 따라 다르다. 모든 기기에서 같은 반사 품질을 제공한다는 근거는 없다.

**서울에 적용할 판단.** 같은 평면 좌표에 있는 지상길·고가·아케이드 지붕을 구별한다. 보행면, 상부 가림 형상, 창 너머의 표현, 실제 접근 가능한 공간을 각각 판정한다. 섹터 크기는 웹 전송 비용을 측정한 뒤 결정한다.

## 3. GTA VI — 근접 재질과 탐험 가능성의 구분

**공식 확인.** Rockstar의 [Trailer 2](https://www.rockstargames.com/videos/cpys7u21) (2025-05-06)는 바이스 시티와 레오니다를 배경으로 소개한다. [An Extended Look](https://www.rockstargames.com/VI/an-extended-look) (2026-08-27)은 PS5 게임 내 촬영이라고 명시한다. [Take-Two의 출시 발표](https://ir.take2games.com/node/32696) (2026-11-19)는 PS5와 Xbox Series X|S를 명시한다. 이 발표에서 도시 면적이나 건물별 진입률을 얻을 수는 없다.

**영상과 플레이에 대한 제삼자 관찰.** PC Gamer 기사와 Digital Foundry 영상은 공개 검색에 수록된 본문 발췌와 영상 설명을 근거로 삼았다. [PC Gamer의 Trailer 2 분석](https://www.pcgamer.com/games/grand-theft-auto/the-new-gta-6-trailer-just-dropped-and-the-thing-im-impressed-with-most-are-its-beer-bottles/) (2025-05-06)은 유리병의 응결과 기포, 주변 광원과 TV가 비친 표면을 짚는다. [Digital Foundry 영상 분석](https://www.youtube.com/watch?v=9zVIy_La7nk) (2025-05-07)은 예고편의 렌더링에 대한 제삼자의 해석이다. [Creative Bloq의 2026년 회고](https://www.creativebloq.com/features/2026-was-a-landmark-year-for-video-game-art-here-are-10-games-that-impressed) (2026-12-26 확인)는 플레이 중 도심에서 해변과 습지로 나가며 발견한 점포 전면, 전단, 광고, 개별 실내를 설명한다.

**판단의 경계.** 촬영 장면과 리뷰는 표면을 얼마나 가까이 볼 수 있는지 알려 준다. 문마다 상호작용할 수 있는지, 장면별 실시간 반사 방식이나 원본 텍스처 크기가 무엇인지까지 증명하지 않는다. 해당 자료에서 정확한 LOD 전환 거리, 입면당 삼각형, 스트리밍 예산은 미확인이다. 서울 시범에서는 유리와 차양을 사선으로 스쳐 지나갈 때 반사·시차·간판의 가독성을 따로 비교한다.

## 4. Veloren — 절차 생성 마을의 지면과 생활 단서

**개발 기록.** [프로젝트 소개](https://veloren.net/) (2026-12-26 확인)는 소스 참여와 절차 생성 세계, 마을의 NPC 및 장비 제작을 설명한다. [개발 현황](https://veloren.net/blog/update/) (2026-11-07)에서 개발 지속을 확인할 수 있다. [개발 일지 245](https://veloren.net/blog/devblog-245/) (2025-04-03)는 길과 광장, 지하가 있는 여관, 등불, 의자와 침대 같은 작은 요소를 다룬다. 건물의 추정 고도와 길·광장의 지면 처리 차이 때문에 일부 길은 물에 잠기고 집은 높이 놓이던 문제도 설명한다.

**기술과 한계.** [개발 일지 65](https://veloren.net/blog/devblog-65/) (2020-04-30)는 멀리 있는 저상세 지형의 그림자와 질감을 셰이더로 조절해 근거리 복셀과 연결하는 실험을 기록한다. 당시 실험이 현재 모든 건물에 그대로 적용되는지, 텍스처 예산이 얼마인지는 확인되지 않는다. 사실적 재질보다 블록 형태와 작은 장식으로 장소의 용도를 알아보게 하는 사례다.

**서울에 적용할 판단.** 시장 점포마다 사진을 붙이기 전에 문턱과 바닥이 맞는지 검사한다. 같은 구조가 반복돼도 등불·진열대·출입구의 차이로 길을 찾을 수 있는지 비교한다.

## 5. The Dark Mod — 작은 구역에서 가림을 설계하는 방법

**공식·커뮤니티 자료.** [프로젝트 FAQ](https://www.thedarkmod.com/faq/)와 [소스 배포 안내](https://www.thedarkmod.com/downloads/) (2026-12-26 확인)는 커뮤니티가 별도 잠입 임무를 만들고 플레이하는 구조와 소스 공개 경로를 제공한다. [임무 분류](https://wiki.thedarkmod.com/index.php?title=Fan_Missions_for_The_Dark_Mod)에는 도시 옥상을 타고 다니는 유형도 있다. 엔진 소스 공개만으로 임무·텍스처의 재사용 권리까지 판단하지 않는다.

**근거리 재질과 비용.** [2.14 릴리스](https://www.thedarkmod.com/posts/the-dark-mod-2-14-has-been-released/) (2026-03-20)는 빛에 반응하는 데칼과 법선 맵, 시차 기반 표면 요철 표현(POM), 모델 렌더링 작업 분배 개선을 소개한다. [거리 제작 예제](https://wiki.thedarkmod.com/index.php?title=City_Street_Visportal_Tutorial), [가시 구역 설명](https://wiki.thedarkmod.com/index.php/Visportals), [LOD 설정](https://wiki.thedarkmod.com/index.php?title=LOD) (2026-12-26 확인)은 모퉁이 너머 보이지 않는 구역을 제외하고 거리에 따라 모델·스킨·그림자를 바꾸는 방법을 제시한다. 모든 임무의 설정값이 같다는 근거는 없다.

**서울에 적용할 판단.** 차양 아래 굽은 통로에서 가림 효과를 시험한다. 열린 교차로에서는 여러 구역이 동시에 보이므로 같은 절감률을 기대하지 않는다. 벽돌의 얕은 요철은 재질로 표현하더라도 길을 막는 난간은 충돌 형상으로 남긴다.

## 6. 비교용 기술 데모 — The Matrix Awakens와 City Sample

**공식 수치.** [Epic의 기술 데모 소개](https://www.unrealengine.com/blog/introducing-the-matrix-awakens-an-unreal-engine-5-experience?lang=en-US) (2021-12-09)는 모듈로 만든 건물 7,000동, 보도 512 km, 교차로 1,248곳, 가로등 27,848개, 맨홀 12,422개를 보고한다. 인스턴스 약 700만 개는 고유 모델 700만 종을 의미하지 않는다. [City Sample 문서](https://dev.epicgames.com/documentation/unreal-engine/city-sample-project-unreal-engine-demonstration?lang=en-US) (2026-12-26 확인)는 큰 맵의 가로와 세로가 약 4 km씩이고 보행·운전·비행이 가능하다고 설명한다.

**구조와 한계.** World Partition은 필요한 구역을 불러오고 Nanite는 기하 처리와 스트리밍을, Lumen은 동적 간접광과 반사를 담당한다. 도로 폭부터 보도 위 작은 물체까지 절차 규칙을 사용한다. 상용 게임의 임무 범위나 실내 접근성, 서울 투어의 브라우저 성능을 입증하는 데모는 아니다. 서울에서는 반복 기둥·가로등·맨홀의 공유와 대표 입면의 개별 제작을 분리해 비용을 잰다.

## 서울 투어에서 먼저 비교할 세 가지

[눈높이 시범 설계](EYE-LEVEL-PILOT.md)에서 확인한 지도 LOD 3은 LOD 2의 500 m 조각에 장식을 더한다. 일반 보행은 눈높이 1.6 m에서 상세 단계를 요청한다. 모델을 더 가까이서 보여 줄수록 실제 통로와 지면·가림·입면의 오차가 드러난다. 이 비교의 제안은 다음 세 쌍을 같은 속도·화각·시간대에서 검증하는 것이다.

| 비교 | 고정할 것 | 판정할 것 |
|---|---|---|
| 기존 경로와 실측 바닥·문턱을 맞춘 경로 | 왕복 경로와 정지 위치 | 발밑 틈, 기둥 관통, 차양 가림, 방향 전환 때 길 찾기 |
| 평면 반복 무늬와 돌출 형상·고유 재질을 섞은 입면 | 동일한 20 m 구간과 낮·야간 시야 | 사선에서 문 위치·점포 구분, 삼각형·드로 호출·텍스처 메모리 증가 |
| 거리 기준 로딩과 진행 방향 예측을 더한 로딩 | 기기·해상도·네트워크·진입 속도 | 첫 접근과 180° 회전의 늦은 표시, 프레임 시간의 95백분위수, 재진입 시 메모리 회수 |

60~100 m 한 블록으로 확대할지는 첫 조각의 자료 권리, 통로 연속성, 성능이 확인된 뒤 결정한다. 해외 게임의 도로 길이·건물 수로 서울 제작 기간이나 품질 달성률을 환산할 수 없다. 모든 비교는 문헌 조사이며 이 문서의 실험은 수행하지 않았다.
