# 용암동 구현 인계

## 목표

청주 용암동의 실제 도로와 건물을 바탕으로 걸을 수 있는 가상 동네를 만들고 `yj-yu/yongam-rpg`에서 독립적으로 배포한다. 검토한 구현과 공개 배포를 `yj-yu/univ-rpg` 허브의 도시 사례에 연결한다.

## 구현

- 정적 HTML/JS 앱, 공식 MIT Three.js를 로컬 포함
- 실제 OSM 지물과 근거가 있는 장소 데이터
- 최초 진입부터 원근 보행, 개관 전환, 장소 검색과 선택, 안전한 인근 길에서 보행, 건물 충돌
- 한국어/영어, 키보드/터치, 달리기와 점프, 입력 해제, 기기 내 위치 저장
- WebGL 기본 원근 장면. 지원되지 않으면 동일한 Three 장면을 CPU로 원근 렌더링하고, 두 렌더러 모두 실패할 때만 `app.js`의 정적 SVG 지도와 장소 목록을 제공
- 말로 쓰는 기여 예시, Issue 양식, PR과 실제 반영 크레딧 절차
- 원자료 압축본과 재현 가능한 변환 및 검증

## 정확성

공식 학교 지도 대표점 3개와 OSM 대조 위치 6개를 쓴다. 큰사랑약국은 공식 주소만 확인되어 `coordinates: null`이며 마커를 만들지 않는다. 103동은 `way/452961491`에 별도 근거로 연결했다. 주공1/2단지의 합쳐진 OSM 부지와 중학교 중복 태그 경고를 보존한다.

지면은 평면, 미확인 건물 높이는 9m 표현이다. 확인한 OSM 높이/층수를 우선 적용한다. 공식 도서관 지상 층수는 별도 장소 자료에 기록하며, 실제 건물 외곽과 대응을 확인한 경우에만 형상 높이에 적용한다. 전 구간 거리뷰, 표고나 출입구를 모두 확인했다고 주장하지 않는다. 공개 사진은 관찰 근거로만 사용하고 자산으로 복제하지 않았다.

## 기록

실제 브라우저 QA와 배포 확인 결과를 아래에 기록한다. 코드 검사, 브라우저 확인, Git 푸시와 공개 배포를 구분한다.

## 2026-12-04 이전 Canvas 구현의 확인 기록

다음은 원근 장면으로 전환하기 전의 기록이다. 현재 기본 장면과 최종 터치 입력의 검증 결과로 사용하지 않는다.

- 이전 Canvas 지도 보행: 실제 도로와 건물 표시, 103동 선택, 안전한 길에서 보행 시작, 키보드에 따른 좌표 변화 확인.
- 한국어/영어 전환, 기여 대화상자, 예시 복사 후 성공 안내 확인.
- 새로고침 전후 보행 위치 36.61428 N / 127.50869 E가 동일하게 복원됨을 확인. 이는 QA용 공개 경로 좌표이며 실제 사람의 위치가 아니다.
- 390px 한국어와 320px 영어 화면에서 가로 넘침 없음. 작은 화면의 영문 탐색 버튼 겹침을 수정했다. 최종 터치 이동 버튼은 다시 확인할 항목이다.
- 실제 9개 장소 도착, 건물 및 물 충돌, 실제 다리 11곳 통과는 지리/API 검사로 확인.
- 60/10/5/4fps에서 2초 동안 5.4m 이동하는 API 검사 통과. 최신 인물 표현과 시간 보정은 최종 브라우저 재확인 대상이다.
- 당시 WebGL 경로는 작업 브라우저의 GPU가 비활성화되어 실제 렌더링 검증을 완료하지 못했다.

## 현재 기본 구현

사용자는 관악/KAIST처럼 3D 거리 안에서 걷는 구현을 명확히 요구했다. `app.js`는 `scene.js`의 원근 세계를 호출하고 `setMode('walk')`로 시작한다. GPU가 없으면 같은 장면과 카메라를 CPU 렌더러로 표시한다. 모바일 이동 버튼과 점프 버튼을 연결했다. `scene-map.js`는 현재 앱에서 호출하지 않는 이전 코드다. 최종 복구 화면은 `app.js`에서 실제 지도 자료로 그리는 정적 SVG이며 보행 기능을 대신하지 않는다.

공개 저장소는 `yj-yu/yongam-rpg`, 실행 주소는 `https://yj-yu.github.io/yongam-rpg/`다. 코드 푸시, Pages 성공 실행, 공개 주소의 실제 동작 및 허브 등록은 각각 확인한 기록으로 구분한다.

## 최종 원근 장면 QA와 배포 기록

실제 원근 장면과 공개 실행의 관찰은 아래 기록을 따른다. 작업 브라우저에서 확인한 CPU 경로와 GPU가 필요한 WebGL 경로를 구분하며, 실제로 확인하지 않은 WebGL 렌더링의 완료를 주장하지 않는다. 허브는 검토한 전체 SHA, 해당 SHA의 성공한 Pages 실행 URL과 관찰한 공개 실행 주소를 함께 기록한다.

## English status

The current app starts in the street-level perspective scene through `scene.js` and `setMode('walk')`. It uses WebGL where available and renders the same scene through the CPU fallback otherwise. Touch movement and jump buttons are connected. The older `scene-map.js` is not used by the app; the last recovery view is the static SVG map in `app.js`.

The public repository is `yj-yu/yongam-rpg`, and the public app is at `https://yj-yu.github.io/yongam-rpg/`. Perspective-scene browser QA, code push, Pages deployment and hub registration each have separate observed records below or in the hub review. The earlier Canvas checks above do not verify the new default renderer. CPU observations do not establish WebGL device verification, and a URL alone is not evidence of a successful deployment.

## 2026-12-04 최종 원근 장면 확인

- 실제 브라우저에서 기본 3인칭 3D 거리 장면, 캐릭터, 외벽, 원근과 앞뒤 가림을 확인했다. 드래그 및 Q/E 회전과 키보드 이동에 따라 장면과 좌표가 바뀌었다.
- 용암주공1단지 103동을 검색해 선택하고 가까운 공개 길에서 걸었다. 동네 보기 전환 시 같은 건물과 길의 입체 개관을 확인했다.
- 마지막 보행 위치 36.61428 N / 127.50871 E를 새로고침 후 복원했다. 이는 가상 플레이의 QA 좌표이며 사람의 실제 위치가 아니다.
- 한국어/영어 화면과 최종 390px 한국어 및 320px 영어 레이아웃을 확인했다. 가로 넘침은 없었다. 모바일 이동 버튼을 누르는 동안 좌표가 변하고 해제 후 멈췄다. 점프 버튼을 누른 직후 캐릭터가 지면 표식 위로 떠오른 장면을 확인했다.
- 불투명 면의 삼각형 틈 보정 후 캐릭터에 나타나던 밝은 선이 사라졌고, 근거리 외벽의 색과 창 모듈이 표시됐다. 창 배치는 실제 외벽을 확인한 기록이 아닌 양식화된 그래픽이다.
- 실제 실행 캡처는 `docs/images/yongam-walk.jpg`, `docs/images/yongam-overview.jpg`다. 로컬 미리 보기에서 현재 소스를 실행해 얻은 이미지이며 생성 이미지가 아니다. © OpenStreetMap contributors 표시를 포함한다.
- 작업 브라우저는 그래픽 가속을 제공하지 않아 같은 Three 장면을 CPU로 그리는 경로를 확인했다. 실제 WebGL 장치에서의 그림자와 프레임 속도는 확인하지 않았다.
- `npm run check`, `npm test`, `npm run inventory`, `npm run build` 통과. 기하 검사는 실제 9개 장소 도착과 건물/물 충돌, 다리, 카메라 벽 차단, 저장 복구를 포함한다. 모든 건물을 사진과 대조한 검사는 아니다.
- GitHub CLI 인증과 저장소 생성, Pages의 `build_type: workflow` 설정을 완료했다. 공개 릴리스의 소스 SHA 및 Pages 실행은 허브의 `worlds.json`과 `docs/YONGAM-REVIEW.md`에서 실제 확인한 값으로 연결한다.

## 공개 실행 후 마무리

`91dea7a4dd40b218bf2ba7c4c7cc38189a1bbd2e`의 [Pages 실행](https://github.com/yj-yu/yongam-rpg/actions/runs/47296624426)이 성공했고, 2026-12-04 08:30 UTC에 공개 주소 `https://yj-yu.github.io/yongam-rpg/`에서 실제 3D 보행 시작, 103동 검색과 이동, Q 회전과 W 이동을 확인했다. 확인한 경로는 CPU 원근 렌더러다.

이 확인에서 망골공원 시작 위치의 두꺼운 장소 표식이 캐릭터를 가리는 문제가 보여, 장소 원기둥은 동네 보기에서만 표시하도록 수정했다. 보행 중에는 장소 이름과 캐릭터 아래의 얇은 링을 사용한다. 이 후속 변경의 소스 및 배포 검증은 허브의 검토 기록에 해당 SHA로 남긴다.

## WORLD RPG 실지형 및 아파트 입면 적용 후보

2026-12-04: WORLD template `07bcdc04f91ebbb3dc9e99a1af90a6505321f781`, RPG Core `f036451861b7f68332f740b1bb9bd9031fddf57a`. [Template 검증](https://github.com/yj-yu/world-rpg-template/actions/runs/47360394740)이 성공하여 해당 버전을 기본 Pages 빌드에 고정한다. 실제 외곽 DEM을 이어 붙이고 기존 지형 표본을 유지한다. 주공1단지 101~105동의 공개 층수 요약과 OSM ID를 연결하고, 미터 높이는 층당 3m로 추정한다. 나머지 대형 아파트의 15층은 시각화 기준이며 건물별 실측 정보가 아니다. 발코니, 난간, 옥상 설비는 직접 생성한 재사용형 절차 에셋이다. 이전 버전은 `/legacy/`에 보존한다. 새 Pages 실행 성공 및 공개 화면은 별도 확인한다.

## WORLD 상권 적용 후보

Template 7784fa7e3f915f2101a9ef7d52583f25c8fdd223, RPG Core 97df1869b6c165545002ca39b7f2539107561c66. [Template test 47364304076](https://github.com/yj-yu/world-rpg-template/actions/runs/47364304076) passed 16 fixtures, desktop/mobile browser tests and source checksum. 2,106 dated shop records (2,065 SEMAS June 2025; 41 OSM), 227 unique footprint matches, 1,879 unmatched, 118 illustrative frontage candidates, 46 eligible buildings; two buildings with illustrative storefronts near spawn in QA. No observed real storefront faces or current opening status established. This release pin repeats QA before publishing; verify Pages separately. Preserve legacy and original evidence.

## 2026-12-05 WORLD 도로와 거리 에셋 적용 후보

Template `2f10c8a9c201bc3b147edbedb4e87de044824780`, RPG Core `db34579f13b2514095555bad964c8bccb7e9b834`. [Template QA 47368141145](https://github.com/yj-yu/world-rpg-template/actions/runs/47368141145) succeeded: 20 fixtures, staged DEM, assembly and desktop/native touch browser checks. All 1,604 road records were exact-geometry joined; 1,538 road/path surfaces rendered. Near spawn: 12,914 detail triangles, 1,248 marking strips, 3,322 m of decorative kerbs, six licensed CC0 model types and 77 instances, zero flagged placement conflicts in smoke tests. The report has only 10 tagged lane counts and 14 tagged surfaces, zero tagged widths; 41 bridges, 10 tunnels, one other layered road are unresolved in 3D. One crossing node was mapped but no uniquely matched marked crossing was eligible for paint. No independent street-view survey, exact widths, actual lamp/bench locations or real-device FPS is asserted. This release repeats browser tests before deployment and preserves the previous independent runtime at /legacy/. New Pages outcome pending.

한국어: 검증된 도로 렌더러, 지형 밀착 차선과 연석, 관악의 허가된 거리 소품을 적용한다. 도로 폭과 대부분 포장 속성은 추정이며 교량/터널과 실제 거리뷰 비교는 후속 조사 대상이다.

## 방향별 차로 및 차선 렌더링

2026-12-05 KST: WORLD 0aebf794102e2a358e3320d9f48f64188c7e3ca5 / Core 7bd651ee435aaf9398d6d7be729bc916a5c18830. [Template QA](https://github.com/yj-yu/world-rpg-template/actions/runs/47373131156) passed 21 fixtures and desktop/mobile rendering. The 1,453 vehicle roads are exported for audit; only 10 have usable OSM lane counts, 1,443 remain illustrative defaults. Directional lane and shared-center-lane layout fixtures passed. Official road dataset and independent street-view review are outstanding. Pages release is gated on the existing browser smoke tests. Do not claim all real lanes matched.

## 2026-12-05 WORLD 보행환경 및 미니맵 개선 적용

Previous directional-lane release 07ffc9fb8fe6834dd1f7f030122f0efaf317562c succeeded in Pages run 47374561404. Advance the template pin to f90c0de01c7d1ee4460a9f9c6040d8bc0f1ecdcf, retaining core 7bd651ee435aaf9398d6d7be729bc916a5c18830. [Exact candidate stage QA](https://github.com/yj-yu/world-rpg-template/actions/runs/47422426600) completed successfully (21 Python fixtures, assembly and JS syntax, desktop and native touch browser smoke). Four original input blobs (OSM XML gzip, both relation gzip files, places.json) match the QA source 1588e8960160b70a442c48a4be0820ffdb000033 exactly. Runtime logs on both browser sizes: 1,538 of 1,538 eligible roads painted, 1,217 marking strips, 3,239 m decorative kerbs, 34 marking and 24 kerb candidates rejected by clearance screening, 75 CC0 props across six types with no flagged placement overlaps. The new candidate includes the previously verified sidewalk clearance and minimap continuity patches, and junction/kerb ribbon clearance. Pin, release notice and city-build provenance changed together; legacy remains available and the existing release repeats all browser gates. No new workflow or source-data mutation. Public rollout result pending; no street-view observation, surveyed dimensions, 3D deck elevations, real-device FPS or visual comparison claimed.

한국어: 도로 장식물의 교차로 침범을 줄이고 보행 공간을 확보하며 긴 도로의 미니맵 표시와 목적지 방향 표시를 개선한 검증된 템플릿을 적용한다. 도로 폭, 실제 소품 위치 및 교량 높이 등의 추정 범위는 유지한다. 기존 공개판은 이번 배포의 검사 성공 전까지 유지된다.

## 2026-12-05 WORLD 도로 갱신 성능 개선 적용

Previous release 2398b177f729b46f39a4efcdf79301184ec120f4 completed successfully in [Pages run 47432846325](https://github.com/yj-yu/yongam-rpg/actions/runs/47432846325), including build and deploy. Advance the template pin to bfdd24985b6c15f39a050808f6df33f1547f228f, retain core 7bd651ee435aaf9398d6d7be729bc916a5c18830. [Exact template QA 47441472517](https://github.com/yj-yu/world-rpg-template/actions/runs/47441472517) completed successfully: 21 Python fixtures, actual map/DEM staging, assembly, JavaScript checks and desktop/native Chromium touch smoke tests (including indexed road candidate comparisons). The four source input blobs (OSM XML gzip, both relation gzip files and places.json) match staged source 1588e8960160b70a442c48a4be0820ffdb000033 exactly. All three template revision references in the release script updated together; no new workflow. The release repeats syntax and browser checks before publishing, preserving /legacy/. The template optimization reuses the existing occupancy grid and preserves selected strip positions and dash phase. Previous local candidate comparison counted 92.3% fewer distance candidates and 54.0% fewer strip candidates; these are not device FPS measurements. New Pages outcome must be verified separately. No street-view comparison, measured road width or surveyed bridge elevation established.

한국어: 검증된 도로 검색 및 차선·연석 갱신 최적화판을 용암 기본 엔진에 적용한다. 실제 모바일 기기 FPS 측정 및 거리뷰 대조는 미완료이며 기존 원자료와 Classic 버전은 보존한다.

## 2026-12-05 WORLD street-prop locality rollout

Previous release 52db9c5484f07544e480ed05b5a68022bf1e0952 succeeded in [Pages 47450214335](https://github.com/yj-yu/yongam-rpg/actions/runs/47450214335). Advance only the template revision to 07ee1e25db0be50bcf6a6da85cebd754b91a94e0; retain RPG Core 7bd651ee435aaf9398d6d7be729bc916a5c18830. [Exact template staging 47457366462](https://github.com/yj-yu/world-rpg-template/actions/runs/47457366462) succeeded: 21 core fixtures, real-map/DEM staging, city assembly, JS syntax and desktop/native Chromium touch smoke tests. All four original input Git blobs (OSM XML gzip, two relation gzip files and places.json) match staging source 1588e8960160b70a442c48a4be0820ffdb000033 exactly. Existing street-prop placement now uses exact segment distance rather than midpoint culling and retains chainage and clearance rules. Three release pin references updated together, no workflow changes; the existing release repeats browser gates before publishing and retains /legacy/. New Pages result is separate from staging. Prop locations are illustrative, not surveyed; no street-view comparison, measured road dimensions, bridge elevations, real-device FPS or matched visual captures established in this round.

한국어: 긴 도로 및 보행로의 가까운 구간이 거리 소품 후보에서 빠지던 문제를 개선한 검증판을 적용한다. 원자료와 기존 Classic 판은 보존한다. 신규 공개 배포 성공 여부는 별도 확인한다.

## 2026-12-05 안정성 우선: 공용 메뉴 ID 수정판 반영

Previous Pages run 47464321461 completed successfully. WORLD 6d661b92fdadffa1b1db7357128121533f8d369f passed the complete existing staging workflow 47465077449: 21 core tests, pinned asset verification, actual source map/DEM staging, assembly, JS checks, and desktop/mobile Chromium smoke including real menu registration, duplicate ID prevention and click delivery. All four original map input blobs match the staging source exactly. Advance the three template pin references together; retain RPG Core 7bd651ee435aaf9398d6d7be729bc916a5c18830 and the existing release gate and /legacy/ fallback. No new features or map data changes. Public release still requires its separate Pages result. No real-device performance or every interaction certified.
