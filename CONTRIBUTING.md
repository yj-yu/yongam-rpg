# 아는 길 하나부터

코드, 사진, 장소 조사, 글, 번역, 접근성과 테스트 모두 이 동네를 개선하는 기여입니다. 작고 확인 가능한 수정부터 시작해 주세요.

## 1. 바꾸고 싶은 곳을 설명하기

저장소의 **Issues → New issue → 장소 수정 제안**을 엽니다. 화면의 **함께 만들기**에서 예시를 복사해도 됩니다.

```text
장소: 망골공원 농구장
고치고 싶은 점: 공원에서 농구장으로 들어가는 길을 더 정확히 표현하고 싶습니다.
확인 자료: [공개 지도 링크 또는 직접 찍은 사진]
확인 날짜: [날짜]
자료 이용 조건: 제가 찍은 사진이며 이 프로젝트에서 사용할 수 있습니다.
```

주소나 공개 지도 링크 한 개만으로도 조사를 시작할 수 있습니다. 다른 사람의 얼굴, 차량 번호, 집 내부와 사적인 이야기는 동의 없이 올리지 마세요. 공개된 거리뷰를 참고할 때에는 원문 링크와 관찰 내용을 남기고, 이용 권한을 확인하지 않은 사진을 텍스처로 복사하지 않습니다.

## 2. 검토하고 실제 변화로 연결하기

유지보수자가 위치, 근거와 이용 조건을 검토합니다. 채택한 제안은 해당 Issue를 참조하는 PR로 이어집니다. PR에는 다음 네 가지를 남깁니다.

- 바꾸는 장소의 ID와 고치는 이유
- 근거 URL, 확인 날짜와 사용할 수 있는 범위
- 바뀐 장면과 직접 확인한 이동 경로
- 관련 Issue와 실제 반영 커밋

제안 접수, 검토, 코드 반영과 배포는 서로 다른 단계입니다. 복사한 프롬프트가 자동으로 코드를 수정하거나 배포하지는 않습니다.

## 3. 내 기여가 어디에 남는지 보기

코드 기여는 PR과 Git 커밋 이력에 남습니다. 장소 조사나 사진, 번역처럼 코드 밖의 기여도 관련 Issue, PR, 반영된 파일 및 커밋을 연결해 `docs/CREDITS.md`에 기록할 수 있습니다. 공개 크레딧에는 기여자가 동의한 이름이나 닉네임만 사용합니다. 순위나 검증되지 않은 포인트를 만들지 않습니다.

개인 정보를 공개하지 않고도 제안할 수 있습니다. 크레딧 공개를 원하지 않아도 검토 기준은 같습니다. 아직 반영하지 않은 제안에 완료 표시를 붙이지 않습니다.

## 코드로 기여하기

1. 이 저장소를 Fork하고 작은 작업 브랜치를 만듭니다.
2. `data/places.json`의 장소 메모, UI 번역 또는 렌더러 등 필요한 파일만 고칩니다.
3. `npm run check`, `npm test`, `npm run build`를 실행합니다.
4. 브라우저의 기본 보행 화면에서 수정한 장소와 이동 경로를 직접 확인합니다. 휴대폰 조작이나 저장 위치를 건드렸다면 이동과 점프 버튼, 저장 후 재개도 확인합니다.
5. PR에 무엇을 왜 고쳤는지, 어떻게 확인했는지 남깁니다.

지도 원본의 좌표와 태그는 근거 없이 바꾸지 않습니다. OSM 원자료와 우리 검증 주석을 구분합니다. 출처가 있는 실제 지물을 쓰고, 모르는 구역을 임의 건물로 채우지 않습니다. 원자료를 갱신했다면 취득 정보, 압축 원본과 변환 검증 기록을 함께 갱신합니다.

현재 앱은 `scene.js`의 원근 장면을 사용합니다. WebGL을 지원하지 않을 때도 `software-renderer.js`가 같은 장면을 그립니다. 실행 주소 뒤에 `?renderer=software`를 붙여 CPU 경로를 확인할 수 있습니다. PR에는 실제 확인한 렌더러와 기기를 기록하고, 한 경로의 성공을 다른 경로까지 확인한 것으로 적지 않습니다. `scene-map.js`는 현재 앱에서 호출하지 않는 이전 구현입니다.

## 다른 동네 만들기

같은 장소는 이 저장소에서 계속 발전시킵니다. 다른 실제 장소는 [제작 예시](docs/BUILD-YOUR-NEIGHBORHOOD.md)를 바탕으로 별도 저장소와 배포를 만듭니다. 각자의 저장소에는 위치 근거, 이용 조건, 실행 방법과 유지보수 연락 경로가 있어야 합니다. 허브 연결은 소스 커밋, 배포 결과와 실제 플레이를 확인한 후 진행합니다.

---

## English

Choose a place, explain a small change, and add a public source or a photo you may share. Open a **Place update** issue. You do not need to write code.

Maintainers check location evidence and rights, then connect accepted proposals to pull requests, changed files and the merged commit. Only implemented contributions with consented public names belong in credits. An issue is a proposal, not proof of implementation or deployment.

For code, fork this repository, make a focused change, run `npm run check`, `npm test` and `npm run build`, and inspect the affected scene in a browser. Include your evidence and checks in the PR. Keep original source tags separate from annotations, preserve OSM attribution and license, and do not invent geometry or republish unlicensed street-view imagery.

The app opens in a perspective walking scene. Check the affected walking route, touch movement and jump controls, and saved-position resume as applicable. `scene.js` uses WebGL or the CPU renderer for the same scene; append `?renderer=software` to exercise the CPU path. Record the devices and rendering paths you actually observed. The older `scene-map.js` is not called by the current app.

Continue this repository for Yongam-dong. A different real neighborhood should have its own repository and deployment, then join the hub through a source, rights and playability review.
