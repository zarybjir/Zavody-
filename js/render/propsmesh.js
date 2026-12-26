import { project, finishMaterial } from './workshop-surfaces.js';
import { contactShadow } from './contact-shadow.js';
// ---------- Vykreslení objektů na trati ----------
// Jeden InstancedMesh na druh objektu a jeden na stíny. Tvary vznikají z kódu (barvy ve vrcholech); čte se jen
// stav simulace (Props), kutálení a převracení se odvozuje z pohybu mezi snímky.
import * as THREE from 'three';
import { outlineMat } from './outline.js';
import { clamp, lerp } from '../core/util.js';
import { PROP_IDS } from '../sim/props.js';
import { Assets } from './assets.js';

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
// obarví vrcholy podle funkce (x, y, z) → barva; barva se mezi vrcholy plynule prolíná
function paint(g0, fn) {
  const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position.array, col = new Float32Array(p.length);
  for (let i = 0; i < p.length; i += 3) { C.set(fn(p[i], p[i + 1], p[i + 2])); col[i] = C.r; col[i + 1] = C.g; col[i + 2] = C.b; }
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

// spojí geometrie, které už mají barvy ve vrcholech
function join(list) {
  const pos = [], nor = [], col = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); col.push(...g.attributes.color.array); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
// kvádr se zaoblenými hranami (poloměr r)
export function roundBox(w, h, d, r, seg = 4) {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), cx = clamp(x, -hx, hx), cy = clamp(y, -hy, hy), cz = clamp(z, -hz, hz), l = Math.hypot(x - cx, y - cy, z - cz) || 1;
    p.setXYZ(i, cx + (x - cx) / l * r, cy + (y - cy) / l * r, cz + (z - cz) / l * r);
  }
  g.computeVertexNormals(); return g;
}
const rnd = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
const ball = (r, hi, x, y, z, sx = 1, sy = 1, sz = 1) => at(new THREE.SphereGeometry(r, hi ? 10 : 6, hi ? 8 : 5).scale(sx, sy, sz), x, y, z);
const SPRINKLE = [0xff4f6d, 0x4fc3f7, 0xffd23f, 0x8ee06b, 0xffffff, 0xb48cff];

// perníček: placatá postava s polevou (zápěstí, kotníky, knoflíky, oči, úsměv)
function gingerbread(hi) {
  const G = 0xb06a33, W = 0xfffaf2, parts = [], limb = (x0, y0, x1, y1) => { const g = new THREE.CapsuleGeometry(0.15, Math.hypot(x1 - x0, y1 - y0), 3, hi ? 8 : 6).scale(1, 1, 0.8); g.rotateZ(Math.atan2(x0 - x1, y1 - y0)); return at(g, (x0 + x1) / 2, (y0 + y1) / 2, 0); };
  parts.push([at(roundBox(0.66, 0.72, 0.26, 0.12, 3), 0, 0.88, 0), G], [ball(0.36, hi, 0, 1.52, 0, 1, 1, 0.42), G]);
  for (const sx of [-1, 1]) {
    parts.push([limb(sx * 0.26, 1.08, sx * 0.66, 1.2), G], [limb(sx * 0.17, 0.55, sx * 0.25, 0.14), G]);
    parts.push([at(new THREE.BoxGeometry(0.1, 0.34, 0.3).rotateZ(-sx * 1.25), sx * 0.56, 1.17, 0), W], [at(new THREE.BoxGeometry(0.36, 0.09, 0.3), sx * 0.235, 0.24, 0), W]);   // poleva na zápěstí a kotnících
    parts.push([ball(0.05, hi, sx * 0.13, 1.58, 0.15), 0x3a2416]);
  }
  parts.push([ball(0.07, hi, 0, 1.0, 0.15), 0xe8283c], [ball(0.07, hi, 0, 0.76, 0.15), 0x3fae5a]);
  parts.push([at(new THREE.TorusGeometry(0.13, 0.025, 4, 8, Math.PI).rotateZ(Math.PI), 0, 1.47, 0.15), W]);
  return merge(parts);
}

// tvar pro každý druh: geometrie, lift = výška středu otáčení nad zemí, tints = barvy jednotlivých kusů
function marshmallow(hi){
  const g=paint(lathe([[0,-.45],[.36,-.45],[.46,-.41],[.5,-.31],[.5,.31],[.46,.41],[.36,.45],[0,.45]],hi?32:16),()=>0xffffff);
  // Na vysokém boku musí mít cukr stejnou hustotu jako na zaoblených hranách.
  const {uv,position}=g.attributes;
  for(let i=0;i<uv.count;i++)uv.setY(i,.5+.94*position.getY(i));
  return g;
}

const SHAPES = {
  // kostka cukru: zaoblená, se zrnky a krystalky; nahoře kapka polevy
  cube: (hi) => ({ geo: merge([
    [at(roundBox(1.5, 1.5, 1.5, 0.22, hi ? 6 : 3), 0, 0.75, 0), 0xffffff],
    [at(lathe([[0.7, -0.12], [0.8, -0.05], [0.72, 0.05], [0.45, 0.13], [0, 0.16]], hi ? 14 : 8), 0, 1.5, 0), 0xff9ecb], [ball(0.17, hi, 0, 1.74, 0), 0xe8283c]]),
    lift: 0, tints: [0xffffff, 0xfff1dc, 0xe6f1ff], fixed: true }),
  // želé: kopeček s lesklou skvrnou a světlejším vrškem
  jelly: (hi) => ({ geo: paint(new THREE.SphereGeometry(1.2, hi ? 20 : 12, hi ? 10 : 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.08, 1), (x, y, z) => (Math.hypot(x + 0.45, y - 0.95, z - 0.45) < 0.3 ? 0xffffff : y > 0.95 ? 0xffe9e9 : y < 0.2 ? 0xd9d9d9 : 0xffffff)), lift: 0, tints: [0xff4f6d, 0x7fd957, 0xffb02e], opacity: 0.88 }),
  // marshmallow: zaoblený váleček se šikmými pruhy
  mallow: (hi) => ({ geo: marshmallow(hi), lift: 0.45, tints: [0xffffff, 0xfff0c2, 0xdff3ff] }),
  // žvýkačková koule: tři bílé pruhy
  gumball: (hi) => ({ geo: paint(new THREE.SphereGeometry(0.9, hi ? 24 : 14, hi ? 24 : 12), (x, y) => (Math.abs(y) < 0.13 || (Math.abs(y) > 0.42 && Math.abs(y) < 0.62) ? 0xffffff : 0xb4b4b4)), lift: 0.9, tints: [0xff5fa2, 0x4fc3f7, 0xffd23f, 0x8ee06b] }),
  // kobliha: těsto, stékající poleva a barevné posypky
  donut: (hi) => {
    const list = [paint(new THREE.TorusGeometry(0.85, 0.45, hi ? 16 : 8, hi ? 42 : 18), (x, y, z) => (Math.abs(z) > 0.1 + 0.1 * Math.sin(Math.atan2(y, x) * 7) ? (z > 0 ? 0xff8fc0 : 0x7a4a2a) : 0xd9a05b))];   // z jedné strany růžová, z druhé čokoládová poleva
    for (let i = 0; i < (hi ? 44 : 20); i++) {
      const a = i * 2.399, q = 0.85 + 0.3 * (rnd(i, 1, 2) - 0.5), g = new THREE.BoxGeometry(0.2, 0.06, 0.06).rotateZ(rnd(i, 3, 4) * 3.14);
      list.push(merge([[at(g, Math.cos(a) * q, Math.sin(a) * q, (i % 2 ? 1 : -1) * (0.44 * Math.sqrt(Math.max(0.05, 1 - ((q - 0.85) / 0.45) ** 2)) + 0.02)), SPRINKLE[i % SPRINKLE.length]]]));
    }
    return { geo: join(list), lift: 1.3, tints: [0xffffff, 0xfff0d0, 0xe9d5ff] };
  },
  walker: (hi) => ({ geo: gingerbread(hi), lift: 0, tints: [0xffffff] }),
  // velká želé kostka: ostré svislé hrany, méně průhledná, s texturou ze Scenaria; prohýbá a vlní se ve shaderu (jelly())
  goo: (hi) => ({ geo: new THREE.BoxGeometry(4.2, 5.1, 4.2, hi ? 6 : 3, hi ? 11 : 5, hi ? 6 : 3).translate(0, 2.05, 0), lift: 0, tints: [0xff3d6e, 0x8be03c, 0xff9a1f, 0x45b4ff], jelly: true, shadow: 2.6 }),
  // strom v cukrovém lese = cukrová hůlka; barevné pruhy (geo) se tónují po kusech, bílé (geo2) ne;
  // fixed = po prvním snímku se už nepřepočítává
  tree: (hi) => { const [geo, geo2] = cane(hi); return { geo, geo2, lift: 0, tints: [0xe8283c, 0xe8283c, 0x3fae5a, 0xe8283c, 0xff5fa2, 0xe8283c], fixed: true, vary: 0.5, shadow: 0.9 }; },
};

// Velikost opakování v metrech pro složené modely bez vlastních UV.
const finishes={
  cube:['sugar',1,.08], jelly:['glaze',2,.76], mallow:['mallow',1,.07],
  gumball:['glaze',1.8,.58], donut:['sugar',1.5,.25],
  walker:['ginger',1.4,.04], goo:['glaze',4.2,.9], tree:['glaze',1.7,.42]
};

// Materiál želé kostky. Atribut aJig na kostku: xy = prohnutí vršku (místní souřadnice), z = síla vlnění, w = zmáčknutí.
function jelly(n,quality){
  const base=finishMaterial('glaze',quality,0), tex=Assets.tex?.zele||base.map;   // bez textury ze Scenaria vzor polevy
  base.dispose();
  const mat=new THREE.MeshPhongMaterial({map:tex,normalMap:base.normalMap,normalScale:new THREE.Vector2(.25,.25),color:0xffffff,transparent:true,opacity:.62,shininess:110,specular:0x666666,side:THREE.DoubleSide,depthWrite:false});
  mat.userData.jig=new Float32Array(n*4);
  mat.userData.time={value:0};
  mat.customProgramCacheKey=()=>'zele-3';
  mat.onBeforeCompile=(sh)=>{
    sh.uniforms.uJT=mat.userData.time;
    sh.vertexShader='attribute vec4 aJig;\nuniform float uJT;\nvarying float vHq;\nvarying vec3 vLp;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=vec3(position);
      float hq=clamp(position.y/4.6,0.,1.);
      vHq=hq; vLp=position;
      transformed.xz+=aJig.xy*hq*hq*(3.-2.*hq);
      float wv=sin(position.y*1.6-uJT*13.+position.x*.9+position.z*.7)*aJig.z*(.3+hq);
      transformed.xz*=1.+wv*.14+aJig.w*.45*hq*(1.-hq)*4.;
      transformed.y*=1.-aJig.w;`);
    // želé: hustší (tmavší a sytější) dole, světlé a neprůhlednější hrany proti pohledu, lesklý vršek
    sh.fragmentShader='varying float vHq;\nvarying vec3 vLp;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float spark=0.;
      #ifdef USE_MAP
      float tl=dot(sampledDiffuseColor.rgb,vec3(.333));
      spark=smoothstep(.86,.97,tl);   // bublinky a lesklé záhyby textury
      diffuseColor.rgb*=.35+1.1*smoothstep(.55,.95,tl);
      #endif`).replace('#include <opaque_fragment>',`
      vec3 dd=vec3(2.1-abs(vLp.x),4.6-vLp.y,2.1-abs(vLp.z));   // spodní hrana je zapuštěná v zemi
      float lo=min(dd.x,min(dd.y,dd.z)),hi=max(dd.x,max(dd.y,dd.z)),mid=dd.x+dd.y+dd.z-lo-hi;
      float edge=1.-smoothstep(.04,.2,mid);   // světlá hrana kostky
      float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.2);
      outgoingLight*=mix(.6,1.15,vHq);
      outgoingLight+=diffuseColor.rgb*rim*.6+vec3(rim*.1+spark*.35)+mix(diffuseColor.rgb,vec3(1.),.6)*edge*.45;
      diffuseColor.a=clamp(diffuseColor.a+rim*.25+edge*.3+spark*.2+(1.-vHq)*.1,0.,.95);
      #include <opaque_fragment>`);
  };
  return mat;
}

const FR = new THREE.Frustum(), BALL = new THREE.Sphere(), SHADE = 70;
// úplný seznam poloh a barev druhu; do sítě se z něj před každým výřezem vybere viditelná část
function pack(root, mesh, sh, n) {
  const reach = Math.max(...[sh.geo, sh.geo2].filter(Boolean).map((g) => { if (!g.boundingSphere) g.computeBoundingSphere(); return g.boundingSphere.center.length() + g.boundingSphere.radius; })) + 0.05;
  return { poses: new Float32Array(n * 16), tint: mesh.instanceColor.array.slice(), reach, meshes: root.children.filter((o) => o.instanceMatrix === mesh.instanceMatrix) };
}

export class PropsView {
  constructor(scene, world, quality) {
    this.world = world; this.list = world.props.list; const hi = quality !== 'low';
    const root = this.root = new THREE.Group(); scene.add(root);
    this.kinds = PROP_IDS.map((id, kind) => {
      const items = this.list.filter((p) => p.kind === kind && !p.own); if (!items.length) return null;
      const sh = SHAPES[id](hi), [finish,size,gloss]=finishes[id];
      const mat=sh.jelly?jelly(items.length,quality):finishMaterial(finish,quality,gloss);
      mat.side=THREE.FrontSide;
      if(sh.opacity){mat.transparent=true;mat.opacity=sh.opacity;}
      if(sh.jelly){sh.geo.setAttribute('aJig',new THREE.InstancedBufferAttribute(mat.userData.jig,4));}
      else if(!sh.geo.attributes.uv)project(sh.geo,size);
      if(sh.geo2)project(sh.geo2,size);
      const mesh = new THREE.InstancedMesh(sh.geo, mat, items.length); mesh.frustumCulled = false;   // objekty se hýbou po celé trati
      items.forEach((p, i) => mesh.setColorAt(i, C.set(sh.tints[(p.id * 7 + 3) % sh.tints.length])));
      mesh.receiveShadow = hi; mesh.castShadow = !sh.jelly; root.add(mesh);
      if (hi && !sh.jelly) { const ol = new THREE.InstancedMesh(sh.geo, outlineMat(.019), items.length); ol.instanceMatrix = mesh.instanceMatrix; ol.frustumCulled = false; root.add(ol); }
      let mesh2 = null;
      if (sh.geo2) { mesh2 = new THREE.InstancedMesh(sh.geo2, mat, items.length); mesh2.instanceMatrix = mesh.instanceMatrix; mesh2.frustumCulled = false; mesh2.castShadow = true; mesh2.receiveShadow = hi; root.add(mesh2); if (hi) { const ol = new THREE.InstancedMesh(sh.geo2, outlineMat(.019), items.length); ol.instanceMatrix = mesh.instanceMatrix; ol.frustumCulled = false; root.add(ol); } }
      return { mesh, mesh2, jig: sh.jelly ? sh.geo.attributes.aJig : null, mat, lift: sh.lift, items, fixed: !!sh.fixed, vary: sh.vary || 0, shadow: sh.shadow || 0, done: false, ...(sh.jelly ? null : pack(root, mesh, sh, items.length)) };
    });
    // stav pro vykreslení každého objektu: základní natočení (podle svahu a směru trati), otáčení pohybem, zhoupnutí
    const A = {};
    this.state = this.list.map((p) => {
      if (p.hs === p.hs) (p.m || (p.trk || world.track).main).at(p.hs, p.hd, A);
      const yaw = PROP_IDS[p.kind] === 'donut' || PROP_IDS[p.kind] === 'goo' ? A.yaw : PROP_IDS[p.kind] === 'cube' || PROP_IDS[p.kind] === 'tree' ? p.id * 1.3 : 0;
      N.set(p.nx, p.ny, p.nz); if (PROP_IDS[p.kind] === 'tree') N.lerp(Y, 0.7).normalize();   // strom stojí skoro svisle i na svahu
      let sink = 0;
      if (PROP_IDS[p.kind] === 'goo' && world.track) {   // želé kostka: náklon podle země pod rohy, spodek zapuštěný pod nejnižší roh
        const c = Math.cos(yaw), sn = Math.sin(yaw), h = [];
        for (const [u, v] of [[-2, -2], [2, -2], [2, 2], [-2, 2]]) { world.track.ground(p.x + u * c + v * sn, p.y + 3, p.z - u * sn + v * c, 0, Q); h.push(Q.y === Q.y ? Q.y : p.y); }
        const gu = ((h[1] + h[2]) - (h[0] + h[3])) / 8, gv = ((h[2] + h[3]) - (h[0] + h[1])) / 8;   // spád napříč a po trati
        N.set(-gu * c - gv * sn, 1, gu * sn - gv * c).normalize();
        const UV = [[-2, -2], [2, -2], [2, 2], [-2, 2]];
        sink = Math.min(0, ...h.map((y, k) => y - (p.y + gu * UV[k][0] + gv * UV[k][1])));   // vypouklá země: kostka klesne, aby žádný roh nevisel
      }
      return { base: new THREE.Quaternion().setFromUnitVectors(Y, N).multiply(QA.setFromAxisAngle(Y, yaw)), sink, roll: new THREE.Quaternion(), x: p.x, z: p.z, hits: 0, away: false, wob: 0, yaw: 0 };
    });
    const sg = new THREE.CircleGeometry(1, 16); sg.rotateX(-Math.PI / 2);
    this.shadow = new THREE.InstancedMesh(sg, contactShadow(.58), Math.max(1, this.list.length));
    this.shadow.frustumCulled = false; this.shadow.count = this.list.length; root.add(this.shadow);
  }
  // odstraní objekty ze scény (před novým závodem je nahradí nové)
  dispose() { this.root.removeFromParent(); this.root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (!o.material.userData.keep) o.material.dispose(); o.dispose(); } }); }

  // pružina želé: vjetí auta prohne vršek ve směru jízdy a stlačí kostku, pak se zhoupne zpět; po stěnách běží vlna
  jiggle(K, p, i, st, dt, time) {
    if (!st.j) st.j = { x: 0, z: 0, vx: 0, vz: 0, wave: 0, sq: 0, vsq: 0 };
    const j = st.j, c = Math.cos(p.yaw || 0), sn = Math.sin(p.yaw || 0);
    if (p.hits !== st.hits) {   // náraz: rychlost auta do místních souřadnic kostky
      const lu = p.jx * c - p.jz * sn, lv = p.jx * sn + p.jz * c;
      j.vx += lu * 0.3; j.vz += lv * 0.3; j.vsq += Math.min(2.4, Math.hypot(lu, lv) * 0.1); j.wave = Math.min(1.4, j.wave + 0.5 + Math.hypot(lu, lv) * 0.03);
    }
    if (p.inside > 0) j.wave = Math.max(j.wave, 0.7);   // auto uvnitř hmotu stále rozvlňuje
    const h = Math.min(dt, 1 / 30);
    for (let n = 0; n < 2; n++) {   // dva menší kroky kvůli stabilitě tuhé pružiny
      const q = h / 2;
      j.vx += (-200 * j.x - 2.6 * j.vx) * q; j.vz += (-200 * j.z - 2.6 * j.vz) * q; j.x += j.vx * q; j.z += j.vz * q;
      j.vsq += (-420 * j.sq - 5 * j.vsq) * q; j.sq += j.vsq * q;
    }
    j.x = clamp(j.x, -1.6, 1.6); j.z = clamp(j.z, -1.6, 1.6); j.sq = clamp(j.sq, -0.2, 0.25);
    j.wave *= Math.exp(-1.8 * h);
    // místní osa x modelu = napříč trati (u), z = po trati (v); vzorec vrací stejnou orientaci jako natočení instance
    K.jig.setXYZW(i, j.x, j.z, j.wave, j.sq);
  }

  frame(alpha, dt) {
    const time = this.world.time, track = this.world.track, way = this.world.ways?.way, turned = way !== this.way; this.way = way;
    for (const K of this.kinds) {
      if (!K || (K.done && !turned)) continue;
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
        if (K.jig) this.jiggle(K, p, i, st, dt, time);
        if (p.hits !== st.hits || (p.away && !st.away)) st.wob = 1;
        st.hits = p.hits; st.away = p.away;
        st.wob = Math.max(0, st.wob - dt * 1.6);
        const grow = p.way !== undefined && p.way !== way ? 0.0001 : p.born > 0 ? clamp((time - p.born) / 0.35, 0.01, 1) : 1;
        // Měkké sladkosti se po úderu zmáčknou a pružně vrátí do tvaru.
        const softness = name === 'mallow' ? 0.32 : name === 'gumball' ? 0.16 : name === 'donut' ? 0.12 : 0;
        const w = name === 'jelly' ? Math.sin(st.wob * 22) * st.wob * 0.22
          : softness && st.wob ? -softness * Math.cos((1 - st.wob) * 18) * st.wob ** 3 : 0;
        const vs = 1 + K.vary * (((p.id * 37) % 100) / 100 - 0.4);   // stromy nejsou stejně vysoké
        S.set(grow * (1 - w * 0.5) * vs, grow * (1 + w) * vs, grow * (1 - w * 0.5) * vs);
        P.set(x, y + (st.sink || 0), z).addScaledVector(V.set(0, 1, 0), K.lift * grow);
        M.compose(P, QB, S); if (K.poses) M.toArray(K.poses, i * 16); else K.mesh.setMatrixAt(i, M);
        // stín leží na povrchu pod objektem
        let gy = y, nx = p.nx, ny = p.ny, nz = p.nz;
        if (p.air) { track.ground(x, y + 0.3, z, 0, Q); gy = Q.y; nx = Q.nx; ny = Q.ny; nz = Q.nz; }
        const sc = (K.shadow || p.r * 1.15) * 1.38 * grow * clamp(1 - (y - gy) * 0.08, 0.4, 1);
        this.shadow.setMatrixAt(p.id, M.compose(P.set(x + nx * 0.05, gy + ny * 0.05, z + nz * 0.05), QA.setFromUnitVectors(Y, N.set(nx, ny, nz)), S.set(sc, 1, sc)));
      });
      if (K.jig) { K.jig.needsUpdate = true; K.mat.userData.time.value = time; }
      if (!K.poses) K.mesh.instanceMatrix.needsUpdate = true;
    }
    this.shadow.instanceMatrix.needsUpdate = true;
  }

  // Před vykreslením výřezu: kreslí se jen předměty v záběru a ty, jejichž stín může do záběru dopadnout
  // (do SHADE metrů od auta, za kterým jde světlo).
  cull(cam, kart) {
    cam.updateMatrixWorld(); FR.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const K of this.kinds) if (K?.poses) {
      const { poses, tint, reach, meshes, mesh } = K, to = mesh.instanceMatrix.array, col = mesh.instanceColor.array; let n = 0;
      for (let i = 0; i < K.items.length; i++) {
        const o = i * 16; BALL.center.set(poses[o + 12], poses[o + 13], poses[o + 14]);
        const big = Math.sqrt(Math.max(poses[o] ** 2 + poses[o + 1] ** 2 + poses[o + 2] ** 2, poses[o + 4] ** 2 + poses[o + 5] ** 2 + poses[o + 6] ** 2)); BALL.radius = reach * big;
        if (big < 0.001 || (Math.hypot(BALL.center.x - kart.x, BALL.center.z - kart.z) > SHADE && !FR.intersectsSphere(BALL))) continue;
        for (let k = 0; k < 16; k++) to[n * 16 + k] = poses[o + k];
        for (let k = 0; k < 3; k++) col[n * 3 + k] = tint[i * 3 + k];
        n++;
      }
      for (const m of meshes) m.count = n;
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    }
  }
}
