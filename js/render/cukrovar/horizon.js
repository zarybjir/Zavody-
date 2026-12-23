// Okolí cukrovaru: fotografické panorama cukrových hor (360°) a duny z krystalového cukru kolem haly.
export function buildHorizon(kit, y0) {
  const { T, low, tex, patch, make, mesh, track } = kit, pano = tex['c-panorama'] || null;
  if (pano) {
    pano.wrapT = T.ClampToEdgeWrapping;
    const half = 30.47, pos = [], uv = [], idx = [], N = 48, E = [-60, -29, -15, 0, 15, 29, 45, 65, 90];   // výškové úhly řad
    E.forEach((e, j) => { for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2 - Math.PI, r = e * Math.PI / 180; pos.push(700 * Math.cos(r) * Math.cos(a), 700 * Math.sin(r), 700 * Math.cos(r) * Math.sin(a)); uv.push(i / N, (e + half) / (2 * half)); if (j && i) { const p = (j - 1) * (N + 1) + i - 1, q = p + N + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); } } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const sky = mesh(g, patch(new T.MeshBasicMaterial({ map: pano, side: T.DoubleSide, depthWrite: false, fog: false }), 'obzor', { vert: 'transformed+=cameraPosition;', color: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.24,.58),.85*smoothstep(1.,1.9,vTex.y));' }), 'Obzor');
    sky.frustumCulled = false; sky.renderOrder = -50; sky.receiveShadow = false;
  }
  // duny: pod silnicí a uvnitř haly zůstává rovina, dál se zvedají
  const H = track.def.cukrovar.hall, n = low ? 34 : 64, W = 1500, D = 1240, X0 = -810, Z0 = -620, g = new T.PlaneGeometry(W, D, n, n).rotateX(-Math.PI / 2).translate(X0 + W / 2, 0, Z0 + D / 2), p = g.attributes.position, ribs = track.ribs.filter((r) => !r.ramp);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = Math.max(H.x0 - x, x - H.x1, H.z0 - z, z - H.z1);
    const ridge = (u) => { const f = u - Math.floor(u); return f < 0.7 ? sm(0, 0.7, f) : 1 - sm(0.7, 1, f); };
    let h = sm(6, 90, q) * (18 * ridge(x * 0.0061 + z * 0.0023 + 0.35 * Math.sin(z * 0.011)) + 9 * ridge(z * 0.0127 - x * 0.0041 + 0.3 * Math.sin(x * 0.017)) + 26 * sm(190, 520, q));
    for (const r of ribs) for (let k = 0; k < r.n; k += 5) { const d = Math.hypot(r.px[k] - x, r.pz[k] - z); if (d < 62) h = Math.min(h, Math.max(0, r.py[k] - 9 - y0) + Math.max(0, d - 34) * 0.35); }
    p.setY(i, q < 0 ? y0 - 5 : y0 - 0.4 + h); }
  g.computeVertexNormals(); g.setAttribute('color', new T.BufferAttribute(new Float32Array(p.count * 3).fill(1).map((v, i) => [0.47, 0.42, 0.44][i % 3]), 3));
  mesh(g, kit.mats.sugar, 'Duny');
}
