// Soutěska Sirupové řeky: objem vzduchu jako znaménkové pole (záporné = vzduch) a z něj jedna souvislá skalní síť.
// Pole sjednocuje chodbu podél silnice, kotel uprostřed vracečky, otvor do propasti a krátké přesahy do tunelů na koncích,
// takže se stěny nikde neprotnou samy se sebou a nikde nezůstane díra.
import * as T from 'three';
import { mulberry32 } from '../../core/util.js';
import { thOf } from './shape.js';

const H = 2.6, OX = -290, OZ = -52, OY = -13.4, NX = 192, NZ = 116, NY = 22;   // krok mřížky (m), počátek a rozměry
const POOL_Y = 2.45;                                                       // hladina kotle
// průřez podle s: [s, místo vlevo od okraje silnice, místo vpravo (koryto), výška klenby nad vozovkou]
const SHAPE = [[170, 1.5, 1.8, 9.4], [181, 1.6, 3, 10], [192, 3, 11, 17], [215, 3.5, 12, 20], [250, 6, 14, 24], [298, 3, 11, 18], [345, 5.5, 14, 26], [380, 5, 17, 24], [398, 6, 27, 25], [494, 4.5, 27, 25], [506, 3.2, 27, 25],
  [524, 2.8, 15, 24], [545, 2.6, 15, 25], [578, 2.6, 15, 23], [600, 2.6, 10.5, 18], [632, 1.8, 12, 22], [652, 3, 8.5, 13], [664, 1.7, 6, 7.7], [746, 1.7, 6, 7.7], [762, 3.4, 9, 14],
  [792, 5.5, 13, 25], [838, 3, 9, 17], [882, 5.5, 12, 23], [922, 3, 6, 14], [938, 1.7, 2.2, 9.6], [952, 1.5, 1.8, 9.4]];

export function riverField(sh) {
  const { main, S, W, noise, smooth } = sh, lerp = (a, b, t) => a + (b - a) * t;
  const i0 = main.index(S.river), i1 = main.index(S.gate), N = i1 - i0 + 1, st = [];
  for (let i = i0; i <= i1; i++) { const l = Math.hypot(main.tx[i], main.tz[i]), q = Math.hypot(main.rx[i], main.rz[i]); st.push({ i, s: main.s[i], x: main.px[i], y: main.py[i], z: main.pz[i], tx: main.tx[i] / l, tz: main.tz[i] / l, rx: main.rx[i] / q, rz: main.rz[i] / q, bank: main.ry[i] / q, hw: main.hw[i] }); }
  const shape = (s) => { let k = 1; while (k < SHAPE.length - 1 && SHAPE[k][0] < s) k++; const a = SHAPE[k - 1], b = SHAPE[k], t = smooth(a[0], b[0], s); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; };
  for (const q of st) [q.wl, q.wr, q.h] = shape(q.s);
  // střed kotle: střed vracečky
  const near = (s) => st[Math.max(0, Math.min(N - 1, main.index(s) - i0))], pA = near(400), pB = near(488), pool = { x: 0, z: 0, y: POOL_Y, r: 28 };
  { let n = 0; for (const q of st) if (q.s > 402 && q.s < 486) { pool.x += q.x + q.rx * 32; pool.z += q.z + q.rz * 32; n++; } pool.x /= n; pool.z /= n; }

  // nejbližší vzorek silnice pro sloupec mřížky
  const col = new Int16Array(NX * NZ).fill(-1), dist = new Float32Array(NX * NZ).fill(1e9), REACH = 17;
  st.forEach((q, k) => { const cx = Math.round((q.x - OX) / H), cz = Math.round((q.z - OZ) / H); for (let a = -REACH; a <= REACH; a++) for (let b = -REACH; b <= REACH; b++) { const x = cx + a, z = cz + b; if (x < 0 || z < 0 || x >= NX || z >= NZ) continue; const d = (OX + x * H - q.x) ** 2 + (OZ + z * H - q.z) ** 2, c = z * NX + x; if (d < dist[c]) { dist[c] = d; col[c] = k; } } });
  const L = { k: 0, u: 0, v: 0, a: 0, hw: 0, wl: 0, wr: 0, h: 0, s: 0 };
  // místní souřadnice bodu: u = vpravo od osy, v = nad vozovkou, a = podél od vzorku
  function local(x, y, z) {
    const cx = Math.max(0, Math.min(NX - 1, Math.round((x - OX) / H))), cz = Math.max(0, Math.min(NZ - 1, Math.round((z - OZ) / H))); let k = col[cz * NX + cx]; if (k < 0) return null;
    let bd = 1e9, b = k; for (let j = Math.max(0, k - 3); j <= Math.min(N - 1, k + 3); j++) { const d = (st[j].x - x) ** 2 + (st[j].z - z) ** 2; if (d < bd) { bd = d; b = j; } }
    const q = st[b], dx = x - q.x, dz = z - q.z, a = dx * q.tx + dz * q.tz, n = st[Math.max(0, Math.min(N - 1, b + (a > 0 ? 1 : -1)))], t = Math.min(1, Math.abs(a) / 2);
    L.k = b; L.a = a; L.u = dx * q.rx + dz * q.rz; L.hw = lerp(q.hw, n.hw, t); L.wl = lerp(q.wl, n.wl, t); L.wr = lerp(q.wr, n.wr, t); L.h = lerp(q.h, n.h, t); L.s = q.s + a;
    L.v = y - lerp(q.y, n.y, t); return L;
  }
  // hranaté lomy: každá buňka má vlastní posun a sklon plochy (zlomené kvádry jako v předloze)
  const hash = (x, y, z, w) => { let h = (x * 374761393 + y * 668265263 + z * 1274126177 + w * 974634777) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function facets(x, y, z, size, tall, amp, tilt) {
    const px = x / size, py = y / (size * tall), pz = z / size, xi = Math.round(px) - 1, yi = Math.round(py) - 1, zi = Math.round(pz) - 1; let bd = 1e9, bx = 0, by = 0, bz = 0, fx = 0, fy = 0, fz = 0;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) { const X = xi + a, Y = yi + b, Z = zi + c, qx = X + 0.15 + 0.7 * hash(X, Y, Z, 1), qy = Y + 0.15 + 0.7 * hash(X, Y, Z, 2), qz = Z + 0.15 + 0.7 * hash(X, Y, Z, 3), d = (qx - px) ** 2 + (qy - py) ** 2 + (qz - pz) ** 2; if (d < bd) { bd = d; bx = X; by = Y; bz = Z; fx = px - qx; fy = py - qy; fz = pz - qz; } }
    return (hash(bx, by, bz, 4) - 0.5) * 2 * amp + (fx * (hash(bx, by, bz, 5) - 0.5) + fy * (hash(bx, by, bz, 6) - 0.5) * tall + fz * (hash(bx, by, bz, 7) - 0.5)) * 2 * tilt * size;
  }
  const relief = (x, y, z) => facets(x, y, z, 6.5, 1.7, 1.5, 0.42) + facets(x + 31, y, z + 7, 3.1, 1.5, 0.45, 0.3) + noise(x / 15, y / 13, z / 15) * 1.7;
  const hole = sh.openings.find((o) => o.id === 'reka'), tunnelAt = (end) => { const i = end ? main.index(S.gate + 1) : i0 - 1; return sh.tube(main, i) || { w: main.hw[i] + 1.1, h: 8.6 }; }, T0 = tunnelAt(0), T1 = tunnelAt(1);
  const horse = (t, u, v) => { const a = Math.abs(u) / t.w, b = v / t.h; return ((b < 0.35 ? a : Math.sqrt(a * a + ((b - 0.35) / 0.65) ** 2)) - 1) * Math.min(t.w, t.h); };

  // pole: záporné = vzduch; hodnota je přibližná vzdálenost ke skále
  function field(x, y, z) {
    const q = local(x, y, z); if (!q) return 10;
    const { u, v, a, hw } = q, end = q.k === 0 && a < 0 ? T0 : q.k === N - 1 && a > 0 ? T1 : null, r = Math.hypot(x, z);
    let d;
    if (end) d = Math.max(horse(end, u, v) - 0.7, Math.abs(a) - 5, -4 - v);
    else {
      const l = hw + q.wl, w = hw + q.wr, c = (w - l) / 2, half = (w + l) / 2, e = (Math.abs((u - c) / half) ** 3.2 + (Math.max(0, v) / q.h) ** 3.2) ** (1 / 3.2);
      d = (e - 1) * Math.min(half, q.h);
      const px = Math.hypot(x - pool.x, z - pool.z); if (px < 42) d = Math.min(d, ((px / pool.r) ** 2.6 + (Math.max(0, y - pool.y) / 29) ** 2.6) ** (1 / 2.6) * 28 - 28);
      const lowRoof = smooth(9, 14, q.h), k0 = Math.min(1, Math.min(q.s - st[0].s, st[N - 1].s - q.s) / 9);
      if (d < 5 && d > -5.5) d += relief(x, y, z) * (0.35 + 0.65 * lowRoof) * (0.25 + 0.75 * Math.max(0, k0));
      if (r < 189) d = Math.max(d, sh.wallR(thOf(x, z), y) + 1.7 - r);                                   // skála nesmí vyčnívat do propasti
      if (r < 180) d = Math.max(d, 177 - 12 * smooth(38, 27, Math.abs(q.s - S.lip)) - r);                 // pod skalními římsami a sloupci propasti nesmí být stěna tenká (prorážely dovnitř)
      d = Math.min(d, Math.max(Math.abs(u) - hw - 1.35, v - 7.1));                                      // jízdní prostor
      if (q.k < 4 || q.k > N - 5) d = Math.min(d, Math.max(horse(q.k < 4 ? T0 : T1, u, v) - 0.7, 0));
      if (hole && r < 186 && Math.abs(q.s - S.lip) < 45) d = Math.min(d, Math.max((Math.max(0, sh.holeAt(hole, thOf(x, z), y)) ** (1 / 2.6) - 1) * 12 - 0.5 + noise(x / 4, y / 4, z / 4) * 0.4, r - 183, Math.min(-v - 0.9, u + hw + 0.4)));
      d = Math.max(d, -4 - v);
    }
    return d;
  }
  // první skála od bodu ve směru (dx, dy, dz): vzdálenost, nebo null
  function probe(x, y, z, dx, dy, dz, max = 40) { let t = 0; if (field(x, y, z) > 0) return null; for (; t < max; t += 0.5) if (field(x + dx * t, y + dy * t, z + dz * t) > 0) { let a = t - 0.5, b = t; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (field(x + dx * m, y + dy * m, z + dz * m) > 0) b = m; else a = m; } return Math.max(0, a); } return null; }
  function normal(x, y, z) { const e = 0.9, n = new T.Vector3(field(x - e, y, z) - field(x + e, y, z), field(x, y - e, z) - field(x, y + e, z), field(x, y, z - e) - field(x, y, z + e)); return n.lengthSq() < 1e-8 ? n.set(0, 1, 0) : n.normalize(); }   // ze skály do vzduchu
  const at = (s, u, v = 0) => { const q = near(s), t = s - q.s; return [q.x + q.tx * t + q.rx * u, q.y + q.bank * Math.max(-q.hw, Math.min(q.hw, u)) + v, q.z + q.tz * t + q.rz * u]; };

  // ---------- skalní síť (surface nets) ----------
  function rock() {
    const F = new Float32Array(NX * NZ * NY).fill(9), id = (x, y, z) => (z * NX + x) * NY + y;
    for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) { const c = col[z * NX + x]; if (c < 0) continue; const q = st[c], y0 = Math.max(0, Math.floor((q.y - 7 - OY) / H)), y1 = Math.min(NY - 1, Math.ceil((q.y + q.h + 9 + (q.s > 385 && q.s < 520 ? 8 : 0) - OY) / H)); for (let y = y0; y <= y1; y++) F[id(x, y, z)] = field(OX + x * H, OY + y * H, OZ + z * H); }
    const P = [], vid = new Int32Array(NX * NZ * NY).fill(-1), tri = [];
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], g = new Float32Array(8);
    for (let z = 0; z < NZ - 1; z++) for (let x = 0; x < NX - 1; x++) { if (col[z * NX + x] < 0) continue; for (let y = 0; y < NY - 1; y++) {
      let m = 0; for (let k = 0; k < 8; k++) { g[k] = F[id(x + (k & 1), y + (k >> 1 & 1), z + (k >> 2))]; if (g[k] < 0) m |= 1 << k; } if (!m || m === 255) continue;
      let n = 0, a = 0, b = 0, c = 0; for (const [i, j] of E) if ((g[i] < 0) !== (g[j] < 0)) { const t = g[i] / (g[i] - g[j]); a += lerp(i & 1, j & 1, t); b += lerp(i >> 1 & 1, j >> 1 & 1, t); c += lerp(i >> 2, j >> 2, t); n++; }
      vid[id(x, y, z)] = P.length; P.push([OX + (x + a / n) * H, OY + (y + b / n) * H, OZ + (z + c / n) * H]); } }
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? tri.push([a, c, b], [a, d, c]) : tri.push([a, b, c], [a, c, d]); };
    for (let z = 1; z < NZ - 1; z++) for (let x = 1; x < NX - 1; x++) for (let y = 1; y < NY - 1; y++) { const a = F[id(x, y, z)] < 0;
      if (a !== F[id(x + 1, y, z)] < 0) quad(vid[id(x, y - 1, z - 1)], vid[id(x, y, z - 1)], vid[id(x, y, z)], vid[id(x, y - 1, z)], a);
      if (a !== F[id(x, y + 1, z)] < 0) quad(vid[id(x - 1, y, z - 1)], vid[id(x - 1, y, z)], vid[id(x, y, z)], vid[id(x, y, z - 1)], a);
      if (a !== F[id(x, y, z + 1)] < 0) quad(vid[id(x - 1, y - 1, z)], vid[id(x, y - 1, z)], vid[id(x, y, z)], vid[id(x - 1, y, z)], a); }
    // vynechat, co není vidět: pod hladinou, pod břehy a za rovinou stěny propasti
    const low = P.map((p) => { const q = local(...p); if (!q) return true; const o = Math.abs(q.s - S.lip) < 34 && q.u < 0 && Math.hypot(p[0], p[2]) < 176; return !o && q.v < (q.u > q.hw + 1 ? (Math.hypot(p[0] - pool.x, p[2] - pool.z) < 30 ? pool.y - 1.2 - (p[1] - q.v) : -2.4) : -1.3); });
    const cutOff = P.map((p) => { const q = local(...p); return Math.hypot(p[0], p[2]) < 170.1 && !!q && Math.abs(q.s - S.lip) < 34 || !!q && (q.k === 0 && q.a < -3.4 || q.k === N - 1 && q.a > 3.4); });   // konce zůstávají otevřené do tunelů
    const keep = tri.filter((t) => !(low[t[0]] && low[t[1]] && low[t[2]]) && !t.some((k) => cutOff[k]));
    // hladké plochy s ostrými hranami: normála rohu sčítá jen sousední trojúhelníky se sklonem do 38°
    const fn = keep.map(([a, b, c]) => { const [p, q, r] = [P[a], P[b], P[c]], ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l, l]; }), of = P.map(() => []);
    keep.forEach((t, i) => { for (const k of t) of[k].push(i); });
    const parts = new Map();
    keep.forEach((t, i) => { const q = local(...P[t[0]]), key = Math.floor((q.s - S.river) / 50); let g = parts.get(key); if (!g) parts.set(key, g = { pos: [], nor: [] }); const f = fn[i];
      for (const k of t) { let x = 0, y = 0, z = 0; for (const j of of[k]) { const n = fn[j]; if (n[0] * f[0] + n[1] * f[1] + n[2] * f[2] > 0.79) { x += n[0] * n[3]; y += n[1] * n[3]; z += n[2] * n[3]; } } const l = Math.hypot(x, y, z) || 1; g.pos.push(...P[k]); g.nor.push(x / l, y / l, z / l); } });
    return parts;
  }
  return { st, at, near, local, field, probe, normal, rock, pool, facets, tunnels: [T0, T1], rnd: mulberry32(912) };
}
