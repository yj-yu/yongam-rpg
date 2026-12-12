// Adapted from Koreaworld public/npc/npc.js and core.js. See public/models/citizens/manifest.json.
// Citizens are fictional, local to loaded sidewalk runs, and never saved.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { create } from './npc-geo.js';
import gl from './citizen-shaders.json' with { type: 'json' };

const stride = [1.44, 1.38, 1.42, 1.36, 1.38];
const angle = d => Math.atan2(Math.sin(d), Math.cos(d));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

async function loadCrowd(cap) {
  const loader = new GLTFLoader(), gx = create(THREE);
  const fetchOK = async url => {
    const r = await fetch(url);
    if (!r.ok) throw Error(url + ' ' + r.status);
    return r;
  };
  const { boneAnimation: b, archetypes } = await (await fetchOK('models/citizens/manifest.json')).json();
  const [raw, ...gs] = await Promise.all([
    fetchOK(b.file).then(r => r.arrayBuffer()),
    ...archetypes.map(async a => {
      const { scene } = await loader.loadAsync(a.file);
      const m = scene.getObjectByProperty('isMesh', true), g = m.geometry;
      const c = g.attributes.color, rgb = new THREE.BufferAttribute(new Float32Array(c.count * 3), 3);
      for (let i = 0; i < c.count; i++) rgb.setXYZ(i, c.getX(i), c.getY(i), c.getZ(i));
      m.material.dispose();
      return gx.eyes(g.setAttribute('color', rgb));
    }),
  ]);
  if (raw.byteLength !== b.bytes || gs.length !== stride.length) throw Error('citizen pack mismatch');
  const bones = new THREE.DataTexture(Float32Array.from(new Int16Array(raw), v => v / b.quantScale),
    b.texWidth, b.texHeight, THREE.RGBAFormat, THREE.FloatType);
  bones.needsUpdate = true;
  const pivot = Array.from({ length: 16 }, (_, i) => new THREE.Vector3(...(gs[i] ? gx.pivot(gs[i]) : [0, 0, 1])));
  const g = gx.merge(gs), material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.76 });
  for (const part of gs) part.dispose();
  const time = { value: 0 };
  material.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uB: { value: bones }, uT: time, uHP: { value: pivot }, uN: { value: 0.55 } });
    gl.forEach((pair, i) => {
      const stage = i < 4 ? 'vertexShader' : 'fragmentShader';
      sh[stage] = sh[stage].replace(...pair);
    });
    gx.blink(sh);
    gx.look(sh);
    // One batch. Discard other archetypes before doing any bone lookups.
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aKd;')
      .replace(/void\s+main\s*\(\s*\)\s*\{/, 'void main(){if(abs(aKd-aAnim.z)>.5){gl_Position=vec4(0,0,2,1);return;}');
  };
  const anim = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aAnim', anim);
  const mesh = new THREE.InstancedMesh(g, material, cap);
  mesh.name = 'Cheongju pedestrians';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0;
  mesh.frustumCulled = false; // The batch follows the streamed tiles, independent of the origin.
  return { mesh, anim, time };
}

// Same sideways offset as world.ribbon, including turns. Never connect separate runs.
function point({ q, off }, i) {
  const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)];
  const dx = b[0] - a[0], dz = b[1] - a[1], k = off / (Math.hypot(dx, dz) || 1);
  return { x: q[i][0] - dz * k, z: q[i][1] + dx * k };
}

export function stepCitizen(a, dt, player, clear, visible) {
  const d = distance(a, player), h = player.y - a.y;
  const inRange = Math.abs(h) < 1.8 && d < (a.near ? 4.5 : 3);
  const near = inRange && visible(a, player);
  if (near && !a.near && !a.cooldown && d > 0.2) {
    a.wave = 1.4;
    a.cooldown = 12;
  }
  a.near = near;
  a.cooldown = Math.max(0, a.cooldown - dt);
  a.wave = near ? Math.max(0, a.wave - dt) : 0;
  a.pause = Math.max(0, a.pause - dt);
  const goal = point(a.path, a.index);
  const target = near && d > 0.2 ? player : goal;
  const delta = angle(Math.atan2(target.x - a.x, target.z - a.z) - a.yaw);
  a.yaw += delta * (1 - Math.exp(-6 * dt));
  const gaze = Math.abs(h) < 2 && d < 6 && d > 0.2 && (inRange ? near : visible(a, player)) ? angle(Math.atan2(player.x - a.x, player.z - a.z) - a.yaw) : 0;
  const turn = Math.abs(gaze) < 1.9 ? THREE.MathUtils.clamp(gaze, -1, 1) : 0;
  a.look += (turn - a.look) * (1 - Math.exp(-5 * dt));
  a.walking = false;
  if (near || a.pause || Math.abs(delta) > 1.2) return;
  const remaining = distance(goal, a), step = Math.min(a.speed * dt, remaining);
  if (step > 0) {
    const x = a.x + (goal.x - a.x) * step / remaining, z = a.z + (goal.z - a.z) * step / remaining;
    if (!clear(x, z)) {
      a.dir *= -1;
      a.index += a.dir;
      a.pause = 1.8;
      return;
    }
    a.x = x;
    a.z = z;
    a.phase = (a.phase + step / (stride[a.model] * a.scale)) % 1;
    a.walking = true;
  }
  if (step === remaining) {
    if (a.index === 0 || a.index === a.path.q.length - 1) {
      a.dir *= -1;
      a.pause = 1.2 + a.model * 0.35;
    }
    a.index += a.dir;
  }
}

export function makeCitizens(scene, tiles, size, low, height, clear, blocked) {
  function visible(a, p) {
    const n = Math.ceil(distance(a, p) / 0.5);
    for (let k = 1; k < n; k++) {
      if (blocked(a.x + (p.x - a.x) * k / n, a.z + (p.z - a.z) * k / n)) return false;
    }
    return true;
  }
  const cap = low ? 8 : 20, radius = low ? 72 : 115;
  const actors = [], temp = new THREE.Object3D();
  let batch, refresh = 0;
  loadCrowd(cap).then(result => {
    batch = result;
    scene.add(batch.mesh);
  }).catch(e => console.warn('Cheongju pedestrians unavailable', e));

  function populate(p) {
    const candidates = [], used = new Set(actors.map(a => a.path));
    const i = Math.floor(p.x / size), j = Math.floor(p.z / size);
    for (let x = i - 1; x <= i + 1; x++) for (let z = j - 1; z <= j + 1; z++) {
      const key = x + '_' + z, tile = tiles.get(key);
      if (!tile) continue;
      for (const path of tile.sidewalks) {
        if (path.q.length < 4 || used.has(path)) continue;
        let best = radius ** 2, index = -1;
        for (let k = 1; k < path.q.length - 1; k++) {
          const q = path.q[k], d2 = (p.x - q[0]) ** 2 + (p.z - q[1]) ** 2;
          if (d2 < best) { best = d2; index = k; }
        }
        if (index >= 0) candidates.push({ path, key, tile, index, best });
      }
    }
    candidates.sort((a, b) => a.best - b.best);
    for (const { path, key, tile, index } of candidates) {
      if (actors.length >= cap) break;
      const pos = point(path, index);
      if (distance(p, pos) < 2 || actors.some(a => distance(a, pos) < 4) || !clear(pos.x, pos.z)) continue;
      const seed = (Math.imul(Math.round(pos.x * 10), 73856093) ^ Math.imul(Math.round(pos.z * 10), 19349663)) >>> 0;
      const model = seed % stride.length, dir = seed & 16 ? -1 : 1, next = point(path, index + dir);
      actors.push({ ...pos, y: height(pos.x, pos.z) + path.dy, key, tile, path, dir, index: index + dir,
        model, scale: 0.96 + (seed % 9) * 0.01, speed: 1.05 + (seed % 46) * 0.01,
        yaw: Math.atan2(next.x - pos.x, next.z - pos.z), phase: (seed % 97) / 97, look: 0,
        pause: 0, cooldown: 0, wave: 0, near: false });
    }
  }

  function update(dt, { pos: p, mode }) {
    if (!batch) return;
    const { mesh, anim, time } = batch;
    time.value += dt;
    const high = p.y - height(p.x, p.z) > 100;
    for (let i = actors.length - 1; i >= 0; i--) {
      const a = actors[i];
      if (high || tiles.get(a.key) !== a.tile || distance(a, p) > radius + 24) actors.splice(i, 1);
    }
    if (!high && (refresh -= dt) <= 0) {
      if (actors.length < cap) populate(p);
      refresh = 1;
    }
    mesh.count = actors.length;
    mesh.visible = mesh.count > 0;
    const player = mode === 'walk' ? p : { x: p.x, y: Infinity, z: p.z };
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      stepCitizen(a, dt, player, (x, z) =>
        clear(x, z) && !actors.some(b => a !== b && (b.x - x) ** 2 + (b.z - z) ** 2 < 0.8 ** 2), visible);
      a.y = height(a.x, a.z) + a.path.dy;
      temp.position.set(a.x, a.y, a.z);
      temp.rotation.y = a.yaw;
      temp.scale.setScalar(a.scale);
      temp.updateMatrix();
      mesh.setMatrixAt(i, temp.matrix);
      const phase = a.walking ? a.phase : (time.value * (a.wave ? 1 : 0.3) + a.phase) % 1;
      const look = Math.abs(a.look) > 0.01 ? 1 + Math.round((a.look + 1.2) * 100) : 0;
      anim.setXYZ(i, phase + look, a.walking ? 1 : a.wave ? -3 : a.pause > 0 && a.model === 1 ? -1 : 0, a.model + (a.near ? 0.13 : 0));
    }
    if (mesh.visible) mesh.instanceMatrix.needsUpdate = anim.needsUpdate = true;
  }
  return { update, actors };
}
