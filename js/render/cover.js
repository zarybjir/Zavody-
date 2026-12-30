// Porost terénu podél trati: převádí data trati na vstup pro groundcover.js. Jen střední a vysoká kvalita.
import * as THREE from 'three';
import { atmosphereOf } from './atmosphere-data.js';
import { themeOf } from './theme.js';
import { buildGroundCover } from './groundcover.js';

const KIND = { 'cukrova-hora': 'snow', 'cokoladovy-kanon': 'chocolate', 'cokoladova-sopka': 'chocolate', 'bonbonove-mesto': 'town', 'pernikove-mestecko': 'town', 'cukrova-vata': 'cloud' };

const OFF = [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]];

export function buildCover(track, quality) {
  if (quality === 'low'||track.id==='pendrekova-jeskyne'||track.id==='pendrekova-propast'||track.id==='duhovy-cukrovar'||track.id==='limonadova-velryba'||track.id==='pulnocni-symfonie') return null;
  const atm = atmosphereOf(track.id, quality);
  const TH = themeOf(track), Q = {}, C = 8, grid = new Map(), items = track.scenery.items;
  items.forEach((o) => {   // velké dekorace: mřížka po 8 m
    const m = o.r + 1.5;
    for (let cx = Math.floor((o.x - m) / C); cx <= Math.floor((o.x + m) / C); cx++) for (let cz = Math.floor((o.z - m) / C); cz <= Math.floor((o.z + m) / C); cz++) {
      const k = cx * 8192 + cz; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(o);
    }
  });
  const hall = [], P = {};   // půdorysy velkých staveb (clear v definici trati)
  for (const [a, b, R] of track.def.clear || []) for (let q = a; q <= b; q += 6) { track.main.at(q, 0, P); hall.push(P.x, P.z, R); }
  const test = (x, z) => {
    for (let i = 0; i < hall.length; i += 3) if (Math.hypot(hall[i] - x, hall[i + 1] - z) < hall[i + 2]) return true;
    if (track.lakeY !== null && track.terrainH(x, z) < track.lakeY + 0.5) return true;
    for (const [dx, dz] of OFF) { track.ground(x + dx, 1e4, z + dz, 0, Q); if (Q.rib !== -1) return true; }
    const a = grid.get(Math.floor(x / C) * 8192 + Math.floor(z / C));
    if (a) for (const o of a) if (Math.hypot(o.x - x, o.z - z) < o.r + 1.5) return true;
    return false;
  };
  // výsledek se pamatuje v mřížce po 1 m (0 = nezjištěno, 1 = volno, 2 = obsazeno)
  const N = Math.ceil(track.size) + 2, mask = new Uint8Array(N * N), half = track.size / 2;
  const blocked = (x, z) => {
    const i = Math.round(x + half), j = Math.round(z + half); if (i < 0 || j < 0 || i >= N || j >= N) return true;
    const k = j * N + i; if (!mask[k]) mask[k] = test(i - half, j - half) ? 2 : 1;
    return mask[k] === 2;
  };
  const road = [];
  for (const r of track.ribs) for (let i = 0; i < r.n; i += 2) road.push(r.px[i], r.py[i], r.pz[i], r.hw[i]);
  const t0 = performance.now(), out = buildGroundCover({
    size: track.size, height: (x, z) => track.terrainH(x, z), blocked, road: new Float32Array(road),
    palette: { ground: TH.ground !== null && TH.ground !== undefined ? TH.ground : 0xf5c181, patches: TH.patches, tint: TH.tint },
    kind: KIND[track.id] || 'meadow', sunDir: new THREE.Vector3(...(atm.direction ?? [64,68,34])), sunColor: atm.key ?? TH.sun, fogColor: TH.fog, quality, seed: track.len | 0,
  });
  out.group.userData.buildMs = performance.now() - t0;
  return out;
}
