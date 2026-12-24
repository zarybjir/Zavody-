// Tvar velryby bez kreslení: páteř, průřezy a tři polohy. Místní osy: x = od čumáku k ocasu, y = nahoru, z = do strany.
const POW = 2.5, HINGE = { x: 84, y: -6 }, SPLIT = -0.16;   // SPLIT = výška tlamy v podílu poloviční výšky těla
const PTS = [[-4, -4, -6], [60, 0, -6], [150, 0, -5], [220, 0, -4], [272, 0, 8], [312, 6, 42], [334, 20, 80], [342, 52, 104]];
const W = [[0, 0], [70, 60], [120, 70], [205, 68], [250, 53], [290, 36], [325, 24], [360, 16], [400, 13]], H = [[0, 0], [70, 33], [120, 36], [205, 36], [250, 30], [290, 24], [325, 18], [360, 14], [400, 12]];
const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
// hladká křivka přes body bez překmitů (monotónní Hermite)
const cubic = (K, x) => { let i = 0; while (i < K.length - 2 && x > K[i + 1][0]) i++; const d = (n) => (K[n + 1][1] - K[n][1]) / (K[n + 1][0] - K[n][0]), m = (n) => { if (n === 0) return d(0); if (n === K.length - 1) return d(n - 1); const a = d(n - 1), b = d(n); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }, h = K[i + 1][0] - K[i][0], u = Math.min(1, Math.max(0, (x - K[i][0]) / h)), v = 1 - u; return K[i][1] * (1 + 2 * u) * v * v + m(i) * h * u * v * v + K[i + 1][1] * u * u * (3 - 2 * u) - m(i + 1) * h * u * u * v; };
const NOSE = 70, size = (K, l) => (l < NOSE ? K[1][1] * (1 - (1 - l / NOSE) ** 2.3) ** (1 / 2.3) : cubic(K.slice(1), l));

// vysoké čelo: horní polovina hlavy je vyšší než dolní a vpředu strmá, k zádům přechází do běžné výšky
const FRONT = 46, top = (l) => { const n = l < FRONT ? (1 - (1 - l / FRONT) ** 2.7) ** (1 / 2.7) : 1, t = Math.min(1, Math.max(0, (l - 70) / 62)), k = t * t * (3 - 2 * t); return 52 * n * (1 - k) + size(H, l) * k; };
const N = 200, raw = []; for (let i = 0; i < PTS.length - 1; i++) for (let k = 0; k < 60; k++) raw.push([0, 1, 2].map((q) => cat(PTS[Math.max(0, i - 1)][q], PTS[i][q], PTS[i + 1][q], PTS[Math.min(PTS.length - 1, i + 2)][q], k / 60))); raw.push(PTS.at(-1));
const D = [0]; for (let i = 1; i < raw.length; i++) D.push(D[i - 1] + Math.hypot(...[0, 1, 2].map((q) => raw[i][q] - raw[i - 1][q])));
export const LEN = D.at(-1);
const at = (l) => { let i = 1; while (i < D.length - 1 && D[i] < l) i++; const t = (l - D[i - 1]) / (D[i] - D[i - 1]); return raw[i].map((v, q) => raw[i - 1][q] + (v - raw[i - 1][q]) * t); };
// řez v délce l od čumáku: střed c, směr t, bok s, nahoru u, poloviční šířka w a výška h
export function ring(l) {
  const c = at(l), a = at(Math.max(0, l - 3)), b = at(Math.min(LEN, l + 3)), m = Math.hypot(...b.map((v, q) => v - a[q])), t = b.map((v, q) => (v - a[q]) / m), k = Math.hypot(t[0], t[2]), s = [-t[2] / k, 0, t[0] / k], u = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
  return { l, c, t, s, u, w: size(W, l), h: size(H, l), hu: Math.max(size(H, l), top(l)) };
}
export const RINGS = Array.from({ length: N + 1 }, (_, i) => ring(LEN * i / N));
// bod povrchu: úhel f (0 = bok s, π/2 = hřbet), off = posun dovnitř v metrech
export function skin(R, f, off = 0) { const C = Math.cos(f), Q = Math.sin(f), w = Math.max(0, R.w - off), h = Math.max(0, (Q > 0 ? R.hu : R.h) - off), a = Math.sign(C) * Math.abs(C) ** (2 / POW) * w, b = Math.sign(Q) * Math.abs(Q) ** (2 / POW) * h; return [0, 1, 2].map((q) => R.c[q] + R.s[q] * a + R.u[q] * b); }
export const splitAngle = Math.asin(Math.abs(SPLIT) ** (POW / 2));   // úhel tlamy pod vodorovnou osou řezu
// spára mezi čelistmi: vpředu pod osou, ke koutkům stoupá do úsměvu
export const seam = (l) => { const t = Math.min(1, Math.max(0, (l - 10) / 82)); return -splitAngle + 0.8 * t * t * (3 - 2 * t); };
// vzdálenost od povrchu (kladná uvnitř, přibližně v metrech)
export function depth(p) {
  let R = null, best = 1e9; for (const r of RINGS) { const d = (p[0] - r.c[0]) ** 2 + (p[1] - r.c[1]) ** 2 + (p[2] - r.c[2]) ** 2; const along = Math.abs((p[0] - r.c[0]) * r.t[0] + (p[1] - r.c[1]) * r.t[1] + (p[2] - r.c[2]) * r.t[2]); if (along < 2.5 && d < best) { best = d; R = r; } }
  if (!R) return -20; const v = p.map((x, q) => x - R.c[q]), a = v[0] * R.s[0] + v[1] * R.s[1] + v[2] * R.s[2], b = v[0] * R.u[0] + v[1] * R.u[1] + v[2] * R.u[2], f = (Math.abs(a / R.w) ** POW + Math.abs(b / (b > 0 ? R.hu : R.h)) ** POW) ** (1 / POW); return (1 - f) * Math.min(Math.hypot(a, b) / (f || 1), R.w);
}
// polohy pro cesty 0–2: bod čumáku a směr k ocasu
const pose = (x, y, z, yaw) => ({ x, y, z, yaw });
export const POSES = [pose(78, 8, 244, Math.atan2(0.686, 0.728)), pose(292, -15, 146, Math.PI), pose(78.5, -21, 98.6, 0.325)];
export const toLocal = (P, x, y, z) => { const c = Math.cos(P.yaw), s = Math.sin(P.yaw), dx = x - P.x, dz = z - P.z; return [dx * c - dz * s, y - P.y, dx * s + dz * c]; };
export const toWorld = (P, l) => { const c = Math.cos(P.yaw), s = Math.sin(P.yaw); return [P.x + l[0] * c + l[2] * s, P.y + l[1], P.z - l[0] * s + l[2] * c]; };
// výška hřbetu nad bodem (místně), NaN mimo tělo
export function backAt(P, x, z) { let lo = P.y - 40, y = NaN; for (let h = P.y + 60; h > lo; h -= 0.5) if (depth(toLocal(P, x, h, z)) > 0) { y = h; break; } return y; }
export { HINGE, SPLIT, POW };
