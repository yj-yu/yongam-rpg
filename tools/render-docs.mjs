import {readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function inline(value){
  return escape(value).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/!\[([^\]]*)\]\(([^)]+)\)/g,(_,alt,url)=>/^[.\/\w-]+\.(?:jpg|jpeg|png|webp)$/.test(url)?`<img src="${url}" alt="${alt}" loading="lazy">`:alt).replace(/\[([^\]]+)\]\(([^)]+)\)/g,(_,name,url)=>{
    if(!/^(https?:\/\/|[./\w#-])/.test(url)||/^(?:javascript|data):/i.test(url))return name;
    const target=url.replace(/\.md(?=#|$)/,'.html');return `<a href="${target}"${/^https?:/.test(target)?' target="_blank" rel="noopener noreferrer"':''}>${name}</a>`;
  });
}
function markdown(text){
  const lines=text.replace(/\r/g,'').split('\n'),out=[];let i=0;
  const cells=line=>line.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim());
  while(i<lines.length){const line=lines[i];if(!line.trim()){i++;continue;}
    if(/^```/.test(line)){const code=[];i++;while(i<lines.length&&!/^```/.test(lines[i]))code.push(lines[i++]);out.push(`<pre><code>${escape(code.join('\n'))}</code></pre>`);i++;continue;}
    const heading=line.match(/^(#{1,6})\s+(.+)$/);if(heading){out.push(`<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`);i++;continue;}
    if(/^\s*---\s*$/.test(line)){out.push('<hr>');i++;continue;}
    if(line.startsWith('|')&&/^\|[\s:|\-]+\|$/.test(lines[i+1]||'')){const head=cells(line);i+=2;const rows=[];while(i<lines.length&&lines[i].startsWith('|'))rows.push(cells(lines[i++]));out.push(`<div class="table-scroll"><table><thead><tr>${head.map(c=>`<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(c=>`<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);continue;}
    if(/^(?:- |\d+\. )/.test(line)){const ordered=/^\d/.test(line),tag=ordered?'ol':'ul',items=[];while(i<lines.length&&/^(?:- |\d+\. )/.test(lines[i]))items.push(lines[i++].replace(/^(?:- |\d+\. )/,''));out.push(`<${tag}>${items.map(x=>`<li>${inline(x)}</li>`).join('')}</${tag}>`);continue;}
    const paragraph=[];while(i<lines.length&&lines[i].trim()&&!/^(#{1,6} |```|\||- |\d+\. |---\s*$)/.test(lines[i]))paragraph.push(lines[i++]);if(!paragraph.length){paragraph.push(lines[i++]);}out.push(`<p>${inline(paragraph.join(' '))}</p>`);
  }
  return out.join('\n');
}
export async function renderDocs(root,out){
  const pages=['README.md','CONTRIBUTING.md','HANDOFF.md','vendor/README.md',...(await readdir(resolve(root,'docs'))).filter(name=>name.endsWith('.md')).map(name=>'docs/'+name)];
  for(const name of pages){const prefix=name.includes('/')?'../':'';const text=await readFile(resolve(root,name),'utf8'),title=text.match(/^# (.+)$/m)?.[1]||name;await writeFile(resolve(out,name.replace('.md','.html')),`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#faf9f4"><title>${escape(title)} | Yongam</title><link rel="icon" href="${prefix}icon.svg"><style>body{margin:0;background:#faf9f4;color:#2b4335;font:16px/1.95 system-ui,sans-serif;word-break:keep-all;overflow-wrap:anywhere}header{border-bottom:1px solid #dfe5d8;padding:22px max(24px,calc((100vw - 840px)/2));font-size:12px;display:flex;justify-content:space-between;gap:24px}a{color:#315b40;text-underline-offset:4px}header a{text-decoration:none}main{max-width:840px;margin:auto;padding:50px 24px 100px}main img{display:block;max-width:100%;height:auto;border-radius:10px;margin:24px 0}h1{font-size:36px;line-height:1.5;letter-spacing:-.05em;font-weight:600;margin:0 0 28px}h2{font-size:23px;line-height:1.6;letter-spacing:-.035em;font-weight:600;margin:48px 0 20px}h3{font-size:18px;margin-top:32px}p,li{color:#56694f}li{margin:8px 0}pre{background:#eaf0e2;border:1px solid #d6e0cf;border-radius:8px;padding:24px;white-space:pre-wrap;word-break:break-word;font-size:13px;line-height:1.9}code{font-family:ui-monospace,monospace;font-size:.88em;background:#eaf0e2;padding:2px 4px;border-radius:3px}pre code{padding:0;background:none}.table-scroll{overflow:auto}table{width:100%;border-collapse:collapse;font-size:13px}th,td{text-align:left;vertical-align:top;border-bottom:1px solid #dbe3d4;padding:13px 12px}th{background:#edf1e7}hr{border:0;border-top:1px solid #dbe3d4;margin:48px 0}a:focus-visible{outline:2px solid #aa653b;outline-offset:5px}footer{border-top:1px solid #dbe3d4;margin-top:48px;padding-top:20px;font-size:12px;color:#7b8a71}@media(max-width:600px){main{padding-top:32px}h1{font-size:29px}h2{font-size:21px}body{font-size:16px}pre{padding:18px}}</style></head><body><header><a href="${prefix}index.html">용암동으로 돌아가기 / Back to Yongam</a><a href="https://github.com/yj-yu/yongam-rpg">ETAVERSE / YONGAM</a></header><main>${markdown(text)}<footer>© OpenStreetMap contributors. Source code: MIT. Geographic data: ODbL.</footer></main></body></html>`);}
}
