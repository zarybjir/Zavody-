// Vše nad vodou: sloupy silnic, točna s ukazatelem cesty, zábrany skluzu a krátkého tunelu, páka, loďky; domy a majáky jsou v okoli.js.
import { backAt, POSES } from './tvar.js';
import { flesh } from './povrchy.js';
import { PAL, smooth } from '../cukrovar/kit.js';
export function buildHarbour(kit) {
  const { T, low, put, root, track, bay } = kit, A = {}, S = bay.S, main = track.main, on = (r, s, d = 0) => { r.at(s, d, A); return { x: A.x, y: A.y, z: A.z, tx: A.tx, tz: A.tz, yaw: A.yaw }; };
  const post = (x, y0, y1, z, r = 0.7) => { if (y1 - y0 < 1.5) return; put('cane', kit.tube([[x, y0, z], [x, y1, z]], r, { sides: low ? 6 : 9 }), { color: PAL.red }); put('gloss', new T.CylinderGeometry(r * 1.6, r * 1.9, 0.8, low ? 8 : 14).translate(x, y1 - 0.3, z), { color: PAL.cream }); };
  // sloupy: společná trať do moře, cesta břichem do šťávy, cesta po hřbetu na velrybu
  const legs = (r, s0, s1, gap, foot) => { for (let s = s0; s < s1; s += gap) { const i = r.index(s); if (r.gap[i]) continue; for (const o of [-1, 1]) { const p = on(r, s, o * (r.hw[i] - 1.6)), y = foot(p.x, p.z, p.y); if (y === y && y < p.y - 3) post(p.x, y, p.y - 1.4, p.z); } } };
  // noha nesmí stát v silnici, kterou skluz nebo vír přejíždí
  const busy = (x, z, y, t = track) => t.ribs.some((r) => { if (r.ramp) return false; for (let i = 0; i < r.segs; i += 2) if (r.py[i] < y - 3.5 && Math.hypot(r.px[i] - x, r.pz[i] - z) < r.hw[i] + 1.6) return true; return false; });
  const floor = (x, z) => Math.max(-40, bay.floor(x, z) - 1), sea = (r, s0, s1, gap) => legs(r, s0, s1, gap, (x, z, y) => (busy(x, z, y) ? NaN : floor(x, z)));
  sea(main, 6, S.tocna - 14, 22); sea(main, bay.to, S.gap - 34, 22); sea(main, S.dopad + 2, S.vir - 4, 20); sea(main, S.odtok + 46, main.len - 6, 22); for (const r of track.ribs) if (!r.ramp && r !== main) sea(r, 12, r.len - 10, 18);
  kit.layer('Cesta 0'); legs(bay.full[0].main, bay.from + 6, bay.to, 21, (x, z, y) => (busy(x, z, y, bay.full[0]) ? NaN : -26));
  kit.layer('Cesta 2'); legs(bay.full[2].main, bay.from + 6, bay.to, 15, (x, z, h) => { if (busy(x, z, h, bay.full[2])) return NaN; const y = backAt(POSES[2], x, z); return y === y ? y - 1.5 : -26; });
  kit.layer('Cesta 1'); for (const [x, y, z] of bay.legs) { const f = floor(x, z); if (y - f > 2) put('matte', kit.tube([[x, f, z], [x, y, z]], 0.8, { sides: 8 }), { color: PAL.mint2 }); }
  // prstenec kolem výjezdu z břicha
  kit.layer('Cesta 0'); { const r = bay.full[0].main, arc = (s, R) => { const p = on(r, s); return Array.from({ length: 29 }, (_, k) => { const f = k / 28 * Math.PI * 2, c = Math.cos(f) * R; return [p.x - p.tz * c, p.y + 3 + Math.sin(f) * R, p.z + p.tx * c]; }); };
    const { s0, s1, r: RAD } = bay.sleeve, N = Math.ceil((s1 - s0) / (low ? 2.4 : 1)), pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) { const s = s0 + (s1 - s0) * i / N; arc(s, RAD - 0.35 + 0.35 * Math.cos((s - s0) * 1.9)).forEach((p, k) => { pos.push(...p); uv.push(s, k); if (i && k) { const c = (i - 1) * 29 + k - 1; idx.push(c, c + 29, c + 1, c + 1, c + 29, c + 30); } }); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); kit.mats.hrdlo = flesh(kit, 'hrdlo', { ridge: 1.9 }); kit.mesh(g, kit.mats.hrdlo, 'Hrdlo');
    for (const s of [s0, s1]) put('cane', kit.tube(arc(s, RAD + 0.5), 1.6, { sides: 10, closed: true }), { color: 0xe8447a }); }
  kit.layer();

  // ---------- točna ----------
  const c = on(main, S.tocna), disc = new T.Group(); root.add(disc); disc.position.set(c.x, c.y - 1.9, c.z); const dm = (g, m, col) => { g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); const q = new T.Color(col), a = g.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, q.r, q.g, q.b); const o = new T.Mesh(g, kit.mats[m]); o.receiveShadow = true; disc.add(o); return o; };
  dm(new T.CylinderGeometry(17.4, 17.4, 1.5, 48), 'matte', PAL.biscuit); dm(new T.TorusGeometry(17.4, 0.9, 8, 60).rotateX(Math.PI / 2), 'matte', PAL.mint2).position.y = 0.6; for (let k = 0; k < 16; k++) { const f = k / 16 * 6.283; if (Math.abs(Math.sin(f)) < 0.66) continue; dm(new T.SphereGeometry(1.1, 10, 8), 'gloss', [PAL.red, PAL.yellow, 0x37c9a0, 0xfff4e6][k % 4]).position.set(Math.cos(f) * 17.4, 1.2, Math.sin(f) * 17.4); }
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

  // ---------- závory: zábrana v ústí a semafor před ním ----------
  // Zavřené ústí uzavírá v simulaci mantinel hlavní silnice. Zábrana se zvedá přesně na jeho místě, takže je vidět, kudy se nejede.
  const gates = track.variants.gates.map((G, gi) => {
    const t = bay.full[G.way || 0], r = t.main, shut = track.variants.get(G.way || 0, 1 << gi).main, layer = kit.layer(G.way === undefined ? '' : 'Cesta ' + G.way), arm = new T.Group(); layer.add(arm);
    const side = [-1, 1].find((o) => { const i = r.index(G.ms0 + 6); for (let k = i - 12; k < i + 25; k++) if ((o < 0 ? r.eL : r.eR)[k] === 0 && (o < 0 ? shut.eL : shut.eR)[k] === 2) return true; return false; }) || 1, open = side < 0 ? r.eL : r.eR, wall = side < 0 ? shut.eL : shut.eR, cut = (i) => open[i] === 0 && wall[i] === 2;
    let i0 = r.index(G.ms0 + 6); for (let k = i0 - 12; k < i0 + 25; k++) if (cut(k)) { i0 = k; break; } while (cut(i0 - 1)) i0--; let i1 = i0; while (cut(i1)) i1++;
    const edge = (i, h, o = 0) => { const p = on(r, r.s[i], side * (r.hw[i] + o)); return [p.x, p.y + h, p.z]; }, L = []; for (let i = i0; i <= i1; i++) L.push(edge(i, 0));
    const tint = (g, col, m) => { const c = new T.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i += 3) c.toArray(a, i); g.setAttribute('color', new T.BufferAttribute(a, 3)); const o = new T.Mesh(g, kit.mats[m]); o.castShadow = !low; arm.add(o); };
    for (const h of [0.65, 1.7]) tint(kit.tube(L.map(([x, y, z]) => [x, y + h, z]), h < 1 ? 0.42 : 0.34, { sides: low ? 6 : 10, cap: true }), h < 1 ? PAL.red : 0xffb62e, 'cane');
    for (let i = i0; i <= i1; i += 3) { const p = edge(i, 0); tint(new T.CylinderGeometry(0.34, 0.46, 2.5, 10).translate(p[0], p[1] + 1.05, p[2]), PAL.cream, 'gloss'); tint(new T.SphereGeometry(0.6, 12, 9).translate(p[0], p[1] + 2.5, p[2]), 0xe8203a, 'gloss'); }
    // zavřené ústí krátkého tunelu: kulatý mosazný poklop s volantem čelem k příjezdu
    if (G.way === 1) { const br = t.ribs.find((q) => q.name === 'skleny'), far = (s) => { const q = on(br, s); let d = 1e9; for (let i = 0; i < r.segs; i++) d = Math.min(d, Math.hypot(r.px[i] - q.x, r.pz[i] - q.z) - r.hw[i]); return d; }; let hs = 4; while (hs < 60 && far(hs) < 6.6) hs++;
      const h0 = on(br, hs), c = [h0.x, h0.y + 3.6, h0.z], yaw = Math.atan2(h0.tx, h0.tz), set = (g, col, mt = 'matte') => tint(g.rotateY(yaw).translate(...c), col, mt), n = low ? 24 : 40, B2 = PAL.mint2;
      set(new T.CylinderGeometry(6.4, 6.4, 0.5, n).rotateX(Math.PI / 2), B2, 'obruc'); set(new T.TorusGeometry(6.4, 0.55, 8, n), B2, 'obruc'); set(new T.TorusGeometry(4.6, 0.2, 6, n).translate(0, 0, 0.26), B2, 'obruc'); set(new T.TorusGeometry(4.6, 0.2, 6, n).translate(0, 0, -0.26), B2, 'obruc');
      for (const z of [-0.6, 0.6]) { set(new T.TorusGeometry(1.9, 0.24, 8, 26).translate(0, 0, z), 0x8a4a1c, 'obruc'); for (let k = 0; k < 3; k++) set(new T.BoxGeometry(3.8, 0.28, 0.28).rotateZ(k * Math.PI / 3).translate(0, 0, z), 0x8a4a1c, 'obruc'); set(new T.SphereGeometry(0.42, 12, 9).translate(0, 0, z), PAL.red, 'gloss'); for (let k = 0; k < 12; k++) set(new T.SphereGeometry(0.26, 8, 6).translate(Math.cos(k * 0.5236) * 5.5, Math.sin(k * 0.5236) * 5.5, z * 0.42), B2, 'obruc'); } }
    // semafor stojí vně silnice kousek před ústím
    const p = on(r, r.s[i0] - 5, side * (r.hw[i0] + 1.9)), body = Math.atan2(p.tx, p.tz); put('cane', kit.tube([[p.x, p.y - 2.5, p.z], [p.x, p.y + 3.6, p.z]], 0.42, { sides: 9 }), { color: PAL.red });
    put('gloss', new T.CapsuleGeometry(1.05, 3.5, 6, 18).scale(1, 1, 0.55).rotateY(body).translate(p.x + p.tx * 0.45, p.y + 5.7, p.z + p.tz * 0.45), { color: 0x5a2c1c }); put('gloss', new T.CapsuleGeometry(1.32, 3.5, 6, 18).scale(1, 1, 0.4).rotateY(body).translate(p.x + p.tx * 0.75, p.y + 5.7, p.z + p.tz * 0.75), { color: PAL.cream });
    const bulb = [0x25d366, 0xffa81f, 0xff2e3c].map((h, k) => { const m = new T.MeshBasicMaterial({ color: h }), o = new T.Mesh(new T.SphereGeometry(0.72, 16, 12).scale(1, 1, 0.6).rotateY(body), m); o.position.set(p.x - p.tx * 0.1, p.y + 7.4 - k * 1.7, p.z - p.tz * 0.1); layer.add(o); return [o, new T.Color(h)]; });
    let lever = null; if (G.lever) { const l = on(t.main, G.lever.s, G.lever.d); lever = new T.Group(); lever.position.set(l.x, l.y + 0.1, l.z); lever.rotation.y = Math.atan2(l.tx, l.tz); layer.add(lever); const pad = new T.Mesh(new T.CylinderGeometry(G.lever.r, G.lever.r, 0.16, 28), new T.MeshStandardMaterial({ color: 0xffc94d, roughness: 0.35 })), ringM = new T.Mesh(new T.TorusGeometry(G.lever.r, 0.16, 8, 32).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: 0xe8447a, roughness: 0.3 })); lever.add(pad, ringM); lever.userData.pad = pad; }
    kit.layer(); arm.visible = false; const y0 = on(r, r.s[i0]).y; return { arm, bulb, lever, y0, open: 1 };
  });

  // ---------- přístavní jeřáby u velryby ----------
  // Podstavec z oplatky, mátová věž s kabinou, příhradové rameno a hák s bonbonem; rameno míří od silnice k moři a zpět nad vodu.
  const crane = (x, z, yaw) => { const m = new T.Matrix4().makeRotationY(yaw).setPosition(x, 0, z), P = (mt, g, color) => put(mt, g, { color, m }), MINT = 0x3fae86, DEEP = 0x2c8a6a, B2 = PAL.mint2, bar = (a, b, r, c = MINT) => P('gloss', kit.tube([a, b], r, { sides: low ? 5 : 8, cap: true }), c);
    P('matte', new T.BoxGeometry(15, 2.4, 15).translate(0, 2.2, 0), 0xe0a052); P('gloss', new T.BoxGeometry(15.8, 0.7, 15.8).translate(0, 3.5, 0), 0xfff4e2); for (const a of [-6, 6]) for (const b of [-6, 6]) P('cane', kit.tube([[a, -12, b], [a, 2, b]], 0.8, { sides: 7 }), PAL.red);
    P('gloss', new T.CylinderGeometry(3.6, 5.2, 9, low ? 10 : 18).translate(0, 8.2, 0), MINT); for (const y of [4.4, 8.4, 12.6]) P('matte', new T.TorusGeometry(5.1 - (y - 4.4) * 0.17, 0.34, 7, low ? 14 : 26).rotateX(Math.PI / 2).translate(0, y, 0), B2);
    P('matte', new T.CylinderGeometry(4.6, 4.6, 1.2, low ? 14 : 26).translate(0, 13.6, 0), B2); P('gloss', new T.BoxGeometry(7, 6.4, 6.4).translate(-0.4, 17.4, 0), MINT); P('gloss', new T.BoxGeometry(7.8, 0.9, 7.2).translate(-0.4, 21, 0), 0xfff4e2); for (const s of [-1, 1]) P('lampa', new T.BoxGeometry(3.6, 2.6, 0.24).translate(0.4, 18.2, s * 3.25), 0xffd98a); P('lampa', new T.BoxGeometry(0.24, 2.6, 4.2).translate(3.15, 18.2, 0), 0xffd98a);
    P('gloss', new T.CapsuleGeometry(2.1, 3.6, 4, low ? 10 : 16).rotateX(Math.PI / 2).translate(-5.8, 17, 0), 0xf6fff8); P('gloss', new T.TorusGeometry(2.15, 0.4, 7, 18).translate(-5.8, 17, 0), MINT);
    const top = [21, 37, 0], n = 7; for (const s of [-1, 1]) { bar([1.5, 20, s * 2.1], [top[0], top[1], s * 0.6], 0.42); bar([3.4, 18, s * 2.1], [top[0] + 0.4, top[1] - 1.6, s * 0.6], 0.42, DEEP); for (let k = 0; k < n; k++) { const L = (u, h) => [1.5 + (top[0] - 1.5) * u + h * 1.9 * (1 - u) + 0.4 * h * u, 20 + (top[1] - 20) * u - h * 2 * (1 - u) - 1.6 * h * u, s * (2.1 - 1.5 * u)]; bar(L(k / n, 0), L((k + 1) / n, 1), 0.2, B2); if (!low) bar(L((k + 1) / n, 0), L((k + 1) / n, 1), 0.2); } }
    P('matte', new T.CylinderGeometry(1.6, 1.6, 1.5, 18).rotateX(Math.PI / 2).translate(...top), B2); bar([-4, 21, 0], [-6, 30, 0], 0.4); bar([-6, 30, 0], top, 0.13, 0x6a3a1c); bar([top[0] + 1, top[1] - 1, 0], [top[0] + 1, 21, 0], 0.13, 0x6a3a1c); P('cane', new T.SphereGeometry(2, low ? 12 : 20, low ? 8 : 14).translate(top[0] + 1, 20, 0), 0x37c9a0); P('matte', new T.TorusGeometry(1.2, 0.34, 7, 16, 4.4).rotateZ(-2.4).translate(top[0] + 1, 16.6, 0), B2); };
  for (const [x, z, yaw] of bay.track.cranes || []) crane(x, z, yaw);

  // ---------- lampy pod klenbou břicha ----------
  kit.layer('Cesta 0'); for (let s = S.tlama + 34, k = 0; s < S.zaludek - 40; s += 26, k++) for (const o of [-1, 1]) { const p = on(bay.full[0].main, s, o * 6), y = p.y + 11.5, r = bay.full[0].main; let clear = true; for (let i = 0; i < r.segs; i += 2) if (Math.abs(r.s[i] - s) > 30 && r.s[i] < bay.to && Math.hypot(r.px[i] - p.x, r.pz[i] - p.z) < r.hw[i] + 5) clear = false; if (!clear) continue; put('lampa', new T.SphereGeometry(1.05, 14, 10).translate(p.x, y, p.z), { color: 0xffc866, shadow: false }); put('gloss', new T.ConeGeometry(1.5, 1.1, 14).translate(p.x, y + 1.25, p.z), { color: [PAL.red, 0x37c9a0][k % 2], shadow: false }); put('matte', kit.tube([[p.x, y + 1.6, p.z], [p.x, y + 26, p.z]], 0.12, { sides: 4 }), { color: 0x5a2c1c, shadow: false }); }
  kit.layer();

  // ---------- loďky (zpod hladiny skryté) ----------
  kit.bay.high.push(kit.layer('Loďky'));
  const boat = (x, z, yaw, col) => { const m = new T.Matrix4().makeRotationY(yaw).setPosition(x, 0.2, z); put('matte', new T.SphereGeometry(1, 18, 8, 0, 6.2832, Math.PI / 2, Math.PI / 2).scale(6.4, 2.8, 2.7).translate(0, 1.8, 0), { color: 0xc98d4e, m }); put('gloss', new T.TorusGeometry(1, 0.09, 7, 28).rotateX(Math.PI / 2).scale(6.4, 4, 2.7).translate(0, 1.8, 0), { color: 0xfff4e6, m }); put('cane', kit.tube([[0, 1, 0], [0, 13, 0]], 0.28, { sides: 7 }), { color: PAL.red, m }); const sail = new T.BufferGeometry(); const P = [[0.4, 3, 0], [6, 3.4, 0.9], [0.4, 12.4, 0], [-0.4, 3, 0], [-0.4, 11.4, 0], [-4.4, 3.4, 0.7]]; sail.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2, 0, 2, 1, 3, 4, 5, 3, 5, 4].flatMap((i) => P[i]), 3)); put('gloss', sail, { color: col, m }); };
  [[-250, 300, 0.4, 0xff8fb0], [-20, 330, 1.2, 0xffe08a], [-230, 40, 2.2, 0x8fe0c8], [-60, 70, 0.9, 0xff8fb0], [-230, -90, 2.8, 0xffe08a], [190, -210, 0.3, 0xffb0c8], [160, -90, 1.2, 0xfff0a0], [40, 400, 0.2, 0xc7a5f7], [420, 130, 1.9, 0x8fe0c8], [-400, 90, 1.4, 0xff8fb0]].forEach((b) => boat(...b)); kit.layer();

  let was = 0; return { move(M, u, t, deck) {
    const way = M ? M.way : 0, prev = M ? M.prev : 0, k = smooth(0.1, 0.9, u), turn = way === prev || u >= 1 ? 0 : Math.PI * k, co = Math.cos(turn), si = Math.sin(turn);
    disc.rotation.y = turn; deck.rotation.y = turn; deck.position.set(c.x - c.x * co - c.z * si, 0, c.z + c.x * si - c.z * co);   // točna se i se silnicí otočí o půl kruhu
   
    lamps.forEach((o, w) => { const lit = w === way, blink = lit && u < 1 ? 0.6 + 0.4 * Math.sin(t * 9) : 1; o.material.color.setScalar(lit ? 1.15 * blink : 0.3); o.scale.setScalar(lit ? 1.12 : 0.92); });
    const dt = Math.min(0.1, Math.max(0, t - was)); was = t; gates.forEach((g, i) => { const G = M?.gates[i], st = !G ? 0 : G.closed ? 2 : G.quota && G.count ? 1 : 0; g.open += ((st === 2 ? 0 : 1) - g.open) * Math.min(1, dt * 7); g.arm.visible = g.open < 0.97; g.arm.scale.y = 1 - g.open; g.arm.position.y = g.y0 * g.open; g.bulb.forEach(([o, c], k) => o.material.color.copy(c).multiplyScalar(k === st ? 1.5 : 0.16)); if (g.lever && G) g.lever.userData.pad.position.y = t - (G.pulledAt ?? -9) < 0.6 ? -0.1 : 0; });
  } };
}
