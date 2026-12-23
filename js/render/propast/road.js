// Vozovka Pendrekové propasti: krémový fondán, prkna visutého mostu, okraje z pendreku, boky a spodky desek, start,
// zrychlovací pásy a rampy. Okraj je souvislý běh; kde vstoupí na jinou silnici, končí přesně na jejím okraji knoflíkem.
import { EDGE } from '../../sim/track.js';
import { mulberry32 } from '../../core/util.js';
import { braid, cageLantern, wetLicorice } from './tower.js';

export function buildRoad(kit, sh) {
  const { put, PAL, low } = kit, { track, main, S, edge, buried, zoneOf, W } = sh, T = kit.T;
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], up = (p, h) => [p[0], p[1] + h, p[2]];
  const tint = (c, k) => { const f = (s) => Math.min(255, Math.round((c >> s & 255) * k)) << s; return f(16) | f(8) | f(0); };
  const other = (r, p) => !!track.onOtherRoad(p[0], p[1], p[2], r.id);
  const cross = (r, p, q, op) => { let lo = 0, hi = 1; for (let m = 0; m < 12; m++) { const t = (lo + hi) / 2; if (other(r, lerp(p, q, t)) === op) lo = t; else hi = t; } return lerp(p, q, (lo + hi) / 2); };   // průsečík hrany p–q s okrajem jiné silnice
  const over = new Map(); for (const r of track.ribs) if (!r.ramp) over.set(r, [-1, 1].map((side) => Uint8Array.from({ length: r.n }, (_, i) => other(r, edge(r, i, side)))));   // leží okraj vzorku na jiné silnici? [vlevo, vpravo]
  // oblast desky: most (prkna), volná deska ve vzduchu, římsa u stěny, nebo tunel
  const place = (r, i) => r === main ? (zoneOf(r.s[i]) === 'most' ? 'most' : buried(r, i) ? 'tunel' : ['rimsa'].includes(zoneOf(r.s[i])) ? 'rimsa' : 'vez')
    : r === sh.inner ? 'vez' : buried(r, i) ? 'tunel' : 'rimsa';

  kit.mats.mark = kit.abyssal(new T.MeshBasicMaterial({ vertexColors: true }), { key: 'mark', frag: 'outgoingLight=diffuseColor.rgb*1.2;' }); kit.mats.mark.name = 'propast/mark';   // značky na vozovce: sytá barva bez vzoru

  wetLicorice(kit); const cage = cageLantern(kit);   // materiál 'cista' (šachovnice) a klecové lucerny sdílené s věží
  sh.openLip = true;   // mokrý přeliv řeky: levou hranu kreslí river.js, vpravo leží nízká trubka napůl v sirupu
  // doskokový jazyk: skoro bílý fondán, z letu svítí jako ostrov; k věži plynule přejde do krémové
  const light = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => new T.Color(PAL.cream).lerp(new T.Color(0xfffdf6), k / 8).getHex()), tone = (r, s) => { const x = r === main ? s - S.tongue : r === sh.inner ? s + 2.5 : 1e3; return x < -3 || x > 60 ? PAL.cream : light[Math.round(8 * (1 - sh.smooth(14, 54, x)))]; };
  // ---------- povrch ----------
  const NX = low ? 4 : 8, batches = new Map();
  const quads = (mat, key) => { const id = mat + '|' + key; let b = batches.get(id); if (!b) batches.set(id, b = { mat, key, pos: [], uv: [], col: [] }); return b; };
  let lastCol = null; const C = new T.Color(), U = {}, rnd = mulberry32(811), crumbs = kit.inst('Drobky na cestě', new T.IcosahedronGeometry(1, 0), 'candy', { far: 150 });   // drobková rampa Spodní římsy (zpomaluje)
  function quad(b, a, bb, c, d, col, uv) {
    if (col !== lastCol) C.set(lastCol = col); const { pos, uv: tx, col: cl } = b;
    pos.push(a[0], a[1], a[2], bb[0], bb[1], bb[2], c[0], c[1], c[2], a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    tx.push(uv[0][0], uv[0][1], uv[1][0], uv[1][1], uv[2][0], uv[2][1], uv[0][0], uv[0][1], uv[2][0], uv[2][1], uv[3][0], uv[3][1]); for (let k = 0; k < 6; k++) cl.push(C.r, C.g, C.b);
  }
  for (const r of track.ribs) {
    if (r.ramp) continue;
    const isB = r !== main;
    for (let i = 0; i < r.segs; i++) {
      if (r.gap[i]) continue;
      const j = (i + 1) % r.n, a = edge(r, i, -1), b = edge(r, i, 1), c = edge(r, j, 1), d = edge(r, j, -1), s0 = r.s[i], s1 = r.s[i + 1] ?? r.len, key = 'v' + r.id + ':' + Math.floor(s0 / 90);
      const O = over.get(r), hide = isB && O[0][i] && O[1][i] && O[1][j] && O[0][j], drop = isB ? -0.025 : 0;
      const pl = place(r, i), wet = r.surf[i] === 1, crumb = r.surf[i] === 2, mat = pl === 'most' ? 'planks' : wet ? 'gloss' : crumb ? 'candy' : 'road', B = quads(mat, key);
      if (!hide) for (let k = 0; k < NX; k++) {
        const u0 = k / NX, u1 = (k + 1) / NX, w = r.hw[i] * 2, P = [lerp(a, b, u0), lerp(a, b, u1), lerp(d, c, u1), lerp(d, c, u0)].map((p) => up(p, drop));
        const uv = pl === 'most' ? [[(u0 - 0.5) * w / 9, s0 / 8.4], [(u1 - 0.5) * w / 9, s0 / 8.4], [(u1 - 0.5) * w / 9, s1 / 8.4], [(u0 - 0.5) * w / 9, s1 / 8.4]] : P.map((p) => [(p[0] + p[1] * 0.4) / 17, (p[2] + p[1] * 0.4) / 17]);
        quad(B, P[0], P[1], P[2], P[3], pl === 'most' ? 0xffffff : wet ? 0x3a2430 : crumb ? 0xc9853f : tone(r, s0), uv);
      }
      const spill = !crumb && (r.surf[i + 1] === 2 || r.surf[i - 1] === 2 || r.surf[i - 2] === 2);   // drobky přepadlé přes hranici povrchu
      if ((crumb || spill) && !hide) for (let k = 0; k < (low ? 4 : crumb ? 11 : 6); k++) { const u = rnd(), v = rnd(), z = 0.14 + 0.3 * rnd() ** 3; crumbs({ p: up(lerp(lerp(a, b, u), lerp(d, c, u), v), 0.02), yaw: u * 40, pitch: v * 9, s: [z * 1.2, z * 0.6, z], color: [0xe0a052, 0xb56a2c, 0xf0c27a][k % 3] }); }
      // kde deska leží kousek nad jinou silnicí (napojení ve svahu), uzavře schod krémový čelní pásek
      if (!hide) for (const [p, q, side] of [[a, d, -1], [b, c, 1]]) {
        const m = side < 0 ? 0 : 1; if (!O[m][i] && !O[m][j]) continue;
        const fall = (v) => { if (!O[m][v === p ? i : j]) return 0; track.ground(v[0], v[1] - 0.04, v[2], 0, U); return U.rib >= 0 && U.rib !== r.id ? Math.min(2.5, v[1] - U.y) : 0; }, f0 = fall(p), f1 = fall(q); if (Math.max(f0, f1) < 0.05) continue;
        const F = quads('road', key), out = (v, i, f) => [v[0] + r.rx[i] * side * f * 5, v[1] - f - 0.03, v[2] + r.rz[i] * side * f * 5], p1 = out(p, i, f0), q1 = out(q, j, f1),   // náběh do strany, ať je schod osvětlený jako vozovka
          t = [p, q, q1, p1].map((v) => [(v[0] + v[1]) / 17, (v[2] + v[1]) / 17]); side < 0 ? quad(F, up(p, drop), up(q, drop), q1, p1, PAL.cream, t) : quad(F, up(q, drop), up(p, drop), p1, q1, PAL.cream, t);
      }
      // boky a spodek desky (v tunelu nejsou vidět)
      if (pl === 'tunel' || hide) continue;
      const H = pl === 'most' ? 0.9 : 1.3, G = quads('candy', key), blk = (Math.floor(s0 / 2.6) % 2) === 0;
      for (let [p, q, side] of [[a, d, -1], [b, c, 1]]) {   // na plošině věže je bok krémový, ať z nízkého schodu nezbude tmavý srpek
        { const m = side < 0 ? 0 : 1; if (O[m][i] && O[m][j]) continue; if (O[m][i] !== O[m][j]) { const x = cross(r, p, q, !!O[m][i]); if (O[m][i]) p = x; else q = x; } }   // bok končí tam, kde hrana vstoupí na druhou silnici
        const col = pl === 'vez' && p[1] > 45.7 && p[1] < 48 && Math.hypot(p[0] - W.TC[0], p[2] - W.TC[1]) < (r === main && side < 0 && s0 > S.mesa ? 31.5 : 28) ? PAL.cream : pl === 'vez' || side < 0 ? (pl === 'most' ? PAL.black2 : blk ? PAL.yellow : PAL.black) : pl === 'most' ? PAL.black2 : tint(PAL.cream2, 0.8), p1 = up(p, -H), q1 = up(q, -H), t = [[0, 0], [1, 0], [1, 1], [0, 1]];
        side < 0 ? quad(G, up(p, drop), up(q, drop), q1, p1, col, t) : quad(G, up(q, drop), up(p, drop), p1, q1, col, t);
      }
      if (pl !== 'rimsa') { const t = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => [x * 3, y * 0.5 + s0 / 4]); quad(G, up(a, -H), up(d, -H), up(c, -H), up(b, -H), pl === 'most' ? 0x7a3358 : blk ? 0x8a4a68 : 0x74395a, t); }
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
  // run = { pts, kind, r, side, closed0, closed1 }; kind: 'lano' (můstek a závit), 'tenke' (šroubovice: nižší lano, přes které je vidět spodní závit), 'dvoj' (ostroh vlevo: dvě hladká lana, k1),
  // 'rimsa' (dvě lana na volném okraji), 'tunel' (tlustá trubka), 'sirup' (nízká hrana přelivu řeky), 'most' (kreslí bridge.js)
  const runs = [];
  for (const r of track.ribs) { if (r.ramp) continue; for (const side of [-1, 1]) {
    const E = side < 0 ? r.eL : r.eR, kindOf = (i) => { const pl = place(r, i); return r.gap[i] ? '' : pl === 'tunel' && r.surf[i] === 1 ? (side > 0 ? 'sirup' : '') : pl === 'most' ? 'most' : pl === 'tunel' ? 'tunel' : E[i] === EDGE.wall ? (pl !== 'rimsa' || (r === sh.ledge && side < 0) ? (r !== main || r.s[i] < S.mouth ? 'lano' : side < 0 && r.s[i] < S.rim ? 'dvoj' : r.s[i] > S.helix - 2 ? 'tenke' : 'lano') : 'pata') : 'rimsa'; };
    let cur = null; const N = r.closed ? r.segs * 2 : r.segs; let start = 0;
    if (r.closed) while (start < r.segs && kindOf(start) === kindOf((start + r.segs - 1) % r.segs) && !over.get(r)[side < 0 ? 0 : 1][start]) start++;
    for (let c = 0; c < r.segs; c++) {
      const i = (start + c) % r.segs, j = (i + 1) % r.n, k = kindOf(i), p = edge(r, i, side), q = edge(r, j, side), op = !!over.get(r)[side < 0 ? 0 : 1][i], oq = !!over.get(r)[side < 0 ? 0 : 1][j];
      if (!k || (op && oq)) { cur = null; continue; }
      let a = p, b = q;
      if (op !== oq) { const x = cross(r, p, q, op); if (op) a = x; else b = x; }
      if (!cur || cur.kind !== k || op) runs.push(cur = { r, side, kind: k, pts: [a], s: [r.s[i]], cut0: op, cut1: false });
      cur.pts.push(b); cur.s.push(r.s[i + 1] ?? r.len); if (oq) { cur.cut1 = true; cur = null; }
    }
  } }
  // odsazení od okraje dovnitř: d = číslo nebo (metry od začátku, metry do konce) → číslo
  const inward = (R, d, h) => { const n = R.pts.length, L = [0]; for (let k = 1; k < n; k++) L.push(L[k - 1] + Math.hypot(...[0, 1, 2].map((m) => R.pts[k][m] - R.pts[k - 1][m]))); return R.pts.map((p, k) => { const a = R.pts[Math.max(0, k - 1)], b = R.pts[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, w = (typeof d === 'function' ? d(L[k], L[n - 1] - L[k]) : d) * R.side; return [p[0] + (b[2] - a[2]) / l * w, p[1] + h, p[2] - (b[0] - a[0]) / l * w]; }); };
  const knob = new T.SphereGeometry(1, low ? 7 : 12, low ? 5 : 8), knobs = kit.inst('Knoflíky okrajů', knob, 'gloss', { far: 200 });
  const post = new T.CylinderGeometry(0.17, 0.25, 1, 8).translate(0, 0.5, 0), posts = kit.inst('Sloupky luceren', post, 'gloss', { far: 220 });
  // spoje: konce běhů, které se potkají (špička mezi silnicemi, změna druhu okraje), dostanou společný knoflík a okraj do něj doběhne
  const DEF = { tunel: { d: -0.32, h: 0.28, k: 0.62 }, lano: { d: -0.32, h: 0.42, k: 0.64 }, tenke: { d: -0.34, h: 0.24, k: 0.5 }, dvoj: { d: 0.3, h: 0.17, k: 0.4 }, sirup: { d: -0.3, h: 0.08, k: 0.56 }, rimsa: { d: 0.02, h: 0.16, k: 0.46 }, pata: { d: -0.2, h: 0.2, k: 0.46 } }, joints = [];
  const used = runs.filter((R) => { let l = 0; for (let k = 1; k < R.pts.length; k++) l += Math.hypot(R.pts[k][0] - R.pts[k - 1][0], R.pts[k][2] - R.pts[k - 1][2]); return R.kind !== 'most' && l > 1.6; });
  for (const R of used) { const D = DEF[R.kind], q = inward(R, D.d, D.h); R.joint = [q[0], q[q.length - 1]].map((p) => { let J = joints.find((j) => Math.hypot(j.p[0] - p[0], j.p[1] - p[1], j.p[2] - p[2]) < 2.3); if (!J) joints.push(J = { p: [0, 0, 0], sum: [0, 0, 0], n: 0, k: 0 }); for (let m = 0; m < 3; m++) J.sum[m] += p[m]; J.n++; J.p = J.sum.map((v) => v / J.n); J.k = Math.max(J.k, D.k); return J; }); }
  for (const J of joints) knobs({ p: J.p, s: J.k, color: PAL.black });
  const meet = (R, pts, h = 0) => { const q = pts.slice(); q[0] = up(R.joint[0].p, h); q[q.length - 1] = up(R.joint[1].p, h); return q; };
  const stands = [], gapAt = (r, s) => r.gap0 >= 0 && Math.abs(s - r.gap0) < 3;
  for (const R of used) {
    const key = 'o' + R.r.id + ':' + Math.floor(R.s[0] / 200), chunk = (list) => { for (const g of list) put('gloss', g, { key, name: 'Okraj z pendreku' }); }, D = DEF[R.kind], pts = meet(R, inward(R, D.d, D.h));
    if (R.kind === 'tunel') chunk([kit.tube(pts, 0.55, { sides: low ? 6 : 9, color: PAL.black, cap: false })]);
    else if (R.kind === 'sirup') chunk([kit.tube(pts, 0.5, { sides: low ? 6 : 9, color: PAL.black, cap: false })]);
    else if (R.kind === 'dvoj') for (const d of [0.3, 1.4]) { const f = (a, b) => 0.3 + (d - 0.3) * Math.min(1, Math.min(a, b) / 5); chunk([kit.tube(meet(R, inward(R, f, 0.11), -0.04), 0.2, { sides: low ? 6 : 8, color: PAL.black, cap: false })]); }
    else if (R.kind === 'pata') chunk([kit.tube(pts, 0.36, { sides: 8, color: PAL.black, cap: false })]);
    else if (R.kind === 'lano' || R.kind === 'tenke') {   // lano na okraji, po 13 m lucerna na sloupku
      const thin = R.kind === 'tenke'; chunk(kit.rope(pts, thin ? 0.33 : 0.5, { strands: 3, pitch: thin ? 2.4 : 3.4, step: thin ? 0.7 : 0.75, sides: low ? 4 : 6, colors: [PAL.black, PAL.black2, PAL.black] }));
      const stand = inward(R, D.d - (R.r === sh.ledge ? 0 : 0.22), D.h);   // klecové lucerny o kus dál ven, ať nezasahují nad vozovku
      if (R.side > 0 || R.r === sh.ledge) for (let k = 4; k < pts.length - 2; k += 7) { const p = stand[k]; stands.push(p); posts({ p: up(p, -0.3), s: [1, 1.15, 1], color: 0x7a1f33 }); if (R.r === sh.ledge) kit.lantern(up(p, 1.62), 0.95, { r: 17, power: 1.05 }); else cage(up(p, 1.7), 1.02, { r: 17, power: 1.05 }); }
    } else {   // volný okraj: dvě lana položená na vozovce, za nimi holý fondán; ke koncům se sbíhají do knoflíku, u rampy k okraji
      const s1 = R.s[R.s.length - 1], hold = gapAt(R.r, s1) ? 11 : 0;
      for (const [d, e] of [[0.95, 0], [1.55, 0.34]]) { const f = (a, b) => { const t = Math.min(1, Math.min(a, Math.max(0, b - hold)) / 7), w = t * t * (3 - 2 * t); return 0.1 + e * Math.min(1, Math.min(a, b) / 2) + (d - 0.1 - e) * w; }; chunk(kit.rope(meet(R, inward(R, f, 0.12), -0.06), 0.2, { strands: 2, pitch: 2.2, step: 0.8, sides: low ? 4 : 5, colors: [PAL.black, PAL.black2] })); }
    }
  }

  // ---------- spodky desek ve vzduchu (ostroh, můstek, vlásenka na temeni, závit): pendreková žebra a podélné trubky jako u jazyka; vnější šroubovici má tower.js ----------
  const ribG = kit.tube([[-1.02, -1.05, 0], [-0.86, -1.72, 0], [-0.34, -2.05, 0], [0.34, -2.05, 0], [0.86, -1.72, 0], [1.02, -1.05, 0]], (s, t) => 0.34 + 0.16 * Math.sin(t * Math.PI), { sides: low ? 4 : 6, color: 0xffffff }), ribs = kit.inst('Žebra desek', ribG, 'gloss', { far: 260 });
  for (const [r, a, b] of [[main, S.mouth, S.rim - 1], [main, S.pier + 4, main.gap0], [main, S.mesa + 14, S.helix - 2], [sh.inner, 40, sh.inner.len]]) {
    let last = -9, c = 0; const bars = [[], []]; for (let i = 0; i < r.segs; i++) { const s = r.s[i]; if (s < a || s >= b || r.gap[i] || place(r, i) !== 'vez' || (over.get(r)[0][i] && over.get(r)[1][i])) continue;
      const hw = r.hw[i], o = 0.42; bars.forEach((B, k) => B.push(sh.at(r, s, (k ? o : -o) * hw, -1.75)));
      if (s - last > 5.2) { last = s; const p = sh.at(r, s, 0, 0.1); if (!other(r, edge(r, i, -1)) && !other(r, edge(r, i, 1))) ribs({ p, yaw: Math.atan2(-r.rz[i], r.rx[i]), roll: Math.atan(r.ry[i]), s: [hw, 1, 1], color: c++ % 2 ? 0x2a1620 : 0x7a1f33 }); } }
    for (const B of bars) if (B.length > 2) put('gloss', kit.tube(B, 0.4, { sides: low ? 5 : 7, color: PAL.black }), { key: 'spodky' + r.id + ':' + Math.floor(a / 200), name: 'Podélníky desek' });
  }

  // ---------- značení ----------
  const flat = (r, s, d, h) => sh.at(r, s, d, h), glowKey = 'znaceni';
  function patch(r, s0, s1, d0, d1, col, h, mat = 'glow') { const g = new T.BufferGeometry(), n = Math.max(1, Math.ceil((s1 - s0) / 2)), pos = [], idx = []; for (let k = 0; k <= n; k++) { const s = s0 + (s1 - s0) * k / n; pos.push(...flat(r, s, d0, h), ...flat(r, s, d1, h)); if (k) { const q = k * 2; idx.push(q - 2, q - 1, q + 1, q - 2, q + 1, q); } } g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); put(mat, g, { color: col, key: glowKey, uv: 3, name: 'Značení' }); }
  // dvojité svítící šipky přes šířku w: sytě žlutá výplň s jantarovým lemem, skupiny po 2 z n šipek
  function chevrons(r, s, d, w, n, h = 0.05) {
    const arm = (s0, half, t, col, y) => { for (const side of [-1, 1]) { const run = half * 0.62, q = [[s0 + run, 0], [s0, half], [s0 + t, half], [s0 + run + t, 0]].map(([x, z]) => flat(r, x, d + z * side, y)), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute((side > 0 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]]).flat(), 3)); put('mark', g, { color: col, key: glowKey, uv: 3, name: 'Značení' }); } };
    for (let k = 0; k < n; k++) { const s0 = s + k * w * 0.36; arm(s0 - 0.14, w / 2 + 0.12, w * 0.2 + 0.28, 0xffb915, h); arm(s0, w / 2, w * 0.2, 0xffe714, h + 0.02); }
  }
  for (const p of track.pads) { const r = track.ribs[p.rib]; const w = Math.min(p.hw * 2, r.hw[r.index(p.s0)] * 1.7), len = p.s1 - p.s0; chevrons(r, p.s0 + 0.2, p.d, Math.min(w, len * 1.05), 2); for (const x of [-p.hw * 0.5, p.hw * 0.5]) kit.lamp(flat(r, p.s0 + 3, p.d + x, 1.2), { color: 0xffd21e, r: 8, power: 1.1, halo: 0 }); }
  // stopy po smyku ve šroubovici, na temeni a v ostrohu: dvojice zužujících se oblouků, o odstín tmavších než fondán
  if (!low) { const M = W.marks, rs = mulberry32(3127); for (const [a, b, n] of [[M.mouth + 25, M.mouth + 110, 5], [M.helix - 45, M.exit - 20, 26]]) for (let k = 0; k < n; k++) {
    const s0 = a + (b - a) * (k + rs() * 0.7) / n, len = 14 + rs() * 16, d0 = (rs() - 0.5) * 7, bend = (rs() - 0.5) * 3.4, m = Math.ceil(len / 1.4);
    for (const off of [-0.85, 0.85]) { const pos = []; let P = null; for (let i = 0; i <= m; i++) { const t = i / m, s = s0 + len * t, d = d0 + off + bend * t * t, w = 0.115 * Math.sin(Math.PI * Math.min(1, t * 1.02 + 0.02)) ** 0.6 + 0.01; if (s > main.len || Math.abs(d) + 1.2 > main.hw[main.index(s)]) break; const q = [flat(main, s, d - w, 0.028), flat(main, s, d + w, 0.028)]; if (P) pos.push(...P[0], ...P[1], ...q[1], ...P[0], ...q[1], ...q[0]); P = q; }
      if (!pos.length) continue; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); put('road', g, { color: 0xd9b47e, key: glowKey, uv: 9, name: 'Značení' }); } } }
  const hw0 = main.hw[0], cells = 14; for (let row = 0; row < 2; row++) for (let k = 0; k < cells; k++) patch(main, row * 1.25, (row + 1) * 1.25, -hw0 + k * 2 * hw0 / cells, -hw0 + (k + 1) * 2 * hw0 / cells, (row + k) % 2 ? 0x0d090e : 0xffffff, 0.03, 'cista');

  // ---------- šipky ----------
  const sNear = (p) => { let b = 0, m = 1e9; for (let i = 0; i < main.segs; i++) { const d = (main.px[i] - p[0]) ** 2 + (main.py[i] - p[1]) ** 2 * 4 + (main.pz[i] - p[2]) ** 2; if (d < m) { m = d; b = i; } } return main.s[b]; };
  // svítící cukrová šipka na lékořicové desce: p = střed, R = směr doprava z pohledu jezdce [x, z], dir = −1 vlevo / 1 vpravo; kind 'sipka' (rozcestí), 'zkratka' (s bílým dvojitým klínem) nebo 'ohyb' (dva klíny)
  function arrowSign(p, R, dir, w, h, col, kind) {
    const M = new T.Matrix4().makeBasis(new T.Vector3(R[0], 0, R[1]), new T.Vector3(0, 1, 0), new T.Vector3(-R[1], 0, R[0])).setPosition(...p), shape = (P) => new T.Shape(P.map(([x, y]) => new T.Vector2(x * dir, y))), o = { key: 'sipky', name: 'Rozcestníky' };
    const flat = (P, z, c) => put('mark', new T.ShapeGeometry(shape(P)).translate(0, 0, z).applyMatrix4(M), { ...o, color: c, uv: 3 }), back = (P) => put('gloss', new T.ExtrudeGeometry(shape(P), { depth: 0.16, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 1, steps: 1 }).translate(0, 0, -0.2).applyMatrix4(M), { ...o, color: PAL.black, uv: 2 });
    const arrow = (g) => [[-w / 2 - g, -h * 0.27 - g], [w * 0.05 - g, -h * 0.27 - g], [w * 0.05 - g, -h / 2 - g * 1.7], [w / 2 + g * 1.6, 0], [w * 0.05 - g, h / 2 + g * 1.7], [w * 0.05 - g, h * 0.27 + g], [-w / 2 - g, h * 0.27 + g]], wedge = (x, a, t) => [[x, -a], [x + t, -a], [x + t + a * 0.8, 0], [x + t, a], [x, a], [x + a * 0.8, 0]];
    if (kind === 'ohyb') { const a = w / 2, b = h / 2, e = 0.3; back([[-a, -b + e], [-a + e, -b], [a - e, -b], [a, -b + e], [a, b - e], [a - e, b], [-a + e, b], [-a, b - e]]); for (const x of [-w * 0.4, w * 0.02]) flat(wedge(x, h * 0.36, w * 0.15), 0.06, col); }
    else { back(arrow(0.16)); flat(arrow(0), 0.06, col); if (kind === 'zkratka') for (const x of [-w * 0.4, -w * 0.18]) flat(wedge(x, h * 0.19, w * 0.08), 0.09, 0xffffff); }
    kit.halo([p[0] - R[1] * 0.4, p[1], p[2] + R[0] * 0.4], w * 0.85, col, 0.34);
  }
  // rozcestí: na knoflíku ve špičce mezi větvemi stojí pruhovaný sloupek, nad průjezdem míří žlutá šipka na hlavní trať a růžová do odbočky
  for (const r of track.branches) {
    const R = used.find((q) => q.r === r && used.some((m) => m.r === main && m.cut0 && m.joint[0] === q.joint[0])); if (!R) continue; const p = R.joint[0].p, side = -R.side, i = main.index(sNear(p)), l = Math.hypot(main.rx[i], main.rz[i]) || 1, X = [main.rx[i] / l, main.rz[i] / l], H = 6.75;
    put('cista', braid(kit, [[p[0], p[1], p[2]], [p[0], p[1] + H / 2, p[2]], [p[0], p[1] + H + 0.9, p[2]]], 0.27, { lobes: 6, per: 2, pitch: 2.6, step: low ? 0.9 : 0.55, depth: 0.12, dark: 0.85, colors: [0xe01226, 0xffffff, 0x120d13] }), { key: 'sipky', name: 'Rozcestníky' }); knobs({ p: up(p, H + 1), s: 0.42, color: 0xe01226 });
    const f = [X[1] * 0.42, -X[0] * 0.42]; for (const [d, c, k] of [[-side, 0xffd21a, 'sipka'], [side, 0xff4fa3, 'zkratka']]) arrowSign([p[0] + X[0] * d * 2.1 - f[0], p[1] + H, p[2] + X[1] * d * 2.1 - f[1]], X, d, 3.4, 1.7, c, k);
  }
  // výjezd na most: tři svítící šipky doleva na vnějším okraji
  for (const s0 of [S.exit - 46, S.exit - 31, S.exit - 16]) { let s = s0; for (const o of [0, 2, -2, 4, -4, 6, -6]) { const v = sh.at(main, s0 + o, main.hw[main.index(s0 + o)] + 1.4); if (stands.every((q) => Math.hypot(q[0] - v[0], q[2] - v[2]) > 5)) { s = s0 + o; break; } }   // ne přes lucernu
    const i = main.index(s), l = Math.hypot(main.rx[i], main.rz[i]), rx = main.rx[i] / l, rz = main.rz[i] / l, c = Math.cos(0.45), q = Math.sin(0.45), fx = rz, fz = -rx, hw = main.hw[i], P = sh.at(main, s, hw + 1.9, 2.4);
    const foot = sh.at(main, s, hw - 0.1, -0.9), knee = sh.at(main, s, hw + 1.7, -0.35); put('gloss', kit.tube([foot, knee, [P[0], P[1] - 0.9, P[2]], [P[0], P[1] + 0.3, P[2]]], 0.17, { sides: low ? 5 : 7, color: 0x7a1f33 }), { key: 'sipky', name: 'Rozcestníky' });
    arrowSign([P[0] - fx * 0.32, P[1], P[2] - fz * 0.32], [rx * c - fx * q, rz * c - fz * q], -1, 3.6, 2.4, 0xffd21a, 'ohyb'); }

  // ---------- rampy ----------
  const panel = (p, q, h, color) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...q, ...p, ...up(p, -h), ...q, ...up(p, -h), ...up(q, -h)], 3)); put('candy', g, { color, key: 'rampa', name: 'Rampa' }); };
  for (const r of track.ribs) if (r.ramp) {
    const host = main, a = edge(r, 0, -1), b = edge(r, 0, 1), n = r.n - 1, c = edge(r, n, 1), d = edge(r, n, -1), base = (p) => { const q = {}; track.ground(p[0], p[1] - 0.2, p[2], 0, q); return [p[0], Math.min(p[1] - 0.05, q.rib === r.id ? p[1] - 1.7 : Math.max(q.y, p[1] - 2)), p[2]]; };
    const y0 = sh.at(host, host.gap0 - 0.01, 0)[1], fl = (p) => [p[0], y0 - 0.05, p[2]],   // pata čela na desce můstku
      G = new T.BufferGeometry(), pos = [], tri = (...q) => { for (const p of q) pos.push(...p); };
    tri(a, b, c, a, c, d); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); put('road', G, { color: PAL.cream, key: 'rampa', uv: 9, name: 'Rampa' });
    const iT = host.index(host.gap0 - 1), lT = Math.hypot(host.tx[iT], host.tz[iT]), ahead = (p) => [p[0] + host.tx[iT] / lT * 0.09, p[1] - 0.02, p[2] + host.tz[iT] / lT * 0.09];
    for (let k = 0; k < 11; k++) { const cut = (t) => Math.min(1, Math.max(0, 0.5 + (t / 11 - 0.5) * 1.076)), p = ahead(lerp(d, c, cut(k))), q = ahead(lerp(d, c, cut(k + 1))), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...p, ...q, ...fl(p), ...q, ...fl(q), ...fl(p)], 3)); put('candy', g, { color: k % 2 ? 0xfff6ee : PAL.pink, key: 'rampa', name: 'Rampa' }); }
    for (const [p, q, f] of [[a, d, 0], [c, b, 1]]) { const g = new T.BufferGeometry(); const lo = f ? q : p, hi = f ? p : q; g.setAttribute('position', new T.Float32BufferAttribute(f ? [...hi, ...fl(hi), ...lo] : [...hi, ...lo, ...fl(hi)], 3)); g.computeVertexNormals(); put('candy', g, { color: PAL.pink, key: 'rampa', name: 'Rampa' }); }
    // hrana podle k2: lesklá trubka kolem čela a rohů těsně pod úrovní vozovky, pod ní růžovobílý bok a druhá trubka u spodku desky
    { const fx = host.tx[iT], fz = host.tz[iT], hwE = host.hw[iT], F = (p, m, h) => [p[0] + fx / lT * m, p[1] + h, p[2] + fz / lT * m], side = (x, sd, o, h) => sh.at(host, host.gap0 - x, sd * o, h);
      const wrap = (o, m, h, hf) => { const L = [], cr = (sd) => { const e = side(0.01, sd, o, h), k = F(lerp(d, c, sd < 0 ? 0 : 1), m, 0); k[1] = d[1] + hf; const j = [e[0], (e[1] + k[1]) / 2, e[2]], out = F([e[0], 0, e[2]], m, 0); return [j, [out[0] * 0.75 + e[0] * 0.25, k[1] * 0.7 + j[1] * 0.3, out[2] * 0.75 + e[2] * 0.25], k]; };
        for (const x of [9.2, 7.5, 5.5, 3.6, 1.8]) L.push(side(x, -1, o, h + (hf > -1 ? Math.max(0, 1 - x / 9) * 1.45 : 0))); L.push(...cr(-1)); for (const t of [0.12, 0.3, 0.5, 0.7, 0.88]) { const k = F(lerp(d, c, t), m, 0); k[1] = d[1] + hf; L.push(k); } L.push(...cr(1).reverse()); for (const x of [1.8, 3.6, 5.5, 7.5, 9.2]) L.push(side(x, 1, o, h + (hf > -1 ? Math.max(0, 1 - x / 9) * 1.45 : 0))); return L; };
      const smoothed = (L) => new T.CatmullRomCurve3(L.map((q) => new T.Vector3(...q)), false, 'centripetal').getPoints(low ? 40 : 76).map((q) => [q.x, q.y, q.z]);
      put('gloss', kit.tube(smoothed(wrap(hwE + 0.05, 0.4, -0.46, -0.58)), 0.5, { sides: low ? 7 : 12, color: PAL.black }), { key: 'rampa', name: 'Rampa' });
      put('gloss', kit.tube(smoothed(wrap(hwE + 0.1, 0.3, -1.45, -1.6 - 1.45)), 0.4, { sides: low ? 6 : 9, color: PAL.black }), { key: 'rampa', name: 'Rampa' });
      const hwT = hwE + 0.07, U = []; for (let x = 9; x > 0; x -= 1.5) U.push(side(x, -1, hwT, -0.05)); const e0 = F(side(0.01, -1, hwT, -0.05), 0.09, 0), e1 = F(side(0.01, 1, hwT, -0.05), 0.09, 0); for (let k = 0; k <= 11; k++) U.push(lerp(e0, e1, k / 11)); for (let x = 1.5; x <= 9; x += 1.5) U.push(side(x, 1, hwT, -0.05));
      for (let k = 0; k < U.length - 1; k++) panel(U[k + 1], U[k], 1.4, k % 2 ? 0xfff6ee : PAL.pink); }
    chevrons(r, 1.2, 0, 8, 2, 0.06);
    // lucerny na růžových soudcích za rohy rampy
    for (const side of [-1, 1]) { const e = sh.at(host, host.gap0 - 0.9, side * (host.hw[host.index(host.gap0 - 1)] + 0.85), 0); put('candy', new T.CylinderGeometry(0.62, 0.74, 1.5, low ? 8 : 14).translate(e[0], e[1] + 0.35, e[2]), { color: PAL.pink, key: 'rampa', uv: 2, name: 'Rampa' }); cage(up(e, 2.3), 1.5, { r: 18, power: 1.1 }); }
  }
  return { runs, place };
}
