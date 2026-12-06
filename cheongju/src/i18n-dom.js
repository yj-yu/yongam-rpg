// 화면에 박힌 글을 영어로 바꾼다 (?lang=en)
import { LANG } from './i18n.js';
const $ = id => document.getElementById(id);
const lang = $('lang');
if (LANG === 'en') {
  document.title = 'Cheongju Open World: the city of Cheongju in 3D';
  $('title').textContent = $('ltitle').textContent = 'Cheongju Open World';
  $('lsub').textContent = 'A virtual space built from real maps, elevation and building footprints of urban Cheongju. Walk, drive or fly.';
  $('lmsg').textContent = 'Loading the Cheongju map…';
  $('start').textContent = '▶ Start';
  $('legacy').innerHTML = 'Earlier Yongam-dong versions: <a href="yongam/">detailed Yongam world</a>, <a href="legacy/">first version</a>';
  $('bighint').textContent = 'Tap anywhere to move there. M or Esc to close';
  $('jumpbtn').textContent = 'Go to';
  $('keys').innerHTML = '<div><b>Click</b>look with mouse, <b>Esc</b>release</div><div><b>WASD</b>move <b>Shift</b>run <b>Space</b>jump, up</div><div><b>F</b>car in/out <b>G</b>fly <b>M</b>big map (click to move)</div><div><b>C</b>down (flying) <b>Wheel</b>camera <b>K</b>outfit <b>H</b>hide help</div>';
  $('credit').innerHTML = 'Map © OpenStreetMap contributors (ODbL), elevation AWS Terrain Tiles<br />Extra footprints © Overture Maps Foundation (ODbL), unofficial fan project';
  lang.textContent = '한국어'; lang.href = '?lang=ko';
}
$('jumpbtn').onclick = () => $('jump').classList.toggle('open');
