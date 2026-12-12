import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { stepCitizen } from '../src/citizens.js';

const far = { x: 0, y: 0, z: -15 }, near = { x: 0, y: 0, z: 2.4 };
const free = () => true, blocked = () => false;
const actor = () => ({
  x: 0, y: 0, z: 0, yaw: 0, speed: 1.2, phase: 0, model: 0, scale: 1,
  look: 0, wave: 0, pause: 0, cooldown: 0,
  dir: 1, index: 1, path: { q: [[0, 0], [0, 3], [0, 6], [0, 9]], off: 0 },
});

test('five licensed models and animation rows match the local manifest', () => {
  const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
  const { archetypes, boneAnimation: b, license } = JSON.parse(read('models/citizens/manifest.json'));
  assert.equal(license, 'CC0-1.0');
  assert.equal(archetypes.length, 5);
  assert.equal(b.bytes, b.texWidth * 8 * b.framesPerArchetype * archetypes.length);
  for (const asset of [b, ...archetypes]) {
    const data = read(asset.file);
    assert.equal(data.length, asset.bytes);
    assert.equal(createHash('sha256').update(data).digest('hex'), asset.sha256);
  }
});
test('stride follows actual distance independently of frame rate', () => {
  for (const fps of [30, 60, 120]) {
    const a = actor();
    for (let i = 0; i < fps; i++) stepCitizen(a, 1 / fps, far, free, free);
    assert(Math.abs(a.z - 1.2) < 1e-6);
    assert(Math.abs(a.phase - a.z / 1.44) < 1e-6);
    const phase = a.phase;
    stepCitizen(a, 1 / fps, far, blocked, free);
    assert.equal(a.phase, phase);
    assert.equal(a.dir, -1);
  }
});
test('one greeting on approach, no wave through walls or on another floor', () => {
  const a = actor();
  stepCitizen(a, 0.05, near, free, blocked);
  assert(!a.wave && a.walking);
  stepCitizen(a, 0.05, { ...near, y: 12 }, free, free);
  assert(!a.wave && a.walking);
  stepCitizen(a, 0.05, near, free, free);
  assert(a.wave > 0 && !a.walking);
  const phase = a.phase;
  for (let i = 0; i < 300; i++) stepCitizen(a, 0.05, { ...near, z: 3.5 }, free, free);
  assert(!a.wave && a.near && a.phase === phase);
  stepCitizen(a, 0.05, far, free, free);
  assert(!a.near && a.walking);
});
test('route ends turn back safely even under repeated obstructions', () => {
  const a = actor();
  for (let i = 0; i < 3600; i++) {
    stepCitizen(a, 0.05, far, i % 91 === 0 ? blocked : free, free);
    assert(a.z >= 0 && a.z <= 9 && Number.isFinite(a.yaw));
    assert(a.index >= 0 && a.index < a.path.q.length);
  }
});
