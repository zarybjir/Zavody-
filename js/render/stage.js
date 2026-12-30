// ---------- Výstavní scéna: auto se zvířátkem zepředu (pootočené o 30°) při výběru a stupně vítězů po závodě ----------
// Samostatná malá scéna (louka s dorty a lízátky); kreslí se místo závodu, když je otevřený výběr závodu nebo výsledky.
// Kamera stojí před auty a záběr se posouvá do volné části obrazovky vedle panelu menu.
import * as THREE from 'three';
import { Assets, makeSky, centerSky,setSkyPalette } from './assets.js';
import { atmosphereOf } from './atmosphere-data.js';
import { disposeVisual } from './dispose.js';
import { softKartShadow } from './kart-detail.js';
import { workshop } from './workshop.js';
import { modelParts, mergeParts } from './merge.js';

const SKY = 0xbfe9ff, SPR = [0xff4f6d, 0xffd447, 0x6fd3ff, 0x7be08a, 0xffffff, 0xb48cff];
// kulisy za auty: model, výška v metrech, x, z, zabarvení
const PROPS = [['k-dort', 9, -13, -17, 0xff8fb8], ['k-dort', 7, 14, -19, 0x8fd6ff], ['k-lizatko', 7.5, -7.5, -10, 0xff5c7a], ['k-lizatko', 6, 8.5, -11, 0x7be08a], ['k-lizatko', 5, -17, -9, 0xffc233],
  ['k-zmrzlina', 6, 18, -10, 0xb48cff], ['k-kosicek', 3.6, -10.5, -5, 0xff8fb8], ['k-kosicek', 3.2, 11.5, -5.5, 0x8fd6ff], ['k-susenky', 1.6, -8, -1.5, 0xffffff], ['k-susenka', 2.6, 8.2, -2, 0xffffff],
  ['s-nanuk', 5, 3.5, -12, 0xffffff], ['s-pohar', 4.5, -3, -13, 0xffffff], ['s-tresne', 2.2, 13.5, -1, 0xffffff], ['s-kobliha', 1.8, -13, -0.5, 0xffffff], ['k-zele', 3, -5.5, -6, 0xff9d3c]];
const TURN = Math.PI / 6;
const STEPS = [[0, 1.8], [-4.15, 1.15], [4.15, 0.7]];   // stupně: x a výška horní plochy pro 1., 2. a 3. místo (model stupne)

export class Stage {
  // build(look, car, hero) = stavba auta (view.js), LOOK = vzhledy jezdců
  constructor(build, LOOK, quality) {
    this.build = build; this.LOOK = LOOK; this.sig = ''; this.karts = []; this.pilot = null; this.t = 0; this.last = 0;
    const scene = this.scene = new THREE.Scene(); scene.background = new THREE.Color(0xbfe9ff); this.skyDome = makeSky(scene, quality); scene.fog = new THREE.Fog(SKY, 60, 260);
    const atm=atmosphereOf('piskotova-louka',quality);
    scene.background.set(atm.horizon);scene.fog.color.set(atm.horizon);setSkyPalette(this.skyDome,atm);
    scene.add(new THREE.HemisphereLight(0xffffff,atm.ground,atm.hemi));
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
    this.scenery=[];
    for (const [name, h, x, z, tint] of PROPS) {
      const m = this.model(name, tint); if (!m) continue;
      const bb = m.geometry.boundingBox; m.scale.setScalar(h / Math.max(0.01, bb.max.y - bb.min.y)); m.position.set(x, -bb.min.y * m.scale.y, z); m.rotation.y = x * 0.37; this.scenery.push(m); scene.add(m);
    }
    // Fotografický kout v cukrárně. Zaoblený přechod do podlahy,
    // šachovnice a barevné obruče v jediné síti.
    const {add,finish}=workshop(true);
    // Plynulý přechod mezi podlahou a pozadím bez hrany horizontu.
    const profile=[[.043,30],[.043,5],[.043,2],[.043,0],[.043,-1.68],[.14,-2.16],[.39,-2.57],[.8,-2.91],[1.3,-3.04],[2.5,-3.04],[4.6,-3.04],[7,-3.04],[24,-3.04]];
    const steps=90, sweep=new THREE.PlaneGeometry(90,1,steps,profile.length-1);
    // Jeden souvislý pás bez posunu jednotlivých dílů v dílně.
    for(let i=0;i<sweep.attributes.position.count;i++){
      const [y,z]=profile[Math.floor(i/(steps+1))];
      sweep.attributes.position.setXYZ(i,i%(steps+1)-steps/2,y,z);
      sweep.attributes.normal.setXYZ(i,0,0,0);
    }
    add(sweep,0x293867,0,0,0);
    // Cílový oblouk v barvách nabídky. Dílky tvoří jednu síť s pozadím.
    for(const [r,t,c] of [[2.55,.026,0xff85ad],[2.65,.063,0xff306f],[3.14,.028,0xffcf70]]) {
      add(new THREE.TorusGeometry(r,t,8,96),c,0,2.1,-2.87);
    }
    for(let i=0;i<64;i++){
      const a=i*Math.PI/32;
      for(let j=0;j<2;j++) if((i+j)%2===0){
        const r=2.74+j*.17;
        add(new THREE.RingGeometry(r,r+.17,3,1,a,Math.PI/32),0x935687,0,2.1,-2.92);
      }
    }
    // Cukrové zdobení jen mimo siluetu vozu.
    for(let i=0;i<32;i++){
      const x=(i%2?1:-1)*(3.45+(i*1.73)%4), y=1.1+(i*2.39)%5;
      add(new THREE.CapsuleGeometry(.048,.21,3,6).rotateZ(i*2.2),SPR[i%SPR.length],x,y,-2.55);
    }
    this.booth=new THREE.Mesh(finish(),new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide}));
    const geo=this.booth.geometry, pos=geo.attributes.position, col=geo.attributes.color;
    const c=new THREE.Color(), glow=new THREE.Color(0xa859a3), purple=new THREE.Color(0x24103c);
    for(let i=0;i<(profile.length-1)*6*steps;i++){
      const angle=Math.min(Math.PI/2,Math.max(0,(1.31-pos.getY(i))*1.24));
      geo.attributes.normal.setXYZ(i,0,Math.sin(angle),Math.cos(angle));
      const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
      c.copy(purple).lerp(glow,Math.exp(-.12*x*x-.19*(y-2.1)**2-.07*(z+3)**2));
      col.setXYZ(i,c.r,c.g,c.b);
    }
    const shade=softKartShadow();
    shade.rotation.x=-Math.PI/2;
    shade.scale.setScalar(1.95);
    shade.position.set(0,.049,0);
    shade.material.opacity=.82;
    this.booth.add(shade);
    scene.add(this.booth);
    this.podium = this.model('stupne'); if (this.podium) scene.add(this.podium);
    // Zlatý, stříbrný a bronzový lem zůstává pod autem i při jeho pohybu.
    this.medals = STEPS.map(([x,y],i)=>{
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.48,1.66,64),
        new THREE.MeshBasicMaterial({color:[0xffcb43,0xe3efff,0xe99056][i]}));
      ring.rotation.x=-Math.PI/2;
      ring.position.set(x,y+.045,0);
      scene.add(ring);
      return ring;
    });
    this.stand = null;
    // padající cukrové zdobení (jen u stupňů vítězů)
    const n = 90, conf = this.conf = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.09, 0.09), new THREE.MeshBasicMaterial(), n); conf.frustumCulled = false;
    const C = new THREE.Color(); for (let i = 0; i < n; i++) conf.setColorAt(i, C.set(SPR[i % SPR.length]));
    scene.add(conf);
    this.reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.confPose=new THREE.Object3D();
    this.celebration=0;
  }
  model(name, tint = 0xffffff) { const p = modelParts(name); return p ? new THREE.Mesh(mergeParts(p, tint), this.mat) : null; }
  // mode 'pick' = jedno auto na dortovém podstavci, 'podium' = až tři auta na stupních; list = [{ look, car }]
  set(mode, list) {
    const sig = mode + list.map((k) => k.look + '.' + k.car + '.' + (k.charm||0)).join('|'); if (sig === this.sig) return;
    this.celebration=0;
    this.sig = sig; this.mode = mode;
    for(const m of this.karts){disposeVisual(m.g);disposeVisual(m.shadow);}
    if (this.pilot) { this.pilot.removeFromParent(); this.pilot.traverse((o) => { if (o.isMesh && !o.material.userData.keep) o.material.dispose(); }); this.pilot = null; }
    if (this.stand) { this.stand.removeFromParent(); this.stand.geometry.dispose(); this.stand = null; }
    const pick = mode === 'pick';
    this.booth.visible=pick;
    for(const m of this.scenery)m.visible=!pick;
    if (pick && list[0]) { this.stand = this.model('podstavec', this.LOOK[list[0].look].kart); if (this.stand) { this.stand.scale.set(0.82, 1, 0.82); this.scene.add(this.stand); } }
    if (this.podium) this.podium.visible = !pick;
    this.medals.forEach((ring,i)=>{ring.visible=!pick && !!this.podium && i<list.length;});
    this.conf.visible = !pick && list.length>0 && !this.reduced;
    this.karts = list.slice(0, pick ? 1 : 3).map((k, i) => {
      const m = this.build(this.LOOK[k.look], k.car, true, k.charm), [x, y] = pick ? [0, this.stand ? 0.58 : 0] : this.podium ? STEPS[i] : [STEPS[i][0], 0];
      for (const o of [m.flame, m.wing, m.bubble, m.held, m.orbit, m.cloud, m.frost, m.magnet, m.wave, m.grip, ...m.sparks, ...m.stars]) o.visible = false;
      m.g.position.set(x, y, 0); m.y0 = y;
      m.shadow.rotation.x = -Math.PI / 2; m.shadow.position.set(x, y + 0.055, 0); m.shadow.material.opacity = 0.45;
      this.scene.add(m.g, m.shadow); return m;
    });
  }
  // free = volná část obrazovky { x, y, w, h } v podílech šířky a výšky (y shora); w, h = rozměr obrazovky v bodech
  render(R, w, h, free, angle=null) {
    const now = performance.now(), dt = Math.min(0.1, (now - (this.last || now)) / 1000); this.last = now; this.t += dt;
    const pick = this.mode === 'pick', t = this.t;
    if(!pick && this.karts.length)this.celebration+=dt;
    const ceremony=this.reduced?1:Math.min(1,this.celebration/1.65);
    this.karts.forEach((m, i) => {
      m.g.rotation.y = TURN + (angle!=null ? angle*Math.PI/180 : pick ? Math.sin(t * 0.7) * 0.12 : Math.sin(t * 0.9 + i * 2) * 0.06);   // auto je pootočené o 30°, aby byla přes příď vidět hlava zvířátka, a lehce se pohupuje
      m.shadow.quaternion.copy(m.g.quaternion); m.shadow.rotateX(-Math.PI/2); m.shadow.scale.setScalar(m.g.scale.x);
      m.g.position.y = m.y0 + (!pick && i === 0 ? Math.abs(Math.sin(t * 3.2)) * 0.22 : 0);
      m.head.rotation.y=.17*Math.sin(t*1.6+i);
      m.head.rotation.x=.034*Math.sin(t*2.7+i);
      m.drv.rotation.z=.045*Math.sin(t*2.1+i);m.drv.rotation.y=.08*Math.sin(t*1.4+i);
      m.drv.position.y=m.seatPivot+.015*Math.sin(t*3+i);   // vítěz poskakuje
    });
    if (this.conf.visible) {
      const pose=this.confPose;
      for(let i=0;i<this.conf.count;i++){
        const ph=(i*.618)%1, sp=1.6+i%5*.35;
        const age=this.celebration-.25*ph;
        if(age<1.6 && i%3!==0){
          // Dvě salvy po stranách stupňů, pak průběžně padající zdobení.
          const u=Math.max(0,age);
          pose.position.set((i%2?1:-1)*(6.6-u*(3+ph*4)), .3+u*(11+ph*4)-8*u*u,Math.sin(i)*1.6);
        }else{
          pose.position.set(((i*2.39)%1-.5)*15+Math.sin(t+i)*.3,9-((t*sp+ph*9)%9),((i*1.73)%1-.5)*5);
        }
        pose.rotation.set(t*2+i,t*1.3+i*2,i);
        pose.updateMatrix();
        this.conf.setMatrixAt(i,pose.matrix);
      }
      this.conf.instanceMatrix.needsUpdate = true;
    }
    // záběr: celý obsah (šířka cw, výška ch, střed ve výšce cy) se musí vejít do volné části obrazovky
    const cx = 0, [cw, ch, cy] = pick ? [5.1, 4.3, 1.95] : [13.2, 6.2, 2.6], cam = this.cam, tan = Math.tan(cam.fov * Math.PI / 360), asp = w / Math.max(1, h);
    const fw = Math.max(0.15, free.w), fh = Math.max(0.15, free.h), d = Math.max(ch / (fh * 2 * tan), cw / (fw * asp * 2 * tan)) / 0.92 + 2.2;   // + hloubka: přední okraj dortu je ke kameře blíž než střed
    cam.aspect = asp; cam.position.set(cx, cy + d * (pick ? 0.2 : 0.12), d*(pick?1:1+.16*(1-ceremony)**2)); cam.lookAt(cx, cy, 0);
    cam.setViewOffset(w, h, (0.5 - (free.x + fw / 2)) * w, (0.5 - (free.y + fh / 2)) * h, w, h);   // posun středu záběru do volné části
    cam.updateProjectionMatrix();
    centerSky(this.skyDome, cam); R.setScissorTest(false); R.setViewport(0, 0, w, h); R.render(this.scene, cam);
  }
}
