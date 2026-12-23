// Tvar světa Pendrekové propasti: čistá geometrie odvozená z dat trati, bez Three.js. Všechny moduly scény berou polohy
// odtud, takže otvory ve stěně, tunely a cesty na sebe navazují. Souřadnice: th = úhel kolem středu propasti ve stupních
// (0 = +x, 90 = +z), r = vzdálenost od osy, y = výška.

const RAD = Math.PI / 180, D = {};
export const polar = (th, r, y = 0) => [r * Math.cos(th * RAD), y, r * Math.sin(th * RAD)];
export const thOf = (x, z) => Math.atan2(z, x) / RAD;
export const dth = (a, b) => { const d = (a - b) % 360; return d > 180 ? d - 360 : d < -180 ? d + 360 : d; };   // a − b ve stupních, −180 až 180
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// hodnotový šum ve třech rozměrech, −1 až 1
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1; };
export function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), f = (t) => t * t * t * (t * (t * 6 - 15) + 10), u = f(x - xi), v = f(y - yi), w = f(z - zi);
  let s = 0; for (let i = 0; i < 8; i++) s += hash(xi + (i & 1), yi + (i >> 1 & 1), zi + (i >> 2)) * (i & 1 ? u : 1 - u) * (i & 2 ? v : 1 - v) * (i & 4 ? w : 1 - w);
  return s;
}

export function shapeOf(track) {
  const W = track.def.propast, main = track.main, S = W.marks, branch = (n) => track.branches.find((b) => b.name === n);
  const adit = branch('stola'), ledge = branch('spodni'), inner = branch('zavit'), long = !!track.def.extension;
  const rAt = (r, i) => Math.hypot(r.px[i], r.pz[i]);
  // je vzorek pásu ve skále (true), nebo v propasti?
  const buried = (r, i) => rAt(r, i) > W.RW - 1.5;
  const zoneOf = (s) => { s = ((s % main.len) + main.len) % main.len; for (const z of W.zones) if (z.a <= z.b ? s >= z.a && s < z.b : s >= z.a || s < z.b) return z.id; return 'most'; };

  // --- dóm: místo, kde štola přechází nad hlavním tunelem ---
  let dome = null, bd = 1e9;
  for (let i = 0; i < adit.segs; i++) for (let j = 0; j < main.segs; j++) {
    const dy = adit.py[i] - main.py[j]; if (dy < 6) continue;
    const d = Math.hypot(adit.px[i] - main.px[j], adit.pz[i] - main.pz[j]); if (d < bd) { bd = d; dome = { x: main.px[j], z: main.pz[j], yMain: main.py[j], yAdit: adit.py[i], sMain: main.s[j], sAdit: adit.s[i] }; }
  }
  dome.R = 34; dome.y = dome.yMain + 5; dome.ry = 27;                       // elipsoid: vodorovně R, svisle ry
  const inDome = (x, y, z, k = 1) => ((x - dome.x) ** 2 + (z - dome.z) ** 2) / (dome.R * k) ** 2 + ((y - dome.y) / (dome.ry * k)) ** 2 < 1;

  // --- otvory ve stěně propasti: elipsa v rozvinuté stěně; w, h = celá šířka a výška, y = střed ---
  const openings = [];
  const mouthOf = (r, from, to) => { for (let i = from; i !== to; i += Math.sign(to - from)) { const j = i + Math.sign(to - from); if (rAt(r, i) > W.RW !== rAt(r, j) > W.RW) return i; } return from; };
  const iM = mouthOf(main, main.index(S.mouth - 30), main.index(S.mouth + 60)), iL = mouthOf(ledge, 8, ledge.segs - 1), iB = main.index(S.wall);
  // šířka otvoru podle úhlu, pod kterým silnice stěnu protíná (šikmý průjezd potřebuje širší), side = rezerva po stranách
  const slant = (r, i, side) => { const q = rAt(r, i), l = Math.hypot(r.tx[i], r.tz[i]), c = Math.max(0.42, Math.abs((r.px[i] * r.tx[i] + r.pz[i] * r.tz[i]) / q / l)); return 2 * (r.hw[i] + side) / c; };
  const open = (id, r, i, w, h, up) => openings.push({ id, th: thOf(r.px[i], r.pz[i]), y: r.py[i] + up, w, h, floor: r.py[i], rib: r.id, s: r.s[i] });
  open('most', main, iB, 34, 24, 8); open('usti', main, iM, slant(main, iM, 5), 17, 5.6); open('spodni', ledge, iL, slant(ledge, iL, 3), 13, 4.2);
  if (long) { const i = main.index(S.lip); open('reka', main, i, 46, 25, 7); }
  // okna galerií: tam, kde hlavní tunel vede těsně za stěnou (r do 189 m)
  let last = -1e9;
  for (let i = main.index(S.gate + 30); i < main.index(S.mouth - 40); i++) {
    if (rAt(main, i) > 189.5 || main.s[i] - last < 25) continue;
    const j = Math.min(main.segs - 1, i + 3), th = thOf(main.px[j], main.pz[j]), y = main.py[j] + 4.6;
    if (openings.some((o) => Math.abs(dth(o.th, th)) * RAD * W.RW < (o.w + 16) / 2 && Math.abs(o.y - y) < (o.h + 9) / 2)) continue;
    open('okno', main, j, 18.5, 13.8, 3.9); last = main.s[i];
  }
  // poloha v otvoru: < 1 uvnitř elipsy (mocnina 2,6 = mírně hranatá)
  // daleko od otvoru se mocnina nepočítá (vrací 9; nikdo se neptá na víc než 5)
  const holeAt = (o, th, y) => { const v = Math.abs(y - o.y) / (o.h / 2); if (v > 2.33) return 9; const u = Math.abs(dth(th, o.th)) * RAD * W.RW / (o.w / 2); return u > 2.33 ? 9 : u ** 2.6 + v ** 2.6; };

  // --- poloměr stěny propasti: hrubé vrásy, svislé pilíře a vodorovné lavice; u otvorů a cest se drží RW + 1 ---
  const roads = [];   // cesty podél stěny (Horní a Spodní římsa, můstek): stěna do nich nesmí zasáhnout
  for (const r of [main, ledge]) for (let i = 0; i < r.segs; i++) { const q = rAt(r, i); if (q < W.RW && q > W.RW - 34 && r.py[i] > 40 && !r.gap[i]) roads.push([thOf(r.px[i], r.pz[i]), q + r.hw[i], r.py[i]]); }
  const near = new Map(); for (const q of roads) { const k = Math.round(q[0] / 3); for (const kk of [k - 1, k, k + 1]) { const c = ((kk % 120) + 120) % 120; if (!near.has(c)) near.set(c, []); near.get(c).push(q); } }
  function wallR(th, y) {
    const a = th * RAD, cx = Math.cos(a), cz = Math.sin(a), g = 5.2;
    const big = noise(cx * 2.6 + 9, y / 78, cz * 2.6), rib = 1 - Math.abs(noise(cx * g * 1.7, y / 190 + 4, cz * g * 1.7)) * 2;   // svislé pilíře
    const mid = noise(cx * g * 2.6, y / 21, cz * g * 2.6), fine = noise(cx * 34, y / 6.5, cz * 34);
    const t = y / 23 + big * 0.9, step = t - Math.floor(t), shelf = smooth(0.0, 0.16, step) * (1 - 0.55 * smooth(0.16, 1, step));   // lavice: ostrý výstupek, pak ústup
    let r = W.RW + 4 - 7.5 * big - 5 * Math.max(0, rib) - 3.2 * mid - 1.1 * fine - 4.2 * shelf;
    // nad 95 m se stěna sklání dovnitř ke stropu, do hloubky se mírně rozšiřuje
    r -= 26 * smooth(88, W.ceil, y) ** 1.4 * 3.6; r += 14 * smooth(-20, -200, y);
    let keep = 0;
    for (const o of openings) { const h = holeAt(o, th, y); if (h < 5) keep = Math.max(keep, 1 - smooth(1.2, 5, h)); }
    r += (W.RW + 0.6 - r) * keep;
    for (const q of near.get(((Math.round(th / 3) % 120) + 120) % 120) || []) if (y > q[2] - 3 && y < q[2] + 13 && Math.abs(dth(th, q[0])) < 2.2) { const lim = q[1] + 0.9 + Math.max(0, 1.5 - Math.abs(y - q[2] - 5) * 0.1); if (r < lim) r = lim; }
    return r;
  }

  // --- průřez tunelu: pro vzorek pásu vrací polovinu šířky a výšku vnitřku (podkova: svislé boky přecházejí v klenbu) ---
  function tube(r, i) {
    const s = r.s[i], hw = r.hw[i];
    if (r === main) {
      const z = zoneOf(s), hall = z === 'sin' ? Math.min(smooth(S.wall - 4, S.wall + 16, s), 1 - smooth(S.wall + 84, S.wall + 112, s)) : 0;   // síň Pendrekárna
      if (z === 'reka') return null;                                          // kaňon řeky má vlastní průřez (river.js)
      return { w: hw + 1.1 + 9 * hall, h: 8.6 + 10 * hall };
    }
    return { w: hw + 0.9, h: r === adit ? 7.4 : 7.6 };
  }
  // leží bod uvnitř tunelu pásu r (kolem vzorku i)? grow = zvětšení průřezu
  function inTube(r, x, y, z, grow = 0) {
    let b = -1, m = 1e9; for (let i = 0; i < r.segs; i++) { const d = (r.px[i] - x) ** 2 + (r.pz[i] - z) ** 2 + 4 * (r.py[i] - y) ** 2 * (y < r.py[i] ? 1 : 0.1); if (d < m) { m = d; b = i; } }
    if (b < 0 || m > 900 || !buried(r, b)) return false;
    const T = tube(r, b); if (!T) return false;
    const dx = x - r.px[b], dz = z - r.pz[b], l = Math.hypot(r.tx[b], r.tz[b]), along = (dx * r.tx[b] + dz * r.tz[b]) / l; if (Math.abs(along) > 2.4) return false;
    const u = Math.abs((dx * -r.tz[b] + dz * r.tx[b]) / l) / (T.w + grow), v = (y - r.py[b]) / (T.h + grow);
    return v > -0.12 && (v < 0.35 ? u < 1 : u * u + ((v - 0.35) / 0.65) ** 2 < 1);
  }
  const at = (r, s, d = 0, h = 0) => { r.at(s, d, D); return [D.x, D.y + h, D.z]; };
  const edge = (r, i, side, out = 0, up = 0) => [r.px[i] + r.rx[i] * (r.hw[i] + out) * side, r.py[i] + r.ry[i] * (r.hw[i] + out) * side + up, r.pz[i] + r.rz[i] * (r.hw[i] + out) * side];
  return { W, S, track, main, adit, ledge, inner, long, zoneOf, buried, rAt, dome, inDome, openings, holeAt, wallR, tube, inTube, at, edge, noise, smooth };
}
