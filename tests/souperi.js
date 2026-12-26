// Zvuky soupeřů a varování před klubíčkem.
import { test, ok, near, flatTrack } from './lib.js';
import { World } from '../js/sim/world.js';
import { TUNE } from '../js/sim/tune.js';
import { STEP } from '../js/core/loop.js';
import { threat } from '../js/sim/hrozba.js';
import { loud, makeRivals, relative, VOICES } from '../js/audio/souperi.js';
import louka from '../tracks/piskotova-louka.js';

const auto = (o) => ({ x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, resT: 0, safeT: 0, shield: 0, item: 0, id: 0, ...o });
test('hrozba: směr, vzdálenost, štít a cizí cíl', () => {
  const k = auto({ vz: 20 }), o = auto({ id: 1, z: 200 }), ball = { type: 'ball', owner: 2, arm: 0, x: -8, y: 0, z: -30, vx: 0, vz: 34 }, w = { karts: [k, o], items: { ents: [ball] } };
  let h = threat(w, k); ok(h && h.back && h.side > 0.2, 'zezadu zprava: ' + JSON.stringify(h)); near(h.d, Math.hypot(8, 30), 'vzdálenost'); ok(h.eta > 1.5 && h.eta < 3, 'čas ' + h.eta); ok(!h.safe, 'bez štítu');
  ball.x = 8; ok(threat(w, k).side < -0.2, 'zleva'); k.item = 4; ok(threat(w, k).safe, 'štít v ruce'); k.item = 0; k.safeT = 1; ok(!threat(w, k), 'nezranitelné auto'); k.safeT = 0;
  ball.vz = 15; ok(!threat(w, k), 'pomalejší klubíčko'); ball.vz = 34; o.z = -10; ok(!threat(w, k), 'míří na bližší auto'); o.z = 200; ball.z = -80; ok(!threat(w, k), 'mimo dohled');
  ball.z = 30; ball.vz = -22; ok(!threat(w, k).back, 'zepředu'); ball.type = 'pud'; ok(!threat(w, k), 'past není střela'); ok(!threat({ karts: [k], items: null }, k), 'bez předmětů');
});
test('hrozba: zásahu klubíčkem v závodě předchází varování', () => {
  let hits = 0, warned = 0, early = 0;
  for (const seed of [1, 2]) {
    const w = new World(louka, 8, TUNE, 0, { ai: 8, race: true, laps: 1, seed, skill: 0.6, items: 3 }), first = w.karts.map(() => -1);
    while (w.race.phase !== 'done' && w.time < 200) {
      if (w.tick % 480 === 0) for (const k of w.karts) if (!k.item && !(k.itemT > 0)) { k.item = 3; k.itemAge = 0; }   // víc klubíček než v běžném závodě
      const balls = new Map(w.items.ents.filter((e) => e.type === 'ball').map((e) => [e.id, e]));
      w.karts.forEach((k, i) => { if (threat(w, k)) { if (first[i] < 0) first[i] = w.time; } else first[i] = -1; });
      const was = w.karts.map((k) => k.hits || 0); w.step();
      const left = new Set(w.items.ents.map((e) => e.id)); for (const e of balls.values()) if (!left.has(e.id)) w.karts.forEach((k, i) => { if ((k.hits || 0) > was[i] && Math.hypot(k.x - e.x, k.z - e.z) < 3) { hits++; if (first[i] >= 0) { warned++; if (w.time - first[i] > 0.4) early++; } } });
    }
  }
  if (process.env.V) console.log({ hits, warned, early });
  ok(hits > 5, 'zásahů ' + hits); ok(warned / hits > 0.9, `varování ${warned}/${hits}`); ok(early / hits > 0.6, `s předstihem ${early}/${hits}`);
});
test('soupeři: strana, hlasitost a nejvýš tři motory', () => {
  const k = auto({}), r = relative(k, auto({ x: -10, z: 0, vx: 5 })); ok(r.side === 1 && Math.abs(r.ahead) < 1e-9 && r.close > 0, 'vpravo a blíží se ' + JSON.stringify(r));
  ok(loud(0) === 1 && loud(50) === 0 && loud(10) > loud(20), 'útlum');
  const par = () => ({ value: 0, setTargetAtTime(v) { this.value = v; } }), node = () => ({ frequency: par(), gain: par(), pan: par(), connect() {}, start() {} }), log = [];
  const S = { count: {}, gEng: {}, ctx: { state: 'running', currentTime: 0, createOscillator: node, createBiquadFilter: node, createGain: node, createStereoPanner: node }, sample: (...a) => log.push(a), voice() {}, swish: (...a) => log.push(['swish', ...a]), tone: (...a) => log.push(['tone', ...a]) };
  const w = new World(flatTrack(), 6, TUNE, 0, {}), M = makeRivals(S); w.karts.forEach((o, i) => { o.x = i * 3; o.z = 0; o.yaw = 0; });
  const go = (run = true) => { S.ctx.currentTime += 1; M.frame(w, 1, run); }; go(); go(); ok(M.voices.length === VOICES && M.voices.map((v) => v.id).sort().join() === '1,2,3', 'nejbližší tři: ' + M.voices.map((v) => v.id));
  ok(M.voices.every((v) => v.out.gain.value > 0 && v.pan.pan.value < 0), 'slyšet zleva'); go(false); ok(M.voices.every((v) => v.out.gain.value === 0), 'v pauze ticho');
  w.karts[1].spinT = 1; go(); ok(log.some((a) => a[0] === 'zasah' && a[1] > 0.2 && a[3] < 0), 'zásah soupeře'); w.karts.forEach((o, i) => { if (i) o.z = 500; }); go(); ok(M.voices.every((v) => v.out.gain.value === 0), 'daleko ticho');
  w.items = { ents: [{ type: 'ball', owner: 3, arm: 0, x: 0, y: 0, z: -20, vx: 0, vz: 30 }] }; go(); ok(S.count.hrozba === 1, 'pípnutí');
});
