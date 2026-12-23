// Pomůcky pro kontrolu scény Pendrekové propasti v Node bez prohlížeče a bez textur: stavba, čísla sítí, průniky do jízdního prostoru.
import fs from 'node:fs';
import { register } from 'node:module';
register('./three-loader.js', import.meta.url);
const T = await import('../lib/three.module.min.js'), { buildAbyss } = await import('../js/render/propast.js');

// modely skal a medvídků: GLB s jednou nekomprimovanou sítí (textura se nečte)
export function models() {
  const out = {};
  for (const name of ['propast-rimsa', 'propast-stena', 'propast-jehla', 'propast-medvidek']) {
    const d = fs.readFileSync(new URL('../assets/models/' + name + '.glb', import.meta.url)), l = d.readUInt32LE(12), j = JSON.parse(d.toString('utf8', 20, 20 + l)), bin = 28 + l, prim = j.meshes[0].primitives[0];
    const read = (n, w, C) => { const a = j.accessors[n], v = j.bufferViews[a.bufferView], o = bin + (v.byteOffset || 0) + (a.byteOffset || 0); return new T.BufferAttribute(new C(d.buffer.slice(d.byteOffset + o, d.byteOffset + o + a.count * w * 4)), w); };
    const g = new T.BufferGeometry(); g.setAttribute('position', read(prim.attributes.POSITION, 3, Float32Array)); g.setAttribute('normal', read(prim.attributes.NORMAL, 3, Float32Array)); g.setAttribute('uv', read(prim.attributes.TEXCOORD_0, 2, Float32Array)); g.setIndex(read(prim.indices, 1, Uint32Array));
    out[name] = new T.Group().add(new T.Mesh(g, new T.MeshBasicMaterial()));
  }
  return out;
}
export const build = (track, quality, m = models()) => buildAbyss(track, quality, null, {}, m);

// trojúhelníky, vadná čísla
export function stats(root) {
  let tris = 0; const bad = [], by = {};
  root.traverse((o) => { if (!o.isMesh || o.geometry.isInstancedBufferGeometry) return; const n = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); tris += n; by[o.name] = (by[o.name] || 0) + n;
    for (const [k, a] of [...Object.entries(o.geometry.attributes), ['instanceMatrix', o.instanceMatrix]]) if (a) for (let i = 0; i < a.array.length; i++) if (!Number.isFinite(a.array[i])) { bad.push(o.name + '.' + k + '[' + i + ']'); break; } });
  return { tris, bad, by };
}

// Přesahy vozovky: body trojúhelníků vozovky (po step m), které neleží na žádném pásu, tj. dál než over m za jeho okrajem nebo jinak vysoko
// než deska (−1,7 až +0,3 m). Zachytí pláty trčící z boku silnice do prázdna.
export function overhangs(root, track, { over = 1, step = 0.8 } = {}) {
  const CELL = 8, key = (x, z) => (Math.floor(x / CELL) + 2048) * 4096 + Math.floor(z / CELL) + 2048, cells = new Map(), hits = new Map();
  for (const r of track.ribs) if (!r.ramp) for (let i = 0; i < r.segs; i++) { const j = (i + 1) % r.n, x = (r.px[i] + r.px[j]) / 2, z = (r.pz[i] + r.pz[j]) / 2, R = Math.ceil((r.hw[i] + over + 3) / CELL); for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const k = key(x + a * CELL, z + b * CELL); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(r, i, j); } }
  const onRoad = (p) => { const l = cells.get(key(p.x, p.z)) || []; for (let c = 0; c < l.length; c += 3) { const r = l[c], i = l[c + 1], j = l[c + 2], ax = r.px[i], az = r.pz[i], ex = r.px[j] - ax, ez = r.pz[j] - az, u = ((p.x - ax) * ex + (p.z - az) * ez) / (ex * ex + ez * ez || 1); if (u < -0.6 || u > 1.6) continue;
    const m = (A) => A[i] + (A[j] - A[i]) * Math.min(1, Math.max(0, u)), d = (p.x - ax - ex * u) * m(r.rx) + (p.z - az - ez * u) * m(r.rz), h = p.y - m(r.py) - m(r.ry) * d; if (Math.abs(d) < m(r.hw) + over && h > -1.7 && h < 0.3) return true; } return false; };
  const V = [0, 1, 2].map(() => new T.Vector3()), P = new T.Vector3(); root.updateMatrixWorld(true);
  root.traverse((o) => { if (!o.isMesh || !['Vozovka', 'Prkna mostu'].includes(o.name)) return; const pos = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : pos.count;
    for (let i = 0; i < n; i += 3) { V.forEach((v, k) => v.fromBufferAttribute(pos, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld)); const m = Math.max(1, Math.ceil(Math.max(V[0].distanceTo(V[1]), V[1].distanceTo(V[2]), V[2].distanceTo(V[0])) / step));
      for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { P.set(0, 0, 0).addScaledVector(V[0], u / m).addScaledVector(V[1], v / m).addScaledVector(V[2], 1 - (u + v) / m); if (!onRoad(P)) { const k = Math.round(P.x / 4) + ',' + Math.round(P.y / 4) + ',' + Math.round(P.z / 4); if (!hits.has(k)) hits.set(k, P.toArray().map((q) => +q.toFixed(1))); } } } });
  return [...hits.values()];
}

// Průniky: povrch každého trojúhelníku se vzorkuje po step m a bod se hledá nad nejbližší silnicí pod ním. Výsledek = místa
// { name, rib, s, side, n, h0, h1 (výška nad vozovkou), deep (jak hluboko od okraje silnice) }; path = dráhy letu [[x, y, z], …].
export function intrusions(root, track, { step = 1.2, low = 0.15, high = 5.5, inset = 0.3, flights = [], air = 6 } = {}) {
  const hits = new Map(), q = {}, M = new T.Matrix4(), W = new T.Matrix4(), V = new T.Vector3(), CELL = 8, key = (x, z) => (Math.floor(x / CELL) + 2048) * 4096 + Math.floor(z / CELL) + 2048;
  // výškový rozsah silnic v buňce: levné zamítnutí většiny bodů
  const zone = new Map(); for (const [k, list] of track.grid) { const Y = []; for (const c of list) { const r = track.ribs[c >> 16], i = c & 65535, j = (i + 1) % r.n; Y.push([Math.min(r.py[i], r.py[j]) - 2, Math.max(r.py[i], r.py[j]) + high + 2]); } zone.set(k, Y); }
  const near = (x, y, z) => { const Y = zone.get(key(x, z)); if (Y) for (const [a, b] of Y) if (y > a && y < b) return true; return false; };
  const fly = new Map(); for (const p of flights) { const a = Math.ceil(air / CELL); for (let i = -a; i <= a; i++) for (let j = -a; j <= a; j++) { const k = key(p[0] + i * CELL, p[2] + j * CELL); let l = fly.get(k); if (!l) fly.set(k, l = []); l.push(p); } }
  const note = (o, id, rib, s, side, h, deep, p) => { const k = o.name + '|' + id + '|' + Math.round(s / 8) + '|' + side; let e = hits.get(k); if (!e) hits.set(k, e = { name: o.name, rib: id, s: Math.round(s), side, n: 0, h0: 1e9, h1: -1e9, deep: 0, p: p.map((v) => +v.toFixed(1)) }); e.n++; e.h0 = Math.min(e.h0, h); e.h1 = Math.max(e.h1, h); if (deep > e.deep) { e.deep = deep; e.p = p.map((v) => +v.toFixed(1)); e.s = Math.round(s); } };
  function test(o, x, y, z) {
    if (near(x, y, z)) { track.ground(x, y, z, 0, q); if (q.rib >= 0 && !q.ramp) { const h = y - q.y, ad = Math.abs(q.d); if (h > low && h < high && ad < q.hw - inset) { const name = track.ribs[q.rib].name || 'hlavní';
      if (!(h < 0.55 && ad > q.hw - 2.3 && o.name === 'Okraj z pendreku' || o.name === 'Knoflíky okrajů' && h < 0.45 && ad > q.hw - 2.3)) note(o, name, q.rib, q.s, Math.sign(q.d), h, q.hw - ad, [x, y, z]); } } }
    const l = fly.get(key(x, z)); if (l) for (const p of l) { const dx = x - p[0], dz = z - p[2], dy = y - p[1]; if (dy > -1.2 && dy < air && dx * dx + dz * dz < air * air) { const r = Math.hypot(dx, dz); note(o, 'přelet', -1, p[3], 0, dy, air - r, [x, y, z]); break; } }
  }
  const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || o.geometry.isInstancedBufferGeometry || ['Vozovka', 'Prkna mostu', 'Značení', 'Rampa'].includes(o.name)) return;
    const pos = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : pos.count, get = (v, i) => v.fromBufferAttribute(pos, ix ? ix.getX(i) : i).applyMatrix4(W);
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      W.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, M); W.multiply(M); V.setFromMatrixPosition(W); let any = false; o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); const R = o.geometry.boundingSphere.radius * W.getMaxScaleOnAxis() + 8; for (let a = -R; a <= R && !any; a += 7) for (let b = -R; b <= R && !any; b += 7) { const K = key(V.x + a, V.z + b); if (fly.has(K) || (zone.get(K) || []).some(([u, v]) => V.y > u - R && V.y < v + R)) any = true; } if (!any) continue; }
      for (let i = 0; i < n; i += 3) {
        get(A, i); get(B, i + 1); get(C, i + 2);
        const L = Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)), m = Math.max(1, Math.ceil(L / step));
        if (m === 1) { test(o, (A.x + B.x + C.x) / 3, (A.y + B.y + C.y) / 3, (A.z + B.z + C.z) / 3); test(o, A.x, A.y, A.z); continue; }
        for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const a = u / m, b = v / m, c = 1 - a - b; test(o, A.x * a + B.x * b + C.x * c, A.y * a + B.y * b + C.y * c, A.z * a + B.z * b + C.z * c); }
      }
    }
  });
  return [...hits.values()].sort((a, b) => b.deep - a.deep);
}
