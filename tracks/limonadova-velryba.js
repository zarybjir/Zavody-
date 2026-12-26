// Limonádová velryba: zátoka, ve které obří velryba mění trasu závodu. Kolo: molo s vlnou → točna
// → v každém kole jiná cesta (0 = tlamou a břichem, 1 = tunely pod vodou, 2 = po hřbetu) → gejzír velrybího mláděte a let
// → limonádový vír → vodní skluz se závorou, nebo silnice kolem → start.
// Souřadnice: x = východ, z = jih, y = výška, hladina 0. Trasa je lomená čára s poloměrem v každém rohu (r), takže zatáčky
// mají přesně zadanou ostrost. Všechny tři cesty jsou stejně dlouhé: poloha na trati (s) před točnou a za soutokem platí ve všech.
import { Ribbon } from '../js/sim/track.js';

const STEP = 7, W2 = { L: 'wall', R: 'wall' }, OPEN = { L: 'none', R: 'none' };
// vrchol: x, z, y, r = poloměr zatáčky, w = šířka od tohoto místa, L/R/surf = vlastnosti úseku za vrcholem, id = značka
const v = (x, z, y, r = 0, o = {}) => ({ x, z, y, r, ...o });

// lomená čára → řídicí body pásu: rovné úseky, kruhové oblouky, klopení do zatáčky a vyhlazené výšky
function fillet(V, closed) {
  const n = V.length, P = [], T = [];
  const at = (i) => V[(i + n) % n], cut = V.map((b, i) => {
    if (!closed && (i === 0 || i === n - 1)) return null;
    const a = at(i - 1), c = at(i + 1), l1 = Math.hypot(b.x - a.x, b.z - a.z), l2 = Math.hypot(c.x - b.x, c.z - b.z);
    const u = [(b.x - a.x) / l1, (b.z - a.z) / l1], w = [(c.x - b.x) / l2, (c.z - b.z) / l2], t = Math.atan2(u[0] * w[1] - u[1] * w[0], u[0] * w[0] + u[1] * w[1]);
    return b.r && Math.abs(t) > 0.01 ? { u, w, t, e: b.r * Math.tan(Math.abs(t) / 2) } : null;   // t > 0 = zatáčka vpravo
  });
  for (let i = 0; i < n; i++) {
    const a = V[i], b = at(i + 1); if (!closed && i === n - 1) break;
    const L = Math.hypot(b.x - a.x, b.z - a.z), room = L - (cut[i]?.e || 0) - (cut[(i + 1) % n]?.e || 0);
    if (room < -0.01) throw new Error(`Zatáčky se nevejdou mezi [${a.x}, ${a.z}] a [${b.x}, ${b.z}]: chybí ${(-room).toFixed(1)} m`);
  }
  for (let i = 0; i < n; i++) {
    const b = V[i], c = cut[i], o = { w: b.w, L: b.L, R: b.R, surf: b.surf, gap: b.gap, id: b.id };
    if (c) {
      const m = Math.max(2, Math.ceil(b.r * Math.abs(c.t) / STEP)), sg = Math.sign(c.t), nx = -c.u[1] * sg, nz = c.u[0] * sg, sx = b.x - c.u[0] * c.e, sz = b.z - c.u[1] * c.e;
      for (let k = 0; k <= m; k++) { const f = Math.abs(c.t) * k / m, q = b.r * Math.sin(f), h = b.r * (1 - Math.cos(f)); P.push({ x: sx + c.u[0] * q + nx * h, z: sz + c.u[1] * q + nz * h, y: k * 2 === m || k === m >> 1 ? b.y : NaN, bank: b.flat ? 0 : sg * Math.min(0.13, 3.2 / b.r), ...o, id: k === m >> 1 ? b.id : undefined }); }
    } else P.push({ x: b.x, z: b.z, y: b.y, bank: b.bank || 0, ...o });
    if (!closed && i === n - 1) break;
    const e = at(i + 1), l = Math.hypot(e.x - b.x, e.z - b.z), s0 = c ? c.e : 0, s1 = l - (cut[(i + 1) % n]?.e || 0), m = Math.round((s1 - s0) / STEP);
    for (let k = 1; k < m; k++) { const f = (s0 + (s1 - s0) * k / m) / l; P.push({ x: b.x + (e.x - b.x) * f, z: b.z + (e.z - b.z) * f, y: NaN, bank: 0, ...o, id: undefined }); }
  }
  for (let i = P.length - 1; i > 0; i--) if (Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z) < 1.5) P.splice(P[i].y === P[i].y || P[i].id ? i - 1 : i, 1);   // navazující oblouky sdílejí bod
  // výšky: lineárně podle délky mezi zadanými, pak vyhlazené (mimo mezeru); klopení nabíhá stejně
  const N = P.length, S = [0]; for (let i = 1; i <= N; i++) S.push(S[i - 1] + Math.hypot(P[i % N].x - P[i - 1].x, P[i % N].z - P[i - 1].z));
  const len = (i) => (i < N ? S[i] : S[N] + S[i - N]);
  const K = P.map((p, i) => i).filter((i) => P[i].y === P[i].y);
  for (let j = 0; j < K.length; j++) { const a = K[j], b = j + 1 < K.length ? K[j + 1] : closed ? K[0] + N : a; for (let i = a + 1; i < b; i++) P[i % N].y = P[a].y + (P[b % N].y - P[a].y) * (len(i) - S[a]) / (len(b) - S[a]); }
  for (const [key, turns] of [['y', 5], ['bank', 2]]) for (let q = 0; q < turns; q++) {
    const X = P.map((p) => p[key]); for (let i = 0; i < N; i++) { if (!closed && (i < 2 || i > N - 3)) continue; if (key === 'y' && [-2, -1, 0, 1, 2].some((d) => P[(i + d + N) % N].hard || P[(i + d + N) % N].gap)) continue; P[i][key] = (X[(i + N - 1) % N] + 2 * X[i] + X[(i + 1) % N]) / 4; }
  }
  return P.map((p) => ({ p: [p.x, p.y, p.z], w: p.w, bank: p.bank, surf: p.surf || 'cookie', L: p.L || 'wall', R: p.R || 'wall', bridge: true, drop: true, deco: '', gap: !!p.gap, id: p.id }));
}
// šířka a okraje se drží od vrcholu, který je určí
const carry = (V, w = 15) => { let q = { w, ...W2, surf: 'cookie' }; return V.map((p) => { q = { w: p.w ?? q.w, L: p.L ?? q.L, R: p.R ?? q.R, surf: p.surf ?? q.surf }; return { ...p, ...q }; }); };

// --- přístav: start na molu, kterým projíždí vlna od velrybího ocasu, a nájezd na točnu ---
const harbour = [
  v(-146, 112, 5, 0, { w: 19, id: 'start' }), v(-146, 214, 5, 30, { w: 16 }), v(-92, 214, 5, 26, { w: 15, id: 'dok' }), v(-68, 238, 5, 26, { w: 15 }),
  v(-22, 238, 4, 0, { w: 18, id: 'tocna' }), v(10, 238, 4, 0, { w: 18, id: 'fork' })];
// --- tři cesty od točny k soutoku; posuvný vrchol (q) vyrovnává délku ---
const ways = [
  // tlamou dovnitř, slalom mezi žebry, točitá rampa kolem žaludku a ven ocasem
  (q) => [v(84, 238, 5, 34, { w: 16, id: 'tlama' }), v(108, 184, 6, 22, { w: 14 }), v(162, 198, 7, 22), v(180, 140, 8, 24),
    v(238, 134, 9, 22, { w: 13, id: 'zaludek' }), v(238, 90 - q, 11.5, 22), v(194 - q, 90 - q, 14, 22), v(194 - q, 134, 16.6, 22), v(262, 134.5, 19, 20, { w: 14 }), v(262, 72, 17, 26, { id: 'ocas' }), v(330, 44, 12, 34, { w: 15 })],
  // strmě pod hladinu, rychlá esa sklem, vlásenka u propasti a stoupání na břeh
  (q) => [v(56, 238, 1, 30, { w: 15 }), v(66, 312 + q, -10, 38, { w: 14, id: 'tunel' }), v(148, 326 + q, -17, 34), v(196, 276, -20, 26, { id: 'paka' }), v(262, 322, -22, 19), v(306, 322, -22, 22, { w: 14 }),
    v(306, 236, -18, 40), v(350, 170, -17, 40), v(330, 78, -12, 60, { w: 15 })],
  // do kopce na hřbet a přes vlny kolem gejzíru
  (q) => [v(46, 238, 6, 24, { w: 14 }), v(44, 168, 13, 20), v(-20 - q, 158, 17, 22, { w: 13 }), v(-16 - q, 92, 22, 30, { w: 14, id: 'hrbet' }), v(74, 82, 27, 36, { w: 15 }), v(106, 26, 29, 30), v(172, 36, 30, 34), v(204, 86, 28, 22),
    v(254, 58, 24, 24, { w: 14 }), v(258, -6, 18, 24), v(330, -14, 11, 26, { w: 15 })]];
// --- soutok, nájezd na záda velrybího mláděte, gejzír a let do trychtýře ---
const calf = [v(330, -66, 8, 0, { w: 15, id: 'soutok' }), v(330, -140, 13, 28, { w: 15, id: 'mlade' }), v(248, -140, 16, 0, { w: 17, id: 'hrana', gap: true, ...OPEN }), v(190, -140, 17, 0, { w: 22, gap: true, ...OPEN }), v(140, -140, 17, 0, { w: 24, ...W2, id: 'dopad' })];
// --- limonádový vír: spirála vlevo dolů, klopená do středu; ven podjíždí vlastní vnější kruh ---
const EYE = { x: 74, z: -89, r0: 51, r1: 31, turn: Math.PI * 2.25 };
const swirl = Array.from({ length: 46 }, (_, i) => { const u = i / 45, a = EYE.turn * u, r = EYE.r0 + (EYE.r1 - EYE.r0) * u, lean = Math.min(1, u * 9, (1 - u) * 9); return v(EYE.x - Math.sin(a) * r, EYE.z - Math.cos(a) * r, 17 - 13.5 * u, 0, { bank: -0.26 * lean, w: u < 0.9 ? 18 : 16, ...(i ? {} : { ...W2, id: 'vir' }), ...(i === 45 ? { id: 'odtok' } : {}) }); });
// --- vodní skluz se závorou, nebo silnice kolem; obojí ústí před startem ---
const home = [v(-48, -13, 4, 22, { w: 16, id: 'zdymadlo' }), v(-89, -13, 4, 22, { w: 14 }), v(-110, -50, 5, 22), v(-146, -50, 5, 22, { id: 'oblouk' }), v(-146, 74, 5, 0, { w: 19, id: 'molo' })];

const lap = (way, q) => { const V = carry([...harbour, ...ways[way](q), ...calf, ...swirl, ...home]); return { closed: true, points: fillet(V, true) }; };
const length = (def) => new Ribbon(def, 0).len;
// cesty se srovnají na délku té nejdelší (posuvný vrchol, půlení intervalu)
const LEN = Math.max(...ways.map((_, i) => length(lap(i, 0))));
const mains = ways.map((_, i) => { let a = 0, b = 40; if (length(lap(i, 0)) > LEN - 1e-6) return lap(i, 0); for (let k = 0; k < 40; k++) { const c = (a + b) / 2; if (length(lap(i, c)) < LEN) a = c; else b = c; } return lap(i, b); });

// místo na pásu podle značky vrcholu
const marksOf = (def) => { const r = new Ribbon(def, 0), S = {}; for (const p of def.points) if (p.id) { let b = 0, bd = 1e9; for (let i = 0; i < r.n; i++) { const d = Math.hypot(r.px[i] - p.p[0], r.py[i] - p.p[1], r.pz[i] - p.p[2]); if (d < bd) { bd = d; b = i; } } S[p.id] = r.s[b]; } S.gap = r.gap0; S.len = r.len; return S; };
const S = marksOf(mains[0]), B = marksOf(mains[1]), C = marksOf(mains[2]);
const strip = (L, o = {}) => fillet(carry(L.map(([x, z, y, w, r = 14, q = {}]) => ({ x, z, y, w, r, ...o, ...q }))), false);
const branches = [
  // zdymadlo: vodní skluz, proud vynese auto nahoru a vypustí ho na rovinku před cílem; pustí dvě auta a zavře se
  { id: 'zdymadlo', ai: [0.35, 0.9], points: strip([[-12, -48, 3.7, 9, 0], [-52, -4, 5.4, 9, 30], [-104, 12, 9, 9, 40], [-138, 40, 7.6, 9, 30], [-144, 74, 5, 9, 0]]) },
  // krátký tunel: vede kolem vlásenky u propasti, vrata přehazuje páka
  { id: 'skleny', way: 1, ai: [0.3, 0.9], points: strip([[212, 287, -20.6, 8, 0], [240, 300, -21.4, 8, 26], [292, 276, -20, 8, 26], [306, 236, -16, 8, 0]]) }];
const way = (w, L) => L.map((o) => ({ way: w, ...o }));
const objects = [
  // společná část
  { t: 'fish', s: S.start + 24, n: 5, d: -4 }, { t: 'items', s: S.dok + 6 }, { t: 'items', s: S.soutok + 14 }, { t: 'fish', s: S.gap + 12, n: 8, gap: 10, h: 18, dh: -1.6 },
  { t: 'items', s: S.dopad + 16 }, { t: 'fish', s: S.vir + 60, n: 6, d: -5 }, { t: 'gumball', s: S.vir + 92, d: -6.4, d1: -1.6, period: 3.4 }, { t: 'gumball', s: S.vir + 168, d: -6.4, d1: -1.6, period: 3 }, { t: 'gumball', s: S.vir + 236, d: -6, d1: -1.4, period: 3.2 },
  { t: 'items', s: S.odtok + 14 }, { t: 'jelly', s: S.oblouk - 26, d: -3.6, d1: 3.6, period: 4 }, { t: 'boost', s: S.oblouk + 34, d: 4, w: 5 },
  // velryba zevnitř: zuby, žebra a žaludek
  ...way(0, [{ t: 'jelly', s: S.tlama + 24, d: 0 }, { t: 'cube', s: S.tlama + 66, d: -4 }, { t: 'cube', s: S.tlama + 100, d: 4 }, { t: 'cube', s: S.tlama + 142, d: -3.6 }, { t: 'items', s: S.zaludek - 26 },
    { t: 'jelly', s: S.zaludek + 58, d: -3.6, d1: 3.6, period: 4 }, { t: 'jelly', s: S.zaludek + 128, d: 3.6, d1: -3.6, period: 4.6 }, { t: 'fish', s: S.zaludek + 30, n: 6, d: 3 }, { t: 'boost', s: S.ocas + 24, w: 6 }, { t: 'ramp', s: S.ocas + 50, len: 7, w: 7, h: 1.5 }]),
  // tunely: medúzy plavou napříč
  ...way(1, [{ t: 'boost', s: B.tunel - 44, w: 7 }, { t: 'jelly', s: B.tunel + 34, d: -4, d1: 4, period: 5 }, { t: 'jelly', s: B.tunel + 92, d: 4, d1: -4, period: 4.4 }, { t: 'items', s: B.tunel + 62 }, { t: 'fish', s: B.tunel + 6, n: 6, d: 3 },
    { t: 'jelly', s: B.paka + 88, d: -3.6, d1: 3.6, period: 4 }, { t: 'fish', rib: 'skleny', s: 30, n: 6 }, { t: 'cube', rib: 'skleny', s: 62, d: 2.6 }, { t: 'jelly', s: B.paka + 250, d: 4, d1: -4, period: 4.8 }, { t: 'boost', s: B.paka + 300, d: -3, w: 5 }]),
  // hřbet: skoky přes vlny
  ...way(2, [{ t: 'donut', s: C.hrbet - 60, d: -3.6, d1: 3.6, period: 4.2 }, { t: 'boost', s: C.hrbet + 38, w: 6 }, { t: 'ramp', s: C.hrbet + 62, d: 0, len: 8, w: 8, h: 1.1 }, { t: 'items', s: C.hrbet + 112 },
    { t: 'gumball', s: C.hrbet + 170, d: -4, d1: 4, period: 4 }, { t: 'fish', s: C.hrbet + 190, n: 6, d: -3 }, { t: 'ramp', s: C.hrbet + 214, d: 2.5, len: 7, w: 7, h: 1.4 }, { t: 'cube', s: C.hrbet + 330, d: 3.4 }, { t: 'boost', s: C.hrbet + 376, w: 6 }])];
export default { id: 'limonadova-velryba', name: 'Limonádová velryba', laps: 3, single: { name: 'Tři cesty podle kola', length: S.len }, scenery: false, goo: false, fence: 9, air: { fall: 15, aid: 24 },
  terrain: { size: 900, res: 90, base: -60, lake: -44, amp: 0 }, main: mains[0], branches: branches.filter((b) => !b.way), objects, spires: [],
  // sw = spínač trasy (první auto po doskoku), hold a merge = úsek, ve kterém si auto drží svou cestu
  ways: { mains, branches, hold: S.dok - 20, merge: S.soutok + 10, sw: S.vir + 30,
    gates: [{ id: 'zdymadlo', quota: 2, shut: 8 }, { id: 'skleny', way: 1, lever: { s: B.paka - 16, d: -3, r: 2.4 } }], names: ['Tlamou dovnitř', 'Tunely pod vodou', 'Po hřbetu velryby'] },
  velryba: { marks: { ...S }, cranes: [[14, 288, 0.15], [4, 188, -0.15]],   // přístavní jeřáby u tlamy: x, z, natočení
    tunnel: { ...B }, back: { ...C }, eye: EYE,
    // střídavé pásy: vždy svítí a zrychluje právě jeden pruh z n, po T sekundách další (viz js/sim/velryba.js)
    belts: [{ id: 'srdce', way: 0, a: S.tlama + 8, b: S.zaludek - 20, n: 2, T: 3.2 }, { id: 'proudy', way: 1, a: B.tunel + 6, b: B.paka - 34, n: 3, T: 4 }, { id: 'proudy', way: 1, a: B.paka + 120, b: S.soutok - 70, n: 3, T: 4 }, { id: 'vir', a: S.vir + 24, b: S.odtok - 26, n: 2, T: 6 }],
    wave: { a: S.start - 14, b: S.tocna - 6, v: 31, T: 11 }, geyser: S.gap - 3, flume: 'zdymadlo' } };
export { mains, marksOf, fillet as polyline, carry, strip };
