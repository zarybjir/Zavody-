// Přenos záznamu: data kamer pro každou trať, střídání záběrů s autem v dohledu a svět očima sledovaného auta (simulaci nemění).
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { World } from '../js/sim/world.js';
import { TUNE } from '../js/sim/tune.js';
import { longCourse } from '../js/sim/long-course.js';
import { Director, RIDES, MODES, STATION } from '../js/render/rezie.js';
import { CAMERAS } from '../js/render/kamery-data.js';
import { lens, Broadcast, SPEEDS } from '../js/ui/prenos.js';

const only = process.argv[2], tracks = readdirSync(new URL('../tracks/', import.meta.url)).map((f) => f.replace('.js', '')).filter((id) => id !== 'zkusebni');
let shots = 0;
for (const id of tracks) if (!only || id === only) for (const course of ['classic', 'long']) {
  const base = (await import(`../tracks/${id}.js`)).default; if (base.single && course === 'classic') continue;
  const def = course === 'long' ? longCourse(base) : base, D = CAMERAS[def.id + (course === 'long' ? '+' : '')]; assert(D, 'data ' + id + ' ' + course);
  if (!only && course === 'long' && !base.single) { assert(D.trat.length > 5); continue; }   // jízda na dlouhé verzi jen na vyžádání
  const w = new World(def, 3, TUNE, 1, { race: true, laps: 1, ai: 3, skill: 1, seed: 4, items: 0 }), L = w.track.main.len, d = new Director(w.track, course, w.props.list), k = w.karts[0], cut = [];
  assert.equal(D.jizda.length, Math.ceil(L / STATION), 'data neodpovídají délce tratě ' + id); assert(D.trat.every((c) => c[0] >= 0 && c[0] < L && c[1] < L + 1 && c.every(Number.isFinite)));
  let old = null, at = 0, far = 0, none = 0, n = 0;
  while (w.race.t < 40) {
    for (let i = 0; i < 4; i++) w.step(); if (w.race.t < 0) continue;
    const o = d.frame(k, k, k.yaw, 4 / 120); n++; if (!o) { none++; continue; }
    for (const v of ['x', 'y', 'z', 'tx', 'ty', 'tz', 'fov']) assert(Number.isFinite(o[v]), v);
    far = Math.max(far, Math.hypot(o.x - k.x, o.z - k.z)); assert(o.fov >= 13 && o.fov <= 66); if (d.shot !== old) { cut.push(w.race.t - at); at = w.race.t; old = d.shot; }
  }
  assert(cut.length > 5, id + ': záběry se střídají (' + cut.length + ')'); assert(far < 100, id + ': auto zůstává v dohledu ' + far); assert(none / n < 0.6, id + ': za autem ' + (none / n).toFixed(2)); shots += cut.length;
  console.log(id, course, 'záběrů', cut.length, 'za autem', Math.round(none / n * 100) + ' %', 'nejdál', Math.round(far) + ' m');
}
// svět očima přenosu: sledované auto první, zbytek se čte ze skutečného světa
const def = (await import('../tracks/piskotova-louka.js')).default, w = new World(def, 4, TUNE, 1, { race: true, laps: 1, ai: 4, seed: 2 }), v = lens(w, 2);
assert.equal(v.karts[0], w.karts[2]); assert.equal(v.karts[2], w.karts[0]); assert.equal(v.race.info[0], w.race.info[2]); assert.equal(w.karts[0].id ?? 0, 0); w.step(); assert.equal(v.tick, w.tick); assert.equal(v.race.t, w.race.t);
// ovládání: auto podle pořadí, kamera a rychlost
const seen = [], b = new Broadcast({ hud: (x) => seen.push(x.karts[0]), sound() {}, pause() {} }); b.build = () => {}; const view = { cams: [{}] }; b.start(w, view, 'classic'); assert.equal(b.speed, 1);
const order = w.race.order; for (let i = 0; i < order.length; i++) b.event('right'); assert.equal(view.focus, 0); assert.equal(new Set(seen).size, 4, 'postupně všechna auta'); b.event('left'); assert.equal(view.focus, order[(order.indexOf(0) + 3) % 4]);
for (let i = 0; i < MODES.length; i++) b.event('ok'); assert.equal(view.director.mode, 0); for (let i = 0; i < 9; i++) b.event('down'); assert.equal(b.speed, SPEEDS[0]); for (let i = 0; i < 9; i++) b.event('up'); assert.equal(b.speed, 2); b.stop(); assert.equal(b.speed, 1); assert.equal(RIDES.length, 6);
console.log('přenos OK, záběrů', shots);
