# 전체 지도 재현 목록

이 목록은 원자료와 현재 장면의 배치 규칙을 대조한다. **실제 사진과 게임 장면의 비교를 완료한 기록이 아니다.** 브라우저 QA와 공개 배포 관찰은 `HANDOFF.md`에서 별도로 관리한다.

## 다시 만들기

저장소 루트에서 실행한다. 네트워크나 외부 패키지는 필요하지 않으며 원본 GeoJSON을 수정하지 않는다.

```sh
node tools/export-inventory.mjs
```

- `data/reconstruction-inventory.json`: 원자료 3,280개 전체의 안정 ID, 원본 버전과 URL, 원형 데이터 위치, 높이 근거, 표시 객체 대응 및 제외 여부.
- `data/reconstruction-scene.json`: 현재 `scene.js`의 배치 규칙에 들어오는 객체 배열. 공용 `real-world-reconstruction` 스킬의 `scripts/audit_map.py`에 inventory로 전달할 수 있다.

각 항목은 안정적인 `id`, 정규화한 `kind`와 `revision`을 갖는다. 표시 건물은 OSM 객체 ID에 원래 다각형 순서를 붙인다. 건물 하나의 여러 메시를 별도 건물로 세지 않는다. MultiPolygon의 각 외곽은 실제 장면처럼 별도 배치로 세며 내부 구멍은 원본 참조에 남긴다. `building:part`가 있다면 장면과 동일하게 별도 원천 다각형으로 취급하고 부모 건물과 임의 병합하지 않는다.

`revision`은 지도, 장소, 장면, 기하, 소프트웨어 렌더러, 앱, 스타일, HTML 및 Three.js 배포 파일의 SHA-256 묶음이다. 공유 형상이나 재질이 바뀌면 다시 생성해 이전 리뷰와 구분한다. 커밋 SHA나 배포 성공을 대신하는 값은 아니다. 장면의 지물 선택 규칙이 바뀌면 이 작은 exporter도 함께 맞춘다.

## 현재 범위 대조

| 범위 | 개수 | 의미 |
| --- | ---: | --- |
| 원자료 전체 지물 | 3,280 | 표시되지 않는 점과 표시 범위 밖 지물도 원본 목록에 남김 |
| 원자료 건물 객체 | 847 | OSM ID 수 |
| 원자료 건물 외곽 | 854 | MultiPolygon 외곽을 분리한 수 |
| 표시 건물 인스턴스 | 679 | 장면의 경계 교차 규칙을 통과한 건물 외곽 |
| 표시 도로 구간 | 1,285 | 실제 선을 표시 경계에서 자른 장면 구간 |
| 표시 공원 면 | 46 | 공원, 정원 및 recreation_ground |
| 표시 수면 면 | 47 | 장면의 수면 선택 규칙에 해당하는 다각형 |
| 전체 표시 객체 목록 | 2,209 | 위 항목과 학교 부지 등 다른 표시 면, 수평 지면 1개 포함 |

장면은 다각형의 외접 사각형이 표시 범위와 만나는지를 확인한다. 따라서 표시 대상 판정은 모든 정점이 경계 안이라는 뜻이 아니다. 도로의 clipped segment도 가지마다 나눈 전체 교차로 그래프가 아니다. **교차로와 분기별 구간의 완전한 별도 목록은 아직 없다.** 목록은 이 빈 부분을 숨기지 않는다.

표시하지 않는 원자료는 삭제하지 않는다. `placement: not-loaded`는 경계 밖 형상 또는 현재 렌더러가 그리지 않는 종류를 포함하며, 현장에 시설이 없다는 판단이 아니다. 새 위치나 도로를 합성하지 않는다.

## 근거와 남은 조사

건물의 외곽은 OSM 원자료에 따른다. 높이는 `geo.js`와 같은 우선순위로 분류한다. 유효한 OSM 높이, 층수에 3.1m를 곱한 표현용 추정, 근거가 없을 때 9m 기본값을 구분한다. 이 구분은 현장 실측이나 외관 검증이 아니다.

원봉중학교와 청석고등학교는 공식 사진에서 부분 외관을 관찰한 장소 두 곳이다. 사진의 주 방향과 날짜가 미확인이고 개별 건물 외곽과 게임 카메라를 맞춘 비교는 하지 않았다. 따라서 이를 특정 건물의 `verified` 또는 주 입면 확인으로 승격하지 않는다. 현재 목록의 모든 개별 객체는 `reviewStatus: unseen`이며 실제 사진과 장면을 대조한 완료 건물은 0개다. 자세한 원출처와 관찰 범위는 [장소 근거](PLACE-SOURCES.md)를 따른다.

전체 표고 자료는 없다. 지면은 하나의 수평 표현 면이며 계단, 경사, 옹벽과 교량 높이는 검증된 지형으로 취급하지 않는다. 새로 확인한 게임 화면, 카메라 위치, 접근 방향과 사진 대조는 이 inventory와 분리한 JSONL 리뷰 이력에 추가한다. 확인하지 않은 객체는 그대로 남겨 누락을 추적한다.

## English

Run `node tools/export-inventory.mjs` to reproduce a read-only source and placement inventory. The source report retains all 3,280 OSM feature IDs; the scene array identifies 679 building instances, 1,285 clipped road segments, 46 park polygons and the other loaded surfaces. Source building objects (847), their outer polygons (854) and scene instances are separate populations.

The exporter shares geographic helpers with the renderer and fingerprints the shared scene dependencies. It records source geometry references and height evidence without modifying the GeoJSON. Re-run it after scene or source changes. A fingerprint is neither a Git commit nor deployment evidence.

Every individual object remains unseen in the visual review. The two school reference photographs are partial site evidence, with unknown principal orientation and no matched scene comparison. No building has been promoted to verified. There is no surveyed elevation model. Complete junction and branch-segment inventories remain a stated gap. Actual CPU/WebGL browser checks and public deployment observations belong in the separate handoff record; this inventory does not claim those checks.
