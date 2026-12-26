import { project, finishMaterial, surfaceMap } from './workshop-surfaces.js';
import {gear} from '../sim/weapons.js';
// ---------- Vykreslení předmětů: krabice na trati, pasti a střely ----------
// Čte world.items (js/sim/items.js). Krabice a rybičky mají pevný počet; pasti a střely vznikají a zanikají, jejich sítě se
// vytvářejí podle potřeby a po zániku se odstraní.
import * as THREE from 'three';
import { roundBox } from './propsmesh.js';
import { modelParts, mergeParts } from './merge.js';
import { Assets } from './assets.js';
import { WALL_D, WALL_H } from '../sim/items.js';
import { bonusGeo, bonusMat, GIFT_COL } from './bonus-modely.js';
import { bonusSamples } from './bonusy.js';

// síť modelu předmětu (tools/blender/predmety.py), případně zabarvená; sdílí se mezi závody a neruší se. Bez modelu null.
const cache = new Map();
export function itemGeo(name, tint = 0xffffff) {
  const key = name + ':' + tint; if (cache.has(key)) return cache.get(key);
  const parts = modelParts(name), g = parts ? project(mergeParts(parts, tint),1.25) : null; cache.set(key, g); return g;
}
// zeď z bonusu: model ze Scenaria (perník nebo kopeček šlehačky), délka modelu leží v ose z; bez modelu zaoblený kvádr
const walls = new Map();
function wallModel(variant) {
  if (walls.has(variant)) return walls.get(variant);
  const src = Assets.models[variant ? 'zed-smetana' : 'zed-pernik']?.getObjectByProperty('isMesh', true);
  let out;
  if (src) {
    const geo = src.geometry; geo.computeBoundingBox(); const b = geo.boundingBox;
    const mat = src.material.clone(); mat.userData.keep = true;
    if (mat.metalness !== undefined) { mat.metalness = 0; mat.roughness = variant ? 0.55 : 0.8; }
    out = { geo, mat, b };
  } else {
    const geo = roundBox(1, 1, 1, 0.12, 3); geo.computeBoundingBox();
    out = { geo, mat: new THREE.MeshLambertMaterial({ color: variant ? 0xfff6e8 : 0xc98a52 }), b: geo.boundingBox };
    out.mat.userData.keep = true;
  }
  walls.set(variant, out); return out;
}
const finishes=new Map();
export function itemMat(kind='glaze'){
  if(!finishes.has(kind)){
    const mat=finishMaterial(kind,'medium',kind==='wafer'?.19:.28);
    mat.side=THREE.FrontSide;mat.userData.keep=true;
    mat.normalScale.setScalar(.24);
    finishes.set(kind,mat);
  }
  return finishes.get(kind);
}
const O = new THREE.Object3D(), AX = new THREE.Vector3(), QR = new THREE.Quaternion();
// záře s paprsky za dárkovou krabicí: je vidět zdálky a odliší krabici od ozdob u trati; všechny krabice jedním voláním
function halo(n) {
  if (!n) return null;
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0;
  const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), col = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), c = new THREE.Color(); g.setAttribute('aAt', at); g.setAttribute('aCol', col);
  const mat = new THREE.ShaderMaterial({ name: 'bonus-zare', transparent: true, depthWrite: false, uniforms: { uT: { value: 0 } },
    vertexShader: 'attribute vec4 aAt; attribute vec4 aCol; varying vec2 vP; varying vec4 vC; void main(){ vP=position.xy; vC=aCol; vec4 p=viewMatrix*vec4(aAt.xyz,1.); float d=-p.z; p.xy+=position.xy*aAt.w*(1.75+d*.011); p.xyz+=normalize(p.xyz)*.9; vC.w=aCol.w; gl_Position=projectionMatrix*p; }',
    fragmentShader: 'uniform float uT; varying vec2 vP; varying vec4 vC; void main(){ float r=length(vP), a=atan(vP.y,vP.x), ray=pow(.5+.5*cos(a*8.+uT*1.3+vC.w),3.)*(.6+.4*cos(a*5.-uT*.9)); float g=pow(max(0.,1.-r),1.5); vec3 c=mix(vC.rgb,vec3(1.,.98,.86),.55+.35*g); float o=g*.75+ray*(1.-smoothstep(.45,1.,r))*.42; if(o<.01)discard; gl_FragColor=vec4(c,min(o,.85));\n#include <colorspace_fragment>\n}' });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 1;
  m.userData.put = (i, x, y, z, s, k) => { at.setXYZW(i, x, y, z, s); c.set(GIFT_COL[k % 4]); col.setXYZW(i, c.r, c.g, c.b, k * 2.4); };
  m.userData.done = (k, t) => { g.instanceCount = k; m.visible = k > 0; at.needsUpdate = col.needsUpdate = true; mat.uniforms.uT.value = t; };
  m.userData.dispose = () => { m.removeFromParent(); g.dispose(); mat.dispose(); }; return m;
}

export const ITEM_COL = [0, 0xff5fa2, 0xffffff, 0x8f6bff, 0x4fd6ff,0xe02947,0xffa41b,0x2eeef8,0x48de83,0xc98a52];   // barva předmětu (index jako ITEM): bonbón, šlehačka, klubíčko, štít

export class ItemsView {
  constructor(scene, world) {
    this.scene = scene; this.items = world.items; this.world = world; this.map = new Map();
    const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
    this.gEye = new THREE.SphereGeometry(0.07, 6, 5);
    this.gPud = new THREE.CylinderGeometry(1.15, 1.4, 0.22, 16); this.gTop = new THREE.SphereGeometry(0.55, 10, 8); this.gBall = new THREE.IcosahedronGeometry(0.6, 1);
    this.mats = { pud: lam(0xffffff), ball: new THREE.MeshLambertMaterial({ color: ITEM_COL[3], flatShading: true }) };
    // rybička: tělo a ocasní ploutev
    this.gFish = new THREE.SphereGeometry(0.34, 10, 8); this.gTail = new THREE.ConeGeometry(0.24, 0.36, 4); this.mats.fish = lam(0xff9a3c);
    this.mats.eye = lam(0x2a1a12); this.mats.fin = lam(0xffc36a);
    const mat = itemMat(), mFish = itemGeo('p-rybicka'), mBox = GIFT_COL.map((c, j) => bonusGeo('krabice' + j));
    this.mPud = bonusGeo('past'); this.mBall = bonusGeo('p-klubicko'); this.born = new Map(); this.boxT = this.items.boxes.map((b) => b.t);
    // s modely: všechny krabice jedné barvy a všechny rybičky v jedné instancované síti (jedno vykreslení na druh)
    this.inst = [];
    const inst = (geo, list) => { if (!geo || !list.length) return null; const m = new THREE.InstancedMesh(geo, mBox.includes(geo) ? bonusMat() : mat, list.length); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.userData.list = list; scene.add(m); this.inst.push(m); return m; };
    this.boxInst = mBox.map((g, j) => inst(g, this.items.boxes.map((b, i) => i).filter((i) => i % 4 === j)));
    for (const m of this.boxInst) if (m) m.castShadow = true;
    this.halo = halo(this.items.boxes.length); if (this.halo) scene.add(this.halo);
    if (mFish) this.fishInst = inst(mFish, this.items.fish.map((f, i) => i));
    // v propasti rybičky svítí zlatě a jsou větší, aby ukazovaly dráhu přeletu i proti tmavé hloubce
    this.fishSize = 1; if (this.fishInst && (world.track.def?.propast || world.track.def?.cukrovar || world.track.def?.velryba || world.track.def?.symfonie)) { this.fishSize = 1.55; const g = this.mats.gold = mat.clone(); if (mat.onBeforeCompile) { g.onBeforeCompile = mat.onBeforeCompile; g.customProgramCacheKey = mat.customProgramCacheKey; } g.emissive.setHex(0xff9a10); g.emissiveIntensity = 0.75; g.emissiveMap = null; this.fishInst.material = g; }
    this.fish = this.fishInst ? [] : this.items.fish.map((f) => {
      const g = new THREE.Group();
      if (mFish) g.add(new THREE.Mesh(mFish, mat));
      else {
        const body = new THREE.Mesh(this.gFish, this.mats.fish); body.scale.set(1.5, 0.95, 0.55); g.add(body);
        const tail = new THREE.Mesh(this.gTail, this.mats.fin); tail.rotation.z = Math.PI / 2; tail.position.x = -0.66; tail.scale.set(1.5, 1, 0.3); g.add(tail);
        const fin = new THREE.Mesh(this.gTail, this.mats.fin); fin.position.set(-0.05, 0.36, 0); fin.scale.set(0.9, 0.7, 0.25); g.add(fin);
        for (const sz of [-1, 1]) { const e = new THREE.Mesh(this.gEye, this.mats.eye); e.position.set(0.3, 0.07, sz * 0.15); g.add(e); }
      }
      g.position.set(f.x, f.y + 0.9, f.z); scene.add(g); return g;
    });
  }
  // střela z arénových zbraní
  shot(weapon) {
    this.special??=new Map();
    if(!this.special.has(weapon)){
      const geo=weapon===9?new THREE.TorusGeometry(1.75,.65,9,24):weapon===8?new THREE.OctahedronGeometry(1.15):weapon===6?new THREE.CylinderGeometry(.3,1,.95,16):new THREE.IcosahedronGeometry(1,2);
      this.special.set(weapon,[geo,new THREE.MeshPhongMaterial({map:surfaceMap(weapon===9?'sugar':'glaze'),color:gear[weapon][2],shininess:80})]);
    }
    return new THREE.Mesh(...this.special.get(weapon));
  }
  // vzory předmětů, které během závodu teprve vzniknou (pasti, střely, zídky) – pro přípravu při nahrávání
  samples() {
    const m = bonusSamples();
    for (const v of [0, 1]) { const W = wallModel(v), w = new THREE.Mesh(W.geo, W.mat); w.castShadow = true; m.push(w); }
    if (this.world.arena) for (const k in gear) m.push(this.shot(+k));
    return m;
  }
  frame(dt) {
    const t = this.world.tick / 120;
    // instance daleko od všech hráčů se nekreslí (vzdálené krabice a rybičky nejsou vidět, šetří trojúhelníky)
    const H = this.world.karts.slice(0, Math.max(1, this.world.humans || 1)), far = (x, z) => H.every((k) => (k.x - x) ** 2 + (k.z - z) ** 2 > 150 * 150);
    const W = this.world.ways, off = (o) => !!W && o.way !== undefined && o.way !== W.way;   // předmět na zavřené cestě
    // jen viditelné instance, natěsno za sebou (m.count): skryté se vůbec nekreslí
    let h = 0; for (const m of this.boxInst) { if (!m) continue; let n = 0; for (const i of m.userData.list) { const b = this.items.boxes[i]; if (b.t <= 0 && this.boxT[i] > 0) this.born.set(i, t); this.boxT[i] = b.t; if (b.t > 0 || off(b) || far(b.x, b.z)) continue; const u = this.born.has(i) ? (t - this.born.get(i)) / 0.5 : 1, s = u >= 1 || u < 0 ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2; if (u >= 1 || u < 0) this.born.delete(i); O.scale.setScalar(Math.max(0.01, s) * (1 + 0.025 * Math.sin(t * 6 + i))); O.position.set(b.x, b.y + 1.2 + 0.15 * Math.sin(t * 3 + i), b.z); O.rotation.set(0.07 * Math.sin(t * 2.1 + i), t * 1.5 + i, 0.07 * Math.cos(t * 1.7 + i)); O.updateMatrix(); m.setMatrixAt(n++, O.matrix); if (this.halo) this.halo.userData.put(h++, b.x, O.position.y, b.z, s, i); } m.count = n; m.instanceMatrix.needsUpdate = true; }
    if (this.halo) this.halo.userData.done(h, t);
    if (this.fishInst) { const m = this.fishInst; let n = 0; this.items.fish.forEach((f, i) => { if (f.t > 0 || off(f) || far(f.x, f.z)) return; O.scale.setScalar(this.fishSize); O.position.set(f.x, f.y + 0.9 + 0.1 * Math.sin(t * 4 + i), f.z); O.rotation.set(0, t * 2.5 + i * 0.7, 0); O.updateMatrix(); m.setMatrixAt(n++, O.matrix); }); m.count = n; m.instanceMatrix.needsUpdate = true; }
    else this.items.fish.forEach((f, i) => { const g = this.fish[i]; g.visible = f.t <= 0; g.rotation.y = t * 2.5 + i * 0.7; g.position.y = f.y + 0.9 + 0.1 * Math.sin(t * 4 + i); });
    // pasti a střely
    for (const e of this.items.ents) {
      let m = this.map.get(e);
      if (!m) {
        if(gear[e.weapon]){
          m=this.shot(e.weapon);
        }else if (e.type === 'wall') {
          const W = wallModel(e.variant); m = new THREE.Mesh(W.geo, W.mat); m.castShadow = true; m.userData.wall = W;
        }else if (e.type === 'pud' && this.mPud) m = new THREE.Mesh(this.mPud, bonusMat());
        else if (e.type === 'ball' && this.mBall) m = new THREE.Mesh(this.mBall, bonusMat());
        else if (e.type === 'pud') { m = new THREE.Group(); m.add(new THREE.Mesh(this.gPud, this.mats.pud)); for (const [y, r] of [[0.22, 1.5], [0.55, 1.05], [0.82, 0.62], [1.02, 0.3]]) { const top = new THREE.Mesh(this.gTop, this.mats.pud); top.position.y = y; top.scale.set(r, 0.55, r); m.add(top); } }   // šlehačka v patrech
        else m = new THREE.Mesh(this.gBall, this.mats.ball);
        m.userData.born = t; if (e.type === 'pud' || e.type === 'ball') m.traverse((o) => { o.castShadow = true; }); this.scene.add(m); this.map.set(e, m);
      }
      m.position.set(e.x, e.y + (e.type === 'pud' ? (this.mPud ? 0 : 0.12) : 0.6), e.z);
      if (e.type === 'wall') {
        // délka modelu napříč trati, přední strana proti přijíždějícím; zeď vyroste ze země, rozbitá se rozpadne a zapadne
        const b = m.userData.wall.b, len = b.max.z - b.min.z, hgt = b.max.y - b.min.y, thk = b.max.x - b.min.x;
        const r = e.rise, sh = e.broken ? 1 + 0.5 * (1 - r) : 1;
        const sy = WALL_H / hgt * (e.broken ? r : 1), sz = e.w / len * sh, sx = WALL_D * 1.15 / thk * sh;
        m.scale.set(sx, sy, sz); m.rotation.set(0, e.yaw + Math.PI / 2, 0);
        const pop = r < 1 && !e.broken ? 0.06 * Math.sin(r * 30) : 0;
        m.position.set(e.x, e.y - b.min.y * sy - (e.broken ? 0 : (1 - r) * WALL_H) + pop, e.z);
      }
      else if(e.weapon===9){m.rotation.y=Math.atan2(e.vx,e.vz)+Math.PI/2;m.rotation.z+=dt*8;m.position.y+=1.55;}
      else if(e.type==='mine'){m.scale.setScalar(1+.22*Math.sin(20*e.life));m.position.y+=.36;}
      else if (e.type === 'ball') {   // kutálí se ve směru letu
        const v = Math.hypot(e.vx, e.vz) || 1; AX.set(e.vz / v, 0, -e.vx / v); QR.setFromAxisAngle(AX, dt * Math.min(16, v / 0.62)); m.quaternion.premultiply(QR); m.scale.setScalar(1.12);
      } else if (e.type === 'pud') {   // po dopadu na trať se šlehačka zhoupne, pak se jen jemně chvěje
        const u = t - m.userData.born, q = u < 0.9 ? Math.exp(-5 * u) * Math.cos(u * 19) * 0.55 : 0.02 * Math.sin(t * 4 + e.x); m.scale.set(1 + q * 0.6, 1 - q, 1 + q * 0.6); m.rotation.y = e.x;
      }
    }
    if (this.map.size > this.items.ents.length) for (const [e, m] of this.map) if (!this.items.ents.includes(e)) { m.removeFromParent(); this.map.delete(e); }
  }
  dispose() {
    this.halo?.userData.dispose();
    this.special?.forEach(([g,m])=>{g.dispose();m.dispose();});
    for (const g of this.fish) g.removeFromParent(); for (const m of this.inst) { m.removeFromParent(); m.dispose(); } this.gFish.dispose(); this.gTail.dispose(); this.mats.fish.dispose(); this.mats.gold?.dispose(); for (const m of this.map.values()) m.removeFromParent(); this.map.clear();
    for (const g of [this.gEye, this.gPud, this.gTop, this.gBall]) g.dispose();
    for (const m of [this.mats.pud, this.mats.ball, this.mats.eye, this.mats.fin]) m.dispose();
  }
}
