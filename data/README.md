# 보존한 지도 자료

- `world.geojson`: 런타임에서 읽는 실제 OSM 형상. WGS84 경도, 위도 순서다.
- `raw-osm.osm.gz`: 공식 bbox API의 원문 응답을 바이트 변경 없이 압축한 자료다.
- `raw-relation-*.osm.gz`: 범위 밖 내부 링을 보완한 원문 relation 응답이다.
- `conversion-report.json`: 원본 파일 해시, 취득 URL과 시각, 변환 수량 및 제외 사유다.
- `validation.json`: 파생 GeoJSON과 원자료의 좌표, 태그, 도로 node 및 학교 기준점을 대조한 결과다.
- `*acquisition*.json`, `*headers.txt`: 원자료 취득 기록이다. `overpass-error-response.html`은 실패 응답이며 지도 데이터가 아니다.
- `places.json`: 별도 출처로 확인하는 장소 주석이다. OSM 태그에 없는 동 번호 등을 원태그와 구분한다.

원본 및 파생 OSM 데이터: **© OpenStreetMap contributors**, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). 자세한 출처, 범위, 검증과 한계는 [데이터 감사 문서](../docs/DATA.md)를 따른다.

```sh
python3 tools/convert-osm.py
```

위 명령은 저장소 루트에서 실행한다. 압축본의 해시를 확인하고 네트워크 요청 없이 같은 지도 형상과 감사 기록을 다시 만든다.
