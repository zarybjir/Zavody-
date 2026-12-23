// Kameny vodopádů: římsa s převisem kolem pramene a lavice, přes které stupňovitá voda přepadá. Každý kus je záplata stěny
// vyboulená do propasti: okraje mizí za povrchem skály, takže nikde nelevituje a navazuje na její vrásy.
const RAD = Math.PI / 180;
// řezy: [výška od hrany, podíl vysunutí]; lavice je mohutný skalní blok, který se teprve hluboko dole vrací do stěny
const SHELF = [[-66, 0], [-52, 0.4], [-39, 0.74], [-26, 0.92], [-13, 0.99], [-4, 1], [-0.7, 1], [0, 0.93], [0.15, 0.6], [0.3, 0.25], [0.6, 0]];
const HOOD = [[0.4, 0], [0, 0.7], [0.5, 0.97], [3.5, 1], [8, 0.86], [15, 0.5], [25, 0]];   // převis vystupuje před vodu: proud vytéká zpod jeho tmavého okraje

// vzor skály měřený po povrchu plátu (nu sloupců): u po obvodu řezu od středu, v po délce sloupce, takže se na bocích ani na spodku nenatáhne;
// vršek od řady top nahoru zůstává podle facet. Odvrácené boky a spodek ztmavnou do fialova jako u pilířů stěny.
export function arcUv(facet, g, nu, k, seed, top = 0, tma = 0.5) {
  const P = g.attributes.position, t = g.attributes.uv, n = nu + 1, nv = P.count / n - 1, d = (a, b) => Math.hypot(P.getX(a) - P.getX(b), P.getY(a) - P.getY(b), P.getZ(a) - P.getZ(b)) / 31, mid = nu >> 1, up = P.getY(nv * n + mid) > P.getY(mid) ? 1 : -1;
  for (let j = 0; j <= nv; j++) { let s = 0; const row = [0]; for (let i = 1; i <= nu; i++) row.push(s += d(j * n + i, j * n + i - 1)); for (let i = 0; i <= nu; i++) t.setX(j * n + i, row[i] - row[mid] + seed * 0.37); }
  for (let i = 0; i <= nu; i++) { let s = P.getY(top * n + i) / 31; for (let j = top; j <= nv; j++) { if (j > top) s += up * d(j * n + i, (j - 1) * n + i); t.setY(j * n + i, s + seed * 0.61); } }
  const q = g.toNonIndexed(), uv = q.attributes.uv.clone(), S = q.attributes.normal.clone(), f = facet(q, k, true, seed), p = f.attributes.position, w = f.attributes.uv, C = f.attributes.color, clip = (x) => Math.min(1, Math.max(0, x));
  for (let i = 0; i < p.count; i += 3) { const e = (m, a) => p.getComponent(i + m, a) - p.getComponent(i, a), nx = e(1, 1) * e(2, 2) - e(1, 2) * e(2, 1), ny = e(1, 2) * e(2, 0) - e(1, 0) * e(2, 2), nz = e(1, 0) * e(2, 1) - e(1, 1) * e(2, 0), steep = ny / (Math.hypot(nx, ny, nz) || 1) < 0.7;
    for (let j = i; j < i + 3; j++) { const x = p.getX(j), z = p.getZ(j), dark = tma * clip(Math.max((Math.abs(S.getZ(j) * x - S.getX(j) * z) / Math.hypot(x, z) - 0.5) / 0.5, (-S.getY(j) - 0.2) / 0.6));   // stín podle hladkých normál: přechází plynule, bez ostrých plošek
      if (steep) w.setXY(j, uv.getX(j), uv.getY(j)); C.setXYZ(j, C.getX(j) * (1 - 0.9 * dark), C.getY(j) * (1 - 1.1 * dark), C.getZ(j) * (1 - 0.6 * dark)); } }
  return f;
}

// záplata: front = poloměr čela, w = polovina šířky u hrany, dip = o kolik boky převisu klesají; ploché fasety jako okolní skála
function patch(kit, sh, th, y, front, w, rows, dip, seed) {
  const wall = sh.rockR || sh.wallR, nu = kit.low ? 9 : 14, sink = 2.2, n1 = (a, b) => sh.noise(seed + a, b, 2.3);
  const col = Array.from({ length: nu + 1 }, (_, i) => n1(i * 7.7, 9.1)), skew = 0.25 * n1(3.1, 0.5);           // každý sloupec skály má vlastní vysunutí a délku
  const g = kit.sheet(nu, rows.length - 1, (u, _, i, j) => {
    const x = u * 2 - 1, [h, k] = rows[j], c = col[i], n = n1(x * 1.6 + 40, h * 0.17), W = w * (1 + (dip ? 0.3 : 0.1) * n1(x > 0 ? 5 : 9, h * 0.06) + 0.016 * Math.min(0, h + 38));
    const t = th + (x + skew * (1 - x * x) + 0.05 * c) * W / 165 / RAD, side = Math.max(0, 1 - Math.abs(x) ** (dip ? 2.2 : 3.4)) ** 0.5, off = Math.min(1, Math.max(0, Math.abs(x) * W - w * 0.36) / 2.5);   // uprostřed, kudy teče voda, je čelo rovné
    const yy = y + h * (1 + (dip ? 0.2 : 0.16) * c * (h < -1 || h > 1 ? 1 : 0)) - dip * Math.abs(x) ** 2 + off * (h > -1 && !dip ? 0.8 * c - 0.5 : 0), base = wall(t, yy) + sink;
    const r = Math.min(base + (front + off * (1.7 * c + 1.3 * n) * (k > 0.7 ? 1 : 0.6) - base) * k * side, sh.maxR ? sh.maxR(t, yy) + 0.3 : 1e9); return [r * Math.cos(t * RAD), yy, r * Math.sin(t * RAD)];
  });
  kit.put('skala', arcUv(sh.facet, g, nu, 0.7, seed), { key: 'voda', name: 'Kameny vodopádů' });   // stejná skála jako okolní stěna
}

export function lipRocks(kit, sh, f, steps) {
  for (const s of steps) {
    patch(kit, sh, f.th, s.y, s.r + 0.9, s.top ? f.w * 0.85 + 3 : f.w * 0.9 + 3, SHELF, 0, f.th + s.y);
    if (s.top) patch(kit, sh, f.th + 0.6, s.y + 2.6 + f.w * 0.08, s.r - 2.4, f.w * 0.95 + 5, HOOD, 2.6, f.th * 1.7 - s.y);
  }
}
