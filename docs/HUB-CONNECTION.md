# 용암동을 에타버스 도시 목록에 연결하기

이 문서는 `yj-yu/yongam-rpg`를 독립적인 실제 장소의 가상 공간으로 배포한 뒤, `yj-yu/univ-rpg`의 **도시(`city`) 예시**에 연결하는 절차다. 작성 시점에는 이 문서에서 사용할 검토 완료 소스 SHA와 실제 배포 성공 기록이 확정되지 않았다. 아래 틀은 등록 완료 기록이 아니며 `worlds.json`에 그대로 넣을 수 없다.

허브의 성공한 배포, 다른 저장소의 커밋 또는 로컬 미리 보기 결과를 용암 프로젝트의 배포 근거로 바꾸지 않는다. 먼저 독립 저장소의 본체를 공개하고, 그 저장소의 실제 커밋과 같은 버전의 배포를 확인한다.

## 현재 확인한 연결 정보

| 항목 | 사용할 값 또는 확인할 내용 |
| --- | --- |
| 안정적인 ID | `yongam-rpg` |
| 공개 분류 | `city` |
| 실제 장소 기준 | `basis: "real-place"` |
| 한영 이름 | 청주 용암동 / Yongam-dong, Cheongju |
| 독립 저장소 | `https://github.com/yj-yu/yongam-rpg` |
| 예정 실행 주소 | `https://yj-yu.github.io/yongam-rpg/` — 실제 게시 후 최종 주소와 첫 화면을 확인해야 한다. |
| 실제 제공 방식 | 실제 도로와 건물 외곽선을 바탕으로 한 거리 높이 원근 보행. 최초 진입부터 보행 모드이며 개관으로 전환 가능 |
| 모드 | `gameModes: ["exploration"]` |
| 허브 연결 방식 | `source.integration: "external-link"` — 허브가 독립 프로젝트로 연결한다. |
| 저장 키 | `etaverse.yongam-rpg.v1` |
| 저장 형식 | `version: 1`, `migrationPolicy: "preserve-existing"` |
| 현재 기능 | 멀티플레이, 장면 편집기, 공통 여권, 저장 파일 내보내기는 구현된 기능으로 선언하지 않는다. 현재 코드에서는 네 값 모두 `false`다. |
| 렌더링 조건 | 공개 목록에 특정 렌더러나 차원 필드는 필요하지 않다. 실제 장소와 이동, 출처의 대응을 검토한다. |

현재 구현은 WebGL을 우선 사용하며, 지원되지 않으면 같은 Three.js 장면과 원근 카메라를 CPU로 그린다. 두 원근 렌더러 모두 실패했을 때만 `app.js`의 정적 SVG 지도와 장소 목록을 제공한다. `scene-map.js`는 현재 앱에서 호출하지 않는다. 실제 QA 기록에는 CPU 경로의 확인과 WebGL 기기의 확인을 구분한다.

저장 키와 버전은 `app.js`의 실제 위치 저장 형식에 맞춘다. 기기에 위치를 저장하는 기능은 파일 내보내기 기능이 아니므로 `saveExport: true`로 해석하지 않는다. 공통 여권을 쓰지 않으므로 `sharedPassportVersion`을 추가하지 않는다. 기능이 변경됐다면 등록할 SHA의 구현을 다시 확인한다.

대표좌표는 현재 표시 범위의 중심인 **위도 36.613539, 경도 127.507625**를 사용한다. 이는 생활권 표시용 대표점이며 용암동의 법적 경계나 측량 기준점이 아니다. 원자료의 GeoJSON은 경도, 위도 순서지만 카탈로그는 `latitude`와 `longitude`를 각각 기록한다. 표시 범위는 서 127.49139, 남 36.60050, 동 127.52386, 북 36.62658이며 자세한 근거는 [지도 감사](DATA.md)와 [장소 출처](PLACE-SOURCES.md)를 따른다.

## 코드와 지도 자료의 이용 조건

[LICENSE](../LICENSE)는 이 저장소의 새 코드와 문서를 MIT로 허용하고, 지도 데이터와 외부 라이브러리의 범위를 따로 설명한다. 다음 조건을 하나의 MIT 선언으로 합치지 않는다.

| 범위 | 현재 기록한 조건과 근거 |
| --- | --- |
| 새 코드와 문서 | MIT, 저장소 `LICENSE` |
| OSM 원본 및 파생 지리 데이터 | ODbL 1.0, `© OpenStreetMap contributors` 표시. 원본 압축본, 변환 도구와 해시 검증은 [DATA.md](DATA.md)에 기록한다. |
| Three.js 배포본 | 원본 MIT 고지 `vendor/THREE-LICENSE.txt` 유지. 원본 커밋과 파일 해시는 [vendor/README.md](../vendor/README.md)에 기록한다. |
| 공식 장소 안내와 외부 사진 | 위치 및 외관을 확인한 참고 자료다. 링크나 관찰 기록이 해당 사진의 재배포 허락을 의미하지 않는다. 외부 거리뷰 사진을 런타임 자산으로 옮기지 않는다. |

카탈로그의 `source.license.identifier`는 현재 규약상 짧은 설명 문자열이다. `MIT (code/docs); ODbL-1.0 (OSM data)`처럼 범위를 드러내고, `termsUrl`은 **검토한 SHA에 고정한 이 저장소의 `LICENSE`**를 가리킨다. 해당 파일에서 지도와 라이브러리의 별도 조건을 따라갈 수 있어야 한다. 이는 저장소 전체가 하나의 라이선스라는 선언이 아니다.

공식 조건은 [OSM 저작권 및 기여자 안내](https://www.openstreetmap.org/copyright)와 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)에서 확인한다. 허브에 연결할 때도 실행 화면의 출처 표시, 공개 원자료와 변환 근거, 각 범위의 고지가 유지되는지 확인한다.

## 등록 전에 남길 실제 검토 기록

1. **독립 소스 확정:** 코드, 정적 배포 설정, 지도 압축 원본과 감사 문서, 라이선스 고지가 들어 있는 실제 `yj-yu/yongam-rpg` 커밋을 확보한다. 브랜치 이름이나 짧은 SHA가 아닌 전체 소문자 SHA를 기록한다. 현재 카탈로그는 40자리 또는 64자리 16진수만 허용한다.
2. **자료와 구현 대조:** 학교와 공원, 도서관, 확인된 주공1단지 103동이 기록한 실제 위치에 대응하는지 본다. 도로를 임의로 연결하거나 좌표가 없는 약국을 지도에 배치하지 않았는지 확인한다. 지도 기반 표현, 평면 지면, 미확인 높이와 외관을 완전한 현황 재현으로 소개하지 않는다.
3. **실행 검토:** 데스크톱과 좁은 화면에서 첫 로딩, 검색, 장소 이동, 보행, 한영 전환, 실패 복구와 저장 재개를 확인한다. 사용하는 렌더러와 지원되지 않는 환경의 대체 화면도 실제 실행으로 확인한다. 검토한 범위와 남은 제한을 PR 또는 해당 커밋의 검토 문서에 남긴다.
4. **실제 배포 확인:** 같은 SHA의 Pages build와 deploy가 모두 성공했는지 확인하고 실제 run URL을 보존한다. 실행 주소가 정상 응답하며 자산과 지도 데이터가 로드되고 장소를 둘러볼 수 있는지 확인한다. HTTP 200 또는 Actions 성공만으로 전체 동작 검토를 대신하지 않는다.
5. **공개 상태 결정:** 유지보수자가 수용 범위를 검토한 뒤 `review.decision`을 `accept` 또는 `partial`로 기록한다. 현재 표현과 미확인 범위를 공개하는 첫 연결은 `stage: "preview"`를 권장한다. `published`를 선택하려면 같은 검토 SHA의 성공한 배포 근거가 필수다.

허브의 `AGENTS.md`와 `docs/WORLD-CATALOG.md`에는 새 장소 제작 요청의 출발 자료로 권한 있는 참고 사진 20장 기준이 있다. 현재 용암 자료에는 그 수량과 권한을 모두 충족했다는 기록이 없다. 지도 기반 미리 보기로 검토한 범위와 외관 및 지형 조사 부족을 명시하고, 이 기준을 충족한 완성 재현으로 선언하지 않는다. `partial` 표기 자체가 기준 충족이나 자동 승인 근거가 되는 것도 아니다.

## 공개 목록 항목 틀

아래는 **실제 검토와 배포 후 완성할 틀**이다. `<...>` 값은 일부러 검사를 통과하지 않는 미확정 표시다. 허브의 실제 `worlds.json`에는 넣지 않는다. 현재 허브 문서는 `{"schemaVersion":"1.0.0","worlds":[]}` 구조이며 완성한 항목 하나를 `worlds` 배열에 추가한다.

```json
{
  "id": "yongam-rpg",
  "kind": "city",
  "basis": "real-place",
  "geography": {
    "placeName": {
      "ko": "충청북도 청주시 상당구 용암동",
      "en": "Yongam-dong, Sangdang-gu, Cheongju, South Korea"
    },
    "latitude": 36.613539,
    "longitude": 127.507625,
    "referenceUrls": [
      "https://www.openstreetmap.org/#map=15/36.613539/127.507625",
      "https://www.openstreetmap.org/way/453250812",
      "https://www.openstreetmap.org/way/453250803",
      "https://www.openstreetmap.org/way/453250808",
      "https://www.openstreetmap.org/way/462046051",
      "https://school.cbe.go.kr/cjyongam-e/M010208/"
    ]
  },
  "title": {"ko": "청주 용암동", "en": "Yongam-dong, Cheongju"},
  "short": {"ko": "용암동", "en": "Yongam-dong"},
  "location": {"ko": "청주, 대한민국", "en": "Cheongju, South Korea"},
  "summary": {
    "ko": "실제 지도에서 가져온 도로와 건물 외곽선을 따라 거리 높이에서 학교, 주거단지와 망골공원 주변을 걸어봅니다. 지면은 평면이며 확인되지 않은 높이와 외관은 단순화한 미리 보기입니다.",
    "en": "Walk at street level past schools, homes and Manggol Park along real mapped roads and building footprints. This perspective-world preview uses flat ground and simplified heights and facades where evidence is unavailable."
  },
  "stage": "preview",
  "gameModes": ["exploration"],
  "entry": {"url": "<OBSERVED_HTTPS_DEPLOYMENT_URL>"},
  "source": {
    "repository": "https://github.com/yj-yu/yongam-rpg",
    "revision": "<REVIEWED_SOURCE_SHA>",
    "integration": "external-link",
    "license": {
      "identifier": "MIT (code/docs); ODbL-1.0 (OSM data)",
      "termsUrl": "https://github.com/yj-yu/yongam-rpg/blob/<REVIEWED_SOURCE_SHA>/LICENSE"
    }
  },
  "review": {
    "decision": "<accept_OR_partial_AFTER_REVIEW>",
    "checkedAt": "<ACTUAL_UTC_REVIEW_TIME>",
    "evidence": [
      "https://github.com/yj-yu/yongam-rpg/commit/<REVIEWED_SOURCE_SHA>",
      "https://github.com/yj-yu/yongam-rpg/blob/<REVIEWED_SOURCE_SHA>/docs/DATA.md",
      "https://github.com/yj-yu/yongam-rpg/blob/<REVIEWED_SOURCE_SHA>/docs/PLACE-SOURCES.md",
      "<ACTUAL_PUBLIC_REVIEW_RECORD_URL>"
    ]
  },
  "deployment": {
    "state": "success",
    "evidenceUrl": "<ACTUAL_SUCCESSFUL_PAGES_RUN_URL>",
    "checkedAt": "<ACTUAL_UTC_DEPLOYMENT_OBSERVATION_TIME>",
    "revision": "<REVIEWED_SOURCE_SHA>"
  },
  "capabilities": {
    "multiplayer": false,
    "editor": false,
    "passport": false,
    "saveExport": false
  },
  "save": {
    "namespace": "etaverse.yongam-rpg.v1",
    "version": 1,
    "migrationPolicy": "preserve-existing"
  },
  "screenshots": []
}
```

`checkedAt`은 실제 확인한 시각을 `YYYY-MM-DDTHH:mm:ssZ` 또는 밀리초가 포함된 UTC 형식으로 기록한다. 지도 취득 시각을 코드 검토나 배포 확인 시각으로 재사용하지 않는다. `source.revision`과 `deployment.revision`은 같은 SHA여야 한다.

`review.evidence`에는 해당 소스의 `/commit/<SHA>` 또는 `/blob/<SHA>/...` 주소가 반드시 하나 이상 있어야 한다. `/tree/<SHA>`만으로는 현재 검사에 통과하지 않는다. 커밋 주소는 검토 대상의 버전을 고정할 뿐 검토 승인 자체를 증명하지 않으므로 실제 검토 결과도 함께 남긴다. 실행 및 근거 주소는 공개 HTTPS여야 하고 로컬 호스트, 자격증명, 토큰과 임의 URL 조각을 허용하지 않는다. 지리 참고 주소에는 정상적인 OSM `#map=zoom/latitude/longitude`만 제한적으로 허용한다.

`preview`도 검토를 마친 실제 장소를 뜻하며 등록 대기 자료를 담는 공간이 아니다. `preview`는 목록에서 입장할 수 있지만 `canRecommend`는 거짓이다. `published`와 배포 `success`를 함께 갖춘 경우에만 추천 가능 값이 참이다. 배포 근거가 없을 때 규약의 정직한 표현은 `state: "unverified"`와 나머지 세 필드 `null`이지만, 이번 연결은 실제 배포 확인 뒤 진행한다.

## 접수 파일과 공개 목록의 차이

허브 등록 양식의 v2 JSON은 검토 요청이다. `schema_version: 2`, `type: "etaverse-world-registration"` 파일을 공개 목록에 그대로 복사하지 않는다.

| 등록 요청 | 검토 후 공개 목록 |
| --- | --- |
| `source.commit` | 검토한 `source.revision` |
| `registration.route: "external"` | 실제 연결 방식을 확인한 `source.integration: "external-link"` |
| 문자열 `geography.placeName` | 한영 객체 `geography.placeName` |
| `geography.verification: "unverified"` | 공개 목록에 이 키를 복사하지 않고 실제 검토 근거를 `review`에 기록 |
| `deployment.url`, `verification: "not-tested"` | 실제 `entry.url` 및 별도로 관찰한 `deployment` 기록 |
| `review`의 `pending`, `publication: "not-approved"` | 유지보수자가 실제 결정한 `decision`, 시각과 근거 |

카탈로그의 필드는 엄격하게 제한된다. 접수 상태, `dimension`, 공용 플레이어 설정 또는 자료 팩 키를 추가하지 않는다. 별도의 `world.schema.json`은 교환 규약 제안이므로 이번 목록 연결을 위해 수정할 필요가 없다.

## 연결할 때 수정할 허브 파일

| 파일 | 필요한 변경 |
| --- | --- |
| `worlds.json` | 검토 완료한 위 항목 하나 추가. 기존 캠퍼스는 `games.json`에 그대로 둔다. |
| `docs/WORLD-CATALOG.md` | 현재 추가 목록이 비어 있다는 한영 설명을 실제 첫 등록 상태와 검토 범위로 갱신한다. |
| `HANDOFF.md` | 현재 빈 배열이라는 한영 설명과 새 독립 저장소의 확인 상태를 갱신한다. |
| `screenshots/` | 검증된 실제 실행 캡처를 제공할 때만 파일을 추가한다. 이미지를 생략한 등록도 유효하다. |
| `tests/catalog.test.cjs` | 필요하면 용암 ID, 도시 분류, 출처, 저장 키와 표시 상태를 확인하는 실제 데이터 단언을 추가한다. 현재 테스트는 추가 항목 수를 동적으로 계산하므로 통과를 위해 기존 검사를 완화할 필요가 없다. |

`catalog-core.js`, `catalog.schema.json`, `world.schema.json`, 등록 양식, 기존 캠퍼스 데이터는 새 항목 때문에 변경할 필요가 없다. 허브의 기존 정적 빌드는 이미 `worlds.json`, `catalog-core.js`, `catalog.schema.json`, `screenshots/`, `docs/`를 포함한다. `status.json`에 다른 저장소의 성공 기록을 복사하지 않는다. 새 장소의 확인된 배포 기록은 그 항목의 `deployment`에 둔다.

이미지를 추가한다면 각 항목은 `src`, `source`, `ko`, `en`, `kind`를 모두 가진다. 허브 경로는 `screenshots/yongam-rpg-*.webp` 같은 허용된 로컬 파일 이름을 쓰고, `source`는 캡처가 실제 포함된 저장소의 전체 SHA에 고정한 `/blob/<SHA>/...` 주소를 쓴다. 직접 실행 화면이면 `gameplay`, 검토한 비상호작용 장면이면 `render`로 구분한다. 확인하지 않은 도시 사진이나 생성 이미지를 실제 실행 장면으로 표시하지 않는다.

## 게시 전 검사와 확인

용암 저장소에서는 현재 명령을 사용한다.

```sh
npm run check
npm test
npm run build
```

원자료 변환을 변경했다면 `python3 tools/convert-osm.py`로 해시와 원좌표 보존, 누락 node 및 링, 학교 기준점과 교량 통행을 다시 확인한다. 정적 배포에는 필요한 `world.geojson`과 `places.json`을 넣고 압축 원본은 저장소에서 제공한다. 이 문서의 초안을 작성하는 작업에서는 재변환이나 빌드로 다른 파일을 변경하지 않았다.

허브에서는 다음 명령을 사용한다. 첫 명령이 카탈로그, 등록, 제작실, 인증과 기여의 기존 회귀 검사를 포함한다.

```sh
node tools/check.mjs
node tools/build-static.mjs
```

카탈로그만 좁혀 확인할 때는 `node tests/catalog.test.cjs`를 사용할 수 있다. 형식 검사 통과는 해당 항목의 배포나 실제 보행을 검증한 결과가 아니다. 실제 용암 연결의 검토 소스와 배포 기록은 허브의 `worlds.json` 및 `docs/YONGAM-REVIEW.md`에서 관리한다.

추가 후 `EtaverseCatalog.create(games, worlds, status)`에서 다음을 확인한다.

- 기존 34개 캠퍼스 ID와 실행 주소, 저장 및 여권 계약이 유지된다.
- 용암이 정확히 한 항목으로 추가되고 `category`와 `kind`가 `city`다. 현재 데이터 기준 총 35개, 기존 캠퍼스 34개, 추가 세계 1개가 된다.
- 실제 소스 SHA와 독립 실행 주소, 지도 근거, 한영 소개와 저장 키가 화면 데이터에 그대로 연결된다.
- `preview`는 추천 대상으로 승격되지 않는다. `published`를 선택했다면 검토 SHA와 성공 배포 SHA가 일치한다.
- `?category=city#worlds`에서 용암 항목을 찾을 수 있고 검색, 저장 필터, 분류 전환 및 입장 링크가 작동한다. 캠퍼스 분류에는 기존 목록이 계속 표시된다.
- 지도나 목록 로딩 실패가 허구의 세계나 성공한 배포 기록으로 대체되지 않는다. 재시도와 한영 오류 안내가 동작한다.
- `_site`에 실제 목록과 필요한 이미지가 들어 있고, 공개된 허브에서 다시 실행 주소를 열 수 있다.

허브가 배포된 뒤에도 `source.revision`은 검토한 고정 버전이다. 용암 소스가 바뀌면 새로운 SHA의 변경과 배포를 다시 확인한 다음 목록을 갱신한다. 공개를 중단해야 한다면 기존 ID와 저장 키를 재사용해 다른 장소로 바꾸지 않고 `archived`로 보존하는 방식을 검토한다.
