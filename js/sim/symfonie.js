// Půlnoční symfonie: rozsvícené klapky a struny, točící se deska, tlakové vlny v tubě, fanfára a bubny (jen tratě s def.symfonie).
// Vše plyne z času simulace a polohy aut; hudba, vykreslení a počítačoví jezdci čtou stejné funkce. Skladba má 120 úderů za minutu.
import { laneState, laneMid, laneWidth } from './velryba.js';
export const BEAT = 0.5, BAR = 2, SPIN = 0.42, PULSE_V = 46, PULSE_T = 2, PULSE_R = 9, FAN_T = 4, FAN_STRONG = 2, LIFT_V = 15, LIFT_T = 0.6, DRUM_T = 2, DRUM_ON = 0.3, HOP_V = 8.5;
const mod = (x, n) => ((x % n) + n) % n, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function compileSong(track) { const D = track.def.symfonie; return D ? { ...D, len: track.main.len, tubeLen: D.tube[1] - D.tube[0] } : null; }
export const beltOf = (M, s, pad = 0) => M.belts.find((b) => s >= b.a - pad && s <= b.b);
// vlny v tubě: polohy všech vln (metry od ústí), běží stále dokola po PULSE_T sekundách
export function pulses(M, t) { const out = []; for (let x = mod(t, PULSE_T) * PULSE_V; x < M.tubeLen; x += PULSE_T * PULSE_V) out.push(x); return out; }
export const fanfare = (t) => mod(t, FAN_T) < FAN_STRONG;
// buben i: úder jednou za DRUM_T, sousední bubny se střídají; vrací čas od úderu
export const drumPhase = (i, t) => mod(t - i * DRUM_T / 2, DRUM_T);
export const onDrum = (M, k) => M.drums.findIndex((d) => (k.x - d.x) ** 2 + (k.z - d.z) ** 2 < (d.r - 1) ** 2);
// deska: vnější drážka běží rychleji než vnitřní; d < 0 je vnější strana
export const recordSpeed = (d) => 1.02 + 0.15 * clamp(0.5 - d / 16, 0, 1);

const dir = (r, k) => { const i = r.index(k.ms); return { tx: r.tx[i], tz: r.tz[i] }; };
export function songEffect(M, track, k, time) {
  if (!M || !k.ground || k.resT > 0 || k.rib !== 0) return null; const r = track.main, s = k.ms, S = M.marks;
  const b = beltOf(M, s);
  if (b) { const hw = r.hw[r.index(s)], st = laneState(b, time); return Math.abs(k.d - laneMid(b, st.lane, hw)) > laneWidth(b, hw) / 2 ? null : { speed: 1 + 0.18 * st.on, force: 8 * st.on, ...dir(r, k), kind: 'belt' }; }
  if (s > S.deska + 12 && s < S.pryc - 12) { const v = recordSpeed(k.d); return { speed: v, force: 7 * (v - 1.02) / 0.15, ...dir(r, k), kind: 'deska' }; }
  if (s > M.tube[0] && s < M.tube[1]) { const x = s - M.tube[0]; for (const p of pulses(M, time)) if (Math.abs(x - p) < PULSE_R) return { speed: 1.22, force: 12, ...dir(r, k), kind: 'vlna' }; }
  return null;
}
export function songStep(M, k, from, time) {
  if (!M) return;
  if (k.glide && time - k.geyserT < LIFT_T) k.vy = LIFT_V * (1 - 0.4 * (time - k.geyserT) / LIFT_T);
  if (!k.ground || k.rib !== 0 || k.resT > 0) return;
  // buben: kdo je při úderu na bláně, toho vymrští a zrychlí
  const q = onDrum(M, k); if (q >= 0 && drumPhase(q, time) < DRUM_ON && time - k.drumT > 0.8) { k.drumT = time; k.vy = HOP_V; k.y += 0.15; k.ground = false; k.airT = 0; k.boostT = Math.max(k.boostT, 0.9); return; }
  if (k.dist <= from || k.dist - from > 30 || Math.floor((k.dist - M.launch) / M.len) <= Math.floor((from - M.launch) / M.len)) return;
  // fanfára: ústí tuby vystřelí auto nad kobylku houslí; při silném tónu rychleji
  const strong = fanfare(time), m = k.trk ? k.trk.main : null, i = m ? m.index(M.launch) : 0, sp = Math.max(26, Math.hypot(k.vx, k.vz)) * (strong ? 1.14 : 1), yaw = m ? Math.atan2(m.tx[i], m.tz[i]) : k.yaw, e = clamp(Math.atan2(Math.sin(k.yaw - yaw), Math.cos(k.yaw - yaw)), -0.25, 0.25);
  k.yaw = yaw + e; k.vx = Math.sin(k.yaw) * sp; k.vz = Math.cos(k.yaw) * sp; k.vy = LIFT_V; k.y += 0.3; k.ground = false; k.glide = true; k.airT = 0; k.drift = 0; k.geyserT = time; k.geyserUp = strong; if (strong) k.boostT = Math.max(k.boostT, 0.6);
}
// Počítačový jezdec: rozsvícený pruh, vnější drážka desky; NaN = nic zvláštního
export function songLane(M, track, k, time, skill = 1) {
  if (!M || k.rib !== 0 || skill < 0.35) return NaN; const b = beltOf(M, k.ms, 18), hw = track.main.hw[track.main.index(k.ms)], S = M.marks;
  if (b) { const v = Math.max(9, Math.hypot(k.vx, k.vz)), st = laneState(b, time + Math.max(0, b.a - k.ms) / v); return laneMid(b, st.left < 0.6 ? st.next : st.lane, hw); }
  return k.ms > S.deska - 10 && k.ms < S.pryc - 20 ? -4.5 + (k.id % 3) * 1.6 : NaN;
}
