// ---------- Efekty bonusů: částice, štít, plameny, magnet, želé gumy, cukrová vlna a vlákno za klubíčkem ----------
// Jen čte stav simulace: události (sebrání krabice, zásah, vykrytí, použití) pozná z rozdílu proti minulému snímku.
// Částice počítá grafická karta: každá se zapíše jednou při vzniku a všechny se kreslí jedním voláním.
import * as THREE from 'three';
import { bonusGeo, bonusMat, GIFT_COL } from './bonus-modely.js';
import { gear } from '../sim/weapons.js';
import { ITEM, SYRUP as SYRUP_T } from '../sim/items.js';

const TAU = Math.PI * 2, C = new THREE.Color(), rnd = Math.random, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const END = '\n#include <colorspace_fragment>\n';
const GLOW = 0, STAR = 1, CRUMB = 2, RING = 3, SPARK = 4, CONFETTI = 5, STREAK = 6;

// ---------- částice ----------
export class Particles {
  constructor(scene, max = 720) {
    this.max = max; this.i = 0; this.until = -1; const g = this.g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = max;
    this.at = ['aPos', 'aVel', 'aCol', 'aKind'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4).fill(n === 'aPos' ? -99 : 0), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; });
    this.mat = new THREE.ShaderMaterial({ name: 'bonus-castice', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: { value: 0 } },
      vertexShader: `attribute vec4 aPos; attribute vec4 aVel; attribute vec4 aCol; attribute vec4 aKind; uniform float uT; varying vec2 vP; varying vec4 vC; varying vec2 vK; varying float vU;
        void main(){ float age=uT-aPos.w, u=age/max(.001,aVel.w); vK=aKind.xz; vU=u; if(u<0.||u>=1.){ gl_Position=vec4(0.,0.,2.,1.); return; }
          float drag=(1.-exp(-2.2*age))/2.2; vec3 w=aPos.xyz+aVel.xyz*drag+vec3(0.,-.5*aKind.y*age*age,0.); vec4 p=viewMatrix*vec4(w,1.);
          float s=aCol.w, k=aKind.x; vec2 q=position.xy; vP=q; float a=1.-u*u;
          if(k==3.){ s*=.15+.85*(1.-pow(1.-u,3.)); a=1.-u; p=viewMatrix*vec4(w+vec3(q.x,0.,q.y)*s,1.); s=0.; } else if(k==0.) s*=.6+.6*u; else s*=smoothstep(0.,.12,u)*(1.-.75*u*u);
          if(k==6.){ vec3 d=(viewMatrix*vec4(aVel.xyz,0.)).xyz; vec2 e=normalize(d.xy+vec2(1e-4)); float l=clamp(length(d)*.055,1.,7.); vec3 ax=normalize(d+vec3(1e-4))*l; vec2 n=vec2(-e.y,e.x); p.xyz+=ax*q.x*s; p.xy+=n*q.y*s*.5; }
          else { float r=aKind.w*(age+.35)+aPos.x*3.; mat2 R=mat2(cos(r),sin(r),-sin(r),cos(r)); if(k==5.) q.x*=.35+.65*abs(cos(age*11.+aPos.z)); p.xy+=(k==0.||k==3.?q:R*q)*s; }
          vC=vec4(aCol.rgb,a); gl_Position=projectionMatrix*p; }`,
      fragmentShader: `varying vec2 vP; varying vec4 vC; varying vec2 vK; varying float vU;
        void main(){ float k=vK.x, r=length(vP), a=0.; vec3 c=vC.rgb;
          if(k<.5){ a=pow(max(0.,1.-r),2.2)*.9; c=mix(c,vec3(1.),a*.6); }
          else if(k<1.5){ float t=atan(vP.x,vP.y), w=6.2831853/5., b=abs(mod(t+w*.5,w)-w*.5), e=mix(.93,.42,smoothstep(0.,w*.5,b)); a=1.-smoothstep(e-.09,e,r); c=mix(mix(c,vec3(1.),.75),c*.92,smoothstep(.05,.8,r/e)); }
          else if(k<2.5){ a=1.-smoothstep(.82,1.,r); float l=dot(normalize(vec3(vP,sqrt(max(0.,1.-r*r)))),normalize(vec3(-.4,.75,.55))); c=c*(.72+.4*l)+vec3(1.)*pow(max(0.,l),18.)*.7; }
          else if(k<3.5){ float t=.3*(1.-vU)+.03; a=smoothstep(.98-t,.98-t*.45,r)*(1.-smoothstep(.93,1.,r)); c=mix(c,vec3(1.),smoothstep(.93,.99,r)*.6); }
          else if(k<4.5){ vec2 q=abs(vP); a=clamp((.13/(.05+q.x*q.y*26.+r*.42)-.24)*(1.-r),0.,1.); c=mix(c,vec3(1.),smoothstep(.5,.05,r)); }
          else if(k<5.5){ vec2 q=abs(vP); a=1.-smoothstep(.55,.62,q.x); a*=1.-smoothstep(.85,.95,q.y); c*=.86+.3*(vP.y*.5+.5); }
          else { a=(1.-smoothstep(.1,1.,abs(vP.y)))*smoothstep(-1.,.1,vP.x)*(1.-smoothstep(.7,1.,vP.x)); c=mix(c,vec3(1.),a*.5); }
          a*=vC.a; if(a<.004)discard; gl_FragColor=vec4(c,a); ${END} gl_FragColor.rgb*=a; gl_FragColor.a*=1.-vK.y; }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false; scene.add(this.mesh);
  }
  // add = podíl sčítání se světlem pozadí (1 čistá záře, 0 krycí barva)
  put(kind, x, y, z, vx, vy, vz, life, size, color, gravity = 0, add = 0, spin = 0) {
    const i = this.i, j = i * 4, [P, V, K, A] = this.at; this.i = (i + 1) % this.max; C.set(color);
    P.array[j] = x; P.array[j + 1] = y; P.array[j + 2] = z; P.array[j + 3] = this.time; V.array[j] = vx; V.array[j + 1] = vy; V.array[j + 2] = vz; V.array[j + 3] = life;
    K.array[j] = C.r; K.array[j + 1] = C.g; K.array[j + 2] = C.b; K.array[j + 3] = size; A.array[j] = kind; A.array[j + 1] = gravity; A.array[j + 2] = add; A.array[j + 3] = spin;
    for (const a of this.at) { a.addUpdateRange(j, 4); a.needsUpdate = true; } this.until = Math.max(this.until, this.time + life);
  }
  clear() { this.at[0].array.fill(-99); for (const a of this.at) { a.clearUpdateRanges(); a.needsUpdate = true; } this.until = -1; this.mesh.visible = false; }
  frame(time) { this.time = time; this.mat.uniforms.uT.value = time; this.mesh.visible = this.until > time; }
  dispose() { this.mesh.removeFromParent(); this.g.dispose(); this.mat.dispose(); }
}

// ---------- díly na autě ----------
const V3 = 'varying vec3 vN; varying vec3 vE; varying vec3 vO;', VERT = 'vO=position; vec4 mv=modelViewMatrix*vec4(q,1.); vN=normalMatrix*normal; vE=-mv.xyz; gl_Position=projectionMatrix*mv;';
const own = (name, uniforms, vertexShader, fragmentShader, extra = {}) => new THREE.ShaderMaterial({ name: 'bonus-' + name, transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uA: { value: 1 }, ...uniforms }, vertexShader, fragmentShader, ...extra });
const shared = new Map(), once = (k, f) => { if (!shared.has(k)) shared.set(k, f()); return shared.get(k); };
const part = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.userData.shared = true; m.visible = false; m.frustumCulled = false; return m; };

// štít: lesklá cukrová bublina s barevnými pruhy lízátka u okraje; uH = záblesk při vzniku a před koncem
function shield() {
  const m = part(once('stit', () => new THREE.SphereGeometry(1.52, 40, 28)), own('stit', { uH: { value: 0 } },
    `uniform float uT; ${V3} void main(){ vec3 q=position*(1.+.016*sin(position.y*5.+uT*4.)+.012*sin(position.x*6.-uT*3.)); ${VERT} }`,
    `uniform float uT; uniform float uA; uniform float uH; ${V3}
      void main(){ vec3 n=normalize(vN), e=normalize(vE); float f=1.-abs(dot(n,e)), rim=pow(f,2.4);
        float s=fract(atan(vO.z,vO.x)/6.2831853*3.+vO.y*.42-uT*.22); vec3 band=s<.25?vec3(1.,.07,.32):s<.5?vec3(1.):s<.75?vec3(.02,.5,1.):vec3(1.);
        float edge=min(min(abs(fract(s*4.)-.0),1.-abs(fract(s*4.))),.5); band=mix(vec3(.8,.93,1.),band,.55+.45*smoothstep(0.,.12,edge));
        vec3 r=reflect(-e,n); float win=smoothstep(.52,.58,r.y)*(1.-smoothstep(.84,.9,r.y))*smoothstep(-.62,-.56,r.x)*(1.-smoothstep(-.06,0.,r.x)); win*=1.-.75*step(.965,abs(cos((r.x+.31)*5.1)));
        float spot=pow(max(0.,dot(n,normalize(vec3(-.42,.62,.66)))),90.)+.6*pow(max(0.,dot(n,normalize(vec3(.5,-.45,.72)))),50.);
        float puls=.5+.5*sin(vO.y*7.-uT*6.);
        vec3 c=mix(vec3(.35,.72,1.),band,smoothstep(.12,.62,f))+vec3(1.)*(spot+win*.6+uH*.6);
        float a=.045+rim*.86+smoothstep(.2,.7,f)*.2*(.6+.4*puls)+spot*.95+win*.34+uH*.4; gl_FragColor=vec4(c,min(.97,a)*uA); ${END} }`));
  m.position.y = 0.78; m.renderOrder = 5; return m;
}
// plameny z výfuků: bílé jádro, zlatý střed a růžové špičky, tvar se vlní a jazyky odlétají dozadu
function jets(at) {
  const pos = [], nor = [], idx = [], n = 14, L = 9;
  for (const x of [-1, 1]) for (const core of [0, 1]) { const base = pos.length / 3; for (let i = 0; i <= L; i++) for (let j = 0; j <= n; j++) { const a = j / n * TAU; pos.push(x * at[0], i / L, core); nor.push(Math.cos(a), Math.sin(a), x); if (i < L && j < n) { const b = base + i * (n + 1) + j; idx.push(b, b + 1, b + n + 1, b + n + 1, b + 1, b + n + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  const m = part(g, own('plamen', { uP: { value: 1 } }, `uniform float uT; uniform float uP; varying vec3 vN; varying vec3 vE; varying vec3 vQ;
      void main(){ float d=position.y, core=position.z, a=atan(normal.y,normal.x); float r=(.09+.54*d*exp(-2.6*d)*1.9)*(1.-pow(d,2.4))*(core>.5?.52:1.); float len=(core>.5?.82:1.55)*uP;
        r*=1.+.22*d*sin(a*3.+uT*31.-d*13.+normal.z)+.12*sin(uT*47.+d*21.); vec3 q=vec3(position.x+cos(a)*r+.07*d*d*sin(uT*37.+normal.z*2.),sin(a)*r+d*d*.2*uP,-d*len);
        vec4 mv=modelViewMatrix*vec4(q,1.); vN=normalMatrix*vec3(cos(a),sin(a),-.25); vE=-mv.xyz; vQ=vec3(d,core,a); gl_Position=projectionMatrix*mv; }`,
    `uniform float uT; uniform float uA; varying vec3 vN; varying vec3 vE; varying vec3 vQ;
      void main(){ float d=vQ.x, f=abs(dot(normalize(vN),normalize(vE))), tong=.5+.5*sin(vQ.z*4.+d*9.-uT*34.);
        vec3 c=mix(vec3(1.,.78,.16),vec3(1.,.3,.01),smoothstep(.02,.34,d)); c=mix(c,vec3(1.,.02,.13),smoothstep(.36,.9,d+.16*tong)); c=mix(c,vec3(1.,.93,.55),vQ.y*(1.-smoothstep(.25,.85,d))*.9);
        float a=smoothstep(.0,.45,f)*(1.-smoothstep(.6+.3*tong,1.,d)); gl_FragColor=vec4(c*1.1,a*uA); ${END} }`, { side: THREE.DoubleSide }));
  m.material.forceSinglePass = true; m.userData.shared = false; m.position.set(0, at[1], at[2]); m.renderOrder = 5; return m;
}
// cukrová vlna: tyrkysový hřeben s pěnou, který se rozběhne od auta; uR = poloměr v jednotkách auta
function surge() {
  const m = part(once('vlna', () => {
    const pos = [], idx = [], U = 9, N = 200; for (let i = 0; i <= U; i++) for (let j = 0; j <= N; j++) { pos.push(i / U, j / N, 0); if (i < U && j < N) { const b = i * (N + 1) + j; idx.push(b, b + N + 1, b + 1, b + 1, b + N + 1, b + N + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
  }), own('vlna', { uR: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) } }, `uniform float uR; uniform float uT; uniform float uA; varying vec3 vP;
      void main(){ float u=position.x, a=position.y*6.2831853, k=.5+.5*sin(a*17.+2.*sin(a*4.)), big=.75+.25*sin(a*7.+uT*9.); float H=(1.35*big+.38*k)*(.35+.65*uA)*smoothstep(0.,1.6,uR), W=min(uR,2.3);
        float r=uR-W*(1.-u)+.42*k*smoothstep(.55,1.,u); float h=H*pow(u,1.7)*(1.-.34*smoothstep(.86,1.,u)); vP=vec3(u,a,k); gl_Position=projectionMatrix*modelViewMatrix*vec4(sin(a)*r,h,cos(a)*r,1.); }`,
    `uniform float uA; uniform float uT; uniform vec3 uTint; varying vec3 vP;
      void main(){ float u=vP.x, line=.5+.5*sin(vP.y*42.+u*10.), foam=smoothstep(.74,.8,u+.1*vP.z-.05*line); vec3 c=mix(vec3(.0,.2,.78),vec3(.03,.72,1.),smoothstep(.1,.75,u)+.18*line); c=mix(uTint*(.55+.6*smoothstep(.1,.75,u)),c,step(.999,uTint.r)); c=mix(c,mix(vec3(.55,.88,1.),vec3(1.),smoothstep(.8,.97,u)),foam);
        gl_FragColor=vec4(c,(smoothstep(0.,.45,u)*.86+foam*.12)*smoothstep(0.,.45,uA)); ${END} }`, { side: THREE.DoubleSide }));
  m.material.forceSinglePass = true; m.position.y = 0.06; m.renderOrder = 5; return m;
}
// magnet: podkova nad zádí a siločáry, které se na zemi stahují k autu
function pull() {
  const g = new THREE.Group(); g.visible = false;
  const field = part(once('pole', () => new THREE.RingGeometry(0.75, 3.1, 64, 6).rotateX(-Math.PI / 2)), own('magnet', {}, 'varying vec3 vO; void main(){ vO=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    `uniform float uT; uniform float uA; varying vec3 vO;
      void main(){ float r=length(vO.xz), a=atan(vO.x,vO.z), u=(r-.75)/2.35; float ring=fract(r*1.15+uT*1.9), b=smoothstep(0.,.1,ring)*(1.-smoothstep(.2,.5,ring)); float s=fract((a+r*.55)/6.2831853*10.+uT*.25), arc=smoothstep(.0,.08,s)*(1.-smoothstep(.2,.34,s));
        float side=step(0.,sin((a+r*.55)*5.)); vec3 c=mix(vec3(1.,.01,.07),vec3(.01,.36,1.),smoothstep(-.4,.4,vO.x)); c=mix(c,vec3(1.),smoothstep(.02,.1,ring)*(1.-smoothstep(.1,.18,ring))*.6);
        gl_FragColor=vec4(c,clamp(b*.95+arc*.5,0.,.95)*smoothstep(0.,.12,u)*(1.-smoothstep(.55,1.,u))*uA); ${END} }`, { side: THREE.DoubleSide }));
  field.visible = true; field.position.y = 0.16; field.renderOrder = 4; const horse = new THREE.Mesh(bonusGeo('magnet'), bonusMat()); horse.userData.shared = true; horse.scale.setScalar(0.5);   // siločáry k taženému autu: dva pásy, červený a modrý; uTo = cíl v souřadnicích auta
  const beam = part(once('tah', () => { const pos = [], idx = [], N = 28; for (const s of [-1, 1]) { const b = pos.length / 3; for (let i = 0; i <= N; i++) { pos.push(i / N, -1, s, i / N, 1, s); if (i < N) { const a = b + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); return q; }),
    own('tah', { uTo: { value: new THREE.Vector3(0, 1, 5) } }, `uniform vec3 uTo; uniform float uT; varying vec3 vP;
      vec3 way(float u, float s){ vec3 a=vec3(1.16+.28*s,1.95,-.35), d=uTo-a; vec3 n=normalize(vec3(d.z,0.,-d.x)+vec3(1e-4)); return a+d*u+n*s*(.75*sin(u*3.1416)+.1*sin(u*16.+uT*14.))+vec3(0.,.9*sin(u*3.1416),0.); }
      void main(){ float u=position.x, s=position.z; vec4 p=modelViewMatrix*vec4(way(u,s),1.), q=modelViewMatrix*vec4(way(u+.02,s),1.); vec3 n=normalize(cross(q.xyz-p.xyz,p.xyz)); p.xyz+=n*position.y*(.11+.0035*length(p.xyz)); vP=vec3(u,position.y,s); gl_Position=projectionMatrix*p; }`,
      `uniform vec3 uTo; uniform float uT; varying vec3 vP;
      void main(){ float l=length(uTo), f=fract(vP.x*l*.45+uT*3.2), k=1.-abs(vP.y); vec3 c=vP.z<0.?vec3(1.,.02,.09):vec3(.02,.38,1.); float hot=smoothstep(.35,.9,k)*smoothstep(.45,.8,f)*(1.-smoothstep(.9,1.,f)); c=mix(c,vec3(1.),hot);
        gl_FragColor=vec4(c,smoothstep(0.,.5,k)*(.55+.45*f)*smoothstep(0.,.06,vP.x)*(1.-smoothstep(.92,1.,vP.x))); ${END} }`, { side: THREE.DoubleSide })); beam.renderOrder = 5;
  g.add(field, horse, beam); g.userData = { field, horse, beam }; return g;
}
export const GEAR = { 5: 'magnet', 6: 'prisavka', 7: 'vlna', 8: 'led', 9: 'kobliha', 10: 'bomba' };   // arénové zbraně (index jako gear): model i ikona
export const ARENA_ROLL = [3, 2, 4, 5, 6, 7, 8, 9, 10];   // co se v aréně losuje z dárku
export const HELD = [null, 'p-bonbon', 'p-slehacka', 'p-klubicko', 'p-stit', 'magnet', 'trojka', 'vlna', 'gumy', 'sirup'];   // model drženého předmětu (index jako ITEM)

// g = auto, body = korba, jet = výfuky; vrátí díly, které pak řídí poseBonus
export function kartBonus(g, body, wheels, jet, puddle) {
  const bubble = shield(), flame = jets(jet), wave = surge(), magnet = pull(); g.add(bubble, wave, magnet); body.add(flame);
  const held = new THREE.Group(); held.visible = false; g.add(held);
  const model = new THREE.Mesh(bonusGeo('p-bonbon'), bonusMat()); model.userData.shared = true; held.add(model);
  const orbit = new THREE.Group(); orbit.visible = false; g.add(orbit); for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(bonusGeo('naboj' + i), bonusMat()); c.userData.shared = true; orbit.add(c); }
  held.userData = { model, orbit };
  // želé gumy: průsvitný běhoun na každém kole a zelená záře pod ním
  const grip = part(puddle, new THREE.MeshBasicMaterial({ color: 0x22d860, vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false })); grip.userData.shared = false; grip.position.y = 0.07; g.add(grip);
  grip.userData.tyres = wheels.map(({ w }) => { const t = new THREE.Mesh(bonusGeo('behoun'), bonusMat(true)); t.userData.shared = true; t.visible = false; w.add(t); return t; });
  // sirupový déšť: mráček nad autem a jantarové kapky; siločára magnetu k taženému autu
  const cloud = new THREE.Mesh(bonusGeo('sirup'), bonusMat()); cloud.userData.shared = true; cloud.visible = false; g.add(cloud);
  const frost = new THREE.Mesh(bonusGeo('namraza'), bonusMat(true)); frost.userData.shared = true; frost.visible = false; g.add(frost);   // námraza po ledové střele
  return { bubble, flame, wave, magnet, held, grip, orbit, cloud, frost };
}

const easeBack = (u) => { const q = clamp(u, 0, 1) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };
// stav bonusů na autě: k = auto v simulaci, m = jeho model, live = okolní efekty zapnuté
export function poseBonus(m, k, world, scale, live, cars) {
  const t = world.time, tick = world.tick, S = m.fx ||= { show: 0, item: 0, sh: 0, mg: 0 }, blink = (v) => v > 1.5 || tick % 16 < 10;
  const on = k.blockT > 0 || k.shield > 0 || k.immune > 0, B = m.bubble;
  if (on && !B.visible && !S.sh) S.sh = t; if (!on) S.sh = 0; B.visible = on;
  if (on) { const u = clamp((t - S.sh) / 0.28, 0, 1), last = !(k.blockT > 0) && !(k.immune > 0) && k.shield < 1.5; B.scale.setScalar(live ? easeBack(u) : 1); B.rotation.y = t * 0.5; B.material.uniforms.uT.value = t; B.material.uniforms.uH.value = Math.max(1 - u, last ? 0.35 + 0.35 * Math.sin(t * 22) : 0); B.material.uniforms.uA.value = last && !blink(k.shield) ? 0.45 : 1; }
  const G = m.magnet; G.visible = k.magnetT > 0; if (!G.visible) S.mg = 0;
  if (G.visible) { S.mg ||= t; const u = easeBack((t - S.mg) / 0.3), { field, horse } = G.userData; field.material.uniforms.uT.value = t; field.material.uniforms.uA.value = blink(k.magnetT) ? 1 : 0.3; horse.scale.setScalar(0.62 * u); horse.position.set(1.16, 1.66 + 0.07 * Math.sin(t * 5), -0.35); horse.rotation.set(0.15, 0.55 * Math.sin(t * 2.6), 0.12 * Math.sin(t * 9)); }
  const O = G.visible && k.pullId >= 0 && cars?.[k.pullId]?.g, beam = G.userData.beam; beam.visible = !!O; if (O) { m.g.updateMatrixWorld(); m.g.worldToLocal(beam.material.uniforms.uTo.value.copy(O.position)); beam.material.uniforms.uTo.value.y += 0.75; beam.material.uniforms.uT.value = t; }
  const grip = k.gripT > 0; m.grip.visible = grip && k.ground && blink(k.gripT); if (m.grip.visible) m.grip.material.opacity = 0.62 + (live ? 0.18 * Math.sin(t * 7) : 0); for (const w of m.grip.userData.tyres) w.visible = grip && blink(k.gripT);
  const R = k.syrupT || 0; m.cloud.visible = R > 0; if (R > 0) { m.cloud.scale.setScalar(0.7 * easeBack((SYRUP_T - R) / 0.3) * clamp(R * 5, 0, 1)); m.cloud.position.set(0, 2.75 + 0.06 * Math.sin(t * 6), -0.1); m.cloud.rotation.y = Math.sin(t * 2) * 0.3; }
  const W = m.wave; W.visible = k.waveT > 0; if (W.visible) { const U = W.material.uniforms; U.uR.value = 12 * (1 - k.waveT / 0.48) / scale; U.uA.value = clamp(k.waveT / 0.3, 0, 1); U.uT.value = t; }
  // předmět v ruce letí vedle jezdce, aby nezakrýval cestu ani jeho samotného; trojité turbo krouží kolem auta
  const F = k.slowIce || 0; m.frost.visible = F > 0; if (F > 0) m.frost.scale.setScalar(clamp(F * 4, 0.05, 1) * (live ? 1 + 0.02 * Math.sin(t * 30) * clamp(1 - F, 0, 1) : 1));
  const H = m.held, { model, orbit } = H.userData, roll = k.itemT > 0 && !(k.item > 0), it = roll ? (world.arena ? ARENA_ROLL[(tick >> 3) % ARENA_ROLL.length] : 1 + (tick >> 3) % (ITEM.length - 1)) : k.item, odd = !!world.arena && !!GEAR[it];
  if (it !== S.item) { if (!roll) S.show = t; S.item = it; } const has = it > 0, three = has && !roll && it === 6 && !odd; H.visible = has && !three; orbit.visible = three;
  const pop = roll ? 0.8 : live ? easeBack((t - S.show) / 0.3) : 1;
  if (H.visible) {
    const mesh = bonusGeo(odd ? GEAR[it] : HELD[it]); if (model.geometry !== mesh) model.geometry = mesh;
    H.position.set(-1.16, 1.7 + 0.06 * Math.sin(t * 3.1), -0.3); H.rotation.set(0.12, roll ? t * 9 : Math.sin(t * 1.7) * 0.5, 0.08 * Math.sin(t * 2.3)); H.scale.setScalar(0.62 * pop);
  }
  if (three) { const n = k.charges || 3; orbit.children.forEach((c, i) => { c.visible = i < n; const a = t * 2.4 + i / n * TAU; c.position.set(Math.sin(a) * 1.42, 0.95 + 0.12 * Math.sin(t * 4 + i * 2), Math.cos(a) * 1.42); c.rotation.set(0.3, a, 0.35); c.scale.setScalar(0.5 * pop); }); }
}
export function poseFlame(m, k, time, speed, live, i) {
  const F = m.flame; F.visible = k.boostT > 0; if (!F.visible) return; const U = F.material.uniforms; U.uT.value = live ? time : 0; U.uP.value = (0.8 + 0.42 * speed + (live ? 0.1 * Math.sin(time * 39 + i) : 0)) * clamp(k.boostT * 5, 0.05, 1); U.uA.value = clamp(k.boostT * 6, 0, 1);
}

// vzory všech věcí, které vzniknou až za jízdy (příprava při nahrávání)
export const bonusSamples = (arena) => [...HELD.filter(Boolean), ...(arena ? ['prisavka', 'led', 'kobliha', 'bomba'] : []), 'past', 'naboj0', 'naboj1', 'naboj2', 'behoun'].map((n) => new THREE.Mesh(bonusGeo(n), bonusMat(n === 'behoun')));

// ---------- události ----------
const THREADS = 6, KNOTS = 44, CREAM = [0xffffff, 0xfff0f5, 0xffb3cf], YARN = [0x8f5cf6, 0xbd9aff, 0x7440dc], SYRUP = [0xffa51a, 0xf07f06, 0xffc861], PARTY = [0xff4f9a, 0x38c6f4, 0xffc414, 0x5fd068, 0x9a6bff, 0xffffff];
const pick = (a) => a[(rnd() * a.length) | 0];
export class BonusFx {
  constructor(scene, world, low = false) {
    this.world = world; this.low = low; this.p = new Particles(scene, low ? 260 : 720); this.last = -1; this.beat = 0; this.karts = world.karts.map(() => ({})); this.boxes = new Float32Array(world.items.boxes.length); this.fish = new Float32Array(world.items.fish.length); this.ents = new Map(); this.threads = new Map();
    const g = this.gThread = new THREE.BufferGeometry(); this.tp = new THREE.BufferAttribute(new Float32Array(THREADS * KNOTS * 6), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.tp); const idx = [];
    for (let t = 0; t < THREADS; t++) for (let i = 0; i < KNOTS - 1; i++) { const a = (t * KNOTS + i) * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setIndex(idx);
    this.tc = new THREE.BufferAttribute(new Float32Array(this.tp.array.length), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('color', this.tc);
    this.thread = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); this.thread.frustumCulled = false; this.thread.visible = false; scene.add(this.thread);
    this.waves = world.arena ? [0, 1, 2].map(() => { const m = surge(); m.material.uniforms.uTint.value.set(0x20ffc0); scene.add(m); return m; }) : []; this.seen = new WeakSet();
  }
  // rozprsknutí: n kusů druhu kind do všech stran s rychlostí v
  burst(kind, x, y, z, n, v, life, size, colors, { up = 0.7, g = 9, add = 0, spin = 6, vx = 0, vz = 0 } = {}) {
    if (this.low) n = Math.ceil(n * 0.45);
    for (let i = 0; i < n; i++) { const a = (i + rnd()) / n * TAU, e = (rnd() * 1.2 - 0.25) * up + 0.15, s = v * (0.5 + 0.7 * rnd()); this.p.put(kind, x, y, z, Math.sin(a) * s + vx, e * v + s * 0.25, Math.cos(a) * s + vz, life * (0.65 + 0.5 * rnd()), size * (0.7 + 0.6 * rnd()), Array.isArray(colors) ? pick(colors) : colors, g, add, (rnd() - 0.5) * spin * 2); }
  }
  flash(x, y, z, size, color, life = 0.3) { this.p.put(GLOW, x, y, z, 0, 0, 0, life, size, color, 0, 0.55); this.p.put(RING, x, y - 0.5, z, 0, 0, 0, life * 1.6, size * 1.35, color, 0, 0.15); }
  sync() { const w = this.world; w.items.boxes.forEach((b, i) => { this.boxes[i] = b.t; }); w.items.fish.forEach((f, i) => { this.fish[i] = f.t; }); this.ents.clear(); for (const e of w.items.ents) this.ents.set(e, 1); w.karts.forEach((k, i) => Object.assign(this.karts[i], this.note(k))); }
  note(k) { return { spin: k.spinT || 0, shield: k.shield || 0, block: k.blockT || 0, item: k.item, itemT: k.itemT || 0, boost: k.boostT || 0, wave: k.waveT || 0, syrup: k.syrupT || 0, magnet: k.magnetT || 0, grip: k.gripT || 0 }; }
  // cars = modely aut (poloha po vyhlazení), time = plynulý čas snímku
  frame(cars, time, live) {
    const w = this.world, I = w.items, p = this.p; p.frame(time);
    if (this.last < 0 || time < this.last - 0.001 || time > this.last + 1.5) { p.clear(); this.threads.clear(); this.thread.visible = false; this.sync(); this.last = time; return; }
    const pulse = time - this.beat >= 0.03; if (pulse) this.beat = time; this.last = time;
    const eyes = w.karts.slice(0, Math.max(1, w.humans || 1)), near = (x, z, d = 85) => eyes.some((k) => (k.x - x) ** 2 + (k.z - z) ** 2 < d * d);
    // krabice a rybičky
    I.boxes.forEach((b, i) => { const old = this.boxes[i]; this.boxes[i] = b.t; if (!(b.t > 0 && old <= 0) || !near(b.x, b.z)) return; const c = GIFT_COL[i % 4], y = b.y + 1.2, by = this.taker(b); this.flash(b.x, y, b.z, 2.3, c); const v = { up: 0.9, g: 8, vx: by.x * 0.55, vz: by.z * 0.55 }; this.burst(CONFETTI, b.x, y, b.z, 22, 6, 1, 0.17, PARTY, v); this.burst(STAR, b.x, y, b.z, 7, 5, 0.8, 0.3, [c, 0xffe27a], v); });
    I.fish.forEach((f, i) => { const old = this.fish[i]; this.fish[i] = f.t; if (!(f.t > 0 && old <= 0) || !near(f.x, f.z, 45)) return; const v = this.taker(f); this.burst(SPARK, f.x, f.y + 0.9, f.z, 5, 2.5, 0.45, 0.34, [0xffc23c, 0xfff1b0], { g: 0, add: 0.4, vx: v.x * 0.8, vz: v.z * 0.8 }); });
    // pasti a střely: vznik a zánik
    const gone = []; for (const [e] of this.ents) if (!I.ents.includes(e)) { gone.push(e); this.ents.delete(e); }
    for (const e of I.ents) {
      const old = this.ents.get(e), y = e.y, seen = near(e.x, e.z);
      if (old === undefined && seen && !gear[e.weapon]) { if (e.type === 'pud') { this.p.put(RING, e.x, y + 0.4, e.z, 0, 0, 0, 0.4, 2, 0xffc3da, 0, 0.1); this.burst(CRUMB, e.x, y + 0.3, e.z, 9, 3.5, 0.6, 0.15, CREAM); } else if (e.type === 'ball') this.flash(e.x, y + 0.7, e.z, 1.7, 0xb48cff, 0.25); }
      this.ents.set(e, 1);
    }
    for (const e of gone) if (near(e.x, e.z) && !gear[e.weapon]) { if (e.type === 'pud') this.burst(CRUMB, e.x, e.y + 0.5, e.z, 18, 6, 0.75, 0.2, CREAM); else if (e.type === 'ball') { this.flash(e.x, e.y + 0.7, e.z, 1.9, 0xa678ff); this.burst(CONFETTI, e.x, e.y + 0.7, e.z, 16, 6, 0.8, 0.13, YARN); } }
    this.threadFrame(time, near); if (w.arena) this.arenaFrame(time, near, pulse, live);
    w.karts.forEach((k, i) => {
      const o = this.karts[i], n = this.note(k); this.karts[i] = n; const g = cars[i]?.g; if (!g || !near(k.x, k.z) || k.out) return;
      const { x, y, z } = g.position, fx = Math.sin(cars[i].yaw), fz = Math.cos(cars[i].yaw), vx = k.vx * 0.85, vz = k.vz * 0.85, at = { vx, vz };
      if (n.spin > 0 && !(o.spin > 0)) { this.flash(x, y + 1, z, 3, 0xffe27a, 0.34); this.burst(STAR, x, y + 1.1, z, 14, 7, 0.9, 0.42, [0xffd23c, 0xffffff, 0xff7fb4], at); this.burst(CRUMB, x, y + 0.8, z, 12, 6, 0.8, 0.16, [0xffc27a, 0xfff2d8, 0xff8fb8], at); }
      const saved = (o.shield > 0.05 && !n.shield && !k.immune) || (n.block > 0 && !o.block); if (saved) { this.flash(x, y + 1, z, 3.6, 0x8fe3ff); this.burst(CONFETTI, x, y + 1, z, 24, 8, 0.8, 0.2, [0xff5fa2, 0xffffff, 0x45cdf5], at); this.burst(SPARK, x, y + 1.1, z, 8, 6, 0.5, 0.6, 0xffffff, { ...at, add: 0.5, g: 0 }); }
      if (n.shield > 0 && !o.shield) this.burst(SPARK, x, y + 1, z, 9, 4, 0.5, 0.5, [0xffffff, 0x8fe3ff, 0xffa3cb], { ...at, add: 0.4, g: 0 });
      if (n.boost > o.boost + 0.25) { this.p.put(RING, x - fx * 1.2, y + 0.7, z - fz * 1.2, vx * 0.5, 0, vz * 0.5, 0.36, 2.6, 0xffb13c, 0, 0.35); this.burst(STAR, x - fx, y + 0.6, z - fz, 7, 5, 0.6, 0.24, [0xffd23c, 0xff7a1c], { vx: vx * 0.4, vz: vz * 0.4 }); }
      if (n.wave > 0 && !(o.wave > 0)) { this.flash(x, y + 0.6, z, 3.4, 0x6fe9ff); this.burst(CRUMB, x, y + 0.5, z, 30, 19, 0.75, 0.2, [0xffffff, 0x9ff2ff, 0x38c6f4], { up: 0.32, g: 14 }); }
      if (n.syrup > o.syrup) { this.flash(x, y + 1, z, 2.8, 0xffb13c); this.burst(CRUMB, x, y + 2.6, z, 18, 4, 0.7, 0.18, SYRUP, at); }
      if (n.magnet > o.magnet) this.flash(x, y + 1.5, z, 2.2, 0xff5a72); if (n.grip > o.grip) this.burst(CRUMB, x, y + 0.3, z, 14, 5, 0.6, 0.17, [0x5dea7c, 0xb6ff9a], at);
      if (n.item > 0 && o.itemT > 0 && !(n.itemT > 0)) this.burst(SPARK, x - 1.35 * fz * -1, y + 2.1, z - 1.35 * fx, 6, 2.2, 0.45, 0.42, [0xffffff, 0xffe27a], { ...at, g: 0, add: 0.4 });
      if (!pulse || !live || this.low && w.tick & 1) return;
      if (n.spin > 0) { const a = time * 9; for (const s of [0, 2.1, 4.2]) p.put(STAR, x + Math.sin(a + s) * 1.1, y + 2.45, z + Math.cos(a + s) * 1.1, k.vx, 0, k.vz, 0.26, 0.3, s ? 0xffd23c : 0xffffff, 0, 0, 3); }
      if (n.boost > 0 && near(x, z, 50)) { const s = rnd() < 0.5 ? -1 : 1, b = 1.6 + rnd(); p.put(CRUMB, x - fx * b + s * fz * 0.4, y + 0.65, z - fz * b - s * fx * 0.4, vx * 0.45 + (rnd() - 0.5) * 2, 1.5 + rnd() * 2, vz * 0.45 + (rnd() - 0.5) * 2, 0.45, 0.1 + 0.08 * rnd(), pick([0xffd23c, 0xff8c1c, 0xff4f7a]), 5, 0.25);
        if (i < eyes.length) { const q = rnd() < 0.5 ? -1 : 1, r = 2.4 + rnd() * 2.6; p.put(STREAK, x + fx * 9 + q * fz * r, y + 0.5 + rnd() * 2.6, z + fz * 9 - q * fx * r, -k.vx * 0.35, 0, -k.vz * 0.35, 0.34, 0.11, 0xffffff, 0, 0.35); } }
      if (n.grip > 0 && k.ground && Math.abs(k.vf) > 4) { const s = rnd() < 0.5 ? -1 : 1; p.put(CRUMB, x - fx * 0.9 + s * fz * 0.95, y + 0.2, z - fz * 0.9 - s * fx * 0.95, vx * 0.35 + s * fz * 1.5, 1.8 + rnd() * 1.6, vz * 0.35 - s * fx * 1.5, 0.45, 0.13, pick([0x4be06e, 0xb6ff9a]), 11, 0.1); }
      if (n.syrup > 0) for (const q of [0, 1]) p.put(q ? STREAK : CRUMB, x + (rnd() - 0.5) * 1.9 + k.vx * 0.05, y + 3.1, z + (rnd() - 0.5) * 1.9 + k.vz * 0.05, vx * 1.1, -4 - rnd() * 3, vz * 1.1, 0.42, q ? 0.16 : 0.13, pick(SYRUP), 9, 0.1);
      if (n.magnet > 0) { const a = rnd() * TAU, r = 4.5; p.put(SPARK, x + Math.sin(a) * r, y + 0.5 + rnd() * 1.4, z + Math.cos(a) * r, vx * 1.25 - Math.sin(a) * 9, 0.6, vz * 1.25 - Math.cos(a) * 9, 0.42, 0.34, pick([0xff5a72, 0x6fd6ff, 0xffffff]), 0, 0.35); }
    });
  }
  // aréna: vlny, výbuchy a zásahy (arena.fx) a stopy za střelami
  arenaFrame(time, near, pulse, live) {
    const w = this.world, p = this.p; for (const m of this.waves) m.visible = false; let n = 0;
    for (const e of w.arena.fx || []) {
      const fresh = !this.seen.has(e), y = e.y; if (fresh) this.seen.add(e);
      if (e.weapon === 7 || e.weapon === 5) { const u = e.t / 0.65, m = this.waves[n]; if (u < 1 && m) { n++; const U = m.material.uniforms, inside = e.weapon === 5; m.visible = true; m.position.set(e.x, y + 0.06, e.z); U.uTint.value.set(inside ? 0xb04dff : 0x18e8b0); U.uR.value = inside ? Math.max(0.6, e.r * (1 - u) ** 1.3) : e.r * (1 - (1 - u) ** 2); U.uA.value = Math.min(1, (1 - u) * 2.2) * (inside ? Math.min(1, u * 6) : 1); U.uT.value = time; } }
      if (!fresh || !near(e.x, e.z, 110)) continue;
      if (e.weapon === 7) { this.flash(e.x, y + 0.7, e.z, 4, 0x71ffd5); this.burst(CRUMB, e.x, y + 0.6, e.z, 26, 24, 0.7, 0.24, [0xffffff, 0x71ffd5, 0x18c8a0], { up: 0.3, g: 14 }); }
      else if (e.weapon === 5) { this.flash(e.x, y + 0.9, e.z, 3.5, 0xc77dff); for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, r = e.r * (0.55 + 0.45 * rnd()); p.put(STREAK, e.x + Math.sin(a) * r, y + 0.6 + rnd() * 2, e.z + Math.cos(a) * r, -Math.sin(a) * r * 2.6, 0, -Math.cos(a) * r * 2.6, 0.6, 0.3, pick([0xc77dff, 0xff5fd0, 0xffffff]), 0, 0.3); } }
      else if (e.weapon === 10) { this.flash(e.x, y + 1.4, e.z, 9, 0xffb13c, 0.45); p.put(RING, e.x, y + 0.5, e.z, 0, 0, 0, 0.6, e.r, 0xff7a2c, 0, 0.1); this.burst(CRUMB, e.x, y + 1, e.z, 34, 15, 1.1, 0.42, [0x4a2416, 0x7a3d1f, 0xff4f86, 0xffc414], { up: 0.9, g: 16 }); this.burst(STREAK, e.x, y + 1, e.z, 20, 26, 0.5, 0.36, [0xffd23c, 0xff8c1c], { up: 0.6, g: 6, add: 0.4 }); }
      else { this.flash(e.x, y + 1, e.z, e.r * 0.7, e.color, 0.35); this.burst(CONFETTI, e.x, y + 1.6, e.z, 24, 8, 0.9, 0.2, [e.color, 0xffffff, 0xffe27a]); this.burst(STAR, e.x, y + 1.3, e.z, 8, 6, 0.7, 0.36, [0xffd23c, e.color]); }
    }
    if (!pulse) return;
    for (const e of w.items.ents) {
      if (!near(e.x, e.z)) continue; const y = e.y + 1;
      if (e.weapon === 8) { p.put(SPARK, e.x + (rnd() - 0.5), y + (rnd() - 0.5), e.z + (rnd() - 0.5), 0, 0.4, 0, 0.5, 0.5, 0xd8fbff, 0, 0.4); p.put(GLOW, e.x, y, e.z, 0, 0, 0, 0.32, 0.9, 0x6edcff, 0, 0.3); }
      else if (e.weapon === 9) p.put(CONFETTI, e.x + (rnd() - 0.5) * 2.4, y + 1 + rnd(), e.z + (rnd() - 0.5) * 2.4, e.vx * 0.2, 1.5, e.vz * 0.2, 0.7, 0.17, pick(PARTY), 9);
      else if (e.type === 'mine') { const q = 1 - e.life / 2; p.put(SPARK, e.x + 0.34, e.y + 2, e.z, (rnd() - 0.5) * 3, 1 + rnd() * 2, (rnd() - 0.5) * 3, 0.35, 0.34 + 0.3 * q, pick([0xffe27a, 0xffa51a]), 5, 0.5); if (time - (e.fxRing || 0) > 0.42 - 0.26 * q) { e.fxRing = time; p.put(RING, e.x, e.y + 0.25, e.z, 0, 0, 0, 0.5, 14, q > 0.6 ? 0xff3d3d : 0xffa51a, 0, 0); } }
    }
    if (live) for (const k of w.karts) if (k.slowIce > 0 && !k.out && near(k.x, k.z)) p.put(rnd() < 0.5 ? SPARK : GLOW, k.x + (rnd() - 0.5) * 2, k.y + 0.4 + rnd() * 1.4, k.z + (rnd() - 0.5) * 2, 0, 0.7, 0, 0.6, 0.42, 0xbff4ff, 0, 0.25);
  }
  taker(o) { let b = null, d = 200; for (const k of this.world.karts) { const q = (k.x - o.x) ** 2 + (k.z - o.z) ** 2; if (q < d) { d = q; b = k; } } return { x: b ? b.vx : 0, z: b ? b.vz : 0 }; }
  // vlákno, které se za klubíčkem odvíjí po trati; po zásahu se od začátku smotá
  threadFrame(time, near) {
    for (const e of this.world.items.ents) if (e.type === 'ball' && (!gear[e.weapon] || e.weapon === 6) && this.threads.size < THREADS && !this.threads.has(e) && near(e.x, e.z)) this.threads.set(e, { pts: [], dead: 0 });
    if (!this.threads.size) { this.thread.visible = false; return; }
    const A = this.tp.array, B = this.tc.array; A.fill(0); let n = 0;
    for (const [e, t] of this.threads) {
      const own = e.weapon === 6 && this.world.karts[e.owner]; if (own) { if (!this.world.items.ents.includes(e)) { this.threads.delete(e); continue; } t.pts = [{ x: own.x, y: own.y + 1, z: own.z }, { x: e.x, y: e.y + 1, z: e.z }]; }
      if (!this.world.items.ents.includes(e)) t.dead ||= time; const P = t.pts, L = P[P.length - 1];
      if (own) { /* lano je stále napnuté */ } else if (!t.dead && (!L || (L.x - e.x) ** 2 + (L.z - e.z) ** 2 > 0.8)) { P.push({ x: e.x, y: e.y + 0.09, z: e.z }); if (P.length > KNOTS - 1) P.shift(); } else if (t.dead) P.splice(0, 3);
      if (P.length < 2) { if (t.dead) this.threads.delete(e); continue; }
      C.set(own ? 0xff5a4a : 0x9d70fb); for (let i = n * KNOTS * 2; i < (n + 1) * KNOTS * 2; i++) C.toArray(B, i * 3);
      const pts = t.dead || own ? P : [...P, { x: e.x, y: e.y + 0.09, z: e.z }]; let j = n * KNOTS * 6;
      for (let i = 0; i < KNOTS; i++) { const c = pts[Math.min(i, pts.length - 1)], a = pts[Math.max(0, Math.min(i, pts.length - 1) - 1)], b = pts[Math.min(i + 1, pts.length - 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, h = 0.075, q = 0.16 * Math.sin(c.x * 1.7 + c.z * 1.3), cx = c.x + dz / l * q, cz = c.z - dx / l * q; A[j++] = cx + dz / l * h; A[j++] = c.y; A[j++] = cz - dx / l * h; A[j++] = cx - dz / l * h; A[j++] = c.y + 0.03; A[j++] = cz + dx / l * h; }
      n++;
    }
    this.tp.needsUpdate = this.tc.needsUpdate = true; this.thread.visible = n > 0; this.gThread.setDrawRange(0, n * (KNOTS - 1) * 6);
  }
  dispose() { for (const m of this.waves) { m.removeFromParent(); m.material.dispose(); } this.p.dispose(); this.thread.removeFromParent(); this.gThread.dispose(); this.thread.material.dispose(); }
}
