// ---------- Přenos: kamery při přehrávání záznamu ----------
// Střídá kamery u trati, vrtulník a záběry jedoucí s autem. Místa kamer a úseky, kde je z nich auto vidět, jsou předpočítané
// ze sítí tratí (js/render/kamery-data.js, vytváří tools/kamery.mjs); trať bez dat sleduje jen kamera za autem.
import { CAMERAS } from './kamery-data.js';

// záběry jedoucí s autem: [vpřed, vlevo, nahoru, zorný úhel, bod pohledu před autem, jeho výška]; pořadí odpovídá bitům v datech
export const RIDES = [[-15, 9, 12, 50, 5, 0.6], [1.6, 6, 1.5, 58, 0.6, 1.1], [1.6, -6, 1.5, 58, 0.6, 1.1], [8, 1.2, 2.1, 50, 0, 1], [-4.6, 2, 1.25, 66, 5, 1.1], [21, -9, 11, 40, 0, 0.6]];
export const STATION = 10, CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const MODES = ['Přenos', 'Za autem', 'Vrtulník', 'Z boku', 'Zepředu'];
const MODE_RIDES = [null, null, [0, 5], [1, 2], [3]], SHORT = 2.2, LONG = 7;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Director {
  constructor(track, course, props = []) {
    this.big = props.filter((p) => p.r > 2);   // velké objekty na silnici (želé kostky) můžou stát před kamerou
    this.track = track; this.data = CAMERAS[track.id + (course === 'long' ? '+' : '')] || null; this.mode = 0;
    this.cut();
  }
  cut() { this.shot = null; this.last = -1; this.turn = 0; this.t = 0; this.off = 0; this.away = 0; }
  next() { this.mode = (this.mode + 1) % MODES.length; this.cut(); }
  // vzdálenost po trati od s dopředu do bodu e
  ahead(s, e) { const L = this.track.main.len, d = e - s; return this.track.main.closed ? ((d % L) + L) % L : d; }
  // vidí jízdní záběr i auto na úseku len metrů od s?
  clear(i, s, len) {
    const f = this.data.jizda, n = f.length;
    for (let a = -STATION; a <= len; a += STATION) { const j = Math.floor((s + a) / STATION); if (!(CODE.indexOf(f[((j % n) + n) % n]) >> i & 1)) return false; }
    return true;
  }
  // stojí mezi kamerou a autem velký objekt?
  blocked(x, y, z, pos) {
    const dx = pos.x - x, dz = pos.z - z, q = dx * dx + dz * dz || 1;
    return this.big.some((p) => { const t = clamp(((p.x - x) * dx + (p.z - z) * dz) / q, 0, 1), h = y + (pos.y + 1 - y) * t; return t < 0.97 && Math.hypot(x + dx * t - p.x, z + dz * t - p.z) < p.r && h > p.y - 1 && h < p.y + p.h; });
  }
  pick(k, speed) {
    const s = k.prog, v = Math.max(12, speed), D = this.data; this.t = 0;
    const rides = MODE_RIDES[this.mode];
    if (rides) { const i = rides.find((r) => this.clear(r, s, v)); return this.shot = i === undefined ? { chase: true } : { ride: i }; }
    if (this.turn++ % 2 === 0) {   // kamera u trati: auto do záběru teprve přijíždí a nejméně SHORT sekund v něm zůstane
      let best = null, score = 0;
      D.trat.forEach((c, i) => {
        const to = this.ahead(s, c[1]), len = this.ahead(c[0], c[1]); if (i === this.last || to > len || to < v * SHORT || this.blocked(c[2], c[3], c[4], k)) return;
        const q = Math.min(to, v * LONG) - Math.hypot(c[2] - k.x, c[4] - k.z) * 0.25; if (q > score) { score = q; best = i; }
      });
      if (best !== null) { this.last = best; return this.shot = { spot: D.trat[best] }; }
    }
    for (let n = 0; n < RIDES.length; n++) { const i = (this.ride = ((this.ride ?? -1) + 1) % RIDES.length); if (this.clear(i, s, v * SHORT)) return this.shot = { ride: i }; }
    return this.shot = { chase: true };
  }
  // záběr pro tento snímek { x, y, z, tx, ty, tz, fov }, nebo null = kamera za autem. pos, yaw = vykreslená poloha auta
  frame(k, pos, yaw, dt) {
    if (!this.data || this.mode === 1) return null;
    const m = this.track.main, A = this.A ||= {}, speed = Math.hypot(k.vx, k.vz); m.at(k.prog, 0, A);
    // mimo hlavní trať (odbočka, pád, návrat) data neplatí
    const lost = k.resT > 0 || k.falling > 0 || Math.abs(pos.y - A.y) > 9 || Math.hypot(pos.x - A.x, pos.z - A.z) > 15;
    this.away = lost ? this.away + dt : Math.max(0, this.away - dt); this.t += dt;
    if (this.away > 0.25) { if (!lost && this.away < 0.3) this.away = 0; this.shot = null; this.away = Math.min(this.away, 0.8); return null; }
    let S = this.shot;
    if (!S) S = this.pick(k, speed);
    else if (S.spot) { if (this.ahead(k.prog, S.spot[1]) > this.ahead(S.spot[0], S.spot[1]) + 5 || this.t > LONG + 2) S = this.pick(k, speed); }
    else if (S.ride !== undefined ? !this.clear(S.ride, k.prog, speed * 0.2) || (!this.mode && this.t > 4.2) : this.t > SHORT) S = this.pick(k, speed);
    if (S.chase) return null;
    const O = this.out ||= {};
    if (S.spot) {
      const [, , x, y, z] = S.spot, d = Math.hypot(pos.x - x, pos.y - y, pos.z - z);
      Object.assign(O, { x, y, z, tx: pos.x, ty: pos.y + 0.9, tz: pos.z, fov: clamp(2 * Math.atan(3.6 / d) * 180 / Math.PI, 13, 62) });   // čím dál je auto, tím větší přiblížení
    } else {
      const [f, l, u, fov, lead, up] = RIDES[S.ride];
      if (S.yaw === undefined) S.yaw = yaw; S.yaw += Math.atan2(Math.sin(yaw - S.yaw), Math.cos(yaw - S.yaw)) * (1 - Math.exp(-5 * dt));   // otáčí se s malým zpožděním
      const s = Math.sin(S.yaw), c = Math.cos(S.yaw);
      Object.assign(O, { x: pos.x + s * f + c * l, y: pos.y + u, z: pos.z + c * f - s * l, tx: pos.x + s * lead, ty: pos.y + up, tz: pos.z + c * lead, fov });
    }
    this.off = this.blocked(O.x, O.y, O.z, pos) ? this.off + dt : 0; if (this.off > 0.12) { this.off = 0; this.shot = null; this.t = 0; }   // příští snímek vybere jiný záběr
    return O;
  }
}
