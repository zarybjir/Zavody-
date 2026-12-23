// Tunely Pendrekové propasti: vnitřek duté lékořicové trubky s fondánovými prstenci a medvídkovými lucernami.
// Každý dutý díl (trubka, okno, ústí, dóm) má pole F(x, y, z): záporné uvnitř dutiny. Kreslí se jen obrys SJEDNOCENÍ dutin:
// plocha dílu se ořízne tam, kde leží uvnitř jiného. Spoj trubky s oknem, ústím a dómem se roztaví do oblého přechodu (melt),
// hranu dvou trubek zakryje lékořicový oblouk. Rozcestí jsou tak průjezdná.
import { thOf, dth, polar } from './shape.js';
import { buildDome } from './tunnels-dome.js';
import { buildHall } from './tunnels-hall.js';
import { buildMouth } from './tunnels-mouth.js';

const RAD = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t, lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], P26 = 2.6;

export function buildTunnels(kit, sh) {
  const { T, PAL, low, put } = kit, { main, adit, ledge, W, S, smooth, noise, dome } = sh, FACE = W.RW + 0.4;
  materials(kit);

  // ---------- průřez trubky ----------
  // elipsa se středem ve výšce c: nahoru poloosa H, dolů D; v úrovni silnice má polovinu šířky w, nejširší je X (kulatá roura jako v náhledu)
  const section = (r, i) => {
    const q = sh.tube(r, i) || sh.tube(r, i - 3) || sh.tube(r, i + 3), hw = r.hw[i], big = r === main ? 1 : 0, w = q.w, sg = r === main ? r.s[i] - S.gate : 0, sm = r === main ? smooth(S.mouth - 32, S.mouth - 12, r.s[i]) : 0, zd = r === main ? r.s[i] - dome.sMain : 1e9, tr = big ? smooth(-70, -28, zd) * (1 - smooth(20, 34, zd)) : 0;   // tr = trychtýř před dómem, sm = stažení u ústí
    const h = q.h + (big ? 0.7 + 1.9 * (1 - smooth(285, 302, sg) * (1 - smooth(352, 372, sg))) - 1.5 * sm + 6.5 * tr : 1), X = w + (big ? 1.5 - 0.7 * sm + 3 * tr : 1.15), c = h * (0.42 - 0.1 * tr);
    return { hw, w, h, X, c, H: h - c, D: c / Math.sqrt(1 - (w / X) ** 2) };
  };
  const KEYS = ['hw', 'w', 'h', 'X', 'c', 'H', 'D'];

  const LESK = 0x1c8cbe;   // barva pro materiál tunel: roztavený povrch (b nad r) a černý lesk (g nad r), viz WET
  const smoothLine = (P, n) => { for (let e = 0; e < n; e++) P = P.map((p, i) => i && i < P.length - 1 ? p.map((v, m) => v * 0.5 + (P[i - 1][m] + P[i + 1][m]) * 0.25) : p); return P; };

  // ---------- díly ----------
  const parts = [];
  // trubka pásu r mezi vzorky a … b; low0 = o kolik leží podlaha níž než silnice
  function tubePart(id, r, a, b, sink) {
    const n = b - a + 1, wrap = (k) => r.closed ? (k + r.n) % r.n : k, sec = [], C = [], s = []; let len = 0;
    for (let k = 0; k < n; k++) { const i = wrap(a + k), l = Math.hypot(r.rx[i], r.rz[i]), tl = Math.hypot(r.tx[i], r.tz[i]);
      C.push([r.px[i], r.py[i], r.pz[i], r.rx[i] / l, r.rz[i] / l, r.ry[i] / l, r.tx[i] / tl, r.tz[i] / tl]); sec.push(section(r, i)); if (k) len += Math.hypot(C[k][0] - C[k - 1][0], C[k][1] - C[k - 1][1], C[k][2] - C[k - 1][2]); s.push(len); }
    const grid = new Map(), G = 10; C.forEach((c, k) => { const x = Math.floor(c[0] / G), z = Math.floor(c[2] / G); for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const q = (x + i) * 4096 + z + j; let l = grid.get(q); if (!l) grid.set(q, l = []); l.push(k); } });
    const Z = {};
    // poloha bodu vůči trubce: kk = vzorek (necelý), x = do strany, y = nad silnicí, e = přesah za konec v m
    function loc(x, y, z) {
      const l = grid.get(Math.floor(x / G) * 4096 + Math.floor(z / G)); if (!l) return null;
      let m = 1e9, b0 = -1; for (const k of l) { const c = C[k], dy = y - c[1] - 4, d = (c[0] - x) ** 2 + (c[2] - z) ** 2 + dy * dy * 0.25; if (d < m) { m = d; b0 = k; } } if (b0 < 0) return null;
      const c = C[b0], al = (x - c[0]) * c[6] + (z - c[2]) * c[7]; let j = al >= 0 ? b0 : b0 - 1, e = 0; if (j < 0) { j = 0; } if (j > n - 2) j = n - 2;
      const p = C[j], q = C[j + 1], dx = q[0] - p[0], dz = q[2] - p[2], L2 = dx * dx + dz * dz; let t = ((x - p[0]) * dx + (z - p[2]) * dz) / L2; if (t < 0) { if (j === 0) e = -t * Math.sqrt(L2); t = 0; } else if (t > 1) { if (j === n - 2) e = (t - 1) * Math.sqrt(L2); t = 1; }
      const rx = mix(p[3], q[3], t), rz = mix(p[4], q[4], t), X = (x - mix(p[0], q[0], t)) * rx + (z - mix(p[2], q[2], t)) * rz;
      Z.k = j; Z.t = t; Z.x = X; Z.y = y - mix(p[1], q[1], t) - mix(p[5], q[5], t) * X; Z.e = e; Z.s = mix(s[j], s[j + 1], t); return Z;
    }
    const at = (kf) => { const j = Math.min(n - 2, Math.max(0, Math.floor(kf))), t = kf - j, o = {}; for (const k of KEYS) o[k] = mix(sec[j][k], sec[j + 1][k], t); o.C = C[j].map((v, m) => mix(v, C[j + 1][m], t)); o.s = mix(s[j], s[j + 1], t); return o; };
    function F(x, y, z) {
      const q = loc(x, y, z); if (!q) return 9; const o = sec[q.k], p = sec[q.k + 1], m = (k) => mix(o[k], p[k], q.t), c = m('c'), X = m('X'), v = q.y - c, H = m(v > 0 ? 'H' : 'D');
      return Math.max((Math.hypot(q.x / X, v / H) - 1) * Math.min(X, m('H')), -sink - q.y, q.e > 0.02 ? q.e : -9);
    }
    // bod profilu: a 0 … 1 od pravé paty přes strop k levé
    const wall = (o, a, inset = 0) => { const f0 = Math.asin(Math.min(1, (o.c + sink + 0.15) / o.D)), f = mix(-f0, Math.PI + f0, a), x = (o.X - inset) * Math.cos(f), y = o.c + (Math.sin(f) > 0 ? o.H - inset : o.D) * Math.sin(f); return [o.C[0] + o.C[3] * x, o.C[1] + o.C[5] * x + y, o.C[2] + o.C[4] * x, x, y]; };
    const place = (o, x, y) => [o.C[0] + o.C[3] * x, o.C[1] + o.C[5] * x + y, o.C[2] + o.C[4] * x];
    const p = { id, kind: 'tube', rank: 1, r, a, n, sec, C, s, len, loc, at, F, wall, place, sink, s0: r.s[wrap(a)], kOf: (v) => { let k = 0; while (k < n - 2 && s[k + 1] < v) k++; return k + Math.min(1, Math.max(0, (v - s[k]) / (s[k + 1] - s[k]))); } };
    parts.push(p); return p;
  }
  // průchod skálou ke stěně propasti (okno, ústí): řez ve válci r = konst. je elipsa otvoru; k(r) mění střed a velikost
  function bore(o, r1, K, floorOf) {
    const seed = o.th * 3.1, soft = o.id === 'okno' ? 0.45 : 0.25, wob = (f, r) => soft * (0.055 * noise(Math.cos(f) * 1.7 + seed, Math.sin(f) * 1.7, r / 3.5) + 0.03 * noise(Math.cos(f) * 5 + seed, Math.sin(f) * 5, r / 1.6)) * smooth(FACE, FACE + 2, r) - lobes(f, r);
    // laloky ostění okna: oblé provazce taveniny stékající do hloubky; k prahu silnice a ke hraně otvoru se vyhladí
    const lobes = (f, r) => { if (o.id !== 'okno') return 0; const c = Math.cos(f), s = Math.sin(f), n = noise(c * 2.5 + seed + 0.3 * Math.sin(r * 0.5), s * 2.5 + 7, r / 11), k = smooth(FACE - 0.1, FACE + 2.4, r) * (1 - smooth(r1 - 9, r1 - 4, r)) * (s < 0.1 ? 1 - smooth(r1 - 14, r1 - 9.5, r) * smooth(0.1, -0.35, s) : 1); return k * 0.05 * (1 - smooth(0, 0.42, Math.abs(n))); };   // spád mírný, jinak se tavný spoj roztrhá na střepy
    function F(x, y, z) {
      const r = Math.hypot(x, z); if (r < FACE - 9 || r > r1 + 9) return 9; const dt = dth(thOf(x, z), o.th); if (Math.abs(dt) > 25) return 9;
      const k = K(r), du = (dt - k.th) * RAD * W.RW, u = du / k.a, v = (y - k.y - (k.g || 0) * du) / k.b, q = (Math.abs(u) ** P26 + Math.abs(v) ** P26) ** (1 / P26); return Math.max((q - 1 - wob(Math.atan2(v, u), r)) * Math.min(k.a, k.b), floorOf ? floorOf(x, z, r) - y : -9, r - r1);
    }
    const pt = (f, r) => { const k = K(r), c = Math.cos(f), s = Math.sin(f), l = 1 / (Math.abs(c) ** P26 + Math.abs(s) ** P26) ** (1 / P26), g = l * (1 + wob(Math.atan2(s, c), r)), y = k.y + k.b * s * g + (k.g || 0) * k.a * c * g, p = polar(o.th + k.th + k.a * c * g / RAD / W.RW, r, y); if (floorOf) p[1] = Math.max(p[1], floorOf(p[0], p[2], r)); return p; };
    const p = { id: o.id + Math.round(o.th), kind: 'bore', rank: 2, o, r1, F, pt }; parts.push(p); return p;
  }

  // běhy ve skále; na koncích u propasti přesahují ven a ořízne je válec stěny
  const reach = (r, i, d) => { while (i > 0 && i < r.segs - 1 && sh.rAt(r, i) > W.RW - 14 && sh.rAt(r, i) < W.RW + 12) i += d; return i; };
  const iw = main.index(S.wall); let iEnd = reach(main, main.index(S.mouth + 6), 1);
  const tubes = [], iS = iw - 3;
  if (sh.long) { tubes.push(tubePart('sin', main, iS, main.index(S.river), 0.12)); tubes.push(tubePart('hlavni', main, main.index(S.gate) + 1, iEnd, 0.12)); }
  else tubes.push(tubePart('hlavni', main, iS, iEnd, 0.12));
  const pMain = tubes[tubes.length - 1], aFrom = (() => { let k = 1; for (; k < 20; k++) { const l = pMain.loc(adit.px[k], adit.py[k], adit.pz[k]); if (l && l.e < 0.01) break; } return k; })(), pAdit = tubePart('stola', adit, aFrom, adit.segs, 0.14), pLedge = tubePart('spodni', ledge, 1, reach(ledge, ledge.index(sh.openings.find((o) => o.id === 'spodni').s) - 2, 1), 0.14); tubes.push(pAdit, pLedge);

  // Silnice protíná stěnu šikmo: ústí se rozšíří tak, aby se do něj vešly oba okraje.
  function widen(o) {
    const r = sh.track.ribs[o.rib], hit = []; for (const side of [-1, 1]) for (let i = Math.max(1, r.index(o.s) - 14); i < Math.min(r.segs, r.index(o.s) + 14); i++) { const e = (k) => sh.edge(r, k, side, 0.9), a = e(i - 1), b = e(i); if (Math.hypot(a[0], a[2]) > FACE !== Math.hypot(b[0], b[2]) > FACE) hit.push(dth(thOf(b[0], b[2]), o.th)); }
    if (hit.length < 2) return o; const lo = Math.min(...hit), hi = Math.max(...hit), need = (hi - lo) * RAD * W.RW + 2.5, c = (lo + hi) / 2; return need > o.w - 2 * Math.abs(c) * RAD * W.RW ? { ...o, th: o.th + c, w: Math.max(o.w, need) } : o;
  }
  for (const o0 of sh.openings) {
    if (o0.id === 'reka') continue; const o = o0.id === 'okno' ? o0 : widen(o0);
    const r = sh.track.ribs[o.rib], i = r.index(o.s), rc = sh.rAt(r, i);
    if (o.id === 'okno') {   // okno galerie: práh klesá od okraje silnice k otvoru (výhled do hloubky), ostění se rozevírá proti směru jízdy; první okno řady víc
      const r1 = rc + 1, first = !sh.openings.some((q) => q.id === 'okno' && dth(q.th, o.th) > 1 && dth(q.th, o.th) < 12), ext = first ? 7 : 1.6, M = RAD * W.RW, re = rc - r.hw[i] - 0.9, k0 = r.index(o.s - 7), k1 = r.index(o.s + 7), gr = (r.py[k1] - r.py[k0]) / (dth(thOf(r.px[k1], r.pz[k1]), thOf(r.px[k0], r.pz[k0])) * M);
      bore(o, r1, (q) => { const e = smooth(FACE, re, q), z = smooth(rc - 5, r1, q), lo = mix(o.y - o.h / 2 - 0.1, o.floor - 0.2, e ** 1.15), hi = mix(o.y + o.h / 2 + 0.1, o.floor + 9.9, e); return { th: ext / 2 * e / M, y: (lo + hi) / 2, a: o.w / 2 + 0.15 + ext / 2 * e - 1.5 * z, b: (hi - lo) / 2 - 2.5 * z, g: gr * e }; });
    } else {   // ústí: vroubkovaný trychtýř od trubky k otvoru, střed sleduje silnici
      const depth = o.id === 'most' ? 6.5 : 11, r1 = FACE + depth, road = [], d = sh.rAt(r, Math.min(r.segs - 1, i + 2)) > rc ? 1 : -1;
      for (let k = i - 3 * d; k >= 0 && k < r.segs && sh.rAt(r, k) < r1 + 3; k += d) road.push([sh.rAt(r, k), dth(thOf(r.px[k], r.pz[k]), o.th), r.py[k], Math.max(0.42, Math.abs(r.px[k] * r.tx[k] + r.pz[k] * r.tz[k]) / sh.rAt(r, k) / Math.hypot(r.tx[k], r.tz[k])), section(r, k)]);
      const cen = (q) => { let k = 0; while (k < road.length - 2 && road[k + 1][0] < q) k++; const a = road[k], b = road[k + 1], t = Math.min(1.2, Math.max(-1, (q - a[0]) / (b[0] - a[0] || 1))); return [mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t), a[4]]; };
      // t = 0 u stěny propasti, 1 na začátku trychtýře; posledních 1,6 m se stáhne pod trubku, aby na ni navázal jedním obloukem
      bore(o, r1, (q) => { const t = Math.min(1, Math.max(0, (q - FACE) / (depth - 1.6))), z = smooth(r1 - 1.6, r1, q), c = cen(q), y0 = o.y - o.floor, T0 = c[3], g = t ** 0.75, rib = 0.32 * Math.abs(Math.sin((q - FACE) * 1.45)) * smooth(0, 0.15, t), X = (T0.X * 1.05 + 0.25) / c[2];
        return { th: c[0], y: c[1] + mix(y0, T0.h * 0.47, g), a: (mix(o.w / 2 + 0.1, Math.min(X, o.w / 2 + 2), g) + rib) * (1 - 0.28 * z), b: (mix(o.h / 2 + 0.1, T0.h * 0.56, g) + rib) * (1 - 0.28 * z) }; }, (x, z, q) => cen(q)[1] - 0.45 - 7 * (1 - smooth(FACE - 0.2, FACE + 2.4, q)));   // práh u stěny klesne až k hraně otvoru, pod silnicí nezůstane průhled
    }
  }
  const pDome = { id: 'dom', kind: 'dome', rank: 0, F: (x, y, z) => (Math.sqrt(((x - dome.x) ** 2 + (z - dome.z) ** 2) / dome.R ** 2 + ((y - dome.y) / dome.ry) ** 2) - 1) * dome.ry }; parts.push(pDome);
  parts.push({ id: 'propast', kind: 'void', rank: -1, F: (x, y, z) => Math.hypot(x, z) - FACE + 0.3 });

  // ---------- ořez a skládání ----------
  // nejmenší hodnota pole ostatních dílů: > 0 = bod leží na obrysu sjednocení
  const others = (me) => { const L = parts.filter((q) => q !== me); return (p, out) => { let m = 9, w = null; for (const q of L) { const f = q.F(p[0], p[1], p[2]); if (f < m) { m = f; w = q; } } if (out) out.w = w; return m; }; };
  for (const p of parts) p.free = others(p);
  // tavný spoj: šířka přechodu mezi dvěma díly v m; u vozovky (w → 0) zůstává ostrý, aby se neodkryl bok silnice
  const solid = parts.filter((q) => q.kind !== 'void'), KK = (a, b) => a.kind === 'void' || b.kind === 'void' || (a.kind === 'tube' && b.kind === 'tube') ? 0 : a.kind === 'bore' && b.kind === 'bore' ? 1.6 : 4;
  const calm = (p) => { let w = 1; for (const q of tubes) { const l = q.loc(p[0], p[1], p[2]); if (!l || l.e > 1.5) continue; const hw = mix(q.sec[l.k].hw, q.sec[l.k + 1].hw, l.t); w = Math.min(w, smooth(0, 1.6, Math.hypot(Math.max(0, Math.abs(l.x) - hw - 0.3), Math.max(0, l.y - 0.3, -l.y - 2)))); } return w; };
  const soft = (x, y, z, w) => { const L = []; let m = 9; for (const q of solid) { const f = q.F(x, y, z); if (f < 5) { for (const [g, o] of L) { const k = KK(q, o) * w; if (k > 0.05) { const h = Math.max(0, k - Math.abs(f - g)) / k; m = Math.min(m, Math.min(f, g) - h * h * k / 4); } } m = Math.min(m, f); L.push([f, q]); } } return m; };
  // bod na povrchu dílu → bod na oblém povrchu sjednocení a jeho normála (do dutiny)
  function melt(p, w = calm(p)) {
    if (w < 0.03) return null; let q = p, n = null; const e = 0.12;
    for (let i = 0; i < 9; i++) { const f = soft(q[0], q[1], q[2], w), g = [soft(q[0] + e, q[1], q[2], w) - f, soft(q[0], q[1] + e, q[2], w) - f, soft(q[0], q[1], q[2] + e, w) - f].map((v) => v / e), l = Math.hypot(...g); if (l < 0.05 || f > 5) break; n = g.map((v) => -v / l); if (Math.abs(f) < 0.006 || i === 8) break; const d = Math.max(-0.6, Math.min(0.6, 0.85 * f / l)); q = [q[0] + n[0] * d, q[1] + n[1] * d, q[2] + n[2] * d]; }
    return n && { p: q, n };
  }
  // vztah bodu k ostatním dílům: f = kladné vně (plochy se v tavném spoji kousek překryjí), m = míra roztavení povrchu, w = klid u vozovky
  for (const me of parts) me.join = (p) => { let f = 9, m = 0, w = -1; for (const q of parts) { if (q === me) continue; const d = q.F(p[0], p[1], p[2]), k = KK(me, q); if (k && d < k) { if (w < 0) w = calm(p); m = Math.max(m, 1 - smooth(0.25 * k, 0.95 * k, d)); f = Math.min(f, d + 0.14 * k * w); } else f = Math.min(f, d); } return { f, m, w }; };
  // síť nu × nv z bodů f(i, j) → { p, uv, c }; nechá jen část mimo ostatní díly. key(j) = část světa podle řady. Vrátí úsečky řezu.
  function clipped(me, nu, nv, f, { mat, key, closed = false, seams = true, keep = null, melted = 0 }) {
    const fuse = (q, n) => { if (!q.m) return q; const o = q.w > 0 && melt(q.p, q.w); if (!o) return q; const s = o.n[0] * n[0] + o.n[1] * n[1] + o.n[2] * n[2] < 0 ? -1 : 1; return { ...q, p: o.p, n: o.n.map((v) => v * s) }; };
    const V = [], N = [], w = nu + 1, cuts = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i, j), o = seams ? me.join(q.p) : { f: me.free(q.p), m: 0, w: 0 }; Object.assign(q, o); V.push(q); N.push([0, 0, 0]); }
    const tri = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = a + 1, c = a + w + 1, d = a + w; if (keep && !keep(i, j)) continue; tri.push([a, b, c, j], [a, c, d, j]); }
    for (const [a, b, c] of tri) { const A = V[a].p, B = V[b].p, C = V[c].p, u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const k of [a, b, c]) for (let m = 0; m < 3; m++) N[k][m] += n[m]; }
    if (closed) for (let j = 0; j <= nv; j++) { const a = j * w, b = a + nu; for (let m = 0; m < 3; m++) N[a][m] = N[b][m] = N[a][m] + N[b][m]; }
    const id = (k) => closed && k % w === nu ? k - nu : k, cache = new Map(), out = new Map();
    const cross = (a, b) => { if (id(a) > id(b)) [a, b] = [b, a]; const k = id(a) + '_' + id(b); let q = cache.get(k); if (q && q.a === a) return q; const A = V[a], B = V[b], sgn = A.f > 0; let lo = 0, hi = 1; for (let m = 0; m < 9; m++) { const t = (lo + hi) / 2; if ((seams ? me.join(lerp3(A.p, B.p, t)).f : me.free(lerp3(A.p, B.p, t))) > 0 === sgn) lo = t; else hi = t; } const t = (lo + hi) / 2; q = { a, k, p: lerp3(A.p, B.p, t), uv: [mix(A.uv[0], B.uv[0], t), mix(A.uv[1], B.uv[1], t)], c: t < 0.5 ? A.c : B.c, n: [0, 1, 2].map((m) => mix(N[a][m], N[b][m], t)) }; if (seams) { const j = me.join(q.p); q.m = j.m; q.w = j.w; q.x = q.p; q = fuse(q, q.n); } cache.set(k, q); return q; };
    const full = (k) => V[k].o || (V[k].o = fuse({ ...V[k], n: N[k] }, N[k]));
    for (const [a, b, c, j] of tri) {
      const t = [a, b, c], ins = t.map((k) => V[k].f > 0), n = ins.filter(Boolean).length; if (!n) continue; const poly = [], x = [];
      if (n === 3) poly.push(...t.map(full)); else for (let k = 0; k < 3; k++) { const g = (k + 1) % 3; if (ins[k]) poly.push(full(t[k])); if (ins[k] !== ins[g]) { const q = cross(t[k], t[g]); poly.push(q); x.push(q); } }
      if (x.length === 2 && seams) {
        const o = {}, X0 = x[0].x || x[0].p, X1 = x[1].x || x[1].p, M = lerp3(X0, X1, 0.5); me.free(M, o); const arch = o.w && o.w.kind === 'tube' && (o.w.rank < me.rank || (o.w.rank === me.rank && parts.indexOf(o.w) < parts.indexOf(me)));
        // tětiva řezu by uťala kout otvoru (trn nad vozovkou): vloží se bod v koutě a vějíř se otočí k němu
        const c0 = t.filter((_, k) => ins[k]).map((k) => V[k].p), I = lerp3(c0[0], c0[c0.length - 1], 0.5); let y = null;
        if (me.join(M).f < -0.06) { let lo = 0, hi = 1; for (let m = 0; m < 9; m++) { const h = (lo + hi) / 2; me.join(lerp3(M, I, h)).f > 0 ? hi = h : lo = h; } const h = (lo + hi) / 2, p = lerp3(M, I, h), j = me.join(p), av = (k) => x[0][k].map((v, m) => (v + x[1][k][m]) / 2); y = { ...x[0], k: x[0].k + '~' + x[1].k, p, x: p, uv: av('uv'), n: av('n'), m: j.m, w: j.w }; y = fuse(y, y.n); const i0 = poly.indexOf(x[0]), i1 = poly.indexOf(x[1]), at = i1 === i0 + 1 ? i1 : 0; poly.splice(at, 0, y); if (at) poly.push(...poly.splice(0, at)); }
        if (arch) y ? cuts.push([x[0], y, o.w], [y, x[1], o.w]) : cuts.push([x[0], x[1], o.w]);
      }
      const kk = key(j); let g = out.get(kk); if (!g) out.set(kk, g = { p: [], n: [], u: [], c: [] });
      for (let k = 1; k < poly.length - 1; k++) for (const q of [poly[0], poly[k], poly[k + 1]]) { const l = Math.hypot(...q.n) || 1; g.p.push(...q.p); g.n.push(q.n[0] / l, q.n[1] / l, q.n[2] / l); g.u.push(...q.uv); C.set(q.c); g.c.push(C.r, C.g, C.b + 0.5 * Math.max(q.m || 0, melted)); }
    }
    for (const [k, g] of out) { const G = new T.BufferGeometry(); for (const [a, l, m] of [['position', g.p, 3], ['normal', g.n, 3], ['uv', g.u, 2], ['color', g.c, 3]]) G.setAttribute(a, new T.Float32BufferAttribute(l, m)); put(mat, G, { key: k, name: 'Tunel ' + k }); }
    return cuts;
  }
  const C = new T.Color();

  // volný jízdní prostor: bod s poloměrem rad nesmí zasáhnout do 6 m nad žádnou silnicí
    function blocked(p, rad = 0) { for (const q of tubes) { const l = q.loc(p[0], p[1], p[2]); if (!l || l.e > 1) continue; const hw = mix(q.sec[l.k].hw, q.sec[l.k + 1].hw, l.t); if (Math.abs(l.x) < hw + rad && l.y > -0.6 - rad && l.y < 6.1 + rad) return true; } return false; }

  // ---------- oblouky na hranách průniků ----------
  function arches(cuts, { r = 0.6, of = null, rough = 0, color = 0x2a1a16, key = null, mat = 'tunel', soft = 3 } = {}) {
    const link = new Map(), pos = new Map(), add = (a, b) => { let l = link.get(a.k); if (!l) link.set(a.k, l = []); l.push(b.k); pos.set(a.k, a.p); };
    for (const [a, b] of cuts) { if (a.k === b.k) continue; add(a, b); add(b, a); }
    const used = new Set(), E = (a, b) => a < b ? a + '|' + b : b + '|' + a, chains = [];
    const walk = (k) => { const L = [k]; for (;;) { const c = L[L.length - 1], n = link.get(c).find((q) => !used.has(E(c, q))); if (n === undefined) break; used.add(E(c, n)); L.push(n); } return L; };
    for (const [k, l] of link) if (l.length !== 2) while (l.some((q) => !used.has(E(k, q)))) chains.push(walk(k)); for (const [k, l] of link) if (l.some((q) => !used.has(E(k, q)))) chains.push(walk(k));
    // řetězy, které na sebe koncem navazují (lem okna přes dvě trubky), se spojí: jinak by se na oblouku objevila spona
    const L = chains.map((c) => c.map((k) => pos.get(k))), D3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), GAP = 2.6, open = (c) => D3(c[0], c[c.length - 1]) > GAP;
    if (soft > 3) for (let i = 0; i < L.length; i++) for (let j = 0; j < L.length; j++) { if (i === j || !L[i] || !L[j] || !open(L[i]) || !open(L[j])) continue; const e = L[i][L[i].length - 1]; if (D3(e, L[j][L[j].length - 1]) < GAP) L[j].reverse(); else if (D3(e, L[j][0]) >= GAP) { if (D3(L[i][0], L[j][0]) < GAP || D3(L[i][0], L[j][L[j].length - 1]) < GAP) { L[i].reverse(); j--; } continue; } L[i].push(...L[j]); L[j] = null; j = -1; }
    for (let P of L) {
      if (!P || P.length < 4) continue; const loop = D3(P[0], P[P.length - 1]) < (soft > 3 ? GAP : 0.02); P = kit.resample(P, 0.8); if (P.length < 4) continue; if (loop && D3(P[P.length - 1], P[0]) > 0.5) P.push(P[0]); else if (loop) P[P.length - 1] = P[0];
      for (let m = 0; m < soft; m++) P = P.map((p, i) => { const a = P[loop ? (i || P.length - 1) - 1 : Math.max(0, i - 1)], b = P[loop ? (i === P.length - 1 ? 1 : i + 1) : Math.min(P.length - 1, i + 1)]; return [0, 1, 2].map((q) => p[q] * 0.5 + (a[q] + b[q]) * 0.25); });
      if (of) P = P.map((p) => { const l = of.loc(...p); if (!l) return p; const o = of.at(l.k + l.t), dx = l.x, dy = l.y - o.c, d = Math.hypot(dx, dy) || 1, g = r * 0.45 / d; return [p[0] + o.C[3] * dx * g, p[1] + dy * g, p[2] + o.C[4] * dx * g]; });   // vně trubky, ať nezužuje průjezd
      // lem okna, který jen zavadí o kraj silnice, se odsune stranou místo přerušení
      const rb = r * (0.65 + 0.7 * rough); if (soft > 3) P = P.map((p) => { if (!blocked(p, rb)) return p; for (const q of tubes) { const l = q.loc(...p); if (!l || l.e > 1 || l.y < -0.6 - rb || l.y > 6.1 + rb) continue; const o = q.at(l.k + l.t), d = o.hw + rb + 0.03 - Math.abs(l.x); if (d < 0 || d > 1.3) continue; const g = Math.sign(l.x) * d, n = [p[0] + o.C[3] * g, p[1], p[2] + o.C[4] * g]; if (!blocked(n, rb)) return n; } return p; });
      if (loop) { P.pop(); const k = P.findIndex((p) => blocked(p, r * (0.65 + 0.7 * rough))); if (k > 0) P = [...P.slice(k), ...P.slice(0, k)]; P.push(P[0]); }   // uzavřený lem začíná v místě, kde ho stejně přeruší silnice
      let run = []; const flush = () => { if (run.length > 3) { const seed = run[0][0] * 0.37, full = loop && run.length === P.length; if (full) run.push(P[1], P[2]);   // uzavřený lem se kousek překryje, ať není vidět spoj
        put(mat, kit.tube(run, (s, u) => { const e = full ? 1 : Math.min(1, 0.55 + Math.min(u, 1 - u) * 9); return r * e * (1 + rough * (0.85 * noise(s / 2.6, seed, 1) + 0.2 * noise(s / 1.2, seed, 7))); }, { sides: low ? 6 : 8, color, uvLen: 16 }), { key: key || keyAt(run[run.length >> 1]), name: 'Tunel ' + (key || keyAt(run[run.length >> 1])) }); } run = []; };
      for (const p of P) blocked(p, r * (0.65 + 0.7 * rough)) ? flush() : run.push(p); flush();
    }
  }
  const keyAt = (p) => { let m = 1e9, k = 'x'; for (const q of tubes) { const l = q.loc(...p); if (l && Math.abs(l.x) + l.e < m) { m = Math.abs(l.x) + l.e; k = q.id + Math.floor(l.s / 40); } } return k; };

  // ---------- nálady ----------
  const pk = 0xff6f9f, ye = 0xffda34, wh = 0xfff4e4, G0 = pMain.s0 > 500 || sh.long ? 0 : S.gate - pMain.s0;
  function mood(q, s) {   // s = metry po trubce; hlavní trať měřená od rozcestí
    const B = [0xff436b, 0xffb519, 0xff9666];                                                                            // želé jako v náhledu k5: malinové, citronové, meruňkové
    if (q === pAdit) return { cols: [wh, pk, ye], bears: [B[1], B[0], B[2]], step: 5.6, r: 0.36 };
    if (q === pLedge) return { cols: [pk, wh], bears: [B[0], B[2]], step: 5.4, r: 0.36 };
    if (q.id === 'sin' || s < G0 - 150) return { cols: [ye, pk, wh], bears: [B[1], B[0], B[2]], step: 8.6, r: 0.62, big: 1 };
    const g = s - G0;
    if (g < 215) return { cols: [ye, pk, wh], bears: B, step: 5.2, r: 0.39 };                                              // rozcestí a galerie
    if (g < 380) return { cols: [pk, wh], bears: [B[0], B[2]], step: 5.2, r: 0.46 };                                       // za dómem hustší
    if (g < 475) return { cols: [ye, wh, pk], bears: [B[1], B[2], B[0]], step: 5.6, r: 0.5 };                            // druhá galerie: mohutné prstence
    return { cols: [ye, pk, wh], bears: B, step: 5.4, r: 0.46 };                                                            // slepá vlásenka
  }

  // ---------- trubky ----------
  const dark = (x, y, z) => { const n = noise(x / 3, y / 3, z / 3); return n > 0.25 ? 0x1d1412 : n < -0.3 ? 0x120c0c : 0x181010; };
  const sites = [], rings = [], mouths = parts.filter((q) => q.kind === 'bore' && q.o.id !== 'okno'), inMouth = (q, s) => { const o = q.at(q.kOf(s)); return mouths.some((b) => b.F(...q.place(o, 0, o.c)) < 0.3 || [0.06, 0.3, 0.7, 0.94].some((a) => b.F(...q.wall(o, a)) < 0.3)); };
  for (const q of tubes) {
    const nu = low ? 24 : 36, sub = 1, nv = (q.n - 1) * sub, tk = (j) => q.id + Math.floor(q.at(Math.min(j, nv - 1) / sub).s / 40), O = Array.from({ length: nv + 1 }, (_, j) => q.at(j / sub));
    const cuts = clipped(q, nu, nv, (i, j) => { const o = O[j], p = q.wall(o, i / nu), L = 2.6 * o.X; return { p: [p[0], p[1], p[2]], uv: [o.s / 8.5, i / nu * L / 9], c: dark(p[0], p[1], p[2]) }; }, { mat: 'tunel', key: tk });
    // podlaha vedle silnice
    const hallish = q.sec.some((o) => o.w > o.hw + 3), nf = hallish ? 5 : 1;
    for (const side of [-1, 1]) clipped(q, nf, nv, (i, j) => { const o = O[j], x = mix(o.hw - 0.1, o.w + 0.12, side > 0 ? i / nf : 1 - i / nf) * side, p = q.place(o, x, -q.sink); return { p, uv: [p[0] / 5, p[2] / 5], c: hallish ? 0x8a5846 : 0x33211e }; }, { mat: hallish ? 'candy' : 'tunel', key: tk, seams: false });
    arches(cuts, { r: 0.62, of: q });
    // prstence a místa pro lucerny
    let s = 3, n = 0; while (s < q.len - 1) { const m = mood(q, s), end = q === pMain ? smooth(q.len - 42, q.len - 16, s) : 0; if (!inMouth(q, s)) { rings.push([q, s, lerpHex(m.cols[n % m.cols.length], 0x120c0c, end * 0.93), m.r * (1 - 0.15 * end)]); if ((q === pLedge || !inMouth(q, s + m.step / 2 + 2)) && end < 0.75) sites.push([q, s + m.step / 2, n, m]); } else if (q === pLedge) sites.push([q, s + m.step / 2, n, m]); s += m.step; n++; }
  }
  // prstenec, který lem okna jen lízne nebo ukousne z něj kousek, se posune po trubce; když to nejde, vynechá se
  const panes = parts.filter((q) => q.kind === 'bore' && q.o.id === 'okno'), graze = (q, s) => { const o = q.at(q.kOf(s)); let m = 9, n = 0; for (let k = 0; k <= 24; k++) { const w = q.wall(o, k / 24), f = Math.min(...panes.map((b) => b.F(w[0], w[1], w[2]))); m = Math.min(m, f); if (f < 0.35) n++; } return n ? n < 4 : m < 1.1; };
  for (const g of rings) { const d = [0, 0.8, -0.8, 1.6, -1.6].find((e) => g[1] + e > 0.5 && !graze(g[0], g[1] + e)); g[1] = d === undefined ? -1 : g[1] + d; }
  for (const [q, s, col, rad] of rings) if (s > 0) ring(q, (a) => q.wall(q.at(q.kOf(s)), a), q.at(q.kOf(s)), rad, col, q.id + Math.floor(s / 40));
  // skutečný obrys dutiny v řezu trubky q: u oken a ústí paprsek od osy k roztavené stěně; null = volno (okno, ústí)
  function outline(q, o, a) {
    const w = q.wall(o, a), j = q.join(w); if (j.m <= 0.001 && j.f > 0) return w; const x = w[3], y = w[4], y0 = Math.min(y, o.c), l = Math.hypot(x, y - y0), dx = x / l, dy = (y - y0) / l, P = (t) => q.place(o, dx * t, y0 + dy * t), out = (t) => { const p = P(t); return soft(p[0], p[1], p[2], calm(p)) > 0; };
    let lo = l * 0.93, hi = lo; const end = l * 1.3 + 1; while (!out(hi)) { lo = hi; hi += 0.45; if (hi > end) return null; } if (hi === lo) return w; for (let m = 0; m < 10; m++) { const t = (lo + hi) / 2; out(t) ? hi = t : lo = t; } const p = P(hi); return Math.hypot(p[0], p[2]) < FACE + 0.9 ? null : p;
  }
  // prstenec: trubka zapuštěná do stěny, jen viditelná strana; obíhá i roztavené ostění a u volného okna končí zaobleně
  function ring(me, wall0, o, rad, col, key, n = low ? 36 : 50, gap = 0.26, bar = null, whole = false, hems = null) {
    const tube = me && me.kind === 'tube', others = me ? parts.filter((q) => q !== me && !(tube && q.kind === 'bore')) : [], free = (p) => { if (bar && bar(p)) return -1; let m = 9; for (const q of others) m = Math.min(m, q.F(p[0], p[1], p[2]) + (me === pDome ? 0.75 : -0.34 * KK(me, q))); return m; }, pane = (a) => panes.some((q) => q.F(...wall0(a)) < 0.35);   // u okna prstenec zajede do jeho lemu
    const wallAt = (a) => { if (tube) return outline(me, o, a); const p = wall0(a), j = me && me.join(p); return j && j.m > 0.02 && j.w > 0 ? melt(p, j.w)?.p || p : p; };
    const c0 = [o.C[0], o.C[1] + o.c, o.C[2]], t = [o.C[6], 0, o.C[7]], ok = (a) => free(wall0(a)) > gap && (!tube || !pane(a) && !!wallAt(a)); let run = null, last = null; if (tube && Array.from({ length: 13 }, (_, k) => pDome.F(...wall0(k / 12))).some((f) => f < 1.9)) return;   // načatý prstenec u dómu by visel volně, okraj tam tvoří lem
    const runs = [], D3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    for (let k = 0; k <= n; k++) { const a = k / n, g = ok(a), W = g && tube ? wallAt(a) : null; if (run && W && last && D3(W, last) > 3 * D3(wall0(a), wall0((k - 1) / n)) + 0.2) run = null;   // skok do hloubky okna prstenec přeruší
      if (g && !run) { let lo = Math.max(0, (k - 1) / n), hi = a; if (k && !last) for (let m = 0; m < 6; m++) { const x = (lo + hi) / 2; ok(x) ? hi = x : lo = x; } runs.push(run = [hi, a]); } if (g) run[1] = a; if (!g && run) { let lo = (k - 1) / n, hi = a; for (let m = 0; m < 6; m++) { const x = (lo + hi) / 2; ok(x) ? lo = x : hi = x; } run[1] = lo; run = null; } last = W; }
    if ((tube || whole) && runs.length > 1) runs.sort((a, b) => b[1] - b[0] - a[1] + a[0]).length = 1;   // zbytek prstence pod oknem vynechat
    const m = low ? 4 : 5; for (const [a, b] of runs) { const nn = Math.round((b - a) * n);       // volný konec se zaoblí jako vytlačený krém: poslední metry mají hustší řady a poloměr klesá po oblouku do nuly
      let len = 0; for (let k = 0, o0 = wall0(a); k < 12; k++) { const o1 = wall0(mix(a, b, (k + 1) / 12)); len += D3(o0, o1); o0 = o1; } if (len < (me === pDome ? 15 : 7) || nn < 3 || me === pAdit && [a, b].some((v) => v > 0.001 && v < 0.999 && panes.some((q) => q.F(...wall0(v)) < 2.5))) continue;   // pahýly vynechat
      const cap = Math.min(0.3, 2.2 * rad / len), E = [0, 0.05, 0.18, 0.42, 0.72, 1], eA = a > 0.001, eB = b < 0.999, V = [0]; if (eA) for (const e of E.slice(1)) V.push(e * cap); const v0 = eA ? cap : 0, v1 = eB ? 1 - cap : 1, mid = Math.max(1, Math.round(nn * (v1 - v0))); for (let k = 1; k <= mid; k++) V.push(mix(v0, v1, k / mid)); if (eB) for (const e of E.slice(0, -1).reverse()) V.push(1 - e * cap);
      let prev = wall0(a), P = V.map((v) => prev = wallAt(mix(a, b, v)) || prev); for (let e = tube ? 6 : 3; me && e--;) P = P.map((p, j) => j && j < P.length - 1 ? [0, 1, 2].map((h) => p[h] * 0.5 + (P[j - 1][h] + P[j + 1][h]) * 0.25) : p);   // hrboly stěny prstenec vyhladí
      // konec u lemu dómu se k němu stočí a v plné tloušťce se zanoří pod jeho střed: souběžný by hrbolatý lem roztrhal na střepy
      if (hems) for (const e of [eA && 1, eB && -1]) { if (!e) continue; const z = P.length - 1, I = (h) => e > 0 ? h : z - h, near = (p) => hems.flat().reduce((x, y) => D3(y, p) < D3(x, p) ? y : x), dN = (h) => D3(near(P[I(h)]), P[I(h)]);
        if (dN(0) > 1.2) continue; let h = 7; while (h < z - 6 && dN(h) < 3.1) h++;
        const p0 = P[I(h)], p1 = P[I(h + 1)], g = 2.6 / D3(p0, p1), c = p0.map((v, i) => v + (v - p1[i]) * g), q0 = near(c), w = D3(q0, c0), q = q0.map((v, i) => v + (v - c[i]) * 0.2 + (v - c0[i]) / w * 0.6); for (let i = 0; i < h; i++) { const x = i < 5 ? 1 - 0.1 * E[i] : 0.9 * (h - i) / (h - 4.5), y = 1 - x; P[I(i)] = p0.map((v, i) => y * y * v + 2 * x * y * c[i] + x * x * q[i]); } }
      const R = P.map((p, j) => { const q = P[Math.min(P.length - 1, j + 1)], q0 = P[Math.max(0, j - 1)], d = [q[0] - q0[0], q[1] - q0[1], q[2] - q0[2]]; let nx = d[1] * t[2] - d[2] * t[1], ny = d[2] * t[0] - d[0] * t[2], nz = d[0] * t[1] - d[1] * t[0]; const l = (Math.hypot(nx, ny, nz) || 1) * (nx * (c0[0] - p[0]) + ny * (c0[1] - p[1]) + nz * (c0[2] - p[2]) < 0 ? -1 : 1); return [nx / l, ny / l, nz / l]; });
      put('prsten', kit.sheet(m, V.length - 1, (u, _, i, j) => { const v = V[j], p = P[j], [nx, ny, nz] = R[j];
        const e = Math.min(eA ? v / cap : 1, eB ? (1 - v) / cap : 1, 1), k = rad * Math.sqrt(Math.max(0, 1 - (1 - e) ** 2)), f = (u - 0.5) * 4.4, h = Math.cos(f) * k + rad * (0.22 * e - 0.06 * (1 - e)), w = Math.sin(f) * k; return [p[0] + nx * h + t[0] * w, p[1] + ny * h, p[2] + nz * h + t[2] * w]; }, { uv: (u, v) => [u * 0.06, V[Math.round(v * (V.length - 1))] * (b - a) * 0.3] }), { color: col, key, name: 'Tunel ' + key }); }
  }

  // ---------- lemy otvorů ----------
  // tlustý hrbolatý prstenec lesklého pendreku podél lomené čáry; konce prstenců tunelu mizí v něm. R = poloměr, out = posun do skály
  function lip(P, R, { closed = false, key, sides = low ? 6 : 9, seed = 0, rough = 0.5, deep = 1 }) {   // deep = protažení průřezu k ose propasti (zakryje hladký rám otvoru)
    if (P.length < 4) return; const leg = (p, q) => { if (p[1] < q[1] - 0.35 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])) for (const t of tubes) { const l = t.loc(...p); if (!l || l.e > 1 || l.y < -1 || l.y > 3.6) continue; const o = t.at(l.k + l.t), g = Math.sign(l.x), y0 = l.y, x0 = l.x, h = (y0 + 3.4) / 3; const L = [1, 2, 3].map((m) => t.place(o, x0 + g * 0.25 * m, y0 - h * m)); return solid.some((c) => c.F(...L[2]) < 0.2) ? [] : L; } return [p.map((v, m) => v + (v - q[m]) * 1.3)]; };   // pata se zapustí do prahu, konec u mostu pokračuje do něj
    if (!closed) P = [...leg(P[0], P[1]).reverse(), ...P, ...leg(P[P.length - 1], P[P.length - 2])];
    const F = kit.frames(closed ? [...P, P[1]] : P), n = P.length - 1;
    if (closed) F[0] = F[n] = { ...F[n], n: F[0].n, b: F[0].b };
    put('tunel', kit.sheet(sides, n, (u, _, i, j) => { const f = F[j], a = (i % sides) / sides * 6.28318, e = closed ? 1 : Math.min(1, 0.35 + Math.min(j, n - j) * 0.3), d = f.n.clone().multiplyScalar(Math.cos(a)).addScaledVector(f.b, Math.sin(a)), c = P[closed ? j % n : j], N = (k, o) => noise((c[0] + d.x * 0.8) * k + seed, (c[1] + d.y * 0.8) * k * 0.8 + o, (c[2] + d.z * 0.8) * k), r = R * e * (1 + rough * (0.95 * N(0.4, 3) + 0.4 * N(0.95, 9))); const l = Math.hypot(c[0], c[2]), g = (d.x * c[0] + d.z * c[2]) / l * r * (deep - 1) / l; return [c[0] + d.x * r + c[0] * g, c[1] + d.y * r, c[2] + d.z * r + c[2] * g]; }, { uv: (u, v) => [u, v * n * 0.1] }), { color: LESK, key, name: 'Tunel ' + key });
  }

  // ---------- medvídkové lucerny ----------
  const bear = bears(kit);
  for (const [q, s, n, m] of sites) {
    if (s > q.len - 3) continue; const o = q.at(q.kOf(s)), side = n % 2 ? 1 : -1, size = m.big ? 1.6 : q === pMain ? 1.3 : 1.05, inside = (x, y) => { const p = q.place(o, x, y); return soft(p[0], p[1], p[2], 1) < 0 && Math.hypot(p[0], p[2]) > FACE + 1.5; };
    for (const sd of m.big ? [-1, 1] : [side, -side]) {
      // visí vedle silnice ve výšce očí; strop najde paprsek vzhůru, před volným oknem lucerna nepřekáží výhledu
      const x = sd * (o.hw + 0.14 + 0.43 * size + (m.big ? (o.w - o.hw) * 0.35 : 0)); if (!inside(x, 4) || !m.big && inside(x + sd * 3.6, 5)) continue;
      let top = 4.3; while (top < 24 && inside(x, top)) top += 0.15; if (top > 23 || q.free(q.place(o, x, top)) < (q === pLedge ? -9 : -3)) continue;
      const y = m.big ? Math.min(top - 0.5, 8.5) - 0.98 * size : Math.min(top - 0.35 - 0.98 * size, Math.max(4.9, top - 1.7 - 0.98 * size)), drop = top - y - 0.98 * size, p = q.place(o, x, y); if (y < 3.4 || !inside(x + sd * 0.45 * size, y) || !inside(x + sd * 0.4 * size, y - 0.8 * size) || blocked(p, 0.42 * size)) continue;
      bear(p, size, m.bears[(n + (sd < 0 ? 1 : 0)) % m.bears.length], Math.atan2(o.C[6], o.C[7]) + Math.PI, q.id + Math.floor(s / 40), drop, m.big ? {} : { power: 0.85 }); break;
    }
    // jemné teplé světlo pod stropem, aby byl tunel čitelný i mezi lucernami
    kit.lamp(q.place(o, -side * o.hw * 0.4, Math.min(o.h - 1.6, 9)), { color: 0xffb060, r: 12 + o.w * 0.4, power: 0.42, halo: 0 });
  }

  // ---------- okna a ústí ----------
  for (const b of parts.filter((q) => q.kind === 'bore')) {
    const okno = b.o.id === 'okno', nu = low ? 38 : okno ? 66 : 52, r0 = FACE - 0.25, nv = Math.round((b.r1 - r0) / (low ? 1.4 : okno ? 0.9 : 0.5)), key = 'o' + b.id;
    // vzor v metrech po povrchu (délka od stěny propasti a po obvodu), aby se na rozevřeném ostění nenatahoval
    const G = Array.from({ length: nu + 1 }, (_, i) => { let l = 0, o = null; return Array.from({ length: nv + 1 }, (_, j) => { const p = b.pt(-(i % nu) / nu * Math.PI * 2, mix(r0, b.r1, j / nv)); if (o) l += Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]); o = p; return [p, l]; }); }), per = Math.round((b.o.w + b.o.h) * 1.7 / 9);
    clipped(b, nu, nv, (i, j) => { const [p, l] = G[i][j]; return { p, uv: [l / 8.5, i / nu * per], c: dark(...p) }; }, { mat: 'tunel', key: () => key, closed: true, melted: okno ? 1 : 0 });
    if (okno) {
      // vnitřní lem: průnik ostění s trubkou, promítnutý na roztavený povrch; dole u silnice se zapustí do prahu
      const N = low ? 44 : 60, L = []; for (let i = 0; i <= N; i++) { const f = mix(-0.62, Math.PI + 0.62, i / N); let r = FACE + 1, hit = null; for (; r < b.r1; r += 0.4) if (pMain.F(...b.pt(f, r)) < 0) { let lo = r - 0.4, hi = r; for (let m = 0; m < 6; m++) { const x = (lo + hi) / 2; pMain.F(...b.pt(f, x)) < 0 ? hi = x : lo = x; } hit = b.pt(f, hi); break; } if (!hit) continue; const w = melt(hit, 1); L.push(w ? w.p : hit); }
      let run = []; const flush = () => { lip(smoothLine(run, 3), 0.95, { key, seed: b.o.th, rough: 0.42 }); run = []; }; for (const p of kit.resample(L, 0.9)) blocked(p, 0.95) ? flush() : run.push(p); flush();
    }
    // vnější lem kolem otvoru ve stěně: členitý okraj zevnitř překryje hladký rám; u silnice se zapustí pod ni
    { const M = Math.round((b.o.w + b.o.h) * (low ? 1.2 : 1.8)), rq = FACE - (okno ? 0.9 : 0.4), R = okno ? 0.85 : 1.1, E = Array.from({ length: M + 1 }, (_, i) => { const f = (i % M) / M * 6.28318, u = Math.cos(f), v = Math.sin(f), l = (Math.abs(u) ** P26 + Math.abs(v) ** P26) ** (-1 / P26), k = l * (1.02 + 0.035 * noise(u * 1.6 + b.o.th, v * 1.6, 5)); return polar(b.o.th + u * k * b.o.w / 2 / RAD / W.RW, rq, b.o.y + v * k * b.o.h / 2); }), O = { key, seed: b.o.th * 2 + 5, rough: 0.55, deep: okno ? 1.9 : 3 }, off = (p) => { if ([-1, -0.5, 0, 0.5, 1].some((e) => { const k = 1 + e * R * O.deep / rq; return blocked([p[0] * k, p[1], p[2] * k], R * (e % 1 ? 0.9 : 0.5) + (e ? 0 : 0.7)); })) return true; const l = b.o.id === 'usti' && pMain.loc(...p); return !!l && l.x < 2.5; };   // vlevo a nahoře ústí lemuje převis (tunnels-mouth.js)
      const k0 = E.findIndex(off); if (k0 < 0) lip(E, R, { ...O, closed: true }); else { let run = []; const flush = () => { lip(run, R, O); run = []; }; for (let i = 0; i < M; i++) { const p = E[(k0 + i) % M]; off(p) ? flush() : run.push(p); } flush(); } }
    const th = b.o.th, c = polar(th, FACE + 2.5, b.o.y); kit.lamp(c, { color: 0x5aa8f4, r: okno ? 13 : 24, power: okno ? 0.45 : 0.9, halo: 0 });
    if (okno) for (const e of [-1, 1]) kit.lamp(polar(th + e * (e > 0 ? 5 : 2.2), b.r1 - 8.5, b.o.y + 3.6), { color: 0xffa648, r: 13, power: 1, halo: 0 });   // teplý odlesk na ostění
  }
  function lerpHex(a, b, t) { C.set(a).lerp(new T.Color(b), t); return C.getHex(); }

  // deska pod silnicí v ústí: stěna propasti ji protíná až za koncem desky z road.js, bez ní by zespodu prosvítal vnitřek
  for (const q of tubes) { const L = []; for (let k = 0; k < q.n; k++) { const o = q.at(Math.min(k, q.n - 1.001)), r = Math.hypot(o.C[0], o.C[2]); if (r > W.RW - 4.5 && r < FACE + 4) L.push(o); else if (L.length > 2) break; else L.length = 0; } if (L.length < 3) continue;
    const P = [[-1, -0.45, -0.02], [-1, -0.62, -0.4], [-1, -0.3, -0.85], [0, 0, -1], [1, 0.3, -0.85], [1, 0.62, -0.4], [1, 0.45, -0.02]], key = q.id + Math.floor(L[0].s / 40);
    put('tunel', kit.sheet(P.length - 1, L.length - 1, (u, v, i, j) => { const o = L[j], [a, b, c] = P[i]; return q.place(o, o.hw * a + b, c); }, { uv: (u, v) => [v * L.length * 0.2, u * 2] }), { color: 0x1c1311, key, name: 'Tunel ' + key }); }

  // ---------- límce na koncích u řeky ----------
  if (sh.long) for (const [q, k, d] of [[tubes[0], tubes[0].n - 1.001, 1], [pMain, 0, -1]]) {
    const o = q.at(k), key = q.id + Math.floor(o.s / 40), n = 40;
    put('rock', kit.sheet(n, 4, (u, v) => { const p = q.wall(o, u), g = v * 7; const x = p[3] * (1 + g / o.X), y = p[4] + g * (p[4] - o.c) / o.H; const w = q.place(o, x, y), b = (v ? 1 : 0) * noise(w[0] / 3, w[1] / 3, w[2] / 3) * 0.8; return [w[0] + o.C[6] * (d * 0.1 + b), w[1], w[2] + o.C[7] * (d * 0.1 + b)]; }), { color: 0xe8dcd8, uv: 9, key, name: 'Tunel ' + key });
    ring(null, (a) => q.wall(o, a), o, 0.95, 0x2a1a18, key);
  }

  const api = { parts, tubes, pMain, pAdit, pDome, clipped, arches, ring, lip, melt, smoothLine, LESK, blocked, bear, dark, FACE, mix };
  const beam = buildDome(kit, sh, api); buildHall(kit, sh, api); buildMouth(kit, sh, api);

  // ---------- boky silnic, které vedou uvnitř jiné dutiny výš než její podlaha ----------
  for (const q of tubes) for (const side of [-1, 1]) {
    let run = []; const flush = () => { if (run.length > 1) { const R = run.slice(); put('tunel', kit.sheet(R.length - 1, 3, (u, v, i, j) => { const o = R[i], x = side * (o.hw + [0.5, 0.75, 0.5, 0][j]), p = q.place(o, x, [0.05, -0.7, -1.5, -2.2][j]); return p; }, { flip: side > 0, uv: (u, v) => [v * 0.3, u * R.length * 0.2] }), { color: 0x181010, key: q.id + Math.floor(R[0].s / 40), name: 'Tunel ' + q.id + Math.floor(R[0].s / 40) }); } run = []; };
    for (let k = 0; k < q.n; k++) { const o = q.at(Math.min(k, q.n - 1.001)), p = q.place(o, side * (o.hw + 0.8), -0.8); let inside = false; for (const e of parts) if (e !== q && e.kind === 'tube' && e.F(...p) < 0) inside = true; if (inside && !(q === pAdit && k >= beam[0] && k <= beam[1] - 3) && !blocked(q.place(o, side * (o.hw + 0.55), 0.05)) && !blocked(q.place(o, side * (o.hw + 0.55), -0.7))) run.push(o); else flush(); } flush();
  }
  culling(kit, sh);
  return api;
}

// ---------- materiály ----------
// Mokrá lékořice: hnědočerný základ se slabým leskem a řídké krátké zlaté záblesky u luceren. Lucerny visí v řadách pod stropem
// po obou stranách, takže odražený pohled míří k jedné z nich; sílu a barvu dává zapečené světlo. V dálce se rýhy i záblesky vyhladí.
const VN = 'float vh(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); }\nfloat vn(vec2 p){ vec2 i=floor(p), f=fract(p); f*=f*(3.-2.*f); return mix(mix(vh(i),vh(i+vec2(1.,0.)),f.x),mix(vh(i+vec2(0.,1.)),vh(i+1.),f.x),f.y); }\n';
// mT = míra roztavení: 0 rýhovaná stěna, 1 ztuhlá tavenina: hrubé svislé žíly, výmoly a hrbolky ve světových souřadnicích (nikde
// se nenatahuje, nemá švy); sklon se počítá v prostoru, ne z derivací obrazu, takže odlesky nejsou kostičkované
const MELT = (low) => `float h31(vec3 p){ p=fract(p*vec3(.1031,.1130,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z*9.7); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f*=f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1.,0.,0.)),f.x),mix(h31(i+vec3(0.,1.,0.)),h31(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(h31(i+vec3(0.,0.,1.)),h31(i+vec3(1.,0.,1.)),f.x),mix(h31(i+vec3(0.,1.,1.)),h31(i+1.),f.x),f.y),f.z); }
float rdg(float n){ n=n*2.-1.; return 1.-sqrt(n*n+.03); }
float mhF; float mh(vec3 p){ vec3 q=p+vec3(.7*sin(p.y*.55+p.z*.35),0.,.7*sin(p.y*.48-p.x*.33+2.)); float a=rdg(n3(q*vec3(.62,.20,.62)+11.));
  return .62*a+.34*n3(q*vec3(1.35,.62,1.35)+3.)${low ? '' : '+mhF*(.15*rdg(n3(q*vec3(2.9,1.5,2.9)))+.05*n3(q*vec3(7.,5.,7.)))'}; }
vec3 meltN(vec3 n, vec3 p, float h){ const vec2 e=vec2(.06,0.); vec3 g=(vec3(mh(p+e.xyy),mh(p+e.yxy),mh(p+e.yyx))-h)/e.x; return normalize(n-(g-n*dot(g,n))*${low ? '.8' : '1.05'}); }
`;
const WET = (fibre, low) => `vec3 nT=normal; ${fibre && low ? `vec3 axL=normalize(vec3(vAirP.x-cameraPosition.x,1e-4,vAirP.z-cameraPosition.z)); float dfL=texture2D(map,vMapUv+vec2(.011,0.)).g-texture2D(map,vMapUv-vec2(.011,0.)).g; nT=normalize(normal+(viewMatrix*vec4(axL,0.)).xyz*dfL*1.5*(1.-mT)*(1.-.8*farT));   // nízká kvalita: sklon rýh ze vzoru místo mapy normál
    ` : ''}${fibre ? 'float hM=.4; if(mT>.02){ mhF=smoothstep(38.,8.,distance(vAirP,cameraPosition))*(1.-.8*clamp((vColor.g-vColor.r)*4.,0.,1.)); hM=mh(vAirP); nT=normalize(mix(nT,(viewMatrix*vec4(meltN(inverseTransformDirection(normalize(vNormal)*faceDirection,viewMatrix),vAirP,hM),0.)).xyz,mT*mT*(1.-.5*clamp((vColor.g-vColor.r)*4.,0.,1.)))); }' : ''}
    vec3 vv=normalize(vViewPosition), rw=inverseTransformDirection(reflect(-vv,nT),viewMatrix), ah=vAirP-cameraPosition; float dW=length(ah); ah=normalize(vec3(ah.x,1e-4,ah.z)); vec3 sd=vec3(-ah.z,0.,ah.x);   // vodorovný směr pohledu: šikmá osa by u krajnice dala délku přes 1 a ploché přepálené skvrny
   
    vec3 q3=vec3(abs(dot(rw,ah)),rw.y,abs(dot(rw,sd))); float l1=max(0.,dot(q3,vec3(.66,.60,.45))), l2=max(0.,dot(q3,vec3(.30,.92,.25))), l3=max(0.,dot(q3,vec3(.93,.12,.35)));
    float dash=.30+.5*vn(vec2(vAirP.x+vAirP.z,vAirP.y*1.4)*.45), tight=pow(l1,40.)*.75+pow(l2,30.)*.5+pow(l3,34.)*.7, fb=1.;
    ${fibre ? `vec2 dq=vMapUv*vec2(66.,8.)+vec2(0.,3.*vn(vMapUv*vec2(9.,2.))); dash=mix(smoothstep(.58,.80,vn(dq))*(.25+1.3*vn(vMapUv*vec2(8.,4.)+7.)),.12,smoothstep(13.,42.,dW))*smoothstep(.55,.08,mT);   // zlaté záblesky patří jen rýhám: s tavením mizí dřív, než se sklon zvlní (jinak červíkovitá zlatá skvrna)
    tight=pow(l1,24.)*1.1+pow(l2,24.)*.7+pow(l3,26.)*.65; fb=mix(fib,1.,mT);` : ''}
    float soft=pow(l1,5.)*.5+pow(l2,6.)*.30+.10, fr=pow(1.-abs(dot(nT,vv)),4.);
    float gl=dot(vGlow,vec3(.45,.4,.15)), wk=smoothstep(-.1,.45,(vGlow.r-vGlow.b)/max(vGlow.r+vGlow.b,.01)); vec3 warm=mix(vGlow,gl*vec3(1.9,.98,.34),.8*wk), sheen=mix(vGlow*.5,gl*vec3(1.35,.62,.34),wk)/(1.+1.1*gl);
    vec3 hiT=(warm*(.25+1.9*min(gl,1.2))+vec3(.05,.05,.06))*(.2+.8*wk)*tight*dash*fb; ${fibre ? '' : 'hiT*=vec3(.42,.52,.80);'}
    outgoingLight=(outgoingLight-diffuseColor.rgb*vGlow)*.12+diffuseColor.rgb*vGlow/(1.+gl)*.7+(sheen*.06+vec3(.010,.008,.010))*soft*(.35+.65*fb)+hiT+(sheen*.05+vec3(.004,.005,.009))*fr;
    // Odraz světlých obručí na zakřivené lékořici. Směr určuje normála včetně jemných rýh.
    // Úzké barevné pásy podle odraženého směru, tónované místním světlem.
    ${low ? 'hiT+=sheen*tight*.16;' : `float arcT=abs(q3.y+.34*q3.z-.15);
    vec3 candyT=mix(vec3(1.,.15,.28),vec3(1.,.66,.15),smoothstep(.20,.29,arcT));
    vec3 rimT=candyT*(1.-smoothstep(.012,.065,abs(abs(arcT-.25)-.15)));
    hiT+=(rimT*wk+vec3(.08,.58,1.)*(1.-wk)*(1.-smoothstep(.02,.13,abs(q3.x-.4))))
      *(.035+.29*gl/(1.+gl))*(.4+fb)*(.45+fr)*(1.-smoothstep(10.,46.,dW));`}
    float band=abs(q3.y-.46+.22*q3.z);
    float strip=1.-smoothstep(.012,.085,band);
    vec3 reflected=mix(vec3(.24,.48,.96),vec3(1.,.51,.18),wk);
    reflected=mix(reflected,vGlow/(.12+gl),.34);
    outgoingLight+=reflected*(.012+.16*gl/(1.+gl))*(.2+.8*fb)
      *(.2+1.4*fr+strip*(.8+dash*2.))*(1.-smoothstep(18.,65.,dW));
    ${fibre ? `if(mT>.02){ vec3 wN=inverseTransformDirection(nT,viewMatrix); float cav=smoothstep(.34,.98,hM), up=wN.y*.5+.5, g1=gl/(1.+gl);   // ztuhlá tavenina: tmavá fialovohnědá skála, v rýhách černá; lesk drobný a studený, u luceren jen lehce teplý
      vec3 ax=abs(inverseTransformDirection(normalize(vNormal),viewMatrix)); ax=pow(ax,vec3(5.)); ax/=ax.x+ax.y+ax.z;
      vec3 sk=(texture2D(tSk,vAirP.zy*.17).rgb*ax.x+texture2D(tSk,vAirP.xz*.17).rgb*ax.y+texture2D(tSk,vAirP.xy*.17).rgb*ax.z); float sl=dot(sk,vec3(.33));   // vzor skály ze tří os
      float bl=clamp((vColor.g-vColor.r)*4.,0.,1.); hM=mix(hM,1.,bl*.55); cav=mix(cav,smoothstep(.2,.9,hM),bl);   // bl = lesklý černý pendrek (lemy, kapky) místo skály
      vec3 body=(mix(sk,vec3(sl)*vec3(1.05,.86,1.12),.45)*.62+vec3(.006,.004,.007))*(.10+.90*cav*cav)*mix(1.,.22,bl), amb=vec3(.15,.18,.32)*(.25+.75*up)+mix(vec3(g1),vGlow/(1.+gl),.55)*1.25;
      float tg=pow(l1,90.)+pow(l2,80.)*.8+pow(l3,90.)*.8, bs=pow(l1,9.)*.6+pow(l2,9.)*.5+pow(l3,9.)*.4; vec3 tint=mix(vec3(.62,.74,1.),vec3(1.,.72,.46),(.5+.4*bl)*wk);
      outgoingLight=mix(outgoingLight,body*amb+tint*(.05+.8*g1)*(tg*smoothstep(.45,1.,mT)*mix(.5*cav*smoothstep(.0,.12,sl),.95,bl)+bs*mix(.05,.09,bl))*mix(1.,.45,smoothstep(20.,70.,dW))+vec3(.030,.038,.070)*fr*(1.-.55*bl),mT); }` : ''}`;
function materials(kit) {
  const { T, mats, low } = kit, ribs = grooves(kit);
  // stěna trubek: jemně rýhovaná podél obručí
  mats.tunel = kit.abyssal(new T.MeshPhongMaterial({ vertexColors: true, map: ribs.map, normalMap: low ? null : ribs.normal, normalScale: new T.Vector2(1, 1), shininess: 60, specular: 0x060505, side: T.DoubleSide }), { key: 'tunel4' + (low ? 0 : 1), pars: 'uniform sampler2D tSk;\n' + VN + MELT(low), uniforms: { tSk: { value: kit.mats.rock.map } },
    color: `float mT=clamp((vColor.b-vColor.r)*2.,0.,1.), farT=smoothstep(28.,95.,distance(vAirP,cameraPosition)), fib=mix(clamp(diffuseColor.g/max(vColor.g,.001),0.,1.),.62,farT*.85); diffuseColor.rgb=vec3(vColor.rg,min(vColor.b,vColor.r*.92))*mix(${low ? '.13+.55*fib*fib' : '.16+.5*fib*fib'},.20+.0*fib,mT);`, frag: WET(true, low) });
  mats.tunel.name = 'propast/tunel'; mats.tunel.userData.ownedTextures = [ribs.map, ribs.normal];
  // tavená lékořice: hladká, bez vzoru (ostění oken, trychtýře, nosníky mostů, oblouky)
  mats.litina = kit.abyssal(new T.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x060505, side: T.DoubleSide }), { key: 'litina', pars: VN, color: 'diffuseColor.rgb*=.45;', frag: WET(false, low) });
  mats.litina.name = 'propast/litina';
  // prstence: sytý hladký fondán s jedním čistým odleskem
  mats.prsten = kit.abyssal(new T.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x2a2420, side: T.DoubleSide }), { key: 'prsten2', frag: `vec3 vP=normalize(vViewPosition); float fP=abs(dot(normal,vP)); vec3 rp=inverseTransformDirection(reflect(-vP,normal),viewMatrix), aP=normalize(vec3(vAirP.x-cameraPosition.x,1e-4,vAirP.z-cameraPosition.z));
    float hP=max(0.,dot(vec3(abs(dot(rp,aP)),rp.y,abs(dot(rp,normalize(vec3(-aP.z,0.,aP.x))))),vec3(.62,.66,.42)));
    vec3 cP=diffuseColor.rgb; float gP=dot(vGlow,vec3(.4,.4,.2)); outgoingLight=(outgoingLight+cP*(vec3(gP)-vGlow)*.75)*(.24+.51*fP)+cP*(.03+.38*fP)*(1.+vGlow*.5)+(vGlow*.6+.22)*(pow(hP,60.)*1.1+pow(hP,8.)*.20)+cP*gP*pow(1.-fP,2.)*.25+(vec3(.16)+.5*gP)*pow(max(0.,dot(normal,normalize(vP+(viewMatrix*vec4(0.,.55,0.,0.)).xyz))),70.)*.55;` });
  mats.prsten.name = 'propast/prsten';
}

// vzor stěny: oblé prameny podél obruče (svisle v textuře) s jemným vláknem; mapa = výška, normály zvlášť
function grooves(kit) {
  const { T } = kit, n = 256, H = new Float32Array(n * n), d = new Uint8Array(n * n * 4), e = new Uint8Array(n * n * 4), R = kit.rand, K = [[7, 1], [13, 0.6], [24, 0.2], [46, 0.06]].map(([k, a]) => ({ k, a, p: R() * 6.3, w: [1, 2, 3].map((m) => [m, (R() - 0.5) * 1.5 / m, R() * 6.3]) }));
  let lo = 9, hi = -9; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let h = 0; for (const o of K) { let f = o.k / 2 * x / n * 6.2832 + o.p; for (const [m, a, p] of o.w) f += a * Math.sin(m * y / n * 6.2832 + p + Math.sin(x / n * 6.2832 + o.k)); h += o.a * Math.sqrt(Math.sin(f) ** 2 + 0.03); } H[y * n + x] = h; lo = Math.min(lo, h); hi = Math.max(hi, h); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, at = (a, b) => (H[((y + b + n) % n) * n + (x + a + n) % n] - lo) / (hi - lo), v = Math.round(255 * at(0, 0) ** 0.8);
    const gx = (at(-1, 0) - at(1, 0)) * 3.4, gy = (at(0, -1) - at(0, 1)) * 3.4, l = Math.hypot(gx, gy, 1); d.set([v, v, v, 255], i * 4); e.set([gx / l, gy / l, 1 / l].map((q) => Math.round((q * 0.5 + 0.5) * 255)).concat(255), i * 4); }
  const tex = (a) => { const t = new T.DataTexture(a, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return { map: tex(d), normal: tex(e) };
}

// medvídek z želé: průsvitný, na okraji sytý a tmavší, uvnitř svítí vlákno. Vrátí add(p, měřítko, barva, natočení, část, délka háčku)
function bears(kit) {
  const { T, low } = kit; let far = null, geo = kit.model('propast-medvidek', kit.models || {});
  if (!geo) { const ball = (x, y, z, r, sy = 1) => new T.SphereGeometry(r, low ? 7 : 10, low ? 5 : 7).scale(1, sy, 1).translate(x, y, z); geo = kit.mergeGeo([ball(0, -0.25, 0, 0.4, 1.25), ball(0, 0.5, 0, 0.34), ball(-0.24, 0.8, 0, 0.13), ball(0.24, 0.8, 0, 0.13), ball(-0.33, 0, 0.14, 0.14, 1.4), ball(0.33, 0, 0.14, 0.14, 1.4), ball(-0.2, -0.78, 0.12, 0.17), ball(0.2, -0.78, 0.12, 0.17)]); }
  else { far = thin(kit, geo, low ? 0.2 : 0.14); geo = thin(kit, geo, low ? 0.135 : 0.06); geo = geo.index ? geo.toNonIndexed() : geo; for (const g of [geo, far]) { const p = g.attributes.position; g.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: p.count * 3 }, (_, i) => p.getY(Math.floor(i / 3)) > 0.61 && Math.abs(p.getX(Math.floor(i / 3))) < 0.2 ? 0.03 : 1), 3)); } }
  const m = new T.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x88776a }); m.name = 'propast/medvídek';
  // vlákno = svislá úsečka v ose medvídka; měří se vzdálenost pohledového paprsku od ní v místních souřadnicích
  kit.mats.medved = kit.abyssal(m, { key: 'medved2', vertPars: 'varying vec3 vBe, vBc;\n', vert: `vBe=position; vBc=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
    #ifdef USE_INSTANCING
      vec3 oB=cameraPosition-instanceMatrix[3].xyz; float sB=dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz); vBc=vec3(dot(oB,instanceMatrix[0].xyz),dot(oB,instanceMatrix[1].xyz),dot(oB,instanceMatrix[2].xyz))/sB;
    #endif`, pars: 'varying vec3 vBe, vBc;\n',
    frag: `float fB=abs(dot(normal,normalize(vViewPosition))); vec3 cB=diffuseColor.rgb; float mB=max(cB.r,max(cB.g,cB.b)), lit=smoothstep(.05,.3,mB); vec3 dB=normalize(vBe-vBc), deep=cB*cB*(cB/max(mB,.01))*.9;
    float tB=dot(-vBc.xz,dB.xz)/max(dot(dB.xz,dB.xz),1e-4); vec3 nB=vBc+dB*tB; float rB=length(vec2(length(nB.xz),max(0.,abs(nB.y+.12)-.30)));
    float core=exp(-rB*rB*9.), wire=exp(-rB*rB*150.); vec3 hot=mix(cB,vec3(1.,.95,.80),.55);
    outgoingLight=outgoingLight*.10+lit*(mix(deep*.36,cB*.66,smoothstep(.12,.85,fB))+hot*core*.34+vec3(1.,.96,.84)*wire*.8)+reflectedLight.directSpecular*.5;` });
  const near = kit.inst('Tunel medvídci zblízka', geo, 'medved'), away = kit.inst('Tunel medvídci', far || geo, 'medved');
  return (p, s, color, yaw, key, drop = 0.3, light = {}) => { const k = 'medved:' + Math.floor(p[0] / 34) + ':' + Math.floor(p[2] / 34); for (const f of far ? [near, away] : [away]) f({ p, s, yaw, color, key: k }); const top = p[1] + 0.9 * s, w = Math.min(1.6, s);
    kit.put('litina', kit.tube([[p[0], top - (far ? 0.02 : 0.1), p[2]], [p[0], top + drop + 0.6, p[2]]], 0.07 * w, { sides: 6, color: 0x1c1210, cap: false }), { key, name: 'Tunel ' + key });
    kit.lamp(p, { color, r: 13 * Math.sqrt(s), power: 0.95, halo: 1.68 * s, ...light }); };
}
// zředění modelu: vrcholy v jedné buňce mřížky splynou (medvídků je v záběru mnoho)
function thin(kit, g, c) {
  const { T } = kit, p = g.attributes.position, idx = g.index ? [...g.index.array] : [...Array(p.count).keys()], cell = new Map(), of = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v / c)).join(); let q = cell.get(k); if (!q) cell.set(k, q = { i: cell.size, s: [0, 0, 0], n: 0 }); q.s[0] += p.getX(i); q.s[1] += p.getY(i); q.s[2] += p.getZ(i); q.n++; of.push(q); }
  const pos = [], out = []; for (const q of cell.values()) pos.push(q.s[0] / q.n, q.s[1] / q.n, q.s[2] / q.n); for (let k = 0; k < idx.length; k += 3) { const a = of[idx[k]].i, b = of[idx[k + 1]].i, d = of[idx[k + 2]].i; if (a !== b && b !== d && a !== d) out.push(a, b, d); }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setIndex(out); G.computeVertexNormals(); return G;
}

// Viditelnost: ve skále jen okolí kamery (dál tunel zakryjí zatáčky), z propasti a od okna či ústí i části u ostatních otvorů.
function culling(kit, sh) {
  let list = null, pair = false, holes = null; const c = new kit.T.Vector3();
  kit.culls.push((eye) => {
    if (!list) { holes = sh.openings.map((o) => { const a = o.th * RAD; return { p: [sh.W.RW * Math.cos(a), o.y, sh.W.RW * Math.sin(a)], r: o.id === 'most' ? 95 : o.id === 'okno' ? 48 : 34, near: o.id === 'most' ? 30 : o.id === 'reka' ? 0 : 46 }; });   // do síně je z mostu vidět hluboko
      list = kit.root.children.filter((m) => m.name.startsWith('Tunel ')).map((m) => { if (m.isInstancedMesh) { if (!m.boundingSphere) m.computeBoundingSphere(); } else m.geometry.computeBoundingSphere(); const b = m.isInstancedMesh ? m.boundingSphere : m.geometry.boundingSphere; return { m, near: m.name.endsWith('zblízka') ? 1 : m.name === 'Tunel medvídci' ? -1 : 0, c: b.center, r: b.radius, open: holes.some((h) => c.set(...h.p).distanceTo(b.center) < b.radius + h.r) }; }); }
    pair = list.some((q) => q.near > 0); const out = Math.hypot(eye.x, eye.z) < sh.W.RW - 1, peek = !out && holes.some((h) => c.set(...h.p).distanceTo(eye) < h.near);
    for (const q of list) { const d = eye.distanceTo(q.c) - q.r; q.m.visible = (out ? q.open && d < 330 : d < 225 || peek && q.open && d < 330) && (!q.near || !pair || (q.near > 0) === d < 19); }
  });
}
