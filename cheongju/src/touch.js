// 휴대폰 조작: 왼쪽 막대(이동), 오른쪽 끌기(둘러보기), 버튼(점프, 달리기, 차, 날기, 지도)
// 키보드와 같은 keys 집합을 채워서 걷기, 운전, 비행 코드를 그대로 쓴다
import { L } from './i18n.js';
const q = new URLSearchParams(location.search).get('gfx');
const coarse = matchMedia('(pointer: coarse)').matches;
export const LOW = q === 'low' || (q !== 'high' && coarse);

export function setupTouch({ keys, st, onKey }) {
  if (!coarse && new URLSearchParams(location.search).get('touch') !== '1') return;
  document.body.classList.add('touch');
  const ui = document.createElement('div'); ui.id = 'touchui';
  ui.innerHTML = `<div id="stick"><i></i></div>
    <div id="tbtns">
      <button data-k="Space" data-hold="1">${L('점프', 'Jump')}</button>
      <button data-k="ShiftLeft" data-toggle="1">${L('달리기', 'Run')}</button>
      <button data-k="KeyC" data-hold="1" class="fly">${L('아래', 'Down')}</button>
      <button data-k="KeyF">${L('차', 'Car')}</button>
      <button data-k="KeyG">${L('날기', 'Fly')}</button>
      <button data-k="KeyM">${L('지도', 'Map')}</button>
    </div>`;
  document.body.appendChild(ui);
  const stick = ui.querySelector('#stick'), knob = stick.firstElementChild;
  let sid = null, sx = 0, sy = 0;
  const setDir = (dx, dy) => {
    const r = 46, m = Math.hypot(dx, dy), k = m > r ? r / m : 1;
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    const th = 14;
    keys[dy < -th ? 'add' : 'delete']('KeyW'); keys[dy > th ? 'add' : 'delete']('KeyS');
    keys[dx < -th ? 'add' : 'delete']('KeyA'); keys[dx > th ? 'add' : 'delete']('KeyD');
  };
  stick.addEventListener('touchstart', e => { const t = e.changedTouches[0]; sid = t.identifier; const r = stick.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2; setDir(t.clientX - sx, t.clientY - sy); e.preventDefault(); }, { passive: false });
  stick.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === sid) setDir(t.clientX - sx, t.clientY - sy); e.preventDefault(); }, { passive: false });
  const end = e => { for (const t of e.changedTouches) if (t.identifier === sid) { sid = null; setDir(0, 0); } };
  stick.addEventListener('touchend', end); stick.addEventListener('touchcancel', end);
  for (const b of ui.querySelectorAll('button')) {
    const k = b.dataset.k;
    b.addEventListener('touchstart', e => {
      e.preventDefault();
      if (b.dataset.hold) keys.add(k);
      else if (b.dataset.toggle) { keys.has(k) ? keys.delete(k) : keys.add(k); b.classList.toggle('on', keys.has(k)); }
      else onKey(k);
    }, { passive: false });
    b.addEventListener('touchend', e => { e.preventDefault(); if (b.dataset.hold) keys.delete(k); }, { passive: false });
    b.addEventListener('touchcancel', () => { if (b.dataset.hold) keys.delete(k); });
  }
  // 화면 끌기: 둘러보기 (막대와 버튼 밖)
  const look = new Map();
  const cv = document.getElementById('c');
  cv.addEventListener('touchstart', e => { for (const t of e.changedTouches) look.set(t.identifier, [t.clientX, t.clientY]); }, { passive: true });
  cv.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) { const p = look.get(t.identifier); if (!p) continue;
      st.camYaw -= (t.clientX - p[0]) * 0.006; st.camPitch = Math.min(1.45, Math.max(-0.6, st.camPitch + (t.clientY - p[1]) * 0.005));
      st.lastMouse = performance.now(); look.set(t.identifier, [t.clientX, t.clientY]); }
    e.preventDefault();
  }, { passive: false });
  const lend = e => { for (const t of e.changedTouches) look.delete(t.identifier); };
  cv.addEventListener('touchend', lend); cv.addEventListener('touchcancel', lend);
}
