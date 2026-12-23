// Vše nad vodou: sloupy silnic, točna s ukazatelem cesty, závora zdymadla, vrata a páka krátkého tunelu, loďky; domy a majáky jsou v okoli.js.
import { backAt, POSES } from './tvar.js';
import { PAL, smooth } from '../cukrovar/kit.js';
export function buildHarbour(kit) {
  const { T, low, put, root, track, bay } = kit, A = {}, S = bay.S, main = track.main, on = (r, s, d = 0) => { r.at(s, d, A); return { x: A.x, y: A.y, z: A.z, tx: A.tx, tz: A.tz, yaw: A.yaw }; };
  const post = (x, y0, y1, z, r = 0.7) => { if (y1 - y0 < 1.5) return; put('cane', kit.tube([[x, y0, z], [x, y1, z]], r, { sides: low ? 6 : 9 }), { color: PAL.red }); put('gloss', new T.CylinderGeometry(r * 1.6, r * 1.9, 0.8, low ? 8 : 14).translate(x, y1 - 0.3, z), { color: PAL.cream }); };
  // sloupy: společná trať do moře, cesta břichem do šťávy, cesta po hřbetu na velrybu
  const legs = (r, s0, s1, gap, foot) => { for (let s = s0; s < s1; s += gap) { const i = r.index(s); if (r.gap[i]) continue; for (const o of [-1, 1]) { const p = on(r, s, o * (r.hw[i] - 1.6)), y = foot(p.x, p.z, p.y); if (y === y && y < p.y - 3) post(p.x, y, p.y - 1.4, p.z); } } };
  // noha nesmí stát v silnici, kterou skluz nebo vír přejíždí
  const busy = (x, z, y) => track.ribs.some((r) => { if (r.ramp) return false; for (let i = 0; i < r.segs; i += 2) if (r.py[i] < y - 3.5 && Math.hypot(r.px[i] - x, r.pz[i] - z) < r.hw[i] + 1.6) return true; return false; });
  const floor = (x, z) => Math.max(-40, bay.floor(x, z) - 1), sea = (r, s0, s1, gap) => legs(r, s0, s1, gap, (x, z, y) => (busy(x, z, y) ? NaN : floor(x, z)));
  sea(main, 6, S.tocna - 14, 22); sea(main, bay.to, S.gap - 34, 22); sea(main, S.dopad + 2, S.vir - 4, 20); sea(main, S.odtok + 46, main.len - 6, 22); for (const r of track.ribs) if (!r.ramp && r !== main) sea(r, 12, r.len - 10, 18);
  kit.layer('Cesta 0'); legs(bay.full[0].main, bay.from + 6, bay.to, 21, () => -26);
  kit.layer('Cesta 2'); legs(bay.full[2].main, bay.from + 6, bay.to, 15, (x, z) => { const y = backAt(POSES[2], x, z); return y === y ? y - 1.5 : -26; });
  kit.layer('Cesta 1'); for (const [x, y, z] of bay.legs) { const f = floor(x, z); if (y - f > 2) put('matte', kit.tube([[x, f, z], [x, y, z]], 0.8, { sides: 8 }), { color: PAL.mint2 }); }
  // prstenec kolem výjezdu z břicha
  kit.layer('Cesta 0'); { const r = bay.full[0].main, arc = (s, R) => { const p = on(r, s); return Array.from({ length: 29 }, (_, k) => { const f = k / 28 * Math.PI * 2, c = Math.cos(f) * R; return [p.x - p.tz * c, p.y + 3 + Math.sin(f) * R, p.z + p.tx * c]; }); };
    const sleeve = kit.quads(); const { s0, s1, r: RAD } = bay.sleeve, N = Math.round((s1 - s0) / 2.4); for (let i = 0; i < N; i++) { const a = arc(s0 + (s1 - s0) * i / N, RAD), b = arc(s0 + (s1 - s0) * (i + 1) / N, RAD), col = [0xff6f91, 0xff9db0, 0xffc6b8][i % 3]; for (let k = 0; k < 28; k++) { sleeve.q(a[k], b[k], b[k + 1], a[k + 1], col); sleeve.q(a[k], a[k + 1], b[k + 1], b[k], col); } } put('gloss', sleeve.geo(), { shadow: false });
    for (const s of [s0, s1]) put('cane', kit.tube(arc(s, RAD + 0.5), 1.6, { sides: 10, closed: true }), { color: 0xe8447a }); }
  kit.layer();

  // ---------- točna ----------
  const c = on(main, S.tocna), disc = new T.Group(); root.add(disc); disc.position.set(c.x, c.y - 1.9, c.z); const dm = (g, m, col) => { g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); const q = new T.Color(col), a = g.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, q.r, q.g, q.b); const o = new T.Mesh(g, kit.mats[m]); o.receiveShadow = true; disc.add(o); return o; };
  dm(new T.CylinderGeometry(17.4, 17.4, 1.5, 48), 'matte', PAL.biscuit); dm(new T.TorusGeometry(17.4, 0.9, 8, 60).rotateX(Math.PI / 2), 'matte', PAL.mint2).position.y = 0.6; for (let k = 0; k < 16; k++) { const f = k / 16 * 6.283; dm(new T.SphereGeometry(1.1, 10, 8), 'gloss', [PAL.red, PAL.yellow, 0x37c9a0, 0xfff4e6][k % 4]).position.set(Math.cos(f) * 17.4, 1.2, Math.sin(f) * 17.4); }
  put('matte', new T.CylinderGeometry(6, 9, 36, 20).translate(c.x, c.y - 20.6, c.z), { color: PAL.cream2 });
  // portál s ukazatelem: tři znaky (tlama, tunel, hřbet), svítí ten platný; šipka se otáčí s točnou
  const g = on(main, S.fork + 2), px = -g.tz, pz = g.tx, W = 11.5, q = (u, y) => [g.x + px * u, g.y + y, g.z + pz * u], arch = []; for (const [u, y] of [[-W, -3], [-W, 4], [-W, 8]]) arch.push(q(u, y)); for (let k = 1; k < 12; k++) { const f = Math.PI - Math.PI * k / 12; arch.push(q(Math.cos(f) * W, 8 + Math.sin(f) * 5)); } for (const [u, y] of [[W, 8], [W, 4], [W, -3]]) arch.push(q(u, y));
  put('cane', kit.tube(arch, 1, { sides: 10 }), { color: PAL.red }); const lamps = [];
  const icon = (w) => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); x.fillStyle = ['#ff6f91', '#22b7c4', '#2f6fd6'][w]; x.beginPath(); x.arc(128, 128, 122, 0, 7); x.fill(); x.lineWidth = 12; x.strokeStyle = '#fff4e6'; x.stroke(); x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 16; x.lineCap = 'round';
    if (w === 0) { x.beginPath(); x.moveTo(58, 128); x.quadraticCurveTo(128, 20, 198, 128); x.closePath(); x.fill(); x.beginPath(); x.moveTo(58, 152); x.quadraticCurveTo(128, 236, 198, 152); x.closePath(); x.fill(); x.fillStyle = '#ff6f91'; for (let k = 0; k < 4; k++) x.fillRect(80 + k * 26, 112, 16, 18); }
    if (w === 1) { x.beginPath(); x.arc(128, 160, 62, Math.PI, 0); x.stroke(); x.beginPath(); x.moveTo(66, 160); x.lineTo(66, 196); x.moveTo(190, 160); x.lineTo(190, 196); x.stroke(); for (const y of [62, 88]) { x.beginPath(); for (let i = 0; i <= 20; i++) x.lineTo(54 + i * 7.4, y + Math.sin(i * 0.95) * 8); x.lineWidth = 10; x.stroke(); } }
    if (w === 2) { x.beginPath(); x.moveTo(44, 178); x.quadraticCurveTo(110, 66, 212, 170); x.lineTo(212, 190); x.lineTo(44, 190); x.closePath(); x.fill(); x.beginPath(); x.moveTo(128, 104); x.lineTo(128, 52); x.moveTo(128, 62); x.quadraticCurveTo(100, 34, 88, 62); x.moveTo(128, 62); x.quadraticCurveTo(156, 34, 168, 62); x.stroke(); }
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  if (typeof document !== 'undefined') for (let w = 0; w < 3; w++) { const m = new T.MeshBasicMaterial({ map: icon(w), transparent: true, side: T.DoubleSide }), o = new T.Mesh(new T.CircleGeometry(2.7, 32), m), p = q((1 - w) * -6.2, 9.4 + (w === 1 ? 1.2 : 0)); o.position.set(...p); o.rotation.y = Math.atan2(-g.tx, -g.tz); root.add(o); lamps.push(o); put('gloss', new T.SphereGeometry(2.9, 20, 10).scale(1, 1, 0.16).rotateY(Math.atan2(g.tx, g.tz)).translate(p[0] + g.tx * 0.62, p[1], p[2] + g.tz * 0.62), { color: PAL.cream }); }

  // ---------- závory: rameno a semafor ----------
  const gates = track.variants.gates.map((G) => {
    const t = bay.full[G.way || 0], r = t.ribs.find((x) => x.name === G.id), p = on(r, Math.min(10, r.len * 0.12)), hw = r.hw[r.index(8)] + 1.5, layer = kit.layer(G.way === undefined ? '' : 'Cesta ' + G.way), pivot = new T.Group(); pivot.position.set(p.x - p.tz * hw, p.y + 1.3, p.z + p.tx * hw); pivot.rotation.y = Math.atan2(-p.tx, -p.tz); layer.add(pivot);
    const bar = kit.tube([[0, 0, 0], [hw * 2, 0, 0]], 0.36, { sides: 10, cap: true }), col = new Float32Array(bar.attributes.position.count * 3), cc = new T.Color(PAL.red); for (let i = 0; i < col.length; i += 3) cc.toArray(col, i); bar.setAttribute('color', new T.BufferAttribute(col, 3)); const arm = new T.Mesh(bar, kit.mats.cane); arm.castShadow = !low; pivot.add(arm);
    for (const o of [-1, 1]) put('matte', new T.CylinderGeometry(0.7, 0.95, 4.4, 14).translate(p.x - p.tz * hw * o, p.y + 0.6, p.z + p.tx * hw * o), { color: PAL.cream });
    const bulb = [0x25d366, 0xffa81f, 0xff2e3c].map((h, k) => { const m = new T.MeshBasicMaterial({ color: h }), o = new T.Mesh(new T.SphereGeometry(0.72, 14, 10), m); o.position.set(p.x - p.tz * hw, p.y + 7.4 - k * 1.7 + 0, p.z + p.tx * hw); layer.add(o); return [o, new T.Color(h)]; });
    put('gloss', new T.CapsuleGeometry(1, 3.6, 5, 14).scale(1, 1, 0.55).rotateY(Math.atan2(p.tx, p.tz)).translate(p.x - p.tz * hw + p.tx * 0.6, p.y + 5.7, p.z + p.tx * hw + p.tz * 0.6), { color: 0x3a2a2a });
    let lever = null; if (G.lever) { const l = on(t.main, G.lever.s, G.lever.d); lever = new T.Group(); lever.position.set(l.x, l.y + 0.1, l.z); lever.rotation.y = Math.atan2(l.tx, l.tz); layer.add(lever); const pad = new T.Mesh(new T.CylinderGeometry(G.lever.r, G.lever.r, 0.16, 28), new T.MeshStandardMaterial({ color: 0xffc94d, roughness: 0.35 })), ringM = new T.Mesh(new T.TorusGeometry(G.lever.r, 0.16, 8, 32).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: 0xe8447a, roughness: 0.3 })); lever.add(pad, ringM); lever.userData.pad = pad; }
    kit.layer(); return { arm, bulb, lever, open: 1 };
  });

  // ---------- loďky ----------
  const boat = (x, z, yaw, col) => { const m = new T.Matrix4().makeRotationY(yaw).setPosition(x, 0.2, z); put('matte', new T.SphereGeometry(1, 18, 8, 0, 6.2832, Math.PI / 2, Math.PI / 2).scale(6.4, 2.8, 2.7).translate(0, 1.8, 0), { color: 0xc98d4e, m }); put('gloss', new T.TorusGeometry(1, 0.09, 7, 28).rotateX(Math.PI / 2).scale(6.4, 4, 2.7).translate(0, 1.8, 0), { color: 0xfff4e6, m }); put('cane', kit.tube([[0, 1, 0], [0, 13, 0]], 0.28, { sides: 7 }), { color: PAL.red, m }); const sail = new T.BufferGeometry(); const P = [[0.4, 3, 0], [6, 3.4, 0.9], [0.4, 12.4, 0], [-0.4, 3, 0], [-0.4, 11.4, 0], [-4.4, 3.4, 0.7]]; sail.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2, 0, 2, 1, 3, 4, 5, 3, 5, 4].flatMap((i) => P[i]), 3)); put('gloss', sail, { color: col, m }); };
  [[-250, 300, 0.4, 0xff8fb0], [-20, 330, 1.2, 0xffe08a], [-230, 40, 2.2, 0x8fe0c8], [-60, 70, 0.9, 0xff8fb0], [-230, -90, 2.8, 0xffe08a], [190, -210, 0.3, 0xffb0c8], [160, -90, 1.2, 0xfff0a0], [40, 400, 0.2, 0xc7a5f7], [420, 130, 1.9, 0x8fe0c8], [-400, 90, 1.4, 0xff8fb0]].forEach((b) => boat(...b));

  let was = 0; return { move(M, u, t, deck) {
    const way = M ? M.way : 0, prev = M ? M.prev : 0, k = smooth(0.1, 0.9, u), turn = way === prev || u >= 1 ? 0 : Math.PI * k, co = Math.cos(turn), si = Math.sin(turn);
    disc.rotation.y = turn; deck.rotation.y = turn; deck.position.set(c.x - c.x * co - c.z * si, 0, c.z + c.x * si - c.z * co);   // točna se i se silnicí otočí o půl kruhu
   
    lamps.forEach((o, w) => { const lit = w === way, blink = lit && u < 1 ? 0.6 + 0.4 * Math.sin(t * 9) : 1; o.material.color.setScalar(lit ? 1.15 * blink : 0.3); o.scale.setScalar(lit ? 1.12 : 0.92); });
    const dt = Math.min(0.1, Math.max(0, t - was)); was = t; gates.forEach((g, i) => { const G = M?.gates[i], st = !G ? 0 : G.closed ? 2 : G.quota && G.count ? 1 : 0; g.open += ((st === 2 ? 0 : 1) - g.open) * Math.min(1, dt * 7); g.arm.rotation.z = g.open * 1.35; g.bulb.forEach(([o, c], k) => o.material.color.copy(c).multiplyScalar(k === st ? 1.5 : 0.16)); if (g.lever && G) g.lever.userData.pad.position.y = t - (G.pulledAt ?? -9) < 0.6 ? -0.1 : 0; });
  } };
}
