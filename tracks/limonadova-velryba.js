// Limonádová velryba: zátoka, ve které obří velryba mění trasu závodu. Kolo: přístav (start na východ, objezd doku) → točna
// → v každém kole jiná cesta (0 = tlamou a břichem, 1 = tunely pod vodou, 2 = po hřbetu) → serpentiny na cukrový útes
// → gejzír a let nad zátokou → lomy → zdymadlo se závorou, nebo vnější oblouk → mořská hráz → přístav.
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
      for (let k = 0; k <= m; k++) { const f = Math.abs(c.t) * k / m, q = b.r * Math.sin(f), h = b.r * (1 - Math.cos(f)); P.push({ x: sx + c.u[0] * q + nx * h, z: sz + c.u[1] * q + nz * h, y: k * 2 === m || k === m >> 1 ? b.y : NaN, bank: sg * Math.min(0.13, 3.2 / b.r), ...o, id: k === m >> 1 ? b.id : undefined }); }
    } else P.push({ x: b.x, z: b.z, y: b.y, bank: 0, ...o });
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

const HL = 38;   // výška útesu
// --- přístav: rovinka, těsný objezd doku a nájezd na točnu ---
const harbour = [
  v(-235, 252, 5, 0, { w: 21, id: 'start' }), v(-118, 252, 5, 19, { w: 14 }), v(-118, 188, 6, 18, { w: 13 }), v(-66, 188, 6, 18, { id: 'dok' }), v(-66, 238, 5, 19, { w: 15 }),
  v(-22, 238, 4, 0, { w: 18, id: 'tocna' }), v(10, 238, 4, 0, { w: 18, id: 'fork' })];
// --- tři cesty od točny k soutoku; posuvný vrchol (q) vyrovnává délku ---
const ways = [
  // tlamou dovnitř, slalom mezi žebry, točitá rampa kolem žaludku a ven ocasem
  (q) => [v(84, 238, 5, 34, { w: 16, id: 'tlama' }), v(108, 184, 6, 22, { w: 14 }), v(162, 198, 7, 19), v(180, 140, 8, 24),
    v(238, 134, 9, 22, { w: 13, id: 'zaludek' }), v(238, 90 - q, 11.5, 22), v(194 - q, 90 - q, 14, 22), v(194 - q, 134, 16.6, 22), v(262, 134.5, 19, 20, { w: 14 }), v(262, 72, 17, 26, { id: 'ocas' }), v(330, 44, 12, 34, { w: 15 })],
  // strmě pod hladinu, rychlá esa sklem, vlásenka u propasti a stoupání na břeh
  (q) => [v(56, 238, 1, 30, { w: 15 }), v(66, 312 + q, -10, 38, { w: 14, id: 'tunel' }), v(148, 326 + q, -17, 34), v(196, 276, -20, 26, { id: 'paka' }), v(262, 322, -22, 19), v(306, 322, -22, 19, { w: 14 }),
    v(306, 236, -16, 40), v(350, 170, -8, 40), v(330, 90, 2, 60, { w: 15 })],
  // do kopce na hřbet, přes vlny bez zábradlí a kolem gejzíru
  (q) => [v(46, 238, 6, 24, { w: 14 }), v(44, 168, 13, 20), v(-20 - q, 158, 17, 18, { w: 13 }), v(-16 - q, 92, 22, 30, { w: 14, id: 'hrbet' }), v(74, 82, 27, 36, { w: 15, ...OPEN }), v(106, 26, 29, 30), v(172, 36, 30, 34), v(204, 86, 28, 22),
    v(254, 58, 24, 24, { w: 14, ...W2 }), v(258, -6, 18, 24), v(330, -14, 11, 26, { w: 15 })]];
// --- soutok, dvě vlásenky na útes, let ---
const cliff = [v(330, -66, 8, 0, { w: 15, id: 'soutok' }), v(330, -104, 11, 18, { w: 15, id: 'utes' }), v(256, -104, 17.5, 17), v(256, -139, 22, 17), v(340, -139, 29, 17), v(340, -174, 34, 17), v(278, -174, HL, 0, { w: 16 })];
const flight = [v(196, -174, HL, 0, { w: 16, id: 'hrana', gap: true, ...OPEN }), v(144, -174, 29, 0, { w: 26, gap: true, ...OPEN }), v(100, -174, 20, 0, { w: 30, ...OPEN, id: 'dopad' }), v(56, -174, 20, 0, { w: 26, ...OPEN }),
  // lomy: rychlý sjezd esíčkem mezi kvádry cukru
  v(14, -174, 18, 30, { w: 15, ...W2, id: 'lom' }), v(-6, -106, 14, 20, { w: 14 }), v(-66, -98, 10, 22), v(-86, -160, 7, 26, { w: 15 })];
// --- vnější oblouk kolem zdymadla, pak hráz s vlnami ---
const outer = [v(-158, -166, 5, 36, { id: 'zdymadlo', w: 16 }), v(-232, -206, 5, 40, { id: 'oblouk' }), v(-330, -172, 5, 48), v(-330, -62, 5, 30, { w: 15, id: 'hraz' })];
const wall = [v(-280, -26, 5, 19, { w: 13 }), v(-280, 34, 5, 20, { ...OPEN }), v(-342, 66, 5, 22, { w: 14 }), v(-342, 132, 5, 24, { ...W2 }), v(-330, 180, 5, 60, { w: 16 }), v(-330, 252, 5, 40, { w: 17 })];

const lap = (way, q) => { const V = carry([...harbour, ...ways[way](q), ...cliff, ...flight, ...outer, ...wall]); return { closed: true, points: fillet(V, true) }; };
const length = (def) => new Ribbon(def, 0).len;
// cesty se srovnají na délku té nejdelší (posuvný vrchol, půlení intervalu)
const LEN = Math.max(...ways.map((_, i) => length(lap(i, 0))));
const mains = ways.map((_, i) => { let a = 0, b = 40; if (length(lap(i, 0)) > LEN - 1e-6) return lap(i, 0); for (let k = 0; k < 40; k++) { const c = (a + b) / 2; if (length(lap(i, c)) < LEN) a = c; else b = c; } return lap(i, b); });

// místo na pásu podle značky vrcholu
const marksOf = (def) => { const r = new Ribbon(def, 0), S = {}; for (const p of def.points) if (p.id) { let b = 0, bd = 1e9; for (let i = 0; i < r.n; i++) { const d = Math.hypot(r.px[i] - p.p[0], r.py[i] - p.p[1], r.pz[i] - p.p[2]); if (d < bd) { bd = d; b = i; } } S[p.id] = r.s[b]; } S.gap = r.gap0; S.len = r.len; return S; };
const S = marksOf(mains[0]), B = marksOf(mains[1]), C = marksOf(mains[2]);
const strip = (L, o = {}) => fillet(carry(L.map(([x, z, y, w, r = 14, q = {}]) => ({ x, z, y, w, r, ...o, ...q }))), false);
const branches = [
  // zdymadlo: rovně komorou, užší než silnice; pustí dvě auta a zavře se
  { id: 'zdymadlo', ai: [0.35, 0.9], points: strip([[-106, -163, 6.4, 9, 0], [-150, -166, 5.2, 9, 40], [-200, -136, 4.6, 8.5, 40], [-290, -88, 4.7, 8.5, 40], [-318, -54, 5, 9, 0]]) },
  // krátký tunel: vede kolem vlásenky u propasti, vrata přehazuje páka
  { id: 'skleny', way: 1, ai: [0.3, 0.9], points: strip([[212, 287, -20.6, 8, 0], [240, 300, -21.4, 8, 26], [292, 276, -20, 8, 26], [306, 236, -16, 8, 0]]) }];
const way = (w, L) => L.map((o) => ({ way: w, ...o }));
const objects = [
  // společná část
  { t: 'items', s: S.start + 64 }, { t: 'fish', s: S.start + 20, n: 5, d: -4 }, { t: 'boost', s: S.tocna + 4, w: 8 },
  { t: 'items', s: S.soutok + 12 }, { t: 'boost', s: S.gap - 54, w: 10 }, { t: 'ramp', s: S.gap - 9, len: 9, w: 17.4, h: 1.6, glide: true }, { t: 'fish', s: S.gap + 14, n: 8, gap: 10, h: 2.9, dh: 0.55 },
  { t: 'items', s: S.dopad + 28 }, { t: 'boost', s: S.zdymadlo + 30, d: -4, w: 5 }, { t: 'boost', s: S.oblouk + 24, d: 4, w: 5 }, { t: 'boost', s: S.oblouk + 96, d: 4, w: 5 },
  { t: 'donut', s: S.start + 84, d: -6, d1: 6, period: 5 }, { t: 'donut', s: S.dok + 48, d: 5, d1: -5, period: 4.4 },   // náklady na jeřábech
  { t: 'gumball', s: S.utes + 58, d: -4.5, d1: 4.5, period: 4 }, { t: 'gumball', s: S.utes + 150, d: 4.5, d1: -4.5, period: 3.6 },
  { t: 'cube', s: S.lom + 40, d: 3.5 }, { t: 'cube', s: S.lom + 66, d: -3.2 }, { t: 'cube', s: S.lom + 128, d: 3.4 },
  { t: 'jelly', s: S.hraz + 74, d: -4, d1: 4, period: 4.8 }, { t: 'jelly', s: S.hraz + 222, d: 4, d1: -4, period: 4.2 }, { t: 'items', s: S.hraz + 120 },
  // velryba zevnitř: zuby, žebra a žaludek
  ...way(0, [{ t: 'jelly', s: S.tlama + 24, d: 0 }, { t: 'cube', s: S.tlama + 66, d: -4 }, { t: 'cube', s: S.tlama + 100, d: 4 }, { t: 'cube', s: S.tlama + 142, d: -3.6 }, { t: 'items', s: S.zaludek - 26 },
    { t: 'jelly', s: S.zaludek + 58, d: -3.6, d1: 3.6, period: 4 }, { t: 'jelly', s: S.zaludek + 128, d: 3.6, d1: -3.6, period: 4.6 }, { t: 'fish', s: S.zaludek + 30, n: 6, d: 3 }, { t: 'boost', s: S.ocas + 24, w: 6 }, { t: 'ramp', s: S.ocas + 50, len: 7, w: 7, h: 1.5 }]),
  // tunely: medúzy plavou napříč
  ...way(1, [{ t: 'boost', s: B.tunel - 44, w: 7 }, { t: 'jelly', s: B.tunel + 34, d: -4, d1: 4, period: 5 }, { t: 'jelly', s: B.tunel + 92, d: 4, d1: -4, period: 4.4 }, { t: 'items', s: B.tunel + 62 }, { t: 'fish', s: B.tunel + 6, n: 6, d: 3 },
    { t: 'jelly', s: B.paka + 88, d: -3.6, d1: 3.6, period: 4 }, { t: 'fish', rib: 'skleny', s: 30, n: 6 }, { t: 'cube', rib: 'skleny', s: 62, d: 2.6 }, { t: 'jelly', s: B.paka + 250, d: 4, d1: -4, period: 4.8 }, { t: 'boost', s: B.paka + 300, d: -3, w: 5 }]),
  // hřbet: skoky přes vlny bez zábradlí
  ...way(2, [{ t: 'donut', s: C.hrbet - 60, d: -3.6, d1: 3.6, period: 4.2 }, { t: 'ramp', s: C.hrbet + 54, d: 0, len: 8, w: 8, h: 1.6 }, { t: 'boost', s: C.hrbet + 34, w: 6 }, { t: 'items', s: C.hrbet + 112 },
    { t: 'gumball', s: C.hrbet + 170, d: -4, d1: 4, period: 4 }, { t: 'fish', s: C.hrbet + 190, n: 6, d: -3 }, { t: 'ramp', s: C.hrbet + 214, d: 2.5, len: 7, w: 7, h: 1.4 }, { t: 'cube', s: C.hrbet + 330, d: 3.4 }])];
export default { id: 'limonadova-velryba', name: 'Limonádová velryba', laps: 3, scenery: false, goo: false, air: { fall: 15, aid: 24 },
  terrain: { size: 900, res: 90, base: -60, lake: -44, amp: 0 }, main: mains[0], branches: branches.filter((b) => !b.way), objects, spires: [],
  // sw = spínač trasy (první auto po doskoku), hold a merge = úsek, ve kterém si auto drží svou cestu
  ways: { mains, branches, hold: S.dok - 20, merge: S.soutok + 10, sw: S.dopad + 40,
    gates: [{ id: 'zdymadlo', quota: 2, shut: 8 }, { id: 'skleny', way: 1, lever: { s: B.paka - 16, d: -3, r: 2.4 } }], names: ['Tlamou dovnitř', 'Tunely pod vodou', 'Po hřbetu velryby'] },
  velryba: { marks: { ...S }, tunnel: { ...B }, back: { ...C } } };
export { mains, marksOf, fillet as polyline };
