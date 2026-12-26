// ---------- Výzdoba dlouhých mostů na starších tratích ----------
// Po obou stranách mostu stojí za zábradlím sloupky s pohyblivou ozdobou podle tématu trati a mezi nimi visí světelné řetězy.
// Výzdoba je rozdělená na úseky po CHUNK metrech: mimo záběr se nekreslí, vzdálené ozdoby mají úspornější síť. Pohyb počítá grafická karta z času trati.
import * as THREE from 'three';
import { EDGE, DECO } from '../sim/track.js';
import { compileLanes } from '../sim/pruhy.js';
import { landmarkS } from './course-landmarks.js';

const PALE = new THREE.Color(0xffe6f3);
const V = (x, y, z) => new THREE.Vector3(x, y, z), COL = new THREE.Color();
// skládání sítě: barva a údaj pohyb = [druh, síla světla, rameno]; druhy: 0 nic, 1 křídlo, 2 vznášení, 3 otáčení kolem svislé osy, 4 kotouč, 5 plamen
class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; }
  add(g, color, kind = 0, glow = 0, arm = 0) {
    const q = g.index ? g.toNonIndexed() : g; if (!q.attributes.normal) q.computeVertexNormals(); const P = q.attributes.position, N = q.attributes.normal;
    for (let i = 0; i < P.count; i++) { const c = typeof color === 'function' ? color(P.getX(i), P.getY(i), P.getZ(i), i) : color; COL.set(c); this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.c.push(COL.r, COL.g, COL.b); this.m.push(kind, glow, arm); }
    return this;
  }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c], ['pohyb', this.m]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g; }
}
const ball = (r, d, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, d, Math.ceil(d * .7)).scale(sx, sy, sz).translate(x, y, z);
const H = 3.5;   // výška středu ozdoby nad silnicí
// točitá tyčka: dvě barvy ve šroubovici
const stick = (k, a, b, d, top = H) => k.add(new THREE.CylinderGeometry(.13, .15, top + 1.1, d > 8 ? 10 : 6, d > 8 ? 12 : 5).translate(0, (top - 1.1) / 2, 0), (x, y, z) => Math.sin(Math.atan2(z, x) + y * 4.2) > 0 ? a : b);
const plate = (pts, z) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); s.splineThru([...pts.slice(1), pts[0]].map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ShapeGeometry(s, 7).translate(0, 0, z); };
const mirror = (g) => { const a = g.index ? g.toNonIndexed() : g, p = a.attributes.position; for (let i = 0; i < p.count; i += 3) for (let k = 0; k < 3; k++) { const j = i + k; p.setX(j, -p.getX(j)); } for (let i = 0; i < p.count; i += 3) { const b = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, ...b); } a.deleteAttribute('normal'); a.computeVertexNormals(); return a; };

const TOP = {
  // motýl: dvě patra křídel s obrubou a skvrnami
  motyl(k, d) {
    stick(k, 0x58b04c, 0x3f8f3e, d, H - 1); k.add(ball(.34, d, 0, H - 1, 0, 1, .5, 1), 0xffd24a);
    const up = [[.06, .05], [.5, .75], [1.25, 1.15], [1.62, .72], [1.2, .12], [.4, -.06]], lo = [[.06, -.05], [.7, -.1], [1.12, -.5], [.86, -1.02], [.36, -.72]], small = (a, q, cx, cy) => a.map(([x, y]) => [cx + (x - cx) * q, cy + (y - cy) * q]);
    for (const [a, c, e, cx, cy] of [[up, 0xd81f5e, 0xff7fa8, .85, .5], [lo, 0x9a2fc4, 0xe59bff, .72, -.5]]) for (const f of [(g) => g, mirror]) {
      const at = (q, z) => f(plate(small(a, q, cx, cy).map(([x, y]) => [x, y + H + .15]), z));
      k.add(at(1, 0), c, 1, .10); for (const s of [-1, 1]) { k.add(at(.72, s * .02), e, 1, .22); k.add(at(.26, s * .04), 0xfff2c4, 1, .45); } }
    k.add(ball(.15, d, 0, H + .15, 0, 1, 4, 1), 0x5a2340, 2); for (const s of [-1, 1]) k.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, H + .68, 0), V(s * .1, H + 1.1, 0), V(s * .42, H + 1.25, 0)), 5, .025, 4), 0x5a2340, 2).add(ball(.07, 6, s * .42, H + 1.25, 0), 0xffd24a, 2, .4);
  },
  // cukrová vata: chomáč z koulí s přechodem barvy
  vata(k, d) {
    stick(k, 0xffffff, 0xff8fc4, d, H - .5); const tint = (x, y) => COL.set(0xff5fae).lerp(PALE, Math.min(1, Math.max(0, (y - H + .7) / 2.3))).getHex();
    for (const [r, x, y, z] of [[.80, 0, 0, 0], [.62, .55, -.1, .1], [.62, -.55, -.05, -.1], [.6, .1, -.15, .55], [.6, -.1, -.1, -.55], [.62, .32, .62, .1], [.6, -.34, .66, 0], [.55, 0, .7, -.35], [.46, .02, 1.22, .05], [.26, .06, 1.62, .02]]) k.add(new THREE.IcosahedronGeometry(r, d > 8 ? 2 : 1).translate(x, y + H, z), tint, 2, .42);
  },
  // pralinka ve zlatém papíru
  spirala(k, d) {
    stick(k, 0x6b3820, 0xe0a050, d, H - .7); k.add(ball(.34, d, 0, H - .75, 0, 1, .4, 1), 0xe0a050);
    k.add(new THREE.SphereGeometry(.66, d + 4, d).scale(1.25, .95, .95).translate(0, H + .1, 0), (x) => Math.sin(x * 11) > .2 ? 0xffc63a : 0xd9303f, 3, .16);
    for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(.52, .74, d, 1, true).rotateZ(s * Math.PI / 2).translate(s * 1.12, H + .1, 0), 0xffd45e, 3, .22).add(new THREE.TorusGeometry(.17, .07, 5, d).rotateY(Math.PI / 2).translate(s * .82, H + .1, 0), 0xfff0c0, 3, .2);
  },
  // neonové lízátko se spirálou
  mesto(k, d) {
    stick(k, 0xdfe8ff, 0x7a68ff, d, H - .9); const seg = d > 8 ? 54 : 30;
    // síť je stočená podél spirály, takže rozhraní barev vede přesně po hranách
    const disc = new THREE.RingGeometry(.02, 1.02, seg, 7).toNonIndexed(), tones = [0xff3fc0, 0x35e4ff, 0xfff3a0], paint = []; { const p = disc.attributes.position; for (let i = 0; i < p.count; i += 3) { let x = 0, y = 0; for (let k = 0; k < 3; k++) { const q = Math.hypot(p.getX(i + k), p.getY(i + k)); x += p.getX(i + k) / q; y += p.getY(i + k) / q; } const t = tones[Math.floor((Math.atan2(y, x) / Math.PI * 1.5 + 6) % 3)]; paint.push(t, t, t); } for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = -Math.hypot(x, y) * 3.4; p.setXY(i, x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)); } }
    for (const s of [-1, 1]) { const g = (s < 0 ? disc.clone().rotateY(Math.PI) : disc.clone()).translate(0, H + .1, s * .13); k.add(g, (x, y, z, i) => paint[i], 4, .55); }
    k.add(new THREE.TorusGeometry(1.04, .15, 7, seg).translate(0, H + .1, 0), 0xb99bff, 4, .8);
  },
  // ohnivá mísa z čokolády
  sopka(k, d) {
    k.add(new THREE.CylinderGeometry(.2, .3, H, d).translate(0, H / 2 - 1.1, 0), 0x3a1a12); for (const y of [.9, 1.9]) k.add(new THREE.TorusGeometry(.27, .07, 5, d).rotateX(Math.PI / 2).translate(0, y, 0), 0xe8902e, 0, .25);
    k.add(new THREE.LatheGeometry([[.05, -.45], [.5, -.35], [.86, .1], [.92, .28], [.74, .24], [.05, .05]].map(([x, y]) => new THREE.Vector2(x, y)), d + 2).translate(0, H - .75, 0), 0x5a2a1a);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.add(ball(.12, 6, Math.cos(a) * .9, H - .55, Math.sin(a) * .9), 0xffb03a, 0, .5); }
    for (const [r, h, x, z, c, q] of [[.62, 2.0, 0, 0, 0xff5a12, .9], [.40, 1.5, .24, .12, 0xff9a1e, 1.1], [.38, 1.35, -.25, -.1, 0xff9a1e, 1.1], [.26, .95, 0, -.05, 0xffe27a, 1.4]]) k.add(new THREE.ConeGeometry(r, h, d, 6, true).translate(x, H - .6 + h / 2, z), c, 5, q, h);
  },
  // karamelová včela
  vcela(k, d) {
    stick(k, 0xffc24a, 0x9a4f1c, d, H - 1); k.add(ball(.36, d, 0, H - 1, 0, 1, .45, 1), 0xffd670);
    k.add(new THREE.SphereGeometry(.56, d + 4, d + 4).scale(1, .95, 1.35).translate(0, H + .1, 0), (x, y, z) => Math.sin(z * 7.5 + .6) > .1 ? 0xffc02a : 0x5a2a12, 2, .08);
    k.add(ball(.40, d, 0, H + .22, .86), 0xffd45a, 2, .08); for (const s of [-1, 1]) { k.add(ball(.10, 7, s * .2, H + .32, 1.16), 0x2a130a, 2); k.add(new THREE.CylinderGeometry(.02, .02, .4, 4).rotateX(.6).translate(s * .14, H + .72, 1.0), 0x5a2a12, 2).add(ball(.07, 6, s * .14, H + .9, 1.12), 0xff7a3a, 2, .3);
      const w = plate([[.1, .05], [.7, .5], [1.25, .55], [1.2, .1], [.6, -.12]].map(([x, y]) => [x, y + H + .5]), 0); k.add(s < 0 ? mirror(w) : w, 0xfff4d8, 1, .35); }
  },
};
const THEMES = {
  'malinovy-motyl': [TOP.motyl, 0xffc0dc, [0xff5f97, 0xffd25a, 0xc27bff]], 'cukrova-vata': [TOP.vata, 0xffffff, [0xff8fcb, 0x8fdcff, 0xfff0a0]],
  'cokoladova-spirala': [TOP.spirala, 0x7a4524, [0xffbe4a, 0xff7a4a]], 'bonbonove-mesto': [TOP.mesto, 0x6a5ad8, [0xff5fd0, 0x4fe6ff, 0xfff08a]],
  'cokoladova-sopka': [TOP.sopka, 0x4a2014, [0xff8a2a, 0xffc85a]], 'karamelove-terasy': [TOP.vcela, 0xa85a22, [0xffc84a, 0xff9a3a]],
};
export const STEP_M = 22, CHUNK = 110, FAR = 75;
// místa sloupků: [strana, kilometráž] po souvislých řadách
export function bridgePosts(track) {
  const r = track.main, rows = [], M = compileLanes(track), P = {}, big = landmarkS(track), fly = track.def.objects?.filter((o) => o.t === 'ramp' && !o.rib) || [];
  const good = (s, side) => {
    const i = r.index(s); if (!r.bridge[i] || r.deco[i] === DECO.tunnel) return false;
    for (let q = -9; q <= 9; q += 3) { const j = r.index((s + q + r.len) % r.len); if (r.gap[j] || (side < 0 ? r.eL : r.eR)[j] !== EDGE.wall || r.deco[j]) return false; }
    if (track.id === 'cokoladova-spirala' && s < 1050) return false;   // tady stojí lucerny (spirala.js)
    if (Math.abs(big - s) < 13) return false;   // dominanta stojí přes silnici
    if (M?.belts.some((b) => Math.abs(b.a - s) < 5) || fly.some((o) => s > o.s - 6 && s < o.s + (o.len || 6) + 10)) return false;
    r.at(s, side * (r.hw[i] + .45), P);
    for (const o of track.ribs) for (let j = 0; j < o.n; j++) { if (o === r) { const a = Math.abs(o.s[j] - s); if (Math.min(a, r.len - a) < 40) continue; } if (Math.hypot(o.px[j] - P.x, o.pz[j] - P.z) < o.hw[j] + 2.6 && o.py[j] > P.y - 2.5 && o.py[j] < P.y + 9) return false; }
    return true;
  };
  for (const side of [-1, 1]) { let row = []; for (let s = 11; s < r.len - 11; s += STEP_M) { if (good(s, side)) row.push(s); else if (row.length) { if (row.length > 2) rows.push([side, row]); row = []; } } if (row.length > 2) rows.push([side, row]); }
  return rows;
}
export function buildBridges(track, quality, clock) {
  const th = THEMES[track.id]; if (!th) return null; const rows = bridgePosts(track), low = quality === 'low', r = track.main, P = {}; if (!rows.length) return null;
  const parts = new Map(), part = (s) => { const k = Math.floor(s / CHUNK); if (!parts.has(k)) parts.set(k, { rope: new Kit(), spots: [] }); return parts.get(k); };
  const at = (s, side, h) => { r.at(s, side * (r.hw[r.index(s)] + .45), P); return V(P.x, P.y + h, P.z); };
  for (const [side, row] of rows) row.forEach((s, k) => {
    const { rope, spots } = part(s), p = at(s, side, 0); spots.push([p, Math.atan2(P.tx, P.tz)]); if (!k) return;
    const last = row[k - 1], n = low ? 5 : 7, A = [], hang = (t) => at(last + (s - last) * t, side, H - 1.15 - 1.87 * t * (1 - t)); for (let i = 0; i <= n; i++) A.push(hang(i / n)); rope.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(A), n, .035, 3), th[1]);
    for (let i = 1; i < 8; i++) { const q = hang(i / 8); rope.add(ball(.15, 6, q.x, q.y - .16, q.z), th[2][i % th[2].length], 0, .95); }
  });
  const mat = low ? new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }) : new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 46, specular: 0x4a4440 });
  mat.customProgramCacheKey = () => 'mosty-1' + low;
  mat.onBeforeCompile = (s) => { s.uniforms.uMost = clock;
    s.vertexShader = 'attribute vec3 pohyb; varying vec3 vMost; uniform float uMost;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float ph=0.;
        #ifdef USE_INSTANCING
          ph=instanceMatrix[3].x*.37+instanceMatrix[3].z*.53;
        #endif
        float k=pohyb.x, T=uMost; vMost=vec3(k,pohyb.y,position.y);
        if(k>.5&&k<1.5){ float a=.25+.62*sin(T*6.5+ph); transformed.z-=abs(transformed.x)*sin(a); transformed.x*=cos(a); }
        if(k>.5&&k<2.5){ transformed.y+=.13*sin(T*1.7+ph); }
        if(k>2.5&&k<3.5){ float a=T*.8+ph, c=cos(a), n=sin(a); transformed.xz=mat2(c,n,-n,c)*transformed.xz; }
        if(k>3.5&&k<4.5){ float a=-T*1.1+ph, c=cos(a), n=sin(a); vec2 q=mat2(c,n,-n,c)*(transformed.xy-vec2(0.,${(H + .1).toFixed(2)})); transformed.xy=q+vec2(0.,${(H + .1).toFixed(2)}); }
        if(k>4.5){ float y=max(0.,transformed.y-${(H - .6).toFixed(2)}), w=y*y*.22; transformed.x+=w*sin(T*7.+ph+y*2.6); transformed.z+=w*cos(T*5.7+ph*1.7+y*2.1); transformed.y+=y*.13*sin(T*9.+ph*2.); }
      }`);
    s.fragmentShader = 'varying vec3 vMost; uniform float uMost;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `{ float g=vMost.y; outgoingLight=mix(outgoingLight,diffuseColor.rgb*(vMost.x>4.5?1.55:1.25),min(1.,g)); }
      #include <opaque_fragment>`); };
  const shape = (d) => { const k = new Kit(); th[0](k, d); return k.geo(); }, fine = low ? null : shape(12), plain = shape(7);
  const g = new THREE.Group(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0), one = V(1, 1, 1); g.name = 'Výzdoba mostů';
  for (const { rope, spots } of parts.values()) {
    const c = spots.reduce((a, [p]) => a.add(p), V(0, 0, 0)).divideScalar(spots.length), lod = new THREE.LOD(); lod.position.copy(c); lod.name = 'Sloupky mostů';
    for (const [geo, from] of low ? [[plain, 0]] : [[fine, 0], [plain, FAR]]) { const im = new THREE.InstancedMesh(geo, mat, spots.length); spots.forEach(([p, yaw], i) => im.setMatrixAt(i, M4.compose(p.clone().sub(c), Q.setFromAxisAngle(Y, yaw), one))); im.computeBoundingSphere(); im.boundingSphere.radius += 1; im.castShadow = geo === (fine || plain); lod.addLevel(im, from); }
    g.add(lod); if (rope.p.length) { const m = new THREE.Mesh(rope.geo(), mat); m.name = 'Světelné řetězy'; g.add(m); }
  }
  return g;
}
