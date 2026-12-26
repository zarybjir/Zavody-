// ---------- Světelné pruhy starších tratí ----------
import { test, ok, run } from './lib.js';
import { TUNE as T } from '../js/sim/tune.js';
import { Track } from '../js/sim/track.js';
import { World } from '../js/sim/world.js';
import { place } from '../js/sim/kart.js';
import { longCourse } from '../js/sim/long-course.js';
import { compileLanes, laneEffect, laneAim, stripAt, LANE_T } from '../js/sim/pruhy.js';
import { laneState, laneMid } from '../js/sim/velryba.js';
import louka from '../tracks/piskotova-louka.js';
import mesto from '../tracks/bonbonove-mesto.js';
import sopka from '../tracks/cokoladova-sopka.js';
import spirala from '../tracks/cokoladova-spirala.js';
import kanon from '../tracks/cokoladovy-kanon.js';
import hora from '../tracks/cukrova-hora.js';
import vata from '../tracks/cukrova-vata.js';
import motyl from '../tracks/malinovy-motyl.js';
import pernik from '../tracks/pernikove-mestecko.js';
import cukrovar from '../tracks/duhovy-cukrovar.js';

const OLD = [louka, mesto, sopka, spirala, kanon, hora, vata, motyl, pernik];

test('světelné pruhy: na dlouhém okruhu je má každá starší trať a nic na nich nestojí', () => {
  ok(compileLanes(new Track(cukrovar)) === null, 'cukrovar má vlastní pásy');
  for (const def of OLD) {
    const w = new World(longCourse(def), 2), M = w.lanes, m = w.track.main; ok(M && M.belts.length >= 1 && M.belts.length <= 3, def.id + ': pruhy chybí');
    for (const b of M.belts) {
      ok(b.b - b.a >= 54 && b.b - b.a <= 130, def.id + ': délka ' + (b.b - b.a)); ok(b.a > 70 && b.b < m.len - 40, def.id + ': pruhy u startu');
      for (const p of standing(w)) ok(p.s < b.a - 6 || p.s > b.b + 6, def.id + ': překážka v pruzích u ' + p.s.toFixed());
      for (const p of w.track.pads) ok(p.rib !== 0 || p.s1 < b.a || p.s0 > b.b, def.id + ': pruhy přes zrychlovací pás');
      for (const d of w.devices) for (let s = b.a; s <= b.b; s += 4) { const q = m.at(s, 0, {}); ok(Math.hypot(q.x - d.x, q.z - d.z) > 9, def.id + ': odrážeč v pruzích'); }
      for (let i = m.index(b.a); i < m.index(b.b); i++) ok(!m.gap[i] && m.surf[i] === 0, def.id + ': pruhy na mezeře nebo ledu');
    }
  }
});
const standing = (w) => w.props.list.filter((p) => p.hs === p.hs && p.K && Number.isFinite(p.hd) && p.hs > 0).map((p) => ({ s: p.hs }));

test('světelné pruhy: rozsvícený pruh zrychluje, ostatní ne a pořadí se střídá', () => {
  const w = new World(louka, 1), M = w.lanes, m = w.track.main, b = M.belts[0], s = (b.a + b.b) / 2, k = w.karts[0], hw = m.hw[m.index(s)], seen = new Set();
  for (let t = LANE_T / 2; t < LANE_T * 4; t += LANE_T) { const st = laneState(b, t); seen.add(st.lane);
    for (let l = 0; l < 3; l++) { place(k, w.track, s, laneMid(b, l, hw)); k.ground = true; k.rib = 0; k.ms = s; k.d = laneMid(b, l, hw); const e = laneEffect(M, w.track, k, t); ok(l === st.lane ? e && e.speed > 1.1 && e.force > 5 : e === null, 'pruh ' + l + ' v čase ' + t); }
    ok(Math.abs(laneAim(M, w.track, k, t, 0.8) - laneMid(b, st.lane, hw)) < 1e-6 && Number.isNaN(laneAim(M, w.track, k, t, 0.2)), 'cíl počítačového jezdce'); }
  ok(seen.size === 3, 'vystřídají se tři pruhy'); ok(!stripAt(M, b.a - 30), 'mimo úsek pruhy nejsou');
});

test('světelné pruhy: soupeři je používají a kola nejsou pomalejší', () => {
  const go = (on) => { const w = new World(motyl, 6, undefined, 1, { ai: 6, skill: 0.7, race: true, laps: 1, seed: 5 }); if (!on) w.lanes = null; let lit = 0, all = 0;
    for (let i = 0; i < 120 * 110 && w.race.phase !== 'done'; i++) { w.step(); if (on) for (const k of w.karts) if (k.rib === 0 && k.ground && stripAt(w.lanes, k.ms)) { all++; if (laneEffect(w.lanes, w.track, k, w.time)) lit++; } }
    return { t: w.race.info.reduce((a, r) => a + r.time, 0) / 6, share: lit / all, laps: w.race.info.every((r) => r.laps >= 1) }; };
  const a = go(true), b = go(false); ok(a.laps && b.laps, 'závod nedojel'); ok(a.share > 0.45, 'soupeři v rozsvíceném pruhu jen ' + a.share.toFixed(2)); ok(a.t < b.t + 0.5, 'kola jsou pomalejší: ' + a.t.toFixed(1) + ' proti ' + b.t.toFixed(1));
});

// různé tempo zatáčení: skoky se trefí pokaždé v jiném úhlu a rychlosti
for (const def of [sopka, vata, motyl, spirala]) test('asistent: ani po šikmém skoku nedopadne vedle silnice – ' + def.name, () => {
  for (const p of [1.5, 2.5, 3.5, 4]) { const w = new World(def, 1, T, 1, { assist: [true] }); let off = 0; run(w, 40, (k, c, t) => { c.gas = 1; c.steer = Math.floor(t / p) % 2 ? -1 : 1; }, (k) => { if (k.ground && k.rib < 0) off++; }); ok(off === 0, `tempo ${p} s: kroků mimo silnici ${off}`); }
});
