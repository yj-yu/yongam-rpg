/* Original Canvas2D rendering of the same reviewed geography and walking model.
   This renderer requires no GPU and does not substitute fictional geometry. */
import {createProjection, projectedBounds, insideBounds, projectGeometry, geometryPolygons, geometryLines, polygonBounds, buildingHeight, roadWidth, publicWalkway, buildWalkIndex, safeRoadPosition, safeRestore, slideMove, clipPolyline, validCoordinate} from './geo.js';

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const intersects = (a, b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
const pausedTarget = target => target?.closest?.('input,textarea,select,button,a,dialog,[contenteditable="true"]');
const textTarget = target => target?.closest?.('input,textarea,select,[contenteditable="true"]');
function polygonPath(polygon, dx = 0, dz = 0) {
  const path = new Path2D();
  for (const ring of polygon) { ring.forEach((p, i) => i ? path.lineTo(p[0] + dx, p[1] + dz) : path.moveTo(p[0] + dx, p[1] + dz)); path.closePath(); }
  return path;
}
function linePath(points) { const path = new Path2D(); points.forEach((p, i) => i ? path.lineTo(...p) : path.moveTo(...p)); return path; }
function sidePath(polygon, dx, dz) {
  const path = new Path2D();
  for (const ring of polygon) for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; path.moveTo(...a); path.lineTo(...b); path.lineTo(b[0] + dx, b[1] + dz); path.lineTo(a[0] + dx, a[1] + dz); path.closePath(); }
  return path;
}
function shapeBounds(points) { return [Math.min(...points.map(p => p[0])), Math.min(...points.map(p => p[1])), Math.max(...points.map(p => p[0])), Math.max(...points.map(p => p[1]))]; }

export function createMapWorld({canvas, geojson, places = [], origin, bounds, onState = () => {}, onSelect = () => {}, onError = () => {}}) {
  if (!canvas || geojson?.type !== 'FeatureCollection' || !Array.isArray(geojson.features)) throw new Error('The real neighborhood map is required.');
  const ctx = canvas.getContext('2d', {alpha: false}); if (!ctx) throw new Error('Canvas2D is unavailable.');
  const placeList = Array.isArray(places) ? places : places.places || [];
  const projection = createProjection(origin || places.origin), mapBounds = projectedBounds(bounds || places.bounds, projection);
  if (mapBounds[2] - mapBounds[0] > 12000 || mapBounds[3] - mapBounds[1] > 12000 || geojson.features.length > 40000) throw new Error('Map extent exceeds neighborhood limits.');
  const buildings = [], roads = [], areas = [], waters = [], trees = [], seen = new Set(), stats = {buildings: 0, roads: 0, parks: 0};
  let estimatedHeights = 0;
  for (const feature of geojson.features) {
    if (!feature?.geometry) continue;
    const id = feature.id || feature.properties?.id || (feature.properties?.osmType + '/' + feature.properties?.osmId);
    if (id && id !== 'undefined/undefined') { if (seen.has(id)) continue; seen.add(id); }
    const tags = feature.properties?.tags || {}, geometry = projectGeometry(feature.geometry, projection); if (!geometry) continue;
    const polygons = geometryPolygons(geometry).filter(p => intersects(polygonBounds(p), mapBounds));
    if ((tags.building && tags.building !== 'no') || (tags['building:part'] && tags['building:part'] !== 'no')) {
      const height = buildingHeight(tags), lift = Math.min(18, height.height * .25);
      for (const polygon of polygons) {
        buildings.push({polygon, bounds: polygonBounds(polygon), base: polygonPath(polygon), roof: polygonPath(polygon, -lift * .25, -lift), sides: sidePath(polygon, -lift * .25, -lift), shadow: polygonPath(polygon, height.height * .22, height.height * .3), tags, height: height.height});
        stats.buildings++; if (height.evidence === 'unverified-default') estimatedHeights++;
      }
      continue;
    }
    if (tags.highway) for (const line of geometryLines(geometry)) for (const points of clipPolyline(line, mapBounds)) {
      roads.push({points, bounds: shapeBounds(points), path: linePath(points), tags, width: roadWidth(tags), walkable: publicWalkway(tags), foot: ['footway','path','steps','cycleway','pedestrian'].includes(tags.highway)}); stats.roads++;
    }
    for (const polygon of polygons) {
      let color = null, priority = 1, border = null;
      if (tags.natural === 'water' || tags.water || tags.landuse === 'reservoir') { color = '#bad9d5'; border = '#a6c9c2'; priority = 3; waters.push(polygon); }
      else if (tags.leisure === 'park' || tags.leisure === 'garden' || tags.landuse === 'recreation_ground') { color = '#c4d8b5'; stats.parks++; }
      else if (tags.leisure === 'pitch') { color = ['tennis','basketball'].includes(tags.sport) ? '#a6c4b5' : '#d7c7a5'; border = '#ede8d4'; priority = 4; }
      else if (tags.leisure === 'playground') { color = '#d9c4aa'; priority = 4; }
      else if (tags.leisure === 'track') { color = '#ceb19a'; priority = 4; }
      else if (tags.amenity === 'school' || tags.amenity === 'kindergarten') { color = '#eae2cb'; border = '#d5cbb3'; priority = 2; }
      else if (tags.landuse === 'forest' || tags.natural === 'wood') color = '#b4cba5';
      else if (['grass','meadow','village_green'].includes(tags.landuse) || tags.natural === 'grassland') color = '#cfddbb';
      else if (tags.amenity === 'parking') { color = '#d7ddcf'; priority = 3; }
      else if (tags.landuse === 'residential') { color = '#e1e7d7'; priority = 0; }
      if (color) areas.push({path: polygonPath(polygon), bounds: polygonBounds(polygon), color, border, priority});
    }
    if (geometry.type === 'Point' && tags.natural === 'tree' && insideBounds(geometry.coordinates, mapBounds)) trees.push(geometry.coordinates);
  }
  if (!buildings.length || !roads.length) throw new Error('Usable real building and street geometry is required.');
  areas.sort((a,b) => a.priority - b.priority); buildings.sort((a,b) => a.bounds[3] - b.bounds[3]);
  const index = buildWalkIndex(buildings.map(b => b.polygon), waters, roads);
  const mappedPlaces = placeList.filter(p => p && typeof p.id === 'string' && validCoordinate(p.coordinates)).map(p => ({...p, point: projection.project(p.coordinates)})).filter(p => insideBounds(p.point, mapBounds, 1));
  const first = mappedPlaces.find(p => /망골|manggol/i.test(JSON.stringify(p.name))) || mappedPlaces.find(p => p.category === 'park') || mappedPlaces[0];
  const originPoint = first?.point || [(mapBounds[0] + mapBounds[2]) / 2, (mapBounds[1] + mapBounds[3]) / 2];
  const spawn = safeRoadPosition(originPoint, roads, index, mapBounds); if (!spawn) throw new Error('No clear public walking start is available.');
  let position = spawn.slice(), heading = 0, mode = 'overview', language = 'ko', labels = true, selectedId = first?.id || null, speed = 0;
  let width = 1, height = 1, pixelRatio = 1, zoom = .5, center = originPoint.slice(), dirty = true, disposed = false, frameId = 0, lastFrame = 0, lastDraw = -Infinity, lastReport = -Infinity;
  let hitBoxes = [], pinch = 0, moved = 0, walkZoom = 3.0, walkPhase = 0;
  const points = mappedPlaces.map(p => p.point), targetBounds = points.length > 1 ? shapeBounds(points) : [originPoint[0]-400,originPoint[1]-400,originPoint[0]+400,originPoint[1]+400];
  const initialCenter = [(targetBounds[0] + targetBounds[2]) / 2, (targetBounds[1] + targetBounds[3]) / 2];
  const keys = new Set(), touch = {forward: 0, strafe: 0, turn: 0}, pointers = new Map(), removers = [];
  const buffer = document.createElement('canvas'), bufferContext = buffer.getContext('2d', {alpha: false});
  const mapWidth = mapBounds[2] - mapBounds[0], mapHeight = mapBounds[3] - mapBounds[1], cacheScale = 2048 / Math.max(mapWidth, mapHeight);
  buffer.width = Math.max(1, Math.ceil(mapWidth * cacheScale)); buffer.height = Math.max(1, Math.ceil(mapHeight * cacheScale));
  function drawBase(context, viewBounds, scale) {
    context.save(); context.fillStyle = '#e6ebdc'; context.fillRect(...[mapBounds[0],mapBounds[1],mapWidth,mapHeight]);
    context.beginPath(); context.rect(mapBounds[0],mapBounds[1],mapWidth,mapHeight); context.clip();
    for (const area of areas) { if (!intersects(area.bounds,viewBounds)) continue; context.fillStyle = area.color; context.fill(area.path,'evenodd'); if (area.border) { context.strokeStyle = area.border; context.lineWidth = .75; context.stroke(area.path); } }
    context.lineJoin = 'round'; context.lineCap = 'round';
    for (const road of roads) { if (!intersects(road.bounds,viewBounds)) continue; context.strokeStyle = road.foot ? '#eee6cf' : '#f4f3e8'; context.lineWidth = road.width + (road.foot ? 1 : 2.8); context.stroke(road.path); }
    for (const road of roads) {
      if (!intersects(road.bounds,viewBounds)) continue;
      context.strokeStyle = road.foot ? '#d7ceb2' : road.tags.highway === 'service' ? '#bdc6bb' : '#aebbb2'; context.lineWidth = road.width; context.stroke(road.path);
      if (!road.foot && road.width >= 8 && scale > .45) { context.save(); context.strokeStyle = '#e9e8d6'; context.lineWidth = .18; context.setLineDash([3,3]); context.stroke(road.path); context.restore(); }
    }
    context.fillStyle = 'rgba(55,76,57,.13)';
    for (const building of buildings) if (intersects(building.bounds,viewBounds)) context.fill(building.shadow,'evenodd');
    for (const building of buildings) {
      if (!intersects(building.bounds,viewBounds)) continue;
      context.fillStyle = '#c2cabc'; context.fill(building.sides,'evenodd');
      context.fillStyle = building.tags.amenity === 'school' || building.tags.building === 'school' ? '#ece5d2' : building.tags.building === 'apartments' ? '#f1efe2' : '#ebece0'; context.fill(building.roof,'evenodd');
      context.strokeStyle = '#9fac9e'; context.lineWidth = Math.max(.35,.5 / scale); context.stroke(building.roof);
      if (scale > 1.1) { context.strokeStyle = 'rgba(255,255,248,.8)'; context.lineWidth = .25; context.stroke(building.roof); }
    }
    for (const [x,z] of trees) if (x >= viewBounds[0]-5 && x <= viewBounds[2]+5 && z >= viewBounds[1]-5 && z <= viewBounds[3]+5) { context.fillStyle = '#92b382'; context.beginPath(); context.arc(x,z,2.7,0,Math.PI*2); context.fill(); context.fillStyle = '#a9c597'; context.beginPath(); context.arc(x-.6,z-.7,1.8,0,Math.PI*2); context.fill(); }
    context.restore();
  }
  if (bufferContext) { bufferContext.setTransform(cacheScale,0,0,cacheScale,-mapBounds[0]*cacheScale,-mapBounds[1]*cacheScale); drawBase(bufferContext,mapBounds,cacheScale); }
  function screenCenter() { return [width / 2 + (mode === 'overview' && width > 760 ? Math.min(150,width * .12) : 0), height / 2 + (width < 760 ? 20 : 0)]; }
  function angle() { return mode === 'walk' ? -heading : 0; }
  function screenPoint(point) { const [sx,sy] = screenCenter(), x = point[0] - center[0], z = point[1] - center[1], a = angle(); return [sx + (x*Math.cos(a)-z*Math.sin(a))*zoom, sy + (x*Math.sin(a)+z*Math.cos(a))*zoom]; }
  function worldPoint(point) { const [sx,sy] = screenCenter(), x = (point[0]-sx)/zoom, z = (point[1]-sy)/zoom, a = -angle(); return [center[0]+x*Math.cos(a)-z*Math.sin(a), center[1]+x*Math.sin(a)+z*Math.cos(a)]; }
  function roundedRect(context,x,y,w,h,r) { context.beginPath(); if (context.roundRect) context.roundRect(x,y,w,h,r); else context.rect(x,y,w,h); }
  function drawLabels() {
    hitBoxes = []; const occupied = [], ordered = mappedPlaces.slice().sort((a,b) => Number(b.id === selectedId) - Number(a.id === selectedId) || Math.hypot(a.point[0]-center[0],a.point[1]-center[1])-Math.hypot(b.point[0]-center[0],b.point[1]-center[1]));
    ctx.font = '600 '+(width < 600 ? 11 : 12)+'px system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    for (const place of ordered) {
      const [x,y] = screenPoint(place.point), distance = Math.hypot(place.point[0]-position[0],place.point[1]-position[1]);
      if (x < -20 || x > width+20 || y < -40 || y > height+40 || mode === 'walk' && distance > 350 && place.id !== selectedId) continue;
      ctx.fillStyle = place.id === selectedId ? '#b77f48' : '#4e7756'; ctx.beginPath(); ctx.arc(x,y,place.id === selectedId ? 5 : 3.5,0,Math.PI*2); ctx.fill(); ctx.strokeStyle = '#fffdf5'; ctx.lineWidth = 2; ctx.stroke();
      hitBoxes.push({id:place.id,box:[x-10,y-10,x+10,y+10]});
      if (!labels) continue;
      let name = typeof place.name === 'string' ? place.name : place.name?.[language] || place.name?.ko || place.id;
      const max = Math.min(250,width-38); while (ctx.measureText(name).width > max && name.length > 3) name = name.slice(0,-2)+'…';
      const w = Math.ceil(ctx.measureText(name).width) + 22, h = 29, box = [x-w/2,y-43,x+w/2,y-14];
      if (box[0] < 8 || box[2] > width-8 || box[1] < 8 || box[3] > height-8 || occupied.some(b => intersects(box,b))) continue;
      occupied.push([box[0]-5,box[1]-5,box[2]+5,box[3]+5]);
      ctx.save(); ctx.shadowColor = 'rgba(54,76,48,.15)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2; roundedRect(ctx,box[0],box[1],w,h,7); ctx.fillStyle = place.id === selectedId ? '#285a41' : 'rgba(255,254,246,.97)'; ctx.fill(); ctx.restore();
      ctx.fillStyle = place.id === selectedId ? '#fffdf4' : '#3f5a43'; ctx.fillText(name,x,box[1]+h/2); hitBoxes.push({id:place.id,box});
    }
  }
  function drawAvatar() {
    const [x,y] = screenPoint(position); if (mode !== 'walk') { ctx.fillStyle = '#285a4166'; ctx.beginPath(); ctx.arc(x,y,4,0,Math.PI*2); ctx.fill(); return; }
    ctx.save(); ctx.translate(x,y); ctx.rotate(heading+angle());
    ctx.fillStyle = 'rgba(43,87,58,.10)'; ctx.strokeStyle = 'rgba(255,253,242,.85)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0,0,17,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(35,58,42,.20)'; ctx.beginPath(); ctx.ellipse(3,8,10,4,0,0,Math.PI*2); ctx.fill();
    const gait = speed > .05 ? Math.sin(walkPhase) * 2.5 : 0;
    ctx.strokeStyle = '#374a40'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-3,5); ctx.lineTo(-3,10+gait); ctx.moveTo(3,5); ctx.lineTo(3,10-gait); ctx.stroke();
    ctx.strokeStyle = '#e4c6a4'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-6,0); ctx.lineTo(-8,4-gait); ctx.moveTo(6,0); ctx.lineTo(8,4+gait); ctx.stroke();
    roundedRect(ctx,-6,-3,12,12,4); ctx.fillStyle = '#32694c'; ctx.fill(); ctx.strokeStyle = '#fffdf2'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = '#e6c7a3'; ctx.beginPath(); ctx.arc(0,-7,5,0,Math.PI*2); ctx.fill(); ctx.strokeStyle = '#fffdf2'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#3e4b3b'; ctx.beginPath(); ctx.arc(0,-8,4.6,Math.PI,Math.PI*2); ctx.lineTo(4.6,-7); ctx.quadraticCurveTo(0,-10,-4.6,-7); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#386b4d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-4,-19); ctx.lineTo(0,-23); ctx.lineTo(4,-19); ctx.stroke(); ctx.restore();
  }
  function draw() {
    if (disposed) return;
    ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0); ctx.fillStyle = '#f0f1e6'; ctx.fillRect(0,0,width,height);
    const [sx,sy] = screenCenter(); ctx.save(); ctx.translate(sx,sy); ctx.rotate(angle()); ctx.scale(zoom,zoom); ctx.translate(-center[0],-center[1]);
    if (zoom <= 1.15 && bufferContext) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(buffer,mapBounds[0],mapBounds[1],mapWidth,mapHeight); }
    else { const reach = Math.hypot(width,height) / zoom / 2 + 100; drawBase(ctx,[center[0]-reach,center[1]-reach,center[0]+reach,center[1]+reach],zoom); }
    ctx.restore(); drawLabels(); drawAvatar(); dirty = false;
  }
  function fitOverview() { center = initialCenter.slice(); const horizontal = width - (width > 760 ? 370 : 40), vertical = height - (width > 760 ? 190 : 240); zoom = clamp(Math.min(horizontal / Math.max(700,targetBounds[2]-targetBounds[0]+220), vertical / Math.max(700,targetBounds[3]-targetBounds[1]+220)),.12,1.4); dirty = true; }
  function resize() { const rect = canvas.getBoundingClientRect(); width = Math.max(1,rect.width); height = Math.max(1,rect.height); pixelRatio = Math.min(window.devicePixelRatio || 1,2); canvas.width = Math.round(width*pixelRatio); canvas.height = Math.round(height*pixelRatio); if (mode === 'overview') fitOverview(); dirty = true; }
  function closestPlace(p) { let best = null, nearest = 200; for (const place of mappedPlaces) { const distance = Math.hypot(p[0]-place.point[0],p[1]-place.point[1]); if (distance < nearest) { best = place; nearest = distance; } } return best; }
  function getState() { return {mode,position:projection.unproject(position),heading,speed,placeId:mode === 'walk' ? closestPlace(position)?.id || null : selectedId,stats:{...stats},loading:false}; }
  function report(force = false) { const now = performance.now(); if (force || now-lastReport >= 200) { lastReport = now; onState(getState()); } }
  function clearInput() { keys.clear(); touch.forward = touch.strafe = touch.turn = 0; pointers.clear(); pinch = 0; }
  function listen(target,type,fn,options) { target.addEventListener(type,fn,options); removers.push(()=>target.removeEventListener(type,fn,options)); }
  function pinchLength() { const p = [...pointers.values()]; return p.length > 1 ? Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y) : 0; }
  function localPointer(event) { const rect = canvas.getBoundingClientRect(); return [event.clientX-rect.left,event.clientY-rect.top]; }
  listen(window,'keydown',event=>{
    if (event.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey || event.altKey || pausedTarget(event.target) || document.querySelector('dialog[open]')) return;
    if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(event.code)) { keys.add(event.code); event.preventDefault(); }
  });
  listen(window,'keyup',event=>keys.delete(event.code)); listen(window,'blur',clearInput); listen(window,'pagehide',clearInput);
  listen(document,'visibilitychange',()=>{if(document.hidden)clearInput();});
  listen(document,'focusin',event=>{if(textTarget(event.target)||event.target?.closest?.('dialog'))clearInput();else if(pausedTarget(event.target))keys.clear();});
  listen(canvas,'pointerdown',event=>{if(event.button!==0)return;canvas.focus({preventScroll:true});const [x,y]=localPointer(event);pointers.set(event.pointerId,{x,y});moved=0;canvas.setPointerCapture(event.pointerId);pinch=pinchLength();});
  listen(canvas,'pointermove',event=>{
    const old=pointers.get(event.pointerId);if(!old)return;const [x,y]=localPointer(event),dx=x-old.x,dy=y-old.y;pointers.set(event.pointerId,{x,y});moved+=Math.abs(dx)+Math.abs(dy);
    if(pointers.size>1){const next=pinchLength();if(pinch>0){zoom=clamp(zoom*next/pinch,mode==='walk'?.9:.12,mode==='walk'?7:4);if(mode==='walk')walkZoom=zoom;}pinch=next;}
    else if(mode==='overview'){center[0]=clamp(center[0]-dx/zoom,mapBounds[0],mapBounds[2]);center[1]=clamp(center[1]-dy/zoom,mapBounds[1],mapBounds[3]);}
    else heading=Math.atan2(Math.sin(heading+dx*.008),Math.cos(heading+dx*.008));
    dirty=true;
  });
  listen(canvas,'pointerup',event=>{if(!pointers.has(event.pointerId))return;const single=pointers.size===1;pointers.delete(event.pointerId);pinch=0;if(single&&moved<7){const[x,y]=localPointer(event),hit=hitBoxes.find(item=>x>=item.box[0]&&x<=item.box[2]&&y>=item.box[1]&&y<=item.box[3]);if(hit)onSelect(hit.id);}});
  for(const type of ['pointercancel','lostpointercapture'])listen(canvas,type,event=>{pointers.delete(event.pointerId);pinch=0;});
  listen(canvas,'wheel',event=>{event.preventDefault();const pointer=localPointer(event),before=worldPoint(pointer);zoom=clamp(zoom*Math.exp(-event.deltaY*.001),mode==='walk'?.9:.12,mode==='walk'?7:4);if(mode==='walk')walkZoom=zoom;else{const after=worldPoint(pointer);center[0]=clamp(center[0]+before[0]-after[0],mapBounds[0],mapBounds[2]);center[1]=clamp(center[1]+before[1]-after[1],mapBounds[1],mapBounds[3]);}dirty=true;},{passive:false});
  listen(window,'resize',resize);const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;observer?.observe(canvas);
  canvas.style.touchAction='none';if(!canvas.hasAttribute('tabindex'))canvas.tabIndex=0;
  document.fonts?.ready.then(()=>{dirty=true;});
  function frame(time) {
    // Preserve wall-clock walking at low frame rates. slideMove subdivides this
    // distance for collision; only long stalls are capped to avoid sudden jumps.
    if(disposed)return;const dt=Math.min(.25,Math.max(0,(time-(lastFrame||time))/1000)),wasMoving=speed>.05;lastFrame=time;speed=0;
    const external=touch.forward||touch.strafe||touch.turn;
    if(!document.hidden&&!document.querySelector('dialog[open]')&&!textTarget(document.activeElement)&&(!pausedTarget(document.activeElement)||external)){
      const forward=touch.forward+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
      const strafe=touch.strafe+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
      const turn=touch.turn+Number(keys.has('KeyE'))-Number(keys.has('KeyQ')),length=Math.max(1,Math.hypot(forward,strafe));
      if(mode==='walk'){
        const previousHeading=heading;heading=Math.atan2(Math.sin(heading+turn*dt*1.55),Math.cos(heading+turn*dt*1.55));
        const pace=keys.has('ShiftLeft')||keys.has('ShiftRight')?5.2:2.7;
        const delta=[(Math.sin(heading)*forward+Math.cos(heading)*strafe)/length*pace*dt,(-Math.cos(heading)*forward+Math.sin(heading)*strafe)/length*pace*dt];
        const next=slideMove(position,delta,(p,r)=>index.blocked(p,r),mapBounds,.55),travel=Math.hypot(next[0]-position[0],next[1]-position[1]);speed=dt?travel/dt:0;walkPhase=(walkPhase+travel*4.5)%(Math.PI*2);position=next;center=position.slice();
        if(speed>.001||previousHeading!==heading)dirty=true;
      }else if(forward||strafe){const rate=clamp(300/zoom,80,800)*dt/length;center[0]=clamp(center[0]+strafe*rate,mapBounds[0],mapBounds[2]);center[1]=clamp(center[1]-forward*rate,mapBounds[1],mapBounds[3]);dirty=true;}
    }
    if(wasMoving&&speed<=.05)dirty=true;
    if(dirty&&time-lastDraw>=30){try{draw();lastDraw=time;}catch(error){clearInput();onError(error);return;}}
    report();frameId=requestAnimationFrame(frame);
  }
  resize();fitOverview();draw();report(true);frameId=requestAnimationFrame(frame);
  return {
    goTo(id){const place=mappedPlaces.find(p=>p.id===id);if(!place)return false;const safe=safeRoadPosition(place.point,roads,index,mapBounds,.55,600);if(!safe)return false;position=safe;selectedId=id;heading=Math.atan2(place.point[0]-position[0],-(place.point[1]-position[1]));clearInput();speed=0;if(mode==='overview'){center=place.point.slice();zoom=Math.max(zoom,.9);}else{center=position.slice();canvas.focus({preventScroll:true});}dirty=true;report(true);return true;},
    setMode(value){if(!['walk','overview'].includes(value))return;mode=value;clearInput();speed=0;if(mode==='walk'){center=position.slice();zoom=walkZoom;canvas.focus({preventScroll:true});}else fitOverview();dirty=true;report(true);},
    setLanguage(value){language=value==='en'?'en':'ko';dirty=true;},
    setLabels(value){labels=value===true;dirty=true;},
    setInput(value={}){for(const key of ['forward','strafe','turn'])touch[key]=Number.isFinite(value[key])?clamp(value[key],-1,1):0;},
    restorePosition(coordinates,direction=0){const result=safeRestore(coordinates,direction,projection,roads,index,mapBounds,spawn);position=result.position;heading=result.heading;selectedId=closestPlace(position)?.id||null;clearInput();if(mode==='walk')center=position.slice();dirty=true;report(true);return !result.recovered;},
    reset(){position=spawn.slice();heading=0;selectedId=first?.id||null;speed=0;clearInput();if(mode==='walk')center=position.slice();else fitOverview();dirty=true;report(true);},
    resize,getState,
    dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frameId);clearInput();observer?.disconnect();for(const remove of removers)remove();buffer.width=buffer.height=1;hitBoxes=[];},
    diagnostics:Object.freeze({renderer:'canvas2d',origin:projection.origin.slice(),bounds:mapBounds.slice(),estimatedBuildingHeights:estimatedHeights,defaultBuildingHeight:9,terrain:'horizontal-map-plane; elevation-not-surveyed'})
  };
}
