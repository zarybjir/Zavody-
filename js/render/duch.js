// ---------- Duch v časovce: průsvitné auto z cukrového skla ----------
// Celé auto má jediný shader v barvě ducha. Těsně před kamerou zmizí, aby nezakrývalo cestu, a do hry nijak nezasahuje.
import * as THREE from 'three';
import { angDiff } from '../core/util.js';

const O = {}, UP = new THREE.Vector3(), F = new THREE.Vector3(), LEFT = new THREE.Vector3(), M = new THREE.Matrix4(), SCALE = new THREE.Vector3();

function glass(color) {
  return new THREE.ShaderMaterial({ name: 'duch', transparent: true, uniforms: { tint: { value: new THREE.Color(color) }, uFade: { value: 1 }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vE; varying float vY; varying float vD;
      void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vE=-p.xyz; vD=-p.z; vY=(modelMatrix*vec4(position,1.)).y; gl_Position=projectionMatrix*p; }`,
    fragmentShader: `uniform vec3 tint; uniform float uFade; uniform float uTime; varying vec3 vN; varying vec3 vE; varying float vY; varying float vD;
      void main(){ vec3 n=normalize(vN), e=normalize(vE); float f=abs(dot(n,e)), rim=pow(1.-f,2.2), sky=.62+.38*n.y;
        float spec=pow(max(0.,dot(n,normalize(e+vec3(.3,.8,.4)))),34.), wave=.5+.5*sin(vY*9.-uTime*3.2);
        vec3 c=tint*(.22+.72*sky)+mix(tint,vec3(1.),.75)*(rim*.6+spec*.7)+tint*wave*.12;
        float a=(.60+.36*rim+.3*spec)*uFade*smoothstep(3.,7.5,vD); if(a<.02)discard;
        gl_FragColor=vec4(c,min(a,.96));
        #include <colorspace_fragment>
      }` });
}
// cedulka nad duchem
function label(text, color) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 256; c.height = 72; const g = c.getContext('2d'); if (!g) return null;
  g.fillStyle = 'rgba(43,22,42,.86)'; g.beginPath(); g.roundRect(4, 4, 248, 64, 32); g.fill(); g.lineWidth = 5; g.strokeStyle = '#' + new THREE.Color(color).getHexString(); g.stroke();
  g.fillStyle = '#fff'; g.font = "bold 40px 'Baloo 2', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 39);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false })); s.renderOrder = 8; return s;
}

export class GhostView {
  // build = výroba auta (buildKart), look = vzhled jezdce
  constructor(scene, ghost, build, look, scale) {
    this.ghost = ghost; this.scene = scene; this.spin = 0; this.mat = glass(ghost.color);
    const m = this.model = build(look, ghost.car, false, true), keep = m.g; this.g = keep;
    for (const o of [m.bubble, m.magnet, m.grip, m.wave, m.held, m.orbit, m.cloud, m.frost, m.flame, m.brakeLight, m.scarf, ...m.sparks, ...m.stars]) o?.removeFromParent();
    const parts = []; keep.traverse((o) => { if (!o.isMesh) return; parts.push(o); o.material = this.mat; o.castShadow = o.receiveShadow = false; o.userData.shared = true; o.renderOrder = 4; });
    // nejdřív jen hloubka celého auta, aby sklem neprosvítaly vnitřní díly
    this.depth = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true }); for (const o of parts) { const d = new THREE.Mesh(o.geometry, this.depth); d.userData.shared = true; d.renderOrder = 3; o.add(d); }
    this.tag = label(ghost.name, ghost.color); if (this.tag) { this.tag.scale.set(2.5, 0.7, 1); scene.add(this.tag); }
    keep.visible = false; keep.scale.copy(SCALE.setScalar(scale)); scene.add(keep);
  }
  frame(t, dt, eye, time) {
    const { ghost, g, model } = this, q = t >= -3 && ghost.run.pose(Math.max(0, t), O), end = ghost.time || Infinity;
    const fade = q && !q.hidden ? Math.max(0, Math.min(1, (end + 1 - t) * 1.2)) : 0; g.visible = fade > 0.01; if (this.tag) this.tag.visible = g.visible; if (!g.visible) return;
    if (q.glide) UP.set(0, 1, 0); else UP.set(q.nx, q.ny, q.nz).normalize();
    F.set(Math.sin(q.yaw), 0, Math.cos(q.yaw)); F.addScaledVector(UP, -UP.dot(F)).normalize(); LEFT.crossVectors(UP, F);
    g.quaternion.setFromRotationMatrix(M.makeBasis(LEFT, UP, F)); g.position.set(q.x, q.y, q.z);
    model.wing.visible = q.glide; this.spin = (this.spin + q.v * dt / 0.395) % (Math.PI * 2);
    const turn = this.yaw === undefined || !dt ? 0 : Math.max(-0.4, Math.min(0.4, angDiff(this.yaw, q.yaw) / dt * 0.25)); this.yaw = q.yaw;
    for (const w of model.wheels) { w.w.rotation.x = this.spin; if (w.front) w.piv.rotation.y += (turn - w.piv.rotation.y) * Math.min(1, dt * 8); }
    this.mat.uniforms.uFade.value = fade; this.mat.uniforms.uTime.value = time;
    if (this.tag) { const d = Math.hypot(eye.x - q.x, eye.y - q.y, eye.z - q.z), k = Math.max(0.8, Math.min(5, d / 16)); this.tag.position.set(q.x, q.y + 2.9 + k * 0.35, q.z); this.tag.scale.set(2.5 * k, 0.7 * k, 1); this.tag.material.opacity = fade * Math.max(0, Math.min(1, (d - 5) / 4)); }
  }
  dispose() {
    this.g.removeFromParent(); this.mat.dispose(); this.depth.dispose(); if (this.tag) { this.tag.removeFromParent(); this.tag.material.map.dispose(); this.tag.material.dispose(); }
  }
}
