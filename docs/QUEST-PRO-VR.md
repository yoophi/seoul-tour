# 서울 투어를 Meta Quest Pro에서 입체로 보는 방법

2026-12-26 조사 · 기준 [462054a6](https://github.com/yoophi/seoul-tour/commit/462054a6bc760c25dca6366e7015e7320c399559) · 대상은 사용자 소유 **Meta Quest Pro** 한 대다. 저장소와 기존 로컬 산출물을 읽고 공식 자료와 대조했다. 기기 OS·브라우저 버전, 계정 상태, 실제 프레임률과 메모리는 확인하지 않았다. 아래 절차는 향후 제안이며 이번 작업은 문서 작성까지다.

**첫 PoC는 Quest 브라우저의 WebXR로 경의선숲길 한 지점에서 시작한다.** 머리를 돌리고 조금 기울였을 때 가까운 나무와 뒤쪽 건물 사이의 시차를 양눈으로 확인한다. 기존 Three.js 장면을 유지할 수 있고, 신뢰되는 HTTPS 주소만 준비하면 개발자 등록이나 APK 설치 없이 착용 시험을 할 수 있다. 이동은 고정 시점이 안정된 다음에 추가한다.

| 방법 | 사용자가 보는 것과 실행 조건 | 기존 작업 재사용 | 결정 기준 |
|---|---|---|---|
| 기존 [걷기](https://yoophi.github.io/seoul-tour/metro.html?walk=yeonnam&camera=first)·[전망대](https://yoophi.github.io/seoul-tour/?tower=namsan) URL | 브라우저 패널 속 원근 화면. 현재 코드에 양안 XR 세션 진입이 없다. | 현행 웹 전체 | 장면과 데이터가 뜨는지 확인할 대조군. 패널, 전체 화면, PWA 설치만으로는 몰입형 검증에 부족하다. |
| **브라우저 WebXR** | Quest Pro 자체 실행. HTTPS, WebGL 2, 몰입 세션 지원과 사용자 동의가 필요하다. | 데이터·워커·메시·재질 대부분, 카메라와 입력 일부 재설계 | 가장 작은 변경으로 실제 입체감과 웹 성능을 판단한다. URL 갱신으로 시험한다. |
| **직접 만든 OpenXR APK 사이드로드** | 개발자 계정·조직·개발자 모드와 서명된 Android VR 빌드가 필요하다. 설치 후 기기 자체 실행 | 원본·가공 데이터와 알고리즘. Unity/C# 또는 C++에서 장면·입력·자원 관리를 다시 만든다. | 오프라인 패키지나 렌더링 제어가 중요하거나 웹에서 확인한 병목을 해결할 근거가 있을 때 비교한다. |
| Windows PC VR + Link | 호환 PC와 Link, USB-C 연결로 PC에서 Unity Play 모드를 실행한다. | 네이티브 후보의 장면·입력 시험 | PC가 있다면 조작을 반복 점검할 보조 수단이다. 단독 실행의 발열·메모리·속도를 판정할 수 없다. |

경로별 근거는 [Meta 개발 플랫폼](https://developers.meta.com/vr/discover/platforms/), [기기별 브라우저 사양](https://developers.meta.com/vr/documentation/web/browser-specs/), [로컬 APK 설치 안내](https://developers.meta.com/vr/essentials/quick-start/), [Unity Link와 기기 빌드 비교](https://developers.meta.com/vr/documentation/unity/unity-deploy-and-test/)에 있다. 현행 URL은 [저장소 안내](../README.md)를 기준으로 하며 공개본의 현재 버전과 동작은 미검증이다.

## Quest Pro 지원 범위와 수명

- **웹** — Meta는 [Quest Pro 브라우저의 WebXR 기능](https://developers.meta.com/vr/documentation/web/webxr-mixed-reality/)을 명시하고 [Quest의 몰입형 VR·AR](https://developers.meta.com/vr/documentation/web/webxr-overview/)을 안내한다. 전자는 MR 지원 자료다. VR의 최종 판정은 해당 브라우저에서 `immersive-vr` 조회와 실제 세션 진입으로 한다. 이번 목표에 패스스루, 카메라, 눈·얼굴 추적은 필요 없다.
- **네이티브** — [Khronos OpenXR 적합 제품 목록](https://www.khronos.org/conformance/adopters/conformant-products/openxr)과 [Meta Unity 개발 요건](https://developers.meta.com/vr/documentation/unity/unity-development-requirements/)에 Quest Pro가 있다. [OpenXR 대상 기기](https://developers.meta.com/vr/documentation/unity/unity-openxr-settings-quest/)에 Pro를 명시하고 확장 기능은 실행 시 확인한다.
- **일정** — [Meta의 2026-11-02 기기 지원 공지](https://developers.meta.com/vr/resources/quest-2-quest-pro-legacy-support/)에 따르면 2027년 3월까지 배포 예정인 Horizon OS v2.13이 마지막 기능 릴리스이고 Meta VR OS SDK v213이 마지막 지원 SDK다. 2027년 12월까지 보안·중요 수정과 Pro 대상 신규 스토어 제출이 예정돼 있다. 기존 호환 앱의 업데이트, 브라우저와 PC VR 사용은 계속된다고 안내한다. 신규 제출 마감을 URL 접속·로컬 설치의 중단일로 해석할 근거는 없다. 이후 브라우저 기능이나 최신 플러그인의 호환성이 보장되는 것도 아니다. 설치된 OS를 먼저 확인하고 지원 범위에 맞는 도구 버전을 기록한다.

## 현재 코드와 데이터에서 가져올 부분

원래 작업 폴더에 진행 중인 게임 진입점과 걷기 카메라 변경도 있었다. 이 조사 브랜치는 커밋된 코드로 재현할 수 있게 잡았으며 미커밋 파일에 의존하지 않는다. 추후 통합 때 `demo` 분기와 `walkCamera` 인자를 다시 대조한다.

| 단계 | 확인한 구조 | VR에 미치는 영향 |
|---|---|---|
| 원본과 빌드 | [build.sh](../build.sh), [지형 보정](../scripts/terrain.js), [구역](../src/regions.js), [격자](../src/metro-grid.js). 망원 중심 `public/map.json`과 `public/tiles/*.json`에서 동쪽 +X, 남쪽 +Z, 높이 +Y인 미터 좌표를 쓴다. 19×16개 2 km 구역이다. | 지리 좌표를 다시 투영할 필요가 없다. 지역 원점과 높이를 함께 보존한다. 별도 강남 단독 뷰는 304개에서 제외한다. |
| 가공 | [metro.js](../scripts/metro.js), [metro-chunks.js](../scripts/metro-chunks.js). `dist/metro-height.bin`은 125 m 간격 Uint16 표고를 10으로 나눠 쓴다. `metro-data/index.json`에 구역·경계·크기·장소·앵커가 있다. | [LOD](../src/metro-stream.js)는 전경(0), 2 km 대표 건물(1), 1 km 묶음(1.5), 500 m 상세(2), 같은 상세 데이터에 장식을 더한 거리(3) 순이다. 500 m 지형은 33×33 표본이다. |
| 런타임 | [워커](../src/metro-worker.js)가 구역 `*.bin`을 가져와 gzip 해제와 JSON 파싱 후 [건물](../src/city.js)·그림자 버퍼 등을 전달한다. [상세 장면](../src/metro-detail.js)이 지면 캔버스와 도로, 인스턴스, 나무, 재질을 구성한다. [랜드마크](../src/landmarks.js)는 별도 경로다. | 구역 파일은 완성된 3D 모델이 아니다. 네이티브는 전처리 결과와 좌표를 재사용해도 절차적 모델·재질을 이식하거나 미리 메시로 구워야 한다. 일반 건물만 가져오면 교체된 명소가 빠질 수 있다. |
| 화면 | [의존성](../package.json)은 Three.js 0.187.0과 esbuild다. [페이지 빌드](../scripts/pages.js)는 metro를 index로도 제공한다. [metro.js](../src/metro.js)의 기본 카메라는 정사영이며 `update()`가 필요할 때만 창의 `requestAnimationFrame`을 예약한다. | 현재 XR 진입·프레임 루프가 없다. 기존 카메라를 그대로 양쪽 눈에 반복 렌더링하면 안 된다. 라벨·HUD·하늘 배경 등 DOM/CSS 표현은 몰입 장면에서 다시 처리한다. |
| 지상과 전망 | [걷기](../src/walk-playback.js)는 [렌즈와 바닥](../src/walk-camera.js)을 분리해 발밑 정사영 영역과 시야를 스트리밍한다. [전망](../src/metro-panorama.js)은 주변 영역과 원근 시야를 합친다. | 걷기는 LOD 3, 전망은 2로 고정된다. [타워 렌즈](../src/tower-views.js)는 방위에 따라 반경 18 m 또는 23 m를 돌고 근평면이 2 m다. VR 전망대에서는 창가 한 위치를 고정하고 근평면·난간·등 뒤 가림을 재검토한다. |

### 파일 크기와 실행 메모리

원래 폴더에 있던 **기존 dist 표본**을 읽었다. 이 산출물을 기준 커밋에서 다시 만들지 않았으므로 버전 일치 여부는 미확인이다. 아래 수치와 실제 네트워크 전송량은 다를 수 있다. 인덱스의 구역 ID별로 기본, `-m0…3`, `-0…15` 파일의 바이트 수를 각각 합했다. 도로 디버그 파일·공통 자산·번들은 제외했다.

| 구역 파일 | 개수 | 압축 파일 합계(B) | 한 파일 중앙값(B) |
|---|---:|---:|---:|
| 대표 건물 | 304 | 1,734,175 | 3,646 |
| 중간 묶음 | 1,216 | 22,250,356 | 12,802.5 |
| 상세 | 4,864 | 106,184,247 | 18,450.5 |

[경의선숲길 원본 첫 점](../src/walk-courses.json) `(x=1753.08, z=-668.86)`은 홍대입구 구역 `e`의 `e-1` 칸이다. 이 표본은 압축 65,280 B, 해제된 JSON 206,926 B, 건물 행 819개였다. 실제 출발점은 우회 보정과 지면을 확인한 뒤 정한다. 한 칸만으로 전경이 충분한지도 착용해 판단한다.

[시작 코드](../src/metro.js)는 공통 표고·지도·마스크·수면을 준비한다. 기존 전경 WebP의 2,432×2,048 픽셀을 RGBA8 한 장으로 펼치면 약 19 MiB다. 같은 크기의 캔버스가 여럿이고 GPU 복사본·밉맵·양안 버퍼·JS 객체는 별도다. 따라서 **상세 한 칸으로 제한해도 초기 공통 자산의 비용은 남는다.** 시작부터 메모리가 높다면 전경 마스크 축소와 지연 로딩부터 비교한다.

## 개인 개발자의 비용과 인증

**Meta VR 개발자 등록은 계정 인증을 포함해 무료다.** [Meta의 등록 비용 안내](https://developers.meta.com/vr/essentials/metavr-share-builds/)가 이를 명시한다(2026-11-10, *First time sharing*). 개인이 보유한 Quest Pro에서 직접 만든 앱을 개발·테스트·사이드로드할 때도 별도 Meta 이용료 없이 진행할 수 있다고 판단한다. [SDK 라이선스 §1.1](https://developers.meta.com/vr/licenses/oculussdk/)은 약관 범위 내 개발·테스트에 로열티를 부과하지 않으며 [기기 설정](https://developers.meta.com/vr/documentation/native/android/mobile-device-setup/)과 [ADB 설치 절차](https://developers.meta.com/vr/documentation/native/android/ts-adb/)에는 유료 멤버십이나 설치 건당 결제 단계가 없다. 이는 등록비 명시와 절차를 종합한 판단이다. 장비·케이블, 선택한 엔진의 라이선스, 호스팅 비용은 별도다.

| 구분 | Quest Pro에서 필요한 조건 |
|---|---|
| 웹 주소로 체험 | 이미 설정된 헤드셋의 브라우저로 신뢰되는 HTTPS 사이트를 열어 WebXR에 진입하는 경로에는 개발자 등록·카드·개발자 모드·APK가 필요 없다. USB로 원격 검사하거나 ADB로 로컬 서버를 연결할 때는 개발자 모드와 디버깅 승인이 필요하다. [WebXR 테스트](https://developers.meta.com/vr/documentation/web/webxr-first-steps/) · [원격 검사](https://developers.meta.com/vr/documentation/web/browser-remote-debugging/) |
| 개인의 개발자 등록과 조직 소속 | [개발자 등록](https://developers.meta.com/vr/essentials/quick-start/) 과정에서 Developer Dashboard로 기존 조직에 가입하거나 직접 조직을 생성하고 관련 약관을 확인한다. 조직 소속 후 계정 인증을 완료한다. [조직은 개인도 대표할 수 있으며](https://developers.meta.com/vr/resources/publish-account-management-intro/) 법인 설립이 전제되지 않는다. 개발자 모드에는 조직 소속, 인증된 개발자 계정, 만 18세 이상, 기기 제한 없음이 필요하다. [Quest Pro를 명시한 기기 설정](https://developers.meta.com/vr/documentation/native/android/mobile-device-setup/) |
| 계정 인증과 카드 | [개발자 인증 정책](https://developers.meta.com/vr/policy/developer-verification/)은 결제수단 등록 및/또는 인증 앱·휴대전화 2단계 인증을 명시한다. [기기 설정 안내](https://developers.meta.com/vr/documentation/native/android/mobile-device-setup/)는 SMS 인증과 결제수단 추가(PayPal 제외)를 두 가지 선택지로 제시한다. **카드는 일괄 필수가 아니다.** 국가·통신사와 실제 Dashboard의 Verification 화면에 따라 선택지가 달라질 수 있다. 카드 등록을 요구하더라도 목적은 인증이다. 카드사의 일시 승인 여부·금액은 이 자료로 확인할 수 없다. |
| 조직 인증 | [Meta 정책](https://developers.meta.com/vr/policy/developer-verification/)은 모든 개발자 조직에 인증을 요구하고 스토어 게시·업데이트, Data Use Checkup 제출·갱신에 완료 조건을 명시한다. [개인 개발자에게 권장하는 Admin Verification](https://developers.meta.com/vr/resources/publish-organization-verification/)은 관리자 신분증을 사용하며 Business Verification은 사업체 서류를 사용한다. 조직 소속과 조직 인증 완료는 구분해야 한다. 첫 USB 설치 전에 모든 계정에서 신분증 심사까지 강제하는지는 공개 절차만으로 확정할 수 없다. |

## A. 브라우저 WebXR 개발·전달·시험

1. **진입 조건을 먼저 검사한다.** 최상위 HTTPS 페이지를 연다. [Three.js WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html)가 요구하는 WebGL 2와 모듈 워커, `DecompressionStream('gzip')`, `createImageBitmap`을 별도로 확인한다. [WebXR 표준](https://www.w3.org/TR/webxr/)에 따라 보안 컨텍스트, `navigator.xr`, `isSessionSupported('immersive-vr')` 순으로 검사한다. 지원할 때만 ‘VR 시작’을 보여 주고 사용자 클릭에서 즉시 세션을 요청한다. 임베드 시 `xr-spatial-tracking` 정책도 확인한다. 지원 조회 성공 후에도 권한 거절·런타임 오류가 날 수 있으므로 원래 지도와 실패 이유를 남긴다.
2. **한 루프만 장면을 그리게 한다.** [Three.js VR 지침](https://threejs.org/manual/pages/webxr-basics.html)의 `renderer.xr.enabled`, `VRButton` 또는 직접 세션 요청과 `renderer.xr.setSession`, `renderer.setAnimationLoop`를 사용한다. XR 중 기존 예약 프레임·타이머·워커 콜백은 데이터 변경만 표시한다. 프레임마다 두 눈을 런타임에 맡기고 스트리밍은 기준 위치·가시 범위가 바뀌거나 요청이 끝날 때 갱신한다. 세션 종료·가시성 변경 시 입력과 이동을 멈추고 화면 크기·렌즈·레이어·기존 갱신 방식을 복구한다.
3. **사용자의 머리와 가상 위치를 분리한다.** [WebXRManager](https://threejs.org/docs/pages/WebXRManager.html)의 기본 `local-floor`를 세션에서 확보하고 실패 시 지도로 돌아간다. 1단위=1 m로 카메라와 컨트롤러의 부모 그룹을 `(x, floorHeight, z)`에 놓는다. 바닥 기준 실제 머리 높이에 [기존 1.6 m](../src/walk-route.js)를 더하지 않는다. `lookAt`, 경로 방향, 드래그 회전, 휠 FOV를 매 프레임 덮어쓰지 않는다. 초기 방향과 순간 회전만 부모에서 조정한다.
4. **고정 위치부터 스트리밍을 연결한다.** [candidates](../src/metro-stream.js)는 정사영 카메라의 `top/bottom` 등을 읽는다. `ArrayCamera`를 바로 넣지 말고 기존 영역 카메라로 발밑과 둘레를 보수적으로 선로딩한다. 이후 양쪽 눈 중 하나라도 보이는 구역을 `view.sight.intersectsBox`에 포함하고 [랜드마크](../src/landmarks.js)에도 같은 판정을 적용한다. 머리를 돌릴 때 한쪽 눈에만 건물이 사라지는지 검사한다. `stream.sync`의 예열 렌더는 8×8 타깃 후 `null`로 되돌린다. 첫 시험은 세션 전 예열로 한정하고 세션 중 이 보조 패스는 제외한다. 다시 켤 때 XR 타깃·카메라 상태 복원을 검증한다. [Three.js r187 렌더러](https://github.com/mrdoob/three.js/blob/r187/src/renderers/WebGLRenderer.js)
5. **향후 전달과 테스트** — 기존 [Node.js 24 빌드·검사](../.github/workflows/pages.yml)로 만든 `dist`를 전용 테스트 HTTPS 경로에서 같은 출처로 제공한다. 워커·분할 번들·인덱스·버전별 구역 파일의 상대 경로와 MIME을 확인한다. 워커가 직접 해제할 gzip 파일은 브라우저에 gzip 바이트로 전달돼야 한다. HTTP 자동 해제 후 재해제하는 오류를 검사한다. 로컬이라면 헤드셋에서 접근 가능한 신뢰된 HTTPS 서버가 필요하다. PC의 `localhost`와 기기의 `localhost`는 다르며 일반 LAN HTTP 주소에 의존하지 않는다. [Meta 테스트 방법](https://developers.meta.com/vr/documentation/web/webxr-first-steps/)에 나온 USB 포트 전달과 [Chrome 원격 검사](https://developers.meta.com/vr/documentation/web/browser-remote-debugging/)는 선택 사항이다. 기존 main 배포 흐름을 건드릴 필요가 없다.

Meta는 [IWSDK 및 데스크톱 에뮬레이션](https://developers.meta.com/vr/documentation/web/webxr-overview/)도 안내한다. 이번 범위에서는 기존 Three.js 직접 연동이 작다. 에뮬레이터는 세션 전환·입력 분기를 시험할 때만 유용하고 실제 양안 정렬이나 모바일 GPU 성능은 기기에서 확인한다.

## B. 직접 만든 네이티브 앱 개발과 사이드로드

### 어떤 APK를 만들 것인가

- **우선 후보는 Unity + OpenXR**다. [Unity 환경 요건](https://developers.meta.com/vr/documentation/unity/unity-development-requirements/)을 충족하는 개발 컴퓨터, Unity 계정과 호환되는 Unity 6 에디터, Android Build Support·OpenJDK·SDK·NDK를 준비한다. [Unity Personal](https://unity.com/products/unity-personal)은 최근 12개월 매출·조달액 20만 미국 달러 미만 등 자격을 충족하면 무료다. 이는 Meta 등록과 별도이며 실제 프로젝트의 용도·자격은 확인하지 않았다.
- [Meta의 Unity 수동 구성](https://developers.meta.com/vr/documentation/unity/unity-tutorial-hello-world-manual-steps/)에 따라 Android 대상 OpenXR 공급자와 Meta XR 기능을 선택하고 검증 오류를 해결한다. Quest Pro 대상과 호환되는 버전으로 XR 리그·컨트롤러 입력·한 구역을 먼저 만든다. 일반 Android 패널이나 WebView 포장만으로는 양안 카메라가 생기지 않는다. 사용자 신원·구매·권한 확인 같은 Platform SDK 사용 시에는 별도로 App ID를 설정한다.
- **직접 제어가 필요하면 C/C++ OpenXR**도 가능하다. [Android 개발 도구](https://developers.meta.com/vr/documentation/native/android/mobile-studio-setup-android/)와 NDK·CMake·Gradle을 사용한다. 엔진이 담당하는 프레임 제출, 눈별 뷰·렌더 타깃, 입력 액션, 재개·중단과 리소스 해제를 직접 구현해야 한다. [Meta 최신 샘플 모음](https://developers.meta.com/vr/documentation/native/native-openxr-sdk-sample/)은 Quest 3·3S를 준비물로 든다. Pro에서는 해당 샘플 전체를 가정하지 않고 지원되는 기본 OpenXR 기능부터 검증한다.
- **데이터 선택** — 첫 빌드에는 같은 `e-1` 지형·건물과 주변 저상세 메시, 텍스처를 오프라인 자산으로 묶는다. 기존 JS 전처리를 유지하고 정적 메시와 재질을 glTF 등으로 내보내는 단계를 새로 만드는 안이다. 좌표계 변환, 삼각형 방향, 도로 캔버스, 앵커와 경계 접합을 원본과 비교한다. 전역 탐색이 필요하면 인덱스·gzip JSON을 HTTPS로 스트리밍하고 네이티브 파서, 백그라운드 생성, 취소·캐시·버전 관리를 추가한다. 전자는 패키지와 갱신량, 후자는 파싱과 네트워크 지연이 부담이다. Three.js 셰이더, DOM, 워커 자체는 자동 변환되지 않는다.
- **산출물 확인** — [Meta 릴리스 매니페스트](https://developers.meta.com/vr/resources/publish-mobile-manifest/)에서 OpenXR의 `com.oculus.intent.category.VR`, `com.oculus.supportedDevices`의 `questpro` 포함 여부, OS·Android API 호환성을 대조한다. 스토어 제출 규칙은 바뀔 수 있다. 로컬에서 실행된다는 사실로 제출 요건 충족을 판단하지 않는다.

### 본인 Quest Pro에 설치해 확인하는 순서

다음은 향후 테스트 순서다. 등록·약관 동의·설정 변경·설치를 실행하지 않았다.

1. 위 조건을 충족한 계정으로 기기와 휴대폰의 Meta Horizon 앱을 페어링한다. 앱에서 해당 Quest Pro의 헤드셋 설정으로 들어가 Developer Mode를 켠다. USB-C **데이터** 케이블로 개발 컴퓨터와 연결하고 기기 설정의 Developer에서 MTP Notification을 확인한다. 헤드셋에 표시되는 USB 디버깅 승인은 신뢰하는 컴퓨터에만 허용한다. Windows에는 Oculus ADB 드라이버가 추가로 필요하다. [Meta Device Setup](https://developers.meta.com/vr/documentation/native/android/mobile-device-setup/)
2. Unity의 [Build Profiles](https://developers.meta.com/vr/documentation/unity/unity-deploy-and-test/)에서 Meta Quest 대상과 장면을 선택해 서명된 Android APK를 만든다. [Meta의 Unity 배포 지침](https://developers.meta.com/vr/documentation/unity/unity-prepare-for-publish/)에 맞춰 IL2CPP·ARM64로 시험할 것을 권한다. 직접 연결한 Pro를 Run Device로 지정해 Build and Run을 선택하면 다음 단계의 수동 설치를 생략할 수 있다. 로컬 테스트에는 디버그 서명을 쓸 수 있다. 배포용 키와 구분하고 업데이트 시 서명 호환성을 유지한다. [Android 앱 서명](https://developer.android.com/studio/publish/app-signing) · [Meta 배포용 매니페스트](https://developers.meta.com/vr/resources/publish-mobile-manifest/)
3. [Android SDK Platform-Tools 또는 Meta VR Developer Hub(MVDH) 내장 ADB](https://developers.meta.com/vr/documentation/native/android/ts-mqdh-basic-usage/) 중 하나를 사용한다. MVDH 내장본을 터미널에서 쓰려면 전체 경로를 지정한다. `adb devices`에서 올바른 기기가 `device`로 보이는지 확인하고 [`adb install <APK_PATH>`](https://developers.meta.com/vr/documentation/native/android/ts-adb/)로 설치한다. GUI를 원하면 [MVDH의 Device Manager → Apps → Add Build](https://developers.meta.com/vr/documentation/native/android/ts-mqdh-deploy-build/)로 기기에 직접 설치한다. 동일 앱을 덮어쓸 수 있으므로 PoC에는 고유 패키지명을 권한다.
4. [Meta 배포 정책](https://developers.meta.com/vr/policy/distribution-options/)은 Meta Horizon 앱 설정에서 Unknown Sources 허용을 안내한다. [기기 직접 설치 가이드](https://developers.meta.com/vr/documentation/native/android/ts-mqdh-deploy-build/)는 헤드셋의 [Library → Unknown Sources](https://developers.meta.com/vr/documentation/android-apps/enable-developer-mode/)에서 실행하도록 안내한다. 첫 설치 전에는 탭이 보이지 않을 수 있다. 실제 OS의 메뉴 위치를 확인한다. 케이블을 분리한 뒤에도 자체 렌더링, 재실행, 일시중지·복귀, 데이터 로딩을 시험한다.

**배포 범위** — 개인 기기에 직접 설치할 때는 스토어 업로드·심사가 필요 없다. [사이드로드](https://developers.meta.com/vr/policy/distribution-options/)는 SDK 약관을 지켜야 하고 스토어 자동 업데이트를 받지 못한다. [ADB로 설치한 앱은 Cloud Backup 대상에서도 제외된다](https://developers.meta.com/vr/documentation/native/android/ts-adb/). 추후 타인에게 [테스트 링크를 제공](https://developers.meta.com/vr/essentials/metavr-share-builds/)하려면 Meta 서버 업로드·릴리스 채널·배포 약관이 관여한다. 이 링크는 만 18세 이상 Meta 계정이 필요하고, 한국 수신자는 앱에 GRAC 비성인 등급이 있어야 참여할 수 있다. 이 조건은 링크 공유에 해당한다. [스토어 공개](https://developers.meta.com/vr/resources/publish-submit/)에는 별도로 앱 등록, VRC 충족과 심사가 필요하다.

## 조작과 이동 설계

[Meta 이동 지침](https://developers.meta.com/vr/design/locomotion-best-practices/)과 [사용자별 이동 설정](https://developers.meta.com/vr/design/locomotion-user-preferences/)을 기준으로 두 경로에 같은 조작을 제안한다.

| 단계 | WebXR | 네이티브 OpenXR | 공통 확인 |
|---|---|---|---|
| 고정 관찰 | 런타임의 양안 카메라와 머리 위치·회전 사용 | XR 리그와 추적 공간 사용 | 앉기·서기, 고개 회전과 몸 기울이기, 재중심화 후 눈높이. 자동 회전·머리 흔들림 효과는 끈다. |
| 지점 이동 | [대상 광선과 손잡이 좌표](https://threejs.org/docs/pages/WebXRManager.html)를 구분한다. 컨트롤러 광선과 `select`로 이동 지점을 고른다. | OpenXR의 조준 자세와 선택 액션을 연결한다. | 미리 정한 두 지점만 허용하고 도착지의 바닥·가림·데이터 준비를 확인한 뒤 짧게 페이드한다. 실패하면 현 위치를 유지한다. |
| 방향과 UI | 입력 소스와 매핑을 확인해 스틱 동작을 연결한다. DOM 버튼은 장면 내 표식으로 옮긴다. | 입력 액션과 월드 공간 UI를 사용한다. | 예시로 30° 단위 회전을 현재 머리 중심에 적용한다. 좌우 손, 중립 복귀, 연결 해제, 정지·복귀, 시스템 메뉴를 시험한다. |
| 선택적 연속 이동 | 기존 [경로 샘플링](../src/walk-playback.js)으로 부모 그룹만 옮긴다. | 경로 좌표를 읽어 이동과 충돌 판정을 이식한다. | 속도 조절과 즉시 정지를 제공한다. 경사·교량·터널은 따로 시험한다. 자동 산책과 부드러운 회전은 사용자가 선택할 때만 켠다. |

[건물 우회](WALK-COLLISION.md)는 지상 윤곽을 기준으로 경로를 보정한다. 차양·나무·차량·보도·통제 구간까지 보장하지 않는다. `floorHeight`도 상세 지형 삼각형을 찾는 함수이므로 다리 위 보행면이나 실내 층을 자동 판정할 수 없다. 바닥이 준비되지 않으면 진입·이동을 보류한다. 실제 공간의 경계는 유지하고 불편함이 느껴지면 즉시 중단한다.

## 성능과 메모리 판단 기준

**기기 수치와 실행 목표를 구분한다.** [Meta의 주사율 목록](https://developers.meta.com/vr/documentation/native/android/ts-systemproperties/)상 Quest Pro는 72·80·90 Hz다. 화면 갱신마다 새 프레임을 그린다고 가정하면 한 프레임은 각각 약 13.89·12.50·11.11 ms(1,000 ÷ Hz)다. 이는 합성 여유 등을 포함한 시간 간격이다. [브라우저 프레임률 API](https://developers.meta.com/vr/documentation/web/webxr-frames/)가 제공되면 `session.frameRate`와 `supportedFrameRates`를 기록한다. 특정 기본값이나 지원 모드, 달성 FPS를 전제하지 않는다. 72 Hz를 선택할 수 있으면 첫 비교 목표로 삼고 그 외에는 실제 선택된 모드를 따른다.

| 점검 | WebXR | 네이티브 |
|---|---|---|
| CPU·GPU | 워커 해제·파싱 뒤에도 주 스레드에 메시 생성, 캔버스 그리기, GPU 업로드가 남는다. 양안에서 드로 콜·정점·픽셀 비용을 따로 본다. [WebXR 성능 측정](https://developers.meta.com/vr/documentation/web/webxr-perf-workflow/) | 미리 구운 메시, 인스턴싱, 가시성 제거와 업로드 분산을 제어하기 쉽다. 같은 모바일 GPU에서 두 눈을 렌더링하며 엔진 자체 비용이 생긴다. 이식만으로 속도 향상을 약속할 수 없다. |
| 메모리 | 탭의 사용 가능량은 미확인이다. JS 힙, 디코딩한 이미지·캔버스, 워커, 렌더 타깃, GPU 자원을 함께 본다. 탭 재로드·WebGL 컨텍스트 손실도 기록한다. | Meta가 제시한 [Quest Pro 앱 PSS 한도](https://developers.meta.com/vr/essentials/memory-ram/)는 **4.4 GiB**다. 공유 메모리를 비례 배분한 프로세스 지표이며 브라우저 탭 예산으로 쓸 수 없다. 여유를 두고 피크와 반복 이동 후 회수 여부를 본다. |
| 측정 수단 | 개발자 모드 없이 XR 프레임 간격, `renderer.info`, [스트림 진단](../src/metro-debug.js)을 기록하는 방식을 우선한다. 원인 분석이 필요하면 별도 USB 승인 후 DevTools로 CPU·GC·네트워크를 본다. | [OVR Metrics Tool](https://developers.meta.com/vr/documentation/unreal/ts-ovrmetricstool/)로 앱 FPS, GPU 시간, stale frame, 발열·스로틀링을 확인한다. PSS와 [logcat의 메모리 종료 기록](https://developers.meta.com/vr/documentation/unreal/po-memory-ram/)도 대조한다. |

[현재 스트리머](../src/metro-stream.js)는 초기 CSS 폭 760 px 이하에서 워커 2개·주변 3개·캐시 96 MiB, 그 외에는 4개·8개·256 MiB다. 상세 칸 상한은 각각 20·44개이고 전망은 6·12개다. 초기 폭은 헤드셋의 성능 지표가 아니다. `streamMemory`는 주로 조각의 속성·인덱스·인스턴스·텍스처·마스크 추정치다. 앱 총량이나 강제 상한으로 사용하지 않는다. 생성 중 3 ms 검사도 첫 메시 하나의 긴 작업까지 차단하지 못한다.

**첫 실험 설정 제안** — 별도 XR 모드에서 기존 걷기의 LOD 3 강제와 CSS 폭 기준을 분리한다. 주간 고정, 중심 상세 1칸과 주변 저상세, 워커 1개부터 시작한다. [현재 거리 상세](../src/metro-detail.js)의 1,024 px 지면을 512 px로 제한해 비교하고 차량·보행자·[동적 그림자](../src/building-shadows.js)·수면 효과·원거리 장식을 차례로 제외한다. 화면의 체크 해제가 생성 비용까지 줄이는지 별도로 본다. 머리 추적은 매 프레임 유지한다. 해상도만 낮춰 좋아지면 픽셀 비용, 로딩 때만 멈추면 생성·업로드, 정지 중 CPU가 높으면 드로 콜과 갱신 빈도를 먼저 조사한다. XR 해상도는 창의 픽셀 배율과 구별해 [세션 시작 전 프레임버퍼 배율](https://threejs.org/docs/pages/WebXRManager.html)을 바꿔 비교한다.

## 단계별 PoC와 진행 판단

아래 수치와 순서는 **제안한 내부 시험 기준**이다. 스토어 심사 기준이나 실측 결과가 아니다.

| 단계 | 다음에 할 일 | 다음 단계로 가는 조건 |
|---|---|---|
| 0. 대조군 | Pro의 OS·Browser 버전, 사용 가능한 컨트롤러와 네트워크를 기록한다. 기존 걷기·전망대 URL을 패널로 열어 기준 장면을 정한다. | 지형·건물·도로가 뜬다. 실패하면 먼저 워커, 경로, gzip, 메모리 문제를 구분한다. |
| 1. 세션 | 독립 테스트 URL에서 기본 도형과 바닥으로 XR 진입·거절·종료를 시험한다. | 두 눈의 시차와 머리 6자유도 추적이 맞고 종료 후 평면 조작이 복원된다. 실패 시 브라우저 지원·HTTPS·권한 문제부터 분리한다. |
| 2. 서울 한 지점 | 경의선숲길 첫 점 근처의 상세 지면과 건물을 준비해 서서 또는 앉아서 둘러본다. | 눈높이 중복, 바닥 관통, 한쪽 눈 누락, 회전 시 검은 영역이 없다. 여기까지가 최소 PoC다. |
| 3. 이동과 부하 | 인접 칸의 두 번째 지점을 추가하고 왕복한다. 이어 고밀도 도심과 남산 고정 전망을 따로 시험한다. | 타일 경계·급회전·통신 지연에도 이동이 안전하게 보류되거나 완료된다. 반복 후 메모리가 계속 늘지 않는다. |
| 4. 경로 결정 | 조건을 맞춰 웹을 최적화한다. 목표 미달이나 필수 오프라인 요구가 남으면 같은 한 지점만 Unity APK로 만들어 직접 설치·비교한다. | 같은 장면·가시 거리·실제 주사율·유사 렌더 해상도에서 개선이 재현되는지 본다. 웹이 충분하면 포팅을 보류한다. |

**실기 기록지** — 각 후보에서 데이터·앱 버전, OS/브라우저 또는 엔진·SDK, 활성 주사율과 눈별 해상도, 레이어·LOD·워커·캐시, 네트워크와 측정 도구 상태를 함께 적는다. 최초 로드와 재방문을 구분해 첫 정상 화면까지의 시간, 정지·회전·이동별 프레임 간격 p50/p95/p99, 갱신 주기를 놓친 구간, CPU/GPU 시간, 메모리 피크, 발열과 착용감을 남긴다. 브라우저 콜백 간격만으로 실제 표시 FPS나 재투영을 확정하지 않는다. 측정할 수 없는 값은 미측정으로 둔다.

세션 진입·종료 3회, 두 지점 왕복 10회, 15분 이상 연속 사용을 첫 회귀 시험으로 권한다. 절전·복귀, 컨트롤러 재연결, 네트워크 단절 후 복구도 확인한다. 지속적인 프레임 누락, 검은 화면, 앱 종료, 불편감이 있으면 범위 확장을 멈추고 해당 장면부터 줄인다. 데스크톱 에뮬레이션과 PC Link 결과로 Quest Pro 단독 실행 판정을 대신하지 않는다.
