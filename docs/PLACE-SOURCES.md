# 용암동 장소 근거

확인 기준일: **2026-12-04**. 좌표는 WGS84이며 `data/places.json`의 순서는 **[경도, 위도]**입니다. 공개된 장소 자체를 기술하며 개인의 거주, 출생, 학교 이력이나 이동 경로를 기록하지 않습니다.

## 현재 반영 가능한 장소

10개 레코드 중 9개에는 출처와 대응하는 좌표가 있습니다. 큰사랑약국은 공식 주소를 확인했으나 원자료의 위치 지물을 독립적으로 확인하지 못하여 `coordinates: null`, `positionEvidence: unverified`로 남겼습니다. 이 항목을 임의 좌표로 지도에 표시하지 않습니다.

| ID | 장소 | 주소 | 경도, 위도 | 위치 근거 |
| --- | --- | --- | --- | --- |
| yongam-elementary | 용암초등학교 | 원봉로 55 | 127.508077, 36.613931 | 학교 공식 지도 대표점, OSM way/453250812와 일치 |
| wonbong-middle | 원봉중학교 | 중흥로 99 | 127.505678, 36.614134 | 학교 공식 지도 대표점, OSM way/453250803와 일치 |
| cheongseok-high | 청석고등학교 | 원봉로 75 | 127.5061118, 36.6152126 | 학교 공식 지도 대표점, OSM way/453250808와 일치 |
| deogil-myville | 중흥마을5단지 덕일마이빌아파트 | 중흥로 148, 용암동 2537 | 127.5118700, 36.6166568 | OSM way/462026542 면적 중심, 공식 주소와 공개 지도 대조 |
| yongam-jugong-1 | 용암주공1단지아파트 | 원봉로 52, 용암동 2108 | 127.5090629, 36.6149209 | 공개 지도와 대조한 101~105동의 면적 가중 중심 |
| yongam-jugong-1-103 | 용암주공1단지 103동 | 원봉로 52, 103동 | 127.5092463, 36.6148269 | OSM way/452961491 외곽선과 공개 지도 동 번호 대조 |
| cheongju-city-library | 청주시립도서관 | 용암로 55 | 127.5058417, 36.6123808 | OSM node/1645266206, 공식 도서관 주소 |
| keunsarang-pharmacy | 큰사랑약국 | 월평로 182 | 미확인 | 청주시 상당보건소 공식 주소만 확인 |
| manggol-park | 망골조각공원 | 용암동 1591 일원 | 127.5022784, 36.6105095 | OSM way/462046051 면적 중심 |
| manggol-basketball | 망골공원 농구장 | 망골조각공원 일원 | 127.5025914, 36.6108561 | OSM node/9130230462, sport=basketball |

주소는 모두 충청북도 청주시 상당구입니다. 공식 학교 핀은 안내용 대표점으로, 정문이나 건물 모서리를 뜻하지 않습니다. OSM 다각형의 면적 중심도 출입구를 뜻하지 않습니다. 농구장은 OSM에 점으로만 등록되어 있으므로 이를 바탕으로 경기장 외곽선, 규격, 골대 위치나 현재 노면 상태를 만들어 넣지 않습니다.

## 범위와 상대 배치

재현 중심은 **[127.507625, 36.613539]**입니다. 표시 범위는 다음과 같이 고정합니다.

| 방향 | 좌표 |
| --- | --- |
| 남 | 36.60050 |
| 북 | 36.62658 |
| 서 | 127.49139 |
| 동 | 127.52386 |

주요 학교, 망골공원과 덕일마이빌 부지의 확인된 외곽을 감싸는 기준 사각형은 서 127.5015435 / 동 127.5137066 / 남 36.6093601 / 북 36.6177184입니다. 이 사각형 중심에서 가장 먼 모서리까지의 근사 거리는 약 **715m**입니다. 생활 반경 약 2배라는 요청을 **약 1.45km 반경**으로 해석하여 그 원을 감싸는 약 2.9km 너비의 표시 사각형을 정했습니다. 지역 위도의 경도 길이를 반영한 근사 계산이며 행정동 경계, 개인의 실제 생활 반경, 보행 시간이나 조사 완료 영역이 아닙니다.

OSM 원자료 취득 범위인 남 36.600 / 북 36.632 / 서 127.490 / 동 127.525 안에 표시 범위가 포함됩니다. 원래 지도 지물을 잘라 다시 만든 척하지 않고 렌더러에서 표시 범위를 제한합니다. `origin`은 렌더링을 위한 중심점입니다.

좌표 기준으로 청석고는 원봉중 북쪽, 용암초는 원봉중 동쪽에 있습니다. 주공1단지는 용암초의 북동쪽, 덕일마이빌은 주공1단지의 북동쪽입니다. 청주시립도서관은 학교 묶음 남쪽, 망골공원은 도서관 서남쪽입니다. 이 상대 배치는 보행 연결이나 출입 가능 여부를 보장하지 않습니다.

## 장소별 원출처

### 학교

- [용암초등학교 공식 오시는 길](https://school.cbe.go.kr/cjyongam-e/M010208/): 원봉로 55와 공식 지도 링크의 36.613931, 127.508077을 확인했습니다.
- [원봉중학교 공식 오시는 길](https://school.cbe.go.kr/wonbong-m/M010211/): 중흥로 99와 36.614134, 127.505678을 확인했습니다.
- [청석고등학교 공식 오시는 길](https://school.cbe.go.kr/cs-h/M010209/): 원봉로 75와 36.6152126, 127.5061118을 확인했습니다.

학교 대표점은 각각 대응하는 OSM 학교 부지 안에 있습니다. OSM에는 원봉중학교라는 이름을 가진 다른 서쪽 지물 **way/462026535**도 있습니다. 공식 위치와 맞지 않아 해당 지물을 원봉중학교의 근거로 사용하지 않습니다. 원자료 태그를 조용히 수정하지 않고 불일치 경고를 남깁니다.

### 덕일마이빌

[K-apt 공개 입찰 단지 정보](https://www.k-apt.go.kr/bid/bidDetail.do?bidNum=20260521153320823)는 용암덕일마이빌아파트를 중흥로 148로 안내합니다. [K-apt 단지 목록](https://www.k-apt.go.kr/cmmn/introMmentPop.do?bjdCode=43111&searchOccuDate=201803&upYn=Y)의 지번은 용암동 2537입니다. [직접 확인한 카카오맵](https://map.kakao.com/?map_type=TYPE_MAP&q=%EC%B2%AD%EC%A3%BC+%EC%9A%A9%EC%95%94%EB%8D%95%EC%9D%BC%EB%A7%88%EC%9D%B4%EB%B9%8C&hId=11251858&mode=place&urlLevel=3&urlX=614451&urlY=866495)은 같은 주소를 중흥마을5단지덕일마이빌아파트로 표시합니다. 이 배치와 [OSM way/462026542](https://www.openstreetmap.org/way/462026542)의 주거 부지를 대조했습니다. OSM의 기존 명칭은 중흥마이빌아파트입니다.

### 용암주공1단지와 103동

공식 K-apt 목록은 같은 용암동 2108에 **주공1단지 5동**과 **용암2 7동**을 구분합니다. [직접 확인한 카카오맵](https://map.kakao.com/?map_type=TYPE_MAP&q=%EC%B2%AD%EC%A3%BC+%EC%9A%A9%EC%95%94%EC%A3%BC%EA%B3%B51%EB%8B%A8%EC%A7%80&hId=11330262&mode=place&urlLevel=3&urlX=613890&urlY=866023)에는 원봉로 52의 1단지와 동남쪽 2단지, 각각의 동 번호가 표시됩니다.

OSM의 **way/462026540**은 이름이 청주용암주공1단지아파트이지만 내부에 12개 아파트 외곽선을 포함합니다. 따라서 이 전체 다각형을 실제 1단지의 확정 경계로 사용하지 않습니다. 카카오맵의 동 번호와 주변 도로, 건물의 방향과 상대 배치를 OSM 외곽선과 대조한 결과는 다음과 같습니다.

| 공개 지도 동 번호 | 대응 OSM 건물 |
| --- | --- |
| 101동 | way/452961490 |
| 102동 | way/452961498 |
| 103동 | way/452961491 |
| 104동 | way/452961499 |
| 105동 | way/452961497 |

OSM 원태그에는 동 번호가 없습니다. 이 표는 별도로 확인한 연결 근거이며 원자료의 이름을 바꾼 것이 아닙니다. 103동의 좌표는 해당 외곽선의 면적 중심입니다. 단지의 대표점은 위 다섯 건물의 면적 가중 중심으로 계산했습니다. 세대 호수, 입주자, 현관 통제나 개인의 생활 정보는 조사하거나 저장하지 않았습니다.

### 도서관과 약국

[청주시립도서관 공식 찾아오시는 길](https://library.cheongju.go.kr/lib/front/index.php?g_page=guide&m_page=guide16_02)의 현재 주소는 용암로 55입니다. 과거 임시 이전 장소를 현 위치로 쓰지 않습니다. [공식 시설현황](https://library.cheongju.go.kr/lib/front/index.php?g_page=guide&m_page=guide15_02)은 지하1층, 지상3층으로 안내하므로 `buildingLevels: 3`은 지상층만 나타냅니다. [OSM node/1645266206](https://www.openstreetmap.org/node/1645266206)이 같은 위치에 있습니다. 이 생활권의 가까운 공공도서관으로 선택한 후보이며 특정되지 않은 다른 도서관과 동일하다고 주장하지 않습니다.

[청주시 상당보건소 공식 안내](https://www.cheongju.go.kr/sdhealth/index.do?introCheck=check)에서 큰사랑약국의 주소 월평로 182를 확인했습니다. 같은 이름의 다른 지역 약국과 구분합니다. 정확한 지도 지물을 이번 자료와 대조하지 못해 위치는 비워 두었습니다. 운영시간이나 의료 서비스의 현재 제공 여부는 이 가상 마을 데이터의 검증 범위가 아닙니다.

### 공원과 농구장

[청주시 공원 예약 자료](https://ticket.cheongju.go.kr/www/selectExprnWebView.do?exprnNo=545&key=8&pageIndex=1&pageUnit=8&searchCnd=all&viewMode=card)는 망골근린공원을 용암동 1591로 안내하며, [한국관광공사의 망골조각공원 소개](https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=80ce5251-e522-4de1-94a0-a3131251291f)에서도 공원을 확인할 수 있습니다. 공개 지도 대표점은 용암동 1440을 쓰고 부속시설은 다른 필지에 표시되어, 하나의 주소로 모든 시설의 입구를 단정하지 않습니다.

[공원 OSM way/462046051](https://www.openstreetmap.org/way/462046051) 안의 [농구장 node/9130230462](https://www.openstreetmap.org/node/9130230462)은 `leisure=pitch`, `sport=basketball`로 등록되어 있습니다. 이 점은 공원 광장 way/987781492 내부에 있습니다. 공개 지도에서 별도로 표시되는 족구장을 농구장으로 이름만 바꾸지 않았습니다.

## 실제 외관 관찰

로드뷰를 열었으나 카카오맵이 일시적 사용 불가 오류를 표시하여 거리뷰 관찰 완료로 기록하지 않습니다. 대신 아래 **두 학교의 공식 홈페이지 전경 사진을 직접 확인**했습니다. 원본 사진의 촬영 날짜는 확인하지 못했으므로 현재 외벽 상태나 보수 이후 모습까지 검증한 것은 아닙니다. 사진은 게임 자산에 복사하지 않았습니다.

| 장소 | 직접 관찰한 외관 | 출입면과 층수의 한계 |
| --- | --- | --- |
| 청석고 | 흰색과 옅은 회색의 긴 본관, 녹색 상단 띠, 노란 세로 기둥과 양끝 부분, 운동장을 향한 중앙 출입부와 넓은 앞계단 | 약 5개 창열이 보임. 건축물대장의 층수, 사진 촬영일과 정확한 방위는 미확인 |
| 원봉중 | 붉은 벽돌색의 긴 본관, 밝은 창 테두리, 회색 지붕과 후퇴한 상부, 왼쪽의 낮은 베이지색 연결 건물, 앞뜰을 향한 현관과 계단 | 상부 후퇴층을 포함해 약 5개 창열이 보임. 동별 높이, 건축물대장의 층수와 정확한 방위는 미확인 |

- [청석고 공식 홈페이지](https://school.cbe.go.kr/cs-h/)의 [전경 이미지](https://school.cbe.go.kr/hosts/cs-h/M01/tpl044/images/main_img.jpg). 확인한 파일의 SHA-256: `a64bcb5059723d4b70f02269d842aecc91896f6ae1d21f783c42bbfd94e6bc19`.
- [원봉중 공식 홈페이지](https://school.cbe.go.kr/wonbong-m/)의 [전경 이미지](https://school.cbe.go.kr/hosts/wonbong-m/M01/tpl029/images/main_img.jpg). 확인한 파일의 SHA-256: `03dd066f126b01442aa39a0620e3d43b74d3b2c6996843ac8cda0c7731e68c96`.

용암초 홈페이지 배너는 건물 전경이 아니므로 건물 형상 근거로 사용하지 않았습니다. 다른 건물의 외벽색, 층수, 정확한 출입문 위치도 근거 없이 지정하지 않습니다. 관찰된 창열 수를 곧바로 `buildingLevels`로 전환하지 않았습니다.

## 데이터 취득과 이용 조건

실제 지도 기하 자료는 OSM API에서 2026-12-04 07:00:58 UTC, 한국 시각 16:00:58에 받은 기록을 보존합니다. 취득과 변환의 전체 내용은 `data/osm-map-acquisition-attempt.json`, `data/conversion-report.json`, `data/validation.json` 및 별도 데이터 문서를 따릅니다. 검증은 출처 좌표와 외곽선 보존에 관한 것이며 모든 현재 건물, 높이, 지형 고도와 통행 가능 여부의 현장 조사로 확대하지 않습니다.

- 취득 범위: `https://api.openstreetmap.org/api/0.6/map?bbox=127.490,36.600,127.525,36.632`
- 원자료 보관: `data/raw-osm.osm.gz`. 압축 해제 SHA-256: `2eaf68b11e3792a3d66ad7cebe9747fd5d2f2c3a61c64aedf0f6a020b82270ae`.
- [OSM 저작권과 ODbL 안내](https://www.openstreetmap.org/copyright)
- [OSM 공개 타일 서버 정책](https://operations.osmfoundation.org/policies/tiles/)
- [Overpass 사용과 공개 서버 안내](https://wiki.openstreetmap.org/wiki/Overpass_API)

앱과 배포 데이터에 **© OpenStreetMap contributors** 및 저작권 안내 링크를 표시합니다. OSM에서 파생한 데이터의 재배포 조건과 게임 코드의 라이선스를 구분합니다. ODbL의 데이터 공유 조건을 MIT 등의 코드 라이선스로 대체하지 않습니다. 원자료와 파생 데이터, 변환 절차를 함께 보존합니다.

게임 실행 때마다 공개 OSM 서버나 Overpass에 같은 데이터를 요청하지 않습니다. 작은 범위의 일회성 취득 또는 적합한 다운로드 데이터를 검토하여 로컬 벡터 자료로 배포합니다. OSM 공개 타일 서버를 대량 다운로드하거나 오프라인 타일 저장소로 사용하지 않습니다. 카카오맵, 거리뷰와 기관 사진은 위치와 외관을 확인하는 참고 자료로만 쓰며 지도 이미지, 타일이나 사진을 자산으로 무단 복사하지 않습니다. 공개된 페이지라는 사실만으로 사진의 재배포 권한을 추정하지 않습니다.

## 아파트 층수 추가 확인

2026-12-04에 용암주공1단지 103동과 덕일마이빌 두 대상만 공식 자료로 추가 조회했습니다. 이번에 확인한 자료로는 동별 지상층수를 확정할 수 없어 두 항목에 `buildingLevels`를 추가하지 않았습니다.

| 대상 | 공식 자료에서 확인한 범위 | 남은 한계 |
| --- | --- | --- |
| 용암주공1단지 103동 | [K-apt 단지 목록](https://www.k-apt.go.kr/cmmn/introMmentPop.do?bjdCode=43&searchOccuDate=201608)은 1단지 5동, 600세대와 용암동 2108을 확인 | 이 목록에는 103동을 특정한 층수가 없습니다. 단지 최고층이나 세대수로 해당 동의 지상층수를 계산하지 않습니다. |
| 덕일마이빌 | [K-apt 공개 공고](https://www.k-apt.go.kr/bid/bidDetail.do?bidNum=20260521153320823)는 11개동, 856세대와 중흥로 148을 확인 | 동별 지상층수는 기재되지 않았습니다. 공고의 관리동 2층 회의실은 현장설명 장소이며 아파트 주거동의 층수 근거가 아닙니다. 단지 최고층을 모든 동에 적용하지 않습니다. |

검색에서 나온 민간 부동산 서비스의 건축물대장 재가공 정보나 매물 층수는 이번에 요구한 공식 원자료 확인을 대신하지 않았습니다. 동별 건축물대장 등 직접적인 근거를 확보하면 해당 동과 외곽선을 다시 연결한 뒤 반영합니다. 현재 원근 장면은 실제 좌표와 건물 외곽선을 유지하며, 높이 근거가 없는 건물에는 미검증 표현용 높이를 사용합니다.

## English implementation notes

The ten records distinguish official representative pins, OSM feature evidence and unverified positions. Nine records can be mapped; the pharmacy address is verified but its coordinate remains null and must not be rendered as a marker. Points are not entrances. The basketball point does not establish a court footprint.

The display rectangle encloses an approximately 1.45 km radius around the stated rendering origin, about twice the 715 m radius of the verified anchor envelope. This is a project display extent, not an administrative boundary or a person's actual travel history. Preserve original OSM geometry outside it and apply rendering clipping.

The official Wonbong Middle School pin resolves a duplicate OSM name. Jugong Complex 1 comprises the five individually matched footprints listed above; the OSM residential polygon labeled Complex 1 also encloses Complex 2 and must not be treated as a verified Complex 1 boundary. Building 103 was identified by comparing public map labels with the actual OSM footprint layout, without rewriting original OSM tags.

Two official school exterior photographs were inspected for facade cues. Their dates and compass directions are unknown; approximate visible window tiers were not promoted to statutory floor counts. Reference images are not redistributed. Cite OSM contributors and preserve ODbL requirements separately from the software license.

An additional official-source check did not establish above-ground floor counts for Jugong Complex 1 Building 103 or the individual Deogil Myville apartment blocks. K-apt confirms complex identity and building counts, but the inspected pages do not supply the required per-building floor evidence. No `buildingLevels` values were added for these apartments, and the complex maximum must not be applied to every building.
