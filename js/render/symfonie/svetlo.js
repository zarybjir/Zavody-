// Půlnoční symfonie: noční obloha s polární září v rytmu hudby, zrcadlové jezero, reflektory a společné světlo všech materiálů.
import { farLast } from '../pozadi.js';
import * as T from 'three';
import { DRUM_T } from '../../sim/symfonie.js';

export const SPOTS = 6, SUN = [0.62, 0.34, 0.36];   // směr k měsíci
const HUES = [0xff5fa8, 0x4fd8ff, 0xffc04a, 0x9d7bff, 0x5ff0b8, 0xff7d5a];

// obloha: přechod, hvězdy z cukru, mléčná dráha, měsíc z bílé čokolády a záře ve třech závěsech; výšku sloupců řídí uEq (8 pásem)
export const SKY = `
  float sN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(sH(i),sH(i+vec2(1.,0.)),f.x),mix(sH(i+vec2(0.,1.)),sH(i+vec2(1.,1.)),f.x),f.y); }
  float eqAt(float a){ float x=fract(a)*8., i=floor(x), f=smoothstep(.0,1.,x-i); return mix(uEq[int(mod(i,8.))],uEq[int(mod(i+1.,8.))],f); }
  vec3 aurora(vec3 d,float fine){
    float az=atan(d.z,d.x)/6.28318, e=asin(clamp(d.y,-1.,1.)); vec3 c=vec3(0.);
    for(int j=0;j<3;j++){ if(fine<.9&&j==1)continue; float q=float(j), a=az*6.28318, w=sin(a*2.+q*2.1+uTime*.05)*.06+sin(a*5.-q+uTime*.09)*.028+sin(a*11.+q*4.+uTime*.13)*.010;
      float base=.13+.115*q+w, lev=eqAt(az*3.+q*.31), h=.05+.11*lev+.05*q, x=(e-base)/h;
      float ray=mix(.62,.28+.95*sN(vec2(az*210.+q*37.+uTime*.25,uTime*.3+q)),fine)*(.55+.75*sN(vec2(az*46.-uTime*.12,q*9.)));
      float body=smoothstep(-.10,.03,x)*exp(-max(x,0.)*1.7), gate=smoothstep(.22,.62,sN(vec2(sin(a)*1.5+q*3.3,cos(a)*1.5+uTime*.03+q)));
      vec3 low=q<.5?vec3(.16,1.,.62):q<1.5?vec3(.20,.72,1.):vec3(.62,.36,1.), high=q<.5?vec3(.25,.42,1.):q<1.5?vec3(.75,.25,1.):vec3(1.,.28,.62);
      c+=mix(low,high,smoothstep(.1,1.6,x))*body*ray*gate*(.40+.75*lev); }
    return c; }
  vec3 skyBase(vec3 d){ float e=max(0.,d.y); vec3 c=mix(vec3(.030,.016,.070),vec3(.004,.006,.032),smoothstep(0.,.55,e)); c+=vec3(.30,.085,.17)*exp(-e*11.)*.42+vec3(.020,.045,.12)*exp(-e*3.5)*.42; return c; }
  vec3 nightSky(vec3 d,float fine){ vec3 c=skyBase(d); c+=aurora(d,fine)*.95; return c; }`;
export const PARS = (low) => `uniform float uBeat,uSong; uniform float uEq[8]; uniform vec4 uSpot[${SPOTS}]; uniform vec3 uSpotC[${SPOTS}]; uniform vec3 uMoon;
  const float LAKE=-9.; float sH(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }${SKY}
  vec3 worldN(vec3 n){ return normalize((vec4(normalize(n),0.)*viewMatrix).xyz); }
  vec3 poolsAt(vec3 p){ vec3 c=vec3(0.); for(int i=0;i<${low ? 3 : SPOTS};i++){ float r=distance(p.xz,uSpot[i].xy)/uSpot[i].z; c+=uSpotC[i]*uSpot[i].w*exp(-r*r*1.6); } return c; }`;
// společné světlo: kužely reflektorů, odraz záře shora, teplý odlesk z jeziště zdola a modrý obrys; pod hladinou (zrcadlený svět) tlumeně
export const GLOW = `
  { vec3 gN=worldN(normal), gV=normalize(cameraPosition-vPos); float under=step(vPos.y,LAKE-.02), rim=pow(1.-clamp(dot(gN,gV),0.,1.),3.5);
    vec3 pool=poolsAt(vPos); outgoingLight+=diffuseColor.rgb*pool*(.45+.55*clamp(gN.y*(1.-2.*under),0.,1.));
    outgoingLight+=diffuseColor.rgb*(vec3(.05,.16,.17)*max(gN.y,0.)+vec3(.20,.07,.14)*max(-gN.y,0.))*(.7+.5*uBeat);
    outgoingLight+=rim*mix(vec3(.16,.22,.52),vec3(.18,.52,.50),max(gN.y,0.))*.22; float lum0=dot(outgoingLight,vec3(.3,.55,.15)); outgoingLight=max(vec3(0.),mix(vec3(lum0),outgoingLight,1.14))*mix(.78,1.,smoothstep(.0,.35,lum0));
    if(under>.5) outgoingLight=mix(vec3(.03,.045,.12),outgoingLight,.62); }`;

// odraz okolí pro lesklé materiály: tmavá obloha se září a několik jasných ploch (reflektory), počítá se jednou
export function makeEnv(low) {
  const W = low ? 64 : 256, H = W / 2, d = new Float32Array(W * H * 4), soft = [[0.1, 0.34, 0.05, 0.05, [9, 6.2, 3.6]], [0.3, 0.42, 0.035, 0.09, [3, 7, 9]], [0.47, 0.3, 0.06, 0.04, [9, 3.4, 6]], [0.66, 0.46, 0.04, 0.07, [8, 7, 6]], [0.84, 0.32, 0.05, 0.05, [5, 3.6, 9.5]], [0.95, 0.6, 0.03, 0.03, [7, 7, 7]]];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = (i + 0.5) / W, v = (j + 0.5) / H, e = (v - 0.5) * Math.PI, a = u * Math.PI * 2, o = (j * W + i) * 4; let c = [0.028, 0.022, 0.075].map((q, k) => q + [0.20, 0.07, 0.15][k] * Math.exp(-Math.abs(e) * 7));
    const w = 0.26 + 0.09 * Math.sin(a * 3) + 0.04 * Math.sin(a * 7), x = (e - w) / 0.22, k = x > -0.15 ? Math.exp(-Math.max(0, x) * 1.8) * Math.min(1, (x + 0.15) * 8) * (0.55 + 0.45 * Math.sin(a * 23) * Math.sin(a * 9)) : 0, t = Math.min(1, Math.max(0, x)); if (e > 0) c = c.map((q, n) => q + k * ([0.15, 1.5, 1.0][n] * (1 - t) + [0.85, 0.35, 1.7][n] * t));
    else { const f = Math.min(1, -e / 0.35); c = c.map((q, n) => q * (1 - 0.5 * f) + [0.06, 0.03, 0.08][n] * f); }
    for (const [su, sv, sw, sh, col] of soft) { const dx = Math.min(Math.abs(u - su), 1 - Math.abs(u - su)) / sw, dy = (v - 0.5 - sv / 2) / sh, r = Math.max(Math.abs(dx), Math.abs(dy)), g = Math.min(1, Math.max(0, (1.25 - r) / 0.35)); c = c.map((q, n) => q + g * col[n]); }
    for (let n = 0; n < 3; n++) d[o + n] = c[n]; d[o + 3] = 1;
  }
  const t = new T.DataTexture(d, W, H, T.RGBAFormat, T.FloatType); t.colorSpace = T.LinearSRGBColorSpace; t.magFilter = t.minFilter = T.LinearFilter; t.wrapS = T.RepeatWrapping; t.mapping = T.EquirectangularReflectionMapping; t.needsUpdate = true; return t;
}

export function buildSky(kit, U) {
  const { low, patch, mesh } = kit, moon = new T.Vector3(...SUN).normalize();
  // kupole jede s kamerou; pod obzorem kreslí tutéž oblohu převrácenou a rozvlněnou, takže je zároveň odrazem v jezeře
  const m = patch(new T.MeshBasicMaterial({ side: T.BackSide, depthWrite: false, fog: false }), 'nebe', { raw: true, color: `
    vec3 d=normalize(vPos-cameraPosition); float below=step(d.y,0.), k=1.;
    if(below>.5){ vec2 q=cameraPosition.xz+d.xz*((cameraPosition.y-LAKE)/max(.004,-d.y)); float far=exp(-length(q-cameraPosition.xz)*.006);
      vec2 w=vec2(sN(q*.35+uTime*.35)-.5,sN(q*.31-uTime*.28+7.)-.5)*.05*far+vec2(sN(q*vec2(.05,.012)+uTime*.05)-.5,0.)*.03; d=normalize(vec3(d.x+w.x,-d.y+w.y*.5+.002,d.z+w.y)); k=mix(.46,1.,exp(-d.y*22.)); }
    vec3 c=nightSky(d,1.);
    ${low ? '' : `{ // cukrové hvězdy dvou velikostí a mléčná dráha z moučkového cukru
      vec3 n=abs(d); vec2 f=n.y>n.x&&n.y>n.z?d.xz/n.y:n.x>n.z?d.yz/n.x+7.:d.xy/n.z+13.; for(int i=0;i<2;i++){ vec2 g=f*(i==0?46.:105.), id=floor(g); float r=sH(id+float(i)*31.), t=.6+.4*sin(uTime*(1.+3.*sH(id+5.))+r*40.); vec2 o=vec2(sH(id+2.),sH(id+9.))*.6+.2; float s=length(fract(g)-o); c+=step(i==0?.86:.80,r)*smoothstep(i==0?.10:.13,.0,s)*t*mix(vec3(1.,.82,.72),vec3(.72,.86,1.),sH(id+3.))*(i==0?1.5:.6)*smoothstep(.02,.2,d.y); }
      float mw=dot(d,normalize(vec3(.35,.45,-.82))); float band=exp(-mw*mw*26.); c+=band*(.05+.20*pow(sN(f*7.)*.6+sN(f*19.)*.4,2.))*vec3(.62,.60,.95); }`}
    { // měsíc: kotouč z bílé čokolády s krátery a měkkou září
      vec3 mo=uMoon; float a=acos(clamp(dot(d,mo),-1.,1.)), R=.118; vec3 mx=normalize(cross(mo,vec3(0.,1.,0.))), my=cross(mx,mo); vec2 p=vec2(dot(d,mx),dot(d,my))/R; float r=length(p);
      c+=vec3(1.,.80,.62)*(.36*exp(-max(0.,a-R)*13.)+.13*exp(-a*3.2)); if(r<1.){ float cr=sN(p*2.3+3.)*.6+sN(p*6.+9.)*.3+sN(p*17.)*.1, z=sqrt(1.-r*r); vec2 h=p*3.1; vec2 ci=floor(h); float pit=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 q=ci+vec2(float(x),float(y)); float rr=.18+.30*sH(q), dd=length(h-q-vec2(sH(q+4.),sH(q+8.))); pit+=smoothstep(rr,rr*.72,dd)*.55-smoothstep(rr*1.25,rr,dd)*smoothstep(rr*.8,rr,dd)*.5; }
        c=mix(c,vec3(1.,.90,.74)*(1.12-.34*cr-.14*pit)*(.66+.42*z)*1.02,smoothstep(1.,.985,r)); } }
    diffuseColor=vec4(c*k,1.);` });
  // kreslí se až po pevných tělesech a v nejzazší hloubce: náročný výpočet oblohy proběhne jen tam, kde je opravdu vidět
  const g = new T.SphereGeometry(840, low ? 24 : 48, low ? 16 : 32), dome = farLast(mesh(g, m, 'Obloha')); dome.frustumCulled = false; U.uMoon.value.copy(moon);
  // hladina: tmavý sirup přes zrcadlený svět; vlnky chytají měsíc a barvy reflektorů
  const water = patch(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: true }), 'jezero', { raw: true, color: `
    vec3 V=normalize(cameraPosition-vPos); float dist=length(cameraPosition-vPos), near=exp(-dist*.012); vec2 p=vPos.xz;
    vec2 w=vec2(sN(p*.42+uTime*vec2(.4,.2))-sN(p*.42+vec2(1.3,0.)+uTime*vec2(.4,.2)),sN(p*.42+uTime*vec2(.4,.2))-sN(p*.42+vec2(0.,1.3)+uTime*vec2(.4,.2)))*.34+vec2(sN(p*1.7-uTime*.6)-.5,sN(p*1.6+uTime*.5+5.)-.5)*.10*near;
    vec3 n=normalize(vec3(w.x*(.25+.75*near),1.,w.y*(.25+.75*near))), R=reflect(-V,n); float f=.05+.95*pow(1.-max(0.,V.y),4.);
    vec3 pool=poolsAt(vPos), c=vec3(.004,.008,.026)+pool*vec3(.16)*(.6+.8*sN(p*.8+uTime*.4));
    float gl=pow(max(0.,dot(R,uMoon)),240.)*2.2+pow(max(0.,dot(R,uMoon)),26.)*.16; c+=vec3(1.,.82,.62)*gl;
    diffuseColor=vec4(c,clamp(mix(.72,.20,f)+gl+dot(pool,vec3(.10)),0.,1.)); ${low ? 'diffuseColor=vec4(mix(c,nightSky(normalize(vec3(R.x,abs(R.y),R.z)),0.)*.8,.25+.6*f),1.);' : ''}` });
  const wg = new T.CircleGeometry(860, 48); wg.rotateX(-Math.PI / 2); const lake = mesh(wg, water, 'Hladina jezera'); lake.renderOrder = 2;
  return { dome, lake, eye(cam) { dome.position.copy(cam.position); lake.position.set(cam.position.x, -9, cam.position.z); } };
}

// reflektory: kužely světla ze stožárů; každý opisuje osmičku kolem svého úseku trati a jeho kruh se počítá ve všech materiálech
export function buildSpots(kit, U, aims) {
  const { patch, root } = kit, beams = [];
  const M = (i) => patch(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false, forceSinglePass: true }), 'kuzel', { raw: true, uniforms: { uTint: { value: U.uSpotC.value[i] } }, pars: 'uniform vec3 uTint;\n', color: `
    vec3 gv=normalize(cameraPosition-vPos); float len=vTex.y, edge=1.-abs(vTex.x*2.-1.), dust=.72+.5*sN(vec2(vTex.x*5.,len*13.-uTime*.35)); diffuseColor=vec4(uTint*dust,edge*edge*(3.-2.*edge)*.17*pow(1.-len,1.35)*smoothstep(0.,.03,len)*smoothstep(4.,28.,distance(vPos,cameraPosition)));` });
  const g = new T.PlaneGeometry(1, 1, 4, 10); g.translate(0, 0.5, 0); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (0.05 + 0.95 * p.getY(i))); }
  aims.forEach((a, i) => { U.uSpotC.value[i].set(HUES[i % 6]).multiplyScalar(1); const b = new T.Mesh(g, M(i)); b.name = 'Kužel světla'; b.renderOrder = 6; b.matrixAutoUpdate = false; b.frustumCulled = false; root.add(b); beams.push({ b, a }); });
  const A = new T.Vector3(), B = new T.Vector3(), D = new T.Vector3(), X = new T.Vector3(), Z = new T.Vector3(), C = new T.Vector3(), out = [];
  return { move(t, beat, cam) { beams.forEach(({ b, a }, i) => { const w = t * a.v + i * 1.7, x = a.x + Math.sin(w) * a.rx, z = a.z + Math.sin(w * 2 + 0.6) * a.rz; U.uSpot.value[i].set(x, z, a.r, a.k * (0.75 + 0.45 * beat)); A.set(...a.from); B.set(x, a.y, z); out[i] = [A.clone(), B.clone()]; if (cam) aim(b, A, B, a.r); }); },
    face(cam) { beams.forEach(({ b, a }, i) => { if (out[i]) aim(b, out[i][0], out[i][1], a.r, cam); }); } };
  function aim(b, p, q, r, cam) { D.subVectors(q, p); const l = D.length(); D.divideScalar(l); if (cam) C.subVectors(cam.position, p).normalize(); else C.set(0, 0, 1); X.crossVectors(D, C).normalize(); Z.crossVectors(X, D); const e = b.matrix.elements, W = r * 2;
    e[0] = X.x * W; e[1] = X.y * W; e[2] = X.z * W; e[4] = D.x * l; e[5] = D.y * l; e[6] = D.z * l; e[8] = Z.x; e[9] = Z.y; e[10] = Z.z; e[12] = p.x; e[13] = p.y; e[14] = p.z; b.matrixWorldNeedsUpdate = true; }
}
export const makeUniforms = () => ({ uBeat: { value: 0 }, uSong: { value: 0 }, uEq: { value: new Float32Array(8) }, uSpot: { value: Array.from({ length: SPOTS }, () => new T.Vector4(0, 0, 10, 0)) }, uSpotC: { value: Array.from({ length: SPOTS }, () => new T.Color(1, 1, 1)) }, uMoon: { value: new T.Vector3(0, 1, 0) } });
// hudba → světlo: úder a osm pásem ekvalizéru plynou z času simulace, stejně jako skladba (120 úderů za minutu)
export function beatLight(U, t) { const q = (t * 2) % 1, bar = (t / DRUM_T) % 1; U.uBeat.value = Math.exp(-q * 4.2); U.uSong.value = t; for (let i = 0; i < 8; i++) U.uEq.value[i] = 0.30 + 0.45 * Math.exp(-((q + i * 0.125) % 1) * 2.6) * (0.55 + 0.45 * Math.sin(i * 2.3 + Math.floor(t * 2) * 1.9)) + 0.25 * Math.max(0, Math.sin(bar * 6.283 + i * 0.8)); }
