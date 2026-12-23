// Duhový cukrovar: prosklená hala, uprostřed na výšku otáčivý cukrový kroužek (osa x, střed [0, YC, 0]).
// Kolo: násypka (start na východ proti kroužku) → pod kroužkem mezi válci → barvírna → tažírna (stoupání jižní stranou na západ)
// → západní oblouk nad startem → horní dopravník pod střechou (severní strana na východ) → přelet středem kroužku na západ
// → balírna (klesání venku před halou) → třídička → násypka. Souřadnice: x = východ, z = jih, y = výška.
import { Ribbon } from '../js/sim/track.js';

const RAD = Math.PI / 180;
const YC = 64, RO = 55, RI = 28;          // kroužek: výška středu, vnější a vnitřní poloměr
const ZS = 92, ZN = -92;                  // osa tažírny a horního dopravníku
const YR = 70, YL = 52, XR = 50, XL = -46; // výška rampy a doskoku, hrana rampy a jazyka

const W2 = { L: 'wall', R: 'wall' }, OPEN = { L: 'none', R: 'none' };
const pt = (x, y, z, o = {}) => ({ p: [x, y, z], bridge: true, drop: true, surf: 'cookie', bank: 0, deco: '', gap: false, ...W2, ...o });
const arc = (cx, cz, r, a0, a1, y0, y1, n, o) => Array.from({ length: n }, (_, k) => { const u = k / (n - 1), a = (a0 + (a1 - a0) * u) * RAD; return pt(cx + r * Math.cos(a), y0 + (y1 - y0) * u, cz + r * Math.sin(a), o); });

function build(long) {
  const main = [], mark = {}, add = (...q) => { main.push(...q); return main.length - 1; };
  // --- násypka: startovní rovinka na východ, kroužek přímo před jezdcem ---
  // rovinka míří na kroužek šikmo (asi 23° ze směru jeho osy), aby výhled nezakrývala doskoková plošina
  mark.start = add(pt(-118, 0, 57, { w: 24 }));   // cílová čára; startovní pole stojí za ní na rovince
  add(pt(-86, -1.4, 43, { w: 23 }), pt(-52, -5, 28, { w: 20 }));
  mark.under = add(pt(-16, -8, 12.6, { w: 18 })); add(pt(20, -8, 1.6, { w: 18 }));
  // --- barvírna: tři clony vedle sebe ---
  mark.dye = add(pt(56, -6.8, -6, { w: 22 })); add(pt(88, -5, -4, { w: 22 }));
  add(...arc(100, 46, 46, -72, 78, -3.6, 4, 6, { w: 18, bank: 0.09 }));
  // --- tažírna: stoupání v širokých vlnách na západ ---
  mark.pull = add(pt(66, 6.8, ZS + 2, { w: 16 }));
  add(pt(28, 10, ZS - 7, { w: 15, bank: 0.03 }), pt(-12, 13.4, ZS + 6, { w: 15, bank: -0.03 }), pt(-54, 17, ZS - 5, { w: 15, bank: 0.03 }), pt(-94, 20.4, ZS + 2, { w: 15 }));
  mark.west = add(...arc(-122, 38, 55, 88, 176, 22.6, 28.6, 5, { w: 15, bank: 0.09 }));
  add(pt(-177, 31.4, 2, { w: 15 }));
  add(...arc(-121, -36, 56, 184, 268, 34.2, 40.2, 5, { w: 16, bank: 0.09 }));
  // --- horní dopravník: dva souběžné pásy pod prosklenou střechou ---
  mark.belt = add(pt(-88, 43.6, ZN, { w: 18 }));
  add(pt(-46, 48.8, ZN, { w: 18 }), pt(0, 54.2, ZN, { w: 18 }), pt(44, 59.4, ZN, { w: 18 }));
  mark.beltEnd = add(pt(84, 63.8, ZN, { w: 17 }));
  if (long) {   // sklad cukru: sousední hala na východě, silnice vede ve výšce mezi vrcholky bílých homolí
    mark.store = add(pt(128, 65, ZN - 2, { w: 16 }));
    add(pt(176, 65.6, -106, { w: 15 }), pt(226, 66, -118, { w: 15 }), pt(274, 66.4, -100, { w: 15, bank: 0.09 }), pt(296, 66.8, -58, { w: 15, bank: 0.1 }), pt(284, 67.2, -12, { w: 15, bank: 0.1 }), pt(246, 67.8, 8, { w: 15, bank: 0.06 }));
    mark.storeEnd = add(pt(200, 68.6, 4, { w: 16 })); add(pt(156, 69.4, 0, { w: 16 }), pt(118, YR, 0, { w: 16 }));
  } else add(...arc(112, -46, 46, -84, 84, 66.2, YR, 7, { w: 16, bank: 0.09 }));
  // --- rozjezd, rampa a přelet středem kroužku na západ ---
  add(pt(84, YR, 0, { w: 16 }));
  mark.edge = add(pt(XR, YR, 0, { w: 16, ...OPEN, gap: true })); add(pt((XR + XL) / 2, 61, 0, { w: 26, ...OPEN, gap: true }));
  mark.land = add(pt(XL, YL, 0, { w: 30, ...OPEN })); add(pt(-78, YL, 0, { w: 30, ...OPEN }));
  mark.plat = add(pt(-108, YL - 0.4, 0, { w: 26 }));
  // --- balírna: ven z haly nad západním obloukem, klesající esíčko tunelem z fólie ---
  add(pt(-143, YL - 2.6, -7, { w: 17, bank: 0.03 }), pt(-180, YL - 5.4, -21, { w: 16 })); mark.wrap = add(pt(-216, YL - 10, -31, { w: 15 }));
  add(pt(-256, YL - 15, -41, { w: 14, bank: -0.05 }), pt(-300, YL - 20, -51, { w: 14, bank: -0.08 }), pt(-342, YL - 25, -38, { w: 14, bank: -0.11 }), pt(-366, YL - 30, -2, { w: 14, bank: -0.12 }), pt(-364, YL - 35, 40, { w: 14, bank: -0.12 }), pt(-338, YL - 40, 76, { w: 15, bank: -0.1 }));
  // --- třídička: tři pruhy vedle sebe, pak zpět k násypce ---
  mark.sort = add(pt(-298, YL - 44.6, 99, { w: 20, bank: -0.03 })); add(pt(-256, YL - 48.4, 105, { w: 23 }), pt(-210, YL - 51.2, 96, { w: 24, bank: 0.02 }), pt(-164, 0, 76.6, { w: 24 }));
  const mainDef = { closed: true, points: main };

  // --- mycí žlab: vnitřkem oblouku za barvírnou, úzký, kluzký a bez zábradlí ---
  const wash = [pt(70, -6.1, -4, { w: 8 }), pt(96, -4.6, 8, { w: 7.5 }), pt(112, -2.4, 34, { w: 7.5, surf: 'ice', ...OPEN }), pt(106, 0.6, 58, { w: 7.5, surf: 'ice', ...OPEN }), pt(88, 4, 78, { w: 7.5, ...W2, surf: 'cookie' }), pt(60, 7.3, ZS + 1, { w: 8 }), pt(28, 10, ZS - 7, { w: 9 })];
  // --- lávka kolem kroužku: objezd bez skoku, široká a se stěnami ---
  const walk = [pt(124, YR, -1, { w: 12 }), pt(100, YR - 0.4, -9, { w: 12 }), pt(78, YR - 3.4, -32, { w: 12 }), pt(50, YR - 8.4, -56, { w: 12, bank: -0.06 }), pt(12, YR - 13.6, -67, { w: 12, bank: -0.04 }), pt(-28, YR - 16.4, -65, { w: 12, bank: -0.06 }), pt(-62, YR - 17.4, -44, { w: 12, bank: -0.06 }), pt(-86, YL + 0.1, -17, { w: 12 }), pt(-116, YL - 0.8, -1, { w: 12 })];
  // --- skluz na zmetky: z balírny rovnou k třídičce, strmý a bez zábradlí ---
  const chute = [pt(-286, YL - 18.4, -48, { w: 8 }), pt(-316, YL - 23, -32, { w: 7.5 }), pt(-330, YL - 29, -4, { w: 7.5, ...OPEN, surf: 'crumbs' }), pt(-326, YL - 36, 34, { w: 7.5, ...OPEN, surf: 'cookie' }), pt(-314, YL - 41, 72, { w: 8, ...W2 }), pt(-290, YL - 45.4, 98, { w: 8 }), pt(-256, YL - 48.4, 105, { w: 9 })];
  const branches = [{ id: 'zlab', ai: [0.1, 0.5], points: wash }, { id: 'lavka', ai: [0.3, 0.05], points: walk }, { id: 'skluz', ai: [0, 0.5], points: chute }];

  const road = new Ribbon(mainDef, 0), gap = road.gap0;
  const sOf = (p) => { let b = 0, bd = Infinity; for (let i = 0; i < road.n; i++) { const d = (road.px[i] - p[0]) ** 2 + (road.py[i] - p[1]) ** 2 + (road.pz[i] - p[2]) ** 2; if (d < bd) { bd = d; b = i; } } return road.s[b]; };
  const S = Object.fromEntries(Object.entries(mark).map(([k, i]) => [k, sOf(main[i].p)]));
  const objects = [
    { t: 'boost', s: gap - 46, w: 10 }, { t: 'ramp', s: gap - 9, len: 9, w: 17.4, h: 1.6, glide: true },
    { t: 'boost', s: S.under + 30, w: 9 }, // skoky v tažírně vedou kolem hromádek cukru, třetí míří středem mašle
    { t: 'ramp', s: S.pull + 118, d: 3.2, len: 7, w: 6, h: 1.4 }, { t: 'ramp', s: S.pull + 176, d: -3.2, len: 7, w: 6, h: 1.4 }, { t: 'ramp', s: S.sort - 78, len: 8, w: 8, h: 1.7 },
    { t: 'boost', rib: 'zlab', s: 60, w: 5 }, { t: 'boost', rib: 'zlab', s: 118, w: 5 }, { t: 'boost', rib: 'zlab', s: 176, w: 5 }, { t: 'boost', rib: 'skluz', s: 26, w: 5 }, { t: 'boost', rib: 'skluz', s: 92, w: 5 }, { t: 'boost', rib: 'skluz', s: 158, w: 5 },
    { t: 'items', s: S.start + 60 }, { t: 'items', s: S.pull + 20 }, { t: 'items', s: S.belt - 14 }, { t: 'items', s: S.plat + 16, n: 4 },
    { t: 'fish', s: gap + 14, n: 8, gap: 10, h: 2.9, dh: 0.55 }, { t: 'fish', s: S.belt + 60, n: 6, d: -4 }, { t: 'fish', s: S.wrap + 90, n: 6, d: 3 },
    // sloupky mezi clonami barvírny a brankami třídičky (kreslí je scéna)
    ...[-3.5, 3.5].flatMap((d) => [{ t: 'tree', own: true, s: S.dye - 2, d }, { t: 'tree', own: true, s: S.sort + 66, d }]),
    // zmetky: vyřazené bonbony se kutálejí skluzem dolů
    ...[-1.7, 1.9, -0.4, 2.2, -2.1].map((d, i) => ({ t: 'gumball', rib: 'skluz', s: 34, s1: 236, d, v: 9, period: 1, phase: i * 4.5 })),
    { t: 'fish', rib: 'zlab', s: 70, n: 5 }, { t: 'fish', rib: 'skluz', s: 50, n: 5 }, { t: 'fish', rib: 'lavka', s: 120, n: 6 }];
  const cukrovar = { YC, RO, RI, ZS, ZN, hall: { x0: -205, x1: 190, z0: -124, z1: 124, top: 128 }, marks: { ...S, gap, gates: S.sort + 66 },
    // kamera: [od, do, natočení, zdvih, rozšíření] – záporný zdvih zvedne pohled ke kroužku
    look: { main: [[gap - 82, gap, 0, -.96, 10], [0, S.under - 30, 0, -1.5, 6], [road.len - 90, road.len + 1, 0, -1.5, 6], [S.belt + 20, S.beltEnd - 40, -0.16, 0, 4]], branches: {} } };
  return { id: 'duhovy-cukrovar', name: 'Duhový cukrovar', laps: 3, scenery: false, goo: false, air: { fall: 15, aid: 24 },
    terrain: { size: 1000, res: 100, base: -30, lake: -14, amp: 0 }, main: mainDef, branches, objects, spires: [], cukrovar };
}
const base = build(false);
base.extend = () => {
  const def = build(true), length = new Ribbon(def.main, 0).len, oldLength = new Ribbon(base.main, 0).len, a = def.cukrovar.marks.store - 20;
  def.extension = { name: 'Sklad cukru', a, b: a + length - oldLength, length, oldLength };
  return def;
};
export default base;
