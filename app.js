const $ = id => document.getElementById(id);
const SAVE_KEY = 'etaverse.yongam-rpg.v1';
const LANG_KEY = 'etaverse.yongam-rpg.language';
const words = {
  ko: {
    skip:'장소 목록으로 건너뛰기',region:'청주, 대한민국',name:'용암동',modeLabel:'탐색 방식',overview:'동네 보기',walk:'걸어보기',contribute:'함께 만들기',findPlace:'장소 찾기',closePlaces:'장소 목록 닫기',intro:'학교를 지나 공원으로.\n청주의 일상을 잇는 골목.',search:'어디로 가볼까요?',searchLabel:'동네 장소 검색',placesLabel:'이 동네의 장소',noPlaces:'검색한 장소가 없어요.',realMap:'실제 지도에서 시작한 동네',aboutLabel:'자료와 재현 범위 보기',closeDetail:'장소 정보 닫기',goPlace:'여기서 걸어보기',sourcePlace:'장소 출처',toolsLabel:'지도 도구',reset:'동네 전체 다시 보기',labels:'장소 이름 표시',helpLabel:'조작 방법',positionLabel:'현재 위치',miniLabel:'실제 도로와 현재 위치',looking:'동네를 바라보는 중',walking:'동네를 걷는 중',walkHint:'이동',lookHint:'화면을 끌어 둘러보기',walkControls:'걷기 버튼',forward:'앞으로 이동',left:'왼쪽 이동',back:'뒤로 이동',right:'오른쪽 이동',jump:'점프',loading:'용암동의 길을 불러오는 중',loadingDescription:'실제 지도의 건물과 도로를 준비하고 있어요.',retry:'다시 불러오기',dataNote:'지도 기반 재현',close:'닫기',helpTitle:'가볍게, 둘러보세요.',overviewHelp:'화면을 끌어 시선을 돌리고, 마우스 휠이나 두 손가락으로 확대해 보세요. 방향키로 중심을 옮길 수 있어요.',walkHelp:'W A S D 또는 방향키로 걷고, 화면을 끌어 주위를 보세요. Q와 E로 시선을 돌리고, Shift를 누르면 달려요. Space로 가볍게 점프할 수 있어요. 휴대폰에서는 이동과 점프 버튼을 누르세요.',helpPosition:'장소를 고른 뒤 ‘여기서 걸어보기’를 누르면 가까운 길에서 시작해요. 마지막 보행 위치는 이 기기에 저장됩니다.',gotIt:'알겠어요',aboutTitle:'현실에서 가져온 좌표.',aboutIntro:'용암초등학교, 원봉중학교, 청석고등학교와 주변 아파트, 도서관, 망골공원을 잇는 청주 용암동의 가상 공간입니다.',extentLabel:'생활권 범위',extent:'주요 장소를 감싸는 반경 약 0.72km의 2배',geometryLabel:'지도 자료',groundLabel:'현재 표현',ground:'실제 도로와 건물 외곽선. 지면은 평면이며, 확인된 자료가 없는 높이와 외관은 단순화해 표현했습니다.',fidelity:'장소별 확인 근거와 미확인 항목을 공개합니다. 전 구간 거리뷰, 출입구, 경사와 현재 모습을 모두 확인한 재현은 아닙니다.',placeSources:'장소별 근거',mapSources:'지도 출처와 이용 조건',repository:'소스 코드',contributeTitle:'아는 길 하나부터.',contributeIntro:'건물의 모습, 길의 연결, 공원의 작은 이야기. 알고 있는 장소를 말로 설명하고, 확인할 수 있는 자료를 더해 주세요.',step1Title:'장소를 고르기',step1:'아래 예시에서 고치고 싶은 장소와 내용을 바꿔요.',step2Title:'근거를 함께 남기기',step2:'공개 지도 링크나 직접 찍은 사진, 확인한 날짜를 붙여요.',step3Title:'변화를 함께 확인하기',step3:'채택된 제안은 코드에 반영됩니다. PR과 반영 커밋으로 변화를 확인할 수 있어요.',promptLabel:'말로 시작하는 기여 예시',copyPrompt:'예시 복사',suggestPlace:'장소 수정 제안하기 ↗',promptNote:'이 화면은 요청을 정리하는 예시입니다. 복사만으로 코드나 배포가 자동 변경되지는 않아요.',buildLink:'내 동네도 독립된 세계로 만들고 싶다면 ↗',copied:'예시를 복사했어요.',copyFailed:'복사할 수 없어요. 예시 글을 선택해 직접 복사해 주세요.',unverified:'위치 확인 중',representative:'대표 위치를 보여줍니다. 걸어보기는 가까운 길에서 시작합니다.',unverifiedNote:'주소는 확인했지만 위치를 확정하지 못해 지도에 임의로 배치하지 않았습니다.',loadError:'동네 지도를 불러오지 못했어요.',loadErrorBody:'연결을 확인하고 다시 불러와 주세요. 원자료 없이 임의의 동네를 만들지 않습니다.',rendererError:'이 환경에서는 걷기 화면을 열 수 없어요. 실제 도로 지도와 장소 목록으로 둘러볼 수 있습니다.',walkFailure:'이 장소 주변에서 안전한 시작점을 찾지 못했어요.',savedRecovery:'저장된 위치를 안전한 길 위로 조정했어요.',canvas:'용암동 가상 공간. 방향키로 이동하고 마우스로 시선을 바꿀 수 있습니다.',noPosition:'위치 자료 확인 중',sourceMap:'지도 보기',school:'학교',residential:'주거',library:'도서관',pharmacy:'약국',park:'공원',sports:'운동 공간',other:'장소',prompt:'청주 용암동의 망골공원 농구장 주변을 더 정확하게 고쳐 주세요.\n\n대상: data/places.json의 manggol-basketball\n현재 지도 위치와 실제 도로 연결을 유지해 주세요. 제가 확인한 사진이나 공개 지도 링크를 근거로, 코트의 경계와 진입로를 확인하고 부족한 부분만 수정해 주세요.\n자료 링크: [여기에 넣기]\n자료를 확인한 날짜: [날짜]\n\n확인되지 않은 시설을 임의로 추가하지 말고, 바뀐 장면을 보여 주세요. 출처와 수정 내용을 PR에 남겨 주세요.'
  },
  en: {
    skip:'Skip to places',region:'Cheongju, South Korea',name:'Yongam-dong',modeLabel:'Explore mode',overview:'Neighborhood',walk:'Take a walk',contribute:'Contribute',findPlace:'Find a place',closePlaces:'Close places',intro:'Past the school, toward the park.\nThe everyday streets of Cheongju.',search:'Where shall we go?',searchLabel:'Search neighborhood places',placesLabel:'AROUND THE NEIGHBORHOOD',noPlaces:'No places match your search.',realMap:'A neighborhood drawn from real maps',aboutLabel:'Sources and reconstruction scope',closeDetail:'Close place details',goPlace:'Start a walk here',sourcePlace:'Place source',toolsLabel:'Map tools',reset:'Return to neighborhood view',labels:'Show place names',helpLabel:'How to explore',positionLabel:'Current position',miniLabel:'Real roads and current position',looking:'LOOKING AROUND',walking:'TAKING A WALK',walkHint:'Move',lookHint:'Drag to look around',walkControls:'Walking controls',forward:'Move forward',left:'Move left',back:'Move backward',right:'Move right',jump:'Jump',loading:'Finding the streets of Yongam',loadingDescription:'Preparing buildings and roads from the real map.',retry:'Try again',dataNote:'Map-based reconstruction',close:'Close',helpTitle:'Take the long way home.',overviewHelp:'Drag to turn the view. Scroll or pinch to zoom. Use the arrow keys to move the center of the view.',walkHelp:'Walk with W A S D or the arrow keys. Drag to look around, or turn with Q and E. Hold Shift to run and press Space to jump. On a phone, use the movement and jump buttons.',helpPosition:'Choose a place and select “Start a walk here” to begin on a nearby path. Your last walking position is saved on this device.',gotIt:'Got it',aboutTitle:'Coordinates from the real world.',aboutIntro:'A virtual neighborhood connecting Yongam Elementary, Wonbong Middle, Cheongseok High, nearby apartments, the city library and Manggol Park in Cheongju.',extentLabel:'Area covered',extent:'Approximately twice the 0.72 km radius enclosing the key places',geometryLabel:'Map source',groundLabel:'Representation',ground:'Real roads and building footprints. The ground is flat; heights and facades are simplified where verified evidence is unavailable.',fidelity:'Evidence and unknowns are documented for each place. This is not a complete street-view survey of every facade, entrance, slope or present-day detail.',placeSources:'Place evidence',mapSources:'Map sources and terms',repository:'Source code',contributeTitle:'Start with a street you know.',contributeIntro:'A building, a path, a small story from the park. Describe a place you know and add evidence others can check.',step1Title:'Choose a place',step1:'Adapt the example below to the place and change you have in mind.',step2Title:'Share your evidence',step2:'Add a public map link or a photo you took, with the date you checked it.',step3Title:'See what changes',step3:'Accepted proposals become code changes. Follow the pull request and merged commit to see the result.',promptLabel:'A contribution in everyday words',copyPrompt:'Copy example',suggestPlace:'Suggest a place update ↗',promptNote:'This example helps you describe a request. Copying it does not automatically edit code or publish changes.',buildLink:'Make your own neighborhood an independent world ↗',copied:'Example copied.',copyFailed:'Copy is unavailable. Select the example text and copy it manually.',unverified:'Location being checked',representative:'A representative location. Walking begins on a nearby path.',unverifiedNote:'The address is documented, but an unverified map position has not been invented.',loadError:'The neighborhood map could not load.',loadErrorBody:'Check your connection and try again. We do not substitute an invented neighborhood for missing source data.',rendererError:'Walking is unavailable in this browser. You can still explore the real road map and place list.',walkFailure:'A safe starting point near this place could not be found.',savedRecovery:'Your saved position was moved to a safe path.',canvas:'Yongam virtual neighborhood. Move with the arrow keys and drag to look around.',noPosition:'Location being checked',sourceMap:'View map',school:'School',residential:'Homes',library:'Library',pharmacy:'Pharmacy',park:'Park',sports:'Sports',other:'Place',prompt:'Please improve the area around the basketball court in Manggol Park, Yongam-dong, Cheongju.\n\nPlace: manggol-basketball in data/places.json\nPreserve the verified map position and real road connections. Use my photos or public map links to check the court boundary and approach path, then change only what the evidence supports.\nEvidence links: [add here]\nDate checked: [date]\n\nDo not invent unverified facilities. Show the changed scene and record sources and the changes in a pull request.'
  }
};
let language = new URLSearchParams(location.search).get('lang');
if (!['ko','en'].includes(language)) { try { language = localStorage.getItem(LANG_KEY); } catch {} }
if (!['ko','en'].includes(language)) language = 'ko';
let controller = null, geojson = null, placeData = null, places = [], selected = null, lastState = null, lastWalkingState = null, lastSave = 0, noticeTimer;
let labels = true, promptEdited = false, loading = false, fallbackMode = false;
let rendererKind = 'webgl', switchingRenderer = false;
const t = key => words[language][key] || words.ko[key] || key;
const label = place => typeof place.name === 'string' ? place.name : place.name?.[language] || place.name?.ko || place.id;
const description = place => typeof place.description === 'string' ? place.description : place.description?.[language] || place.description?.ko || '';
const validPoint = point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite) && Math.abs(point[0]) <= 180 && Math.abs(point[1]) <= 90;
function inBounds(p) { const b = placeData?.bounds; return validPoint(p) && b && p[0]>=b.west && p[0]<=b.east && p[1]>=b.south && p[1]<=b.north; }
function safeURL(value) { try { const url = new URL(value); return url.protocol === 'https:' ? url.href : null; } catch { return null; } }
function announce(message) { const dialog=document.querySelector('dialog[open]'); let target=$('notice'); if(dialog){target=dialog.querySelector('.dialog-notice');if(!target){target=document.createElement('p');target.className='dialog-notice';target.setAttribute('role','status');dialog.append(target);}}target.textContent=message;target.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{target.hidden=true;},5500); }
function translate() {
  document.documentElement.lang = language;
  document.title = `${t('name')} | ETAVERSE`;
  for (const element of document.querySelectorAll('[data-i18n]')) {
    const text = t(element.dataset.i18n); element.replaceChildren();
    text.split('\n').forEach((line,i)=>{if(i) element.append(document.createElement('br'));element.append(document.createTextNode(line));});
  }
  for (const element of document.querySelectorAll('[data-i18n-label]')) element.setAttribute('aria-label',t(element.dataset.i18nLabel));
  for (const element of document.querySelectorAll('[data-i18n-placeholder]')) element.placeholder=t(element.dataset.i18nPlaceholder);
  $('language').textContent = language === 'ko' ? 'EN' : 'KO';
  $('language').setAttribute('aria-label',language === 'ko' ? 'Switch to English' : '한국어로 보기');
  document.querySelector('.brand').href=`https://yj-yu.github.io/univ-rpg/?lang=${language}`;
  $('world').setAttribute('aria-label',t('canvas')); $('scene').setAttribute('aria-label',t('canvas'));
  if (!promptEdited) $('prompt-text').value=t('prompt');
  controller?.setLanguage(language); renderPlaces(); if(selected) renderDetail(selected);
  if(lastState) updateState(lastState); updateSummary();
}
function icon(category) {
  const paths = {school:'M3 17V7l7-4 7 4v10H3m5 0v-5h4v5M6 8h0m8 0h0M6 11h0m8 0h0',residential:'M4 17V3h12v14M8 17v-4h4v4M7 6h0m6 0h0M7 9h0m6 0h0',library:'M3 4h6l1 2 1-2h6v12h-6l-1 1-1-1H3V4m7 2v11',pharmacy:'M7 3h6v4h4v6h-4v4H7v-4H3V7h4V3',park:'m10 2-6 7h3l-4 5h6v4h2v-4h6l-4-5h3l-6-7',sports:'M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16M3 10h14M10 2v16M4 4c7 3 7 9 0 12M16 4c-7 3-7 9 0 12'};
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 20 20');svg.setAttribute('aria-hidden','true');const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',paths[category]||paths.park);svg.append(p);return svg;
}
function renderPlaces() {
  const query=$('place-search').value.trim().toLocaleLowerCase();
  const filtered=places.filter(p=>[label(p),p.name?.ko,p.name?.en,p.address,t(p.category)].filter(Boolean).join(' ').toLocaleLowerCase().includes(query));
  $('place-list').replaceChildren();
  filtered.forEach(p=>{
    const li=document.createElement('li'),button=document.createElement('button'),symbol=document.createElement('span'),copy=document.createElement('span'),title=document.createElement('strong'),subtitle=document.createElement('small'),chevron=document.createElement('span');
    button.className='place-button';button.type='button';button.dataset.place=p.id;button.setAttribute('aria-current',String(selected?.id===p.id));symbol.className='place-symbol';symbol.append(icon(p.category));copy.className='place-button-copy';title.textContent=label(p);subtitle.textContent=validPoint(p.coordinates)?t(p.category):t('unverified');chevron.className='place-chevron';chevron.textContent='↗';chevron.setAttribute('aria-hidden','true');copy.append(title,subtitle);button.append(symbol,copy,chevron);button.addEventListener('click',()=>selectPlace(p.id));li.append(button);$('place-list').append(li);
  });
  $('place-count').textContent=String(filtered.length).padStart(2,'0');$('no-places').hidden=filtered.length!==0;
}
function renderDetail(p) {
  $('detail-category').textContent=t(p.category);$('detail-name').textContent=label(p);$('detail-description').textContent=description(p);$('detail-address').textContent=p.address||'';
  $('detail-note').textContent=validPoint(p.coordinates)?t('representative'):t('unverifiedNote');
  $('go-place').disabled=!controller||!validPoint(p.coordinates);$('go-place').hidden=fallbackMode;
  $('source-place').hidden=false;$('source-place').href='docs/PLACE-SOURCES.html';
}
function setPanel(open) { $('place-panel').classList.toggle('open',open);$('places-toggle').setAttribute('aria-expanded',String(open));if(open)$('place-search').focus({preventScroll:true}); }
function selectPlace(id) {
  selected=places.find(p=>p.id===id)||null;if(!selected)return;
  if(controller && validPoint(selected.coordinates)) controller.goTo(id);
  renderPlaces();renderDetail(selected);$('place-detail').hidden=false;setPanel(false);
  if(fallbackMode && validPoint(selected.coordinates)) updateMarker(selected.coordinates);
}
function updateState(state) {
  lastState=state;
  const walking=state.mode==='walk';document.body.classList.toggle('walking',walking);
  document.querySelector('.compass svg').style.transform=`rotate(${walking&&Number.isFinite(state.heading)?-state.heading:0}rad)`;
  $('overview').classList.toggle('active',!walking);$('walk').classList.toggle('active',walking);$('overview').setAttribute('aria-pressed',String(!walking));$('walk').setAttribute('aria-pressed',String(walking));$('walk-hint').hidden=!walking;$('walk-pad').hidden=!walking;
  $('position-mode').textContent=t(walking?'walking':'looking');
  const current=places.find(p=>p.id===state.placeId);$('position-name').textContent=current?label(current):t('name');
  if(validPoint(state.position)){$('coordinates').textContent=`${state.position[1].toFixed(5)}° N  ${state.position[0].toFixed(5)}° E`;updateMarker(state.position);}
  if(walking) lastWalkingState=state;
  if(walking && performance.now()-lastSave>2500){savePosition();lastSave=performance.now();}
}
function savePosition() {
  const state=lastWalkingState;
  if(!state || !inBounds(state.position) || !Number.isFinite(state.heading))return;
  try{localStorage.setItem(SAVE_KEY,JSON.stringify({version:1,position:state.position,heading:state.heading,placeId:state.placeId,updatedAt:new Date().toISOString()}));}catch{}
}
function readPosition() {
  try{const saved=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');return saved?.version===1 && inBounds(saved.position) && Number.isFinite(saved.heading) && Math.abs(saved.heading)<10000?saved:null;}catch{return null;}
}
function updateSummary(){if(!geojson)return;const buildings=geojson.features.filter(f=>f.properties?.kind==='building').length,roads=geojson.features.filter(f=>f.properties?.kind==='road').length;$('geometry-summary').textContent=language==='ko'?`OpenStreetMap, ${placeData.referenceDate} / 건물 지물 ${buildings.toLocaleString()}개, 도로 지물 ${roads.toLocaleString()}개`:`OpenStreetMap, ${placeData.referenceDate} / ${buildings.toLocaleString()} building features, ${roads.toLocaleString()} road features`;}
const svgNS='http://www.w3.org/2000/svg';
function svgElement(name,attrs={}){const el=document.createElementNS(svgNS,name);for(const[k,v]of Object.entries(attrs))el.setAttribute(k,String(v));return el;}
function mapPoint(p){const b=placeData.bounds;return [(p[0]-b.west)/(b.east-b.west)*160,(b.north-p[1])/(b.north-b.south)*140];}
function drawMap(target,full=false){
  const svg=target;svg.replaceChildren();svg.setAttribute('viewBox','0 0 160 140');
  const defs=svgElement('defs'),clip=svgElement('clipPath',{id:full?'full-map-clip':'mini-map-clip'});clip.append(svgElement('rect',{width:160,height:140}));defs.append(clip);svg.append(defs);
  const group=svgElement('g',{'clip-path':`url(#${clip.id})`});svg.append(group);
  const d=points=>points.filter(validPoint).map((p,i)=>{const [x,y]=mapPoint(p);return `${i?'L':'M'}${x.toFixed(2)},${y.toFixed(2)}`;}).join('');
  for(const f of geojson.features){const g=f.geometry,k=f.properties?.kind;if(!g)continue;
    if((k==='road'||k==='waterway') && (g.type==='LineString'||g.type==='MultiLineString')){for(const line of g.type==='LineString'?[g.coordinates]:g.coordinates)group.append(svgElement('path',{d:d(line),fill:'none',stroke:k==='waterway'?'#adc9c2':full?'#f7f7ed':'#b8c5ac','stroke-width':full?.32:.32}));}
    if((full&&k==='building')||['park','waterbody','terrain'].includes(k)){const polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];for(const poly of polys)group.append(svgElement('path',{d:poly.map(r=>d(r)+'Z').join(''),fill:k==='building'?'#c0cbbc':k==='waterbody'?'#bed5ce':'#b9cda6','fill-rule':'evenodd'}));}
  }
  if(full){for(const p of places.filter(p=>validPoint(p.coordinates))){const q=mapPoint(p.coordinates);const dot=svgElement('circle',{cx:q[0],cy:q[1],r:1.1,fill:'#2e6148'});const title=svgElement('title');title.textContent=label(p);dot.append(title);group.append(dot);}}
  const marker=svgElement('g',{'data-position-marker':'true'});marker.append(svgElement('circle',{r:3,fill:'#295b43',opacity:.17}),svgElement('circle',{r:1.25,fill:'#295b43',stroke:'#fff','stroke-width':.5}));group.append(marker);updateMarker(placeData.origin);
}
function updateMarker(position){if(!placeData||!validPoint(position))return;const p=mapPoint(position);document.querySelectorAll('[data-position-marker]').forEach(el=>el.setAttribute('transform',`translate(${p[0].toFixed(2)} ${p[1].toFixed(2)})`));}
function showFallback(error){
  console.warn('Walking renderer unavailable:',error?.message||String(error));fallbackMode=true;clearPad();controller?.dispose();controller=null;updateState({...lastState,mode:'overview',speed:0,position:lastState?.position||placeData.origin});$('scene').hidden=true;$('fallback').hidden=false;const svg=svgElement('svg',{'role':'img','aria-label':t('miniLabel')});$('fallback').replaceChildren(svg);drawMap(svg,true);$('load-panel').hidden=true;$('walk').disabled=true;$('toggle-labels').disabled=true;announce(t('rendererError'));if(selected)renderDetail(selected);
}
function freshCanvas(){const old=$('scene'),replacement=old.cloneNode(false);replacement.hidden=false;old.replaceWith(replacement);return replacement;}
async function makeRenderer(forceSoftware=false){
  const{createWorld}=await import('./scene.js');let starting=true;
  const candidate=createWorld({canvas:$('scene'),geojson,places,origin:placeData.origin,bounds:placeData.bounds,renderer:forceSoftware?'software':'auto',onState:updateState,onSelect:selectPlace,onError:error=>{if(!starting){if(rendererKind==='software')showFallback(error);else switchToSoftware(error);}}});
  starting=false;rendererKind=candidate.diagnostics?.renderer||'webgl';return candidate;
}
async function switchToSoftware(error){
  if(switchingRenderer)return;switchingRenderer=true;const previous=lastState;
  try{clearPad();controller?.dispose();controller=null;freshCanvas();controller=await makeRenderer(true);controller.setLanguage(language);controller.setLabels(labels);if(previous&&validPoint(previous.position))controller.restorePosition(previous.position,previous.heading);controller.setMode(previous?.mode||'overview');$('walk').disabled=false;}
  catch(failure){showFallback(failure);}
  finally{switchingRenderer=false;}
}
async function start(){
  if(loading)return;loading=true;fallbackMode=false;$('load-panel').hidden=false;$('retry').hidden=true;$('load-title').textContent=t('loading');$('load-description').textContent=t('loadingDescription');
  try{
    const [mapResponse,placeResponse]=await Promise.all([fetch('data/world.geojson'),fetch('data/places.json')]);if(!mapResponse.ok||!placeResponse.ok)throw new Error('Map HTTP response failed');
    [geojson,placeData]=await Promise.all([mapResponse.json(),placeResponse.json()]);
    if(geojson?.type!=='FeatureCollection'||!Array.isArray(geojson.features)||!Array.isArray(placeData?.places)||!validPoint(placeData.origin))throw new Error('Invalid map data');
    places=placeData.places.filter(p=>typeof p.id==='string'&&p.name);renderPlaces();drawMap($('mini-map'));updateSummary();
    try{
      controller?.dispose();controller=await makeRenderer(new URLSearchParams(location.search).get('renderer')==='software');controller.setLanguage(language);
      const saved=readPosition();if(saved && !controller.restorePosition(saved.position,saved.heading))announce(t('savedRecovery'));
      controller.setMode('walk');$('walk').disabled=false;$('scene').hidden=false;$('fallback').hidden=true;$('load-panel').hidden=true;updateState(controller.getState());
    }catch(error){showFallback(error);}
  }catch(error){console.warn('Neighborhood data unavailable:',error.message);$('load-title').textContent=t('loadError');$('load-description').textContent=t('loadErrorBody');$('retry').hidden=false;}
  finally{loading=false;}
}
$('language').addEventListener('click',()=>{language=language==='ko'?'en':'ko';try{localStorage.setItem(LANG_KEY,language);}catch{}const url=new URL(location.href);url.searchParams.set('lang',language);history.replaceState(null,'',url);translate();});
$('place-search').addEventListener('input',renderPlaces);
document.querySelector('.skip-link').addEventListener('click',event=>{event.preventDefault();setPanel(true);});
$('places-toggle').addEventListener('click',()=>setPanel(!$('place-panel').classList.contains('open')));$('places-close').addEventListener('click',()=>{setPanel(false);$('places-toggle').focus();});
$('detail-close').addEventListener('click',()=>{$('place-detail').hidden=true;document.querySelector(`[data-place="${selected?.id}"]`)?.focus({preventScroll:true});});
$('go-place').addEventListener('click',()=>{if(!controller||!selected)return;const result=controller.goTo(selected.id);if(result===false){announce(t('walkFailure'));return;}controller.setMode('walk');$('place-detail').hidden=true;$('scene').focus({preventScroll:true});});
$('overview').addEventListener('click',()=>controller?.setMode('overview'));
$('walk').addEventListener('click',()=>{controller?.setMode('walk');$('place-detail').hidden=true;setPanel(false);$('scene').focus({preventScroll:true});});
$('reset-view').addEventListener('click',()=>{controller?.reset();controller?.setMode('overview');selected=null;renderPlaces();$('place-detail').hidden=true;});
$('toggle-labels').addEventListener('click',()=>{labels=!labels;controller?.setLabels(labels);$('toggle-labels').setAttribute('aria-pressed',String(labels));});
for(const [button,dialog]of[['open-help','help-dialog'],['open-about','about-dialog'],['open-data','about-dialog'],['open-contribute','contribute-dialog']])$(button).addEventListener('click',()=>{clearPad();$(dialog).showModal();});
for(const button of document.querySelectorAll('[data-close]'))button.addEventListener('click',()=>button.closest('dialog').close());
for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();});
$('prompt-text').addEventListener('input',()=>{promptEdited=true;});
$('copy-prompt').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('prompt-text').value);announce(t('copied'));}catch{$('prompt-text').focus();$('prompt-text').select();announce(t('copyFailed'));}});
$('retry').addEventListener('click',start);
$('jump').addEventListener('click',()=>controller?.jump());
const padPointers=new Map();
function updatePad(){const keys=new Set(padPointers.values());controller?.setInput({forward:Number(keys.has('forward'))-Number(keys.has('back')),strafe:Number(keys.has('right'))-Number(keys.has('left'))});for(const b of document.querySelectorAll('[data-move]'))b.classList.toggle('pressed',keys.has(b.dataset.move));}
function clearPad(){padPointers.clear();updatePad();}
for(const button of document.querySelectorAll('[data-move]')){
  button.addEventListener('pointerdown',event=>{event.preventDefault();button.setPointerCapture(event.pointerId);padPointers.set(event.pointerId,button.dataset.move);updatePad();});
  for(const type of['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,event=>{padPointers.delete(event.pointerId);updatePad();});
  button.addEventListener('keydown',event=>{if(event.isComposing||![' ','Enter'].includes(event.key))return;event.preventDefault();padPointers.set('keyboard',button.dataset.move);updatePad();});
  button.addEventListener('keyup',()=>{padPointers.delete('keyboard');updatePad();});button.addEventListener('blur',()=>{padPointers.delete('keyboard');updatePad();});
}
window.addEventListener('blur',clearPad);document.addEventListener('visibilitychange',()=>{if(document.hidden){clearPad();savePosition();}});window.addEventListener('pagehide',savePosition);
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!event.isComposing&&!document.querySelector('dialog[open]')){setPanel(false);$('place-detail').hidden=true;clearPad();}});
window.addEventListener('resize',()=>controller?.resize());
translate();start();
