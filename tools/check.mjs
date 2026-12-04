import {readFile,readdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
for(const file of ['app.js','scene.js','scene-map.js','software-renderer.js','geo.js','tools/build.mjs','tools/render-docs.mjs','tools/export-inventory.mjs']){const result=spawnSync(process.execPath,['--check',resolve(root,file)],{encoding:'utf8'});assert.equal(result.status,0,result.stderr);}
const data=JSON.parse(await readFile(resolve(root,'data/places.json'),'utf8'));
const map=JSON.parse(await readFile(resolve(root,'data/world.geojson'),'utf8'));
assert.equal(map.type,'FeatureCollection');assert(map.features.length>0);assert(map.license.includes('odbl'));
const ids=new Set();let mapped=0;
for(const p of data.places){assert(!ids.has(p.id),`Duplicate place ${p.id}`);ids.add(p.id);assert(p.name.ko&&p.name.en&&p.description.ko&&p.description.en);assert(p.sourceUrls.length&&p.sourceUrls.every(s=>new URL(s).protocol==='https:'));
 if(p.coordinates===null){assert.equal(p.positionEvidence,'unverified');continue;}
 const [x,y]=p.coordinates;assert(Number.isFinite(x)&&Number.isFinite(y));assert(x>=data.bounds.west&&x<=data.bounds.east&&y>=data.bounds.south&&y<=data.bounds.north,`Out of bounds ${p.id}`);assert.notEqual(p.positionEvidence,'unverified');mapped++;
}
assert.equal(data.places.find(p=>p.id==='keunsarang-pharmacy').coordinates,null,'Unverified pharmacy must not be assigned an invented marker');
const html=await readFile(resolve(root,'index.html'),'utf8');
for(const match of html.matchAll(/(?:src|href)="([^"#?:]+(?:\/[^"#?]*)?)"/g)){let target=match[1];if(/^(https?:|data:)/.test(target))continue;if(target.startsWith('docs/')&&target.endsWith('.html'))target=target.replace('.html','.md');await readFile(resolve(root,target));}
for(const file of ['index.html','style.css','app.js','README.md','CONTRIBUTING.md']){const text=await readFile(resolve(root,file),'utf8');assert(!text.includes('\u00b7'),`Unexpected middle dot in ${file}`);}
const vendor=await readFile(resolve(root,'vendor/THREE-LICENSE.txt'),'utf8');assert(vendor.includes('Permission is hereby granted'));
console.log(`Checked 8 scripts, local page assets, ${data.places.length} places (${mapped} mapped), source license and vendor notice.`);
