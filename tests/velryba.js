// Limonádová velryba: přepínané cesty, závora, páka a jízda. Spuštění: node tests/velryba.js [tvar|telo|cesty|stroje|gejzir|zavory|vjezdy|navraty|deti|zavody|zaznam|skoky|scena-0|scena-1|scena-2]
import assert from 'node:assert/strict';
import def from '../tracks/limonadova-velryba.js';
import { World } from '../js/sim/world.js';
import { place, rescue } from '../js/sim/kart.js';
import { TUNE } from '../js/sim/tune.js';
import { gateLight } from '../js/sim/cesty.js';
import { laneState, laneMid, bayEffect, waveAt, GEYSER_T } from '../js/sim/velryba.js';

const only = process.argv[2], run = (n) => !only || only === n, W = def.ways, S = def.velryba.marks, NAMES = W.names;
const world = (n, cls, o = {}) => new World(def, n, TUNE, cls, { race: true, ai: n, laps: 3, seed: 5, ...o });
// auto na dané cestě před točnou, závod už běží
const onWay = (way, s = W.hold - 30, o = {}, cls = 0) => { const w = world(1, cls, { laps: 9, ...o }), k = w.karts[0]; w.race.phase = 'race'; w.race.t = 0; w.ways.way = w.ways.want = way; w.ways.lap = way; k.trk = w.ways.V.get(way, 0); place(k, k.trk, s, 0); k.dist = s; return [w, k]; };

if (run('tvar')) {
  const w = world(1, 0), { all } = w.ways.V; assert.equal(all.size, 8);
  for (const [key, t] of all) {
    const m = t.main; assert.ok(Math.abs(m.len - all.get('0:0').len) < 0.01, key);
    // společné úseky leží ve všech cestách na stejném místě, takže přepnutí autem nepohne
    const A = {}, B = {}, a = all.get('0:0').main; for (let s = 0; s < m.len; s += 3) if (s < S.fork - 12 || s > S.soutok + 14) { a.at(s, 3, A); m.at(s, 3, B); assert.ok(Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) < 0.1, `${key}: s ${s} posun ${Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z).toFixed(2)}`); }
    let sl = 0; for (let i = 0; i < m.segs; i++) if (!m.gap[i]) sl = Math.max(sl, Math.abs(m.ty[i])); assert.ok(sl < 0.2, key + ' sklon ' + sl);
  }
  console.log('tvar OK, kolo', w.track.len.toFixed(0), 'm');
}
// velryba nikde nezasahuje do silnice, po které se v dané poloze jede (uvnitř těla vede jen cesta tlamou)
if (run('telo')) {
  const { POSES, backAt } = await import('../js/render/velryba/tvar.js'), V = world(1, 0).ways.V, A = {};
  for (const way of [0, 1, 2]) { const m = V.get(way, 0).main; let on = 0; for (let s = 0; s < m.len; s += 8) { if (way === 0 && s > S.tlama - 40 && s < S.soutok + 6 || m.gap[m.index(s)]) continue; for (const d of [-m.hw[m.index(s)], 0, m.hw[m.index(s)]]) { m.at(s, d, A); const y = backAt(POSES[way], A.x, A.z); if (y !== y || A.y < 0) continue; assert.ok(y < A.y - 1, `${NAMES[way]}: velryba sahá ${(y - A.y).toFixed(1)} m nad silnici v ${s}`); if (!d) on += 8; } } if (way === 2) assert.ok(on > 200, 'cesta po hřbetu má vést po zádech, jen ' + on + ' m'); }
  console.log('velryba nezasahuje do silnic OK');
}
// čas na každé cestě a zisk zkratek
if (run('cesty')) {
  const time = (way, from, to, br, tick = 0) => { const [w, k] = onWay(way, from - 40, { skill: 0.8 }, 1); w.ai[0].only = br; w.tick = tick; let t0 = 0; for (let i = 0; i < 120 * 90; i++) { w.step(); if (!t0 && k.prog > from && k.prog < from + 30) t0 = w.time; if (t0 && k.prog > to && k.prog < to + 40) return w.time - t0; } assert.fail(NAMES[way] + ' nedojel'); };
  // průměr z osmi fází pásů a překážek, jediný průjezd kolísá až o 5 s
  const mean = (...a) => { let t = 0; for (let p = 0; p < 8; p++) t += time(...a, p * 97 + 11) / 8; return t; };
  const T = [0, 1, 2].map((way) => mean(way, S.dok, S.soutok + 20, [])); console.log('cesty', T.map((t, i) => NAMES[i] + ' ' + t.toFixed(1)).join(', '));
  assert.ok(Math.max(...T) - Math.min(...T) < 2, 'cesty nejsou vyrovnané');
  const a = mean(0, S.odtok, S.molo + 30, []) - mean(0, S.odtok, S.molo + 30, ['zdymadlo']), p = def.velryba.tunnel.paka - 60, b = mean(1, p, S.soutok, []) - mean(1, p, S.soutok, ['skleny']);
  console.log('zdymadlo ušetří', a.toFixed(1), 's, krátký tunel', b.toFixed(1), 's'); assert.ok(a > 0.5 && a < 5 && b > 0.5 && b < 5);
}
// střídavé pásy: zrychluje vždy právě jeden pruh, změna se ohlásí předem; vlna na molu veze auto rychleji
if (run('stroje')) {
  for (const b of def.velryba.belts) {
    const [w, k] = onWay(b.way || 0, (b.a + b.b) / 2), r = k.trk.main, hw = r.hw[r.index(k.ms)], used = new Set();
    for (let t = 0; t < 30; t += 0.05) { const st = laneState(b, t), hit = []; for (let l = 0; l < b.n; l++) { k.d = laneMid(b, l, hw); if ((bayEffect(w.bay, k.trk, k, t)?.speed || 1) > 1.001) hit.push(l); } assert.ok(hit.length <= 1 && (st.on < 0.02 || hit[0] === st.lane), `${b.id} ${t.toFixed(2)}: ${hit}`); used.add(st.lane); if (st.warning) assert.equal(laneState(b, t + st.left + 0.01).lane, st.next); }
    assert.equal(used.size, b.n);
  }
  const ride = (off) => { const [w, k] = onWay(0, S.start + 12, { ai: 0, assist: [false] }), c = w.ctl[0], s0 = k.prog; w.tick = 0; while (!(Math.abs(waveAt(w.bay, w.time) - s0 - off) < 1)) w.tick++; k.vx = k.trk.main.tx[0] * 26; k.vz = k.trk.main.tz[0] * 26; for (let i = 0; i < 120 * 2.5; i++) { Object.assign(c, { gas: 1, steer: 0 }); w.step(); } return k.prog - s0; };
  const on = ride(-3), no = ride(70); console.log('na vlně', on.toFixed(1), 'm, bez vlny', no.toFixed(1), 'm'); assert.ok(on > no + 3, 'vlna nepomáhá');
}
// gejzír vynese auto přes zátoku z každého místa šířky, při každé rychlosti a v každé fázi výtrysku
if (run('gejzir')) for (const v of [6, 14, 22, 30, 38]) for (const d of [-5, 0, 5]) for (const phase of [0.5, 3]) {
  const [w, k] = onWay(0, S.gap - 12, { ai: 0, assist: [false] }), c = w.ctl[0], m = k.trk.main, i = m.index(S.gap - 12); w.tick = Math.round((GEYSER_T * 4 + phase) * 120); place(k, k.trk, S.gap - 12, d); k.dist = S.gap - 12; k.vx = m.tx[i] * v; k.vz = m.tz[i] * v; k.vf = v; let flew = 0, res = 0;
  for (let n = 0; n < 120 * 9 && k.prog < S.dopad + 25; n++) { Object.assign(c, { gas: 1, steer: 0 }); w.step(); if (!k.ground) flew += 1 / 120; if (k.resT > 0) res = 1; }
  assert.ok(flew > 2 && !res && k.prog >= S.dopad + 20, `rychlost ${v}, bok ${d}, fáze ${phase}: let ${flew.toFixed(1)} s, poloha ${k.prog.toFixed(0)}`);
}
// zdymadlo pustí dvě auta, zavře se a po 8 s otevře; páka přehodí vrata autům vzadu
if (run('zavory')) {
  const w = world(4, 0, { skill: 1 }), g = w.ways.gates[0], K = w.karts; w.race.phase = 'race'; w.race.t = 0; w.ai.forEach((a) => { a.only = ['zdymadlo']; });
  K.forEach((k, i) => { place(k, k.trk, S.odtok + 30 - i * 9, 0); k.dist = k.prog; }); const seen = new Set(), lights = []; let shut = 0, open = 0;
  for (let i = 0; i < 120 * 40; i++) { w.step(); K.forEach((k) => { if (k.trk.ribs[k.rib]?.name === 'zdymadlo') seen.add(k.id); }); const l = gateLight(g); if (l !== lights.at(-1)) lights.push(l); if (g.closed && !shut) shut = w.time; if (shut && !g.closed && !open) { open = w.time; break; } }
  assert.equal(seen.size, 2, 'zdymadlem projela ' + seen.size + ' auta'); assert.deepEqual(lights, [0, 1, 2, 0]); assert.ok(Math.abs(open - shut - 8) < 0.1);
  const [w2, k2] = onWay(1, W.gates[1].lever.s - 30), g2 = w2.ways.gates[1], L = W.gates[1].lever; w2.ai[0].only = ['skleny']; const A = {}; let took = false;
  for (let i = 0; i < 120 * 12; i++) { const m = k2.trk.main; if (k2.prog < L.s) { m.at(k2.prog + 8, L.d, A); Object.assign(k2, { yaw: Math.atan2(A.x - k2.x, A.z - k2.z) }); } w2.step(); took ||= k2.trk.ribs[k2.rib]?.name === 'skleny'; }
  assert.ok(g2.closed, 'páka nezabrala'); assert.ok(took, 'auto, které přehodilo páku, má projet samo'); console.log('závora a páka OK');
}
// zavřené ústí je souvislá stěna: auto, které do něj tlačí, zůstane na otevřené cestě a nezasekne se
if (run('vjezdy')) {
  for (const way of [0, 1, 2]) for (const steer of [-1, -0.5, 0.5, 1]) for (const cls of [0, 3]) {
    const [w, k] = onWay(way, S.tocna - 20, { ai: 0, assist: [false] }, cls), c = w.ctl[0], P = k.prog, A = {}; let far = 0;
    for (let i = 0; i < 120 * 14; i++) { const near = k.prog > S.fork - 20 && k.prog < S.fork + 60; k.trk.main.at(k.prog + 14, 0, A); const e = Math.atan2(A.x - k.x, A.z - k.z) - k.yaw; Object.assign(c, { gas: 1, steer: near ? steer : Math.max(-1, Math.min(1, -3 * Math.atan2(Math.sin(e), Math.cos(e)))) }); w.step();
      assert.equal(k.trk.way, way); if (k.ground && k.rib === 0) assert.ok(Math.abs(k.d) < k.trk.main.hw[k.trk.main.index(k.prog)] + 0.6); far = Math.max(far, k.prog); }
    assert.ok(far > S.fork + 90, `${NAMES[way]}, řízení ${steer}, třída ${cls}: uvázl na ${far.toFixed(0)}`);
  }
  console.log('zavřené vjezdy OK');
}
// návrat na trať vrátí auto na jeho cestu
if (run('navraty')) for (const way of [0, 1, 2]) { const [w, k] = onWay(way, 600); for (let i = 0; i < 240; i++) w.step(); const m = k.trk.main, A = {}; rescue(k, k.trk, TUNE); m.at(k.prog, 0, A); assert.ok(Math.hypot(k.x - A.x, k.y - A.y, k.z - A.z) < 1.5); assert.equal(k.trk.way, way); }
if (run('deti')) for (const steer of [-1, 0, 1]) {
  const w = world(1, 0, { ai: 0, laps: 3, assist: [true], autoGas: [true], easyTurn: [true] }), k = w.karts[0], c = w.ctl[0], ways = new Set(); let res = 0, p = 0;
  for (let i = 0; i < 120 * 560 && w.race.phase !== 'done'; i++) { c.steer = steer * (Math.floor(i / 240) % 2 ? 1 : -1); c.gas = 1; w.step(); if (k.resT > p + 0.5) { res++; console.log('  návrat', k.prog.toFixed(0), 'cesta', k.trk.way); } p = k.resT; ways.add(k.trk.way); }
  assert.equal(w.race.phase, 'done', 'dítě nedojelo, stojí na ' + k.prog.toFixed(0)); assert.equal(ways.size, 3); assert.ok(res <= 1, 'návratů ' + res); console.log('dítě, řízení', steer, w.race.t.toFixed(0), 's OK');
}
if (run('zavody')) for (const cls of [0, 1, 2, 3]) {
  const w = world(8, cls, { items: 2, fish: true, skill: 0.6 }), M = w.ways, p = w.karts.map(() => 0), seen = w.karts.map(() => new Set()); let res = 0;
  for (let i = 0; i < 120 * 420 && w.race.phase !== 'done'; i++) { w.step(); w.karts.forEach((k, j) => { if (k.resT > p[j] + 0.5) res++; p[j] = k.resT; if (k.prog > 600 && k.prog < 620) seen[j].add(k.trk.way); if (k.prog > W.hold + 5 && k.prog < W.merge - 5) assert.equal(k.trk.way, M.way, 'auto na cestě, která už je přesunutá'); }); }
  assert.equal(w.race.phase, 'done'); assert.ok(seen.every((s) => s.size === 3), 'každý má projet všechny tři cesty'); assert.ok(res <= 5, 'návratů ' + res); console.log('závod, třída', cls, w.race.t.toFixed(0), 's, návratů', res, 'OK');
}
if (run('zaznam')) {
  const drive = (o) => { const w = world(4, 1, { ai: 3, items: 2, fish: true, laps: 1, ...o }); for (let i = 0; i < 120 * 70; i++) { Object.assign(w.ctl[0], { gas: 1, steer: Math.sin(i / 90) * 0.6, brake: 0 }); w.step(); } return w; };
  const a = drive({ record: true }), b = drive({ replay: a.rec }); assert.deepEqual(a.karts.map((k) => [k.x, k.z, k.dist]), b.karts.map((k) => [k.x, k.z, k.dist])); console.log('záznam OK');
}
// ruční jízda: skok z každé rampy při různé rychlosti, poloze a úhlu ani divoké řízení nesmí dostat auto z trati
if (run('skoky')) {
  const w = world(1, 3, { ai: 0, assist: [false], laps: 99 }), k = w.karts[0], c = w.ctl[0]; w.race.phase = 'race'; let n = 0, r = 12345; const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
  const go = (way, s, d, a, v, boost, T, steer) => { w.race.t = 0; w.ways.way = w.ways.want = w.ways.lap = way; k.trk = w.ways.V.get(way, 0); place(k, k.trk, s, d); k.dist = k.prog = s; k.resT = 0; const m = k.trk.main, i = m.index(s); k.yaw = Math.atan2(m.tx[i], m.tz[i]) + a; k.vx = Math.sin(k.yaw) * v; k.vz = Math.cos(k.yaw) * v; k.vf = v; k.boostT = boost; n++; let st = 0;
    for (let q = 0; q < 120 * T; q++) { if (steer && q % 30 === 0) st = rnd() * 2 - 1; Object.assign(c, { gas: 1, steer: st, brake: 0 }); w.step(); assert.ok(!(k.resT > 0), `${NAMES[way]}: z s ${s.toFixed(0)}, bok ${d.toFixed(1)}, úhel ${a.toFixed(2)}, rychlost ${v.toFixed(0)} auto vypadlo z trati`); } };
  for (const o of def.objects) if (o.t === 'ramp') for (const v of [20, 38]) for (const d of [-4, 0, 4]) for (const a of [-0.3, 0, 0.3]) for (const b of [0, 1.5]) go(o.way || 0, o.s - 14, d, a, v, b, 2.5, false);
  for (const way of [0, 1, 2]) { const m = w.ways.V.get(way, 0).main; for (let s = 7; s < m.len - 5; s += 24) { const i = m.index(s); if (!m.gap[i] && !(s > S.gap - 14 && s < S.gap + 1)) go(way, s, (rnd() * 2 - 1) * (m.hw[i] - 1.5), (rnd() * 2 - 1) * 0.7, 20 + rnd() * 18, rnd() < 0.4 ? 1.5 : 0, 3, true); } }
  console.log('skoky a divoká jízda OK,', n, 'jízd');
}
// v jízdním prostoru nestojí žádný model; výjimky: co se vyřízne až při vykreslení, co se má projet, světelná záře a lucerny nad autem
for (const way of [0, 1, 2]) if (run('scena') || only === 'scena-' + way) {
  const { intrusions } = await import('./propast-scena.js'), { buildWhaleBay } = await import('../js/render/velryba.js'), t = world(1, 0).track, root = buildWhaleBay(t, 'high', {}, {}, true);
  root.userData.flow(100, null, { time: 100, ways: { movedAt: 0, prev: way, way, want: way, gates: [] }, karts: [] }); root.updateMatrixWorld(true); const hidden = []; root.traverse((o) => { let on = true; for (let p = o; p; p = p.parent) on &&= p.visible; if (!on && o.isMesh) hidden.push(o); }); hidden.forEach((o) => o.parent.remove(o));
  const cut = /^(Záře|Paprsek majáku|Kornout víru|Velryba(kuze|nitro|dil)|Jazyk|Hrdlo|Sklo tunelu|Hladina|Vlna|Gejzír|Kapky gejzíru|Pás .*|Proud ve skluzu)$/, pad = W.gates[1].lever.s;
  const bad = intrusions(root, t.variants.full(way)).filter((h) => !(cut.test(h.name) || /^(Okraj|Kuličky okrajů)$/.test(h.name) && h.deep < 1.4 || h.deep < 1.1 && h.h0 > 3.3 || way === 1 && !h.name && Math.abs(h.s - pad) < 4));
  assert.equal(bad.length, 0, `${NAMES[way]}: v jízdním prostoru\n` + bad.slice(0, 20).map((h) => `  ${h.name || 'bez jména'} – ${h.rib} s ${h.s}, výš ${h.h0.toFixed(1)}–${h.h1.toFixed(1)} m, ${h.deep.toFixed(1)} m od okraje`).join('\n')); console.log(NAMES[way], 'jízdní prostor volný OK');
}
console.log('OK');
