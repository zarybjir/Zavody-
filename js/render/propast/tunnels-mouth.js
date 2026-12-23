// Ústí hlavního tunelu (k1): z lemu otvoru vytéká roztavený pendrekový převis. Vlevo pokračuje podél silnice jako jazyk s teplou
// lucernou, nahoře se zkracuje a kape, vpravo hned mizí v lemu, aby výhled na věž zůstal volný.
import { polar } from './shape.js';

// skalní prahy vedle silnice v ústích: mezi krajnicí a stěnou by jinak bylo vidět dolů na holý rám otvoru; vpředu se lámou do hloubky
function sills(kit, sh, { parts, FACE }) {
  for (const b of parts) { if (b.kind !== 'bore' || b.o.id === 'okno' || b.o.id === 'most') continue; const o = b.o, r = sh.track.ribs[o.rib], s0 = r.s[r.index(o.s)], hw = r.hw[r.index(o.s)], key = 'o' + b.id;
    for (const sd of [-1, 1]) { let c = -14; while (c < 16) { const p = sh.at(r, s0 + c, sd * (hw + 1.5)); if (Math.hypot(p[0], p[2]) < FACE) break; c += 0.25; } if (c > 15) continue;
      const nu = 7, nv = 9, V = [-5.5, -4, -2.8, -1.7, -0.7, 0.2, 0.8, 1.1, 1.2, 1], Y = [0, 0, 0, 0, 0.03, 0.1, 0.35, 0.9, 1.7, 2.8];
      const g = kit.sheet(nu, nv, (u, v, i, j) => { const x = hw - 0.4 + u * 4.6, n = sh.noise(u * 3 + o.th, V[j] / 2, sd * 5), y = -0.3 + 0.75 * u + (i ? 0.3 * n : 0) - Y[j]; return sh.at(r, s0 + c + V[j] + (j > 5 ? 0.35 * n : 0), sd * x, y); }, { flip: sd < 0, uv: (u, v) => [u, v] });
      g.setAttribute('color', new kit.T.Float32BufferAttribute(Array.from({ length: g.attributes.position.count * 3 }, (_, i) => i % 3 === 2 ? 0.51 : 0.012), 3)); kit.put('tunel', g, { key, name: 'Tunel ' + key }); } }
}

export function buildMouth(kit, sh, api) {
  sills(kit, sh, api); const { parts, pMain, blocked, LESK, FACE, mix } = api;
  const { T, low, put } = kit, { main, smooth, noise } = sh, b = parts.find((q) => q.kind === 'bore' && q.o.id === 'usti'); if (!b) return;
  const o = b.o, M = Math.PI / 180 * sh.W.RW, s0 = main.s[main.index(o.s)], key = pMain.id + Math.floor((pMain.len - 1) / 40), name = 'Tunel ' + key, P26 = 2.6;
  const road = (l, x, y) => sh.at(main, s0 + l, x, y), hw = main.hw[main.index(o.s)], D3 = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
  const lf = road(0, -hw, 0), sg = D3(polar(o.th + 5, sh.W.RW, o.floor), lf) < D3(polar(o.th - 5, sh.W.RW, o.floor), lf) ? 1 : -1;   // na kterou stranu úhlu leží levý okraj
  // f = −1,4 levá pata hluboko pod okrajem silnice, 0 bok, π/2 vrchol, 2,75 pravé rameno; délka převisu v m
  const F0 = -1.4, F1 = 2.75, len = (f) => mix(0.35, 1, smooth(-1.4, -0.75, f)) * mix(6.5, 12.5, smooth(-1, 0.3, f)) * (1 - 0.32 * smooth(0.7, 1.6, f)) * (1 - 0.95 * smooth(1.45, 2.6, f)) + 0.9 * noise(f * 2.6, 3, 8);
  const unit = (f) => { if (f < 0) { const v = 0.87 * f; return [Math.max(0.86, Math.max(0, 1 - (-v) ** P26) ** (1 / P26)), v]; } const c = Math.cos(f), s = Math.sin(f), g = 1 / (Math.abs(c) ** P26 + Math.abs(s) ** P26) ** (1 / P26); return [c * g, s * g]; };
  const pt = (f, l, off) => {
    const [c, s] = unit(f), t = smooth(-1, 8, l), lobe = 0.34 * (1 - Math.min(1, Math.abs(noise(f * 2.3 + 5, l / 7, 3)) * 3.6)) * smooth(0, 3, l);
    const A = polar(o.th + sg * c * (o.w / 2 - 0.75 + off) / M, FACE - l, o.y + s * (o.h / 2 - 0.75 + off)), x = c * (mix(o.w / 2 - 0.5, hw + 2.9, t) + off - lobe), y = 4.4 + s * (mix(o.h / 2 - 0.5, 6.3, t) + off - lobe * 0.7), B = road(l, -x, y);
    return A.map((v, m) => mix(v, B[m], t));
  };
  // uzavřený průřez: vnitřek od lemu ke špičce, oblý okraj, vnějšek zpátky do skály
  const TH = (v) => mix(1.5, 0.62, v), prof = [...[0, 0.12, 0.26, 0.42, 0.58, 0.74, 0.88].map((v) => [v, 0]), [0.96, 0.03], [1, 0.25], [1, 0.75], [0.95, 1.02], ...[0.8, 0.6, 0.38, 0.18, 0].map((v) => [v, 1])], nu = low ? 26 : 46;
  const g = kit.sheet(nu, prof.length - 1, (u, v, i, j) => { const f = mix(F0, F1, i / nu), [t, w] = prof[j], e = Math.min(1, Math.min(i, nu - i) / 3), L = Math.max(1.2, len(f)); return pt(f, -2.6 + (L + 2.6) * t, w * TH(t) * mix(0.35, 1, e)); }, { uv: (u, v) => [v * 4, u * 5] });
  g.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: g.attributes.position.count * 3 }, (_, i) => i % 3 === 2 ? 0.51 : 0.012), 3)); put('tunel', g, { key, name });

  // kapky vytažené z okraje: nad silnicí končí 7,3 m vysoko, vedle ní smějí níž
  const drops = low ? 7 : 11; for (let k = 0; k < drops; k++) {
    const f = mix(0.3, 2.1, (k + 0.5 + 0.6 * (kit.rand() - 0.5)) / drops), l = Math.max(1.2, len(f)) - 0.45, p = pt(f, l, 0.3), y0 = road(l, 0, 0)[1], x = Math.abs(unit(f)[0]) * (hw + 2.9), low0 = x > hw + 1 ? 5.4 : 7.3, L = Math.min(0.9 + 2.4 * kit.rand() ** 1.6, p[1] - y0 - low0); if (L < 0.5 || blocked([p[0], p[1] - L, p[2]], 0.45)) continue; const R = 0.3 + 0.16 * kit.rand();
    put('tunel', kit.tube([0.3, 0.1, -0.04, -0.14, -0.27, -0.43, -0.6, -0.76, -0.88, -0.96, -1].map((h) => [p[0], p[1] + (h > 0 ? h : h * L), p[2]]), (s, t) => R * (0.5 + 1.75 * Math.exp(-((t / 0.3) ** 1.5)) + 0.34 * Math.exp(-(((t - 0.87) / 0.1) ** 2)) - 0.45 * smooth(0.9, 1, t)), { sides: low ? 6 : 8, color: LESK }), { key, name });
  }

  // háček z točeného pendreku: vyrůstá z boku převisu a nese velkou lucernu vedle silnice; druhá visí uvnitř ústí
  const hang = (q, y1, s) => { put('litina', kit.tube([[q[0], q[1] + 0.95 * s, q[2]], [q[0], y1, q[2]]], 0.09, { sides: 6, color: 0x1c1210, cap: false }), { key, name }); kit.lantern(q, s, { r: 18, power: 1.2 }); };
  const X = hw + 3, r0 = pt(0.25, 7.5, 0.62), A = [r0, road(11, -X, 8.2), road(14, -X, 9), road(16.6, -X, 9), road(18.1, -X, 8.3), road(18.3, -X, 7.6)], arm = []; for (let i = 0; i < A.length - 1; i++) for (let k = 0; k < 4; k++) { const P = [A[Math.max(0, i - 1)], A[i], A[i + 1], A[Math.min(A.length - 1, i + 2)]], t = k / 4; arm.push([0, 1, 2].map((m) => 0.5 * (2 * P[1][m] + (P[2][m] - P[0][m]) * t + (2 * P[0][m] - 5 * P[1][m] + 4 * P[2][m] - P[3][m]) * t * t + (3 * P[1][m] - P[0][m] - 3 * P[2][m] + P[3][m]) * t ** 3))); } arm.push(A[A.length - 1]);
  for (const g of kit.rope(arm, 0.42, { strands: 3, pitch: 2.6, sides: low ? 5 : 7, step: 0.4 })) put('litina', g, { color: 0x241814, key, name });
  hang(road(18.3, -X, 5.2), A[5][1] + 0.2, 1.45); { const r = pt(0.62, 1.4, 0.1), q = [r[0], road(1.4, 0, 6.2)[1], r[2]]; if (!blocked(q, 0.7)) hang(q, r[1] + 0.3, 1.15); }
  for (const [l, x, y] of [[5, -hw - 0.5, 3.5], [2, 0, 9]]) kit.lamp(road(l, x, y), { color: 0xffa648, r: 14, power: 0.8, halo: 0 });
}
