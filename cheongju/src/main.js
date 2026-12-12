// 청주 오픈월드: 걷기, 운전, 비행 (city 관악구 엔진을 청주 전체로 넓히고 1 km 조각을 가까운 곳만 불러온다)
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { loadData, loadTile, disposeGroup, heightAt, coverAt, buildTerrain, buildBuildings, buildRoads, buildTrees, buildStreetTrees, roadIndex, Collider, pointInPoly, bounds } from './world.js';
import { setupTouch, LOW } from './touch.js';
import { L, LANG } from './i18n.js';
import { makeCampus, campusFootprints } from './campus.js';
import { makeMap } from './map.js';
import { makeCitizens } from './citizens.js';
import { makeSuit, setThrust } from './suit.js';

const $ = id => document.getElementById(id);
const bar = $('bar').firstElementChild;
const setP = v => { bar.style.width = Math.round(v * 100) + '%'; };
const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

// ── 렌더러, 장면 ─────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, LOW ? 1 : 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.55;
renderer.shadowMap.enabled = !LOW;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.3, 12000);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

const sky = new Sky(); sky.scale.setScalar(20000); scene.add(sky);
const su = sky.material.uniforms;
su.turbidity.value = 4; su.rayleigh.value = 1.4; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.8;
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(55), THREE.MathUtils.degToRad(200));
su.sunPosition.value.copy(sunDir);
const FOG = LOW ? [500, 2200] : [800, 3200]; // 건물은 가까운 조각만 있으니 안개를 조각 반경에 맞춘다
scene.fog = new THREE.Fog(0xb7c7d6, FOG[0], FOG[1]);
const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x5a5444, 1.3); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1dc, 3.2);
sun.castShadow = !LOW;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 10, far: 900 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
scene.add(sun, sun.target);

// ── 청주 가 볼 곳 ─────────────────────────────────────
// 좌표는 OSM 지물(대학 경계 가운데, 공원 등)이나 공개 지도에서 읽은 대표점. 정문이나 출입구 측량값이 아니다
const SPOTS = [
  ['망골조각공원', 'Manggol Sculpture Park (Yongam-dong)', 36.6105, 127.5023, '망골조각공원'],
  ['용암동 청주시립도서관', 'Cheongju City Library, Yongam-dong', 36.6124, 127.5058, '청주시립도서관'],
  ['충북대학교', 'Chungbuk National University', 36.6285, 127.4565],
  ['청주대학교', 'Cheongju University', 36.6527, 127.4933],
  ['성안길', 'Seongan-gil shopping street', 36.6338, 127.4882],
  ['상당공원', 'Sangdang Park', 36.6372, 127.4896],
  ['무심천 서문교', 'Musimcheon, Seomun Bridge', 36.6337, 127.4806],
  ['우암산', 'Uamsan', 36.6488, 127.5032, '우암산'],
  ['청주시외버스터미널', 'Cheongju Intercity Bus Terminal', 36.6265, 127.4318],
  ['서원대학교', 'Seowon University', 36.6266, 127.4952, '서원대학교'],
  ['청주교육대학교', 'Cheongju National Univ. of Education', 36.6195, 127.4881, '청주교육대학교'],
  ['한국교원대학교', 'Korea National Univ. of Education', 36.6124, 127.3576, '한국교원대학교'],
];
let JUMPS;
function startPlace() {
  const o = world.origin, find = n => world.places.find(p => p.name === n);
  JUMPS = SPOTS.map(([ko, en, lat, lon, osm]) => { const p = osm && find(osm); return { ko, en, x: p ? p.x : (lon - o.lon) * o.kx, z: p ? p.z : -(lat - o.lat) * o.kz }; });
  const q = new URLSearchParams(location.search).get('at');
  if (q) { const [lat, lon] = q.split(',').map(Number); if (lat && lon) return { ko: L('고른 자리', 'Chosen spot'), en: 'Chosen spot', x: (lon - o.lon) * o.kx, z: -(lat - o.lat) * o.kz }; }
  return JUMPS[0];
}
const TOUCH = matchMedia('(pointer: coarse)').matches;

// ── 불러오기 ──────────────────────────────────────────
let world, coll, map; const campuses = [];
const farObjs = []; // 멀면 숨기는 것 (나무, 차선)
let prog = 0;
const step = async (msg, v) => { $('lmsg').textContent = msg; setP(v); await nextFrame(); };
// 조각: key → { group, ids(충돌 번호), segs(길), onRoad, far }
const tiles = new Map(), pending = new Set();
const TS = () => world.tile.size;
const tkey = (x, z) => Math.floor(x / TS()) + '_' + Math.floor(z / TS());
const roadSegsAll = () => { const out = []; for (const t of tiles.values()) out.push(...t.segs); return out; };
const onRoadAll = (x, z, pad) => { const i = Math.floor(x / TS()), j = Math.floor(z / TS()); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const t = tiles.get((i + a) + '_' + (j + b)); if (t && t.onRoad(x, z, pad)) return true; } return false; };
async function addTile(key, data) {
  if (tiles.has(key)) return;
  const [i, j] = key.split('_').map(Number), S = TS();
  const g = new THREE.Group(); scene.add(g);
  const bres = buildBuildings(g, data);
  const ids = coll.add(bres.coll);
  const rres = buildRoads(g, data);
  const onRoad = roadIndex(rres.segs);
  tiles.set(key, { group: g, ids, segs: rres.segs, sidewalks: rres.sidewalks, onRoad, far: [] });
  const tr = buildTrees(g, coll, (x, z, p) => onRoad(x, z, p) || onRoadAll(x, z, p), [i * S, j * S, (i + 1) * S, (j + 1) * S], LOW ? 0.45 : 1);
  const st = buildStreetTrees(g, rres.trees, coll, (x, z, p) => onRoad(x, z, p) || onRoadAll(x, z, p), LOW ? 0.5 : 1);
  const far = [...bres.group.children, ...rres.group.children, ...tr.children, ...st.children].filter(m => m.userData.far);
  tiles.get(key).far = far; farObjs.push(...far);
  map?.addBuildings(bres.coll);
}
function dropTile(key) {
  const t = tiles.get(key); if (!t) return;
  coll.remove(t.ids);
  for (const m of t.far) { const k = farObjs.indexOf(m); if (k >= 0) farObjs.splice(k, 1); }
  disposeGroup(t.group); tiles.delete(key);
}
const known = () => new Set(world.tile.keys);
let KNOWN;
// 둘레 조각 고르기: 반경 안, 가까운 순
function wanted(x, z, R) {
  const S = TS(), out = [];
  for (let i = Math.floor((x - R) / S); i <= Math.floor((x + R) / S); i++) for (let j = Math.floor((z - R) / S); j <= Math.floor((z + R) / S); j++) {
    const k = i + '_' + j; if (!KNOWN.has(k)) continue;
    const cx = (i + 0.5) * S, cz = (j + 0.5) * S, d = Math.hypot(Math.max(0, Math.abs(cx - x) - S / 2), Math.max(0, Math.abs(cz - z) - S / 2));
    if (d <= R) out.push([d, k]);
  }
  return out.sort((a, b) => a[0] - b[0]).map(a => a[1]);
}
const fetched = new Map(); // 받아 둔 조각 자료 (세우기 전)
function want(k) { if (tiles.has(k) || pending.has(k) || fetched.has(k)) return; pending.add(k); loadTile(k).then(d => fetched.set(k, d)).catch(e => console.warn(e)).finally(() => pending.delete(k)); }
const RADIUS = LOW ? 1300 : 1900;
let streamT = 0;
function stream(dt, x, z, alt) {
  // 한 프레임에 조각 하나만 세운다 (멈칫함 줄이기)
  let best = null, bd = Infinity;
  for (const k of fetched.keys()) { const [i, j] = k.split('_').map(Number), d = Math.hypot((i + 0.5) * TS() - x, (j + 0.5) * TS() - z); if (d < bd) { bd = d; best = k; } }
  if (best) { const d = fetched.get(best); fetched.delete(best); if (bd < RADIUS + 900) addTile(best, d); }
  if ((streamT += dt) < 0.4) return; streamT = 0;
  const R = RADIUS + Math.min(1500, alt * 1.5);
  for (const k of wanted(x, z, R)) want(k);
  for (const k of [...tiles.keys()]) { const [i, j] = k.split('_').map(Number), d = Math.hypot((i + 0.5) * TS() - x, (j + 0.5) * TS() - z); if (d > R + 1200) dropTile(k); }
}
let SPAWN;
try {
  world = await loadData(v => setP(prog += v * 0.5));
  KNOWN = known();
  await step(L('땅 모양 만드는 중…', 'Shaping the ground…'), 0.35); buildTerrain(scene);
  coll = new Collider([]);
  // 학교 RPG 캠퍼스: 건물 바닥은 처음부터 충돌에 넣고, 장면(GLB)은 가까이 가면 받는다
  for (const c of world.campuses || []) {
    const fp = campusFootprints(c); coll.add(fp);
    campuses.push(Object.assign(makeCampus(scene, c, v => toast(v ? L(`🏫 ${c.name} 캠퍼스 준비 완료`, `🏫 ${c.en} campus ready`) : L(`🏫 ${c.name} 캠퍼스 불러오는 중…`, `🏫 Loading ${c.en} campus…`))), { info: c }));
  }
  await step(L('지도 그리는 중…', 'Drawing the map…'), 0.4);
  const ovSegs = world.ov.map(a => { const pts = []; for (let i = 2; i + 1 < a.length; i += 2) pts.push([a[i], a[i + 1]]); return { c: a[0], w: a[1], pts }; });
  map = makeMap(world, ovSegs, []);
  for (const c of campuses) map.addBuildings(campusFootprints(c.info));
  // 첫 자리 둘레 조각을 먼저 세운다
  SPAWN = startPlace();
  const first = wanted(SPAWN.x, SPAWN.z, LOW ? 900 : 1300);
  let n = 0;
  await Promise.all(first.map(k => loadTile(k).then(async d => { await addTile(k, d); n++; await step(L(`동네 세우는 중… ${n}/${first.length}`, `Building the neighborhood… ${n}/${first.length}`), 0.45 + 0.5 * n / first.length); })));
  setP(1);
  $('lmsg').textContent = L(`청주 건물 ${world.counts.b.toLocaleString()}채, 길 ${world.counts.r.toLocaleString()}개 준비 완료`, `Cheongju ready: ${world.counts.b.toLocaleString()} buildings, ${world.counts.r.toLocaleString()} roads`);
  $('start').style.display = 'block';
} catch (e) {
  $('lmsg').textContent = L('불러오지 못했어요: ', 'Could not load: ') + e.message; console.error(e); throw e;
}
const B = bounds();
const boundary = world.boundary;

// ── 캐릭터 ────────────────────────────────────────────
function makePerson() {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xf0c8a0, roughness: 0.8 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0x2f6fd6, roughness: 0.8 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x2b2f3a, roughness: 0.9 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.5, 4, 10), shirt); torso.position.y = 1.15;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), skin); head.position.y = 1.68;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1b1612 })); hair.position.y = 1.7;
  const limb = (mat, len, rad) => { const p = new THREE.Group(); const m = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 3, 8), mat); m.position.y = -len / 2 - rad; m.castShadow = true; p.add(m); return p; };
  const la = limb(shirt, 0.5, 0.075), ra = limb(shirt, 0.5, 0.075), ll = limb(pants, 0.62, 0.1), rl = limb(pants, 0.62, 0.1);
  la.position.set(-0.33, 1.42, 0); ra.position.set(0.33, 1.42, 0); ll.position.set(-0.13, 0.86, 0); rl.position.set(0.13, 0.86, 0);
  for (const m of [torso, head, hair]) m.castShadow = true;
  g.add(torso, head, hair, la, ra, ll, rl);
  g.userData = { la, ra, ll, rl };
  return g;
}
function makeCar() {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.35, metalness: 0.5 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x1d2733, roughness: 0.1, metalness: 0.6 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.62, 4.5), body); b1.position.y = 0.62;
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.55, 2.3), glass); b2.position.set(0, 1.18, 0.15);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.06, 2.0), body); roof.position.set(0, 1.47, 0.18);
  const lightM = new THREE.MeshStandardMaterial({ color: 0xffffee, emissive: 0xffffcc, emissiveIntensity: 1 });
  const tailM = new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff2200, emissiveIntensity: 0.6 });
  const hl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.05), lightM); hl.position.set(0, 0.72, -2.26);
  const tl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.05), tailM); tl.position.set(0, 0.78, 2.26);
  g.add(b1, b2, roof, hl, tl);
  const wheels = [];
  for (const [x, z] of [[-0.86, -1.45], [0.86, -1.45], [-0.86, 1.45], [0.86, 1.45]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14), dark); w.rotation.z = Math.PI / 2;
    const p = new THREE.Group(); p.position.set(x, 0.36, z); p.add(w); g.add(p); wheels.push(p);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.wheels = wheels;
  return g;
}

// ── 이름표 ────────────────────────────────────────────
const labels = [];
for (const p of world.places) {
  if (p.kind === 'place' && !/(동|구)$/.test(p.name)) continue;
  const c = document.createElement('canvas'); const g = c.getContext('2d');
  const txt = (p.kind === 'station' ? '🚉 ' + p.name + (/역$/.test(p.name) ? '' : '역') : p.kind === 'peak' ? '⛰ ' + p.name + (p.ele ? ` ${Math.round(p.ele)}m` : '') : p.kind === 'poi' ? '📍 ' + (LANG === 'en' && p.en ? p.en : p.name) : p.name);
  g.font = 'bold 36px Pretendard, sans-serif';
  c.width = Math.ceil(g.measureText(txt).width) + 28; c.height = 54;
  g.font = 'bold 36px Pretendard, sans-serif';
  g.fillStyle = p.kind === 'station' ? 'rgba(30,90,200,.85)' : p.kind === 'poi' ? 'rgba(200,90,20,.85)' : p.kind === 'peak' ? 'rgba(40,90,50,.85)' : 'rgba(20,24,30,.7)';
  g.beginPath(); g.roundRect(0, 0, c.width, c.height, 14); g.fill();
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(txt, 14, 28);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, sizeAttenuation: false, depthTest: true, fog: false }));
  const k = 0.00042; s.scale.set(c.width * k, c.height * k, 1);
  const y = heightAt(p.x, p.z) + (p.kind === 'place' ? 60 : p.kind === 'peak' ? 25 : p.kind === 'poi' ? 18 : 30);
  s.position.set(p.x, y, p.z); s.renderOrder = 5; s.userData = p;
  scene.add(s); labels.push(s);
}

// ── 상태 ─────────────────────────────────────────────
const skins = { suit: makeSuit(), casual: makePerson() };
let person = skins.suit; scene.add(person);
function swapSkin() {
  const next = person === skins.suit ? skins.casual : skins.suit;
  next.position.copy(person.position); next.quaternion.copy(person.quaternion); next.visible = person.visible;
  scene.remove(person); scene.add(next); person = next;
  toast(person === skins.suit ? L('🛡 스카이 슈트', '🛡 Sky suit') : L('👕 평상복', '👕 Casual'));
}
const car = makeCar(); scene.add(car);
const spawn = SPAWN;
const st = {
  mode: 'walk', // walk, drive, fly
  pos: new THREE.Vector3(spawn.x + 18, 0, spawn.z + 6), vy: 0, yaw: Math.PI, onGround: true,
  camYaw: Math.PI * 0.95, camPitch: 0.28, camDist: 7, lastMouse: 0,
  car: { pos: new THREE.Vector3(spawn.x + 10, 0, spawn.z + 14), yaw: Math.PI / 2, speed: 0, steer: 0 },
  walkPhase: 0, gait: 0, airborne: 0, flyVel: new THREE.Vector3(),
};
st.pos.y = heightAt(st.pos.x, st.pos.z);
st.car.pos.y = heightAt(st.car.pos.x, st.car.pos.z);
const keys = new Set();
addEventListener('keydown', e => {
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === 'KeyF') toggleCar();
  if (e.code === 'KeyG') setMode(st.mode === 'fly' ? 'walk' : 'fly');
  if (e.code === 'KeyM') map.toggleBig(st);
  if (e.code === 'KeyK') swapSkin();
  if (e.code === 'KeyH') $('keys').style.display = $('keys').style.display === 'none' ? '' : 'none';
  if (e.code === 'Escape' && map.bigOpen) map.toggleBig(st);
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.code));
setupTouch({ keys, st, onKey: code => { if (code === 'KeyF') toggleCar(); if (code === 'KeyG') setMode(st.mode === 'fly' ? 'walk' : 'fly'); if (code === 'KeyM') map.toggleBig(st); } });
addEventListener('blur', () => keys.clear());
const canvas = renderer.domElement;
canvas.addEventListener('click', () => { if (!document.pointerLockElement) canvas.requestPointerLock?.()?.catch?.(() => {}); });
let drag = null;
canvas.addEventListener('mousedown', e => { drag = [e.clientX, e.clientY]; });
addEventListener('mouseup', () => { drag = null; });
addEventListener('mousemove', e => {
  let dx = 0, dy = 0;
  if (document.pointerLockElement === canvas) { dx = e.movementX; dy = e.movementY; }
  else if (drag) { dx = e.clientX - drag[0]; dy = e.clientY - drag[1]; drag = [e.clientX, e.clientY]; }
  else return;
  st.camYaw -= dx * 0.0025; st.camPitch = Math.min(1.45, Math.max(-0.6, st.camPitch + dy * 0.0025));
  st.lastMouse = performance.now();
});
document.addEventListener('pointerlockchange', () => { $('cross').style.display = document.pointerLockElement ? 'block' : 'none'; });
canvas.addEventListener('wheel', e => { st.camDist = Math.min(st.mode === 'walk' ? 40 : 120, Math.max(2.5, st.camDist * (e.deltaY > 0 ? 1.12 : 0.89))); }, { passive: true });

let toastT;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => t.style.opacity = 0, 1800); }
function setMode(m) {
  if (m === st.mode) return;
  if (st.mode === 'drive') { // 차에서 내리기: 왼쪽 문 옆
    const c = st.car; st.pos.set(c.pos.x - Math.cos(c.yaw) * 2.2, 0, c.pos.z + Math.sin(c.yaw) * 2.2);
    coll.push(st.pos, 0.4); st.pos.y = heightAt(st.pos.x, st.pos.z); c.speed = 0;
  }
  if (m === 'fly') { st.flyVel.set(0, 0, 0); st.pos.y += 3; st.camDist = Math.max(st.camDist, 12); toast(L('🕊 날기: Space 위로, C 아래로, Shift 빠르게', '🕊 Flying: Space up, C down, Shift faster')); }
  if (m === 'walk') { st.camDist = 7; st.vy = 0; if (st.mode === 'fly') toast(L('🚶 걷기', '🚶 Walking')); }
  if (m === 'drive') { st.camDist = 11; toast(L('🚗 운전: W 가속, S 브레이크와 후진, Space 핸드브레이크', '🚗 Driving: W gas, S brake/reverse, Space handbrake')); }
  st.mode = m;
  $('mode').textContent = LANG === 'en' ? { walk: 'Walk', drive: 'Drive', fly: 'Fly' }[m] : { walk: '걷기', drive: '운전', fly: '비행' }[m];
  $('mode').style.background = { walk: '#3b82f6', drive: '#e11d48', fly: '#16a34a' }[m];
  $('speed').style.display = m === 'walk' ? 'none' : 'block';
  person.visible = m !== 'drive';
}
function toggleCar() {
  if (st.mode === 'drive') return setMode('walk');
  const c = st.car;
  if (c.pos.distanceTo(st.pos) > 9) { // 멀면 내 옆으로 차를 부른다 (가까운 길 위)
    const r = nearestRoad(st.pos.x, st.pos.z, 60);
    if (r) { c.pos.set(r.x, 0, r.z); c.yaw = Math.atan2(-r.dx, -r.dz); }
    else { c.pos.set(st.pos.x + Math.sin(st.yaw) * 3, 0, st.pos.z + Math.cos(st.yaw) * 3); c.yaw = st.yaw; }
    coll.push(c.pos, 1.6); c.pos.y = heightAt(c.pos.x, c.pos.z);
    toast(L('🚗 차를 불렀어요', '🚗 Car called'));
  }
  c.speed = 0; setMode('drive');
}
function nearestRoad(x, z, maxD) {
  let best = null, bd = maxD;
  for (const s of roadSegsAll()) {
    if (s.c > 5) continue;
    const P = s.pts;
    for (let i = 0; i + 1 < P.length; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1];
      if (Math.min(ax, bx) > x + bd || Math.max(ax, bx) < x - bd || Math.min(az, bz) > z + bd || Math.max(az, bz) < z - bd) continue;
      const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; let t = L ? ((x - ax) * dx + (z - az) * dz) / L : 0; t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(x - ax - t * dx, z - az - t * dz);
      if (d < bd) { bd = d; const l = Math.sqrt(L) || 1; best = { x: ax + t * dx, z: az + t * dz, dx: dx / l, dz: dz / l, w: s.w }; }
    }
  }
  return best;
}
function teleport(x, z) {
  if (st.mode === 'drive') setMode('walk');
  st.pos.set(x, 0, z); coll.push(st.pos, 0.4); st.pos.y = heightAt(st.pos.x, st.pos.z) + (st.mode === 'fly' ? 40 : 0); st.vy = 0;
}
map.onPick = (x, z) => { teleport(x, z); toast(L('📍 이동했어요', '📍 Moved')); };

// 바로 가기 (OSM 이름이 있으면 그 자리, 없으면 공개 지도에서 읽은 대략의 좌표)
{
  const J = $('jump');
  J.innerHTML = `<div class="h">${L('바로 가기', 'Go to')}</div>`;
  for (const p of JUMPS) {
    const x = p.x, z = p.z;
    const b = document.createElement('button'); b.textContent = LANG === 'en' ? p.en : p.ko;
    b.onclick = () => { teleport(x + 3, z + 3); toast('📍 ' + b.textContent); b.blur(); if (innerWidth < 700) J.classList.remove('open'); };
    J.appendChild(b);
  }
}

// ── 갱신 ─────────────────────────────────────────────
const tmp = new THREE.Vector3();
function updateWalk(dt) {
  const fwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  const side = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  const run = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const sp = run ? 9 : 4.2, x0 = st.pos.x, z0 = st.pos.z;
  const moving = fwd || side;
  if (moving) {
    // 카메라가 보는 쪽 기준 (카메라는 camYaw 방향에서 캐릭터를 본다 → 앞 = -camYaw 방향)
    const a = st.camYaw + Math.PI - Math.atan2(side, fwd);
    const tx = Math.sin(a), tz = Math.cos(a);
    st.pos.x += tx * sp * dt; st.pos.z += tz * sp * dt;
    let d = a - st.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); st.yaw += d * Math.min(1, dt * 12);
  }
  coll.push(st.pos, 0.35, st.pos.y + 0.5);
  const g = heightAt(st.pos.x, st.pos.z);
  if (keys.has('Space') && st.onGround) { st.vy = 6; st.onGround = false; }
  st.vy -= 20 * dt; st.pos.y += st.vy * dt;
  if (st.pos.y <= g) { st.pos.y = g; st.vy = 0; st.onGround = true; }
  clampWorld(st.pos);
  person.position.copy(st.pos); person.rotation.set(0, st.yaw, 0);
  // 충돌과 경계 보정 후 실제 이동만 반영한다. 정지할 때 발 순서는 유지한다.
  const travel = moving && st.onGround ? Math.min(sp * dt, Math.hypot(st.pos.x - x0, st.pos.z - z0)) : 0;
  const blend = 1 - Math.exp(-14 * dt);
  st.walkPhase = (st.walkPhase + travel * (run ? 1.45 : 1.85)) % (2 * Math.PI);
  st.gait += ((run ? 0.87 : 0.57) * travel / Math.max(0.0001, sp * dt) - st.gait) * blend;
  st.airborne += ((st.onGround ? 0 : 1) - st.airborne) * blend;
  const u = person.userData, s = Math.sin(st.walkPhase) * st.gait, air = st.airborne;
  setThrust(person, st.onGround ? 0 : 0.25, performance.now() / 1000);
  u.la.rotation.set(s - air * 0.35, 0, -air * 0.5);
  u.ra.rotation.set(-s - air * 0.35, 0, air * 0.5);
  u.ll.rotation.x = -s * 0.9 - air * 0.45;
  u.rl.rotation.x = s * 0.9 + air * 0.18;
}
function updateFly(dt) {
  const fwd = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0);
  const side = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
  const upd = (keys.has('Space') ? 1 : 0) - (keys.has('KeyC') || keys.has('ControlLeft') ? 1 : 0);
  const sp = keys.has('ShiftLeft') ? 140 : 40;
  const dir = new THREE.Vector3(-Math.sin(st.camYaw) * Math.cos(st.camPitch), -Math.sin(st.camPitch), -Math.cos(st.camYaw) * Math.cos(st.camPitch));
  const right = new THREE.Vector3(Math.cos(st.camYaw), 0, -Math.sin(st.camYaw));
  const want = dir.multiplyScalar(fwd).add(right.multiplyScalar(side)).add(new THREE.Vector3(0, upd, 0));
  if (want.lengthSq() > 0) want.normalize().multiplyScalar(sp);
  st.flyVel.lerp(want, Math.min(1, dt * 3));
  st.pos.addScaledVector(st.flyVel, dt);
  const g = heightAt(st.pos.x, st.pos.z);
  if (st.pos.y < g + 1) st.pos.y = g + 1;
  if (st.pos.y < 200) coll.push(st.pos, 0.6, st.pos.y);
  st.pos.y = Math.min(st.pos.y, 2500);
  clampWorld(st.pos);
  const hv = Math.hypot(st.flyVel.x, st.flyVel.z);
  if (hv > 1) st.yaw = Math.atan2(st.flyVel.x, st.flyVel.z);
  person.position.copy(st.pos);
  person.rotation.set(0, st.yaw, 0);
  person.rotateX(Math.min(1.3, hv / 30));
  const u = person.userData;
  const k = Math.min(1, st.flyVel.length() / 60);
  if (person.userData.suit) { u.la.rotation.set(0.25 + k * 0.2, 0, -0.18); u.ra.rotation.set(0.25 + k * 0.2, 0, 0.18); u.ll.rotation.x = 0.05; u.rl.rotation.x = 0.15; }
  else { u.la.rotation.set(0, 0, -1.3); u.ra.rotation.set(0, 0, 1.3); u.ll.rotation.x = u.rl.rotation.x = 0.1; }
  setThrust(person, 0.3 + k * 0.7, performance.now() / 1000);
  $('spd').textContent = Math.round(st.flyVel.length() * 3.6);
}
function updateCar(dt) {
  const c = st.car;
  const acc = keys.has('KeyW') || keys.has('ArrowUp'), brk = keys.has('KeyS') || keys.has('ArrowDown');
  const steerIn = (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) - (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0);
  const hand = keys.has('Space'), boost = keys.has('ShiftLeft');
  // 비탈: 오르막이면 느려진다
  const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);
  const slope = (heightAt(c.pos.x + fx * 2, c.pos.z + fz * 2) - heightAt(c.pos.x - fx * 2, c.pos.z - fz * 2)) / 4;
  if (acc) c.speed += (boost ? 16 : 9) * dt;
  if (brk) c.speed -= (c.speed > 0 ? 22 : 6) * dt;
  if (!acc && !brk) c.speed *= Math.pow(0.6, dt);
  if (hand) c.speed *= Math.pow(0.15, dt);
  c.speed -= slope * 9.8 * dt * 0.6;
  c.speed = Math.max(-10, Math.min(boost ? 48 : 33, c.speed));
  c.steer += (steerIn * 0.55 - c.steer) * Math.min(1, dt * 6);
  const turn = c.steer * c.speed / 4.2 / (1 + Math.abs(c.speed) / 25) * (hand ? 1.6 : 1);
  c.yaw += turn * dt;
  c.pos.x += fx * c.speed * dt; c.pos.z += fz * c.speed * dt;
  const hit = coll.push(c.pos, 1.7, c.pos.y + 0.6);
  if (hit) {
    const dot = fx * hit.nx + fz * hit.nz;
    if (dot < -0.3 && Math.abs(c.speed) > 3) { toast(L('💥 쾅!', '💥 Bump!')); }
    c.speed *= dot < -0.3 ? -0.25 : 0.9;
  }
  clampWorld(c.pos);
  // 바퀴 넷 높이로 기울기
  const rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
  const hF = heightAt(c.pos.x + fx * 1.45, c.pos.z + fz * 1.45), hB = heightAt(c.pos.x - fx * 1.45, c.pos.z - fz * 1.45);
  const hL = heightAt(c.pos.x - rx * 0.86, c.pos.z - rz * 0.86), hR = heightAt(c.pos.x + rx * 0.86, c.pos.z + rz * 0.86);
  c.pos.y = (hF + hB + hL + hR) / 4;
  car.position.copy(c.pos);
  car.rotation.set(0, 0, 0); car.rotateY(c.yaw);
  car.rotateX(Math.atan2(hF - hB, 2.9)); car.rotateZ(Math.atan2(hR - hL, 1.72));
  for (const [i, w] of car.userData.wheels.entries()) { w.children[0].rotation.x -= c.speed * dt / 0.36; if (i < 2) w.rotation.y = c.steer * 0.7; }
  st.pos.copy(c.pos); st.yaw = c.yaw + Math.PI;
  $('spd').textContent = Math.abs(Math.round(c.speed * 3.6));
}
function clampWorld(p) { p.x = Math.min(B.x1 - 5, Math.max(B.x0 + 5, p.x)); p.z = Math.min(B.z1 - 5, Math.max(B.z0 + 5, p.z)); }

// 거리뷰 대조용 사진 카메라: 위도, 경도, 방위(북=0, 시계방향), 눈높이. 캐릭터는 숨긴다
const ORI = () => world.origin;
let photo = null;
function shot(lat, lon, heading = 0, eye = 2.2, pitch = 0, fov = 75, snap = 20) {
  let x = (lon - ORI().lon) * ORI().kx, z = -(lat - ORI().lat) * ORI().kz;
  // 거리뷰 사진은 길 위에서 찍힌다: 요청 좌표가 아니라 가장 가까운 길 가운데로 옮긴다
  if (snap) { let best = snap, bx = x, bz = z;
    for (const sg of roadSegsAll()) { if (sg.c > 6) continue; for (let i = 0; i + 1 < sg.pts.length; i++) { const [ax, az] = sg.pts[i], [cx, cz] = sg.pts[i + 1], dx = cx - ax, dz = cz - az, L = dx * dx + dz * dz; let t = L ? ((x - ax) * dx + (z - az) * dz) / L : 0; t = Math.max(0, Math.min(1, t)); const px = ax + t * dx, pz = az + t * dz, d = Math.hypot(px - x, pz - z); if (d < best) { best = d; bx = px; bz = pz; } } }
    x = bx; z = bz; }
  teleport(x, z); photo = { x, z, h: heading * Math.PI / 180, eye, p: pitch * Math.PI / 180 };
  camera.fov = fov; camera.updateProjectionMatrix(); person.visible = false;
  return { x: Math.round(x), z: Math.round(z), ground: +heightAt(x, z).toFixed(1) };
}
function endShot() { photo = null; camera.fov = 65; camera.updateProjectionMatrix(); person.visible = true; }
function updateCamera(dt) {
  if (photo) {
    const y = heightAt(photo.x, photo.z) + photo.eye;
    camera.position.set(photo.x, y, photo.z);
    camera.lookAt(photo.x + Math.sin(photo.h) * Math.cos(photo.p), y + Math.sin(photo.p), photo.z - Math.cos(photo.h) * Math.cos(photo.p));
    sun.position.set(photo.x, y, photo.z).addScaledVector(sunDir, 400); sun.target.position.set(photo.x, y, photo.z);
    return;
  }
  // 운전 중 마우스를 안 만지면 카메라가 차 뒤로 돌아온다
  if (st.mode === 'drive' && performance.now() - st.lastMouse > 1200) {
    let d = st.car.yaw - st.camYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    st.camYaw += d * Math.min(1, dt * 2.5);
    st.camPitch += (0.22 - st.camPitch) * Math.min(1, dt * 1.5);
  }
  const target = tmp.copy(st.pos); target.y += st.mode === 'drive' ? 1.8 : 1.6;
  const d = st.camDist;
  const cp = Math.cos(st.camPitch);
  camera.position.set(target.x + Math.sin(st.camYaw) * cp * d, target.y + Math.sin(st.camPitch) * d, target.z + Math.cos(st.camYaw) * cp * d);
  const g = heightAt(camera.position.x, camera.position.z) + 0.8;
  if (camera.position.y < g) camera.position.y = g;
  camera.lookAt(target);
  // 그림자 상자는 캐릭터를 따라다닌다
  sun.position.copy(st.pos).addScaledVector(sunDir, 400); sun.target.position.copy(st.pos);
  // 높이 날면 안개를 멀리
  const alt = Math.max(0, camera.position.y - heightAt(camera.position.x, camera.position.z));
  scene.fog.near = FOG[0] + alt * 3; scene.fog.far = FOG[1] + alt * 6;
  camera.far = Math.max(12000, alt * 10); camera.updateProjectionMatrix();
}

// HUD
let hudT = 0;
const dong = world.places.filter(p => p.kind === 'place' && /동$/.test(p.name));
const stations = world.places.filter(p => p.kind === 'station');
const pois = world.places.filter(p => p.kind === 'poi');
function updateHud(dt) {
  if ((hudT += dt) < 0.25) return; hudT = 0;
  const { x, z } = st.pos;
  const inGu = pointInPoly(x, z, boundary);
  let best = null, bd = Infinity; for (const p of dong) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } }
  $('where').textContent = L('청주 ', 'Cheongju ') + (best ? best.name : '');
  let ns = null, nd = Infinity; for (const p of stations) { const d = Math.hypot(p.x - x, p.z - z); if (d < nd) { nd = d; ns = p; } }
  const near = coll.near(x, z).map(i => coll.list[i]).find(b => b && b.name && x > b.x0 - 15 && x < b.x1 + 15 && z > b.z0 - 15 && z < b.z1 + 15);
  let poi = null, pd = 260; for (const p of pois) { const d = Math.hypot(p.x - x, p.z - z); if (d < pd) { pd = d; poi = p; } }
  $('near').textContent = (poi ? '📍 ' + (LANG === 'en' ? poi.en : poi.name) + ', ' : '') + (near ? '🏢 ' + near.name + ', ' : '') + (ns ? `🚉 ${ns.name}${/역$/.test(ns.name) ? '' : L('역', ' Stn')} ${nd < 1000 ? Math.round(nd) + 'm' : (nd / 1000).toFixed(1) + 'km'}` : '');
  // 캠퍼스 안이면 그 학교 RPG로 들어가는 문을 보여 준다
  const inC = campuses.find(c => c.info.poly.some(P => pointInPoly(x, z, P)));
  const pt = $('portal');
  if (inC) { pt.style.display = 'block'; pt.href = inC.info.url + (LANG === 'en' ? '?lang=en' : ''); pt.textContent = L(`🎓 ${inC.info.name} RPG로 들어가기`, `🎓 Enter the ${inC.info.en} RPG`); }
  else pt.style.display = 'none';
  $('alt').textContent = L(`해발 ${Math.round(st.pos.y)}m`, `${Math.round(st.pos.y)} m above sea level`);
  const alt = camera.position.y - heightAt(camera.position.x, camera.position.z);
  for (const o of farObjs) { const bs = o.boundingSphere || o.geometry.boundingSphere; if (bs) o.visible = bs.center.distanceTo(camera.position) - bs.radius < o.userData.far + alt * 2; }
  for (const s of labels) { const d = s.position.distanceTo(camera.position); s.visible = d < (s.userData.kind === 'place' ? 3000 : s.userData.kind === 'poi' ? 900 : 2200) && d > 25; }
}

// ── 시작, 루프 ────────────────────────────────────────
$('start').onclick = () => { $('loading').style.display = 'none'; if (!TOUCH) canvas.requestPointerLock?.()?.catch?.(() => {}); toast('📍 ' + (LANG === 'en' ? SPAWN.en : SPAWN.ko) + L(' (G 날기, F 차, M 지도)', ' (G fly, F car, M map)')); };
const citizens = makeCitizens(scene, tiles, TS(), LOW, heightAt, (x, z) =>
  coverAt(x, z) !== 3 && !onRoadAll(x, z, 0.35) && !coll.push({ x, z }, 0.4),
  (x, z) => coll.push({ x, z }, 0.1));
const clock = new THREE.Clock();
let fpsT = 0, frames = 0;
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (st.mode === 'walk') updateWalk(dt); else if (st.mode === 'drive') updateCar(dt); else updateFly(dt);
  if (st.mode !== 'drive') { car.position.copy(st.car.pos); }
  updateCamera(dt);
  for (const c of campuses) c.update(st.pos);
  stream(dt, st.pos.x, st.pos.z, Math.max(0, st.pos.y - heightAt(st.pos.x, st.pos.z)));
  citizens.update(dt, st);
  updateHud(dt);
  map.drawMini(st, camera);
  renderer.render(scene, camera);
  frames++; if ((fpsT += dt) > 1) { window.__fps = frames / fpsT; frames = 0; fpsT = 0; }
}
// 처음 놓기
{
  const c = st.car, r = nearestRoad(spawn.x, spawn.z, 80);
  if (r) { c.pos.set(r.x + r.dx * 12, 0, r.z + r.dz * 12); c.yaw = Math.atan2(-r.dx, -r.dz); }
  coll.push(c.pos, 1.7); c.pos.y = heightAt(c.pos.x, c.pos.z); car.position.copy(c.pos); car.rotation.y = c.yaw;
  coll.push(st.pos, 0.4); st.pos.y = heightAt(st.pos.x, st.pos.z);
}
loop();
// 시험용: 화면 없이 n 프레임 진행
const tick = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) { if (st.mode === 'walk') updateWalk(dt); else if (st.mode === 'drive') updateCar(dt); else updateFly(dt); updateCamera(dt); citizens.update(dt, st); } };
window.__game = { citizens, tiles, world, campuses, get fps() { return window.__fps; }, st, teleport, shot, endShot, setMode, renderer, scene, camera, keys, tick };
