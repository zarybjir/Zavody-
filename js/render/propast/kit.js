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
vec3 airColor(float y){ return mix(vec3(.078,.16,.36), mix(vec3(.12,.33,.68), vec3(.34,.68,.96), 1.-smoothstep(-200.,-55.,y)), 1.-smoothstep(-35.,125.,y)); }
float airAmount(vec3 p, vec3 eye){
  float d=distance(p,eye), y=.5*(p.y+min(eye.y,p.y+60.));
  float dens=.00165+.0044*(1.-smoothstep(-185.,35.,y));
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
  m.userData.propast = { local: !!extra.vert };   // local = shader čte místní souřadnice nebo matici kusu: kusy se nesmějí zapéct do pevné sítě
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = clock; Object.assign(s.uniforms, extra.uniforms || {});
    s.vertexShader = '#undef USE_BATCHING\n' + VERT_PARS + 'uniform float uTime;\n' + (extra.vertPars || '') + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (extra.vert || '')).replace('#include <project_vertex>', VERT);
    s.fragmentShader = 'varying vec3 vGlow; varying vec3 vAirP; uniform float uTime;\n' + (extra.pars || '') + AIR + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (extra.color || ''))
      .replace('#include <opaque_fragment>', `outgoingLight+=diffuseColor.rgb*vGlow;\n${extra.frag || ''}
        #include <opaque_fragment>`)
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb=mix(gl_FragColor.rgb,airColor(vAirP.y),airAmount(vAirP,cameraPosition));');
  };
  return m;
}

// Odlesky luceren na mokré vozovce. Svět je rozdělený na buňky o hraně LC m: tCell = řádek seznamu (0 = tudy silnice nevede),
// tLamp = v řádku nejvýš n nejbližších luceren (poloha, barva v jednom čísle); uLamp = počátek buněk a jejich počet v ose z.
// Odlesk je úzký napříč pohledu a dlouhý ve směru k oku.
const LC = 8, LR = 18, WET_LAMPS = (n) => `uniform highp sampler2D tLamp, tCell; uniform vec4 uLamp;
vec3 wetLamps(vec3 p, vec3 v, vec3 n){
  ivec3 g=ivec3(floor((p-uLamp.xyz)/${LC}.)); int nz=int(uLamp.w); ivec2 sz=textureSize(tCell,0), at=ivec2(g.x,g.y*nz+g.z); vec3 r=reflect(-v,n), sum=vec3(0.); if(g.x<0||g.y<0||g.z<0||g.z>=nz||at.x>=sz.x||at.y>=sz.y) return sum;
  int row=int(texelFetch(tCell,at,0).r)-1; if(row<0) return sum;
  float rl=max(length(r.xz),.02); vec2 rh=r.xz/rl;
  for(int i=0;i<${n};i++){ vec4 q=texelFetch(tLamp,ivec2(i,row),0); if(q.w<=0.) break; vec3 d=q.xyz-p; float l=length(d), a=dot(d.xz,rh), s=abs(d.x*rh.y-d.z*rh.x)/(.31+.048*l), e=(r.y/rl*max(a,0.)-d.y)/(.9+.55*abs(d.y)), f=max(0.,1.-l/${LR}.), R=mod(q.w,64.)*${LR}./63.;
    sum+=vec3(floor(q.w/262144.),mod(floor(q.w/4096.),64.),mod(floor(q.w/64.),64.))/32.*(exp(-s*s)+.33*exp(-s*s*.10))*(.2+.8*exp(-e*e))*smoothstep(-.5,1.,a)*smoothstep(-.5,.8,d.y)*(1.-smoothstep(7.,10.,d.y))*f*clamp((R-l)/3.,0.,1.); }
  return sum; }
`;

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

// ---------- kreslení ----------
// Moduly skládají díly po částech světa a přes jejich viditelnost zapínají úseky. Samotné části se nekreslí (vrstvy = 0): obsah
// všech částí jednoho materiálu leží v jedné síti a každý pohled z ní jedním voláním (multi draw) vybere jen shluky ve svém
// záběru. Opakované díly mají pro každý pohled vlastní seznam viditelných kusů, takže výřezy rozdělené obrazovky se neruší.
const ATTR = [['position', 'P', 3], ['normal', 'N', 3], ['uv', 'U', 2], ['color', 'C', 3], ['glow', 'L', 3]];
class Sestava extends T.Mesh {   // síť kreslená po rozsazích indexů; matice kusů z T.BatchedMesh nepotřebuje, shader má tuto část vypnutou (#undef USE_BATCHING)
  constructor(geo, mat, max) { super(geo, mat); this.isBatchedMesh = true; this.frustumCulled = false; this.matrixAutoUpdate = false; this._multiDrawStarts = new Int32Array(max); this._multiDrawCounts = new Int32Array(max); this._multiDrawCount = 0; this._multiDrawInstances = this._matricesTexture = this._indirectTexture = this._colorsTexture = this.colorTexture = null; }
}
// rozdělí trojúhelníky I[a..b) na shluky, které se vyplatí ořezávat zvlášť; pořadí v I se změní, out dostane dvojice začátek, počet
function clusters(I, a, b, P, out) {
  const n = (b - a) / 3; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const mid = (i, k) => P[I[i] * 3 + k] + P[I[i + 1] * 3 + k] + P[I[i + 2] * 3 + k];
  if (n > 160) for (let i = a; i < b; i += 3) { const x = mid(i, 0), y = mid(i, 1), z = mid(i, 2); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, d = Math.max(dx, dy, dz) / 3; if (n <= 160 || d < (n > 1200 ? 7 : 14)) { out.push(a, b - a); return; }
  const k = dx >= dy && dx >= dz ? 0 : dy >= dz ? 1 : 2, cut = k === 0 ? (x0 + x1) / 2 : k === 1 ? (y0 + y1) / 2 : (z0 + z1) / 2; let i = a, j = b - 3;
  while (i <= j) { if (mid(i, k) < cut) i += 3; else { for (let m = 0; m < 3; m++) { const t = I[i + m]; I[i + m] = I[j + m]; I[j + m] = t; } j -= 3; } }
  if (i === a || i === b) { out.push(a, b - a); return; } clusters(I, a, i, P, out); clusters(I, i, b, P, out);
}

export function makeKit(track, quality, tex = {}) {
  const low = quality === 'low', hi = quality === 'high', root = new T.Group(), rand = mulberry32(4177), lamps = [], glows = [], flows = [], culls = [], chunks = new Map(), insts = new Map();
  const phong = (o) => new T.MeshPhongMaterial({ vertexColors: true, ...o });
  // textury podle výtvarných předloh; bez nich (testy) nastoupí procedurální vzory
  const rockMap = tex['p-skala'] || surfaceMap('cavern'), strand = tex['p-pendrek'] || surfaceMap('licorice'), sugar = tex['p-cukr'] || surfaceMap('sugar'), icing = tex['p-fondan'] || surfaceMap('glaze'), planks = tex['p-prkna'] || surfaceMap('glaze');
  const gloss = (o = {}, extra) => abyssal(phong({ map: strand, bumpMap: low ? null : strand, bumpScale: 0.5, shininess: 110, specular: 0x35303c, envMap: low ? null : environment(), combine: T.AddOperation, reflectivity: 0.045, ...o }), { ...extra, key: 'gloss' + (extra?.key || ''), // společný styl (look.js) přidává všem materiálům světlý okraj, ze kterého černá zešedne: z větší části se odečte;
    // odlesk shora (lucerny a opar) kreslí čáru po hřbetu pramene
    frag: 'outgoingLight-=max(vec3(0.),reflectedLight.indirectDiffuse-diffuseColor.rgb*.8)*.96; vec3 upV=(viewMatrix*vec4(0.,1.,0.,0.)).xyz+normalize(vViewPosition); float wetG=pow(max(dot(normal,normalize(upV)),0.),46.)*smoothstep(.7,1.35,length(upV)); outgoingLight+=wetG*(vec3(.20,.21,.25)+vGlow*.55);\n      float darkG=1.-smoothstep(.02,.11,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))); outgoingLight=mix(outgoingLight,dot(outgoingLight,vec3(.38,.42,.20))*(vec3(1.02,.97,1.)+min(vGlow*vec3(.5,.25,.05),vec3(.6,.3,.06))),darkG*.72);' + (low ? 'outgoingLight+=vec3(.04,.18,.3)*darkG*wetG*max(0.,vGlow.b-vGlow.r);' : '\n      vec3 mirrorG=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix); float waterG=max(0.,vGlow.b-vGlow.r); outgoingLight+=vec3(.12,.65,1.)*min(1.,waterG)*darkG*(.06+.6*pow(max(0.,1.-abs(mirrorG.y)),6.));') + (extra?.frag || '') });
  const lampMap = { value: null }, lampIdx = { value: null }, lampAt = { value: new T.Vector4(0, 0, 0, 1) };   // lucerny pro odlesky na vozovce, naplní je finish()
  const mats = {
    gloss: gloss(),                                                                       // lesklá lékořice (barva ve vrcholech)
    candy: abyssal(phong({ map: sugar, bumpMap: low ? null : sugar, bumpScale: 0.5, shininess: 26, specular: 0x4a4048 }), { key: 'candy' }),   // fondán, cukr, žvýkačka
    rock: abyssal(phong({ map: rockMap, bumpMap: low ? null : rockMap, bumpScale: 3, shininess: 12, specular: 0x2a2030, side: T.DoubleSide }), { key: 'rock', frag: 'outgoingLight=min(outgoingLight,diffuseColor.rgb*(1.04+vGlow)+vec3(.004,.004,.010));' }),
    // silnice: hladký krémový fondán, mokrý lesk: každá blízká lucerna se v něm zrcadlí jako teplý pruh směrem ke kameře
    road: abyssal(phong({ map: icing, bumpMap: low ? null : icing, bumpScale: 0.3, shininess: 34, specular: 0x5a4a38 }), { key: 'road2' + (low ? 0 : 1), uniforms: { tLamp: lampMap, tCell: lampIdx, uLamp: lampAt }, pars: WET_LAMPS(low ? 5 : 12), frag: `float grz=1.-abs(dot(normal,normalize(vViewPosition))), satin=grz*grz*grz, fibR=dot(diffuseColor.rgb/max(vColor.rgb,vec3(.05)),vec3(.33)); vec3 wetR=wetLamps(vAirP,normalize(cameraPosition-vAirP),inverseTransformDirection(normal,viewMatrix));
      outgoingLight=outgoingLight*vec3(.63,.67,.72)+min(vGlow,vec3(1.4))*vec3(.11,.10,.08)+(vGlow*.30+vec3(.05,.06,.09))*satin+min(vGlow,vec3(.9))*vec3(.42,.36,.27)*pow(grz,7.)+(wetR+dot(wetR,vec3(.33))*vec3(1.2,1.02,.70))*(2.5+4.1*grz*grz)*smoothstep(.1,1.,fibR);` }),
    planks: abyssal(phong({ map: planks, bumpMap: low ? null : planks, bumpScale: 0.65, shininess: 60, specular: 0x6a4a5c }), { key: 'planks' + (low ? 0 : 1), uniforms: { tLamp: lampMap, tCell: lampIdx, uLamp: lampAt }, pars: WET_LAMPS(low ? 5 : 12), frag: 'float satin=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.); outgoingLight+=(vGlow*.4+vec3(.07,.10,.21))*satin+wetLamps(vAirP,normalize(cameraPosition-vAirP),inverseTransformDirection(normal,viewMatrix))*(1.6+3.*satin);' }),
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
    // sdílené vrcholy se zachovají (kopie, volající smí tvar dál měnit); rozdělit je nutné pro vzor promítaný po ploškách a barvu podle pořadí
    if (geo.index && geo.attributes.normal && geo.attributes.uv && !o.uv && !(typeof o.color === 'function' && o.color.length > 3)) { const c = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) if (geo.attributes[k]) c.setAttribute(k, new T.BufferAttribute(geo.attributes[k].array.slice(), geo.attributes[k].itemSize)); c.index = geo.index; geo = c; }
    else if (geo.index) geo = geo.toNonIndexed();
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
    const id = mat + '|' + key; let ch = chunks.get(id); if (!ch) chunks.set(id, ch = { mat, name: o.name || mat, list: [], n: 0, t: 0 }); ch.list.push(geo); ch.n += n; ch.t += geo.index ? geo.index.count : n;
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

  // zapečené světlo luceren v bodě: součet přes blízké lucerny, útlum do nuly na dosahu
  let grid = null; const CELL = 14, OUT = [0, 0, 0]; let lastK = NaN, lastG; const cellAt = (x, y, z) => { const k = ((Math.floor(x / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512) * 64 + Math.floor(y / CELL) + 32; if (k !== lastK) { lastK = k; lastG = grid.get(k); } return lastG; };
  function light(x, y, z, nx, ny, nz) {
    if (!grid) { grid = new Map(); for (const l of lamps) { const lo = l.p.map((v) => Math.floor((v - l.r) / CELL)), hi = l.p.map((v) => Math.floor((v + l.r) / CELL)); for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[2]; j <= hi[2]; j++) for (let m = lo[1]; m <= hi[1]; m++) { const k = ((i + 512) * 1024 + j + 512) * 64 + m + 32; let g = grid.get(k); if (!g) grid.set(k, g = []); g.push(l); } } }
    OUT[0] = OUT[1] = OUT[2] = 0; const g = cellAt(x, y, z); if (!g) return OUT;
    for (const l of g) { const dx = l.p[0] - x, dy = l.p[1] - y, dz = l.p[2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > l.r * l.r) continue; const d = Math.sqrt(d2) + 1e-4, a = 1 - d / l.r, f = nx === undefined ? 0.7 : Math.max(0, (dx * nx + dy * ny + dz * nz) / d) * 0.8 + 0.2, k = a * a * f * (2.1 + 1.15 * a); OUT[0] += l.c[0] * k; OUT[1] += l.c[1] * k; OUT[2] += l.c[2] * k; }
    return OUT;
  }

  // seznamy luceren pro odlesky: do buněk, kudy vede silnice, lucerny v dosahu od nejbližší; počítají se jen ty nad vozovkou a kolem ní
  function lampGrid() {
    const n = low ? 5 : 12, road = [], lo = [1e9, 1e9, 1e9], up = [-1e9, -1e9, -1e9], cells = new Map(), L = [];
    for (const r of track.ribs) for (let i = 0; i < r.n; i++) { const h = r.hw[i] || 6, l = Math.hypot(r.rx[i], r.rz[i]) || 1; for (const e of [-1, -0.5, 0, 0.5, 1]) { const q = [r.px[i] + r.rx[i] / l * h * e, r.py[i], r.pz[i] + r.rz[i] / l * h * e]; road.push(q); q.forEach((v, k) => { lo[k] = Math.min(lo[k], v - LC); up[k] = Math.max(up[k], v + LC); }); } }
    const dim = lo.map((v, k) => Math.ceil((up[k] - v) / LC)), at = (q, e = [0, 0, 0]) => q.map((v, k) => Math.floor((v - lo[k]) / LC + e[k])), id = (c) => (c[1] * dim[2] + c[2]) * dim[0] + c[0];
    for (const q of road) for (let e = 0; e < 27; e++) { const c = at(q, [(e % 3 - 1) / 2, (Math.floor(e / 3) % 3 - 1) / 2, (Math.floor(e / 9) - 1) / 2]); cells.set(id(c), c); }
    for (const l of lamps) if (l.r > 9 && road.some((q) => l.p[1] > q[1] + 0.3 && l.p[1] < q[1] + 9 && Math.hypot(q[0] - l.p[0], q[2] - l.p[2]) < 7) && !L.some((m) => Math.hypot(m.p[0] - l.p[0], m.p[1] - l.p[1], m.p[2] - l.p[2]) < 3)) L.push(l);
    if (!L.length) return; const list = new Float32Array(n * cells.size * 4), idx = new Float32Array(dim[0] * dim[1] * dim[2]); let row = 0;
    // kde je v buňce luceren moc, zkrátí se vzdáleným dosah (R) tak, aby na hranici buňky vyhasly plynule; bez toho je na vozovce vidět hrana
    const R = L.map(() => LR), near = [...cells.values()].map((c) => { const m = c.map((v, a) => lo[a] + (v + 0.5) * LC); const o = []; for (let i = 0; i < L.length; i++) { const p = L[i].p, x = Math.abs(p[0] - m[0]) - LC / 2, z = Math.abs(p[2] - m[2]) - LC / 2, y = p[1] - m[1]; if (x >= LR || z >= LR || y <= -LC / 2 - 0.5 || y >= LC / 2 + 10) continue; const d = Math.hypot(Math.max(0, x), Math.max(0, Math.abs(y) - LC / 2), Math.max(0, z)); if (d < LR) o.push({ i, d }); } return o.sort((a, b) => a.d - b.d); });
    for (const m of near) m.filter((o) => o.d < R[o.i]).slice(n).forEach((o) => { R[o.i] = o.d; });
    [...cells.keys()].forEach((k, c) => { near[c].filter((o) => o.d < R[o.i]).forEach(({ i }, a) => list.set([...L[i].p, L[i].c.reduce((q, v) => q * 64 + Math.min(63, Math.round(v * 32)), 0) * 64 + Math.floor(R[i] / LR * 63)], (row * n + a) * 4)); idx[k] = ++row; });
    const tx = (d, w, h, f) => { const t = new T.DataTexture(d, w, h, f, T.FloatType); t.needsUpdate = true; return t; }; lampMap.value = tx(list, n, row, T.RGBAFormat); lampIdx.value = tx(idx, dim[0], dim[1] * dim[2], T.RedFormat); lampAt.value.set(...lo, dim[2]); mats.road.userData.ownedTextures = [lampMap.value, lampIdx.value];
  }

  // vozovka má normály po ploškách a odlesk by se lámal na každém žebru; společným bodům se zprůměrují, hrany nad 18° zůstanou ostré
  function smoothRoad(list) {
    const at = new Map(), A = [];
    for (const q of list) { const P = q.attributes.position.array, N = q.attributes.normal.array; for (let k = 0; k < P.length; k += 3) if (N[k + 1] > 0.5) {
      const key = (Math.round(P[k] * 50) + 32768) * 4294967296 + (Math.round(P[k + 1] * 50) + 32768) * 65536 + Math.round(P[k + 2] * 50) + 32768, l = at.get(key) || []; if (!l.length) at.set(key, l); A.push(N, k, l);
      let i = 0; while (i < l.length && l[i] * N[k] + l[i + 1] * N[k + 1] + l[i + 2] * N[k + 2] < 0.99999) i += 3; if (i === l.length) l.push(N[k], N[k + 1], N[k + 2]); } }
    for (let j = 0; j < A.length; j += 3) { const N = A[j], k = A[j + 1], l = A[j + 2], a = N[k], b = N[k + 1], c = N[k + 2]; if (l.length < 6) continue; let x = 0, y = 0, z = 0; for (let i = 0; i < l.length; i += 3) if (l[i] * a + l[i + 1] * b + l[i + 2] * c > 0.95) { x += l[i]; y += l[i + 1]; z += l[i + 2]; } const d = Math.hypot(x, y, z) || 1; N[k] = x / d; N[k + 1] = y / d; N[k + 2] = z / d; }
  }

  // ---------- dokončení ----------
  // stage = kreslené sítě; do scény se připojí při prvním pohledu (testy a moduly pracují s částmi, které drží stejná data)
  function finish() {
    const stage = new T.Group(), packs = [], sets = [], byMat = new Map(), hidden = (m) => { m.layers.mask = 0; m.matrixAutoUpdate = false; root.add(m); return m; }; stage.name = 'Kreslené sítě'; stage.matrixAutoUpdate = false;
    const of = (k) => { let l = byMat.get(k); if (!l) byMat.set(k, l = { list: [], n: 0, t: 0 }); return l; };
    for (const ch of chunks.values()) { const l = of(ch.mat); l.list.push(ch); l.n += ch.n; l.t += ch.t; }
    // opakované drobnosti se zapečou k pevným částem téhož materiálu (ušetří volání za každý druh); zvlášť zůstanou jen velmi početné
    // a ty, jejichž shader potřebuje místní souřadnice kusu
    for (const rec of insts.values()) { rec.geo = weld(rec.geo); let c = 0; for (const l of rec.map.values()) c += l.length; rec.count = c; const g = rec.geo, t = g.index.count, u = mats[rec.mat].userData.propast; if (rec.baked = !!u && !u.local && !mats[rec.mat].transparent && t * c <= 120000) { const l = of(rec.mat); l.n += g.attributes.position.count * c; l.t += t * c; l.inst = true; } }
    for (const [mat, l] of byMat) {
      if (mat === 'road') smoothRoad(l.list.flatMap((ch) => ch.list));
      const G = l.G = { P: new Float32Array(l.n * 3), N: new Float32Array(l.n * 3), U: new Float32Array(l.n * 2), C: new Float32Array(l.n * 3), L: new Float32Array(l.n * 3) }, I = new Uint32Array(l.t), pack = l.pack = { mat, G, I, parts: [], v: 0, i: 0 }; packs.push(pack);
      for (const ch of l.list) {
        const v0 = pack.v, i0 = pack.i; let v = v0, i = i0; for (const q of ch.list) { const a = q.attributes, c = a.position.count; G.P.set(a.position.array, v * 3); G.N.set(a.normal.array, v * 3); G.U.set(a.uv.array, v * 2); G.C.set(a.color.array, v * 3); if (q.index) { const x = q.index.array; for (let k = 0; k < x.length; k++) I[i++] = x[k] + v - v0; } else for (let k = 0; k < c; k++) I[i++] = v - v0 + k; v += c; } ch.list = null;
        for (let k = v0 * 3; k < v * 3; k += 3) { const c = light(G.P[k], G.P[k + 1], G.P[k + 2], G.N[k], G.N[k + 1], G.N[k + 2]); G.L[k] = c[0]; G.L[k + 1] = c[1]; G.L[k + 2] = c[2]; }
        const g = new T.BufferGeometry(); for (const [k, s, w] of ATTR) g.setAttribute(k, new T.BufferAttribute(G[s].subarray(v0 * w, v * w), w)); g.setIndex(new T.BufferAttribute(I.slice(i0, i), 1)); g.computeBoundingSphere();
        const m = hidden(new T.Mesh(g, mats[mat])); m.name = ch.name; pack.parts.push({ m, s: g.boundingSphere, i0, i1: i, v0 }); pack.v = v; pack.i = i;
      }
    }
    for (const rec of insts.values()) {
      const g0 = rec.geo, mat = mats[rec.mat], R0 = (g0.boundingSphere || g0.computeBoundingSphere(), g0.boundingSphere.center.length() + g0.boundingSphere.radius), set = rec.baked ? null : { rec, parts: [], data: new Float32Array(rec.count * 22), groups: [], draw: [], R0 }; let done = 0; if (set) sets.push(set);
      for (const [, list] of rec.map) {
        const g = new T.BufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index);
        const near = set ? groups(list, set, R0, g0.index.count / 3, done) : null, m = new T.InstancedMesh(g, mat, list.length), gl = new Float32Array(list.length * 3); m.name = rec.name;
        list.forEach((o, i) => { m.setMatrixAt(i, o.m); m.setColorAt(i, C.set(o.c)); if (rec.mat !== 'glow') gl.set(light(...o.p), i * 3); if (set) { const a = (done + i) * 22; set.data.set(o.m.elements, a); C.toArray(set.data, a + 16); set.data.set(gl.subarray(i * 3, i * 3 + 3), a + 19); } });
        g.setAttribute('glow', new T.InstancedBufferAttribute(gl, 3)); m.computeBoundingSphere(); hidden(m); const s = m.boundingSphere.clone();
        if (set) set.parts.push({ m, s, a: near, b: set.groups.length }); else bakeIn(byMat.get(rec.mat).pack, g0, m, s, gl);
        if (rec.far) culls.push((eye) => { m.visible = eye.distanceTo(s.center) - s.radius < rec.far; }); done += list.length;
      }
    }
    for (const p of packs) pack(p, stage);
    for (const set of sets) { const m = mats[set.rec.mat], own = byMat.has(set.rec.mat); set.mat = own ? twin(m) : m; }
    // light vrací sdílený pracovní vektor, odečíst vždy před dalším vzorkem.
    root.userData.sampleLamp = light;
    lampGrid(); if (glows.length) root.add(haloMesh(glows));
    // pohledy: jeden na kameru, nejvýš čtyři (výřezy rozdělené obrazovky)
    const views = [], fr = new T.Frustum(), vp = new T.Matrix4(), F = new Float64Array(24); let turn = 0;
    root.userData.flow = (t) => { clock.value = t; for (const f of flows) f(t); };
    root.userData.cullCave = (cam) => {
      for (const f of culls) f(cam.position, cam); if (!stage.parent) root.add(stage);
      let slot = views.indexOf(cam); if (slot < 0) views[slot = turn++ % 4] = cam;
      cam.updateMatrixWorld(); fr.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); fr.planes.forEach((q, i) => { F[i * 4] = q.normal.x; F[i * 4 + 1] = q.normal.y; F[i * 4 + 2] = q.normal.z; F[i * 4 + 3] = q.constant; });
      for (const p of packs) show(p, F, cam.position); for (const q of sets) choose(q, F, slot, stage);
    };
    // příprava při nahrávání: sítě všech pohledů vzniknou hned, ne až když je kamera poprvé uvidí
    root.userData.prepare = (cams) => {
      if (!stage.parent) root.add(stage); const all = new Float32Array(24); for (let i = 3; i < 24; i += 4) all[i] = 1e9;
      for (const cam of cams) { let slot = views.indexOf(cam); if (slot < 0) views[slot = turn++ % 4] = cam; for (const q of sets) choose(q, all, slot, stage); }
    };
    return root;
  }
  // stejný materiál pro opakované díly: přepínání jednoho mezi pevnou sítí a kusy by three.js nutilo pokaždé znovu hledat program
  function twin(m) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.name = m.name; return c; }
  function weld(g) {   // totožné vrcholy jednou
    if (g.index) return g; const names = Object.keys(g.attributes), A = names.map((k) => g.attributes[k]), n = A[0].count, ids = new Map(), keep = [], idx = new Uint32Array(n);
    for (let i = 0; i < n; i++) { let k = ''; for (const a of A) for (let c = 0; c < a.itemSize; c++) k += Math.round(a.array[i * a.itemSize + c] * 1e5) + ','; let j = ids.get(k); if (j === undefined) { ids.set(k, j = keep.length); keep.push(i); } idx[i] = j; }
    const o = new T.BufferGeometry(); names.forEach((k, q) => { const a = A[q], w = a.itemSize, b = new Float32Array(keep.length * w); keep.forEach((i, j) => { for (let c = 0; c < w; c++) b[j * w + c] = a.array[i * w + c]; }); o.setAttribute(k, new T.BufferAttribute(b, w)); }); o.setIndex(new T.BufferAttribute(idx, 1)); return o;
  }
  // zapečení kusů do pevné sítě: totéž, co by s vrcholem udělal shader (normála přes matici se zohledněným měřítkem, světlo celého kusu)
  function bakeIn(pk, g, m, s, gl) {
    const a = g.attributes, n = a.position.count, X = g.index.array, { P, N: NN, U, C: CC, L } = pk.G, c0 = m.instanceColor.array, part = { m, s, i0: pk.i, v0: pk.v };
    for (let k = 0; k < m.count; k++) { const e = m.instanceMatrix.array, q = k * 16, v = pk.v, sx = e[q] ** 2 + e[q + 1] ** 2 + e[q + 2] ** 2, sy = e[q + 4] ** 2 + e[q + 5] ** 2 + e[q + 6] ** 2, sz = e[q + 8] ** 2 + e[q + 9] ** 2 + e[q + 10] ** 2;
      for (let i = 0; i < n; i++) { const o = (v + i) * 3, x = a.position.array[i * 3], y = a.position.array[i * 3 + 1], z = a.position.array[i * 3 + 2], p = a.normal.array[i * 3] / sx, r = a.normal.array[i * 3 + 1] / sy, t = a.normal.array[i * 3 + 2] / sz; let l = 0;
        for (let c = 0; c < 3; c++) { P[o + c] = e[q + c] * x + e[q + 4 + c] * y + e[q + 8 + c] * z + e[q + 12 + c]; const w = e[q + c] * p + e[q + 4 + c] * r + e[q + 8 + c] * t; NN[o + c] = w; l += w * w; CC[o + c] = a.color.array[i * 3 + c] * c0[k * 3 + c]; L[o + c] = gl[k * 3 + c]; } l = Math.sqrt(l) || 1; NN[o] /= l; NN[o + 1] /= l; NN[o + 2] /= l; U[(v + i) * 2] = a.uv.array[i * 2]; U[(v + i) * 2 + 1] = a.uv.array[i * 2 + 1]; }
      for (let i = 0; i < X.length; i++) pk.I[pk.i++] = X[i] + v - part.v0; pk.v += n; }
    part.i1 = pk.i; pk.parts.push(part);
  }
  // kreslená síť materiálu: každý shluk má vlastní obalovou kouli
  function pack(p, stage) {
    const { G, I } = p, P = G.P, S = [], X = [];
    for (const q of p.parts) { for (let i = q.i0; i < q.i1; i++) I[i] += q.v0; const out = []; clusters(I, q.i0, q.i1, P, out); q.a = X.length / 2;
      for (let k = 0; k < out.length; k += 2) { const a = out[k], n = out[k + 1]; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = a; i < a + n; i++) { const o = I[i] * 3, x = P[o], y = P[o + 1], z = P[o + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
        X.push(a, n); S.push((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + (mats[p.mat].userData.propast?.local ? 1 : 0)); }   // + 1 m na vlnění vlajek
      q.b = X.length / 2; }
    const g = new T.BufferGeometry(); for (const [k, s, w] of ATTR) g.setAttribute(k, new T.BufferAttribute(G[s], w)); g.setIndex(new T.BufferAttribute(I, 1)); g.boundingSphere = new T.Sphere(new T.Vector3(), 400);
    p.S = new Float32Array(S); p.X = new Int32Array(X); p.order = []; const m = p.mesh = new Sestava(g, mats[p.mat], X.length / 2); m.name = 'Kreslí ' + p.mat; m.receiveShadow = hi && p.mat !== 'glow'; if (/skala|^rock/.test(p.mat)) m.renderOrder = 1; stage.add(m);   // skála v pozadí až po všem, co ji zakrývá: méně zbytečně počítaných bodů
  }
  const outside = (F, x, y, z, r) => { for (let i = 0; i < 24; i += 4) if (F[i] * x + F[i + 1] * y + F[i + 2] * z + F[i + 3] < -r) return true; return false; };
  // výběr shluků pro pohled: bližší části dřív (průhledné naopak), sousední rozsahy se spojí
  function show(p, F, e) {
    const { S, X, order, mesh: m } = p, st = m._multiDrawStarts, cn = m._multiDrawCounts, sign = m.material.transparent ? -1 : 1; let n = 0, end = -1; order.length = 0;
    for (const q of p.parts) { const c = q.s.center; if (!q.m.visible || outside(F, c.x, c.y, c.z, q.s.radius)) continue; q.d = (Math.hypot(c.x - e.x, c.y - e.y, c.z - e.z) - q.s.radius) * sign; order.push(q); } order.sort((a, b) => a.d - b.d);
    for (const q of order) for (let i = q.a; i < q.b; i++) { const o = i * 4; if (outside(F, S[o], S[o + 1], S[o + 2], S[o + 3])) continue; const a = X[i * 2], c = X[i * 2 + 1]; if (a === end) cn[n - 1] += c; else { st[n] = a * 4; cn[n++] = c; } end = a + c; }
    m._multiDrawCount = n; m.visible = n > 0;
  }
  // skupiny kusů, které se zapínají společně (blízké u sebe, nejvýš 1500 trojúhelníků); seznam se podle nich přerovná
  function groups(list, set, R0, tris, base) {
    const from = set.groups.length, max = Math.max(1, Math.floor(1500 / tris)), size = (o) => R0 * o.m.getMaxScaleOnAxis(), rec = (a, b) => {
      const lo = [1e9, 1e9, 1e9], up = [-1e9, -1e9, -1e9]; let r = 0; for (let i = a; i < b; i++) { for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], list[i].p[k]); up[k] = Math.max(up[k], list[i].p[k]); } r = Math.max(r, size(list[i])); }
      const d = up.map((v, k) => v - lo[k]), k = d.indexOf(Math.max(...d)); if (b - a <= max || d[k] < 6) { set.groups.push({ n: b - a, i: base + a, x: (lo[0] + up[0]) / 2, y: (lo[1] + up[1]) / 2, z: (lo[2] + up[2]) / 2, r: Math.hypot(...d) / 2 + r }); return; }
      const part = list.slice(a, b).sort((u, v) => u.p[k] - v.p[k]); for (let i = a; i < b; i++) list[i] = part[i - a]; const m = (a + b) >> 1; rec(a, m); rec(m, b); };
    rec(0, list.length); return from;
  }
  // seznam viditelných kusů pro pohled; do paměti karty se posílá, jen když se změnil
  function choose(q, F, slot, stage) {
    let d = q.draw[slot]; const ids = q.ids || (q.ids = []); let n = 0, c = 0; for (const p of q.parts) { const s = p.s.center; if (!p.m.visible || outside(F, s.x, s.y, s.z, p.s.radius)) continue; for (let i = p.a; i < p.b; i++) { const g = q.groups[i]; if (!outside(F, g.x, g.y, g.z, g.r)) { ids[n++] = i; c += g.n; } } }
    for (const o of q.draw) if (o) o.mesh.visible = false; if (!n) return;
    if (!d) { const g = new T.BufferGeometry(), b = new T.InstancedInterleavedBuffer(new Float32Array(q.data.length), 22).setUsage(T.DynamicDrawUsage), m = new T.InstancedMesh(g, q.mat, 0); for (const k in q.rec.geo.attributes) g.setAttribute(k, q.rec.geo.attributes[k]); g.setIndex(q.rec.geo.index); g.setAttribute('glow', new T.InterleavedBufferAttribute(b, 3, 19)); g.boundingSphere = q.rec.geo.boundingSphere;
      m.instanceMatrix = new T.InterleavedBufferAttribute(b, 16, 0); m.instanceColor = new T.InterleavedBufferAttribute(b, 3, 16); m.boundingSphere = new T.Sphere(new T.Vector3(), 400); m.name = 'Kreslí ' + q.rec.name; m.frustumCulled = false; m.matrixAutoUpdate = false; stage.add(m); d = q.draw[slot] = { mesh: m, b, ids: new Int32Array(q.groups.length), n: -1 }; }
    let same = d.n === n; for (let i = 0; i < n && same; i++) same = d.ids[i] === ids[i]; d.mesh.visible = true; if (same) return;
    d.n = n; let o = 0; const s = d.mesh.boundingSphere.center.set(0, 0, 0); for (let i = 0; i < n; i++) { const g = q.groups[d.ids[i] = ids[i]]; d.b.array.set(q.data.subarray(g.i * 22, (g.i + g.n) * 22), o * 22); o += g.n; s.x += g.x / n; s.y += g.y / n; s.z += g.z / n; }
    d.mesh.count = c; d.b.clearUpdateRanges(); d.b.addUpdateRange(0, c * 22); d.b.needsUpdate = true;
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
        void main(){ float d=length(vUv); if(d>1.) discard; float k=pow(1.-d,2.15)*.64+.26*exp(-d*d*22.)+.15*(1.-d*d)*(1.-d*d); gl_FragColor=vec4(vC*k*(1.-.8*airAmount(vP,cameraPosition)),1.); }` });
    m.name = 'propast/záře'; const mesh = new T.Mesh(g, m); mesh.name = 'Záře luceren'; mesh.frustumCulled = false; mesh.renderOrder = 5; return mesh;
  }
  return { T, root, track, quality, low, hi, tex, rand, mats, PAL, FONDANT, AIR, clock, put, sheet, frames, tube, rope, resample, inst, lamp, halo, lantern, mergeGeo, boxProject, model, abyssal, gloss, flows, culls, environment, add: (o) => { root.add(o); return o; }, finish };
}
