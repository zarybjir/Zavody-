// Vodopády, opar, dno, světlo shora a částice Pendrekové propasti. Všechno běží ve vlastních shaderech nad jednou malou
// šumovou texturou (levnější než počítaný šum) a míchá se s předem násobenou průhledností: jedna síť zvládne krycí i přičítaný díl.
import { mulberry32 } from '../../core/util.js';
import { lipRocks } from './water-rocks.js';

const RAD = Math.PI / 180;
// Vodopády: th = úhel, top = výška pramene, w = šířka nahoře (m), step = výšky lavic, přes které voda přepadá, end = výška rozplynutí.
// Hlavní (bez lavic) padají z převislého svahu volně až pod most: dva až tři na každém z pohledů k1, k2, k4; ostatní jsou stupňovité u stěny.
// Úhly se vyhýbají oknům galerií (−84, −77, −71, −9 až 10), ústím, mostu (109) i řece (152); pod římsami jen hluboký pramen.
export const FALLS = [
  { th: -94.5, top: 122, w: 12.5, end: -200 },
  { th: -58, top: 128, w: 13.5, end: -200 },
  { th: -41, top: 112, w: 16, step: [56], end: -204 },
  { th: -22, top: 92, w: 10, step: [34, -40], end: -184 },
  { th: 24, top: 150, w: 14, end: -206 },
  { th: 45, top: 86, w: 10.5, step: [30, -46], end: -190 },
  { th: 63, top: 138, w: 13, end: -206 },
  { th: 88, top: 94, w: 10.5, step: [66, -30], end: -196 },
  { th: 123.6, top: 100, w: 10.5, step: [-46], end: -200 },
  { th: 169, top: -26, w: 10, end: -198 },
];

const NOISE = `uniform sampler2D uN; uniform float uTime;\n`;

// dlaždicový šum 128 × 128, čtyři nezávislé kanály 0–1 (tři vrstvy zjemnění); na trati nezávisí, drží se jednou pro celou hru
let NOISE_TEX = null;
function noiseTexture(T) {
  if (NOISE_TEX) return NOISE_TEX; const rnd = mulberry32(4711), n = 128, out = new Uint8Array(n * n * 4), f = (t) => t * t * (3 - 2 * t);
  for (let ch = 0; ch < 4; ch++) {
    const a = new Float32Array(n * n); let lo = 9, hi = -9;
    for (let o = 0, g = 5, k = 1; o < 4; o++, g *= 2, k *= 0.52) {
      const L = Float32Array.from({ length: g * g }, rnd);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = i / n * g, y = j / n * g, xi = x | 0, yi = y | 0, u = f(x - xi), v = f(y - yi), x1 = (xi + 1) % g, y1 = (yi + 1) % g;
        a[j * n + i] += k * ((L[yi * g + xi] * (1 - u) + L[yi * g + x1] * u) * (1 - v) + (L[y1 * g + xi] * (1 - u) + L[y1 * g + x1] * u) * v);
      }
    }
    for (const q of a) { lo = Math.min(lo, q); hi = Math.max(hi, q); }
    for (let i = 0; i < n * n; i++) out[i * 4 + ch] = 255 * (a[i] - lo) / (hi - lo);
  }
  const t = new T.DataTexture(out, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return NOISE_TEX = t;
}

// dráha pádu: od pramene dolů, vždy aspoň 1,6 m před nejbližším výstupkem stěny v celé šířce proudu; pramen i lavice (steps)
// vodu vysunou dál od stěny: teče po desce, přes oblou hranu a padá volně dolů
function pathOf(f, sh) {
  const wall = sh.rockR || sh.wallR, P = [], ds = 4.5, smooth = sh.smooth, len = f.top - f.end, splash = [], width = (s) => f.w * (1.12 + 0.4 * (s / len) ** 1.3 + 0.1 * smooth(0, 14, s));   // kraje jsou průsvitné, proud samotný je o osminu užší
  const lim = (y, w) => { let r = 1e9; for (let k = -2; k <= 2; k++) for (const e of [-2, 0, 2]) r = Math.min(r, wall(f.th + k * (w / 2 + 1) / 2 / 168 / RAD, y + e)); for (const p of sh.shaftPlan?.paths || []) for (const q of p.st) if (Math.abs(sh.dth(q.th, f.th)) < 1.2 && y < q.y + 9 && y > q.y - 5) r = Math.min(r, q.a + 0.4); return r - 1.6; };
  const steps = [{ y: f.top, out: 2.6, top: true }, ...(f.step || []).map((y) => ({ y, out: 4.5 + f.w * 0.2 }))]; let r = lim(f.top, f.w), y = f.top;
  const over = (q) => { let m = r; for (let d = 0; d < 6; d += 3) m = Math.min(m, lim(q.y - d, f.w)); q.wall = r; q.r = r = m - q.out; const a = f.top - q.y;
    for (const [h, x] of [[q.top ? 0.75 : 1.3, q.wall + (q.top ? 2 : 0)], [0.7, q.wall - 0.6], [0.5, q.r + 1.9], [0.15, q.r + 0.6], [-1, q.r - 0.25]]) P.push({ y: q.y + h, r: x, s: a + (q.wall - x) * 0.6 + 1.5 - h, w: width(a) * (h > 0.6 ? 1 : 1.12) }); r -= 0.25; y = q.y - 1; };
  steps.forEach((q, i) => {
    over(q); if (!q.top) splash.push([q.y, q.wall - 0.5, 1.2]);
    for (const end = steps[i + 1] ? steps[i + 1].y + 2.5 : f.end; (y -= ds) > end;) {
      const s = f.top - y, was = r; r = Math.min(r - 0.5 * Math.exp((y - q.y) / 9), Math.max(lim(y, width(s)), was - 3)); P.push({ y, r, s: s + 3, w: width(s), free: 1 }); if (was - r > 2.2) splash.push([y, r, 0.6]);
    }
  });
  for (let i = P.length - 2; i >= 0; i--) if (P[i].free && P[i + 1].free) P[i].r = Math.min(P[i].r, P[i + 1].r + 0.9);   // výstupek skály proud obloukem mine, nezalomí se o něj
  return { P, steps, splash };
}

export function buildWater(kit, sh) {
  const { T, root, low, AIR, clock, rand, lamp } = kit, tex = noiseTexture(T), smooth = sh.smooth, [TX, TZ] = sh.W.TC;
  const on = (th, r, y) => [r * Math.cos(th * RAD), y, r * Math.sin(th * RAD)];
  const mat = (name, uniforms, vertexShader, fragmentShader, o = {}) => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, side: T.DoubleSide, uniforms: { uTime: clock, uN: { value: tex }, ...uniforms }, vertexShader, fragmentShader: NOISE + AIR + fragmentShader, ...o }); m.name = 'propast/' + name; return m; };
  const mesh = (name, geo, m, order) => { const q = new T.Mesh(geo, m); q.name = name; q.renderOrder = order; q.frustumCulled = false; q.matrixAutoUpdate = false; root.add(q); return q; };
  const geom = (at, idx) => { const g = new T.BufferGeometry(); for (const [k, [a, w]] of Object.entries(at)) g.setAttribute(k, new T.Float32BufferAttribute(a, w)); if (idx) g.setIndex(idx); return g; };

  // ---------- závoje: natočené čtverce (0 = chomáč mlhy, 1 = záře podél osy, 2 = pěna, 3 = svazek světla) ----------
  const veil = [];
  const puff = (p, r, k, tint = [0.42, 0.7, 0.95]) => veil.push({ a: p, b: p, r, r1: r, kind: 0, k, tint });
  const foam = (p, r, k) => veil.push({ a: p, b: p, r, r1: r, kind: 2, k, tint: [0.66, 0.95, 1] });
  const beam = (a, b, r, r1, k, tint, kind = 1) => veil.push({ a, b, r, r1, kind, k, tint });

  // ---------- vodopády ----------
  const pos = [], str = [], inf = [], idx = [], drops = [], pp = [], pc = [], pi = [];
  FALLS.forEach((f, n) => {
    const { P, steps, splash } = pathOf(f, sh), a = f.th * RAD, tx = -Math.sin(a), tz = Math.cos(a), nx = low ? 5 : 8, seed = n * 0.373 + 0.11, len = f.top - f.end, base = pos.length / 3;
    P.forEach((q, i) => {
      for (let k = 0; k <= nx; k++) {                                         // vypouklý průřez: ze strany není proud placka
        const u = k / nx * 2 - 1, r = q.r + 0.22 * q.w * u * u * Math.min(1, q.s / 9), x = u * q.w / 2;
        pos.push(r * Math.cos(a) + tx * x, q.y, r * Math.sin(a) + tz * x); str.push(u, q.s, q.w, seed); inf.push(q.s / len, len);
        if (i && k) { const v = base + i * (nx + 1) + k; idx.push(v - nx - 2, v - nx - 1, v - 1, v - nx - 1, v, v - 1); }
      }
    });
    const at = (y) => P.find((q) => q.y <= y) || P[P.length - 1];
    // světlo vody na skále: řada zdrojů těsně před proudem, do hloubky slábne
    for (let y = f.top - 3; y > -170; y -= 15) { const q = at(y); lamp(on(f.th, q.r - 3.5, y), { color: 0x2fcdf2, r: 26 + q.w * 1.1, power: 0.85 * (1 - 0.45 * smooth(-40, -170, y)), halo: 0 }); }
    const T0 = P[4], cut = at(-120);
    beam(on(f.th, T0.r - 1, f.top + 2), on(f.th, cut.r - 1, -150), f.w * 1.15 + 4, f.w * 1.9 + 6, 0.42, [0.09, 0.56, 0.82]);
    foam(on(f.th, T0.r - 0.5, f.top - 1), f.w * 0.5, 0.3);
    for (const [y, r, k] of splash) { foam(on(f.th, r - 1.6, y + 1.4), f.w * 0.6, 0.8 * k); foam(on(f.th + 1.4, r - 1, y + 0.9), f.w * 0.42, 0.6 * k); foam(on(f.th - 1.4, r - 1, y + 0.7), f.w * 0.42, 0.6 * k); puff(on(f.th, r - 3, y + 2.5), f.w * 1.15 + 4, 0.34 * k, [0.45, 0.86, 1]); }
    // pata: proud se rozplyne v chuchvalcích
    for (let k = 0; k < (low ? 4 : 7); k++) { const y = -62 - k * 20 - rand() * 8, q = at(y); puff(on(f.th + (rand() - 0.5) * 9, q.r - 5 - rand() * 9, y), 17 + k * 2.6 + rand() * 6, 0.52 + 0.05 * k, [0.5, 0.86, 1]); }
    for (let k = 0; k < (low ? 26 : 60); k++) drops.push({ f, at, x: (rand() - 0.5) * 1.9, d: rand(), len, tx, tz });
    lipRocks(kit, sh, f, steps);
    // tůňka na lavici: svítící hladina od skály k hraně, širší než proud; kruhy se šíří od místa dopadu
    for (const q of steps) if (!q.top) { const W = f.w * 0.7, b = pp.length / 3, y = q.y + 0.42, R0 = q.wall + 3, R1 = q.r + 1.1; for (let j = 0; j <= 4; j++) for (let k = 0; k <= 12; k++) { const u = k / 6 - 1, v = j / 4, r = R0 + (R1 - R0) * v * (1 - 0.45 * Math.abs(u) ** 2.4), p = on(f.th + u * W / 168 / RAD, r, y); pp.push(...p); pc.push(u * W, (r - q.wall) / (R1 - q.wall), Math.max(Math.abs(u), 0), seed); if (j && k) { const m = b + j * 13 + k; pi.push(m - 14, m - 1, m - 13, m - 13, m - 1, m); } } lamp(on(f.th, q.r - 2, q.y + 5), { color: 0x49dcff, r: 24, power: 1.1, halo: 0 }); }
  });
  mesh('Tůňky', geom({ position: [pp, 3], q: [pc, 4] }, pi), mat('tunky', {},
    `attribute vec4 q; varying vec4 vQ; varying vec3 vP; void main(){ vQ=q; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    `varying vec4 vQ; varying vec3 vP; void main(){ float t=uTime, d=length(vec2(vQ.x*.5,(vQ.y-.18)*6.)), n=texture2D(uN,vP.xz*.09+vQ.w+t*.05).r, m=texture2D(uN,vP.zx*.17-t*.08).g;
      float ring=.5+.5*sin(d*2.2-t*5.+n*4.), foam=smoothstep(.55,.95,m*.6+n*.3+.55*exp(-d*.42)); vec3 c=mix(vec3(.05,.48,.72),vec3(.35,.88,1.),clamp(n*.7+ring*.3*exp(-d*.12),0.,1.)); c=mix(c,vec3(.86,1.,1.),foam);
      float a=.9*smoothstep(1.,.72,vQ.z+(n-.5)*.25), air=airAmount(vP,cameraPosition); gl_FragColor=vec4(mix(c,airColor(vP.y)*1.15,air*.4)*a,a); }`), 1);
  mesh('Vodopády', geom({ position: [pos, 3], str: [str, 4], inf: [inf, 2] }, idx), mat('vodopady', {},
    `attribute vec4 str; attribute vec2 inf; varying vec4 vS; varying vec2 vI; varying vec3 vP; void main(){ vS=str; vI=inf; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    `varying vec4 vS; varying vec2 vI; varying vec3 vP;
    void main(){
      float x=vS.x*vS.z*.5, s=vS.y, sd=vS.w, t=uTime;
      float a=texture2D(uN,vec2(x*.055+sd,s*.0062-t*.17)).r, b=texture2D(uN,vec2(x*.15+sd*3.,s*.013-t*.42)).g, c=texture2D(uN,vec2(x*.37+sd*5.,s*.026-t*.95)).b;
      float h=texture2D(uN,vec2(x*.95-sd*2.,s*.034-t*1.25)).r, g=texture2D(uN,vec2(x*.8+sd,s*.21-t*6.)).a;
      float e=1.-abs(vS.x), low=smoothstep(.42,1.,vI.x);
      float body=smoothstep(0.,.62,e+(a-.55)*.42+(b-.5)*.3-low*.1), core=smoothstep(.28,.95,e+(a-.5)*.5+(c-.5)*.25);   // měkký kraj, plné jádro
      float fil=texture2D(uN,vec2(x*1.7+sd*7.,s*.011-t*.8)).b, nit=texture2D(uN,vec2(x*.62-sd*4.,s*.0085-t*.62)).a;                       // jemné svislé prameny: úzké v šířce, dlouhé po pádu
      float px=smoothstep(.9,.2,fwidth(x)*1.7*12.8), rib=smoothstep(.34,.70,nit*.62+mix(.5,fil,px)*.38);
      float strand=smoothstep(.36,.80,b*.42+c*.42+h*.3)*(.35+.65*rib), white=smoothstep(.62,.98,c*.34+h*.28+a*.12+rib*.18+.22*exp(-s*.16)+.08*core);
      float al=body*(.42+.46*core+.35*smoothstep(.2,.75,a*.5+b*.6))*smoothstep(0.,6.,s+(b-.5)*7.-.5);   // pramen začíná rozedraně, žádný rovný řez
      al*=.70+.42*rib; al*=1.-smoothstep(-.12,.75,low*1.25-(1.-b)*.45-.05); al=min(al,1.);
      vec3 col=mix(vec3(.02,.30,.50),vec3(.13,.74,.90),strand); col=mix(col,vec3(.42,.93,.98),core*(.20+.30*rib+.50*rib*strand)); col=mix(col,vec3(.86,1.,1.),white*(.25+.6*core));
      col+=vec3(.5,.9,1.)*smoothstep(.76,.93,g*(.55+.6*h))*.8;
      float air=airAmount(vP,cameraPosition); col=mix(col,airColor(vP.y)*1.15,air*.38); al*=1.-.26*air;
      gl_FragColor=vec4(col*al,al*.86);
    }`), 2);

  // ---------- chuchvalce kolem věže a v hloubce ----------
  const more = low ? 0.55 : 1;
  for (let k = 0; k < 26 * more; k++) { const a = rand() * 6.283, d = 27 + rand() * 24, y = -58 - 140 * rand() ** 0.8; puff([TX + Math.cos(a) * d, y, TZ + Math.sin(a) * d], 18 + rand() * 13, 0.4 + 0.25 * smooth(-60, -160, y)); }
  for (let k = 0; k < 34 * more; k++) { const th = rand() * 360, y = -72 - 130 * rand(), r = 60 + (sh.wallR(th, y) - 84) * Math.sqrt(rand()); puff(on(th, r, y), 22 + rand() * 16, 0.32 + 0.25 * smooth(-60, -180, y)); }
  // mlžné chuchvalce na úrovni teras: oddělují skupiny na stěně od věže
  for (let k = 0; k < 20 * more; k++) { const th = -118 + 172 * (k + rand()) / (20 * more), y = -34 + 62 * rand(); puff(on(th, 112 + 26 * rand(), y), 26 + rand() * 14, 0.2 + 0.12 * rand(), [0.34, 0.66, 0.98]); }
  // ---------- světlo shora: šikmé svazky od stropu ----------
  for (const [x, z, dx, dz, r, k] of [[-22, 8, -34, 26, 15, 1], [18, -30, 14, -40, 20, 0.8], [40, 22, 40, 44, 13, 0.9], [-8, -46, -46, -50, 17, 0.7], [6, 46, -14, 56, 12, 0.85], [48, -10, 70, 2, 16, 0.6]].slice(0, low ? 3 : 6)) beam([x, 172, z], [x + dx, -30, z + dz], r, r * 2.6, 0.17 * k, [0.4, 0.68, 1], 3);

  for (let k = 0; k < 7; k++) puff(on(k * 51 + 12, 58 + (k % 2) * 12, 150 + (k % 3) * 6), 46, 0.34, [0.24, 0.47, 0.84]); beam([0, 176, 0], [14, 40, -8], 62, 92, 0.2, [0.2, 0.42, 0.8], 3);   // změkčení okraje otvoru ve stropě
  // sloup světla z otvoru dopadá na korunu a opírá se o věž: široký měkký plášť a užší jasné jádro
  beam([26, 178, -12], [TX, -36, TZ], 42, 94, 0.93, [0.24, 0.58, 1], 3); beam([34, 178, -16], [TX, 96, TZ], 13, 27, 0.62, [0.46, 0.74, 1], 3);
  // vrstvy mlhy za věží (z mostu i ze startu k4 ji oddělují od protější stěny) a opar kolem její paty
  for (let k = 0; k < 14 * more; k++) { const th = -88 + 112 * (k + rand()) / (14 * more), y = 4 + 104 * rand(); puff(on(th, 122 + 18 * rand(), y), 34 + rand() * 14, 0.36 + 0.12 * rand(), [0.28, 0.56, 0.96]); }
  for (let k = 0; k < 10 * more; k++) { const a = k * 2.4, d = 40 + rand() * 16; puff([TX + Math.cos(a) * d, -26 - 34 * rand(), TZ + Math.sin(a) * d], 20 + rand() * 10, 0.3, [0.42, 0.74, 1]); }

  veil.sort((p, q) => (p.kind === 3) - (q.kind === 3) || p.a[1] - q.a[1]);    // zdola nahoru: kamera je vždy nad oparem
  const q = new T.PlaneGeometry(2, 2), vg = new T.InstancedBufferGeometry(); vg.index = q.index; vg.setAttribute('position', q.attributes.position); vg.instanceCount = veil.length;
  const ia = (name, w, fn) => vg.setAttribute(name, new T.InstancedBufferAttribute(Float32Array.from(veil.flatMap(fn)), w));
  ia('pa', 4, (o) => [...o.a, o.r]); ia('pb', 4, (o) => [...o.b, o.r1]); ia('tint', 4, (o) => [...o.tint, o.k]); ia('what', 2, (o) => [o.kind, rand()]);
  mesh('Opar a záře vody', vg, mat('zavoje', {},
    `attribute vec4 pa, pb, tint; attribute vec2 what; varying vec2 vU; varying vec4 vT; varying vec3 vP; varying vec3 vW; uniform float uTime;
    void main(){
      vU=position.xy; vT=tint; vec3 c=pa.xyz; float r=pa.w, k=1.;
      if(what.x==1.||what.x==3.){
        float v=.5-.5*position.y; c=mix(pa.xyz,pb.xyz,v); r=mix(pa.w,pb.w,v); vec3 ax=normalize(pb.xyz-pa.xyz), e=normalize(c-cameraPosition), sd=normalize(cross(ax,e));
        vP=c+sd*position.x*r; k=1.-smoothstep(.75,.97,abs(dot(ax,e))); r=6.;
      } else {
        c.x+=sin(uTime*.11+what.y*40.)*r*.12; c.y+=sin(uTime*.17+what.y*70.)*r*.06;
        vP=c+(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*position.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*position.y)*r;
        k=smoothstep(r*.9,r*2.4,distance(c,cameraPosition));                  // zblízka se chuchvalec rozplyne, neořízne se o kameru
      }
      vT.a*=k; vW=vec3(what,pa.w);
      vec4 m=viewMatrix*vec4(vP,1.); m.xyz*=1.-min(.12,r*.6/max(1.,length(m.xyz)));   // přitažení ke kameře po paprsku: žádný řez o skálu
      gl_Position=projectionMatrix*m;
    }`,
    `varying vec2 vU; varying vec4 vT; varying vec3 vP; varying vec3 vW;
    void main(){
      float air=airAmount(vP,cameraPosition), t=uTime; vec4 o;
      if(abs(vW.x-1.)<.5){ float x=abs(vU.x), y=vU.y*.5+.5; float g=pow(max(0.,1.-x),2.6)*smoothstep(0.,.3,y)*smoothstep(1.,.93,y); g*=(.8+.35*texture2D(uN,vec2(vU.x*.12+vW.y,vP.y*.006+t*.05)).g)*mix(.5,1.3,smoothstep(.10,.46,x));   // svit leží na skále po stranách, jádro proudu nepřepálí
        o=vec4(vT.rgb*g*vT.a*(1.-.55*air),0.); }
      else if(vW.x>2.5){ float x=abs(vU.x), y=vU.y*.5+.5; float g=pow(max(0.,1.-x),1.8)*smoothstep(0.,.75,y); // Úzké proužky uvnitř širokého kuželu, rozostřené do hloubky.
        vec3 shaft=texture2D(uN,vec2(vU.x*.56+vW.y+t*.003,vW.y*7.+y*.023)).rgb;
        float rays=smoothstep(.43,.75,shaft.r*.72+shaft.g*.28);
        g*=.46+.64*shaft.r+rays*(.32+.54*y); o=vec4(vT.rgb*g*vT.a,0.); }
      else {
        float d=length(vU); if(d>1.) discard; bool f=vW.x>1.5; vec2 w=vU*(f?.13:.23)+vW.y*vec2(7.3,3.1);
        float n=texture2D(uN,w+vec2(t*.004,f?-t*.09:-t*.006)).r*.62+texture2D(uN,w*2.3-vec2(t*.008,f?t*.16:0.)).g*.38;
        float k=(1.-d)*(1.-d*.35), a=smoothstep(.0,.58,k*1.32-(1.-n)*.86)*vT.a, lit=clamp(.45+(n-.5)*1.5+vU.y*.22,0.,1.);
        vec3 col=f?mix(vec3(.25,.75,.9),vT.rgb*1.05,lit):mix(airColor(vP.y)*1.05,vT.rgb,max(lit*.66,smoothstep(100.,140.,vP.y)));
        o=vec4(mix(col,airColor(vP.y)*1.12,air*(f?.45:.6))*a,a*(f?.75:.9));
      }
      gl_FragColor=o;
    }`), 4);

  // ---------- opar: vodorovné vrstvy a svítící hladina na dně (jedna síť, kreslí se zdola nahoru) ----------
  const lp = [], li = [], lx = [], nth = low ? 48 : 72, nr = 7;
  [[-228, 1], [-160, 0.8], [-110, 0.72], [-70, 0.6], [-35, 0.42]].forEach(([y, k], j) => {
    if (low && j === 3) return; const b = lp.length / 3;
    for (let i = 0; i <= nr; i++) for (let m = 0; m <= nth; m++) { const th = m / nth * 360, R = sh.wallR(th, y) + (j ? 0 : 3), r = R * (i / nr) ** 0.8, p = on(th, r, y); lp.push(...p); li.push(j ? k : 2, R - r, j * 0.31);
      if (i && m) { const v = b + i * (nth + 1) + m; lx.push(v - nth - 2, v - 1, v - nth - 1, v - nth - 1, v - 1, v); } }
  });
  mesh('Opar v hloubce', geom({ position: [lp, 3], lay: [li, 3] }, lx), mat('opar', { uTC: { value: new T.Vector2(TX, TZ) } },
    `attribute vec3 lay; varying vec3 vL; varying vec3 vP; void main(){ vL=lay; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    `uniform vec2 uTC; varying vec3 vL; varying vec3 vP;
    void main(){
      vec3 e=normalize(vP-cameraPosition); float t=uTime, dn=abs(e.y), tw=distance(vP.xz,uTC), sd=vL.z; vec2 p=vP.xz;
      vec2 par=e.xz/max(.25,dn)*7.;                                           // druhý vzorek o kus dál po paprsku: vrstva dostane tloušťku a stín
      float n=texture2D(uN,p*.0043+sd+vec2(t*.0011,-t*.0007)).r*.6+texture2D(uN,p*.0121-sd+vec2(-t*.0019,t*.0012)).g*.4;
      float m=texture2D(uN,(p+par)*.0043+sd+vec2(t*.0011,-t*.0007)).r*.6+texture2D(uN,(p+par)*.0121-sd+vec2(-t*.0019,t*.0012)).g*.4;
      vec3 air=airColor(vP.y); float am=airAmount(vP,cameraPosition);
      if(vL.x>1.5){ vec3 c=mix(vec3(.16,.52,.84),vec3(.66,.95,1.),smoothstep(.42,.8,n)); gl_FragColor=vec4(mix(mix(air,c,smoothstep(2.,55.,vL.y)),air*1.35,am*.7),1.); return; }
      float a=smoothstep(.36,.78,n*.7+m*.3)*vL.x*smoothstep(1.,24.,vL.y)*smoothstep(17.,40.,tw)*smoothstep(.05,.34,dn);
      a*=smoothstep(8.,40.,distance(vP,cameraPosition));
      float lit=clamp(.5+(n-m)*3.2+(n-.55)*.9,0.,1.);
      float shaft=1.-smoothstep(25.,140.,tw+26.*(m-.5));
      vec3 c=mix(air*.92,vec3(.56,.86,1.),lit*(.50+.48*shaft));
      gl_FragColor=vec4(mix(c,air*1.5,am*.42)*a,a);
    }`), 3);

  // ---------- modrý vzduch před protější stěnou: jeden svislý plášť, který odděluje věž od skály ----------
  const cp = [], ci = []; for (let j = 0; j <= 9; j++) for (let m = 0; m <= 48; m++) { const y = 158 - 298 * j / 9, p = on(m * 7.5, Math.min(137, sh.wallR(m * 7.5, y) - 9), y); cp.push(...p); if (j && m) { const v = j * 49 + m; ci.push(v - 50, v - 1, v - 49, v - 49, v - 1, v); } }
  mesh('Modrý vzduch', geom({ position: [cp, 3] }, ci), mat('vzduch', {},
    `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    `varying vec3 vP; void main(){
      float d=distance(vP,cameraPosition), th=atan(vP.z,vP.x)*.9549;            // 6 opakování kolem, šev se neukáže
      float n=texture2D(uN,vec2(th,vP.y*.0062-uTime*.0016)).r*.6+texture2D(uN,vec2(th*2.+uTime*.003,vP.y*.0105)).g*.4;
      float up=smoothstep(-45.,45.,vP.y), k=smoothstep(78.,245.,d)*(1.-smoothstep(135.,172.,vP.y))*smoothstep(-150.,-80.,vP.y);   // blízká a střední skála zůstává tmavě fialová, modrý opar leží v hloubce a řídne nahoru
      float a=k*mix(.55+.35*n,.24+.37*n*n,up); vec3 c=mix(vec3(.22,.51,.94),vec3(.13,.36,.78),up); gl_FragColor=vec4(c*a,a);
    }`), 1);

  // ---------- otvor ve stropě: mírně vypouklý světelný disk ----------
  const dp = [], dx = []; for (let i = 0; i <= 5; i++) for (let m = 0; m <= 36; m++) { const a = m / 36 * 6.2832, r = 128 * i / 5; dp.push(Math.cos(a) * r, 184 - 14 * (i / 5) ** 2, Math.sin(a) * r); if (i && m) { const v = i * 37 + m; dx.push(v - 38, v - 1, v - 37, v - 37, v - 1, v); } }
  mesh('Světlo shora', geom({ position: [dp, 3] }, dx), mat('nebe', {},
    `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    `varying vec3 vP; void main(){ float r=length(vP.xz)/128., n=texture2D(uN,vP.xz*.0045+uTime*.0012).r*.6+texture2D(uN,vP.xz*.012-uTime*.0016).g*.4;
      float k=1.-smoothstep(.02,.68,r+(n-.5)*.22); vec3 c=mix(vec3(.05,.15,.36),vec3(.22,.50,.86),smoothstep(0.,.55,k)); c=mix(c,vec3(.72,.90,1.),smoothstep(.45,1.,k)); gl_FragColor=vec4(c,1.); }`, { transparent: false }), -5);

  // ---------- částice: teplé jiskřičky, cukrový prach a kapky u vodopádů ----------
  const sp = [], sa = [], sb = [];
  for (let k = 0; k < (low ? 420 : 1100); k++) { const th = rand() * 360, y = -60 + 175 * rand(), r = Math.sqrt(rand()) * 150, p = on(th, r, y), warm = rand() < 0.42; sp.push(...p); sa.push(warm ? 1 : 0, 0.05 + 0.10 * rand() ** 2, rand(), 0); sb.push(0, 0); }
  // světýlka na dně: jantarové lucerničky pekáren prosvítají oparem v hloubce
  for (let k = 0; k < (low ? 50 : 110); k++) { const th = rand() * 360, y = -212 + 120 * rand() ** 1.4, p = on(th, Math.min(sh.wallR(th, y) - 4, 60 + 125 * Math.sqrt(rand())), y); sp.push(...p); sa.push(3, 0.75 + 0.7 * rand(), rand(), 0); sb.push(0, 0); }
  for (const { f, at, x, d, len, tx, tz } of drops) { const q = at(f.top - d * len * 0.75), p = on(f.th, q.r - 0.8 - rand() * 1.6, 0); sp.push(p[0] + tx * x * q.w * 0.6, f.top, p[2] + tz * x * q.w * 0.6); sa.push(2, 0.09 + 0.12 * rand(), d, 30 + rand() * 26); sb.push(d * len * 0.75, 12 + rand() * 10); }
  const pts = new T.Points(geom({ position: [sp, 3], sa: [sa, 4], sb: [sb, 2] }), mat('jiskry', { uH: { value: 720 } },
    `attribute vec4 sa; attribute vec2 sb; varying vec4 vC; uniform float uTime, uH; ${AIR}
    void main(){
      vec3 p=position; float t=uTime, h=sa.z*50., k; vec3 c;
      if(sa.x>2.5){ k=.8+.2*sin(t*1.7+h*5.); c=vec3(1.,.62,.22)*1.5; }
      else if(sa.x>1.5){ float q=fract(sa.z*7.+t*sb.y/sa.w); p.y-=sb.x+q*sa.w; k=sin(q*3.14159)*(.55+.45*sin(t*17.+h*9.)); c=vec3(.6,.97,1.); }
      else { p+=vec3(sin(t*.21+h),sin(t*.16+h*1.7),cos(t*.19+h*2.3))*2.6; p.y+=mod(t*.35+h,14.)-7.; k=.35+.65*pow(.5+.5*sin(t*(.7+fract(h)*1.6)+h*3.),3.); c=mix(vec3(.55,.80,1.)*.7,vec3(1.,.70,.28),sa.x); }
      vec4 m=viewMatrix*vec4(p,1.); float d=length(m.xyz); gl_Position=projectionMatrix*m; float px=sa.y*uH*projectionMatrix[1][1]*2.2/max(1.,-m.z);
      gl_PointSize=clamp(px,2.,22.); k*=min(1.,px/2.+.25)*smoothstep(3.,9.,d)*(1.-(sa.x>2.5?.45:.75)*airAmount(p,cameraPosition)); vC=vec4(c,sa.x>2.5?-k:k);                                             // záporná síla = světýlko na dně, kryje opar pod sebou, ať zůstane jantarové
    }`,
    `varying vec4 vC; void main(){ float d=length(gl_PointCoord*2.-1.); if(d>1.) discard; float k=(pow(1.-d,2.)*.75+exp(-d*d*14.)*.7)*abs(vC.a); gl_FragColor=vec4(vC.rgb*k,vC.a<0.?min(k,1.):0.); }`));
  pts.name = 'Jiskřičky a kapky'; pts.renderOrder = 6; pts.frustumCulled = false; pts.matrixAutoUpdate = false; const size = new T.Vector2(); pts.onBeforeRender = (r) => { r.getDrawingBufferSize(size); pts.material.uniforms.uH.value = size.y; }; root.add(pts);
}
