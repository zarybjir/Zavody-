// Vozovka Pendrekové propasti: krémový fondán, prkna visutého mostu, okraje z pendreku, boky a spodky desek, start,
// zrychlovací pásy a rampy. Okraj je souvislý běh; kde vstoupí na jinou silnici, končí přesně na jejím okraji knoflíkem.
import { EDGE } from '../../sim/track.js';
import { mulberry32 } from '../../core/util.js';
import { braid, cageLantern, wetLicorice } from './tower.js';

export function buildRoad(kit, sh) {
  const { put, PAL, low } = kit, { track, main, S, edge, buried, zoneOf, W } = sh, T = kit.T;
  const mix = (a, b, t) => a + (b - a) * t, lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], up = (p, h) => [p[0], p[1] + h, p[2]];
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
  const CREAM = 0xfaf0de;   // materiál vozovky stahuje zelenou a modrou: chladnější základ vyjde jako světlý krém, který do zlata zahřejí až lucerny (k1, k3)
  // doskokový jazyk: skoro bílý fondán, z letu svítí jako ostrov; k věži plynule přejde do krémové
  const light = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => new T.Color(CREAM).lerp(new T.Color(0xfffefa), k / 8).getHex()), tone = (r, s) => { const x = r === main ? s - S.tongue : r === sh.inner ? s + 2.5 : 1e3; return x < -3 || x > 60 ? CREAM : light[Math.round(8 * (1 - sh.smooth(14, 54, x)))]; };
  // ---------- povrch ----------
  const NX = low ? 4 : 8, batches = new Map();
  const quads = (mat, key) => { const id = mat + '|' + key; let b = batches.get(id); if (!b) batches.set(id, b = { mat, key, pos: [], uv: [], col: [], face: [] }); return b; };
  let lastCol = null; const X = new T.Color(0xbd7430), D = new T.Color(), C = new T.Color(), U = {}, rnd = mulberry32(811), crumbs = kit.inst('Drobky na cestě', new T.IcosahedronGeometry(1, 0), 'candy', { far: 150 });   // drobková rampa Spodní římsy (zpomaluje)
  function quad(b, a, bb, c, d, col, uv) {
    if (col !== lastCol) C.set(lastCol = col); const { pos, uv: tx, col: cl } = b;
    pos.push(a[0], a[1], a[2], bb[0], bb[1], bb[2], c[0], c[1], c[2], a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    tx.push(uv[0][0], uv[0][1], uv[1][0], uv[1][1], uv[2][0], uv[2][1], uv[0][0], uv[0][1], uv[2][0], uv[2][1], uv[3][0], uv[3][1]); for (let k = 0; k < 6; k++) cl.push(C.r, C.g, C.b);
  }
  // o kolik leží okraj v nad silnicí, na kterou vstoupil: 0 = navazuje, leží pod ní, nebo je pod ním jen cesta o patro níž
  const step = (r, v) => { const o = track.onOtherRoad(v[0], v[1], v[2], r.id); if (!o) return 0; track.ground(v[0], v[1] + 0.2, v[2], 0, U, false, o.id); if (U.rib === r.id) track.ground(v[0], v[1] - 0.02, v[2], 0, U); if (U.rib !== o.id) return 0; const h = v[1] - U.y; return h > 0.9 || h < (r === main ? -0.03 : 0.03) ? 0 : Math.max(0.05, h); };
  for (const r of track.ribs) {
    if (r.ramp) continue;
    const isB = r !== main;
    for (let i = 0; i < r.segs; i++) {
      if (r.gap[i]) continue;
      const j = (i + 1) % r.n, a = edge(r, i, -1), b = edge(r, i, 1), c = edge(r, j, 1), d = edge(r, j, -1), s0 = r.s[i], s1 = r.s[i + 1] ?? r.len, key = 'v' + r.id + ':' + Math.floor(s0 / 90);
      const O = over.get(r), hide = isB && O[0][i] && O[1][i] && O[1][j] && O[0][j], drop = isB ? -0.025 : 0;
      const lap = isB && (O[0][i] || O[1][i] || O[0][j] || O[1][j]), sink = (p) => { if (lap) { track.ground(p[0], p[1] - 0.004, p[2], 0, U); if (U.rib >= 0 && U.rib !== r.id && p[1] - U.y < 0.16) return [p[0], Math.min(p[1] + drop, U.y - 0.03 - 0.06 * sh.smooth(0, 1.6, U.hw - Math.abs(U.d))), p[2]]; } return up(p, drop); };   // překryv dvou vozovek: odbočka zajede pod hlavní bez viditelné hrany
      const pl = place(r, i), wet = r.surf[i] === 1, crumb = r.surf[i] === 2, mat = pl === 'most' ? 'planks' : wet ? 'gloss' : 'road', B = quads(mat, key);
      // hladký krém přechází do drobků na 5 m nepravidelnou hranou (barva po vrcholech), obě plochy se pak potkají ve stejném odstínu
      const cr = (s, u) => { if (r.surf[0] === 2) return 1; const e = r.crumbs ||= [0, 1].map((e) => { let v = -99; for (let n = 0; n < r.segs; n++) if (r.surf[n] === 2) { v = e ? r.s[n + 1] ?? r.len : r.s[n]; if (!e) break; } return v; }); if (e[0] < 0) return 0; const j = 1.6 * sh.noise(u * 5.3 + 2, s * 0.45, 3.7); return Math.min(sh.smooth(e[0] - 5.5, e[0] - 0.2, s + j * (s < e[0] - 0.5 ? 1 : 0)), 1 - sh.smooth(e[1] + 0.2, e[1] + 5.5, s + j * (s > e[1] + 0.5 ? 1 : 0))); };
      if (!hide) for (let k = 0; k < NX; k++) {
        const u0 = k / NX, u1 = (k + 1) / NX, w = r.hw[i] * 2, P = [lerp(a, b, u0), lerp(a, b, u1), lerp(d, c, u1), lerp(d, c, u0)].map((p) => sink(p));
        const uv = pl === 'most' ? [[(u0 - 0.5) * w / 9, s0 / 8.4], [(u1 - 0.5) * w / 9, s0 / 8.4], [(u1 - 0.5) * w / 9, s1 / 8.4], [(u0 - 0.5) * w / 9, s1 / 8.4]] : P.map((p) => [(p[0] + p[1] * 0.4) / 17, (p[2] + p[1] * 0.4) / 17]);
        quad(B, P[0], P[1], P[2], P[3], pl === 'most' ? 0xffffff : wet ? 0x3a2430 : crumb ? 0xbd7430 : tone(r, s0), uv);
        if (!crumb && r !== main && r.name === 'spodni') { const f = [cr(s0, u0), cr(s0, u1), cr(s1, u1), cr(s1, u0)]; if (Math.max(...f) > 0) { C.set(tone(r, s0)); const o = B.col.length - 18; [0, 1, 2, 0, 2, 3].forEach((v, n) => { D.copy(C).lerp(X, f[v]).toArray(B.col, o + n * 3); }); lastCol = null; } }
        // Kontaktní stín u paty tunelu, bez další geometrie.
        if (pl === 'tunel' && !wet && (k === 0 || k === NX - 1)) {
          const start = B.col.length - 18;
          for (const v of (k === 0 ? [0,3,5] : [1,2,4])) {
            for (let c = 0; c < 3; c++) B.col[start + v * 3 + c] *= low ? .69 : .48;
          }
        }
      }
      const f0 = crumb ? 1 : r.name === 'spodni' ? cr((s0 + s1) / 2, 0.5) : 0;   // drobky k okrajům rampy řídnou
      if (f0 > 0.02 && !hide) for (let k = 0; k < Math.round((low ? 4 : 11) * f0); k++) { const u = rnd(), v = rnd(), z = 0.14 + 0.3 * rnd() ** 3; crumbs({ p: up(lerp(lerp(a, b, u), lerp(d, c, u), v), 0.02), yaw: u * 40, pitch: v * 9, s: [z * 1.2, z * 0.6, z], color: [0xe0a052, 0xb56a2c, 0xf0c27a][k % 3] }); }
      // kde deska leží kousek nad jinou silnicí (napojení ve svahu), uzavře schod krémový čelní pásek
      if (!hide) for (const [p, q, side] of [[a, d, -1], [b, c, 1]]) {
        const m = side < 0 ? 0 : 1; if (!O[m][i] && !O[m][j]) continue;
        let f0 = O[m][i] ? step(r, p) : 0, f1 = O[m][j] ? step(r, q) : 0; if (Math.max(f0, f1) < 0.02) continue; if (!O[m][i]) f0 = f1; if (!O[m][j]) f1 = f0;   // pásek nezačíná klínem, pod kterým by zůstala díra
        const F = quads('road', key), out = (v, i, f) => { const w = side * Math.min(0.6, f * 5); return [v[0] + r.rx[i] * w, v[1] - f - 0.03, v[2] + r.rz[i] * w]; }, p1 = out(p, i, f0), q1 = out(q, j, f1),   // náběh do strany, ať je schod osvětlený jako vozovka
          t = [p, q, q1, p1].map((v) => [(v[0] + v[1]) / 17, (v[2] + v[1]) / 17]); F.face.push(F.pos.length); side < 0 ? quad(F, up(p, drop), up(q, drop), q1, p1, CREAM, t) : quad(F, up(q, drop), up(p, drop), p1, q1, CREAM, t);
      }
      // boky a spodek desky (v tunelu nejsou vidět)
      if (pl === 'tunel' || hide) continue;
      const H = pl === 'most' ? 0.9 : 1.3, G = quads('candy', key), blk = (Math.floor(s0 / 2.6) % 2) === 0;
      for (let [p, q, side] of [[a, d, -1], [b, c, 1]]) {   // na tmavé plošině věže je bok černý, ať schod nezešedne
        { const m = side < 0 ? 0 : 1; if (O[m][i] && O[m][j]) continue; if (O[m][i] !== O[m][j]) { const x = cross(r, p, q, !!O[m][i]); if (O[m][i]) p = x; else q = x; } }   // bok končí tam, kde hrana vstoupí na druhou silnici
        const col = pl === 'vez' && p[1] > 45.7 && p[1] < 48 && Math.hypot(p[0] - W.TC[0], p[2] - W.TC[1]) < (r === main && side < 0 && s0 > S.mesa ? 31.5 : 28) ? PAL.black : pl === 'vez' || side < 0 ? (pl === 'most' ? PAL.black2 : blk ? PAL.yellow : PAL.black) : pl === 'most' ? PAL.black2 : tint(PAL.cream2, 0.8), p1 = up(p, -H), q1 = up(q, -H), t = [[0, 0], [1, 0], [1, 1], [0, 1]];
        side < 0 ? quad(G, up(p, drop), up(q, drop), q1, p1, col, t) : quad(G, up(q, drop), up(p, drop), p1, q1, col, t);
      }
      if (pl !== 'rimsa') { const t = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => [x * 3, y * 0.5 + s0 / 4]); quad(G, up(a, -H), up(d, -H), up(c, -H), up(b, -H), pl === 'most' ? 0x7a3358 : blk ? 0x3a1a2a : 0x2c1420, t); }
    }
    // čela u mezery a na volném konci
    for (let i = 0; i < r.segs; i++) if (!r.gap[i] && (r.gap[(i + 1) % r.segs] || r.gap[(i + r.segs - 1) % r.segs])) {
      const end = r.gap[(i + 1) % r.segs], n = end ? (i + 1) % r.n : i, a = edge(r, n, -1), b = edge(r, n, 1), G = quads('candy', 'v' + r.id + ':celo');
      for (let k = 0; k < 8; k++) { const p = lerp(a, b, k / 8), q = lerp(a, b, (k + 1) / 8), col = PAL.black, t = [[0, 0], [1, 0], [1, 1], [0, 1]]; end ? quad(G, p, q, up(q, -1.3), up(p, -1.3), col, t) : quad(G, q, p, up(p, -1.3), up(q, -1.3), col, t); }
    }
  }
  for (const b of batches.values()) {
    if (!b.pos.length) continue; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.col, 3)); g.computeVertexNormals();
    for (const o of b.face) for (let k = 0; k < 18; k += 3) g.attributes.normal.array.set([0, 1, 0], o + k);   // čelní pásek má normálu vozovky: schod nedělá tmavý klín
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
  const DEF = { tunel: { d: -0.32, h: 0.28, k: 0.66, r: 0.55 }, lano: { d: -0.06, h: 0.3, k: 0.66, r: 0.5 }, tenke: { d: -0.08, h: 0.2, k: 0.5, r: 0.35 }, dvoj: { d: 0.3, h: 0.17, k: 0.4, r: 0.3 }, sirup: { d: -0.3, h: 0.08, k: 0.56, r: 0.5 }, rimsa: { d: 0.02, h: 0.16, k: 0.46, r: 0.3 }, pata: { d: -0.2, h: 0.2, k: 0.46, r: 0.36 } }, joints = [];
  const used = runs.filter((R) => { let l = 0; for (let k = 1; k < R.pts.length; k++) l += Math.hypot(R.pts[k][0] - R.pts[k - 1][0], R.pts[k][2] - R.pts[k - 1][2]); return R.kind !== 'most' && l > 1.6; });
  for (const R of used) { const D = DEF[R.kind], q = inward(R, D.d, D.h); R.joint = [q[0], q[q.length - 1]].map((p) => { let J = joints.find((j) => Math.hypot(j.p[0] - p[0], j.p[1] - p[1], j.p[2] - p[2]) < 2.3); if (!J) joints.push(J = { p: [0, 0, 0], sum: [0, 0, 0], n: 0, k: 0, R: 0 }); for (let m = 0; m < 3; m++) J.sum[m] += p[m]; J.n++; J.R += D.r; J.p = J.sum.map((v) => v / J.n); J.k = Math.max(J.k, D.k); return J; }); }
  const noses = []; for (const J of joints) { const at = used.filter((R) => R.joint.includes(J)), m = at.filter((R) => R.kind === 'tunel'), two = at.some((R) => R.r !== at[0].r);
    const back = (L) => { const d = [0, 2].map((q) => L.slice(0, 2).reduce((v, R) => { const e = R.joint[0] === J ? 0 : R.pts.length - 1, n = R.pts[e ? e - 2 : 2]; return v + (n[q] - R.pts[e][q]); }, 0)), l = Math.hypot(...d) || 1; return [d[0] / l, d[1] / l]; }, fork = at.some((R) => R.r !== main && R.joint[0] === J);   // back = směr od špičky mezi okraje; fork = odbočka tu začíná (stojí tu rozcestník)
    const ends = m.map((R) => back([R])), spit = m.length > 1 && two && ends[0][0] * ends[1][0] + ends[0][1] * ends[1][1] > 0;   // špička = oba okraje odcházejí stejným směrem; jinak okraj na okraj jen navazuje a stačí knoflík
    if (spit) {   // rozdělení cest v tunelu: jeden oblý nos z jednoho kusu, do kterého obě trubky vyrůstají (tvar níže); výš položená trubka běží rovně, nižší k ní vystoupá
      const d = back(m), c = J.p = [J.p[0] + d[0] * 0.75, Math.max(...m.map((R) => R.pts[R.joint[0] === J ? 0 : R.pts.length - 1][1])) + DEF.tunel.h, J.p[2] + d[1] * 0.75]; noses.push([J, m, d]);
      const e = fork ? 1.5 : 0; kit.lantern([c[0] + d[0] * e, c[1] + 1.12, c[2] + d[1] * e], 0.5, { r: 14, power: 0.9 }); }
    else { knobs({ p: J.p, s: J.k, color: PAL.black }); if (two && !fork && at.some((R) => R.kind === 'lano' || R.kind === 'tenke')) J.lamp = back(at); } }
  kit.spoje = joints; kit.koule = knobs;   // na spoje navazuje obruba plošiny (tower.js)
  // lano do společného knoflíku doběhne plynule: posun i tloušťka se vyrovnají na posledních 5 m
  const meet = (R, pts, h = 0) => { const n = pts.length - 1, L = [0]; for (let k = 1; k <= n; k++) L.push(L[k - 1] + Math.hypot(...[0, 1, 2].map((m) => pts[k][m] - pts[k - 1][m]))); const E = [0, n].map((e, m) => { const j = up(R.joint[m].p, h); return j.map((v, q) => v - pts[e][q]); }), w = (x, e) => 1 - sh.smooth(0, Math.min(L[n] / 2, Math.hypot(...e) > 0.8 ? 2.5 : 5), x);
    return pts.map((p, k) => { const a = k ? w(L[k], E[0]) : 1, b = k < n ? w(L[n] - L[k], E[1]) : 1; return p.map((v, q) => v + E[0][q] * a + E[1][q] * b); }); };
  const thick = (R, r0, len) => { const [a, b] = R.joint.map((J) => J.R / J.n / DEF[R.kind].r), k = Math.min(5, len / 2); return (t) => r0 * (1 + (a - 1) * (1 - sh.smooth(0, k, t * len)) + (b - 1) * (1 - sh.smooth(0, k, (1 - t) * len))); }, lenOf = (P) => { let l = 0; for (let k = 1; k < P.length; k++) l += Math.hypot(...[0, 1, 2].map((m) => P[k][m] - P[k - 1][m])); return l; };
  // pletené lano: tři vypouklé prameny z jedné sítě s hladkými normálami; tloušťka přechází mezi druhy okraje
  const plait = (R, P, r, pitch, step, per) => put('cista', braid(kit, P, thick(R, r * 1.06, lenOf(P)), { pitch, step, per, colors: [0x100b0e, 0x1a1217, 0x100b0e], depth: 0.2, dark: 0.3, uvLen: 4 }), { key: 'o' + R.r.id + ':' + Math.floor(R.s[0] / 200), name: 'Okraj z pendreku' }), pipe = (R, P, r, sides) => { const f = thick(R, r, lenOf(P)); return kit.tube(P, (s, t) => f(t), { sides, color: PAL.black, cap: false }); };
  // nos: jediná plocha od špičky až tam, kde se tunely rozejdou. Řez = bok do země, oblouk přes první trubku, hřbet, oblouk přes druhou, bok do země; kolem paty váleček po zemi
  for (const [J, m, d] of noses) { const O = [-d[1], d[0]], c = J.p, K = low ? 4 : 5, Q = low ? 3 : 4, ang = Math.PI / 2;
    let [A, B] = m.slice(0, 2).map((R) => { const P = meet(R, inward(R, DEF.tunel.d, DEF.tunel.h)); return kit.resample(R.joint[0] === J ? P : P.reverse(), 0.8); });
    const lat = (P, k = 6) => (P[Math.min(k, P.length - 1)][0] - c[0]) * O[0] + (P[Math.min(k, P.length - 1)][2] - c[2]) * O[1]; if (lat(A) > lat(B)) [A, B] = [B, A];   // A leží proti směru O
    let n = 2; while (n < 28 && n < A.length - 1 && n < B.length - 1 && Math.hypot(A[n][0] - B[n][0], A[n][2] - B[n][2]) < 4.5) n++;
    const RN = 0.66, HN = 0.8, rad = (j) => mix(RN, 0.42, sh.smooth(1, 7, j)), top = (j) => mix(HN, 0.62, sh.smooth(1, 6, j));
    const sec = (j) => { const k = Math.max(0, j - K), w = [B[k][0] - A[k][0], B[k][2] - A[k][2]], l = Math.hypot(...w) || 1, t = sh.smooth(0, 3, k), q = [mix(O[0], w[0] / l, t), mix(O[1], w[1] / l, t)], s = Math.min(1, j / K) * ang; return { a: A[k], b: B[k], q, r: rad(k) * Math.sin(s), h: top(k) * (0.02 + 0.98 * Math.sin(s)), f: j < K ? -RN * Math.cos(s) : 0, D: Math.hypot(...w) }; };   // prvních K řezů = zaoblená příď
    const nu = Q * 2 + 6, prof = (i) => i === 0 ? [0, 0, 1, -1.7] : i === nu ? [1, 0, 1, -1.7] : i <= Q + 1 ? [0, (i - 1) / Q * ang] : i >= nu - Q - 1 ? [1, (nu - 1 - i) / Q * ang] : [[0.05, 0.4, 0.95][i - Q - 2], ang, 0];
    put('gloss', kit.sheet(nu, K + n, (u, v, i, j) => { /* od nižší trubky stoupá hřbet strmě a zakryje dělicí stěnu tunelů */ const S = sec(j), [t, ph, , y] = prof(i), p = lerp(S.a, S.b, t), dy = S.b[1] - S.a[1], low1 = dy < 0 ? 1 - t : t, side = t <= 0 ? -1 : t >= 1 ? 1 : 0, o = side * S.r * (y ? 1 : Math.cos(ph)) + (low1 < 0.1 && ph ? (dy < 0 ? 0.3 : -0.3) * Math.sin(ph) * sh.smooth(K, K + 3, j) * Math.min(1, Math.abs(dy) * 2) : 0); return [p[0] + S.q[0] * o + d[0] * S.f, p[1] + Math.abs(dy) * (1 - (1 - low1) ** 14 - low1) + (y || S.h * Math.sin(ph) + 0.22 * Math.min(1, S.D / 1.5) * Math.sin(t * Math.PI)), p[2] + S.q[1] * o + d[1] * S.f]; }, { uv: (u, v) => [u * 2, v * (K + n) * 0.27] }), { color: PAL.black, key: 'nosy', name: 'Okraj z pendreku' });
    // váleček kolem paty: výška podle vozovky pod ním, vyhlazená přes schod mezi cestami
    const foot = [], G = (x, z) => { track.ground(x, c[1] + 0.4, z, 0, U); return U.rib >= 0 ? U.y : -99; }, H = (x, z) => { const N = Array.from({ length: 72 }, (_, k) => { const e = 0.1 * (1 + k % 6); return [e, G(x + Math.cos(k * 0.5236) * e, z + Math.sin(k * 0.5236) * e)]; }).filter((q) => q[1] > -99), g = Math.max(G(x, z), Math.min(...N.map((q) => q[1]))); return N.reduce((y, [e, v]) => Math.max(y, mix(v, g, e / 0.62)), g); }, M = 3, rf = 0.04;   // H = povrch i se šikmým páskem schodu
    const side = (j, P, s) => { const S = sec(K + j), o = s * (S.r + rf) * (j === M ? 0.35 : 1); foot.push([S[P][0] + S.q[0] * o, S[P][2] + S.q[1] * o]); }; for (let j = M; j > 0; j--) side(j, 'a', -1); for (let k = 0; k <= 12; k++) { const g = k / 12 * Math.PI, x = -Math.cos(g) * (RN + rf), y = Math.sin(g) * (RN + rf); foot.push([c[0] + O[0] * x - d[0] * y, c[2] + O[1] * x - d[1] * y]); } for (let j = 1; j <= M; j++) side(j, 'b', 1);
    let F = kit.resample(foot.map(([x, z]) => [x, 0, z]), 0.2).map(([x, , z]) => [x, H(x, z), z]); const w = 4; F = F.map((p, i) => { let s = 0; for (let k = -w; k <= w; k++) s += F[Math.min(F.length - 1, Math.max(0, i + k))][1]; return [p[0], Math.max(s / (2 * w + 1), p[1]) + 0.08, p[2]]; });
    put('gloss', kit.tube(F, (s, t) => 0.06 + 0.16 * sh.smooth(0, 0.22, Math.min(t, 1 - t)), { sides: 7, color: PAL.black }), { key: 'nosy', name: 'Okraj z pendreku' }); }
  const signs = [S.exit - 46, S.exit - 31, S.exit - 16].map((s) => [s, sh.at(main, s, main.hw[main.index(s)] + 1.4)]);   // směrové tabule před mostem: lucerny u nich nestojí, svítí tabule
  const warn = [], stands = [], gapAt = (r, s) => r.gap0 >= 0 && Math.abs(s - r.gap0) < 3;
  for (const J of joints) if (J.lamp) { const p = [J.p[0] + J.lamp[0] * 3.3, J.p[1], J.p[2] + J.lamp[1] * 3.3]; stands.push([...p, 17]); posts({ p: up(p, -0.3), s: [1, 1, 1], color: 0x7a1f33 }); cage(up(p, 1.3), 0.7, { r: 17, power: 0.85 }); }   // špička mezi větvemi: jediná lucerna, další až o 17 m dál
  for (const R of used) {
    const key = 'o' + R.r.id + ':' + Math.floor(R.s[0] / 200), chunk = (list) => { for (const g of list) put('gloss', g, { key, name: 'Okraj z pendreku' }); }, D = DEF[R.kind], pts = meet(R, inward(R, D.d, D.h));
    if (R.kind === 'tunel') chunk([pipe(R, pts, 0.55, low ? 6 : 9)]);
    else if (R.kind === 'sirup') chunk([pipe(R, pts, 0.5, low ? 6 : 9)]);
    else if (R.kind === 'dvoj') for (const d of [0.3, 1.4]) { const f = (a, b) => 0.3 + (d - 0.3) * Math.min(1, Math.min(a, b) / 5); chunk([pipe(R, meet(R, inward(R, f, 0.11), -0.04), 0.2, low ? 6 : 8)]); }
    else if (R.kind === 'pata') chunk([pipe(R, pts, 0.36, 8)]);
    else if (R.kind === 'lano' || R.kind === 'tenke') {   // lano na okraji, po 9 m lucerna na sloupku
      const thin = R.kind === 'tenke'; plait(R, pts, thin ? 0.4 : 0.52, thin ? 3 : 3.6, low ? 0.6 : thin ? 0.4 : 0.48, low ? 3 : 4);
      const stand = inward(R, R.r === sh.ledge ? -0.36 : -0.58, D.h);   // klecové lucerny o kus dál ven, ať nezasahují nad vozovku
      if (R.side > 0 || R.r === sh.ledge) { const len = lenOf(stand), gap = R.r === sh.ledge ? 13 : 9, n = Math.max(0, Math.round((len - 10) / gap)); let k = 0, l = 0;   // u špičky mezi větvemi zůstane 5 m volných
        for (let q = 0; q <= n; q++) { const s = 5 + (n ? q * (len - 10) / n : 0); let d; while (k < stand.length - 2 && l + (d = Math.hypot(...[0, 1, 2].map((m) => stand[k + 1][m] - stand[k][m]))) < s) { l += d; k++; } const p = lerp(stand[k], stand[k + 1], Math.min(1, (s - l) / (d || 1)));
          if (gapAt(R.r, R.s[R.s.length - 1]) && len - s < 7 || stands.some((o) => Math.hypot(o[0] - p[0], o[2] - p[2]) < (o[3] || 5.5) && Math.abs(o[1] - p[1]) < 3) || R.r !== main && track.onOtherRoad(p[0], p[1], p[2], R.r.id, 1.6) || R.r === main && signs.some(([, o]) => Math.hypot(o[0] - p[0], o[2] - p[2]) < 9 && Math.abs(o[1] - p[1]) < 4)) continue;   // ne vedle luceren rampy a směrových tabulí ani dvakrát u jedné špičky
          stands.push(p); posts({ p: up(p, -0.3), s: [1, 1.15, 1], color: 0x7a1f33 }); if (R.r === sh.ledge) kit.lantern(up(p, 1.62), 0.95, { r: 17, power: 1.05 }); else cage(up(p, 1.7), 1.02, { r: 17, power: 0.85 }); } }
    } else {   // volný okraj: dvě lana položená na vozovce, za nimi holý fondán; ke koncům se sbíhají do knoflíku, u rampy k okraji
      const s1 = R.s[R.s.length - 1], hold = gapAt(R.r, s1) ? 11 : 0;
      for (const [d, e] of [[0.22, 0], [0.72, 0.1]]) { const f = (a, b) => { const t = Math.min(1, Math.min(a, Math.max(0, b - hold)) / 7), w = t * t * (3 - 2 * t); return 0.1 + e * Math.min(1, Math.min(a, b) / 2) + (d - 0.1 - e) * w; }; plait(R, meet(R, inward(R, f, 0.15), -0.06), 0.24, 2.6, low ? 0.6 : 0.36, low ? 2 : 3); }
      if (main === R.r) for (let k = 0; k < R.pts.length - 1; k++) warn.push([R, k]);
    }
  }

  // ---------- spodky desek ve vzduchu (ostroh, můstek, vlásenka na temeni, závit): pendreková žebra a podélné trubky jako u jazyka; vnější šroubovici má tower.js ----------
  const ribG = kit.tube(   /* šířka pro polovinu silnice 7 m; konce mizí v desce */ [[-6.5, -1.1, 0], [-5.7, -1.7, 0], [-2.4, -2.05, 0], [2.4, -2.05, 0], [5.7, -1.7, 0], [6.5, -1.1, 0]], (s, t) => 0.34 + 0.16 * Math.sin(t * Math.PI), { sides: low ? 4 : 6, color: 0xffffff }), ribs = kit.inst('Žebra desek', ribG, 'gloss', { far: 260 });
  for (const [r, a, b] of [[main, S.mouth, S.rim - 1], [main, S.pier + 4, main.gap0], [main, S.mesa + 14, S.helix - 2], [sh.inner, 40, sh.inner.len]]) {
    let last = -9, c = 0; const bars = [[], []]; for (let i = 0; i < r.segs; i++) { const s = r.s[i]; if (s < a || s >= b || r.gap[i] || place(r, i) !== 'vez' || (over.get(r)[0][i] && over.get(r)[1][i])) continue;
      const hw = r.hw[i], o = 0.42; bars.forEach((B, k) => B.push(sh.at(r, s, (k ? o : -o) * hw, -1.75)));
      if (s - last > 5.2) { last = s; const p = sh.at(r, s, 0, 0.1); if (!other(r, edge(r, i, -1)) && !other(r, edge(r, i, 1))) ribs({ p, yaw: Math.atan2(-r.rz[i], r.rx[i]), roll: Math.atan(r.ry[i]), s: [hw / 7, 1, 1], color: c++ % 2 ? 0x2a1620 : 0x7a1f33 }); } }
    for (const B of bars) if (B.length > 2) put('gloss', kit.tube(B, 0.4, { sides: low ? 5 : 7, color: PAL.black }), { key: 'spodky' + r.id + ':' + Math.floor(a / 200), name: 'Podélníky desek' });
  }

  // ---------- značení ----------
  const flat = (r, s, d, h) => sh.at(r, s, d, h), glowKey = 'znaceni';
  function patch(r, s0, s1, d0, d1, col, h, mat = 'glow') { const g = new T.BufferGeometry(), n = Math.max(1, Math.ceil((s1 - s0) / 2)), pos = [], idx = []; for (let k = 0; k <= n; k++) { const s = s0 + (s1 - s0) * k / n; pos.push(...flat(r, s, d0, h), ...flat(r, s, d1, h)); if (k) { const q = k * 2; idx.push(q - 2, q - 1, q + 1, q - 2, q + 1, q); } } g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); put(mat, g, { color: col, key: glowKey, uv: 3, name: 'Značení' }); }
  // dvojité svítící šipky přes šířku w: sytě žlutá výplň s jantarovým lemem, skupiny po 2 z n šipek
  function chevrons(r, s, d, w, n, h = 0.05, c = [0xffad12, 0xfff056]) {
    const arm = (s0, half, t, col, y) => { for (const side of [-1, 1]) { const run = half * 0.76, q = [[s0 + run, 0], [s0, half], [s0 + t, half], [s0 + run + t, 0]].map(([x, z]) => flat(r, x, d + z * side, y)), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute((side > 0 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]]).flat(), 3)); put('mark', g, { color: col, key: glowKey, uv: 3, name: 'Značení' }); } };
    for (let k = 0; k < n; k++) { const s0 = s + k * w * 0.36; arm(s0 - 0.14, w / 2 + 0.12, w * 0.15 + 0.28, c[0], h); arm(s0, w / 2, w * 0.15, c[1], h + 0.02); }
  }
  for (const p of track.pads) { const r = track.ribs[p.rib]; const w = Math.min(p.hw * 2, r.hw[r.index(p.s0)] * 1.7), len = p.s1 - p.s0; chevrons(r, p.s0 + 0.2, p.d, Math.min(w, len * 1.05), 2); for (const x of [-p.hw * 0.5, p.hw * 0.5]) kit.lamp(flat(r, p.s0 + 3, p.d + x, 1.2), { color: 0xffd21e, r: 8, power: 1.1, halo: 0 }); }
  // nechráněná hrana (římsa, můstek, jazyk, temeno): za lanem pás černožlutých dílků, tady zábradlí nedrží
  { const pos = { 0: [], 1: [] }; for (const [R, k] of warn) { const s0 = R.s[k], s1 = R.s[k + 1]; if (main.gap0 - s1 < 13 && main.gap0 > s0) continue; const n = Math.max(1, Math.round((s1 - s0) / 1.7)), q = (u, d) => { const a = lerp(R.pts[k], R.pts[k + 1], u), i = main.index(s0); return [a[0] - main.rx[i] * R.side * d, a[1] - main.ry[i] * R.side * d + 0.03, a[2] - main.rz[i] * R.side * d]; };
      for (let m = 0; m < n; m++) { const [A, B, E, G] = [q(m / n, 1.12), q((m + 1) / n, 1.12), q((m + 1) / n, 1.62), q(m / n, 1.62)]; pos[(Math.round(s0 / 1.7) + m) % 2].push(...(R.side > 0 ? [A, B, E, A, E, G] : [A, E, B, A, G, E]).flat()); } }
    for (const m of [0, 1]) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos[m], 3)); put('road', g, { color: m ? 0xf2b41c : 0x1c1218, key: glowKey, uv: 9, name: 'Značení' }); } }
  // stopy po smyku ve šroubovici, na temeni a v ostrohu: dvojice zužujících se oblouků, o odstín tmavších než fondán
  if (!low) { const M = W.marks, rs = mulberry32(3127); for (const [a, b, n] of [[M.mouth + 25, M.mouth + 110, 5], [M.helix - 45, M.exit - 20, 26]]) for (let k = 0; k < n; k++) {
    const s0 = a + (b - a) * (k + rs() * 0.7) / n, len = 14 + rs() * 16, d0 = (rs() - 0.5) * 7, bend = (rs() - 0.5) * 3.4, m = Math.ceil(len / 1.4);
    for (const off of [-0.85, 0.85]) { const pos = []; let P = null; for (let i = 0; i <= m; i++) { const t = i / m, s = s0 + len * t, d = d0 + off + bend * t * t, w = 0.115 * Math.sin(Math.PI * Math.min(1, t * 1.02 + 0.02)) ** 0.6 + 0.01; if (s > main.len || Math.abs(d) + 1.2 > main.hw[main.index(s)]) break; const q = [flat(main, s, d - w, 0.028), flat(main, s, d + w, 0.028)]; if (P) pos.push(...P[0], ...P[1], ...q[1], ...P[0], ...q[1], ...q[0]); P = q; }
      if (!pos.length) continue; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); put('road', g, { color: 0xd8c39c, key: glowKey, uv: 9, name: 'Značení' }); } } }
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
    const R = used.find((q) => q.r === r && used.some((m) => m.r === main && m.cut0 && m.joint[0] === q.joint[0])); if (!R) continue; const p = R.joint[0].p, side = -R.side, i = main.index(sNear(p)), l = Math.hypot(main.rx[i], main.rz[i]) || 1, X = [main.rx[i] / l, main.rz[i] / l], big = r === sh.inner ? 1.5 : 1, H = big > 1 ? 7.9 : 6.75;
    put('cista', braid(kit, [[p[0], p[1], p[2]], [p[0], p[1] + H / 2, p[2]], [p[0], p[1] + H + 0.9, p[2]]], 0.27, { lobes: 6, per: 2, pitch: 2.6, step: low ? 0.9 : 0.55, depth: 0.12, dark: 0.85, colors: [0xe01226, 0xffffff, 0x120d13] }), { key: 'sipky', name: 'Rozcestníky' }); knobs({ p: up(p, H + 1), s: 0.42, color: 0xe01226 });
    const f = [X[1] * 0.42, -X[0] * 0.42]; for (const [d, c, k] of [[-side, 0xffd21a, 'sipka'], [side, 0xff4fa3, 'zkratka']]) arrowSign([p[0] + X[0] * d * 2.1 * big - f[0], p[1] + H, p[2] + X[1] * d * 2.1 * big - f[1]], X, d, 3.4 * big, 1.7 * big, c, k);
    if (big > 1) {   // odbočka na závit: za šipkami tmavý štít (jinak splynou s nohou koruny) a růžové šipky na vozovce
      const M = new T.Matrix4().makeBasis(new T.Vector3(X[0], 0, X[1]), new T.Vector3(0, 1, 0), new T.Vector3(-X[1], 0, X[0])).setPosition(p[0], p[1] + H, p[2]), a = 6.3, b = 2.15, e = 0.7, oct = (g) => new T.Shape([[-a, -b + e], [-a + e, -b], [a - e, -b], [a, -b + e], [a, b - e], [a - e, b], [-a + e, b], [-a, b - e]].map(([x, y]) => new T.Vector2(x - Math.sign(x) * g, y - Math.sign(y) * g)));
      put('gloss', new T.ExtrudeGeometry(oct(0), { depth: 0.2, bevelEnabled: false, steps: 1 }).translate(0, 0, -0.1).applyMatrix4(M), { key: 'sipky', name: 'Rozcestníky', color: PAL.black, uv: 3 }); const rim = oct(0.12); rim.holes.push(oct(0.34)); put('mark', new T.ShapeGeometry(rim).translate(0, 0, 0.12).applyMatrix4(M), { key: 'sipky', name: 'Rozcestníky', color: 0xffb915, uv: 3 });
      for (const s of [27, 43]) chevrons(r, s, 0, 6.4, 2, 0.07, [0xffffff, 0xff4fa3]); }
  }
  // výjezd na most: tři svítící šipky doleva na vnějším okraji
  for (const [s, v] of signs) { kit.lamp([v[0], v[1] + 2, v[2]], { color: 0xffb450, r: 17, power: 0.9, halo: 0 });
    const i = main.index(s), l = Math.hypot(main.rx[i], main.rz[i]), rx = main.rx[i] / l, rz = main.rz[i] / l, c = Math.cos(0.45), q = Math.sin(0.45), fx = rz, fz = -rx, hw = main.hw[i], P = sh.at(main, s, hw + 1.9, 2.4);
    const foot = sh.at(main, s, hw - 0.1, -0.9), knee = sh.at(main, s, hw + 1.7, -0.35); put('gloss', kit.tube([foot, knee, [P[0], P[1] - 0.9, P[2]], [P[0], P[1] + 0.3, P[2]]], 0.17, { sides: low ? 5 : 7, color: 0x7a1f33 }), { key: 'sipky', name: 'Rozcestníky' });
    arrowSign([P[0] - fx * 0.32, P[1], P[2] - fz * 0.32], [rx * c - fx * q, rz * c - fz * q], -1, 3.6, 2.4, 0xffd21a, 'ohyb'); }

  // ---------- rampy ----------
  const panel = (p, q, h, color) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...q, ...p, ...up(p, -h), ...q, ...up(p, -h), ...up(q, -h)], 3)); put('candy', g, { color, key: 'rampa', name: 'Rampa' }); };
  for (const r of track.ribs) if (r.ramp) {
    const host = main, n = r.n - 1, rim = (i, side) => { const w = Math.min(r.hw[i], host.hw[host.index(host.gap0 - 1)]) * side; return [r.px[i] + r.rx[i] * w, r.py[i] + r.ry[i] * w, r.pz[i] + r.rz[i] * w]; },   // plocha k okraji silnice, zbytek pevné šířky kryjí lana
      a = rim(0, -1), b = rim(0, 1), c = rim(n, 1), d = rim(n, -1), base = (p) => { const q = {}; track.ground(p[0], p[1] - 0.2, p[2], 0, q); return [p[0], Math.min(p[1] - 0.05, q.rib === r.id ? p[1] - 1.7 : Math.max(q.y, p[1] - 2)), p[2]]; };
    const y0 = sh.at(host, host.gap0 - 0.01, 0)[1], fl = (p) => [p[0], y0 - 0.05, p[2]],   // pata čela na desce můstku
      G = new T.BufferGeometry(), pos = [], tri = (...q) => { for (const p of q) pos.push(...p); };
    tri(a, b, c, a, c, d); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); put('road', G, { color: CREAM, key: 'rampa', uv: 9, name: 'Rampa' });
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
