// Půlnoční symfonie: tvar, stroje v rytmu a jízda. Spuštění: node tests/symfonie.js [tvar|pasy|fanfara|bubny|metronom|deti|zavody|zaznam|skoky|scena]
import assert from 'node:assert/strict';
import def from '../tracks/pulnocni-symfonie.js';
import { World } from '../js/sim/world.js';
import { place } from '../js/sim/kart.js';
import { TUNE } from '../js/sim/tune.js';
import { laneState, laneMid } from '../js/sim/velryba.js';
import { songEffect, FAN_T, drumPhase, DRUM_T } from '../js/sim/symfonie.js';

const only = process.argv[2], run = (n) => !only || only === n, D = def.symfonie, S = D.marks;
const world = (n, cls, o = {}) => new World(def, n, TUNE, cls, { race: true, ai: n, laps: 3, seed: 5, ...o });
const at = (s, o = {}, cls = 0, d = 0, v = 0) => { const w = world(1, cls, { laps: 99, ai: 0, assist: [false], ...o }), k = w.karts[0], m = w.track.main, i = m.index(s); w.race.phase = 'race'; w.race.t = 0; place(k, w.track, s, d); k.dist = s; k.vx = m.tx[i] * v; k.vz = m.tz[i] * v; k.vf = v; return [w, k, w.ctl[0]]; };

if (run('tvar')) {
  const m = world(1, 0).track.main; let sl = 0, sp = 1e9; for (let i = 0; i < m.segs; i++) if (!m.gap[i]) { if (Math.abs(m.ty[i]) > sl) { sl = Math.abs(m.ty[i]); sp = m.s[i]; } }
  console.log('kolo', m.len.toFixed(0), 'm, největší sklon', sl.toFixed(3), 'na', sp.toFixed(0)); console.log(Object.entries(S).map(([k, v]) => k + ' ' + v.toFixed(0)).join(', ')); assert.ok(sl < 0.2);
}
// v každém okamžiku zrychluje nejvýš jeden pruh klapek a strun
if (run('pasy')) for (const b of D.belts) { const [w, k] = at((b.a + b.b) / 2), hw = w.track.main.hw[w.track.main.index(k.ms)], used = new Set(); for (let t = 0; t < 40; t += 0.05) { const st = laneState(b, t), hit = []; for (let l = 0; l < b.n; l++) { k.d = laneMid(b, l, hw); if ((songEffect(w.song, w.track, k, t)?.speed || 1) > 1.001) hit.push(l); } assert.ok(hit.length <= 1 && (st.on < 0.02 || hit[0] === st.lane)); used.add(st.lane); } assert.equal(used.size, b.n); }
// ústí tuby vystřelí auto na housle z každého místa šířky, při každé rychlosti a v každé fázi fanfáry
if (run('fanfara')) for (const v of [5, 14, 22, 30, 40]) for (const d of [-5, 0, 5]) for (const phase of [0.5, 3]) {
  const [w, k, c] = at(S.hrana - 14, {}, 0, d, v); w.tick = Math.round((FAN_T * 4 + phase) * 120); let flew = 0, res = 0, top = 0;
  for (let n = 0; n < 120 * 9 && k.prog < S.dopad + 25; n++) { Object.assign(c, { gas: 1, steer: 0 }); w.step(); if (!k.ground) flew += 1 / 120; if (k.resT > 0) res = 1; top = Math.max(top, k.y); }
  if (d === 0) console.log('rychlost', v, 'fáze', phase, 'let', flew.toFixed(1), 's, vrchol', top.toFixed(0)); assert.ok(flew > 1.6 && !res && k.prog >= S.dopad + 20, `rychlost ${v}, bok ${d}, fáze ${phase}: let ${flew.toFixed(1)} s, poloha ${k.prog.toFixed(0)}`);
}
// buben vymrští auto jen při úderu a auto dopadne zpátky na trať
if (run('bubny')) { let hops = 0; for (let i = 0; i < 3; i++) for (const v of [16, 28, 40]) for (let p = 0; p < 1; p += 0.125) { const [w, k, c] = at(S['buben' + i] - 16, {}, 1, (p - 0.4) * 9, v); w.tick = Math.round((20 + p * DRUM_T) * 120); for (let n = 0; n < 240; n++) { Object.assign(c, { gas: 1, steer: 0 }); w.step(); assert.ok(!(k.resT > 0), `buben ${i}, rychlost ${v}`); } if (k.drumT > 0) hops++; } console.log('odrazů', hops, 'z 72'); assert.ok(hops > 24 && hops < 72); }
// počítačoví jezdci se kyvadlu vyhýbají, čelní náraz auto zastaví
if (run('metronom')) { let hit = 0; const N = 24; for (let i = 0; i < N; i++) { const [w, k] = at(S.metronom - 45, { ai: 1, skill: 0.8 }, 1, 0, 26); w.tick = Math.round((40 + i / N * 4) * 120); for (let n = 0; n < 300; n++) { w.step(); if (k.hitV > 6) { hit++; break; } } } console.log('nárazů do kyvadla', hit, 'z', N); assert.ok(hit < N * 0.35); }
if (run('deti')) for (const steer of [-1, 0, 1]) {
  const w = world(1, 0, { ai: 0, assist: [true], autoGas: [true], easyTurn: [true] }), k = w.karts[0], c = w.ctl[0]; let res = 0, p = 0;
  for (let i = 0; i < 120 * 500 && w.race.phase !== 'done'; i++) { c.steer = steer * (Math.floor(i / 240) % 2 ? 1 : -1); c.gas = 1; w.step(); if (k.resT > p + 0.5) { res++; console.log('  návrat', k.prog.toFixed(0)); } p = k.resT; }
  assert.equal(w.race.phase, 'done', 'dítě nedojelo, stojí na ' + k.prog.toFixed(0)); assert.ok(res <= 1, 'návratů ' + res); console.log('dítě, řízení', steer, w.race.t.toFixed(0), 's OK');
}
if (run('zavody')) for (const cls of [0, 1, 2, 3]) {
  const w = world(8, cls, { items: 2, fish: true, skill: 0.6 }), p = w.karts.map(() => 0); let res = 0, xyl = 0; const where = [];
  for (let i = 0; i < 120 * 420 && w.race.phase !== 'done'; i++) { w.step(); w.karts.forEach((k, j) => { if (k.resT > p[j] + 0.5) { res++; where.push(k.prog.toFixed(0)); } p[j] = k.resT; if (k.rib > 0 && w.track.ribs[k.rib].name === 'xylofon') xyl++; }); }
  assert.equal(w.race.phase, 'done'); assert.ok(xyl > 0, 'zkratkou nikdo nejel'); console.log('závod, třída', cls, w.race.t.toFixed(0), 's, návratů', res, where.join(' ')); assert.ok(res <= 5);
}
if (run('zaznam')) { const drive = (o) => { const w = world(4, 1, { ai: 3, items: 2, fish: true, laps: 1, ...o }); for (let i = 0; i < 120 * 60; i++) { Object.assign(w.ctl[0], { gas: 1, steer: Math.sin(i / 90) * 0.6, brake: 0 }); w.step(); } return w; }, a = drive({ record: true }), b = drive({ replay: a.rec }); assert.deepEqual(a.karts.map((k) => [k.x, k.z, k.dist]), b.karts.map((k) => [k.x, k.z, k.dist])); }
// divoká ruční jízda z každého místa nesmí dostat auto z trati
if (run('skoky')) {
  const w = world(1, 3, { ai: 0, assist: [false], laps: 99 }), k = w.karts[0], c = w.ctl[0], m = w.track.main; w.race.phase = 'race'; let n = 0, r = 12345; const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let q = 0; q < 4; q++) for (let s = 7; s < m.len - 5; s += 13) { const i = m.index(s); if (m.gap[i] || (s > S.hrana - 10 && s < S.hrana + 1)) continue; const d = (rnd() * 2 - 1) * (m.hw[i] - 1.5), a = (rnd() * 2 - 1) * 0.7, v = 20 + rnd() * 18; w.race.t = 0; place(k, w.track, s, d); k.dist = s; k.resT = 0; k.yaw = Math.atan2(m.tx[i], m.tz[i]) + a; k.vx = Math.sin(k.yaw) * v; k.vz = Math.cos(k.yaw) * v; k.vf = v; k.boostT = rnd() < 0.4 ? 1.5 : 0; n++; let st = 0;
    for (let e = 0; e < 360; e++) { if (e % 30 === 0) st = rnd() * 2 - 1; Object.assign(c, { gas: 1, steer: st, brake: 0 }); w.step(); assert.ok(!(k.resT > 0), `z s ${s.toFixed(0)}, bok ${d.toFixed(1)}, úhel ${a.toFixed(2)}, rychlost ${v.toFixed(0)} auto vypadlo z trati na ${k.prog.toFixed(0)}`); } }
  console.log('divoká jízda OK,', n, 'jízd');
}
// v jízdním prostoru nestojí žádný model; výjimky: co se má projet (vlny, kužely, blány) a kyvadlo, které je skutečnou překážkou
if (run('scena')) {
  const { intrusions } = await import('./propast-scena.js'), { buildSymphony } = await import('../js/render/symfonie.js'), w = world(1, 0), root = buildSymphony(w.track, 'high', {}, true);
  let tris = 0; root.traverse((o) => { if (o.isMesh) { const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); for (const a of Object.values(g.attributes)) for (let i = 0; i < a.array.length; i++) assert.ok(Number.isFinite(a.array[i]), 'vadné číslo v ' + o.name); } });
  root.getObjectByName('Zrcadlo').removeFromParent(); const pass = /^(Obloha|Hladina jezera|Kužel světla|Tónový kruh|Blána|Tuba|Gramofonová deska|Kyvadlo|Závaží kyvadla|Žárovky)$/;
  for (const t of [100, 100.5, 101, 101.7, 102.6, 103.3]) { root.userData.flow(t, null, { time: t, karts: [], props: w.props, track: w.track }); root.updateMatrixWorld(true);
    const bad = intrusions(root, w.track).filter((h) => !(pass.test(h.name) || /^(Okraj|Kuličky okrajů)$/.test(h.name) && h.deep < 1.4 || h.deep < 1.1 && h.h0 > 3.3)); assert.equal(bad.length, 0, `čas ${t}: v jízdním prostoru\n` + bad.slice(0, 20).map((h) => `  ${h.name || 'bez jména'} – ${h.rib} s ${h.s}, výš ${h.h0.toFixed(1)}–${h.h1.toFixed(1)} m, ${h.deep.toFixed(1)} m od okraje`).join('\n')); if (t > 100) break; }
  const low = buildSymphony(w.track, 'low', {}, true); let l = 0; low.traverse((o) => { if (o.isMesh) { const g = o.geometry; l += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } }); console.log('trojúhelníků', Math.round(tris), 'nízká', Math.round(l)); assert.ok(l < 260000);
}
console.log('OK');
