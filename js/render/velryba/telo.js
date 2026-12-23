// Velryba: slupka z borůvkového želé, malinové břicho s karamelovými žebry, tlama, oči, ploutve a ocas. Stojí ve třech polohách (tvar.js).
import { RINGS, LEN, ring, skin, depth, splitAngle, toLocal, POSES, HINGE } from './tvar.js';
import { smooth } from '../cukrovar/kit.js';

const UP = 0.36, DOWN = 0.13;   // rozevření horní a dolní čelisti (rad)
export function buildWhale(kit) {
  const { T, low, tex, make, patch, mats, put, bay } = kit, G = kit.layer('Velryba'), jaw = { value: 1 }, P0 = POSES[0];

  // kde silnice z břicha vychází ven
  const R0 = bay.full[0].main, A = {}, spot = (s, h = 0) => { R0.at(s, 0, A); return toLocal(P0, A.x, A.y + h, A.z); };
  // rukáv výjezdu: od místa, kde se kruh kolem silnice poprvé dotkne stěny, po místo, kde je celý venku
  const RAD = 11.3, ringAt = (s) => Array.from({ length: 16 }, (_, k) => { const f = k / 16 * Math.PI * 2; R0.at(s, 0, A); const c = Math.cos(f) * RAD; return depth(toLocal(P0, A.x - A.tz * c, A.y + 3 + Math.sin(f) * RAD, A.z + A.tx * c)); });
  let s0 = bay.S.ocas; while (s0 < bay.to && Math.min(...ringAt(s0)) > 3) s0 += 1; let s1 = s0 + 4; while (s1 < bay.to && Math.max(...ringAt(s1)) > -0.3) s1 += 1;
  s0 -= 2; s1 += 2; bay.sleeve = { s0, s1, r: RAD }; const DOORS = 9, path = Array.from({ length: DOORS }, (_, i) => new T.Vector3(...spot(s0 + (s1 - s0) * i / (DOORS - 1), 3)));

  // ---------- materiály: čelisti ohýbá vertexový kód; uv.y = +1 horní část, −1 dolní, 0 bez pohybu ----------
  const bend = { vertPars: 'uniform float uJaw;\n', vert: `
      float jk=smoothstep(${HINGE.x + 22}.,${HINGE.x - 26}.,transformed.x)*uJaw*abs(uv.y); if(jk>0.){ float ja=(uv.y>0.?-${UP}:${DOWN})*jk, jc=cos(ja), js=sin(ja); vec2 jq=transformed.xy-vec2(${HINGE.x}.,${HINGE.y}.); transformed.xy=vec2(${HINGE.x}.,${HINGE.y}.)+vec2(jq.x*jc-jq.y*js,jq.x*js+jq.y*jc); }` };
  const U = { uJaw: jaw, uDoor: { value: path }, uSkin: { value: tex['v-kuze'] || null } };
  const hole = `if(uWay<.5 && dot(vObj-uDoor[0],uDoor[1]-uDoor[0])>0. && dot(vObj-uDoor[${DOORS - 1}],uDoor[${DOORS - 1}]-uDoor[${DOORS - 2}])<0.) for(int n=0;n<${DOORS - 1};n++){ vec3 dv=uDoor[n+1]-uDoor[n]; float dt=clamp(dot(vObj-uDoor[n],dv)/dot(dv,dv),0.,1.); if(distance(vObj,uDoor[n]+dv*dt)<${(RAD - 0.15).toFixed(2)}) discard; }\n`;
  const pars = `uniform vec3 uDoor[${DOORS}]; uniform sampler2D uSkin;\n`, S = tex['v-kuze'] ? (q) => `texture2D(uSkin,${q}).rgb` : () => 'vec3(.03,.12,.34)';
  mats.slupka = patch(make({ vertexColors: true, roughness: 0.3, envMapIntensity: 0.55 }), 'slupka', { ...bend, uniforms: U, pars, color: hole + `
      vec3 wa=abs(normalize(cross(dFdx(vObj),dFdy(vObj)))); vec2 sq=wa.y>.6?vObj.xz:wa.z>.55?vObj.xy:vObj.zy;
      float belly=vColor.r; vec3 sk=${S('sq/34.')}; float sl=dot(sk,vec3(.2,.4,.4)); vec3 broad=${S('sq.yx/121.')};
      vec3 blue=mix(vec3(.035,.15,.44),vec3(.12,.44,.80),clamp(sl*2.4,0.,1.))+sk*.55+broad*.25;
      float gr=abs(fract(vTex.x/5.2)-.5)*2., groove=smoothstep(.0,.3,gr)*.45+.55; vec3 cream=vec3(1.,.86,.74)*mix(1.,groove,smoothstep(150.,110.,vObj.x))*(.86+sl*.5);
      diffuseColor.rgb=mix(blue,cream,smoothstep(.42,.58,belly+(sl-.15)*.35));`,
    glow: 'float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.6); outgoingLight+=diffuseColor.rgb*(.10+.55*rim)+vec3(.10,.26,.34)*rim*(1.-belly);' });
  mats.nitro = patch(make({ vertexColors: true, roughness: 0.32, envMapIntensity: 0.35 }), 'nitro', { ...bend, uniforms: U, pars, color: hole + `
      vec2 iq=vec2(vObj.x,vObj.z+vObj.y*1.3); float il=dot(${S('iq/27.')},vec3(.2,.4,.4)), im=dot(${S('iq.yx/83.')},vec3(.2,.4,.4)); float vein=smoothstep(.22,.5,il);
      diffuseColor.rgb=mix(vec3(.72,.10,.24),vec3(1.,.42,.48),clamp(.25+im*1.6+vObj.y*.012,0.,1.))+vec3(1.,.62,.55)*vein*.32;`,
    glow: 'float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.); outgoingLight+=diffuseColor.rgb*(.30+.28*rim);' });
  mats.maso = patch(make({ vertexColors: true, roughness: 0.22, envMapIntensity: 0.8 }), 'maso', { ...bend, uniforms: U, pars, color: hole, glow: 'float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.4); outgoingLight+=diffuseColor.rgb*(.14+.35*rim);' });

  // ---------- slupka a vnitřek ----------
  const step = low ? 4 : 2, M = low ? 14 : 26, rows = RINGS.filter((r, i) => i % step === 0 || i < 12), belly = (f, l) => smooth(-0.05, -0.55, Math.sin(f)) * smooth(330, 270, l);
  const shell = (off, inner) => { for (const [f0, f1, flag] of [[-splitAngle, Math.PI + splitAngle, 1], [Math.PI + splitAngle, 2 * Math.PI - splitAngle, -1]]) {
    const pos = [], uv = [], col = [], idx = [], L = rows.filter((r) => !inner || (r.l > 3 && r.l < 330)); L.forEach((r, i) => { for (let k = 0; k <= M; k++) { const f = f0 + (f1 - f0) * k / M, p = skin(r, f, off); pos.push(...p); uv.push((k / M - 0.5) * Math.PI * r.w, flag); const b = belly(f, r.l); col.push(b, b, b); if (i && k) { const a = (i - 1) * (M + 1) + k - 1, c = a + M + 1; inner ? idx.push(a, a + 1, c, a + 1, c + 1, c) : idx.push(a, c, a + 1, a + 1, c, c + 1); } } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    put(inner ? 'nitro' : 'slupka', g, { key: 'telo', shadow: false }); } };
  shell(0, false); shell(2.6, true);
  const flagged = (g, flag) => { const u = g.attributes.uv; if (u) for (let i = 0; i < u.count; i++) u.setY(i, flag); return g; }, add = (g, color, flag = 0) => put('maso', flagged(g, flag), { color, key: 'telo', shadow: false });
  const ell = (c, r, color, flag = 0, rot = null, n = low ? 10 : 18, half = 0) => { const g = (half ? new T.SphereGeometry(1, n, Math.round(n * 0.4), 0, Math.PI * 2, 0, Math.PI / 2).rotateX(half * Math.PI / 2) : new T.SphereGeometry(1, n, Math.round(n * 0.7))).scale(...r); if (rot) g.applyMatrix4(rot); g.translate(...c); add(g, color, flag); };

  // ---------- rty, zuby, jazyk ----------
  for (const flag of [1, -1]) {
    const lip = [], smile = (sd) => [116, 111, 105, 99].map((l, k) => { const q = -splitAngle + (3 - k) / 3 * 0.26; return skin(ring(l), sd ? Math.PI - q : q, 1); }); lip.push(...smile(0)); for (let l = 92; l >= 1.2; l -= l > 12 ? 5 : 1.6) lip.push(skin(ring(l), -splitAngle, 1.3)); for (let l = 1.2; l <= 92; l += l > 12 ? 5 : 1.6) lip.push(skin(ring(l), Math.PI + splitAngle, 1.3));
    lip.push(...smile(1).reverse()); for (const p of lip) p[1] += flag * 1.1 * smooth(114, 92, p[0]); add(kit.tube(lip, 2.5, { sides: low ? 6 : 10, cap: true }), flag > 0 ? 0x2a6fd0 : 0xffd9bd, flag);
    const gum = lip.map((p, i) => { const c = [60, p[1], -6], q = Math.hypot(p[0] - c[0], p[2] - c[2]) || 1; return [p[0] + (c[0] - p[0]) / q * 2.8, p[1] - flag * 0.2, p[2] + (c[2] - p[2]) / q * 2.8]; }); add(kit.tube(gum, 1.9, { sides: 7 }), 0xf2647f, flag);
    // zuby z marshmallow, vpředu mezera pro silnici jen dole
    let acc = 0; for (let i = 1; i < gum.length; i++) { const a = gum[i - 1], b = gum[i]; acc += Math.hypot(b[0] - a[0], b[2] - a[2]); if (acc < 7.4) continue; acc = 0; if (b[0] > 72 || (flag < 0 && b[0] < 22)) continue;
      const big = 0.85 + 0.25 * ((i * 7) % 5) / 5, g = new T.CapsuleGeometry(2.5 * big, 3.2 * big, low ? 3 : 5, low ? 8 : 12); g.translate(b[0], b[1] - flag * 2.6, b[2]); add(g, 0xfff4e6, flag); }
  }
  ell([44, -17, -6], [40, 5, 24], 0xf0567a, -1); add(kit.tube([[12, -13.6, -6], [40, -11.9, -6], [70, -13.4, -6]], 0.8, { sides: 6 }), 0xc93860, -1);

  // ---------- karamelová žebra ----------
  const road = []; for (let s = bay.S.tlama; s < s1; s += 3) road.push(spot(s, 1));
  for (let l = 108, k = 0; l < 318; l += 17, k++) { const r = ring(l), P = []; for (let q = 0; q <= 22; q++) P.push(skin(r, -0.55 + (Math.PI + 1.1) * q / 22, 3.3)); if (P.some((p) => road.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 10.5))) continue; add(kit.tube(P, (u) => 1.05 + 1.5 * Math.sin(u * Math.PI) ** 0.6, { sides: low ? 6 : 9 }), k % 2 ? 0xffb64f : 0xffe2b4); }

  // ---------- oči, tváře, dýchací otvor, posyp ----------
  for (const sd of [0, 1]) {
    const f = sd ? Math.PI - 0.12 : 0.12, r = ring(94), c = skin(r, f), o = sd ? -1 : 1, look = new T.Matrix4().makeRotationY(o * 0.18), at = (dx, dy, dz) => [c[0] + dx, c[1] + dy, c[2] + o * dz];
    ell(at(0, 0, -1.9), [11, 11.6, 5.3], 0x174a9c, 0, look, 28, o); ell(at(-0.4, 0, -0.9), [9, 9.8, 5.6], 0xffffff, 0, look, 28, o); ell(at(-1.4, -0.4, 1.4), [6.4, 7.2, 4], 0x8a4a1e, 0, look, 26, o); ell(at(-1.7, -0.5, 2.7), [4.5, 5.2, 3], 0x1c0f12, 0, look, 24, o);
    ell(at(-4.1, 2.7, 4.6), [1.7, 1.9, 1], 0xffffff, 0, look, 12); ell(at(1, -3.2, 4.9), [0.9, 1, 0.7], 0xffffff, 0, look, 10);
    const lid = new T.SphereGeometry(1, 20, 12, o > 0 ? 0 : Math.PI, Math.PI, 0, 1.12).scale(11.6, 12.4, 6.9).applyMatrix4(new T.Matrix4().makeRotationZ(0.13)).applyMatrix4(look); lid.translate(...at(0, 0.4, -1.2)); add(lid, 0x2a6fd0);
    ell(skin(ring(112), sd ? Math.PI + 0.12 : -0.12, 0.6), [8, 5, 1.5], 0xff8fa8, 0, look);
    // prsní ploutev
    const b = skin(ring(150), sd ? Math.PI + 0.3 : -0.3, 0), fin = []; for (let q = 0; q <= 14; q++) { const t = q / 14; fin.push([b[0] + 58 * t, b[1] - 6 * t - 9 * t * t, b[2] + o * (46 * Math.sin(t * 1.45))]); } add(kit.tube(fin, (u) => 15 * Math.sin(Math.PI * Math.min(1, 0.2 + u * 0.79)) ** 0.7 + 0.2, { sides: 14, flat: 0.24, cap: true }), 0x2360bd);
  }
  const hump = skin(ring(118), Math.PI / 2); add(new T.TorusGeometry(5, 1.7, 8, 24).rotateX(Math.PI / 2).translate(hump[0], hump[1] - 0.2, hump[2]), 0x2a6fd0); ell([hump[0], hump[1] - 0.4, hump[2]], [4.4, 1, 4.4], 0x0c1c40);
  const DOT = [0xff6f91, 0xffc94d, 0x7fe0b0, 0xfff4e6, 0xb58cf0]; for (let k = 0; k < (low ? 26 : 70); k++) { const l = 104 + (k * 0.5698) % 1 * 190, f = 0.5 + (k * 1.618) % 1 * 2.15, c = skin(ring(l), f), s = 0.8 + (k * 13 % 7) * 0.2; ell(c, [s * 1.4, s, s * 1.4], DOT[Math.floor((k * 0.7548) % 1 * 5)], 0, null, 8); }

  // ---------- ocasní ploutev ----------
  const e = ring(LEN - 1), dir = new T.Vector3(...e.t), side = new T.Vector3(...e.s);
  for (const o of [-1, 1]) { const f = []; for (let q = 0; q <= 14; q++) { const t = q / 14, p = new T.Vector3(...e.c).addScaledVector(dir, 4 + 30 * t * t - 6 * t).addScaledVector(side, o * 40 * t).add(new T.Vector3(0, 9 * t * t, 0)); f.push([p.x, p.y, p.z]); } add(kit.tube(f, (u) => 13 * Math.sin(Math.PI * Math.min(1, 0.27 + u * 0.72)) ** 0.75 + 0.2, { sides: 14, flat: 0.22, cap: true }), 0x2360bd); }
  kit.layer();

  // ---------- pohyb: ponoření v první polovině, vynoření jinde v druhé ----------
  const lerp = (a, b, t) => a + (b - a) * t;
  function move(from, to, u, t) {
    const P = POSES[u < 0.5 ? from : to], still = from === to || u >= 1, sink = still ? 0 : 78 * Math.sin(Math.PI * u) ** 0.8, way = u < 0.5 ? from : to;
    G.position.set(P.x, P.y - sink, P.z); G.rotation.set(0, P.yaw, 0); jaw.value = way === 0 ? (still ? 1 : smooth(0.75, 1, Math.abs(u * 2 - 1))) : 0.05 + 0.04 * Math.sin(t * 0.8); if (way === 1) G.position.y += Math.sin(t * 0.5) * 0.7;
  }
  move(0, 0, 1, 0); return { group: G, move };
}
