// Okolí cukrovaru: panorama laguny s cukrovými kopci (360°), hladina kolem haly a zaoblené kopce s pruhy a polevou.
import { farLast } from '../pozadi.js';
import { mulberry32 } from '../../core/util.js';
export function buildHorizon(kit, y0) {
  const { T, low, tex, patch, make, mesh, track, put } = kit, pano = tex['c-panorama'] || null;
  if (pano) {
    pano.wrapT = T.ClampToEdgeWrapping;
    const half = 30.47, pos = [], uv = [], idx = [], N = 48, E = [-60, -29, -15, 0, 15, 29, 45, 65, 90];   // výškové úhly řad
    E.forEach((e, j) => { for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2 - Math.PI, r = e * Math.PI / 180; pos.push(700 * Math.cos(r) * Math.cos(a), 700 * Math.sin(r), 700 * Math.cos(r) * Math.sin(a)); uv.push(i / N, (e + half) / (2 * half)); if (j && i) { const p = (j - 1) * (N + 1) + i - 1, q = p + N + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); } } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const sky = mesh(g, patch(new T.MeshBasicMaterial({ map: pano, side: T.DoubleSide, depthWrite: false, fog: false }), 'obzor', { vert: 'transformed+=cameraPosition;', color: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.04,.27,.75),.85*smoothstep(1.,1.9,vTex.y));' }), 'Obzor');
    sky.frustumCulled = false; farLast(sky); sky.receiveShadow = false;
  }
  // laguna kolem haly; pod halou zůstává bazén
  const H = track.def.cukrovar.hall, ribs = track.ribs.filter((r) => !r.ramp), rnd = mulberry32(77);
  const sea = patch(make({ color: 0x35c9ba, roughness: 0.12, envMapIntensity: 0.55 }), 'laguna', {
    color: `vec2 q=vPos.xz*.11; float d=distance(vPos,cameraPosition), a=sin(q.x+uTime*.5+sin(q.y*1.3))+sin(q.y*1.7-uTime*.4+sin(q.x*.8)), n=1.-smoothstep(60.,260.,d);
      float net=pow(1.-abs(sin(q.x*3.1+a)*sin(q.y*2.7-a*.8+uTime*.3)),9.); diffuseColor.rgb*=.94+.06*a; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.95,.90),net*.34*n+.35*smoothstep(150.,700.,d));` });
  mesh(new T.CircleGeometry(860, low ? 28 : 48).rotateX(-Math.PI / 2).translate(-60, y0 - 0.5, 0), sea, 'Laguna').receiveShadow = false;
  // kopce: polokoule s vlnitými pruhy nebo polevou; barvu dává vrchol, vzor druh kopce (uv.x od 2 výš = poleva)
  const hill = patch(make({ vertexColors: true, roughness: 0.42, envMapIntensity: 0.6 }), 'kopce', {
    color: `float kind=step(2.,vTex.x), hx=fract(vTex.x), hy=vTex.y; float ang=hx*6.283185;
      float sw=hx*6.+hy*1.7, stripe=band(sw,.46), drip=.52+.09*sin(ang*7.)+.05*sin(ang*13.+2.), ice=smoothstep(drip-.012,drip+.012,hy);
      vec2 sq=vec2(ang*9.*cos(hy*1.5),hy*17.), si=floor(sq); float sr=h2(si), dot1=step(.5,sr)*(1.-smoothstep(.16,.24,length(fract(sq)-vec2(.3+.4*sr,.35+.3*h2(si+3.)))));
      vec3 sc=sr<.65?vec3(.95,.13,.28):sr<.8?vec3(.12,.6,.9):vec3(1.,.72,.1);
      diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(1.,.97,.92),stripe*.85),mix(diffuseColor.rgb,mix(vec3(1.,.97,.95),sc,dot1),ice),kind)*(.80+.2*smoothstep(0.,.3,hy));`, glow: 'outgoingLight+=diffuseColor.rgb*.16;' });
  const spots = [], tone = [0xf79bb8, 0xa9d873, 0xf8d676, 0xf7b7cd, 0x8fd9b6, 0xf3c48e], parts = [], c = new T.Color();
  for (let k = 0; k < 2600 && spots.length < (low ? 13 : 26); k++) {
    const x = -640 + 1160 * rnd(), z = -470 + 940 * rnd(), r = 16 + 38 * rnd() * rnd() + 0.03 * Math.hypot(x, z), q = Math.max(H.x0 - x, x - H.x1, H.z0 - z, z - H.z1); if (q < r + 12 || spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < (s[2] + r) * 0.78)) continue;
    if (ribs.some((o) => { for (let i = 0; i < o.n; i += 4) if (Math.hypot(o.px[i] - x, o.pz[i] - z) < r + 24) return true; return false; })) continue;
    spots.push([x, z, r]); const kind = rnd() < 0.45 ? 2 : 0, g = new T.SphereGeometry(r, low ? 10 : 20, low ? 4 : 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5 + 0.35 * rnd(), 1).translate(x, y0 - 0.8, z), u = g.attributes.uv, n = u.count, col = new Float32Array(n * 3); c.set(tone[spots.length % tone.length]);
    for (let i = 0; i < n; i++) { u.setXY(i, kind + Math.min(0.9999, u.getX(i)), Math.max(0, (u.getY(i) - 0.0) )); c.toArray(col, i * 3); } g.setAttribute('color', new T.BufferAttribute(col, 3)); parts.push(g);
  }
  kit.mats.kopce = hill; for (const g of parts) put('kopce', g, { name: 'Kopce', shadow: false });
  // lízátka a želé bonbony na úpatí
  const pop = kit.inst('Lízátka kopců', new T.SphereGeometry(1, low ? 8 : 14, low ? 4 : 7).scale(1, 1, 0.3), 'gloss', { shadow: false }), gum = kit.inst('Bonbony kopců', new T.SphereGeometry(1, low ? 6 : 8, low ? 3 : 4, 0, 6.2832, 0, 1.7), 'gloss', { shadow: false }), PC = [0xe8345e, 0xf59a1c, 0x8d5bd0, 0x35b05a, 0xff7fb0];
  for (const [x, z, r] of spots) { const n = (low ? 1 : 2) + Math.floor(rnd() * 3), a0 = rnd() * 6.3; for (let k = 0; k < n; k++) { const a = a0 + k * 0.42, w = r * (1.02 + 0.08 * rnd()), s = 1.6 + 2.6 * rnd(); gum({ p: [x + Math.cos(a) * w, y0 - 0.3, z + Math.sin(a) * w], s, color: PC[Math.floor(rnd() * 5)] }); }
    if (rnd() < 0.6) { const a = a0 + 2.4, px = x + Math.cos(a) * r * 0.96, pz = z + Math.sin(a) * r * 0.96, h = 9 + 8 * rnd(); put('gloss', new T.CylinderGeometry(0.45, 0.45, h, 6).translate(px, y0 + h / 2, pz), { color: 0xfff6ea, name: 'Lízátka kopců', shadow: false }); pop({ p: [px, y0 + h + 2, pz], s: 3.4, yaw: Math.atan2(-px, -pz), color: PC[Math.floor(rnd() * 5)] }); } }
}
