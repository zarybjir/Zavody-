// Sirup: téměř černá lesklá tekutina s růžovou pěnou. Vlnky tečou po proudu (uv.x napříč, uv.y po proudu, v metrech),
// odlesky se počítají z nejbližších luceren a krystalů, takže se po hladině táhnou zlaté a bílé pruhy jako v předloze.
import * as T from 'three';
import { mulberry32 } from '../../core/util.js';

export const LAMPS = 7;
// opakovatelný šum: r = výška vlnek, g/b = její sklon, a = chomáčky pěny
function rippleTexture() {
  const n = 128, rnd = mulberry32(77), grid = (m) => { const g = Array.from({ length: m * m }, rnd); return (x, y) => { x *= m; y *= m; const xi = Math.floor(x), yi = Math.floor(y), s = (t) => t * t * (3 - 2 * t), u = s(x - xi), v = s(y - yi), q = (a, b) => g[((b % m + m) % m) * m + (a % m + m) % m]; return (q(xi, yi) * (1 - u) + q(xi + 1, yi) * u) * (1 - v) + (q(xi, yi + 1) * (1 - u) + q(xi + 1, yi + 1) * u) * v; }; };
  const o = [[grid(4), 0.5], [grid(8), 0.3], [grid(16), 0.14], [grid(32), 0.06]], h = new Float32Array(n * n), dots = Array.from({ length: 90 }, () => [rnd(), rnd(), 0.6 + rnd() * 0.8]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (const [f, a] of o) h[j * n + i] += f(i / n, j / n) * a;
  const d = new Uint8Array(n * n * 4), H = (i, j) => h[((j + n) % n) * n + (i + n) % n];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let b = 9; for (const [x, y, r] of dots) { let p = Math.abs(i / n - x), q = Math.abs(j / n - y); p = Math.min(p, 1 - p); q = Math.min(q, 1 - q); b = Math.min(b, Math.hypot(p, q) * 11 / r); }
    d.set([h[j * n + i] * 255, 128 + (H(i + 1, j) - H(i - 1, j)) * 900, 128 + (H(i, j + 1) - H(i, j - 1)) * 900, Math.max(0, 1 - b * b) * 255].map((v) => Math.max(0, Math.min(255, v))), (j * n + i) * 4);
  }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// pěna: natlačené bublinky různých velikostí (jas = výška bubliny, tmavé spáry); slouží jako barva i reliéf
export function bubbleTexture() {
  const n = 128, rnd = mulberry32(5), h = new Float32Array(n * n), B = Array.from({ length: 230 }, (_, k) => [rnd() * n, rnd() * n, k < 26 ? 9 + rnd() * 6 : 3 + rnd() * 4.5]);
  for (const [x, y, r] of B) for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) { const q = 1 - ((i - x) ** 2 + (j - y) ** 2) / (r * r); if (q <= 0) continue; const o = ((j + n) % n) * n + (i + n) % n; h[o] = Math.max(h[o], Math.sqrt(q) * (0.45 + r / 28)); }
  const d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const v = Math.min(255, 120 + 150 * h[i]); d.set([v, v * 0.94, v * 0.97, 255], i * 4); }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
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
          float fall=vA.y, foamIn=vA.x; vec3 F=normalize(vS); vec2 q=vUv; vec4 a, b, f;
          #ifdef WHIRL
            // vír: rovinný vzor plynule stočený do spirály (bez švu úhlu), ramena pěny po logaritmické spirále
            vec2 c=vP.xz-uPool.xz; float r=length(c)+.01, A=atan(c.y,c.x)/6.28318, lr=log(r+1.5), w0=1.5*lr-uTime*.12, co=cos(w0), si=sin(w0); q=vec2(co*c.x-si*c.y,si*c.x+co*c.y);
            a=texture2D(tN,q*vec2(.055,.10)+uTime*vec2(.010,.004)); b=texture2D(tN,q*vec2(.15,.24)-uTime*vec2(.012,.017)); f=texture2D(tN,q*.21+uTime*.01);
            float arm=A*3.+lr*1.9-uTime*.05+(a.r-.5)*.5, w=abs(fract(arm)-.5)*2.; foamIn+=.62*smoothstep(.35,.85,w)*smoothstep(3.,6.,r)*smoothstep(29.,13.,r);
            F=normalize(vec3(si,0.,co));
          #else
            float sp=mix(1.5,7.5,fall), st=mix(1.,4.6,fall);
            a=texture2D(tN,vec2(q.x/7.,(q.y-uTime*sp)/(19.*st))); b=texture2D(tN,vec2(q.x/3.1+.37,(q.y-uTime*sp*1.35)/(9.*st)+.2*a.r));
            f=texture2D(tN,vec2(q.x/4.3,(q.y-uTime*sp)/mix(5.,17.,fall))+.09*(b.gb-.5));
          #endif
          float h=a.r*.6+b.r*.4, foam=foamIn+(h-.5)*1.1+(f.a-.35)*.3; float edge=vA.w+(h-.5)*.9+(f.a-.3)*.3; if(edge<0.) discard; foam=max(foam,1.25-edge*3.2);
          float k=smoothstep(.60,.78,foam);
          vec3 N=normalize(vN), V=normalize(cameraPosition-vP); if(dot(N,V)<0.) N=-N; vec3 S=normalize(cross(N,F));
          vec2 g=(a.gb-.5)*1.1+(b.gb-.5)*.9; float D=distance(vP,cameraPosition), far=1./(1.+D*.012);
          vec4 bub=texture2D(tN,q*vec2(.42,mix(.42,.16,fall))-vec2(0.,uTime*mix(.02,.5,fall)));
          vec3 n=normalize(N-(S*g.x*mix(.55,1.25,fall)+F*g.y*mix(.42,.2,fall))*far-(S*(bub.g-.5)+F*(bub.b-.5))*k*1.5*far);
          vec3 R=reflect(-V,n); float ndv=max(dot(n,V),0.), fr=.05+.6*pow(1.-ndv,4.);
          // okolí je černé jako skála ve tmě; lesk kreslí ostré tenké čáry po hřbetech vlnek (bílé, od luceren zlaté), z propasti modrý nádech
          vec3 toLip=uLip-vP; float open=vA.z; float az=max(dot(R,normalize(vec3(-uLip.x,14.,-uLip.z))),0.);
          float sky=texture2D(tN,vec2(dot(R,S)*1.6+q.x*.021,dot(R,F)*.30+q.y*.006)).r, sk2=texture2D(tN,vec2(dot(R,S)*2.6+q.x*.05+.4,dot(R,F)*.5+q.y*.012)).r;
          float line=(smoothstep(.635,.70,sky)*(.35+1.1*smoothstep(.67,.78,sky))+.6*smoothstep(.64,.74,sk2))*smoothstep(.02,.4,R.y);
          vec3 dif=vec3(0.), spec=vec3(0.);
          for(int i=0;i<${n};i++){ vec3 l=uL[i].xyz-vP; float d=length(l); l/=d; float rl=max(dot(R,l),0.), at=smoothstep(34.,12.,d)/(1.+d*d*.0012); spec+=uC[i]*at*(pow(rl,300.)*9.+pow(rl,38.)*.26); float w=max(0.,1.-d/(uL[i].w*1.5)); dif+=uC[i]*w*w*(.45+.55*max(dot(n,l),0.)); }
          vec3 tone=mix(vec3(.74,.70,.86),vec3(1.05,.72,.34),clamp((dif.r-dif.b*1.1)*1.6,0.,1.)*.85);
          vec3 env=mix(vec3(.003,.002,.005),vec3(.020,.009,.016),smoothstep(-.1,.8,R.y))+vec3(.10,.24,.55)*pow(az,5.)*open*(1.-.8*fall)*.55;
          vec3 col=vec3(.0045,.0025,.0055)+dif*vec3(.012,.006,.009)+env*(fr+.05)+spec*(.42+fr)+tone*line*(.13+fr*1.1+.16*min(1.,dif.r+dif.b))*(1.-.6*fall);
          // pád: lesklé hřbety pramenů, stříbrné z propasti
          float rib=pow(max(0.,1.-abs(a.r*.65+b.r*.35-.53)*9.),3.); col+=mix(vec3(.42,.38,.55),vec3(.52,.56,.80),open)*fall*rib*(.25+.6*b.g)*(.25+.75*open);
          float rl2=pow(max(0.,1.-abs(a.r*.6+b.r*.4-.53)*13.),3.); col+=tone*rl2*(.10+.22*min(1.,dif.r+dif.b))*(.4+1.2*b.g)*(1.-fall);   // jemné hřbety vlnek i mimo dosah luceren
          #ifdef WHIRL
            // lesklé hřbety stočené do víru, trhané vlnkami
            float gz=abs(fract(A*7.+lr*5.2-uTime*.09+(a.r-.5)*1.5)-.5)*2., g2=abs(fract(A*13.+lr*9.-uTime*.13+(b.r-.5)*1.2)-.5)*2.;
            col+=tone*(smoothstep(.72,.97,gz)*smoothstep(.42,.66,b.r)*.42+smoothstep(.8,.98,g2)*smoothstep(.45,.62,a.r)*.22)*(.45+dif)*smoothstep(3.,6.,r);
          #endif
          vec3 pink=mix(vec3(.62,.09,.28),vec3(1.,.46,.70),clamp(bub.a*.35+bub.r*.55+f.a*.25+(foam-.7)*.5,0.,1.))*(vec3(.52,.46,.60)*(.55+.45*n.y)+dif*vec3(.75,.9,1.1)+vec3(.26,.22,.28)*open);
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
  return { surface, mist };
}
