// 학교 RPG 폴더를 서빙하고 POST /save?name= 을 OUT에 저장. /__x/ 는 three r160 예제 모듈을 전역 THREE에 붙여 준다
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]), PORT = +process.argv[4];
// three r160 예제 폴더(학교 RPG와 같은 판): npm i three@0.160 --prefix /tmp/three160
const J = process.env.THREE_JSM || '/tmp/three160/node_modules/three/examples/jsm';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
fs.mkdirSync(OUT, { recursive: true });
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (req.method === 'POST' && u.pathname === '/save') { const name = path.basename(u.searchParams.get('name')); const ch = []; req.on('data', c => ch.push(c)); req.on('end', () => { fs.writeFileSync(path.join(OUT, name), Buffer.concat(ch)); res.end('ok'); console.log('saved', name); }); return; }
  if (u.pathname.startsWith('/__x/')) { const src = fs.readFileSync(path.join(J, u.pathname.slice(5)), 'utf8').replace(/from 'three'/g, "from '/__three.js'"); res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(src); }
  if (u.pathname === '/__three.js') { const names = new Set(); for (const f of ['exporters/GLTFExporter.js', 'utils/TextureUtils.js']) { const m = fs.readFileSync(path.join(J, f), 'utf8').match(/import\s*{([^}]*)}\s*from 'three'/); if (m) m[1].split(',').map(x => x.trim()).filter(Boolean).forEach(n => names.add(n)); }
    res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end('const T = window.THREE;\n' + [...names].map(n => `export const ${n} = T.${n};`).join('\n')); }
  const f = path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': T[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log('on', PORT));
