// Vozovka Pendrekové propasti: krémový fondán, prkna visutého mostu, okraje z pendreku, boky a spodky desek, start,
// zrychlovací pásy a rampy. Okraj je souvislý běh; kde vstoupí na jinou silnici, končí přesně na jejím okraji knoflíkem.
import { EDGE } from '../../sim/track.js';

export function buildRoad(kit, sh) {
  const { put, PAL, low } = kit, { track, main, S, edge, buried, zoneOf, W } = sh, T = kit.T;
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], up = (p, h) => [p[0], p[1] + h, p[2]];
  const tint = (c, k) => { const f = (s) => Math.min(255, Math.round((c >> s & 255) * k)) << s; return f(16) | f(8) | f(0); };
  const other = (r, p) => !!track.onOtherRoad(p[0], p[1], p[2], r.id);
  // oblast desky: most (prkna), volná deska ve vzduchu, římsa u stěny, nebo tunel
  const place = (r, i) => r === main ? (zoneOf(r.s[i]) === 'most' ? 'most' : buried(r, i) ? 'tunel' : ['rimsa'].includes(zoneOf(r.s[i])) ? 'rimsa' : 'vez')
    : r === sh.inner ? 'vez' : buried(r, i) ? 'tunel' : 'rimsa';

  // ---------- povrch ----------
  const NX = low ? 4 : 8, batches = new Map();
  const quads = (mat, key) => { const id = mat + '|' + key; let b = batches.get(id); if (!b) batches.set(id, b = { mat, key, pos: [], uv: [], col: [] }); return b; };
  const C = new T.Color();
  function quad(b, a, bb, c, d, col, uv) { C.set(col); for (const k of [0, 1, 2, 0, 2, 3]) { const p = [a, bb, c, d][k]; b.pos.push(p[0], p[1], p[2]); b.uv.push(...uv[k]); b.col.push(C.r, C.g, C.b); } }
  for (const r of track.ribs) {
    if (r.ramp) continue;
    const isB = r !== main;
    for (let i = 0; i < r.segs; i++) {
      if (r.gap[i]) continue;
      const j = (i + 1) % r.n, a = edge(r, i, -1), b = edge(r, i, 1), c = edge(r, j, 1), d = edge(r, j, -1), s0 = r.s[i], s1 = r.s[i + 1] ?? r.len, key = 'v' + r.id + ':' + Math.floor(s0 / 90);
      const hide = isB && other(r, a) && other(r, b) && other(r, c) && other(r, d), drop = isB ? -0.025 : 0;
      const pl = place(r, i), wet = r.surf[i] === 1, mat = pl === 'most' ? 'planks' : wet ? 'gloss' : 'road', B = quads(mat, key);
      if (!hide) for (let k = 0; k < NX; k++) {
        const u0 = k / NX, u1 = (k + 1) / NX, w = r.hw[i] * 2, P = [lerp(a, b, u0), lerp(a, b, u1), lerp(d, c, u1), lerp(d, c, u0)].map((p) => up(p, drop));
        const uv = pl === 'most' ? [[(u0 - 0.5) * w / 9, s0 / 8.4], [(u1 - 0.5) * w / 9, s0 / 8.4], [(u1 - 0.5) * w / 9, s1 / 8.4], [(u0 - 0.5) * w / 9, s1 / 8.4]] : P.map((p) => [(p[0] + p[1] * 0.4) / 17, (p[2] + p[1] * 0.4) / 17]);
        quad(B, P[0], P[1], P[2], P[3], pl === 'most' ? 0xffffff : wet ? 0x3a2430 : PAL.cream, uv);
      }
      // boky a spodek desky (v tunelu nejsou vidět)
      if (pl === 'tunel' || hide) continue;
      const H = pl === 'most' ? 0.9 : 1.3, G = quads('candy', key), blk = (Math.floor(s0 / 2.6) % 2) === 0;
      for (const [p, q, side] of [[a, d, -1], [b, c, 1]]) {
        if (isB && other(r, p) && other(r, q)) continue;
        const col = pl === 'vez' ? (blk ? PAL.yellow : PAL.black) : pl === 'most' ? PAL.black2 : tint(PAL.cream2, 0.8), p1 = up(p, -H), q1 = up(q, -H), t = [[0, 0], [1, 0], [1, 1], [0, 1]];
        side < 0 ? quad(G, up(p, drop), up(q, drop), q1, p1, col, t) : quad(G, up(q, drop), up(p, drop), p1, q1, col, t);
      }
      if (pl !== 'rimsa') { const t = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => [x * 3, y * 0.5 + s0 / 4]); quad(G, up(a, -H), up(d, -H), up(c, -H), up(b, -H), pl === 'most' ? 0x7a3358 : 0x4a3350, t); }
    }
    // čela u mezery a na volném konci
    for (let i = 0; i < r.segs; i++) if (!r.gap[i] && (r.gap[(i + 1) % r.segs] || r.gap[(i + r.segs - 1) % r.segs])) {
      const end = r.gap[(i + 1) % r.segs], n = end ? (i + 1) % r.n : i, a = edge(r, n, -1), b = edge(r, n, 1), G = quads('candy', 'v' + r.id + ':celo');
      for (let k = 0; k < 8; k++) { const p = lerp(a, b, k / 8), q = lerp(a, b, (k + 1) / 8), col = k % 2 ? PAL.yellow : PAL.black, t = [[0, 0], [1, 0], [1, 1], [0, 1]]; end ? quad(G, q, p, up(p, -1.3), up(q, -1.3), col, t) : quad(G, p, q, up(q, -1.3), up(p, -1.3), col, t); }
    }
  }
  for (const b of batches.values()) {
    if (!b.pos.length) continue; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.col, 3)); g.computeVertexNormals();
    put(b.mat, g, { key: b.key, name: b.mat === 'planks' ? 'Prkna mostu' : 'Vozovka' });
  }

  // ---------- okraje: souvislé běhy ----------
  // run = { pts, kind, r, side, closed0, closed1 }; kind: 'lano' (šroubovice a můstek), 'rimsa' (dvě lana na volném okraji), 'tunel' (tlustá trubka), 'most' (kreslí bridge.js)
  const runs = [];
  for (const r of track.ribs) { if (r.ramp) continue; for (const side of [-1, 1]) {
    const E = side < 0 ? r.eL : r.eR, kindOf = (i) => { const pl = place(r, i); return r.gap[i] ? '' : pl === 'most' ? 'most' : pl === 'tunel' ? 'tunel' : E[i] === EDGE.wall ? (pl === 'rimsa' ? 'pata' : 'lano') : 'rimsa'; };
    let cur = null; const N = r.closed ? r.segs * 2 : r.segs; let start = 0;
    if (r.closed) while (start < r.segs && kindOf(start) === kindOf((start + r.segs - 1) % r.segs) && !other(r, edge(r, start, side))) start++;
    for (let c = 0; c < r.segs; c++) {
      const i = (start + c) % r.segs, j = (i + 1) % r.n, k = kindOf(i), p = edge(r, i, side), q = edge(r, j, side), op = other(r, p), oq = other(r, q);
      if (!k || (op && oq)) { cur = null; continue; }
      let a = p, b = q;
      if (op !== oq) { let lo = 0, hi = 1; for (let m = 0; m < 12; m++) { const t = (lo + hi) / 2; if (other(r, lerp(p, q, t)) === op) lo = t; else hi = t; } const x = lerp(p, q, (lo + hi) / 2); if (op) a = x; else b = x; }
      if (!cur || cur.kind !== k || op) runs.push(cur = { r, side, kind: k, pts: [a], s: [r.s[i]], cut0: op, cut1: false });
      cur.pts.push(b); cur.s.push(r.s[i + 1] ?? r.len); if (oq) { cur.cut1 = true; cur = null; }
    }
  } }
  const inward = (R, d, h) => R.pts.map((p, n) => { const a = R.pts[Math.max(0, n - 1)], b = R.pts[Math.min(R.pts.length - 1, n + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / l, nz = (b[0] - a[0]) / l; return [p[0] - nx * R.side * d, p[1] + h, p[2] - nz * R.side * d]; });
  const knob = new T.SphereGeometry(1, low ? 7 : 12, low ? 5 : 8), knobs = kit.inst('Knoflíky okrajů', knob, 'gloss', { far: 200 });
  const post = new T.CylinderGeometry(0.17, 0.25, 1, 8).translate(0, 0.5, 0), posts = kit.inst('Sloupky luceren', post, 'gloss', { far: 220 });
  for (const R of runs) {
    if (R.pts.length < 3) continue;
    const key = 'o' + R.r.id + ':' + Math.floor(R.s[0] / 200), chunk = (list) => { for (const g of list) put('gloss', g, { key, name: 'Okraj z pendreku' }); };
    const split = (pts, fn) => { for (let k = 0; k < pts.length - 1; k += 60) fn(pts.slice(k, Math.min(pts.length, k + 61))); };   // dlouhé běhy po částech
    const cap = (pts, rad) => { knobs({ p: up(pts[0], 0), s: rad, color: PAL.black }); knobs({ p: pts[pts.length - 1], s: rad, color: PAL.black }); };
    if (R.kind === 'tunel') { const pts = inward(R, -0.32, 0.28); split(pts, (q) => chunk([kit.tube(q, 0.55, { sides: low ? 6 : 9, color: PAL.black, cap: false })])); cap(pts, 0.62); }
    else if (R.kind === 'lano') {   // tlusté lano na okraji, po 13 m lucerna na sloupku
      const pts = inward(R, -0.1, 0.42); split(pts, (q) => chunk(kit.rope(q, 0.5, { strands: 3, pitch: 3.4, step: 0.75, sides: low ? 4 : 6, colors: [PAL.black, PAL.black2, PAL.black] }))); cap(pts, 0.62);
      if (R.side > 0) for (let k = 4; k < pts.length - 2; k += 7) { const p = pts[k]; posts({ p: up(p, -0.3), s: [1, 1.15, 1], color: 0x7a1f33 }); kit.lantern(up(p, 1.62), 0.95, { r: 17, power: 1.05 }); }
    } else if (R.kind === 'rimsa') {   // volný okraj: dvě lana položená na vozovce, za nimi holý fondán
      for (const [d, rad] of [[1.0, 0.2], [1.62, 0.2]]) { const pts = inward(R, d, 0.1); split(pts, (q) => chunk(kit.rope(q, rad, { strands: 2, pitch: 2.2, step: 0.8, sides: low ? 4 : 5, colors: [PAL.black, PAL.black2] }))); cap(pts, 0.27); }
    } else if (R.kind === 'pata') { const pts = inward(R, -0.15, 0.2); split(pts, (q) => chunk([kit.tube(q, 0.36, { sides: 8, color: PAL.black, cap: false })])); cap(pts, 0.44); }
  }

  // ---------- značení ----------
  const flat = (r, s, d, h) => sh.at(r, s, d, h), glowKey = 'znaceni';
  function patch(r, s0, s1, d0, d1, col, h, mat = 'glow') { const g = new T.BufferGeometry(), n = Math.max(1, Math.ceil((s1 - s0) / 2)), pos = [], idx = []; for (let k = 0; k <= n; k++) { const s = s0 + (s1 - s0) * k / n; pos.push(...flat(r, s, d0, h), ...flat(r, s, d1, h)); if (k) { const q = k * 2; idx.push(q - 2, q - 1, q + 1, q - 2, q + 1, q); } } g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); put(mat, g, { color: col, key: glowKey, uv: 3, name: 'Značení' }); }
  // dvojitá svítící šipka přes šířku w
  function chevrons(r, s, d, w, n, col, h = 0.05) { for (let k = 0; k < n; k++) for (const side of [-1, 1]) { const s0 = s + k * 2.1, g = new T.BufferGeometry(), a = [s0 + 1.7, 0], b = [s0, side * w / 2], c = [s0 + 1.05, side * w / 2], e = [s0 + 2.75, 0], q = [a, b, c, e].map(([x, y]) => flat(r, x, d + y, h)); g.setAttribute('position', new T.Float32BufferAttribute((side > 0 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]]).flat(), 3)); put('glow', g, { color: col, key: glowKey, uv: 3, name: 'Značení' }); } }
  for (const p of track.pads) { const r = track.ribs[p.rib]; chevrons(r, p.s0, p.d, Math.min(p.hw * 2, r.hw[r.index(p.s0)] * 1.7), 3, 0xffe14a); for (const x of [-p.hw * 0.5, p.hw * 0.5]) kit.lamp(flat(r, p.s0 + 3, p.d + x, 1.2), { color: 0xffd84a, r: 8, power: 0.5, halo: 0 }); }
  const hw0 = main.hw[0], cells = 14; for (let row = 0; row < 2; row++) for (let k = 0; k < cells; k++) patch(main, row * 1.25, (row + 1) * 1.25, -hw0 + k * 2 * hw0 / cells, -hw0 + (k + 1) * 2 * hw0 / cells, (row + k) % 2 ? 0x16111c : 0xfff6ea, 0.03, 'candy');

  // ---------- rampy ----------
  for (const r of track.ribs) if (r.ramp) {
    const host = main, a = edge(r, 0, -1), b = edge(r, 0, 1), n = r.n - 1, c = edge(r, n, 1), d = edge(r, n, -1), base = (p) => { const q = {}; track.ground(p[0], p[1] - 0.2, p[2], 0, q); return [p[0], Math.min(p[1] - 0.05, q.rib === r.id ? p[1] - 1.7 : Math.max(q.y, p[1] - 2)), p[2]]; };
    const y0 = a[1], fl = (p) => [p[0], y0 - 0.02, p[2]], G = new T.BufferGeometry(), pos = [], tri = (...q) => { for (const p of q) pos.push(...p); };
    tri(a, b, c, a, c, d); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); put('road', G, { color: PAL.cream, key: 'rampa', uv: 9, name: 'Rampa' });
    for (let k = 0; k < 10; k++) { const p = lerp(d, c, k / 10), q = lerp(d, c, (k + 1) / 10), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...q, ...p, ...fl(p), ...q, ...fl(p), ...fl(q)], 3)); put('candy', g, { color: k % 2 ? PAL.yellow : PAL.black, key: 'rampa', name: 'Rampa' }); }
    for (const [p, q, f] of [[a, d, 0], [c, b, 1]]) { const g = new T.BufferGeometry(); const lo = f ? q : p, hi = f ? p : q; g.setAttribute('position', new T.Float32BufferAttribute(f ? [...hi, ...fl(hi), ...lo] : [...hi, ...lo, ...fl(hi)], 3)); g.computeVertexNormals(); put('candy', g, { color: PAL.pink, key: 'rampa', name: 'Rampa' }); }
    chevrons(r, 1.2, 0, r.hw[0] * 1.5, 3, 0xffe14a, 0.06);
    for (const e of [d, c]) kit.lantern(up(e, 1.1), 1, { r: 14 });
  }
  return { runs, place };
}
