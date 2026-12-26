// ---------- Modely bonusů: dárková krabice, předměty v ruce, past a střela ----------
// Všechny tvary jsou jedna síť s barvami ve vrcholech a jeden společný materiál (lesklý cukr), takže se vykreslí jedním voláním.
// Velikost předmětů je přibližně jednotková (poloměr 0,6–0,8). Ikony v HUD (assets/ui) jsou vykreslené ze stejných modelů.
import * as THREE from 'three';
import { mergeParts } from './merge.js';
import { roundBox } from './propsmesh.js';

const TAU = Math.PI * 2, C = new THREE.Color(), D = new THREE.Color(), sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => { C.set(a); D.set(b); return C.lerp(D, t); };

// plocha f(u, v) → [x, y, z], u a v v rozsahu 0–1; tint(u, v) → barva
function skin(nu, nv, f, tint, closed = true) {
  const pos = [], col = [], idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { pos.push(...f(i / nu, j / nv)); const c = tint(i / nu, j / nv); if (typeof c === 'number') C.set(c); col.push(C.r, C.g, C.b); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (closed) { const n = g.attributes.normal, along = closed === 'u'; for (let i = 0; i <= (along ? nv : nu); i++) { const a = along ? i : i * (nv + 1), b = along ? nu * (nv + 1) + i : a + nv, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } }
  return g;
}
function kit() {
  const parts = [];
  const add = (g, tint, x = 0, y = 0, z = 0) => {
    if (tint !== null) { C.set(tint); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    g.translate(x, y, z); parts.push({ geo: g, k: 0 }); return g;
  };
  return { add, ball: (c, x, y, z, r, sy = 1) => add(new THREE.SphereGeometry(r, 14, 10).scale(1, sy, 1), c, x, y, z), done(size = 1, lift = 0) { const g = mergeParts(parts); for (const p of parts) p.geo.dispose(); g.scale(size, size, size); if (lift) g.translate(0, lift, 0); g.computeBoundingBox(); g.computeBoundingSphere(); return g; } };
}
// trubka podél křivky s barvou podle místa na délce a úhlu; konce jsou zaoblené
function rope(points, r, tint, seg = 40, side = 12, closed = false, twist = 0) {
  const cv = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed), fr = cv.computeFrenetFrames(seg, closed), P = new THREE.Vector3();
  return skin(seg, side, (u, v) => {
    const i = Math.round(u * seg), a = (v - u * twist) * TAU, cap = closed ? 1 : Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - Math.min(u, 1 - u) * cv.getLength() / r) ** 2)) || 0.001; cv.getPointAt(u, P);
    const R = (typeof r === 'function' ? r(u) : r) * cap, N = fr.normals[i], B = fr.binormals[i], c = Math.cos(a) * R, s = Math.sin(a) * R;
    return [P.x + N.x * c + B.x * s, P.y + N.y * c + B.y * s, P.z + N.z * c + B.z * s];
  }, tint);
}

// bonbón v papírku: pruhované tělo a řasené konce v jedné ploše
function candy(a = 0xff4f9a, b = 0xfff3dc, wrap = 0xff86bd) {
  return skin(48, 40, (u, v) => {
    const x = (u * 2 - 1) * 1.02, m = Math.abs(x), t = (v - Math.max(-0.55, Math.min(0.55, x)) * 1.15) * TAU, body = m < 0.56 ? 0.46 * Math.pow(Math.max(0, 1 - (m / 0.6) ** 2.6), 0.42) : 0, neck = 0.1, fan = sm(0.58, 1, m);
    const r = Math.max(body, neck + fan * 0.36 * (1 + 0.2 * Math.cos(t * 9))) * (m > 0.985 ? 0.93 : 1); return [x, Math.sin(t) * r, Math.cos(t) * r];
  }, (u, v) => {
    const x = (u * 2 - 1) * 1.02, m = Math.abs(x); if (m > 0.55) return mix(wrap, b, 0.5 + 0.5 * Math.cos(v * TAU * 9) > 0.55 ? 0.55 : m > 0.94 ? 0.8 : 0);
    return (v * 4) % 1 < 0.55 ? a : b;
  });
}
function bonbon() { const k = kit(); k.add(candy().rotateZ(0.42), null); return k.done(0.82); }
// trojité turbo: tři ohnivé bonbóny ve vějíři, n = zbývající náboje
function trojka(n, only = -1) {
  const k = kit(), S = [[0xff7a1c, 0xfff0c2, 0xffa24a], [0xffc414, 0xfff7dc, 0xffd95a], [0xff3d6e, 0xffe6ea, 0xff7d9c]];
  for (let i = Math.max(0, only); i < Math.max(n, only + 1); i++) { const a = only >= 0 ? 0 : (i / 3) * TAU + (n === 1 ? 0 : Math.PI / 2), R = n === 1 ? 0 : 0.5; k.add(candy(...S[i]).scale(0.66, 0.78, 0.78).rotateZ(a).translate(Math.cos(a) * R * 1.05, Math.sin(a) * R * 1.05, 0), null); }
  return k.done(n === 1 ? 1.05 : 0.8);
}
// šlehačka: točený kopeček s malinovým žíháním, posypkou a třešní; trap = s kaluží, aby byla past na trati dobře vidět
function cream(trap) {
  const k = kit(), H = 1.28;
  const rad = (u, t) => (0.78 * Math.pow(1 - u, 0.72) * (1 + 0.1 * Math.sin(u * 19)) + (u < 0.985 ? 0.02 : 0)) * (1 + 0.15 * Math.cos(7 * (t + u * 4.4)));
  k.add(skin(34, 56, (u, v) => {
    const t = v * TAU, r = rad(u, t); return [Math.sin(t) * r, u * H, Math.cos(t) * r];
  }, (u, v) => { const g = 0.5 + 0.5 * Math.cos(7 * (v * TAU + u * 4.4)); return mix(0xff9cc0, 0xfffaf2, sm(0.05, 0.5, g)); }), null);
  k.ball(0xe0183c, 0.02, H + 0.08, 0, 0.17); k.add(rope([[0.02, H + 0.2, 0], [0.07, H + 0.36, 0], [0.18, H + 0.46, 0.02]], 0.022, () => 0x4f8a2c, 10, 6), null);
  const P = [0xff4f9a, 0x38c6f4, 0xffc414, 0x5fd068, 0x9a6bff];
  for (let i = 0; i < 26; i++) { const u = 0.08 + 0.68 * ((i * 0.618) % 1), t = (Math.round(i * 2.7) * TAU) / 7 - u * 4.4 + 0.2 * Math.sin(i * 5), r = rad(u, t) + 0.012; k.add(new THREE.CapsuleGeometry(0.026, 0.085, 3, 6).rotateX(i).rotateZ(i * 1.7), P[i % 5], Math.sin(t) * r, u * H, Math.cos(t) * r); }
  if (trap) k.add(skin(9, 63, (u, v) => { const t = v * TAU, R = u * (1.28 + 0.15 * Math.sin(t * 5) + 0.09 * Math.sin(t * 3 + 1)); return [Math.sin(t) * R, 0.1 * Math.sqrt(Math.max(0, 1 - u * u)) + 0.015, Math.cos(t) * R]; }, (u) => mix(0xfffaf2, 0xff9cc0, sm(0.72, 1, u))), null);
  return k.done(trap ? 1 : 0.86, trap ? 0 : -0.6);
}
// klubíčko: vrstvy vláken v šesti směrech a volný konec
function yarn() {
  const k = kit(), r = 0.066, Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 0, 1); k.ball(0x5a32bb, 0, 0, 0, 0.56);
  // svazky vláken leží přes sebe: každý další je o tloušťku vlákna výš a kryje jen pruh
  [[0.1, 0.15, 1, 0.55, 4], [1, 0.25, 0.15, 0.6, 3], [-0.25, 1, 0.3, 0.655, 2.5], [0.75, -0.55, 0.8, 0.7, 1.5]].forEach(([x, y, z, R, w], j) => {
    Q.setFromUnitVectors(U, new THREE.Vector3(x, y, z).normalize());
    for (let i = -w; i <= w; i++) { const h = i * 0.122, q = Math.sqrt(R * R - h * h); k.add(new THREE.TorusGeometry(q, r, 6, 32).translate(0, 0, h).applyQuaternion(Q), [0x7440dc, 0x8f5cf6, 0xa678ff, 0xbd9aff][j]); }
  });
  k.add(rope([[0.35, -0.55, 0.2], [0.62, -0.7, 0.12], [0.86, -0.6, 0], [1.02, -0.72, -0.05]], 0.062, () => 0xbd9aff, 22, 7), null); return k.done(1);
}
// lízátkový štít: spirálový kotouč, tyčka a mašle
function lolly() {
  const k = kit(), P = [0xff5fa2, 0xfff6e6, 0x45cdf5, 0xfff6e6];
  k.add(skin(40, 95, (u, v) => { const a = u * Math.PI, s = Math.sin(a) ** 0.6, r = 0.68 * s, t = (v - s * 0.85) * TAU, z = (0.19 + 0.02 * Math.cos(v * TAU * 8)) * Math.cos(a); return [Math.cos(t) * r, Math.sin(t) * r, z]; },
    (u, v) => { return P[Math.min(7, Math.floor(v * 8)) % 4]; }), null, 0, 0.24, 0);
  k.add(rope([[0, -0.42, 0], [0, -0.75, 0], [0, -1.12, 0]], 0.066, (u, v) => (v < 0.5 ? 0xffffff : 0xffd3e4), 26, 10, false, 6), null);
  for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(0.17, 12, 8).scale(1.2, 0.72, 0.6).rotateZ(s * 0.35), 0xffc414, s * 0.2, -0.47, 0.06); k.ball(0xffde62, 0, -0.47, 0.1, 0.085); return k.done(0.9, 0.12);
}
// magnet: podkova z červeného cukru s bílým proužkem a skleněnými konci
function magnet() {
  const k = kit(), pts = [[-0.46, 0.62, 0], [-0.47, 0.3, 0], [-0.46, 0, 0], [-0.33, -0.33, 0], [0, -0.47, 0], [0.33, -0.33, 0], [0.46, 0, 0], [0.47, 0.3, 0], [0.46, 0.62, 0]];
  k.add(rope(pts, 0.205, (u, v) => { const m = Math.min(u, 1 - u); if (m < 0.125) return 0xd9f6ff; if (m < 0.15) return 0x4a8ff0; return v > 0.72 && v < 0.94 ? 0xfff3ee : 0xf0203f; }, 100, 18, false, 5), null);
  for (const s of [-1, 1]) { k.add(new THREE.TorusGeometry(0.215, 0.035, 8, 22).rotateX(Math.PI / 2), 0x4a8ff0, s * 0.468, 0.33, 0); for (let i = 0; i < 3; i++) { const a = i * 2.1 + s; k.add(new THREE.OctahedronGeometry(0.075).scale(0.55, 1.5, 0.55), 0x7fe9ff, s * 0.47 + Math.cos(a) * 0.17, 0.86 + 0.1 * (i % 2), Math.sin(a) * 0.17); } }
  return k.done(0.92);
}
// cukrová vlna: točený hřeben kolem perly, s kapkami
function wave() {
  const k = kit(), n = 7;
  k.add(skin(26, 112, (u, v) => {
    const t = v * TAU, w = 0.5 + 0.5 * Math.cos(n * (t - u * 0.35)), h = (0.62 + 0.36 * w) * Math.sin(Math.min(1, u * 1.5) * Math.PI * 0.5), curl = sm(0.55, 1, u), r = 0.36 + 0.46 * u + 0.12 * curl * w; return [Math.sin(t) * r, h - curl * curl * (0.26 + 0.2 * w) - 0.4, Math.cos(t) * r];
  }, (u, v) => { const w = 0.5 + 0.5 * Math.cos(n * (v * TAU - u * 0.35)); return u + 0.1 * w > 0.86 ? 0xffffff : mix(0x0a86d8, 0x4fe6ff, sm(0.05, 0.8, u)); }), null);
  k.ball(0xfff2fb, 0, 0.02, 0, 0.3); k.add(new THREE.TorusGeometry(0.42, 0.07, 8, 40).rotateX(Math.PI / 2), 0x0f86cf, 0, -0.38, 0);
  for (let i = 0; i < n; i++) { const t = (i / n) * TAU + 0.2; k.ball(i % 2 ? 0xffffff : 0x7fecff, Math.sin(t) * 0.92, 0.32 + 0.12 * (i % 3), Math.cos(t) * 0.92, 0.07 + 0.02 * (i % 2)); }
  return k.done(0.92);
}
// želé guma: průsvitně zelená pneumatika se vzorkem a cukrovým středem; tyre = jen běhoun na kolo auta (osa x)
function gummy(tyre) {
  const k = kit(), n = 14, R = tyre ? 0.37 : 0.52, r = tyre ? 0.1 : 0.25;
  k.add(skin(70, 26, (u, v) => { const t = u * TAU, a = v * TAU, out = Math.cos(a), tread = sm(0.35, 0.75, out) * (Math.cos(n * t + 2.2 * Math.sin(a)) > 0 ? 1 : 0), q = r * (1 + 0.2 * tread); const X = (R + out * q * (tyre ? 0.9 : 1)); return [Math.cos(t) * X, Math.sin(t) * X, Math.sin(a) * q * (tyre ? 1.75 : 1.05)]; },
    (u, v) => { const o = Math.cos(v * TAU); return mix(0x0a9c3e, 0x5cf04a, sm(-0.4, 1, o) * 0.8); }), null);
  if (tyre) { const g = k.done(1); g.rotateY(Math.PI / 2); g.computeBoundingSphere(); return g; }
  k.add(new THREE.TorusGeometry(0.3, 0.075, 10, 36).scale(1, 1, 2.1), 0xfff1c9); for (let i = 0; i < 18; i++) { const t = i * 2.4, a = 0.5 + ((i * 0.37) % 1) * 2.1 * (i % 2 ? 1 : -1); k.add(new THREE.OctahedronGeometry(0.03), 0xffffff, Math.cos(t) * (R + Math.cos(a) * r * 1.05), Math.sin(t) * (R + Math.cos(a) * r * 1.05), Math.sin(a) * r * 1.12); } return k.done(0.95);
}
// sirupový déšť: mráček z cukrové vaty, po kterém stéká jantarový sirup a padají kapky
function syrup() {
  const k = kit(), A = [0xffa51a, 0xf07f06, 0xffc04a];
  for (const [x, y, z, r, c] of [[0, 0.3, 0, 0.44, 0xffffff], [-0.42, 0.18, 0.05, 0.32, 0xfff0f7], [0.44, 0.2, -0.02, 0.34, 0xfff0f7], [-0.2, 0.44, -0.12, 0.3, 0xffffff], [0.24, 0.48, 0.08, 0.3, 0xffffff], [-0.12, 0.14, 0.26, 0.28, 0xffe2ef], [0.18, 0.14, -0.27, 0.28, 0xffe2ef]]) k.ball(c, x, y, z, r);
  // poleva na vrchu mráčku se stékajícími prameny
  k.add(skin(16, 72, (u, v) => { const t = v * TAU, run = 0.5 + 0.5 * Math.cos(6 * t + Math.sin(t * 2)), a = u * (1.05 + 0.55 * run), R = 0.5 + 0.03 * Math.sin(u * Math.PI); return [Math.sin(t) * Math.sin(a) * R * 1.32, 0.4 + Math.cos(a) * R * 0.86, Math.cos(t) * Math.sin(a) * R]; }, (u) => mix(A[2], A[1], sm(0.2, 1, u))), null);
  for (let i = 0; i < 6; i++) { const x = -0.5 + i * 0.2, z = 0.16 * Math.sin(i * 2.4), y = -0.34 - 0.34 * ((i * 0.618) % 1), r = 0.085 + 0.02 * (i % 2); k.ball(A[i % 2], x, y, z, r, 1.15); k.add(new THREE.ConeGeometry(r * 0.88, r * 2, 12), A[i % 2], x, y + r * 1.45, z); }
  return k.done(0.95);
}
// arénové zbraně: přísavka na cukrové hůlce, ledový krystal, obří kobliha a časovaná bomba
function plunger() {
  const k = kit();
  k.add(skin(22, 40, (u, v) => { const t = v * TAU, P = u < 0.5 ? [0.1 + 0.6 * Math.sin(u * Math.PI) ** 1.6, 0.42 - 0.42 * sm(0, 1, u * 2) - 0.12 * u] : [0.7 - 0.56 * (u - 0.5) * 2, -0.06 + 0.3 * Math.sin((u - 0.5) * Math.PI)]; return [Math.sin(t) * P[0], P[1] - 0.38, Math.cos(t) * P[0]]; }, (u) => (u < 0.42 ? mix(0xff5a4a, 0xe0202e, u * 2.4) : u < 0.56 ? 0xff8d7a : 0xa81224)), null);
  k.add(new THREE.TorusGeometry(0.68, 0.055, 8, 36).rotateX(Math.PI / 2), 0xffb3a3, 0, -0.44, 0);
  k.add(rope([[0, 0, 0], [0, 0.45, 0], [0, 0.98, 0]], 0.095, (u, v) => (v < 0.5 ? 0xffffff : 0xff4f6a), 40, 12, false, 3), null); k.ball(0xffc414, 0, 1.0, 0, 0.13); k.add(new THREE.TorusGeometry(0.13, 0.05, 8, 20).rotateX(Math.PI / 2), 0xffc414, 0, 0.06, 0); return k.done(0.85, -0.1);
}
function crystal(x, y, z, r, l, dir, c, k) { const Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize()), a = new THREE.CylinderGeometry(r * 0.82, r, l, 6).translate(0, l / 2, 0), b = new THREE.ConeGeometry(r * 0.82, r * 1.5, 6).translate(0, l + r * 0.75, 0); k.add(a.toNonIndexed().applyQuaternion(Q), c, x, y, z).computeVertexNormals(); k.add(b.toNonIndexed().applyQuaternion(Q), 0xe9fdff, x, y, z).computeVertexNormals(); }
function iceShot() {
  const k = kit(), P = [0x7fe6ff, 0x3fbdf5, 0xaef2ff]; k.add(new THREE.IcosahedronGeometry(0.36, 0), 0x2f9fe8);
  [[1, 0, 0], [-1, 0.1, 0], [0, 1, 0.1], [0.1, -1, 0], [0, 0, 1], [0, 0.1, -1]].forEach((d, i) => crystal(0, 0, 0, 0.17, 0.5, d, P[i % 3], k));
  for (let i = 0; i < 8; i++) crystal(0, 0, 0, 0.1, 0.38, [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1], P[(i + 1) % 3], k); return k.done(0.95);
}
// námraza na zasaženém autě: krystaly kolem kol a na kapotě (jednotky auta)
function frost() { const k = kit(), P = [0x8fe9ff, 0x4fc4f7, 0xc9f7ff]; for (let i = 0; i < 26; i++) { const a = i * 2.399, q = 0.95 + 0.22 * Math.sin(i * 1.7); crystal(Math.sin(a) * q * 0.86, 0.06 + 0.1 * (i % 3), Math.cos(a) * q * 1.12, 0.1 + 0.05 * (i % 3), 0.22 + 0.34 * ((i * 0.618) % 1), [Math.sin(a) * 0.55, 1, Math.cos(a) * 0.55], P[i % 3], k); } return k.done(1); }
function donut() {
  const k = kit(), top = (t) => 0.1 + 0.09 * Math.sin(t * 7) + 0.05 * Math.sin(t * 3 + 1), G = [0xffffff, 0x38c6f4, 0xffc414, 0x5fd068, 0x9a6bff];
  k.add(new THREE.TorusGeometry(0.56, 0.31, 18, 48).rotateX(Math.PI / 2), 0xd98a3d); k.add(new THREE.TorusGeometry(0.56, 0.314, 12, 48).scale(1, 1, 0.16).rotateX(Math.PI / 2), 0xf6cf94);
  k.add(skin(56, 18, (u, v) => { const t = u * TAU, a = -top(t) * 1.7 + v * (Math.PI + 2 * top(t) * 1.7), q = 0.345; return [Math.sin(t) * (0.56 + Math.cos(a) * q), Math.sin(a) * q + 0.015, Math.cos(t) * (0.56 + Math.cos(a) * q)]; }, () => 0xff5fa8, 'u'), null);
  for (let i = 0; i < 44; i++) { const t = i * 2.399, a = 0.35 + 2.4 * ((i * 0.7549 + 0.13 * Math.sin(i * 7)) % 1), q = 0.36; k.add(new THREE.CapsuleGeometry(0.024, 0.09, 3, 6).rotateZ(Math.PI / 2).rotateY(i * 1.9), G[i % 5], Math.sin(t) * (0.56 + Math.cos(a) * q), Math.sin(a) * q + 0.01, Math.cos(t) * (0.56 + Math.cos(a) * q)); } return k.done(0.95);
}
function bomb() {
  const k = kit(); k.add(skin(30, 44, (u, v) => { const t = v * TAU, a = u * Math.PI, q = 0.66 * (1 + 0.012 * Math.cos(t * 12) * Math.sin(a)); return [Math.sin(t) * Math.sin(a) * q, Math.cos(a) * q, Math.cos(t) * Math.sin(a) * q]; }, () => 0x4a2416), null);
  k.add(skin(14, 66, (u, v) => { const t = v * TAU, a = u * Math.PI * (0.35 + 0.06 * Math.sin(t * 6) + 0.03 * Math.sin(t * 4 + 1)), q = 0.67 + 0.045 * Math.sqrt(1 - u * u); return [Math.sin(t) * Math.sin(a) * q, Math.cos(a) * q, Math.cos(t) * Math.sin(a) * q]; }, () => 0xff4f86), null);
  k.add(new THREE.TorusGeometry(0.665, 0.05, 8, 44).rotateX(Math.PI / 2), 0xffc414, 0, -0.06, 0); for (let i = 0; i < 10; i++) { const t = i / 10 * TAU; k.ball(0xfff3d0, Math.sin(t) * 0.69, -0.06, Math.cos(t) * 0.69, 0.055); }
  for (let i = 0; i < 18; i++) { const t = i * 2.4, a = 0.2 + 0.7 * ((i * 0.618) % 1); k.ball([0xffffff, 0xffe27a, 0x8fe9ff][i % 3], Math.sin(t) * Math.sin(a) * 0.71, Math.cos(a) * 0.71, Math.cos(t) * Math.sin(a) * 0.71, 0.034); }
  k.add(new THREE.CylinderGeometry(0.17, 0.2, 0.16, 18), 0xffc414, 0, 0.7, 0); k.add(rope([[0, 0.76, 0], [0.03, 0.95, 0], [0.16, 1.08, 0.03], [0.3, 1.07, 0]], 0.045, (u) => (u > 0.82 ? 0xffe27a : 0xfff3dc), 16, 8), null); k.add(new THREE.OctahedronGeometry(0.13), 0xffa51a, 0.33, 1.08, 0); k.add(new THREE.OctahedronGeometry(0.08).rotateX(0.7), 0xfff6c0, 0.36, 1.12, 0.03); return k.done(0.9, -0.08);
}
// balónek života v aréně: kapka s uzlíkem a provázkem k autu (x = strana)
function balloon(i) {
  const k = kit(), c = [0xff2f5c, 0xffb91f, 0x18cfd0][i], x = (i - 1) * 0.53, y = i === 1 ? 2.56 : 2.16;
  k.add(skin(20, 26, (u, v) => { const t = v * TAU, a = u * Math.PI, q = 0.29 * Math.sin(a) * (1 - 0.16 * u); return [Math.sin(t) * q, Math.cos(a) * 0.36 - 0.05 * u, Math.cos(t) * q]; }, () => c), null, x, y, -0.55); k.add(new THREE.ConeGeometry(0.055, 0.08, 10), c, x, y - 0.44, -0.55);
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x, y - 0.46, -0.55), new THREE.Vector3(x * 0.85, y * 0.62 + 0.2, -0.62), new THREE.Vector3(x * 0.3, 0.75, -0.55)]), 12, 0.012, 5), 0xfff3dc); return k.done(1);
}
// dárková krabice: víko, dvě stuhy a velká mašle
function gift([base, lid, ribbon, band]) {
  const k = kit(); k.add(roundBox(1.2, 0.92, 1.2, 0.13, 4), base, 0, -0.16, 0); k.add(roundBox(1.36, 0.34, 1.36, 0.1, 4), lid, 0, 0.42, 0);
  for (const [w, d, c] of [[0.27, 1.235, ribbon], [1.235, 0.27, band]]) { k.add(roundBox(w, 0.94, d, 0.045, 2), c, 0, -0.155, 0); k.add(roundBox(w * (w > 1 ? 1.128 : 1), 0.365, d * (d > 1 ? 1.128 : 1), 0.045, 2), c, 0, 0.42, 0); }
  // smyčky mašle: tlusté stočené stuhy
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = i % 2 ? ribbon : band, cv = new THREE.CatmullRomCurve3([[0, 0, 0], [0.3, 0.32, 0], [0.56, 0.36, 0], [0.62, 0.14, 0], [0.32, 0.03, 0]].map((p) => new THREE.Vector3(...p)), true);
    k.add(new THREE.TubeGeometry(cv, 30, 0.075, 8, true).scale(1, 1, 2.1).rotateY(a), c, 0, 0.6, 0); }
  for (const s of [-1, 1]) k.add(rope([[0, 0.62, 0], [s * 0.3, 0.68, 0.28], [s * 0.5, 0.6, 0.62], [s * 0.6, 0.42, 0.76]], 0.06, () => ribbon, 20, 7).scale(1, 1, 1), null);
  k.ball(ribbon, 0, 0.7, 0, 0.17, 0.85); return k.done(1.04);
}
export const GIFT = [[0xff78ad, 0xffa3cb, 0xfff2c4, 0x9b6bff], [0x3fbdf5, 0x84dcff, 0xffffff, 0xff5f9e], [0xffb51f, 0xffd766, 0xff4f86, 0xfffaf0], [0x55cf72, 0x98ec9d, 0xfff6d0, 0xff6aa8]];
export const GIFT_COL = [0xff78ad, 0x3fbdf5, 0xffb51f, 0x55cf72];

const MAKE = { 'p-bonbon': bonbon, 'p-slehacka': () => cream(false), past: () => cream(true), 'p-klubicko': yarn, 'p-stit': lolly, magnet, trojka: () => trojka(3), trojka2: () => trojka(2), trojka1: () => trojka(1), naboj0: () => trojka(1, 0), naboj1: () => trojka(1, 1), naboj2: () => trojka(1, 2), vlna: wave, gumy: () => gummy(false), behoun: () => gummy(true), sirup: syrup, prisavka: plunger, led: iceShot, namraza: frost, kobliha: donut, bomba: bomb, balonek0: () => balloon(0), balonek1: () => balloon(1), balonek2: () => balloon(2), ...Object.fromEntries(GIFT.map((c, i) => ['krabice' + i, () => gift(c)])) };
const cache = new Map();
// síť bonusu podle jména; sdílí se mezi závody a neruší se
export function bonusGeo(name) { if (!cache.has(name)) cache.set(name, MAKE[name] ? MAKE[name]() : null); return cache.get(name); }

// Cukrová glazura: měkký odlesk oblohy a světlý okraj, takže předmět vynikne na světlé trati i v noci. glow = průsvitné želé
const mats = {};
export function bonusMat(glow = false) {
  const key = glow ? 'zele' : 'cukr'; if (mats[key]) return mats[key];
  const m = mats[key] = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 74, specular: 0x6a6a72, transparent: glow, opacity: glow ? 0.86 : 1 }); m.userData.keep = true;
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      { vec3 bn = normalize(normal), be = normalize(vViewPosition); float bf = 1. - clamp(dot(bn, be), 0., 1.); vec3 br = reflect(-be, bn);
        float win = smoothstep(.55, .8, br.y) * (1. - smoothstep(.93, 1., br.y)) * smoothstep(-.75, -.2, br.x + .35 * br.z);
        outgoingLight = outgoingLight * .84 + diffuseColor.rgb * ${glow ? '.3' : '.2'} + mix(diffuseColor.rgb, vec3(1.), .4) * bf * bf * bf * .4 + vec3(1., .99, .96) * win * .2; }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'bonus-' + key; return m;
}
