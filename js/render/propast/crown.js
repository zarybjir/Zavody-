// Koruna věže: zkroucené tělo pokračuje nad doskokovou plošinou až do výšky 125 m. Stojí na pěti nohách ze stočených pendreků,
// dole se jeho prameny svíjejí do špičky s jantarovou kapkou, kolem běží ozdobná šroubovice na konzolách a nahoře je plošina
// s pruhovaným obvodem. Díky ní je věž dominantou celé propasti; auta přistávají pod ní. Nohy stojí mimo všechny cesty na temeni.
import { dth } from './shape.js';
import { LEGS, RISE, braid, brick, cageLantern, clearance, curve, twisted, wetLicorice } from './tower.js';

const mix = (a, b, t) => a + (b - a) * t, RAD = Math.PI / 180;

export function buildCrown(kit, sh) {
  const { T, put, tube, sheet, PAL, low } = kit, { W, smooth } = sh, [cx, cz] = W.TC, Y0 = W.YMESA, Y1 = Y0 + 16.2, YT = Y0 + 75, key = 'koruna', name = 'Koruna věže', BLACK = PAL.black, RED = 0xcf1020;
  const at = (th, r, y) => [cx + r * Math.cos(th * RAD), y, cz + r * Math.sin(th * RAD)], free = clearance(sh), lantern = cageLantern(kit); wetLicorice(kit);

  // ---------- sloup: stejné prameny jako tělo věže, dole stočené do špičky ----------
  const RC = 18.6, HB = 8, R = (y) => Math.max(0.05, RC * Math.sqrt(1 - (1 - Math.min(1, (y - Y1) / HB)) ** 2)) + 2.2 * smooth(YT - 7, YT, y);
  // svinutí ke špičce: spodních pár metrů má vlastní hustší síť; mezi červenými a černými prameny tenké bílé a růžové (k4)
  const spin = (th, y) => th + 70 * (1 - Math.min(1, (y - Y1) / HB)) ** 2, col = (th, r, y) => at(spin(th, y), r, y), o = { pitch: 98, nu: low ? 6 : 10, key, name, strands: [0, 1, 2, 3].flatMap((k) => [[37, RED], [7, k % 2 ? PAL.pink : 0xfff2ea], [46, 0x18111a]]) };
  twisted(kit, col, R, { ...o, top: Y1 + HB, bot: Y1, nv: low ? 9 : 16 }); twisted(kit, col, R, { ...o, top: YT + 0.2, bot: Y1 + HB, nv: low ? 14 : 26, clona: (y) => 1 - 0.5 * smooth(YT - 7, YT, y) });
  // jantarová kapka pod špičkou osvětluje doskok
  put('gloss', new T.TorusGeometry(1.6, 0.7, low ? 6 : 9, low ? 14 : 22).rotateX(Math.PI / 2).translate(cx, Y1 + 0.35, cz), { color: BLACK, key, name });
  put('glow', new T.LatheGeometry([[0, -2.3], [0.9, -2], [1.6, -1.2], [1.85, -0.2], [1.5, 0.5], [0.9, 0.9]].map((q) => new T.Vector2(...q)), low ? 10 : 18).scale(0.8, 0.8, 0.8).translate(cx, Y1 - 0.2, cz), { color: 0xffb640, key, name: 'Kapka koruny' }); kit.lamp([cx, Y1 - 3.4, cz], { r: 34, power: 1.0, halo: 8 });

  // ---------- nohy ----------
  const cube = kit.inst('Patky koruny', brick(kit), 'candy', { far: 420 });
  for (const [d, r0, w, tw] of LEGS) {
    // dole štíhlejší (vedle nich se jezdí), od 8 m nad plošinou se rozšiřují a srůstají mezi sebou i se sloupem
    const a = W.thT + d, P = curve(kit, [at(a, r0, Y0 - 2.2), at(a, r0 + 0.2, Y0 + 5), at(a + tw * 0.15, mix(r0, 16.5, 0.15), Y0 + 11), at(a + tw * 0.45, mix(r0, 14, 0.62), Y0 + 17), at(a + tw * 0.8, 10.4, Y0 + 21.6), at(a + tw * 1.2, 5.5, Y0 + 26)], 30), rad = (t) => w * (1.1 - 0.1 * smooth(0, 0.2, t)) + Math.max(0, 6.4 - w) * smooth(0.31, 0.66, t);
    if (!P.every((p, i) => free(p, rad(i / 30) * 0.98))) console.warn("koruna: noha zasahuje do jízdního prostoru", d, P.findIndex((p, i) => !free(p, rad(i / 30) * 0.98)));
    put('vez', braid(kit, P, rad, { lobes: 4, per: low ? 4 : 6, pitch: 30, step: low ? 1.8 : 1.4, colors: [RED, 0x18111a], depth: 0.2, dark: 0.22, uvLen: 11 }), { key, name });
    if (r0 + w * 1.1 + 0.5 > kit.rimVeze(a)) console.warn('koruna: noha přesahuje plošinu', d, kit.rimVeze(a));
    const f = at(a, r0, Y0 + 0.28), N = low ? 14 : 26, Yp = Array.from({ length: N }, (_, k) => kit.povrchVeze(f[0] + Math.cos(k / N * Math.PI * 2) * w * 1.15, f[2] + Math.sin(k / N * Math.PI * 2) * w * 1.15));   // prstenec kopíruje povrch plošiny (u vozovky klesá)
    put('gloss', tube(Array.from({ length: N + 2 }, (_, k) => { let y = 0; for (let j = -2; j <= 2; j++) y += Yp[(k + j + N) % N] / 5; return [f[0] + Math.cos(k / N * Math.PI * 2) * w * 1.1, y + 0.26, f[2] + Math.sin(k / N * Math.PI * 2) * w * 1.1]; }), 0.5, { sides: low ? 5 : 8, color: BLACK, cap: false }), { key, name });
    for (let k = 0; k < 9; k++) { const b = k / 9 * 360 + 20, p = [f[0] + Math.cos(b * RAD) * (w * 1.1 + 0.95), Y0 + 0.35, f[2] + Math.sin(b * RAD) * (w * 1.1 + 0.95)]; if (free([p[0], Y0 + 0.6, p[2]], 1) && Y0 - kit.povrchVeze(p[0], p[2]) < 0.2 && Math.hypot(p[0] - cx, p[2] - cz) < kit.rimVeze(a + dth(Math.atan2(p[2] - cz, p[0] - cx) / RAD, a)) - 1.6) cube({ p, yaw: -b * RAD, s: [1.2, 0.95, 1.7], color: [PAL.yellow, BLACK, PAL.pink][k % 3] }); }
  }

  // ---------- ozdobná šroubovice: jedna souvislá krémová cesta z levého okraje plošiny dvakrát kolem sloupu až na vrchní plošinu ----------
  // d = stupně od osy jazyka. Nad plošinou jde vně noh, výš se přitáhne ke sloupu a na konci vyjede vedle vrchní desky do její úrovně.
  const D0 = RISE[0], D1 = 822, TH = 1.3, top = YT + 3.4, turns = (D1 - D0) / 360, n = Math.round(turns * (low ? 36 : 54));
  const yS = (d) => { const f = Math.min(1, Math.max(0, (d - D0) / (D1 - 26 - D0))); return mix(Y0 + 0.02, top + 0.03, f) + 5.6 * smooth(0, 0.13, f) * (1 - smooth(0.2, 0.9, f)) - 1.1 * smooth(0, 0.012, 0.012 - f); };
  const near = (d) => smooth(RISE[1] - 6, RISE[1] + 62, d), out = (d) => smooth(D1 - 150, D1 - 62, d), RI = (d) => mix(26.7, 22.6, near(d)) + 6 * out(d), RO = (d) => RI(d) + 7 - 2.6 * (1 - smooth(D0 + 110, D0 + 210, d)) - 2 * (1 - smooth(D0, D0 + 16, d)) - 6.8 * smooth(D1 - 24, D1, d);
  const q = (d, r, h) => at(W.thT + d, r, yS(d) + h), dOf = (u) => mix(D0, D1, u);
  put('road', sheet(n, 2, (u, v) => q(dOf(u), mix(RI(dOf(u)), RO(dOf(u)), v), 0)), { color: 0xfff0d2, key, uv: 11, name });
  put('sladke', sheet(n, 2, (u, v) => q(dOf(u), mix(RI(dOf(u)), RO(dOf(u)), v), -TH), { flip: true }), { color: (x, y, z, i) => Math.floor((Math.floor(i / 6) % n) / 3) % 2 ? 0xd8588e : 0xe8c4a8, key, uv: 5, name });
  for (let d = D0 + 3, st = low ? 12.4 : 6.7; d < D1 - 8; d += st) put('gloss', tube([[RI, 0.15], [RI, 3.5], [RO, -0.15]].map(([r, e], i) => q(d, i === 1 ? (RI(d) + RO(d)) / 2 : r(d) + e, -TH - (i === 1 ? 0.32 : 0.05))), 0.3, { sides: 5, color: BLACK, cap: false }), { key, name });   // žebra zespodu
  const m = Math.round(turns * 40), sub = low ? 1 : 2; for (const [r, ou] of [[RO, 1], [RI, 0]]) for (let k = 0; k < m; k++) put('candy', sheet(sub, 1, (u, v) => { const d = dOf((k + u) / m); return q(d, r(d), -TH * (1 - v)); }, { flip: !!ou }), { color: k % 2 ? BLACK : PAL.yellow, key, name });
  for (const [r, e, h, w] of [[RO, -0.25, 0.22, 0.36], [RI, 0.25, 0.22, 0.3], [RO, -0.5, -TH - 0.1, 0.42]]) { const p = []; for (let i = 0; i <= n; i++) { const d = dOf(i / n); p.push(q(d, r(d) + e, h)); } put('gloss', tube(p, w, { sides: low ? 5 : 7, color: BLACK }), { key, name }); }
  // sloupky z plošiny pod patou, výš konzoly ze sloupu nebo z noh; mezi nimi lucerny po vnějším okraji
  for (let d = D0 + 26, k = 0; d < D1 - 6; d += 12.5, k++) {
    const y = yS(d), a = W.thT + d;
    if (k % 2) { lantern(at(a, RO(d) - 0.55, y + 1.75), 1.6, { r: 16, power: 0.85 }); continue; }
    if (d < RISE[1]) { const p = at(a, 27.6, 0), y0 = kit.povrchVeze(p[0], p[2]); if (free([p[0], y0 + 1, p[2]], 0.8)) { put('vez', braid(kit, [[p[0], y0 - 0.4, p[2]], [p[0], (y0 + y) / 2, p[2]], [p[0], y - 0.8, p[2]]], 0.85, { lobes: 3, per: 3, pitch: 7, step: 1, colors: [RED, 0x18111a, 0x18111a], uvLen: 5 }), { key, name }); put('gloss', new T.TorusGeometry(0.95, 0.32, 5, low ? 8 : 12).rotateX(Math.PI / 2).translate(p[0], y0 + 0.15, p[2]), { color: BLACK, key, name }); } continue; }
    const yr = Math.min(YT - 3, Math.max(y - 5.6, Y1 + 6)), dip = Math.min(y - 3.2, yr + 1), r1 = mix(RI(d), RO(d), 0.72);
    put('vez', tube(curve(kit, [at(a, 15.5, yr), at(a, 18.4, mix(yr, dip, 0.45)), at(a, mix(18.4, r1, 0.42), dip), at(a, mix(18.4, r1, 0.75), y - 2), at(a, r1, y - 1)], low ? 6 : 10), (s, t) => mix(1.05, 0.5, t), { sides: low ? 5 : 7, color: 0x18111a, uvLen: 4 }), { key, name });
  }

  // ---------- vrchní plošina ----------
  const RT = 28.4, H = 3.4, sg = low ? 32 : 60, disc = (r, y, up, color, mat = 'candy', uv = 6) => put(mat, new T.CircleGeometry(r, sg).rotateX(up ? -Math.PI / 2 : Math.PI / 2).translate(cx, y, cz), { color, key, uv, name }), ring = (r, w, y, color) => put('gloss', new T.TorusGeometry(r, w, low ? 6 : 9, sg).rotateX(Math.PI / 2).translate(cx, y, cz), { color, key, name });
  disc(RT, top, true, PAL.cream, 'road', 11); disc(RT - 0.5, YT + 0.4, false, 0xe0a8b8);
  ring(RT - 0.1, 0.62, top - 0.1, BLACK); ring(RT - 0.5, 0.75, YT + 0.45, BLACK); ring(RC + 2.6, 1.5, YT + 0.1, BLACK); ring(RC + 6.2, 0.6, YT + 0.4, PAL.red);
  for (let k = 0; k < 6; k++) { const p = at(k * 60 + 25, RT - 4.6, YT - 2.6); put('gloss', tube([[p[0], YT + 0.6, p[2]], [p[0], YT - 0.4, p[2]], [p[0], YT - 1.2, p[2]]], 0.14, { sides: 5, color: BLACK }), { key, name }); lantern(p, 1.6, { r: 22, power: 0.9 }); }   // lucerny pod okrajem osvětlují spodek
  const M = low ? 36 : 40, wB = Math.PI * 2 * RT / M; for (let k = 0; k < M; k++) { const a = k / M * 360, p = at(a, RT - 0.35, YT + H / 2 + 0.15); cube({ p, yaw: -a * RAD, s: [1.7, H - 0.5, wB * 0.995], color: k % 2 ? 0x1a1218 : PAL.yellow }); }
  for (let k = 0; k < 8; k++) { const p = at(k * 45 + 10, RT - 2.4, top); cube({ p: [p[0], top + 0.5, p[2]], yaw: k, s: [2.2, 1.1, 2.2], color: k % 2 ? PAL.pink : PAL.yellow }); lantern([p[0], top + 3, p[2]], 2.2, { r: 20, power: 0.85 }); }
  // cukrové tyče s koulí mezi lucernami (k4) a dvě vlaječky (k1)
  for (let k = 0; k < 8; k++) { if (k % 4 === 1) continue; const p = at(k * 45 + 32, RT - 2.2, top); put('cista', braid(kit, [[p[0], top - 0.3, p[2]], [p[0], top + 3, p[2]], [p[0], top + 6.4, p[2]]], 0.62, { lobes: 6, per: 2, pitch: 4.4, step: low ? 1.1 : 0.8, depth: 0.12, dark: 0.85, colors: [0xe01226, 0xffffff, 0x120d13] }), { key, name }); put('cista', new T.SphereGeometry(1.05, low ? 8 : 12, low ? 6 : 8).translate(p[0], top + 7.1, p[2]), { color: k % 2 ? 0xe01226 : PAL.pink, key, name }); }
  for (const [d, w] of [[77, 0.4], [257, 0.9]]) { const p = at(d, RT - 2.6, top); put('gloss', tube([[p[0], top - 0.3, p[2]], [p[0], top + 7, p[2]], [p[0], top + 13.5, p[2]]], 0.3, { sides: 7, color: BLACK }), { key, name }); put('cista', new T.SphereGeometry(0.6, 10, 7).translate(p[0], top + 13.8, p[2]), { color: PAL.yellow, key, name });
    put('vlajka', sheet(12, 3, (u, v) => [p[0] + Math.cos(w) * u * 7, top + 13 - v * 3.8, p[2] + Math.sin(w) * u * 7]), { color: (x, y, z, i) => Math.floor(i / 72) === 1 ? PAL.white : 0xd31836, key: 'koruna-vlajky', name: 'Vlaječky' }); }
}
