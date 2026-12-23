// Síň Pendrekárna: police se zásobami sladkostí a stroje, které vytlačují prameny pendreku až do stropu.
export function buildHall(kit, sh, { tubes, blocked, bear }) {
  const { T, low, put, rand } = kit, q = tubes[0], S = sh.S, pick = (l) => l[Math.floor(rand() * l.length)];
  const key = (s) => 'sin-' + Math.floor(s / 40), lathe = (p, n = low ? 10 : 18) => new T.LatheGeometry(p.map((a) => new T.Vector2(...a)), n);
  const pink = 0xff6f9f, yel = 0xffc93a, white = 0xfff0dc, org = 0xff8f3c, blu = 0x79bff2, mint = 0x7fe0c4, blk = 0x1d1210;
  // blok lékořicové směsi: barva instance obarví světlé vrstvy, černé zůstanou
  const layer = (h, y, c) => { const g = new T.BoxGeometry(1.1, h, 1.1, 1, 1, 1).toNonIndexed().translate(0, y, 0); g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(c), 3)); return g; };
  const cube = (L) => { const G = L.map((a) => layer(...a)), g = kit.mergeGeo(G); g.setAttribute('color', new T.Float32BufferAttribute(G.flatMap((x) => [...x.attributes.color.array]), 3)); return g; };
  const allsort = kit.inst('Tunel bonbony', cube([[0.3, 0.15, 1], [0.2, 0.4, 0.03], [0.3, 0.65, 1]]), 'prsten');
  const jar = kit.inst('Tunel sklenice', lathe([[0, 0], [0.5, 0.02], [0.58, 0.15], [0.58, 0.85], [0.42, 1.02], [0.4, 1.12], [0, 1.12]], low ? 8 : 12), 'medved'), lid = kit.inst('Tunel víčka', lathe([[0.47, 1.06], [0.5, 1.12], [0.47, 1.26], [0, 1.3]], low ? 8 : 12), 'prsten');
  const roll = kit.inst('Tunel kotouče', lathe([[0, 0.16], [0.13, 0.16], [0.2, 0.22], [0.27, 0.13], [0.36, 0.22], [0.45, 0.13], [0.54, 0.22], [0.63, 0.13], [0.72, 0.2], [0.8, 0], [0.72, -0.2], [0, -0.16]], low ? 12 : 22), 'tunel');
  const T0 = (s) => q.at(q.kOf(s - q.s0)), yawOf = (o, side) => Math.atan2(-o.C[3] * side, -o.C[4] * side);
  const put3 = (geo, mat, col, o, side, k) => { const m = new T.Matrix4().makeRotationY(yawOf(o, side)).setPosition(...o.base); put(mat, geo.applyMatrix4(m), { color: col, key: k, name: 'Tunel ' + k }); };

  // stupňovitá police: tři patra podél stěny
  function shelf(s, side, len = 9) {
    const o = T0(s), k = key(s), x0 = o.hw + 4.6; if (o.w < x0 + 3) return; o.base = q.place(o, side * x0, -0.05); const inn = (dx, y, dz) => q.place(o, side * (x0 + dx), y).map((v, m) => v + (m === 0 ? o.C[6] : m === 2 ? o.C[7] : 0) * dz);
    for (let r = 0; r < 3; r++) { const y = 0.9 + r * 1.75, d = r * 1.35; put3(new T.BoxGeometry(len, 0.28, 1.9).translate(0, y, -d), 'prsten', [0x7a3a2c, 0x8a4632, 0x7a3a2c][r], o, side, k); put3(new T.BoxGeometry(len + 0.1, 0.34, 0.16).translate(0, y, -d + 0.98), 'prsten', [yel, pink, white][r], o, side, k);
      for (const e of [-1, 0, 1]) put3(new T.CylinderGeometry(0.17, 0.17, y, 8).translate(e * (len / 2 - 0.4), y / 2, -d + 0.4), 'tunel', 0x2c1a16, o, side, k);
      let z = -len / 2 + 0.7; const kind = (r + (side > 0 ? 1 : 0) + Math.floor(s / 9)) % 3; while (z < len / 2 - 0.5) { const yaw = yawOf(o, side) + (rand() - 0.5) * 0.5, p = inn(d, y + 0.15, z), kk = 'sin' + Math.floor(s / 40);
        if (kind === 0) { const c = pick([pink, yel, white, org, blu]), n = rand() < 0.6 ? 2 : 1; for (let h = 0; h < n; h++) allsort({ p: [p[0], p[1] + h * 0.83, p[2]], yaw: yaw + h * 0.4, s: 1, color: h ? pick([pink, yel, white, org]) : c, key: kk }); z += 1.35; }
        else if (kind === 1) { const c = pick([0xff6f98, 0xffb23a, 0xffe2a0, 0x8ff0d4]); jar({ p, s: 1.05, color: c, key: kk }); lid({ p, s: 1.05, color: blk, key: kk }); z += 1.4; }
        else { roll({ p: [p[0], p[1] + 0.8, p[2]], yaw, pitch: Math.PI / 2 - 0.18, s: 1, color: 0x3a2420, key: kk }); z += 1.65; } } }
    kit.lamp(inn(-0.6, 5.4, 0), { color: 0xffb45a, r: 11, power: 0.7, halo: 0 });
  }
  // stroj na pendrek: kotel z fondánu s pecí, nahoře trysky a svazek pramenů stočený do stropu
  function machine(s, side, col) {
    const o = T0(s), k = key(s), x = o.hw + 6.2; if (o.w < x + 2.6) return; o.base = q.place(o, side * x, -0.05); const add = (g, m, c) => put3(g, m, c, o, side, k);
    add(lathe([[0, 0], [3.1, 0], [3.2, 0.3], [2.9, 0.6], [2.5, 0.8]]), 'tunel', 0x2c1a16);
    add(lathe([[2.5, 0.7], [2.95, 1.2], [3.1, 2.2], [3.0, 3.3], [2.5, 4.1], [1.6, 4.6], [1.35, 5]]), 'prsten', col);
    for (const [y, r] of [[1.25, 3.0], [3.25, 3.05], [4.6, 1.75]]) add(new T.TorusGeometry(r, 0.2, 8, low ? 14 : 24).rotateX(Math.PI / 2).translate(0, y, 0), 'prsten', yel);
    add(lathe([[1.3, 4.95], [1.75, 5.2], [1.75, 5.7], [1.2, 6]]), 'tunel', 0x2c1a16);
    // pec s mřížkou a ozubené kolo
    add(new T.CircleGeometry(0.95, 20).translate(0, 2.2, 3.12), 'glow', 0xffa030); add(new T.TorusGeometry(1.02, 0.2, 8, 22).translate(0, 2.2, 3.1), 'tunel', 0x2c1a16); for (const e of [-0.45, 0, 0.45]) add(new T.BoxGeometry(0.1, 1.8, 0.1).translate(e, 2.2, 3.2), 'tunel', 0x2c1a16);
    for (const e of [-1, 1]) { const g = [new T.CylinderGeometry(0.8, 0.8, 0.25, 16)]; for (let t = 0; t < 8; t++) g.push(new T.BoxGeometry(0.3, 0.25, 0.34).translate(0.9, 0, 0).rotateY(t * Math.PI / 4)); add(kit.mergeGeo(g).rotateX(Math.PI / 2).translate(e * 2.35, 3.6, 2.2), 'prsten', e > 0 ? white : org); }
    const top = o.c + o.H * Math.sqrt(1 - (x / o.X) ** 2), axis = []; for (let y = 5.7; y < top + 0.6; y += 0.8) axis.push(q.place(o, side * (x - 0.9 * Math.sin((y - 5.7) / (top - 5.7) * Math.PI) * 0.4), y));
    kit.rope(axis, 0.95, { strands: 5, pitch: 8, sides: low ? 5 : 7, step: 0.7 }).forEach((g, m) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) / 6); put(m === 2 ? 'prsten' : 'tunel', g, { color: m === 2 ? 0xe0213f : 0x3a2620, key: k, name: 'Tunel ' + k }); });
    const e = axis[axis.length - 1]; put('prsten', new T.TorusGeometry(1.35, 0.42, 8, 20).rotateX(Math.PI / 2).translate(e[0], top - 0.45, e[2]), { color: pink, key: k, name: 'Tunel ' + k });
    kit.lamp(q.place(o, side * (x - 4.2), 2.4), { color: 0xffa040, r: 13, power: 1, halo: 2.4 }); kit.lamp(q.place(o, side * (x - 3), 8.5), { color: 0xffc070, r: 12, power: 0.6, halo: 0 });
  }
  const a = S.wall;
  for (const [f, s, side, c] of [['m', 30, 1, pink], ['p', 42, 1], ['p', 53, 1], ['m', 64, 1, mint], ['p', 75, 1], ['p', 24, -1], ['m', 36, -1, white], ['p', 48, -1], ['p', 59, -1], ['m', 71, -1, org], ['p', 82, -1]]) f === 'm' ? machine(a + s, side, c) : shelf(a + s, side);
  // řada medvídků vysoko pod klenbou
  for (const [s, x] of [[26, 0], [44, -5], [60, 5], [78, 0]]) { const o = T0(a + s), top = o.c + o.H * Math.sqrt(1 - (x / o.X) ** 2), y = top - 4.2; const p = q.place(o, x, y); if (!blocked(p, 1.6)) bear(p, 2.1, pick([0xffc84a, 0xff7fae, 0xffe6b0]), Math.atan2(o.C[6], o.C[7]) + Math.PI, key(a + s), 3, { r: 22, power: 0.9 }); }
}
