// Výzdoba stěny propasti: lékořicoví šneci, sloupce z bonbonů allsorts, skalní římsy s lucernami, vzdálené cesty, okénka pekáren.
// planDeco rozmístí kusy (bez překryvů, mimo otvory, cesty a pruhy pro vodopády) a vyhloubí jim lůžka; buildDeco je postaví.
import { mulberry32 } from '../../core/util.js';
import { polar, dth, noise } from './shape.js';
import { MATNE, MOKRE } from './shaft.js';
const M = Math.PI / 180 * 170;

// svislé pruhy bez výzdoby pro vodopády (stupně th); ostatní moduly je najdou v sh.fallLanes
const LANES = [-96, -57, -34, 21, 47, 79, 126, 167];

export function planDeco(kit, sh, env) {
  const { W, openings, smooth } = sh, { rockR, maxR, nearRoad, beds } = env, rnd = mulberry32(2024), taken = [], plan = { snails: [], stacks: [], shelves: [], walls: [], paths: [], windows: [], lanterns: [] };
  sh.fallLanes = LANES;
  const far = (th) => { const d = dth(th, -165); return Math.abs(d) < 48 ? 1 : 1.4; };   // vzdálené stěny nesou větší kusy, aby byly z trati čitelné
  const free = (th, y, w, h, gap = 1.5, over = 13) => {   // w, h = poloviny v metrech
    for (const o of openings) if (Math.abs(dth(th, o.th)) * M < o.w / 2 + w + 3.4 && Math.abs(y - o.y) < o.h / 2 + h + 3.4) return false;
    for (const l of LANES) if (Math.abs(dth(th, l)) * M < w + 5.5) return false;
    for (const q of taken) if (Math.abs(dth(th, q.th)) * M < q.w + w + gap && Math.abs(y - q.y) < q.h + h + gap) return false;
    if (sh.long && Math.abs(dth(th, 152.7)) * M < 24 + w && y < 22) return false;                                   // sirupový vodopád
    if (Math.abs(dth(th, W.bridge.thWall)) * M < 17 + w && Math.abs(y - 12) < 26 + h) return false;                  // kotvení mostu
    for (let a = -w; a <= w + 0.1; a += Math.max(3, w / 2)) for (let b = -h; b <= h + 0.1; b += Math.max(3, h / 3)) if (nearRoad(th + a / M, y + b, 24, over)) return false;
    return true;
  };
  const take = (th, y, w, h) => taken.push({ th, y, w, h });
  const under = (th, y, s) => { for (const o of openings) if (Math.abs(dth(th, o.th)) * M < o.w / 2 + s * 0.8 + 3 && y - 2.3 * s < o.y + o.h / 2 + 3 && y > o.y) return false; for (const q of taken) if (Math.abs(dth(th, q.th)) * M < q.w + s * 0.55 && y - 2 * s < q.y + q.h && y > q.y) return false; return true; };   // místo pro patku římsy
  const back = (th, y, s) => { let m = 1e9; for (const a of [-0.8, 0, 0.8]) for (const b of [0.2, -0.8, -1.6, -2.3]) m = Math.min(m, maxR(th + a * s / M, y + b * s)); return m + 1.2 - 0.7 * s; };   // nejzazší střed římsy, aby netrčela do tunelu
  const mean = (th, y, w, h) => { let s = 0, n = 0, m = 1e9; for (let a = -1; a <= 1; a++) for (let b = -2; b <= 2; b++) { const q = th + a * w / M, z = y + b * h / 2; s += rockR(q, z); m = Math.min(m, maxR(q, z)); n++; } return [s / n, m]; };

  // vzdálené cesty: úzké krémové římsy; { th0, th1, y, dy } (dy = stoupání po délce)
  for (const [a, b, y, dy] of [[-22, 44, -34, 10], [52, 104, -62, -8], [178, 262, -40, 8], [-98, -30, -72, 12], [120, 200, -104, 10], [-6, 66, 104, -8], [-84, -28, 96, 7], [62, 108, 62, 6]]) {
    const n = Math.round((b - a) * M / 3.2), st = []; for (let i = 0; i <= n; i++) { const th = a + (b - a) * i / n, yy = y + dy * smooth(0, 1, i / n) + 1.6 * noise(th * 0.09, y, 2); st.push({ th, y: yy }); if (i % 3 === 0) { take(th, yy + 2.5, 5, 6); beds.push(st[i].bed = { th, y: yy + 3.4, w: 6, h: 4.2, r: 0, box: 1, path: 1, deep: 1 }); } }
    plan.paths.push({ st, y });
  }
  // předem daná místa pro hlavní záběry: [druh, th, y, velikost]
  const put = {
    snail(th, y, d) { const R = d / 2; if (!free(th, y, R, R, 1.5, 7.5)) return false; const [m, lim] = mean(th, y, R, R), r = Math.min(m, lim) + 0.2; beds.push({ th, y, w: R * 1.12, h: R * 1.12, r }); plan.snails.push({ th, y, d, r, spin: rnd() * 6.3 }); take(th, y, R, R); return true; },
    stack(th, y, n, w) { const H = n * 2.55 * w / 5, p = w * 1.05; if (!free(th, y + H / 2 - 2, p, H / 2 + 4, 0.8) || !under(th, y, w * 1.2)) return false; const [m, lim] = mean(th, y + H / 2, w * 0.5, H / 2), rc = Math.min(m - w * 0.12, lim - w * 0.5, back(th, y, w * 1.2)); beds.push({ th, y: y + H / 2 + 1, w: w * 0.62, h: H / 2 + 0.5, r: rc + w * 0.52, box: 1 }); plan.stacks.push({ th, y, n, w, r: rc, seed: Math.floor(rnd() * 1e6) }); plan.shelves.push({ th: th + (rnd() - 0.5) * 1.5 / M, y, r: rc + 0.4, s: w * (1.02 + 0.3 * rnd()), k: 0.8 + rnd() * 0.5, lamp: true, w }); take(th, y + H / 2 - 2, p, H / 2 + 4); take(th, y - w, w * 0.6, w * 1.1); return true; },
    shelf(th, y, s) { if (!free(th, y - 1, s, s * 0.8, 0.5) || !under(th, y, s)) return false; const r = Math.min(rockR(th, y - 1.5) - 0.12 * s, back(th, y, s)); plan.shelves.push({ th, y, r, s, k: 0.7 + rnd() * 0.6, lamp: true, w: 0 }); take(th, y - 1, s * 0.9, s * 0.8); take(th, y - s, s * 0.5, s); return true; },
    wall(th, y, s) { if (!free(th, y, s * 0.35, s * 0.75, 0)) return false; let lim = 1e9; for (const b of [-1, -0.5, 0, 0.5, 1]) lim = Math.min(lim, maxR(th, y + b * s)); plan.walls.push({ th, y, r: Math.min(rockR(th, y) + 0.05 * s, lim + 1 - 0.28 * s), s }); take(th, y, s * 0.3, s * 0.8); return true; },
    window(th, y, w) { if (!free(th, y, w * 0.75, w * 0.62)) return false; const [m, lim] = mean(th, y, w * 0.6, w * 0.5), r = Math.min(m, lim); beds.push({ th, y, w: w * 0.72, h: w * 0.6, r, box: 1 }); plan.windows.push({ th, y, w, r, seed: Math.floor(rnd() * 1e6) }); take(th, y, w * 0.75, w * 0.62); return true; },
  };
  for (const [k, ...a] of [
    ['snail', -131, 79, 15], ['snail', -147, 82, 21], ['snail', -165, 80, 16], ['snail', -183, 82, 20], ['snail', -204, 80, 17], ['stack', -156, 77, 8, 5.6], ['stack', -139, 77, 9, 5.4], ['stack', -174, 78, 8, 5.4], ['stack', -194, 78, 9, 5.6],
    ['snail', 6, 62, 29.3], ['snail', 30, 76, 24.4], ['snail', -14, 72, 23.2], ['snail', 36, 26, 26.8], ['snail', 12, -8, 26.8], ['stack', 0, 44, 10, 7.9], ['stack', 14, 48, 9, 7.7], ['stack', 27, 38, 9, 7.9], ['stack', -20, 40, 9, 7.7], ['stack', -26, 44, 8, 7.4], ['stack', 40, 48, 8, 7.7],
    ['snail', 92, 38, 29.3], ['snail', 110, 54, 29.3], ['snail', 134, 24, 29.3], ['snail', 137, 58, 26.8], ['stack', 141, 26, 8, 8.2], ['stack', 100, 36, 6, 8.2], ['snail', 66, 34, 28.1], ['stack', 73, 28, 9, 7.9], ['snail', -45, 56, 26.8], ['snail', -68, 86, 26.8], ['snail', -46, 20, 24.4], ['snail', -70, 22, 25.6], ['stack', -52, 30, 10, 7.9], ['stack', -62, 44, 8, 7.7], ['stack', -40, 38, 9, 7.7]]) put[k](...a);
  for (const [th, y, w] of [[-8, 49, 14.5], [10, 92, 14.5], [20, 95, 14.5], [36, 95, 13], [-40, 96, 14.5], [-66, 62, 14.5], [-78, 78, 13], [60, 74, 14.5], [90, 78, 13], [57, 14, 14.5], [30, 6, 14.5], [104, 84, 14.5]]) put.window(th, y, w);
  const Y = (a, b) => { const u = rnd() ** 0.62; return a + (b - a) * u; }, fill = (n, f) => { let c = 0; for (let t = 0; t < n * 60 && c < n; t++) if (f()) c++; return c; };
  fill(54 - plan.stacks.length, () => { const th = rnd() * 360; return put.stack(th, Y(-128, 100), 6 + Math.floor(rnd() * 6), (4.9 + rnd() * 1.3) * far(th)); });
  fill(42 - plan.snails.length, () => { const th = rnd() * 360; return put.snail(th, Y(-125, 118), (11 + rnd() * 10) * far(th)); });
  fill(17 - plan.windows.length, () => put.window(rnd() * 360, Y(-70, 105), 11 + rnd() * 4));
  fill(15, () => put.wall(rnd() * 360, Y(-90, 100), 16 + rnd() * 10));
  fill(24, () => put.shelf(rnd() * 360, Y(-70, 108), 7 + rnd() * 5));
  // cesty: poloměr podle hotové skály, jen mírně před stěnou
  for (const b of beds) if (b.path) b.r = Math.min(rockR(b.th, b.y), maxR(b.th, b.y)) + 1.5;
  for (const p of plan.paths) { const raw = p.st.map((q) => Math.min(rockR(q.th, q.y + 3), maxR(q.th, q.y + 3))); p.st.forEach((q, i) => { let s = 0, n = 0; for (let k = -6; k <= 6; k++) if (raw[i + k]) { s += raw[i + k]; n++; } const e = smooth(0, 6, i) * smooth(0, 6, p.st.length - 1 - i); q.b = s / n + 1; q.a = q.b - 1 - 6.6 * e; if (q.bed) q.bed.r = q.b + 0.3; }); }
  return plan;
}

export function buildDeco(kit, sh, env, plan) {
  const { T, put, inst, low, PAL } = kit, { sector, rockR } = env, m4 = new T.Matrix4(), UP = new T.Vector3(0, 1, 0), yawOf = (th) => { const p = polar(th, 1); return Math.atan2(-p[0], -p[2]); }, zone = (y) => y < -8 ? 'd' : 's';
  // místní soustava kusu: x po stěně, y nahoru, z do propasti
  const place = (g, th, r, y, { yaw = 0, s = 1, roll = 0 } = {}) => { const p = polar(th, r, y), q = new T.Quaternion().setFromEuler(new T.Euler(0, yawOf(th) + yaw, roll, 'YXZ')); return g.applyMatrix4(m4.compose(new T.Vector3(...p), q, Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s))); };
  const local = (th, r, y, x, dy, z) => { const p = polar(th, r, y), a = yawOf(th); return [p[0] + Math.cos(a) * x + Math.sin(a) * z, p[1] + dy, p[2] - Math.sin(a) * x + Math.cos(a) * z]; };

  // ---------- lékořicoví šneci: vystouplý spirálový závit na kupolovitém disku ----------
  const snail = (per, prof) => {
    const turns = 7, nu = turns * per, w = 1 / (turns + 0.6);
    const g = kit.sheet(nu, prof.length - 1, (u, v, i, j) => { const a = u * turns * Math.PI * 2, r0 = w * (0.55 + u * turns), f = Math.min(1, u * nu / 6, (1 - u) * nu / 5), r = Math.max(0, r0 + prof[j][0] * w * (0.4 + 0.6 * f)), h = 0.02 + 0.075 * prof[j][1] * (0.35 + 0.65 * f) + 0.05 * (1 - r0 * r0); return [Math.cos(a) * r, Math.sin(a) * r, h]; }, { flip: true, uv: (u, v) => [v * 0.9, u * turns * 3] });
    const rim = kit.sheet(low ? 20 : 34, 3, (u, v, i, j) => { const a = u * Math.PI * 2, q = [[0.93, 0.03], [1.0, 0.0], [1.015, -0.08], [1.0, -0.3]][j]; return [Math.cos(a) * q[0], Math.sin(a) * q[0], q[1]]; }, { uv: (u, v) => [v, u * 12] });
    const back = new T.CircleGeometry(0.99, 20).translate(0, 0, 0.015), hub = new T.SphereGeometry(w * 0.62, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(0, 0, 0.03);
    return kit.mergeGeo([g, rim, back, hub]);
  };
  kit.mats.snek = kit.abyssal(new T.MeshPhongMaterial({ vertexColors: true, specular: 0 }), { key: 'snek', frag: MOKRE }); kit.mats.snek.name = 'propast/snek';
  const snails = inst('Lékořicoví šneci', snail(low ? 20 : 32, [[-0.5, 0], [-0.3, 0.72], [0, 1], [0.3, 0.72], [0.5, 0]]), 'snek', { far: 430 }), snailsFar = inst('Lékořicoví šneci v dálce', snail(26, [[-0.5, 0], [-0.2, 0.92], [0.2, 0.92], [0.5, 0]]), 'snek', { far: 430 });
  for (const s of plan.snails) { const R = s.d / 2, z = R > 8 ? 1.3 : 0.8; ((Math.abs(dth(s.th, -165)) < 48 && s.y > 30) || (Math.abs(dth(s.th, 112)) < 32 && s.y > -10) ? snails : snailsFar)({ p: polar(s.th, s.r - z, s.y), q: new T.Quaternion().setFromEuler(new T.Euler(0, yawOf(s.th), 0)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), s.spin)), s: R, color: 0x0d070c, key: 's' + Math.floor(sector(s.th) / 3) }); }

  // ---------- sloupce allsorts ----------
  const block = chamfer(T, 0.5, 0.5, 0.5, 0.11), ring = new T.TorusGeometry(0.31, 0.19, low ? 6 : 8, low ? 12 : 18), LIGHT = [PAL.pink, PAL.yellow, PAL.white, PAL.orange, PAL.pink, PAL.yellow, PAL.white];
  for (const c of plan.stacks) {
    const rn = mulberry32(c.seed), key = 'bon' + Math.floor(sector(c.th) / 2) + zone(c.y + 12); let y = c.y - 0.3, dark = rn() < 0.5, x = 0, last = 0; const h0 = 2.55 * c.w / 5;
    for (let k = 0; k < c.n; k++) {
      const h = h0 * (0.82 + rn() * 0.42), w = c.w * (0.9 + rn() * 0.2), yaw = (rn() - 0.5) * 0.36; x = x * 0.6 + (rn() - 0.5) * 0.5; let col = PAL.black2; if (!dark) { do col = LIGHT[Math.floor(rn() * LIGHT.length)]; while (col === last); last = col; }
      if (!dark && k > 1 && k < c.n - 2 && rn() < 0.12) { put('candy', place(ring.clone().scale(c.w * 0.98, c.w * 0.98, c.w * 0.85), ...at(c, x, y + c.w * 0.49)), { color: PAL.pink, key, uv: 3, name: 'Sloupce allsorts' }); y += c.w * 0.98 - 0.08; }
      else { put('candy', place(block.clone(), ...at(c, x, y + h / 2), { yaw, s: [w, h, w * 0.92], roll: (rn() - 0.5) * 0.03 }), { color: col === PAL.black2 ? 0x2a2028 : col, key, uv: 3, name: 'Sloupce allsorts' }); y += h - 0.05; }
      dark = rn() < 0.86 ? !dark : dark;
    }
  }
  function at(c, x, y) { return [c.th + x / M, c.r, y]; }

  // ---------- skalní římsy a pilíře z modelů ----------
  const rock = {}; for (const [n, cells] of [['propast-rimsa', low ? 7 : 8.6], ['propast-stena', low ? 12 : 16]]) { const g = kit.model(n, kit.models, { color: 0xe8d4e0 }); if (g) { kit.mats[n] = kit.abyssal(new T.MeshPhongMaterial({ color: new T.Color(1.15, 1.32, 1.35), vertexColors: true, map: kit.mats[n].map, shininess: 20, specular: 0x0c0a10 }), { key: 'skalka', frag: MATNE }); kit.mats[n].name = 'propast/' + n; } rock[n] = g ? { g: thin(T, g, cells), mat: n } : { g: fallback(T, n), mat: 'skala' }; }
  const LAMPS = [0xffb640, 0xffa62e, 0xffc054];
  plan.shelves.forEach((s, i) => {
    const R = rock['propast-rimsa'], rn = mulberry32(700 + i), H = s.s * s.k, turn = (rn() - 0.5) * 0.5; put(R.mat, place(R.g.clone(), s.th, s.r + s.s * 0.02, s.y - 0.6 * H, { yaw: turn, s: [s.s * (0.92 + rn() * 0.2), H, s.s * 1.12] }), { key: 'skaly' + Math.floor(sector(s.th) / 2) + zone(s.y), name: 'Skalní římsy' });
    // patka: skála pod římsou se zužuje zpět do stěny
    const foot = kit.tube([[-0.95, 0.05, 1], [-1.35, 0.1, 0.8], [-1.8, 0.3, 0.5], [-2.3, 0.5, 0.14]].map(([h, o]) => polar(s.th, s.r + s.s * o, s.y + h * H)), (q, t) => s.s * (0.78 - 0.66 * t) * (0.95 + 0.1 * rn()), { sides: 7, color: 0xffffff, cap: false }); put('skala', env.facet(foot, 0.85, true), { key: 'stena-c' + Math.floor(sector(s.th) / 2), name: 'Skalní římsy' });
    const side = rn() < 0.5 ? -1 : 1, ls = (1.6 + rn() * 0.9) * (s.s > 6.6 ? 1.45 : 1), x = s.w ? side * (s.w * 0.5 + 0.9 + ls * 0.3) : side * s.s * 0.25 * rn(), z = s.w ? s.s * 0.36 : s.s * 0.28;
    if (s.lamp && !(s.w && rn() < 0.22)) (Math.abs(dth(s.th, -165)) < 50 && s.y > 60 ? kit : env).lantern(local(s.th, s.r, s.y, x, 0.76 * ls - 0.1, z), ls, { r: 24 + ls * 4, power: 1.7, color: LAMPS[i % 3], halo: 2.7 * ls, yaw: rn() * 3 });
    // drobné sladkosti u paty
    if (!s.w) for (let k = 0; k < 2; k++) { const w = 1.3 + rn() * 1.4, xx = -side * (0.15 + 0.3 * k) * s.s, col = LIGHT[Math.floor(rn() * 7)]; for (let m = 0; m < 2 + k; m++) put('candy', place(block.clone(), ...at({ th: s.th, r: s.r - s.s * 0.1 }, xx, s.y + (m + 0.5) * w * 0.55 - 0.15), { yaw: rn(), s: [w, w * 0.56, w] }), { color: m % 2 ? 0x2a2028 : col, key: 'bon' + Math.floor(sector(s.th) / 2) + zone(s.y), uv: 3, name: 'Sloupce allsorts' }); }
  });
  plan.walls.forEach((s, i) => { const R = rock['propast-stena'], rn = mulberry32(300 + i); put(R.mat, place(R.g.clone(), s.th, s.r, s.y, { yaw: (rn() - 0.5) * 0.5, s: [s.s * (1.1 + rn() * 0.5), s.s, s.s * 0.8] }), { key: 'skaly' + Math.floor(sector(s.th) / 2) + zone(s.y), name: 'Skalní pilíře', color: 0xffffff }); });

  // ---------- vzdálené cesty s lucerničkami a autíčky ----------
  const bead = inst('Lucerničky', new T.OctahedronGeometry(0.42, 0).scale(0.8, 1.25, 0.8), 'glow', { far: 460 }), car = inst('Autíčka v dálce', toy(T, kit), 'candy', { far: 330 }), CARS = [0xff5fa0, 0xffc93a, 0x4fb8ff, 0x7ee08a, 0xff7a3a];
  plan.paths.forEach((p, m) => {
    for (let i = 0; i < p.st.length - 1; i += 18) {
      const l = p.st.slice(i, Math.min(p.st.length, i + 19)), key = 'cesta' + Math.floor(sector(l[0].th) / 2); if (l.length < 3) continue;
      const g = kit.sheet(l.length - 1, 3, (u, v, k, j) => { const q = l[k], e = [[q.a, -0.9], [q.a, 0], [q.b - 1.6, 0], [q.b + 3, 0.5]][j]; return polar(q.th, e[0], q.y + e[1]); }, { flip: true, uv: (u, v, q) => [(q[0] + q[1]) / 17, q[2] / 17] }); if (g.attributes.normal.getY(l.length * 2) < 0) { const x = g.index.array; for (let k = 0; k < x.length; k += 3) { const t = x[k]; x[k] = x[k + 1]; x[k + 1] = t; } } const f = g.toNonIndexed(); f.computeVertexNormals(); put('road', f, { color: PAL.cream, key, name: 'Vzdálené cesty' });
      put('gloss', kit.tube(l.map((q) => polar(q.th, q.a + 0.1, q.y + 0.12)), 0.32, { sides: 5, color: 0x1c1115, cap: false }), { key, name: 'Vzdálené cesty' });
    }
    for (let i = 0; i < p.st.length - 1; i += 40) env.consoleOf(p.st.slice(i, Math.min(p.st.length, i + 41)).map((q) => ({ th: q.th, y: q.y - 0.7, a: q.a + 0.15, b: q.b + 5, h: 13 })), { key: 'stena-c' + Math.floor(sector(p.st[i].th) / 2), seed: 30 + m, ends: false, rows: 4 });
    p.st.forEach((q, i) => { if (i % 4 === 2 && q.b - q.a > 5) { const c = polar(q.th, q.a + 0.8, q.y + 1.5); bead({ key: 'q' + Math.floor(sector(q.th) / 3), p: c, s: 1.5, color: 0xffc255 }); kit.halo(c, 3.4, PAL.amber, 0.7); } if (i % 16 === 2) kit.lamp(polar(q.th, q.a + 1.5, q.y + 3), { r: 17, power: 1.0, halo: 0 }); if ((i * 7 + m * 11) % 23 === 4 && q.b - q.a > 6) car({ key: 'q' + Math.floor(sector(q.th) / 3), p: polar(q.th, q.a + 3, q.y + 0.05), yaw: yawOf(q.th) + Math.PI / 2, s: 1.25, color: CARS[(i + m) % 5] }); });
  });

  // ---------- okénka pekáren ----------
  for (const w of plan.windows) bakery(w);
  function bakery(o) {
    const S = o.w / 8, rn = mulberry32(o.seed), key = 'okna' + Math.floor(sector(o.th) / 2), W2 = 2.55, H0 = 1.2, N = low ? 8 : 14, add = (mat, g, color, uv) => put(mat, place(g, o.th, o.r - 0.35, o.y - 2.2 * S, { s: S }), { color, key, uv, name: 'Okénka pekáren' });
    // svítící výplň: uprostřed světle žlutá, k okrajům jantarová
    const pos = [], col = [], c0 = new T.Color(0xfff2b0), c1 = new T.Color(0xff9a2c), arch = []; for (let k = 0; k <= N; k++) { const a = Math.PI * k / N; arch.push([Math.cos(a) * W2, H0 + Math.sin(a) * W2]); } arch.unshift([W2, -0.9]); arch.push([-W2, -0.9]);
    for (let k = 0; k < arch.length; k++) { const a = arch[k], b = arch[(k + 1) % arch.length]; pos.push(0, 0.9, 0.05, a[0], a[1], 0.05, b[0], b[1], 0.05); for (const c of [c0, c1, c1]) col.push(c.r, c.g, c.b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); add('glow', g, undefined, 3);
    // kamenný oblouk z klenáků, parapet, příčky
    const stones = 9; for (let k = 0; k < stones; k++) { const a = Math.PI * (k + 0.5) / stones, R = W2 + 0.45, j = 0.94 + rn() * 0.14; add('skala', facet(chamfer(T, 0.52 * j, 0.62, 0.8, 0.12).rotateZ(a - Math.PI / 2).translate(Math.cos(a) * R, H0 + Math.sin(a) * R, 0.45 + rn() * 0.15)), k % 2 ? 0xffd8c4 : 0xffeadc, 9); }
    for (const e of [-1, 1]) for (let k = 0; k < 2; k++) add('skala', facet(chamfer(T, 0.6, 0.52, 0.8, 0.12).translate(e * (W2 + 0.5), H0 - 0.55 - k * 1.05, 0.45 + rn() * 0.12)), k ? 0xffd8c4 : 0xffeadc, 9);
    add('skala', facet(chamfer(T, W2 + 1.35, 0.32, 1.25, 0.12).translate(0, -1.2, 0.75)), 0xf4dcd6, 9);
    for (const x of [-0.9, 0.9]) add('candy', new T.BoxGeometry(0.16, 4.4, 0.16).translate(x, 1.35, 0.32), 0x5a2a1c); add('candy', new T.BoxGeometry(W2 * 2, 0.17, 0.16).translate(0, 1.55, 0.32), 0x5a2a1c);
    // dobroty na parapetu: tmavší siluety proti světlu
    const bake = (x, r, kind) => { const c = [0xd8742c, 0xc4552e, 0xff8fb4, 0xf0b060][Math.floor(rn() * 4)]; add('glow', new T.CylinderGeometry(r, r * 0.72, r * 0.9, 7).translate(x, -0.88 + r * 0.45, 0.75), 0x8a3a18); add('glow', kind ? new T.SphereGeometry(r * 0.98, 7, 4, 0, 6.3, 0, 1.57).translate(x, -0.88 + r * 0.85, 0.75) : new T.CylinderGeometry(r * 0.75, r * 0.9, r * 0.8, 7).translate(x, -0.88 + r * 1.2, 0.75), c); add('glow', new T.OctahedronGeometry(r * 0.24).translate(x, -0.85 + r * 1.95, 0.75), 0xd8203c); };
    bake(-1.6, 0.5, 1); bake(-0.35, 0.68, 0); bake(1.05, 0.52, 1); bake(1.95, 0.36, 1);
    kit.lamp(local(o.th, o.r, o.y, 0, 0, 3.6 * S), { r: 17 * S + 4, power: 1.25, halo: 0 }); kit.halo(local(o.th, o.r, o.y, 0, 0, 1.5), 6.5 * S, 0xff9a38, 0.4);
  }
  function facet(g) { g = g.index ? g.toNonIndexed() : g; return g; }
}

// kvádr se zkosenými hranami a hladkými normálami (působí zaobleně), poloviny rozměrů a, b, c
export function chamfer(T, a, b, c, e) {
  const P = [], N = [], v = (x, y, z, ax) => { const q = [Math.sign(x) * a, Math.sign(y) * b, Math.sign(z) * c]; for (let k = 0; k < 3; k++) if (k !== ax) q[k] -= Math.sign(q[k]) * e; const n = [0, 0, 0]; n[ax] = Math.sign([x, y, z][ax]); return [q, n]; };
  const tri = (...t) => { const [p, q, r] = t.map((w) => w[0]), u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], out = n[0] * (p[0] + q[0] + r[0]) + n[1] * (p[1] + q[1] + r[1]) + n[2] * (p[2] + q[2] + r[2]) > 0; for (const k of out ? [0, 1, 2] : [0, 2, 1]) { P.push(...t[k][0]); N.push(...t[k][1]); } };
  const quad = (p, q, r, s) => { tri(p, q, r); tri(p, r, s); }, S = [-1, 1];
  for (const s of S) { quad(v(s, -1, -1, 0), v(s, 1, -1, 0), v(s, 1, 1, 0), v(s, -1, 1, 0)); quad(v(-1, s, -1, 1), v(1, s, -1, 1), v(1, s, 1, 1), v(-1, s, 1, 1)); quad(v(-1, -1, s, 2), v(1, -1, s, 2), v(1, 1, s, 2), v(-1, 1, s, 2)); }
  for (const s of S) for (const t of S) { quad(v(s, t, -1, 0), v(s, t, 1, 0), v(s, t, 1, 1), v(s, t, -1, 1)); quad(v(s, -1, t, 0), v(s, 1, t, 0), v(s, 1, t, 2), v(s, -1, t, 2)); quad(v(-1, s, t, 1), v(1, s, t, 1), v(1, s, t, 2), v(-1, s, t, 2)); for (const w of S) tri(v(s, t, w, 0), v(s, t, w, 1), v(s, t, w, 2)); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g;
}
// zjednodušení modelu slučováním vrcholů v mřížce (cells dílků na nejdelší stranu); UV rohů zůstávají
function thin(T, geo, cells) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; g.computeBoundingBox(); const b = g.boundingBox, h = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) / cells, map = new Map(), id = [];
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((x) => Math.round(x / h)).join(); let q = map.get(k); if (!q) map.set(k, q = [0, 0, 0, 0]); q[0] += p.getX(i); q[1] += p.getY(i); q[2] += p.getZ(i); q[3]++; id.push(q); }
  const P = [], N = [], U = []; for (let i = 0; i < p.count; i += 3) { if (id[i] === id[i + 1] || id[i] === id[i + 2] || id[i + 1] === id[i + 2]) continue; for (let j = i; j < i + 3; j++) { const q = id[j]; P.push(q[0] / q[3], q[1] / q[3], q[2] / q[3]); N.push(n.getX(j), n.getY(j), n.getZ(j)); U.push(u.getX(j), u.getY(j)); } }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return o;
}
// náhrada za chybějící model: hrubě otesaný válec
function fallback(T, n) { const g = (n.endsWith('rimsa') ? new T.CylinderGeometry(0.95, 0.6, 1.28, 9, 3).scale(1, 1, 0.62) : new T.CylinderGeometry(0.24, 0.3, 1.9, 7, 4)).toNonIndexed(); g.computeVertexNormals(); return g; }
function toy(T, kit) { const g = [new T.BoxGeometry(2, 0.8, 2.8).translate(0, 0.8, 0), new T.SphereGeometry(0.7, 7, 5).translate(0, 1.8, -0.1)]; for (const x of [-1, 1]) for (const z of [-0.95, 0.95]) g.push(new T.CylinderGeometry(0.5, 0.5, 0.4, 7).rotateZ(Math.PI / 2).translate(x, 0.5, z)); return kit.mergeGeo(g); }
