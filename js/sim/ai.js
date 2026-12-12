// ---------- Počítačový jezdec ----------
// Zatím jen základ: míří na bod středu trati před sebou a před ostrou zatáčkou ubere. Používají ho testy
// a předváděcí jízda (?auto=1); soupeři se zkratkami, driftem a obtížnostmi přijdou v milníku M2.
import { angDiff, clamp } from '../core/util.js';

const A = {};

export function autoDrive(k, track, c) {
  const sp = Math.hypot(k.vx, k.vz);
  track.main.at(k.prog + 8 + sp * 0.55, 0, A);
  const err = angDiff(k.yaw, Math.atan2(A.x - k.x, A.z - k.z));
  c.steer = clamp(-err * 2.2, -1, 1);
  // zakřivení o kus dál: rozdíl směru trati mezi dvěma body vpředu
  const y0 = track.main.at(k.prog + sp * 0.6, 0, A).yaw, y1 = track.main.at(k.prog + sp * 0.6 + 14, 0, A).yaw;
  const bend = Math.abs(angDiff(y0, y1));
  const slow = sp > 16 && (bend > 0.55 || Math.abs(err) > 0.7);
  c.gas = slow ? 0 : 1; c.brake = slow && sp > 20 ? 1 : 0; c.drift = false; c.rescue = false;
  return c;
}
