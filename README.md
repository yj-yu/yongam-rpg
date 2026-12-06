# 청주 | Cheongju World

**용암동에서 시작해 청주 시가지 전체로. 실제 지도 위를 걷고, 달리고, 날아 보세요.**

청주 시가지 전체(약 17km × 15km)를 실제 OpenStreetMap 도로와 건물, 지형 고도로 세운 웹 3D 가상 공간입니다. 용암동 망골조각공원에서 시작하고, 충북대학교와 한국교원대학교 캠퍼스에는 각 학교 RPG의 장면이 실제 자리에 들어가 있어 그대로 학교 RPG로 넘어갈 수 있습니다. 비공식 팬 프로젝트입니다.

[청주 월드 열기](https://yj-yu.github.io/yongam-rpg/) | [English](https://yj-yu.github.io/yongam-rpg/?lang=en) | [용암동 상세 월드](https://yj-yu.github.io/yongam-rpg/yongam/) | [처음 판](https://yj-yu.github.io/yongam-rpg/legacy/)

![청주 월드에서 걷는 화면](docs/images/cheongju-walk.jpg)

## 청주 월드 조작

- **걷기**: W A S D 또는 방향키, 마우스로 시선. Shift로 달리기, Space로 뛰기.
- **차와 날기**: F로 차를 타고 G로 하늘을 납니다. 하늘에서는 Space로 오르고 C로 내려갑니다.
- **지도와 이동**: M으로 큰 지도, 위쪽 단추로 용암동, 충북대, 성안길, 상당공원, 무심천, 교원대 같은 자리로 바로 갑니다.
- **휴대폰**: 왼쪽 스틱으로 걷고 화면을 끌어 시선을 돌립니다. 그래픽은 자동으로 가볍게 바뀝니다.
- **캠퍼스**: 충북대나 교원대 안에 들어가면 학교 RPG로 들어가는 링크가 뜹니다.

![하늘에서 본 충북대 캠퍼스](docs/images/cheongju-cbnu.jpg)

지도 © OpenStreetMap contributors (ODbL), 건물 바닥 보강 © Overture Maps Foundation (ODbL), 고도 AWS Terrain Tiles. 건물 높이는 자료가 없으면 추정이고 외벽은 양식화된 표현입니다.

---

# 용암동 판 | Yongam RPG

아래는 [처음 판](https://yj-yu.github.io/yongam-rpg/legacy/)의 설명입니다. 용암동의 실제 도로와 건물 외곽선으로 만든 3D 가상 동네로, 용암초등학교, 원봉중학교, 청석고등학교, 용암주공1단지, 덕일마이빌, 청주시립도서관과 망골공원을 이어 봅니다.

![용암동 3D 거리의 실제 실행 화면. 외벽은 양식화된 표현입니다.](docs/images/yongam-walk.jpg)

## 둘러보기

- **바로 걷기**: 처음 열면 캐릭터 뒤에서 거리를 바라보는 보행 화면으로 시작합니다. 저장한 위치가 있으면 같은 기기의 마지막 보행 위치를 이어갑니다.
- **동네 보기**: 화면을 끌어 시선을 돌립니다. 휠이나 두 손가락으로 확대하고, 방향키로 중심을 이동합니다.
- **걸어보기**: W A S D 또는 방향키로 이동합니다. 화면을 끌거나 Q와 E로 시선을 돌립니다. Shift로 달리고 Space로 짧게 뛰며, 휴대폰에는 이동 버튼과 점프 버튼이 있습니다.
- **장소 찾기**: 학교, 아파트, 도서관, 공원 등을 검색합니다. 장소를 고르면 가까운 공개 길에서 걷기를 시작할 수 있습니다.
- **다시 방문하기**: 마지막 보행 위치를 같은 기기에 저장합니다. 계정이나 지도 API 키가 필요하지 않습니다.
- **한국어와 영어**: 오른쪽 위 언어 버튼으로 바꿉니다.

## 이 동네에 담긴 장소

| 장소 | 확인한 내용 |
| --- | --- |
| 용암초등학교 | 공식 학교 지도 대표점과 OSM 부지 |
| 원봉중학교 | 공식 대표점과 실제 부지, 공개 전경 사진 |
| 청석고등학교 | 공식 대표점과 실제 부지, 공개 전경 사진 |
| 용암주공1단지 | 공개 지도의 101~105동과 OSM 외곽선 대조 |
| 용암주공1단지 103동 | 공개 동 번호와 실제 건물 외곽선 대조 |
| 중흥마을5단지 덕일마이빌 | 공식 주소와 공개 지도, 부지 외곽선 |
| 청주시립도서관 | 공식 주소와 지도 대표점, 공식 지상 층수 |
| 망골조각공원 | 실제 공원 다각형 |
| 망골공원 농구장 | 실제 지도에 기록된 농구장 대표점 |
| 큰사랑약국 | 공식 주소 월평로 182. 정확한 좌표는 확인 중이라 지도 표시를 보류 |

자료와 확인 방법은 [장소별 근거](docs/PLACE-SOURCES.md)에 기록합니다. 위 장소 목록은 개인의 거주나 학교 이력을 공개하는 기록이 아닙니다.

## 지금 어느 정도 재현했나요?

2026년 12월 4일 취득한 OpenStreetMap의 실제 지도 자료를 사용합니다. 원자료에는 건물 지물 847개와 도로 지물 1,596개가 있습니다. 장면은 주요 장소의 외곽을 감싸는 약 0.72km 반경을 약 두 배로 넓힌 표시 범위에 맞춥니다. 이는 행정동의 법적 경계나 모든 주민의 생활 반경을 뜻하지 않습니다.

도로와 건물의 수평 위치 및 외곽선은 지도 근거를 따릅니다. 지면은 평면이며, 확인되지 않은 건물 높이는 일관된 시각화 기준을 사용합니다. 학교 공식 사진 일부를 관찰했지만 모든 외벽, 출입구, 표고와 현재 거리 모습을 측량하거나 확인한 것은 아닙니다. 정확도와 빈 부분을 함께 공개하며 실제 자료로 조금씩 개선합니다.

자료가 불러와지지 않으면 오류를 표시합니다. 기본 화면은 원근 카메라로 실제 건물과 길을 보여주는 3D 세계입니다. WebGL을 우선 사용하고, 지원되지 않는 환경에서는 같은 장면의 건물, 도로와 캐릭터를 CPU 원근 렌더러로 그립니다. 두 방식 모두 실패하는 경우에만 보행을 중단하고 실제 도로의 정적 지도와 장소 목록을 제공합니다. 렌더러별 표현 범위는 [엔진 안내](docs/ENGINE.md)와 [소프트웨어 렌더러](docs/SOFTWARE-RENDERER.md)에 기록합니다.

## 아는 길 하나부터 함께 만들기

코드를 몰라도 장소의 이름, 길의 연결, 직접 찍은 사진, 번역과 접근성 개선을 제안할 수 있습니다. [기여 안내](CONTRIBUTING.md)의 세 단계로 시작하세요. 화면의 **함께 만들기**에는 바로 바꿔 쓸 수 있는 자연어 예시가 있습니다.

제안은 검토 후 PR과 반영 커밋으로 연결합니다. 사진이나 이야기를 올리는 것만으로 코드가 자동 실행되거나 공개 배포되지는 않습니다. 반영된 기여와 공개 이름 동의를 확인한 뒤 크레딧에 남깁니다.

다른 지역을 만들고 싶다면 [내 동네 만들기 프롬프트와 절차](docs/BUILD-YOUR-NEIGHBORHOOD.md)를 사용하세요. 같은 용암동의 수정은 이 저장소에서 이어가고, 다른 실제 장소는 별도 저장소에서 만듭니다.

## 실행하기

[청주 월드](https://yj-yu.github.io/yongam-rpg/) | [용암동 처음 판](https://yj-yu.github.io/yongam-rpg/legacy/) | [배포 실행](https://github.com/yj-yu/yongam-rpg/actions/workflows/pages.yml) | [에타버스 허브](https://yj-yu.github.io/univ-rpg/)

배포 실행과 실제 접속 확인은 구분합니다. 검증 범위는 [구현 인계](HANDOFF.md), 개별 지도 형상의 남은 조사 항목은 [재현 목록](docs/RECONSTRUCTION-AUDIT.md)에 기록합니다.

Node.js 20 이상이 필요합니다. 외부 npm 패키지를 설치하지 않습니다.

```sh
npm run check
npm test
npm run build
python3 -m http.server 8080 --directory dist
```

브라우저에서 `http://localhost:8080`을 엽니다. GitHub Pages로 게시할 때에는 저장소의 Settings → Pages에서 **GitHub Actions**를 선택합니다. `main`에 반영하면 워크플로가 검사와 빌드 후 게시합니다.

지도 갱신과 재현 방법은 [지도 자료 안내](docs/DATA.md), 렌더러와 보행 원리는 [엔진 안내](docs/ENGINE.md)를 참고하세요.

## 이용 조건

이 저장소의 새 코드와 문서는 [MIT](LICENSE)입니다. 지도 원본과 파생 지리 데이터에는 **© OpenStreetMap contributors / ODbL 1.0**이 적용됩니다. 함께 포함된 Three.js에는 별도의 [MIT 고지](vendor/THREE-LICENSE.txt)를 유지합니다. 다른 캠퍼스 저장소의 코드나 외부 거리뷰 이미지를 무단 복사하지 않았습니다.

---

## English

**Cheongju World.** The site now opens a 3D world of all of urban Cheongju built from real OpenStreetMap roads and buildings, Overture footprints and terrain elevation. You start at Manggol Sculpture Park in Yongam-dong; the Chungbuk National University and Korea National University of Education campuses come from their own campus RPGs and link into them. Walk with W A S D, drive with F, fly with G, open the map with M; phones get a touch stick and lighter graphics. Add `?lang=en` for English. The earlier Yongam versions remain at [/yongam/](https://yj-yu.github.io/yongam-rpg/yongam/) and [/legacy/](https://yj-yu.github.io/yongam-rpg/legacy/); the text below describes the first version. Unofficial fan project.


**A walk through the real streets of Yongam-dong, Cheongju.**

Open directly into a 3D street-level walk based on actual OpenStreetMap roads and building footprints. Find schools, apartment complexes, the city library and Manggol Park, then start walking on a nearby mapped public path. Use W A S D or the arrow keys, drag to look, and Q/E to turn. Hold Shift to run or press Space to jump. Touch movement and jump buttons and a Korean/English switch are included. Your walking position stays on your device and resumes on your next visit.

The default scene uses WebGL where available. A CPU renderer draws the same perspective scene when WebGL is unavailable. Only if both paths fail does the app stop walking and show a static road map and the place list. [Open Yongam-dong](https://yj-yu.github.io/yongam-rpg/), or follow the local run instructions above. Consult [HANDOFF.md](HANDOFF.md) for the observed deployment and browser verification records, including their source revisions and rendering paths.

This is an independent ETAVERSE neighborhood, developed in its own repository. The coverage is roughly twice the radius enclosing the key places, not an administrative boundary. The source extract contains 847 building features and 1,596 road features. The ground is flat and unsupported heights are explicitly approximate; this is not a complete facade or terrain survey. Keunsarang Pharmacy has a verified address but no confirmed coordinate, so it is listed without an invented marker.

Read the [place evidence](docs/PLACE-SOURCES.md), [data provenance](docs/DATA.md), [contribution guide](CONTRIBUTING.md), and [make-your-neighborhood prompt](docs/BUILD-YOUR-NEIGHBORHOOD.md). Original code and documentation are MIT licensed; OSM-derived data remains under ODbL and the vendored Three.js license is preserved.
