// Společná dílna Pendrekové propasti: materiály, vzduch (mlha houstnoucí do hloubky), lucerny se zapečeným světlem,
// lana, trubky po křivce a skládání geometrie po částech (kvůli ořezu mimo záběr).
import * as T from 'three';
import { mulberry32 } from '../../core/util.js';
import { surfaceMap } from '../workshop-surfaces.js';

// Paleta: lékořice nese konstrukce, silnice je krémová, skála tmavá, světlo jantarové, hloubka modrá, voda tyrkysová.
export const PAL = {
  black: 0x130d13, black2: 0x211820, red: 0xe0142e, rock: 0x6a4460, rock2: 0x4a3152, rockWarm: 0x7d4a4e, cream: 0xf4e3bd, cream2: 0xe8d2a2,
  pink: 0xff78b0, yellow: 0xffcf3f, white: 0xfff4e4, orange: 0xff9540, blue: 0x7fc8f5, mint: 0x8fe6c9, violet: 0xb78cf0,
  amber: 0xffa62e, water: 0x35d8f2, foam: 0xff9fc8, salt: 0xf2fbff,
};
export const FONDANT = [PAL.pink, PAL.yellow, PAL.white, PAL.orange, PAL.blue];

// ---------- vzduch ----------
// Mlha roste se vzdáleností pomalu (protější stěna ve 340 m zůstává vidět) a houstne směrem do hloubky, kde přechází
// ze sytě modré do světlejšího oparu nad dnem. Stejná funkce je ve všech materiálech propasti i v zářích.
const AIR = `
vec3 airColor(float y){ return mix(vec3(.022,.034,.105), mix(vec3(.045,.125,.33), vec3(.17,.46,.82), smoothstep(-55.,-200.,y)), smoothstep(125.,-35.,y)); }
float airAmount(vec3 p, vec3 eye){
  float d=distance(p,eye), y=.5*(p.y+min(eye.y,p.y+60.));
  float dens=.00118+.0044*smoothstep(35.,-185.,y);
  return clamp(1.-exp(-pow(d*dens,1.18)),0.,.97);
}
`;
const VERT_PARS = 'attribute vec3 glow; varying vec3 vGlow; varying vec3 vAirP;\n';
const VERT = `#include <project_vertex>
  vec4 airP=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    airP=instanceMatrix*airP;
  #endif
  vAirP=(modelMatrix*airP).xyz; vGlow=glow;`;
export const clock = { value: 0 };   // společný čas animací (s)

// Doplní materiálu vzduch, zapečené světlo luceren (atribut glow) a volitelný vlastní kód. extra = { vertPars, vert, pars, color, frag }
export function abyssal(m, extra = {}) {
  m.fog = false;
  const key = 'propast-3|' + (extra.key || '') ;
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = clock; Object.assign(s.uniforms, extra.uniforms || {});
    s.vertexShader = VERT_PARS + 'uniform float uTime;\n' + (extra.vertPars || '') + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (extra.vert || '')).replace('#include <project_vertex>', VERT);
    s.fragmentShader = 'varying vec3 vGlow; varying vec3 vAirP; uniform float uTime;\n' + (extra.pars || '') + AIR + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (extra.color || ''))
      .replace('#include <opaque_fragment>', `outgoingLight+=diffuseColor.rgb*vGlow;\n${extra.frag || ''}
        #include <opaque_fragment>`)
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb=mix(gl_FragColor.rgb,airColor(vAirP.y),airAmount(vAirP,cameraPosition));');
  };
  return m;
}

// ---------- odrazové prostředí: malá krychlová mapa s vodopády, lucernami a oparem (lesklá lékořice) ----------
let ENV = null;
function environment() {
  if (ENV) return ENV;
  const n = 64, faces = [], rnd = mulberry32(31), lamps = Array.from({ length: 26 }, () => [rnd() * 6.283, rnd() * 1.1 - 0.75, 0.03 + rnd() * 0.05]), falls = [0.5, 1.6, 2.9, 4.1, 5.3];
  const AX = [[0, 0, -1, 0, -1, 0, 1, 0, 0], [0, 0, 1, 0, -1, 0, -1, 0, 0], [1, 0, 0, 0, 0, 1, 0, 1, 0], [1, 0, 0, 0, 0, -1, 0, -1, 0], [1, 0, 0, 0, -1, 0, 0, 0, 1], [-1, 0, 0, 0, -1, 0, 0, 0, -1]];
  for (const a of AX) {
    const d = new Uint8Array(n * n * 4);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = 2 * (i + 0.5) / n - 1, v = 2 * (j + 0.5) / n - 1; let x = a[6] + u * a[0] + v * a[3], y = a[7] + u * a[1] + v * a[4], z = a[8] + u * a[2] + v * a[5]; const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
      const h = Math.atan2(z, x), t = Math.max(0, -y), c = [0.03 + 0.04 * t, 0.04 + 0.09 * t, 0.07 + 0.17 * t];
      for (const f of falls) { const q = Math.abs(Math.atan2(Math.sin(h - f), Math.cos(h - f))), k = Math.exp(-((q / 0.06) ** 2)) * (1 - Math.abs(y) ** 3); c[0] += 0.12 * k; c[1] += 0.75 * k; c[2] += 0.95 * k; }
      for (const [lh, ly, r] of lamps) { const q = Math.hypot(Math.atan2(Math.sin(h - lh), Math.cos(h - lh)) * Math.sqrt(1 - y * y), y - ly), k = Math.exp(-((q / r) ** 2)); c[0] += 1.0 * k; c[1] += 0.6 * k; c[2] += 0.2 * k; }
      const top = Math.max(0, y - 0.55) * 1.3; c[0] += top * 0.55; c[1] += top * 0.62; c[2] += top * 0.85;
      for (let k = 0; k < 3; k++) d[(j * n + i) * 4 + k] = Math.min(255, c[k] * 255); d[(j * n + i) * 4 + 3] = 255;
    }
    const t = new T.DataTexture(d, n, n); t.needsUpdate = true; faces.push(t);
  }
  ENV = new T.CubeTexture(faces); ENV.magFilter = ENV.minFilter = T.LinearFilter; ENV.generateMipmaps = false; ENV.needsUpdate = true;
  return ENV;
}

const C = new T.Color(), V = new T.Vector3(), N = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), E = new T.Euler();

export function makeKit(track, quality, tex = {}) {
  const low = quality === 'low', hi = quality === 'high', root = new T.Group(), rand = mulberry32(4177), lamps = [], glows = [], flows = [], culls = [], chunks = new Map(), insts = new Map();
  const phong = (o) => new T.MeshPhongMaterial({ vertexColors: true, ...o });
  // textury podle výtvarných předloh; bez nich (testy) nastoupí procedurální vzory
  const rockMap = tex['p-skala'] || surfaceMap('cavern'), strand = tex['p-pendrek'] || surfaceMap('licorice'), sugar = tex['p-cukr'] || surfaceMap('sugar'), icing = tex['p-fondan'] || surfaceMap('glaze'), planks = tex['p-prkna'] || surfaceMap('glaze');
  const gloss = (o = {}, extra) => abyssal(phong({ map: strand, bumpMap: low ? null : strand, bumpScale: 0.5, shininess: 110, specular: 0x35303c, envMap: low ? null : environment(), combine: T.AddOperation, reflectivity: 0.045, ...o }), { ...extra, key: 'gloss' + (extra?.key || ''), // společný styl (look.js) přidává všem materiálům světlý okraj, ze kterého černá zešedne: z větší části se odečte;
    // odlesk shora (lucerny a opar) kreslí čáru po hřbetu pramene
    frag: 'outgoingLight-=max(vec3(0.),reflectedLight.indirectDiffuse-diffuseColor.rgb*.8)*.96; vec3 upV=(viewMatrix*vec4(0.,1.,0.,0.)).xyz+normalize(vViewPosition); float wetG=pow(max(dot(normal,normalize(upV)),0.),46.)*smoothstep(.7,1.35,length(upV)); outgoingLight+=wetG*(vec3(.20,.21,.25)+vGlow*.55);\n      float darkG=1.-smoothstep(.02,.11,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))); outgoingLight=mix(outgoingLight,dot(outgoingLight,vec3(.38,.42,.20))*(vec3(1.02,.97,1.)+min(vGlow*vec3(.5,.25,.05),vec3(.6,.3,.06))),darkG*.72);' + (extra?.frag || '') });
  const mats = {
    gloss: gloss(),                                                                       // lesklá lékořice (barva ve vrcholech)
    candy: abyssal(phong({ map: sugar, bumpMap: low ? null : sugar, bumpScale: 0.5, shininess: 26, specular: 0x4a4048 }), { key: 'candy' }),   // fondán, cukr, žvýkačka
    rock: abyssal(phong({ map: rockMap, bumpMap: low ? null : rockMap, bumpScale: 3, shininess: 12, specular: 0x2a2030, side: T.DoubleSide }), { key: 'rock', frag: 'outgoingLight=min(outgoingLight,diffuseColor.rgb*(1.04+vGlow)+vec3(.004,.004,.010));' }),
    // silnice: hladký krémový fondán se saténovým odleskem luceren
    road: abyssal(phong({ map: icing, bumpMap: low ? null : icing, bumpScale: 0.3, shininess: 34, specular: 0x5a4a38 }), { key: 'road', frag: 'float grz=1.-abs(dot(normal,normalize(vViewPosition))), satin=grz*grz*grz; outgoingLight+=(vGlow*.34+vec3(.05,.06,.09))*satin+min(vGlow,vec3(.9))*vec3(.42,.36,.27)*pow(grz,7.);' }),
    planks: abyssal(phong({ map: planks, bumpMap: low ? null : planks, bumpScale: 1.2, shininess: 60, specular: 0x6a4a5c }), { key: 'planks', frag: 'float satin=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.); outgoingLight+=(vGlow*.4+vec3(.06,.05,.09))*satin;' }),
    glow: abyssal(new T.MeshBasicMaterial({ vertexColors: true, map: surfaceMap('sugar') }), { key: 'glow' }),   // svítící plochy (lucerny, okna)
    crystal: abyssal(phong({ map: surfaceMap('gem'), shininess: 95, specular: 0xd8f4ff, envMap: low ? null : environment(), combine: T.AddOperation, reflectivity: 0.22 }), { key: 'crystal', frag: 'float rimK=1.-abs(dot(normal,normalize(vViewPosition))); outgoingLight+=diffuseColor.rgb*(.16+.7*rimK*rimK);' }),
  };
  for (const [k, m] of Object.entries(mats)) m.name = 'propast/' + k;

  // geometrie a materiál z modelu GLB (null, když model chybí): materiál se zaregistruje pod jménem modelu
  function model(name, models, o = {}) {
    const src = models[name]; if (!src) return null; let mesh = null; src.updateMatrixWorld(true); src.traverse((q) => { if (q.isMesh && !mesh) mesh = q; }); if (!mesh) return null;
    const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld); if (geo.attributes.color) geo.deleteAttribute('color');
    mats[name] = abyssal(phong({ map: mesh.material.map, shininess: 14, specular: 0x2a2030, ...o }), { key: 'model', frag: 'outgoingLight=min(outgoingLight,diffuseColor.rgb*(1.1+vGlow)+vec3(.004,.004,.010));' }); mats[name].name = 'propast/' + name; return geo;
  }

  // ---------- skládání geometrie ----------
  // put(materiál, geometrie, { color, key, uv, name }): color = číslo nebo funkce (x, y, z, i) → číslo; bez color se berou barvy
  // geometrie. key = část světa (jedna síť na část a materiál); bez key podle polohy ve čtvercích 120 m. uv = metry na opakování vzoru.
  function put(mat, geo, o = {}) {
    if (geo.index) geo = geo.toNonIndexed();
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const p = geo.attributes.position, n = p.count;
    if (!n) return;
    if (o.color !== undefined || !geo.attributes.color) {
      const col = new Float32Array(n * 3), f = typeof o.color === 'function' ? o.color : null; C.set(f ? 0 : o.color ?? 0xffffff);
      for (let i = 0; i < n; i++) { if (f) C.set(f(p.getX(i), p.getY(i), p.getZ(i), i)); C.toArray(col, 3 * i); }
      geo.setAttribute('color', new T.BufferAttribute(col, 3));
    }
    if (!geo.attributes.uv || o.uv) boxProject(geo, o.uv || 4);
    let key = o.key; if (key === undefined) { geo.computeBoundingSphere(); const c = geo.boundingSphere.center; key = Math.floor(c.x / 120) + ':' + Math.floor(c.z / 120) + ':' + (c.y < -40 ? 'd' : ''); }
    const id = mat + '|' + key; let ch = chunks.get(id); if (!ch) chunks.set(id, ch = { mat, name: o.name || mat, list: [], n: 0 }); ch.list.push(geo); ch.n += n;
  }
  function boxProject(geo, size) {
    const { position: p, normal: n } = geo.attributes, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i += 3) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i));
      for (let j = i; j < i + 3; j++) { uv[j * 2] = (x > z && x > y ? p.getZ(j) : p.getX(j)) / size; uv[j * 2 + 1] = (y >= x && y >= z ? p.getZ(j) : p.getY(j)) / size; } }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); return geo;
  }
  // síť čtyřúhelníků z bodové funkce f(u, v) → [x, y, z]; nu × nv dílků, hladké normály; skip(i, j) = díl vynechat; flip = obrátit líc
  function sheet(nu, nv, f, { skip, flip = false, uv } = {}) {
    const pos = new Float32Array((nu + 1) * (nv + 1) * 3), tx = new Float32Array((nu + 1) * (nv + 1) * 2), idx = [];
    for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) { const q = f(i / nu, j / nv, i, j); pos.set([q[0], q[1], q[2]], k * 3); const w = uv ? uv(i / nu, j / nv, q) : [i / nu, j / nv]; tx.set(w, k * 2); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (skip && skip(i, j)) continue; const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(tx, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // rámce podél lomené čáry (rovnoběžný přenos): [{ p, t, n, b, s }]
  function frames(pts) {
    const P = pts.map((q) => new T.Vector3(...q)), out = []; let s = 0, n = null;
    for (let i = 0; i < P.length; i++) {
      const t = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize();
      if (!n) { n = new T.Vector3().crossVectors(Math.abs(t.y) > 0.9 ? new T.Vector3(1, 0, 0) : UP, t).normalize(); } else n = n.clone().addScaledVector(t, -n.dot(t)).normalize();
      if (i) s += P[i].distanceTo(P[i - 1]); out.push({ p: P[i], t, n, b: new T.Vector3().crossVectors(t, n), s });
    }
    return out;
  }
  // trubka po lomené čáře: radius = číslo nebo (s, podíl) → číslo; color = (s, úhel, podíl) → barva nebo číslo
  function tube(pts, radius, { sides = low ? 6 : 10, color = PAL.black, cap = true, uvLen = 3 } = {}) {
    const F = frames(pts), len = F[F.length - 1].s || 1, rr = typeof radius === 'function' ? radius : () => radius, cf = typeof color === 'function' ? color : () => color;
    const pos = [], uv = [], col = [], idx = [];
    F.forEach((f, i) => { for (let k = 0; k <= sides; k++) { const a = k / sides * Math.PI * 2, r = rr(f.s, f.s / len), c = Math.cos(a) * r, d = Math.sin(a) * r;
      pos.push(f.p.x + f.n.x * c + f.b.x * d, f.p.y + f.n.y * c + f.b.y * d, f.p.z + f.n.z * c + f.b.z * d); uv.push(k / sides, f.s / uvLen); C.set(cf(f.s, a, f.s / len)); col.push(C.r, C.g, C.b);
      if (i && k) { const q = i * (sides + 1) + k; idx.push(q - sides - 2, q - sides - 1, q - 1, q - sides - 1, q, q - 1); } } });
    if (cap) for (const e of [0, F.length - 1]) { const o = pos.length / 3, f = F[e], base = e * (sides + 1); pos.push(f.p.x, f.p.y, f.p.z); uv.push(0.5, f.s / uvLen); col.push(...col.slice(base * 3, base * 3 + 3)); for (let k = 0; k < sides; k++) e ? idx.push(o, base + k + 1, base + k) : idx.push(o, base + k, base + k + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // splétané lano: strands pramenů kolem osy pts, pitch = metry na otáčku; colors = barvy pramenů
  function rope(pts, R, { strands = 3, pitch = R * 7, colors = [PAL.black], sides = low ? 5 : 7, step = R * 1.1 } = {}) {
    const F = frames(resample(pts, step)), out = [];
    for (let k = 0; k < strands; k++) out.push(tube(F.map((f) => { const a = (f.s / pitch + k / strands) * Math.PI * 2, c = Math.cos(a) * R * 0.5, d = Math.sin(a) * R * 0.5; return [f.p.x + f.n.x * c + f.b.x * d, f.p.y + f.n.y * c + f.b.y * d, f.p.z + f.n.z * c + f.b.z * d]; }), R * 0.56, { sides, color: colors[k % colors.length], cap: true }));
    return out;
  }
  function resample(pts, step) {
    const out = [pts[0]]; let rest = step;
    for (let i = 1; i < pts.length; i++) { let a = pts[i - 1]; const b = pts[i]; let d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); while (d >= rest) { const t = rest / d; a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; out.push(a); d -= rest; rest = step; } rest -= d; }
    const l = out[out.length - 1], e = pts[pts.length - 1]; if (Math.hypot(l[0] - e[0], l[1] - e[1], l[2] - e[2]) > step * 0.3) out.push(e); return out;
  }

  // ---------- opakované díly ----------
  // inst(jméno, geometrie, materiál): vrátí add({ p, yaw, pitch, roll, q, s, color, key }); s = měřítko nebo [x, y, z]; far = nekreslit dál než far m
  function inst(name, geo, mat, { far = 0, size = 150 } = {}) {
    if (geo.index) geo = geo.toNonIndexed(); if (!geo.attributes.uv) boxProject(geo, 2);
    if (!geo.attributes.color) geo.setAttribute('color', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3));
    const rec = { name, geo, mat, far, map: new Map() }; insts.set(name, rec);
    return (o) => {
      V.set(...o.p); if (o.q) Q.copy(o.q); else Q.setFromEuler(E.set(o.pitch || 0, o.yaw || 0, o.roll || 0, 'YXZ'));
      const s = Array.isArray(o.s) ? o.s : [o.s ?? 1, o.s ?? 1, o.s ?? 1], m = new T.Matrix4().compose(V, Q, new T.Vector3(...s)), key = o.key ?? Math.floor(V.x / size) + ':' + Math.floor(V.z / size) + ':' + Math.floor(V.y / size);
      let l = rec.map.get(key); if (!l) rec.map.set(key, l = []); l.push({ m, c: o.color ?? 0xffffff, p: [V.x, V.y, V.z] });
    };
  }

  // ---------- světlo ----------
  // lamp: zdroj, který se zapeče do okolních ploch (r = dosah v m, power = síla) a má kolem sebe záři (halo = poloměr, 0 = bez)
  function lamp(p, { color = PAL.amber, r = 15, power = 1, halo = 2.6 } = {}) { C.set(color); lamps.push({ p, c: [C.r * power, C.g * power, C.b * power], r }); if (halo) glows.push({ p, c: color, r: halo, k: 0.75 }); }
  const halo = (p, r, color, k = 0.5) => glows.push({ p, c: color, r, k });   // záře bez světla
  // lucerna z medových bonbonů: sloupek není součástí; s = měřítko (výška těla 1,5 m), light = false bez zapečeného světla
  const body = new T.LatheGeometry([[0, -0.62], [0.38, -0.6], [0.5, -0.52], [0.54, -0.41], [0.5, -0.3], [0.42, -0.21], [0.51, -0.12], [0.56, 0], [0.51, 0.12], [0.42, 0.21], [0.5, 0.3], [0.54, 0.41], [0.5, 0.52], [0.38, 0.6], [0, 0.62]].map((q) => new T.Vector2(...q)), low ? 7 : 12);
  const caps = mergeGeo([new T.SphereGeometry(0.62, low ? 7 : 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1).translate(0, 0.6, 0), new T.SphereGeometry(0.15, 8, 6).translate(0, 0.98, 0), new T.CylinderGeometry(0.5, 0.42, 0.16, low ? 7 : 12).translate(0, -0.68, 0)]);
  const lanternBody = inst('Lucerny', body, 'glow', { far: 420 }), lanternCap = inst('Lucerny – víčka', caps, 'gloss', { far: 170 });
  function lantern(p, s = 1, { color = 0xffb640, light = true, r = 15 * Math.sqrt(s), power = 0.95, yaw = 0 } = {}) { lanternBody({ p, s, yaw, color }); lanternCap({ p, s, yaw, color: PAL.black2 }); if (light) lamp(p, { color, r, power, halo: 2.5 * s }); else halo(p, 2.5 * s, color, 0.6); }

  function mergeGeo(list) { const L = list.map((g) => g.index ? g.toNonIndexed() : g), out = new T.BufferGeometry(); for (const [k, w] of [['position', 3], ['normal', 3], ['uv', 2]]) { if (!L.every((g) => g.attributes[k])) continue; const a = new Float32Array(L.reduce((v, g) => v + g.attributes[k].array.length, 0)); let o = 0; for (const g of L) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(a, w)); } return out; }

  // zapečení luceren do vrcholů: součet přes blízké lucerny, útlum do nuly na dosahu
  function bake(geo) {
    const p = geo.attributes.position, n = geo.attributes.normal, out = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), c = light(x, y, z, n.getX(i), n.getY(i), n.getZ(i)); out[i * 3] = c[0]; out[i * 3 + 1] = c[1]; out[i * 3 + 2] = c[2]; }
    geo.setAttribute('glow', new T.BufferAttribute(out, 3));
  }
  let grid = null; const CELL = 14, OUT = [0, 0, 0]; let lastK = NaN, lastG; const cellAt = (x, y, z) => { const k = ((Math.floor(x / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512) * 64 + Math.floor(y / CELL) + 32; if (k !== lastK) { lastK = k; lastG = grid.get(k); } return lastG; };
  function light(x, y, z, nx, ny, nz) {
    if (!grid) { grid = new Map(); for (const l of lamps) { const lo = l.p.map((v) => Math.floor((v - l.r) / CELL)), hi = l.p.map((v) => Math.floor((v + l.r) / CELL)); for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[2]; j <= hi[2]; j++) for (let m = lo[1]; m <= hi[1]; m++) { const k = ((i + 512) * 1024 + j + 512) * 64 + m + 32; let g = grid.get(k); if (!g) grid.set(k, g = []); g.push(l); } } }
    OUT[0] = OUT[1] = OUT[2] = 0; const g = cellAt(x, y, z); if (!g) return OUT;
    for (const l of g) { const dx = l.p[0] - x, dy = l.p[1] - y, dz = l.p[2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > l.r * l.r) continue; const d = Math.sqrt(d2) + 1e-4, a = 1 - d / l.r, f = nx === undefined ? 0.7 : Math.max(0, (dx * nx + dy * ny + dz * nz) / d) * 0.8 + 0.2, k = a * a * f * 2.1; OUT[0] += l.c[0] * k; OUT[1] += l.c[1] * k; OUT[2] += l.c[2] * k; }
    return OUT;
  }

  // ---------- dokončení ----------
  function finish() {
    for (const [, ch] of chunks) {
      const g = new T.BufferGeometry(); for (const [k, w] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const a = new Float32Array(ch.n * w); let o = 0; for (const q of ch.list) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new T.BufferAttribute(a, w)); }
      bake(g); const m = new T.Mesh(g, mats[ch.mat]); m.name = ch.name; m.receiveShadow = hi && ch.mat !== 'glow'; m.matrixAutoUpdate = false; root.add(m);
    }
    for (const [, rec] of insts) for (const [, list] of rec.map) {
      const g = new T.BufferGeometry(); for (const k in rec.geo.attributes) g.setAttribute(k, rec.geo.attributes[k]);
      const m = new T.InstancedMesh(g, mats[rec.mat], list.length), gl = new Float32Array(list.length * 3); m.name = rec.name;
      list.forEach((o, i) => { m.setMatrixAt(i, o.m); m.setColorAt(i, C.set(o.c)); if (rec.mat !== 'glow') gl.set(light(...o.p), i * 3); });
      g.setAttribute('glow', new T.InstancedBufferAttribute(gl, 3)); m.computeBoundingSphere(); m.matrixAutoUpdate = false; root.add(m);
      if (rec.far) { const c = m.boundingSphere.center, r = m.boundingSphere.radius; culls.push((eye) => { m.visible = eye.distanceTo(c) - r < rec.far; }); }
    }
    if (glows.length) root.add(haloMesh(glows));
    root.userData.flow = (t) => { clock.value = t; for (const f of flows) f(t); };
    root.userData.cullCave = (cam) => { for (const f of culls) f(cam.position, cam); };
    return root;
  }
  // záře: jedna síť natočených čtverců, aditivní míchání, slábne ve vzduchu
  function haloMesh(list) {
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const a = new Float32Array(list.length * 4), c = new Float32Array(list.length * 3); list.forEach((o, i) => { a.set([...o.p, o.r], i * 4); C.set(o.c).multiplyScalar(o.k); C.toArray(c, i * 3); });
    g.setAttribute('at', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('tint', new T.InstancedBufferAttribute(c, 3)); g.instanceCount = list.length;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: clock },
      vertexShader: `attribute vec4 at; attribute vec3 tint; varying vec2 vUv; varying vec3 vC; varying vec3 vP; uniform float uTime;
        void main(){ vUv=uv*2.-1.; vP=at.xyz; float f=.93+.07*sin(uTime*(2.1+fract(at.x*.37)*2.)+at.z); vC=tint*f; vec4 mv=viewMatrix*vec4(at.xyz,1.); mv.xy+=position.xy*at.w; mv.z+=min(.8,at.w*.3); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec2 vUv; varying vec3 vC; varying vec3 vP; ${AIR}
        void main(){ float d=length(vUv); if(d>1.) discard; float k=pow(1.-d,2.4)*.62+.28*exp(-d*d*22.); gl_FragColor=vec4(vC*k*(1.-.8*airAmount(vP,cameraPosition)),1.); }` });
    m.name = 'propast/záře'; const mesh = new T.Mesh(g, m); mesh.name = 'Záře luceren'; mesh.frustumCulled = false; mesh.renderOrder = 5; return mesh;
  }
  return { T, root, track, quality, low, hi, tex, rand, mats, PAL, FONDANT, AIR, clock, put, sheet, frames, tube, rope, resample, inst, lamp, halo, lantern, mergeGeo, boxProject, model, abyssal, gloss, flows, culls, environment, add: (o) => { root.add(o); return o; }, finish };
}
