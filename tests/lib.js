// ---------- Společné pro testy: registrace, kontroly, pomocné tratě a jízdy ----------
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STEP } from '../js/core/loop.js';
import { World } from '../js/sim/world.js';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const tests = [];
export const test = (name, fn) => tests.push({ name, fn });
export const ok = (cond, msg) => { if (!cond) throw new Error(msg); };
export const near = (a, b, what, eps = 1e-9) => ok(Math.abs(a - b) <= eps, `${what}: ${a} místo ${b}`);
export const between = (v, lo, hi, what) => ok(v >= lo && v <= hi, `${what}: ${typeof v === 'number' ? v.toFixed(2) : v} není v rozmezí ${lo}–${hi}`);

// rovná široká silnice podél osy z (2 km) na rovném terénu; opts doplní vlastnosti bodů a objekty
export function flatTrack(opts = {}) {
  return { id: 'rovina', name: 'Rovina', scenery: false,
    main: { points: [{ p: [0, 0, -1000], w: 40, L: 'none', R: 'none', ...opts.point }, { p: [0, 0, 1000] }] },
    terrain: { size: 2400, res: 48, amp: 0, base: -0.3, margin: 12 }, objects: opts.objects || [] };
}
// svět s jedním autem na rovině, postaveným na s (střed silnice)
export function flatWorld(opts = {}, s = 200) {
  const w = new World(flatTrack(opts), 1); const k = w.karts[0];
  const A = w.track.main.at(s, opts.d || 0, {}); Object.assign(k, { x: A.x, y: A.y, z: A.z, yaw: A.yaw, prog: s });
  return w;
}
// odsimuluje `secs` sekund; drive(k, c, t) nastavuje vstupy, each(k, t) se volá po každém kroku
export function run(w, secs, drive, each) {
  const k = w.karts[0], c = w.ctl[0];
  for (let i = 0, n = Math.round(secs / STEP); i < n; i++) { if (drive) drive(k, c, i * STEP); w.step(); if (each) each(k, (i + 1) * STEP); }
  return k;
}
export const speed = (k) => Math.hypot(k.vx, k.vy, k.vz);
