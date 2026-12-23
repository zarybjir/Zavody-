// Strop propasti: z nakloněné stěny visí obří zkroucené pendreky a rampouchy; střed zůstává otevřený světlu shora.
import { mulberry32 } from '../../core/util.js';
import { polar, noise, dth } from './shape.js';
import { FALLS } from './water.js';

export function buildTop(kit, sh, env) {
  const { put, rope, tube, low, PAL } = kit, { rockR, sector } = env, rnd = mulberry32(88), key = (th) => 'strop' + Math.floor(sector(th) / 3);
  for (let k = 0; k < 16; k++) {   // zkroucené pendreky
    let th = (k + 0.2 + rnd() * 0.6) * 22.5; const y = 112 + rnd() * 46; for (const f of FALLS) { const d = dth(th, f.th); if (Math.abs(d) < 6.5) th = f.th + (d < 0 ? -6.5 : 6.5); }   // nevisí v proudu vodopádu
    const r = rockR(th, y) + 2, L = 20 + rnd() * 30, R = 1.5 + rnd() * 1.2, top = polar(th, r, y), bend = 2 + rnd() * 4, pts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10, q = polar(th + Math.sin(t * 3) * 0.8, r - bend * Math.sin(t * 1.9), y - L * t); pts.push(q); }
    for (const g of rope(pts, R, { strands: 3, pitch: R * 6.5, colors: k % 3 === 0 ? [PAL.red, PAL.black, PAL.black] : k % 3 === 1 ? [PAL.black, PAL.black2, PAL.black] : [PAL.red, PAL.black, PAL.red], sides: low ? 4 : 5, step: 2.9 })) put('gloss', g, { key: key(th), name: 'Pendreky ze stropu' });
    // skalní kořen: pendrek vyrůstá z hrotu stropu, nezačíná ve vzduchu
    put('skala', env.facet(tube([0.12, 0.03, -0.1, -0.2, -0.27].map((h) => { const q = Math.max(0, -h), a = polar(th + Math.sin(q * 3) * 0.8, r + (h > 0 ? 1.5 : 0) - bend * Math.sin(q * 1.9), y + h * L); return a; }), (s, t) => R * (3.6 - 2.5 * t) * (1 + 0.14 * noise(t * 4, k, 3)), { sides: 7, color: 0xffffff }), 0.7, true), { key: 'stena-c' + Math.floor(sector(th) / 2), name: 'Rampouchy' });
    const e = pts[10]; put('gloss', new kit.T.SphereGeometry(R * 1.12, 9, 6).translate(...e), { color: k % 3 === 1 ? PAL.black : PAL.red, key: key(th), uv: 3, name: 'Pendreky ze stropu' });
    if (k % 2 === 0) env.lantern([e[0], e[1] - R - 1.9, e[2]], 2.2, { r: 26, power: 1.1 });
  }
  for (let k = 0; k < (low ? 34 : 62); k++) {   // skalní a lékořicové rampouchy
    const th = rnd() * 360, y = 134 + rnd() * 34, r = rockR(th, y) + 2, L = 10 + rnd() * 24, R = 1.4 + rnd() * 2.2, soft = k % 4 === 0;
    if ([0.3, 0.6, 0.95].some((t) => rockR(th, y - t * L) < r + 0.4 * R)) continue;   // kde skála pod kořenem vystupuje, čouhaly by jen úlomky
    const g = tube([0.5, 0.16, -0.25, -0.55, -0.85, -1].map((h) => polar(th, r - (1 - h) * 0.6, y + h * L)), (s, t) => R * (2.5 * (1 - t) ** 1.5 + 0.06 + (soft && t > 0.8 ? 0.18 : 0)), { sides: 7, color: soft ? 0x1c1115 : 0xffffff, uvLen: 14 });
    put(soft ? 'tavenina' : 'skala', soft ? g : env.facet(g, 0.5, true), { color: soft ? 0x1c1115 : undefined, key: soft ? 'lem' + key(th).slice(5) : 'stena-c' + Math.floor(sector(th) / 2), name: 'Rampouchy' });
  }
  // hladká oblá obruba otvoru: navazuje na poslední řadu stěny a stáčí se vzhůru ven
  const n = low ? 90 : 150, lip = kit.sheet(n, 5, (u, v, i, j) => { const th = -u * 360, r = env.ceilR(th), y = env.topY(th), [a, b] = [[1.5, -1], [-1.6, -0.6], [-2.6, 1.2], [-1.8, 3.4], [1.5, 5], [9, 6]][j], w = 1 + 0.35 * noise(Math.cos(th / 57.3) * 4, 2, Math.sin(th / 57.3) * 4); return polar(th, r + a * w, y + b * w); }, { uv: (u, v) => [u * 34, v * 0.4] });
  put('skala', env.facet(lip, 0.25, true), { key: 'strop-okraj', name: 'Okraj stropu' });
}
