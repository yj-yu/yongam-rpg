# 청주 월드 인계

## 2026-12-12 청주 보행

- 사이트 첫 화면인 `cheongju/`에만 적용했다. `yj-yu/koreaworld-rpg@f67a6b78f0dd71a148aa6da6645ca209172765f5`에서 `public/npc/npc-geo.js`와 `public/data/npc/templates.json`의 `ui.gl`을 복사했다. CC0 시민 묶음에서 성인 모델 다섯 개와 해당 뼈대 행만 골랐다. 출처와 해시는 `public/models/citizens/manifest.json`, 코드 고지는 같은 폴더의 `LICENSE-Koreaworld.txt`에 있다.
- 청주에는 원본의 서울 일정표와 전역 런타임이 없어 `src/citizens.js`로 기존 Vite 로더와 청주 타일을 연결했다. 시민은 화면에 그린 보도 구간을 왕복하는 가상 인물이다. 수면과 차도, 건물 진입을 막고 플레이어와 시야가 통할 때만 인사한다. 원자료와 이전 두 판은 그대로다.
- 루트에서 `npm run check`, `npm test`, `npm run build`가 통과했다. 청주 폴더에서 `node --test tests/citizens.test.mjs` 네 건과 `npm run build -- --base=./`가 통과했다. 로컬 Chromium에서 망골조각공원 시작 시민 수(일반 20명, 모바일 8명), 걷기와 정지, 한 번 인사, 고공 숨김을 확인했다. 외부 Pretendard CSS 요청은 실패해 대체 글꼴로 확인했다. 전체 배포는 별도 확인한다.

## 지금 상태 (2026-12-06)

용암동만 다루던 판의 개발이 느려져, 사용자 요청으로 청주 시가지 전체를 `yj-yu/city`(관악구 3D 월드, 53b82f3) 방식으로 다시 만들었다. 사이트 맨 위가 청주 월드다.

- `/` 청주 월드: `cheongju/` (Vite + Three.js). city 엔진을 복사해 청주 자료와 타일 스트리밍만 바꿨다.
- `/yongam/` 그전 용암동 WORLD 엔진 판: `tools/build-world-release.sh`가 고정 SHA로 그대로 만든다.
- `/legacy/` 처음 판(정적 앱, 이 저장소 뿌리의 `app.js` 등).

배포는 `.github/workflows/pages.yml`: 검사와 테스트 → `build-world-release.sh` → `build-cheongju-release.sh`(용암동 판을 `yongam/`, 처음 판을 `legacy/`로 옮기고 청주 빌드를 맨 위에 둔다).

## 청주 월드 구조

- 범위: 위도 36.56~36.70, 경도 127.35~127.54 (`cheongju/scripts/site.mjs`). 원점 36.630, 127.445. x 동쪽, z 남쪽, 미터.
- 자료: 건물 42,706채, 길 15,892개. `public/data/world.json`은 머리(경계, 개관 도로, 장소, 캠퍼스), `public/data/t/<i>_<j>.json`은 1km 타일 442장. 지형 `height.bin`, 바닥 `cover.bin`은 20m 격자.
- 실행: 반경 1.9km(휴대폰 1.3km, 높이 날면 더 넓게) 타일을 한 프레임에 하나씩 짓고 멀어진 것은 버린다. 재질은 타일끼리 공유한다.
- 캠퍼스 붙이기: 충북대(`cbnu-rpg`), 교원대(`knue-rpg`) 장면에서 캠퍼스 안의 고정된 것만 GLB로 내보내 실제 자리에 놓는다(`public/campus/*.glb`, 1.6km 안에 들어오면 지연 로드). 캠퍼스 안의 OSM 건물과 길은 빼고 땅 높이는 RPG 땅에 맞춘다. 안에 들어가면 학교 RPG로 가는 링크가 뜬다.
- 용암동 장소는 `data/places.json`에서 읽는다(좌표가 확인된 것만). 시작 자리는 망골조각공원, `?at=위도,경도`로 바꿀 수 있다.
- 휴대폰: 거친 포인터나 `?gfx=low`면 그림자 끔, 화소비 1, 나무 적게, 터치 스틱과 단추. 영어는 `?lang=en`.

## 자료 다시 만들기 (`cheongju/`)

1. `python3 scripts/fetch-osm-api.py` (OSM API `/map`, 0.02도 칸). Overpass가 되면 `node scripts/fetch-osm.mjs`도 된다.
2. `node scripts/fetch-terrain.mjs` (AWS Terrarium z14).
3. `node scripts/fetch-overture.mjs` (DuckDB). 클라우드 세션에서 DuckDB 확장이 안 깔리면 pyarrow로 Overture S3 parquet을 bbox 통계로 걸러 `raw/overture/buildings.json`에 같은 형식으로 쓴다.
4. 캠퍼스 다시 뽑기(학교 장면이 바뀌었을 때만): `node tools/campus-serve.mjs <학교폴더> raw/campus <포트>` 후 `node tools/campus-export.cjs <포트> <id>`, 그다음 `npx gltf-transform optimize raw/campus/<id>.glb public/campus/<id>.glb --compress meshopt --texture-size 512`. three r160 예제 폴더가 필요하다(`THREE_JSM`).
5. `node scripts/build-data.mjs`.

`raw/`, `node_modules/`, `dist/`는 커밋하지 않는다.

## 확인한 것과 안 한 것

- 2026-12-06 Playwright(Chromium, SwiftShader)로 데스크톱과 Pixel 7 크기에서 확인: 3초쯤 뒤 준비 완료, 데스크톱 타일 20장 그리기 호출 약 270, 휴대폰 13장 약 110. 걷기 120틱 8.4m, 운전 73m, 터치 스틱 이동, 날기, 두 캠퍼스 GLB와 링크 표시. `tools/smoke.cjs`가 걷기와 운전 확인.
- 실제 휴대폰, GPU 장치에서의 프레임 속도는 재지 않았다.
- 건물 높이는 OSM, Overture 값이 없으면 추정이다. 외벽은 양식화된 표현이다.

## 거리뷰 대조 (2026-12-06)

카카오 로드뷰를 눈으로만 보고(이미지는 저장하거나 쓰지 않음) 같은 자리, 같은 방위의 게임 화면과 비교했다. 도구 `tools/streetshot.cjs`(지점 목록이 안에 있다).
- 월평로(용암초 앞): 양옆 플라타너스 가로수 → 보조도로 이상 큰길 보도 바깥에 11 m 간격 가로수(`buildStreetTrees`).
- 성안길(북문로1가): 붉은 블록 포장 보행자 거리, 4~6층 상가 빼곡 → `highway=pedestrian`을 8 m 붉은 포장으로, 건물이 많은 곳의 길가와 블록 안 빈터를 낮은 상가 상자로 채움.
- 충북대 개신동: 붉은 벽돌 건물 → 캠퍼스 GLB 외벽에 학교 RPG의 외벽 묶음(4x4) 칸 고르기 셰이더를 다시 붙임.
- 흥덕구 신전동 외곽: 논, 낮은 숲 언덕, 비닐하우스 → 건물이 드문 빈 칸을 논밭, 둘레보다 20 m 넘게 솟거나 가파르면 숲으로.

## 다음 할 일

- 원도심 블록 안쪽은 OSM, Overture 건물이 적어 상자로 채웠다(자리는 추정). 공공 건물 자료(국토부 GIS건물통합정보)를 쓸 수 있으면 바꾸기.
- 대청호와 무심천 물 표현, 아파트 단지 외벽 다듬기.
- HUD의 동 이름이 가장 가까운 동 이름표 기준이라 경계에서 틀린다. 행정동 경계 자료로 바꾸기.
- 청주대, 서원대, 청주교대 등 다른 학교 RPG가 생기면 같은 방법으로 붙이기.

지난 기록: `docs/archive/HANDOFF-yongam-2026-12.md`.
