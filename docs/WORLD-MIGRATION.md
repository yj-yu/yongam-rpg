# 용암동 WORLD RPG 전환 / Yongam migration

Target: a high-quality real-world 3D neighborhood built from the compatible world template, not a new lightweight renderer. Keep the current playable release until the replacement is verified.

## Inputs and evidence

- Use data/raw-osm.osm.gz and data/places.json as the original geography and place evidence; retain docs/PLACE-SOURCES.md and ODbL attribution.
- Origin [127.507625, 36.613539], bbox [127.49139, 36.60050, 127.52386, 36.62658].
- The library's three above-ground floors are documented; match the actual footprint before applying. Individual apartment heights and facade details require further evidence. Do not claim exact heights or copy restricted street imagery.
- Preserve public-street navigation, local privacy and safe exploration.

## Build order

1. Verify the imported engine and CC0 inventory in [world-rpg-template](https://github.com/yj-yu/world-rpg-template).
2. Stage the OSM input using [RPG Core city staging](https://github.com/yj-yu/rpg-core/blob/main/docs/CITY-STAGING.md) after testing it; acquire permitted real elevation data.
3. Integrate a city profile, real terrain, realistic facades and roads, reusable street/vegetation/vehicle assets, lighting, navigation, local culture and safe gameplay. Keep template-specific school identity out.
4. Compare actual screenshots, test desktop/mobile, collisions, saved location, bilingual UI, and any enabled multiplayer/travel. Document exact evidence and performance.
5. Deploy the verified replacement to main; preserve the prior history and public URL.

Current state: plan and agent entrypoint only. The existing runtime is unchanged; no 3D improvement or deployment is implied by this document.

## 2026-12-04 engine rollout

The template browser test [47346669407](https://github.com/yj-yu/world-rpg-template/actions/runs/47346669407) passed desktop and native Chromium touch movement, rendering, place selection and clearing. The release workflow now assembles the city runtime from pinned WORLD template `52d08e2b0ff61098bf0bdf4f798d74fed91339fb` and RPG Core `58e2ddb4c7948583491d83c32281161cec4578cc`, using the preserved Yongam OSM acquisition and real DEM. It repeats browser QA before Pages deployment. The existing CPU-capable renderer is packaged at `/legacy/`; the new root includes a visible fallback link. No vehicle, multiplayer, model placement, measured facade or real-device performance claims are made. The project owner has requested this project-specific engine reuse; a general upstream redistribution license has not been established, and upstream and third-party notices are retained. This commit configures the rollout, not proof of successful Pages deployment. Inspect the matching Actions run before reporting public availability.

한국어: 새 엔진은 검증된 원본 버전으로 고정해 실제 용암동 OSM과 고도를 다시 조립하며 데스크톱/모바일 브라우저 테스트에 통과한 경우에만 배포합니다. 이전 버전은 legacy 경로에 보존됩니다. 실제 공개 여부는 배포 결과 확인 후 기록합니다.
