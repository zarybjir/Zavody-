// ---------- Tunely starších tratí ----------
// Každá trať má vlastní klenbu: stěny s reliéfem, světelné oblouky po 6 m a vlnu světla, která běží ve směru jízdy.
// Vnitřní profil není užší než stěna v simulaci; oblouky vystupují jen nad výškou auta. Vzor se počítá v metrech:
// p.x podél tunelu, p.y po oblouku od podlahy, t = 0 u podlahy až 1 ve vrcholu klenby.
import * as THREE from 'three';
import { DECO, EDGE } from '../sim/track.js';
import { NOISE } from './vzory.js';

const TOP = 6.2, KNEE = 3.2, STEPS = 9;
// base, rib = barvy stěny a oblouku, lamp = barva světla, wave = síla vlny
// pattern: H výška (m), K násobek barvy, L vlastní světlo, G lesk; P = průchod světelné vlny 0–1
const THEMES = {
  'cokoladova-sopka': { base: 0x5a3226, rib: 0x3a1f1c, lamp: 0xff7a26, gloss: .5, pattern: `
    vec2 c=vec2(2.4,1.25), g=p/c; g.x+=.5*mod(floor(g.y),2.); vec2 id=floor(g), f=(fract(g)-.5)*c; float v=vzR(id);
    vec2 e=c*.5-abs(f); float a=min(e.x,e.y);
    H=.09*smoothstep(.02-w,.16+w,a)+.03*v; K=vec3(1.)*(.72+.55*v);
    float flow=vzV(vec2(p.x*.16,p.y*.30-vzTime*.16))+.5*vzV(vec2(p.x*.5,p.y*.9-vzTime*.35)), hot=smoothstep(.10,.55,flow);
    float crack=(1.-smoothstep(.008,.045+w,abs(a-.02+.04*vzV(p*2.7))))*(.06/(.06+w)); L=vec3(1.9,.55,.08)*crack*(.05+.85*hot+1.5*P)+vec3(.45,.07,.01)*hot*(1.-smoothstep(0.,.5,a)); K*=mix(vec3(1.),vec3(.5,.36,.34),crack);` },
  'cokoladovy-kanon': { base: 0xc98543, rib: 0x8a4a2a, lamp: 0xffc45a, gloss: .25, pattern: `
    float z=p.y+.55*vzV(vec2(p.x*.13,1.7))+.16*vzV(p*vec2(.5,.9)), lay=fract(z*.62), id=floor(z*.62); float v=vzR(vec2(id,3.));
    H=.13*smoothstep(0.,.12+w,lay)*smoothstep(1.,.82-w,lay)+.05*vzV(p*vec2(.8,2.2));
    K=mix(mix(vec3(1.05,.92,.78),vec3(.62,.42,.36),step(.62,v)),vec3(1.22,1.12,.95),step(.86,v))*(.88+.2*vzV(p*vec2(.7,3.)));
    vec2 n=vec2(mod(p.x+3.,6.)-3.,p.y-1.75); float arch=max(abs(n.x)-.62,max(-n.y-.75,length(vec2(n.x,max(n.y-.1,0.)))-.62)), hole=1.-smoothstep(-.03-w,.03+w,arch);
    K=mix(K,vec3(.30,.16,.10),hole); K=mix(K,vec3(1.35,1.15,.85),(1.-smoothstep(.06,.10+w,abs(arch-.08))));
    vec2 fl=n+vec2(0.,.28); float fire=exp(-dot(fl*vec2(4.6,2.1),fl*vec2(4.6,2.1)))*(.85+.25*vzV(vec2(vzTime*4.,floor((p.x+3.)/6.)*7.)));
    L=hole*(vec3(1.6,.62,.12)*fire*1.7+vec3(.50,.17,.03))+vec3(.55,.23,.06)*exp(-length(n)*.75)*(1.-hole)*(.65+1.2*P);` },
  'cukrova-hora': { base: 0x4f97cf, rib: 0xbfe4ff, lamp: 0x9fe8ff, gloss: .9, pattern: `
    vec2 q=p/vec2(2.1,1.7), i0=floor(q), f0=fract(q); float d1=9.,d2=9.; vec2 cid=vec2(0.),rv=vec2(0.);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(float(x),float(y)), r=o+.12+.76*vec2(vzR(i0+o),vzR(i0+o+17.))-f0; float d=dot(r,r); if(d<d1){d2=d1;d1=d;cid=i0+o;rv=r;}else if(d<d2)d2=d; }
    float a=sqrt(d2)-sqrt(d1), v=vzR(cid+3.), tilt=dot(-rv,vec2(vzR(cid)-.5,vzR(cid+9.)-.5));
    H=.16*tilt+.10*smoothstep(0.,.22,a); float edge=1.-smoothstep(.01,.06+w,a);
    K=mix(vec3(.55,.72,.95),vec3(1.25,1.22,1.15),v)*(1.-.12*edge)+edge*.35;
    float deep=vzV(vec2(p.x*.11-vzTime*.10,p.y*.35)); vec3 au=mix(vec3(.05,.75,.62),vec3(.42,.28,1.),smoothstep(-.5,.5,vzV(vec2(p.x*.06,vzTime*.08))));
    L=au*(.10+.42*smoothstep(-.1,.7,deep))*(.45+.75*v)+vec3(.35,.8,1.)*edge*(.12+1.1*P);` },
  'karamelove-terasy': { base: 0xd98a2e, rib: 0x7a3a1c, lamp: 0xffc860, gloss: .9, pattern: `
    vec4 x=vzHex(p/1.5); float a=x.x*1.5, v=vzR(x.zw), wall=1.-smoothstep(.07,.12+w,a), full=smoothstep(.35,.65,v);
    H=.13*wall-.05*(1.-full); K=mix(mix(vec3(.42,.27,.17),vec3(1.1,.80,.42),full),vec3(1.22,1.05,.75),wall);
    float br=.5+.5*sin(vzTime*1.1+v*40.); L=vec3(1.25,.52,.07)*full*(1.-wall)*(.16+.34*br*v+1.5*P*(.35+v))*(1.-.45*smoothstep(.0,.7,a));` },
  'malinovy-motyl': { base: 0xf6c9d6, rib: 0xe8537f, lamp: 0xffb3d6, gloss: .8, pattern: `
    float cell=mod(p.x+3.,6.)-3., m=abs(cell), u=p.y; vec2 q=vec2(m,u-2.6);
    // motýlí křídlo z barevného želé: horní a dolní laloky s krémovou konturou
    float up=length((q-vec2(1.25,.75))*vec2(1.,.92))-1.18, lo=length((q-vec2(.95,-.95))*vec2(1.1,1.))-.82, body=max(abs(m)-.10,abs(u-2.55)-1.15), wing=min(up,lo);
    float in_=1.-smoothstep(-.02-w,.02+w,wing), rim=1.-smoothstep(.05,.09+w,abs(wing)); float eye=length(q-vec2(1.35,.95)), vein=1.-smoothstep(.02,.05+w,abs(sin(atan(q.y,q.x)*7.))*length(q)*.16);
    float id=floor((p.x+3.)/6.); vec3 jelly=vzR(vec2(id,2.))<.34?vec3(1.,.22,.42):vzR(vec2(id,2.))<.67?vec3(1.,.55,.16):vec3(.62,.30,.95);
    H=.10*in_*smoothstep(0.,.35,-wing)+.12*rim+.10*(1.-smoothstep(-.02,.04,body)); K=vec3(.95+.09*vzV(p*vec2(.4,1.3)));
    // strop: krémové vlnky a světýlka mezi nimi
    float cr=smoothstep(4.5,4.8,p.y), wv=abs(fract((p.y+.22*sin(p.x*2.09))*.8)-.5)/.8; vec2 bq=vec2(mod(p.x,1.5)-.75,mod(p.y+.35,1.25)-.62); float bd=1.-smoothstep(.06,.09+w,length(bq));
    H+=.10*cr*(1.-smoothstep(.0,.30,wv)); K=mix(K,vec3(1.10,.72,.84),cr*smoothstep(.10,.34+w,wv));
    float s=.5+.5*sin(vzTime*1.3+id*1.7); vec3 col=mix(jelly,vec3(1.,.9,.55),(1.-smoothstep(.24,.27+w,eye))); K=mix(K,col*.9,in_); K=mix(K,vec3(1.08,1.03,1.),max(rim,vein*in_*.6)); K=mix(K,vec3(.40,.20,.22),1.-smoothstep(-.02,.02+w,body));
    L=col*in_*(1.-rim)*(.22+.16*s+1.0*P)+vec3(1.3,.85,.7)*bd*cr*(.45+.4*sin(vzTime*2.+floor(p.x/1.5)*2.4)+P);` },
  'pernikove-mestecko': { base: 0xa8602f, rib: 0xfff2dc, lamp: 0xffd27a, gloss: .35, pattern: `
    vec2 q=vec2(mod(p.x,3.)-1.5,p.y-2.0); float v=vzR(vec2(floor(p.x/3.),1.)), l=length(q), an=atan(q.y,q.x);
    K=vec3(.95+.14*vzV(p*1.7)+.08*vzV(p*7.)); float ic=0.;
    float heart=length(vec2(q.x,q.y-.62*sqrt(abs(q.x))*.72))-.62, star=l-.62-.17*cos(an*6.), sh=v<.5?heart:star;
    ic=max(ic,1.-smoothstep(.035,.065+w,abs(sh))); ic=max(ic,1.-smoothstep(.03,.06+w,abs(p.y-.62-.12*cos(p.x*4.19))));
    float sw=abs(p.y-3.75-.26*sin(p.x*2.09)); ic=max(ic,1.-smoothstep(.04,.07+w,sw));
    vec2 b=vec2(mod(p.x+.75,1.5)-.75,p.y-3.75); float dot_=length(b)-.13, gum=1.-smoothstep(-.02,.02+w,dot_), h=vzR(vec2(floor((p.x+.75)/1.5),5.)); vec3 gc=h<.25?vec3(1.,.18,.22):h<.5?vec3(.18,.85,.40):h<.75?vec3(1.,.72,.12):vec3(.25,.62,1.);
    float fill=1.-smoothstep(-.02,.02+w,sh+.10); K=mix(K,vec3(1.55,.42,.34),fill*.8); vec2 la=abs(fract(mat2(.7071,.7071,-.7071,.7071)*vec2(p.x,p.y)/1.5)-.5)*1.5; float lat=(1.-smoothstep(.03,.06+w,.75-max(la.x,la.y)))*smoothstep(4.25,4.4,p.y); ic=max(ic,lat); H=.07*ic+.05*fill+.10*gum; K=mix(K,vec3(1.75,2.35,3.6),ic); K=mix(K,gc*1.4,gum);
    L=gc*gum*(.55+.35*sin(vzTime*2.6+h*30.)+1.5*P)+vec3(.9,.25,.12)*fill*(.10+.7*P);` },
  'bonbonove-mesto': { base: 0x43306e, rib: 0x2b2050, lamp: 0x6fe0ff, gloss: .9, pattern: `
    vec2 c=vec2(1.5,.75), g=p/c; g.x+=.5*mod(floor(g.y),2.); vec2 f=(fract(g)-.5)*c, e=c*.5-abs(f); float a=min(e.x,e.y), v=vzR(floor(g));
    H=.05*smoothstep(0.,.10+w,a); K=vec3(1.)*(.75+.5*v);
    float ln=1.-smoothstep(.04,.07+w,abs(p.y-1.35)), l2=1.-smoothstep(.04,.07+w,abs(p.y-3.4-.35*sin(p.x*1.05))), run=fract(p.x*.05-vzTime*.55);
    L=vec3(1.4,.20,.75)*ln*(.35+1.4*pow(1.-run,5.))+vec3(.15,1.1,1.5)*l2*(.35+1.4*P)+vec3(.30,.05,.22)*exp(-abs(p.y-1.35)*2.6)+vec3(.03,.18,.28)*exp(-abs(p.y-3.4)*2.2);` },
};
export const tunnelTheme = (id) => THEMES[id] || null;

// Profil klenby: x = −1..1 napříč, y = výška; do kolen svislá stěna, nad nimi eliptický oblouk.
const profile = (k) => { if (k <= 2) return [1, KNEE * k / 2]; const a = Math.PI / 2 * (k - 2) / (STEPS - 2); return [Math.cos(a), KNEE + (TOP - KNEE) * Math.sin(a)]; };
const PROF = Array.from({ length: STEPS + 1 }, (_, k) => profile(k));

export function buildTunnels(track, quality, clock) {
  const th = THEMES[track.id]; if (!th) return null;
  const low = quality === 'low', group = new THREE.Group(); group.name = 'Tunely';
  const mat = tubeMaterial(th, low, clock, track.id);
  for (const r of track.ribs) {
    const on = (i) => i >= 0 && i < r.segs && r.deco[i] === DECO.tunnel && !r.gap[i];
    for (let i = 0; i < r.segs; i++) if (on(i) && !on(i - 1)) { let e = i; while (on(e + 1)) e++; const m = run(r, i, e, mat); if (m) group.add(m); }
  }
  return group.children.length ? group : null;
}
function run(r, from, to, mat) {
  const pos = [], nor = [], tube = [], kind = [];
  // vyhlazená poloha na profilu; bow = vystoupení dovnitř (m)
  const at = (i, side, k, bow = 0) => {
    const n = (i + r.n) % r.n, hw = r.hw[n], [x, y] = PROF[k], a = PROF[Math.max(0, k - 1)], b = PROF[Math.min(STEPS, k + 1)];
    let tx = (b[0] - a[0]) * hw, ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const nx = -ty * side, ny = k === STEPS ? -1 : tx, m = k === STEPS ? 0 : 1, X = side * x * hw + nx * m * bow, Y = y + ny * bow;
    return { p: [r.px[n] + r.rx[n] * X, r.py[n] + r.ry[n] * X + Y, r.pz[n] + r.rz[n] * X], n: [r.rx[n] * nx * m, r.ry[n] * nx * m + ny, r.rz[n] * nx * m] };
  };
  const arc = (i, k) => { let s = 0; const hw = r.hw[(i + r.n) % r.n]; for (let q = 1; q <= k; q++) s += Math.hypot((PROF[q][0] - PROF[q - 1][0]) * hw, PROF[q][1] - PROF[q - 1][1]); return s; };
  const lerp = (a, b, t) => a.map((v, q) => v + (b[q] - v) * t);
  // délka v rytmu oblouků: úsek = 2 m, oblouk leží vždy na 3 m každých 6 m (skutečná délka se liší jen nepatrně)
  const base = 6 * Math.round(r.s[from] / 6), S = (i) => base + (i - from) * 2;
  const tri = (A, B, C) => {   // přední strana je vždy uvnitř tunelu
    const u = B.p.map((v, q) => v - A.p[q]), v = C.p.map((w, q) => w - A.p[q]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const d = c[0] * A.n[0] + c[1] * A.n[1] + c[2] * A.n[2]; for (const o of d < 0 ? [A, C, B] : [A, B, C]) { pos.push(...o.p); nor.push(...o.n); tube.push(...o.t); kind.push(o.k); }
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  for (let i = from; i <= to; i++) for (const side of [-1, 1]) {
    if ((side < 0 ? r.eL : r.eR)[i] !== EDGE.wall) continue;
    const j = i + 1, V = (n, k) => ({ ...at(n, side, k), t: [S(n), arc(n, k), k / STEPS], k: 0 });
    for (let k = 0; k < STEPS; k++) quad(V(i, k), V(j, k), V(j, k + 1), V(i, k + 1));
    if ((i - from) % 3 !== 1) continue;
    // světelný oblouk: široký 0,5 m, nad výškou auta vystupuje 0,28 m, u podlahy jen 4 cm
    const mid = .5, hw = .25 / Math.max(.5, S(j) - S(i)), bow = (k) => k < 2 ? .04 : k === 2 ? .16 : .28;
    const R = (q, k, h, n) => { const A = at(i, side, k, h), B = at(j, side, k, h), t = mid + q * hw; return { p: lerp(A.p, B.p, t), n: n ? n : lerp(A.n, B.n, t), t: [S(i) + (S(j) - S(i)) * t, arc(i, k), q], k: 1 }; };
    const fw = [r.tx[i], r.ty?.[i] || 0, r.tz[i]], bk = fw.map((v) => -v);
    for (let k = 0; k < STEPS; k++) {
      quad(R(-1, k, bow(k)), R(1, k, bow(k)), R(1, k + 1, bow(k + 1)), R(-1, k + 1, bow(k + 1)));
      quad(R(-1, k, 0, bk), R(-1, k, bow(k), bk), R(-1, k + 1, bow(k + 1), bk), R(-1, k + 1, 0, bk));
      quad(R(1, k, 0, fw), R(1, k, bow(k), fw), R(1, k + 1, bow(k + 1), fw), R(1, k + 1, 0, fw));
    }
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('tube', new THREE.Float32BufferAttribute(tube, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 1));
  const m = new THREE.Mesh(g, mat); m.name = 'Tunel'; m.castShadow = m.receiveShadow = true; return m;
}
// vlna světla: čelo běží vpřed rychlostí 34 m/s, za ním dohasíná stopa
export const WAVE = (s) => `exp(-mod(vzTime*34.-${s},72.)*.11)`;
function tubeMaterial(th, low, clock, id) {
  const m = low ? new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }) : new THREE.MeshPhongMaterial({ side: THREE.DoubleSide, shininess: 60, specular: 0x554a44 });
  m.shadowSide = THREE.DoubleSide;
  const col = (h) => ({ value: new THREE.Color(h) });
  m.customProgramCacheKey = () => 'tunel-2|' + id + low;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { vzTime: clock, uBase: col(th.base), uRib: col(th.rib), uLamp: col(th.lamp) });
    s.vertexShader = 'attribute vec3 tube; attribute float kind; varying vec3 vTube; varying float vKind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTube=tube; vKind=kind;');
    s.fragmentShader = 'varying vec3 vTube; varying float vKind; uniform float vzTime; uniform vec3 uBase,uRib,uLamp;\n' + NOISE + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float tH=0., tG=0.; vec3 tL=vec3(0.);
        { vec2 p=vTube.xy; float w=min(.5,max(fwidth(p.x),fwidth(p.y))*.7), H=0., P=${WAVE('p.x')}; vec3 K=vec3(1.),L=vec3(0.);
          if(vKind<.5){ ${th.pattern}
            float keep=1.-smoothstep(.16,.45,w); tH=H*(1.-smoothstep(.05,.22,w)); diffuseColor.rgb=uBase*mix(vec3(1.),K,keep); tL=L*mix(.75,1.,keep);
            // spodní lišta a zastínění u podlahy
            float sill=1.-smoothstep(.34,.38+w,p.y); diffuseColor.rgb=mix(diffuseColor.rgb,uRib*.8,sill); tL*=1.-sill; diffuseColor.rgb*=.55+.45*smoothstep(0.,.9,p.y);
            // osvit od nejbližšího oblouku
            float near=abs(mod(p.x-uArc+3.,6.)-3.); tL+=diffuseColor.rgb*uLamp*(.55*exp(-near*.75)+.8*P);
          } else {
            float band=abs(vTube.z); vec2 b=vec2(vTube.z*.25,mod(p.y,.62)-.31); float bulb=1.-smoothstep(.085-w,.10+w,length(b)), on=smoothstep(.55,.75,p.y);
            diffuseColor.rgb=uRib*(1.-.25*smoothstep(.6,1.,band)); tL=uLamp*bulb*on*(1.15+1.1*P)+uLamp*uRib*(.16+.5*P)*exp(-length(b)*5.)*on;
          }
          if(!gl_FrontFacing){ diffuseColor.rgb=uBase*(.9+.12*vzV(p*.8)); tL=vec3(0.); tH=0.; } }`.replace('uArc', '3.'))
      .replace('#include <normal_fragment_maps>', low ? '#include <normal_fragment_maps>' : `#include <normal_fragment_maps>
        { vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition), r1=cross(q1,normal), r2=cross(normal,q0); float dt=dot(q0,r1); vec3 g=(r1*dFdx(tH)+r2*dFdy(tH))*(sign(dt)/max(abs(dt),1e-9)); g*=inversesqrt(1.+.8*dot(g,g)); normal=normalize(normal-g); }`)
      .replace('#include <opaque_fragment>', `${low ? '' : `{ float nv=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.); outgoingLight+=uLamp*(.02+.30*nv*nv*nv)*${th.gloss.toFixed(2)}*(gl_FrontFacing?1.:0.); }`} outgoingLight+=tL;
        #include <opaque_fragment>`);
  };
  return m;
}
