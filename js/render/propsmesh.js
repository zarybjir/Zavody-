// ---------- Vykreslení objektů na trati ----------
// Jeden InstancedMesh na druh objektu a jeden na stíny. Tvary jsou zatím jednoduché a vznikají z kódu; čte se jen
// stav simulace (Props), kutálení a převracení se odvozuje z pohybu mezi snímky.
import * as THREE from 'three';
import { outlineMat } from './outline.js';
import { clamp, lerp } from '../core/util.js';
import { PROP_IDS } from '../sim/props.js';

const Y = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), N = new THREE.Vector3(), S = new THREE.Vector3(), P = new THREE.Vector3();
const QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), M = new THREE.Matrix4(), C = new THREE.Color(), Q = {};

// spojí díly [geometrie, barva] do jedné geometrie s barvami ve vrcholech
function merge(parts) {
  const pos = [], nor = [], col = [];
  for (const [g0, color] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position.array, n = g.attributes.normal.array; C.set(color);
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(C.r, C.g, C.b); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
// obarví vrcholy podle funkce (x, y, z) → barva
function paint(g0, fn) {
  const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position.array, col = new Float32Array(p.length);
  for (let i = 0; i < p.length; i += 9) {   // celý trojúhelník jednou barvou podle těžiště
    C.set(fn((p[i] + p[i + 3] + p[i + 6]) / 3, (p[i + 1] + p[i + 4] + p[i + 7]) / 3, (p[i + 2] + p[i + 5] + p[i + 8]) / 3));
    for (let j = 0; j < 9; j += 3) { col[i + j] = C.r; col[i + j + 1] = C.g; col[i + j + 2] = C.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const at = (g, x, y, z) => g.translate(x, y, z);

// cukrová hůlka: rovná tyč a nahoře oblouk, složené z krátkých dílů střídavě barevných a bílých
function cane(hi) {
  const r = 0.34, H = 4.4, R = 0.8, rad = hi ? 7 : 5, nS = hi ? 9 : 6, nH = hi ? 6 : 5, parts = [[], []];
  for (let i = 0; i < nS; i++) parts[i % 2].push([at(new THREE.CylinderGeometry(r, r, H / nS, rad, 1, true), 0, (i + 0.5) * H / nS, 0), 0xffffff]);
  for (let i = 0; i < nH; i++) {   // oblouk vede od tyče (úhel π) přes vrchol na druhou stranu (úhel 0)
    const a1 = Math.PI * (1 - i / nH), a0 = Math.PI * (1 - (i + 1) / nH);
    parts[(nS + i) % 2].push([at(new THREE.TorusGeometry(R, r, rad, 1, a1 - a0).rotateZ(a0), R, H, 0), 0xffffff]);
  }
  parts[(nS + nH) % 2].push([at(new THREE.CylinderGeometry(r, r * 0.9, 0.5, rad), 2 * R, H - 0.25, 0), 0xffffff]);   // konec oblouku
  return parts.map(merge);
}

// tvar pro každý druh: geometrie, lift = výška středu otáčení nad zemí, tints = barvy jednotlivých kusů
const SHAPES = {
  cube: () => ({ geo: merge([[at(new THREE.BoxGeometry(1.5, 1.5, 1.5), 0, 0.75, 0), 0xffffff], [at(new THREE.BoxGeometry(1.1, 0.12, 1.1), 0, 1.56, 0), 0xdff1ff]]), lift: 0, tints: [0xffffff, 0xfff4e6, 0xf4f8ff], fixed: true }),
  jelly: (hi) => ({ geo: merge([[new THREE.SphereGeometry(1.2, hi ? 20 : 12, hi ? 10 : 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.08, 1), 0xffffff]]), lift: 0, tints: [0xff4f6d, 0x7fd957, 0xffb02e], opacity: 0.86 }),
  mallow: (hi) => ({ geo: merge([[at(new THREE.CylinderGeometry(0.5, 0.5, 0.9, hi ? 16 : 10), 0, 0, 0), 0xffffff]]), lift: 0.45, tints: [0xffffff, 0xffc4dc, 0xfff2c9] }),
  gumball: (hi) => ({ geo: paint(new THREE.SphereGeometry(0.9, hi ? 20 : 12, hi ? 14 : 8), (x, y) => (Math.abs(y) < 0.22 ? 0xffffff : 0xb8b8b8)), lift: 0.9, tints: [0xff5fa2, 0x4fc3f7, 0xffd23f, 0x8ee06b] }),
  donut: (hi) => ({ geo: paint(new THREE.TorusGeometry(0.85, 0.45, hi ? 12 : 8, hi ? 24 : 14), (x, y, z) => (z > 0.12 ? ((Math.atan2(y, x) * 7 + 40) % 2 < 0.25 ? 0xffffff : 0xff8fc0) : 0xd9a05b)), lift: 1.3, tints: [0xffffff] }),
  walker: (hi) => ({ geo: merge([
    [at(new THREE.BoxGeometry(0.62, 0.7, 0.3), 0, 0.85, 0), 0xa8642f], [at(new THREE.SphereGeometry(0.3, hi ? 12 : 8, hi ? 8 : 6), 0, 1.44, 0), 0xa8642f],
    [at(new THREE.BoxGeometry(0.22, 0.5, 0.26), -0.18, 0.25, 0), 0xa8642f], [at(new THREE.BoxGeometry(0.22, 0.5, 0.26), 0.18, 0.25, 0), 0xa8642f],
    [at(new THREE.BoxGeometry(1.2, 0.2, 0.24), 0, 1.02, 0), 0xa8642f],
    [at(new THREE.BoxGeometry(0.1, 0.1, 0.06), 0, 0.98, 0.17), 0xffffff], [at(new THREE.BoxGeometry(0.1, 0.1, 0.06), 0, 0.74, 0.17), 0xffffff],
    [at(new THREE.BoxGeometry(0.07, 0.07, 0.06), -0.11, 1.5, 0.27), 0xffffff], [at(new THREE.BoxGeometry(0.07, 0.07, 0.06), 0.11, 1.5, 0.27), 0xffffff]]), lift: 0, tints: [0xffffff] }),
  // strom v cukrovém lese = cukrová hůlka; barevné pruhy (geo) se tónují po kusech, bílé (geo2) ne;
  // fixed = po prvním snímku se už nepřepočítává
  tree: (hi) => { const [geo, geo2] = cane(hi); return { geo, geo2, lift: 0, tints: [0xe8283c, 0xe8283c, 0x3fae5a, 0xe8283c, 0xff5fa2, 0xe8283c], fixed: true, vary: 0.5, shadow: 0.9 }; },
};

export class PropsView {
  constructor(scene, world, quality) {
    this.world = world; this.list = world.props.list; const hi = quality !== 'low';
    const root = this.root = new THREE.Group(); scene.add(root);
    this.kinds = PROP_IDS.map((id, kind) => {
      const items = this.list.filter((p) => p.kind === kind); if (!items.length) return null;
      const sh = SHAPES[id](hi), mat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: !!sh.opacity, opacity: sh.opacity || 1 });
      const mesh = new THREE.InstancedMesh(sh.geo, mat, items.length); mesh.frustumCulled = false;   // objekty se hýbou po celé trati
      items.forEach((p, i) => mesh.setColorAt(i, C.set(sh.tints[(p.id * 7 + 3) % sh.tints.length])));
      mesh.castShadow = true; root.add(mesh);
      if (hi) { const ol = new THREE.InstancedMesh(sh.geo, outlineMat(0.04), items.length); ol.instanceMatrix = mesh.instanceMatrix; ol.frustumCulled = false; root.add(ol); }
      let mesh2 = null;
      if (sh.geo2) { mesh2 = new THREE.InstancedMesh(sh.geo2, new THREE.MeshLambertMaterial({ vertexColors: true }), items.length); mesh2.frustumCulled = false; mesh2.castShadow = true; root.add(mesh2); if (hi) { const ol = new THREE.InstancedMesh(sh.geo2, outlineMat(0.04), items.length); ol.instanceMatrix = mesh.instanceMatrix; ol.frustumCulled = false; root.add(ol); } }
      return { mesh, mesh2, lift: sh.lift, items, fixed: !!sh.fixed, vary: sh.vary || 0, shadow: sh.shadow || 0, done: false };
    });
    // stav pro vykreslení každého objektu: základní natočení (podle svahu a směru trati), otáčení pohybem, zhoupnutí
    const A = {};
    this.state = this.list.map((p) => {
      if (p.hs === p.hs) world.track.main.at(p.hs, p.hd, A);
      const yaw = PROP_IDS[p.kind] === 'donut' ? A.yaw : PROP_IDS[p.kind] === 'cube' || PROP_IDS[p.kind] === 'tree' ? p.id * 1.3 : 0;
      N.set(p.nx, p.ny, p.nz); if (PROP_IDS[p.kind] === 'tree') N.lerp(Y, 0.7).normalize();   // strom stojí skoro svisle i na svahu
      return { base: new THREE.Quaternion().setFromUnitVectors(Y, N).multiply(QA.setFromAxisAngle(Y, yaw)), roll: new THREE.Quaternion(), x: p.x, z: p.z, hits: 0, wob: 0, yaw: 0 };
    });
    const sg = new THREE.CircleGeometry(1, 16); sg.rotateX(-Math.PI / 2);
    this.shadow = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }), Math.max(1, this.list.length));
    this.shadow.frustumCulled = false; this.shadow.count = this.list.length; root.add(this.shadow);
  }
  // odstraní objekty ze scény (před novým závodem je nahradí nové)
  dispose() { this.root.removeFromParent(); this.root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (!o.material.userData.keep) o.material.dispose(); o.dispose(); } }); }

  frame(alpha, dt) {
    const time = this.world.time, track = this.world.track;
    for (const K of this.kinds) {
      if (!K || K.done) continue;
      K.done = K.fixed;   // pevné objekty bez pohybu stačí umístit jednou
      K.items.forEach((p, i) => {
        const st = this.state[p.id], name = PROP_IDS[p.kind];
        const x = lerp(p.px, p.x, alpha), y = lerp(p.py, p.y, alpha), z = lerp(p.pz, p.z, alpha);
        const dx = x - st.x, dz = z - st.z, dist = Math.hypot(dx, dz); st.x = x; st.z = z;
        const rolling = name === 'gumball' || name === 'donut' || p.away;
        if (!rolling) st.roll.identity();
        else if (dist > 1e-5 && dist < 3) st.roll.premultiply(QA.setFromAxisAngle(V.set(dz / dist, 0, -dx / dist), dist / (name === 'donut' ? 1.3 : name === 'gumball' ? 0.9 : 0.5)));   // osa = nahoru × směr
        QB.copy(st.roll).multiply(st.base);
        if (name === 'walker' && !p.away) {   // perníček se dívá ve směru chůze a kolébá se
          if (Math.hypot(p.vx, p.vz) > 0.05) st.yaw = Math.atan2(p.vx, p.vz);
          QB.multiply(QA.setFromAxisAngle(Y, st.yaw)).multiply(QA.setFromAxisAngle(V.set(0, 0, 1), Math.sin(time * 9 + p.id) * 0.16));
        }
        if (p.hits !== st.hits) { st.hits = p.hits; st.wob = 1; }
        st.wob = Math.max(0, st.wob - dt * 1.6);
        const grow = p.born > 0 ? clamp((time - p.born) / 0.35, 0.01, 1) : 1, w = name === 'jelly' ? Math.sin(st.wob * 22) * st.wob * 0.22 : 0;
        const vs = 1 + K.vary * (((p.id * 37) % 100) / 100 - 0.4);   // stromy nejsou stejně vysoké
        S.set(grow * (1 - w * 0.5) * vs, grow * (1 + w) * vs, grow * (1 - w * 0.5) * vs);
        P.set(x, y, z).addScaledVector(V.set(0, 1, 0), K.lift * grow);
        K.mesh.setMatrixAt(i, M.compose(P, QB, S)); if (K.mesh2) K.mesh2.setMatrixAt(i, M);
        // stín leží na povrchu pod objektem
        let gy = y, nx = p.nx, ny = p.ny, nz = p.nz;
        if (p.air) { track.ground(x, y + 0.3, z, 0, Q); gy = Q.y; nx = Q.nx; ny = Q.ny; nz = Q.nz; }
        const sc = (K.shadow || p.r * 1.15) * grow * clamp(1 - (y - gy) * 0.08, 0.4, 1);
        this.shadow.setMatrixAt(p.id, M.compose(P.set(x + nx * 0.05, gy + ny * 0.05, z + nz * 0.05), QA.setFromUnitVectors(Y, N.set(nx, ny, nz)), S.set(sc, 1, sc)));
      });
      K.mesh.instanceMatrix.needsUpdate = true; if (K.mesh2) K.mesh2.instanceMatrix.needsUpdate = true;
    }
    this.shadow.instanceMatrix.needsUpdate = true;
  }
}
