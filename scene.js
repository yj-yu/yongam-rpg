import * as THREE from './vendor/three.module.min.js';
import {SoftwareRenderer} from './software-renderer.js';
import {createProjection, projectedBounds, insideBounds, projectGeometry, geometryPolygons, geometryLines, polygonBounds, pointInPolygon, buildingHeight, roadWidth, publicWalkway, buildWalkIndex, safeRoadPosition, safeRestore, slideMove, constrainCamera, clipPolyline, validCoordinate} from './geo.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const intersects = (a, b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
const pauseTarget = target => target?.closest?.('input,textarea,select,button,a,dialog,[contenteditable="true"]');
const textTarget = target => target?.closest?.('input,textarea,select,[contenteditable="true"]');
// A small authored color family, not a claim about photographed facade colors.
const palettes = {default: [0xece8df, 0x859b9c], apartments: [0xeeeade, 0x82979e], school: [0xf0e4cb, 0x738f82], commercial: [0xe3d4c5, 0x7d9298], industrial: [0xd5dfe0, 0x84989b]};
const streetPalettes = [[0xece8df, 0x859b9c], [0xdfe5e6, 0x81959b], [0xe4d7cd, 0x8b9a95], [0xe7e7dc, 0x84998c]];
function stableTone(id) { let hash = 0; for (const letter of String(id)) hash = (Math.imul(hash, 31) + letter.charCodeAt(0)) | 0; return hash >>> 0; }

function shapeOf(polygon) {
  const shape = new THREE.Shape(polygon[0].map(p => new THREE.Vector2(p[0], -p[1])));
  for (const ring of polygon.slice(1)) shape.holes.push(new THREE.Path(ring.map(p => new THREE.Vector2(p[0], -p[1]))));
  return shape;
}
function mergeGeometry(geometries) {
  let total = 0; const input = geometries.map(g => { const plain = g.index ? g.toNonIndexed() : g; total += plain.attributes.position.count; return plain; });
  const result = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3]]) {
    if (!input.every(g => g.attributes[name])) continue;
    const target = new Float32Array(total * size); let offset = 0;
    for (const g of input) { target.set(g.attributes[name].array, offset); offset += g.attributes[name].array.length; }
    result.setAttribute(name, new THREE.BufferAttribute(target, size));
  }
  for (let i = 0; i < geometries.length; i++) { if (input[i] !== geometries[i]) input[i].dispose(); geometries[i].dispose(); }
  result.computeBoundingSphere(); return result;
}
function tintGeometry(g, wall, roof = wall) {
  const count = g.attributes.position.count, colors = new Float32Array(count * 3), a = new THREE.Color(wall), b = new THREE.Color(roof), normal = g.attributes.normal;
  for (let i = 0; i < count; i++) { const c = normal?.getY(i) > .6 ? b : a; colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); return g;
}
function flatPolygon(polygon, y) { const g = new THREE.ShapeGeometry(shapeOf(polygon)); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; }
function roadGeometry(points, width, y) {
  const vertices = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz); if (length < .05) continue;
    const nx = -dz / length * width / 2, nz = dx / length * width / 2;
    vertices.push(a[0] + nx, y, a[1] + nz, b[0] + nx, y, b[1] + nz, a[0] - nx, y, a[1] - nz,
      b[0] + nx, y, b[1] + nz, b[0] - nx, y, b[1] - nz, a[0] - nx, y, a[1] - nz);
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); geometry.computeVertexNormals(); return geometry;
}

function facadeGeometry(building) {
  // Colored wall patches replace the corresponding wall surface. They are not
  // overlapping window decals, so both renderers retain correct wall occlusion.
  // Their spacing is an authored graphic rhythm, never observed windows/floors.
  const positions = [], normals = [], colors = [], colorCache = new Map();
  const {polygon, height, style} = building;
  const wall = style[0], roof = style[1], rim = 0xe4e5dc, plinth = building.school ? 0xc8b69e : 0xb9bcb5;
  const glass = [0x7797a3, 0xa4bbc1], sill = 0xc8d1cd;
  const rowCount = clamp(Math.floor((height - .8) / 2.7), 1, 5), base = Math.min(.65, height * .1), top = height - Math.min(.3, height * .04);
  const edges = [];
  polygon.forEach((ring, ringIndex) => {
    const area = ring.reduce((sum, a, i) => { const b = ring[(i + 1) % ring.length]; return sum + a[0] * b[1] - b[0] * a[1]; }, 0);
    const outward = (area >= 0 ? 1 : -1) * (ringIndex ? -1 : 1);
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (length > .02) edges.push({a, b, length, outward, columns: length > 2.5 ? Math.min(16, Math.floor(length / 3.4)) : 0});
    });
  });
  const requested = edges.reduce((sum, edge) => sum + edge.columns * rowCount, 0), density = Math.min(1, 96 / Math.max(1, requested));
  function panel(edge, u0, u1, y0, y1, hex) {
    if (u1 - u0 < .001 || y1 - y0 < .001) return;
    const dx = (edge.b[0] - edge.a[0]) / edge.length, dz = (edge.b[1] - edge.a[1]) / edge.length;
    const a = [edge.a[0] + dx * u0, y0, edge.a[1] + dz * u0], b = [edge.a[0] + dx * u1, y0, edge.a[1] + dz * u1];
    const c = [b[0], y1, b[2]], d = [a[0], y1, a[2]], vertices = edge.outward > 0 ? [a, c, b, a, d, c] : [a, b, c, a, c, d];
    let color = colorCache.get(hex); if (!color) { color = new THREE.Color(hex); colorCache.set(hex, color); }
    for (const vertex of vertices) { positions.push(...vertex); normals.push(dz * edge.outward, 0, -dx * edge.outward); colors.push(color.r, color.g, color.b); }
  }
  for (const edge of edges) {
    panel(edge, 0, edge.length, 0, base, plinth);
    panel(edge, 0, edge.length, top, height, rim);
    const columns = Math.floor(edge.columns * density);
    if (!columns || height < 3.8) { panel(edge, 0, edge.length, base, top, wall); continue; }
    const bay = edge.length / columns, paneWidth = Math.min(1.65, bay * .53), rowHeight = (top - base) / rowCount;
    for (let row = 0; row < rowCount; row++) {
      const rowBottom = base + row * rowHeight, rowTop = rowBottom + rowHeight;
      const paneBottom = rowBottom + rowHeight * .24, paneTop = Math.min(rowTop - .3, paneBottom + Math.min(1.55, rowHeight * .59));
      panel(edge, 0, edge.length, rowBottom, paneBottom, wall);
      panel(edge, 0, edge.length, paneTop, rowTop, wall);
      let cursor = 0;
      for (let col = 0; col < columns; col++) {
        const mid = (col + .5) * bay, left = mid - paneWidth / 2, right = mid + paneWidth / 2;
        panel(edge, cursor, left, paneBottom, paneTop, wall);
        panel(edge, left, right, paneBottom, paneBottom + .09, sill);
        panel(edge, left, mid - .045, paneBottom + .09, paneTop, glass[(row + col) % 2]);
        panel(edge, mid - .045, mid + .045, paneBottom + .09, paneTop, rim);
        panel(edge, mid + .045, right, paneBottom + .09, paneTop, glass[(row + col + 1) % 2]);
        cursor = right;
      }
      panel(edge, cursor, edge.length, paneBottom, paneTop, wall);
    }
  }
  const facade = new THREE.BufferGeometry();
  facade.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  facade.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  facade.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return mergeGeometry([facade, tintGeometry(flatPolygon(polygon, height), roof)]);
}

export function createWorld({canvas, geojson, places = [], origin, bounds, renderer: rendererPreference = 'auto', onState = () => {}, onSelect = () => {}, onError = () => {}}) {
  if (!canvas || geojson?.type !== 'FeatureCollection' || !Array.isArray(geojson.features)) throw new Error('The verified neighborhood map is required.');
  const placeList = Array.isArray(places) ? places : places.places || [];
  const projection = createProjection(origin || places.origin), mapBounds = projectedBounds(bounds || places.bounds, projection);
  if (mapBounds[2] - mapBounds[0] > 12000 || mapBounds[3] - mapBounds[1] > 12000 || geojson.features.length > 40000) throw new Error('Map extent exceeds the neighborhood limits.');
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xc7deeb); scene.fog = new THREE.Fog(0xc7deeb, 1800, 7000);
  let context = null;
  if (rendererPreference !== 'software') {
    // A null context leaves this canvas available for the perspective software
    // renderer, without Three repeatedly logging failed context creation.
    try { const options = {antialias: true, alpha: false, powerPreference: 'high-performance'}; context = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options); } catch (_) { /* Software rendering remains available. */ }
  }
  const rendererKind = context ? 'webgl' : 'software';
  const renderer = context ? new THREE.WebGLRenderer({canvas, context, antialias: true}) : new SoftwareRenderer({canvas});
  renderer.setPixelRatio(rendererKind === 'software' ? 1 : Math.min(window.devicePixelRatio || 1, matchMedia('(pointer:coarse)').matches ? 1.4 : 1.8));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = rendererKind === 'webgl' && !matchMedia('(pointer:coarse)').matches; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const camera = new THREE.PerspectiveCamera(46, 1, .12, 8500);
  const hemi = new THREE.HemisphereLight(0xe8f4ff, 0x899176, 2.35); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffedcd, 3.0); sun.position.set(-550, 850, 350); sun.castShadow = renderer.shadowMap.enabled;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = sun.shadow.camera.bottom = -230; sun.shadow.camera.right = sun.shadow.camera.top = 230; sun.shadow.camera.near = 1; sun.shadow.camera.far = 1800; sun.shadow.normalBias = .8; sun.shadow.bias = -.0001; scene.add(sun, sun.target);
  const mapGroup = new THREE.Group(); scene.add(mapGroup);
  const basicMaterial = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .91});
  const surfaceMaterial = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, side: THREE.DoubleSide});
  const roadMaterial = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .97, side: THREE.DoubleSide});
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(mapBounds[2] - mapBounds[0], mapBounds[3] - mapBounds[1]), new THREE.MeshStandardMaterial({color: 0xdce3d0, roughness: 1}));
  ground.rotation.x = -Math.PI / 2; ground.position.set((mapBounds[0] + mapBounds[2]) / 2, -.15, (mapBounds[1] + mapBounds[3]) / 2); ground.receiveShadow = true; mapGroup.add(ground);
  const buildings = [], roads = [], water = [], treePoints = [], surfaces = [], roadMeshes = [], schoolOutlines = [], buildingEdges = [];
  const verifiedSchoolIds = new Set(placeList.filter(place => place?.category === 'school').map(place => place.osmId).filter(Boolean));
  for (const feature of geojson.features) {
    if (verifiedSchoolIds.has(feature.id || feature.properties?.id)) schoolOutlines.push(...geometryPolygons(projectGeometry(feature.geometry, projection)));
  }
  const stats = {buildings: 0, roads: 0, parks: 0}; let estimatedHeights = 0;
  const seen = new Set();
  for (const feature of geojson.features) {
    if (!feature || !feature.geometry) continue;
    const id = feature.id || feature.properties?.id || (feature.properties?.osmType + '/' + feature.properties?.osmId);
    if (id && id !== 'undefined/undefined') { if (seen.has(id)) continue; seen.add(id); }
    const tags = feature.properties?.tags || {}, geometry = projectGeometry(feature.geometry, projection); if (!geometry) continue;
    const polygons = geometryPolygons(geometry).filter(p => intersects(polygonBounds(p), mapBounds));
    const isBuilding = (tags.building && tags.building !== 'no') || (tags['building:part'] && tags['building:part'] !== 'no');
    if (isBuilding) {
      const info = buildingHeight(tags);
      for (const polygon of polygons) {
        const school = tags.amenity === 'school' || tags.building === 'school' || schoolOutlines.some(grounds => polygon[0].every(point => pointInPolygon(point, grounds)));
        const sourceStyle = school ? palettes.school : palettes[tags.building] || streetPalettes[stableTone(id) % streetPalettes.length];
        const style = [tags['building:colour'] && /^#[0-9a-f]{6}$/i.test(tags['building:colour']) ? tags['building:colour'] : sourceStyle[0], tags['roof:colour'] && /^#[0-9a-f]{6}$/i.test(tags['roof:colour']) ? tags['roof:colour'] : sourceStyle[1]];
        const geometry = new THREE.ExtrudeGeometry(shapeOf(polygon), {depth: info.height, bevelEnabled: false, steps: 1, curveSegments: 1});
        geometry.rotateX(-Math.PI / 2); tintGeometry(geometry, style[0], style[1]);
        const mesh = new THREE.Mesh(geometry, basicMaterial); mesh.castShadow = mesh.receiveShadow = true; mesh.userData = {sourceFeatureId: id, representation: 'source-volume', heightEvidence: info.evidence}; mapGroup.add(mesh);
        buildings.push({polygon, bounds: polygonBounds(polygon), height: info.height, heightEvidence: info.evidence, id, tags, style, school, mesh, detail: null}); stats.buildings++; if (info.evidence === 'unverified-default') estimatedHeights++;
        for (const ring of polygon) for (let j = 0; j < ring.length; j++) { const a = ring[j], b = ring[(j + 1) % ring.length]; buildingEdges.push(a[0], info.height + .04, a[1], b[0], info.height + .04, b[1]); }
      }
      continue;
    }
    if (tags.highway) {
      for (const line of geometryLines(geometry)) for (const points of clipPolyline(line, mapBounds)) {
        const width = roadWidth(tags), foot = ['footway', 'path', 'steps', 'pedestrian', 'cycleway'].includes(tags.highway);
        roads.push({points, tags, width, walkable: publicWalkway(tags)}); stats.roads++;
        roadMeshes.push(tintGeometry(roadGeometry(points, width + (foot ? .7 : 2.1), .075), foot ? 0xd8d3bd : 0xc5c8bf));
        roadMeshes.push(tintGeometry(roadGeometry(points, width, foot ? .105 : .13), foot ? 0xd1c5ab : tags.highway === 'service' ? 0xa3aaa3 : 0x8e9995));
        if (!foot && width >= 8) roadMeshes.push(tintGeometry(roadGeometry(points, .16, .16), 0xe4dbc0));
      }
    }
    for (const polygon of polygons) {
      let color = null, y = .02;
      if (tags.natural === 'water' || tags.water || tags.landuse === 'reservoir') { color = 0x80b7bd; y = .045; water.push(polygon); }
      else if (tags.leisure === 'park' || tags.leisure === 'garden' || tags.landuse === 'recreation_ground') { color = 0xb4c99a; stats.parks++; }
      else if (tags.leisure === 'pitch') { color = ['tennis', 'basketball'].includes(tags.sport) ? 0x91b5a8 : 0xcab88d; y = .055; }
      else if (tags.leisure === 'playground') { color = 0xd4b89e; y = .045; }
      else if (tags.leisure === 'track') { color = 0xc3a28b; y = .04; }
      else if (tags.amenity === 'school' || tags.amenity === 'kindergarten') color = 0xe4ddc4;
      else if (tags.landuse === 'forest' || tags.natural === 'wood') color = 0xa8bf91;
      else if (['grass', 'meadow', 'village_green'].includes(tags.landuse) || tags.natural === 'grassland') color = 0xc3d2a8;
      else if (tags.amenity === 'parking') { color = 0xc4c9c1; y = .035; }
      if (color !== null) surfaces.push(tintGeometry(flatPolygon(polygon, y), color));
    }
    if (geometry.type === 'Point' && tags.natural === 'tree' && insideBounds(geometry.coordinates, mapBounds)) treePoints.push(geometry.coordinates);
  }
  if (!stats.buildings || !roads.length) { renderer.dispose(); throw new Error('The map contains no usable building and street geometry.'); }
  if (surfaces.length) { const mesh = new THREE.Mesh(mergeGeometry(surfaces), surfaceMaterial); mesh.receiveShadow = true; mapGroup.add(mesh); }
  if (roadMeshes.length) { const mesh = new THREE.Mesh(mergeGeometry(roadMeshes), roadMaterial); mesh.receiveShadow = true; mapGroup.add(mesh); }
  if (buildingEdges.length) { const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(buildingEdges, 3)); mapGroup.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({color: 0x61776d, transparent: true, opacity: .27}))); }
  if (treePoints.length) {
    const matrix = new THREE.Matrix4();
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(.35, .5, 3.6, 5), new THREE.MeshStandardMaterial({color: 0x88775a, roughness: 1}), treePoints.length);
    const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.8, 1), new THREE.MeshStandardMaterial({color: 0x719e66, roughness: 1}), treePoints.length);
    treePoints.forEach(([x, z], i) => { trunks.setMatrixAt(i, matrix.makeTranslation(x, 1.8, z)); crowns.setMatrixAt(i, matrix.makeTranslation(x, 5, z)); });
    crowns.castShadow = true; mapGroup.add(trunks, crowns);
  }
  const index = buildWalkIndex(buildings.map(b => b.polygon), water, roads);
  const buildingByPolygon = new Map(buildings.map(building => [building.polygon, building]));
  const detailCache = new Map(); let detailedBuildings = new Set(), lastDetailUpdate = -Infinity, lastDetailMode = null;
  const lastDetailPosition = new THREE.Vector3(Infinity, 0, Infinity);
  function updateBuildingDetails(immediate = false) {
    const now = performance.now();
    if (!immediate && mode === lastDetailMode && now - lastDetailUpdate < 250 && camera.position.distanceToSquared(lastDetailPosition) < 400) return;
    lastDetailUpdate = now; lastDetailMode = mode; lastDetailPosition.copy(camera.position);
    const active = new Set();
    if (mode === 'walk' || camera.position.y < 110) {
      const nearby = index.buildings.near([camera.position.x, camera.position.z], 160).map(polygon => buildingByPolygon.get(polygon)).map(building => {
        const b = building.bounds, dx = Math.max(b[0] - camera.position.x, 0, camera.position.x - b[2]), dz = Math.max(b[1] - camera.position.z, 0, camera.position.z - b[3]);
        return {building, distance: dx * dx + dz * dz};
      }).filter(item => item.distance < 160 ** 2).sort((a, b) => a.distance - b.distance).slice(0, 40);
      for (const {building} of nearby) {
        if (!building.detail) { building.detail = new THREE.Mesh(facadeGeometry(building), basicMaterial); building.detail.castShadow = building.detail.receiveShadow = true; building.detail.userData = {sourceFeatureId: building.id, representation: 'stylized-facade', heightEvidence: building.heightEvidence}; mapGroup.add(building.detail); }
        building.mesh.visible = false; building.detail.visible = true; active.add(building);
        detailCache.delete(building); detailCache.set(building, true);
      }
    }
    for (const building of detailedBuildings) if (!active.has(building)) { building.mesh.visible = true; building.detail.visible = false; }
    detailedBuildings = active;
    // Retain a small recent cache while walking, rather than materializing the
    // entire town's facade geometry or retaining every visited facade forever.
    for (const building of detailCache.keys()) {
      if (detailCache.size <= 64) break;
      if (active.has(building)) continue;
      building.detail.geometry.dispose(); mapGroup.remove(building.detail); building.detail = null; detailCache.delete(building);
    }
  }
  const mappedPlaces = placeList.filter(p => p && typeof p.id === 'string' && validCoordinate(p.coordinates)).map(p => ({...p, point: projection.project(p.coordinates)})).filter(p => insideBounds(p.point, mapBounds, 1));
  const startPlace = mappedPlaces.find(p => /망골|manggol/i.test(JSON.stringify(p.name))) || mappedPlaces.find(p => /park/.test(p.category)) || mappedPlaces[0];
  const center = startPlace?.point || [(mapBounds[0] + mapBounds[2]) / 2, (mapBounds[1] + mapBounds[3]) / 2];
  const spawn = safeRoadPosition(center, roads, index, mapBounds);
  if (!spawn) { renderer.dispose(); throw new Error('A safe public walking start could not be found in the map.'); }
  let position = spawn.slice(), heading = 0, mode = 'overview', language = 'ko', labelsVisible = true, selectedId = startPlace?.id || null, disposed = false, speed = 0;
  let yaw = -.42, pitch = .78, distance = 1250, walkDistance = 7;
  let jumpHeight = 0, jumpVelocity = 0, gait = 0;
  const focus = new THREE.Vector3(center[0], 0, center[1]), desiredFocus = focus.clone();
  const visiblePoints = mappedPlaces.map(p => p.point);
  if (visiblePoints.length > 1) { const xs = visiblePoints.map(p => p[0]), zs = visiblePoints.map(p => p[1]); distance = clamp(Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) * 1.15, 850, 1900); desiredFocus.set((Math.max(...xs) + Math.min(...xs)) / 2, 0, (Math.max(...zs) + Math.min(...zs)) / 2); focus.copy(desiredFocus); }
  const initialView = {distance, focus: focus.clone(), yaw, pitch};
  // An original lightweight pedestrian, with an unambiguous forward (-Z) face.
  const avatar = new THREE.Group(), body = new THREE.Group(); avatar.add(body);
  const coatMaterial = new THREE.MeshStandardMaterial({color: 0x215e4d, roughness: .9});
  const skinMaterial = new THREE.MeshStandardMaterial({color: 0xe2b28d, roughness: .95});
  const trouserMaterial = new THREE.MeshStandardMaterial({color: 0x35454b, roughness: 1});
  const darkMaterial = new THREE.MeshStandardMaterial({color: 0x2e332f, roughness: 1});
  function personPart(geometry, material, parent, x, y, z) { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; }
  personPart(new THREE.CapsuleGeometry(.235, .43, 3, 8), coatMaterial, body, 0, 1.12, 0);
  personPart(new THREE.BoxGeometry(.36, .42, .18), new THREE.MeshStandardMaterial({color: 0xb9ad81, roughness: 1}), body, 0, 1.16, .23);
  personPart(new THREE.SphereGeometry(.225, 10, 7), skinMaterial, body, 0, 1.67, 0);
  const hair = personPart(new THREE.SphereGeometry(.23, 10, 6), darkMaterial, body, 0, 1.79, .015); hair.scale.y = .48;
  personPart(new THREE.SphereGeometry(.045, 6, 4), skinMaterial, body, 0, 1.66, -.22);
  for (const x of [-.075, .075]) personPart(new THREE.SphereGeometry(.025, 6, 4), darkMaterial, body, x, 1.71, -.205);
  const arms = [], legs = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(side * .3, 1.4, 0); body.add(arm); arms.push(arm);
    personPart(new THREE.CapsuleGeometry(.075, .33, 2, 6), coatMaterial, arm, 0, -.22, 0);
    personPart(new THREE.SphereGeometry(.08, 6, 5), skinMaterial, arm, 0, -.47, 0);
    const leg = new THREE.Group(); leg.position.set(side * .125, .78, 0); body.add(leg); legs.push(leg);
    personPart(new THREE.CapsuleGeometry(.1, .43, 2, 6), trouserMaterial, leg, 0, -.28, 0);
    personPart(new THREE.BoxGeometry(.19, .13, .32), darkMaterial, leg, 0, -.64, -.055);
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(.52, .64, 24), new THREE.MeshBasicMaterial({color: 0xfaf7de, transparent: true, opacity: .68, side: THREE.DoubleSide})); ring.rotation.x = -Math.PI / 2; ring.position.y = .19; avatar.add(ring); scene.add(avatar);
  const markers = [], clickable = [], markerMaterial = new THREE.MeshStandardMaterial({color: 0x285f4d, roughness: .75});
  function labelTexture(text) {
    const c = document.createElement('canvas'), ctx = c.getContext('2d'); ctx.font = '600 25px system-ui, sans-serif';
    const width = Math.min(760, Math.ceil(ctx.measureText(text).width) + 42); c.width = width; c.height = 64;
    ctx.fillStyle = 'rgba(255,254,247,.97)'; ctx.strokeStyle = '#90aa97'; ctx.lineWidth = 2;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(1, 1, width - 2, 62, 16); else ctx.rect(1, 1, width - 2, 62); ctx.fill(); ctx.stroke();
    ctx.font = '600 25px system-ui, sans-serif'; ctx.fillStyle = '#214c3c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, width / 2, 33, width - 24);
    const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace; return {texture, width, height: 64};
  }
  for (const place of mappedPlaces) {
    const containing = buildings.filter(b => pointInPolygon(place.point, b.polygon)), height = containing.length ? Math.max(...containing.map(b => b.height)) : 0;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, .6, 16), markerMaterial); pin.position.set(place.point[0], height + .65, place.point[1]); pin.userData.placeId = place.id; scene.add(pin); clickable.push(pin);
    const label = new THREE.Sprite(new THREE.SpriteMaterial({transparent: true, depthTest: false, depthWrite: false})); label.position.set(place.point[0], height + 9, place.point[1]); label.userData.placeId = place.id; label.renderOrder = 20; scene.add(label); clickable.push(label); markers.push({place, pin, label, width: 0, height: 64});
  }
  function refreshLabels() { for (const item of markers) { const text = typeof item.place.name === 'string' ? item.place.name : item.place.name?.[language] || item.place.name?.ko || item.place.id; const result = labelTexture(String(text).slice(0, 70)); item.label.material.map?.dispose(); item.label.material.map = result.texture; item.label.material.needsUpdate = true; item.width = result.width; } }
  refreshLabels();
  const keys = new Set(), touch = {forward: 0, strafe: 0, turn: 0}, pointers = new Map(), eventRemovers = [];
  let lastFrame = 0, lastState = -Infinity, frameId = 0, pinchDistance = 0, dragDistance = 0;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function listen(target, type, listener, options) { target.addEventListener(type, listener, options); eventRemovers.push(() => target.removeEventListener(type, listener, options)); }
  function clearInput() { keys.clear(); touch.forward = touch.strafe = touch.turn = 0; pointers.clear(); pinchDistance = 0; }
  function land() { jumpHeight = jumpVelocity = 0; }
  function jump() { if (mode !== 'walk' || jumpHeight !== 0 || jumpVelocity !== 0 || document.hidden || document.querySelector('dialog[open]') || textTarget(document.activeElement)) return false; jumpVelocity = 3.6; return true; }
  function closestPlace(point, radius = 200) { let best = null, nearest = radius; for (const place of mappedPlaces) { const distance = Math.hypot(point[0] - place.point[0], point[1] - place.point[1]); if (distance < nearest) { best = place; nearest = distance; } } return best; }
  function getState() { return {mode, renderer: rendererKind, position: projection.unproject(position), heading, speed, placeId: mode === 'walk' ? closestPlace(position)?.id || null : selectedId, stats: {...stats}, loading: false}; }
  function report(force = false) { const now = performance.now(); if (force || now - lastState >= 200) { lastState = now; onState(getState()); } }
  function resize() { const rect = canvas.getBoundingClientRect(); const w = Math.max(1, rect.width), h = Math.max(1, rect.height); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  function pointerLength() { const list = [...pointers.values()]; return list.length >= 2 ? Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y) : 0; }
  listen(window, 'keydown', event => {
    if (event.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey || event.altKey || pauseTarget(event.target) || document.querySelector('dialog[open]')) return;
    if (event.code === 'Space' && mode === 'walk') { if (!event.repeat) jump(); event.preventDefault(); return; }
    if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftLeft','ShiftRight','KeyQ','KeyE'].includes(event.code)) { keys.add(event.code); event.preventDefault(); }
  });
  listen(window, 'keyup', event => keys.delete(event.code));
  listen(window, 'blur', clearInput); listen(window, 'pagehide', clearInput);
  listen(document, 'visibilitychange', () => { if (document.hidden) clearInput(); });
  listen(document, 'focusin', event => { if (textTarget(event.target) || event.target?.closest?.('dialog')) clearInput(); else if (pauseTarget(event.target)) keys.clear(); });
  listen(canvas, 'pointerdown', event => { if (event.button !== 0) return; canvas.focus({preventScroll: true}); pointers.set(event.pointerId, {x: event.clientX, y: event.clientY}); dragDistance = 0; canvas.setPointerCapture(event.pointerId); if (pointers.size > 1) pinchDistance = pointerLength(); });
  listen(canvas, 'pointermove', event => {
    const old = pointers.get(event.pointerId); if (!old) return;
    const dx = event.clientX - old.x, dy = event.clientY - old.y; pointers.set(event.pointerId, {x: event.clientX, y: event.clientY}); dragDistance += Math.abs(dx) + Math.abs(dy);
    if (pointers.size > 1) { const next = pointerLength(); if (pinchDistance > 0) { if (mode === 'overview') distance = clamp(distance * pinchDistance / Math.max(1, next), 100, 3600); else walkDistance = clamp(walkDistance * pinchDistance / Math.max(1, next), 2.8, 12); } pinchDistance = next; }
    else { yaw -= dx * .004; pitch = clamp(pitch + dy * .003, mode === 'walk' ? -.08 : .3, mode === 'walk' ? .62 : 1.35); }
  });
  listen(canvas, 'pointerup', event => {
    if (!pointers.has(event.pointerId)) return;
    const wasSingle = pointers.size === 1; pointers.delete(event.pointerId); pinchDistance = 0;
    if (dragDistance < 7 && wasSingle) { const rect = canvas.getBoundingClientRect(); ndc.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2); raycaster.setFromCamera(ndc, camera); const hit = raycaster.intersectObjects(clickable.filter(o => o.visible), false)[0]; if (hit?.object.userData.placeId) onSelect(hit.object.userData.placeId); }
  });
  listen(canvas, 'pointercancel', event => { pointers.delete(event.pointerId); pinchDistance = 0; });
  listen(canvas, 'lostpointercapture', event => { pointers.delete(event.pointerId); pinchDistance = 0; });
  listen(canvas, 'wheel', event => { event.preventDefault(); if (mode === 'overview') distance = clamp(distance * Math.exp(event.deltaY * .001), 100, 3600); else walkDistance = clamp(walkDistance * Math.exp(event.deltaY * .001), 2.8, 12); }, {passive: false});
  if (rendererKind === 'webgl') listen(canvas, 'webglcontextlost', event => { event.preventDefault(); clearInput(); land(); const error = new Error(language === 'ko' ? '그래픽 연결을 복구하고 있어요.' : 'Restoring the graphics connection.'); error.code = 'WEBGL_CONTEXT_LOST'; onError(error); });
  listen(window, 'resize', resize);
  const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null; resizeObserver?.observe(canvas);
  canvas.style.touchAction = 'none'; if (!canvas.hasAttribute('tabindex')) canvas.tabIndex = 0;
  function updateCamera(dt, immediate = false) {
    const smoothing = immediate || reducedMotion ? 1 : 1 - Math.exp(-dt * 8);
    if (mode === 'walk') { desiredFocus.set(position[0], 1.38 + jumpHeight * .15, position[1]); focus.copy(desiredFocus); }
    else focus.lerp(desiredFocus, smoothing);
    const d = mode === 'walk' ? walkDistance : distance, p = mode === 'walk' ? clamp(pitch, -.08, .62) : pitch;
    const target = new THREE.Vector3(focus.x - Math.sin(yaw) * Math.cos(p) * d, focus.y + Math.sin(p) * d, focus.z + Math.cos(yaw) * Math.cos(p) * d);
    if (mode === 'walk') {
      target.y = Math.max(1.15, target.y);
      const nearby = index.buildings.near(position, Math.max(d, camera.position.distanceTo(focus)) + 1).map(polygon => buildingByPolygon.get(polygon));
      target.fromArray(constrainCamera(focus.toArray(), target.toArray(), nearby));
      camera.position.lerp(target, smoothing);
      // Checking the interpolated position too prevents cutting a wall corner.
      camera.position.fromArray(constrainCamera(focus.toArray(), camera.position.toArray(), nearby));
    } else camera.position.lerp(target, smoothing);
    camera.lookAt(focus);
    updateBuildingDetails(immediate);
    sun.target.position.set(focus.x, 0, focus.z); sun.position.set(focus.x - 550, 850, focus.z + 350);
    const height = Math.max(1, canvas.getBoundingClientRect().height), factor = 2 * Math.tan(camera.fov * Math.PI / 360) / height;
    camera.updateMatrixWorld();
    const rect = canvas.getBoundingClientRect(), labelScale = rect.width < 600 ? .5 : .55, occupied = [];
    const ordered = markers.slice().sort((a, b) => Number(b.place.id === selectedId) - Number(a.place.id === selectedId) || camera.position.distanceTo(a.label.position) - camera.position.distanceTo(b.label.position));
    for (const item of ordered) {
      // These are overview markers, not physical objects in the neighborhood.
      item.pin.visible = mode === 'overview';
      const d = camera.position.distanceTo(item.label.position), s = d * factor * labelScale;
      item.label.scale.set(item.width * s, 64 * s, 1);
      const screen = item.label.position.clone().project(camera), x = (screen.x + 1) * rect.width / 2, y = (1 - screen.y) * rect.height / 2;
      const box = [x - item.width * labelScale / 2 - 5, y - 64 * labelScale / 2 - 5, x + item.width * labelScale / 2 + 5, y + 64 * labelScale / 2 + 5];
      item.label.visible = labelsVisible && screen.z > -1 && screen.z < 1 && box[2] > 0 && box[0] < rect.width && box[3] > 0 && box[1] < rect.height && (mode === 'overview' || d < 350 || item.place.id === selectedId) && !occupied.some(other => intersects(box, other));
      if (item.label.visible) occupied.push(box);
    }
  }
  function frame(time) {
    if (disposed) return;
    const dt = Math.min(.25, Math.max(0, (time - (lastFrame || time)) / 1000)); lastFrame = time; speed = 0;
    if (document.hidden) clearInput();
    const externalInput = touch.forward || touch.strafe || touch.turn;
    if (mode === 'walk' && !document.hidden && !document.querySelector('dialog[open]') && !textTarget(document.activeElement) && (!pauseTarget(document.activeElement) || externalInput)) {
      const forward = touch.forward + Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'));
      const strafe = touch.strafe + Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
      yaw += (touch.turn + Number(keys.has('KeyE')) - Number(keys.has('KeyQ'))) * dt * 1.55;
      const length = Math.max(1, Math.hypot(forward, strafe)), pace = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 5.2 : 2.7;
      const dx = (Math.sin(yaw) * forward + Math.cos(yaw) * strafe) / length * pace * dt, dz = (-Math.cos(yaw) * forward + Math.sin(yaw) * strafe) / length * pace * dt;
      const next = slideMove(position, [dx, dz], (p, r) => index.blocked(p, r), mapBounds, .55);
      speed = dt ? Math.hypot(next[0] - position[0], next[1] - position[1]) / dt : 0;
      if (speed > .02) { const rotation = -Math.atan2(next[0] - position[0], -(next[1] - position[1])); body.rotation.y += Math.atan2(Math.sin(rotation - body.rotation.y), Math.cos(rotation - body.rotation.y)) * (1 - Math.exp(-dt * 18)); }
      position = next; heading = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    } else if (mode === 'overview' && !document.hidden && !document.querySelector('dialog[open]') && !pauseTarget(document.activeElement)) {
      const forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown')), strafe = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
      const length = Math.max(1, Math.hypot(forward, strafe)), rate = clamp(distance * .3, 35, 500) * dt / length;
      desiredFocus.x = clamp(desiredFocus.x + (Math.sin(yaw) * forward + Math.cos(yaw) * strafe) * rate, mapBounds[0], mapBounds[2]);
      desiredFocus.z = clamp(desiredFocus.z + (-Math.cos(yaw) * forward + Math.sin(yaw) * strafe) * rate, mapBounds[1], mapBounds[3]);
      yaw += (Number(keys.has('KeyE')) - Number(keys.has('KeyQ'))) * dt;
    }
    if (mode === 'walk' && !document.hidden) {
      jumpHeight += jumpVelocity * dt - 6.25 * dt * dt; jumpVelocity -= 12.5 * dt;
      if (jumpHeight <= 0) land();
      gait += speed * dt * 3.6;
    } else land();
    const swing = speed > .02 && !reducedMotion ? Math.sin(gait) * Math.min(.68, speed * .19) : 0;
    arms[0].rotation.x = swing; arms[1].rotation.x = -swing;
    legs[0].rotation.x = -swing + (jumpHeight > 0 ? .18 : 0); legs[1].rotation.x = swing + (jumpHeight > 0 ? .18 : 0);
    body.position.y = jumpHeight;
    avatar.position.set(position[0], 0, position[1]); avatar.visible = mode === 'walk';
    updateCamera(dt); renderer.render(scene, camera); report(); frameId = requestAnimationFrame(frame);
  }
  resize(); updateCamera(0, true); frameId = requestAnimationFrame(frame); report(true);
  return {
    goTo(id) {
      const place = mappedPlaces.find(p => p.id === id); if (!place) return false;
      const safe = safeRoadPosition(place.point, roads, index, mapBounds, .55, 600); if (!safe) return false;
      position = safe; selectedId = id; speed = 0; clearInput(); land(); desiredFocus.set(place.point[0], 0, place.point[1]);
      heading = Math.atan2(place.point[0] - position[0], -(place.point[1] - position[1]));
      if (mode === 'overview') distance = Math.min(distance, 650);
      else { yaw = heading; body.rotation.y = -heading; updateCamera(0, true); canvas.focus({preventScroll: true}); }
      report(true); return true;
    },
    setMode(value) {
      if (!['walk', 'overview'].includes(value)) return; mode = value; clearInput(); land(); speed = 0;
      camera.fov = mode === 'walk' ? 60 : 46; camera.updateProjectionMatrix();
      if (mode === 'walk') { pitch = .18; yaw = heading; body.rotation.y = -heading; desiredFocus.set(position[0], 1.38, position[1]); canvas.focus({preventScroll: true}); }
      else { pitch = initialView.pitch; distance = initialView.distance; yaw = initialView.yaw; desiredFocus.copy(initialView.focus); }
      updateCamera(0, true); report(true);
    },
    setLanguage(value) { language = value === 'en' ? 'en' : 'ko'; refreshLabels(); },
    setLabels(value) { labelsVisible = value === true; },
    setInput(value = {}) { for (const name of ['forward', 'strafe', 'turn']) touch[name] = Number.isFinite(value[name]) ? clamp(value[name], -1, 1) : 0; },
    jump,
    restorePosition(coordinates, direction = 0) {
      const result = safeRestore(coordinates, direction, projection, roads, index, mapBounds, spawn); position = result.position; heading = result.heading; body.rotation.y = -heading; selectedId = closestPlace(position)?.id || null; clearInput(); land(); if (mode === 'walk') { yaw = heading; updateCamera(0, true); } report(true); return !result.recovered;
    },
    resize, getState,
    reset() { position = spawn.slice(); heading = 0; body.rotation.y = 0; selectedId = startPlace?.id || null; speed = 0; clearInput(); land(); if (mode === 'walk') { yaw = heading; pitch = .18; updateCamera(0, true); } else { pitch = initialView.pitch; distance = initialView.distance; yaw = initialView.yaw; desiredFocus.copy(initialView.focus); updateCamera(0, true); } report(true); },
    dispose() { if (disposed) return; disposed = true; cancelAnimationFrame(frameId); clearInput(); resizeObserver?.disconnect(); for (const remove of eventRemovers) remove(); const geometries = new Set(), materials = new Set(), textures = new Set(); scene.traverse(obj => { if (obj.geometry) geometries.add(obj.geometry); for (const mat of (Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [])) { materials.add(mat); if (mat.map) textures.add(mat.map); } }); for (const texture of textures) texture.dispose(); for (const geometry of geometries) geometry.dispose(); for (const material of materials) material.dispose(); renderer.dispose(); },
    diagnostics: Object.freeze({renderer: rendererKind, origin: projection.origin.slice(), bounds: mapBounds.slice(), estimatedBuildingHeights: estimatedHeights, defaultBuildingHeight: 9, heightEvidence: Object.freeze({osmHeight: buildings.filter(b => b.heightEvidence === 'osm-height').length, osmLevelsEstimate: buildings.filter(b => b.heightEvidence === 'osm-levels-estimate').length, unverifiedDefault: estimatedHeights}), facade: Object.freeze({evidence: 'authored-stylization; not-observed-windows-or-floors', rangeMeters: 160, visibleBuildingLimit: 40, cachedBuildingLimit: 64, modulesPerBuildingLimit: 96}), terrain: 'horizontal-map-plane; elevation-not-surveyed'})
  };
}
