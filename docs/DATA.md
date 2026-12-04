# 용암동 지도 데이터와 검증 범위

이 버전은 실제 OpenStreetMap 원자료의 도로와 건물 윤곽을 사용한다. 원자료에 없는 도로나 건물은 만들지 않았다. 자료가 비어 있는 곳은 자료가 없는 상태로 남긴다. 가상 공간의 렌더링과 지도 원자료의 검증은 구분한다.

프로젝트 저장소는 [yj-yu/yongam-rpg](https://github.com/yj-yu/yongam-rpg)다. 원자료 압축본과 감사 기록은 저장소에 보존하고, 실행용 정적 배포에는 지도 형상 `world.geojson`과 장소 주석 `places.json`을 사용한다. 원본의 보존 범위와 화면에서 내려받는 런타임 파일의 범위는 구분한다.

## 취득한 원자료

2026년 12월 4일 한국 시간 16:00:58에 [OSM 공식 bbox API](https://api.openstreetmap.org/api/0.6/map?bbox=127.490,36.600,127.525,36.632)에서 HTTP 200 응답을 받았다. 이 XML 원문은 압축 해제 시 5,009,957바이트이며 수정하지 않고 `data/raw-osm.osm.gz`로 보관한다.

취득 범위는 서경계 127.490, 남경계 36.600, 동경계 127.525, 북경계 36.632다. 좌표계는 WGS84이며 GeoJSON 좌표 순서는 **경도, 위도**다. 이 사각형은 수집 범위이며 용암동의 법적 또는 행정 경계로 검증한 도형이 아니다.

OSM bbox API는 범위에 걸치는 전체 way와 관련 relation도 반환한다. 두 숲 multipolygon의 내부 구멍이 범위 밖에 있어 [relation 9081692 전체](https://api.openstreetmap.org/api/0.6/relation/9081692/full)와 [relation 9081709 전체](https://api.openstreetmap.org/api/0.6/relation/9081709/full)를 공식 API에서 추가로 취득했다. 각각 한국 시간 16:04:29, 16:04:30에 HTTP 200으로 완료됐다. 원문은 `data/raw-relation-9081692.osm.gz`, `data/raw-relation-9081709.osm.gz`로 보관한다.

| 항목 | bbox 원문 | 관계 보완 후 고유 객체 |
| --- | ---: | ---: |
| node | 20,294 | 20,347 |
| way | 2,923 | 2,925 |
| relation | 60 | 60 |

각 취득 URL, HTTP 헤더, 시작과 완료 시각은 `data/*acquisition*.json` 및 `data/*headers.txt`에 보존한다. 최초 Overpass 요청은 HTTP 406으로 거절돼 사용하지 않았다. 해당 응답과 쿼리는 실패 기록이며 지도 데이터로 읽지 않는다. 이후 공식 OSM export API의 정상 응답만 변환했다.

## 원본 무결성과 재현

압축 파일은 `mtime=0`인 gzip으로 만들었다. 압축 해제 결과와 최초 HTTP 응답 바이트의 일치를 확인했으며, 압축본과 원문 각각의 SHA-256을 취득 기록과 `data/conversion-report.json`에 저장했다.

| 압축 해제 원문 | SHA-256 |
| --- | --- |
| bbox XML | `2eaf68b11e3792a3d66ad7cebe9747fd5d2f2c3a61c64aedf0f6a020b82270ae` |
| relation 9081692 XML | `3eaf848a5d7a061c99c5556f8a5ad5610fa02463b76a796bc32679ae0c017496` |
| relation 9081709 XML | `c20f754c8c4cf96048406d011717be6a8c41d7bf44f57d2e571104dfc55106d6` |

저장소 루트에서 다음 명령을 실행하면 네트워크 요청이나 외부 패키지 설치 없이 `data/world.geojson`, `data/conversion-report.json`, `data/validation.json`을 다시 만든다. Python 표준 라이브러리만 사용한다.

```sh
python3 tools/convert-osm.py
```

변환기는 취득 기록의 SHA-256을 확인하고 원문을 읽는다. node ID가 같은 끝점만 이어 relation의 외곽선과 내부 구멍을 복원한다. GeoJSON에 맞게 링의 방향만 정규화하며 좌표를 반올림하거나 보정하지 않는다. 닫히지 않은 링에 새 변을 넣지 않는다. 높이, 층수, 출입구 또는 동 번호를 생성하지 않는다.

모든 feature는 `node/숫자`, `way/숫자`, `relation/숫자` 형식의 안정적인 ID와 원래 OSM 태그, 객체 버전과 수정 시각, 원본 URL을 가진다. way에는 원래 `osmNodeRefs`를, multipolygon에는 원래 member와 링별 node ID를 보존한다. 원문에는 OSM 기여자와 changeset 메타데이터도 그대로 남아 있다.

## 파생 지도에 포함된 것

`data/world.geojson`에는 3,280개 feature가 있다.

| 구분 | 개수 | 해석 |
| --- | ---: | --- |
| 건물 원천 객체 | 847 | 건물 외곽 링은 854개다. 하나의 OSM multipolygon에 여러 외곽이 있을 수 있으므로 실제 건물 동수와 동일하다고 단정하지 않는다. |
| highway way | 1,596 | 도로, 보행로 등 원래 `highway` 태그를 구분해 보존한다. |
| 학교와 유치원 | 35 | `amenity=school` 31개, `kindergarten` 4개다. |
| 공원과 정원 | 51 | `leisure=park` 50개, `garden` 1개다. |
| multipolygon | 13 | 내부 구멍 2개를 포함해 복원했다. |
| Point | 370 | 원자료가 점인 시설은 점으로 남긴다. |
| LineString | 1,615 | 원래 way 좌표의 순서를 유지한다. |
| Polygon | 1,286 | 외곽선과 내부 링을 구분한다. |
| MultiPolygon | 9 | 서로 분리된 외곽을 합성 건물 하나로 메우지 않는다. |

지역을 넘어가는 도로 노선 relation과 도시 행정 경계 등 48개 객체는 완전한 동네 윤곽으로 오인하지 않도록 GeoJSON에서 제외하고 원문과 변환 보고서에 남겼다. 건물과 공원에 필요한 multipolygon의 변환 오류는 0개다.

원형 way를 보존했기 때문에 GeoJSON의 실제 `bbox`는 수집 사각형보다 넓다. 이것을 플레이 영역으로 사용하지 않는다. 이 버전의 표시 범위는 서 127.49139, 남 36.60050, 동 127.52386, 북 36.62658이다. 알려진 학교와 망골공원, 주거 생활권을 감싸도록 정한 범위이며 행정 경계는 아니다. 표시와 이동을 이 범위에서 제한해도 원자료 좌표는 바꾸지 않는다.

## 확인된 기준점과 알려진 차이

독립적으로 확인한 세 학교 대표좌표가 각 OSM 부지 도형 안에 있는지 검사했다.

| 학교 | 공식 자료에 따른 대표좌표: 위도, 경도 | 맞는 OSM 부지 |
| --- | --- | --- |
| 용암초등학교 | 36.613931, 127.508077 | [way 453250812](https://www.openstreetmap.org/way/453250812) |
| 원봉중학교 | 36.614134, 127.505678 | [way 453250803](https://www.openstreetmap.org/way/453250803) |
| 청석고등학교 | 36.6152126, 127.5061118 | [way 453250808](https://www.openstreetmap.org/way/453250808) |

OSM에는 서쪽의 `way/462026535`에도 원봉중학교라는 이름이 있어 위치와 이름이 충돌한다. 원태그는 유지하고 `reviewWarnings`를 붙였다. 실제 장소 안내는 확인한 학교 부지와 [장소 주석](../data/places.json)의 독립 출처를 사용한다.

`way/462026540`은 OSM에서 청주용암주공1단지라고 불리지만 번호 없는 아파트 윤곽 12개를 감싼다. 공식 단지 정보의 1단지 5동과 2단지 7동을 합친 범위일 수 있으므로 이 선을 실제 1단지 경계로 사용하지 않는다. 이 원자료에 없는 건물 번호를 OSM 태그에 추가하지 않았다. 공개 지도의 번호와 배치를 대조한 별도 장소 감사에서는 103동을 `way/452961491`과 연결했다. 이 확인과 나머지 동의 근거는 [장소 주석](../data/places.json)과 [장소 출처 기록](PLACE-SOURCES.md)에서 관리한다.

[망골조각공원 way 462046051](https://www.openstreetmap.org/way/462046051) 안에 [농구장 node 9130230462](https://www.openstreetmap.org/node/9130230462)가 있는 것을 확인했다. 좌표는 위도 36.6108561, 경도 127.5025914다. OSM 자료는 농구장의 위치를 가리키는 점이며 경기장 외곽과 규격을 제공하지 않는다. 점을 임의의 실제 크기 도형으로 바꾸지 않는다.

## 이번 감사의 검증 결과

`data/validation.json`은 저장한 GeoJSON을 다시 읽고 원문 객체와 대조한 결과다.

- 원래 OSM 태그와 일치: 전 feature.
- 새로 만들어 낸 좌표: 0개.
- 원문과 다른 way 형상: 0개. 허용한 변경은 GeoJSON 링 방향 반전뿐이다.
- 닫히지 않은 Polygon 링: 0개.
- 누락된 way node 참조: 0개.
- 도로에 쓰인 고유 원본 node: 7,224개.
- 공유 node ID에 따른 도로 그래프 연결 요소: 10개. 가장 큰 연결 요소는 6,835개 node다. 끊긴 요소를 가상 도로로 잇지 않았다.
- 세 학교의 확인된 대표좌표: 모두 해당 학교 부지 안에 있다.
- 망골 농구장 점: 망골조각공원 도형 안에 있다.

이는 출처 무결성과 형상 연결성의 검사다. 모든 건물의 현재 외관, 실제 출입구, 이용 가능 여부 또는 플레이 이동을 검증했다는 뜻은 아니다. 사진에 따른 주 외벽, 부분 외벽의 비교는 이 데이터 변환 단계에서 수행하지 않았으며 facade 검토 상태는 `not-reviewed`로 남긴다.

## 높이와 지형의 한계

847개 건물 원천 객체 가운데 높이 또는 층수 태그가 있는 것은 3개이며, 844개는 미확인이다. 렌더러의 기본 높이는 시각화를 위한 가정이며 실제 조사 높이로 기록하거나 원태그에 넣지 않는다.

**이 버전은 DEM을 취득하지 않았고 지면을 평면으로 표시한다.** 실제 경사, 단차, 옹벽과 계단의 높이는 재현을 완료한 것으로 표시하지 않는다. 도로의 `bridge`, `tunnel`, `layer`, `incline`, `width` 등 원태그는 존재하는 대로 보존하지만 평면 원자료만으로 서로 다른 높이의 통행 가능성을 확정하지 않는다.

## 저작자 표시와 이용 조건

OSM 원자료와 이를 변환한 지도 데이터는 [Open Data Commons Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/)을 따른다. 지도와 공개 데이터에서 **© OpenStreetMap contributors**를 표시하고 [OSM 저작권 안내](https://www.openstreetmap.org/copyright) 및 ODbL 링크를 유지한다. 압축본과 GeoJSON을 배포할 때도 원래 출처와 이용 조건을 제거하지 않는다. 이 데이터의 ODbL 조건은 프로젝트 코드나 다른 제공자의 사진에 임의로 적용하지 않는다.

학교의 공식 안내와 공개 지도에서 별도로 확인한 장소 주석은 원래 OSM 태그와 분리한다. 다른 지도 제공자의 화면을 OSM 원자료에 복사하거나 사진과 지도를 자유 이용 가능한 텍스처로 간주하지 않는다. 해당 주석의 출처와 확인 범위는 장소 출처 기록을 따른다.

공식 기술 참고: [OSM API 0.6](https://wiki.openstreetmap.org/wiki/API_v0.6), [Overpass QL](https://wiki.openstreetmap.org/wiki/Overpass_API/Overpass_QL), [OSM 저작권과 표시](https://www.openstreetmap.org/copyright).
