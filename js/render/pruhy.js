// Vzhled světelných pruhů na starších tratích: tři pásy z tvrzeného cukru zapuštěné do silnice a návěstní brána před nimi.
// Stav bere z js/sim/pruhy.js, takže vždy svítí právě ten pruh, který zrychluje.
import * as THREE from 'three';
import { compileLanes } from '../sim/pruhy.js';
import { laneState, laneMid, laneWidth } from '../sim/velryba.js';
import { DECO } from '../sim/track.js';

// barvy tří pruhů zleva a barva konstrukce brány
const LOOK = {
  'piskotova-louka': [[0xff5f8a, 0xffd23c, 0x5fd86a], 0xf6e3c2], 'bonbonove-mesto': [[0xff4fd8, 0x3fe0ff, 0xb98bff], 0x3a3170],
  'cokoladova-sopka': [[0xff7a1c, 0xffc02e, 0xff4a30], 0x3a1a12], 'cokoladova-spirala': [[0xffa83c, 0xff6fa8, 0x6fe3d0], 0x5a2f1c],
  'cokoladovy-kanon': [[0xffc04a, 0x4fd9c0, 0xff7d4a], 0x5b2f1a], 'cukrova-hora': [[0x35c8ff, 0xff7fd0, 0x9d8bff], 0xe8f4ff],
  'cukrova-vata': [[0xff6fb8, 0x7fd8ff, 0xfff07a], 0xfff0f8], 'malinovy-motyl': [[0xff3f7a, 0xc66bff, 0xffa53c], 0xffe2ec],
  'pernikove-mestecko': [[0xff4a3a, 0xffd55a, 0x57d060], 0x7a4020],
};
export function buildLanes(track, quality) {
  const M = compileLanes(track); if (!M) return null; const low = quality === 'low', r = track.main;
  const [cols, frame] = LOOK[track.id] || LOOK['piskotova-louka'], group = new THREE.Group(); group.name = 'Světelné pruhy';
  const state = { value: new THREE.Vector4(0, 1, 0, 0) }, clock = { value: 0 }, uCol = { value: cols.map((h) => new THREE.Color(h)) };
  const strips = stripMaterial(low, state, clock, uCol), gate = gateMaterial(state, clock, uCol, frame);
  for (const b of M.belts) {
    const pos = [], uv = [], i0 = r.index(b.a), i1 = r.index(b.b), P = (i, d, h) => [r.px[i] + r.rx[i] * d + r.nx[i] * h, r.py[i] + r.ry[i] * d + r.ny[i] * h, r.pz[i] + r.rz[i] * d + r.nz[i] * h];
    for (let i = i0; i < i1; i++) for (let l = 0; l < b.n; l++) {
      const V = (q, f) => { const hw = r.hw[q]; pos.push(...P(q, laneMid(b, l, hw) + (f - .5) * (laneWidth(b, hw) - .36), .045)); uv.push(r.s[q], l + f * .998, r.s[q] - b.a, b.b - r.s[q]); };
      V(i, 0); V(i, 1); V(i + 1, 1); V(i, 0); V(i + 1, 1); V(i + 1, 0);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('pas', new THREE.Float32BufferAttribute(uv, 4));
    const m = new THREE.Mesh(g, strips); m.name = 'Světelný pruh'; m.renderOrder = 2; group.add(m);
    if (r.deco[i0] !== DECO.tunnel) group.add(portal(r, i0, b, gate, low));
  }
  group.userData.tick = (time) => { const q = laneState(M.belts[0], time); state.value.set(q.lane, q.next, q.on, q.warning ? 1 : 0); clock.value = time; };
  group.userData.tick(0); return group;
}
// brána: dva sloupky mimo silnici, nosník a nad každým pruhem tři svítilny
function portal(r, i, b, mat, low) {
  const parts = [], add = (g, lane) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count; q.setAttribute('pruh', new THREE.Float32BufferAttribute(new Float32Array(n).fill(lane), 1)); parts.push(q); };
  const hw = r.hw[i], x = hw + 1.5, H = 6.4, seg = low ? 8 : 14;
  for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(.34, .42, H + 6, seg).translate(s * x, H / 2 - 3, 0), -1); add(new THREE.SphereGeometry(.62, seg, 8).translate(s * x, H + .25, 0), -2); }
  add(new THREE.CylinderGeometry(.26, .26, x * 2, seg).rotateZ(Math.PI / 2).translate(0, H, 0), -1);
  for (let l = 0; l < b.n; l++) { const c = laneMid(b, l, hw), w = laneWidth(b, hw) * .84;
    add(new THREE.CapsuleGeometry(.72, w - 1.4, 4, seg).rotateZ(Math.PI / 2).scale(1, 1, .5).translate(c, H - .15, 0), -1);
    for (const q of [-1, 0, 1]) add(new THREE.SphereGeometry(.54, seg, 8).scale(1, 1, .6).translate(c + q * w * .29, H - .15, -.3), l); }
  const n = parts.reduce((a, p) => a + p.attributes.position.count, 0), g = new THREE.BufferGeometry();
  for (const [k, size] of [['position', 3], ['normal', 3], ['pruh', 1]]) { const a = new Float32Array(n * size); let o = 0; for (const p of parts) { a.set(p.attributes[k].array, o); o += p.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, size)); }
  // místní osy: x = doprava po silnici, y = vzhůru, z = po směru jízdy
  const X = new THREE.Vector3(-r.tz[i], 0, r.tx[i]).normalize(); if (X.x * r.rx[i] + X.z * r.rz[i] < 0) X.negate(); const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(r.tx[i], 0, r.tz[i]).normalize();
  const m = new THREE.Mesh(g, mat), B = new THREE.Matrix4().makeBasis(X, Y, Z); if (B.determinant() < 0) { const a = g.attributes.position.array, c = g.attributes.normal.array; for (let k = 0; k < a.length; k += 3) { a[k] *= -1; c[k] *= -1; } B.makeBasis(X.negate(), Y, Z); }
  B.setPosition(r.px[i], r.py[i], r.pz[i]); m.applyMatrix4(B); m.name = 'Brána pruhů'; m.castShadow = true; return m;
}
const HEAD = 'uniform vec4 uState; uniform float uClock; uniform vec3 uCol[3];\n';
const LIT = (l) => `vec3 c=${l}<.5?uCol[0]:${l}<1.5?uCol[1]:uCol[2]; float on=abs(${l}-uState.x)<.5?uState.z:0., soon=abs(${l}-uState.y)<.5&&uState.w>.5?step(.5,fract(uClock*4.5)):0., lit=max(on,soon*.6);`;
function stripMaterial(low, state, clock, uCol) {
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => 'svetelne-pruhy-2' + low;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uState: state, uClock: clock, uCol });
    s.vertexShader = 'attribute vec4 pas; varying vec4 vPas; varying vec3 vEye;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPas=pas; vEye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = 'varying vec4 vPas; varying vec3 vEye;\n' + HEAD + s.fragmentShader.replace('#include <color_fragment>', `
      float ln=floor(vPas.y+.001), x=vPas.y-ln, u=abs(x-.5)*2.; ${LIT('ln')}
      float w=max(.02,fwidth(vPas.x)*.22), ar=fract((vPas.x+u*2.1)/6.-uClock*2.1*step(.02,on)), arrow=smoothstep(0.,w,ar)*(1.-smoothstep(.36,.36+w,ar))*(1.-smoothstep(.70,.78,u));
      float far=1.-smoothstep(.10,.30,w); arrow=mix(.30*(1.-smoothstep(.70,.78,u)),arrow,far);
      float rim=smoothstep(.86,.92,u)*(1.-smoothstep(.97,1.,u)), bev=smoothstep(.24,.36,ar)*arrow*far;
      // cukrové sklo: jemné žilky a lom světla podle úhlu pohledu
      float vein=.5+.5*sin(vPas.x*1.7+sin(vPas.x*.6+x*9.)*1.6+x*5.), nv=clamp(vEye.y/max(length(vEye),.01),0.,1.), fr=pow(1.-nv,3.);
      float run=pow(.5+.5*sin(vPas.x*.30-uClock*10.),4.)*on;
      vec3 col=c*(.30+.10*vein+.30*lit)+c*run*.45; col=mix(col,mix(c*1.05,vec3(1.,.98,.92),.22+.62*lit),arrow*(.34+.60*lit)); col+=bev*(.05+.22*lit);
      col=mix(col,mix(c,vec3(1.,.97,.9),.30+.35*lit),rim*.9); col+=vec3(1.,.92,.84)*fr*.10;
      float ends=smoothstep(0.,1.2,vPas.z)*smoothstep(0.,1.2,vPas.w);
      diffuseColor=vec4(col,ends*(1.-smoothstep(.985,1.,u))*clamp(.40+.42*lit+.20*arrow+.40*rim,0.,.94));`); };
  return m;
}
function gateMaterial(state, clock, uCol, frame) {
  const m = new THREE.MeshPhongMaterial({ color: frame, shininess: 50, specular: 0x55504a });
  m.customProgramCacheKey = () => 'svetelne-pruhy-brana-1';
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uState: state, uClock: clock, uCol });
    s.vertexShader = 'attribute float pruh; varying float vPruh; varying vec3 vMist;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPruh=pruh; vMist=position;');
    s.fragmentShader = 'varying float vPruh; varying vec3 vMist;\n' + HEAD + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 lamp=vec3(0.); if(vPruh>-.5){ ${LIT('vPruh')} diffuseColor.rgb=c*.35; lamp=mix(c*.10,mix(c,vec3(1.),.25)*1.5,lit); }
        else if(vPruh<-1.5) diffuseColor.rgb=uCol[1];
        else { float q=fract((vMist.y+vMist.x)*.55), e=fwidth((vMist.y+vMist.x)*.55); diffuseColor.rgb=mix(diffuseColor.rgb,uCol[0],.85*smoothstep(.5-e,.5+e,q)*(1.-smoothstep(1.-e,1.,q))); }`)
      .replace('#include <opaque_fragment>', 'outgoingLight+=lamp;\n#include <opaque_fragment>'); };
  return m;
}
