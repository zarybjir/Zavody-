// ---------- Start hry ----------
// Milník M1: jízda jednoho auta po zkušebním okruhu. Parametry adresy: ?dev=1 vývojový panel, ?auto=1 řídí počítač,
// ?s=340 start ve vzdálenosti 340 m po trati (a ?d=2 boční odchylka), ?trida=3 rychlostní třída 1–4.
import * as THREE from 'three';
import { Settings } from './core/settings.js';
import { FixedLoop, STEP } from './core/loop.js';
import { World } from './sim/world.js';
import { SURF, TUNE, CLASSES, classIndex } from './sim/tune.js';
import { mtLevel, place } from './sim/kart.js';
import { autoDrive } from './sim/ai.js';
import { View } from './render/view.js';
import { Input } from './input/input.js';
import trackDef from '../tracks/zkusebni.js';

const $ = (id) => document.getElementById(id), msg = $('msg'), diag = $('diag'), hud = $('hud'), canvas = $('gl');
const IS_MOBILE = matchMedia('(pointer: coarse)').matches, ARGS = new URLSearchParams(location.search);

Settings.load();   // před 3D enginem: kvalita grafiky platí hned od prvního snímku
const quality = Settings.data.gfx === 'auto' ? (IS_MOBILE ? 'low' : 'high') : Settings.data.gfx;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'low', powerPreference: 'high-performance' });
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); msg.style.display = ''; msg.textContent = 'Grafický kontext byl ztracen. Hra se po jeho obnovení načte znovu.'; });
canvas.addEventListener('webglcontextrestored', () => location.reload());

const cls0 = ARGS.has('trida') ? (+ARGS.get('trida') || 1) - 1 : classIndex(Settings.data.cls);
const world = new World(trackDef, 1, TUNE, cls0), auto = ARGS.has('auto');
if (ARGS.has('s')) place(world.karts[0], world.track, +ARGS.get('s') || 0, +ARGS.get('d') || 0);   // start jinde na trati (ladění)
const view = new View(renderer, world, quality);
Input.init();
// změna rychlostní třídy za jízdy: o krok (kříž na ovladači), přímo na číslo (klávesy 1–4), dokola (dotykové tlačítko)
Input.onClass = (step, abs, wrap) => {
  world.setClass(abs !== undefined ? abs : wrap ? (world.cls + step + CLASSES.length) % CLASSES.length : world.cls + step);
  Settings.set('cls', CLASSES[world.cls].id);
};
const devTick = ARGS.has('dev') ? (await import('./ui/dev.js')).initDev(world) : null;

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality === 'low' ? 1 : 2) * Settings.data.scale);
  renderer.setSize(innerWidth, innerHeight, false); view.resize(innerWidth, innerHeight);
}
addEventListener('resize', resize); resize();

// ---------- test zařízení (po klepnutí na údaj o snímcích nebo klávesou F2) ----------
let version = '', fps = 0, frames = 0, fpsT = 0, full = false;
fetch('version.json', { cache: 'no-store' }).then((r) => r.json()).then((v) => { version = v.version; }).catch(() => {});
const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info'), gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'neznámá';
diag.addEventListener('click', () => { full = !full; }); addEventListener('keydown', (e) => { if (e.code === 'F2') full = !full; });
function diagText() {
  const head = `Sladké závody ${version} · ${fps} sn./s`;
  if (!full) return head;
  const pads = Input.pads().map((p) => `  ${p.index}: ${p.id.slice(0, 48)} [${p.mapping || 'nestandardní'}] osy ${p.axes.map((a) => a.toFixed(1)).join(' ')} tl. ${p.buttons.map((b, i) => (b.pressed ? i : '')).filter((x) => x !== '').join('+') || '–'}`);
  return [head, `grafika: ${quality}, ${canvas.width}×${canvas.height}, ${renderer.info.render.calls} vykreslení, ${renderer.info.render.triangles} trojúhelníků`,
    'karta: ' + gpu, 'simulace: ' + Math.round(1 / STEP) + ' kroků/s', 'dotykový displej: ' + (IS_MOBILE ? 'ano' : 'ne'),
    'ovladače: ' + (pads.length ? '\n' + pads.join('\n') : 'žádný (stiskni tlačítko na ovladači)'), 'poslední vstup: ' + Input.last,
    'ovládání: šipky nebo WASD, mezerník drift, C pohled dozadu, R návrat na trať, 1–4 rychlostní třída (na ovladači kříž nahoru a dolů)'].join('\n');
}

// ---------- hlavní smyčka ----------
const loop = new FixedLoop(), k = world.karts[0], c = world.ctl[0]; let last = performance.now();
const app = window.__app = { renderer, world, view, loop, paused: false, ready: true };   // pro testy a nástroje
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.25, (now - last) / 1000); last = now;
  if (!app.paused) {
    if (!auto) Input.poll(c);
    view.back = !!c.back;
    for (let i = loop.advance(dt); i > 0; i--) { if (auto) autoDrive(k, world.track, c, world.T, world.props); world.step(); }   // jezdec řídí v každém kroku, jízda pak nezávisí na sn./s
  }
  view.frame(loop.alpha, app.paused ? 0 : dt);
  frames++; fpsT += dt;
  if (fpsT >= 0.5) { fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; diag.textContent = diagText(); }
  const lv = mtLevel(k, TUNE);
  hud.textContent = `${Math.round(Math.hypot(k.vx, k.vy, k.vz) * 3.6)} km/h` + (k.drift ? '  drift ' + '●'.repeat(lv) + '○'.repeat(3 - lv) : '') + (k.boostT > 0 ? '  zrychlení' : '')
    + (k.ground && k.surf ? '  ' + SURF[k.surf].name : '') + '  ·  třída ' + CLASSES[world.cls].name;
  if (devTick) devTick();
}
msg.style.display = 'none';
requestAnimationFrame(frame);
