// Velryba podle návrhu: zapuštěné oči, obočí, úsměv se zuby, tváře, rýhované břicho, plastická poleva s kapkami a bonbony.
// Stejné tělo se staví dvakrát: velká velryba (tři polohy, dá se jí projet) a mládě s gejzírem na zádech.
import { RINGS, LEN, ring, skin as hull, depth, seam, toLocal, toWorld, POSES, HINGE } from './tvar.js';
import { BUMP } from './povrchy.js';
import { smooth } from '../cukrovar/kit.js';

const SPOUT = 58, UP = 0.27, DOWN = 0.03, EYE = { y: 17, z: 24.5, rx: 11.6, ry: 13.4 };   // rozevření čelistí (rad) a místo očí na hlavě
function buildBody(kit, id, { big = true, deep = [0.020, 0.030, 0.26], light = [0.045, 0.115, 0.56] } = {}) {
  const { T, tex, make, patch, mats, put, bay } = kit, low = kit.low || !big, G = kit.layer(id), P0 = POSES[0], jaw = { value: 1 }, look = { value: new T.Vector2() }, blink = { value: 0 }, vec = (a) => `vec3(${a.map((v) => v.toFixed(3)).join(',')})`;
  let hole = '', path = [], s1 = 0; const DOORS = 9, R0 = bay.full[0].main, A = {}, spot = (s, h = 0) => { R0.at(s, 0, A); return toLocal(P0, A.x, A.y + h, A.z); };
  if (big) {   // rukáv výjezdu: od místa, kde se kruh kolem silnice poprvé dotkne stěny, po místo, kde je celý venku
    const RAD = 11.3, ringAt = (s) => Array.from({ length: 16 }, (_, k) => { const f = k / 16 * Math.PI * 2; R0.at(s, 0, A); const c = Math.cos(f) * RAD; return depth(toLocal(P0, A.x - A.tz * c, A.y + 3 + Math.sin(f) * RAD, A.z + A.tx * c)); });
    let s0 = bay.S.ocas; while (s0 < bay.to && Math.min(...ringAt(s0)) > 3) s0 += 1; s1 = s0 + 4; while (s1 < bay.to && Math.max(...ringAt(s1)) > -0.3) s1 += 1;
    s0 -= 2; s1 += 2; bay.sleeve = { s0, s1, r: RAD }; path = Array.from({ length: DOORS }, (_, i) => new T.Vector3(...spot(s0 + (s1 - s0) * i / (DOORS - 1), 3)));
    hole = `if(uWay<.5 && dot(vObj-uDoor[0],uDoor[1]-uDoor[0])>0. && dot(vObj-uDoor[${DOORS - 1}],uDoor[${DOORS - 1}]-uDoor[${DOORS - 2}])<0.) for(int n=0;n<${DOORS - 1};n++){ vec3 dv=uDoor[n+1]-uDoor[n]; float dt=clamp(dot(vObj-uDoor[n],dv)/dot(dv,dv),0.,1.); if(distance(vObj,uDoor[n]+dv*dt)<${(RAD - 0.15).toFixed(2)}) discard; }\n`;
  } else path = Array.from({ length: DOORS }, () => new T.Vector3());

  // ---------- povrch: hladký trup s vyboulenými tvářemi a okolím očí ----------
  const bumps = [], mid = ring(70).c, unit = (v) => { const m = Math.hypot(...v) || 1; return v.map((x) => x / m); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const skin = (R, f, off = 0) => { const p = hull(R, f, off); if (!bumps.length || R.l > 170) return p; let h = 0; for (const b of bumps) h += b.h * Math.exp(-((p[0] - b.p[0]) ** 2 + (p[1] - b.p[1]) ** 2 + (p[2] - b.p[2]) ** 2) / (b.r * b.r)); const d = unit(p.map((v, q) => v - (R.l < 70 ? mid : R.c)[q])); return p.map((v, q) => v + d[q] * h); };
  // x povrchu obličeje v místě (y, z)
  const face = (y, z) => { let a = 0, b = 75; for (let i = 0; i < 26; i++) { const l = (a + b) / 2, R = ring(l), u = Math.abs((z - R.c[2]) / Math.max(0.01, R.w)), v = y - R.c[1]; if (u ** 2.5 + Math.abs(v / Math.max(0.01, v > 0 ? R.hu : R.h)) ** 2.5 < 1) b = l; else a = l; } return ring(b).c[0]; };
  for (const o of [-1, 1]) { const q = seam(46) + 0.27; bumps.push({ p: hull(ring(46), o > 0 ? q : Math.PI - q), r: 11, h: 7, cheek: 1 }, { p: [face(EYE.y, -6 + o * EYE.z), EYE.y, -6 + o * EYE.z], r: 21, h: 3 }); }
  // ---------- materiály; uv.y = +1 horní čelist, −1 dolní, 0 bez pohybu ----------
  const bend = { vertPars: 'uniform float uJaw;\n', vert: `
      float jk=smoothstep(${HINGE.x + 22}.,${HINGE.x - 26}.,transformed.x)*uJaw*abs(uv.y); if(jk>0.){ float ja=(uv.y>0.?-${UP}:${DOWN})*jk, jc=cos(ja), js=sin(ja); vec2 jq=transformed.xy-vec2(${HINGE.x}.,${HINGE.y}.); transformed.xy=vec2(${HINGE.x}.,${HINGE.y}.)+vec2(jq.x*jc-jq.y*js,jq.x*js+jq.y*jc); }` };
  const U = { uJaw: jaw, uLook: look, uBlink: blink, uCheek: { value: bumps.filter((b) => b.cheek).map((b) => new T.Vector3(...b.p)) }, uDoor: { value: path }, uSkin: { value: tex['v-kuze'] || null } }, pars = BUMP + `uniform vec3 uDoor[${DOORS}]; uniform sampler2D uSkin; uniform vec3 uCheek[2]; uniform float uJaw,uBlink; uniform vec2 uLook;\n`, S = tex['v-kuze'] ? (q) => `texture2D(uSkin,${q}).rgb` : () => 'vec3(.03,.12,.34)', key = (k) => id + k;
  mats[key('kuze')] = patch(make({ vertexColors: true, roughness: 0.17, envMapIntensity: 0.55 }), key('kuze'), { ...bend, uniforms: U, pars, color: hole + `
      vec3 wa=abs(normalize(cross(dFdx(vObj),dFdy(vObj)))); vec2 sq=wa.y>.6?vObj.xz:wa.z>.55?vObj.xy:vObj.zy;
      vec3 weights=wa*wa; weights*=weights; weights/=max(.001,dot(weights,vec3(1.)));
      vec3 grain=${low ? S('sq/46.') : `${S('vObj.zy/46.')}*weights.x+${S('vObj.xz/46.')}*weights.y+${S('vObj.xy/46.')}*weights.z`};
      float sl=dot(grain,vec3(.2,.4,.4)), aw=max(.004,fwidth(vColor.r)), belly=smoothstep(.5-aw,.5+aw,vColor.r);
      vec3 blue=mix(${vec(deep)},${vec(light)},clamp(.18+sl*1.25-vObj.y*.004,0.,1.));
      // rýhy na břiše: oblé hřebeny a úzké tmavší spáry
      float gx=abs(fract(vTex.x/6.4)-.5)*2., gf=1.-smoothstep(.25,1.,fwidth(vTex.x/6.4)), gl=smoothstep(330.,250.,vObj.x)*gf, gr=(1.-smoothstep(.0,.30,1.-gx))*gl;
      vec3 cream=mix(vec3(1.,.86,.66),vec3(.66,.36,.20),gr)*(.90+.14*(1.-gx)*gl);
      diffuseColor.rgb=mix(blue,cream,belly); diffuseColor.rgb*=1.-.35*(1.-smoothstep(0.,.045,abs(vColor.r-.5)))*(1.-step(700.,vTex.x));
      float ck=min(distance(vObj,uCheek[0]),distance(vObj,uCheek[1])), pink=(1.-smoothstep(4.,14.,ck))*step(0.,vTex.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.12,.24),pink*.88);
      float hgt=-.55*gr*smoothstep(.50,.66,vColor.r)+.18*sl;
      float wet=1.-smoothstep(0.,12.,abs(vPos.y));
      diffuseColor.rgb*=mix(vec3(.48,.62,.86),vec3(1.),smoothstep(-10.,28.,vObj.y));`,
    norm: 'normal=bumpN(normal,vViewPosition,hgt,1.);',
    glow: `{ vec3 kN=normalize((vec4(normalize(normal),0.)*viewMatrix).xyz), kV=normalize(cameraPosition-vPos), kR=reflect(-kV,kN); float fr=pow(1.-max(0.,dot(kN,kV)),3.), bl=(1.-belly)*(1.-pink);
      // Teplé protisvětlo od západu a studený odraz hladiny
      outgoingLight+=vec3(1.,.51,.18)*pow(max(0.,dot(kR,normalize(uSun))),18.)*.68;
      outgoingLight+=vec3(.04,.48,.54)*wet*(.21+.65*fr);
      // želé: světlo prosvítá od okrajů, shora měkký pruh oblohy, dole odraz moře
      float thin=pow(1.-max(0.,dot(kN,kV)),1.5); vec2 bq=sq*.21, bi=floor(bq); float br_=h2(bi), bd=length(fract(bq)-vec2(.3+.4*br_,.3+.4*h2(bi+9.))), bf=(1.-smoothstep(.2,.6,fwidth(bq.x)+fwidth(bq.y)))*step(.55,br_), bs=.05+.12*h2(bi+4.); // vzduchové bublinky v želé
      outgoingLight+=bl*bf*vec3(.20,.42,1.)*(.10*(1.-smoothstep(bs-.02,bs+.02,bd))+.22*(1.-smoothstep(.0,.03,abs(bd-bs))));
      outgoingLight+=vec3(.04,.20,.86)*thin*bl*.42+diffuseColor.rgb*(.12+.30*fr)+vec3(.03,.16,.62)*fr*bl*.8+vec3(.02,.22,.30)*smoothstep(.1,-.9,kN.y)*bl*.35;
      outgoingLight+=vec3(.62,.80,1.)*smoothstep(.60,.80,kR.y)*smoothstep(1.02,.86,kR.y)*(.05+.11*bl+.10*pink); }` });
  // oko: jedna vypouklá čočka, vše ostatní je kresba (bělmo, duhovka, zornice, odlesky, víčko); vColor.rg = místo na čočce
  mats[key('oko')] = patch(make({ vertexColors: true, roughness: 0.12, envMapIntensity: 0.35 }), key('oko'), { ...bend, uniforms: U, pars, color: `
      vec2 ed=vColor.rg*2.-1., eq=ed*vec2(${(EYE.rx / EYE.ry).toFixed(3)},1.), ec=vec2(uLook.y,uLook.x)*.085+vec2(-.12*sign(vObj.z+6.),-.105-.16*uJaw), ep=eq-ec; float er=length(ep), ea=max(.006,fwidth(eq.x)+fwidth(eq.y)), an=atan(ep.y,ep.x);
      float ray=.5+.5*sin(an*23.+3.*sin(an*7.)), lowG=1.-smoothstep(-.6,.45,ep.y);
      vec3 iris=mix(vec3(.24,.046,.008),vec3(1.,.60,.045),lowG)*(.72+.34*ray*(1.-smoothstep(.36,.62,er))); iris=mix(iris,vec3(.20,.045,.01),smoothstep(.56,.71,er));
      vec3 eye=mix(vec3(1.,.97,.92),vec3(.62,.66,.86),smoothstep(.55,1.,length(ed))*.75); eye=mix(eye,iris,1.-smoothstep(.71-ea,.71+ea,er)); eye=mix(eye,vec3(.012,.006,.012),1.-smoothstep(.47-ea,.47+ea,er));
      float lidY=mix(.82,-1.25,uBlink)-.30*ed.x*ed.x, lid=smoothstep(lidY-ea,lidY+ea,ed.y); eye*=mix(.45,1.,smoothstep(.0,.34,lidY-ed.y)); eye=mix(eye,vec3(.02,.012,.05),smoothstep(lidY-.07-ea,lidY-.07+ea,ed.y));
      float hi=max(1.-smoothstep(.15-ea,.15+ea,length(ep-vec2(-.21,.25))),.85*(1.-smoothstep(.07-ea,.07+ea,length(ep-vec2(.22,-.20)))))*(1.-lid);
      diffuseColor.rgb=mix(eye,mix(${vec(deep)},${vec(light)},.45),lid);`,
    glow: 'outgoingLight=mix(outgoingLight,diffuseColor.rgb*1.05,.55*(1.-lid)); outgoingLight=mix(outgoingLight,vec3(1.08),hi);' });
  // poleva: hustá bílá hmota, ve stínu růžová
  mats[key('poleva')] = patch(make({ vertexColors: true, roughness: 0.22, envMapIntensity: 0.45 }), key('poleva'), { ...bend, uniforms: U, pars, color: hole + `
      vec2 pq=vObj.xz*.62, pi=floor(pq); float pr=h2(pi), pd=length((fract(pq)-vec2(.3+.4*pr,.3+.4*h2(pi+5.)))*mat2(.9,.6,-.35,.5)), pp=step(.80,pr)*(1.-smoothstep(.11,.15,pd))*(1.-smoothstep(.15,.5,fwidth(pq.x)));
      diffuseColor.rgb=mix(vec3(1.,.93,.86),pr<.86?vec3(.10,.62,.90):pr<.91?vec3(1.,.70,.06):pr<.96?vec3(.92,.06,.24):vec3(.25,.75,.20),pp*vColor.r);`,
    glow: `{ vec3 kN=normalize((vec4(normalize(normal),0.)*viewMatrix).xyz), kV=normalize(cameraPosition-vPos); float fr=pow(1.-max(0.,dot(kN,kV)),2.5); outgoingLight=mix(outgoingLight,outgoingLight*vec3(1.,.84,.86),smoothstep(.5,-.4,kN.y))+vec3(1.,.72,.70)*fr*.16; }` });
  mats[key('nitro')] = patch(make({ vertexColors: true, roughness: 0.32, envMapIntensity: 0.35 }), key('nitro'), { ...bend, uniforms: U, pars, color: hole + `
      vec2 iq=vec2(vObj.x,vObj.z+vObj.y*1.3); float il=dot(${S('iq/27.')},vec3(.2,.4,.4)), im=dot(${S('iq.yx/83.')},vec3(.2,.4,.4)), vein=smoothstep(.22,.5,il), fold=.5+.5*sin(vObj.x*.55+im*5.);
      diffuseColor.rgb=mix(vec3(.40,.02,.07),vec3(.92,.24,.27),clamp(.10+im*1.3-vObj.y*.007+fold*.30,0.,1.))+vec3(1.,.45,.36)*vein*.16;`,
    glow: `float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.); outgoingLight+=diffuseColor.rgb*(.16+.24*rim);
      { // žíly světélkují a s tepem srdce po nich běží vlna; vlhký lesk stěn
        float beat=pow(.5+.5*sin(vObj.x*.045-uTime*2.6),6.), vn=smoothstep(.30,.56,il); outgoingLight+=uIn*(vec3(1.,.20,.10)*vn*(.10+.85*beat)+vec3(1.,.55,.35)*pow(1.-abs(dot(normal,normalize(vViewPosition))),4.)*.30*(.5+fold)); outgoingLight*=mix(1.,.62+.55*fold,uIn); }` });
  mats[key('dil')] = patch(make({ vertexColors: true, roughness: 0.2, envMapIntensity: 0.8 }), key('dil'), { ...bend, uniforms: U, pars, color: hole + `
      if(vTex.x>800.){ // zuby: bílý bonbon s mátovými proužky
        float mt=abs(fract(vTex.x)-.5)*2., ma=max(.02,fwidth(vTex.x)*2.); diffuseColor.rgb=mix(vec3(1.,.95,.88),vec3(.10,.62,.46),smoothstep(.62-ma,.62+ma,mt)*(1.-smoothstep(.4,1.,ma))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.62,.46),(1.-smoothstep(.05,.05+ma,mt))*.55); }`, glow: 'float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.4); outgoingLight+=diffuseColor.rgb*(.12+.35*rim); { vec3 kN=normalize((vec4(normalize(normal),0.)*viewMatrix).xyz), kV=normalize(cameraPosition-vPos), kR=reflect(-kV,kN); outgoingLight*=.80+.20*smoothstep(-.7,.4,kN.y); outgoingLight+=vec3(1.,.93,.84)*(.26*smoothstep(.62,.74,kR.y)*smoothstep(1.,.88,kR.y)+.30*uIn*smoothstep(.25,.0,abs(kR.y-.30+.12*sin(vObj.z*.3)))); }' });

  // ---------- slupka a vnitřek ----------
  const step = low ? 4 : 2, M = low ? 16 : 40, rows = RINGS.filter((r, i) => i % step === 0 || i < (low ? 14 : 56)), 
    // hranice břicha: vpředu spára tlamy, za koutkem klesá pod prsní ploutev a mizí u ocasu; 0,5 = okraj
    edge = (l) => (l < 96 ? seam(l) : seam(96) + (-0.62 - seam(96)) * smooth(92, 190, l) - 0.95 * smooth(230, 335, l)), belly = (f, l, flag) => { const e = Math.asin(Math.max(-1, Math.min(1, Math.sin(f)))), v = 0.5 + (edge(l) - e) * 0.9; return Math.min(1, Math.max(0, l < 96 ? (flag > 0 ? Math.min(v, 0.42) : Math.max(v, 0.6)) : v)); };
  const shell = (off, inner) => { for (const flag of [1, -1]) {
    const pos = [], uv = [], col = [], idx = [], L = rows.filter((r) => !inner || r.l < 330); L.forEach((r, i) => { const q = seam(r.l), f0 = flag > 0 ? q : Math.PI - q, f1 = flag > 0 ? Math.PI - q : 2 * Math.PI + q; for (let k = 0; k <= M; k++) { const f = f0 + (f1 - f0) * k / M; pos.push(...(inner ? hull : skin)(r, f, off)); uv.push((k / M - 0.5) * (f1 - f0) * 52, flag); const b = belly(f, r.l, flag); col.push(b, b, b); if (i && k) { const a = (i - 1) * (M + 1) + k - 1, c = a + M + 1; inner ? idx.push(a, a + 1, c, a + 1, c + 1, c) : idx.push(a, c, a + 1, a + 1, c, c + 1); } } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    if (big && !inner) bay.wake.trace(g);
    put(key(inner ? 'nitro' : 'kuze'), g, { key: 'telo', shadow: false }); } };
  shell(0, false); shell(2.6, true);
  const add = (g, color, flag = 0, tag = 0) => { const n = g.attributes.position.count, u = new Float32Array(n * 2); for (let i = 0; i < n; i++) { u[i * 2] = tag; u[i * 2 + 1] = flag; } g.setAttribute('uv', new T.BufferAttribute(u, 2)); put(key('dil'), g, { color, key: 'telo', shadow: false }); };
  const ball = (r, n = 18) => new T.SphereGeometry(1, low ? Math.max(8, n >> 1) : n, low ? 6 : Math.round(n * 0.65)).scale(...r);
  const solid = (mat, g, color, flag = 0, u = 500) => { const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = u; a[i * 2 + 1] = flag; } g.setAttribute('uv', new T.BufferAttribute(a, 2)); put(key(mat), g, { color, key: 'telo', shadow: false }); };
  // části zapuštěné do těla zvenku zakrývá kůže a zevnitř by prosvítaly stěnou tlamy: trojúhelníky celé pod povrchem se vynechají
  const shown = (g) => { const p = g.attributes.position, D = []; for (let i = 0; i < p.count; i++) D.push(depth([p.getX(i), p.getY(i), p.getZ(i)])); const s = g.index.array, k = []; for (let i = 0; i < s.length; i += 3) { const q = [D[s[i]], D[s[i + 1]], D[s[i + 2]]]; if (Math.min(...q) < -0.5 && Math.max(...q) < 1.8) k.push(s[i], s[i + 1], s[i + 2]); } g.setIndex(k); return g; };
  // síť bodů fn(i, j) → plocha; keep vynechá čtverce mimo tvar
  const sheet = (ni, nj, fn, flip, keep) => { const pos = [], idx = []; for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) pos.push(...fn(i, j)); for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { if (keep && !keep(i, j)) continue; const a = i * (nj + 1) + j, c = a + nj + 1; flip ? idx.push(a, c, a + 1, a + 1, c, c + 1) : idx.push(a, a + 1, c, a + 1, c + 1, c); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  // poleva jako výška nad plochou: pás s oblými kapkami; d > 0 uvnitř
  const rnd = (k, n) => { const v = Math.sin((k + 1) * n) * 43758.5; return v - Math.floor(v); }, union = (a, b, k = 4) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.max(a, b) + h * h * k * 0.25; };
  const lift = (d, t = 2.7) => (d > 0 ? t * Math.sqrt(1 - (1 - Math.min(1, d / (t * 1.25))) ** 2) : Math.max(-1.6, d * 1.3)), capsule = (x, y, x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, t = Math.min(1, Math.max(0, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy))); return w - Math.hypot(x - x0 - dx * t, y - y0 - dy * t); };
  // zaoblený kvádr: koule vytlačená do rohů
  const block = (w, h, d, n = low ? 10 : 18) => { const g = new T.SphereGeometry(1, n, Math.round(n * 0.7)), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = (x ** 4 + y ** 4 + z ** 4) ** -0.25; p.setXYZ(i, x * q * w, y * q * h, z * q * d); } g.computeVertexNormals(); return g; };
  const blue = new T.Color(...light).multiplyScalar(0.62).getHex();

  // ---------- rty, dásně, zuby ----------
  const lipAt = (flag, off, dy) => { const L = [], one = (l, sd) => { const q = seam(l), p = skin(ring(l), sd ? Math.PI - q : q, off + 4.5 * smooth(98, 114, l)); p[1] += dy * flag; return p; }, ls = []; for (let l = 114; l >= 1; l -= l > 14 ? 5 : 1.5) ls.push(l); for (const l of ls) L.push(one(l, 0)); for (const l of ls.reverse()) L.push(one(l, 1)); return L; };
  for (const flag of [1, -1]) {
    solid('kuze', kit.tube(lipAt(flag, 1.4, 1.6), (u) => 0.6 + (flag > 0 ? 3.1 : 2.7) * Math.sin(Math.PI * u) ** 0.35, { sides: low ? 7 : 12, cap: true }), flag > 0 ? 0x000000 : 0xffffff, flag, flag > 0 ? 500 : 640); const gum = lipAt(flag, 4.4, 1); add(kit.tube(gum, 2, { sides: 7 }), 0xb8324c, flag);
    const W = flag > 0 ? 6.1 : 5.4, len = [0]; for (let i = 1; i < gum.length; i++) len.push(len[i - 1] + Math.hypot(gum[i][0] - gum[i - 1][0], gum[i][2] - gum[i - 1][2])); const mid = len.at(-1) / 2;
    const at = (q) => { let i = 1; while (i < len.length - 1 && len[i] < q) i++; const t = (q - len[i - 1]) / (len[i] - len[i - 1]), a = gum[i - 1], b = gum[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, Math.atan2(b[0] - a[0], b[2] - a[2])]; };
    for (let n = -8; n <= 8; n++) { const c = n + 0.5, o = Math.abs(c), q = mid + c * W * 2.04; if (flag < 0 && (o < 5 || o > 7.6)) continue; if (n === 8) continue; const p = at(q), h = flag > 0 ? 5.6 - 0.34 * o : 4; const g = block(2.8, h, W * 0.96), a = g.attributes.position, m = new Float32Array(a.count * 2); for (let e = 0; e < a.count; e++) { m[e * 2] = 900 + a.getZ(e) / W * 1.5 + a.getY(e) / h * 0.8 + n; m[e * 2 + 1] = flag; } g.rotateY(p[3]).translate(p[0], p[1] - flag * h * 0.78, p[2]); g.setAttribute('uv', new T.BufferAttribute(m, 2)); put(key('dil'), g, { color: 0xfff1dc, key: 'telo', shadow: false }); }
  }

  // ---------- oči vpředu, obočí, vrásky, tváře ----------
  for (const o of [-1, 1]) {
    const z = -6 + o * EYE.z, y = EYE.y, n = unit([-1, (face(y + 7, z) - face(y - 7, z)) / 14 * 0.7, (face(y, z + 7) - face(y, z - 7)) / 14 * 0.7]), sd = unit(cross(n, [0, 1, 0])).map((v) => -v), up = unit(cross(sd, n)), sg = Math.sign(sd[2]), side = sd.map((v) => v * sg), top = up.map((v) => v * Math.sign(up[1]));
    const c = [face(y, z), y, z].map((v, q) => v + n[q] * 2.6), P = (a, b, h) => c.map((v, q) => v + side[q] * a + top[q] * b + n[q] * h);
    const nr = low ? 6 : 12, na = low ? 20 : 44, col = [], lens = sheet(nr, na, (i, j) => { const r = i / nr, f = j / na * Math.PI * 2, a = Math.cos(f) * r, b = Math.sin(f) * r; col.push(a * 0.5 + 0.5, b * 0.5 + 0.5, 0); return P(a * EYE.rx, b * EYE.ry, 6.2 * Math.sqrt(1 - r * r * 0.96) - 1.2); }, true);
    lens.setAttribute('color', new T.Float32BufferAttribute(col, 3)); { const uv = new Float32Array(col.length / 3 * 2); for (let i = 1; i < uv.length; i += 2) uv[i] = 1; lens.setAttribute('uv', new T.BufferAttribute(uv, 2)); } put(key('oko'), lens, { key: 'telo', shadow: false });
    // okraj víček: nahoře silnější, přechází do kůže
    const rim = []; for (let k = 0; k <= (low ? 18 : 40); k++) { const f = k / (low ? 18 : 40) * Math.PI * 2; rim.push(P(Math.cos(f) * (EYE.rx + 0.9), Math.sin(f) * (EYE.ry + 0.9), -0.9)); } solid('kuze', shown(kit.tube(rim, (u) => 1.8 + 1.7 * Math.max(0, Math.sin(u * Math.PI * 2)) ** 1.3, { sides: low ? 6 : 12, closed: true })), 0x000000, 1);
    // obočí leží na čele
    const brow = []; for (let k = 0; k <= 14; k++) { const t = k / 14 - 0.5, yy = y + EYE.ry + 7 - 17 * t * t - 3.4 * t, zz = z + o * (t * 28 + 0.5), m = unit([-1, (face(yy + 2, zz) - face(yy - 2, zz)) / 4, (face(yy, zz + 2) - face(yy, zz - 2)) / 4]); brow.push([face(yy, zz), yy, zz].map((v, q) => v + m[q] * 3.4)); } solid('kuze', shown(kit.tube(brow, (u) => 0.5 + 3.5 * Math.sin(Math.PI * (0.06 + u * 0.88)) ** 0.8, { sides: low ? 6 : 12, cap: true })), 0x000000, 1);
    // prsní ploutev: list s oblou náběžnou hranou, špička se noří do vody
    const b = hull(ring(132), o > 0 ? 0.02 : Math.PI - 0.02), nt = low ? 10 : 24, nf = low ? 10 : 22;
    const fin = sheet(nt, nf, (i, j) => { const t = i / nt, f = j / nf * Math.PI * 2, w = 17 * Math.max(0, 1 - t ** 2.6) ** 0.5 * (1 - 0.38 * t) + 0.05, th = 7.5 * (1 - t) ** 0.8 + 0.9 * Math.max(0, 1 - t ** 6) ** 0.5; return [b[0] + 34 * t * t + Math.cos(f) * w, b[1] + 5 * Math.sin(t * 2.6) - 21 * t * t + Math.sin(f) * th, b[2] + o * (58 * t - 7 - Math.cos(f) * w * 0.25)]; }, o < 0);
    if (big) bay.wake.trace(fin);
    solid('kuze', fin, 0x000000, 0);
  }

  // ---------- karamelová žebra, dýchací otvor, bonbony v krustě ----------
  if (big) { const road = []; for (let s = bay.S.tlama; s < s1; s += 3) road.push(spot(s, 1));
    for (let l = 108, k = 0; l < 318; l += 17, k++) { const r = ring(l), P = []; for (let q = 0; q <= 22; q++) P.push(skin(r, -0.55 + (Math.PI + 1.1) * q / 22, 3.3)); if (P.some((p) => road.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 10.5))) continue; add(kit.tube(P, (u) => 1.05 + 1.5 * Math.sin(u * Math.PI) ** 0.6, { sides: low ? 6 : 9 }), k % 2 ? 0xffb64f : 0xffe2b4); } }
  const hump = hull(ring(big ? SPOUT : 112), Math.PI / 2), F = big ? 1 : 0; solid('kuze', shown(new T.TorusGeometry(7.2, 3.2, low ? 7 : 14, low ? 16 : 36).rotateX(Math.PI / 2).translate(hump[0], hump[1] + 2, hump[2])), 0x000000, F); add(ball([6, 0.8, 6], 16).translate(hump[0], hump[1] + 1.4, hump[2]), 0x05061a, F);
  // ---------- poleva přes hřbet ----------
  const l0 = big ? 40 : 104, l1 = 404, runs = []; for (const o of [-1, 1]) for (let l = l0 + 10, k = o > 0 ? 0 : 50; l < l1 - 8; k++) { const w = 3.4 + rnd(k, 5.7) * 2; runs.push([l, o * 22, l + 3, o * (33 + 24 * rnd(k, 12.9) ** 1.3 * smooth(400, 250, l)), w]); l += w * 2 + 1.5 + rnd(k, 3.3) * 5; } for (let k = 0; k < 6; k++) { const a = -21 + k * 8.4; runs.push([l0 + 14, a, l0 - 1 - 7 * rnd(k, 8.1), a * 1.1, 3 + rnd(k, 4.4)]); }
  // silnice třetí cesty těsně nad hřbetem: poleva pod ní zůstává nízká
  const low2 = []; if (big) { const m = bay.full[2].main; for (let i = 0; i < m.segs; i++) { const p = toLocal(POSES[2], m.px[i], m.py[i], m.pz[i]); if (p[0] > -20 && p[0] < 420) low2.push([...p, m.hw[i]]); } }
  const cover = (l, a) => { let d = Math.min(31 - Math.abs(a), l - l0 - 4 - a * a * 0.008, l1 - l); for (const q of runs) if (Math.abs(l - q[0]) < 26) d = union(d, capsule(l, a, ...q)); return d; };
  { const ni = low ? 90 : 250, nj = low ? 30 : 84, L = (i) => l0 - 14 + (l1 + 2 - l0 + 14) * i / ni, B = (j) => (j / nj * 2 - 1) * 66, D = []; for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) D.push(cover(L(i), B(j))); const at = (i, j) => D[i * (nj + 1) + j];
    let R = null, ri = -1; const g = sheet(ni, nj, (i, j) => { if (ri !== i) { R = ring(L(i)); ri = i; } const p = skin(R, Math.PI / 2 - B(j) / 62, -lift(at(i, j)) * smooth(-10, 70, R.w * 4)); for (const q of low2) if (p[1] > q[1] - 1.6 && Math.hypot(q[0] - p[0], q[2] - p[2]) < q[3] + 3) p[1] = q[1] - 1.6; return p; }, false, (i, j) => Math.max(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)) > -1.2); solid('poleva', g, 0xffffff, F); }
  const DOT = [0xe8102c, 0xff8a10, 0xffcc10, 0x48c020, 0x1a98e8, 0x8a38e0, 0xff4a96];
  for (let k = 0, n = 0; n < (low ? 34 : 100) && k < 900; k++) { const l = l0 + 6 + rnd(k, 12.9) * (l1 - l0 - 70), a = (rnd(k, 78.2) - 0.5) * 88, s = k % 5 === 0 ? 3.4 + rnd(k, 3.1) * 2 : 1.3 + rnd(k, 5.7) * 1.5; if (cover(l, a) < s * 0.8) continue; const c = skin(ring(l), Math.PI / 2 - a / 62, -Math.max(2.4, s - 1.4)); if (Math.hypot(c[0] - hump[0], c[2] - hump[2]) < 14 + s || low2.some((q) => Math.hypot(q[0] - c[0], q[2] - c[2]) < q[3] + 3 + s && q[1] - 2.4 < c[1] + s)) continue; n++; add(k % 6 === 2 ? new T.CapsuleGeometry(s * 0.5, s * 1.6, 4, 10).rotateZ(Math.PI / 2).rotateY(rnd(k, 9.3) * 6).translate(...c) : ball([s, s * 0.92, s], k % 5 ? 12 : 22).translate(...c), DOT[Math.floor(rnd(k, 41.7) * 7)], F); }

  // ---------- ocasní ploutev: vztyčená, s krustou ----------
  { const e = ring(LEN - 2), nt = low ? 22 : 84, nf = low ? 16 : 48;
    for (const o of [-1, 1]) {
      const at = (t, f, h = 0) => { const lo = [66 * t ** 0.8, -20 + 78 * t ** 1.45], hi = [66 * t, 9 + 49 * t + 15 * Math.sin(Math.PI * t) ** 0.9], m = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], dx = hi[0] - m[0], dy = hi[1] - m[1], r = Math.hypot(dx, dy) || 1, k = (r + h) / r, th = 9.5 * (1 - t) ** 0.75 + 1.6 * Math.max(0, 1 - t ** 8) ** 0.5 + h, a = m[0] + dx * k * Math.cos(f), b = m[1] + dy * k * Math.cos(f), n = Math.sin(f) * th; return [0, 1, 2].map((q) => e.c[q] + e.s[q] * o * a + e.t[q] * b + e.u[q] * n); };
      solid('kuze', sheet(nt, nf, (i, j) => at(i / nt, j / nf * Math.PI * 2), o < 0), 0x000000, 0);
      // poleva stéká od horního okraje po obou stranách
      const drops = []; for (let k = 0, x = 3; x < 62; k++) { const w = 3.3 + rnd(k + o * 9, 6.1) * 1.8; for (const s of [-1, 1]) drops.push([x, 0, x, s * (7 + 11 * rnd(k + s * 3, 12.3)) * smooth(74, 30, x), w]); x += w * 2 + 1.5 + rnd(k, 7.7) * 3; }
      const d = (t, f) => { const x = t * 72, y = Math.sin(f / 2) ** 2 * (30 - 24 * t) * Math.sign(f); let v = Math.min(6.5 - 4 * t - Math.abs(y), 70 - x); for (const q of drops) v = union(v, capsule(x, y, ...q), 3); return v; }, F2 = (j) => (j / nf * 2 - 1) * Math.PI, ok = (i, j) => d(i / nt, F2(j)) > -1.2;
      solid('poleva', sheet(nt, nf, (i, j) => at(i / nt, F2(j), lift(d(i / nt, F2(j)), 1.9)), o < 0, (i, j) => ok(i, j) || ok(i + 1, j) || ok(i, j + 1) || ok(i + 1, j + 1)), 0xffffff, 0);
      for (let k = 0; k < (low ? 5 : 11); k++) { const t = 0.08 + k / 11 * 0.78, s = 1.1 + rnd(k + o, 5.2) * 1.5; add(ball([s, s, s], 12).translate(...at(t, (rnd(k, 3.9) - 0.5) * 1.3 + (k % 2 ? 0.25 : -0.25), 1.6)), DOT[(k * 3 + (o > 0 ? 2 : 0)) % 7]); }
    } }
  kit.layer(); return { group: G, jaw, look, blink, hump };
}

export function buildWhale(kit) {
  const { bay } = kit, W = buildBody(kit, 'Velryba'), G = W.group, S = bay.S, clamp = (x, a, b) => Math.min(b, Math.max(a, x)); let open = 1, was = 0;
  function move(from, to, u, t, world) {
    const P = POSES[u < 0.5 ? from : to], still = from === to || u >= 1, sink = still ? 0 : 92 * Math.sin(Math.PI * u) ** 0.8, way = u < 0.5 ? from : to, dt = clamp(t - was, 0, 0.1); was = t;
    bay.wake.strength.value = 1 - smooth(0, 12, sink);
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
