#!/usr/bin/env bash
# Assemble the previously verified city engine, keeping legacy playable and all map evidence.
set -euo pipefail
cd "$(dirname "$0")/.."
root="$PWD"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
template_sha=6d661b92fdadffa1b1db7357128121533f8d369f
core_sha=7bd651ee435aaf9398d6d7be729bc916a5c18830
clone_pinned() {
  git init -q "$1"
  git -C "$1" remote add origin "https://github.com/yj-yu/$2.git"
  git -C "$1" fetch --depth=1 origin "$3"
  git -C "$1" checkout -q --detach FETCH_HEAD
  test "$(git -C "$1" rev-parse HEAD)" = "$3"
}
clone_pinned "$work/template" world-rpg-template "$template_sha"
clone_pinned "$work/core" rpg-core "$core_sha"
stage="$work/stage"
python "$work/core/tools/prepare_city.py" "$work/template/examples/city-world.json" data/raw-osm.osm.gz "$stage"
# Retain and verify the existing acquired XML rather than fetching new OSM.
printf '%s  %s\n' 2eaf68b11e3792a3d66ad7cebe9747fd5d2f2c3a61c64aedf0f6a020b82270ae "$stage/data/raw/osm/t00.osm" | sha256sum -c -
for f in data/raw-relation-*.osm.gz; do
  gzip -dc "$f" > "$stage/data/raw/osm/t-$(basename "$f" .gz)"
done
cp data/places.json "$stage/data/places.json"
python "$work/core/tools/fetch_dem.py" "$stage"
cp "$work/template/upstream/tools/build_campus.py" "$stage/tools/build_campus.py"
python "$stage/tools/build_campus.py"
python "$work/core/tools/classify_city.py" "$stage"
python "$work/core/tools/road_evidence.py" "$stage"
python "$work/core/tools/road_profile.py" "$stage"
python "$work/core/tools/lane_review.py" "$stage"
python "$work/core/tools/apply_height_evidence.py" "$stage" "$work/template/examples/yongam-height-evidence.json"
python "$work/core/tools/surrounding_dem.py" "$stage"
python "$work/template/tools/check_staged_map.py" "$stage"
bash "$work/template/tools/prepare_shop_data.sh" "$work/core" "$stage"
python "$work/template/tools/build_city.py" "$stage" "$work/city"
for f in "$work/city/"*.js; do node --check "$f"; done
# Build the existing independent renderer first; retain it as a fully working fallback.
npm run build
mv dist "$work/legacy"
mkdir dist
cp -a "$work/city/." dist/
cp -a "$work/legacy" dist/legacy
cp -a "$work/legacy/docs" dist/docs
cp "$work/legacy/README.md" "$work/legacy/CONTRIBUTING.md" "$work/legacy/HANDOFF.md" "$work/legacy/LICENSE" dist/
cp vendor/THREE-LICENSE.txt dist/THREE-LICENSE.txt
touch dist/.nojekyll
# Always provide an accessible escape hatch for devices without WebGL.
python - <<'PY'
from pathlib import Path
p=Path("dist/index.html")
s=p.read_text(encoding="utf-8")
mark='<a id="attr"'
if s.count(mark)!=1: raise SystemExit("Unexpected city markup")
s=s.replace(mark,'<a id="legacy-link" href="./legacy/" title="이전 버전 / Classic version">Classic / 이전 버전</a>\n'+mark)
p.write_text(s,encoding="utf-8")
p=Path("dist/city.css")
p.write_text(p.read_text(encoding="utf-8")+'\n#legacy-link{position:fixed;z-index:30;right:8px;bottom:22px;background:#f8fafce8;color:#16303b;padding:5px 8px;font:11px system-ui;border-radius:6px;text-decoration:none}\n',encoding="utf-8")
PY
cat > dist/ENGINE-NOTICES.txt <<'EOF'
World RPG city runtime: yj-yu/world-rpg-template revision 6d661b92fdadffa1b1db7357128121533f8d369f
Public compatible engine source: yj-yu/kyungpook-rpg c3c4cbe2aa5511e8f15a0d43a3fd63fe934aec49.
Project-specific reuse for Yongam RPG requested by the project owner. No blanket license is asserted for upstream project code; retain source attribution and all original notices.
Three.js and GLTFLoader: MIT, see THREE-LICENSE.txt.
CC0 model packs: see models/cc0/CREDITS.txt, models/kenney/License-*.txt and provenance/assets-manifest.json.
Road profiles distinguish tagged evidence from illustrative widths, surfaces and markings. Grade-separated road decks remain unresolved.
Geography: © OpenStreetMap contributors, ODbL 1.0; Mapzen Terrarium terrain tiles (AWS).
Building heights without evidence are illustrative estimates; no verified survey is asserted.
Legacy code: see legacy/LICENSE and legacy/vendor/THREE-LICENSE.txt.
EOF
# Browser checks are release gates, not post-deploy checks.
test -n "${NODE_PATH:-}"
node "$work/template/tools/smoke_city.cjs" "$root/dist" "$root/city-qa"
python - <<'PY'
import json
from pathlib import Path
p=Path("dist/city-build.json")
d=json.loads(p.read_text());d["status"]="browser-smoke-tested";d["template_revision"]="6d661b92fdadffa1b1db7357128121533f8d369f";d["core_revision"]="7bd651ee435aaf9398d6d7be729bc916a5c18830"
p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+"\n")
PY
test -s dist/legacy/index.html
test -s dist/legacy/vendor/three.module.min.js
echo "City engine assembled and browser-tested; legacy remains available."
