// ---------- Vykreslení předmětů: krabice na trati, pasti a střely ----------
// Čte world.items (js/sim/items.js). Krabice a rybičky mají pevný počet; pasti a střely vznikají a zanikají, jejich sítě se
// vytvářejí podle potřeby a po zániku se odstraní.
import * as THREE from 'three';

export const ITEM_COL = [0, 0xff5fa2, 0xffffff, 0x8f6bff, 0x4fd6ff];   // barva předmětu (index jako ITEM): bonbón, šlehačka, klubíčko, štít

export class ItemsView {
  constructor(scene, world) {
    this.scene = scene; this.items = world.items; this.world = world; this.map = new Map();
    const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
    this.gBox = new THREE.BoxGeometry(1.3, 1.3, 1.3); this.gRib = new THREE.BoxGeometry(1.36, 1.36, 0.3); this.gBow = new THREE.SphereGeometry(0.28, 8, 6);
    this.gPud = new THREE.CylinderGeometry(1.15, 1.4, 0.22, 16); this.gTop = new THREE.SphereGeometry(0.55, 10, 8); this.gBall = new THREE.IcosahedronGeometry(0.6, 1);
    this.mats = { box: [lam(0xff7fb4), lam(0x7fd6ff), lam(0xffd447), lam(0x9be08a)], rib: lam(0xffffff), pud: lam(0xffffff), ball: new THREE.MeshLambertMaterial({ color: ITEM_COL[3], flatShading: true }) };
    // rybička: tělo a ocasní ploutev
    this.gFish = new THREE.SphereGeometry(0.34, 10, 8); this.gTail = new THREE.ConeGeometry(0.24, 0.36, 4); this.mats.fish = lam(0xff9a3c);
    this.fish = this.items.fish.map((f) => {
      const g = new THREE.Group(), body = new THREE.Mesh(this.gFish, this.mats.fish); body.scale.set(1.5, 0.9, 0.5); g.add(body);
      const tail = new THREE.Mesh(this.gTail, this.mats.fish); tail.rotation.z = Math.PI / 2; tail.position.x = -0.62; tail.scale.z = 0.4; g.add(tail);
      g.position.set(f.x, f.y + 0.9, f.z); scene.add(g); return g;
    });
    // dárková krabička s mašlí
    this.boxes = this.items.boxes.map((b, i) => {
      const g = new THREE.Group(); g.add(new THREE.Mesh(this.gBox, this.mats.box[i % 4]));
      const r1 = new THREE.Mesh(this.gRib, this.mats.rib), r2 = new THREE.Mesh(this.gRib, this.mats.rib); r2.rotation.y = Math.PI / 2; g.add(r1, r2);
      const bow = new THREE.Mesh(this.gBow, this.mats.rib); bow.position.y = 0.75; g.add(bow);
      g.position.set(b.x, b.y + 1.2, b.z); scene.add(g); return g;
    });
  }
  frame(dt) {
    const t = this.world.tick / 120;
    this.items.boxes.forEach((b, i) => { const g = this.boxes[i]; g.visible = b.t <= 0; g.rotation.y = t * 1.5 + i; g.position.y = b.y + 1.2 + 0.15 * Math.sin(t * 3 + i); });
    this.items.fish.forEach((f, i) => { const g = this.fish[i]; g.visible = f.t <= 0; g.rotation.y = t * 2.5 + i * 0.7; });
    // pasti a střely
    for (const e of this.items.ents) {
      let m = this.map.get(e);
      if (!m) {
        if (e.type === 'pud') { m = new THREE.Group(); m.add(new THREE.Mesh(this.gPud, this.mats.pud)); const top = new THREE.Mesh(this.gTop, this.mats.pud); top.position.y = 0.2; top.scale.y = 0.7; m.add(top); }
        else m = new THREE.Mesh(this.gBall, this.mats.ball);
        this.scene.add(m); this.map.set(e, m);
      }
      m.position.set(e.x, e.y + (e.type === 'pud' ? 0.12 : 0.6), e.z);
      if (e.type === 'ball') { m.rotation.x += dt * 12; m.rotation.z += dt * 5; }
    }
    if (this.map.size > this.items.ents.length) for (const [e, m] of this.map) if (!this.items.ents.includes(e)) { m.removeFromParent(); this.map.delete(e); }
  }
  dispose() {
    for (const g of this.boxes) g.removeFromParent(); for (const g of this.fish) g.removeFromParent(); this.gFish.dispose(); this.gTail.dispose(); this.mats.fish.dispose(); for (const m of this.map.values()) m.removeFromParent(); this.map.clear();
    for (const g of [this.gBox, this.gRib, this.gBow, this.gPud, this.gTop, this.gBall]) g.dispose();
    for (const m of [...this.mats.box, this.mats.rib, this.mats.pud, this.mats.ball]) m.dispose();
  }
}
