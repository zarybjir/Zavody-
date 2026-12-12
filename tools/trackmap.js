#!/usr/bin/env node
// ---------- Mapa trati: node tools/trackmap.js <id trati> [výstup.svg|.png] ----------
// Půdorys (povrchy, stěny, obrubníky, mosty, rampy, zrychlovací pásy, objekty na trati a jejich dráhy, značky po 100 m,
// čísla řídicích bodů),
// výškový profil a základní čísla. Trať jde posoudit bez hraní. PNG vyžaduje Playwright.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Track, EDGE } from '../js/sim/track.js';
import { Props } from '../js/sim/props.js';
import { angDiff } from '../js/core/util.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const id = process.argv[2] || 'zkusebni', out = process.argv[3] || id + '.svg';
const def = (await import(pathToFileURL(path.join(ROOT, 'tracks', id + '.js')))).default;
const T = new Track(def), M = T.main;

// ---------- čísla ----------
export function stats(r) {
  let minR = Infinity, minRs = 0, maxSlope = 0;
  for (let i = 0; i < r.segs; i++) {
    const j = (i + 1) % r.n, ds = r.s[i + 1] - r.s[i];
    const turn = Math.abs(angDiff(Math.atan2(r.tx[i], r.tz[i]), Math.atan2(r.tx[j], r.tz[j])));
    if (turn > 1e-6 && ds / turn < minR) { minR = ds / turn; minRs = r.s[i]; }
    maxSlope = Math.max(maxSlope, Math.abs(r.ty[i]) / Math.hypot(r.tx[i], r.tz[i]));
  }
  return { minR, minRs, maxSlope };
}
const st = stats(M);
console.log(`${T.name}: délka ${M.len.toFixed(0)} m, nejmenší poloměr ${st.minR.toFixed(1)} m (s = ${st.minRs.toFixed(0)}), největší sklon ${(st.maxSlope * 100).toFixed(1)} %`);
T.ribs.slice(1).forEach((r) => console.log(`  ${r.kind} ${r.id}: délka ${r.len.toFixed(0)} m`));

// ---------- kresba ----------
const COL = ['#e8c48a', '#bfe6fa', '#b9dca0', '#c98a3c', '#fff6ea'];
let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
for (const r of T.ribs) for (let i = 0; i < r.n; i++) { x0 = Math.min(x0, r.px[i] - 60); x1 = Math.max(x1, r.px[i] + 60); z0 = Math.min(z0, r.pz[i] - 60); z1 = Math.max(z1, r.pz[i] + 60); }
const W = 1400, sc = W / (x1 - x0), H = (z1 - z0) * sc, PH = 220;
const X = (x) => ((x - x0) * sc).toFixed(1), Z = (z) => ((z - z0) * sc).toFixed(1);
const edge = (r, i, side) => [r.px[i] + r.rx[i] * r.hw[i] * side, r.pz[i] + r.rz[i] * r.hw[i] * side];
const s = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${(H + PH + 40).toFixed(0)}" font-family="sans-serif" font-size="12">`,
  `<rect width="100%" height="100%" fill="${COL[2]}"/>`];
// terén: výška odstínem, strmé svahy bíle (cukr), jezero hnědě
for (let iz = 0; iz < T.res; iz++) for (let ix = 0; ix < T.res; ix++) {
  const x = ix * T.cell - T.size / 2, z = iz * T.cell - T.size / 2; if (x + T.cell < x0 || x > x1 || z + T.cell < z0 || z > z1) continue;
  const h = T.h[iz * (T.res + 1) + ix], hx = T.h[iz * (T.res + 1) + ix + 1] - h, hz = T.h[(iz + 1) * (T.res + 1) + ix] - h, steep = Math.hypot(hx, hz) / T.cell;
  const fill = T.lakeY !== null && h < T.lakeY ? '#6b3f22' : steep > 0.6 ? '#ffffff' : `hsl(95, 40%, ${Math.max(45, Math.min(88, 70 + h * 1.2)).toFixed(0)}%)`;
  s.push(`<rect x="${X(x)}" y="${Z(z)}" width="${(T.cell * sc + 0.5).toFixed(1)}" height="${(T.cell * sc + 0.5).toFixed(1)}" fill="${fill}"/>`);
}
const drawRib = (r, bridgePass) => {
  for (let i = 0; i < r.segs; i++) {
    if (!!r.bridge[i] !== bridgePass) continue;
    const j = (i + 1) % r.n, a = edge(r, i, -1), b = edge(r, i, 1), c = edge(r, j, 1), d = edge(r, j, -1);
    const fill = r.glide ? '#5fb8f0' : r.ramp ? '#ff8fb3' : COL[r.surf[i]];
    if (r.gap[i]) {   // mezera (skok): jen čárkovaný obrys
      s.push(`<polygon points="${X(a[0])},${Z(a[1])} ${X(b[0])},${Z(b[1])} ${X(c[0])},${Z(c[1])} ${X(d[0])},${Z(d[1])}" fill="none" stroke="#fff" stroke-width="0.8" stroke-dasharray="2 3"/>`);
      continue;
    }
    s.push(`<polygon points="${X(a[0])},${Z(a[1])} ${X(b[0])},${Z(b[1])} ${X(c[0])},${Z(c[1])} ${X(d[0])},${Z(d[1])}" fill="${fill}" stroke="${fill}" stroke-width="0.6"/>`);
    for (const [e, p, q] of [[r.eL[i], a, d], [r.eR[i], b, c]]) {
      if (e === EDGE.none) continue;
      const wallCol = r.deco[i] === 1 ? '#7a4a1e' : r.deco[i] === 2 ? '#222' : bridgePass ? '#7a1f4a' : '#c2477b';   // domy hnědě, tunel černě
      s.push(`<line x1="${X(p[0])}" y1="${Z(p[1])}" x2="${X(q[0])}" y2="${Z(q[1])}" stroke="${e === EDGE.wall ? wallCol : '#e03030'}" stroke-width="${e === EDGE.wall ? (r.deco[i] ? 5 : 2) : 1}"${e === EDGE.curb ? ' stroke-dasharray="3 3"' : ''}/>`);
    }
  }
};
for (const pass of [false, true]) for (const r of T.ribs) drawRib(r, pass);
const A = {};
for (const p of T.pads) { T.ribs[p.rib].at((p.s0 + p.s1) / 2, p.d, A); s.push(`<circle cx="${X(A.x)}" cy="${Z(A.z)}" r="6" fill="#ffd447" stroke="#a07800"/>`); }
// objekty na trati: kruh ve skutečné velikosti, u pohyblivých i dráha
const PCOL = ['#ffffff', '#ff4f6d', '#ffc4dc', '#4fc3f7', '#d9a05b', '#a8642f', '#2f9e44'], B = {};
for (const p of new Props(T, def.objects).list) {
  if (p.path && p.path.v === undefined) { M.at(p.path.s0, p.path.d0, A); M.at(p.path.s1, p.path.d1, B); s.push(`<line x1="${X(A.x)}" y1="${Z(A.z)}" x2="${X(B.x)}" y2="${Z(B.z)}" stroke="#7a3cff" stroke-width="1.5" stroke-dasharray="4 3"/>`); }
  if (p.fixed) { s.push(`<circle cx="${X(p.x)}" cy="${Z(p.z)}" r="2" fill="${PCOL[p.kind]}"/>`); continue; }
  s.push(`<circle cx="${X(p.x)}" cy="${Z(p.z)}" r="${Math.max(2.5, p.r * sc).toFixed(1)}" fill="${PCOL[p.kind]}" stroke="${p.path ? '#7a3cff' : '#333'}" stroke-width="1"><title>${p.K.name}</title></circle>`);
}
for (let d = 0; d < M.len; d += 100) { M.at(d, 0, A); s.push(`<circle cx="${X(A.x)}" cy="${Z(A.z)}" r="2.5" fill="#333"/><text x="${(+X(A.x) + 5).toFixed(1)}" y="${(+Z(A.z) - 5).toFixed(1)}" fill="#333">${d}</text>`); }
def.main.points.forEach((p, k) => s.push(`<text x="${X(p.p[0])}" y="${(+Z(p.p[2]) + 16).toFixed(1)}" fill="#0b4f8a" font-size="11">#${k} (${p.p[1]})</text>`));
M.at(0, 0, A); s.push(`<text x="${X(A.x)}" y="${(+Z(A.z) + 30).toFixed(1)}" fill="#000" font-weight="bold">START →</text>`);
// výškový profil
let y0 = Infinity, y1 = -Infinity; for (let i = 0; i < M.n; i++) { y0 = Math.min(y0, M.py[i]); y1 = Math.max(y1, M.py[i]); }
const py = (y) => (H + 20 + PH - 20 - (y - y0) / Math.max(1, y1 - y0) * (PH - 40)).toFixed(1), psx = (d) => (20 + d / M.len * (W - 40)).toFixed(1);
s.push(`<rect x="0" y="${H.toFixed(0)}" width="${W}" height="${PH + 40}" fill="#fff"/>`);
s.push(`<polyline fill="none" stroke="#c2477b" stroke-width="2" points="${Array.from({ length: M.n }, (_, i) => psx(M.s[i]) + ',' + py(M.py[i])).join(' ')}"/>`);
for (let d = 0; d < M.len; d += 100) s.push(`<text x="${psx(d)}" y="${(H + PH + 30).toFixed(0)}" fill="#333">${d}</text>`);
s.push(`<text x="20" y="${(H + 18).toFixed(0)}" fill="#000">${T.name} – délka ${M.len.toFixed(0)} m, výška ${y0.toFixed(1)} až ${y1.toFixed(1)} m, nejmenší poloměr ${st.minR.toFixed(1)} m, největší sklon ${(st.maxSlope * 100).toFixed(1)} %</text>`);
s.push('</svg>');

if (out.endsWith('.png')) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: Math.ceil(H + PH + 40) } });
  await p.setContent(s.join('\n')); await p.screenshot({ path: out }); await b.close();
} else fs.writeFileSync(out, s.join('\n'));
console.log('uloženo: ' + out);
