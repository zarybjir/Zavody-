// node tests/cukrovar.js – Duhový cukrovar: tvar trati, stroje, průjezdnost cest, přelet kroužkem, dětská asistence a stavba scény.
// Část lze vybrat (každá do minuty): node tests/cukrovar.js trat | stroje | cesty | zavody | let | krouzek | deti | scena-kratka | scena-dlouha
import assert from 'node:assert/strict';
import base from '../tracks/duhovy-cukrovar.js';
import { World } from '../js/sim/world.js';
import { Track } from '../js/sim/track.js';
import { TUNE } from '../js/sim/tune.js';
import { longCourse } from '../js/sim/long-course.js';
import { beltState, litState, sugarEffect, sugarStep, ringHit, compileSugar, laneOf, laneD, inHeap, BELT_T, LIT_T, OWN_BOOST, LIT_BOOST } from '../js/sim/cukrovar.js';

const only = process.argv[2], run = (n) => !only || only === n || n.startsWith(only + '-'), defs = [['krátká', base], ['dlouhá', longCourse(base)]];

if (run('trat')) for (const [nm, def] of defs) {
  const t = new Track(def), m = t.main, gap = m.gap1 - m.gap0, C = t.def.cukrovar, S = C.marks;
  assert.ok(gap > 85 && gap < 110, 'přelet ' + gap); assert.deepEqual(t.branches.map((b) => b.name), ['zlab', 'lavka', 'skluz']); assert.ok(Math.max(...m.py) - Math.min(...m.py) > 55, 'převýšení');
  assert.equal(!!S.store, nm === 'dlouhá'); assert.ok(m.hw[m.index(S.gates)] > 10.5 && S.gates > t.branches[2].ms1 + 12, 'branky třídičky stojí až za napojením skluzu');
  // kroužek leží mimo každou silnici a osa letu jím prochází
  const R = (C.RO + C.RI) / 2, r = (C.RO - C.RI) / 2; for (const b of t.ribs) if (!b.ramp) for (let i = 0; i < b.segs; i++) if (!b.gap[i]) { const q = Math.hypot(b.py[i] + 3 - C.YC, b.pz[i]), e = Math.hypot(q - R, b.px[i]) - r; assert.ok(e > 1.5, `${b.name || 'hlavní'} s ${b.s[i].toFixed(0)}: ${e.toFixed(1)} m od kroužku`); }
  let low = 1e9; const L = t.ribs.filter((q) => !q.ramp); for (const a of L) for (const b of L) { if (b.id < a.id) continue; for (let i = 0; i < a.segs; i += 2) for (let j = 0; j < b.segs; j += 2) { if (a.gap[i] || b.gap[j] || (a === b && (Math.abs(a.s[i] - b.s[j]) < 80 || a.len - Math.abs(a.s[i] - b.s[j]) < 80))) continue;
    const dy = Math.abs(a.py[i] - b.py[j]); if (dy < 2.6 || Math.hypot(a.px[i] - b.px[j], a.pz[i] - b.pz[j]) > Math.min(a.hw[i], b.hw[j])) continue; low = Math.min(low, dy); } }
  assert.ok(low > 8, nm + ': nejmenší výška mezi patry ' + low.toFixed(1)); console.log(nm, Math.round(t.len), 'm, přelet', gap.toFixed(0), 'm, nejmenší patro', low.toFixed(1), 'm OK');
}

if (run('stroje')) {
  // pásy: vždy právě jeden zrychluje, střídají se a změna se ohlásí předem; žádný nejede dozadu
  for (let t = 0; t < 60; t += 0.05) { const b = beltState(t), l = litState(t); assert.ok(b.on >= 0 && b.on <= 1 && Math.abs(b.side) === 1); assert.equal(b.warning, b.next < 1.4); assert.ok(l.dye >= 1 && l.dye <= 3 && l.next === l.dye % 3 + 1); }
  assert.equal(beltState(1).side, -1); assert.equal(beltState(BELT_T + 1).side, 1); assert.equal(litState(LIT_T + 1).dye, 2);
  for (const d of [-7, 0, 7]) assert.equal(laneD(laneOf(d)), d);
  const w = new World(base, 1, TUNE, 1, {}), k = w.karts[0], M = w.sugar, tr = w.track, at = (s, d) => Object.assign(k, { rib: 0, ground: true, resT: 0, ms: s, prog: s, d, dist: s, dye: 0, bow: false, boostT: 0 }), step = (s, d, t = 0) => { at(s - 0.1, d); k.dist = s + 0.1; sugarStep(M, k, s - 0.1, t); };
  for (const [a, b] of M.belts) { assert.ok(b - a > 60, 'krátký pás'); at((a + b) / 2, -4); assert.ok(sugarEffect(M, tr, k, 3).speed > 1.1, 'pás ' + a); } at((M.belts[1][0] + M.belts[1][1]) / 2, -4); assert.ok(sugarEffect(M, tr, k, 3).speed > 1.1); assert.equal(sugarEffect(M, tr, k, BELT_T + 3), null);
  for (const [d, dye] of [[-7, 1], [0, 2], [7, 3]]) { step(M.dye, d); assert.equal(k.dye, dye); }
  const gate = (dye, d, t) => { at(M.sort - 0.1, d); k.dye = dye; k.dist = M.sort + 0.1; sugarStep(M, k, M.sort - 0.1, t); return k.boostT; };
  assert.equal(gate(1, -7, 1), LIT_BOOST); assert.equal(gate(2, 0, 1), OWN_BOOST); assert.equal(gate(1, 7, 1), 0); assert.equal(gate(0, -7, 1), 0);
  step(M.wrap, 0); assert.ok(k.bow); at(M.len - 0.1, 0); k.dye = 2; k.bow = true; k.dist = M.len + 0.1; sugarStep(M, k, M.len - 0.1, 0); assert.ok(!k.dye && !k.bow, 'na konci kola se auto umyje');
  // hromádka cukru: na kraji brzdí, střed silnice je volný
  const h = M.heaps[0], hw = tr.main.hw[tr.main.index(h.s)]; at(h.s, h.side * (hw - 1.5)); assert.ok(inHeap(M, tr, k)); assert.ok(sugarEffect(M, tr, k, 0).speed < 0.8); for (const d of [-2, 0, 2]) { at(h.s, d); assert.equal(sugarEffect(M, tr, k, 0), null); }
  // kroužek: otvorem se proletí, do těsta ne
  const fly = (y, z) => { Object.assign(k, { ground: false, resT: 0, x: 30, y, z, vx: -30, vy: 0, vz: 0, hitV: 0 }); let hit = 0; for (let i = 0; i < 300; i++) { k.x += k.vx / 120; k.y += k.vy / 120; k.z += k.vz / 120; hit = Math.max(hit, ringHit(M, k)); } return hit; };
  assert.equal(fly(M.ring.y, 0), 0); assert.equal(fly(M.ring.y - 15, 12), 0); assert.ok(fly(M.ring.y - M.ring.R, 0) > 20 && k.x > 0, 'odraz od kroužku'); assert.ok(fly(M.ring.y, M.ring.R) > 20 && k.x > 0);
  // jinde se nic nemění: běžná trať cukrovar nemá
  assert.equal(compileSugar({ def: {} }), null); console.log('stroje OK');
}

if (run('zavody')) for (const [nm, def] of defs) for (const cls of nm === 'dlouhá' ? [0, 3] : [2]) {
  const w = new World(def, 8, TUNE, cls, { race: true, ai: 8, laps: 1, seed: 5, items: 2, fish: true, skill: 0.6 }), used = new Set(), dyes = new Set(); let fly = 0, back = 0, own = 0, fast = 0, slow = 0; const was = w.karts.map(() => 0), sorted = w.karts.map(() => -9);
  for (let i = 0; i < 120 * 220 && w.race.phase !== 'done'; i++) { w.step(); w.karts.forEach((k, j) => { if (k.rib > 0 && w.track.ribs[k.rib].name) used.add(w.track.ribs[k.rib].name); if (k.glide) fly++; if (k.resT > 0 && !(was[j] > 0)) back++; was[j] = k.resT; if (k.dye) dyes.add(k.dye); if (k.sorted !== sorted[j]) { own++; sorted[j] = k.sorted; } if (k.rib === 0 && w.sugar.belts.some(([a, b]) => k.ms > a && k.ms < b)) Math.sign(k.d) === beltState(w.time).side ? fast++ : slow++; }); }
  assert.equal(w.race.phase, 'done', nm + ' třída ' + cls); assert.ok(fly > 400, 'let'); assert.ok(back <= 1, 'návraty ' + back); assert.ok(used.size >= 2, 'využité cesty ' + [...used]); assert.equal(dyes.size, 3, 'soupeři využijí všechny clony'); assert.ok(own >= 3, 'vlastní branka ' + own); assert.ok(fast > slow * 2, 'soupeři volí rychlejší pás');
  console.log(nm, 'třída', cls, 'osm jezdců v cíli za', w.race.t.toFixed(0), 's, cesty', [...used].join(' '), 'návraty', back, 'vlastní branka', own);
}
// každá odbočka vynuceně: průjezd bez návratu a čas proti hlavní cestě; v nejrychlejší třídě soupeř na úzkém žlabu a skluzu brzdí a o chvíli ztrácí
if (run('cesty')) for (const cls of [0, 3]) {
  const lap = (id) => { const w = new World(base, 1, TUNE, cls, { race: true, ai: 1, laps: 4, skill: 1, catchup: 0 }), k = w.karts[0], L = w.track.len; w.ai[0].only = id ? [id] : []; let on = 0; const T = {}, B = w.track.branches, at = {};
    for (let i = 0; i < 120 * 420 && w.race.phase !== 'done'; i++) { const d = k.dist; w.step(); if (k.rib > 0 && w.track.ribs[k.rib].name === id) on++; assert.ok(k.resT <= 0, id + ': návrat na ' + k.prog.toFixed(0));
      for (const b of B) for (let n = 0; n < 4; n++) { const s0 = b.ms0 - 15 + n * L, s1 = b.ms1 + 15 + n * L; if (d < s0 && k.dist >= s0 && !(at[b.name + n])) { at[b.name] = w.time; at[b.name + n] = 1; } if (d < s1 && k.dist >= s1 && at[b.name] >= 0) { T[b.name] = (T[b.name] || 0) + (w.time - at[b.name]) / 4; at[b.name] = -1; } } }
    assert.equal(w.race.phase, 'done'); if (id) assert.ok(on > 200, id + ' ' + on); return T; };
  const main = lap(''), gain = {}; for (const [id, lo, hi] of [['zlab', cls ? -1.8 : 0.5, 3], ['lavka', -4, 0.5], ['skluz', cls ? -1.2 : 0.5, 3]]) { const g = gain[id] = main[id] - lap(id)[id]; if (!process.env.MERENI) assert.ok(g > lo && g < hi, `třída ${cls} ${id}: úspora ${g.toFixed(1)} s`); }
  console.log('třída', cls, 'úspora cest (s):', Object.entries(gain).map(([k, v]) => k + ' ' + v.toFixed(1)).join(', '));
}
// obří kroužek: korba, padák ani kamera do něj při nepřesném skoku nesmí proniknout a auto se vždy vrátí na trať
if (run('krouzek')) {
  (await import('node:module')).register('./three-loader.js', import.meta.url); const { ChaseCam } = await import('../js/render/view.js'), C = base.cukrovar, R = (C.RO + C.RI) / 2, r = (C.RO - C.RI) / 2, inside = (x, y, z) => r - Math.hypot(Math.hypot(y - C.YC, z) - R, x); let runs = 0, touch = 0;
  for (const v of [12, 20, 30, 40]) for (const d of [-6, 0, 6]) for (const a of [-0.4, -0.2, 0, 0.2, 0.4]) for (const st of [-1, 0, 1]) {
    const w = new World(base, 1, TUNE, 2, {}), k = w.karts[0], c = w.ctl[0], m = w.track.main, A = m.at(m.gap0 - 16, d, {}), yaw = A.yaw + a, cam = new ChaseCam(); Object.assign(k, { x: A.x, y: A.y, z: A.z, yaw, prog: m.gap0 - 16, safe: m.gap0 - 16, vx: Math.sin(yaw) * v, vz: Math.cos(yaw) * v }); let end = false; runs++;
    for (let i = 0; i < 120 * 14 && !end; i++) { Object.assign(c, { gas: 1, steer: i > 60 ? st * 0.6 : 0, brake: 0 }); w.step(); if (k.ringT > 0) touch++;
      if (i % 2 === 0) { cam.update(k, k, k.yaw, w.track, TUNE, 1 / 60, false); const p = cam.cam.position; assert.ok(inside(p.x, p.y, p.z) < 0, `kamera v kroužku: v ${v}, d ${d}, a ${a}, s ${st}`); }
      for (const [h, q] of k.glide ? [[0.6, 1.3], [3.1, 2.6]] : [[0.6, 1.3]]) assert.ok(inside(k.x, k.y + h, k.z) + q < 0.35, `auto v kroužku: v ${v}, d ${d}, a ${a}, s ${st}`);
      end = i > 150 && (k.ground || k.resT > 0); }
    assert.ok(end, `uvízlé auto: v ${v}, d ${d}, a ${a}, s ${st}`); }
  assert.ok(touch > 50); console.log('kroužek OK,', runs, 'skoků');
}
// přelet kroužkem: dopad na plošinu ve všech třídách, i bez plynu, s brzdou a s mírným řízením, bez doteku kroužku
if (run('let')) {
  const MODES = { plyn: () => {}, 'bez plynu': (c) => { c.gas = 0; }, brzda: (c) => { c.gas = 0; c.brake = 1; }, 'mírně vlevo': (c) => { c.steer = -0.3; }, 'mírně vpravo': (c) => { c.steer = 0.3; }, strhnutí: (c, t) => { c.steer = t < 0.5 ? -1 : 0; }, 'naplno stranou': (c) => { c.steer = 1; } };
  for (const [vn, def] of defs) for (const cls of vn === 'krátká' ? [0, 1, 2, 3] : [0, 3]) for (const d0 of [-5, 0, 5]) for (const slow of [1, 0.45]) for (const [nm, f] of Object.entries(MODES)) {
    const w = new World(def, 1, TUNE, cls, {}), k = w.karts[0], c = w.ctl[0], m = w.track.main, A = m.at(m.gap0 - 45, d0, {}), V = 26 * k.spd * slow; Object.assign(k, { x: A.x, y: A.y, z: A.z, yaw: A.yaw, prog: m.gap0 - 45, safe: m.gap0 - 45, vx: Math.sin(A.yaw) * V, vz: Math.cos(A.yaw) * V }); let t0 = -1, end = '', hit = 0;
    for (let i = 0; i < 120 * 20 && !end; i++) { Object.assign(c, { steer: 0, gas: 1, brake: 0 }); if (t0 < 0) { m.at(k.prog + 12, d0, A); const e = Math.atan2(A.x - k.x, A.z - k.z) - k.yaw; c.steer = Math.max(-1, Math.min(1, -3 * Math.atan2(Math.sin(e), Math.cos(e)))); if (Math.hypot(k.vx, k.vz) > V) c.gas = 0; } else f(c, w.time - t0);
      w.step(); if (k.glide) { const q = Math.hypot(k.y + 0.5 - w.sugar.ring.y, k.z); if (Math.hypot(q - w.sugar.ring.R, k.x) < w.sugar.ring.r + 1.01) hit++; } if (t0 < 0 && k.glide) t0 = w.time; else if (t0 >= 0 && k.resT > 0) end = 'návrat'; else if (t0 >= 0 && k.ground) end = 'dopad'; }
    const who = `${vn}, třída ${cls}, d ${d0}, rychlost ${slow}, ${nm}`; if (nm === 'naplno stranou') { if (end === 'návrat') assert.ok(w.time - t0 < 9, who + ': návrat až za ' + (w.time - t0).toFixed(1)); continue; }
    assert.equal(end, 'dopad', who); assert.equal(hit, 0, who + ': dotek kroužku'); assert.ok(k.rib >= 0 && k.prog > m.gap1, who + `: ${(k.prog - m.gap1).toFixed(0)} m za hranou`);
  }
  console.log('přelet kroužkem OK');
}

if (run('deti')) for (const [nm, def] of defs) for (const steer of [-1, 0, 1]) {
  const w = new World(def, 1, TUNE, 0, { race: true, laps: 1, ai: 0, assist: [true], autoGas: [true], easyTurn: [true], seed: 1 }), k = w.karts[0], c = w.ctl[0];
  for (let i = 0; i < 120 * 200 && w.race.phase !== 'done'; i++) { c.steer = steer * (Math.floor(i / 240) % 2 ? 1 : -1); c.gas = 1; w.step(); assert.ok(k.resT <= 0, 'dítě: návrat na ' + k.prog.toFixed(0)); }
  assert.equal(w.race.phase, 'done'); console.log(nm, 'dítě s asistencí, řízení', steer, w.race.t.toFixed(0), 's OK');
}

// scéna v Node bez textur, obě varianty a kvality: žádné NaN, vozovka nepřesahuje a nic není v jízdním prostoru ani v dráze přeletu
for (const [nm, def] of defs) if (run('scena-' + (def === base ? 'kratka' : 'dlouha'))) {
  const { stats, intrusions, overhangs } = await import('./propast-scena.js'), { buildSugarWorks } = await import('../js/render/cukrovar.js'), flights = [];
  for (const cls of [0, 3]) { const w = new World(def, 1, TUNE, cls, { race: true, ai: 1, laps: 1 }), k = w.karts[0]; for (let i = 0; i < 120 * 200 && w.race.phase !== 'done'; i++) { w.step(); if (k.glide && i % 6 === 0) flights.push([k.x, k.y, k.z, k.prog]); } }
  // co na vozovku smí: okraj u hrany, clony a sloupky bran (mají pevné sloupky v simulaci), hromádky cukru u kraje
  const ok = (h) => /^(Okraj|Kuličky okrajů)$/.test(h.name) && h.deep < 0.9 || h.name === 'Clony' || /^(Barvírna|Branky)$/.test(h.name) || h.name === 'Hromádky cukru' && h.deep < 3.9;
  for (const q of ['low', 'high']) {
    const t = new Track(def), t0 = Date.now(), root = buildSugarWorks(t, q, {}, true), ms = Date.now() - t0, s = stats(root); assert.deepEqual(s.bad, [], 'vadná čísla'); assert.ok(s.tris < (q === 'low' ? 1.5e5 : 3e5), q + ' ' + s.tris); let draws = 0; root.traverse((o) => { if (o.isMesh) draws++; });
    for (const time of [0, 6.9, 7.1, 23, 500]) root.userData.flow(time, 0, null);
    // kroužek se otáčí jen kolem své osy: po celý závod stojí svisle, otvor míří po směru letu
    { const ring = root.getObjectByName('Kroužek'); assert.ok(ring); for (const time of [0, 12, 35, 70, 180, 500]) { root.userData.flow(time, 0, null); root.updateMatrixWorld(true); const e = ring.matrixWorld.elements; assert.ok(Math.abs(e[8]) > 0.999, `kroužek v čase ${time} neleží svisle: ${e[8].toFixed(2)}`); } }
    const out = overhangs(root, t); assert.equal(out.length, 0, `${nm} ${q}: vozovka přesahuje přes 1 m za okraj pásu\n` + out.slice(0, 20).map((p) => '  ' + p).join('\n'));
    const bad = intrusions(root, t, { flights }).filter((h) => !ok(h)); assert.equal(bad.length, 0, `${nm} ${q}: v jízdním prostoru\n` + bad.slice(0, 25).map((h) => `  ${h.name} – ${h.rib} s ${h.s}, výš ${h.h0.toFixed(1)}–${h.h1.toFixed(1)} m, ${h.deep.toFixed(1)} m od okraje, bod ${h.p}`).join('\n'));
    console.log(nm, q, 'scéna', (s.tris / 1000).toFixed(0), 'tis. trojúhelníků,', draws, 'sítí, stavba', ms, 'ms, jízdní prostor volný');
  }
}
console.log('OK');
