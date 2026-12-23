// Velryba podle návrhu: velké oči vpředu, obočí, úsměv se zuby, tváře, jazyk, rýhované břicho a cukrová krusta s bonbony.
// Stejné tělo se staví dvakrát: velká velryba (tři polohy, dá se jí projet) a mládě s gejzírem na zádech.
import { RINGS, LEN, ring, skin, depth, seam, toLocal, toWorld, POSES, HINGE } from './tvar.js';
import { BUMP } from './povrchy.js';
import { smooth } from '../cukrovar/kit.js';

const SPOUT = 58, UP = 0.23, DOWN = 0.02, EYE = { y: 23, z: 25 };   // rozevření čelistí (rad) a místo očí na hlavě
function buildBody(kit, id, { big = true, deep = [0.020, 0.030, 0.26], light = [0.06, 0.13, 0.66] } = {}) {
  const { T, tex, make, patch, mats, put, bay } = kit, low = kit.low || !big, G = kit.layer(id), P0 = POSES[0], jaw = { value: 1 }, look = { value: new T.Vector2() }, blink = { value: 0 }, eyeC = { value: new T.Vector2() }, vec = (a) => `vec3(${a.map((v) => v.toFixed(3)).join(',')})`;
  let hole = '', path = [], s1 = 0; const DOORS = 9, R0 = bay.full[0].main, A = {}, spot = (s, h = 0) => { R0.at(s, 0, A); return toLocal(P0, A.x, A.y + h, A.z); };
  if (big) {   // rukáv výjezdu: od místa, kde se kruh kolem silnice poprvé dotkne stěny, po místo, kde je celý venku
    const RAD = 11.3, ringAt = (s) => Array.from({ length: 16 }, (_, k) => { const f = k / 16 * Math.PI * 2; R0.at(s, 0, A); const c = Math.cos(f) * RAD; return depth(toLocal(P0, A.x - A.tz * c, A.y + 3 + Math.sin(f) * RAD, A.z + A.tx * c)); });
    let s0 = bay.S.ocas; while (s0 < bay.to && Math.min(...ringAt(s0)) > 3) s0 += 1; s1 = s0 + 4; while (s1 < bay.to && Math.max(...ringAt(s1)) > -0.3) s1 += 1;
    s0 -= 2; s1 += 2; bay.sleeve = { s0, s1, r: RAD }; path = Array.from({ length: DOORS }, (_, i) => new T.Vector3(...spot(s0 + (s1 - s0) * i / (DOORS - 1), 3)));
    hole = `if(uWay<.5 && dot(vObj-uDoor[0],uDoor[1]-uDoor[0])>0. && dot(vObj-uDoor[${DOORS - 1}],uDoor[${DOORS - 1}]-uDoor[${DOORS - 2}])<0.) for(int n=0;n<${DOORS - 1};n++){ vec3 dv=uDoor[n+1]-uDoor[n]; float dt=clamp(dot(vObj-uDoor[n],dv)/dot(dv,dv),0.,1.); if(distance(vObj,uDoor[n]+dv*dt)<${(RAD - 0.15).toFixed(2)}) discard; }\n`;
  } else path = Array.from({ length: DOORS }, () => new T.Vector3());

  // ---------- materiály; uv.y = +1 horní čelist, −1 dolní, 0 bez pohybu; uv.x = 800 víčko, 900 duhovka ----------
  const bend = { vertPars: 'uniform float uJaw,uBlink; uniform vec2 uLook,uEyeC;\n', vert: `
      if(uv.x>850.) transformed.yz+=uLook; else if(uv.x>750.){ float bc=cos(uBlink*1.25), bs=sin(uBlink*1.25); vec2 bq=transformed.xy-uEyeC; transformed.xy=uEyeC+vec2(bq.x*bc-bq.y*bs,bq.x*bs+bq.y*bc); }
      float jk=smoothstep(${HINGE.x + 22}.,${HINGE.x - 26}.,transformed.x)*uJaw*abs(uv.y); if(jk>0.){ float ja=(uv.y>0.?-${UP}:${DOWN})*jk, jc=cos(ja), js=sin(ja); vec2 jq=transformed.xy-vec2(${HINGE.x}.,${HINGE.y}.); transformed.xy=vec2(${HINGE.x}.,${HINGE.y}.)+vec2(jq.x*jc-jq.y*js,jq.x*js+jq.y*jc); }` };
  const U = { uJaw: jaw, uLook: look, uBlink: blink, uEyeC: eyeC, uDoor: { value: path }, uSkin: { value: tex['v-kuze'] || null } }, pars = BUMP + `uniform vec3 uDoor[${DOORS}]; uniform sampler2D uSkin;\nfloat drip(float x){ x+=1.6*sin(x*.13); float c=floor(x/7.6), u=abs(fract(x/7.6)-.5)*2.; return -5.+(5.+12.*fract(sin(c*91.7+3.)*437.5))*sqrt(max(0.,1.-pow(min(1.,u/.84),2.6)))+2.*sin(x*.08); }\n`, S = tex['v-kuze'] ? (q) => `texture2D(uSkin,${q}).rgb` : () => 'vec3(.03,.12,.34)', key = (k) => id + k;
  mats[key('kuze')] = patch(make({ vertexColors: true, roughness: 0.24, envMapIntensity: 0.6 }), key('kuze'), { ...bend, uniforms: U, pars, color: hole + `
      vec3 wa=abs(normalize(cross(dFdx(vObj),dFdy(vObj)))); vec2 sq=wa.y>.6?vObj.xz:wa.z>.55?vObj.xy:vObj.zy;
      vec3 sk=${S('sq/34.')}; float sl=dot(sk,vec3(.2,.4,.4)), belly=smoothstep(.42,.58,vColor.r+(sl-.15)*.3);
      vec3 blue=mix(${vec(deep)},${vec(light)},clamp(sl*1.7,0.,1.))+sk*.10;
      float gx=abs(fract(vTex.x/6.4)-.5)*2., gw=smoothstep(.04,.42,gx); vec3 cream=vec3(1.,.87,.70)*mix(.50,1.,mix(1.,gw,smoothstep(175.,120.,vObj.x)))*(.9+sl*.35);
      // cukrová krusta: okraj stéká v kapkách, u okraje je tmavší spára a světlý hřbet
      float side=(27.+7.*smoothstep(130.,60.,vObj.x)+drip(vObj.x+(vTex.x>0.?0.:37.)))*smoothstep(330.,250.,vObj.x)-abs(vTex.x), front=(vObj.x-(${big ? '8' : '96'}.+.5*drip(vObj.z*1.05+4.)))*.8, edge=min(min(side,front),(vObj.y-21.)*.8+70.*smoothstep(48.,96.,vObj.x)), ice=vTex.y>0.?smoothstep(-.12,.12,edge):0.;
      // vrstvy šlehané polevy: vlnité pruhy napříč hřbetem, smetanový lem a posyp
      float wv=(vObj.x+3.2*sin(vObj.z*.16)+1.5*sin(vObj.z*.37+vObj.x*.08))/9., wf=abs(fract(wv)-.5)*2., wr=sqrt(max(0.,1.-pow(wf,2.6))), wd=1.-smoothstep(.15,.6,fwidth(wv));
      vec3 cr=mix(vec3(1.,.93,.86),mix(vec3(1.,.50,.66),vec3(1.,.74,.60),mod(floor(wv),2.)),smoothstep(1.2,3.4,edge)*.82)*mix(1.,mix(.60,1.04,wr),wd);
      vec2 pq=vObj.xz*.8, pi=floor(pq); float pr=h2(pi), pd=length((fract(pq)-vec2(.3+.4*pr,.3+.4*h2(pi+5.)))*mat2(.9,.6,-.35,.5)), pp=step(.60,pr)*(1.-smoothstep(.12,.17,pd))*(1.-smoothstep(.12,.45,fwidth(pq.x)))*step(2.4,edge);
      cr=mix(cr,pr<.70?vec3(1.,.98,.92):pr<.80?vec3(.12,.66,.90):pr<.90?vec3(1.,.74,.10):vec3(.90,.08,.24),pp);
      float hgt=(.75*wr*wd*smoothstep(.8,3.,edge)+.16*pp)*ice;
      diffuseColor.rgb=mix(mix(blue,cream,belly),cr,ice); if(vTex.y>0.) diffuseColor.rgb*=1.-.42*smoothstep(-2.2,-.1,edge)*(1.-ice);`,
    norm: `normal=normalize(normal+(viewMatrix*vec4(0.,-1.,0.,0.)).xyz*.55*ice*smoothstep(3.4,.2,edge)); if(ice>.01) normal=bumpN(normal,vViewPosition,hgt,1.);`,
    glow: 'float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.6); outgoingLight+=diffuseColor.rgb*(.10+.30*rim)+vec3(.05,.08,.26)*rim*(1.-belly)*(1.-ice); { vec3 kN=normalize((vec4(normalize(normal),0.)*viewMatrix).xyz), kV=normalize(cameraPosition-vPos), kR=reflect(-kV,kN); float up1=smoothstep(.50,.72,kR.y+.10*sin(vObj.x*.21+3.*sl))*smoothstep(1.,.80,kR.y); outgoingLight+=vec3(.55,.80,1.)*up1*(.20-.10*belly)+vec3(1.,.62,.26)*pow(abs(dot(normalize(kR.xz+1e-4),vec2(.29,-.957))),10.)*smoothstep(.55,.0,abs(kR.y-.12))*(.42-.25*belly)*(1.-uDusk); }' });
  mats[key('nitro')] = patch(make({ vertexColors: true, roughness: 0.32, envMapIntensity: 0.35 }), key('nitro'), { ...bend, uniforms: U, pars, color: hole + `
      vec2 iq=vec2(vObj.x,vObj.z+vObj.y*1.3); float il=dot(${S('iq/27.')},vec3(.2,.4,.4)), im=dot(${S('iq.yx/83.')},vec3(.2,.4,.4)), vein=smoothstep(.22,.5,il), fold=.5+.5*sin(vObj.x*.55+im*5.);
      diffuseColor.rgb=mix(vec3(.40,.02,.07),vec3(.92,.24,.27),clamp(.10+im*1.3-vObj.y*.007+fold*.30,0.,1.))+vec3(1.,.45,.36)*vein*.16;`,
    glow: `float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.); outgoingLight+=diffuseColor.rgb*(.16+.24*rim);
      { // žíly světélkují a s tepem srdce po nich běží vlna; vlhký lesk stěn
        float beat=pow(.5+.5*sin(vObj.x*.045-uTime*2.6),6.), vn=smoothstep(.30,.56,il); outgoingLight+=uIn*(vec3(1.,.20,.10)*vn*(.10+.85*beat)+vec3(1.,.55,.35)*pow(1.-abs(dot(normal,normalize(vViewPosition))),4.)*.30*(.5+fold)); outgoingLight*=mix(1.,.62+.55*fold,uIn); }` });
  mats[key('dil')] = patch(make({ vertexColors: true, roughness: 0.2, envMapIntensity: 0.8 }), key('dil'), { ...bend, uniforms: U, pars, color: hole, glow: 'float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.4); outgoingLight+=diffuseColor.rgb*(.12+.35*rim); { vec3 kN=normalize((vec4(normalize(normal),0.)*viewMatrix).xyz), kV=normalize(cameraPosition-vPos), kR=reflect(-kV,kN); outgoingLight*=.80+.20*smoothstep(-.7,.4,kN.y); outgoingLight+=vec3(1.,.93,.84)*(.26*smoothstep(.62,.74,kR.y)*smoothstep(1.,.88,kR.y)+.30*uIn*smoothstep(.25,.0,abs(kR.y-.30+.12*sin(vObj.z*.3)))); }' });

  // ---------- slupka a vnitřek ----------
  const step = low ? 4 : 2, M = low ? 14 : 28, rows = RINGS.filter((r, i) => i % step === 0 || i < 14), belly = (f, l, flag) => Math.max(flag < 0 ? smooth(128, 96, l) : 0, smooth(-0.1, -0.6, Math.sin(f)) * smooth(330, 260, l));
  const shell = (off, inner) => { for (const flag of [1, -1]) {
    const pos = [], uv = [], col = [], idx = [], L = rows.filter((r) => !inner || r.l < 330); L.forEach((r, i) => { const q = seam(r.l), f0 = flag > 0 ? q : Math.PI - q, f1 = flag > 0 ? Math.PI - q : 2 * Math.PI + q; for (let k = 0; k <= M; k++) { const f = f0 + (f1 - f0) * k / M; pos.push(...skin(r, f, off)); uv.push((k / M - 0.5) * (f1 - f0) * Math.max(6, r.w) * 0.8, flag); const b = belly(f, r.l, flag); col.push(b, b, b); if (i && k) { const a = (i - 1) * (M + 1) + k - 1, c = a + M + 1; inner ? idx.push(a, a + 1, c, a + 1, c + 1, c) : idx.push(a, c, a + 1, a + 1, c, c + 1); } } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    put(key(inner ? 'nitro' : 'kuze'), g, { key: 'telo', shadow: false }); } };
  shell(0, false); shell(2.6, true);
  const add = (g, color, flag = 0, tag = 0) => { const n = g.attributes.position.count, u = new Float32Array(n * 2); for (let i = 0; i < n; i++) { u[i * 2] = tag; u[i * 2 + 1] = flag; } g.setAttribute('uv', new T.BufferAttribute(u, 2)); put(key('dil'), g, { color, key: 'telo', shadow: false }); };
  const ball = (r, n = 18) => new T.SphereGeometry(1, low ? Math.max(8, n >> 1) : n, low ? 6 : Math.round(n * 0.65)).scale(...r);
  // zaoblený kvádr: koule vytlačená do rohů
  const block = (w, h, d, n = low ? 8 : 14) => { const g = new T.SphereGeometry(1, n, Math.round(n * 0.7)), p = g.attributes.position, q = (v) => Math.sign(v) * Math.abs(v) ** 0.5; for (let i = 0; i < p.count; i++) p.setXYZ(i, q(p.getX(i)) * w, q(p.getY(i)) * h, q(p.getZ(i)) * d); g.computeVertexNormals(); return g; };
  const blue = new T.Color(...light).multiplyScalar(0.62).getHex(), dark = new T.Color(...deep).lerp(new T.Color(...light), 0.25).getHex();

  // ---------- rty, dásně, zuby ----------
  const lipAt = (flag, off, dy) => { const L = [], one = (l, sd) => { const q = seam(l), p = skin(ring(l), sd ? Math.PI - q : q, off); p[1] += dy * flag; return p; }, ls = []; for (let l = 104; l >= 1; l -= l > 14 ? 5 : 1.5) ls.push(l); for (const l of ls) L.push(one(l, 0)); for (const l of ls.reverse()) L.push(one(l, 1)); return L; };
  for (const flag of [1, -1]) {
    add(kit.tube(lipAt(flag, 1.2, 1.5), (u) => 0.4 + 2.6 * Math.sin(Math.PI * u) ** 0.35, { sides: low ? 6 : 10, cap: true }), flag > 0 ? blue : 0xffe3c2, flag); const gum = lipAt(flag, 4.4, 1); add(kit.tube(gum, 2, { sides: 7 }), 0xb8324c, flag);
    const W = flag > 0 ? 6.1 : 5.4, len = [0]; for (let i = 1; i < gum.length; i++) len.push(len[i - 1] + Math.hypot(gum[i][0] - gum[i - 1][0], gum[i][2] - gum[i - 1][2])); const mid = len.at(-1) / 2;
    const at = (q) => { let i = 1; while (i < len.length - 1 && len[i] < q) i++; const t = (q - len[i - 1]) / (len[i] - len[i - 1]), a = gum[i - 1], b = gum[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, Math.atan2(b[0] - a[0], b[2] - a[2])]; };
    for (let n = -8; n <= 8; n++) { const c = n + 0.5, o = Math.abs(c), q = mid + c * W * 2.04; if (flag < 0 && (o < 5 || o > 7.6)) continue; if (n === 8) continue; const p = at(q), h = flag > 0 ? 5.6 - 0.34 * o : 4; add(block(2.3, h, W * 0.97).rotateY(p[3]).translate(p[0], p[1] - flag * h * 0.72, p[2]), 0xfffaf0, flag); }
  }

  // ---------- oči vpředu, obočí, vrásky, tváře ----------
  const cy = EYE.y, cx = Math.min(...[-1, 1].map((o) => { let x = -8; while (x < 60 && depth([x, cy, -6 + o * EYE.z]) < 1.5) x += 0.4; return x; })); eyeC.value.set(cx + 3, cy);
  for (const sd of [0, 1]) {
    const o = sd ? -1 : 1, z = -6 + o * EYE.z, yaw = new T.Matrix4().makeRotationY(o * 0.3).multiply(new T.Matrix4().makeRotationZ(UP * 0.9)), half = (r, n, back = 0) => new T.SphereGeometry(1, low ? 14 : n, low ? 7 : Math.round(n * 0.45), 0, Math.PI * 2, 0, Math.PI / 2 + back).rotateZ(Math.PI / 2).scale(...r), e = (g, dx, dy, dz, color, tag = 0) => add(g.applyMatrix4(yaw).translate(cx + dx + 3, cy + dy, z + o * dz), color, 1, tag);
    e(half([7.4, 13.6, 13], 30, 0.25), 0.8, 0, 0, dark); e(half([7.6, 11.8, 11], 32), 0, -0.4, 0, 0xfffaf2); e(half([4.6, 7.8, 7.6], 30), -3.6, -0.6, -1.4, 0xb8640c, 900); e(half([4.4, 6.6, 6.4], 28), -4.1, -1.1, -1.5, 0xf5a11c, 900); e(half([4.3, 4.5, 4.4], 26), -4.75, -0.5, -1.7, 0x140b0e, 900);
    e(ball([1.1, 2.1, 2.1], 14), -8.5, 3.1, -4, 0xffffff, 900); e(ball([0.7, 0.9, 0.9], 10), -8.8, -3.2, 0.9, 0xffffff, 900);
    // víčko: čtvrtkoule nad okem, při mrknutí se otočí dolů
    const lid = new T.SphereGeometry(1, 24, 10, 0, Math.PI, 0, Math.PI / 2).rotateY(-Math.PI / 2).rotateZ(-0.62).scale(8.7, 12.9, 12.2); e(lid, 0.1, 0, 0, blue, 800);
    const brow = []; for (let k = 0; k <= 10; k++) { const t = k / 10 - 0.5; brow.push([cx + 5.5 + 9 * t * t, cy + 17 - 12 * t * t - 3.2 * t, z + o * t * 25]); } add(kit.tube(brow, (u) => 0.5 + 2.9 * Math.sin(Math.PI * (0.12 + u * 0.8)) ** 0.7, { sides: low ? 6 : 10, cap: true }), dark, 1);
    for (let k = 0; k < 2; k++) { const wr = []; for (let i = 0; i <= 12; i++) { const a = -0.5 - i / 12 * 2.1; wr.push([3.5 + k * 1.6, Math.sin(a) * (14.6 + k * 2.4), Math.cos(a) * (13.8 + k * 2.4)]); } e(kit.tube(wr, (u) => 0.2 + 1.1 * Math.sin(Math.PI * u), { sides: 7 }), 0, 0, 0, blue); }
    const q = seam(80) + 0.16, ck = skin(ring(80), sd ? Math.PI - q : q, 0.2); add(ball([10, 6.6, 3], 22).rotateY(o * -0.12).translate(...ck), 0xff7f9c, 1);
    // prsní ploutev: tlustá a zaoblená
    const b = skin(ring(150), sd ? Math.PI + 0.28 : -0.28, 2), fin = []; for (let i = 0; i <= 16; i++) { const t = i / 16; fin.push([b[0] + 52 * t, b[1] + 4 * Math.sin(t * 3) - 12 * t * t, b[2] + o * 50 * Math.sin(t * 1.4)]); } add(kit.tube(fin, (u) => 19 * Math.sin(Math.PI * Math.min(1, 0.22 + u * 0.775)) ** 0.62 + 0.2, { sides: low ? 10 : 18, flat: 0.34, cap: true }), blue);
  }

  // ---------- karamelová žebra, dýchací otvor, bonbony v krustě ----------
  if (big) { const road = []; for (let s = bay.S.tlama; s < s1; s += 3) road.push(spot(s, 1));
    for (let l = 108, k = 0; l < 318; l += 17, k++) { const r = ring(l), P = []; for (let q = 0; q <= 22; q++) P.push(skin(r, -0.55 + (Math.PI + 1.1) * q / 22, 3.3)); if (P.some((p) => road.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 10.5))) continue; add(kit.tube(P, (u) => 1.05 + 1.5 * Math.sin(u * Math.PI) ** 0.6, { sides: low ? 6 : 9 }), k % 2 ? 0xffb64f : 0xffe2b4); } }
  const hump = skin(ring(big ? SPOUT : 112), Math.PI / 2); add(new T.TorusGeometry(6.4, 2.6, low ? 6 : 10, low ? 16 : 30).rotateX(Math.PI / 2).translate(hump[0], hump[1] + 0.6, hump[2]), blue, big ? 1 : 0); add(ball([5.4, 0.8, 5.4], 16).translate(hump[0], hump[1] + 0.2, hump[2]), 0x0b0c2a, big ? 1 : 0);
  const DOT = [0xe8203a, 0xff9d1c, 0xffd62e, 0x58c82e, 0x2ea8e8, 0x9a4be0, 0xff5fa0];
  for (let k = 0; k < (low ? 30 : 90); k++) { const h = (n) => { const v = Math.sin(k * n) * 43758.5; return v - Math.floor(v); }, l = (big ? 33 : 104) + h(12.9) * (big ? 255 : 184), f = Math.PI / 2 + (h(78.2) - 0.5) * 0.95, R = ring(l), c = skin(R, f), s = k % 6 === 0 ? 3.6 + h(3.1) * 1.8 : 1 + h(5.7) * 1.3; if (Math.hypot(c[0] - hump[0], c[2] - hump[2]) < 13) continue; if (bay.keep?.(c, s, big)) continue; add(k % 5 === 2 ? new T.CapsuleGeometry(s * 0.55, s * 1.7, 3, 8).rotateZ(Math.PI / 2).rotateY(h(9.3) * 6).translate(c[0], c[1] + s * 0.25, c[2]) : ball([s, s * 0.85, s], k % 6 ? 10 : 18).translate(...c), DOT[Math.floor(h(41.7) * 7)]); }

  // ---------- ocasní ploutev: vztyčená, s krustou ----------
  const e = ring(LEN - 1), up = new T.Vector3(...e.t), side = new T.Vector3(...e.s);
  for (const o of [-1, 1]) for (const top of [0, 1]) { const f = []; for (let q = 0; q <= 16; q++) { const t = q / 16 * (top ? 0.82 : 1), p = new T.Vector3(...e.c).addScaledVector(up, 2 + 40 * t * t + 3 * t).addScaledVector(side, o * 44 * Math.sin(t * 1.35)); if (top) p.addScaledVector(up, 4.5); f.push([p.x, p.y, p.z]); } add(kit.tube(f, (u) => (top ? 10.5 : 14.5) * Math.sin(Math.PI * Math.min(1, 0.27 + u * 0.72)) ** 0.65 + 0.2, { sides: low ? 10 : 18, flat: top ? 0.46 : 0.36, cap: true }), top ? 0xfff3e4 : blue);
    if (top) for (let k = 2; k < 9; k++) { const p = f[k + 4]; add(ball([1.5, 1.5, 1.5], 9).translate(p[0] - 3.4 * e.u[0], p[1] + (k % 3) * 2 - 1, p[2] - 3.4 * e.u[2]), DOT[k % 7]); } }
  kit.layer(); return { group: G, jaw, look, blink, hump };
}

export function buildWhale(kit) {
  const { bay } = kit, W = buildBody(kit, 'Velryba'), G = W.group, S = bay.S, clamp = (x, a, b) => Math.min(b, Math.max(a, x)); let open = 1, was = 0;
  function move(from, to, u, t, world) {
    const P = POSES[u < 0.5 ? from : to], still = from === to || u >= 1, sink = still ? 0 : 92 * Math.sin(Math.PI * u) ** 0.8, way = u < 0.5 ? from : to, dt = clamp(t - was, 0, 0.1); was = t;
    G.position.set(P.x, P.y - sink, P.z); G.rotation.set(0, P.yaw, 0);
    // tlama se zavře, když je poslední auto uvnitř, a otevře se, jakmile se blíží další
    const near = !world?.karts?.length || world.karts.some((k) => k.prog > S.start - 1 && k.prog < S.tlama + 95), want = way === 0 && (still || u > 0.8) ? (near ? 1 : 0.22) : 0.06; open += (want - open) * Math.min(1, dt * 1.6); W.jaw.value = open + 0.02 * Math.sin(t * 0.9);
    G.position.y += Math.sin(t * 0.6) * (way === 1 ? 0.7 : 0.18);
    const b = t % 4.6; W.blink.value = b < 0.26 ? Math.sin(b / 0.26 * Math.PI) : 0;
    const k = world?.karts?.[0]; if (k) { const c = Math.cos(P.yaw), s = Math.sin(P.yaw), dx = k.x - G.position.x, dz = k.z - G.position.z, lx = dx * c - dz * s, lz = dx * s + dz * c; W.look.value.x += (clamp((k.y - G.position.y - 25) / 30, -1, 0.6) * 1.6 - W.look.value.x) * Math.min(1, dt * 4); W.look.value.y += (clamp((lz + 6) / (Math.abs(lx) + 25), -1, 1) * 1.7 - W.look.value.y) * Math.min(1, dt * 4); }
  }
  // místo dýchacího otvoru ve světě (zvedá se s čelistí)
  const spout = (P) => { const [x, y, z] = W.hump, a = -UP * smooth(HINGE.x + 22, HINGE.x - 26, x) * W.jaw.value, c = Math.cos(a), s = Math.sin(a); return toWorld(P, [HINGE.x + (x - HINGE.x) * c - (y - HINGE.y) * s, HINGE.y + (x - HINGE.x) * s + (y - HINGE.y) * c, z]); };
  move(0, 0, 1, 0); return { group: G, move, spout };
}
// mládě: menší tělo jiné barvy, na jeho záda vede silnice a z dýchacího otvoru tryská gejzír
export const CALF = 0.29;
export function buildCalf(kit) {
  const { bay } = kit, C = buildBody(kit, 'Mládě', { big: false, deep: [0.02, 0.26, 0.38], light: [0.16, 0.72, 0.80] }), A = {}; bay.full[0].main.at(bay.track.geyser - 1, 0, A);
  const y0 = A.y - 2.6 - C.hump[1] * CALF; C.group.scale.set(CALF, CALF, -CALF); C.jaw.value = 0.35;
  bay.calf = { x: A.x - C.hump[0] * CALF, y: y0, z: A.z + C.hump[2] * CALF, top: A.y, gx: A.x, gz: A.z };
  return { group: C.group, move(t, strong) { C.group.position.set(bay.calf.x, y0 + Math.sin(t * 0.8) * 0.15, bay.calf.z); const b = (t + 1.7) % 3.9; C.blink.value = b < 0.24 ? Math.sin(b / 0.24 * Math.PI) : 0; C.look.value.set(0.8, Math.sin(t * 0.5) * 2); C.jaw.value += ((strong ? 0.8 : 0.25) - C.jaw.value) * 0.08; } };
}
