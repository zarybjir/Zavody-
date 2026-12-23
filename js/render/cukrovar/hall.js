// Prosklená hala: bílá žebra klenby, sloupy silnice, lana doskokové plošiny, hladina sirupu a cukrové kopce venku.
import { mulberry32 } from '../../core/util.js';
import { PAL } from './kit.js';

export const POOL = -13;
export function buildHall(kit, road) {
  const { T, track, put, low } = kit, G = track.def.cukrovar, { x0, x1, z0, z1, top } = G.hall, wall = 84, rise = top - wall + 6, NX = 11, NA = 14, V = kit.beam;
  // ---------- žebra ----------
  const X = (i) => x0 + (x1 - x0) * i / NX, roof = (k) => { const a = Math.PI * k / NA; return [wall + Math.sin(a) * rise, -Math.cos(a) * z1]; }, rib = (g, x) => put('frame', g, { key: 'h' + Math.floor((x - x0) / 135), name: 'Hala', shadow: false, color: 0xffffff });
  for (let i = 0; i <= NX; i++) { const x = X(i), main = i % 3 === 0 || i === NX; for (const z of [z0, z1]) { rib(V([x, POOL, z], [x, wall, z], main ? 2.6 : 1.6), x); if (main) put('gloss', new T.CylinderGeometry(2.6, 3.2, 3, low ? 10 : 18).translate(x, POOL + 1.5, z), { color: PAL.mint, name: 'Patky haly' }); } for (let k = 0; k < NA; k++) { const [y, z] = roof(k), [v, w] = roof(k + 1); rib(V([x, y, z], [x, v, w], main ? 2.3 : 1.3), x); } }
  for (let i = 0; i < NX; i++) { const a = X(i), b = X(i + 1); for (let k = 0; k <= NA; k++) { const [y, z] = roof(k); rib(V([a, y, z], [b, y, z], k % 7 ? 0.8 : 2), a); } for (const z of [z0, z1]) for (let y = 11; y < wall; y += 24) rib(V([a, y, z], [b, y, z], 0.8), a); }
  // čelní stěny: mřížka vynechá průjezdy a průlet silnic (žebro nesmí být blíž než 5 m od vozovky)
  const near = (x, y, z) => track.ribs.some((r) => { for (let i = 0; i < r.segs; i++) if (!r.gap[i] && Math.abs(r.px[i] - x) < 5 && Math.abs(r.pz[i] - z) < r.hw[i] + 4 && y > r.py[i] - 2.5 && y < r.py[i] + 13) return true; return false; });
  const piece = (a, b, w) => { const n = Math.ceil(Math.hypot(b[1] - a[1], b[2] - a[2]) / 4), P = (t) => a.map((v, i) => v + (b[i] - v) * t); let s = -1; for (let k = 0; k <= n; k++) { const free = k < n && !near(...P((k + 0.5) / n)); if (free && s < 0) s = k; if (!free && s >= 0) { rib(V(P(s / n), P(k / n), w), a[0]); s = -1; } } };
  for (const x of [x0, x1]) { for (let z = -93; z <= 93; z += 31) piece([x, POOL, z], [x, wall + Math.sqrt(1 - (z / z1) ** 2) * rise, z], 1.3); for (let y = 11; y < top; y += 24) { const z = y <= wall ? z1 : z1 * Math.sqrt(Math.max(0, 1 - ((y - wall) / rise) ** 2)); piece([x, y, -z], [x, y, z], 0.9); } }

  // ---------- sloupy pod silnicí ----------
  const col = kit.inst('Sloupy', new T.CylinderGeometry(1.25, 1.55, 1, low ? 9 : 16, 1, true), 'matte'), collar = kit.inst('Hlavice sloupů', new T.CylinderGeometry(2.3, 1.35, 1.5, low ? 9 : 16), 'gloss'), foot = kit.inst('Patky sloupů', new T.CylinderGeometry(1.75, 2.5, 1.6, low ? 9 : 16), 'gloss');
  const free = (x, z, y, own) => !track.ribs.some((r) => { if (r.ramp) return false; for (let i = 0; i < r.segs; i++) if (!r.gap[i] && r.py[i] < y - 4 && Math.hypot(r.px[i] - x, r.pz[i] - z) < r.hw[i] + 3.6) return true; return false; }) && Math.abs(x) + 0 < 1e4 && !(Math.abs(x) < 33 && Math.abs(z) < 62) && !(z > -34 && z < 34 && x < 62 && x > -150 && y > 20);
  for (const r of track.ribs) { if (r.ramp) continue; let last = -99; for (let i = 0; i < r.segs; i++) { const y = r.py[i] - 1.5, d = r.s[i] - last; if (r.gap[i] || d < 26 || y < POOL + 3 || r !== track.main && road.other(r, [r.px[i], r.py[i], r.pz[i]], 2)) continue; if (!free(r.px[i], r.pz[i], r.py[i], r)) continue; last = r.s[i]; const h = y - 1.5 - POOL; col({ p: [r.px[i], POOL + h / 2, r.pz[i]], s: [1, h, 1], color: PAL.cream }); collar({ p: [r.px[i], y - 0.75, r.pz[i]], color: PAL.mint }); foot({ p: [r.px[i], POOL + 0.8, r.pz[i]], color: PAL.mint }); } }

  // ---------- lana doskokové plošiny ----------
  for (const s of [G.marks.land + 5, G.marks.land + 33, G.marks.plat]) for (const sd of [-1, 1]) { const w = track.main.hw[track.main.index(s)] + 1.1, p = road.at(track.main, s, sd * w, -0.6), y = wall + Math.sqrt(1 - (p[2] / z1) ** 2) * rise; put('cane', kit.tube([p, [p[0], y, p[2]]], 0.42, { sides: low ? 6 : 9 }), { color: PAL.yellow, name: 'Lana', key: 'lana' }); put('gloss', new T.SphereGeometry(1.15, low ? 9 : 16, low ? 6 : 10).translate(...p), { color: PAL.red, name: 'Lana', key: 'lana' }); }

  // ---------- hladina ----------
  const water = kit.patch(kit.make({ color: 0x74d9c4, shininess: 120, specular: 0x9a9a9a }), 'hladina', {
    pars: 'float wv(vec2 p){ return sin(p.x*.9+uTime*.8)*sin(p.y*1.1-uTime*.6)+.6*sin(p.x*.37-p.y*.53+uTime*.5); }\n',
    color: `vec2 q=vPos.xz*.16; float n=wv(q+vec2(wv(q*.6),wv(q.yx*.7))*.7), d=distance(vPos,cameraPosition);
      float fr=pow(1.-clamp(normalize(cameraPosition-vPos).y,0.,1.),3.);
      float near=exp(-d*.0045), v=abs(wv(q*1.7+n*.35)), vein=smoothstep(.26,.02,v);
      diffuseColor.rgb=mix(diffuseColor.rgb*(.86+.13*n), vec3(.74,.93,.97), fr*.8);
      diffuseColor.rgb+=vein*near*.30;` });
  const w = kit.mesh(new T.PlaneGeometry(2200, 1700).rotateX(-Math.PI / 2).translate(-60, POOL, 0), water, 'Hladina'); w.receiveShadow = !low;

  // ---------- kopce ----------
  const rnd = mulberry32(77), hill = kit.inst('Kopce', new T.SphereGeometry(1, low ? 16 : 30, low ? 8 : 15, 0, Math.PI * 2, 0, Math.PI / 2), 'sugar', { shadow: false }), HC = [0xd5efb8, 0xffd3df, 0xfff0b8, 0xc4ecd9, 0xe2d8ff];
  for (let k = 0; k < 64; k++) { const far = k % 2, a = k * 2.399, d = (far ? 560 : 400) + rnd() * 90, x = -60 + Math.cos(a) * d * 1.15, z = Math.sin(a) * d * 0.8, r = 46 + rnd() * 56; if (Math.abs(z) < 190 && x > -470 && x < 380) continue; hill({ p: [x, POOL - 3, z], s: [r * 1.25, r * (0.42 + rnd() * 0.3), r], color: HC[k % 5], yaw: rnd() * 6 }); }
}
