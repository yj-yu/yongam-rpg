# 내 동네를 하나의 세계로

용암동은 다른 지역도 같은 방식으로 만들어 연결할 수 있는 실제 사례입니다. 장소마다 저장소를 두고, 공통 허브는 검토한 세계를 연결합니다. 지역별 코드와 자료를 하나의 거대한 저장소에 계속 쌓지 않습니다.

## 용암동을 만들 때 사용할 프롬프트

아래 예시는 공개 장소와 확인 가능한 근거로만 작성했습니다. 개인의 거주나 출생 정보를 올릴 필요가 없습니다.

```text
충청북도 청주시 용암동을 직접 걸어볼 수 있는 가상 동네로 만들어 주세요.
저장소 이름은 yongam-rpg입니다. 에타버스와 연결할 독립된 오픈소스 프로젝트로 구현해 주세요.

핵심 장소:
- 용암초등학교, 원봉중학교, 청석고등학교
- 용암초 건너편 용암주공1단지아파트와 103동
- 중흥마을5단지 덕일마이빌아파트
- 청주시립도서관, 큰사랑약국
- 망골조각공원과 공원 안의 농구장

범위:
먼저 이 장소들의 실제 위치를 확인하세요. 주요 장소 외곽을 감싸는 기준 반경을 계산하고,
그 반경의 약 두 배를 생활권 사례로 정하세요. 이 범위를 행정 경계라고 표현하지 마세요.

현실 조사:
공식 학교와 시청 자료, 공개 지도, 이용 가능한 거리뷰를 대조하세요.
실제 건물 외곽선, 길, 공원, 운동 공간과 물길을 목록으로 만들고 원자료를 보존하세요.
거리뷰가 열리지 않거나 출처가 불명확하면 그렇게 기록하세요.
큰사랑약국처럼 주소만 확인한 장소는 좌표를 임의로 만들어 표시하지 마세요.
자료의 날짜, URL, 이용 조건과 미확인 항목을 장소별로 남기세요.

구현:
기본 플레이는 관악이나 KAIST 캠퍼스 사례처럼, 3D 거리 안에서 캐릭터가 걷는 원근 세계로 만드세요.
평면 지도 보행을 기본 플레이로 대체하지 마세요. 지도는 길 찾기를 위한 보조 화면입니다.
전체 동네를 보다가 장소를 선택해 가까운 공개 길에서 걸을 수 있게 만드세요.
실제 건물 외곽선을 사용하고 건물을 관통하지 않도록 하세요.
수평 위치, 높이, 표고와 외관의 확인 수준을 구분하세요.
근거가 없는 높이나 지형을 실제 측량 결과라고 주장하지 마세요.
키보드와 터치 조작, 한국어와 영어, 같은 기기에서의 위치 저장을 지원하세요.
그림이나 임의의 격자 마을로 실제 지도가 없는 곳을 채우지 마세요.

디자인:
정돈된 전체 화면과 읽기 쉬운 장소 안내를 만드세요.
가상 공간을 중심에 두고 버튼과 설명은 꼭 필요한 만큼만 보여 주세요.
자료의 한계와 제작 과정은 별도 안내에서 명확히 확인할 수 있어야 합니다.

기여:
코드를 모르는 사람이 장소 설명, 사진, 번역이나 길 수정부터 시작할 수 있게 하세요.
자연어 예시와 Issue 양식을 제공하고 제안 → PR → 반영 커밋 → 배포를 연결하세요.
실제 반영과 공개 이름 동의를 확인한 뒤 크레딧에 남기세요.
같은 동네의 개선은 기존 저장소에서 이어가세요.

완료 기준:
실행 가능한 코드와 재현 가능한 원자료, 출처, 라이선스, 실행 방법을 저장소에 넣으세요.
실제 브라우저에서 동네 보기, 걷기, 장소 이동, 모바일 조작, 언어 전환과 저장 복구를 확인하세요.
확인한 범위와 남은 한계를 기록한 뒤 GitHub Pages에 배포하세요.
실제 공개 배포가 열린 것을 확인하고, 검토한 소스 커밋과 배포 근거로 에타버스에 연결하세요.
```

## 다른 지역에 적용하는 짧은 예시

```text
[지역 이름]을 가상 동네로 만들어 주세요.
주요 장소는 [학교], [공원], [도서관], [아파트 또는 골목]입니다.
제가 제공하는 자료는 [이용 권한이 있는 사진, 지도 링크, 촬영일]입니다.

각 장소의 실제 좌표와 건물 외곽, 길 연결을 검증하고 주요 장소 반경의 약 두 배를 조사하세요.
확인한 모습과 미확인 부분을 나누어 기록하세요. 개인정보는 공개하지 마세요.
용암동 사례의 코드와 제작 흐름을 참고하되, 새 지역의 이름과 데이터, 저장 키를 사용하세요.
독립된 저장소와 공개 배포를 만들고 실제 플레이 확인 후 허브에 등록하세요.
```

## 저장소에서 바꾸는 곳

| 작업 | 파일 |
| --- | --- |
| 실제 지도 데이터와 출처 | `data/world.geojson`, `data/raw-*.osm.gz`, `docs/DATA.md` |
| 장소 이름, 좌표, 설명과 근거 | `data/places.json`, `docs/PLACE-SOURCES.md` |
| 시작 화면과 양언어 문구 | `index.html`, `app.js`, `style.css` |
| 좌표 변환과 보행 | `geo.js`, `scene.js` |
| 독립된 저장 | `app.js`의 `SAVE_KEY`와 `LANG_KEY` |
| 검사와 정적 빌드 | `tools/check.mjs`, `tools/build.mjs` |
| 배포 | `.github/workflows/pages.yml` |

현재 코드의 핵심 동작은 지도 키나 유료 API 없이 실행됩니다. 지리 데이터의 사용 조건은 코드의 MIT 라이선스와 별도로 유지해야 합니다. 다른 저장소를 참고할 때에는 소스가 보이는 것만으로 재사용 권한이 있다고 판단하지 않습니다.

처음부터 넓은 지역을 과장되게 완성했다고 내세울 필요는 없습니다. 위치와 도로가 확인되는 작은 범위부터 실제로 걸을 수 있게 만들고, 자료와 구현이 함께 늘어나게 하세요.

---

## English prompt

```text
Build a walkable virtual neighborhood of [real place] as an independent open-source repository.
The key places are [schools], [homes], [library], [park] and [other public places].
Use official local sources, actual map geometry and accessible street views to verify locations.
Estimate the radius enclosing the key places and cover roughly twice that radius, without calling it an administrative boundary.
Preserve original data, source URLs, acquisition dates and license notices. Record unavailable sources and unverified details honestly.

Use actual building footprints and connected roads in a 3D perspective world, with a character walking inside the streets like the campus worlds. Do not replace the main experience with flat map walking. Add an overview, searchable places, safe nearby walking starts, building collision, keyboard and touch controls, Korean/English text, and local position saving.
Keep measured or mapped facts separate from estimated heights, facades and terrain. Do not invent a fallback town or redistribute unlicensed street-view images.

Provide a simple contribution prompt and issue form. Connect accepted proposals to PRs, merged commits and the deployed result. Credit implemented contributions only with consent.
Reuse the Yongam example's MIT code where useful, but give this place its own data, names, save namespace, repository and deployment.

Verify the actual browser experience before publishing. Connect the world to the ETAVERSE hub only after its source commit, rights and working deployment have been reviewed.
```
