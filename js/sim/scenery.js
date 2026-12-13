// ---------- Velké dekorace krajiny: košíčky, zmrzliny, lízátka, želé kopečky a dortové kopce ----------
// Rozmístění je dané hashem polohy (žádná náhoda), takže je pro trať vždy stejné. Počítá ho simulace, protože
// tyto kusy jsou pevné (auto se o ně zastaví); vykreslení (render/decor.js) bere stejný seznam. Střední kusy stojí
// od 6 m, velké od 10 m a dortové kopce od 20 m od okraje nejbližší silnice (i odbočky a rampy).
export const SCELL = 4;   // buňka mapy vzdálenosti od silnic (m)
export const hash = (a, b, c) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// pomalý šum 0…1 (bilineárně mezi hashi v mřížce po `size` metrech)
export function noise(x, z, size, seed) {
  const fx = x / size, fz = z / size, ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz, sx = tx * tx * (3 - 2 * tx), sz = tz * tz * (3 - 2 * tz);
  const a = hash(ix, iz, seed), b = hash(ix + 1, iz, seed), c = hash(ix, iz + 1, seed), d = hash(ix + 1, iz + 1, seed);
  return (a + (b - a) * sx) * (1 - sz) + (c + (d - c) * sx) * sz;
}

// Vrací { dAt(x, z), grid(step, salt, fn), ok(x, z, slopeMax), items }.
// items: { k: 'cup' | 'cone' | 'lolly' | 'mound' | 'cake', x, y, z, s, hh, ix, iz, salt, r, top } – r je poloměr
// pevného válce, top jeho horní okraj; s je měřítko tvaru (u kopečku a dortu poloměr), hh výška korpusu dortu.
export function buildScenery(track) {
  const half = track.size / 2, n = Math.ceil(track.size / SCELL);
  // vzdálenost každé buňky od okraje nejbližší silnice, nejvýš 200 m
  const dist = new Float32Array(n * n).fill(200);
  for (const r of track.ribs) for (let i = 0; i < r.n; i += 2) {
    const cx = Math.floor((r.px[i] + half) / SCELL), cz = Math.floor((r.pz[i] + half) / SCELL), R = Math.ceil(170 / SCELL);
    for (let z = Math.max(0, cz - R); z <= Math.min(n - 1, cz + R); z++) for (let x = Math.max(0, cx - R); x <= Math.min(n - 1, cx + R); x++) {
      const d = Math.hypot(x - cx, z - cz) * SCELL - r.hw[i]; if (d < dist[z * n + x]) dist[z * n + x] = d;
    }
  }
  const dAt = (x, z) => dist[Math.min(n - 1, Math.max(0, Math.floor((z + half) / SCELL))) * n + Math.min(n - 1, Math.max(0, Math.floor((x + half) / SCELL)))];
  const ok = (x, z, slopeMax) => {
    const y = track.terrainH(x, z); if (track.lakeY !== null && y < track.lakeY + 0.6) return null;
    if (Math.hypot(track.terrainH(x + 1.5, z) - y, track.terrainH(x, z + 1.5) - y) / 1.5 > slopeMax) return null;
    return y;
  };
  const lim = half - 4;
  const grid = (step, salt, fn) => {
    for (let gz = -lim, iz = 0; gz < lim; gz += step, iz++) for (let gx = -lim, ix = 0; gx < lim; gx += step, ix++) {
      const x = gx + hash(ix, iz, salt) * step, z = gz + hash(ix, iz, salt + 1) * step; fn(x, z, dAt(x, z), ix, iz, (k) => hash(ix, iz, salt + k));
    }
  };
  const items = [];
  if (track.def && track.def.scenery === false) return { dAt, grid, ok, items };   // trať bez dekorací (zkušební plochy v testech)
  // střední: košíčky a zmrzliny, od 6 m; v hájích hustěji
  grid(8, 20, (x, z, d, ix, iz, h) => {
    if (d < 6 || d > 190 || h(3) > 0.25 + 0.6 * noise(x, z, 55, 5)) return;
    const y = ok(x, z, 0.4); if (y === null) return;
    const s = 1.3 + 1.5 * h(5);
    if (h(4) < 0.55) items.push({ k: 'cup', x, y, z, s, hh: 0, ix, iz, salt: 20, r: 0.62 * s, top: y + 1.4 * s });
    else items.push({ k: 'cone', x, y, z, s, hh: 0, ix, iz, salt: 20, r: 0.36 * s, top: y + 2.5 * s });
  });
  // velké: lízátka a želé kopečky, od 10 m
  grid(11, 40, (x, z, d, ix, iz, h) => {
    if (d < 10 || d > 195 || h(3) > 0.15 + 0.75 * noise(x, z, 70, 9)) return;
    const y = ok(x, z, 0.35); if (y === null) return;
    if (h(4) < 0.65) { const s = 3.5 + 4 * h(5); items.push({ k: 'lolly', x, y, z, s, hh: 0, ix, iz, salt: 40, r: 0.1 * s, top: y + 1.7 * s }); }
    else { const r = 1.6 + 2.6 * h(5); items.push({ k: 'mound', x, y, z, s: r, hh: 0, ix, iz, salt: 40, r: 0.92 * r, top: y + r }); }
  });
  // dortové kopce: velké, od 20 m od silnice
  grid(38, 50, (x, z, d, ix, iz, h) => {
    if (d < 20 || d > 185 || h(3) > 0.5) return;
    const y = ok(x, z, 0.7); if (y === null) return;
    const r = 6 + 8 * h(5), hh = r * (0.55 + 0.4 * h(6));
    items.push({ k: 'cake', x, y, z, s: r, hh, ix, iz, salt: 50, r, top: y + hh });
  });
  // clear: [[s0, s1, poloměr], …] v definici trati = úseky hlavní trati, kolem kterých dekorace nestojí (půdorys velké stavby)
  const zones = [], P = {};
  for (const [a, b, R] of (track.def && track.def.clear) || []) for (let q = a; q <= b; q += 6) { track.main.at(q, 0, P); zones.push(P.x, P.z, R); }
  const free = (o) => { for (let i = 0; i < zones.length; i += 3) if (Math.hypot(zones[i] - o.x, zones[i + 1] - o.z) < zones[i + 2] + o.r) return false; return true; };
  return { dAt, grid, ok, items: zones.length ? items.filter(free) : items };
}
