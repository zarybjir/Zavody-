// ---------- Start hry ----------
// Zatím kostra: ověřuje, že na zařízení běží WebGL, pevný krok simulace, ovladače a dotyk.
// Obrazovka „test zařízení“ později zůstane v Nastavení.
import * as THREE from 'three';
import { Settings } from './core/settings.js';
import { FixedLoop, STEP } from './core/loop.js';
import { lerp } from './core/util.js';

const msg = document.getElementById('msg'), diag = document.getElementById('diag'), canvas = document.getElementById('gl');
const IS_MOBILE = matchMedia('(pointer: coarse)').matches;

Settings.load();   // před 3D enginem: kvalita grafiky platí hned od prvního snímku
const quality = Settings.data.gfx === 'auto' ? (IS_MOBILE ? 'low' : 'high') : Settings.data.gfx;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'low', powerPreference: 'high-performance' });
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); msg.style.display = ''; msg.textContent = 'Grafický kontext byl ztracen. Hra se po jeho obnovení načte znovu.'; });
canvas.addEventListener('webglcontextrestored', () => location.reload());

// ---------- zkušební scéna: dortík na talíři ----------
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf7c9d8);
const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100); cam.position.set(0, 2.2, 5); cam.lookAt(0, 0.6, 0);
scene.add(new THREE.HemisphereLight(0xffffff, 0xd9a0b8, 1.4));
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(3, 5, 2); scene.add(sun);
const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
const cake = new THREE.Group(); scene.add(cake);
const part = (geo, color, y) => { const m = new THREE.Mesh(geo, mat(color)); m.position.y = y; cake.add(m); return m; };
part(new THREE.CylinderGeometry(1.5, 1.5, 0.08, 40), 0xffffff, 0.04);
part(new THREE.CylinderGeometry(1, 1, 0.8, 40), 0x8a5a3c, 0.5);
part(new THREE.CylinderGeometry(1.03, 1.03, 0.14, 40), 0xfff3e0, 0.95);
part(new THREE.SphereGeometry(0.16, 20, 14), 0xd81e4a, 1.16).position.x = 0.55;

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, quality === 'low' ? 1 : 2) * Settings.data.scale;
  renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- test zařízení ----------
let version = '?', lastIn = '–', touches = 0, fps = 0, frames = 0, fpsT = 0;
fetch('version.json').then((r) => r.json()).then((v) => { version = v.version + ' (sestavení ' + v.build + ')'; }).catch(() => {});
addEventListener('keydown', (e) => { lastIn = 'klávesa ' + e.code; });
for (const ev of ['touchstart', 'touchend', 'touchcancel']) addEventListener(ev, (e) => { touches = e.touches.length; if (touches) lastIn = 'dotyk'; }, { passive: true });
const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
const gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'neznámá';

function pads() {
  const out = [];
  for (const p of (navigator.getGamepads ? navigator.getGamepads() : [])) {
    if (!p) continue;
    const on = p.buttons.map((b, i) => (b.pressed ? i : -1)).filter((i) => i >= 0);
    if (on.length) lastIn = 'ovladač ' + p.index + ', tlačítko ' + on.join('+');
    out.push(`  ${p.index}: ${p.id.slice(0, 48)} [${p.mapping || 'nestandardní'}] osy ${p.axes.map((a) => a.toFixed(1)).join(' ')}`);
  }
  return out;
}

// ---------- hlavní smyčka ----------
const loop = new FixedLoop(); let ang = 0, angPrev = 0, last = performance.now(), steps = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = (now - last) / 1000; last = now;
  const n = loop.advance(dt);
  for (let i = 0; i < n; i++) { angPrev = ang; ang += STEP * 0.8; steps++; }
  cake.rotation.y = lerp(angPrev, ang, loop.alpha);
  renderer.render(scene, cam);
  frames++; fpsT += dt;
  if (fpsT >= 0.5) {
    fps = Math.round(frames / fpsT); frames = 0; fpsT = 0;
    const p = pads();
    diag.textContent = [
      'Sladké závody ' + version + ' – test zařízení',
      `grafika: ${quality}, ${renderer.domElement.width}×${renderer.domElement.height}, ${fps} sn./s`,
      'karta: ' + gpu,
      'simulace: ' + Math.round(1 / STEP) + ' kroků/s, celkem ' + steps,
      'dotykový displej: ' + (IS_MOBILE ? 'ano' : 'ne') + ', dotyků: ' + touches,
      'ovladače: ' + (p.length ? '\n' + p.join('\n') : 'žádný (stiskni tlačítko na ovladači)'),
      'poslední vstup: ' + lastIn,
    ].join('\n');
  }
}
msg.style.display = 'none';
window.__app = { renderer, loop, ready: true };
requestAnimationFrame(frame);
