// Sirup: téměř černá lesklá tekutina s růžovou pěnou. Vlnky tečou po proudu (uv.x napříč, uv.y po proudu, v metrech),
// odlesky se počítají z nejbližších luceren a krystalů, takže se po hladině táhnou zlaté a bílé pruhy jako v předloze.
import * as T from 'three';
import { mulberry32 } from '../../core/util.js';

export const LAMPS = 6;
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

export function syrupKit(kit, lights, lip) {
  const { low } = kit, noise = rippleTexture(), n = low ? 3 : LAMPS;
  // materiál části hladiny: každá část má vlastní nejbližší světla, program sdílí
  function syrup(c) {
    const near = lights.map((l) => [Math.hypot(l.p[0] - c[0], l.p[1] - c[1], l.p[2] - c[2]) - l.r * 0.3, l]).sort((a, b) => a[0] - b[0]).slice(0, n).map((q) => q[1]);
    while (near.length < n) near.push({ p: [0, -999, 0], c: [0, 0, 0], r: 1 });
    return new T.ShaderMaterial({ name: 'propast/sirup', side: T.DoubleSide, uniforms: { uTime: kit.clock, tN: { value: noise }, uLip: { value: new T.Vector3(...lip) }, uL: { value: near.map((l) => new T.Vector4(...l.p, l.r)) }, uC: { value: near.map((l) => new T.Vector3(...l.c)) } },
      // aux: x = pěna, y = strmost (pád), z = světlo z propasti, w = okraj (roztřepení)
      vertexShader: `attribute vec4 aux; attribute vec3 stream; varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vS; varying vec4 vA;
        void main(){ vUv=uv; vA=aux; vP=position; vN=normal; vS=stream; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uTime; uniform sampler2D tN; uniform vec3 uLip; uniform vec4 uL[${n}]; uniform vec3 uC[${n}]; varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vS; varying vec4 vA; ${kit.AIR}
        void main(){
          float fall=vA.y, sp=mix(1.5,7.5,fall), st=mix(1.,2.6,fall); vec2 q=vUv;
          vec4 a=texture2D(tN,vec2(q.x/7.,(q.y-uTime*sp)/(19.*st))), b=texture2D(tN,vec2(q.x/3.1+.37,(q.y-uTime*sp*1.35)/(9.*st)+.2*a.r));
          vec4 f=texture2D(tN,vec2(q.x/4.3,(q.y-uTime*sp)/mix(5.,17.,fall))+.09*(b.gb-.5));
          float h=a.r*.6+b.r*.4, foam=vA.x+(h-.5)*1.25+(f.a-.35)*.42; float edge=vA.w+(h-.5)*.9+(f.a-.3)*.3; if(edge<0.) discard; foam=max(foam,1.25-edge*3.2);
          float k=smoothstep(.62,.74,foam);
          vec3 N=normalize(vN), V=normalize(cameraPosition-vP); if(dot(N,V)<0.) N=-N; vec3 F=normalize(vS), S=normalize(cross(N,F));
          vec2 g=(a.gb-.5)*1.1+(b.gb-.5)*.9; float far=1./(1.+distance(vP,cameraPosition)*.012);
          vec3 n=normalize(N-(S*g.x*mix(.55,1.25,fall)+F*g.y*mix(.42,.2,fall))*far-(S*(f.a-.4)+F*(f.g-.5))*k*.5);
          vec3 R=reflect(-V,n); float ndv=max(dot(n,V),0.), fr=.07+.55*pow(1.-ndv,4.);
          // okolí: švestková skála, nad hlavou teplé skvrny luceren, z propasti modrá
          vec3 toLip=uLip-vP; float dl=length(toLip), open=vA.z; float az=max(dot(R,normalize(vec3(-uLip.x,14.,-uLip.z))),0.);
          float sky=texture2D(tN,vec2(dot(R,S)*1.5+q.x*.021,dot(R,F)*.32+q.y*.006)).r; vec3 env=mix(vec3(.004,.002,.005),vec3(.018,.008,.012),smoothstep(-.1,.8,R.y))+vec3(1.1,.95,1.05)*smoothstep(.59,.66,sky)*smoothstep(.05,.5,R.y)*.75+vec3(.17,.34,.68)*pow(az,3.)*open*(1.-.8*fall)+vec3(.16,.01,.02)*smoothstep(.35,.0,abs(fract((R.x*1.7+R.z*2.3)*1.3)-.5))*.35*smoothstep(.1,.6,R.y);
          vec3 spec=vec3(0.), dif=vec3(.0);
          for(int i=0;i<${n};i++){ vec3 l=uL[i].xyz-vP; float d=length(l); l/=d; float rl=max(dot(R,l),0.), at=1./(1.+d*d*.0022); spec+=uC[i]*at*(pow(rl,260.)*7.+pow(rl,34.)*.42); float w=max(0.,1.-d/(uL[i].w*1.5)); dif+=uC[i]*w*w*(.45+.55*max(dot(n,l),0.)); }
          vec3 col=vec3(.006,.003,.007)+dif*vec3(.018,.010,.014)+env*(fr+.06)+spec*(.42+fr);
          col+=vec3(.50,.46,.60)*fall*smoothstep(.52,.66,a.r)*smoothstep(.42,.62,b.r)*(.35+.65*open);   // stříbrné stužky v pádu
          vec3 pink=mix(vec3(.66,.10,.30),vec3(1.,.42,.66),clamp(f.a*.75+h*.7-.12,0.,1.))*(vec3(.40,.36,.46)*(.62+.38*n.y)+dif*1.0+vec3(.24,.20,.26)*open);
          col=mix(col*(1.-.45*smoothstep(.45,.62,foam)*(1.-k)),pink+spec*.05,k);
          gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb=mix(gl_FragColor.rgb,airColor(vP.y),airAmount(vP,cameraPosition));
        }` });
  }
  // plocha sirupu z bodů: f(i, j) → { p, uv, aux, dir } nebo null (bod chybí)
  function surface(name, nu, nv, f) {
    const pos = [], uv = [], aux = [], str = [], ok = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i, j); ok.push(!!q); const o = q || { p: [0, 0, 0], uv: [0, 0], aux: [0, 0, 0, 1], dir: [0, 0, 1] }; pos.push(...o.p); uv.push(...o.uv); aux.push(...o.aux); str.push(...o.dir); }
    const w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = a + 1, c = a + w + 1, d = a + w; if (ok[a] && ok[b] && ok[c] && ok[d]) idx.push(a, b, c, a, c, d); }
    if (!idx.length) return null;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('aux', new T.Float32BufferAttribute(aux, 4)); g.setAttribute('stream', new T.Float32BufferAttribute(str, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new T.Mesh(g, syrup(g.boundingSphere.center.toArray())); m.name = name; m.matrixAutoUpdate = false; return kit.add(m);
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
