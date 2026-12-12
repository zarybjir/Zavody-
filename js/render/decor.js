// ---------- Dekorace krajiny: želé bonbony, pusinky, lízátka a želé kopečky ----------
// Jen na pohled, simulace o nich neví. Drobné kusy (do půl metru) leží i blízko trati, velké až dál od ní,
// aby jimi auta při zkracování přes terén neprojížděla. Rozmístění je dané hashem polohy, takže je vždy stejné.
// Kusy jsou rozdělené do dlaždic (InstancedMesh na druh a dlaždici), aby se kreslily jen ty v záběru.
import * as THREE from 'three';

const TILE = 120, CELL = 4;
const TINT = [0xff6fa8, 0xffc233, 0x7be08a, 0x6fd3ff, 0xb48cff, 0xff8a3c, 0xe84a4a];
const hash = (a, b, c) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

function shapes(hi) {
  const seg = hi ? 12 : 8;
  const drop = new THREE.SphereGeometry(1, seg, hi ? 6 : 4, 0, Math.PI * 2, 0, Math.PI / 2); drop.scale(1, 1.15, 1);   // želé bonbon / kopeček
  const kiss = new THREE.LatheGeometry([[0.0, 1.0], [0.12, 0.8], [0.42, 0.5], [0.62, 0.22], [0.6, 0.0]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), seg);   // pusinka
  const stick = new THREE.CylinderGeometry(0.09, 0.09, 1, 6); stick.translate(0, 0.5, 0);
  const head = new THREE.SphereGeometry(0.42, seg + 4, hi ? 10 : 6); head.scale(1, 1, 0.3); head.translate(0, 1.3, 0);
  return { drop, kiss, stick, head };
}

export function buildDecor(track, quality) {
  const root = new THREE.Group(); if (quality === 'low') return root;
  const hi = quality === 'high', G = shapes(hi), half = track.size / 2, n = Math.ceil(track.size / CELL);
  // vzdálenost každé buňky od nejbližší silnice (od okraje), nejvýš 200 m
  const dist = new Float32Array(n * n).fill(200);
  for (const r of track.ribs) for (let i = 0; i < r.n; i += 2) {
    const cx = Math.floor((r.px[i] + half) / CELL), cz = Math.floor((r.pz[i] + half) / CELL), R = Math.ceil(170 / CELL);
    for (let z = Math.max(0, cz - R); z <= Math.min(n - 1, cz + R); z++) for (let x = Math.max(0, cx - R); x <= Math.min(n - 1, cx + R); x++) {
      const d = Math.hypot(x - cx, z - cz) * CELL - r.hw[i]; if (d < dist[z * n + x]) dist[z * n + x] = d;
    }
  }
  const tiles = new Map(), M = new THREE.Matrix4(), Qt = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();
  const put = (kind, x, y, z, yaw, sx, sy, color) => {
    const key = kind + ':' + Math.floor(x / TILE) + ':' + Math.floor(z / TILE);
    let t = tiles.get(key); if (!t) tiles.set(key, t = { kind, m: [], c: [] });
    M.compose(P.set(x, y, z), Qt.setFromEuler(E.set(0, yaw, 0)), S.set(sx, sy, sx)); t.m.push(...M.elements); C.set(color); t.c.push(C.r, C.g, C.b);
  };
  const ok = (x, z, slopeMax) => {
    const y = track.terrainH(x, z); if (track.lakeY !== null && y < track.lakeY + 0.6) return null;
    if (Math.hypot(track.terrainH(x + 1.5, z) - y, track.terrainH(x, z + 1.5) - y) / 1.5 > slopeMax) return null;
    return y;
  };
  const dAt = (x, z) => dist[Math.min(n - 1, Math.max(0, Math.floor((z + half) / CELL))) * n + Math.min(n - 1, Math.max(0, Math.floor((x + half) / CELL)))];
  // drobné: mřížka po 5 m, blízko trati hustěji
  const step = hi ? 5 : 7, lim = half - 4;
  for (let gz = -lim, iz = 0; gz < lim; gz += step, iz++) for (let gx = -lim, ix = 0; gx < lim; gx += step, ix++) {
    const x = gx + hash(ix, iz, 1) * step, z = gz + hash(ix, iz, 2) * step, d = dAt(x, z);
    if (d < 2.5 || d > 90 || hash(ix, iz, 3) > (d < 30 ? 0.6 : 0.3)) continue;
    const y = ok(x, z, 0.5); if (y === null) continue;
    const k = hash(ix, iz, 4), sc = 0.22 + 0.2 * hash(ix, iz, 5);
    if (k < 0.6) put('drop', x, y - 0.02, z, 0, sc, sc, TINT[Math.floor(hash(ix, iz, 6) * TINT.length)]);
    else put('kiss', x, y - 0.02, z, hash(ix, iz, 7) * 6.28, sc * 1.4, sc * 1.4, k < 0.85 ? 0xfffaf2 : 0xffd9e6);
  }
  // velké: mřížka po 20 m, nejméně 28 m od silnice
  for (let gz = -lim, iz = 0; gz < lim; gz += 20, iz++) for (let gx = -lim, ix = 0; gx < lim; gx += 20, ix++) {
    const x = gx + hash(ix, iz, 11) * 20, z = gz + hash(ix, iz, 12) * 20, d = dAt(x, z);
    if (d < 28 || d > 190 || hash(ix, iz, 13) > 0.55) continue;
    const y = ok(x, z, 0.35); if (y === null) continue;
    const k = hash(ix, iz, 14), col = TINT[Math.floor(hash(ix, iz, 15) * TINT.length)];
    if (k < 0.55) { const h = 3.5 + 3 * hash(ix, iz, 16), yaw = hash(ix, iz, 17) * 6.28; put('stick', x, y - 0.2, z, 0, h * 0.8, h, 0xffffff); put('head', x, y - 0.2, z, yaw, h, h, col); }
    else { const r = 1.6 + 2.2 * hash(ix, iz, 16); put('drop', x, y - 0.15, z, 0, r, r * 0.9, col); }
  }
  const mat = new THREE.MeshLambertMaterial();
  let count = 0;
  for (const t of tiles.values()) {
    const m = new THREE.InstancedMesh(G[t.kind], mat, t.m.length / 16);
    m.instanceMatrix.array.set(t.m); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(t.c), 3);
    m.computeBoundingSphere(); root.add(m); count += m.count;
  }
  root.userData.count = count;
  return root;
}
