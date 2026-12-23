// Sirup: téměř černá lesklá tekutina s růžovou pěnou. Vlnky tečou po proudu (uv.x napříč, uv.y po proudu, v metrech),
// odlesky se počítají z nejbližších luceren a krystalů, takže se po hladině táhnou zlaté a bílé pruhy jako v předloze.
import * as T from 'three';
import { mulberry32 } from '../../core/util.js';

export const LAMPS = 7;
// opakovatelný šum: r = výška vlnek, g/b = její sklon, a = chomáčky pěny
let RIPPLE = null, PUFF = null;   // na trati nezávisejí: drží se jednou pro celou hru
function rippleTexture() {
  if (RIPPLE) return RIPPLE; const n = 256, rnd = mulberry32(77), grid = (m) => { const g = Array.from({ length: m * m }, rnd); return (x, y) => { x *= m; y *= m; const xi = Math.floor(x), yi = Math.floor(y), s = (t) => t * t * (3 - 2 * t), u = s(x - xi), v = s(y - yi), q = (a, b) => g[((b % m + m) % m) * m + (a % m + m) % m]; return (q(xi, yi) * (1 - u) + q(xi + 1, yi) * u) * (1 - v) + (q(xi, yi + 1) * (1 - u) + q(xi + 1, yi + 1) * u) * v; }; };
  const o = [[grid(4), 0.5], [grid(8), 0.3], [grid(16), 0.14], [grid(32), 0.05], [grid(64), 0.02]], h = new Float32Array(n * n), dots = Array.from({ length: 90 }, () => [rnd(), rnd(), 0.6 + rnd() * 0.8]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (const [f, a] of o) h[j * n + i] += f(i / n, j / n) * a;
  const d = new Uint8Array(n * n * 4), H = (i, j) => h[((j + n) % n) * n + (i + n) % n];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let b = 9; for (const [x, y, r] of dots) { let p = Math.abs(i / n - x), q = Math.abs(j / n - y); p = Math.min(p, 1 - p); q = Math.min(q, 1 - q); b = Math.min(b, Math.hypot(p, q) * 11 / r); }
    d.set([h[j * n + i] * 255, 128 + (H(i + 1, j) - H(i - 1, j)) * 1800, 128 + (H(i, j + 1) - H(i, j - 1)) * 1800, Math.max(0, 1 - b * b) * 255].map((v) => Math.max(0, Math.min(255, v))), (j * n + i) * 4);
  }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return RIPPLE = t;
}

// chomáče pěny: čtyři shluky bublin; r, g = normála, b = zastínění spár, a = obrys
function puffTexture() {
  if (PUFF) return PUFF; const c = 128, n = c * 2, rnd = mulberry32(23), d = new Uint8Array(n * n * 4), z = new Float32Array(n * n).fill(-9);
  for (let v = 0; v < 4; v++) for (let k = 0; k < 62; k++) {
    const a = rnd() * 6.283, m = Math.sqrt(rnd()) * 0.74, x = Math.cos(a) * m, y = Math.sin(a) * m * 0.78 - 0.06, r = Math.min(0.93 - Math.hypot(x, y), (k < 12 ? 0.42 : k < 34 ? 0.21 : 0.10) * (0.75 + 0.5 * rnd())), w = 0.62 * Math.sqrt(Math.max(0, 1 - m * m)); if (r < 0.03) continue;
    const X = (v % 2 + 0.5 + x / 2) * c, Y = ((v >> 1) + 0.5 + y / 2) * c, Q = r * c / 2;
    for (let j = Math.floor(Y - Q); j <= Y + Q; j++) for (let i = Math.floor(X - Q); i <= X + Q; i++) { const u = (i - X) / Q, t = (j - Y) / Q, q = 1 - u * u - t * t; if (q <= 0) continue; const h = w + r * Math.sqrt(q), o = j * n + i; if (h <= z[o]) continue; z[o] = h; d.set([127 + 120 * u, 127 + 120 * t, 255 * Math.min(1, 0.22 + 0.55 * Math.sqrt(q) + 0.35 * h), 255], o * 4); }
  }
  // drobné bublinky vtlačené do povrchu: z dálky krémová pěna, zblízka zrnitá
  for (let k = 0; k < 2600; k++) { const X = rnd() * n, Y = rnd() * n, Q = 1.6 + 3.4 * rnd() ** 2, m = 0.35 + 0.3 * rnd(); for (let j = Math.ceil(Y - Q); j <= Y + Q; j++) for (let i = Math.ceil(X - Q); i <= X + Q; i++) { const u = (i - X) / Q, t = (j - Y) / Q, q = 1 - u * u - t * t, o = (j * n + i) * 4; if (q <= 0 || i < 0 || j < 0 || i >= n || j >= n || !d[o + 3]) continue; d[o] += (127 + 120 * u - d[o]) * m; d[o + 1] += (127 + 120 * t - d[o + 1]) * m; d[o + 2] = Math.min(255, d[o + 2] * (0.86 + 0.24 * q)); } }
  const t = new T.DataTexture(d, n, n); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return PUFF = t;
}

export function syrupKit(kit, lights, lip) {
  const { low } = kit, noise = rippleTexture(), n = low ? 3 : LAMPS;
  // materiál části hladiny: každá část má vlastní nejbližší světla, program sdílí
  function syrup(c, whirl) {
    const near = lights.map((l) => [Math.hypot(l.p[0] - c[0], l.p[1] - c[1], l.p[2] - c[2]) - l.r * 0.3, l]).sort((a, b) => a[0] - b[0]).slice(0, n).map((q) => q[1]);
    while (near.length < n) near.push({ p: [0, -999, 0], c: [0, 0, 0], r: 1 });
    return new T.ShaderMaterial({ name: 'propast/sirup', side: T.DoubleSide, defines: whirl ? { WHIRL: 1 } : {}, uniforms: { uTime: kit.clock, tN: { value: noise }, uLip: { value: new T.Vector3(...lip) }, uPool: { value: new T.Vector3(...(whirl || [0, 0, 0])) }, uL: { value: near.map((l) => new T.Vector4(...l.p, l.r)) }, uC: { value: near.map((l) => new T.Vector3(...l.c)) } },
      // aux: x = pěna, y = strmost (pád), z = světlo z propasti, w = okraj (roztřepení)
      vertexShader: `attribute vec4 aux; attribute vec3 stream; varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vS; varying vec4 vA;
        void main(){ vUv=uv; vA=aux; vP=position; vN=normal; vS=stream; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uTime; uniform sampler2D tN; uniform vec3 uLip; uniform vec3 uPool; uniform vec4 uL[${n}]; uniform vec3 uC[${n}]; varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vS; varying vec4 vA; ${kit.AIR}
        void main(){
          float fall=vA.y, foamIn=vA.x; vec3 F=normalize(vS); vec2 q=vUv; vec4 a, b, f, w4;
          #ifdef WHIRL
            // vír: rovinný vzor plynule stočený do spirály (bez švu úhlu), ramena pěny po logaritmické spirále
            vec2 c=vP.xz-uPool.xz; float r=length(c)+.01, A=atan(c.y,c.x)/6.28318, lr=log(r+1.5), w0=1.5*lr-uTime*.12, co=cos(w0), si=sin(w0); q=vec2(co*c.x-si*c.y,si*c.x+co*c.y);
            a=texture2D(tN,q*vec2(.055,.10)+uTime*vec2(.010,.004)); b=texture2D(tN,q*vec2(.15,.24)-uTime*vec2(.012,.017)); f=texture2D(tN,q*.21+uTime*.01); w4=texture2D(tN,q*vec2(.31,.20)-uTime*vec2(.03,.02));
            float arm=A*3.+lr*1.9-uTime*.05+(a.r-.5)*.5, w=abs(fract(arm)-.5)*2.; foamIn+=.62*smoothstep(.35,.85,w)*smoothstep(3.,6.,r)*smoothstep(29.,13.,r);
            F=normalize(vec3(si,0.,co));
          #else
            // proud: vzor silně protažený po toku, takže kreslí dlouhé podélné prameny a ne skvrny
            // rychlost je pevná v souřadnicích vzoru: kdyby závisela na strmosti, čas by vzor na hraně pádu trhal
            a=texture2D(tN,vec2(q.x/17.,q.y/mix(52.,110.,fall)-uTime*.045),1.); b=texture2D(tN,vec2(q.x/7.6+.37+.22*(a.r-.5),q.y/mix(27.,70.,fall)-uTime*.07),1.);
            f=texture2D(tN,vec2(q.x/4.3,q.y/9.-uTime*.3)+.09*(b.gb-.5)); w4=texture2D(tN,vec2(q.x/3.9+.5*(b.r-.5),q.y/mix(8.,34.,fall)-uTime*.17));
          #endif
          float h=a.r*.6+b.r*.4, foam=foamIn+(h-.5)*.4+(f.r-.5)*.9+(f.a-.35)*.3; float edge=vA.w+(f.r-.5)*1.+(f.a-.3)*.3; if(edge<0.) discard; foam=max(foam,1.25-edge*3.2);
          float k=smoothstep(.60,.78,foam);
          vec3 N=normalize(vN), V=normalize(cameraPosition-vP); if(dot(N,V)<0.) N=-N; vec3 S=normalize(cross(N,F));
          vec2 g=(a.gb-.5)*.8+(b.gb-.5)*.9+(w4.gb-.5)*.7; float D=distance(vP,cameraPosition), far=1./(1.+D*.012);
          vec4 bub=texture2D(tN,q*vec2(.42,.27)-vec2(0.,uTime*.30));
          vec3 n=normalize(N-(S*g.x*mix(.34,1.0,fall)+F*g.y*mix(.26,.12,fall))*far-(S*(bub.g-.5)+F*(bub.b-.5))*(.42+1.08*k)*far);
          vec3 R=reflect(-V,n); float ndv=max(dot(n,V),0.), fr=.05+.6*pow(1.-ndv,4.);
          // zrcadlo: okolí je černé jako skála ve tmě, lucerny a krystaly se odrážejí jako svislé pruhy zčeřené proudem
          vec3 toLip=uLip-vP; float open=vA.z, az=max(dot(R,normalize(vec3(-uLip.x,14.,-uLip.z))),0.);
          vec3 dif=vec3(0.), spec=vec3(0.);
          for(int i=0;i<${n};i++){ vec3 l=uL[i].xyz-vP; float d=length(l); l/=d; float rl=max(dot(R,l),0.), at=smoothstep(40.,10.,d)/(1.+d*d*.0012), ha=max(dot(normalize(R.xz+1e-4),normalize(l.xz+1e-4)),0.), el=R.y-l.y;
            spec+=uC[i]*at*(pow(rl,540.)*12.+pow(rl,46.)*.08+pow(ha,1400.)*exp(-el*el*18.)*2.2*(1.-fall)); float w=max(0.,1.-d/(uL[i].w*1.5)); dif+=uC[i]*w*w*(.45+.55*max(dot(n,l),0.)); }
          vec3 tone=mix(vec3(.60,.56,.74),vec3(1.05,.72,.34),clamp((dif.r-dif.b*1.1)*1.6,0.,1.)*.85); float lum=min(1.,dif.r+dif.b);
          vec3 env=mix(vec3(.003,.002,.005),vec3(.030,.014,.026),smoothstep(-.1,.8,R.y))+vec3(.16,.24,.52)*pow(az,5.)*open*(1.-.8*fall)*.5;
          vec3 col=vec3(.002,.001,.003)+dif*vec3(.006,.003,.005)+env*(fr+.05)+spec*(.46+fr);
          // Odlesk studené oblohy na čeření u otevřené hrany.
          float glint=smoothstep(.62,.85,bub.g)*smoothstep(.48,.69,w4.b);
          col+=spec*spec*vec3(.27,.42,.55)+vec3(.50,.64,1.)*open*glint*(.16+fr)*far;
          // hřbety proudů: tenké dlouhé čáry po toku, silnější u světel a pod malým úhlem
          float rl2=pow(max(0.,1.-abs(a.r*.6+b.r*.4-.52)*17.),2.5), rl3=pow(max(0.,1.-abs(a.r*.25+b.r*.75-.60)*15.),2.5); float rl4=pow(max(0.,1.-abs(w4.r*.7+b.r*.3-.51)*19.),3.), rl5=pow(max(0.,1.-abs(w4.r*.8+a.r*.2-.60)*24.),3.); col+=tone*((rl2*.34+rl3*.30)*(.35+1.1*b.g)+(rl4*.85+rl5*.6)*smoothstep(.35,.62,w4.g*.6+a.r*.4)*far)*(.09+.45*lum+.64*fr)*(1.-fall)*(.55+.45*far);   // rl4, rl5 = ostré hřebínky drobných vlnek
          // pád: oblé prameny s lesklými hřbety, nejjasnější v ohybu přes hranu
          float rib=pow(max(0.,1.-abs(b.r-.55)*13.),2.), ri2=pow(max(0.,1.-abs(a.r*.3+b.r*.7-.45)*19.),2.); float bend=smoothstep(.02,.35,fall)*(1.-smoothstep(.55,1.,fall));
          col+=mix(vec3(.50,.44,.62),vec3(.52,.55,.80),open)*smoothstep(0.,.3,fall)*(rib*.55+ri2*.34)*(.45+.55*open)*(.6+1.7*bend);
          #ifdef WHIRL
            // lesklé hřbety stočené do víru, trhané vlnkami
            float gz=abs(fract(A*7.+lr*5.2-uTime*.09+(a.r-.5)*1.5)-.5)*2., g2=abs(fract(A*13.+lr*9.-uTime*.13+(b.r-.5)*1.2)-.5)*2.;
            col+=tone*(smoothstep(.86,.99,gz)*smoothstep(.40,.62,b.r)*.30+smoothstep(.88,.99,g2)*smoothstep(.45,.62,a.r)*.16)*(.35+dif)*smoothstep(3.,6.,r);
          #endif
          vec3 pink=mix(vec3(.62,.09,.28),vec3(1.,.46,.70),clamp(bub.a*.35+bub.r*.55+f.a*.25+(foam-.7)*.5,0.,1.))*(.45+.75*bub.r)*(vec3(.52,.46,.60)*(.55+.45*n.y)+dif*vec3(.75,.9,1.1)+vec3(.26,.22,.28)*open);
          // Roztrhané pěnové jazyky se za hranou protáhnou a postupně mizí.
          float crest=open*smoothstep(.09,.34,fall)*(1.-smoothstep(.38,.98,fall));
          float lace=smoothstep(.41,.70,b.r*.52+f.g*.30+bub.r*.18);
          float froth=clamp(crest*(.16+1.25*lace)+open*(1.-fall)*smoothstep(.39,.68,foam)*lace,0.,1.);
          k=max(k,froth);
          pink+=vec3(.62,.44,.55)*smoothstep(.48,.78,bub.r)*(.42+.58*lace);
          col+=vec3(.34,.55,.88)*bend*(.18+ri2)*(.3+.7*lace);
          col=mix(col*(1.-.5*smoothstep(.45,.62,foam)*(1.-k)),pink+spec*.08,k);
          gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb=mix(gl_FragColor.rgb,airColor(vP.y),airAmount(vP,cameraPosition));
        }` });
  }
  // plocha sirupu z bodů: f(i, j) → { p, uv, aux, dir } nebo null (bod chybí)
  function surface(name, nu, nv, f, whirl) {
    const pos = [], uv = [], aux = [], str = [], ok = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i, j); ok.push(!!q); const o = q || { p: [0, 0, 0], uv: [0, 0], aux: [0, 0, 0, 1], dir: [0, 0, 1] }; pos.push(...o.p); uv.push(...o.uv); aux.push(...o.aux); str.push(...o.dir); }
    const w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = a + 1, c = a + w + 1, d = a + w; if (ok[a] && ok[b] && ok[c] && ok[d]) idx.push(a, b, c, a, c, d); }
    if (!idx.length) return null;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('aux', new T.Float32BufferAttribute(aux, 4)); g.setAttribute('stream', new T.Float32BufferAttribute(str, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new T.Mesh(g, syrup(g.boundingSphere.center.toArray(), whirl)); m.name = name; m.matrixAutoUpdate = false; return kit.add(m);
  }
  // mlžné chomáče a kapky tříště: jedna síť čtverců natočených ke kameře; list = [{ p, r, k (sytost), rise (stoupání m), sp, drop, c }]
  function mist(name, list) {
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position);
    const a = new Float32Array(list.length * 4), b = new Float32Array(list.length * 4), c = new Float32Array(list.length * 4), C = new T.Color(); list.forEach((o, i) => { a.set([...o.p, o.r], i * 4); b.set([o.k, o.rise, o.sp, i * 0.618 % 1], i * 4); C.set(o.c); c.set([C.r, C.g, C.b, o.drop ? 1 : 0], i * 4); });
    for (const [k, v] of [['at', a], ['mv', b], ['tint', c]]) g.setAttribute(k, new T.InstancedBufferAttribute(v, 4)); g.instanceCount = list.length;
    const box = new T.Box3(); for (const o of list) box.expandByPoint(new T.Vector3(...o.p)); g.boundingSphere = box.getBoundingSphere(new T.Sphere()); g.boundingSphere.radius += 14;
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: kit.clock, tN: { value: noise } },
      vertexShader: `attribute vec4 at; attribute vec4 mv; attribute vec4 tint; varying vec2 vQ; varying vec4 vC; varying vec3 vP; varying float vD; varying float vS; uniform float uTime;
        void main(){ float t=fract(uTime*mv.z+mv.w); vQ=position.xy; vS=mv.w*17.; vD=tint.w; vec3 p=at.xyz; p.y+=mv.y*(vD>.5?t*(1.-t)*4.-t*1.6:t); p.xz+=vec2(sin(mv.w*40.+uTime*.2),cos(mv.w*31.+uTime*.17))*(vD>.5?1.5*t:.8);
          vP=p; vec4 m=viewMatrix*vec4(p,1.); float s=at.w*(vD>.5?1.:.75+.5*t); m.xy+=position.xy*s; float near=smoothstep(2.,9.,-m.z); vC=vec4(tint.rgb,mv.x*(vD>.5?1.:sin(t*3.1416)*near)); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec2 vQ; varying vec4 vC; varying vec3 vP; varying float vD; varying float vS; uniform float uTime; uniform sampler2D tN; ${kit.AIR}
        void main(){ float d=length(vQ), a; if(vD>.5) a=smoothstep(1.,.7,d); else { float n=texture2D(tN,vQ*.16+vS+vec2(0.,-uTime*.012)).r*.65+texture2D(tN,vQ*.37+vS*1.7).r*.35; a=smoothstep(.95,.1,d+(.5-n)*1.5)*smoothstep(1.,.6,d); }
          a*=vC.a; if(a<.004) discard; gl_FragColor=vec4(vC.rgb*(vD>.5?.75+.35*vQ.y:1.),a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb=mix(gl_FragColor.rgb,airColor(vP.y),airAmount(vP,cameraPosition)); }` }));
    m.name = name; m.matrixAutoUpdate = false; m.renderOrder = 4; return kit.add(m);
  }
  // nadýchaná pěna: chomáče bublin natočené ke kameře, stínované podle nakreslených normál (2 trojúhelníky na chomáč).
  // list = [{ p, r, fall (délka pádu v m, 0 = stojí), c }], světlo z luceren se zapeče do chomáče
  function froth(name, list) {
    if (!list.length) return null; const puffMap = puffTexture();
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position);
    const a = new Float32Array(list.length * 4), b = new Float32Array(list.length * 4), c = new Float32Array(list.length * 3), box = new T.Box3(), v = new T.Vector3();
    list.forEach((o, i) => { a.set([...o.p, o.r], i * 4); b.set([o.fall || 0, i * 0.618 % 1, i % 4, o.c ?? 0.5], i * 4); box.expandByPoint(v.set(...o.p)); let x = 0, y = 0, z = 0; for (const l of lights) { const d = Math.hypot(l.p[0] - o.p[0], l.p[1] - o.p[1], l.p[2] - o.p[2]); if (d < l.r) { const w = (1 - d / l.r) ** 2; x += l.c[0] * w; y += l.c[1] * w; z += l.c[2] * w; } } c.set([x, y, z], i * 3); });
    for (const [k, w, s] of [['at', a, 4], ['mv', b, 4], ['glo', c, 3]]) g.setAttribute(k, new T.InstancedBufferAttribute(w, s)); g.instanceCount = list.length; g.boundingSphere = box.getBoundingSphere(new T.Sphere()); g.boundingSphere.radius += 3;
    const m = new T.Mesh(g, new T.ShaderMaterial({ name: 'propast/pena', uniforms: { uTime: kit.clock, tP: { value: puffMap } },
      vertexShader: `attribute vec4 at; attribute vec4 mv; attribute vec3 glo; varying vec2 vQ; varying vec3 vP; varying vec3 vG; varying float vT; uniform float uTime;
        void main(){ float t=mv.x>0.?fract(uTime*4.5/mv.x+mv.y):0., s=at.w*(1.-.55*t)*(1.+.06*sin(uTime*1.3+mv.y*40.)); vec3 p=at.xyz; p.y-=t*mv.x; vec2 c=position.xy; if(fract(mv.y*7.)>.5) c.x=-c.x;
          vQ=(c*.98*.5+.5+vec2(mod(mv.z,2.),floor(mv.z*.5)))*.5; vP=p; vG=glo; vT=mv.w; vec4 m=viewMatrix*vec4(p,1.); m.xy+=position.xy*vec2(s*1.15,s*.92); m.z+=s*.35; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec2 vQ; varying vec3 vP; varying vec3 vG; varying float vT; uniform sampler2D tP; ${kit.AIR}
        void main(){ vec4 q=texture2D(tP,vQ); if(q.a<.5) discard; vec2 n=q.xy*2.-1.; float up=.5+.5*n.y, z=sqrt(max(0.,1.-dot(n,n))), ao=q.z;
          vec3 c=mix(vec3(.60,.10,.30),mix(vec3(.94,.40,.65),vec3(1.,.70,.86),vT),ao)*(vec3(.30,.26,.34)+vec3(.46,.42,.50)*up+min(vG,vec3(1.2))*(.25+.45*up)*vec3(.8,.9,1.05))+vec3(.55,.48,.52)*pow(max(0.,dot(vec3(n,z),normalize(vec3(-.3,.75,.6)))),26.)*ao;
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb=mix(gl_FragColor.rgb,airColor(vP.y),airAmount(vP,cameraPosition)); }` }));
    m.name = name; m.matrixAutoUpdate = false; return kit.add(m);
  }
  // šlápoty: bonbon ponořený až po vršek. Plocha leží nejvýš 5 cm nad vozovkou, boky s vrstvami se dopočtou pohledem pod hladinu.
  // list = [{ grid: 12 bodů 3 × 4, r, f (osy vpravo a vpřed), c, c2 }]; místní souřadnice v metrech, x −2,6 až 2,6, y −3,6 až 2,2
  function steps(name, list) {
    const pos = [], loc = [], ar = [], af = [], c1 = [], c2 = [], idx = [], C = new T.Color();
    for (const o of list) { const b = pos.length / 3; for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { pos.push(...o.grid[j * 3 + i]); loc.push(-2.6 + 2.6 * i, -3.6 + 5.8 * j / 3); ar.push(...o.r); af.push(...o.f); C.set(o.c); c1.push(C.r, C.g, C.b); C.set(o.c2); c2.push(C.r, C.g, C.b); if (i < 2 && j < 3) { const a = b + j * 3 + i; idx.push(a, a + 1, a + 4, a, a + 4, a + 3); } } }
    const g = new T.BufferGeometry(); for (const [k, v, w] of [['position', pos, 3], ['loc', loc, 2], ['ar', ar, 3], ['af', af, 3], ['c1', c1, 3], ['c2', c2, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(v, w)); g.setIndex(idx); g.computeBoundingSphere();
    const m = new T.Mesh(g, new T.ShaderMaterial({ name: 'propast/slapota', side: T.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { tS: { value: kit.mats.candy.map } },
      vertexShader: `attribute vec2 loc; attribute vec3 ar; attribute vec3 af; attribute vec3 c1; attribute vec3 c2; varying vec2 vL; varying vec3 vR; varying vec3 vF; varying vec3 vA; varying vec3 vB; varying vec3 vP; void main(){ vL=loc; vR=ar; vF=af; vA=c1; vB=c2; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vL; varying vec3 vR; varying vec3 vF; varying vec3 vA; varying vec3 vB; varying vec3 vP; uniform sampler2D tS; ${kit.AIR}
        float box(vec2 p){ vec2 d=abs(p)-vec2(1.62,1.18)+.34; return length(max(d,0.))+min(max(d.x,d.y),0.)-.34; }
        void main(){ vec3 v=normalize(vP-cameraPosition); vec2 h=vec2(dot(v,vR),dot(v,vF)); float hl=length(h)+1e-4; h/=hl; const float D=.92; float tilt=max(-v.y/hl,D/2.); // tilt = o kolik paprsek klesne na metr
          float d0=box(vL), aa=fwidth(d0)+.004, t=0.; for(int i=0;i<9;i++) t+=max(0.,box(vL+h*t)); float dep=t*tilt, hit=1.-smoothstep(.02,.05,box(vL+h*t));
          vec3 sg=texture2D(tS,vL*.62).rgb; float g=dot(sg,vec3(.33)); vec3 K=vec3(.012,.008,.013), top=vA*(.62+.42*g)*.86;
          // bok: vrstvy pod hladinou, dolů tmavnou
          float e=fwidth(dep)+.012; vec3 s=mix(vA*.62,K,smoothstep(.27-e,.27+e,dep)); s=mix(s,vB*.52,smoothstep(.46-e,.46+e,dep)); s=mix(s,K,smoothstep(.72-e,.72+e,dep)); s*=1.-.45*dep; s+=vec3(.10,.09,.12)*exp(-pow((dep-.035)/.03,2.));
          float in0=1.-smoothstep(-aa,aa,d0), side=hit*(1.-smoothstep(D-.06,D,dep)), rim=smoothstep(.17,.0,-d0);
          top=mix(top,top*1.18+.05,rim*smoothstep(.0,.05,-d0)*.6); vec3 c=mix(s*side,top,in0); float hug=(1.-smoothstep(.0,.55,d0))*.8, a=max(max(in0,side),hug);
          a*=smoothstep(2.6,2.3,abs(vL.x))*smoothstep(-3.6,-3.2,vL.y)*smoothstep(2.2,1.9,vL.y); gl_FragColor=vec4(c,a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb=mix(gl_FragColor.rgb,airColor(vP.y),airAmount(vP,cameraPosition)); }` })); m.name = name; m.matrixAutoUpdate = false; m.renderOrder = 1; return kit.add(m);
  }
  return { surface, mist, froth, steps };
}
