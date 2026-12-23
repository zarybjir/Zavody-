// Dóm: elipsoidní síň, kde štola přejíždí hlavní tunel. Osa obručí běží po směru hlavní trati, takže prstence jsou z jízdy
// soustředné jako v náhledu k5; dole žhne karamelové jezírko, obě silnice vedou jako mosty na pendrekových nosnících.
export function buildDome(kit, sh, { parts, tubes, pMain, pAdit, pDome, clipped, lip, melt, smoothLine, ring, blocked, bear, dark }) {
  const { T, low } = kit, put = (m, g, o) => { if (o.long) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) / o.long); } kit.put(m, g, o); }, D = sh.dome, k = sh.main.index(D.sMain), l = Math.hypot(sh.main.tx[k], sh.main.tz[k]), t = [sh.main.tx[k] / l, sh.main.tz[k] / l], n = [-t[1], t[0]], lake = D.y - 13, key = 'dom', name = 'Tunel dom';
  const at = (q, f, inset = 0) => { const g = Math.sqrt(Math.max(0, 1 - (q / D.R) ** 2)), x = (D.R - inset) * g * Math.cos(f), y = (D.ry - inset) * g * Math.sin(f); return [D.x + t[0] * q + n[0] * x, D.y + y, D.z + t[1] * q + n[1] * x]; };

  // ---------- plášť, lemy otvorů a prstence ----------
  const nu = low ? 56 : 64, nv = low ? 28 : 30, cuts = clipped(pDome, nu, nv, (i, j) => { const q = D.R * Math.sin((j / nv - 0.5) * 3.08), p = at(q, i / nu * Math.PI * 2 - Math.PI / 2); return { p, uv: [D.R * Math.asin(q / D.R) / 8.5, i / nu * 9], c: dark(...p) }; }, { mat: 'tunel', key: () => key, closed: true, keep: (i, j) => at(0, (i + 0.5) / nu * Math.PI * 2 - Math.PI / 2)[1] * 0 + D.y + D.ry * Math.cos((j / nv - 0.5) * 3.08) * Math.sin((i + 0.5) / nu * Math.PI * 2 - Math.PI / 2) > lake - 2.5 });
  void cuts; const hems = [];
  // lem kolem vyústění každé trubky: průnik trubky s dómem promítnutý na roztavený povrch; mizí v něm konce prstenců
  for (const q of [pMain, pAdit]) { const kD = q === pMain ? pMain.kOf(D.sMain - pMain.s0) : q.kOf(D.sAdit - q.s0); for (const d of [-1, 1]) { let run = []; const N = low ? 40 : 56, F = parts.filter((e) => e.kind === 'tube' && e !== q);
    const flush = () => { if (run.length > 6) { const L = smoothLine(kit.resample(run, 1), 3); hems.push(L); lip(L, 1.05, { key, seed: kD + d * 5, rough: 0.42 }); } run = []; };
    for (let i = 0; i <= N; i++) { let k = kD, p = null; const w = (x) => q.wall(q.at(x), i / N); while (k > 1 && k < q.n - 2 && pDome.F(...w(k)) < 0) k += d * 0.5; let lo = k - d * 0.5, hi = k; for (let m = 0; m < 6; m++) { const x = (lo + hi) / 2; pDome.F(...w(x)) < 0 ? lo = x : hi = x; } p = w(hi).slice(0, 3); const o = melt(p, 1); if (o) p = o.p; if (blocked(p, 1.2) || F.some((e) => e.F(...p) < 0.3)) flush(); else run.push(p); } flush(); } }
  const cols = [0xffd634, 0xff6f9f, 0xfff8ec, 0xffd634, 0xff6f9f, 0xfff8ec, 0xffd634, 0xff6f9f, 0xfff8ec], O = { C: [D.x, D.y, D.z, n[0], n[1], 0, t[0], t[1]], c: 0 };
  [-32.4, -29.5, -24, -17.5, -10.5, -3.5, 3.5, 10.5, 17.5, 24, 29.5, 32.4].forEach((q, m) => { const g = Math.sqrt(1 - (q / D.R) ** 2), dip = Math.asin(Math.max(-1, (lake - D.y) / (D.ry * g))), o = { ...O, C: [D.x + t[0] * q, D.y, D.z + t[1] * q, n[0], n[1], 0, t[0], t[1]] }; ring(pDome, (a) => at(q, dip + (Math.PI - 2 * dip) * a), o, 0.78, cols[m % cols.length], key, low ? 34 : 48, 0.5, (p) => blocked(p, 0.95) && blocked([p[0], p[1] - 0.75, p[2]], 0.95), Math.abs(q) > 28 && Math.abs(q) < 31 && q > 0, hems); });

  // ---------- karamelové jezírko ----------
  const RL = D.R * Math.sqrt(1 - ((lake - D.y) / D.ry) ** 2) + 0.6;
  kit.mats.karamel = kit.abyssal(new T.MeshPhongMaterial({ vertexColors: true, map: kit.mats.road.map, shininess: 90, specular: 0xffd9a0 }), { key: 'karamel', pars: 'float kw(vec2 p){ return sin(p.x+1.7*sin(p.y*.7+uTime*.25))+sin(p.y*1.3-1.4*sin(p.x*.8-uTime*.2)); }\n',
    frag: 'vec2 kp=vAirP.xz*.30; float k0=kw(kp+vec2(uTime*.05,0.)), k1=kw(kp*2.3+k0*.6); float kv=smoothstep(-1.6,2.2,k0+.5*k1); outgoingLight=outgoingLight*.25+mix(vec3(.55,.13,.008),vec3(1.05,.50,.07),kv)+vec3(1.,.72,.25)*pow(max(0.,1.-abs(k0+.35*k1)*1.6),4.)*.35;' });
  put('karamel', kit.sheet(low ? 24 : 40, 6, (u, v) => { const a = u * Math.PI * 2; return [D.x + Math.cos(a) * RL * v, lake, D.z + Math.sin(a) * RL * v]; }, { uv: (u, v, p) => [p[0] / 12, p[2] / 12] }), { color: 0xc87a28, key, name });
  for (let m = 0; m < 7; m++) { const a = m / 7 * 6.283, r = m ? RL * 0.62 : 0; kit.lamp([D.x + Math.cos(a) * r, lake + 2.5, D.z + Math.sin(a) * r], { color: 0xff9a30, r: 25, power: 0.8, halo: 0 }); }
  // salmiakové krystaly na břehu
  const cr = kit.inst('Tunel krystaly', kit.mergeGeo([new T.CylinderGeometry(0.5, 0.42, 2.2, 6, 1).translate(0, 1.1, 0), new T.ConeGeometry(0.5, 0.9, 6, 1).translate(0, 2.65, 0)].map((g) => { const q = g.toNonIndexed(); q.computeVertexNormals(); return q; })), 'crystal');
  for (let m = 0; m < 15; m++) { const a = m / 15 * 6.283 + kit.rand() * 0.2, r = RL - 1.2; for (let c = 0; c < 4; c++) { const b = kit.rand() * 6.283, d = c ? 1.3 : 0; cr({ p: [D.x + Math.cos(a) * r + Math.cos(b) * d, lake - 0.4, D.z + Math.sin(a) * r + Math.sin(b) * d], s: (c ? 0.7 : 1.5) * (0.8 + kit.rand() * 0.6), yaw: b, pitch: c ? 0.45 : 0.1, color: 0xfff2dc, key }); } if (m % 3 === 0) kit.halo([D.x + Math.cos(a) * r, lake + 2, D.z + Math.sin(a) * r], 4, 0xffe2b0, 0.35); }

  // světlo na konci přímé galerie (k5): trs vysokých modrých krystalů u zadní stěny, přesně v ose příjezdu
  { const e = sh.main.index(D.sMain - 95), f = sh.main.index(D.sMain - 60), dx = sh.main.px[f] - sh.main.px[e], dz = sh.main.pz[f] - sh.main.pz[e], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, ax = sh.main.px[e] - D.x, az = sh.main.pz[e] - D.z, h = ax * ux + az * uz, R = RL - 2.2, w = -h + Math.sqrt(Math.max(0, h * h - ax * ax - az * az + R * R)), c = [D.x + ax + ux * w, lake, D.z + az + uz * w];
    for (const [a, s, lean] of [[0, 4.6, 0.05], [-3.4, 3.5, 0.12], [3.3, 3.8, 0.12], [-6.4, 2.6, 0.2], [6.2, 2.7, 0.2], [1.6, 2.4, 0.3]]) { const p = [c[0] - uz * a - ux * Math.abs(a) * 0.35, lake - 0.6, c[2] + ux * a - uz * Math.abs(a) * 0.35]; if (blocked([p[0], p[1] + 2.5 * s, p[2]], 2)) continue; cr({ p, s, yaw: a, pitch: lean, color: 0x59b4ff, key }); }
    kit.lamp([c[0] - ux * 4, D.yMain + 5, c[2] - uz * 4], { color: 0x4aa8ff, r: 26, power: 1.7, halo: 0 }); kit.halo([c[0] - ux, D.yMain + 4, c[2] - uz], 11, 0x4aa8ff, 0.7); }

  // ---------- mosty: deska a pendrekový nosník ----------
  let beam = null; for (const q of [pMain, pAdit]) {
    const on = []; for (let j = 0; j < q.n - 1; j++) { const o = q.at(j); if (pDome.F(o.C[0], o.C[1] + (q === pMain ? 0 : -1), o.C[2]) < (q === pMain ? 0.9 : 2.5)) on.push(j); }
    // most štoly pokračuje, dokud pod ním zeje trychtýř hlavního tunelu, a konec zajede 4 m do stěny
    let j0 = on[0], j1 = on[on.length - 1]; if (q === pAdit) { const open = (j) => { const o = q.at(j), m = pMain.loc(o.C[0], o.C[1], o.C[2]); if (m && m.y < 4) return false; return [-1, 0, 1].some((x) => [-0.9, -2.3].some((y) => pMain.F(...q.place(o, x * (o.hw + 0.9), y)) < 0.5 || pDome.F(...q.place(o, x * (o.hw + 0.9), y)) < 0.5)); }, step = (d, e) => { let j = e; for (let k = e, dry = 0; k > 1 && k < q.n - 2 && dry < 4; k += d) if (open(k)) { j = k; dry = 0; } else { dry += Math.abs(q.s[k] - q.s[k - 1]); if (dry < 4.5) j = k; } return j; }; j1 = step(1, j1); j0 = step(-1, j0); }
    if (q === pAdit) beam = [j0, j1]; const list = []; for (let j = j0; j <= j1; j++) list.push(q.at(j));
    const prof = q === pMain ? [[1, 0.55, 0.05], [1, 0.72, -0.6], [1, 0.2, -1.25], [0.45, 0, -1.6]] : [[1, 0.5, 0.05], [1, 0.85, -0.3], [1, 0.9, -0.75], [1, 0.6, -1.2], [0.86, 0, -1.65], [0.5, 0, -2.15], [0.16, 0, -2.35]], P = [...prof.map((a) => a), ...prof.slice().reverse().map(([a, b, c]) => [-a, -b, c])];
    put('tunel', kit.sheet(list.length - 1, P.length - 1, (u, v, i, j) => { const o = list[i], [a, b, c] = P[j], e = q === pAdit ? Math.min(1, (list.length - 1 - i) / 9) : 1; return q.place(o, o.hw * a + b * (0.75 + 0.25 * e), c * (0.6 + 0.4 * e)); }, { uv: (u, v) => [v * 2.1, u * list.length * 0.06] }), { color: 0x1c1311, key, name });
    // most štoly je zespodu čistý: jen lesklý oblý lem po obou hranách
    if (q === pAdit) for (const x of [-1, 1]) put('litina', kit.tube(list.map((o) => q.place(o, x * (o.hw + 0.62), -0.95)), (s, t) => 0.42 * Math.min(1, 0.2 + (1 - t) * 9), { sides: low ? 6 : 10, color: 0x3a2822 }), { key, name, long: 6 });
    else for (const x of [-4.4, 4.4]) for (const g of kit.rope(list.map((o) => q.place(o, x, -2)), 1, { strands: 3, pitch: 9, sides: 5, step: 1.8 })) put('litina', g, { color: 0x241814, key, name, long: 6 });
    // sloupy hlavního mostu: točený pendrek z jezírka
    if (q === pMain) for (const f of [0.28, 0.72]) { const o = list[Math.floor(list.length * f)]; for (const x of [-4.4, 4.4]) { const p = q.place(o, x, -1.6); kit.rope([p, [p[0], (p[1] + lake) / 2, p[2]], [p[0], lake - 0.5, p[2]]], 1.35, { strands: 3, pitch: 7, sides: low ? 6 : 8, step: 1.2 }).forEach((g, m) => put('prsten', g, { color: [0x2a1814, 0xff6f9f, 0xfff8ec][m], key, name })); put('prsten', new T.TorusGeometry(1.7, 0.5, 8, 18).rotateX(Math.PI / 2).translate(p[0], lake + 0.2, p[2]), { color: 0xffd634, key, name }); } }
  }

  // ---------- velké lucerny na dlouhých lanech ----------
  const bearCols = [0xff6f98, 0xffd634, 0xffe9c8, 0xff6f98, 0xffd634]; let c = 0;
  for (const [q, x, y, s] of [[-13, -14, 45.5, 2.3], [5, 15, 47.5, 2.6], [18, 8, 52, 2.2], [-6, 19, 42, 2], [16, -17, 43.5, 2.2], [-20, 6, 53, 2.1], [1, -20, 53, 2.2]]) {
    const p = [D.x + t[0] * q + n[0] * x, y, D.z + t[1] * q + n[1] * x]; if (blocked(p, 0.5 * s) || Array.from({ length: 12 }, (_, m) => blocked([p[0], y + m * 1.8, p[2]], 0.4)).some(Boolean)) continue;
    const top = D.y + D.ry * Math.sqrt(1 - (q * q + x * x) / D.R ** 2); bear(p, s, bearCols[c++ % 5], Math.atan2(t[0], t[1]) + Math.PI, key, top - y - 0.9 * s, { r: 24, power: 0.9, halo: 2 * s });
  }
  // zadní stěna dómu žhne modře jako světlo východu na konci tunelu (k5), přední zůstává teplá
  for (const [q, x, y] of [[-20, -20, 2], [-20, 20, 4], [0, -27, 6], [0, 27, 6], [20, -20, 4], [20, 20, 2], [-12, 0, 19], [12, 0, 19]]) kit.lamp([D.x + t[0] * q + n[0] * x, D.y + y, D.z + t[1] * q + n[1] * x], q > 0 ? { color: 0x4aa4ff, r: 26, power: 1.1, halo: 0 } : { color: 0xffb468, r: 24, power: 0.75, halo: 0 });
  kit.lamp([D.x, D.y + 19, D.z], { color: 0xffb870, r: 26, power: 0.6, halo: 0 }); void tubes;
  return beam;   // rozsah vzorků štoly, pod kterými je nosník
}
