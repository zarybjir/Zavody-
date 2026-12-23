// node tests/propast.js – Pendreková propast: tvar trati, průjezdnost všech cest, přelet, dětská asistence a stavba scény.
// Část lze vybrat: node tests/propast.js trat | zavody | deti
import assert from 'node:assert/strict';
import base from '../tracks/pendrekova-propast.js';
import { World } from '../js/sim/world.js';
import { Track } from '../js/sim/track.js';
import { TUNE } from '../js/sim/tune.js';
import { longCourse } from '../js/sim/long-course.js';

const only = process.argv[2], run = (n) => !only || only === n, defs = [['krátká', base], ['dlouhá', longCourse(base)]];

if (run('trat')) for (const [nm, def] of defs) {
  const t = new Track(def), m = t.main, gap = m.gap1 - m.gap0;
  assert.ok(gap > 80 && gap < 110, 'přelet ' + gap);
  assert.ok(Math.max(...m.py) - Math.min(...m.py) > 50, 'převýšení');
  assert.deepEqual(t.branches.map((b) => b.name), ['stola', 'spodni', 'zavit']);
  // cesty nad sebou: buď leží v jedné rovině (napojení), nebo mají světlou výšku pro auto i kameru
  const R = t.ribs.filter((r) => !r.ramp); let low = 1e9;
  for (const a of R) for (const b of R) { if (b.id < a.id) continue; for (let i = 0; i < a.segs; i += 2) for (let j = 0; j < b.segs; j += 2) {
    if (a.gap[i] || b.gap[j] || (a === b && (Math.abs(a.s[i] - b.s[j]) < 80 || a.len - Math.abs(a.s[i] - b.s[j]) < 80))) continue;
    const dy = Math.abs(a.py[i] - b.py[j]); if (dy < 2.6 || Math.hypot(a.px[i] - b.px[j], a.pz[i] - b.pz[j]) > Math.min(a.hw[i], b.hw[j])) continue; low = Math.min(low, dy); } }
  assert.ok(low > 9, nm + ': nejmenší výška mezi patry ' + low.toFixed(1));
  // návrat z každého místa: záchrana při pádu pod hladinu
  assert.ok(t.lakeY < Math.min(...m.py) - 20);
  console.log(nm, Math.round(t.len), 'm, přelet', gap.toFixed(0), 'm, nejmenší patro', low.toFixed(1), 'm OK');
}

if (run('zavody')) for (const [nm, def] of defs) for (const cls of nm === 'dlouhá' ? [0, 3] : [2]) {
  const w = new World(def, 8, TUNE, cls, { race: true, ai: 8, laps: 1, seed: 5, items: 2, fish: true, skill: 0.6 }), used = new Set(); let fly = 0, back = 0; const was = w.karts.map(() => 0);
  for (let i = 0; i < 120 * 220 && w.race.phase !== 'done'; i++) { w.step(); w.karts.forEach((k, j) => { if (k.rib > 0 && w.track.ribs[k.rib].name) used.add(w.track.ribs[k.rib].name); if (k.glide) fly++; if (k.resT > 0 && !(was[j] > 0)) back++; was[j] = k.resT; }); }
  assert.equal(w.race.phase, 'done', nm + ' třída ' + cls); assert.ok(fly > 400, 'let'); assert.ok(back <= 1, 'návraty ' + back); assert.ok(used.size >= 2, 'využité cesty ' + [...used]);
  console.log(nm, 'třída', cls, 'osm jezdců v cíli za', w.race.t.toFixed(0), 's, cesty', [...used].join(' '), 'návraty', back);
}
// každá odbočka vynuceně: průjezd bez návratu
if (run('zavody')) for (const id of ['stola', 'spodni', 'zavit']) for (const cls of [0, 3]) {
  const w = new World(base, 1, TUNE, cls, { race: true, ai: 1, laps: 1 }), k = w.karts[0]; w.ai[0].only = [id]; let on = 0;
  for (let i = 0; i < 120 * 200 && w.race.phase !== 'done'; i++) { w.step(); if (k.rib > 0 && w.track.ribs[k.rib].name === id) on++; assert.ok(k.resT <= 0, id + ': návrat na ' + k.prog.toFixed(0)); }
  assert.ok(on > 200 && w.race.phase === 'done', id + ' ' + on);
}

if (run('deti')) for (const [nm, def] of defs) for (const steer of [-1, 0, 1]) {
  const w = new World(def, 1, TUNE, 0, { race: true, laps: 1, ai: 0, assist: [true], autoGas: [true], easyTurn: [true], seed: 1 }), k = w.karts[0], c = w.ctl[0];
  for (let i = 0; i < 120 * 200 && w.race.phase !== 'done'; i++) { c.steer = steer * (Math.floor(i / 240) % 2 ? 1 : -1); c.gas = 1; w.step(); assert.ok(k.resT <= 0, 'dítě: návrat na ' + k.prog.toFixed(0)); }
  assert.equal(w.race.phase, 'done'); console.log(nm, 'dítě s asistencí, řízení', steer, w.race.t.toFixed(0), 's OK');
}
console.log('OK');
