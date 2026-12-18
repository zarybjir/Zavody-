import {gear} from '../sim/weapons.js';
// ---------- Vykreslení předmětů: krabice na trati, pasti a střely ----------
// Čte world.items (js/sim/items.js). Krabice a rybičky mají pevný počet; pasti a střely vznikají a zanikají, jejich sítě se
// vytvářejí podle potřeby a po zániku se odstraní.
import * as THREE from 'three';
import { workshop } from './workshop.js';
import { roundBox } from './propsmesh.js';
import { modelParts, mergeParts } from './merge.js';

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
  if(['magnet','trojka','trojka1','trojka2','vlna','gumy'].includes(name)){const geo=candyBonus(name);cache.set(key,geo);return geo;}
  const parts = modelParts(name), g = parts ? mergeParts(parts, tint) : null; cache.set(key, g); return g;
}
let shared = null;
export const itemMat = () => shared || (shared = Object.assign(new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x555555, shininess: 50 }), { userData: { keep: true } }));
export const HELD = [null, 'p-bonbon', 'p-slehacka', 'p-klubicko', 'p-stit','magnet','trojka','vlna','gumy'];   // model drženého předmětu (index jako ITEM)
const BOX_COL = [0xff7fb4, 0x7fd6ff, 0xffd447, 0x9be08a], O = new THREE.Object3D();

export const ITEM_COL = [0, 0xff5fa2, 0xffffff, 0x8f6bff, 0x4fd6ff,0xe02947,0xffa41b,0x2eeef8,0x48de83];   // barva předmětu (index jako ITEM): bonbón, šlehačka, klubíčko, štít

export class ItemsView {
  constructor(scene, world) {
    this.scene = scene; this.items = world.items; this.world = world; this.map = new Map();
    const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
    this.gBox = roundBox(1.3, 1.3, 1.3, 0.14, 3); this.gRib = roundBox(1.38, 1.38, 0.3, 0.06, 2); this.gBow = new THREE.SphereGeometry(0.3, 8, 6); this.gEye = new THREE.SphereGeometry(0.07, 6, 5);
    this.gPud = new THREE.CylinderGeometry(1.15, 1.4, 0.22, 16); this.gTop = new THREE.SphereGeometry(0.55, 10, 8); this.gBall = new THREE.IcosahedronGeometry(0.6, 1);
    this.mats = { box: [lam(0xff7fb4), lam(0x7fd6ff), lam(0xffd447), lam(0x9be08a)], rib: lam(0xffffff), pud: lam(0xffffff), ball: new THREE.MeshLambertMaterial({ color: ITEM_COL[3], flatShading: true }) };
    // rybička: tělo a ocasní ploutev
    this.gFish = new THREE.SphereGeometry(0.34, 10, 8); this.gTail = new THREE.ConeGeometry(0.24, 0.36, 4); this.mats.fish = lam(0xff9a3c);
    this.mats.eye = lam(0x2a1a12); this.mats.fin = lam(0xffc36a);
    const mat = itemMat(), mFish = itemGeo('p-rybicka'), mBox = BOX_COL.map((c) => itemGeo('p-krabice', c));
    this.mPud = itemGeo('p-slehacka'); this.mBall = itemGeo('p-klubicko');
    // s modely: všechny krabice jedné barvy a všechny rybičky v jedné instancované síti (jedno vykreslení na druh)
    this.inst = [];
    const inst = (geo, list) => { if (!geo || !list.length) return null; const m = new THREE.InstancedMesh(geo, mat, list.length); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.userData.list = list; scene.add(m); this.inst.push(m); return m; };
    if (mBox.every(Boolean)) { this.boxInst = BOX_COL.map((c, j) => inst(mBox[j], this.items.boxes.map((b, i) => i).filter((i) => i % 4 === j))); }
    if (mFish) this.fishInst = inst(mFish, this.items.fish.map((f, i) => i));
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
    // dárková krabice s mašlí a otazníkem (model), bez modelu krabička z tvarů
    this.boxes = this.boxInst ? [] : this.items.boxes.map((b, i) => {
      const g = new THREE.Group();
      if (mBox[i % 4]) g.add(new THREE.Mesh(mBox[i % 4], mat));
      else {
        g.add(new THREE.Mesh(this.gBox, this.mats.box[i % 4]));
        const r1 = new THREE.Mesh(this.gRib, this.mats.rib), r2 = new THREE.Mesh(this.gRib, this.mats.rib); r2.rotation.y = Math.PI / 2; g.add(r1, r2);
        for (const sx of [-1, 1]) { const bow = new THREE.Mesh(this.gBow, this.mats.rib); bow.position.set(sx * 0.27, 0.78, 0); bow.scale.set(1, 0.6, 0.55); bow.rotation.z = sx * 0.5; g.add(bow); }   // mašle ze dvou smyček
      }
      g.position.set(b.x, b.y + 1.2, b.z); scene.add(g); return g;
    });
  }
  frame(dt) {
    const t = this.world.tick / 120;
    // instance daleko od všech hráčů se nekreslí (vzdálené krabice a rybičky nejsou vidět, šetří trojúhelníky)
    const H = this.world.karts.slice(0, Math.max(1, this.world.humans || 1)), far = (x, z) => H.every((k) => (k.x - x) ** 2 + (k.z - z) ** 2 > 150 * 150);
    // jen viditelné instance, natěsno za sebou (m.count): skryté se vůbec nekreslí
    if (this.boxInst) for (const m of this.boxInst) { if (!m) continue; let n = 0; for (const i of m.userData.list) { const b = this.items.boxes[i]; if (b.t > 0 || far(b.x, b.z)) continue; O.scale.setScalar(1); O.position.set(b.x, b.y + 1.2 + 0.15 * Math.sin(t * 3 + i), b.z); O.rotation.set(0, t * 1.5 + i, 0); O.updateMatrix(); m.setMatrixAt(n++, O.matrix); } m.count = n; m.instanceMatrix.needsUpdate = true; }
    else this.items.boxes.forEach((b, i) => { const g = this.boxes[i]; g.visible = b.t <= 0; g.rotation.y = t * 1.5 + i; g.position.y = b.y + 1.2 + 0.15 * Math.sin(t * 3 + i); });
    if (this.fishInst) { const m = this.fishInst; let n = 0; this.items.fish.forEach((f, i) => { if (f.t > 0 || far(f.x, f.z)) return; O.scale.setScalar(1); O.position.set(f.x, f.y + 0.9 + 0.1 * Math.sin(t * 4 + i), f.z); O.rotation.set(0, t * 2.5 + i * 0.7, 0); O.updateMatrix(); m.setMatrixAt(n++, O.matrix); }); m.count = n; m.instanceMatrix.needsUpdate = true; }
    else this.items.fish.forEach((f, i) => { const g = this.fish[i]; g.visible = f.t <= 0; g.rotation.y = t * 2.5 + i * 0.7; g.position.y = f.y + 0.9 + 0.1 * Math.sin(t * 4 + i); });
    // pasti a střely
    for (const e of this.items.ents) {
      let m = this.map.get(e);
      if (!m) {
        if(gear[e.weapon]){
          this.special??=new Map();
          if(!this.special.has(e.weapon)){
            const geo=e.weapon===9?new THREE.TorusGeometry(1.75,.65,9,24):e.weapon===8?new THREE.OctahedronGeometry(1.15):e.weapon===6?new THREE.CylinderGeometry(.3,1,.95,16):new THREE.IcosahedronGeometry(1,2);
            this.special.set(e.weapon,[geo,new THREE.MeshPhongMaterial({color:gear[e.weapon][2],shininess:80})]);
          }
          m=new THREE.Mesh(...this.special.get(e.weapon));
        }else if (e.type === 'pud' && this.mPud) m = new THREE.Mesh(this.mPud, itemMat());
        else if (e.type === 'ball' && this.mBall) m = new THREE.Mesh(this.mBall, itemMat());
        else if (e.type === 'pud') { m = new THREE.Group(); m.add(new THREE.Mesh(this.gPud, this.mats.pud)); for (const [y, r] of [[0.22, 1.5], [0.55, 1.05], [0.82, 0.62], [1.02, 0.3]]) { const top = new THREE.Mesh(this.gTop, this.mats.pud); top.position.y = y; top.scale.set(r, 0.55, r); m.add(top); } }   // šlehačka v patrech
        else m = new THREE.Mesh(this.gBall, this.mats.ball);
        this.scene.add(m); this.map.set(e, m);
      }
      m.position.set(e.x, e.y + (e.type === 'pud' ? (this.mPud ? 0 : 0.12) : 0.6), e.z);
      if(e.weapon===9){m.rotation.y=Math.atan2(e.vx,e.vz)+Math.PI/2;m.rotation.z+=dt*8;m.position.y+=1.55;}
      else if(e.type==='mine'){m.scale.setScalar(1+.22*Math.sin(20*e.life));m.position.y+=.36;}
      else if (e.type === 'ball') { m.rotation.x += dt * 12; m.rotation.z += dt * 5; }
    }
    if (this.map.size > this.items.ents.length) for (const [e, m] of this.map) if (!this.items.ents.includes(e)) { m.removeFromParent(); this.map.delete(e); }
  }
  dispose() {
    this.special?.forEach(([g,m])=>{g.dispose();m.dispose();});
    for (const g of this.boxes) g.removeFromParent(); for (const g of this.fish) g.removeFromParent(); for (const m of this.inst) { m.removeFromParent(); m.dispose(); } this.gFish.dispose(); this.gTail.dispose(); this.mats.fish.dispose(); for (const m of this.map.values()) m.removeFromParent(); this.map.clear();
    for (const g of [this.gBox, this.gRib, this.gBow, this.gEye, this.gPud, this.gTop, this.gBall]) g.dispose();
    for (const m of [...this.mats.box, this.mats.rib, this.mats.pud, this.mats.ball, this.mats.eye, this.mats.fin]) m.dispose();
  }
}
