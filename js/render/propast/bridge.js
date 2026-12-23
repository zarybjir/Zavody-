// Visutý most: splétaná pendreková lana mezi pylony z bonbonů, závěsy s jantarovými lucernami, spodek mostovky a startovní
// oblouk. t = metry od věže (výjezd ze šroubovice) ke stěně propasti, side = −1 / 1, lat = metry za okrajem silnice.
import { braid, brick, cageLantern, clearance, curve, wetLicorice } from './tower.js';

const mix = (a, b, t) => a + (b - a) * t;

export function buildBridge(kit, sh) {
  const { T, put, PAL, low } = kit, { W, main, S, smooth, wallR } = sh, L = W.bridge.len, BLACK = PAL.black, free = clearance(sh), lantern = cageLantern(kit); wetLicorice(kit);
  const sOf = (t) => (S.exit + t) % main.len, hw = (t) => { const s = sOf(t), i = main.index(s), j = Math.min(main.segs - 1, i + 1), q = (s - main.s[i]) / ((main.s[i + 1] ?? main.len) - main.s[i] || 1); return mix(main.hw[i], main.hw[(j) % main.segs], Math.min(1, Math.max(0, q))); };
  const total = main.len - S.exit + S.wall, at = (t, side, lat, h) => sh.at(main, sOf(Math.min(total, Math.max(0, t))), side * (hw(Math.min(total, Math.max(0, t))) + lat), h);
  const START = main.len - S.exit;                                    // startovní čára
  const T0 = 45, T1 = total - 11, MID = (T0 + T1) / 2, HALF = (T1 - T0) / 2, TOPY = 18.2;   // pylony a výška sedel nad mostovkou
  const range = (a, b, d) => { const n = Math.max(1, Math.round((b - a) / d)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
  const upperH = (t) => 4.3 + (TOPY - 4.3) * ((t - MID) / HALF) ** 2, upperL = (t) => 0.95 + 1.75 * ((t - MID) / HALF) ** 4;

  // ---------- nosná lana ----------
  // Po úsecích ve dvou podrobnostech: zblízka splétaná se zaoblenými prameny, z dálky hrubší. Viditelnost podle vzdálenosti oka.
  const CUT = 46, near = low ? 40 : 52, segs = [];
  function cable(f, a, b, R, pitch, fine = low ? 2 : 3) { for (let k = Math.floor(a / CUT); k * CUT < b; k++) { const t0 = Math.max(a, k * CUT), t1 = Math.min(b, (k + 1) * CUT); if (t1 - t0 < 0.05) continue; const pts = range(t0, t1, 1.5).map(f); segs[k] = true;
    const phase = t0 / pitch * Math.PI * 2;
    put('cista', braid(kit, pts, R, { pitch, step: R * (fine > 2 ? 1.25 : 1.9), per: fine, phase }), { key: 'lana' + k, name: 'Lana mostu ' + k });
    put('cista', braid(kit, pts, R, { pitch, step: R * 3, per: 2, phase }), { key: 'dalka' + k, name: 'Lana mostu z dálky ' + k }); } }
  // zábradlí navazuje na okraj šroubovice (lano ve výšce 0,2 m) a na okraj síně
  const railK = (t) => smooth(0, 16, t) * (1 - smooth(total - 14, total, t)), railH = (t) => mix(t < 40 ? 0.2 : 0.28, 1.25, railK(t)), railL = (t) => mix(t < 40 ? 0.26 : 0.34, 0.62, railK(t));
  for (const side of [-1, 1]) {
    cable((t) => at(t, side, upperL(t), upperH(t)), T0, T1, 0.45, 3.1);
    cable((t) => at(t, side, railL(t), railH(t)), 0, total, 0.45, 3.1);
    cable((t) => at(t, -side, -hw(t) * 0.5, -2.05), 2, total - 1, 0.6, 4.4, 2);
    put('gloss', kit.tube(range(0, total, 6).map((t) => at(t, side, 0.36, 0.02)), 0.34, { sides: low ? 5 : 7, color: BLACK }), { key: 'mostovka', name: 'Mostovka' });
  }
  let found = null; kit.culls.push((eye) => {
    if (!found) { found = []; for (const m of kit.root.children) { const q = /^Lana mostu (z dálky )?(\d+)$/.exec(m.name); if (q) { m.geometry.computeBoundingSphere(); found.push([m, !!q[1], m.geometry.boundingSphere]); } } }
    for (const [m, far, b] of found) m.visible = (eye.distanceTo(b.center) - b.radius * 0.75 > near) === far;
  });

  // ---------- závěsy, příčníky, lucerny ----------
  const rod = kit.inst('Závěsy mostu', new T.CylinderGeometry(0.085, 0.085, 1, 5, 1, true).translate(0, 0.5, 0), 'cista', { far: 260 }), knot = kit.inst('Uzly mostu', new T.SphereGeometry(1, low ? 5 : 6, 4), 'cista', { far: 150 });
  const beam = kit.inst('Příčníky mostu', brick(kit, [0.02, 0.18, 0.18]), 'candy', { far: 420 }), up = new T.Vector3(0, 1, 0), V = new T.Vector3(), q = new T.Quaternion();
  const link = (a, b, w = 1) => { V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = V.length(); q.setFromUnitVectors(up, V.normalize()); rod({ p: a, q, s: [w, l, w], color: BLACK }); };
  const yawAt = (t) => { const a = at(t, -1, 0, 0), b = at(t, 1, 0, 0); return Math.atan2(-(b[2] - a[2]), b[0] - a[0]); }, D = 4.55, n0 = Math.ceil(T0 / D) + 1;
  for (let k = 1; k * D < total - 3; k++) { const t = k * D, c = at(t, 1, -hw(t), -1.25); beam({ p: c, yaw: yawAt(t), s: [hw(t) * 2 + 2.6, 0.75, 0.9], color: k % 2 ? 0x2a1a24 : 0x5c2036 });
    for (const side of [-1, 1]) {
      if (k >= n0 && t < T1 - 4) { const u = at(t, side, upperL(t), upperH(t)), e = at(t, side, 1.05, -1.2); link(e, u, 1); knot({ p: u, s: [0.56, 0.42, 0.56], color: BLACK }); }
      if (k % 2 === 0 && t > 8 && t < total - 5) { const h = Math.min(2.75, upperH(t) - 1.35), inUp = t > T0 + 3 && t < T1 - 3;   // velká lucerna mezi horním lanem a zábradlím; mimo závěsy stojí na laně
        lantern(at(t, side, inUp ? 1.0 : railL(t) + 0.25, inUp ? h : railH(t) + 1.35), inUp ? 1.18 : 0.95, { r: 15, power: 0.55 }); }
      if (k % 6 === 3 && t > 20 && t < total - 12) { const p = at(t, side, 1.1, -3.9); link(p, at(t, side, 1.1, -1.2), 0.8); lantern(p, 1.15, { light: false }); }
    } }

  // ---------- pylony ----------
  const slab = kit.inst('Pylony mostu', brick(kit), 'candy'), roll = kit.inst('Hlavice pylonů', new T.LatheGeometry([[0, 0.55], [0.8, 0.55], [1, 0.4], [1, -0.4], [0.8, -0.55], [0, -0.55]].map((v) => new T.Vector2(...v)).reverse(), low ? 10 : 14), 'candy'), pal = [PAL.black2, PAL.yellow, PAL.black2, PAL.pink, PAL.white, PAL.black2, PAL.orange, PAL.black2, PAL.pink, PAL.yellow, PAL.black2, PAL.white];
  const knob = (p, s, color = BLACK) => knot({ p, s, color });
  for (const [t, end] of [[T0, 0], [T1, 1]]) for (const side of [-1, 1]) {
    const lat = 2.7, base = at(t, side, lat, -2.6), H = 1.72, n = 12, yaw = yawAt(t); let y = base[1];
    for (let k = 0; k < n; k++, y += H) slab({ p: [base[0], y + H / 2, base[2]], yaw: yaw + Math.sin(k * 2.4 + side) * 0.07, s: [3.2 - (k % 3) * 0.12, H, 3.2 - ((k + 1) % 3) * 0.12], color: pal[(k + (side > 0 ? 3 : 0) + end * 2) % pal.length] });
    // sedlo lana a hlavice: černá, růžová, černá (k1)
    roll({ p: [base[0], y + 0.45, base[2]], s: [1.75, 0.9, 1.75], color: PAL.black2 }); roll({ p: [base[0], y + 1.3, base[2]], s: [1.45, 0.85, 1.45], color: PAL.pink }); roll({ p: [base[0], y + 2.05, base[2]], s: [1.1, 0.7, 1.1], color: PAL.black2 }); lantern([base[0], y + 3.4, base[2]], 1.1, { r: 20 });
    const top = at(t, side, upperL(t), upperH(t)); knob(top, 0.95);
    if (end) {   // u stěny: kotva v prohlubni skály a skalní pata z římsy pod mostem; kotevní lana mají klidnější lesk (gloss), jinak se strmá lana drobí na zebru
      const [x, , z] = at(total, side, 12, 0), th = Math.atan2(z, x) / Math.PI * 180, y1 = 26, r = wallR(th, y1) + 1, a = [r * Math.cos(th * Math.PI / 180), y1, r * Math.sin(th * Math.PI / 180)];
      put('gloss', braid(kit, curve(kit, [top, [mix(top[0], a[0], 0.5), mix(top[1], a[1], 0.5) - 0.5, mix(top[2], a[2], 0.5)], a], 12), 0.45, { pitch: 3.1, step: low ? 0.8 : 0.6, per: low ? 2 : 3 }), { key: 'kotvy', name: 'Kotvy lan' });
      const thB = Math.atan2(base[2], base[0]) / Math.PI * 180, rB = Math.hypot(base[0], base[2]), c = Math.cos(thB * Math.PI / 180), s = Math.sin(thB * Math.PI / 180);
      const f = (u, v) => { const an = u * Math.PI * 2, y = mix(base[1] + 0.15, -46, v), rw = Math.max(wallR(thB, y), rB) + 2, reach = mix(rB, rw, v * v * 0.8), R = mix(3.5, 9.5, v ** 0.8) * (1 + 0.2 * sh.noise(Math.cos(an) * 1.7 + side, y / 6, Math.sin(an) * 1.7)), w = R * Math.cos(an), d = R * Math.sin(an); return [c * (reach + w) - s * d, y, s * (reach + w) + c * d]; };
      put('rock', kit.sheet(low ? 10 : 16, low ? 6 : 10, f, { uv: (u, v) => [u, v * 1.4] }), { color: 0xd8c4d0, key: 'pata', name: 'Skalní paty pylonů' });
      put('rock', kit.sheet(low ? 10 : 16, 1, (u, v) => { const p = f(u, 0), m = f(0, 0), o = f(0.5, 0); return v ? p : [(m[0] + o[0]) / 2, base[1] + 0.3, (m[2] + o[2]) / 2]; }, { uv: (u, v) => [u * 2, v * 0.6] }), { color: 0xe8d4dc, key: 'pata', name: 'Skalní paty pylonů' });
    } else {   // u věže: kotva v mostovce, pylon nese ohnutý pendrek vyrostlý z věže
      const a = at(21, side, 1.0, -0.9), pts = curve(kit, [top, [mix(top[0], a[0], 0.5), mix(top[1], a[1], 0.5) - 0.8, mix(top[2], a[2], 0.5)], a], 12); if (pts.every((p) => free(p, 0.3))) put('gloss', braid(kit, pts, 0.45, { pitch: 3.1, step: low ? 0.8 : 0.6, per: low ? 2 : 3 }), { key: 'kotvy', name: 'Kotvy lan' }); knob(a, 0.8);
      const [cx, cz] = W.TC, dx = base[0] - cx, dz = base[2] - cz, l = Math.hypot(dx, dz), R = (r, y) => [cx + dx / l * r, y, cz + dz / l * r];
      const pata = curve(kit, [R(20, -34), R(l * 0.62, -30), R(l * 0.9, -19), [base[0], base[1] + 0.1, base[2]]], 26); kit.pata?.(pata, 3);
      put('vez', braid(kit, pata, (u) => mix(3, 1.9, u), { lobes: 4, per: low ? 3 : 4, pitch: 22, step: 2.1, colors: [PAL.red, 0x17101a], depth: 0.22, uvLen: 9 }), { key: 'pata-veze', name: 'Paty pylonů' }); roll({ p: base, s: [2.5, 1.1, 2.5], color: PAL.black2 });
    }
  }

  // ---------- startovní oblouk (k4) ----------
  const STR = [0xe01226, 0xffffff, 0x120d13], yaw = yawAt(START), HC = 10.6, cL = at(START, -1, 1.35, 0), cR = at(START, 1, 1.35, 0);
  for (const c of [cL, cR]) {
    put('cista', braid(kit, range(-1.6, HC, 0.4).map((h) => [c[0], c[1] + h, c[2]]), (u) => 0.98 - 0.1 * u, { lobes: 6, per: 5, pitch: 7.4, step: 0.42, colors: STR, depth: 0.26, dark: 0.7 }), { key: 'start', name: 'Startovní oblouk' });
    // koule se spirálou stejných barev
    const R = 1.42, cy = c[1] + HC + R * 0.82, C = new T.Color(); for (let k = 0; k < 6; k++) { const g = kit.sheet(low ? 3 : 4, low ? 8 : 14, (u, v) => { const b = v * Math.PI, a = (k + u) / 6 * Math.PI * 2 + v * 2.6, q = 2 * u - 1, r = R * (1 - 0.05 * q * q * Math.sin(b)); return [c[0] + Math.sin(b) * Math.cos(a) * r, cy + Math.cos(b) * r, c[2] + Math.sin(b) * Math.sin(a) * r]; }, { uv: (u, v) => [u * 0.4, v * 1.4] }); C.set(STR[k % 3]); put('cista', g, { color: STR[k % 3], key: 'start', name: 'Startovní oblouk' }); }
    const ring = new T.TorusGeometry(0.98, 0.24, low ? 5 : 8, low ? 10 : 18).rotateX(Math.PI / 2); for (const h of [0.15, 1.25, HC - 0.1]) put('gloss', ring.clone().translate(c[0], c[1] + h, c[2]), { color: BLACK, key: 'start', name: 'Startovní oblouk' });
    kit.lamp([c[0], c[1] + 6, c[2]], { color: 0xfff2e6, r: 13, power: 0.3, halo: 0 });
  }
  const NX = 20, NY = 3, w = Math.hypot(cR[0] - cL[0], cR[2] - cL[2]) - 1.5, ux = (cR[0] - cL[0]) / Math.hypot(cR[0] - cL[0], cR[2] - cL[2]), uz = (cR[2] - cL[2]) / Math.hypot(cR[0] - cL[0], cR[2] - cL[2]), tile = kit.inst('Šachovnice startu', brick(kit, [0.05, 0.06, 0.08]), 'cista');
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const d = (i + 0.5 - NX / 2) * w / NX, m = [(cL[0] + cR[0]) / 2, cL[1], (cL[2] + cR[2]) / 2]; tile({ p: [m[0] + ux * d, m[1] + 7.85 + (j + 0.5) * 0.78, m[2] + uz * d], yaw, s: [w / NX, 0.78, 0.9], color: (i + j) % 2 ? 0xffffff : 0x0d090e }); }

  // ---------- rošt: světlé závorky na prknech ----------
  const mark = (s0, s1, d0, d1) => { const g = new T.BufferGeometry(), a = sh.at(main, s0, d0, 0.03), b = sh.at(main, s0, d1, 0.03), c = sh.at(main, s1, d1, 0.03), e = sh.at(main, s1, d0, 0.03); g.setAttribute('position', new T.Float32BufferAttribute([a, b, c, a, c, e].flat(), 3)); g.computeVertexNormals(); put('candy', g, { color: 0xffc6dc, key: 'start', name: 'Startovní oblouk', uv: 3 }); };
  for (let k = 0; k < 8; k++) { const s = main.len - 8 - 6 * (k >> 1) + 1.9, d = k % 2 ? 2.5 : -2.5; mark(s, s + 0.2, d - 1.6, d + 1.6); mark(s - 1.3, s, d - 1.6, d - 1.4); mark(s - 1.3, s, d + 1.4, d + 1.6); }
}
