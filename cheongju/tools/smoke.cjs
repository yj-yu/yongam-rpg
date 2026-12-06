// 걷기와 운전이 실제로 움직이는지 보는 짧은 확인. 사용: dist를 서빙한 뒤 node tools/smoke.cjs <포트>
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 800, height: 500 } })).newPage();
  await p.goto('http://localhost:' + (process.argv[2] || 5301) + '/'); await p.waitForSelector('#start', { state: 'visible', timeout: 180000 }); await p.click('#start');
  const r = await p.evaluate(() => { const g = __game, s = g.st; const a = [s.pos.x, s.pos.z]; g.keys.add('KeyW'); g.tick(120); g.keys.delete('KeyW'); const b1 = [s.pos.x, s.pos.z];
    // 차
    g.setMode('drive'); const c0 = [s.car.pos.x, s.car.pos.z]; g.keys.add('KeyW'); g.tick(240); g.keys.delete('KeyW'); const c1 = [s.car.pos.x, s.car.pos.z];
    return { walk: Math.hypot(b1[0] - a[0], b1[1] - a[1]), drive: Math.hypot(c1[0] - c0[0], c1[1] - c0[1]), mode: s.mode }; });
  console.log(JSON.stringify(r));
  await b.close();
})();
