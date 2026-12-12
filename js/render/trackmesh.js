// ---------- Geometrie trati pro vykreslení ----------
// Všechno vzniká ze stejných dat, se kterými počítá simulace (Track): silnice, stěny, obrubníky, rampy,
// zrychlovací pásy, terén a rozsetá lízátka pro měřítko a pocit rychlosti. Zatím bez textur (barvy ve vrcholech).
import * as THREE from 'three';
import { EDGE } from '../sim/track.js';
import { mulberry32 } from '../core/util.js';

export const SURF_COL = [0xe8c48a, 0xbfe6fa, 0xb9dca0, 0xc98a3c, 0xfff6ea];
const C = new THREE.Color();

// sběrač čtyřúhelníků s barvou; a, b, c, d proti směru hodin při pohledu zepředu
class Quads {
  constructor() { this.pos = []; this.col = []; }
  quad(a, b, c, d, color, shade = 1) {
    C.set(color).multiplyScalar(shade);
    for (const p of [a, b, c, a, c, d]) { this.pos.push(p[0], p[1], p[2]); this.col.push(C.r, C.g, C.b); }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }
}
const edgeP = (r, i, side, out = 0, up = 0) => [r.px[i] + r.rx[i] * (r.hw[i] + out) * side, r.py[i] + r.ry[i] * (r.hw[i] + out) * side + up, r.pz[i] + r.rz[i] * (r.hw[i] + out) * side];

export function buildTrack(track, quality) {
  const group = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const road = new Quads(), deco = new Quads();
  for (const r of track.ribs) for (let i = 0; i < r.segs; i++) {
    const j = (i + 1) % r.n, stripe = (i >> 1) % 2;
    const a = edgeP(r, i, -1), b = edgeP(r, i, 1), c = edgeP(r, j, 1), d = edgeP(r, j, -1);
    road.quad(a, b, c, d, r.ramp ? 0xff8fb3 : SURF_COL[r.surf[i]], stripe ? 0.93 : 1);
    if (r.ramp) {   // boky rampy až k silnici
      const y0 = r.py[0] - 0.1;
      deco.quad([a[0], y0, a[2]], [d[0], y0, d[2]], d, a, 0xe0608c); deco.quad(b, c, [c[0], y0, c[2]], [b[0], y0, b[2]], 0xe0608c);
      if (i === r.segs - 1) deco.quad(d, c, [c[0], y0, c[2]], [d[0], y0, d[2]], 0xc94f7a);
    }
    for (const side of [-1, 1]) {
      const e = side < 0 ? r.eL[i] : r.eR[i];
      if (e === EDGE.wall) deco.quad(edgeP(r, i, side), edgeP(r, j, side), edgeP(r, j, side, 0, 1), edgeP(r, i, side, 0, 1), stripe ? 0xf4a6c0 : 0xfff1f6);
      if (e === EDGE.curb) deco.quad(edgeP(r, i, side, 0, 0.03), edgeP(r, j, side, 0, 0.03), edgeP(r, j, side, 0.8, 0.03), edgeP(r, i, side, 0.8, 0.03), stripe ? 0xe5484d : 0xffffff);
    }
  }
  // startovní čára a zrychlovací pásy leží těsně nad silnicí
  const A = {}, B = {}, m = track.main;
  const strip = (s0, s1, d, hw, color) => {
    for (let s = s0; s < s1 - 1e-6; s += 2) {
      const e = Math.min(s + 2, s1);
      const p = (ss, dd) => { m.at(ss, dd, A); return [A.x, A.y + 0.04, A.z]; };
      deco.quad(p(s, d - hw), p(s, d + hw), p(e, d + hw), p(e, d - hw), color, ((s - s0) / 2) % 2 ? 0.85 : 1);
    }
  };
  strip(0, 1.2, 0, m.hw[0], 0xffffff);
  for (const p of track.pads) strip(p.s0, p.s1, p.d, p.hw, 0xffc233);
  group.add(road.mesh(mat), deco.mesh(mat));

  // terén
  const n = track.res + 1, pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), idx = [];
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
    const v = iz * n + ix, y = track.h[v];
    pos[v * 3] = ix * track.cell - track.size / 2; pos[v * 3 + 1] = y; pos[v * 3 + 2] = iz * track.cell - track.size / 2;
    C.set(SURF_COL[track.tsurf]).multiplyScalar(((ix + iz) % 2 ? 0.95 : 1) * (0.92 + Math.min(0.12, Math.max(-0.05, y * 0.008))));
    col[v * 3] = C.r; col[v * 3 + 1] = C.g; col[v * 3 + 2] = C.b;
    if (ix < track.res && iz < track.res) idx.push(v, v + n, v + 1, v + 1, v + n, v + n + 1);
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  tg.setIndex(idx); tg.computeVertexNormals();
  group.add(new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ vertexColors: true })));

  // lízátka: instancovaná, rozsetá mimo silnici
  const count = quality === 'low' ? 140 : 320, rnd = mulberry32(11), spots = [];
  for (let tries = 0; spots.length < count && tries < count * 20; tries++) {
    const x = (rnd() - 0.5) * track.size * 0.94, z = (rnd() - 0.5) * track.size * 0.94; let free = true;
    for (const r of track.ribs) { for (let i = 0; i < r.n && free; i += 2) { const dx = x - r.px[i], dz = z - r.pz[i], lim = r.hw[i] + 5; if (dx * dx + dz * dz < lim * lim) free = false; } if (!free) break; }
    if (free) spots.push([x, track.terrainH(x, z), z, 0.7 + rnd() * 0.9, rnd()]);
  }
  const sticks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.12, 3, 6), new THREE.MeshLambertMaterial({ color: 0xffffff }), spots.length);
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshLambertMaterial({ color: 0xffffff }), spots.length);
  const M = new THREE.Matrix4(), HUES = [0xff6fa8, 0xffc233, 0x6fd3ff, 0xb48cff, 0x7be08a, 0xff8a5c];
  spots.forEach(([x, y, z, sc, h], i) => {
    M.makeScale(sc, sc, sc).setPosition(x, y + 1.5 * sc, z); sticks.setMatrixAt(i, M);
    M.makeScale(sc, sc, sc * 0.45).setPosition(x, y + 3.6 * sc, z); heads.setMatrixAt(i, M);
    heads.setColorAt(i, C.set(HUES[Math.floor(h * HUES.length)]));
  });
  group.add(sticks, heads);
  return group;
}
