// ---------- Výstavní scéna: auto se zvířátkem zepředu při výběru a stupně vítězů po závodě ----------
// Samostatná malá scéna (louka s dorty a lízátky); kreslí se místo závodu, když je otevřený výběr závodu nebo výsledky.
// Kamera stojí před auty a záběr se posouvá do volné části obrazovky vedle panelu menu.
import * as THREE from 'three';
import { Assets } from './assets.js';
import { modelParts, mergeParts } from './merge.js';

const SKY = 0xbfe9ff, SPR = [0xff4f6d, 0xffd447, 0x6fd3ff, 0x7be08a, 0xffffff, 0xb48cff];
// kulisy za auty: model, výška v metrech, x, z, zabarvení
const PROPS = [['k-dort', 9, -13, -17, 0xff8fb8], ['k-dort', 7, 14, -19, 0x8fd6ff], ['k-lizatko', 7.5, -7.5, -10, 0xff5c7a], ['k-lizatko', 6, 8.5, -11, 0x7be08a], ['k-lizatko', 5, -17, -9, 0xffc233],
  ['k-zmrzlina', 6, 18, -10, 0xb48cff], ['k-kosicek', 3.6, -10.5, -5, 0xff8fb8], ['k-kosicek', 3.2, 11.5, -5.5, 0x8fd6ff], ['k-susenky', 1.6, -8, -1.5, 0xffffff], ['k-susenka', 2.6, 8.2, -2, 0xffffff],
  ['s-nanuk', 5, 3.5, -12, 0xffffff], ['s-pohar', 4.5, -3, -13, 0xffffff], ['s-tresne', 2.2, 13.5, -1, 0xffffff], ['s-kobliha', 1.8, -13, -0.5, 0xffffff], ['k-zele', 3, -5.5, -6, 0xff9d3c]];
const STEPS = [[0, 1.8], [-4.15, 1.15], [4.15, 0.7]];   // stupně: x a výška horní plochy pro 1., 2. a 3. místo (model stupne)

export class Stage {
  // build(look, car, hero) = stavba auta (view.js), LOOK = vzhledy jezdců
  constructor(build, LOOK, quality) {
    this.build = build; this.LOOK = LOOK; this.sig = ''; this.karts = []; this.pilot = null; this.t = 0; this.last = 0;
    const scene = this.scene = new THREE.Scene(); scene.background = Assets.tex.sky || new THREE.Color(SKY); scene.fog = new THREE.Fog(SKY, 60, 260);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xffd9b0, 1.2));
    const sun = new THREE.DirectionalLight(0xfff0d2, 2.0); sun.position.set(0.4, 1, 0.8); scene.add(sun);
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.5, 500);
    this.mat = quality === 'low' ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x555555, shininess: 55 });
    const flat = (r, c, y) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshLambertMaterial({ color: c })); m.rotation.x = -Math.PI / 2; m.position.y = y; scene.add(m); return m; };
    flat(300, 0x9bdc6a, 0); flat(9.5, 0xf6cc85, 0.02); flat(8.9, 0xfde6b8, 0.03);   // louka a piškotový plácek
    // kopečky na obzoru
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * (0.08 + 0.84 * i / 8), r = 70 + (i % 3) * 18, m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: [0x8fd45e, 0xffa9cc, 0x7fcf6a][i % 3] }));
      m.scale.set(22 + (i % 4) * 5, 9 + (i % 3) * 5, 22); m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); scene.add(m);
    }
    for (const [name, h, x, z, tint] of PROPS) {
      const m = this.model(name, tint); if (!m) continue;
      const bb = m.geometry.boundingBox; m.scale.setScalar(h / Math.max(0.01, bb.max.y - bb.min.y)); m.position.set(x, -bb.min.y * m.scale.y, z); m.rotation.y = x * 0.37; scene.add(m);
    }
    this.podium = this.model('stupne'); if (this.podium) scene.add(this.podium);
    this.stand = null;
    // padající cukrové zdobení (jen u stupňů vítězů)
    const n = 90, conf = this.conf = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.09, 0.09), new THREE.MeshBasicMaterial(), n); conf.frustumCulled = false;
    const C = new THREE.Color(); for (let i = 0; i < n; i++) conf.setColorAt(i, C.set(SPR[i % SPR.length]));
    scene.add(conf);
  }
  model(name, tint = 0xffffff) { const p = modelParts(name); return p ? new THREE.Mesh(mergeParts(p, tint), this.mat) : null; }
  // mode 'pick' = jedno auto na dortovém podstavci, 'podium' = až tři auta na stupních; list = [{ look, car }]
  set(mode, list) {
    const sig = mode + list.map((k) => k.look + '.' + k.car).join('|'); if (sig === this.sig) return;
    this.sig = sig; this.mode = mode;
    for (const m of this.karts) { m.g.removeFromParent(); m.shadow.removeFromParent(); m.g.traverse((o) => { if (o.isMesh) { if (!o.userData.shared) o.geometry.dispose(); if (!o.material.userData.keep) o.material.dispose(); } }); m.shadow.geometry.dispose(); m.shadow.material.dispose(); }
    if (this.pilot) { this.pilot.removeFromParent(); this.pilot.traverse((o) => { if (o.isMesh && !o.material.userData.keep) o.material.dispose(); }); this.pilot = null; }
    if (this.stand) { this.stand.removeFromParent(); this.stand.geometry.dispose(); this.stand = null; }
    const pick = mode === 'pick';
    if (pick && list[0]) { this.stand = this.model('podstavec', this.LOOK[list[0].look].kart); if (this.stand) { this.stand.scale.set(0.82, 1, 0.82); this.scene.add(this.stand); } }
    if (this.podium) this.podium.visible = !pick;
    this.conf.visible = !pick;
    this.karts = list.slice(0, pick ? 1 : 3).map((k, i) => {
      const m = this.build(this.LOOK[k.look], k.car, true), [x, y] = pick ? [0, this.stand ? 0.58 : 0] : this.podium ? STEPS[i] : [STEPS[i][0], 0];
      for (const o of [m.flame, m.wing, m.bubble, m.held, ...m.sparks, ...m.stars]) o.visible = false;
      m.g.position.set(x, y, 0); m.y0 = y;
      m.shadow.rotation.x = -Math.PI / 2; m.shadow.position.set(x, y + 0.03, 0); m.shadow.material.opacity = 0.2;
      this.scene.add(m.g, m.shadow); return m;
    });
    // výběr: zvířátko stojí celé vedle auta (auto je bez jezdce), obojí čelem ke kameře
    const m = pick && this.karts[0];
    if (m && m.drv) {
      const P = this.pilot = new THREE.Group(); m.drv.position.set(0, -m.drv.userData.seatY, 0.1); P.add(m.drv);
      const sh = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.2, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; P.add(sh);
      P.scale.setScalar(2.3); P.position.set(-3.1, 0.03, 1.6); this.scene.add(P);
    }
  }
  // free = volná část obrazovky { x, y, w, h } v podílech šířky a výšky (y shora); w, h = rozměr obrazovky v bodech
  render(R, w, h, free) {
    const now = performance.now(), dt = Math.min(0.1, (now - (this.last || now)) / 1000); this.last = now; this.t += dt;
    const pick = this.mode === 'pick', t = this.t;
    this.karts.forEach((m, i) => {
      m.g.rotation.y = pick ? Math.sin(t * 0.7) * 0.16 : Math.sin(t * 0.9 + i * 2) * 0.07;   // auto stojí čelem ke kameře a jen se lehce pohupuje
      m.g.position.y = m.y0 + (!pick && i === 0 ? Math.abs(Math.sin(t * 3.2)) * 0.22 : 0);   // vítěz poskakuje
    });
    if (this.pilot) this.pilot.rotation.y = Math.sin(t * 0.7 + 1) * 0.2;
    if (this.conf.visible) {
      const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
      for (let i = 0; i < this.conf.count; i++) {
        const ph = (i * 0.618) % 1, sp = 1.6 + (i % 5) * 0.35, y = 9 - ((t * sp + ph * 9) % 9);
        P.set(((i * 2.39) % 1 - 0.5) * 15 + Math.sin(t + i) * 0.3, y, ((i * 1.73) % 1 - 0.5) * 5); Q.setFromEuler(E.set(t * 2 + i, t * 1.3 + i * 2, i));
        this.conf.setMatrixAt(i, M.compose(P, Q, S));
      }
      this.conf.instanceMatrix.needsUpdate = true;
    }
    // záběr: celý obsah (šířka cw, výška ch, střed ve výšce cy) se musí vejít do volné části obrazovky
    const two = pick && this.pilot, cx = two ? -0.9 : 0, [cw, ch, cy] = pick ? [two ? 6.6 : 4.9, 4.3, 1.95] : [13.2, 6.2, 2.6], cam = this.cam, tan = Math.tan(cam.fov * Math.PI / 360), asp = w / Math.max(1, h);
    const fw = Math.max(0.15, free.w), fh = Math.max(0.15, free.h), d = Math.max(ch / (fh * 2 * tan), cw / (fw * asp * 2 * tan)) / 0.92 + 2.2;   // + hloubka: přední okraj dortu je ke kameře blíž než střed
    cam.aspect = asp; cam.position.set(cx, cy + d * (pick ? 0.2 : 0.12), d); cam.lookAt(cx, cy, 0);
    cam.setViewOffset(w, h, (0.5 - (free.x + fw / 2)) * w, (0.5 - (free.y + fh / 2)) * h, w, h);   // posun středu záběru do volné části
    cam.updateProjectionMatrix();
    R.setScissorTest(false); R.setViewport(0, 0, w, h); R.render(this.scene, cam);
  }
}
