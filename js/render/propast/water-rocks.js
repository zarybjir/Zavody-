// Kameny vodopádů: římsa s převisem kolem pramene a lavice, přes které stupňovitá voda přepadá. Každý kus je záplata stěny
// vyboulená do propasti: okraje mizí za povrchem skály, takže nikde nelevituje a navazuje na její vrásy.
const RAD = Math.PI / 180;
// řezy: [výška od hrany, podíl vysunutí]; pata lavice sbíhá dlouho do skály, ať z dálky nepůsobí jako prkno ve vzduchu
const SHELF = [[-34, 0], [-27, 0.16], [-20, 0.36], [-13, 0.6], [-7.5, 0.82], [-3, 0.96], [-0.7, 1], [0, 0.92], [0.15, 0.6], [0.3, 0.25], [0.6, 0]];
const HOOD = [[-0.3, 0], [0, 0.6], [1, 0.95], [4, 1], [9, 0.78], [16, 0.4], [24, 0]];

// záplata: front = poloměr čela, w = polovina šířky u hrany, dip = o kolik boky převisu klesají; ploché fasety jako okolní skála
function patch(kit, sh, th, y, front, w, rows, dip, seed) {
  const wall = sh.rockR || sh.wallR, tile = 20, nu = kit.low ? 9 : 14, back = wall(th, y), sink = 2.2, n1 = (a, b) => sh.noise(seed + a, b, 2.3);
  const col = Array.from({ length: nu + 1 }, (_, i) => n1(i * 7.7, 9.1)), skew = 0.25 * n1(3.1, 0.5);           // každý sloupec skály má vlastní vysunutí a délku
  const g = kit.sheet(nu, rows.length - 1, (u, _, i, j) => {
    const x = u * 2 - 1, [h, k] = rows[j], c = col[i], n = n1(x * 1.6 + 40, h * 0.17), W = w * (1 + 0.3 * n1(x > 0 ? 5 : 9, h * 0.06) + (dip ? 0 : 0.03 * Math.min(0, h + 2)));
    const t = th + (x + skew * (1 - x * x) + 0.05 * c) * W / 165 / RAD, side = Math.max(0, 1 - Math.abs(x) ** 2.2) ** 0.55, off = Math.min(1, Math.max(0, Math.abs(x) * W - w * 0.36) / 2.5);   // uprostřed, kudy teče voda, je čelo rovné
    const yy = y + h * (1 + 0.45 * c * (h < -1 || h > 1 ? 1 : 0)) - dip * Math.abs(x) ** 2 + off * (h > -1 && !dip ? 0.8 * c - 0.5 : 0), base = wall(t, yy) + sink;
    const r = base + (front + off * (1.7 * c + 1.3 * n) * (k > 0.7 ? 1 : 0.6) - base) * k * side; return [r * Math.cos(t * RAD), yy, r * Math.sin(t * RAD)];
  }, { uv: (u, v, q) => { const j = Math.round(v * (rows.length - 1)); return [(u * 2 * w + seed) / tile, (q[1] + (dip ? 1 : -1) * rows[j][1] * (back - front) * (rows[j][0] > -0.8 && !dip ? -1 : 0.8)) / tile]; } });
  kit.put('skala', sh.facet(g, 0.7, true), { key: 'voda', name: 'Kameny vodopádů' });   // stejná skála jako okolní stěna
}

export function lipRocks(kit, sh, f, steps) {
  for (const s of steps) {
    patch(kit, sh, f.th, s.y, s.r + 0.9, s.top ? f.w * 0.85 + 3 : f.w * 1.05 + 4, SHELF, 0, f.th + s.y);
    if (s.top) patch(kit, sh, f.th + 0.6, s.y + 3.4 + f.w * 0.16, s.r + 2.4, f.w * 0.95 + 5, HOOD, 1.6, f.th * 1.7 - s.y);
  }
}
