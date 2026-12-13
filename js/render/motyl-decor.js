// Sladké závody – jedlé dominanty Malinového motýla.
import * as THREE from 'three';
import { mergeParts } from './merge.js';

const PI = Math.PI, TAU = 2 * PI;
const V = THREE.Vector3;
const C = {
  cream: 0xffedbf, ivory: 0xfff9e9, toast: 0xe9a752,
  pink: 0xff86b7, blush: 0xffc1d5, raspberry: 0xe42565,
  ruby: 0xb81750, syrup: 0xf12b68, peach: 0xffad79,
  berry: 0x5544b7, blueberry: 0x40318d, ink: 0x281e61,
  lilac: 0x9985ed, gold: 0xffc638, honey: 0xffac27,
  lemon: 0xffed8c, mint: 0x66deac, leaf: 0x29ae90,
  white: 0xffffff
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const mod = (x, n) => ((x % n) + n) % n;

// Barva je součástí geometrie, nikoli samostatného materiálu.
function paint(g, hex) {
  const c = new THREE.Color(hex);
  const a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

function builder(q) {
  const parts = [];
  const add = (g, c, x = 0, y = 0, z = 0) => {
    g.translate(x, y, z);
    parts.push({ geo: paint(g, c), k: 0 });
    return g;
  };
  const ball = (x, y, z, rx, ry, rz, c, n = q.seg, rot = null) => {
    const g = new THREE.SphereGeometry(1, n, Math.max(5, Math.ceil(n * .65)));
    g.scale(rx, ry, rz);
    if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(rot));
    return add(g, c, x, y, z);
  };
  const ring = (x, y, z, r, tube, c, flat = true, n = q.ring) => {
    const g = new THREE.TorusGeometry(r, tube, q.rad, n);
    if (flat) g.rotateX(PI / 2);
    return add(g, c, x, y, z);
  };
  const pipe = (points, radius, c, segments, closed = false) => {
    const path = new THREE.CatmullRomCurve3(
      points.map(p => p.isVector3 ? p : new V(...p)), closed, 'centripetal'
    );
    return add(new THREE.TubeGeometry(path, segments || Math.max(8, points.length * 3), radius, q.rad, closed), c);
  };
  const finish = () => {
    const g = mergeParts(parts, 0xffffff);
    for (const p of parts) if (p.geo !== g) p.geo.dispose();
    parts.length = 0;
    g.computeBoundingSphere();
    return g;
  };
  return { add, ball, ring, pipe, finish };
}

function mesh(parent, geo, material) {
  const m = new THREE.Mesh(geo, material);
  parent.add(m);
  return m;
}

function group(parent, x = 0, y = 0, z = 0, yaw = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  parent.add(g);
  return g;
}

function instances(parent, geo, mat, count, dynamic = false) {
  const m = new THREE.InstancedMesh(geo, mat, count);
  if (dynamic) {
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // Pohyblivé instance mají vlastní malé, předem známé oblasti.
    m.frustumCulled = false;
  }
  parent.add(m);
  return m;
}

function setInstance(m, i, o, color) {
  o.updateMatrix();
  m.setMatrixAt(i, o.matrix);
  if (color !== undefined) m.setColorAt(i, new THREE.Color(color));
}

function sealInstances(m) {
  m.instanceMatrix.needsUpdate = true;
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.computeBoundingSphere();
}

// Vroubkovaná pusinka se špičkou stočenou při odtržení cukrářského sáčku.
function kissGeometry(q) {
  const profile = [
    [.04, 0], [.67, .015], [.91, .10], [1, .28], [.94, .47],
    [.78, .65], [.61, .82], [.43, .99], [.27, 1.14], [.12, 1.29], [.008, 1.46]
  ];
  const n = q.low ? 18 : q.high ? 42 : 30;
  const pos = [], idx = [];
  for (let j = 0; j < profile.length; j++) {
    const [r, h] = profile[j], f = h / 1.46;
    for (let i = 0; i < n; i++) {
      const a = TAU * i / n;
      const rr = r * (1 + .105 * Math.cos(6 * a - f * 4.6));
      pos.push(rr * Math.cos(a) + .32 * f ** 4, h, rr * Math.sin(a) - .13 * f ** 3);
      if (j) {
        const a0 = (j - 1) * n + i, a1 = (j - 1) * n + (i + 1) % n;
        idx.push(a0, a0 + n, a1, a1, a0 + n, a1 + n);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return paint(g, C.white);
}

// Lokální +Z vede k severozápadnímu portálu, +X podél mostu.
function chrysalis(parent, q, mat) {
  const frame = group(parent, 0, 4, 0, -3 * PI / 4);
  const b = builder(q);
  const sides = [-1, 1];

  // Pod mostem zůstává původní klenba. Pusinky končí před jeho půdorysem.
  const centers = [22.5, 31.4, 40.3, 49.2, 58.1, 67];
  for (const sign of sides) {
    for (let i = 0; i < centers.length; i++) {
      const z = sign * centers[i];
      const head = sign === 1 && i === centers.length - 1;
      const r = head ? 2.85 : 2.52;
      const h = 11.65 + (head ? .7 : .32 * Math.cos(i * 1.1));
      const points = [
        [-16.9, -2.2, z], [-16.9, 3, z], [-16.9, 7.5, z],
        [-16.65, 9.4, z], [-15.7, h - .45, z], [-13.7, h, z],
        [-7.2, h + .4, z], [0, h + .68, z], [7.2, h + .4, z],
        [13.7, h, z], [15.7, h - .45, z], [16.65, 9.4, z],
        [16.9, 7.5, z], [16.9, 3, z], [16.9, -2.2, z]
      ];
      // Zploštěná trubka vytváří podlouhlý měkký článek obalu.
      const curve = new THREE.CatmullRomCurve3(points.map(p => new V(p[0], p[1], 0)));
      const g = new THREE.TubeGeometry(curve, q.low ? 30 : 52, r, q.low ? 8 : 14, false);
      g.scale(1, 1, 1.72);
      b.add(g, i % 2 ? C.cream : C.ivory, 0, 0, z);
      if (!q.low) {
        const top = h + r * .78;
        b.pipe([[-14, top - .8, z], [-10, top, z + .3], [0, top + .97, z + .55], [10, top, z + .3], [14, top - .8, z]], .37, C.white, 25);
        for (const side of sides) {
          b.ball(side * 18.65, 5.5, z, .79, 1.23, 1.1, i % 2 ? C.pink : C.gold, 10);
          b.ball(side * 18.97, 5.95, z + .25, .26, .34, .33, C.ivory, 8);
        }
      }
    }
  }

  // Oči nad světlým otvorem portálu, pohled mírně dolů k autům.
  for (const side of sides) {
    const x = side * 7.65;
    b.ball(x, 15.9, 67.6, 5.15, 5.15, 4.5, C.cream);
    b.ball(x, 16.05, 69.25, 4.49, 4.54, 3.98, C.berry);
    b.ball(x - side * .32, 15.8, 71.57, 3.42, 3.58, 2.3, C.blueberry);
    b.ball(x - side * .54, 15.58, 72.69, 2.55, 2.78, 1.53, C.ink);
    b.ball(x - 1.08, 17.14, 73.83, .91, 1.07, .52, C.white, 12);
    if (!q.low) {
      b.ball(x + 1.02, 14.57, 74.02, .41, .4, .24, C.blush, 9);
      b.ball(side * 13.8, 12.7, 70.55, 1.57, .68, .6, C.pink, 12);
      for (let k = 0; k < 3; k++) {
        const a = (k - 1) * .61;
        b.ball(x + 2.1 * Math.sin(a), 20.15 + .4 * Math.cos(a), 68.35, .66, 1.1, .72, C.blueberry, 9, new THREE.Euler(0, 0, -a));
      }
    }

    // Pendreky se stáčejí ven, nikdy přes most ani nad stopu letu.
    const p = [
      [side * 16.9, 7.2, 65], [side * 19, 14.6, 62],
      [side * 23.8, 21.8, 55], [side * 29.7, 28.6, 46],
      [side * 34.6, 33.1, 37]
    ];
    const spiralCount = q.low ? 12 : 22;
    for (let k = 0; k <= spiralCount; k++) {
      const u = k / spiralCount, a = -.83 + u * TAU * 1.18;
      const r = 8.3 - 6.3 * u;
      p.push([side * (29.3 + Math.cos(a) * r), 39.3 + Math.sin(a) * r, 35 - u * 5]);
    }
    b.pipe(p, 1.16, C.raspberry, q.low ? 37 : 76);
    if (!q.low) {
      b.pipe(p.map(([x, y, z]) => [x - side * .32, y + .32, z + .91]), .215, C.blush, 79);
      for (const k of [1, 2, 3]) {
        const [ax, ay, az] = p[k];
        b.ball(ax, ay, az, 1.38, 1.45, 1.38, C.pink, 10);
      }
    }
    const end = p[p.length - 1];
    b.ball(...end, 2.27, 2.27, 2.27, C.gold, q.seg);
    b.ball(end[0] - .46, end[1] + .84, end[2] + 1.67, .68, .67, .5, C.lemon, 10);
  }
  mesh(frame, b.finish(), mat.lambert);
}

// Poloměr oka se přizpůsobí skutečnému břehu i nedalekým odbočkám.
function lakeRadius(track, x, z, target, samples) {
  let r = target;
  for (let i = 0; i < 32; i++) {
    const a = TAU * i / 32, dx = Math.cos(a), dz = Math.sin(a);
    for (let d = 2; d <= target + .6; d += .55) {
      if (track.terrainH(x + dx * d, z + dz * d) > track.lakeY + .05) {
        r = Math.min(r, d - .55);
        break;
      }
    }
  }
  for (const p of samples) {
    r = Math.min(r, Math.hypot(x - p.x, z - p.z) - p.hw - 3.35);
  }
  return Math.max(.5, r);
}

function lakeEyes(parent, track, q, mat, samples) {
  const b = builder(q);
  // Jednotkové oko o vnějším poloměru přibližně 10 m.
  b.ball(0, .01, 0, 9.82, .22, 9.82, C.ruby, q.ring);
  b.ball(0, .13, 0, 9.46, .24, 9.46, C.raspberry, q.ring);
  b.ring(0, .38, 0, 9.18, .7, C.ivory);
  b.ring(0, .38, 0, 7.83, .54, C.blush);
  b.ring(0, .44, 0, 5.88, .67, C.cream);
  b.ring(0, .44, 0, 3.25, .49, C.ivory);
  b.ball(0, .4, 0, 3.12, .52, 3.12, C.berry);

  const peaches = q.low ? 12 : 16;
  for (let i = 0; i < peaches; i++) {
    const a = TAU * i / peaches, x = 7.32 * Math.cos(a), z = 7.32 * Math.sin(a);
    b.ring(x, .77, z, .89, .43, i % 2 ? C.peach : C.honey, true, q.low ? 10 : 18);
    if (!q.low) {
      b.ring(x, .93, z, .93, .155, C.lemon, true, 15);
      b.ball(x, .72, z, .42, .22, .42, C.raspberry, 8);
    }
  }
  const berries = q.low ? 10 : 14;
  for (let i = 0; i < berries; i++) {
    const a = TAU * (i + .5) / berries, x = 4.63 * Math.cos(a), z = 4.63 * Math.sin(a);
    b.ball(x, .83, z, .93, .92, .93, i % 2 ? C.berry : C.blueberry, q.low ? 8 : 12);
    if (!q.low) {
      b.ball(x, 1.62, z, .36, .15, .36, C.ink, 8);
      b.ball(x - .27, 1.5, z + .31, .2, .13, .2, C.lilac, 8);
    }
  }
  if (!q.low) {
    for (let i = 0; i < 32; i++) {
      const a = TAU * i / 32;
      b.ball(9.19 * Math.cos(a), .99, 9.19 * Math.sin(a), .26, .25, .26, i % 4 ? C.blush : C.lemon, 8);
    }
  }
  // Jediná velká zlatá perla, světlý odlesk je součástí modelu.
  b.ring(0, .87, 0, 2.36, .36, C.honey);
  b.ball(0, 1.81, 0, 2.33, 2.28, 2.33, C.gold, q.seg + 4);
  b.ball(-.73, 3.58, .69, .65, .36, .68, C.lemon, 12);
  if (!q.low) b.ball(-.96, 3.71, .84, .29, .19, .3, C.white, 9);

  const lakes = [[-212, -113, 14.5], [-182, 107, 17.2], [180, -97, 18.2], [210, 86, 13.4]];
  const data = lakes.map(([x, z, r]) => ({ x, z, scale: lakeRadius(track, x, z, r, samples) / 10 }));
  const m = instances(parent, b.finish(), mat.gloss, data.length, true);
  const o = new THREE.Object3D();
  return t => {
    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      o.position.set(d.x, track.lakeY + .075 + .035 * Math.sin(t * .94 + i), d.z);
      o.rotation.set(0, i * 1.37 + t * (i % 2 ? -.043 : .037), 0);
      o.scale.set(d.scale, Math.max(.72, d.scale), d.scale);
      setInstance(m, i, o);
    }
    m.instanceMatrix.needsUpdate = true;
  };
}

// Obrys má dva laloky a vykrojení, jako skutečné motýlí křídlo.
function wingGeometry(q) {
  const contour = [
    [0, 0], [.35, 6], [2.3, 14.2], [6.6, 22.2], [12.5, 27.5],
    [18.3, 28.7], [21.4, 25.2], [20.7, 20.6], [17.1, 16.3],
    [12.8, 13.9], [17.3, 12.7], [19.6, 9.5], [18.7, 5.8],
    [15.6, 2.2], [10.7, .65], [5.3, 1.05], [2.4, .15]
  ];
  const curve = new THREE.CatmullRomCurve3(contour.map(([x, y]) => new V(x, y, 0)), true, 'centripetal');
  const n = q.low ? 52 : q.high ? 116 : 84;
  const outline = curve.getPoints(n).slice(0, -1);
  const shape = new THREE.Shape(outline.map(p => new THREE.Vector2(p.x, p.y)));
  const glass = new THREE.ShapeGeometry(shape);
  const a = glass.attributes.position;
  const colors = new Float32Array(a.count * 3);
  const color = new THREE.Color();
  const bottom = new THREE.Color(C.raspberry), top = new THREE.Color(C.blush);
  for (let i = 0; i < a.count; i++) {
    const f = clamp(.16 + a.getY(i) / 34 + .08 * Math.sin(a.getX(i) * .64), 0, 1);
    color.copy(bottom).lerp(top, f).toArray(colors, i * 3);
  }
  glass.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const b = builder(q);
  b.pipe(outline, .48, C.raspberry, n, true);
  if (!q.low) {
    b.pipe(outline.map(p => [p.x, p.y, .29]), .235, C.blush, n, true);
  }
  const veins = [
    [[.6, .8], [2.8, 7], [6, 14.3], [11.7, 21.5], [18.2, 28]],
    [[1.1, 1.3], [5.8, 6.2], [9.8, 10], [13, 13.9]],
    [[3, 7.4], [6.5, 13.1], [6.7, 21.9]],
    [[6, 14.2], [12.4, 15.8], [17.2, 16.4]],
    [[10.2, 19.8], [15.6, 21.6], [20.9, 24.3]],
    [[1.4, 1.2], [6.4, 3.8], [12.5, 4.4], [18.5, 5.9]],
    [[5.7, 6.1], [10.8, 7.2], [15.6, 10.1], [17, 12.6]]
  ];
  for (let i = 0; i < veins.length; i++) {
    if (q.low && (i === 2 || i === 4)) continue;
    const pts = veins[i].map(([x, y]) => [x, y, .02]);
    b.pipe(pts, i < 2 ? .29 : .17, i < 2 ? C.honey : C.gold, q.low ? 9 : 18);
  }
  // Očka z cukrové polevy a medových perliček.
  for (const [x, y, r] of [[14, 23, 2.53], [13.85, 7.2, 1.98]]) {
    b.ring(x, y, .03, r, .4, C.cream, false, q.low ? 18 : 32);
    b.ring(x, y, .03, r * .69, .32, C.gold, false, q.low ? 16 : 26);
    b.ball(x, y, .02, r * .51, r * .51, .46, C.berry, 12);
    b.ball(x - .26, y + .38, .39, .34, .38, .2, C.ivory, 8);
  }
  if (!q.low) {
    for (let i = 2; i < 31; i++) {
      const p = curve.getPointAt(i / 32);
      b.ball(p.x, p.y, 0, .56, .56, .57, i % 3 ? C.cream : C.gold, 9);
    }
  }
  // Pant z vanilkového bonbonu a mátové stuhy.
  b.ball(.6, .7, 0, 1.66, 2.2, 1.65, C.cream, q.seg);
  b.ball(.6, 1.32, 0, 1.14, 1.34, 1.15, C.gold, 12);
  b.ring(.6, .25, 0, 1.36, .31, C.mint, true, 18);
  return { glass, trim: b.finish() };
}

function launchGate(parent, track, q, mat) {
  const road = track.main, s = 900;
  const p = road.at(s, 0, {}), hw = road.hw[road.index(s)];
  const frame = group(parent, p.x, p.y, p.z, p.yaw);
  const offset = hw + 5.7;
  const geo = wingGeometry(q);
  const pivots = [];
  for (const side of [-1, 1]) {
    const edge = group(frame, side * offset, .2, 0);
    // Zrcadlení celé skupiny zachová společnou geometrii obou křídel.
    edge.scale.x = side;
    const pivot = group(edge);
    mesh(pivot, geo.glass, mat.glass);
    mesh(pivot, geo.trim, mat.gloss);
    pivots.push(pivot);
  }

  const count = q.low ? 16 : q.high ? 54 : 34;
  const pollenGeo = paint(new THREE.IcosahedronGeometry(1, q.low ? 0 : 1), C.white);
  const pollen = instances(frame, pollenGeo, mat.gloss, count, true);
  const o = new THREE.Object3D();
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const a = mod(i * 2.399963, TAU), f = mod(.317 + i * .618034, 1);
    seeds.push({ side: i % 2 ? 1 : -1, a, f, delay: mod(i * .38197, 1) * .21 });
    pollen.setColorAt(i, new THREE.Color(i % 5 === 0 ? C.ivory : i % 3 === 0 ? C.lemon : C.gold));
  }
  pollen.instanceColor.needsUpdate = true;
  pollen.visible = false;
  let fired = -Infinity;
  const fire = t => { if (Number.isFinite(t) && t - fired > 1.35) fired = t; };

  const update = t => {
    const age = t - fired;
    const opening = smooth(age / .36) * (1 - smooth((age - 1.1) / 1.15));
    const idle = .035 * (1 + Math.sin(t * 1.42));
    for (const pivot of pivots) {
      // Záporný úhel odklání křídlo pouze ven od vozovky.
      pivot.rotation.z = -.055 - idle - .53 * opening;
      pivot.rotation.y = .075 + .12 * opening;
    }
    pollen.visible = age >= 0 && age < 1.75;
    if (!pollen.visible) return;
    for (let i = 0; i < count; i++) {
      const { side, a, f, delay } = seeds[i];
      const u = clamp((age - delay) / 1.46, 0, 1);
      const size = (.15 + .27 * f) * Math.sin(PI * u) ** .63;
      const x = offset + 2.3 + f * 7 + (5 + 13 * f) * u;
      const y = 5.5 + 9 * f + 9 * u - 14 * u * u + 1.8 * Math.sin(a);
      o.position.set(side * x, y, Math.cos(a) * (1 + 4 * u) + 2 * u);
      o.rotation.set(a + 4 * u, a, 7 * u);
      o.scale.set(size, size * 1.5, size);
      setInstance(pollen, i, o);
    }
    pollen.instanceMatrix.needsUpdate = true;
  };
  return { update, fire };
}

// Tenký prohnutý mandlový lupínek, uzavřený i ze spodní strany.
function almondGeometry(q) {
  const n = q.low ? 8 : 15, w = q.low ? 4 : 7;
  const pos = [], idx = [];
  const row = w + 1, layer = (n + 1) * row;
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i <= n; i++) {
      const u = i / n, l = Math.sin(PI * u);
      const half = .035 + 1.72 * Math.pow(Math.max(0, l), .61) * (.76 + .42 * u);
      for (let j = 0; j <= w; j++) {
        const v = 2 * j / w - 1;
        pos.push(half * v, .35 + 2.3 * u + .68 * l + .38 * v * v * l - side * .17, .5 + 7.45 * u);
        if (i && j) {
          const k = side * layer + i * row + j;
          if (!side) idx.push(k - row - 1, k - 1, k - row, k - row, k - 1, k);
          else idx.push(k - row - 1, k - row, k - 1, k - row, k, k - 1);
        }
      }
    }
  }
  const join = (a, b) => idx.push(a, b, a + layer, b, b + layer, a + layer);
  for (let i = 0; i < n; i++) {
    join(i * row, (i + 1) * row);
    join((i + 1) * row + w, i * row + w);
  }
  for (let j = 0; j < w; j++) {
    join(j + 1, j);
    join(n * row + j, n * row + j + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function nectarFlower(parent, track, q, mat, samples) {
  const road = (track.branches || []).find(b => b.name === 'nektar');
  if (!road) return () => {};
  const s = road.gap0 >= 0 && road.gap1 > road.gap0 ? (road.gap0 + road.gap1) / 2 : Math.min(63, road.len);
  const p = road.at(s, 0, {});
  // Květ patří na západní stranu lávky, nikoli do pavího oka.
  const right = road.at(s, 1, {});
  const side = right.x > p.x ? -1 : 1;
  const hw = road.hw[road.index(s)];
  const origin = road.at(s, side * (hw + 16.5), {});
  const yaw = Math.atan2(p.x - origin.x, p.z - origin.z) - PI / 2;
  const frame = group(parent, origin.x, track.lakeY, origin.z, yaw);
  const b = builder(q);
  let clearance = Infinity;
  for (const a of samples) {
    clearance = Math.min(clearance, Math.hypot(origin.x - a.x, origin.z - a.z) - a.hw - 2.85);
  }
  const scale = clamp(clearance / 8.4, .1, 1);
  frame.scale.set(scale, 1, scale);
  const top = 14.7;
  b.pipe([[-2, -1.4, 1], [-2.6, 3.6, .4], [-2.2, 7.5, -.3], [-1.2, 11.9, 0], [0, top, 0]], 1.27, C.leaf, 24);
  b.pipe([[-2.75, -.5, 1.6], [-3.3, 3.5, 1.1], [-2.86, 7.5, .4], [-1.9, 11.8, .65]], .33, C.mint, 20);
  for (const sideZ of [-1, 1]) {
    b.ball(-2.4, 5.2 + sideZ, sideZ * 3.3, 2.05, .64, 4.5, C.mint, q.seg, new THREE.Euler(-sideZ * .43, .18, .1));
    if (!q.low) b.pipe([[-2.1, 4.6 + sideZ, 0], [-2.4, 5.7 + sideZ, sideZ * 3.2], [-2.6, 6.98 + sideZ, sideZ * 6.5]], .16, C.leaf, 10);
  }
  const tilt = -.39;
  const rot = new THREE.Matrix4().makeRotationZ(tilt);
  const point = (x, y, z) => new V(x, y, z).applyMatrix4(rot).add(new V(0, top, 0));
  const berry = (x, y, z, rx, ry, rz, c, n = q.seg) => {
    const v = point(x, y, z);
    b.ball(v.x, v.y, v.z, rx, ry, rz, c, n, new THREE.Euler(0, 0, tilt));
  };
  const petals = q.low ? 9 : 13;
  for (let i = 0; i < petals; i++) {
    const a = TAU * i / petals;
    const g = almondGeometry(q);
    g.rotateY(a).applyMatrix4(rot);
    b.add(g, i % 3 ? C.ivory : C.cream, 0, top, 0);
    if (!q.low) {
      const line = [];
      for (const u of [.12, .34, .63, .92]) {
        const d = .5 + 7.45 * u;
        line.push(point(Math.sin(a) * d, .41 + 2.3 * u + .68 * Math.sin(PI * u), Math.cos(a) * d));
      }
      b.pipe(line, .075, C.toast, 10);
    }
  }
  // Malina je složená z jednotlivých šťavnatých peckoviček.
  berry(0, .7, 0, 4.8, 2.6, 4.8, C.ruby);
  for (let row = 0; row < 3; row++) {
    const count = (q.low ? 9 : 13) + row * 2;
    const r = [2.85, 3.9, 4.46][row];
    for (let i = 0; i < count; i++) {
      const a = TAU * (i + row * .42) / count;
      const x = r * Math.cos(a), z = r * Math.sin(a), y = -.42 + row * 1.42;
      // U nejnižšího okraje je vynechaná štěrbina pro sirup.
      if (row === 2 && Math.cos(a) > .955) continue;
      berry(x, y, z, 1.27, 1.38, 1.27, (i + row) % 3 ? C.raspberry : C.syrup, q.low ? 8 : 13);
      if (!q.low && row > 0) berry(x - .25, y + .94, z + .39, .33, .26, .33, C.pink, 8);
    }
  }
  berry(0, 2.36, 0, 3.65, .62, 3.65, C.syrup);
  const honeyRing = new THREE.TorusGeometry(2.9, .25, q.rad, q.ring);
  honeyRing.rotateX(PI / 2).translate(0, 2.82, 0).applyMatrix4(rot);
  b.add(honeyRing, C.pink, 0, top, 0);
  if (!q.low) {
    for (let i = 0; i < 9; i++) {
      const a = TAU * i / 9;
      berry(1.95 * Math.cos(a), 2.88, 1.95 * Math.sin(a), .33, .31, .33, C.gold, 9);
    }
  }
  const lip = point(5.73, 1.12, 0);
  const stream = [point(.45, 2.94, 0), point(2.7, 2.89, 0), point(4.55, 2.55, 0), point(5.5, 2.05, 0), lip];
  b.pipe(stream, .61, C.syrup, 22);
  b.ball(lip.x, lip.y - .32, lip.z, .69, 1.02, .69, C.syrup, 12);
  if (!q.low) b.pipe(stream.map(v => [v.x, v.y + .28, v.z + .46]), .117, C.blush, 20);
  mesh(frame, b.finish(), mat.gloss);

  const dropBuilder = builder(q);
  const profile = [[.015, -1.08], [.38, -.97], [.69, -.64], [.76, -.23], [.61, .24], [.34, .65], [.12, 1.05], [.012, 1.52]];
  dropBuilder.add(new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), q.seg), C.syrup);
  if (!q.low) dropBuilder.ball(-.23, -.15, .62, .17, .39, .13, C.blush, 9);
  const drops = instances(frame, dropBuilder.finish(), mat.gloss, 3, true);
  const splashBuilder = builder(q);
  splashBuilder.ring(0, 0, 0, 1, .12, C.blush, true, q.ring);
  if (!q.low) {
    for (let i = 0; i < 7; i++) {
      const a = TAU * i / 7;
      splashBuilder.ball(Math.cos(a), .16, Math.sin(a), .11, .21, .11, C.pink, 8);
    }
  }
  const ripple = mesh(frame, splashBuilder.finish(), mat.gloss);
  const o = new THREE.Object3D();
  return t => {
    const phase = t / 2.7;
    for (let i = 0; i < 3; i++) {
      const u = mod(phase + i / 3, 1);
      const fall = u * u;
      const size = Math.min(1, .38 + u * 5) * (1 - .56 * smooth((u - .91) / .09));
      o.position.set(lip.x + .4 * u, lip.y - .48 - (lip.y - .51) * fall, lip.z);
      o.scale.set(size, size * (1 + .36 * u), size);
      o.rotation.set(0, i * 1.8, 0);
      setInstance(drops, i, o);
    }
    drops.instanceMatrix.needsUpdate = true;
    const u = mod(phase * 3, 1), r = .35 + 1.85 * u;
    ripple.position.set(lip.x + .4, .11 - .19 * smooth((u - .68) / .32), lip.z);
    ripple.scale.set(r, .85 * (1 - u) + .08, r);
  };
}

// Vzorky se používají pouze při stavbě, včetně kontroly ostatních pásů.
function roadSamples(track) {
  const result = [];
  for (const road of [track.main, ...(track.branches || [])]) {
    const n = Math.ceil(road.len / 2);
    for (let i = 0; i <= n; i++) {
      const s = Math.min(road.len - .001, road.len * i / n);
      const p = road.at(s, 0, {});
      result.push({ x: p.x, z: p.z, y: p.y, s, road, hw: road.hw[road.index(s)] });
    }
  }
  return result;
}

function nearestS(samples, road, x, z) {
  let best = Infinity, found = 0;
  for (const p of samples) {
    if (p.road !== road) continue;
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < best) { best = d; found = p.s; }
  }
  return found;
}

function embroidery(parent, track, q, mat, samples) {
  const road = track.main;
  const kisses = [], berries = [], bases = [];
  // Konce a vykrojení hledáme podle půdorysu, ne podle čísel vzorků.
  const wings = [
    { a: [-144, -144], b: [-210, -42], tip: [-245.4, -102], west: true, flip: true },
    { a: [-210, 42], b: [-144, 144], tip: [-245.4, 102], west: true, flip: false },
    { a: [144, -144], b: [210, -42], tip: [245.4, -102], west: false, flip: true },
    { a: [210, 42], b: [144, 144], tip: [245.4, 102], west: false, flip: false }
  ];
  const valid = (x, z, radius) => {
    const pad = radius + 2.85;
    for (const p of samples) {
      const limit = p.hw + pad;
      if (Math.abs(x - p.x) > limit || Math.abs(z - p.z) > limit) continue;
      if ((x - p.x) ** 2 + (z - p.z) ** 2 < limit * limit) return false;
    }
    return true;
  };

  for (let w = 0; w < wings.length; w++) {
    const wing = wings[w];
    const start = nearestS(samples, road, ...wing.a);
    const end = nearestS(samples, road, ...wing.b);
    const tip = nearestS(samples, road, ...wing.tip);
    const mid = road.at(tip, 0, {}), test = road.at(tip, 1, {});
    const side = (test.x - mid.x) * (wing.west ? -1 : 1) >= 0 ? 1 : -1;
    const length = mod(end - start, road.len);
    if (length < 20 || length > road.len * .3) continue;
    const n = Math.max(3, Math.round(length / (q.low ? 9.2 : 7.25)));
    for (let i = 0; i <= n * 2; i++) {
      const berry = !!(i & 1);
      const u = i / (2 * n), s = mod(start + u * length, road.len);
      const hw = road.hw[road.index(s)];
      const nearCut = wing.flip ? u > .79 : u < .21;
      const k = Math.floor(i / 2);
      const pink = ((k + (w % 2) + (nearCut ? 1 : 0)) & 1) === 0;
      const radius = berry ? .92 : nearCut ? 2.28 : 2.03;
      const d = side * (hw + (berry ? 5.5 : 6.05));
      const p = road.at(s, d, {});
      const margin = berry ? 1.05 : radius * 1.18;
      if (!valid(p.x, p.z, margin)) continue;
      const ground = track.terrainH(p.x, p.z);
      const edge = road.at(s, side * hw, {});
      // Na vyvýšeném dortu podpírá výšivku malý vanilkový sloupek.
      const base = Math.max(ground - .13, edge.y - .75);
      if (base - ground > .22) {
        bases.push({ x: p.x, z: p.z, y: (base + ground) / 2 - .12, h: base - ground + .4, r: berry ? .54 : radius * .74 });
      }
      if (berry) {
        berries.push({ x: p.x, y: base + .68, z: p.z, r: radius, yaw: p.yaw + i * .87 });
      } else {
        kisses.push({ x: p.x, y: base, z: p.z, r: radius, yaw: p.yaw + (pink ? .28 : -.28), color: pink ? C.pink : C.cream, h: nearCut ? 1.15 : 1 });
      }
    }
  }

  const o = new THREE.Object3D();
  if (kisses.length) {
    const m = instances(parent, kissGeometry(q), mat.lambert, kisses.length);
    kisses.forEach((p, i) => {
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(0, p.yaw, 0);
      o.scale.set(p.r, p.r * 1.23 * p.h, p.r);
      setInstance(m, i, o, p.color);
    });
    sealInstances(m);
  }
  if (berries.length) {
    const b = builder(q);
    b.ball(0, 0, 0, 1, 1.05, 1, C.blueberry, q.low ? 9 : 14);
    b.ball(0, .91, 0, .39, .17, .39, C.ink, 8);
    if (!q.low) {
      b.ring(0, .99, 0, .3, .09, C.berry, true, 12);
      b.ball(-.35, .62, .56, .25, .19, .26, C.lilac, 8);
      for (let i = 0; i < 5; i++) {
        const a = TAU * i / 5;
        b.ball(.35 * Math.cos(a), .97, .35 * Math.sin(a), .12, .18, .12, C.berry, 7);
      }
    }
    const m = instances(parent, b.finish(), mat.gloss, berries.length);
    berries.forEach((p, i) => {
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(0, p.yaw, 0);
      o.scale.setScalar(p.r);
      setInstance(m, i, o);
    });
    sealInstances(m);
  }
  if (bases.length) {
    const g = paint(new THREE.CylinderGeometry(.89, 1, 1, q.low ? 8 : 12), C.cream);
    const m = instances(parent, g, mat.lambert, bases.length);
    bases.forEach((p, i) => {
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(0, 0, 0);
      o.scale.set(p.r, p.h, p.r);
      setInstance(m, i, o);
    });
    sealInstances(m);
  }
}

export function buildMotylDecor(root, track, quality) {
  if (track.id !== 'malinovy-motyl') return () => {};
  const low = quality === 'low', high = quality === 'high';
  const q = {
    low, high,
    seg: low ? 10 : high ? 22 : 16,
    rad: low ? 5 : high ? 10 : 7,
    ring: low ? 24 : high ? 56 : 40
  };
  const mat = {
    lambert: new THREE.MeshLambertMaterial({ vertexColors: true }),
    gloss: new THREE.MeshPhongMaterial({
      vertexColors: true, shininess: 47, specular: 0x604148
    }),
    glass: new THREE.MeshPhongMaterial({
      vertexColors: true, transparent: true, opacity: .58,
      depthWrite: false, side: THREE.DoubleSide,
      shininess: 75, specular: 0xffd4d1
    })
  };
  // Plochá průsvitná blána nepotřebuje dvojí vykreslení.
  mat.glass.forceSinglePass = true;
  const decor = group(root);
  decor.name = 'Malinový motýl – cukrářské dominanty';
  const samples = roadSamples(track);
  chrysalis(decor, q, mat);
  const eyes = lakeEyes(decor, track, q, mat, samples);
  const gate = launchGate(decor, track, q, mat);
  const nectar = nectarFlower(decor, track, q, mat, samples);
  embroidery(decor, track, q, mat, samples);

  let previousS = NaN, lastTime = 0;
  // Volitelné s je poloha auta na hlavním pásu, nikoli časovač průjezdu.
  function animate(t, mainS) {
    if (!Number.isFinite(t)) return;
    lastTime = t;
    if (Number.isFinite(mainS)) {
      const s = mod(mainS, track.main.len);
      if (Number.isFinite(previousS)) {
        const delta = mod(s - previousS, track.main.len);
        const ahead = mod(895 - previousS, track.main.len);
        if (delta > 0 && delta < 80 && ahead > 0 && ahead <= delta) gate.fire(t);
      } else if (s >= 895 && s <= 905) {
        gate.fire(t);
      }
      previousS = s;
    } else {
      previousS = NaN;
    }
    eyes(t);
    gate.update(t);
    nectar(t);
  }
  // Alternativně může průjezd oznámit přímo událost fyziky rampy.
  animate.rozlet = (t = lastTime) => gate.fire(t);
  animate(0);
  return animate;
}
