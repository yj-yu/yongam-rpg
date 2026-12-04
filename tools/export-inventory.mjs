// Read-only reconciliation of the GeoJSON source and scene.js placement rules.
import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createProjection, projectedBounds, projectGeometry, geometryPolygons, geometryLines, polygonBounds, clipPolyline, insideBounds, buildingHeight, roadWidth, publicWalkway} from '../geo.js';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dependencies = ['data/world.geojson','data/places.json','scene.js','geo.js','software-renderer.js','app.js','style.css','index.html','vendor/three.module.min.js'];
const hash = createHash('sha256'), dependencyHashes = {};
for (const path of dependencies) { const bytes = await readFile(resolve(root,path)); dependencyHashes[path] = createHash('sha256').update(bytes).digest('hex'); hash.update(path + '\0').update(bytes); }
const revision = 'sha256:' + hash.digest('hex');
const source = JSON.parse(await readFile(resolve(root,'data/world.geojson'),'utf8'));
const places = JSON.parse(await readFile(resolve(root,'data/places.json'),'utf8'));
const projection = createProjection(places.origin), bounds = projectedBounds(places.bounds, projection);
const intersects = (a,b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
const isBuilding = t => (t.building && t.building !== 'no') || (t['building:part'] && t['building:part'] !== 'no');
const isWater = t => t.natural === 'water' || t.water || t.landuse === 'reservoir';
const isPark = t => ['park','garden'].includes(t.leisure) || t.landuse === 'recreation_ground';
const surface = t => isWater(t) || isPark(t) || ['pitch','playground','track'].includes(t.leisure) || ['school','kindergarten','parking'].includes(t.amenity) || ['forest','grass','meadow','village_green'].includes(t.landuse) || ['wood','grassland'].includes(t.natural);
const kind = t => isBuilding(t) ? 'building' : t.highway ? (t.highway === 'crossing' ? 'crossing' : ['path','track'].includes(t.highway) ? 'trail' : 'road') : isWater(t) ? 'waterbody' : ['pitch','track'].includes(t.leisure) ? 'sports_ground' : surface(t) ? 'terrain' : 'landmark';
const views = {building:['east','west','south','north','top'],road:['start','end','cross_section'],trail:['trailhead','junction','profile'],crossing:['approach','side'],terrain:['overview','profile','seam'],landmark:['approach','context'],sports_ground:['approach','sideline','top'],waterbody:['approach','shore','overview']};
const sourceRecords = [], inventory = [], seen = new Set();
const counts = {sourceFeatures:source.features.length,sourceBuildingObjects:0,sourceBuildingOuterRings:0,renderedBuildings:0,renderedRoadSegments:0,renderedParks:0,renderedWaterPolygons:0,renderedTrees:0};
for (let i=0;i<source.features.length;i++) {
  const f=source.features[i], t=f.properties?.tags || {}, id=String(f.id || f.properties?.id || '');
  if (!id || seen.has(id)) throw new Error('Missing or duplicate source ID: ' + id);
  seen.add(id);
  const geometry=projectGeometry(f.geometry,projection), polygons=geometryPolygons(geometry), type=kind(t);
  const record={id,kind:type,revision,sourceRevision:f.properties?.revision || null,sourceURL:f.properties?.sourceURL || 'https://www.openstreetmap.org/'+id,geometry:{file:'data/world.geojson',featureIndex:i,type:f.geometry?.type,outerRings:polygons.length,innerRings:polygons.reduce((n,p)=>n+p.length-1,0)},renderedInstanceIds:[],reviewStatus:'unseen'};
  const add=(suffix,subtype,extra={})=>{const row={id:id+suffix,kind:subtype,revision,sourceId:id,sources:[record.sourceURL,'docs/DATA.md'],geometryRef:record.geometry,views:views[subtype],reviewStatus:'unseen',...extra};inventory.push(row);record.renderedInstanceIds.push(row.id);};
  if (isBuilding(t)) {
    counts.sourceBuildingObjects++;counts.sourceBuildingOuterRings+=polygons.length;
    record.height={...buildingHeight(t),sourceHeight:t.height || null,sourceLevels:t['building:levels'] || null};
    record.facadeEvidence='mapped-outline-only; no individual scene/photo comparison';
    polygons.forEach((p,j)=>{if(intersects(polygonBounds(p),bounds)){add('#polygon/'+j,'building',{polygonIndex:j,boundsXZ:polygonBounds(p),height:record.height,facadeEvidence:record.facadeEvidence});counts.renderedBuildings++;}});
  } else {
    if (t.highway) geometryLines(geometry).forEach((line,j)=>clipPolyline(line,bounds).forEach((points,k)=>{add('#line/'+j+'/part/'+k,type,{lineIndex:j,clippedPart:k,pointCount:points.length,startXZ:points[0],endXZ:points.at(-1),width:roadWidth(t),walkableByTags:publicWalkway(t),bridge:t.bridge || null,layer:t.layer || null});counts.renderedRoadSegments++;}));
    polygons.forEach((p,j)=>{if(intersects(polygonBounds(p),bounds) && surface(t)){add('#polygon/'+j,type,{polygonIndex:j,boundsXZ:polygonBounds(p)});if(isWater(t))counts.renderedWaterPolygons++;else if(isPark(t))counts.renderedParks++;}});
    if(geometry?.type==='Point' && t.natural==='tree' && insideBounds(geometry.coordinates,bounds)){add('#tree','landmark',{pointXZ:geometry.coordinates,representation:'stylized tree at an OSM tree point'});counts.renderedTrees++;}
  }
  record.placement=record.renderedInstanceIds.length ? 'loaded-by-scene-rules' : 'not-loaded';
  sourceRecords.push(record);
}
inventory.push({id:'terrain:display-ground',kind:'terrain',revision,views:views.terrain,sources:['docs/ENGINE.md','data/places.json'],boundsXZ:bounds,reviewStatus:'unseen',elevationEvidence:'none; horizontal representation at y=-0.15m, not DEM terrain'});
const report={schemaVersion:1,revision,dependencyHashes,scope:{origin:places.origin,bounds:places.bounds,placementBasis:'scene.js source loading rules, not browser observation',buildingPartPolicy:'each eligible source polygon is a scene instance; source building:part is not silently merged with a parent'},counts,review:{verifiedMatches:0,scenePhotoComparisons:0,principalFacadeBuildings:0,schoolSitesWithPartialPhotoReferences:2,schoolPhotoSources:'docs/PLACE-SOURCES.md; Wonbong and Cheongseok sites, unknown orientation/date and no individual building match',elevationEvidence:'none',browserQA:'See HANDOFF.md for separately observed gameplay; individual scene/photo comparisons remain unseen'},gaps:['Road records retain scene clip segments; branch junction splitting and a complete junction inventory remain pending.','Building selection uses bounding-box intersection just as scene.js; this is not proof that every pixel lies inside the display rectangle.','Unloaded source records include out-of-bounds geometry and kinds the scene does not visualize.','No per-building facade or entrance review is implied by the map outline or height tags.'],sourceRecords};
await writeFile(resolve(root,'data/reconstruction-inventory.json'),JSON.stringify(report,null,2)+'\n');
await writeFile(resolve(root,'data/reconstruction-scene.json'),JSON.stringify(inventory,null,2)+'\n');
console.log(JSON.stringify({revision,...counts,sceneInventoryItems:inventory.length}));
