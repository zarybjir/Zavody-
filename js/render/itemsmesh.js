import { project, finishMaterial, surfaceMap } from './workshop-surfaces.js';
import {gear} from '../sim/weapons.js';
// ---------- Vykreslení předmětů: krabice na trati, pasti a střely ----------
// Čte world.items (js/sim/items.js). Krabice a rybičky mají pevný počet; pasti a střely vznikají a zanikají, jejich sítě se
// vytvářejí podle potřeby a po zániku se odstraní.
import * as THREE from 'three';
import { workshop } from './workshop.js';
import { roundBox } from './propsmesh.js';
import { modelParts, mergeParts } from './merge.js';
import { Assets } from './assets.js';
import { WALL_D, WALL_H } from '../sim/items.js';

// Reliéfní medailon na každé straně zůstane čitelný i během otáčení.
function present(tint){
  const {add,egg,ring,box,finish}=workshop(true);
  const gold=0xffb632,cream=0xfff4ce,ink=0x342153;
  add(roundBox(1.26,1.04,1.26,.105,4),tint,0,-.09,0);
  add(roundBox(1.34,.27,1.34,.067,4),tint,0,.49,0);
  for(const y of [-.55,.365,.592])box(gold,0,y,0,y<0?1.269:1.346,.038,y<0?1.269:1.346);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    const face=(g,c,x,y,z)=>add(g.translate(x,y,z).rotateY(a),c,0,0,0);
    face(new THREE.BoxGeometry(.195,1.21,.033),cream,0,0,.632);
    face(new THREE.BoxGeometry(.195,.29,.655),cream,0,.495,.353);
    face(new THREE.CylinderGeometry(.383,.39,.066,24).rotateX(Math.PI/2),ink,0,-.065,.66);
    face(new THREE.TorusGeometry(.376,.029,5,24),gold,0,-.065,.701);
    const path=new THREE.CatmullRomCurve3([[-.132,.047],[-.086,.145],[.054,.155],[.13,.061],[.079,-.036],[0,-.098],[0,-.164]].map(([x,y])=>new THREE.Vector3(x,y,0)));
    face(new THREE.TubeGeometry(path,12,.048,6),cream,0,0,.716);
    face(new THREE.SphereGeometry(.055,8,5),cream,0,-.299,.715);
    for(const x of [-.49,.49])for(const y of [-.39,.245])
      face(new THREE.OctahedronGeometry(.068).scale(.76,1,.43),gold,x,y,.636);
  }
  for(const d of [-1,1]){
    add(new THREE.TorusGeometry(.212,.056,6,16).scale(1.23,.58,1.6).rotateZ(d*.39),cream,d*.258,.797,0);
    box(gold,d*.23,.66,0,.45,.048,.15);
  }
  egg(gold,0,.74,0,.14,.133,.139);
  return finish();
}

function candyBonus(name){
  const {add,egg,ring,box,finish}=workshop(true);
  if(name==='magnet'){
    add(new THREE.TorusGeometry(.44,.16,7,18,Math.PI).rotateZ(Math.PI),0xec2550,0,0,0);
    for(const side of [-1,1]){
      box(0xe62855,.44*side,.17,0,.32,.37,.31);
      box(0x85eaff,.44*side,.46,0,.32,.22,.31);
    }
  }else if(name.startsWith('trojka')){
    const n=+(name[6]||3);   // trojka1, trojka2: zbývající náboje
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/3;
      egg([0xff7730,0xffcf24,0xff428a][i],.38*Math.sin(a),.38*Math.cos(a),0,.32,.32,.32);
    }
  }else if(name==='vlna'){
    for(let i=1;i<=3;i++)ring(0x2eeef8,0,.35*(2-i),0,.23*i,.074,'y');
    egg(0xffffff,0,0,0,.25,.25,.25);
  }else if(name==='zed'){   // malá perníková zídka s polevou
    box(0xc98a52,0,-.05,0,1.1,.62,.26);
    box(0xfff4ce,0,.29,0,1.14,.08,.3);
    for(const x of [-.36,0,.36])egg(0xff5fa2,x,0,.15,.07,.07,.05);
  }else{
    ring(0x48de83,0,0,0,.46,.217);
    ring(0xffed96,0,0,.16,.37,.058);
  }
  return finish();
}

// síť modelu předmětu (tools/blender/predmety.py), případně zabarvená; sdílí se mezi závody a neruší se. Bez modelu null.
const cache = new Map();
export function itemGeo(name, tint = 0xffffff) {
  const key = name + ':' + tint; if (cache.has(key)) return cache.get(key);
  if(name==='p-krabice'){
    const g=project(present(tint),.85);cache.set(key,g);return g;
  }
  if(['magnet','trojka','trojka1','trojka2','vlna','gumy','zed'].includes(name)){const geo=project(candyBonus(name),1.25);cache.set(key,geo);return geo;}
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
export const HELD = [null, 'p-bonbon', 'p-slehacka', 'p-klubicko', 'p-stit','magnet','trojka','vlna','gumy','zed'];   // model drženého předmětu (index jako ITEM)
const BOX_COL = [0xff7fb4, 0x7fd6ff, 0xffd447, 0x9be08a], O = new THREE.Object3D();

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
    const mat = itemMat(), mFish = itemGeo('p-rybicka'), mBox = BOX_COL.map((c) => itemGeo('p-krabice', c));
    this.mPud = itemGeo('p-slehacka'); this.mBall = itemGeo('p-klubicko');
    // s modely: všechny krabice jedné barvy a všechny rybičky v jedné instancované síti (jedno vykreslení na druh)
    this.inst = [];
    const inst = (geo, list) => { if (!geo || !list.length) return null; const m = new THREE.InstancedMesh(geo, mBox.includes(geo)?itemMat('wafer'):mat, list.length); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.userData.list = list; scene.add(m); this.inst.push(m); return m; };
    this.boxInst = BOX_COL.map((c, j) => inst(mBox[j], this.items.boxes.map((b, i) => i).filter((i) => i % 4 === j)));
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
    const m = [this.mPud, this.mBall].filter(Boolean).map((g) => new THREE.Mesh(g, itemMat()));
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
    for (const m of this.boxInst) { if (!m) continue; let n = 0; for (const i of m.userData.list) { const b = this.items.boxes[i]; if (b.t > 0 || off(b) || far(b.x, b.z)) continue; O.scale.setScalar(1); O.position.set(b.x, b.y + 1.2 + 0.15 * Math.sin(t * 3 + i), b.z); O.rotation.set(0, t * 1.5 + i, 0); O.updateMatrix(); m.setMatrixAt(n++, O.matrix); } m.count = n; m.instanceMatrix.needsUpdate = true; }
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
        }else if (e.type === 'pud' && this.mPud) m = new THREE.Mesh(this.mPud, itemMat());
        else if (e.type === 'ball' && this.mBall) m = new THREE.Mesh(this.mBall, itemMat());
        else if (e.type === 'pud') { m = new THREE.Group(); m.add(new THREE.Mesh(this.gPud, this.mats.pud)); for (const [y, r] of [[0.22, 1.5], [0.55, 1.05], [0.82, 0.62], [1.02, 0.3]]) { const top = new THREE.Mesh(this.gTop, this.mats.pud); top.position.y = y; top.scale.set(r, 0.55, r); m.add(top); } }   // šlehačka v patrech
        else m = new THREE.Mesh(this.gBall, this.mats.ball);
        this.scene.add(m); this.map.set(e, m);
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
      else if (e.type === 'ball') { m.rotation.x += dt * 12; m.rotation.z += dt * 5; }
    }
    if (this.map.size > this.items.ents.length) for (const [e, m] of this.map) if (!this.items.ents.includes(e)) { m.removeFromParent(); this.map.delete(e); }
  }
  dispose() {
    this.special?.forEach(([g,m])=>{g.dispose();m.dispose();});
    for (const g of this.fish) g.removeFromParent(); for (const m of this.inst) { m.removeFromParent(); m.dispose(); } this.gFish.dispose(); this.gTail.dispose(); this.mats.fish.dispose(); this.mats.gold?.dispose(); for (const m of this.map.values()) m.removeFromParent(); this.map.clear();
    for (const g of [this.gEye, this.gPud, this.gTop, this.gBall]) g.dispose();
    for (const m of [this.mats.pud, this.mats.ball, this.mats.eye, this.mats.fin]) m.dispose();
  }
}
