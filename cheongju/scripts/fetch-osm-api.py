# 청주 OSM 받기: Overpass가 막힐 때 쓰는 길. OSM API 0.6 /map을 0.02° 조각으로 받아
# Overpass "out geom" 모양으로 합친다 → raw/osm.json (build-data.mjs가 그대로 읽음)
import json, os, sys, time, urllib.request, xml.etree.ElementTree as ET
S, W, N, E = 36.56, 127.35, 36.70, 127.54  # scripts/site.mjs BBOX와 같게
STEP = 0.02
os.makedirs('raw/osm-api', exist_ok=True)
def get(b, path):
    if os.path.exists(path): return
    url = 'https://api.openstreetmap.org/api/0.6/map?bbox=%.4f,%.4f,%.4f,%.4f' % b
    for t in range(6):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'campus-world-builder/1.0'})
            data = urllib.request.urlopen(req, timeout=180).read()
            open(path, 'wb').write(data); print(path, len(data) // 1000, 'kB', flush=True); return
        except urllib.error.HTTPError as e:
            if e.code == 400:  # 점이 너무 많다 → 넷으로 나눈다
                w, s, e2, n = b; mx, my = (w + e2) / 2, (s + n) / 2
                for k, q in enumerate([(w, s, mx, my), (mx, s, e2, my), (w, my, mx, n), (mx, my, e2, n)]): get(q, path.replace('.osm', '_%d.osm' % k))
                open(path, 'w').write('<osm/>'); return
            print(path, e.code, flush=True); time.sleep(10 * (t + 1))
        except Exception as ex:
            print(path, ex, flush=True); time.sleep(10 * (t + 1))
    sys.exit('fail ' + path)
y = S; i = 0
while y < N - 1e-9:
    x = W; j = 0
    while x < E - 1e-9:
        get((x, y, min(x + STEP, E), min(y + STEP, N)), 'raw/osm-api/%02d_%02d.osm' % (i, j)); time.sleep(0.5)
        x += STEP; j += 1
    y += STEP; i += 1
nodes, ways, rels = {}, {}, {}
for f in sorted(os.listdir('raw/osm-api')):
    root = ET.parse('raw/osm-api/' + f).getroot()
    for el in root:
        tags = {t.get('k'): t.get('v') for t in el.findall('tag')}
        if el.tag == 'node':
            nodes[el.get('id')] = (float(el.get('lat')), float(el.get('lon')), tags)
        elif el.tag == 'way':
            ways[el.get('id')] = ([nd.get('ref') for nd in el.findall('nd')], tags)
        elif el.tag == 'relation':
            r = rels.setdefault(el.get('id'), {'tags': tags, 'members': {}})
            for k, m in enumerate(el.findall('member')): r['members'][k] = (m.get('type'), m.get('ref'), m.get('role'))
def geom(refs):
    g = [nodes.get(r) for r in refs]
    return None if any(p is None for p in g) else [{'lat': p[0], 'lon': p[1]} for p in g]
els = []
for nid, (lat, lon, tags) in nodes.items():
    if tags.get('name') and (tags.get('place') or tags.get('railway') == 'station' or tags.get('natural') == 'peak'):
        els.append({'type': 'node', 'id': int(nid), 'lat': lat, 'lon': lon, 'tags': tags})
miss = 0
for wid, (refs, tags) in ways.items():
    if not tags: continue
    g = geom(refs)
    if g is None: miss += 1; continue
    els.append({'type': 'way', 'id': int(wid), 'tags': tags, 'geometry': g})
for rid, r in rels.items():
    mem = []
    for k in sorted(r['members']):
        t, ref, role = r['members'][k]
        if t == 'way' and ref in ways:
            g = geom(ways[ref][0])
            if g: mem.append({'type': 'way', 'ref': int(ref), 'role': role, 'geometry': g})
    if mem: els.append({'type': 'relation', 'id': int(rid), 'tags': r['tags'], 'members': mem})
json.dump({'elements': els, 'source': 'OSM API 0.6 /map, %s' % time.strftime('%Y-%m-%d')}, open('raw/osm.json', 'w'))
print('elements', len(els), 'ways missing nodes', miss, 'buildings', sum(1 for e in els if e['type'] == 'way' and 'building' in e['tags']), 'highways', sum(1 for e in els if e['type'] == 'way' and 'highway' in e['tags']))
