#!/usr/bin/env bash
# 청주 전체 월드를 사이트 맨 위에 놓고, 그전 용암동 월드는 yongam/, 처음 판은 legacy/에 그대로 둔다.
# build-world-release.sh가 만든 dist(용암동 월드 + legacy)를 받아 다시 묶는다.
set -euo pipefail
cd "$(dirname "$0")/.."
test -s dist/index.html
test -s dist/legacy/index.html
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mv dist "$work/yongam"
mv "$work/yongam/legacy" "$work/legacy"
# 용암동 월드의 '이전 버전' 단추는 한 칸 위 legacy/를 가리키게 한다
sed -i 's|href="./legacy/"|href="../legacy/"|' "$work/yongam/index.html"
(cd cheongju && npm ci --omit=dev --no-audit --no-fund && npx vite build --base=./ --outDir "$work/cheongju" --emptyOutDir)
mkdir dist
cp -a "$work/cheongju/." dist/
cp -a "$work/yongam" dist/yongam
cp -a "$work/legacy" dist/legacy
cp cheongju/LICENSE dist/CHEONGJU-LICENSE.txt
touch dist/.nojekyll
test -s dist/data/world.json
test -s dist/campus/cbnu.glb
test -s dist/yongam/index.html
test -s dist/legacy/index.html
echo "청주 월드(맨 위), 용암동 월드(yongam/), 처음 판(legacy/) 묶음 완료."
