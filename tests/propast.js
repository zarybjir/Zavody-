// node tests/propast.js – Pendreková propast: tvar trati, průjezdnost všech cest, přelet, dětská asistence a stavba scény.
// Část lze vybrat (každá do minuty): node tests/propast.js trat | cesty | zavody | let | deti | scena-kratka | scena-dlouha
import assert from 'node:assert/strict';
import base from '../tracks/pendrekova-propast.js';
import { World } from '../js/sim/world.js';
import { Track } from '../js/sim/track.js';
import { TUNE } from '../js/sim/tune.js';
import { longCourse } from '../js/sim/long-course.js';

const only = process.argv[2], run = (n) => !only || only === n || n.startsWith(only + '-'), defs = [['krátká', base], ['dlouhá', longCourse(base)]];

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
// každá odbočka vynuceně: průjezd bez návratu a čas proti hlavní cestě (štola a závit rychlejší, Spodní římsa přibližně stejná)
if (run('cesty')) for (const cls of [0, 3]) {
  const lap = (id) => { const w = new World(base, 1, TUNE, cls, { race: true, ai: 1, laps: 4, skill: 1, catchup: 0 }), k = w.karts[0], L = w.track.len; w.ai[0].only = id ? [id] : []; let on = 0, t0 = 0; const T = {}, B = w.track.branches, at = {};
    for (let i = 0; i < 120 * 420 && w.race.phase !== 'done'; i++) { const d = k.dist; w.step(); if (k.rib > 0 && w.track.ribs[k.rib].name === id) on++; assert.ok(k.resT <= 0, id + ': návrat na ' + k.prog.toFixed(0));
      for (const b of B) for (let n = 0; n < 4; n++) { const s0 = b.ms0 - 15 + n * L, s1 = b.ms1 + 25 + n * L; if (d < s0 && k.dist >= s0 && !(at[b.name + n])) { at[b.name] = w.time; at[b.name + n] = 1; }   // ujetá dráha může na hranici o kousek couvnout: počítá se první průjezd
        if (d < s1 && k.dist >= s1 && at[b.name] >= 0) { T[b.name] = (T[b.name] || 0) + (w.time - at[b.name]) / 4; at[b.name] = -1; } } }
    assert.equal(w.race.phase, 'done'); if (id) assert.ok(on > 200, id + ' ' + on); return T; };
  const main = lap(''), gain = {}; for (const [id, lo, hi] of [['stola', 0.4, 3.2], ['spodni', -1.8, 1.9], ['zavit', 0.4, 3.4]]) { const g = gain[id] = main[id] - lap(id)[id]; assert.ok(g > lo && g < hi, `třída ${cls} ${id}: úspora ${g.toFixed(1)} s`); }
  console.log('třída', cls, 'úspora cest (s):', Object.entries(gain).map(([k, v]) => k + ' ' + v.toFixed(1)).join(', '));
}
// přelet: dopad na jazyk ve všech třídách, i bez plynu, s brzdou, s mírným řízením a s krátkým strhnutím; po minutí rychlý návrat
if (run('let')) {
  const MODES = { plyn: () => {}, 'bez plynu': (c) => { c.gas = 0; }, brzda: (c) => { c.gas = 0; c.brake = 1; }, 'mírně vlevo': (c) => { c.steer = -0.3; }, 'mírně vpravo': (c) => { c.steer = 0.3; }, strhnutí: (c, t) => { c.steer = t < 0.5 ? -1 : 0; }, 'naplno stranou': (c) => { c.steer = 1; } };
  for (const cls of [0, 1, 2, 3]) for (const d0 of [-5, 0, 5]) for (const slow of [1, 0.45]) for (const [nm, f] of Object.entries(MODES)) {
    const w = new World(base, 1, TUNE, cls, {}), k = w.karts[0], c = w.ctl[0], m = w.track.main, A = m.at(m.gap0 - 45, d0, {}), V = 26 * k.spd * slow; Object.assign(k, { x: A.x, y: A.y, z: A.z, yaw: A.yaw, prog: m.gap0 - 45, safe: m.gap0 - 45, vx: Math.sin(A.yaw) * V, vz: Math.cos(A.yaw) * V }); let t0 = -1, end = '';
    for (let i = 0; i < 120 * 20 && !end; i++) { Object.assign(c, { steer: 0, gas: 1, brake: 0 }); if (t0 < 0) { m.at(k.prog + 12, d0, A); const e = Math.atan2(A.x - k.x, A.z - k.z) - k.yaw; c.steer = Math.max(-1, Math.min(1, -3 * Math.atan2(Math.sin(e), Math.cos(e)))); if (Math.hypot(k.vx, k.vz) > V) c.gas = 0; } else f(c, w.time - t0);
      w.step(); if (t0 < 0 && k.glide) t0 = w.time; else if (t0 >= 0 && k.resT > 0) end = 'návrat'; else if (t0 >= 0 && k.ground) end = 'dopad'; }
    const who = `třída ${cls}, d ${d0}, rychlost ${slow}, ${nm}`; if (nm === 'naplno stranou') { if (end === 'návrat') assert.ok(w.time - t0 < 9, who + ': návrat až za ' + (w.time - t0).toFixed(1)); continue; }
    assert.equal(end, 'dopad', who); assert.ok(k.rib >= 0 && Math.abs(k.d) < 13.5 && k.prog > m.gap1 + 5, who + `: d ${k.d.toFixed(1)}, ${(k.prog - m.gap1).toFixed(0)} m za hranou`);
  }
  // nájezd po samém kraji můstku: rampa je pevná v celé viditelné šířce, auto se od ní odrazí a doletí na věž
  for (const [nm, def] of defs) for (const cls of [1, 3]) for (const V of [8, 16, 28]) for (const d0 of [-7.9, -7.6, -7.3, 7.1]) for (const assist of [false, true]) {
    const w = new World(def, 1, TUNE, cls, {}), k = w.karts[0], m = w.track.main, A = m.at(m.gap0 - 12, d0, {}); Object.assign(k, { assist, x: A.x, y: A.y, z: A.z, yaw: A.yaw, prog: m.gap0 - 12, safe: m.gap0 - 12, vx: Math.sin(A.yaw) * V, vz: Math.cos(A.yaw) * V });
    let glide = false; for (let i = 0; i < 360 && !glide; i++) { w.ctl[0].gas = 1; w.step(); glide = k.glide; }
    assert.ok(glide, `${nm}, třída ${cls}, d ${d0}, ${V} m/s: auto na kraji rampy nevzlétlo`);
  }
  // pád z volného okraje: buď zachytí nižší cesta, nebo návrat do 1,8 s
  const def = longCourse(base), w = new World(def, 1, TUNE, 1, {}), k = w.karts[0], m = w.track.main, z = def.propast.marks;
  for (const s of [z.lip + 10, z.rim + 20, z.rim + 60, z.pier - 5, z.pier + 40, z.tongue + 10]) { const i = m.index(s), A = m.at(s, -(m.hw[i] - 1), {}); Object.assign(k, { x: A.x, y: A.y, z: A.z, yaw: A.yaw - 0, prog: s, safe: s, vx: A.tx * 18 - m.rx[i] * 15, vz: A.tz * 18 - m.rz[i] * 15, vy: 0, ground: true, rib: 0, glide: false, resT: 0, airT: 0, boostT: 0 }); k.yaw = Math.atan2(k.vx, k.vz);
    let air = -1, end = ''; for (let n = 0; n < 120 * 6 && !end; n++) { w.step(); if (!k.ground && air < 0) air = w.time; else if (k.resT > 0) end = 'návrat ' + (w.time - air).toFixed(1); else if (air >= 0 && k.ground) end = 'zachycen'; } assert.ok(end && !(k.resT > 0 && w.time - air > 1.8), `pád na ${s.toFixed(0)}: ${end || 'nekonečný'}`); }
  console.log('přelet a pády OK');
}

if (run('deti')) for (const [nm, def] of defs) for (const steer of [-1, 0, 1]) {
  const w = new World(def, 1, TUNE, 0, { race: true, laps: 1, ai: 0, assist: [true], autoGas: [true], easyTurn: [true], seed: 1 }), k = w.karts[0], c = w.ctl[0];
  for (let i = 0; i < 120 * 200 && w.race.phase !== 'done'; i++) { c.steer = steer * (Math.floor(i / 240) % 2 ? 1 : -1); c.gas = 1; w.step(); assert.ok(k.resT <= 0, 'dítě: návrat na ' + k.prog.toFixed(0)); }
  assert.equal(w.race.phase, 'done'); console.log(nm, 'dítě s asistencí, řízení', steer, w.race.t.toFixed(0), 's OK');
}

// scéna: v Node bez textur, obě varianty a kvality; žádné NaN a nic v jízdním prostoru (0,15–5,5 m nad vozovkou) ani v dráze přeletu
for (const [nm, def] of defs) if (run('scena-' + (def === base ? 'kratka' : 'dlouha'))) {
  const { build, stats, intrusions, overhangs } = await import('./propast-scena.js'), flights = [];
  for (const cls of [0, 3]) { const w = new World(def, 1, TUNE, cls, { race: true, ai: 1, laps: 1 }), k = w.karts[0]; for (let i = 0; i < 120 * 200 && w.race.phase !== 'done'; i++) { w.step(); if (k.glide && i % 6 === 0) flights.push([k.x, k.y, k.z, k.prog]); } }
  // co na vozovku smí: vlastní okraj do 0,8 m od hrany, drobky na drobkové rampě, pěna u hrany řeky, průhledný modrý vzduch
  const ok = (h) => /Okraj z pendreku|Knoflíky okrajů/.test(h.name) && h.deep < 0.8 || h.name === 'Drobky na cestě' && h.h1 < 0.5 || /^Řeka – (pěna|přeliv)/.test(h.name) && h.deep < 2.1 && h.h1 < 0.6 || h.name === 'Modrý vzduch';
  for (const q of ['low', 'high']) {
    const t = new Track(def), t0 = Date.now(), root = build(t, q), ms = Date.now() - t0, s = stats(root); assert.deepEqual(s.bad, [], 'vadná čísla'); assert.ok(s.tris < (q === 'low' ? 1.4e6 : 1.8e6), q + ' ' + s.tris);
    const out = overhangs(root, t); assert.equal(out.length, 0, `${nm} ${q}: vozovka přesahuje přes 1 m za okraj pásu\n` + out.slice(0, 20).map((p) => '  ' + p).join('\n'));
    const bad = intrusions(root, t, { flights }).filter((h) => !ok(h));
    assert.equal(bad.length, 0, `${nm} ${q}: v jízdním prostoru\n` + bad.slice(0, 25).map((h) => `  ${h.name} – ${h.rib} s ${h.s}, výš ${h.h0.toFixed(1)}–${h.h1.toFixed(1)} m, ${h.deep.toFixed(1)} m od okraje, bod ${h.p}`).join('\n'));
    console.log(nm, q, 'scéna', (s.tris / 1000).toFixed(0), 'tis. trojúhelníků, stavba', ms, 'ms, jízdní prostor volný');
  }
}
console.log('OK');
