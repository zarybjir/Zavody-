// ---------- Start hry ----------
// Milník M2: závod na kola proti počítačovým soupeřům na zkušebním okruhu, pauza a výsledky.
// Parametry adresy: ?dev=1 vývojový panel, ?auto=1 řídí počítač i auto hráče, ?trida=3 rychlostní třída 1–4,
// ?seed=5 pevné semínko závodu, ?volno=1 volná jízda bez závodu (ladění; s ní ?s=340 start ve vzdálenosti 340 m
// po trati a ?d=2 boční odchylka; třída se přepíná klávesami 1–4 nebo křížem nahoru a dolů).
import * as THREE from 'three';
import { Settings, SCHEMA } from './core/settings.js';
import { FixedLoop, STEP } from './core/loop.js';
import { World } from './sim/world.js';
import { TUNE, CLASSES, classIndex } from './sim/tune.js';
import { place } from './sim/kart.js';
import { autoDrive, SKILL } from './sim/ai.js';
import { View } from './render/view.js';
import { Input } from './input/input.js';
import { Hud, fmtTime } from './ui/hud.js';
import { Menu } from './ui/menu.js';
import trackDef from '../tracks/zkusebni.js';

const $ = (id) => document.getElementById(id), msg = $('msg'), diag = $('diag'), canvas = $('gl');
const IS_MOBILE = matchMedia('(pointer: coarse)').matches, ARGS = new URLSearchParams(location.search);
const FREE = ARGS.has('volno'), AUTO = ARGS.has('auto');

Settings.load();   // před 3D enginem: kvalita grafiky platí hned od prvního snímku
const quality = Settings.data.gfx === 'auto' ? (IS_MOBILE ? 'low' : 'high') : Settings.data.gfx;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'low', powerPreference: 'high-performance' });
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); msg.style.display = ''; msg.textContent = 'Grafický kontext byl ztracen. Hra se po jeho obnovení načte znovu.'; });
canvas.addEventListener('webglcontextrestored', () => location.reload());

// ---------- závod ----------
// state: 'race' jede se, 'pause' pauza (simulace stojí), 'results' výsledky (simulace běží dál, dojíždějí ostatní)
const loop = new FixedLoop(), hud = new Hud(), menu = new Menu();
const app = window.__app = { renderer, loop, menu, world: null, view: null, state: 'race', replay: false, paused: false, ready: false };   // pro testy a nástroje
let world = null, view = null, seed = ARGS.has('seed') ? +ARGS.get('seed') || 1 : Date.now() % 1e6, last = null, finT = -1, tableT = 0;

// nový závod podle nastavení, nebo přehrání záznamu posledního závodu
function start(replay = false) {
  const S = Settings.data, cls = ARGS.has('trida') ? (+ARGS.get('trida') || 1) - 1 : classIndex(S.cls);
  const cfg = replay ? last.cfg : { cls, n: FREE ? 1 : 1 + S.opp, laps: S.laps, skill: SKILL[S.diff], catchup: S.catchup, seed: seed++ };
  const track = world ? world.track : undefined;   // trať se staví jen jednou
  world = new World(trackDef, cfg.n, TUNE, cfg.cls, FREE ? { track } : { track, race: true, laps: cfg.laps, ai: cfg.n - (AUTO ? 0 : 1), skill: cfg.skill, catchup: cfg.catchup, seed: cfg.seed,
    record: !replay, replay: replay ? last.rec : null });
  if (!replay) last = { cfg, rec: world.rec };
  if (FREE && ARGS.has('s')) place(world.karts[0], world.track, +ARGS.get('s') || 0, +ARGS.get('d') || 0);   // start jinde na trati (ladění)
  if (AUTO && !FREE && ARGS.has('cesta')) world.ai[0].only = ARGS.get('cesta').split(',');   // ladění: sledovaný jezdec bere jen tyto souběžné cesty
  if (view) view.bind(world); else view = new View(renderer, world, quality);
  hud.bind(world, replay ? 'záznam' : '');
  loop.acc = 0; finT = -1; menu.close();
  Object.assign(app, { world, view, state: 'race', replay });
}

// ---------- menu ----------
const NAMES = { detska: 'dětská', stredni: 'střední', rychla: 'rychlá', zavodni: 'závodní', lehka: 'lehká', tezka: 'těžká', true: 'zapnuto', false: 'vypnuto' };
// řádek menu pro jednu volbu z nastavení
function option(key) {
  const s = SCHEMA.find((x) => x.key === key);
  return { label: s.name, value: () => { const v = Settings.data[key]; return v in NAMES ? NAMES[v] : String(v); },
    step: (d, wrap) => {
      const v = Settings.data[key];
      if (s.type === 'bool') Settings.set(key, !v);
      else if (s.type === 'pick') Settings.set(key, s.opts[(s.opts.indexOf(v) + d + s.opts.length) % s.opts.length]);
      else Settings.set(key, wrap && v + d * s.step > s.max ? s.min : v + d * s.step);
    } };
}
function openOptions(back) {
  menu.open('options', 'Nastavení závodu', [...['cls', 'opp', 'diff', 'laps', 'catchup'].map(option), { label: 'Zpět', act: back }], '', 'Změny platí od nového závodu.');
}
function openPause() {
  app.state = 'pause';
  const items = [{ label: 'Pokračovat', act: resume }];
  if (!FREE) items.push({ label: 'Nový závod', act: () => start() }, { label: 'Nastavení závodu', act: () => openOptions(openPause) });
  menu.open('pause', app.replay ? 'Pauza (záznam)' : 'Pauza', items);
}
function resume() { menu.close(); app.state = 'race'; }
function resultsTable() {
  const R = world.race;
  return '<table><tr><th>Pořadí</th><th>Jezdec</th><th class="n">Čas</th><th class="n">Nejlepší kolo</th></tr>' + R.order.map((i) => {
    const r = R.info[i];
    return `<tr${i === 0 ? ' class="me"' : ''}><td>${r.pos}.</td><td>${world.karts[i].name}${i === 0 ? ' (hráč)' : ''}</td><td class="n">${r.fin ? fmtTime(r.time) : 'jede'}</td><td class="n">${r.best ? fmtTime(r.best) : '–'}</td></tr>`;
  }).join('') + '</table>';
}
function openResults() {
  app.state = 'results';
  menu.open('results', app.replay ? 'Výsledky (záznam)' : 'Výsledky', [{ label: 'Nový závod', act: () => start() }, { label: 'Přehrát záznam', act: () => start(true) },
    { label: 'Nastavení závodu', act: () => openOptions(openResults) }], resultsTable());
}

Input.init();
// volná jízda: změna rychlostní třídy za jízdy o krok (kříž na ovladači) nebo přímo na číslo (klávesy 1–4)
if (FREE) Input.onClass = (step, abs) => { world.setClass(abs !== undefined ? abs : world.cls + step); Settings.set('cls', CLASSES[world.cls].id); };
start();
const devTick = ARGS.has('dev') ? (await import('./ui/dev.js')).initDev(() => world) : null;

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
    'ovládání: šipky nebo WASD, mezerník drift, C pohled dozadu, R návrat na trať, Esc pauza (na ovladači START)'].join('\n');
}

// ---------- hlavní smyčka ----------
let prev = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.25, (now - prev) / 1000); prev = now;
  // menu a pauza
  for (const ev of Input.menu()) {
    if (app.state === 'race') { if (ev === 'pause') openPause(); }
    else if (ev === 'pause' || ev === 'back') { if (menu.id === 'pause') resume(); else if (menu.id === 'options') menu.items[menu.items.length - 1].act(); }
    else menu.event(ev);
  }
  const running = app.state !== 'pause' && !app.paused, k = world.karts[0], c = world.ctl[0];
  if (running) {
    if (app.state === 'race' && !world.auto[0] && !world.replay) Input.poll(c);
    view.back = app.state === 'race' && !!c.back;
    for (let i = loop.advance(dt); i > 0; i--) { if (FREE && AUTO) autoDrive(k, world.track, c, world.T, world.props); world.step(); }   // jezdec řídí v každém kroku, jízda pak nezávisí na sn./s
    // po dojetí hráče se za chvíli ukážou výsledky; tabulka se doplňuje, jak dojíždějí ostatní
    const R = world.race;
    if (R && R.info[0].fin) {
      if (finT < 0) finT = R.t;
      if (app.state === 'race' && R.t - finT > 2.5) openResults();
      else if (menu.id === 'results' && (tableT += dt) > 0.5) { tableT = 0; menu.extra.innerHTML = resultsTable(); }
    }
  }
  view.frame(loop.alpha, running ? dt : 0);
  hud.frame(menu.isOpen);
  frames++; fpsT += dt;
  if (fpsT >= 0.5) { fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; diag.textContent = diagText(); }
  if (devTick) devTick();
}
msg.style.display = 'none'; app.ready = true;
requestAnimationFrame(frame);
