// 같은 자리, 같은 방위로 게임 화면을 찍어 거리뷰(눈으로만 참고)와 비교한다. 사용: node tools/streetshot.cjs <포트> <출력폴더>
const { chromium } = require('playwright');
const SPOTS = [
  ['yongam', 36.6143, 127.5087, 309],
  ['seongan', 36.6352, 127.4895, 175],
  ['cbnu', 36.6290, 127.4567, 306],
  ['rural', 36.6040, 127.4060, 281],
];
(async () => {
  const [port = 5301, out = '/tmp/cq'] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 640 } })).newPage();
  p.on('pageerror', e => console.log('PE', e.message));
  await p.goto(`http://localhost:${port}/`); await p.waitForSelector('#start', { state: 'visible', timeout: 180000 }); await p.click('#start');
  for (const [name, lat, lon, h] of SPOTS) {
    console.log(name, await p.evaluate(a => __game.shot(...a), [lat, lon, h, 2.2, 0, 80]));
    await p.waitForTimeout(12000);
    await p.screenshot({ path: `${out}/sv-${name}.jpg`, quality: 70 });
  }
  await b.close();
})();
