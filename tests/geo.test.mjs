import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createProjection, projectedBounds, pointInPolygon, circleIntersectsPolygon, buildSpatialIndex, buildWalkIndex, slideMove, constrainCamera, buildingHeight, roadWidth, publicWalkway, safeRoadPosition, safeRestore, projectGeometry, geometryPolygons, geometryLines, clipSegment, clipPolyline} from '../geo.js';

const projection = createProjection([127.507625, 36.613539]);
const coordinate = [127.5092463, 36.6148269], point = projection.project(coordinate);
assert(point[0] > 0 && point[1] < 0, 'East is +X and north is -Z');
projection.unproject(point).forEach((n, i) => assert(Math.abs(n - coordinate[i]) < 1e-10));
assert.throws(() => createProjection([Infinity, 0]));
assert.throws(() => projection.project([127, NaN]));
const parcel = [[[0,0],[20,0],[20,20],[0,20]], [[5,5],[5,15],[15,15],[15,5]]];
assert(pointInPolygon([2,2], parcel));
assert(!pointInPolygon([10,10], parcel), 'Courtyard remains empty');
assert(!circleIntersectsPolygon([10,10], .5, parcel));
assert(circleIntersectsPolygon([5.2,10], .5, parcel), 'Inner wall still collides');
const wall = [[[0,-10],[.2,-10],[.2,10],[0,10]]], wallIndex = buildSpatialIndex([wall]);
const travel = slideMove([-2,0], [8,0], (p,r) => wallIndex.blocked(p,r), [-20,-20,20,20], .5);
assert(travel[0] <= -.49, 'Long movement must not tunnel through a thin footprint');
const diagonal = slideMove([-2,-5], [5,6], (p,r) => wallIndex.blocked(p,r), [-20,-20,20,20], .5);
assert(diagonal[0] <= -.49 && diagonal[1] > 0, 'Slide along a wall rather than freezing both axes');
const cameraWall = [{polygon:wall,height:9}];
const camera = constrainCamera([-2,1.4,0],[6,2.7,0],cameraWall);
assert(camera[0] < -.21 && camera[0] > -.5, 'Third-person camera stops in front of a thin wall');
assert.deepEqual(constrainCamera([-2,12,0],[6,12,0],cameraWall),[6,12,0], 'A camera above the displayed roof is not blocked');
assert.deepEqual(constrainCamera([9,2,10],[12,2,10],[{polygon:parcel,height:9}]),[12,2,10], 'An open courtyard stays open to the camera');
assert.throws(() => constrainCamera([0,0,0],[NaN,1,2],cameraWall));
assert.deepEqual(clipSegment([-20,3], [20,3], [-10,-10,10,10]), [[-10,3],[10,3]]);
assert.equal(clipSegment([-20,30], [20,30], [-10,-10,10,10]), null);
assert.deepEqual(clipPolyline([[-20,3],[0,3],[20,3]], [-10,-10,10,10]), [[[-10,3],[0,3],[10,3]]]);
assert.equal(buildingHeight({}).height, 9);
assert.equal(buildingHeight({height:'50 ft'}).height, 15.24);
assert.equal(buildingHeight({'building:levels':'10'}).evidence, 'osm-levels-estimate');
assert.equal(buildingHeight({height:'not measured'}).evidence, 'unverified-default');
assert(!publicWalkway({highway:'motorway'}));
assert(!publicWalkway({highway:'service',access:'private'}));
assert(publicWalkway({highway:'footway'}));
const river = [[[-5,-20],[5,-20],[5,20],[-5,20]]], bridgeRoad = {points:[[-10,0],[10,0]],width:3,tags:{highway:'footway',bridge:'yes'},walkable:true};
const bridgeIndex = buildWalkIndex([], [river], [bridgeRoad]);
assert(!bridgeIndex.blocked([0,0],.55), 'A mapped public bridge permits walking over water');
assert(bridgeIndex.blocked([0,4],.55), 'Water outside the actual bridge corridor remains blocked');
assert(buildWalkIndex([wall],[river],[bridgeRoad]).blocked([0,0],.55), 'A bridge must not bypass building collision');
const roads = [{points:[[-10,-4],[10,-4]],tags:{highway:'footway'},width:2,walkable:true}];
const index = buildSpatialIndex([[[[-2,-2],[2,-2],[2,2],[-2,2]]]]), bounds = [-20,-20,20,20];
const safe = safeRoadPosition([0,0], roads, index, bounds);
assert(safe && !index.blocked(safe,.55), 'Place arrival uses a clear public road');
const invalid = safeRestore([0,0], Infinity, projection, roads, index, bounds, safe);
assert(invalid.recovered && invalid.heading === 0);
assert.deepEqual(invalid.position, safe);
const insideBuilding = safeRestore(projection.unproject([0,0]), .5, projection, roads, index, bounds, safe);
assert(insideBuilding.recovered && !index.blocked(insideBuilding.position,.55));
const valid = safeRestore(projection.unproject(safe), .5, projection, roads, index, bounds, safe);
assert(!valid.recovered && valid.heading === .5);

// Validate arrival against the real source map as well as synthetic boundaries.
const doc = JSON.parse(await readFile(new URL('../data/world.geojson', import.meta.url))), placeDoc = JSON.parse(await readFile(new URL('../data/places.json', import.meta.url)));
const p = createProjection(placeDoc.origin), b = projectedBounds(placeDoc.bounds, p), buildings = [], waters = [], streets = [];
for (const f of doc.features) {
  const tags = f.properties?.tags || {}, g = projectGeometry(f.geometry,p);
  if (tags.building && tags.building !== 'no' || tags['building:part'] && tags['building:part'] !== 'no') buildings.push(...geometryPolygons(g));
  if (tags.natural === 'water' || tags.water || tags.landuse === 'reservoir') waters.push(...geometryPolygons(g));
  if (tags.highway) for (const line of geometryLines(g)) for (const points of clipPolyline(line,b)) streets.push({points,width:roadWidth(tags),tags,walkable:publicWalkway(tags)});
}
assert(buildings.length > 100 && streets.length > 100);
const actualIndex = buildWalkIndex(buildings, waters, streets);
// This actual OSM footbridge crosses the mapped stream in the selected neighborhood.
const bridgePoint = p.project([127.495195975,36.614668175]);
assert(actualIndex.water.blocked(bridgePoint,.55));
assert(!actualIndex.blocked(bridgePoint,.55), 'OSM footbridge way/457223475 remains walkable');
let checked = 0;
for (const place of placeDoc.places) {
  if (!Array.isArray(place.coordinates)) continue;
  const target = p.project(place.coordinates);
  if (target[0] < b[0] || target[0] > b[2] || target[1] < b[1] || target[1] > b[3]) continue;
  const arrival = safeRoadPosition(target,streets,actualIndex,b,.55,600);
  assert(arrival, 'No public arrival for '+place.id);
  assert(!actualIndex.blocked(arrival,.55), 'Arrival inside building: '+place.id);
  checked++;
}
assert(checked >= 4);
console.log('PASS geographic projection, courtyard holes, swept footprint collision, third-person camera wall clearance, public arrivals, safe restore and clipped OSM geometry; '+checked+' actual place arrivals checked.');
