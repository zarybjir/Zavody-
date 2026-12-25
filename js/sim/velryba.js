// Limonádová velryba: střídavé pásy, vlna na molu, gejzír mláděte a vodní skluz (jen tratě s def.velryba). Vše plyne z času
// simulace a polohy aut; vykreslení a počítačoví jezdci čtou stejné funkce.
const mod = (x, n) => ((x % n) + n) % n, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const WARN = 1.1, GEYSER_T = 5, GEYSER_STRONG = 2, LIFT_V = 23, LIFT_T = 0.95, WAVE_FRONT = 9, WAVE_BACK = 6;

export function compileBay(track) { const D = track.def.velryba; return D ? { ...D, len: track.main.len } : null; }
// který pruh z n právě zrychluje (0 = vlevo), který bude další a síla 0–1; pořadí tří pruhů jde tam a zpět
export function laneState(b, t) {
  const seq = b.n === 4 ? [0, 1, 2, 3, 2, 1] : b.n === 3 ? [0, 1, 2, 1] : [0, 1], i = Math.floor(t / b.T), q = mod(t, b.T), left = b.T - q;
  return { lane: seq[mod(i, seq.length)], next: seq[mod(i + 1, seq.length)], left, warning: left < WARN, on: Math.min(1, q / 0.35, left / 0.35) };
}
export const laneWidth = (b, hw) => (2 * hw - 2.4) / b.n;   // krajní 1,2 m u okrajů zůstává bez pásu
export const laneMid = (b, lane, hw) => (lane - (b.n - 1) / 2) * laneWidth(b, hw);
export const beltAt = (M, way, s, pad = 0) => M.belts.find((b) => (b.way === undefined || b.way === way) && s >= b.a - pad && s <= b.b);
// vlna: poloha hřebene po trati, nebo NaN, když právě žádná neběží
export function waveAt(M, t) { const s = M.wave.a + mod(t, M.wave.T) * M.wave.v; return s < M.wave.b ? s : NaN; }
// gejzír: silný výtrysk přidá rychlost a výšku
export const geyserStrong = (t) => mod(t, GEYSER_T) < GEYSER_STRONG;

const along = (r, k, s) => { const i = r.index(s); return { tx: r.tx[i], tz: r.tz[i] }; };
const nearest = (r, k) => { let b = 0, bd = 1e9; for (let i = 0; i < r.n; i++) { const d = (r.px[i] - k.x) ** 2 + (r.pz[i] - k.z) ** 2; if (d < bd) { bd = d; b = i; } } return r.s[b]; };
export function bayEffect(M, track, k, time) {
  if (!M || !k.ground || k.resT > 0 || k.rib < 0) return null;
  const r = track.ribs[k.rib]; if (r.name === M.flume) return { speed: 0.97, force: 0, ...along(r, k, nearest(r, k)), kind: 'flume' };
  if (k.rib !== 0) return null;
  const b = beltAt(M, track.way || 0, k.ms);
  if (b) { const hw = r.hw[r.index(k.ms)], st = laneState(b, time); if (Math.abs(k.d - laneMid(b, st.lane, hw)) > laneWidth(b, hw) / 2 - 0.3) return null; return { speed: 1 + 0.18 * st.on, force: 8 * st.on, ...along(r, k, k.ms), kind: 'belt' }; }
  const w = waveAt(M, time); if (w !== w) return null; const e = mod(k.ms - w + M.len / 2, M.len) - M.len / 2;
  if (e >= 0 && e < WAVE_FRONT) return { speed: 1.24, force: 11, ...along(r, k, k.ms), kind: 'wave' };
  if (e < 0 && e > -WAVE_BACK) return { speed: 0.8, force: 0, ...along(r, k, k.ms), kind: 'foam' };
  return null;
}
// gejzír vynese auto z okraje zad mláděte a otevře křídlo; from = ujetá vzdálenost před krokem
export function bayStep(M, k, from, time) {
  if (!M) return;
  if (k.glide && time - k.geyserT < LIFT_T + (k.geyserUp ? 0.12 : 0)) k.vy = LIFT_V * (1 - 0.45 * (time - k.geyserT) / LIFT_T);   // sloup limonády auto nese
  if (!k.ground || k.rib !== 0 || k.dist <= from || k.dist - from > 30) return;
  if (Math.floor((k.dist - M.geyser) / M.len) <= Math.floor((from - M.geyser) / M.len)) return;
  const strong = geyserStrong(time), m = k.trk ? k.trk.main : null, i = m ? m.index(M.geyser) : 0, sp = Math.max(24, Math.hypot(k.vx, k.vz)) * (strong ? 1.12 : 1);
  const yaw = m ? Math.atan2(m.tx[i], m.tz[i]) : k.yaw, e = clamp(Math.atan2(Math.sin(k.yaw - yaw), Math.cos(k.yaw - yaw)), -0.35, 0.35);
  k.yaw = yaw + e; k.vx = Math.sin(k.yaw) * sp; k.vz = Math.cos(k.yaw) * sp; k.vy = LIFT_V; k.y += 0.3; k.ground = false; k.glide = true; k.airT = 0; k.drift = 0; k.geyserT = time; k.geyserUp = strong; if (strong) k.boostT = Math.max(k.boostT, 0.6);
}
// Počítačový jezdec: do kterého pruhu se zařadit (NaN = nic zvláštního); slabší jezdec si pásů nevšímá
export function bayLane(M, track, k, time, skill = 1) {
  if (!M || k.rib !== 0 || skill < 0.35) return NaN; const b = beltAt(M, track.way || 0, k.ms, 18); if (!b) return NaN;
  const v = Math.max(9, Math.hypot(k.vx, k.vz)), st = laneState(b, time + Math.max(0, b.a - k.ms) / v), hw = track.main.hw[track.main.index(k.ms)];
  return laneMid(b, st.left < 0.8 ? st.next : st.lane, hw);
}
