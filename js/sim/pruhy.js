// Světelné pruhy na starších tratích: silnice je rozdělená na tři pruhy, zrychluje vždy jen ten rozsvícený a pořadí se střídá.
// Místa hledá compileLanes samo: delší, téměř rovný úsek hlavní silnice bez překážek, skoků, odboček a ledu. Vše plyne z času
// simulace; vykreslení (js/render/pruhy.js), zvuk i počítačoví jezdci čtou stejné funkce.
import { laneState, laneMid, laneWidth } from './velryba.js';
import { GOO_SPOT } from './props.js';
import { PLAY_SECTIONS, raceDevices } from './playground.js';
export const LANE_T = 2.6, LONGEST = 128, SHORTEST = 56, SPACING = 330, MOST = 3;
const mod = (x, n) => ((x % n) + n) % n, cache = new WeakMap();
const HARMLESS = new Set(['items', 'fish']);

export function compileLanes(track) {
  const def = track.def; if (def.orloj || def.cukrovar || def.velryba || def.symfonie || def.spires || def.ways || !track.main.closed) return null;
  if (cache.has(track)) return cache.get(track);
  const r = track.main, n = r.n, free = new Uint8Array(n).fill(1), yaw = (i) => Math.atan2(r.tx[i], r.tz[i]);
  const close = (s, before, after) => { for (let i = 0; i < n; i++) { const q = mod(r.s[i] - s + r.len / 2, r.len) - r.len / 2; if (q > -before && q < after) free[i] = 0; } };
  close(0, 45, 75);   // startovní rošt a rozjezd
  for (const o of def.objects || []) if (!o.rib && o.s !== undefined && !HARMLESS.has(o.t)) close(o.s, o.t === 'ramp' ? 45 : 16, (o.s1 !== undefined ? o.s1 - o.s : (o.len || 0)) + (o.t === 'ramp' ? (o.glide ? 190 : 75) : 20));
  // želé kostky stojí vždy za řadou krabic; pružina s dopadištěm a odrážeč mají vlastní místo
  if (def.goo !== false) for (const o of def.objects || []) if (o.t === 'items' && !o.rib) close(o.s + GOO_SPOT, 10, 10);
  if (PLAY_SECTIONS[def.id]) { const q = PLAY_SECTIONS[def.id], s = def.extension ? def.extension.shift(q) : q; close(s, 15, 50); for (const x of raceDevices(track)) if (x.s !== undefined) close(x.s, 12, 12); }
  // konce odboček: pruhy nesmějí vést přes napojení
  for (const b of track.ribs) if (b !== r) for (const e of [0, b.n - 1]) for (let i = 0; i < n; i++) if (Math.hypot(b.px[e] - r.px[i], b.pz[e] - r.pz[i]) < r.hw[i] + 14 && Math.abs(b.py[e] - r.py[i]) < 5) free[i] = 0;
  for (let i = 0; i < n; i++) if (r.gap[i] || r.gap0?.[i] || r.gap1?.[i] || r.hw[i] < 8 || r.surf[i] !== 0) free[i] = 0;
  const runs = [];
  for (let i = 0; i < n; i++) {
    if (!free[i]) continue; let j = i, turn = 0;
    while (j + 1 < n && free[j + 1] && r.s[j + 1] - r.s[i] <= LONGEST) { const a = yaw(j + 1) - yaw(j), q = Math.atan2(Math.sin(a), Math.cos(a)), ds = r.s[j + 1] - r.s[j]; if (Math.abs(q) / ds > 0.0125 || (turn += Math.abs(q)) > 0.62) break; j++; }
    const len = r.s[j] - r.s[i]; if (len >= SHORTEST) runs.push({ a: r.s[i], b: r.s[j], score: len - turn * 60 });
  }
  runs.sort((x, y) => y.score - x.score || x.a - y.a); const belts = [];
  for (const q of runs) { if (belts.length >= MOST) break; if (belts.every((p) => { const d = Math.abs((p.a + p.b - q.a - q.b) / 2); return Math.min(d, r.len - d) > SPACING; })) belts.push({ a: q.a, b: q.b, n: 3, T: LANE_T, id: 'pruhy' }); }
  belts.sort((x, y) => x.a - y.a);
  const M = belts.length ? { belts, len: r.len } : null; cache.set(track, M); return M;
}
export const stripAt = (M, s, pad = 0) => M.belts.find((b) => s >= b.a - pad && s <= b.b);
// pruh, ve kterém auto jede, a jeho stav; null mimo pruhy
export function laneOn(M, track, k, time) {
  if (!M || !k.ground || k.rib !== 0) return null; const b = stripAt(M, k.ms); if (!b) return null;
  const hw = track.main.hw[track.main.index(k.ms)], st = laneState(b, time);
  return { b, st, lit: Math.abs(k.d - laneMid(b, st.lane, hw)) < laneWidth(b, hw) / 2 - 0.2 };
}
export function laneEffect(M, track, k, time) {
  if (!M || k.resT > 0) return null; const q = laneOn(M, track, k, time); if (!q || !q.lit) return null;
  const i = track.main.index(k.ms); return { speed: 1 + 0.16 * q.st.on, force: 7 * q.st.on, tx: track.main.tx[i], tz: track.main.tz[i], kind: 'belt' };
}
// Počítačový jezdec míří do rozsvíceného pruhu; NaN = nic zvláštního, slabší jezdec si pruhů nevšímá
export function laneAim(M, track, k, time, skill = 1) {
  if (!M || k.rib !== 0 || skill < 0.35) return NaN; const b = stripAt(M, k.ms, 18); if (!b) return NaN;
  const v = Math.max(9, Math.hypot(k.vx, k.vz)), st = laneState(b, time + Math.max(0, b.a - k.ms) / v);
  return laneMid(b, st.left < 0.7 ? st.next : st.lane, track.main.hw[track.main.index(k.ms)]);
}
