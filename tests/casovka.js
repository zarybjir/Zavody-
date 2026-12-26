// Časovka: záznam jízdy, duchové medailí, oddělenost od světa hráče a ukládání.
import { test, ok } from './lib.js';
import { World } from '../js/sim/world.js';
import { TUNE } from '../js/sim/tune.js';
import { LAPS, MEDALS, Run, Trial } from '../js/sim/casovka.js';
import { Trials } from '../js/core/duchove.js';
import symfonie from '../tracks/pulnocni-symfonie.js';
import louka from '../tracks/piskotova-louka.js';

const eq = (a, b) => ok(a === b, a + ' místo ' + b);
const drive = (def, skill, opts, track) => { const w = new World(def, 1, TUNE, 1, { track, ai: 1, race: true, laps: LAPS, skill, seed: 3, catchup: 0 }), t = opts && new Trial(w, opts); while (w.race.phase !== 'done') { w.step(); t?.step(); } return { w, t }; };
const memory = (limit = Infinity) => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), removeItem: (k) => m.delete(k), setItem(k, v) { let n = v.length; for (const [a, b] of m) if (a !== k) n += b.length; if (n > limit) throw new Error('plno'); m.set(k, v); } }; };

for (const def of [symfonie, louka]) test('časovka: medaile jsou odstupňované a duchové neovlivní hráče – ' + def.id, () => {
  const { w, t } = drive(def, 0.6, {}), r = t.finish(), T = t.rivals.map((m) => m.time);
  ok(T[0] > T[1] + 1 && T[1] > T[2] + 1, 'časy ' + T.join(' / ')); eq(drive(def, 0.6, null, w.track).w.race.info[0].time, r.time);
  eq(r.medal, t.rivals.filter((m) => r.time <= m.time).length); eq(t.ghosts.map((g) => g.name).join(), 'Bronz');
  const k = w.karts[0], o = {}; t.run.pose(t.run.end, o); ok(Math.hypot(o.x - k.x, o.y - k.y, o.z - k.z) < 4, 'konec záznamu odpovídá cíli');
  let last = null; for (let s = 1; s < t.run.end - 1; s += 1 / 60) { t.run.pose(s, o); if (last && !o.hidden && !last.hidden) ok(Math.hypot(o.x - last.x, o.y - last.y, o.z - last.z) < 1.6, 'plynulý pohyb v čase ' + s.toFixed(2)); last = { ...o }; }
  // stejná jízda proti vlastnímu záznamu: rozdíl je po celou dobu nulový
  const own = { run: Run.unpack(t.run.pack()), time: r.time, look: 0, car: 0 }, a = new World(def, 1, TUNE, 1, { track: w.track, ai: 1, race: true, laps: LAPS, skill: 0.6, seed: 3, catchup: 0 }), b = new Trial(a, { own, medal: 3 });
  eq(b.ghosts.map((g) => g.name).join(), 'Rekord'); while (a.race.phase !== 'done') { a.step(); b.step(); const g = b.gap(b.ghosts[0]); if (g !== null && a.race.t > 2) ok(Math.abs(g) < 0.16, 'rozdíl ' + g + ' v čase ' + a.race.t); }
});
test('časovka: výběr duchů podle nastavení', () => {
  const w = new World(symfonie, 1, TUNE, 1, { race: true, laps: LAPS }), own = { run: new Run([1, 2]), time: 9, look: 0, car: 0 }, names = (medal, show, o = own) => new Trial(w, { own: o, medal, show }).ghosts.map((g) => g.name).join();
  eq(names(0, 'oba', null), 'Bronz'); eq(names(1, 'oba'), 'Stříbro,Rekord'); eq(names(3, 'oba'), 'Rekord'); eq(names(3, 'medaile'), 'Zlato'); eq(names(2, 'rekord'), 'Rekord'); eq(names(0, 'zadny'), ''); eq(MEDALS.length, 3);
});
test('časovka: ukládání času, medaile a záznamu', () => {
  const st = memory(), T = new Trials(st), cfg = { track: 'a', course: 'long', cls: 1 }, run = new Run(Array.from({ length: 27 }, (_, i) => i * 300 - 4000));
  eq(T.own(cfg, 100), null); ok(T.save(cfg, 100, { time: 50, medal: 2 }, run, 3, 4).includes('Nový rekord')); eq(T.save(cfg, 100, { time: 60, medal: 1 }, run, 1, 1), '');
  const U = new Trials(st), o = U.own(cfg, 100); eq(o.time, 50); eq(o.medal, 2); eq(o.look, 3); eq(o.car, 4); eq(o.run.d.join(), run.d.join()); eq(U.own(cfg, 140).run, null);
  U.save(cfg, 100, { time: 70, medal: 3 }, run, 1, 1); eq(new Trials(st).get(cfg).medal, 3); eq(new Trials(st).get(cfg).time, 50);
  st.m.set('zavody.casovka.v1', '[1'); eq(new Trials(st).get(cfg).time, 0); eq(Run.unpack('nesmysl!'), null); eq(Run.unpack(btoa('abc')), null);
  // plné uložiště odstraní nejstarší záznam, časy zůstanou
  const small = memory(700), V = new Trials(small), long = new Run(Array(90).fill(7)); for (const [i, id] of ['a', 'b', 'c', 'd'].entries()) { V.save({ ...cfg, track: id }, 100, { time: 50 + i, medal: 1 }, long, 0, 0); V.rows[id + '/long/1'].at = i + 1; }
  eq(V.get({ ...cfg, track: 'a' }).time, 50); ok(small.m.has('zavody.duch.v1/d/long/1') && !small.m.has('zavody.duch.v1/a/long/1'), [...small.m.keys()].join());
  ok(new Trials({ getItem: () => null, setItem() { throw new Error(); }, removeItem() {} }).save(cfg, 1, { time: 5, medal: 0 }, run, 0, 0).includes('Uloženo jen'));
});
