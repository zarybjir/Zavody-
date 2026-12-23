// Pendreková propast: trať kolem obří svislé propasti s věží ze zkrouceného pendreku.
// Kolo: start na visutém mostě → síň (dlouhá varianta: Sirupová řeka) → stoupání tunely kolem propasti (souběžná štola
// hlavní tunel přemostí) → ústí a Horní římsa, pod ní Spodní římsa → můstek a přelet na vrchol věže → šroubovice
// (vnější široká, vnitřní těsná) → most.
// Úhel th ve stupních kolem středu propasti: 0 = východ (+x), 90 = jih (+z), 180 = západ, 270 = sever. Po tunelech
// a římse vede jízda proti směru th (th klesá), střed propasti je tedy po levé ruce a vnější skála po pravé.
import { Ribbon } from '../js/sim/track.js';

const RAD = Math.PI / 180;
const RW = 170;             // poloměr stěny propasti
const RS = 40, RI = 27;     // osy vnější a vnitřní šroubovice kolem věže
const TC = [70, -35];       // osa věže (mimo střed propasti: delší přelet i startovní most)
const YTOP = 62, YMESA = 47, YLOW = 11, YHALL = 10;   // římsa, vrchol věže, výjezd ze šroubovice, most a síň

const W2 = { L: 'wall', R: 'wall' }, OPEN = { L: 'none', R: 'none' }, TUN = { ...W2, deco: 'tunnel' };
const polar = (th, r, y, c = [0, 0]) => [c[0] + r * Math.cos(th * RAD), y, c[1] + r * Math.sin(th * RAD)];
const pt = (p, o = {}) => ({ p, bridge: true, drop: true, surf: 'cookie', bank: 0, deco: '', gap: false, ...o });
const ang = (x, z) => ((Math.atan2(z, x) / RAD) % 360 + 360) % 360;
const rotL = ([x, z], a) => [x * Math.cos(a * RAD) + z * Math.sin(a * RAD), -x * Math.sin(a * RAD) + z * Math.cos(a * RAD)];   // otočení směru vlevo o a°
// oblouk vlevo (a > 0) nebo vpravo (a < 0) z bodu [x, z] ve směru h o poloměru R
function arc([x, z], h, R, a, steps) {
  const s = Math.sign(a), n0 = s > 0 ? [h[1], -h[0]] : [-h[1], h[0]], c = [x + n0[0] * R, z + n0[1] * R], pts = [];
  for (let k = 1; k <= steps; k++) { const hh = rotL(h, a * k / steps), nn = s > 0 ? [hh[1], -hh[0]] : [-hh[1], hh[0]]; pts.push([c[0] - nn[0] * R, c[1] - nn[1] * R]); }
  return { pts, h: rotL(h, a) };
}

// Hlavní tunel od rozcestí po ústí: [th, r, y, šířka]. U stěny propasti (r do 188) má galerie okna.
const TUNNEL = [
  [28, 208, 15.6, 15], [16, 192, 19.4, 14], [5, 186, 23, 14], [-6, 187, 26.4, 14], [-17, 201, 29.8, 14], [-28, 217, 33.2, 15], [-39, 219, 36.6, 15],
  [-50, 208, 40.2, 14], [-61, 197, 43.8, 14], [-72, 188, 47.4, 15], [-82, 186, 50.4, 14], [-90.5, 196, 53.2, 14]];
const GATE = [40, 217, 12.2, 17];       // rozcestí hlavního tunelu a štoly

function build(long) {
  const main = [], mark = {};
  const add = (p, o) => { main.push(pt(p, o)); return main.length - 1; };
  // --- výjezd ze šroubovice a startovní most směrem k jižní stěně ---
  const thE = 203, dir = [Math.sin(thE * RAD), -Math.cos(thE * RAD)], e0 = polar(thE, RS, YLOW, TC);
  const bq = e0[0] * dir[0] + e0[2] * dir[1], bl = -bq + Math.sqrt(bq * bq - (e0[0] ** 2 + e0[2] ** 2 - RW * RW));   // délka mostu ke stěně
  const onBridge = (t, y) => [e0[0] + dir[0] * t, y, e0[2] + dir[1] * t];
  add(onBridge(bl - 62, YHALL + 0.2), { w: 20, ...W2 });                         // start: 62 m před stěnou
  mark.wall = add(onBridge(bl, YHALL), { w: 20, ...W2 });
  const hall = onBridge(bl + 30, YHALL), hallC = [hall[0], hall[2]];
  add(hall, { w: 24, ...TUN });                                                 // síň Pendrekárna
  if (long) {
    // --- Sirupová řeka: pravý oblouk ven, vnější větev, vracečka kolem kotle, vnitřní větev přes hranu vodopádu, podjezd pod síní ---
    const turn = arc(hallC, dir, 52, -92, 4);
    turn.pts.forEach((q, k) => add([q[0], YHALL - 0.2 * (k + 1), q[1]], { w: 22 - 1.5 * k, ...TUN, bank: 0.05 }));
    mark.river = main.length - 1;
    const q = turn.pts[3], t0 = ang(q[0], q[1]), r0 = Math.hypot(q[0], q[1]), rOut = 248, rIn = 184, rh = (rOut - rIn) / 2, thH = t0 + 50;
    for (const [a, y] of [[9, 8.6], [18, 8], [27, 7.4], [36, 6.8], [44, 6.2]]) add(polar(t0 + a, r0 + (rOut - r0) * Math.min(1, a / 30), y), { w: 15, ...TUN, bank: 0.04 });
    const C = polar(thH, (rOut + rIn) / 2, 0);
    for (const a of [0, 36, 72, 108, 144, 180]) {                                // vracečka doprava kolem kotle se sirupem
      const e = [Math.cos((thH + a) * RAD), Math.sin((thH + a) * RAD)];
      add([C[0] + e[0] * rh, 5.8 - a / 180 * 2.2, C[2] + e[1] * rh], { w: 16, ...TUN, bank: 0.1 });
    }
    for (const [a, r, y, o] of [
      [-10, 183, 3.2, { surf: 'ice' }], [-20, 181, 2.8, { surf: 'ice', w: 16, L: 'none' }], [-30, 182, 2.3, { L: 'wall' }],   // led = mokrý sirup; a = hrana vodopádu
      [-42, 184, 1.4, {}], [-54, 185, 0.4, {}], [-65, 186, -0.4, {}], [-76, 188, -0.2, {}], [-87, 194, 2.4, {}], [-98, 203, 5.8, {}], [-108, 212, 9.2, {}]])
      { const i = add(polar(thH + a, r, y), { w: 14, ...TUN, ...o }); if (o.L === 'none') mark.lip = i; if (a === -65) mark.under = i; }
  } else {
    const turn = arc(hallC, dir, 54, 82, 4);
    turn.pts.forEach((q, k) => add([q[0], YHALL + 0.3 * (k + 1), q[1]], { w: 22 - 1.5 * k, ...TUN, bank: -0.05 }));
    const q = turn.pts[3], a0 = ang(q[0], q[1]), r1 = Math.hypot(q[0], q[1]);
    const n = Math.max(1, Math.round((a0 - GATE[0]) / 10));
    for (let k = 1; k < n; k++) add(polar(a0 + (GATE[0] - a0) * k / n, r1 + (GATE[1] - r1) * k / n, YHALL + 1.2 + (GATE[2] - YHALL - 1.2) * k / n), { w: 17, ...TUN });
  }
  // --- rozcestí a stoupání hlavním tunelem ---
  mark.gate = add(polar(GATE[0], GATE[1], GATE[2]), { w: GATE[3], ...TUN });
  for (const [th, r, y, w] of TUNNEL) add(polar(th, r, y), { w, ...TUN });
  // --- ústí do propasti a Horní římsa (vlevo hloubka, vpravo stěna) ---
  // slepá vlásenka vlevo ve skále, výjezd kolmo proti propasti s věží před sebou, na ostrohu ostře vpravo na římsu
  { const s0 = polar(-98.5, 214, 0), tan = [Math.sin(-98.5 * RAD), -Math.cos(-98.5 * RAD)], h = rotL(tan, -34), RV = 29; let turn = null, miss = 9;
    for (let a = 90; a < 200; a += 0.5) { const t = arc([s0[0], s0[2]], h, RV, a, 5), q = t.pts[4], want = rotL([TC[0] - q[0], TC[1] - q[1]], -13), m = Math.abs(ang(want[0], want[1]) - ang(t.h[0], t.h[1])); if (m < miss) { miss = m; turn = t; } }
    add([s0[0], 55.4, s0[2]], { w: 13, ...TUN, bank: -0.05 }); turn.pts.forEach((q, k) => add([q[0], 56.2 + 0.85 * (k + 1), q[1]], { w: 13 - 0.2 * k, ...TUN, bank: k < 4 ? -0.1 : 0 }));
    const q = turn.pts[4], go = (d) => [q[0] + turn.h[0] * d, YTOP, q[1] + turn.h[1] * d]; let d = 8; while (Math.hypot(...[0, 2].map((k) => go(d)[k])) > RW + 3) d += 1;
    mark.mouth = add(go(d), { w: 13, ...W2 }); const out = go(d + 13); add(out, { w: 14, ...W2 });
    // zatáčka na ostrohu končí ve směru k začátku římsy; odtud rovný můstek zpátky ke stěně
    const land = polar(-150, 161, YTOP); let bend = null; miss = 9;
    for (let a = 30; a < 130; a += 0.5) { const t = arc([out[0], out[2]], turn.h, 26, -a, 4), q = t.pts[3], l = Math.hypot(land[0] - q[0], land[2] - q[1]), m = Math.hypot(t.h[0] - (land[0] - q[0]) / l, t.h[1] - (land[2] - q[1]) / l); if (m < miss) { miss = m; bend = t; } }
    bend.pts.forEach((b) => add([b[0], YTOP, b[1]], { w: 14.5, ...W2, bank: 0.07 }));
    const b = bend.pts[3], l = Math.hypot(land[0] - b[0], land[2] - b[1]), n = Math.round(l / 22);
    for (let k = 1; k < n; k++) add([b[0] + (land[0] - b[0]) * k / n, YTOP, b[1] + (land[2] - b[1]) * k / n], { w: 14, ...W2 }); }
  mark.rim = add(polar(-150, 160, YTOP), { w: 13, L: 'none', R: 'wall' });
  const rim = [[-158, 160, YTOP], [-166, 161, YTOP], [-177, 160, YTOP], [-188, 161, YTOP], [-199, 160, YTOP]];
  for (const [th, r, y] of rim) add(polar(th, r, y), { w: 13, L: 'none', R: 'wall' });
  // --- můstek: oblouk vlevo od stěny nad hloubku, na konci plachtící rampa mířící na osu věže ---
  const a0 = polar(-210, 160, YTOP), h0 = [Math.sin(-210 * RAD), -Math.cos(-210 * RAD)], RP = 62;
  mark.pier = add(a0, { w: 14, L: 'none', R: 'wall', bank: -0.04 });
  let best = null;
  for (let a = 40; a <= 140; a += 0.25) {
    const e = arc([a0[0], a0[2]], h0, RP, a, 1), q = e.pts[0], dx = TC[0] - q[0], dz = TC[1] - q[1], l = Math.hypot(dx, dz), miss = Math.abs(e.h[0] * dz / l - e.h[1] * dx / l);
    if (e.h[0] * dx + e.h[1] * dz > 0 && (!best || miss < best.miss)) best = { a, miss };
  }
  const pier = arc([a0[0], a0[2]], h0, RP, best.a, 4), tip = pier.pts[3], fl = pier.h, dTip = Math.hypot(TC[0] - tip[0], TC[1] - tip[1]);
  pier.pts.slice(0, 3).forEach((q, k) => add([q[0], YTOP, q[1]], { w: 14 + k, L: 'none', R: 'wall', bank: -0.06 }));
  const along = (d, y) => [tip[0] + fl[0] * d, y, tip[1] + fl[1] * d], TG = 74;   // TG = vzdálenost špičky doskokového jazyka od osy věže
  mark.edge = add(along(0, YTOP), { w: 16, ...OPEN, gap: true });                // hrana můstku: odtud letí
  add(along((dTip - TG) * 0.5, 55), { w: 26, gap: true, ...OPEN });
  mark.tongue = add(along(dTip - TG, YMESA), { w: 30, ...OPEN });
  add(along(dTip - 50, YMESA), { w: 27, ...OPEN });
  add(along(dTip - 28, YMESA), { w: 22, ...OPEN });
  mark.mesa = add(along(dTip - 9, YMESA), { w: 22, ...OPEN });                       // osa věže
  // --- vnější šroubovice: nájezd vlevo a klesání k mostu; vnější okraj drží provazové zábradlí ---
  // Vlásenka na temeni věže: oblouk vlevo o poloměru RM se zevnitř dotkne kružnice šroubovice.
  const thT = ang(tip[0] - TC[0], tip[1] - TC[1]), thFar = thT + 180, RM = 21.5, RT = 2 * RM + 1, x0 = Math.sqrt(RT * RT - 2 * RT * RM), da = Math.atan2(RM, x0) / RAD, sw0 = thFar - da;
  const start = along(dTip + x0, 0), loop = arc([start[0], start[2]], fl, RM, 90 + da, 5);
  add(along(dTip + x0, YMESA), { w: 19, L: 'none', R: 'wall', bank: -0.03 });
  loop.pts.slice(0, 4).forEach((q, k) => add([q[0], YMESA - 0.15 * (k + 1), q[1]], { w: 17 - k * 0.4, L: k > 1 ? 'wall' : 'none', R: 'wall', bank: -0.06 }));
  const sweep = ((sw0 - thE) % 360 + 360) % 360 + 360, y0 = YMESA - 1.1;
  // první část klesá strměji, aby pod doskokovým jazykem zbylo aspoň 10 m světlé výšky
  const outerY = (a) => a < 120 ? y0 - 12.6 * a / 120 : y0 - 12.6 - (y0 - 12.6 - YLOW) * (a - 120) / (sweep - 120);
  mark.helix = main.length;
  for (const a of [0, 13, 32, ...Array.from({ length: Math.floor((sweep - 46) / 30) }, (_, k) => 60 + 30 * k)]) add(polar(sw0 - a, RS + (RT - RS) * Math.max(0, 1 - a / 60), outerY(a), TC), { w: 14, ...W2, bank: a > 20 ? -0.09 : -0.06 });
  mark.exit = add(e0, { w: 15, ...W2, bank: -0.03 });
  add(onBridge(50, YLOW - 0.2), { w: 18, ...W2 });
  const mainDef = { closed: true, points: main };

  // --- vnitřní šroubovice „zavit“: z doskokového jazyka ostře vpravo, kratší a těsnější ---
  const aJ = sweep - 70, thJ = sw0 - aJ, yJ = outerY(aJ), thI = thT - 32, sIn = ((thI - thJ) % 360 + 360) % 360 + 360, yI0 = YMESA - 2;
  const MJ = 75, innerY = (a) => a < 130 ? yI0 - 9.6 * a / 130 : yI0 - 9.6 - (yI0 - 9.6 - yJ) * (a - 130) / (sIn - 130);
  const inner = [pt(along(dTip - TG + 2, YMESA), { w: 12, ...OPEN }), pt(along(dTip - 47, YMESA), { w: 12, ...W2 }), pt(polar(thT - 12, 32, YMESA - 0.7, TC), { w: 11, ...W2 })];
  for (let a = 0; a < sIn - MJ - 14; a += 30) inner.push(pt(polar(thI - a, RI, innerY(a), TC), { w: 10, ...W2, bank: -0.1 }));
  // napojení: spirála se z poloměru RI plynule rozvine na šroubovici a jede už v její výšce, takže se do ní vjíždí bez brzdění
  for (let k = 4; k >= 0; k--) { const d = MJ * k / 4, u = 1 - k / 4, e = u * u * (3 - 2 * u); inner.push(pt(polar(thJ + d, RI + (RS - RI) * e, innerY(sIn - d) + (outerY(aJ - d) - innerY(sIn - d)) * Math.min(1, u * 2.4), TC), { w: 10 + 2 * u, ...W2, bank: -0.1 })); }

  // --- štola: z rozcestí vpravo prudce nahoru, v dómu přemostí hlavní tunel a po rovině ho nechá dostoupat ---
  const adit = [[GATE[0], GATE[1], GATE[2], 12], [31, 221, 14.4, 11], [22, 229, 18.4, 11], [11, 233, 24, 10], [0, 233, 29.8, 10], [-11, 233, 35.6, 10], [-22, 230, 41.2, 10], [-32, 220, 45.6, 11],
    [-42, 203, 47.2, 11], [-52, 190, 47.6, 10], [-62, 184, 47.8, 10], [-72, 186, 48.2, 11], [-82, 186, 50.4, 12]].map(([th, r, y, w], i, A) =>
    pt(polar(th, r, y), { w, ...W2, deco: i === 0 || i > A.length - 3 ? '' : 'tunnel' }));
  // --- Spodní římsa: vlastní ústí o patro níž, chytá pády z první půlky Horní římsy a pak na ni vystoupá
  // po drobkové rampě (povrch zpomaluje: cesta je o vlásenku kratší, ale bezpečná, takže nesmí být rychlejší) ---
  const ledge = [[-88, 189, 52.2, 11], [-96, 186, 51.2, 11], [-106, 187, 50, 11], [-116, 188, 49.8, 11], [-124, 178, 49.8, 11], [-131, 161, 49.9, 12], [-138, 148.5, 50.2, 12], [-147, 146.5, 50.2, 12], [-156, 146.5, 51.4, 12],
    [-165, 147, 53.8, 12], [-174, 147, 56.8, 12], [-183, 147.5, 59.8, 12], [-192, 151.5, YTOP, 11], [-200, 158, YTOP, 9], [-206, 160.5, YTOP, 8]].map(([th, r, y, w], i, A) =>
    pt(polar(th, r, y), { w, ...W2, surf: th <= -155 && th >= -175 ? 'crumbs' : 'cookie', deco: i > 0 && i < 5 ? 'tunnel' : '' }));

  const branches = [
    { id: 'stola', ai: [0.2, 0.55], points: adit },
    { id: 'spodni', ai: [0.4, 0.2], points: ledge },
    { id: 'zavit', ai: [0.1, 0.5], drift: [55, 290], points: inner }];
  const road = new Ribbon(mainDef, 0), gap = road.gap0;
  const sOf = (p) => { let b = 0, bd = Infinity; for (let i = 0; i < road.n; i++) { const d = (road.px[i] - p[0]) ** 2 + (road.py[i] - p[1]) ** 2 + (road.pz[i] - p[2]) ** 2; if (d < bd) { bd = d; b = i; } } return road.s[b]; };
  const S = Object.fromEntries(Object.entries(mark).map(([k, i]) => [k, sOf(main[i].p)]));
  const objects = [
    { t: 'boost', s: gap - 60, w: 10 },
    { t: 'ramp', s: gap - 9, len: 9, w: 17.4, bank: -0.016, h: 1.6, glide: true },   // širší než silnice (16 m): pevná je i pod lany, která rampu lemují
    // zrychlovací pásy: štola do kopce a závit jsou díky nim rychlejší, na hlavní cestě vyrovnávají Spodní římsu (kratší o vlásenku)
    ...[70, 118, 166, 214, 262, 310, 358].map((s) => ({ t: 'boost', rib: 'stola', s, w: 6.5 })), ...[62,200].map((s) => ({ t: 'boost', rib: 'zavit', s, w: 6 })),
    ...[122, 146, 170].map((d) => ({ t: 'boost', s: S.gate + d, w: 7 })), { t: 'boost', s: S.mouth + 90, w: 8 }, { t: 'boost', s: S.rim + 40, w: 7 }, { t: 'boost', s: S.rim + 112, w: 7 },
    { t: 'items', s: S.wall + 22 }, { t: 'items', s: S.gate + 175 }, { t: 'items', s: S.rim + 14, n: 3 }, { t: 'items', s: S.mesa - 6 },
    { t: 'fish', s: S.gate + 90, n: 5, d: -3 }, { t: 'fish', s: S.rim + 70, n: 6, d: -3.5 },
    { t: 'fish', s: gap + 14, n: 8, gap: 10, h: 2.9, dh: 0.55 },                          // stopa přeletu: rybky ve vzduchu
    { t: 'fish', s: S.helix + 90, n: 5, d: -3 },
    { t: 'fish', rib: 'stola', s: 150, n: 6 }, { t: 'fish', rib: 'spodni', s: 150, n: 6 }, { t: 'fish', rib: 'zavit', s: 95, n: 6 },
    // pěnové bonbony v síni a dvě kobližky přejíždějící cestu (v dómu pod mostem štoly, u řeky)
    { t: 'mallow', s: S.wall + 62, n: 6, form: 'tri' }, { t: 'donut', s: S.gate + 268, d: -4.4, d1: 4.4, period: 3.8 },
    ...(long ? [{ t: 'donut', s: S.river + 130, d: -4.6, d1: 4.6, period: 4.4 }, { t: 'items', s: S.river + 60 }, { t: 'fish', s: S.lip - 14, n: 5, d: -3 }, { t: 'boost', s: S.under + 6, w: 8 }] : []),
  ];

  // --- popis světa pro vykreslení (js/render/propast.js) ---
  const zones = [
    { id: 'most', a: S.exit, b: S.wall }, { id: 'sin', a: S.wall, b: long ? S.river : S.gate }, ...(long ? [{ id: 'reka', a: S.river, b: S.gate }] : []),
    { id: 'tunel', a: S.gate, b: S.mouth }, { id: 'ostroh', a: S.mouth, b: S.rim }, { id: 'rimsa', a: S.rim, b: S.pier }, { id: 'mustek', a: S.pier, b: gap }, { id: 'prelet', a: gap, b: S.tongue },
    { id: 'temeno', a: S.tongue, b: S.helix }, { id: 'sroubovice', a: S.helix, b: S.exit }];
  const propast = { RW, RS, RI, TC, YTOP, YMESA, YLOW, YHALL, floor: -230, ceil: 170, zones, marks: { ...S, gap },
    // kam se má dynamická kamera mírně natočit (radiány, kladné = vlevo k propasti): výjezd z tunelu, Horní římsa, šroubovice, vodopád;
    // main = úseky hlavní cesty [od, do, úhel, zdvih v metrech s pohledem dolů, rozšíření záběru ve stupních], branches = celé odbočky
    look: { main: [[S.lip - 45, S.lip + 25, 0.2], [S.gate + 92, S.gate + 160, 0.24], [S.gate + 392, S.gate + 440, 0.24], [S.mouth - 8, S.mouth + 62, 0.42, 1.5, 9], [S.rim, S.pier, 0.1], [S.helix - 10, S.exit - 25, 0.27, 0.7]].filter((q) => Number.isFinite(q[0]) && Number.isFinite(q[1])), branches: { zavit: 0.06, spodni: 0.12 } },
    bridge: { from: [e0[0], e0[2]], dir, len: bl, y: YHALL, thWall: ang(onBridge(bl, 0)[0], onBridge(bl, 0)[2]) },
    pier: { tip, dir: fl }, tongue: { tip: [along(dTip - TG, 0)[0], along(dTip - TG, 0)[2]], len: TG, w: 30 }, thT, flight: dTip - TG, thMouth: ang(main[mark.mouth].p[0], main[mark.mouth].p[2]) };
  return { id: 'pendrekova-propast', name: 'Pendreková propast', laps: 3, scenery: false, goo: false, air: { fall: 15, aid: 24 },   // air: rychlý návrat z pádu a pomoc při přeletu (viz kart.js)
   
    terrain: { size: 1000, res: 100, base: -45, lake: -25, amp: 0 }, main: mainDef, branches, objects, spires: [], propast };
}
const base = build(false);
base.extend = () => {
  const def = build(true), length = new Ribbon(def.main, 0).len, oldLength = new Ribbon(base.main, 0).len, a = def.propast.marks.wall + 30;
  def.extension = { name: 'Sirupová řeka', a, b: a + length - oldLength, length, oldLength };
  return def;
};
export default base;
