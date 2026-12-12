// ---------- Dekorace krajiny: bonbony, pusinky, košíčky, zmrzliny, lízátka, želé kopečky, balóny a hory na obzoru ----------
// Jen na pohled, simulace o nich neví (auto jimi projede). Drobné kusy (do půl metru) leží hned u trati, střední
// od 6 m a velké od 10 m od okraje silnice. Rozmístění je dané hashem polohy, takže je vždy stejné; hustotu řídí
// pomalý šum, aby vznikaly háje a paseky. Kusy jsou rozdělené do dlaždic (InstancedMesh na druh a dlaždici):
// kreslí se jen dlaždice v záběru a drobné jen do určité vzdálenosti (cull).
import * as THREE from 'three';
import { outlineMat } from './outline.js';

const TILE = 120, CELL = 4;
const TINT = [0xff6fa8, 0xffc233, 0x7be08a, 0x6fd3ff, 0xb48cff, 0xff8a3c, 0xe84a4a, 0xff9ecb, 0x8fe3d0];
const PASTEL = [0xffc4dc, 0xcdb8ff, 0xb8e6ff, 0xfff0b8, 0xc8f0d0];
const FAR = { drop: 100, kiss: 100, shadow: 200, cupBase: 300, cupTop: 300, ball: 300, waffle: 300, stick: 420, head: 420 };   // dál se druh nekreslí (m); ostatní vždy
const OUTL = { cupBase: 0.02, cupTop: 0.02, ball: 0.035, waffle: 0.02, head: 0.012, mound: 0.012, cake: 0.007, icing: 0.007 };   // tloušťka obrysu v měřítku tvaru
const hash = (a, b, c) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// pomalý šum 0…1 (bilineárně mezi hashi v mřížce po `size` metrech)
function noise(x, z, size, seed) {
  const fx = x / size, fz = z / size, ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz, sx = tx * tx * (3 - 2 * tx), sz = tz * tz * (3 - 2 * tz);
  const a = hash(ix, iz, seed), b = hash(ix + 1, iz, seed), c = hash(ix, iz + 1, seed), d = hash(ix + 1, iz + 1, seed);
  return (a + (b - a) * sx) * (1 - sz) + (c + (d - c) * sx) * sz;
}
const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

function shapes(hi) {
  const seg = hi ? 10 : 8, G = {};
  G.drop = new THREE.SphereGeometry(1, seg, 4, 0, Math.PI * 2, 0, Math.PI / 2); G.drop.scale(1, 1.15, 1);            // želé bonbon / kopeček / hora
  G.kiss = lathe([[0.6, 0], [0.62, 0.22], [0.42, 0.5], [0.12, 0.8], [0, 1]], seg);                                           // pusinka
  G.stick = new THREE.CylinderGeometry(0.09, 0.09, 1, 6); G.stick.translate(0, 0.5, 0);                                       // tyčka lízátka (výška 1)
  G.head = new THREE.SphereGeometry(0.42, seg + 2, 6); G.head.scale(1, 1, 0.75); G.head.translate(0, 1.3, 0);        // lízátko
  G.cupBase = lathe([[0, 0], [0.42, 0], [0.6, 0.55], [0, 0.55]], seg);                                                        // košíček: papírový kalíšek
  G.cupTop = lathe([[0.66, 0.55], [0.7, 0.7], [0.5, 0.85], [0.52, 0.95], [0.3, 1.1], [0.3, 1.18], [0, 1.35]], seg);           // košíček: krém
  G.ball = new THREE.SphereGeometry(1, seg, 6);                                                                      // třešnička, kopeček zmrzliny, balón
  G.waffle = new THREE.ConeGeometry(0.5, 1.3, seg); G.waffle.rotateX(Math.PI); G.waffle.translate(0, 0.65, 0);                // kornout špičkou dolů
  G.hill = new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2);                                              // hora na obzoru
  G.mound = G.drop;
  // dortový kopec: korpus a poleva se stékajícími kapkami
  G.cake = lathe([[0, 0], [1, 0], [1, 0.86], [0.9, 1], [0, 1]], 28);
  G.icing = lathe([[0, 1.05], [0.9, 1.05], [1.04, 0.97], [1.06, 0.62]], 40);
  { const p = G.icing.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.7) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, 0.8 - 0.32 * Math.max(0, Math.sin(a * 5) + 0.5 * Math.sin(a * 13 + 1))); } G.icing.computeVertexNormals(); }
  G.shadow = new THREE.CircleGeometry(1, 12); G.shadow.rotateX(-Math.PI / 2);
  return G;
}

export function buildDecor(track, quality) {
  const root = new THREE.Group(); root.userData.cull = () => {}; if (quality === 'low') return root;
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
  const put = (kind, x, y, z, yaw, sx, sy, color, far) => {
    const key = far ? kind + ':far' : kind + ':' + Math.floor(x / TILE) + ':' + Math.floor(z / TILE);
    let t = tiles.get(key); if (!t) tiles.set(key, t = { kind, far, m: [], c: [] });
    M.compose(P.set(x, y, z), Qt.setFromEuler(E.set(0, yaw, 0)), S.set(sx, sy, sx)); t.m.push(...M.elements); C.set(color); t.c.push(C.r, C.g, C.b);
  };
  const ok = (x, z, slopeMax) => {
    const y = track.terrainH(x, z); if (track.lakeY !== null && y < track.lakeY + 0.6) return null;
    if (Math.hypot(track.terrainH(x + 1.5, z) - y, track.terrainH(x, z + 1.5) - y) / 1.5 > slopeMax) return null;
    return y;
  };
  const dAt = (x, z) => dist[Math.min(n - 1, Math.max(0, Math.floor((z + half) / CELL))) * n + Math.min(n - 1, Math.max(0, Math.floor((x + half) / CELL)))];
  const tint = (ix, iz, k) => TINT[Math.floor(hash(ix, iz, k) * TINT.length)];
  const lim = half - 4;
  const grid = (step, salt, fn) => {
    for (let gz = -lim, iz = 0; gz < lim; gz += step, iz++) for (let gx = -lim, ix = 0; gx < lim; gx += step, ix++) {
      const x = gx + hash(ix, iz, salt) * step, z = gz + hash(ix, iz, salt + 1) * step; fn(x, z, dAt(x, z), ix, iz, (k) => hash(ix, iz, salt + k));
    }
  };
  // drobné: bonbony a pusinky, u trati hustě
  grid(hi ? 4.5 : 6, 1, (x, z, d, ix, iz, h) => {
    if (d < 2 || d > 70 || h(3) > (d < 35 ? 0.75 : 0.35)) return;
    const y = ok(x, z, 0.5); if (y === null) return;
    const sc = 0.2 + 0.24 * h(5);
    if (h(4) < 0.6) put('drop', x, y - 0.02, z, 0, sc, sc, tint(ix, iz, 6));
    else put('kiss', x, y - 0.02, z, h(7) * 6.28, sc * 1.4, sc * 1.4, h(4) < 0.85 ? 0xfffaf2 : 0xffd9e6);
  });
  // střední: košíčky a zmrzliny, od 6 m; v hájích hustěji
  grid(8, 20, (x, z, d, ix, iz, h) => {
    if (d < 6 || d > 190 || h(3) > 0.25 + 0.6 * noise(x, z, 55, 5)) return;
    const y = ok(x, z, 0.4); if (y === null) return;
    const s = 1.3 + 1.5 * h(5), yaw = h(7) * 6.28, col = tint(ix, iz, 6);
    put('shadow', x, y + 0.06, z, 0, s * 0.8, 1, 0x000000);
    if (h(4) < 0.55) { put('cupBase', x, y - 0.05, z, yaw, s, s, h(8) < 0.5 ? 0xf2cf8f : 0x8a5a3a); put('cupTop', x, y - 0.05, z, yaw, s, s, h(9) < 0.3 ? 0xfffaf2 : col); put('ball', x, y - 0.05 + 1.42 * s, z, 0, 0.13 * s, 0.13 * s, 0xe8283c); }
    else { put('waffle', x, y - 0.1, z, yaw, s, s, 0xe9b872); put('ball', x, y - 0.1 + 1.45 * s, z, 0, 0.52 * s, 0.5 * s, col); put('ball', x, y - 0.1 + 2.1 * s, z, 0, 0.4 * s, 0.4 * s, tint(ix, iz, 10)); }
  });
  // velké: lízátka a želé kopečky, od 10 m
  grid(11, 40, (x, z, d, ix, iz, h) => {
    if (d < 10 || d > 195 || h(3) > 0.15 + 0.75 * noise(x, z, 70, 9)) return;
    const y = ok(x, z, 0.35); if (y === null) return;
    const col = tint(ix, iz, 6);
    if (h(4) < 0.65) { const s = 3.5 + 4 * h(5); put('shadow', x, y + 0.06, z, 0, s * 0.3, 1, 0x000000); put('stick', x, y - 0.2, z, 0, s * 0.8, s, 0xffffff); put('head', x, y - 0.2, z, h(7) * 6.28, s, s, col); }
    else { const r = 1.6 + 2.6 * h(5); put('mound', x, y - 0.15, z, 0, r, r * 0.9, col); }
  });
  // dortové kopce: velké, od 20 m od silnice; někdy dvoupatrové
  const SPONGE = [0xf2c36e, 0xe9a95c, 0x8a5a3a, 0xf7a8c4], ICE = [0xfffaf2, 0xff9ecb, 0x7a4a2a, 0xfff0b8];
  grid(38, 50, (x, z, d, ix, iz, h) => {
    if (d < 20 || d > 185 || h(3) > 0.5) return;
    const y = ok(x, z, 0.7); if (y === null) return;
    const r = 6 + 8 * h(5), hh = r * (0.55 + 0.4 * h(6)), yaw = h(7) * 6.28, c = Math.floor(h(8) * 4), ic = Math.floor(h(9) * 4);
    put('shadow', x, y + 0.08, z, 0, r * 1.12, 1, 0x000000);
    put('cake', x, y - 1.5, z, yaw, r, hh + 1.5, SPONGE[c]); put('icing', x, y - 1.5, z, yaw, r, hh + 1.5, ICE[ic === 2 && c === 2 ? 0 : ic]);
    if (h(10) < 0.4) { put('cake', x, y + hh, z, yaw, r * 0.58, hh * 0.6, SPONGE[(c + 1) % 4]); put('icing', x, y + hh, z, yaw + 1, r * 0.58, hh * 0.6, ICE[(ic + 1) % 4]); put('ball', x, y + hh * 1.63 + r * 0.12, z, 0, r * 0.13, r * 0.13, 0xe8283c); }
    else put('ball', x, y + hh * 1.05 + r * 0.14, z, 0, r * 0.16, r * 0.16, 0xe8283c);
  });
  // balóny ve vzduchu (i nad tratí)
  grid(42, 60, (x, z, d, ix, iz, h) => {
    if (d > 160 || h(3) > 0.6) return;
    const y = track.terrainH(x, z) + 16 + 22 * h(4), s = 1.6 + 1.4 * h(5);
    put('ball', x, y, z, 0, s, s * 1.2, tint(ix, iz, 6), true); put('stick', x, y - s * 1.2 - s * 1.6, z, 0, 0.25, s * 1.6, 0xffffff, true);
  });
  // hory na obzoru: velké kopečky zmrzliny s polevou, za okrajem terénu
  for (let i = 0; i < 34; i++) {
    const a = (i + hash(i, 1, 80) * 0.7) / 34 * Math.PI * 2, q = half + 110 + 170 * hash(i, 2, 80), r = 55 + 60 * hash(i, 3, 80), hgt = r * (0.5 + 0.45 * hash(i, 4, 80)), x = Math.cos(a) * q, z = Math.sin(a) * q;
    put('hill', x, -6, z, 0, r, hgt, PASTEL[i % PASTEL.length], true);
    put('hill', x, -6 + hgt * 0.62, z, 0, r * 0.66, hgt * 0.4, 0xfffaf2, true);
  }
  const mat = new THREE.MeshLambertMaterial(), smat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.22, depthWrite: false });
  const list = [];
  let count = 0;
  for (const t of tiles.values()) {
    const m = new THREE.InstancedMesh(G[t.kind], t.kind === 'shadow' ? smat : mat, t.m.length / 16);
    m.instanceMatrix.array.set(t.m); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(t.c), 3);
    m.computeBoundingSphere(); root.add(m); count += m.count;
    if (!t.far && FAR[t.kind]) list.push({ m, c: m.boundingSphere.center, r: m.boundingSphere.radius + FAR[t.kind] });
    // tmavý obrys středních a velkých kusů (jen vysoká kvalita, jen poblíž)
    if (hi && !t.far && OUTL[t.kind]) { const ol = new THREE.InstancedMesh(G[t.kind], outlineMat(OUTL[t.kind]), m.count); ol.instanceMatrix = m.instanceMatrix; ol.boundingSphere = m.boundingSphere; root.add(ol); list.push({ m: ol, c: m.boundingSphere.center, r: m.boundingSphere.radius + (t.kind === "cake" || t.kind === "icing" ? 240 : 90) }); }
  }
  root.userData.count = count;
  // před vykreslením každého výřezu: vzdálené dlaždice drobných a středních kusů se nekreslí
  root.userData.cull = (p) => { for (const t of list) t.m.visible = Math.hypot(t.c.x - p.x, t.c.z - p.z) < t.r; };
  return root;
}
