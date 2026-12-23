// Koruna věže: zkroucený pendrek pokračuje nad doskokovou plošinou na pěti rozkročených nohách až do výšky 118 m, kolem něj
// ozdobná šroubovice s lucernami a nahoře pruhovaná plošina s vlaječkami. Díky ní je věž vidět z celé propasti; auta
// přistávají pod ní. Nohy stojí mimo doskokový jazyk (úhel thT) i mimo vlásenku na druhé straně temene.
export function buildCrown(kit, sh) {
  const { put, tube, PAL, low } = kit, { W } = sh, T = kit.T, [cx, cz] = W.TC, RAD = Math.PI / 180, Y0 = W.YMESA, Y1 = Y0 + 19, YT = Y0 + 71, key = 'koruna';
  const at = (th, r, y) => [cx + r * Math.cos(th * RAD), y, cz + r * Math.sin(th * RAD)], PITCH = 74, N = 6, turn = (y) => (y - Y1) / PITCH * 360, name = 'Koruna věže', cols = [PAL.red, PAL.black];
  // prameny sloupu; u paty se rozevírají, nahoře mizí pod plošinou
  for (let k = 0; k < N; k++) {
    const pts = []; for (let y = Y1 - 2; y <= YT; y += low ? 5 : 2.6) pts.push(at(k * 60 + turn(y), 9.4 - 5 * Math.max(0, (Y1 + 6 - y) / 8) ** 2, y));
    put(kit.mats.vez ? 'vez' : 'gloss', tube(pts, (s, f) => (7.3 - 1.3 * f) * Math.min(1, 0.35 + s / 9), { sides: low ? 8 : 14, color: cols[k % 2], cap: true, uvLen: 14 }), { key, name });
  }
  // nohy: z obvodu plošiny do sloupu
  [48, 88, 226, 268, 310].forEach((d, k) => {
    const pts = []; for (let i = 0; i <= 14; i++) { const f = i / 14, r = 24.5 - 15 * f ** 1.7, y = Y0 - 2.5 + (Y1 + 4 - Y0) * (1 - (1 - f) ** 1.35); pts.push(at(W.thT + d + 26 * f, r, y)); }
    put(kit.mats.vez ? 'vez' : 'gloss', tube(pts, (s, f) => 2.5 + 2.2 * f, { sides: low ? 8 : 13, color: cols[k % 2], uvLen: 10 }), { key, name });
    kit.lantern(at(W.thT + d - 7, 23.2, Y0 + 2.2), 1.3, { r: 20, power: 1 });
  });
  // srdce: velký jantarový bonbon pod sloupem osvětluje doskok
  put('glow', new T.SphereGeometry(3.6, 18, 12).scale(1, 0.8, 1).translate(cx, Y1 - 4.6, cz), { color: 0xffb640, key, name: 'Srdce věže' }); kit.lamp([cx, Y1 - 7.5, cz], { r: 38, power: 1.15, halo: 11 });
  put('gloss', new T.TorusGeometry(4.2, 1.1, 8, 22).rotateX(Math.PI / 2).translate(cx, Y1 - 2.6, cz), { color: PAL.black, key, name });
  // ozdobná šroubovice: krémový pás s pruhovaným okrajem, shora i zdola
  const turns = 1.9, n = Math.round(turns * 40), RI = 15.5, RO = 22.5, yS = (f) => Y1 + 3 + (YT - Y1 - 12) * f, th = (f) => W.thT + 40 + turns * 360 * f;
  put('road', kit.sheet(n, 2, (u, v) => at(th(u), RI + (RO - RI) * v, yS(u) + 0.02)), { color: PAL.cream, key, uv: 9, name });
  put('candy', kit.sheet(n, 2, (u, v) => at(th(u), RI + (RO - RI) * v, yS(u) - 1.1), { flip: true }), { color: 0x4a3350, key, uv: 5, name });
  for (const [r, f] of [[RO, false], [RI, true]]) for (let i = 0; i < n; i += 2) put('candy', kit.sheet(2, 1, (u, v) => at(th((i + u * 2) / n), r, yS((i + u * 2) / n) - 1.1 * (1 - v)), { flip: !f }), { color: i % 4 ? PAL.black : PAL.yellow, key, name });
  for (const r of [RO - 0.3, RI + 0.3]) { const p = []; for (let i = 0; i <= n; i++) p.push(at(th(i / n), r, yS(i / n) + 0.2)); put('gloss', tube(p, 0.28, { sides: 6, color: PAL.black }), { key, name }); }
  for (let i = 2; i < n; i += 5) kit.lantern(at(th(i / n), RO - 1, yS(i / n) + 1.5), 1.1, { r: 15, power: 0.8 });
  // vrchní plošina
  const RT = 21.5, H = 2.6; put('road', new T.CircleGeometry(RT, low ? 28 : 48).rotateX(-Math.PI / 2).translate(cx, YT + H, cz), { color: PAL.cream, key, uv: 9, name });
  put('candy', new T.CircleGeometry(RT, low ? 28 : 48).rotateX(Math.PI / 2).translate(cx, YT, cz), { color: 0x5a3a56, key, uv: 5, name });
  const M = 36; for (let k = 0; k < M; k++) { const g = new T.CylinderGeometry(RT + 0.5, RT + 0.5, H + 0.5, 3, 1, true, k / M * Math.PI * 2, Math.PI * 2 / M).translate(cx, YT + H / 2, cz); put('candy', g, { color: k % 2 ? PAL.black : PAL.yellow, key, uv: 3, name }); }
  for (const y of [YT + H + 0.25, YT - 0.25]) put('gloss', new T.TorusGeometry(RT + 0.35, 0.42, 7, low ? 28 : 56).rotateX(Math.PI / 2).translate(cx, y, cz), { color: PAL.black, key, name });
  for (let k = 0; k < 8; k++) kit.lantern(at(k * 45 + 10, RT - 1.6, YT + H + 1.8), 1.7, { r: 18, power: 0.9 });
  for (const [d, c] of [[30, PAL.red], [208, PAL.pink]]) {   // vlaječky
    const p = at(d, RT - 3.5, YT + H); put('gloss', new T.CylinderGeometry(0.2, 0.26, 9, 7).translate(p[0], p[1] + 4.5, p[2]), { color: PAL.black, key, name });
    put('candy', kit.sheet(6, 2, (u, v) => { const q = [p[0] + u * 5.2, p[1] + 8.8 - v * 2.8 * (1 - 0.25 * u) - 0.35 * Math.sin(u * 5), p[2] + 0.5 * Math.sin(u * 6)]; return q; }), { color: c, key, name }); put('candy', kit.sheet(6, 2, (u, v) => [p[0] + u * 5.2, p[1] + 8.8 - v * 2.8 * (1 - 0.25 * u) - 0.35 * Math.sin(u * 5), p[2] + 0.5 * Math.sin(u * 6)], { flip: true }), { color: c, key, name });
  }
}
