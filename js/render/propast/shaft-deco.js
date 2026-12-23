// Výzdoba stěny propasti: lékořicoví šneci, sloupce z bonbonů allsorts, skalní terasy a římsy s lucernami, vzdálené cesty, okénka pekáren.
// planDeco rozmístí kusy (bez překryvů, mimo otvory, cesty a pruhy pro vodopády) a vyhloubí jim lůžka; buildDeco je postaví.
import { mulberry32 } from '../../core/util.js';
import { polar, dth, noise } from './shape.js';
import { SNEK, DALKA, clearAir } from './shaft.js';
import { FALLS } from './water.js';
import { arcUv } from './water-rocks.js';
const M = Math.PI / 180 * 170;

export function planDeco(kit, sh, env) {
  const { W, openings, smooth } = sh, { rockR, maxR, nearRoad, beds, hash } = env, rnd = mulberry32(2024), taken = [], plan = { snails: [], stacks: [], shelves: [], terraces: [], isles: [], stones: [], paths: [], windows: [], groups: [], lanterns: [] };
  sh.fallLanes = FALLS.map((f) => f.th);
  let why = '', group = 0;   // proč se kus nevešel (jen pro ladění), pořadí skupiny
  const free = (th, y, w, h, gap = 1.5, over = 13, tower = false) => {   // w, h = poloviny v metrech; tower = sloupec (vystupuje ze stěny)
    const no = (...a) => { why = a.join(' '); return false; };
    for (const o of openings) if (Math.abs(dth(th, o.th)) * M < o.w / 2 + w + 2.6 && Math.abs(y - o.y) < o.h / 2 + h + 2.6) return no('otvor', o.id, o.th.toFixed(0));
    if (tower) for (const o of openings) if (o.id === 'okno' && Math.abs(dth(th, o.th)) * M < o.w / 2 + w + 6 && y < o.y && y + h > o.y - o.h / 2 - 12) return no('výhled z okna', o.th.toFixed(0));   // vršek kusu by čouhal do výhledu z tunelu
    for (const f of FALLS) if (y - h < f.top + 5 && Math.abs(dth(th, f.th)) * M < w + f.w * (0.56 + 0.2 * Math.max(0, f.top - y) / 300) + 1.5) return no('vodopád', f.th);   // vodopád se dolů rozšiřuje
    for (const f of FALLS) for (const s of f.step || []) if (Math.abs(y - s) < h + 4 && Math.abs(dth(th, f.th)) * M < w + f.w * 0.64 + 2) return no('tůňka', f.th, s);
    if (tower) for (const f of FALLS) for (const s of f.step || []) if (y - h < s + 1 && y + h > s - 32 && Math.abs(dth(th, f.th)) * M < w + (f.w * 0.9 + 3) * 1.15 + 1) return no('kámen lavice', f.th, s);   // skála pod přepadem se do kusu nezaboří
    for (const q of taken) if (q.g !== group && Math.abs(dth(th, q.th)) * M < q.w + w + gap && Math.abs(y - q.y) < q.h + h + gap) return no('kus', q.th.toFixed(0), q.y.toFixed(0));
    if (sh.long && Math.abs(dth(th, 152.7)) * M < 24 + w && y < 22) return no('sirup');                                   // sirupový vodopád
    if (sh.long && Math.abs(dth(th, 156)) * M < 62 + w && y - h < 24 && y + h > -8) return no('řeka');     // za stěnou vede soutěska řeky a před ní je z ní výhled (k6)
    if (Math.abs(dth(th, W.bridge.thWall)) * M < 18 + w && y - h < 31 && y + h > -14) return no('most');                  // kotvení mostu
    for (let a = -w; a <= w + 0.1; a += Math.max(3, w / 2)) for (let b = -h; b <= h + 0.1; b += Math.max(3, h / 3)) if (nearRoad(th + a / M, y + b, 9, over)) return no('silnice', y + b);
    return true;
  };
  const take = (th, y, w, h) => taken.push({ th, y, w, h, g: group });
  const mean = (th, y, w, h) => { let s = 0, n = 0, m = 1e9; for (let a = -1; a <= 1; a++) for (let b = -2; b <= 2; b++) { const q = th + a * w / M, z = y + b * h / 2; s += rockR(q, z); m = Math.min(m, maxR(q, z)); n++; } return [s / n, m]; };

  for (const [, th, y] of env.braces) { take(th, y + 3, 6, 9); take(th, y + 16, 3, 8); }
  take(-122, 58, 24 * M, 9);   // výhled z ostrohu a u ústí zůstane bez sloupců

  // výběžek vlevo od ústí (k1): na čele natočeném k výjezdu dva šneci nad sebou, vedle nich před čelem sloupec a nad ním třetí šnek; sloupec i lucerna na skalkách
  { const { at, a, b } = env.spur, A = polar(...a), B = polar(...b), yaw = Math.atan2(A[2] - B[2], B[0] - A[0]), P = polar(...at(0.5)), L = polar(-111, 172), s = Math.sin(yaw) * (L[0] - P[0]) + Math.cos(yaw) * (L[2] - P[2]) > 0 ? 0 : Math.PI;
    for (const [f, y, d] of [[0.3, 76, 15.5], [0.8, 88.5, 12.5], [0.36, 61.5, 9.5]]) { const [th, r] = at(f); plan.snails.push({ th, y, d, r, spin: rnd() * 6.3, face: yaw + s, near: 1 }); }
    const G = polar(...at(0.8)), x = G[0] + Math.sin(yaw + s) * 3.4, z = G[2] + Math.cos(yaw + s) * 3.4, c = { th: Math.atan2(z, x) * 180 / Math.PI, y: 58, r: Math.hypot(x, z) }; plan.stacks.push({ ...c, n: 11, w: 4.4, seed: 8, near: 1 }); plan.shelves.push({ ...c, R: 4, H: 13, lamp: 2.9 }, { th: -103.9, y: 65, r: 168.2, R: 1.7, H: 7, lamp: 0 });
    take(-96, 70, 28, 22); }

  // vzdálené cesty: krémové římsy, oba konce mizí v jeskyňce; { th0, th1, y, dy } (dy = stoupání po délce)
  for (const [a, b, y, dy] of [[-15, 38, -58, 9], [53, 103, -66, -8], [178, 236, -62, 8], [-88, -31, -80, 12], [128, 200, -108, 10], [-50, 53, 101, 0], [70, 104, 85, -5]]) {
    const n = Math.round((b - a) * M / 3.2), st = []; for (let i = 0; i <= n; i++) { const th = a + (b - a) * i / n, yy = y + dy * smooth(0, 1, i / n) + (b - a > 90 ? 4 : 1.6) * noise(th * 0.09, y, 2); st.push({ th, y: yy }); if (i % 3 === 0) { take(th, yy + 2.5, 5, 6); beds.push(st[i].bed = { th, y: yy + 3.4, w: 6, h: 4.2, r: 0, box: 1, path: 1, deep: 1 }); } }
    for (const e of [0, n]) take(st[e].th, st[e].y + 2, 11, 9); plan.paths.push({ st, y });
  }
  const ladeni = (...a) => { if (globalThis.PROPAST_LADENI) console.log('nevešlo se', ...a, '–', why); }, put = {
    snail(th, y, d, gap = 1) { const R = d / 2; if (!free(th, y, R, R, gap, 7.5)) return false; const [m, lim] = mean(th, y, R, R), r = Math.min(m, lim) + 0.2; beds.push({ th, y, w: R * 1.12, h: R * 1.12, r }); plan.snails.push({ th, y, d, r, spin: rnd() * 6.3 }); take(th, y, R, R); return true; },
    window(th, y, w) { if (!free(th, y, w * 0.62, w * 0.6, 0.3)) return false; const [m, lim] = mean(th, y, w * 0.6, w * 0.5), r = Math.min(m, lim); beds.push({ th, y, w: w * 0.72, h: w * 0.6, r, box: 1 }); plan.windows.push({ th, y, w, r, seed: Math.floor(rnd() * 1e6) }); take(th, y, w * 0.62, w * 0.6); return true; },
    group(th, y, n, k) { const w = n * 2.55 * k + 1, h = 3.4 * k; if (!free(th, y, w, h, 1, 7.5)) return false; const [m, lim] = mean(th, y, w, h), r = Math.min(m, lim); beds.push({ th, y, w: w + 0.6, h: h + 0.8, r, box: 1 }); plan.groups.push({ th, y, n, k, r, seed: 400 + plan.groups.length }); take(th, y, w, h); return true; },
  };
  // Horní římsa: police mezi silnicí a skálou nese u trati lucerny na skalkách, vysoké sloupce a nad nimi velké šneky
  { const L = sh.rim, step = L.length > 1 ? Math.hypot(...[0, 2].map((k) => polar(L[1].th, L[1].b)[k] - polar(L[0].th, L[0].b)[k])) : 2, at = (m) => L[Math.round(m / step)]; plan.rim = [];
    for (let m = 7, k = 0; at(m + 6); m += [6.5, 7.5, 6, 8][k % 4], k++) { const q = at(m), kind = 'lsln'[k % 4], y = q.yb + 0.25; if (kind === 'l') plan.rim.push({ kind, th: q.tb, r: q.b + 2.7, y, h: 1.3 + rnd() * 1.1, s: 1.5 + rnd() * 0.35 }); else if (kind === 's') plan.stacks.push({ th: q.tb, y, n: 8 + Math.floor(rnd() * 7), w: 3.9 + rnd() * 0.9, r: q.b + 3.9, seed: Math.floor(rnd() * 1e6), near: 1 }); else { const d = [15, 12.5, 14][(k >> 2) % 3], Y = q.yb + 3 + d / 2 + 1.6 * ((k >> 2) % 2); rnd(); plan.snails.push({ th: q.tb, y: Y, d, r: 173.8, spin: rnd() * 6.3, near: 1 }); beds.push({ th: q.tb, y: Y, w: d * 0.56, h: d * 0.56, r: 173.8 }); } }   // šnek vždy uprostřed mezi dvěma sloupci: do kostek nesahá
    // vedle nástupu na můstek: vysoký sloupec na polici a nad ním velký šnek na skále
    const e = L.findLast((q) => q.b > 166 && dth(q.tb, 147) > 0); if (e) { plan.rim = plan.rim.filter((q) => Math.abs(dth(q.th, e.tb)) > 2.2); plan.stacks = plan.stacks.filter((q) => q.near !== 1 || Math.abs(dth(q.th, e.tb)) > 2.6 || q.y < 60); plan.snails = plan.snails.filter((q) => Math.abs(dth(q.th, e.tb)) * M > q.d / 2 + 3.4); plan.stacks.push({ th: e.tb, y: e.yb + 0.25, n: 11, w: 4.7, r: e.b + 4, seed: 41, near: 1 }); for (const [th, y, d] of [[140.6, 77, 18], [133.8, 73.5, 12.5]]) { plan.snails.push({ th, y, d, r: 173.6, spin: rnd() * 6.3, near: 1 }); beds.push({ th, y, w: d * 0.56, h: d * 0.56, r: 173.6 }); } }
    take(180, 74, 97, 13); take(144, 80, 24, 20); }   // nic jiného tu nad silnicí nevisí
  // plošina vedle Spodní římsy (kde nad ní ještě nevede Horní): balvany, sloupec, lucerny na skalkách a šnek na stěně, ať tu není holá plocha
  { const at = (th, o, f) => { const q = env.low0.reduce((a, b) => Math.abs(dth(b.tb, th)) < Math.abs(dth(a.tb, th)) ? b : a); if (Math.abs(dth(q.tb, th)) < 1 && rockR(th, q.y + 2) - q.b > o + 2) f({ th, r: q.b + o, y: q.y + 0.5 }); }, st = (th, o, R, h) => at(th, o, (p) => plan.stones.push({ ...p, R, h, seed: plan.stones.length }));
    at(-140.6, 10, (p) => plan.stacks.push({ ...p, n: 9, w: 4.4, seed: 63, near: 1, free: 1 })); at(-146.6, 13.5, (p) => plan.stacks.push({ ...p, n: 5, w: 3.8, seed: 21, near: 1, free: 1 }));
    for (const [kind, th, o, h, s] of [['l', -137.2, 4.6, 1.5, 1.7], ['l', -143.9, 5.2, 1.7, 1.6], ['b', -142.4, 15, 0.7, 1], ['l', -148.9, 8.5, 1.3, 1.5], ['l', -153.4, 6.2, 1.5, 1.6], ['b', -157.2, 6.4, 0.7, 1]]) at(th, o, (p) => plan.rim.push({ kind, ...p, h, s }));
    for (const q of [[-133.8, 5.6, 1.7, 1.7], [-134.9, 7.4, 2.7, 2.9], [-134.4, 3.9, 0.9, 0.8], [-136.4, 4.2, 1.2, 1], [-136, 11.5, 3.1, 3.4], [-138.6, 6.4, 1.3, 1], [-139.4, 16, 2.8, 2.6], [-142.2, 8.2, 1.7, 1.3], [-145.2, 8.8, 2.3, 1.7], [-145.9, 6.2, 1, 0.8], [-148, 5.4, 1.5, 1.2], [-149.6, 14, 2.9, 2.4], [-144.2, 19, 3.2, 3], [-151.3, 6.6, 2.2, 1.9], [-152.4, 4.2, 1.1, 0.9], [-154.2, 9, 2.8, 2.4], [-155.9, 5.2, 1.6, 1.3], [-158.6, 7.4, 2.4, 2.2], [-161, 4.6, 1.3, 1]]) st(...q);
    at(-139.2, 14, () => { plan.snails.push({ th: -138.2, y: 60, d: 11, r: 174.2, spin: 1, near: 1 }); beds.push({ th: -138.2, y: 60, w: 6.2, h: 6.2, r: 174.2 }); }); }
  // Skalní terasa (bašta): mohutný blok vystupující ze stěny, na vršku lucerny a výzdoba. th, y = střed a výška vršku, half = polovina délky,
  // deep = vyložení, H = výška těla (body = kratší tělo, když by se spodek potkal s lavicí stěny); items: ['s', x, díly, šířka, náklon °] sloupec, ['n', x, průměr, výš] šnek na stěně nad terasou, ['o', x, šířka, výš] okénko.
  // tall = tělo jde svisle až do oparu (ostroh), skew = posun špičky do strany v m, force = místo je ověřené, nezkouší se
  function terrace(th, y, half, deep, H, items = [], { tall = 0, skew = 0, force = 0, lamps = 1, big = 1.2, body = H } = {}) {
    group++; for (const o of openings) if (y > o.y && Math.abs(dth(th, o.th)) * M < o.w / 2 + half + 3) H = Math.min(H, Math.max(7, (y - o.y - o.h / 2 - 3) / 1.2));   // spodek končí nad oknem i s lemem
    if (!force && !free(th, y - H * 0.4, half, H * 0.42, 0, 9)) return false;
    const seed = Math.floor(rnd() * 1e4), n = Math.round(half * 2 / 3), raw = [], T = { th, y, half, deep, H: Math.min(H, body), seed, tall, skew, lamps: [] };
    for (let i = 0; i <= n; i++) { const q = th + (i / n * 2 - 1) * half / M; raw.push(Math.min(rockR(q, y + 2), rockR(q, y + 8), maxR(q, y + 2) - 0.8)); }
    T.b = raw.map((_, i) => { let s = 0, c = 0; for (let k = -4; k <= 4; k++) if (raw[i + k]) { s += raw[i + k]; c++; } return s / c; });
    T.at = (x) => { const f = Math.min(n - 1e-6, Math.max(0, (x / half + 1) / 2 * n)), i = Math.floor(f); return T.b[i] + (T.b[i + 1] - T.b[i]) * (f - i); };   // stěna za terasou v místě x (m od středu)
    T.dep = (x) => deep * Math.max(0, 1 - Math.abs(x / half) ** 3.4) ** 0.5;
    plan.terraces.push(T); take(th, y - H * 0.4, half, H * 0.4); if (!tall) for (let x = -half + 5; x < half; x += 9) beds.push({ th: th + x / M, y: y + 7, w: 7, h: 7, r: T.at(x) + 0.3, box: 1, deep: 1 });
    const used = [];
    for (const [k, x, a, b, c] of items) {
      const q = th + x / M; if (k === 'n') { put.snail(q, y + a / 2 + (b ?? 2), a, 0) || ladeni('šnek', th, y); continue; } if (k === 'o') { put.window(q, y + a * 0.6 + (b ?? 0.6), a) || ladeni('okno', th, y); continue; }
      const w = b, lean = c || 0; let num = a, r = T.at(x) - Math.max(0.62 * w, Math.min(T.dep(x) - 0.66 * w, T.dep(x) * (tall ? 0.8 : 0.52)));   // sloupec stojí celý na terase
      for (; num > 3; num--) { let m = 1e9; for (let h = 2; h < num * 0.42 * w; h += 3) for (const e of [-0.6, 0, 0.6]) m = Math.min(m, maxR(q + (e * w + Math.tan(lean * Math.PI / 180) * h) / M, y + h)); if (m > r + 0.5 * w) break; }
      if (num < 4 || !force && !free(q, y + num * 0.21 * w, w * 0.6, num * 0.21 * w - 2, 0, 9, true)) { ladeni('sloup', th, y); continue; }
      const hh = num * 0.42 * w; used.push([x, w]); plan.stacks.push({ th: q, y, n: num, w, r, lean, seed: Math.floor(rnd() * 1e6) }); take(q, y + hh / 2, w * 0.6, hh / 2); beds.push({ th: q, y: y + hh / 2 + 1.5, w: w * 0.78, h: hh / 2 + 0.5, r: r + 0.52 * w, box: 1, deep: 1 });
    }
    if (lamps) for (let x = -half * 0.86 + rnd() * 3; x < half * 0.9; x += 6.5 + rnd() * 4) { const d = T.dep(x); if (d < 3 || used.some(([u, w]) => Math.abs(u - x) < w * 0.75 && d < w * 1.5)) continue; T.lamps.push({ x, d: d - 1.5 - rnd() * 0.8, s: (1.3 + rnd() * 0.6) * big }); }
    return true;
  }
  // Velké skupiny mezi vodopády (−94, −58, −41, −22, 24, 45, 66, 88, 122°), skládané podle záběrů k1–k4
  const deco = [
    // za věží (k1, k2, k4)
    [0, 59, 32, 17, 23, [['n', -14, 32], ['s', 11, 8, 9.6, 5], ['s', 23, 5, 7.4, -4]]],
    [-8.5, -13, 27, 19, 30, [['s', -16, 7, 9.6, -6], ['n', 5, 28], ['s', 21, 5, 7.5, 4]]], [11.8, -10, 17, 15, 26, [['o', -8, 13], ['o', 7, 14.5, 3]]],
    [-31.3, 64, 15.5, 16, 26, [['s', -8, 7, 9.2, 6], ['n', 5, 21, 3]]], [-31.3, 13, 15, 18, 28, [['n', 3.6, 23], ['s', -7.6, 7, 8.2, -4]]], [-31.5, -30, 15, 15, 20, [['o', -6, 12], ['o', 7, 13, 2]]],
    [-49.4, 40, 12.5, 16, 26, [['s', -4, 9, 9.4, -4]]], [-49.4, -9, 12.5, 17, 25, [['n', -2.5, 21]]],
    [-76, 77, 25, 13, 12, [['n', -8, 28], ['s', 14, 7, 8.6, 6]]], [-76.5, 11, 31, 20, 32, [['n', 0, 30], ['s', 22, 6, 8, 5]]], [-74, -35, 26, 18, 22, [['o', -14, 13], ['o', 0, 15, 2], ['s', 16, 5, 8.4, 6]]],
    // pravá strana k1, střed k3
    [34.4, 62, 18, 17, 25, [['s', -10, 8, 9.4, -5], ['n', 8.6, 23]]], [34.4, 6, 18, 18, 28, [['n', -7.5, 27], ['s', 5, 7, 8.4, 4]]],
    [53.8, 60, 16, 16, 24, [['s', -9, 7, 9, -5], ['n', 5, 25]]], [53.8, 2, 16.5, 18, 28, [['s', -4.6, 7, 9.2, 4], ['o', 7.6, 13]]], [53.8, -44, 14, 15, 16, []],
    // strany mostu a vjezd do síně (k3, k4): terasa se šnekem vlevo, okénka nad vjezdem, šikmý sloup vpravo
    [96.6, 25, 15.5, 19, 34, [['n', -0.5, 24, 1], ['s', 10, 5, 8.4, 7]], { body: 25 }], [108.6, 44.5, 19, 10, 8.5, [['o', -11, 11.5], ['o', 0.5, 14.5], ['o', 12, 11.5]]], [117.4, 9, 4.7, 17, 26, [['s', -0.8, 8, 7, -5]]],
    [135, -43, 22, 18, 24, [['n', -6, 27], ['s', 13, 6, 8.6, 5]]], [131, 91, 10.5, 11, 16, [['s', -3, 6, 8, -4], ['o', 5.5, 9]]],
    // pod Horní římsou a nad ní
    [-163, 6, 29, 24, 32, [['s', -17, 8, 10.4, -6], ['n', 5, 32], ['s', 24, 5, 7.6, 5]]], [-114, -20, 27, 20, 22, [['n', -8, 27], ['s', 15, 7, 9, 5]]], [180, -32, 16, 15, 20, [['s', 6, 6, 8.6, -5]]],
    [-128, 99, 17, 9, 15, [['s', 9, 5, 7, 4]]], [-160, 104, 20, 10, 16, [['n', 0, 18, 1]]], [172, 104, 18, 10, 16, [['o', -6, 12], ['o', 7, 12, 1.5]]],
    // vysoko nad věží: terasy s lucernami, ať se svah neztratí v modré ploše
    ...[[-76, 123], [-31, 130], [3, 130], [34.4, 124], [53, 126], [77, 112], [105, 114], [150, 120], [-105, 120], [-142, 126]].map(([th, y], i) => [th, y, 13 + i % 3 * 3, 9 + i % 2 * 3, 14, []]),
    // hloubka: teplá světla níž na stěnách (k2)
    ...[[-107, -92, 1], [-76, -112, 0], [-49.6, -46, 2], [-31.3, -104, 1], [0, -86, 1], [10, -124, 0], [34.4, -92, 1], [97, -42, 1], [108, -106, 1], [135, -81, 1], [-150, -96, 1], [-140, -30, 1], [-128, -118, 0]].map(([th, y, o], i) => [th, y, i % 3 > 1 ? 11 : 15, 14 + i % 2 * 3, 18, o > 1 ? [] : o ? [['o', -6.5, 12.5, 1], ['o', 6.5, 11, 2.5]] : [['s', 5, 6, 8, 5]], { big: 1.75 }]),
  ];
  // šnek na skalní jehle I ve směru a (°): leží na rovné ploše, kterou si do jehly vysekne (flats), takže ho skála nikde neproráží; průměr d nejvýš 1,5 poloměru jehly
  const onIsle = (I, a, y, d) => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), k = Math.sqrt((I.R * 0.93) ** 2 - d * d / 4), X = I.x + c * k, Z = I.z + s * k; (I.flats ||= []).push({ c, s, k, y, h: d / 2 + 0.7 }); plan.snails.push({ th: Math.atan2(Z, X) * 180 / Math.PI, r: Math.hypot(X, Z), y, d, spin: rnd() * 6.3, face: Math.atan2(c, s), near: 1 }); };
  // Popředí u mostu (rámuje k4, v k3 a při přeletu dává hloubku). Ostroh vpravo: skalní hřeben ze stěny až k ose propasti, na něm vyšší stupeň;
  // jehla vlevo: samostatný skalní sloup. Obojí stojí až na dně, takže nic nevisí. Kusy na nich: poloha v metrech [x, z].
  { const S = (x, z, y, n, w, lean) => plan.stacks.push({ th: Math.atan2(z, x) * 180 / Math.PI, r: Math.hypot(x, z), y, n, w, lean, seed: Math.floor(rnd() * 1e6), near: 1, free: 1 }), N = (x, z, y, d, fx, fz) => plan.snails.push({ th: Math.atan2(z, x) * 180 / Math.PI, r: Math.hypot(x, z), y, d, spin: rnd() * 6.3, face: Math.atan2(fx, fz), near: 1 });
    terrace(76.5, 26, 17, 82, 256, [], { tall: 1, skew: 4, force: 1, big: 1.35 }); terrace(77, 46, 15.5, 44, 30, [['s', 7.5, 6, 8.6, 6]], { force: 1, skew: 2, big: 1.3 });
    const T = plan.terraces.find((q) => q.tall), P = (x, d) => { const r = T.at(x) - d, a = T.th * Math.PI / 180 + (x + T.skew * d / T.deep) / r; return [r * Math.cos(a), r * Math.sin(a)]; }, [sx, sz] = P(16.6, 65), a = Math.atan2(sz, sx);
    N(sx, sz, 12, 23, -Math.sin(a), Math.cos(a)); S(...P(5, 72), 26, 7, 7.5, 7); S(...P(-8, 66), 26, 5, 7.4, -5); S(...P(9, 54), 26, 4, 6.4, 4);
    plan.isles.push({ x: -66, z: 54, y: 24, R: 13.5, seed: 11, lamps: [[62, 11.6], [118, 11.8], [5, 11.6], [-60, 11.8]] }, { x: -73, z: 46, y: 37, R: 7.6, seed: 12, lamps: [[40, 5.6], [150, 5.6]] }); onIsle(plan.isles[0], 69, 13, 17);
    // jehla vlevo pod odletovou hranou můstku (k2): vršek pod úrovní silnice, ať při nájezdu nezakryje věž
    plan.isles.push({ x: -42, z: 40, y: 56, R: 7.4, seed: 21, lamps: [[95, 5.4], [175, 5.2], [250, 5.4]] }); onIsle(plan.isles[2], 99, 46, 10.5);
      S(-41, 38.5, 56, 6, 5.6, 4); S(-60, 57, 24, 6, 7.4, 6); S(-73, 45, 37, 5, 5.6, -5); }
  // dvojitá jehla uprostřed propasti: pravý okraj záběru z ústí (k1) a ze startu (k4), od Horní římsy stojí vedle věže
  { const S = (x, z, y, n, w, lean) => plan.stacks.push({ th: Math.atan2(z, x) * 180 / Math.PI, r: Math.hypot(x, z), y, n, w, lean, seed: Math.floor(rnd() * 1e6), near: 1, free: 1 });
    plan.isles.push({ x: -34, z: -48, y: 76, R: 9, seed: 31, lamps: [[-120, 6.8], [-60, 6.8], [100, 6.8], [185, 6.8]] }, { x: -25, z: -59, y: 58, R: 11, seed: 32, lamps: [[-110, 9.6], [-40, 9.6], [30, 9.6]] });
    const [A, B] = plan.isles.slice(-2); onIsle(A, -118, 65, 12); onIsle(A, 172, 49, 12); onIsle(A, 88, 61, 12); onIsle(B, -100, 45, 14); S(-33.5, -48.5, 76, 6, 5.8, 4); S(-22, -65, 58, 8, 5.4, -5); }
  beds.push({ th: 97, y: -7, w: 15, h: 8, r: 172.5, box: 1, deep: 1 });   // lavice pod terasou u mostu ustoupí: její spodek by zespodu vypadal jako potrhaný pás
  for (const [th, y, half, dp, H, it, o] of deco) terrace(th, y, half, dp, H, it, o) || ladeni('terasa', th, y);
  for (const [th, y, d] of [[-122, 82, 24], [-138, 78, 22], [77, 66, 24], [-100, 40, 22]]) put.snail(th, y, d);
  // skupinky klenutých oken v římsách: ve výšce očí jezdce šroubovice (k3), rozptýlené po celé stěně
  { const rg = mulberry32(77), P = []; for (const y of [13, 25, 37, 49, 61, 74, 88]) for (let th = -180; th < 180; th += 4) P.push([th + (rg() - 0.5) * 3, y + (rg() - 0.5) * 5, rg()]); P.sort((a, b) => a[2] - b[2]);
    for (const [th, y, q] of P) { if (plan.groups.length >= 26) break; if (plan.groups.some((g) => Math.hypot(dth(g.th, th) * M, (g.y - y) * 1.6) < 30)) continue; const n = 2 + Math.floor(q * 97) % 3; put.group(th, y, n, 1.45 + 0.35 * rg()) || put.group(th, y, 2, 1.3); } }
  // drobnější terasy do zbylých mezer: vždy jeden sloupec s lucernami
  { let c = 0; for (let t = 0; t < 4000 && c < 14; t++) { const th = rnd() * 360, y = -50 + 135 * rnd(), half = 7 + rnd() * 5; if (terrace(th, y, half, 9 + rnd() * 4, 13 + rnd() * 6, [['s', (rnd() - 0.5) * half, 5 + Math.floor(rnd() * 4), 5.4 + rnd() * 1.6, (rnd() - 0.5) * 10]])) c++; } }
  // sloupec, kterému horní díl zakryla vystupující skála, se zkrátí; příliš krátký odpadne
  plan.stacks = plan.stacks.filter((s) => { if (s.free) return true; const h0 = 0.42 * s.w; let k = 0; for (; k < s.n; k++) { let m = 1e9; for (const e of [-0.45, 0, 0.45]) m = Math.min(m, rockR(s.th + (e * s.w + Math.tan((s.lean || 0) * Math.PI / 180) * k * h0) / M, s.y + (k + 0.6) * h0)); if (m < s.r + 0.12 * s.w && k > 0) break; } if (k < s.n) s.n = k - 1; return s.n > 4; });
  // cesty: poloměr podle hotové skály, jen mírně před stěnou
  for (const b of beds) if (b.path) b.r = Math.min(rockR(b.th, b.y), maxR(b.th, b.y)) + 1.5;
  for (const p of plan.paths) { const raw = p.st.map((q) => Math.min(rockR(q.th, q.y + 3), maxR(q.th, q.y + 3))); p.st.forEach((q, i) => { let s = 0, n = 0; for (let k = -6; k <= 6; k++) if (raw[i + k]) { s += raw[i + k]; n++; } q.b = s / n + 1; q.a = q.b - 7.6; if (q.bed) q.bed.r = q.b + 0.3; }); }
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
    const g = kit.sheet(nu, prof.length - 1, (u, v, i, j) => { const a = u * turns * Math.PI * 2, r0 = w * (0.55 + u * turns), f = Math.min(1, u * nu / 6, (1 - u) * nu / 5), r = Math.min(1, Math.max(0, r0 + prof[j][0] * w * (0.4 + 0.6 * f))), h = 0.02 + 0.075 * prof[j][1] * (0.35 + 0.65 * f) + 0.05 * (1 - r0 * r0); return [Math.cos(a) * r, Math.sin(a) * r, h]; }, { flip: true, uv: (u, v) => [v * 0.9, u * turns * 3] });
    const rim = kit.sheet(low ? 20 : 34, 3, (u, v, i, j) => { const a = u * Math.PI * 2, q = [[0.93, 0.03], [1.0, 0.02], [1.015, -0.08], [1.0, -0.3]][j]; return [Math.cos(a) * q[0], Math.sin(a) * q[0], q[1]]; }, { flip: true, uv: (u, v) => [v, u * 12] });
    const back = new T.CircleGeometry(0.99, 20).translate(0, 0, 0.015), rear = new T.CircleGeometry(1, 16).rotateY(Math.PI).translate(0, 0, -0.29), hub = new T.SphereGeometry(w * 0.62, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(0, 0, 0.03);
    return kit.mergeGeo([g, rim, back, rear, hub]);   // obruba a rear uzavírají kus i zezadu; poslední závit nepřečnívá přes obrubu
  };
  kit.mats.snek = kit.abyssal(new T.MeshPhongMaterial({ vertexColors: true, specular: 0 }), { key: 'snek', frag: SNEK + DALKA(0.3) }); clearAir(kit.mats.snek, 0.4); kit.mats.snek.name = 'propast/snek';
  // cukr sloupců: vlastní barva se drží i ve stínu a v dálce, černá zůstává černá
  kit.mats.sladke = clearAir(kit.abyssal(new T.MeshPhongMaterial({ vertexColors: true, map: kit.mats.candy.map, bumpMap: low ? null : kit.mats.candy.map, bumpScale: 0.6, shininess: 26, specular: 0x2a242c }), { key: 'sladke', frag: 'vec3 gS=min(mix(vec3(dot(vGlow,vec3(.36,.36,.28))),vGlow,.3),vec3(.75)); outgoingLight=max((outgoingLight-diffuseColor.rgb*(vGlow-gS))*.92,diffuseColor.rgb*(.74+.18*normal.y+.7*gS));' + DALKA(0.3) }), 0.24); kit.mats.sladke.name = 'propast/sladke';
  const snails = inst('Lékořicoví šneci', snail(low ? 20 : 32, [[-0.5, 0], [-0.3, 0.72], [0, 1], [0.3, 0.72], [0.5, 0]]), 'snek', { far: 430 }), snailsFar = inst('Lékořicoví šneci v dálce', snail(26, [[-0.5, 0], [-0.2, 0.92], [0.2, 0.92], [0.5, 0]]), 'snek', { far: 430 });
  for (const s of plan.snails) { const R = s.d / 2, z = R > 8 ? 1.3 : 0.8; ((Math.abs(dth(s.th, -165)) < 48 && s.y > 30) || (Math.abs(dth(s.th, 112)) < 32 && s.y > -10) ? snails : snailsFar)({ p: s.face === undefined ? polar(s.th, s.r - z, s.y) : [polar(s.th, s.r)[0] + Math.sin(s.face) * z, s.y, polar(s.th, s.r)[2] + Math.cos(s.face) * z], q: new T.Quaternion().setFromEuler(new T.Euler(0, s.face ?? yawOf(s.th), 0)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), s.spin)), s: R, color: 0x0d070c, key: 's' + Math.floor(sector(s.th) / 3) }); }

  // ---------- sloupce allsorts ----------
  const block = chamfer(T, 0.5, 0.5, 0.5, 0.11), ring = new T.TorusGeometry(0.31, 0.19, low ? 6 : 8, low ? 12 : 18), LIGHT = [PAL.pink, PAL.yellow, PAL.white, PAL.orange, PAL.pink, PAL.yellow, PAL.white];
  for (const c of plan.stacks) {
    const rn = mulberry32(c.seed), key = 'bon' + Math.floor(sector(c.th) / 2) + zone(c.y + 12); const ln = (c.lean || 0) * Math.PI / 180, tl = Math.tan(ln), h0 = 2.1 * c.w / 5; let y = c.y - 0.35 - 0.5 * c.w * Math.abs(tl), dark = rn() < 0.5, x = 0, last = 0;   // nakloněný sloupec je patou zapuštěný do terasy
    for (let k = 0; k < c.n; k++) {
      const h = h0 * (0.82 + rn() * 0.42), w = c.w * (0.9 + rn() * 0.2), yaw = (rn() - 0.5) * 0.36; x = x * 0.6 + (rn() - 0.5) * 0.5; let col = PAL.black2; if (!dark) { do col = LIGHT[Math.floor(rn() * LIGHT.length)]; while (col === last); last = col; }
      if (!dark && k > 1 && k < c.n - 2 && rn() < 0.07) { put('sladke', place(ring.clone().scale(c.w * 0.98, c.w * 0.98, c.w * 0.85), ...at(c, x, y + c.w * 0.49), { roll: -ln }), { color: PAL.pink, key, uv: 3, name: 'Sloupce allsorts' }); y += c.w * 0.98 - 0.08; }
      else { put('sladke', place(block.clone(), ...at(c, x, y + h / 2), { yaw, s: [w, h, w * 0.92], roll: (rn() - 0.5) * 0.03 - ln }), { color: col === PAL.black2 ? 0x0d080d : col, key, uv: 3, name: 'Sloupce allsorts' }); y += h - 0.05; }
      dark = rn() < 0.93 ? !dark : dark;
    }
  }
  function at(c, x, y) { return [c.th + (x + Math.tan((c.lean || 0) * Math.PI / 180) * (y - c.y)) / c.r * 180 / Math.PI, c.r, y]; }

  // ---------- skalky ----------
  plan.stones.forEach((s) => { const g = new T.IcosahedronGeometry(1, low ? 0 : 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.3 * noise(x * 2.1 + s.seed * 3, y * 2.1, z * 2.1); p.setXYZ(i, x * n, Math.max(-0.3, y * n), z * n); } g.computeVertexNormals(); put('skala', env.facet(place(g, s.th, s.r, s.y, { yaw: s.seed * 1.3, s: [s.R, s.h * 1.25, s.R * 0.85] }), 0.9, true, s.seed + 1), { key: 'rimsa' + sector(s.th), name: 'Podlaha u stěny' }); });
  // skalka: hranatý pahýl s rovným vrškem v přesné výšce y, dole se zužuje a mizí ve stěně; nese sloupec nebo lucernu
  const LAMPS = [0xffb640, 0xffa62e, 0xffc054];
  plan.shelves.forEach((s, i) => {
    const rn = mulberry32(700 + i), n = low ? 7 : 10, col = Array.from({ length: n }, () => 0.9 + 0.22 * rn()), PR = [[0, 0], [0.93, 0], [1.02, -0.4], [1.0, -0.2 * s.H], [0.93, -0.45 * s.H], [0.7, -0.75 * s.H], [0.1, -s.H]], c = polar(s.th, s.r), foot = polar(s.th, Math.min(rockR(s.th, s.y - s.H) + 1.5, env.maxR(s.th, s.y - s.H) + 0.3));
    const g = kit.sheet(n, PR.length - 1, (u, v, k, j) => { const a = u * Math.PI * 2, [w, h] = PR[j], q = j > 1 ? col[k % n] : 1, t = (Math.max(0, -h / s.H - 0.2) / 0.8) ** 1.3; return [c[0] + (foot[0] - c[0]) * t + Math.cos(a) * s.R * w * q, s.y + h, c[2] + (foot[2] - c[2]) * t + Math.sin(a) * s.R * w * q]; });
    put('skala', env.facet(g, 0.8, true, i + 3), { key: 'skaly' + Math.floor(sector(s.th) / 2) + zone(s.y), name: 'Skalní římsy' });
    const ls = 1.7; kit.lantern(local(s.th, s.r, s.y, s.lamp, 0.76 * ls - 0.05, s.lamp ? 1.9 : 0), ls, { r: 28, power: 1.7, color: LAMPS[i % 3], yaw: rn() * 3 });
  });

  // ---------- skalní terasy: vršek, ostrá hrana a svislé lámané čelo jako jeden plát ----------
  // obrys = nadelipsa x(φ), d(φ) od stěny; řezy = [podíl vyložení, výška v m nebo v podílu H]; dole se tělo vrací do skály, ostroh (tall) klesá svisle do oparu
  const lampOn = (p, s, rn, o = {}) => env.lantern(p, s, { r: 34, power: 3, color: LAMPS[Math.floor(rn() * 3)], halo: 3.4 * s, yaw: rn() * 3, ...o });
  plan.terraces.forEach((q) => {
    const rn = mulberry32(q.seed), { half, deep, H, seed, tall } = q, n = Math.min(tall ? 40 : 30, Math.max(12, Math.round((2 * half + 1.7 * deep) / (low ? 4.2 : 3)))), key = 'terasa' + Math.floor(sector(q.th) / 2);
    const topAt = (x, d) => q.y + 0.6 * noise(x * 0.16 + seed, d * 0.2, 4) * Math.min(1, Math.max(0, d / 3)), thx = (x, d) => q.th + (x + q.skew * d / deep) / (tall ? (q.at(x) - d) * Math.PI / 180 : M), on = (x, d, y) => polar(thx(x, d), q.at(x) - d, y);
    const PR = [[0, 0.5], [0.55, 0.15], [0.94, 0], [1, -0.55], [1, -2.2], [0.955, -0.13 * H - 1], [0.99, -0.3 * H], [0.93, -0.5 * H], [0.78, -0.7 * H], [0.46, -0.88 * H], [0, -1.04 * H]], TALL = [[0, 0.5], [0.55, 0.15], [0.97, 0], [1, -0.55], [1, -2.4], [0.985, -7], [1.01, -15], [0.985, -26], [1.03, -44], [1, -72], [1.05, -130], [1.12, -H]];
    const rows = tall ? TALL : PR, side = (c) => Math.sign(c) * Math.abs(c) ** (tall ? 0.42 : 0.6), out = (s) => s ** (tall ? 0.6 : 0.5);
    const col = Array.from({ length: n + 1 }, (_, i) => (noise(i * 0.83, seed, 2) > 0 ? 1 : -1) * (0.35 + 0.65 * rn()));   // každý skalní sloup čela vystupuje jinak
    const g = kit.sheet(n, rows.length - 1, (u, v, i, j) => {
      const a = Math.PI * u, c = -Math.cos(a), s = Math.max(0, Math.sin(a)), [k, h] = rows[j], e = Math.min(1, s * 2.4), lump = j < 3 ? 0 : (j < 5 ? 0.45 : j > 7 && !tall ? 0.6 : 1) * (tall ? 1.7 : 1) * (1.15 * col[i] + 1.5 * noise(c * half * 0.22 + seed, h / 7, 3) * (j > 5 ? 1 : 0.3));
      const w = j > 6 && !tall ? 1 - 0.34 * ((j - 6) / 4) ** 1.4 : 1, x = side(c) * (half + lump * 0.7 * Math.abs(c)) * w, d = deep * out(s) * k + lump * e - (k === 0 ? 3 : 0) - (1 - e) * 2.4, y = j < 3 ? topAt(x, d) + h : q.y + h * (h > -3 ? 1 : 1 + (j > 6 && !tall ? 0.10 * noise(i * 0.31, seed, 7) : 0.13 * col[(i * 3 + 1) % (n + 1)]));   // spodek jen pozvolna zvlněný: skoky mezi sloupci tu trhaly plochu na dlouhé střepy
      const p = on(x, d, y), th = thx(x, d); let r = Math.hypot(p[0], p[2]); if (j > 5 && !tall) r += (rockR(th, y) + 1.5 - q.at(x)) * ((j - 5) / 5) ** 0.8;   // spodek sleduje skutečnou skálu pod terasou
      if (j > 4 && !tall) { const w = rockR(th, y); if (r > w - 1.4) r = Math.max(r, w + 2.6); }   // kde se tělo stěny jen dotýká, zmizí celé ve skále: žádné potrhané pásy
      if (k === 0 && j === 0) r = Math.max(r, rockR(th, y + 1) + 1); return polar(th, Math.min(r, env.maxR(th, y) + 0.3), y);
    }, { flip: true });
    if (g.attributes.normal.getY((n + 1) * 2 + (n >> 1)) < 0) { const x = g.index.array; for (let k = 0; k < x.length; k += 3) { const t = x[k]; x[k] = x[k + 1]; x[k + 1] = t; } g.computeVertexNormals(); }
    // světlý vršek a hrana, dolů tělo tmavne do stínu
    const f = tall ? env.facet(g, 0.62, true) : arcUv(env.facet, g, n, 0.62, seed % 97, 3), P = f.attributes.position, C = f.attributes.color, nr = f.attributes.normal, L = tall ? 40 : H * 0.55; for (let k = 0; k < P.count; k++) { const d = q.y - P.getY(k), s = d < 1.2 ? 1.3 : 0.34 + 0.8 * Math.exp(-(d - 1.2) / L); const e = d < 1.2 && nr.getY(k) > 0.25 ? 1.35 : 1; C.setXYZ(k, C.getX(k) * s * e, C.getY(k) * s * 0.94 * e, C.getZ(k) * s * 1.04 * e); } if (tall) kit.boxProject(f, 31); put('skala', f, { key, name: 'Skalní terasy' });
    for (const l of q.lamps) lampOn(on(l.x, l.d, topAt(l.x, l.d) + 0.78 * l.s - 0.08), l.s, rn, q.y < -25 ? { power: 3.6, halo: 5 * l.s } : q.y > 108 ? { power: 2, r: 28 } : {});
  });
  // samostatné skalní jehly: vršek a svislé lámané boky až na dno
  plan.isles.forEach((q) => {
    const rn = mulberry32(q.seed), n = low ? 14 : 22, col = Array.from({ length: n }, () => (rn() < 0.5 ? -1 : 1) * (0.4 + 0.6 * rn())), PR = [[0, 0.5], [0.6, 0.2], [0.95, 0], [1, -0.6], [1, -2.6], [0.95, -7], [1.02, -16], [0.98, -30], [1.08, -52], [1.12, -90], [1.3, -150], [1.6, -252]], flats = q.flats || [];
    for (const f of flats) for (const e of [1, -1]) { const h = f.y + e * f.h - q.y, j = PR.findIndex((w) => w[1] < h), [a, b] = [PR[j - 1], PR[j]], t = (h - a[1]) / (b[1] - a[1]); PR.splice(j, 0, [a[0] + (b[0] - a[0]) * t, h, 1]); }   // řez na horním a dolním okraji plochy
    for (let j = PR.length - 1; j > 3; j--) if (!PR[j][2] && PR.some((w) => w[2] && Math.abs(w[1] - PR[j][1]) < 2.1)) PR.splice(j, 1);
    const g = kit.sheet(n, PR.length - 1, (u, v, i, j) => { const a = 2 * Math.PI * u, [k, h] = PR[j], l = j < 3 ? 0 : (h > -5 ? 0.5 : 1) * (1.1 * col[i % n] + 1.2 * noise(Math.cos(a) * 2 + q.seed, h / 8, Math.sin(a) * 2)), R = (q.R * (1 + 0.1 * noise(Math.cos(a) * 1.3, q.seed, Math.sin(a) * 1.3)) + l) * k, p = [Math.cos(a) * R, Math.sin(a) * R];
      for (const f of flats) if (Math.abs(q.y + h - f.y) < f.h + 0.01) { const o = p[0] * f.c + p[1] * f.s - f.k; if (o > 0) { p[0] -= o * f.c; p[1] -= o * f.s; } }
      return [q.x + p[0], q.y + h + (j < 3 ? 0.4 * noise(p[0] * 0.2, q.seed, p[1] * 0.2) : 0), q.z + p[1]]; });
    const f = env.facet(g, 0.62, true), P = f.attributes.position, C = f.attributes.color; for (let k = 0; k < P.count; k++) { const d = q.y - P.getY(k), s = d < 1.2 ? 1.45 : 0.34 + 0.8 * Math.exp(-(d - 1.2) / 40); C.setXYZ(k, C.getX(k) * s, C.getY(k) * s * 0.94, C.getZ(k) * s * 1.04); } kit.boxProject(f, 31); put('skala', f, { key: 'jehla', name: 'Skalní terasy' });
    for (const [a, r] of q.lamps) lampOn([q.x + Math.cos(a * Math.PI / 180) * r, q.y + 1.35, q.z + Math.sin(a * Math.PI / 180) * r], 1.8, rn);
  });
  // ---------- police Horní římsy ----------
  plan.rim.forEach((q, k) => {
    const rn = mulberry32(5100 + k), key = 'rimsa' + sector(q.th); put('skala', env.facet(kit.tube([-0.9, 0.1, 0.62, 0.94, 1].map((h) => polar(q.th, q.r, q.y + h * q.h)), (s, f) => (q.kind === 'l' ? 1.65 : 1.2) * (1.12 - 0.22 * f - (f > 0.97 ? 0.25 : 0)) * (0.94 + 0.12 * rn()), { sides: 7, color: 0xffffff }), 0.85, true), { key, name: 'Podlaha u stěny' });
    if (q.kind === 'l') kit.lantern(polar(q.th, q.r, q.y + q.h + 0.74 * q.s), q.s, { r: 24, power: 1.5 });
    else for (let m = 0; m < 6; m++) { const w = 1.7 - 0.05 * m; put('sladke', place(block.clone(), q.th, q.r, q.y + q.h + 0.42 + m * 0.84, { yaw: rn() * 0.5, s: [w, 0.88, w] }), { color: m % 2 ? 0x0d080d : LIGHT[Math.floor(rn() * 7)], key: 'bon' + Math.floor(sector(q.th) / 2) + 's', uv: 3, name: 'Sloupce allsorts' }); }
  });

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

  // oba konce cesty vjíždějí do jeskyňky: skalní hrb ze stěny s kamenným obloukem a teple svítícím nitrem
  plan.paths.forEach((p, m) => { for (const e of [0, p.st.length - 1]) {
    const q = p.st[e], dir = e ? 1 : -1, rm = q.b - 4, seed = m * 7 + e, N = low ? 10 : 16, RO = [[2.2, 4], [4, 0.2], [4.3, -0.5], [6.4, -0.2], [8.4, 2.6], [8.2, 8], [5.5, 13], [0.6, 17]];   // [poloměr, hloubka po směru cesty]
    const g = kit.sheet(N, RO.length - 1, (u, v, i, j) => { const a = Math.PI * 2 * u, [R, x] = RO[j], l = j > 2 ? 1 + 0.2 * noise(Math.cos(a) * 1.9 + seed, Math.sin(a) * 1.9, j * 0.8) : 1, z = Math.cos(a) * R * l, y = Math.sin(a) * R * l * (Math.sin(a) < 0 && j < 4 ? 0.35 : 1.12) + 1.1; return polar(q.th + dir * x / M, Math.min(rm + z + Math.max(0, x - 5) * 0.75, env.maxR(q.th, q.y) + 0.4), q.y + y); }, { flip: dir < 0 });
    const f = env.facet(g, 0.7, true), C = f.attributes.color, per = C.count / N / (RO.length - 1); for (let k = 0; k < C.count; k++) { const j = Math.floor(k / per / N), s = j < 1 ? 0.5 : j < 3 ? 1.35 : 1; C.setXYZ(k, C.getX(k) * s, C.getY(k) * s * 0.96, C.getZ(k) * s); }
    put('skala', f, { key: 'cesta' + Math.floor(sector(q.th) / 2), name: 'Vzdálené cesty' });
    const w = polar(q.th + dir * 3.9 / M, rm, q.y + 1.3), G = new T.CircleGeometry(2.6, 9).applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(0, yawOf(q.th) - dir * Math.PI / 2, 0))).translate(...w); put('glow', G, { color: 0xe07a24, key: 'cesta' + Math.floor(sector(q.th) / 2), uv: 3, name: 'Vzdálené cesty' });
    kit.lamp(polar(q.th - dir * 1.5 / M, rm, q.y + 2.5), { r: 17, power: 2, halo: 3.4 }); for (const z of [-5.3]) env.lantern(polar(q.th - dir * 0.6 / M, rm + z, q.y + 0.9), 1.5, { r: 22, power: 2, halo: 4 });
  } });

  // ---------- okénka pekáren ----------
  for (const w of plan.windows) bakery(w);
  // skupinka 2–4 klenutých oken na společné římse: kamenný rám, teplé ostění, svítící výplň se siluetou dobrot; jeden plát na okno
  for (const o of plan.groups) {
    const rn = mulberry32(o.seed), key = 'okna' + Math.floor(sector(o.th) / 2), N = low ? 5 : 8, z0 = (o.n - 1) / 2, add = (mat, g, color, uv) => put(mat, place(g, o.th, o.r - 0.3, o.y - 1.9 * o.k, { s: o.k }), { color, key, uv, name: 'Okénka pekáren' });
    const lit = (g, k) => { g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => [2.3, 2, 1.9][i % 3] * k), 3)); return g; }, ribbon = (rows) => kit.sheet(rows[0].length - 1, rows.length - 1, (u, v, i, j) => rows[j][i], { flip: true });
    for (let k = 0; k < o.n; k++) {
      const x = (k - z0) * 4.9, H = 1.3 + 0.7 * (1 - Math.abs(k - z0) / (z0 + 0.6)) + 0.25 * rn(), arch = (R, z, b = -0.2) => [[x - R, b, z], ...Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * (1 - i / N); return [x + Math.cos(a) * R, H + Math.sin(a) * R, z]; }), [x + R, b, z]];
      const A = arch(1.72, 0.1), pos = [], col = [], c0 = new T.Color(0xfff0a8), c1 = new T.Color(0xff8a22); for (let i = 0; i < A.length; i++) { pos.push(x, 0.7, 0.1, ...A[(i + 1) % A.length], ...A[i]); for (const c of [c0, c1, c1]) col.push(c.r, c.g, c.b); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); add('glow', g, undefined, 3);
      add('glow', ribbon([arch(1.72, 0.1), arch(1.82, 0.85)]), 0xb8541a, 3); add('skala', lit(ribbon([arch(1.8, 0.85), arch(2.38, 0.95), arch(2.5, -0.6)]), 1), undefined, 9);
      const bar = (a, b, w, h) => { const q = new T.PlaneGeometry(w, h).translate(x + a, b, 0.22); add('glow', q, 0x4a1c0c, 3); }; bar(0, H * 0.5 + 0.75, 0.15, H + 1.9); bar(0, H * 0.75, 3.4, 0.14);
      for (const [a, r] of [[-0.95 + 0.3 * rn(), 0.42 + 0.14 * rn()], [0.75 + 0.35 * rn(), 0.36 + 0.2 * rn()]]) add('glow', new T.CylinderGeometry(r * 0.2, r, r * 2.1, 6, 1, true).translate(x + a, r * 0.95 - 0.1, 0.5), rn() < 0.5 ? 0x8a3a18 : 0xc05a4a, 3);
    }
    const L = o.n * 2.45 + 0.7; add('skala', lit(chamfer(T, L, 0.3, 1.0, 0.12).translate(0, -0.42, 0.75), 0.95), undefined, 9); add('skala', lit(chamfer(T, L * 0.72, 0.7, 0.6, 0.4).translate(0, -1.2, 0.2), 0.7), undefined, 9);
    env.lantern(local(o.th, o.r, o.y, (rn() < 0.5 ? -1 : 1) * (L - 0.9) * o.k, -1.9 * o.k + 0.75, 1.3 * o.k), 1.25, { r: 17, power: 1.2 }); kit.lamp(local(o.th, o.r, o.y, 0, 0.5, 4.5), { r: 11 + 3.2 * o.n, power: 1.1, halo: 0 }); kit.halo(local(o.th, o.r, o.y, 0, 0, 2), 4.2 * o.n * o.k, 0xff9a38, 0.34);
  }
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
function toy(T, kit) { const g = [new T.BoxGeometry(2, 0.8, 2.8).translate(0, 0.8, 0), new T.SphereGeometry(0.7, 7, 5).translate(0, 1.8, -0.1)]; for (const x of [-1, 1]) for (const z of [-0.95, 0.95]) g.push(new T.CylinderGeometry(0.5, 0.5, 0.4, 7).rotateZ(Math.PI / 2).translate(x, 0.5, z)); return kit.mergeGeo(g); }
