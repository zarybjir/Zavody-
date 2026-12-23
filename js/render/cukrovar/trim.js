// Drobné detaily: svítící žárovky na žebrech haly, světelné girlandy podél silnice, mosazné objímky a nýty strojů.
import { PAL } from './kit.js';
import { ribsX, ribsZ } from './daylight.js';

export function buildTrim(kit, road) {
  const { T, low, track, inst, put, tube } = kit, G = track.def.cukrovar, S = G.marks, { x0, x1, z1, top } = G.hall, wall = 84, rise = top - wall + 6, main = track.main;
  kit.mats.bulb = kit.patch(kit.make({ color: 0xffffff, vertexColors: true, roughness: 0.3 }), 'zarovka', { glow: 'float bl=.82+.18*sin(uTime*2.2+vPos.x*.7+vPos.z*.9); outgoingLight=mix(outgoingLight,diffuseColor.rgb*1.5,.8)*bl+vec3(.35,.24,.1);' });
  const bulb = inst('Žárovky', new T.SphereGeometry(1, low ? 5 : 7, low ? 4 : 5), 'bulb', { shadow: false }), cap = inst('Objímky žárovek', new T.CylinderGeometry(0.62, 0.5, 0.8, low ? 5 : 7), 'gloss', { shadow: false }), rivet = inst('Nýty', new T.SphereGeometry(1, low ? 4 : 6, low ? 3 : 4), 'gloss', { shadow: false });
  // žárovky na spodní hraně hlavních oblouků klenby
  for (let i = 0; i <= ribsX; i += 3) { const x = x0 + (x1 - x0) * i / ribsX, n = low ? 14 : 28; for (let k = 1; k < n; k++) { const a = Math.PI * k / n; bulb({ p: [x, wall + Math.sin(a) * rise - 2.2 * Math.sin(a), -Math.cos(a) * (z1 - 2.2)], s: 0.75, color: 0xffd591 }); } }
  // girlandy: prověšený drát mezi mosaznými sloupky vně zábradlí
  const wire = (from, to) => { for (const sd of [-1, 1]) { let prev = null; for (let s = from; s <= to; s += low ? 22 : 15) { const w = main.hw[main.index(s)] + 1.15, foot = road.at(main, s, sd * w, -1), head = road.at(main, s, sd * w, 4.6);
      if (track.onOtherRoad(foot[0], foot[1] + 1, foot[2], main.id, 2.4)) { prev = null; continue; }
      put('gloss', tube([foot, road.at(main, s, sd * w, 1.8), head], 0.17, { sides: low ? 4 : 6 }), { color: PAL.mint2, name: 'Girlandy' });
      put('matte', kit.beam(road.at(main, s, sd * (w - 1.6), -1), foot, 0.4, 0.34), { color: PAL.cream2, name: 'Girlandy' });
      rivet({ p: head, s: 0.36, color: PAL.red });
      if (prev) { const P = Array.from({ length: 7 }, (_, k) => prev.map((v, q) => v + (head[q] - v) * k / 6 - (q === 1 ? 1.15 * Math.sin(Math.PI * k / 6) : 0))); put('gloss', tube(P, 0.055, { sides: 3 }), { color: PAL.steel, name: 'Girlandy' }); for (let k = 1; k < 6; k += low ? 2 : 1) { const p = P[k]; if (!low) cap({ p: [p[0], p[1] - 0.16, p[2]], s: 0.3, color: PAL.mint2 }); bulb({ p: [p[0], p[1] - 0.48, p[2]], s: 0.3, color: [0xffd28a, 0xff8a8a, 0x9ff0b4][k % 3] }); } }
      prev = head; } } };
  wire(24, S.under - 6); wire(S.under + 44, S.dye - 18); wire(S.gates + 24, main.len - 24);
  if (low) return;
  // nýty kolem ložisek válců kroužku
  const a = 34 * Math.PI / 180, y = G.YC - Math.cos(a) * (G.RO + 10);
  for (const sd of [-1, 1]) for (const e of [-1, 1]) { const z = sd * Math.sin(a) * (G.RO + 10), n = low ? 10 : 20; for (let k = 0; k < n; k++) { const q = k / n * Math.PI * 2; rivet({ p: [e * 30.25, y + Math.cos(q) * 3.72, z + Math.sin(q) * 3.72], s: 0.22, color: PAL.mint2 }); }
    for (let h = -7; h < y - 5; h += 2.4) for (const v of [-3.3, 3.3]) rivet({ p: [e * 30.05, h, z + v], s: 0.24, color: PAL.mint2 }); }
}
