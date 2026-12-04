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
