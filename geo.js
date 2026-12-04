/* Original geographic and pedestrian geometry for the Yongam neighborhood. */
export const EARTH_RADIUS = 6378137;
export const DEFAULT_BUILDING_HEIGHT = 9;
const radians = Math.PI / 180;
const finitePoint = p => Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]);
export function validCoordinate(p) { return finitePoint(p) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90; }
export function createProjection(origin) {
  if (!validCoordinate(origin) || Math.abs(origin[1]) > 85) throw new Error('Invalid local map origin');
  const sx = EARTH_RADIUS * radians * Math.cos(origin[1] * radians), sz = EARTH_RADIUS * radians;
  return {
    origin: origin.slice(0, 2),
    project(p) { if (!validCoordinate(p)) throw new Error('Invalid geographic coordinate'); return [(p[0] - origin[0]) * sx, (origin[1] - p[1]) * sz]; },
    unproject(p) { if (!finitePoint(p)) throw new Error('Invalid local coordinate'); return [origin[0] + p[0] / sx, origin[1] - p[1] / sz]; }
  };
}
export function projectedBounds(bounds, projection) {
  if (!bounds || ![bounds.west, bounds.south, bounds.east, bounds.north].every(Number.isFinite) || bounds.east <= bounds.west || bounds.north <= bounds.south) throw new Error('Invalid map bounds');
  const a = projection.project([bounds.west, bounds.north]), b = projection.project([bounds.east, bounds.south]);
  return [a[0], a[1], b[0], b[1]];
}
export function insideBounds(p, bounds, margin = 0) { return finitePoint(p) && p[0] >= bounds[0] + margin && p[0] <= bounds[2] - margin && p[1] >= bounds[1] + margin && p[1] <= bounds[3] - margin; }
export function cleanRing(ring) {
  if (!Array.isArray(ring)) return [];
  const result = [];
  for (const p of ring) { if (!finitePoint(p)) return []; if (!result.length || distanceSquared(p, result[result.length - 1]) > 1e-12) result.push(p.slice(0, 2)); }
  if (result.length > 1 && distanceSquared(result[0], result[result.length - 1]) < 1e-12) result.pop();
  return result.length >= 3 ? result : [];
}
export const distanceSquared = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
export function nearestOnSegment(p, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length2 = dx * dx + dz * dz;
  const t = length2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / length2)) : 0;
  return [a[0] + dx * t, a[1] + dz * t];
}
export function pointInRing(p, ring) {
  if (!finitePoint(p) || ring.length < 3) return false;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if (distanceSquared(p, nearestOnSegment(p, a, b)) < 1e-12) return true;
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}
export function pointInPolygon(p, polygon) { return polygon?.length > 0 && pointInRing(p, polygon[0]) && !polygon.slice(1).some(ring => pointInRing(p, ring)); }
export function circleIntersectsPolygon(p, radius, polygon) {
  if (pointInPolygon(p, polygon)) return true;
  const r2 = radius * radius;
  return polygon.some(ring => ring.some((a, i) => distanceSquared(p, nearestOnSegment(p, a, ring[(i + 1) % ring.length])) <= r2));
}
export function polygonBounds(polygon) {
  const ring = polygon[0];
  return [Math.min(...ring.map(p => p[0])), Math.min(...ring.map(p => p[1])), Math.max(...ring.map(p => p[0])), Math.max(...ring.map(p => p[1]))];
}
export function buildSpatialIndex(polygons, cellSize = 64) {
  const cells = new Map();
  polygons.forEach((polygon, id) => {
    const b = polygonBounds(polygon);
    for (let x = Math.floor(b[0] / cellSize); x <= Math.floor(b[2] / cellSize); x++) for (let z = Math.floor(b[1] / cellSize); z <= Math.floor(b[3] / cellSize); z++) {
      const key = x + ':' + z; if (!cells.has(key)) cells.set(key, []); cells.get(key).push(id);
    }
  });
  return {
    polygons,
    near(p, radius = 0) {
      const found = new Set();
      for (let x = Math.floor((p[0] - radius) / cellSize); x <= Math.floor((p[0] + radius) / cellSize); x++) for (let z = Math.floor((p[1] - radius) / cellSize); z <= Math.floor((p[1] + radius) / cellSize); z++) for (const id of cells.get(x + ':' + z) || []) found.add(id);
      return [...found].map(id => polygons[id]);
    },
    blocked(p, radius = .5) { return this.near(p, radius).some(polygon => circleIntersectsPolygon(p, radius, polygon)); }
  };
}
export function slideMove(position, delta, blocked, bounds, radius = .5) {
  if (!finitePoint(position) || !finitePoint(delta)) return position?.slice(0, 2) || [0, 0];
  const length = Math.hypot(...delta); if (!length) return position.slice(0, 2);
  const steps = Math.ceil(length / Math.max(.12, radius * .45));
  if (steps > 2000) return position.slice(0, 2);
  const d = delta.map(v => v / steps), p = position.slice(0, 2);
  const allowed = q => insideBounds(q, bounds, radius) && !blocked(q, radius);
  for (let i = 0; i < steps; i++) {
    const next = [p[0] + d[0], p[1] + d[1]];
    if (allowed(next)) { p[0] = next[0]; p[1] = next[1]; continue; }
    const x = [p[0] + d[0], p[1]], z = [p[0], p[1] + d[1]];
    if (allowed(x)) p[0] = x[0];
    if (allowed([p[0], z[1]])) p[1] = z[1];
  }
  return p;
}
// Keep a third-person camera in front of a wall along the eye-to-camera boom.
// Obstacles retain their source polygon holes and the same displayed heights.
export function constrainCamera(focus, desired, obstacles, clearance = .22) {
  if (![focus, desired].every(p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite))) throw new Error('Invalid camera position');
  const delta = desired.map((v, i) => v - focus[i]), length = Math.hypot(...delta);
  if (!length || !obstacles.length) return desired.slice();
  const steps = Math.ceil(length / Math.max(.08, clearance * .65));
  let previous = focus.slice();
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, point = focus.map((v, axis) => v + delta[axis] * t);
    if (obstacles.some(b => point[1] >= -clearance && point[1] <= b.height + clearance && circleIntersectsPolygon([point[0], point[2]], clearance, b.polygon))) return previous;
    previous = point;
  }
  return desired.slice();
}
export function projectGeometry(geometry, projection) {
  if (!geometry || typeof geometry.type !== 'string') return null;
  const c = geometry.coordinates;
  try {
    if (geometry.type === 'Point') return {type: geometry.type, coordinates: projection.project(c)};
    if (geometry.type === 'LineString') return {type: geometry.type, coordinates: c.map(p => projection.project(p))};
    if (geometry.type === 'MultiLineString' || geometry.type === 'Polygon') return {type: geometry.type, coordinates: c.map(r => r.map(p => projection.project(p)))};
    if (geometry.type === 'MultiPolygon') return {type: geometry.type, coordinates: c.map(p => p.map(r => r.map(q => projection.project(q))))};
  } catch (_) { return null; }
  return null;
}
export function geometryPolygons(geometry) {
  const list = geometry?.type === 'Polygon' ? [geometry.coordinates] : geometry?.type === 'MultiPolygon' ? geometry.coordinates : [];
  return list.map(p => p.map(cleanRing)).filter(p => p[0]?.length >= 3).map(p => [p[0], ...p.slice(1).filter(r => r.length >= 3)]);
}
export function geometryLines(geometry) { return geometry?.type === 'LineString' ? [geometry.coordinates] : geometry?.type === 'MultiLineString' ? geometry.coordinates : []; }
export function buildingHeight(tags = {}) {
  const explicit = String(tags.height || '').trim();
  if (/^\d+(?:\.\d+)?\s*(?:m|ft|feet)?$/i.test(explicit)) {
    const height = parseFloat(explicit) * (/ft|feet/i.test(explicit) ? .3048 : 1);
    if (height >= 2 && height <= 250) return {height, evidence: 'osm-height'};
  }
  const levels = Number(tags['building:levels']);
  if (Number.isFinite(levels) && levels > 0 && levels <= 70) return {height: Math.max(3, levels * 3.1), evidence: 'osm-levels-estimate'};
  return {height: DEFAULT_BUILDING_HEIGHT, evidence: 'unverified-default'};
}
export function roadWidth(tags = {}) {
  const explicit = parseFloat(tags.width);
  if (Number.isFinite(explicit) && explicit >= .6 && explicit <= 50) return explicit;
  return ({motorway: 20, trunk: 18, primary: 15, secondary: 12, tertiary: 9, residential: 6, unclassified: 6, service: 4, living_street: 5, pedestrian: 4, footway: 2.2, path: 1.8, steps: 2, cycleway: 2.5, track: 3})[tags.highway] || 3;
}
export function publicWalkway(tags = {}) {
  if (!tags.highway || ['motorway', 'motorway_link', 'trunk', 'trunk_link', 'construction', 'proposed', 'raceway'].includes(tags.highway)) return false;
  if (['no', 'private'].includes(tags.foot) || ['no', 'private'].includes(tags.access) || tags.tunnel === 'yes') return false;
  return true;
}
export function safeRoadPosition(target, roads, index, bounds, radius = .55, maxDistance = Infinity) {
  const candidates = [];
  for (const road of roads) {
    if (!road.walkable) continue;
    for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1], b = road.points[i], q = nearestOnSegment(target, a, b), dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
      if (distanceSquared(target, q) > maxDistance * maxDistance) continue;
      const footBias = ['footway', 'path', 'pedestrian'].includes(road.tags.highway) ? 0 : 8;
      for (const offset of [0, Math.min(road.width * .32, 3), -Math.min(road.width * .32, 3)]) {
        const p = length ? [q[0] - dz / length * offset, q[1] + dx / length * offset] : q;
        candidates.push({p, score: Math.hypot(p[0] - target[0], p[1] - target[1]) + footBias});
      }
    }
  }
  candidates.sort((a, b) => a.score - b.score);
  return candidates.find(({p}) => insideBounds(p, bounds, radius + 1) && !index.blocked(p, radius))?.p || null;
}
export function safeRestore(coordinates, heading, projection, roads, index, bounds, fallback) {
  if (!validCoordinate(coordinates)) return {position: fallback.slice(), heading: 0, recovered: true};
  const p = projection.project(coordinates);
  const nearby = safeRoadPosition(p, roads, index, bounds, .55, 35);
  const valid = insideBounds(p, bounds, 1) && !index.blocked(p, .55) && nearby;
  return {position: valid ? p : (nearby || fallback).slice(), heading: Number.isFinite(heading) ? Math.atan2(Math.sin(heading), Math.cos(heading)) : 0, recovered: !valid};
}
export function clipSegment(a, b, bounds) {
  const dx = b[0] - a[0], dz = b[1] - a[1]; let from = 0, to = 1;
  const p = [-dx, dx, -dz, dz], q = [a[0] - bounds[0], bounds[2] - a[0], a[1] - bounds[1], bounds[3] - a[1]];
  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-12) { if (q[i] < 0) return null; continue; }
    const t = q[i] / p[i];
    if (p[i] < 0) from = Math.max(from, t); else to = Math.min(to, t);
    if (from > to) return null;
  }
  return [[a[0] + from * dx, a[1] + from * dz], [a[0] + to * dx, a[1] + to * dz]];
}
export function clipPolyline(points, bounds) {
  const lines = []; let line = [];
  for (let i = 1; i < points.length; i++) {
    const segment = clipSegment(points[i - 1], points[i], bounds);
    if (!segment) { if (line.length > 1) lines.push(line); line = []; continue; }
    if (line.length && distanceSquared(line[line.length - 1], segment[0]) < 1e-8) line.push(segment[1]);
    else { if (line.length > 1) lines.push(line); line = segment; }
  }
  if (line.length > 1) lines.push(line);
  return lines;
}
export function buildWalkIndex(buildingPolygons, waterPolygons, roads) {
  const buildings = buildSpatialIndex(buildingPolygons), water = buildSpatialIndex(waterPolygons);
  const bridges = roads.filter(road => road.walkable && road.tags.bridge && road.tags.bridge !== 'no');
  return {
    buildings, water,
    blocked(p, radius = .55) {
      if (buildings.blocked(p, radius)) return true;
      if (!water.blocked(p, radius)) return false;
      return !bridges.some(road => {
        if (road.width < radius * 2) return false;
        const clearance = road.width / 2 - radius;
        for (let i = 1; i < road.points.length; i++) if (distanceSquared(p, nearestOnSegment(p, road.points[i - 1], road.points[i])) <= clearance * clearance) return true;
        return false;
      });
    }
  };
}
