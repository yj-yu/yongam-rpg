/**
 * Original, dependency-free Canvas renderer for the same Three.js 3D world.
 * WebGL remains the preferred renderer. This keeps perspective exploration
 * available in browsers without a GPU context; it is not a map projection.
 * Copyright (c) 2026 Yongam RPG contributors. MIT licensed.
 */
import * as THREE from './vendor/three.module.min.js';

const EPSILON = 1e-7;
const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
const channel = value => Math.round(clamp(value <= .0031308 ? value * 12.92 : 1.055 * Math.pow(Math.max(0, value), 1 / 2.4) - .055) * 255);
const rgb = (r, g, b) => `rgb(${channel(r)},${channel(g)},${channel(b)})`;

function outcode(x, y, z, w) {
  return (x < -w ? 1 : 0) | (x > w ? 2 : 0) | (y < -w ? 4 : 0) |
    (y > w ? 8 : 0) | (z < -w ? 16 : 0) | (z > w ? 32 : 0);
}

function planeDistance(point, plane) {
  const axis = plane >> 1;
  return point[3] + (plane & 1 ? -point[axis] : point[axis]);
}

// Clip before perspective division, including the near plane. A triangle may
// become a convex polygon; preserving it also preserves triangulated holes.
function clipPolygon(points) {
  for (let plane = 0; plane < 6 && points.length; plane++) {
    const next = [];
    let previous = points[points.length - 1], previousDistance = planeDistance(previous, plane);
    for (const point of points) {
      const distance = planeDistance(point, plane);
      if ((distance >= 0) !== (previousDistance >= 0)) {
        const t = previousDistance / (previousDistance - distance);
        next.push(previous.map((value, axis) => value + (point[axis] - value) * t));
      }
      if (distance >= 0) next.push(point);
      previous = point; previousDistance = distance;
    }
    points = next;
  }
  return points;
}

function clipLine(a, b) {
  for (let plane = 0; plane < 6; plane++) {
    const da = planeDistance(a, plane), db = planeDistance(b, plane);
    if (da < 0 && db < 0) return null;
    if ((da < 0) !== (db < 0)) {
      const t = da / (da - db);
      const p = a.map((value, axis) => value + (b[axis] - value) * t);
      if (da < 0) a = p; else b = p;
    }
  }
  return [a, b];
}

function sameMatrix(a, b) {
  if (!a) return false;
  for (let i = 0; i < 16; i++) if (a[i] !== b[i]) return false;
  return true;
}

function materialFor(object, offset) {
  if (!Array.isArray(object.material)) return object.material;
  for (const group of object.geometry.groups) {
    if (offset >= group.start && offset < group.start + group.count) return object.material[group.materialIndex];
  }
  return object.material[0];
}

/** Small WebGLRenderer-compatible surface used by scene.js. */
export class SoftwareRenderer {
  constructor({canvas, alpha = false} = {}) {
    if (!canvas) throw new TypeError('SoftwareRenderer requires a canvas.');
    const context = canvas.getContext('2d', {alpha, desynchronized: true});
    if (!context) throw new Error('This browser cannot create a Canvas 2D context.');
    this.domElement = canvas;
    this.context = context;
    this.isSoftwareRenderer = true;
    this.shadowMap = {enabled: false, type: THREE.PCFSoftShadowMap};
    this.outputColorSpace = THREE.SRGBColorSpace;
    this.toneMapping = THREE.NoToneMapping;
    this.toneMappingExposure = 1;
    this.info = {render: {frame: 0, calls: 0, triangles: 0, lines: 0, points: 0}};
    this._width = Math.max(1, canvas.clientWidth || canvas.width || 1);
    this._height = Math.max(1, canvas.clientHeight || canvas.height || 1);
    this._pixelRatio = 1;
    this._cache = new WeakMap();
    this._projection = new THREE.Matrix4();
    this._instanceMatrix = new THREE.Matrix4();
    this._worldMatrix = new THREE.Matrix4();
    this._frustum = new THREE.Frustum();
    this._sphere = new THREE.Sphere();
    this._sun = new THREE.Vector3(-.514, .795, .328).normalize();
    this._lightPosition = new THREE.Vector3();
    this._lightTarget = new THREE.Vector3();
    this._color = new THREE.Color();
    this._lastSignature = '';
    this._disposed = false;
  }

  getContext() { return this.context; }
  getPixelRatio() { return this._pixelRatio; }

  setPixelRatio(ratio) {
    // The CPU path spends its budget on geometry and perspective rather than
    // very dense backing stores. World and camera dimensions stay unchanged.
    this._pixelRatio = clamp(Number(ratio) || 1, .5, 1.5);
    this.setSize(this._width, this._height, false);
  }

  setSize(width, height, updateStyle = true) {
    this._width = Math.max(1, Number(width) || 1);
    this._height = Math.max(1, Number(height) || 1);
    this.domElement.width = Math.max(1, Math.round(this._width * this._pixelRatio));
    this.domElement.height = Math.max(1, Math.round(this._height * this._pixelRatio));
    if (updateStyle && this.domElement.style) {
      this.domElement.style.width = `${this._width}px`;
      this.domElement.style.height = `${this._height}px`;
    }
    this._lastSignature = '';
  }

  _geometry(object, matrix, instance = -1) {
    const geometry = object.geometry, position = geometry.attributes.position;
    if (!position) return null;
    let instances = this._cache.get(object);
    if (!instances) { instances = new Map(); this._cache.set(object, instances); }
    let cache = instances.get(instance);
    const color = geometry.attributes.color, index = geometry.index;
    if (cache && cache.geometry === geometry && cache.position === position &&
      cache.positionVersion === position.version && cache.colorVersion === (color?.version ?? -1) &&
      cache.indexVersion === (index?.version ?? -1) && sameMatrix(cache.matrix, matrix.elements)) return cache;

    const m = matrix.elements, world = new Float64Array(position.count * 3);
    for (let i = 0, j = 0; i < position.count; i++, j += 3) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      world[j] = m[0] * x + m[4] * y + m[8] * z + m[12];
      world[j + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
      world[j + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    }
    const total = index ? index.count : position.count;
    const start = Math.max(0, geometry.drawRange.start || 0);
    const end = Math.min(total, start + geometry.drawRange.count);
    const faces = [];
    if (object.isMesh) {
      for (let offset = start; offset + 2 < end; offset += 3) {
        const a = index ? index.getX(offset) : offset;
        const b = index ? index.getX(offset + 1) : offset + 1;
        const c = index ? index.getX(offset + 2) : offset + 2;
        const ai = a * 3, bi = b * 3, ci = c * 3;
        const ux = world[bi] - world[ai], uy = world[bi + 1] - world[ai + 1], uz = world[bi + 2] - world[ai + 2];
        const vx = world[ci] - world[ai], vy = world[ci + 1] - world[ai + 1], vz = world[ci + 2] - world[ai + 2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const length = Math.hypot(nx, ny, nz);
        if (length < EPSILON) continue;
        nx /= length; ny /= length; nz /= length;
        const y = (world[ai + 1] + world[bi + 1] + world[ci + 1]) / 3;
        const horizontal = Math.abs(world[ai + 1] - world[bi + 1]) < .001 && Math.abs(world[ai + 1] - world[ci + 1]) < .001;
        faces.push({a, b, c, nx, ny, nz, y,
          // The mapped neighborhood has flat ground. Rendering its actual
          // elevations first avoids enormous ground triangles covering houses.
          terrain: horizontal && y <= .5 && y >= -2,
          material: materialFor(object, offset),
          r: color ? (color.getX(a) + color.getX(b) + color.getX(c)) / 3 : 1,
          g: color ? (color.getY(a) + color.getY(b) + color.getY(c)) / 3 : 1,
          bColor: color ? (color.getZ(a) + color.getZ(b) + color.getZ(c)) / 3 : 1});
      }
    }
    cache = {geometry, position, positionVersion: position.version, colorVersion: color?.version ?? -1,
      indexVersion: index?.version ?? -1, matrix: Array.from(m), world, faces, index, start, end,
      clip: new Float64Array(position.count * 4), codes: new Uint8Array(position.count),
      screen: new Float64Array(position.count * 2)};
    instances.set(instance, cache);
    return cache;
  }

  _project(cache) {
    const p = this._projection.elements, world = cache.world, clip = cache.clip, codes = cache.codes, screen = cache.screen;
    const halfWidth = this._width * .5, halfHeight = this._height * .5;
    for (let i = 0, j = 0, k = 0, s = 0; j < world.length; i++, j += 3, k += 4, s += 2) {
      const x = world[j], y = world[j + 1], z = world[j + 2];
      const cx = p[0] * x + p[4] * y + p[8] * z + p[12];
      const cy = p[1] * x + p[5] * y + p[9] * z + p[13];
      const cz = p[2] * x + p[6] * y + p[10] * z + p[14];
      const cw = p[3] * x + p[7] * y + p[11] * z + p[15];
      clip[k] = cx; clip[k + 1] = cy; clip[k + 2] = cz; clip[k + 3] = cw;
      codes[i] = outcode(cx, cy, cz, cw);
      if (Math.abs(cw) > EPSILON) {
        screen[s] = (cx / cw + 1) * halfWidth;
        screen[s + 1] = (1 - cy / cw) * halfHeight;
      }
    }
  }

  _point(clip, index) { const i = index * 4; return [clip[i], clip[i + 1], clip[i + 2], clip[i + 3]]; }
  _screen(point) { return [(point[0] / point[3] + 1) * this._width * .5, (1 - point[1] / point[3]) * this._height * .5]; }

  _style(material, face, depth, fog, instanceColor) {
    let light = 1;
    if (!material.isMeshBasicMaterial && !material.isLineBasicMaterial) {
      const dot = face.nx * this._sun.x + face.ny * this._sun.y + face.nz * this._sun.z;
      light = .69 + .31 * Math.max(0, material.side === THREE.DoubleSide ? Math.abs(dot) : dot);
    }
    const color = material.color || {r: 1, g: 1, b: 1};
    const vertex = material.vertexColors;
    let r = color.r * (vertex ? face.r : 1) * light * (instanceColor?.r ?? 1);
    let g = color.g * (vertex ? face.g : 1) * light * (instanceColor?.g ?? 1);
    let b = color.b * (vertex ? face.bColor : 1) * light * (instanceColor?.b ?? 1);
    if (material.emissive && material.emissiveIntensity) {
      r += material.emissive.r * material.emissiveIntensity;
      g += material.emissive.g * material.emissiveIntensity;
      b += material.emissive.b * material.emissiveIntensity;
    }
    if (fog && material.fog !== false) {
      let t = fog.isFogExp2 ? 1 - Math.exp(-fog.density * fog.density * depth * depth) : clamp((depth - fog.near) / (fog.far - fog.near));
      if (!fog.isFogExp2) t = t * t * (3 - 2 * t);
      r += (fog.color.r - r) * t; g += (fog.color.g - g) * t; b += (fog.color.b - b) * t;
    }
    return rgb(r, g, b);
  }

  _mesh(object, matrix, instance, terrain, solids, fog, instanceColor) {
    const geometry = object.geometry;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    if (object.frustumCulled !== false && geometry.boundingSphere) {
      this._sphere.copy(geometry.boundingSphere).applyMatrix4(matrix);
      if (!this._frustum.intersectsSphere(this._sphere)) return;
    }
    const cache = this._geometry(object, matrix, instance);
    if (!cache) return;
    this._project(cache);
    const {clip, codes, screen} = cache;
    for (const face of cache.faces) {
      const material = face.material;
      if (!material || material.visible === false || material.opacity <= 0) continue;
      const {a, b, c} = face;
      if (codes[a] & codes[b] & codes[c]) continue;
      let points, depth;
      if (codes[a] | codes[b] | codes[c]) {
        const polygon = clipPolygon([this._point(clip, a), this._point(clip, b), this._point(clip, c)]);
        if (polygon.length < 3 || polygon.some(point => point[3] <= EPSILON)) continue;
        points = polygon.map(point => this._screen(point));
        depth = polygon.reduce((sum, point) => sum + point[3], 0) / polygon.length;
      } else {
        points = [[screen[a * 2], screen[a * 2 + 1]], [screen[b * 2], screen[b * 2 + 1]], [screen[c * 2], screen[c * 2 + 1]]];
        depth = (clip[a * 4 + 3] + clip[b * 4 + 3] + clip[c * 4 + 3]) / 3;
      }
      let area = 0;
      for (let i = 0; i < points.length; i++) {
        const p = points[i], q = points[(i + 1) % points.length]; area += p[0] * q[1] - q[0] * p[1];
      }
      if (!Number.isFinite(area) || Math.abs(area) < .12) continue;
      if (material.side === THREE.FrontSide && area >= 0 || material.side === THREE.BackSide && area <= 0) continue;
      const item = {points, depth, y: face.y, order: object.renderOrder || 0,
        color: this._style(material, face, depth, fog, instanceColor), opacity: material.opacity ?? 1,
        wireframe: material.wireframe, lineWidth: material.wireframeLinewidth || 1};
      (face.terrain ? terrain : solids).push(item);
    }
  }

  _lines(object, solids, fog) {
    const cache = this._geometry(object, object.matrixWorld);
    if (!cache) return;
    this._project(cache);
    const step = object.isLineSegments ? 2 : 1;
    for (let offset = cache.start; offset + 1 < cache.end; offset += step) {
      const a = cache.index ? cache.index.getX(offset) : offset;
      const b = cache.index ? cache.index.getX(offset + 1) : offset + 1;
      if (cache.codes[a] & cache.codes[b]) continue;
      const material = materialFor(object, offset);
      if (!material || material.visible === false || material.opacity <= 0) continue;
      const line = clipLine(this._point(cache.clip, a), this._point(cache.clip, b));
      if (!line || line.some(point => point[3] <= EPSILON)) continue;
      const points = line.map(point => this._screen(point));
      if (Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1]) < .45) continue;
      const depth = (line[0][3] + line[1][3]) / 2;
      solids.push({points, depth: depth - .015, order: object.renderOrder || 0,
        color: this._style(material, {r: 1, g: 1, bColor: 1}, depth, fog),
        opacity: material.opacity ?? 1, line: true, lineWidth: material.linewidth || 1});
    }
  }

  _sprite(object, camera, sprites) {
    const material = object.material, image = material?.map?.image || material?.map?.source?.data;
    if (!image || material.visible === false || material.opacity <= 0) return;
    const m = object.matrixWorld.elements, p = this._projection.elements;
    const x = m[12], y = m[13], z = m[14];
    const point = [p[0] * x + p[4] * y + p[8] * z + p[12], p[1] * x + p[5] * y + p[9] * z + p[13],
      p[2] * x + p[6] * y + p[10] * z + p[14], p[3] * x + p[7] * y + p[11] * z + p[15]];
    if (point[3] <= EPSILON || point[2] < -point[3] || point[2] > point[3]) return;
    const scaleX = Math.hypot(m[0], m[1], m[2]), scaleY = Math.hypot(m[4], m[5], m[6]);
    const attenuation = material.sizeAttenuation === false ? 1 : point[3];
    const width = Math.abs(camera.projectionMatrix.elements[0] * scaleX / attenuation) * this._width * .5;
    const height = Math.abs(camera.projectionMatrix.elements[5] * scaleY / attenuation) * this._height * .5;
    const [sx, sy] = this._screen(point), left = sx - width * object.center.x, top = sy - height * (1 - object.center.y);
    if (left > this._width || left + width < 0 || top > this._height || top + height < 0) return;
    sprites.push({image, x: sx, y: sy, left: left - sx, top: top - sy, width, height,
      depth: point[3], order: object.renderOrder || 0, opacity: material.opacity ?? 1, rotation: material.rotation || 0});
  }

  render(scene, camera) {
    if (this._disposed) return;
    scene.updateMatrixWorld();
    if (!camera.parent) camera.updateMatrixWorld();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    this._projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this._frustum.setFromProjectionMatrix(this._projection);

    const objects = [], signature = [this._width, this._height, ...this._projection.elements];
    scene.traverseVisible(object => {
      if (object.isDirectionalLight) {
        object.getWorldPosition(this._lightPosition);
        object.target.getWorldPosition(this._lightTarget);
        this._sun.subVectors(this._lightPosition, this._lightTarget).normalize();
      }
      if (!(object.isMesh || object.isLine || object.isSprite) || !object.layers.test(camera.layers)) return;
      objects.push(object);
      signature.push(object.id, object.renderOrder, ...object.matrixWorld.elements,
        object.geometry?.attributes.position?.version || 0, object.instanceMatrix?.version || 0,
        object.geometry?.attributes.color?.version || 0, object.count || 0);
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!material) continue;
        signature.push(material.version, material.visible, material.opacity, material.map?.version || 0,
          material.color?.r || 0, material.color?.g || 0, material.color?.b || 0);
      }
    });
    signature.push(this._sun.x, this._sun.y, this._sun.z, scene.background?.getHex?.() || 0,
      scene.fog?.near || 0, scene.fog?.far || 0, scene.fog?.density || 0);
    const frameSignature = signature.join(',');
    if (frameSignature === this._lastSignature) return;
    this._lastSignature = frameSignature;

    const terrain = [], solids = [], sprites = [];
    for (const object of objects) {
      if (object.isSprite) this._sprite(object, camera, sprites);
      else if (object.isInstancedMesh) {
        for (let i = 0; i < object.count; i++) {
          object.getMatrixAt(i, this._instanceMatrix);
          this._worldMatrix.multiplyMatrices(object.matrixWorld, this._instanceMatrix);
          let color;
          if (object.instanceColor) { object.getColorAt(i, this._color); color = this._color; }
          this._mesh(object, this._worldMatrix, i, terrain, solids, scene.fog, color);
        }
      } else if (object.isMesh) this._mesh(object, object.matrixWorld, -1, terrain, solids, scene.fog);
      else if (object.isLine) this._lines(object, solids, scene.fog);
    }
    terrain.sort((a, b) => a.order - b.order || a.y - b.y || b.depth - a.depth);
    solids.sort((a, b) => a.order - b.order || b.depth - a.depth);
    sprites.sort((a, b) => a.order - b.order || b.depth - a.depth);

    const ctx = this.context, stats = this.info.render;
    stats.frame++; stats.calls = 0; stats.triangles = 0; stats.lines = 0; stats.points = 0;
    ctx.setTransform(this._pixelRatio, 0, 0, this._pixelRatio, 0, 0);
    ctx.globalAlpha = 1;
    const background = scene.background;
    ctx.fillStyle = background?.isColor ? rgb(background.r, background.g, background.b) : '#c7deeb';
    ctx.fillRect(0, 0, this._width, this._height);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    let previousFill = '', previousStroke = '', previousAlpha = 1;
    for (const items of [terrain, solids]) for (const item of items) {
      if (item.opacity !== previousAlpha) { ctx.globalAlpha = item.opacity; previousAlpha = item.opacity; }
      ctx.beginPath(); ctx.moveTo(item.points[0][0], item.points[0][1]);
      for (let i = 1; i < item.points.length; i++) ctx.lineTo(item.points[i][0], item.points[i][1]);
      if (item.line || item.wireframe) {
        if (!item.line) ctx.closePath();
        if (item.color !== previousStroke) { ctx.strokeStyle = item.color; previousStroke = item.color; }
        ctx.lineWidth = item.lineWidth; ctx.stroke(); stats.lines++;
      } else {
        ctx.closePath();
        if (item.color !== previousFill) { ctx.fillStyle = item.color; previousFill = item.color; }
        ctx.fill();
        // Canvas antialiases each triangle independently. A subpixel stroke
        // leaves background-colored cracks on curved meshes such as the avatar.
        // One backing-store pixel covers that fringe with the face's own color;
        // keeping it pixel-based avoids thicker outlines on high-DPI screens.
        if (item.opacity >= .999) {
          if (item.color !== previousStroke) { ctx.strokeStyle = item.color; previousStroke = item.color; }
          ctx.lineWidth = 1 / this._pixelRatio; ctx.stroke();
        }
        stats.triangles += item.points.length - 2;
      }
      stats.calls++;
    }
    for (const sprite of sprites) {
      ctx.save(); ctx.globalAlpha = sprite.opacity; ctx.translate(sprite.x, sprite.y);
      if (sprite.rotation) ctx.rotate(-sprite.rotation);
      ctx.drawImage(sprite.image, sprite.left, sprite.top, sprite.width, sprite.height);
      ctx.restore(); stats.calls++;
    }
    ctx.globalAlpha = 1;
  }

  dispose() {
    this._disposed = true;
    this._cache = new WeakMap();
    this._lastSignature = '';
  }
}
