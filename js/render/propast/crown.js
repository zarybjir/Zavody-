// Koruna věže: zkroucené tělo pokračuje nad doskokovou plošinou až do výšky 125 m. Stojí na pěti nohách ze stočených pendreků,
// dole se jeho prameny svíjejí do špičky s jantarovou kapkou, kolem běží ozdobná šroubovice na konzolách a nahoře je plošina
// s pruhovaným obvodem. Díky ní je věž dominantou celé propasti; auta přistávají pod ní. Nohy stojí mimo všechny cesty na temeni.
import { dth } from './shape.js';
import { LEGS, braid, brick, cageLantern, clearance, curve, twisted, wetLicorice } from './tower.js';

const mix = (a, b, t) => a + (b - a) * t, RAD = Math.PI / 180;

export function buildCrown(kit, sh) {
  const { T, put, tube, sheet, PAL, low } = kit, { W, smooth } = sh, [cx, cz] = W.TC, Y0 = W.YMESA, Y1 = Y0 + 17.4, YT = Y0 + 75, key = 'koruna', name = 'Koruna věže', BLACK = PAL.black, RED = 0xb80f1c;
  const at = (th, r, y) => [cx + r * Math.cos(th * RAD), y, cz + r * Math.sin(th * RAD)], free = clearance(sh), lantern = cageLantern(kit); wetLicorice(kit);

  // ---------- sloup: stejné prameny jako tělo věže, dole stočené do špičky ----------
  const RC = 18.6, HB = 15, R = (y) => Math.max(0.05, RC * Math.sqrt(1 - (1 - Math.min(1, (y - Y1) / HB)) ** 2)) + 2.2 * smooth(YT - 7, YT, y);
  // svinutí ke špičce: spodních pár metrů má vlastní hustší síť
  const spin = (th, y) => th + 70 * (1 - Math.min(1, (y - Y1) / HB)) ** 2, col = (th, r, y) => at(spin(th, y), r, y), o = { pitch: 98, nu: low ? 6 : 10, key, name };
  twisted(kit, col, R, { ...o, top: Y1 + HB, bot: Y1, nv: low ? 9 : 16 }); twisted(kit, col, R, { ...o, top: YT + 0.2, bot: Y1 + HB, nv: low ? 14 : 26, clona: (y) => 1 - 0.5 * smooth(YT - 7, YT, y) });
  // jantarová kapka pod špičkou osvětluje doskok
  put('gloss', new T.TorusGeometry(1.9, 0.75, low ? 6 : 9, low ? 14 : 22).rotateX(Math.PI / 2).translate(cx, Y1 + 0.35, cz), { color: BLACK, key, name });
  put('glow', new T.LatheGeometry([[0, -2.3], [0.9, -2], [1.6, -1.2], [1.85, -0.2], [1.5, 0.5], [0.9, 0.9]].map((q) => new T.Vector2(...q)), low ? 10 : 18).translate(cx, Y1 - 0.4, cz), { color: 0xffb640, key, name: 'Kapka koruny' }); kit.lamp([cx, Y1 - 3.4, cz], { r: 34, power: 1.0, halo: 8 });

  // ---------- nohy ----------
  const cube = kit.inst('Patky koruny', brick(kit), 'candy', { far: 420 });
  for (const [d, r0, w, tw] of LEGS) {
    const a = W.thT + d, P = curve(kit, [at(a, r0, Y0 - 1.6), at(a, r0 + 0.3, Y0 + 5), at(a + tw * 0.15, r0 + 0.1, Y0 + 11), at(a + tw * 0.4, mix(r0, 11, 0.3), Y0 + 17.5), at(a + tw * 0.75, 11.5, Y0 + 24), at(a + tw, 9, Y0 + 29)], 30), rad = (t) => w * (1.1 - 0.1 * smooth(0, 0.2, t) + 0.12 * smooth(0.45, 0.8, t));
    if (!P.every((p, i) => free(p, rad(i / 30) * 0.98))) console.warn('koruna: noha zasahuje do jízdního prostoru', d);
    put('vez', braid(kit, P, rad, { lobes: 4, per: low ? 4 : 6, pitch: 30, step: low ? 1.8 : 1.4, colors: [RED, 0x150f17], depth: 0.2, dark: 0.22, uvLen: 11 }), { key, name });
    if (r0 + w * 1.1 + 0.5 > kit.rimVeze(a)) console.warn('koruna: noha přesahuje plošinu', d, kit.rimVeze(a));
    const f = at(a, r0, Y0 + 0.28); put('gloss', new T.TorusGeometry(w * 1.1, 0.5, low ? 5 : 8, low ? 14 : 26).rotateX(Math.PI / 2).translate(...f), { color: BLACK, key, name });
    for (let k = 0; k < 9; k++) { const b = k / 9 * 360 + 20, p = [f[0] + Math.cos(b * RAD) * (w * 1.1 + 0.95), Y0 + 0.35, f[2] + Math.sin(b * RAD) * (w * 1.1 + 0.95)]; if (free([p[0], Y0 + 0.6, p[2]], 1) && Y0 - kit.povrchVeze(p[0], p[2]) < 0.2 && Math.hypot(p[0] - cx, p[2] - cz) < kit.rimVeze(a + dth(Math.atan2(p[2] - cz, p[0] - cx) / RAD, a)) - 1.6) cube({ p, yaw: -b * RAD, s: [1.2, 0.95, 1.7], color: [PAL.yellow, BLACK, PAL.pink][k % 3] }); }
  }

  // ---------- ozdobná šroubovice: vyroste ze sloupu, dvakrát ho oběhne a zase se do něj vnoří ----------
  const turns = 2.35, n = Math.round(turns * (low ? 32 : 48)), RI = 21.6, RO = 28.8, TH = 1.25, yS = (f) => mix(Y1 + HB + 1.5, YT - 9, f), th = (f) => W.thT + 75 + turns * 360 * f, pull = (f) => 12 * (1 - smooth(0, 0.055, f) * (1 - smooth(0.945, 1, f)));
  const q = (f, r, h) => at(th(f), r - pull(f), yS(f) + h);
  put('road', sheet(n, 2, (u, v) => q(u, mix(RI, RO, v), 0)), { color: PAL.cream, key, uv: 11, name });
  put('candy', sheet(n, 2, (u, v) => q(u, mix(RI, RO, v), -TH), { flip: true }), { color: 0xb4809a, key, uv: 5, name });
  const m = Math.round(turns * 34), sub = low ? 1 : 2; for (const [r, out] of [[RO, 1], [RI, 0]]) for (let k = 0; k < m; k++) put('candy', sheet(sub, 1, (u, v) => q((k + u) / m, r, -TH * (1 - v)), { flip: !!out }), { color: k % 2 ? BLACK : PAL.yellow, key, name });
  for (const r of [RO - 0.25, RI + 0.25]) { const p = []; for (let i = 0; i <= n; i++) p.push(q(i / n, r, 0.24)); put('gloss', tube(p, 0.36, { sides: low ? 5 : 7, color: BLACK }), { key, name }); }
  for (let k = 0; k < Math.round(turns * 14); k++) {   // konzoly a lucerny
    const f = (k + 0.7) / (turns * 14), a = th(f), y = yS(f); if (f < 0.05 || f > 0.95) continue;
    if (k % 2 === 0) put('vez', tube(curve(kit, [at(a, 16, y - 5.6), at(a, 19, y - 4.8), at(a, 22, y - 3), at(a, 24.6, y - 1.6), at(a, 26.4, y - 0.9)], low ? 6 : 10), (s, t) => mix(0.95, 0.5, t), { sides: low ? 5 : 7, color: 0x150f17, uvLen: 4 }), { key, name });
    if (k % 2) lantern(at(a, RO - 1.2, y + 1.5), 1.65, { r: 15, power: 0.8 });
  }

  // ---------- vrchní plošina ----------
  const RT = 28.4, H = 3.4, sg = low ? 32 : 60, top = YT + H, disc = (r, y, up, color, mat = 'candy', uv = 6) => put(mat, new T.CircleGeometry(r, sg).rotateX(up ? -Math.PI / 2 : Math.PI / 2).translate(cx, y, cz), { color, key, uv, name }), ring = (r, w, y, color) => put('gloss', new T.TorusGeometry(r, w, low ? 6 : 9, sg).rotateX(Math.PI / 2).translate(cx, y, cz), { color, key, name });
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
