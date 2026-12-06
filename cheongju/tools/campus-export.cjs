// 학교 RPG 장면에서 캠퍼스 경계 안의 고정된 것(건물, 땅, 길, 나무, 랜드마크)만 GLB로 내보낸다
const { chromium } = require('playwright');
(async () => {
  const [port, name] = [process.argv[2], process.argv[3]];
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage();
  p.on('pageerror', e => console.log('PE', e.message)); p.on('console', m => { if (/export|keep/.test(m.text())) console.log(m.text()); });
  await p.goto(`http://localhost:${port}/index.html?lang=ko&weather=off&season=summer`);
  await p.waitForFunction(() => window.KRPG && KRPG.scene && KRPG.D && KRPG.scene.getObjectByName('street-props'), null, { timeout: 180000 });
  await p.waitForTimeout(20000);
  const r = await p.evaluate(async (name) => {
    const { GLTFExporter } = await import('/__x/exporters/GLTFExporter.js');
    const T = THREE, sc = KRPG.scene, D = KRPG.D;
    const rings = D.campus.map(r => r.map(([x, z]) => [x, z]));
    const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
    const segd = (x, z, P) => { let d = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[j], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; let t = L ? ((x - ax) * dx + (z - az) * dz) / L : 0; t = Math.max(0, Math.min(1, t)); d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz)); } return d; };
    const inside = (x, z, m = 0) => rings.some(P => pip(x, z, P) || (m > 0 && segd(x, z, P) < m));
    const KEEP = ['ground', 'buildings-walls', 'buildings-roofs', 'nature-trunks', 'nature-leaves-far', 'nature-conifers', 'nature-shrubs', 'nature-flowers', 'nature-rocks', 'nature-water', 'nature-reeds', 'street-lamp-poles', 'street-lamp-heads', 'street-lamp-flags', 'campus-landmarks', 'campus-landmark-plates', 'street-labels', 'street-asphalt', 'street-sidewalk', 'street-markings', 'street-props', 'street-props-small', 'school-mascot'];
    sc.updateMatrixWorld(true);
    const out = new T.Scene(); let tris = 0, inst = 0; const stat = {};
    const tmp = new T.Matrix4(), pos = new T.Vector3(), v = new T.Vector3();
    const doMesh = (o0, tag) => { let o = o0;
      let mat = o.material;
      if (o.isInstancedMesh) {
        const keep = [], cs = [0, 0, 0]; const col = new T.Color();
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, tmp); tmp.premultiply(o.matrixWorld); pos.setFromMatrixPosition(tmp); if (inside(pos.x, pos.z, 4)) { keep.push(tmp.clone()); if (o.instanceColor) { o.getColorAt(i, col); cs[0] += col.r; cs[1] += col.g; cs[2] += col.b; } } }
        if (!keep.length) return;
        // 나무마다 다른 색(instanceColor)은 GLB에 안 실리니 평균 색을 재질에 굽는다
        if (o.instanceColor && !Array.isArray(mat)) { const m2 = mat.clone(); m2.color = mat.color.clone().multiply(new T.Color(cs[0] / keep.length, cs[1] / keep.length, cs[2] / keep.length)); o = Object.assign(Object.create(o), { material: m2 }); }
        const geo = o.geometry.clone(); for (const k of Object.keys(geo.attributes)) if (geo.attributes[k].isInterleavedBufferAttribute) geo.setAttribute(k, geo.attributes[k].clone());
        const m = new T.InstancedMesh(geo, o.material, keep.length); keep.forEach((M, i) => m.setMatrixAt(i, M));
        if (o.instanceColor) { /* 색은 첫 색으로 */ }
        m.name = tag; out.add(m); inst += keep.length; stat[tag] = (stat[tag] || 0) + keep.length; return;
      }
      let g = o.geometry; if (!g.attributes.position) return;
      g = g.index ? g.toNonIndexed() : g.clone();
      for (const k of Object.keys(g.attributes)) if (g.attributes[k].isInterleavedBufferAttribute) g.setAttribute(k, g.attributes[k].clone());
      g.applyMatrix4(o.matrixWorld);
      const P = g.attributes.position, n = P.count / 3, keepT = [];
      const margin = tag === 'ground' ? 0 : 6;
      for (let t = 0; t < n; t++) { const cx = (P.getX(t * 3) + P.getX(t * 3 + 1) + P.getX(t * 3 + 2)) / 3, cz = (P.getZ(t * 3) + P.getZ(t * 3 + 1) + P.getZ(t * 3 + 2)) / 3; if (inside(cx, cz, margin)) keepT.push(t); }
      if (!keepT.length) return;
      const ng = new T.BufferGeometry();
      for (const k of Object.keys(g.attributes)) { const a = g.attributes[k], s = a.itemSize, arr = new Float32Array(keepT.length * 3 * s); let q = 0; for (const t of keepT) for (let c = 0; c < 3; c++) for (let e = 0; e < s; e++) arr[q++] = a.getComponent(t * 3 + c, e); ng.setAttribute(k, new T.BufferAttribute(arr, s)); }
      if (Array.isArray(mat)) { // 그룹이 있으면 첫 재질만
        const m = new T.Mesh(ng, mat[0]); m.name = tag; out.add(m);
      } else { const m = new T.Mesh(ng, mat); m.name = tag; out.add(m); }
      tris += keepT.length; stat[tag] = (stat[tag] || 0) + keepT.length;
    };
    for (const c of sc.children) if (KEEP.includes(c.name)) c.traverse(o => { if (o.isMesh && o.visible !== false) doMesh(o, c.name); });
    // 재질 손질: 내보낼 수 없는 셰이더 고리는 그대로 두고, 버텍스 색이 없으면 끈다
    out.traverse(o => { if (o.isMesh && o.material && !Array.isArray(o.material) && o.material.vertexColors && !o.geometry.attributes.color) { o.material = o.material.clone(); o.material.vertexColors = false; } });
    const ex = new GLTFExporter();
    const glb = await ex.parseAsync(out, { binary: true, maxTextureSize: 1024 });
    await fetch('/save?name=' + name + '.glb', { method: 'POST', body: glb });
    // 땅 높이 (해발): 캠퍼스 경계를 감싸는 5 m 격자
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const R of rings) for (const [x, z] of R) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    x0 = Math.floor(x0 / 5) * 5 - 100; z0 = Math.floor(z0 / 5) * 5 - 100; x1 = Math.ceil(x1 / 5) * 5 + 100; z1 = Math.ceil(z1 / 5) * 5 + 100;
    const nx = (x1 - x0) / 5 + 1, nz = (z1 - z0) / 5 + 1, H = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) H[j * nx + i] = KRPG.groundY(x0 + i * 5, z0 + j * 5) + KRPG.BASE;
    await fetch('/save?name=' + name + '-height.bin', { method: 'POST', body: H.buffer });
    await fetch('/save?name=' + name + '-meta.json', { method: 'POST', body: JSON.stringify({ origin: D.origin, base: KRPG.BASE, campus: D.campus, grid: { x0, z0, nx, nz, cell: 5 }, b: D.b.map(b => ({ n: b.n, h: b.h, p: b.p })), site: D.site, site_en: D.site_en }) });
    return { tris, inst, stat, bytes: glb.byteLength };
  }, name);
  console.log(JSON.stringify(r));
  await b.close();
})();
