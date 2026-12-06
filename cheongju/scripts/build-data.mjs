// raw/osm.json + raw/terrain/*.png (+ raw/overture) → public/data/world.json, height.bin, cover.bin, t/<i>_<j>.json
// 좌표: 원점(LAT0, LON0), x = 동쪽(m), z = 남쪽(m)  (Three.js: -z가 북쪽)
// 청주판: 범위가 관악구의 아홉 배라 건물과 길은 1 km 조각(t/)으로 나눠 가까운 곳만 받는다
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { BBOX, LAT0, LON0 } from './site.mjs';

const KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KZ = 110950;
const toX = lon => (lon - LON0) * KX;
const toZ = lat => -(lat - LAT0) * KZ;
const r1 = v => Math.round(v * 10) / 10;

// ── 격자 (10 m) ─────────────────────────────────────────
const CELL = 20; // 관악구는 10 m. 청주는 넓어서 20 m (칸 수가 비슷하게)
const X0 = Math.ceil(toX(BBOX.w) / CELL) * CELL, X1 = Math.floor(toX(BBOX.e) / CELL) * CELL;
const Z0 = Math.ceil(toZ(BBOX.n) / CELL) * CELL, Z1 = Math.floor(toZ(BBOX.s) / CELL) * CELL;
const NX = (X1 - X0) / CELL + 1, NZ = (Z1 - Z0) / CELL + 1;
console.log('grid', NX, 'x', NZ, 'origin', X0, Z0);

// ── 고도 (Terrarium) ────────────────────────────────────
const Z = 14, tiles = new Map();
for (const f of fs.readdirSync('raw/terrain')) {
  const [, x, y] = f.replace('.png', '').split('_').map(Number);
  tiles.set(x + ',' + y, PNG.sync.read(fs.readFileSync('raw/terrain/' + f)));
}
function elevPix(px, py) { // 전역 픽셀 좌표 (z14 × 256)
  const tx = Math.floor(px / 256), ty = Math.floor(py / 256);
  const t = tiles.get(tx + ',' + ty);
  if (!t) return 0;
  const i = ((py - ty * 256) * 256 + (px - tx * 256)) * 4;
  return t.data[i] * 256 + t.data[i + 1] + t.data[i + 2] / 256 - 32768;
}
function elevLL(lat, lon) {
  const n = 2 ** Z * 256;
  const fx = (lon + 180) / 360 * n;
  const r = lat * Math.PI / 180;
  const fy = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n;
  const x = Math.floor(fx - 0.5), y = Math.floor(fy - 0.5), ax = fx - 0.5 - x, ay = fy - 0.5 - y;
  return (elevPix(x, y) * (1 - ax) + elevPix(x + 1, y) * ax) * (1 - ay) + (elevPix(x, y + 1) * (1 - ax) + elevPix(x + 1, y + 1) * ax) * ay;
}
const H = new Float32Array(NX * NZ);
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const x = X0 + i * CELL, z = Z0 + j * CELL;
  H[j * NX + i] = elevLL(LAT0 - z / KZ, LON0 + x / KX);
}
// 살짝 다듬기 (타일 계단 무늬 줄이기)
{
  const T = H.slice();
  for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) {
    let s = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += T[(j + b) * NX + i + a] * (a || b ? (a && b ? 1 : 2) : 4);
    H[j * NX + i] = s / 16;
  }
}
const hAt = (x, z) => {
  const fx = Math.min(Math.max((x - X0) / CELL, 0), NX - 1.001), fz = Math.min(Math.max((z - Z0) / CELL, 0), NZ - 1.001);
  const i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j;
  return (H[j * NX + i] * (1 - a) + H[j * NX + i + 1] * a) * (1 - b) + (H[(j + 1) * NX + i] * (1 - a) + H[(j + 1) * NX + i + 1] * a) * b;
};
let hmin = Infinity, hmax = -Infinity;
for (const v of H) { hmin = Math.min(hmin, v); hmax = Math.max(hmax, v); }
console.log('elev', hmin.toFixed(1), '~', hmax.toFixed(1));

// ── OSM ────────────────────────────────────────────────
const osm = JSON.parse(fs.readFileSync('raw/osm.json'));
const ring = g => g.map(p => [toX(p.lon), toZ(p.lat)]);
const area2 = pts => { let s = 0; for (let i = 0, n = pts.length; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
function pip(x, z, pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// 경계: 이 월드가 다루는 네모 (청주시 경계는 농촌까지 넓어 시가지만 담는다)
const boundary = [[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]];
const inGu = (x, z) => pip(x, z, boundary);

// ── 땅 종류 격자: 0 시가지 1 숲 2 공원, 잔디 3 물 4 운동장 5 캠퍼스 ──
const C = new Uint8Array(NX * NZ);
function fillPoly(pts, v, onlyIf) {
  let zmin = Infinity, zmax = -Infinity;
  for (const p of pts) { zmin = Math.min(zmin, p[1]); zmax = Math.max(zmax, p[1]); }
  const j0 = Math.max(0, Math.ceil((zmin - Z0) / CELL)), j1 = Math.min(NZ - 1, Math.floor((zmax - Z0) / CELL));
  for (let j = j0; j <= j1; j++) {
    const z = Z0 + j * CELL, xs = [];
    for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
      const [xa, za] = pts[a], [xb, zb] = pts[b];
      if ((za > z) !== (zb > z)) xs.push(xa + (z - za) / (zb - za) * (xb - xa));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const i0 = Math.max(0, Math.ceil((xs[k] - X0) / CELL)), i1 = Math.min(NX - 1, Math.floor((xs[k + 1] - X0) / CELL));
      for (let i = i0; i <= i1; i++) if (!onlyIf || onlyIf(C[j * NX + i])) C[j * NX + i] = v;
    }
  }
}
const coverOf = t => {
  if (!t) return -1;
  if (t.natural === 'water' || t.waterway === 'riverbank') return 3;
  if (t.natural === 'wood' || t.landuse === 'forest' || t.natural === 'scrub') return 1;
  if (t.natural === 'bare_rock') return 6;
  if (t.leisure === 'pitch' || t.leisure === 'stadium') return 4;
  if (t.leisure === 'park' || t.leisure === 'golf_course' || /grass|cemetery|recreation_ground|meadow/.test(t.landuse || '')) return 2;
  if (/farmland|orchard/.test(t.landuse || '')) return 8;
  if (t.amenity === 'university' || t.amenity === 'college') return 5;
  return -1;
};
// 높이 바탕 숲: 청주 시가지는 해발 35~80 m. 130 m 넘는 산(우암산, 상당산성, 부모산)은 숲으로 (OSM 숲 경계가 빈 곳)
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (H[j * NX + i] > 130) C[j * NX + i] = 1;
const order = [8, 5, 2, 1, 6, 4, 3];
for (const v of order) for (const e of osm.elements) {
  if (coverOf(e.tags) !== v) continue;
  if (e.type === 'way' && e.geometry) fillPoly(ring(e.geometry), v, v === 5 ? null : null);
  if (e.type === 'relation') for (const m of e.members || []) if (m.role === 'outer' && m.geometry) {
    const r = ring(m.geometry);
    if (Math.hypot(r[0][0] - r[r.length - 1][0], r[0][1] - r[r.length - 1][1]) < 1) fillPoly(r, v);
  }
}
const cAt = (x, z) => {
  const i = Math.round((x - X0) / CELL), j = Math.round((z - Z0) / CELL);
  return i < 0 || j < 0 || i >= NX || j >= NZ ? 0 : C[j * NX + i];
};

// ── 학교 캠퍼스: 학교 RPG(cbnu-rpg, knue-rpg)에서 내보낸 장면 자리 (raw/campus/<id>-meta.json, <id>-height.bin) ──
// rpg 좌표(원점 RO, 위도 1도 = 110574 m) → city 좌표. 캠퍼스 안 바깥 건물과 길은 걷어 내고 땅을 rpg 높이에 맞춘다
const CINFO = {
  cbnu: { name: '충북대학교', en: 'Chungbuk National University', url: 'https://yj-yu.github.io/cbnu-rpg/' },
  knue: { name: '한국교원대학교', en: 'Korea National University of Education', url: 'https://yj-yu.github.io/knue-rpg/' },
};
const CAMPUS = [];
for (const id of Object.keys(CINFO)) {
  const mf = `raw/campus/${id}-meta.json`; if (!fs.existsSync(mf)) continue;
  const M = JSON.parse(fs.readFileSync(mf)), RO = M.origin, RKX = 111320 * Math.cos(RO[1] * Math.PI / 180), RKZ = 110574;
  const T = { ox: (RO[0] - LON0) * KX, oz: -(RO[1] - LAT0) * KZ, sx: KX / RKX, sz: KZ / RKZ, dy: 0, base: M.base };
  const r2c = ([x, z]) => [T.ox + x * T.sx, T.oz + z * T.sz];
  const polys = M.campus.map(r => r.map(r2c));
  const hb = fs.readFileSync(`raw/campus/${id}-height.bin`), RH = new Float32Array(hb.buffer.slice(hb.byteOffset, hb.byteOffset + hb.length));
  const RG = M.grid;
  const rpgH = (xr, zr) => {
    const fx = (xr - RG.x0) / RG.cell, fz = (zr - RG.z0) / RG.cell;
    if (fx < 0 || fz < 0 || fx > RG.nx - 1.001 || fz > RG.nz - 1.001) return null;
    const i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, at = (i, j) => RH[j * RG.nx + i];
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
  const rH = (x, z) => rpgH((x - T.ox) / T.sx, (z - T.oz) / T.sz);
  const dist1 = (x, z, P) => { let d = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[j], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; let t = L ? ((x - ax) * dx + (z - az) * dz) / L : 0; t = Math.max(0, Math.min(1, t)); d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz)); } return pip(x, z, P) ? -d : d; };
  const polyDist = (x, z) => Math.min(...polys.map(P => dist1(x, z, P)));
  const diffs = [];
  for (const P of polys) for (const [x, z] of P) { const r = rH(x, z); if (r != null) diffs.push(hAt(x, z) - r); }
  diffs.sort((a, b) => a - b); T.dy = diffs.length ? diffs[diffs.length >> 1] : 0;
  let bb = [Infinity, Infinity, -Infinity, -Infinity]; for (const P of polys) for (const [x, z] of P) bb = [Math.min(bb[0], x), Math.min(bb[1], z), Math.max(bb[2], x), Math.max(bb[3], z)];
  let n = 0;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = X0 + i * CELL, z = Z0 + j * CELL;
    if (x < bb[0] - 100 || x > bb[2] + 100 || z < bb[1] - 100 || z > bb[3] + 100) continue;
    const d = polyDist(x, z); if (d > 80) continue;
    const r = rH(x, z); if (r == null) continue;
    const t = d <= 20 ? 1 : 1 - (d - 20) / 60, w = t * t * (3 - 2 * t);
    // 캠퍼스 안은 rpg 땅이 덮으니 city 땅은 살짝 밑에 (겹쳐 깜빡이지 않게)
    H[j * NX + i] = H[j * NX + i] * (1 - w) + (r + T.dy - (d < -CELL ? 0.5 : 0)) * w; n++;
    if (d <= 0) C[j * NX + i] = 7;
  }
  CAMPUS.push({ id, ...CINFO[id], T, polys, polyDist, b: M.b.map(b => ({ h: b.h, n: b.n, pts: b.p.map(r2c) })) });
  console.log(id, 'dy', T.dy.toFixed(2), 'm, terrain cells', n, 'buildings', M.b.length);
}
const inCampus = (x, z, m = 0) => CAMPUS.some(c => c.polyDist(x, z) <= m);
let campusPoly = []; // (옛 이름: 채움 건물 검사용)

// ── 건물 ─────────────────────────────────────────────
// 종류 코드: 0 기타 1 아파트 2 주택, 빌라 3 상업, 업무 4 학교, 대학 5 종교 6 공장, 창고 7 공공
const kindOf = b => {
  if (b === 'apartments') return 1;
  if (/^(house|residential|detached|semidetached_house|terrace|dormitory)$/.test(b)) return b === 'dormitory' ? 4 : 2;
  if (/^(commercial|retail|office|hotel|supermarket|mixed_use)$/.test(b)) return 3;
  if (/^(university|school|college|kindergarten)$/.test(b)) return 4;
  if (/^(church|temple|chapel|religious)$/.test(b)) return 5;
  if (/^(industrial|warehouse|garage|garages|shed|hut|roof|kiosk|greenhouse)$/.test(b)) return 6;
  if (/^(public|government|civic|hospital|train_station|transportation|fire_station)$/.test(b)) return 7;
  return 0;
};
let seed = 1;
const hash = (a, b) => { let h = Math.imul((a * 73856093) ^ (b * 19349663) ^ seed, 2654435761); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
function guessH(k, area, x, z, tag) {
  const r = hash(Math.round(x), Math.round(z));
  const F = 3.1;
  if (tag === 'roof' || tag === 'kiosk' || tag === 'shed' || tag === 'hut' || tag === 'garage' || tag === 'garages') return 3 + r * 1.5;
  switch (k) {
    case 1: return area < 300 ? (4 + Math.floor(r * 2)) * F : (12 + Math.floor(r * 13)) * 2.9;
    case 2: return area < 90 ? (1 + Math.floor(r * 2)) * F : (3 + Math.floor(r * 3)) * F;
    case 3: return area < 200 ? (3 + Math.floor(r * 3)) * F : (4 + Math.floor(r * 8)) * F;
    case 4: return (3 + Math.floor(r * 4)) * 3.6;
    case 5: return 10 + r * 8;
    case 6: return 4 + r * 6;
    case 7: return (3 + Math.floor(r * 4)) * 3.5;
    default: return area < 60 ? (1 + Math.floor(r * 2)) * F : area < 400 ? (3 + Math.floor(r * 3)) * F : (4 + Math.floor(r * 6)) * F;
  }
}
const buildings = [];
for (const e of osm.elements) {
  if (e.type !== 'way' || !e.tags?.building || !e.geometry) continue;
  const t = e.tags;
  if (t.building === 'construction' || t.location === 'underground' || t['building:levels:underground'] && !t['building:levels'] && t.layer < 0) continue;
  let pts = ring(e.geometry);
  if (pts.length > 2 && Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 0.01) pts.pop();
  // 거의 같은 점 빼기
  pts = pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.3);
  if (pts.length < 3) continue;
  let A = area2(pts);
  if (A > 0) { pts.reverse(); A = -A; } // 화면(x 동, z 남)에서 반시계(위에서 본) — Three 지붕 삼각형용
  const area = -A;
  if (area < 6) continue;
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const k = kindOf(t.building);
  let h = parseFloat(t.height);
  if (!(h > 0)) { const lv = parseFloat(t['building:levels']); if (lv > 0) h = lv * 3.2 + 0.8; }
  if (!(h > 0)) h = guessH(k, area, cx, cz, t.building);
  h = Math.min(h, 200);
  buildings.push({ pts, h: r1(h), k, cx, cz, area, name: t.name || '' });
}
if (CAMPUS.length) { const before = buildings.length; for (let i = buildings.length - 1; i >= 0; i--) if (inCampus(buildings[i].cx, buildings[i].cz, 5)) buildings.splice(i, 1); console.log('campus: removed osm buildings', before - buildings.length); }
console.log('osm buildings', buildings.length);

// ── 길 ───────────────────────────────────────────────
// 등급: 0 간선(trunk) 1 주(primary) 2 보조(secondary) 3 tertiary 4 동네길 5 골목, service 6 보행로 7 등산로 8 하천
const roadCls = t => {
  const h = t.highway;
  if (/^(motorway|trunk)(_link)?$/.test(h)) return 0;
  if (/^primary(_link)?$/.test(h)) return 1;
  if (/^secondary(_link)?$/.test(h)) return 2;
  if (/^tertiary(_link)?$/.test(h)) return 3;
  if (/^(residential|unclassified|living_street|busway)$/.test(h)) return 4;
  if (h === 'service') return 5;
  if (/^(footway|pedestrian|cycleway|corridor)$/.test(h)) return 6;
  if (/^(path|track|steps|bridleway)$/.test(h)) return 7;
  return -1;
};
const WIDTH = [22, 16, 12, 9, 6, 4, 2.4, 1.6, 7];
const roads = [];
for (const e of osm.elements) {
  if (e.type !== 'way' || !e.geometry) continue;
  const t = e.tags || {};
  let c = -1;
  if (t.highway) {
    if (t.tunnel && t.tunnel !== 'no') continue;
    if (t.highway === 'corridor' || t.indoor) continue;
    if (t.highway === 'footway' && (t.footway === 'sidewalk' || t.footway === 'crossing')) continue;
    c = roadCls(t);
  } else if (t.waterway === 'stream' || t.waterway === 'river' || t.waterway === 'canal') {
    if (t.tunnel && t.tunnel !== 'no') continue;
    c = 8;
  }
  if (c < 0) continue;
  let w = WIDTH[c];
  const lanes = parseFloat(t.lanes);
  if (c <= 3 && lanes > 0) w = Math.max(w * 0.6, Math.min(lanes * 3.3 + 2, 40));
  if (t.width && parseFloat(t.width) > 0 && c >= 4) w = Math.min(parseFloat(t.width), 14);
  if (t.oneway === 'yes' && c <= 3 && !(lanes > 0)) w *= 0.6;
  // 보행자 거리(성안길 등): 거리뷰로 보면 상가 사이 8~10 m 폭 포장길. 면(area=yes)은 길 띠로 그리지 않는다
  const ped = t.highway === 'pedestrian';
  if (ped && t.area === 'yes') continue;
  if (ped) w = parseFloat(t.width) > 0 ? Math.min(parseFloat(t.width), 14) : 8;
  const pts = ring(e.geometry);
  const oneway = t.oneway === 'yes' || t.oneway === '1' || t.junction === 'roundabout';
  roads.push({ c, w: r1(w), pts: t.oneway === '-1' ? ring(e.geometry).reverse() : pts, name: t.name || '', bridge: !!(t.bridge && t.bridge !== 'no'), oneway: oneway || t.oneway === '-1', ped });
}
if (CAMPUS.length) { // 캠퍼스 안 길은 rpg 길로 대신한다
  const keep = [];
  for (const r of roads) { let run = []; for (const p of r.pts) { if (inCampus(p[0], p[1], 0)) { if (run.length > 1) keep.push({ ...r, pts: run }); run = []; } else run.push(p); } if (run.length > 1) keep.push({ ...r, pts: run }); }
  console.log('campus: roads', roads.length, '->', keep.length); roads.length = 0; roads.push(...keep);
}
console.log('roads', roads.length);

// ── 큰길 바닥 고르기 ─────────────────────────────────────
// 고도 자료(SRTM 계열)에 큰 건물 덩어리가 섞여 큰길 위에 3~5 m 혹이 생긴다 (거리뷰: 서울대입구역 남쪽, 신림역 동쪽은 평평하거나 고르게 오른다).
// 보조도로 이상 길 띠 안의 칸끼리만 넓게(반경 80 m) 평균 내서 길 높이를 매끈하게 하고, 띠 바깥 20 m에서 원래 땅과 잇는다
{
  const R = new Float32Array(NX * NZ).fill(Infinity); // 큰길 가운데선까지 거리
  for (const r of roads) {
    if (r.c > 3 || r.bridge) continue;
    for (let k = 1; k < r.pts.length; k++) {
      const [ax, az] = r.pts[k - 1], [bx, bz] = r.pts[k], pad = r.w / 2 + 25;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - pad - X0) / CELL)), i1 = Math.min(NX - 1, Math.ceil((Math.max(ax, bx) + pad - X0) / CELL));
      const j0 = Math.max(0, Math.floor((Math.min(az, bz) - pad - Z0) / CELL)), j1 = Math.min(NZ - 1, Math.ceil((Math.max(az, bz) + pad - Z0) / CELL));
      const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = X0 + i * CELL, z = Z0 + j * CELL; let t = ((x - ax) * dx + (z - az) * dz) / L; t = Math.max(0, Math.min(1, t));
        const d = Math.hypot(x - ax - t * dx, z - az - t * dz) - r.w / 2; const q = j * NX + i; if (d < R[q]) R[q] = d;
      }
    }
  }
  const core = q => R[q] <= 5 && C[q] !== 7;
  // 띠 안 칸만 쓰는 분리 가능한 상자 평균 두 번 (≈ 가우스)
  const S = new Float32Array(NX * NZ), N = new Float32Array(NX * NZ);
  for (let q = 0; q < H.length; q++) if (core(q)) { S[q] = H[q]; N[q] = 1; }
  const box = (A, rad) => {
    const T = new Float32Array(A.length);
    for (let j = 0; j < NZ; j++) { let s = 0; for (let i = -rad; i < NX + rad; i++) { if (i + rad < NX && i + rad >= 0) s += A[j * NX + i + rad]; if (i - rad - 1 >= 0 && i - rad - 1 < NX) s -= A[j * NX + i - rad - 1]; if (i >= 0 && i < NX) T[j * NX + i] = s; } }
    const U = new Float32Array(A.length);
    for (let i = 0; i < NX; i++) { let s = 0; for (let j = -rad; j < NZ + rad; j++) { if (j + rad < NZ && j + rad >= 0) s += T[(j + rad) * NX + i]; if (j - rad - 1 >= 0 && j - rad - 1 < NZ) s -= T[(j - rad - 1) * NX + i]; if (j >= 0 && j < NZ) U[j * NX + i] = s; } }
    return U;
  };
  let s1 = box(box(S, 4), 4), n1 = box(box(N, 4), 4);
  let moved = 0, maxd = 0;
  for (let q = 0; q < H.length; q++) {
    if (R[q] > 25 || C[q] === 7 || n1[q] < 1) continue;
    const target = s1[q] / n1[q], w = R[q] <= 5 ? 1 : 1 - (R[q] - 5) / 20, d = Math.max(-6, Math.min(6, target - H[q])) * w; // 20 m 칸에서는 산비탈을 깎지 않게 6 m까지만
    H[q] += d; if (Math.abs(d) > 0.5) moved++; maxd = Math.max(maxd, Math.abs(d));
  }
  console.log('road grade: cells moved >0.5 m', moved, 'max', maxd.toFixed(1), 'm');
}

// ── 채움 건물: OSM에 건물이 없는 동네길 옆에 다세대, 상가를 추정해 세운다 ──
// (관악구 OSM 건물은 실제의 ~1/3 — 신림, 봉천 빌라촌이 비어 보이지 않게. 화면에서는 같은 모양, 데이터엔 f 표시)
const G = 20, grid = new Map();
const gk = (i, j) => i * 100003 + j;
function gAdd(x0, z0, x1, z1, item) {
  for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) {
    const k = gk(i, j); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(item);
  }
}
const bbox = pts => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, z] of pts) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return [a, b, c, d]; };
for (const b of buildings) { const bb = bbox(b.pts); gAdd(bb[0], bb[1], bb[2], bb[3], { t: 'b', pts: b.pts, bb }); }
for (const r of roads) {
  if (r.c === 7 || r.c === 6 && false) continue;
  for (let i = 0; i + 1 < r.pts.length; i++) {
    const a = r.pts[i], b = r.pts[i + 1], hw = r.w / 2;
    gAdd(Math.min(a[0], b[0]) - hw, Math.min(a[1], b[1]) - hw, Math.max(a[0], b[0]) + hw, Math.max(a[1], b[1]) + hw, { t: 'r', a, b, hw, c: r.c });
  }
}
function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz;
  let t = L ? ((px - a[0]) * dx + (pz - a[1]) * dz) / L : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz);
}
function rectFree(pts) {
  const bb = bbox(pts);
  const seen = new Set();
  const probes = [...pts, [(pts[0][0] + pts[2][0]) / 2, (pts[0][1] + pts[2][1]) / 2]];
  // 변 가운데도 본다
  for (let i = 0; i < 4; i++) probes.push([(pts[i][0] + pts[(i + 1) % 4][0]) / 2, (pts[i][1] + pts[(i + 1) % 4][1]) / 2]);
  for (let i = Math.floor((bb[0] - 2) / G); i <= Math.floor((bb[2] + 2) / G); i++) for (let j = Math.floor((bb[1] - 2) / G); j <= Math.floor((bb[3] + 2) / G); j++) {
    for (const it of grid.get(gk(i, j)) || []) {
      if (seen.has(it)) continue; seen.add(it);
      if (it.t === 'r') {
        for (const p of probes) if (segDist(p[0], p[1], it.a, it.b) < it.hw + 1.2) return false;
      } else {
        if (it.bb[2] < bb[0] - 1 || it.bb[0] > bb[2] + 1 || it.bb[3] < bb[1] - 1 || it.bb[1] > bb[3] + 1) continue;
        for (const p of probes) if (pip(p[0], p[1], it.pts)) return false;
        for (const p of it.pts) if (pip(p[0], p[1], pts)) return false;
      }
    }
  }
  return true;
}

// ── Overture 건물: OSM에 없는 실제 바닥 모양(기계학습 지도)을 더한다. 있으면 추정 채움 대신 쓴다 ──
// 겹침 정리: OSM 건물과 겹치면 OSM을, 차도(동네길 이상) 가운데선이 지나가면 빼고, 차도 가장자리만 걸치면 길에서 물린다
const OVF = 'raw/overture/buildings.json';
const OV = fs.existsSync(OVF) ? JSON.parse(fs.readFileSync(OVF)) : null;
const ovStats = { rows: 0, osmSource: 0, underground: 0, tiny: 0, campus: 0, water: 0, osmOverlap: 0, roadCenter: 0, roadEdgeTrim: 0, roadEdgeDrop: 0, added: 0, withHeight: 0 };
const ovBuildings = [];
function nearItems(bb, pad = 2) {
  const out = new Set();
  for (let i = Math.floor((bb[0] - pad) / G); i <= Math.floor((bb[2] + pad) / G); i++) for (let j = Math.floor((bb[1] - pad) / G); j <= Math.floor((bb[3] + pad) / G); j++) for (const it of grid.get(gk(i, j)) || []) out.add(it);
  return out;
}
function overlapsBuilding(pts, bb, items) {
  const probes = [...pts]; let cx = 0, cz = 0; for (const p of pts) { cx += p[0]; cz += p[1]; } probes.push([cx / pts.length, cz / pts.length]);
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; probes.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); }
  for (const it of items) {
    if (it.t !== 'b' || it.bb[2] < bb[0] || it.bb[0] > bb[2] || it.bb[3] < bb[1] || it.bb[1] > bb[3]) continue;
    for (const p of probes) if (pip(p[0], p[1], it.pts)) return true;
    for (const p of it.pts) if (pip(p[0], p[1], pts)) return true;
  }
  return false;
}
if (OV) {
  for (const row of OV.rows) {
    ovStats.rows++;
    if ((row.src || []).includes('OpenStreetMap')) { ovStats.osmSource++; continue; }
    if (row.is_underground) { ovStats.underground++; continue; }
    const rings = [...String(row.wkt).matchAll(/\(\(([^()]+)\)/g)].map(m => m[1].split(',').map(t => { const [lon, lat] = t.trim().split(/\s+/).map(Number); return [toX(lon), toZ(lat)]; }));
    for (let pts of rings) {
      if (pts.length > 3 && Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 0.01) pts.pop();
      pts = pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.3);
      if (pts.length < 3) continue;
      let A = area2(pts); if (A > 0) { pts.reverse(); A = -A; }
      if (-A < 12) { ovStats.tiny++; continue; }
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      if (inCampus(cx, cz, 5)) { ovStats.campus++; continue; }
      if (cAt(cx, cz) === 3) { ovStats.water++; continue; }
      let bb = bbox(pts); let items = nearItems(bb);
      if (overlapsBuilding(pts, bb, items)) { ovStats.osmOverlap++; continue; }
      // 차도와의 충돌
      let center = false, push = null;
      for (const it of items) {
        if (it.t !== 'r' || it.c > 4) continue;
        const L = Math.hypot(it.b[0] - it.a[0], it.b[1] - it.a[1]), n = Math.max(1, Math.ceil(L / 1.5));
        for (let k = 0; k <= n && !center; k++) { const x = it.a[0] + (it.b[0] - it.a[0]) * k / n, z = it.a[1] + (it.b[1] - it.a[1]) * k / n; if (x >= bb[0] && x <= bb[2] && z >= bb[1] && z <= bb[3] && pip(x, z, pts)) center = true; }
        if (center) break;
        for (const p of pts) { const d = segDist(p[0], p[1], it.a, it.b); if (d < it.hw + 0.3) { const need = it.hw + 0.3 - d; if (!push || need > push.need) push = { need, it, p }; } }
      }
      if (center) { ovStats.roadCenter++; continue; }
      if (push) {
        // 길 가장자리에 걸친 만큼 길에서 먼 쪽으로 통째로 민다 (2.5 m 넘게 걸치면 뺀다)
        if (push.need > 2.5) { ovStats.roadEdgeDrop++; continue; }
        const { it } = push, dx = it.b[0] - it.a[0], dz = it.b[1] - it.a[1], L = Math.hypot(dx, dz) || 1;
        let nx = -dz / L, nz = dx / L; if ((cx - it.a[0]) * nx + (cz - it.a[1]) * nz < 0) { nx = -nx; nz = -nz; }
        pts = pts.map(p => [p[0] + nx * push.need, p[1] + nz * push.need]); bb = bbox(pts);
        if (overlapsBuilding(pts, bb, nearItems(bb))) { ovStats.roadEdgeDrop++; continue; }
        ovStats.roadEdgeTrim++;
      }
      let h = parseFloat(row.height); if (!(h > 0)) { const f = parseFloat(row.num_floors); if (f > 0) h = f * 3.1 + 0.8; }
      if (h > 0) ovStats.withHeight++; else h = guessH(0, -A, cx, cz, '');
      const b = { pts, h: r1(Math.min(h, 200)), k: -A > 600 ? 3 : 2, cx, cz, area: -A, name: '', ml: true };
      ovBuildings.push(b); ovStats.added++;
      gAdd(bb[0], bb[1], bb[2], bb[3], { t: 'b', pts, bb });
    }
  }
  console.log('overture', OV.release, ovStats);
}

// 빈 칸 채우기: 거리뷰로 보면 성안길, 북문로 같은 원도심은 4~6층 상가가 빼곡한데 OSM과 Overture(ML)엔
// 한 블록에 건물이 20여 채뿐이라 넓은 빈터처럼 보였다. 이미 건물이 꽤 있는 시가지(반경 100 m 안 8채 넘게)에서만
// 길가 빈 자리에 낮은 상가 상자를 채운다. 아파트 단지(30 m 넘는 건물이 60 m 안)와 외곽은 건드리지 않는다
const DG = 20, dens = new Map(), talls = new Map();
for (const b of [...buildings, ...ovBuildings]) {
  const k = Math.floor(b.cx / DG) + ',' + Math.floor(b.cz / DG);
  dens.set(k, (dens.get(k) || 0) + 1); if (b.h > 30) talls.set(k, 1);
}
const around = (m, x, z, r) => { let n = 0; const i0 = Math.floor(x / DG), j0 = Math.floor(z / DG), R = Math.ceil(r / DG);
  for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) n += m.get((i0 + a) + ',' + (j0 + b)) || 0; return n; };
const urbanOK = (x, z) => around(dens, x, z, 100) >= 8 && !around(talls, x, z, 60);
const fill = [];
seed = 7;
for (const r of roads) {
  if (r.c > 4 || r.c === 0) continue;
  const tall = r.c <= 2;
  for (let s = 0; s + 1 < r.pts.length; s++) {
    const a = r.pts[s], b = r.pts[s + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L < 8) continue;
    const ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
    for (const side of [1, -1]) {
      let d = 4 + hash(s * 31 + side, Math.round(a[0])) * 4;
      while (d < L - 4) {
        const rr = hash(Math.round(a[0] * 7 + d), Math.round(a[1] * 3 + side * 101));
        const w = tall ? 12 + rr * 10 : 9 + rr * 6;       // 길 따라 너비
        const dep = tall ? 12 + rr * 8 : 9 + hash(Math.round(d), s) * 6; // 안쪽 깊이
        if (d + w / 2 > L - 3) break;
        const off = r.w / 2 + 1.8 + dep / 2;
        const cx = a[0] + ux * d + nx * side * off, cz = a[1] + uz * d + nz * side * off;
        const ok = urbanOK(cx, cz) && inGu(cx, cz) && !inCampus(cx, cz, 15) && ![1, 2, 3, 4, 5, 6].includes(cAt(cx, cz)) && hAt(cx, cz) < 125 &&
          Math.abs(hAt(cx + ux * 8, cz + uz * 8) - hAt(cx - ux * 8, cz - uz * 8)) < 5.5;
        if (ok) {
          const hx = ux * w / 2, hz = uz * w / 2, px = nx * dep / 2, pz = nz * dep / 2;
          let pts = [[cx - hx - px, cz - hz - pz], [cx + hx - px, cz + hz - pz], [cx + hx + px, cz + hz + pz], [cx - hx + px, cz - hz + pz]];
          if (area2(pts) > 0) pts.reverse();
          if (rectFree(pts)) {
            const lv = tall ? 4 + Math.floor(rr * 7) : 3 + Math.floor(hash(Math.round(cx), Math.round(cz)) * 3);
            const k = tall ? 3 : 2;
            fill.push({ pts: pts.map(p => [r1(p[0]), r1(p[1])]), h: r1(lv * 3.0 + 0.6), k });
            const bb = bbox(pts); gAdd(bb[0], bb[1], bb[2], bb[3], { t: 'b', pts, bb });
          }
        }
        d += w + 1.2 + hash(Math.round(d * 3), s) * 1.5;
      }
    }
  }
}
// 블록 안쪽: 원도심처럼 건물이 아주 빽빽한 곳(반경 100 m 안 20채 넘게)은 지도에 없는 골목 안 낮은 집과 상가를 18 m 격자로 채운다
{
  const nRoad = fill.length;
  for (let z = Z0 + 9; z < Z0 + NZ * CELL; z += 18) for (let x = X0 + 9; x < X0 + NX * CELL; x += 18) {
    if (around(dens, x, z, 100) < 20 || around(talls, x, z, 60) || cAt(x, z) !== 0 || !inGu(x, z) || inCampus(x, z, 15)) continue;
    const rr = hash(Math.round(x), Math.round(z)), w = 9 + rr * 5, d = 9 + hash(Math.round(z), Math.round(x)) * 5;
    const cx = x + (rr - 0.5) * 4, cz = z + (hash(Math.round(x * 3), Math.round(z)) - 0.5) * 4;
    let pts = [[cx - w / 2, cz - d / 2], [cx + w / 2, cz - d / 2], [cx + w / 2, cz + d / 2], [cx - w / 2, cz + d / 2]];
    if (area2(pts) > 0) pts.reverse();
    if (!rectFree(pts)) continue;
    const lv = 2 + Math.floor(rr * 3);
    fill.push({ pts: pts.map(p => [r1(p[0]), r1(p[1])]), h: r1(lv * 3.0 + 0.6), k: 2 });
    const bb = bbox(pts); gAdd(bb[0], bb[1], bb[2], bb[3], { t: 'b', pts, bb });
  }
  console.log('fill inside blocks', fill.length - nRoad);
}
console.log('fill buildings', fill.length);

// ── 이름 ─────────────────────────────────────────────
const places = [];
for (const e of osm.elements) {
  if (e.type !== 'node' || !e.tags?.name) continue;
  const t = e.tags;
  const kind = t.railway === 'station' ? 'station' : t.natural === 'peak' ? 'peak' : 'place';
  if (kind === 'station' && places.some(p => p.kind === 'station' && p.name === t.name)) continue;
  places.push({ name: t.name, kind, x: r1(toX(e.lon)), z: r1(toZ(e.lat)), ele: t.ele ? parseFloat(t.ele) : undefined });
}
const unis = [];
for (const e of osm.elements) if (e.tags?.amenity === 'university' && e.tags.name && e.type === 'way') {
  const p = ring(e.geometry), cx = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length;
  places.push({ name: e.tags.name, kind: 'campus', x: r1(cx), z: r1(cz) });
}
console.log('places', places.map(p => p.name).join(', '));

// ── 용암동 장소 (yongam-rpg data/places.json, 공식 핀과 OSM 대조. 좌표가 없는 곳은 빼고) ──
const PF = '../data/places.json';
if (fs.existsSync(PF)) for (const p of JSON.parse(fs.readFileSync(PF)).places) {
  if (!p.coordinates) continue;
  places.push({ name: p.name.ko, en: p.name.en, kind: 'poi', cat: p.category, x: r1(toX(p.coordinates[0])), z: r1(toZ(p.coordinates[1])) });
}

// ── 시 바깥 바닥: 지도에 바닥 정보가 없는 칸(0)이 모두 회색 시가지로 그려졌다 ──
// 거리뷰(흥덕구 신전동 등 외곽)는 논밭과 낮은 숲 언덕이다. 건물이 80 m 안에 없는 빈 칸은
// 둘레보다 20 m 넘게 솟았거나 비탈이 가파르면 숲, 아니면 논밭으로 본다
{
  const near = new Uint8Array(NX * NZ);
  for (const b of [...buildings, ...ovBuildings, ...fill.map(f => ({ cx: (f.pts[0][0] + f.pts[2][0]) / 2, cz: (f.pts[0][1] + f.pts[2][1]) / 2 }))]) {
    const i = Math.round((b.cx - X0) / CELL), j = Math.round((b.cz - Z0) / CELL);
    if (i >= 0 && j >= 0 && i < NX && j < NZ) near[j * NX + i] = 1;
  }
  // 상자 번지기로 반경 4칸(80 m) 안 건물 여부
  const R = 3, acc = new Int32Array((NX + 1) * (NZ + 1));
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) acc[(j + 1) * (NX + 1) + i + 1] = near[j * NX + i] + acc[j * (NX + 1) + i + 1] + acc[(j + 1) * (NX + 1) + i] - acc[j * (NX + 1) + i];
  const box = (i, j, r) => { const a = Math.max(0, i - r), b = Math.max(0, j - r), c = Math.min(NX, i + r + 1), d = Math.min(NZ, j + r + 1); return acc[d * (NX + 1) + c] - acc[b * (NX + 1) + c] - acc[d * (NX + 1) + a] + acc[b * (NX + 1) + a]; };
  // 둘레 최저 높이(반경 15칸 = 300 m): 행, 열로 나눠 최솟값
  const W = 15, rowMin = new Float32Array(NX * NZ), lowH = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let m = Infinity; for (let k = Math.max(0, i - W); k <= Math.min(NX - 1, i + W); k++) m = Math.min(m, H[j * NX + k]); rowMin[j * NX + i] = m; }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let m = Infinity; for (let k = Math.max(0, j - W); k <= Math.min(NZ - 1, j + W); k++) m = Math.min(m, rowMin[k * NX + i]); lowH[j * NX + i] = m; }
  let nf = 0, nr = 0;
  for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) {
    const k = j * NX + i; if (C[k] !== 0 || box(i, j, R) >= 6) continue; // 마을 몇 채 사이 마당은 논밭 빛으로
    const slope = Math.hypot(H[k + 1] - H[k - 1], H[k + NX] - H[k - NX]) / (2 * CELL);
    if (H[k] - lowH[k] > 20 || slope > 0.14) { C[k] = 1; nf++; } else { C[k] = 8; nr++; }
  }
  console.log('outskirts: forest cells', nf, 'farmland cells', nr);
}

// ── 저장: 머리(world.json) + 1 km 조각 ─────────────────────
const TILE = 1000;
const tkey = (x, z) => Math.floor(x / TILE) + '_' + Math.floor(z / TILE);
const flat = pts => pts.flatMap(p => [r1(p[0]), r1(p[1])]);
const TL = new Map();
const tile = k => { let t = TL.get(k); if (!t) TL.set(k, t = { b: [], bn: [], f: [], r: [], rn: [] }); return t; };
for (const b of [...buildings, ...ovBuildings]) {
  const t = tile(tkey(b.cx, b.cz));
  if (b.name) t.bn.push([t.b.length, b.name]);
  t.b.push([b.h, b.k, ...flat(b.pts)]);
}
for (const b of fill) { const n = b.pts.length; let cx = 0, cz = 0; for (const p of b.pts) { cx += p[0]; cz += p[1]; } tile(tkey(cx / n, cz / n)).f.push([b.h, b.k, ...flat(b.pts)]); }
// 길은 조각 경계에서 끊는다 (마디마다 가운데 점이 속한 조각)
let pieces = 0;
for (const r of roads) {
  let cur = null, curK = null;
  const flush = () => { if (cur && cur.length > 1) { const t = tile(curK); if (r.name) t.rn.push([t.r.length, r.name]); t.r.push([r.c, r.w, (r.bridge ? 1 : 0) | (r.oneway ? 2 : 0) | (r.ped ? 4 : 0), ...flat(cur)]); pieces++; } };
  for (let i = 0; i + 1 < r.pts.length; i++) {
    const a = r.pts[i], b = r.pts[i + 1], k = tkey((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    if (k !== curK) { flush(); cur = [a]; curK = k; }
    cur.push(b);
  }
  flush();
}
fs.rmSync('public/data', { recursive: true, force: true });
fs.mkdirSync('public/data/t', { recursive: true });
let tb = 0;
for (const [k, t] of TL) { const s = JSON.stringify(t); tb += s.length; fs.writeFileSync(`public/data/t/${k}.json`, s); }
// 지도용 큰길 (동네길 이상)과 물길: 전체를 머리에 넣는다
const ov = roads.filter(r => r.c <= 4 || r.c === 8).map(r => [r.c, r.w, ...flat(r.pts)]);
const world = {
  name: '청주', grid: { x0: X0, z0: Z0, nx: NX, nz: NZ, cell: CELL },
  origin: { lat: LAT0, lon: LON0, kx: KX, kz: KZ },
  boundary: flat(boundary),
  tile: { size: TILE, keys: [...TL.keys()] },
  counts: { b: buildings.length + ovBuildings.length, osm: buildings.length, ml: ovBuildings.length, f: fill.length, r: roads.length },
  ov, places,
  campuses: CAMPUS.map(c => ({ id: c.id, name: c.name, en: c.en, url: c.url, ox: c.T.ox, oz: c.T.oz, sx: c.T.sx, sz: c.T.sz, y: r1(c.T.base + c.T.dy), file: `campus/${c.id}.glb`,
    poly: c.polys.map(flat), b: c.b.map(b => [r1(b.h), b.n || '', ...flat(b.pts)]) })),
};
fs.writeFileSync('public/data/world.json', JSON.stringify(world));
const H16 = new Int16Array(NX * NZ); for (let i = 0; i < H.length; i++) H16[i] = Math.round(H[i] * 10);
fs.writeFileSync('public/data/height.bin', Buffer.from(H16.buffer));
fs.writeFileSync('public/data/cover.bin', Buffer.from(C.buffer));
console.log("tiles", TL.size, (tb / 1e6).toFixed(1) + 'MB', 'road pieces', pieces, 'world.json', (fs.statSync('public/data/world.json').size / 1e6).toFixed(2) + 'MB');
