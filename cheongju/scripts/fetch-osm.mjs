// 청주 OSM 데이터 받기 (Overpass, 타일로 나눠 받아 합침) → raw/osm.json
import fs from 'node:fs';
import { BBOX } from './site.mjs';
const NT = 8; // 8×8 조각 (서버 부담 줄이기)
const UA = { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'campus-world-builder/1.0' };
const EPS = ['https://overpass-api.de/api/interpreter'];
fs.mkdirSync('raw/osm-tiles', { recursive: true });
const q = B => `[out:json][timeout:300];
(
  way["building"](${B});
  way["highway"](${B});
  way["natural"~"water|wood|scrub|bare_rock"](${B});
  way["landuse"~"forest|grass|park|cemetery|recreation_ground|meadow|farmland|orchard"](${B});
  way["leisure"~"park|pitch|golf_course|stadium"](${B});
  way["waterway"](${B});
  way["amenity"~"university|school|college"](${B});
  relation["natural"~"wood|water"](${B});
  relation["landuse"~"forest"](${B});
  relation["amenity"="university"](${B});
  node["place"~"neighbourhood|quarter|suburb|village"](${B});
  node["railway"="station"](${B});
  node["natural"="peak"](${B});
);
out geom;`;
for (let a = 0; a < NT; a++) for (let b = 0; b < NT; b++) {
  const f = `raw/osm-tiles/${a}_${b}.json`;
  if (fs.existsSync(f)) continue;
  const s = BBOX.s + (BBOX.n - BBOX.s) * a / NT, n = BBOX.s + (BBOX.n - BBOX.s) * (a + 1) / NT;
  const w = BBOX.w + (BBOX.e - BBOX.w) * b / NT, e = BBOX.w + (BBOX.e - BBOX.w) * (b + 1) / NT;
  const B = [s, w, n, e].map(v => v.toFixed(5)).join(',');
  let ok = false;
  for (let t = 0; t < 14 && !ok; t++) {
    const u = EPS[t % EPS.length];
    if (t) await new Promise(r => setTimeout(r, Math.min(60000, 8000 * t)));
    const r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q(B)), headers: UA, signal: AbortSignal.timeout(330000) }).catch(e => ({ ok: false, status: e.message, text: async () => '' }));
    const txt = r.ok ? await r.text() : '';
    if (r.ok && txt.startsWith('{') && txt.includes('"elements"')) { fs.writeFileSync(f, txt); ok = true; console.log(f, (txt.length / 1e6).toFixed(1) + 'MB'); }
    else console.log(f, u, r.status, txt.slice(0, 100));
  }
  if (!ok) { console.log('실패', f); process.exit(1); }
}
// 합치기 (같은 id는 한 번)
const seen = new Set(), els = [];
for (const f of fs.readdirSync('raw/osm-tiles')) for (const e of JSON.parse(fs.readFileSync('raw/osm-tiles/' + f)).elements) {
  const k = e.type + e.id; if (seen.has(k)) continue; seen.add(k); els.push(e);
}
fs.writeFileSync('raw/osm.json', JSON.stringify({ elements: els }));
const c = {};
for (const e of els) { const k = e.type + ':' + (e.tags?.building ? 'building' : e.tags?.highway ? 'highway' : 'other'); c[k] = (c[k] || 0) + 1; }
console.log(c);
