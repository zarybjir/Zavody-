// ---------- Počítačový jezdec ----------
// Zatím jen základ: míří na bod středu trati před sebou, před zatáčkou zpomalí na rychlost, kterou zatáčka snese,
// a objíždí objekty na trati. Používají ho testy a předváděcí jízda (?auto=1); soupeři se zkratkami, driftem
// a obtížnostmi přijdou v milníku M2.
import { angDiff, clamp, lerp } from '../core/util.js';
import { TUNE } from './tune.js';

const A = {};

export function autoDrive(k, track, c, T = TUNE, props = null) {
  const m = track.main, sp = Math.hypot(k.vx, k.vz);
  let look = 8 + sp * 0.55, aim = 0;
  // objíždění: nejbližší objekt, který leží v cestě, se mine na straně, kde auto už je (pokud tam je místo)
  if (props) {
    let best = 1e9;
    for (const p of props.list) {
      if (p.s !== p.s) continue;   // odstrčený objekt (NaN) se neřeší
      let ds = p.s - k.prog; if (m.closed) { if (ds < -m.len / 2) ds += m.len; else if (ds > m.len / 2) ds -= m.len; }
      if (ds < 0.5 || ds > look + 15 || ds >= best) continue;
      const need = p.r + T.radius + 0.9;
      if (Math.abs(p.d - lerp(k.d, 0, clamp(ds / look, 0, 1))) >= need) continue;
      const room = m.hw[m.index(p.s)] - T.radius - 0.6; let side = k.d >= p.d ? 1 : -1;
      if (Math.abs(p.d + side * (need + 0.4)) > room) side = -side;
      best = ds; aim = clamp(p.d + side * (need + 0.4), -room, room);
    }
    if (best < 1e9) look = clamp(best, 6, look);
  }
  m.at(k.prog + look, aim, A);
  const err = angDiff(k.yaw, Math.atan2(A.x - k.x, A.z - k.z));
  c.steer = clamp(-err * 2.2, -1, 1);
  // rychlost: pro každé místo v brzdné vzdálenosti rychlost, kterou zatáčka snese, přepočtená na teď
  let allow = 1e9;
  for (let ds = 4, reach = sp * sp / (2 * T.brake) + 20; ds < reach; ds += 6) {
    const y0 = m.at(k.prog + ds - 5, 0, A).yaw, y1 = m.at(k.prog + ds + 5, 0, A).yaw, curv = Math.abs(angDiff(y0, y1)) / 10;
    const vc = curv > 1e-3 ? 1.35 * T.turnHigh / curv : 1e9;   // šířka trati dovolí širší stopu, než je poloměr středu
    allow = Math.min(allow, Math.sqrt(vc * vc + 1.4 * T.brake * ds));
  }
  const slow = sp > allow || (sp > 16 && Math.abs(err) > 0.7);
  c.gas = slow || sp > allow - 1.5 ? 0 : 1; c.brake = sp > allow ? 1 : 0; c.drift = false; c.rescue = false;
  return c;
}
