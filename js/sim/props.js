// ---------- Objekty na trati: překážky pevné, pohyblivé a odstrčitelné ----------
// Každý objekt je válec (poloměr r, výška h) stojící na povrchu. Tři druhy chování (viz docs/NAVRH.md, oddíl 2):
//   pevný        – hmotnost 0, stojí na místě; auto se od něj odrazí jako od stěny
//   pohyblivý    – hmotnost 0 a dráha v datech trati (napříč, podél, dokola); autu navíc předá svoji rychlost
//   odstrčitelný – má hmotnost; po nárazu odletí nebo se kutálí (i ze svahu), naráží do stěn a do dalších objektů
//                  a po chvíli se vrátí na své místo. Může mít i dráhu (pochodující perníček), ze které ho náraz vyhodí.
// Zápis v datech trati (objects): { t: 'cube', s, d } – poloha na hlavní trati. Volitelně:
//   n, form ('row' napříč, 'line' podél, 'tri' trojúhelník jako kuželky), gap – skupina objektů
//   s1, d1, period, phase – pohyb tam a zpět mezi (s, d) a (s1, d1); v – místo toho stálý pohyb po trati rychlostí v
//   x, z místo s, d – pevný objekt mimo trať (strom)
// Lesy (forests v datech trati): { x, z, r, n, seed } – n stromů v kruhu; { n, seed } bez polohy = roztroušeně po celé
// mapě. Stromy nestojí na silnici ani v jezeře. Jsou to pevné objekty, takže průjezd lesem je možný, ale riskantní.
import { trackOf } from './cesty.js';
import { impact } from './contact.js';
import { TAU, lerp, mulberry32 } from '../core/util.js';

// Kuželky. Každý čerstvě rozražený předmět se počítá jen jednou do návratu na místo.
function knock(k, p) {
  if (p.away || k.spinT > 0 || k.resT > 0 || k.rib < 0 || k.vf < 10) return;
  p.striker = k.id;
  k.pinT = 1.25;
  k.pins++;
  if (k.pins === 3 || k.pins === 6) k.boostT = Math.max(k.boostT, k.pins === 3 ? 0.48 : 0.85);
}

// r poloměr (m), h výška (m), mass hmotnost vůči autu (0 = nejde odstrčit), bounce odraz, kick nejmenší odhození
// auta (m/s), fric brzdění po zemi (m/s²), roll vliv svahu (kutálení), pop výskok po nárazu (m/s), back návrat (s)
export const PROP_IDS = ['cube', 'jelly', 'mallow', 'gumball', 'donut', 'walker', 'tree', 'goo'];
export const PROP = [
  { name: 'kostka cukru', r: 1.0, h: 1.5, mass: 0, bounce: 0.25, kick: 0 },
  { name: 'želé', r: 1.2, h: 1.3, mass: 0, bounce: 0.9, kick: 8 },
  { name: 'marshmallow', r: 0.55, h: 0.9, mass: 0.05, bounce: 0.4, fric: 7, roll: 0, pop: 9, back: 8 },
  { name: 'žvýkačková koule', r: 0.9, h: 1.8, mass: 0.3, bounce: 0.5, fric: 1, roll: 1, pop: 0, back: 14 },
  { name: 'kobliha', r: 1.3, h: 2.6, mass: 0, bounce: 0.3, kick: 0 },
  { name: 'perníček', r: 0.5, h: 1.6, mass: 0.08, bounce: 0.3, fric: 9, roll: 0, pop: 9, back: 8 },
  { name: 'cukrová hůlka', r: 0.45, h: 6, mass: 0, bounce: 0.3, kick: 0 },
  // želé kostka: dá se jí projet, ale uvnitř auto jede nejvýš GOO_V (průjezd trvá asi sekundu)
  { name: 'želé kostka', r: 2.6, h: 4.6, mass: 0, bounce: 0, kick: 0, goo: true, half: 2.1 },
];
export const propId = (name) => PROP_IDS.indexOf(name);

const A = {}, Q = {}, W = { radius: 1, wallH: 3, wallFric: 0.1, wallBounce: 0.4 };
const KART_H = 1.2, NEAR = 14;
export const GOO_V = 4.2, GOO_SPOT = 55, GOO_HALF = 2.1;   // rychlost uvnitř želé kostky (m/s); kostky stojí GOO_SPOT m za řadou krabic   // výška auta pro srážky; objekt se nevrací na místo, dokud je auto blíž než NEAR

// rozepíše skupinu (n, form, gap) na jednotlivé objekty
function expand(o, K) {
  const n = o.n || 1, gap = o.gap || K.r * 2.3, out = [];
  if (n === 1) return [o];
  if (o.form === 'tri') {
    for (let row = 0, i = 0; i < n; row++) for (let j = 0; j <= row && i < n; j++, i++) out.push({ ...o, s: o.s + row * gap * 0.87, d: (o.d || 0) + (j - row / 2) * gap });
  } else for (let i = 0; i < n; i++) {
    const a = (i - (n - 1) / 2) * gap;
    out.push(o.form === 'line' ? { ...o, s: o.s + i * gap, s1: o.s1 === undefined ? undefined : o.s1 + i * gap, phase: (o.phase || 0) + i * (o.dphase || 0) } : { ...o, d: (o.d || 0) + a, d1: o.d1 === undefined ? undefined : o.d1 + a });
  }
  return out;
}

export class Props {
  constructor(track, defs = []) {
    this.track = track; this.list = [];
    for (const o of defs) {
      const kind = propId(o.t); if (kind < 0) continue;   // boost, ramp a další spouště řeší Track
      for (const e of expand(o, PROP[kind])) this.add(kind, e);
    }
    for (const f of track.def.forests || []) this.forest(f);
    this.gooRows(defs);
  }

  // želé kostky: dvojice za každou řadou krabic s předměty, u okrajů silnice (střed zůstává volný);
  // ne na mezeře, rampě ani u startu
  gooRows(defs) {
    const m = this.track.main, kind = propId('goo');
    if (this.track.def.goo === false || !m.closed) return;
    for (const o of defs) {
      if (o.t !== 'items') continue;
      const s = (o.s + GOO_SPOT) % m.len, i = m.index(s), hw = m.hw[i];
      if (hw < 7 || s < 40 || s > m.len - 40) continue;
      // ne v úseku souběžné cesty (ani u jejího odbočení a napojení): kostka by měnila volbu cesty
      let bad = (this.track.branches || []).some((b) => { const a = b.ms0 - 25, z = b.ms1 + 25; return [s, s + m.len, s - m.len].some((x) => x > a && x < z); });
      for (let q = -10; q <= 10; q += 2) { const j = m.index((s + q + m.len) % m.len); if (m.gap[j] || m.bridge[j] && hw < 9) bad = true; }
      if (bad || this.list.some((p) => p.hs === p.hs && Math.abs(p.hs - s) < 8)) continue;
      for (const side of [-1, 1]) { const p = this.add(kind, { s, d: side * (hw - 3.2) }); m.at(s, p.d, A); p.yaw = A.yaw; p.jx = p.jz = 0; }
    }
  }

  // les: stromy na náhodných místech (se stálým semínkem), mimo silnice, jezero a strmé svahy, s rozestupem
  forest(f) {
    const tr = this.track, rnd = mulberry32(f.seed || 1), kind = propId('tree'), gap = f.gap || 4, keep = f.keep || 3, spots = [];
    for (let tries = 0; spots.length < f.n && tries < f.n * 30; tries++) {
      let x, z;
      if (f.r) { const a = rnd() * TAU, q = Math.sqrt(rnd()) * f.r; x = f.x + Math.cos(a) * q; z = f.z + Math.sin(a) * q; }
      else { x = (rnd() - 0.5) * tr.size * 0.92; z = (rnd() - 0.5) * tr.size * 0.92; }
      let free = true;
      for (let k = 0; k < 9 && free; k++) { tr.ground(x + (k % 3 - 1) * keep, 1e4, z + ((k / 3 | 0) - 1) * keep, 0, Q); if (Q.rib >= 0) free = false; }
      tr.ground(x, 1e4, z, 0, Q);
      if (!free || Q.ny < 0.85 || (tr.lakeY !== null && Q.y < tr.lakeY + 0.4)) continue;
      for (const s of spots) if (Math.hypot(s[0] - x, s[1] - z) < gap) { free = false; break; }
      if (free) { spots.push([x, z]); this.add(kind, { x, z }); }
    }
  }

  add(kind, o) {
    const K = PROP[kind], s = o.s || 0, d = o.d || 0;
    const moving = o.v !== undefined || o.s1 !== undefined || o.d1 !== undefined;
    const trk = trackOf(this.track, o);   // objekt jen na jedné z přepínaných cest
    const p = {
      trk, way: o.way,
      id: this.list.length, striker: -1, kind, K, r: K.r, h: K.h,
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, px: 0, py: 0, pz: 0, nx: 0, ny: 1, nz: 0,
      s, d,                         // poloha na hlavní trati pro počítačové jezdce (s = NaN, když objekt není na svém místě)
      hs: s, hd: d,                 // stálé místo na trati (u objektu s dráhou její začátek)
      m: o.rib ? trk.branches.find((b) => b.name === o.rib) : null,   // objekt na odbočce
      own: !!o.own,                 // kreslí ho scéna trati, ne PropsView
      path: moving ? { s0: s, s1: o.s1 === undefined ? s : o.s1, d0: d, d1: o.d1 === undefined ? d : o.d1, period: o.period || 4, phase: o.phase || 0, v: o.v } : null,
      awake: false, air: false,     // odstrčený objekt se hýbe, dokud se nezastaví
      away: false, awayT: 0,        // není na svém místě (čas od odstrčení)
      born: 0,                      // čas posledního návratu na místo (vykreslení ho nechá „vyrůst“)
      hits: 0,                      // počet zásahů autem (pro zvuk a testy)
      hx: 0, hy: 0, hz: 0, wtx: 0, wtz: 1,
    };
    if (o.x !== undefined) {   // pevný objekt mimo trať: poloha je daná přímo, počítačoví jezdci ho neřeší
      this.track.ground(o.x, 1e4, o.z, 0, Q); A.x = o.x; A.y = Q.y; A.z = o.z; p.nx = Q.nx; p.ny = Q.ny; p.nz = Q.nz; p.s = p.hs = NaN; p.fixed = true;
    } else this.pathPos(p, 0);
    p.x = p.hx = A.x; p.y = p.hy = A.y; p.z = p.hz = A.z; p.px = p.x; p.py = p.y; p.pz = p.z;
    this.list.push(p);
    return p;
  }

  // poloha objektu na jeho dráze (nebo na jeho stálém místě) v čase t → A { x, y, z, nx, ny, nz, s, d }
  pathPos(p, t) {
    const tr = p.trk || this.track, m = p.m || tr.main, P = p.path; let s = p.hs, d = p.hd;
    if (P) {
      if (P.v !== undefined) { s = P.s0 + (p.m ? (P.v * (t + P.phase * P.period)) % (P.s1 - P.s0) : P.v * t); d = P.d0; }   // na odbočce jede od začátku ke konci a znovu
      else { const u = 0.5 - 0.5 * Math.cos(TAU * (t / P.period + P.phase)); s = lerp(P.s0, P.s1, u); d = lerp(P.d0, P.d1, u); }
    }
    if (m.closed) s = ((s % m.len) + m.len) % m.len;
    m.at(s, d, A); const x = A.x, z = A.z;
    tr.ground(x, A.y + 0.5, z, 0.5, Q);
    A.x = x; A.z = z; A.y = Q.y; A.nx = Q.nx; A.ny = Q.ny; A.nz = Q.nz; A.s = p.m ? NaN : s; A.d = d;
    return A;
  }

  // jeden krok: pohyb objektů, srážky s auty, srážky objektů mezi sebou
  step(karts, T, time, dt) {
    const L = this.list;
    for (const k of karts) if (k.gooT > 0) k.gooT -= dt;
    for (let i = 0; i < L.length; i++) {
      const p = L[i]; p.px = p.x; p.py = p.y; p.pz = p.z; if (p.inside > 0) p.inside -= dt;
      if (p.away) {
        p.awayT += dt;
        if (p.awake) this.moveFree(p, T, dt);
        const sunk = p.y < this.track.killY || (this.track.lakeY !== null && p.y < this.track.lakeY - 1);   // spadl ze světa nebo do jezera
        if (sunk) { p.awake = false; p.awayT = Math.max(p.awayT, p.K.back - 1.5); }
        if (p.awayT > p.K.back && (!p.awake || p.awayT > 2 * p.K.back)) this.tryReturn(p, karts, time);
      } else if (p.path) {
        this.pathPos(p, time);
        p.vx = (A.x - p.x) / dt; p.vz = (A.z - p.z) / dt; p.vy = 0; if (p.m && Math.abs(p.vx) + Math.abs(p.vz) > 60) { p.vx = p.vz = 0; p.px = A.x; p.py = A.y; p.pz = A.z; p.born = time; }   // skok zpět na začátek odbočky není pohyb
        p.x = A.x; p.y = A.y; p.z = A.z; p.nx = A.nx; p.ny = A.ny; p.nz = A.nz; p.s = A.s; p.d = A.d;
      }
    }
    for (let j = 0; j < karts.length; j++) for (let i = 0; i < L.length; i++) this.hitKart(karts[j], L[i], T);
    for (let i = 0; i < L.length; i++) if (L[i].awake) this.hitProps(L[i], karts);
  }

  // volný pohyb odstrčeného objektu: let, dopad, kutálení ze svahu, tření, stěny
  moveFree(p, T, dt) {
    const K = p.K, tr = p.trk || this.track;
    p.x += p.vx * dt; p.z += p.vz * dt;
    tr.ground(p.x, p.y, p.z, 0.5, Q);
    if (p.air || p.y > Q.y + 0.05) {
      p.air = true; p.vy -= T.gravity * dt; p.y += p.vy * dt;
      if (p.y <= Q.y) { p.y = Q.y; if (p.vy < -4) p.vy *= -0.5 * K.bounce; else { p.vy = 0; p.air = false; } }
    } else {
      p.y = Q.y; p.vy = 0;
      const ax = T.gravity * Q.nx * Q.ny * K.roll, az = T.gravity * Q.nz * Q.ny * K.roll;
      p.vx += ax * dt; p.vz += az * dt;
      const drag = Math.exp(-0.15 * dt); p.vx *= drag; p.vz *= drag;
      const sp = Math.hypot(p.vx, p.vz), f = K.fric * (Q.rib < 0 ? 3 : 1) * dt;   // mimo silnici se zastaví dřív
      if (sp <= f) { p.vx = p.vz = 0; if (Math.hypot(ax, az) <= K.fric) p.awake = false; } else { const q = (sp - f) / sp; p.vx *= q; p.vz *= q; }
    }
    p.nx = Q.nx; p.ny = Q.ny; p.nz = Q.nz;
    W.radius = p.r; W.wallBounce = K.bounce; tr.walls(p, W);
    const lim = tr.size / 2 - 3;
    if (Math.abs(p.x) > lim) { p.x = Math.max(-lim, Math.min(lim, p.x)); p.vx = 0; }
    if (Math.abs(p.z) > lim) { p.z = Math.max(-lim, Math.min(lim, p.z)); p.vz = 0; }
  }

  // návrat na místo (nebo na dráhu), pokud tam zrovna není auto
  tryReturn(p, karts, time) {
    this.pathPos(p, time);
    for (const k of karts) if (Math.hypot(k.x - A.x, k.z - A.z) < NEAR) return;
    Object.assign(p, { x: A.x, y: A.y, z: A.z, px: A.x, py: A.y, pz: A.z, vx: 0, vy: 0, vz: 0, nx: A.nx, ny: A.ny, nz: A.nz,
      s: A.s, d: A.d, awake: false, air: false, away: false, awayT: 0, striker: -1, born: time });
  }

  wake(p) { if (!p.away) { p.away = true; p.awayT = 0; } p.awake = true; p.s = NaN; }

  // želé kostka: čtverec natočený po trati, dá se jí projet; uvnitř auto jede nejvýš GOO_V a hmota ho brzdí i do stran.
  // Rychlost při vjetí (jx, jz) a tlak uvnitř si kostka pamatuje pro vykreslení (prohne se a rozvlní).
  hitGoo(k, p, T, dx, dz) {
    if (k.y >= p.y + p.h || k.y + KART_H <= p.y) return;
    const c = Math.cos(p.yaw || 0), sn = Math.sin(p.yaw || 0), u = dx * c - dz * sn, v = dx * sn + dz * c, e = GOO_HALF + T.radius * 0.6;
    if (Math.abs(u) >= e || Math.abs(v) >= e) return;
    if (!p.inside) { p.hits++; p.jx = k.vx; p.jz = k.vz; }
    const sp = Math.hypot(k.vx, k.vz);
    if (sp > GOO_V) { const f = Math.max(GOO_V / sp, Math.exp(-10 / 120)); k.vx *= f; k.vz *= f; }
    k.boostT = 0; k.gooT = 0.25; p.inside = 0.25;
  }

  // srážka auta s objektem: kruhy v půdorysu s kontrolou výšky
  hitKart(k, p, T) {
    const dx = k.x - p.x, dz = k.z - p.z, rr = T.radius + p.r, d2 = dx * dx + dz * dz;
    if (p.K.goo) return this.hitGoo(k, p, T, dx, dz);
    if (d2 >= rr * rr || k.y >= p.y + p.h || k.y + KART_H <= p.y) return;
    const K = p.K, dist = Math.sqrt(d2), m = K.mass / k.spec.mass;
    // normála od objektu k autu; když leží přesně na sobě, proti směru jízdy auta
    const nx = dist > 1e-6 ? dx / dist : -Math.sin(k.yaw), nz = dist > 1e-6 ? dz / dist : -Math.cos(k.yaw), pen = rr - dist;
    const vn = (k.vx - p.vx) * nx + (k.vz - p.vz) * nz;
    if (!m) {
      k.x += nx * pen; k.z += nz * pen;
      if (vn < 0) {
        // Při líznutí pevné překážky sklouzne bok. Želé si zachová pružnost.
        const out = K.kick ? Math.max(-vn * K.bounce, K.kick) : -vn * K.bounce * Math.min(1, -vn / 12);
        k.vx += nx * (out - vn); k.vz += nz * (out - vn);
        impact(k, nx, nz, -vn, 'prop'); if (-vn > Math.max(6, Math.abs(k.vf) * 0.38)) { k.drift = 0; k.charge = 0; }
        if (vn < -1) p.hits++;
      }
    } else {
      k.x += nx * pen * m / (1 + m); k.z += nz * pen * m / (1 + m); p.x -= nx * pen / (1 + m); p.z -= nz * pen / (1 + m);
      if (vn < 0) {
        if (vn < -5) knock(k, p);
        // Hmotnost předmětu je vztažená k autu. V turbu je úder pružnější.
        const bounce = k.boostT > 0 ? Math.min(0.9, K.bounce + 0.3) : K.bounce;
        const j = -(1 + bounce) * vn / (1 + 1 / m);
        k.vx += nx * j; k.vz += nz * j; p.vx -= nx * j / m; p.vz -= nz * j / m;
        if (K.pop) { p.vy = Math.max(p.vy, K.pop * Math.min(1, -vn / 15)); p.air = true; }
        k.hitV = Math.max(k.hitV, j); if (vn < -1) p.hits++;
      }
      this.wake(p);
    }
  }

  // srážky pohybujícího se odstrčeného objektu s ostatními objekty
  hitProps(p, karts) {
    const L = this.list;
    for (let i = 0; i < L.length; i++) {
      const q = L[i]; if (q === p || (q.awake && q.id < p.id)) continue;   // dvojici dvou pohyblivých řeší ten s nižším číslem
      const dx = p.x - q.x, dz = p.z - q.z, rr = p.r + q.r, d2 = dx * dx + dz * dz;
      if (d2 >= rr * rr || d2 < 1e-12 || p.y >= q.y + q.h || q.y >= p.y + p.h) continue;
      const dist = Math.sqrt(d2), nx = dx / dist, nz = dz / dist, pen = rr - dist, mp = p.K.mass, mq = q.K.mass;
      const vn = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz;
      if (!mq) {
        p.x += nx * pen; p.z += nz * pen;
        if (vn < 0) { const dv = -(1 + p.K.bounce) * vn; p.vx += nx * dv; p.vz += nz * dv; }
      } else {
        const wp = mq / (mp + mq), wq = mp / (mp + mq);
        p.x += nx * pen * wp; p.z += nz * pen * wp; q.x -= nx * pen * wq; q.z -= nz * pen * wq;
        // Řetězová reakce má krátkou platnost, i když se koule kutálí dál.
        if (vn < -3 && !q.away && p.striker >= 0 && p.awayT < 1.25) {
          const k = karts[p.striker];
          if (k && k.pinT > 0) knock(k, q);
        }
        if (vn < 0) { const j = -1.4 * vn / (1 / mp + 1 / mq); p.vx += nx * j / mp; p.vz += nz * j / mp; q.vx -= nx * j / mq; q.vz -= nz * j / mq; }
        this.wake(q);
      }
    }
  }
}
