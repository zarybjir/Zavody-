// Moře: hladina shora i zespodu, dno a útes jako jedno výškové pole, obzor nad vodou i pod vodou a sluneční paprsky.
import { atmosphereOf } from '../atmosphere-data.js';
import { waterline } from './pena.js';
import { farLast } from '../pozadi.js';
import { TUBE, LIFT } from './tunel.js';
import { POSES, depth, toLocal } from './tvar.js';
import { BUMP } from './povrchy.js';
const RATE = 1.9;
// Světlo společné všem materiálům: pod hladinou ubývá červená a po plochách běží odlesky vln.
export const SEA_PARS = (low) => `uniform float uWay,uBelly,uDusk,uLift,uIn; uniform vec3 uSun;
vec3 sunFx(vec3 col,vec3 d,float k,float n){   // slunce skrz vodu: tyrkysová záře, paprsky a zlaté odlesky s ostrým okrajem (n = vlny −1 až 1)
  float sg=max(0.,dot(d,uSun)); vec3 sr=normalize(cross(uSun,vec3(0.,1.,0.))), su=cross(sr,uSun); float an=atan(dot(d,su),dot(d,sr));
  float ray=smoothstep(.25,.95,(.5+.5*sin(an*9.+uTime*.2+2.2*sin(an*4.-uTime*.13)))*(.6+.4*sin(an*23.-uTime*.35)));
  col=mix(col,vec3(.12,.95,.86),k*clamp(pow(sg,4.)*(.25+.75*ray),0.,.9)); float g=smoothstep(.62,.95,pow(sg,10.)*1.15+n*.42*pow(sg,3.)+ray*.18*pow(sg,6.)); col=mix(col,vec3(1.25,.74,.16),k*g);
  return col+k*(vec3(1.,.62,.18)*pow(sg,40.)*.8+vec3(1.,.95,.75)*pow(sg,300.)*2.); }
float caustic(vec2 p){
  vec2 q=mod(p*.33,6.28318)-250.; vec2 i=q; float c=1.;
  for(int n=0;n<${low ? 2 : 4};n++){ float t=uTime*.55*(1.-3.5/float(n+1)); i=q+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x)); c+=1./length(vec2(q.x/(sin(i.x+t)/.005),q.y/(cos(i.y+t)/.005))); }
  c=1.17-pow(c/${low ? '2.' : '4.'},1.4); return pow(abs(c),8.);
}`;
export const SEA_GLOW = `
  if(uIn>0.){ // uvnitř velryby: šero, sytější barvy, teplé světlo jen kolem lamp
    float il=dot(outgoingLight,vec3(.3,.55,.15)); outgoingLight=mix(outgoingLight,max(vec3(0.),mix(vec3(il),outgoingLight,1.22))*mix(vec3(.62,.44,.50),vec3(1.12,1.02,.94),smoothstep(.05,.75,il)),uIn); }
  { vec3 dn=normalize(cross(dFdx(vPos),dFdy(vPos))); if(dot(dn,cameraPosition-vPos)<0.) dn=-dn; outgoingLight+=diffuseColor.rgb*vec3(.24,.115,.10)*smoothstep(.1,-.8,dn.y); }   // teplý odraz zdola na podhledy
  if(vPos.y<uLift){ float dep=clamp((uLift*.4-vPos.y)/34.,0.,1.); vec3 wn=normalize(cross(dFdx(vPos),dFdy(vPos))); if(dot(wn,cameraPosition-vPos)<0.) wn=-wn;
    outgoingLight*=mix(vec3(.94,.98,1.),vec3(.78,.88,1.),dep);
    outgoingLight+=(diffuseColor.rgb*.8+.10)*vec3(.86,1.,1.)*caustic(vPos.xz+vPos.y*.35)*(.9-.45*dep)*mix(.10+.22*uDusk,1.,smoothstep(-.1,.75,wn.y))*smoothstep(uLift,uLift-3.,vPos.y);
    // rozptyl ve vodě: vzdálené věci proti slunci zezlátnou, jinde zmodrají
    vec3 vd=vPos-cameraPosition; float vl=length(vd), sg=pow(max(0.,dot(vd/vl,uSun)),5.); outgoingLight+=vec3(.62,.34,.07)*uDusk*sg*.55*(1.-exp(-vl*.012));
    // hlubina: sytější barvy a silnější kontrast než na hladině
    float ol=dot(outgoingLight,vec3(.25,.6,.15)); outgoingLight=max(vec3(0.),mix(vec3(ol),outgoingLight,1.+.32*uDusk))*mix(1.,.50+.62*smoothstep(.0,.55,ol),uDusk*.85); }`;

export function buildSea(kit) {
  const { T, low, tex, root, patch, make, mesh, bay } = kit, under = { value: 0 }, dusk = bay.dusk, lift = bay.lift;
  // ---------- obzor: dvě panoramata, prolnou se při potopení ----------
  const A = tex['v-more'], D = tex['v-hlubina'];
  if (A && D) {
    A.wrapT = D.wrapT = T.ClampToEdgeWrapping; A.wrapS = D.wrapS = T.RepeatWrapping;
    const pos = [], uv = [], idx = [], N = 64, E = [-70, -40, -20, -8, 0, 8, 18, 30, 42, 54, 70, 90];
    E.forEach((e, j) => { for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = e * Math.PI / 180; pos.push(800 * Math.cos(r) * Math.cos(a), 800 * Math.sin(r), 800 * Math.cos(r) * Math.sin(a)); uv.push(i / N, e); if (j && i) { const p = (j - 1) * (N + 1) + i - 1, q = p + N + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); } } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = patch(new T.MeshBasicMaterial({ side: T.DoubleSide, depthWrite: false, fog: false }), 'obzor', { raw: true, uniforms: { uA: { value: A }, uD: { value: D }, uUnder: under }, pars: 'uniform sampler2D uA,uD; uniform float uUnder;\n', vert: 'transformed+=cameraPosition;',
      // svisle: hrana moře leží v obraze na 0,452 výšky, obraz zabírá 54 stupňů
      color: 'float v=vTex.y/54.; vec3 a=texture2D(uA,vec2(vTex.x*2.,clamp(.452+v,.02,.995))).rgb, d=texture2D(uD,vec2(vTex.x*2.+.13,clamp(.42+v*1.05,.02,.985))).rgb; diffuseColor.rgb=mix(a,mix(d,mix(vec3(.03,.47,.55),vec3(.006,.17,.36),uDusk),mix(.62,.70,uDusk)),uUnder*max(uDusk,1.-smoothstep(1.5,5.,vTex.y))); if(uUnder>0.) diffuseColor.rgb=sunFx(diffuseColor.rgb,normalize(vPos-cameraPosition),uUnder*uDusk,0.); ' });
    const sky = mesh(g, m, 'Obzor'); sky.frustumCulled = false; farLast(sky); sky.receiveShadow = false;
  }

  // ---------- hladina s otvory pro ústí tunelu ----------
  const n = low ? 128 : 256, box = { x: 20, z: -60, w: 480 }, data = new Uint8Array(n * n), r = bay.full[1].main, near = []; for (let i = 0; i < r.segs; i++) if (r.s[i] > bay.from && r.s[i] < bay.to && r.py[i] < 6 && r.py[i] > -13.2) near.push(i);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = box.x + (i + 0.5) / n * box.w, z = box.z + (j + 0.5) / n * box.w; let d = 40; for (const k of near) d = Math.min(d, Math.hypot(r.px[k] - x, r.pz[k] - z) - Math.sqrt(Math.max(0, TUBE * TUBE - (r.py[k] + LIFT) ** 2)) - 0.3); data[j * n + i] = Math.max(0, Math.min(255, 128 + d * 8)); }
  const hole = new T.DataTexture(data, n, n, T.RedFormat); hole.minFilter = hole.magFilter = T.LinearFilter; hole.needsUpdate = true;
  // kde hladinu ohraničuje tělo velryby (poloha 0): uvnitř je malinová šťáva
  const nb = low ? 64 : 128, bd = new Uint8Array(nb * nb); for (let j = 0; j < nb; j++) for (let i = 0; i < nb; i++) bd[j * nb + i] = Math.max(0, Math.min(255, 128 + 30 * depth(toLocal(POSES[0], box.x + (i + 0.5) / nb * box.w, 0, box.z + (j + 0.5) / nb * box.w))));
  const inner = new T.DataTexture(bd, nb, nb, T.RedFormat); inner.minFilter = inner.magFilter = T.LinearFilter; inner.needsUpdate = true;
  const crest = near.filter((i) => r.py[i] + LIFT + TUBE > -1.5), half = (bay.from + bay.to) / 2, mouths = [crest.filter((i) => r.s[i] < half), crest.filter((i) => r.s[i] >= half)].map((L) => new T.Vector4(r.px[L[0]], r.pz[L[0]], r.px[L.at(-1)], r.pz[L.at(-1)])); bay.crest = crest.map((i) => [r.px[i], r.pz[i]]);
  const wake = bay.wake = waterline(T, low);
  const water = patch(make({ color: 0x17b9bd, roughness: 0.12, envMapIntensity: 0.55, side: T.DoubleSide }), 'hladina', { raw: true, uniforms: { uWake: { value: wake.texture }, uContact: wake.strength, uHole: { value: hole }, uBody: { value: inner }, uMouth: { value: mouths } },
    // pod vodou se hladina klene vzhůru, u obou ústí tunelu zůstává na místě, aby neprotínala stoupající troubu
    vertPars: 'uniform vec4 uMouth[2]; uniform float uLift;\n', vert: 'float md=1e4; for(int n=0;n<2;n++){ vec2 e=uMouth[n].zw-uMouth[n].xy, w=position.xz-uMouth[n].xy; md=min(md,length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.))); } transformed.y+=uLift*smoothstep(26.,105.,md);',
    pars: `uniform sampler2D uHole,uBody,uWake; uniform float uContact;
      float wv(vec2 p){ return sin(p.x*.9+uTime*${(RATE * 0.5).toFixed(2)})*sin(p.y*1.1-uTime*.7)+.6*sin(p.x*.37-p.y*.53+uTime*.6); }`,
    color: `
      vec2 hq=(vPos.xz-vec2(${box.x}.,${box.z}.))/${box.w}.; bool only1=hq.x>0.&&hq.y>0.&&hq.x<1.&&hq.y<1.;
      if(vPos.y<.4 && only1 && uWay>.5 && uWay<1.5 && (texture2D(uHole,hq).r*255.-128.)/8.<0.) discard;
      vec2 q=vPos.xz*.13; float dist=distance(vPos,cameraPosition), fine=1.-smoothstep(.12,.7,length(fwidth(q))), n1=wv(q+vec2(wv(q*.6),wv(q.yx*.7))*.7), n2=wv(q.yx*5.3+n1)*fine;
      vec3 toCam=normalize(cameraPosition-vPos); float fr=pow(1.-abs(toCam.y),3.);
      if(gl_FrontFacing){
        float net=caustic(vPos.xz*.8)*exp(-dist*.012);
        diffuseColor.rgb=mix(vec3(.0,.20,.32),vec3(.015,.50,.55),.5+.40*n1+.16*n2)+vec3(.22,.42,.34)*net;
        // sluneční cesta: zlaté odlesky na hřebenech vln směrem k zapadajícímu slunci
        float al=abs(dot(normalize(vPos.xz-cameraPosition.xz),vec2(.29,-.957))), gl=wv(q*4.3+n1)*wv(q.yx*6.1-n1*1.4), sunW=pow(al,22.)*(1.-uIn);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.70,.42),fr*(.30+.30*sunW)*(1.-uIn)); diffuseColor.rgb+=vec3(1.5,.85,.30)*sunW*smoothstep(.10,.75,gl+.35*fine-.20)*(.35+.65*fr);
        // Odraz modrého trupu, tyrkysový lem a roztrhaná pěna v místě dotyku.
        vec3 coast=texture2D(uWake,(vPos.xz+vec2(130.,200.))/640.).rgb;
        float proximity=uWay<.5?coast.r:(uWay<1.5?coast.g:coast.b);
        float contact=uContact*(1.-uIn), shore=30.*(1.-proximity);
        float ripple=shore+1.6*n1+.85*n2;
        float froth=(1.-smoothstep(1.,4.7,ripple))*(.5+.5*smoothstep(-.7,.6,n2));
        froth+=.66*(1.-smoothstep(.2,1.4,abs(ripple-6.)))*smoothstep(-.3,.7,gl);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.008,.045,.18),contact*smoothstep(.04,.92,proximity)*(.76+.10*n2));
        diffuseColor.rgb+=contact*(vec3(.02,.34,.45)*(1.-smoothstep(2.,11.,ripple))+vec3(.96,1.,.92)*froth);
        // malinová šťáva v břiše
        if(only1 && uBelly>.5 && texture2D(uBody,hq).r>.5) diffuseColor.rgb=mix(vec3(.30,.004,.07),vec3(.78,.05,.20),.5+.42*n1+.22*n2)+vec3(.95,.38,.24)*net*.9+vec3(1.,.52,.22)*fr*(.06+.42*smoothstep(.2,.9,sin((vPos.x*.728-vPos.z*.686)*.37+n1*1.3+n2*.6)))+vec3(1.,.72,.45)*smoothstep(.55,1.1,wv(q*3.7+n1)*wv(q.yx*5.1))*.45*fine;
      } else {
        float win=smoothstep(.45,.95,abs(toCam.y)); diffuseColor.rgb=mix(vec3(.03,.50,.62),vec3(.55,1.,.95),clamp(win+.25*n1,0.,1.))+vec3(.6,.7,.6)*caustic(vPos.xz*.5)*.7;
        // z hloubky je hladina temná, jen nad hlavou světlá; kolem slunce zlatá záře roztříštěná vlnami
        diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.03,.34,.52),vec3(.62,1.,.98),smoothstep(.12,.85,abs(toCam.y))),uDusk);
        vec3 look=normalize(-toCam+vec3(.10*n1+.09*n2,0.,.10*wv(q*2.3)+.07*n2)); diffuseColor.rgb=sunFx(diffuseColor.rgb,look,uDusk,n1*.7+n2*.5+wv(q*3.1)*.5);
      }`,
    norm: 'normal=normalize(normal+(viewMatrix*vec4(.05*n2+.05*n1*fine,0.,.05*wv(q*4.1)*fine,0.)).xyz*(gl_FrontFacing?1.:-1.));',
    glow: `if(gl_FrontFacing){ outgoingLight=mix(outgoingLight,diffuseColor.rgb*1.02,.72); outgoingLight+=vec3(1.,.86,.62)*smoothstep(1.25,1.9,wv(q*6.1+n1*1.7)*wv(q.yx*8.3-n1*2.3))*fine*.55*(1.-uIn); } else outgoingLight=diffuseColor.rgb*1.05;` });
  water.userData.sea = true;
  water.userData.ownedTextures = [hole, inner, wake.texture];
  const W = mesh(new T.PlaneGeometry(2600, 2600, low ? 60 : 110, low ? 60 : 110).rotateX(-Math.PI / 2), water, 'Hladina'); W.receiveShadow = false; W.renderOrder = 1;

  // ---------- dno a cukrový útes: jedno výškové pole ----------
  const size = 1240, seg = low ? 90 : 124, g = new T.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 3), S = bay.S, main = kit.track.main, L = main.len;
  const land = () => false, pts = [];   // celá trať vede nad vodou
  for (let i = 0; i < main.segs; i += 2) if (!main.gap[i]) pts.push([main.px[i], main.py[i], main.pz[i], land(main.s[i]) ? 1 : 0, main.hw[i]]);
  for (const f of bay.full) for (let i = 0; i < f.main.segs; i += 2) if (f.main.s[i] > bay.from && f.main.s[i] < bay.to && f.main.py[i] < 0) pts.push([f.main.px[i], f.main.py[i] - 5, f.main.pz[i], 0, f.main.hw[i]]);
  // kolem tunelu se dno zvedá do kopců, aby korály rostly vedle skla a ne hluboko pod ním
  const bank = []; for (const r of bay.full[1].ribs) if (!r.ramp) for (let i = 0; i < r.segs; i += 3) if (r.py[i] < -7 && (r !== bay.full[1].main || (r.s[i] > bay.from && r.s[i] < bay.to))) bank.push([r.px[i], r.py[i], r.pz[i]]);
  const inPose = (x, z) => { let d = 1e9; for (const P of [POSES[0], POSES[1]]) for (const y of [-22, -34]) { const q = -depth(toLocal(P, x, y, z)); if (q === q) d = Math.min(d, q); } return d; };
  const wob = (x, z) => Math.sin(x * 0.031 + Math.sin(z * 0.019) * 2) * Math.cos(z * 0.027 - x * 0.008), sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), z = p.getZ(k), w = wob(x, z); let h = -41 + 5 * w + 2.4 * Math.sin(x * 0.09 + z * 0.05), top = 1e9;
    for (const q of pts) { const d = Math.hypot(q[0] - x, q[2] - z); if (q[3] && d < 74) h = Math.max(h, q[1] - 1.7 - Math.max(0, d - q[4] - 9 - 5 * w) * (1.5 + 0.35 * w)); if (d < q[4] + 9) top = Math.min(top, q[1] - 1.7); }
    let bd = 1e9, by = 0; for (const q of bank) { const d = Math.hypot(q[0] - x, q[2] - z); if (d < bd) { bd = d; by = q[1]; } }
    if (bd < 95) { const hill = by - 13 + 9 * sm(12, 30, bd) + 5 * w + 2.5 * Math.sin(x * 0.13 - z * 0.09), k1 = (1 - sm(52, 95, bd)) * sm(2, 16, inPose(x, z)); h = Math.max(h, h + (hill - h) * k1); }
    p.setY(k, Math.min(h, top));  const y = Math.min(h, top), up = sm(-2, 6, y), band = Math.sin(y * 0.42 + w * 1.6) > 0.1; const col = up > 0.5 ? (band ? [0.98, 0.80, 0.80] : [1, 0.95, 0.88]) : [1, 0.93, 0.86]; c.set(col, k * 3);
  }
  bay.floor = (x, z) => { const u = (x / size + 0.5) * seg, v = (z / size + 0.5) * seg, i = Math.min(seg - 1, Math.max(0, Math.floor(u))), j = Math.min(seg - 1, Math.max(0, Math.floor(v))), a = u - i, b = v - j, y = (m, n) => p.getY(n * (seg + 1) + m); return (y(i, j) * (1 - a) + y(i + 1, j) * a) * (1 - b) + (y(i, j + 1) * (1 - a) + y(i + 1, j + 1) * a) * b; };
  g.computeVertexNormals(); g.setAttribute('color', new T.BufferAttribute(c, 3)); const dno = tex['v-dno'] || null;
  kit.mats.dno = patch(make({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.25 }), 'dno', { uniforms: { uSand: { value: dno } }, pars: 'uniform sampler2D uSand;\n' + BUMP, norm: 'normal=bumpN(normal,vViewPosition,sandH*(1.-smoothstep(.1,.6,fwidth(vPos.x)+fwidth(vPos.z))),1.);',
    color: `vec3 gN=abs(normalize(cross(dFdx(vPos),dFdy(vPos)))); float steep=smoothstep(.62,.3,gN.y), above=smoothstep(-1.,3.,vPos.y);
      ${dno ? 'vec3 sand=texture2D(uSand,vPos.xz/19.).rgb*mix(vec3(1.),texture2D(uSand,vPos.zx/83.).rgb*1.35,.5); vec3 wall=texture2D(uSand,vec2(vPos.x+vPos.z,vPos.y*1.7)/31.).rgb;' : 'vec3 sand=vec3(.86,.68,.52), wall=sand;'}
      float sandH=.10*dot(sand,vec3(.4))+.10*sin(vPos.x*1.9+1.6*sin(vPos.z*.7)+vPos.z*.5); float lay=sin(vPos.y*.42+sin(vPos.x*.05)*1.3+sin(vPos.z*.06)); vec3 cliff=mix(vec3(1.,.93,.84),vec3(.95,.52,.58),smoothstep(-.15,.15,lay))*(.72+.5*dot(wall,vec3(.33)));
      sand=mix(vec3(.86,.42,.17),sand,.30)*(.86+.22*sin(vPos.x*.05+2.*sin(vPos.z*.04))); vec3 crest=mix(vec3(1.,.96,.9),sand,.32); diffuseColor.rgb=mix(sand*1.12,mix(crest,cliff,steep),above);` });
  mesh(g, kit.mats.dno, 'Dno a útes');

  // ---------- paprsky světla pod vodou ----------
  const inTube = (x, z) => bay.full[1].ribs.some((r) => { if (!r.ramp) for (let i = 0; i < r.n; i += 3) if (r.py[i] < 0 && Math.hypot(r.px[i] - x, r.pz[i] - z) < 21) return true; return false; });   // paprsek nesmí procházet troubou
  const rays = kit.quads(), R = bay.full[1].main, a = {}; for (let s = bay.from + 60; s < bay.to - 110; s += low ? 34 : 17) { const i = Math.round(s / 17), sd = i % 2 ? 1 : -1; R.at(s, sd * (24 + (i * 13) % 34), a); const w = 3 + (i * 7) % 8; if (inTube(a.x + 4, a.z - 3)) continue; for (const [ux, uz] of [[1, 0.3], [-0.3, 1]]) rays.q([a.x - ux * w, -0.6, a.z - uz * w], [a.x + ux * w, -0.6, a.z + uz * w], [a.x + ux * w * 2 + 9, -40, a.z + uz * w * 2 - 6], [a.x - ux * w * 2 + 9, -40, a.z - uz * w * 2 - 6], 0xffffff, [[0, 1], [1, 1], [1, 0], [0, 0]]); }
  const rm = patch(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false, forceSinglePass: true }), 'paprsky', { raw: true, color: 'float e=vTex.x*(1.-vTex.x)*4.; float gs=pow(max(0.,dot(normalize((vPos-cameraPosition)*vec3(1.,0.,1.)),normalize(uSun*vec3(1.,0.,1.)))),3.); diffuseColor=vec4(mix(vec3(.45,.95,.95),vec3(1.,.78,.42),gs),(1.+gs)*e*e*vTex.y*smoothstep(1.,.8,vTex.y)*smoothstep(8.,30.,distance(vPos,cameraPosition))*(.16+.07*sin(uTime*.7+vPos.x*.12+vPos.z*.09))*(1.-smoothstep(90.,170.,distance(vPos,cameraPosition))));' });
  bay.deep = [mesh(rays.geo(), rm, 'Paprsky')]; bay.deep[0].renderOrder = 4; bay.high = [];

  // ---------- kamera pod hladinou ----------
  // Nad mořem musí platit stejný profil jako při vstupu do závodu.
  const day = atmosphereOf('limonadova-velryba', low ? 'low' : 'high');
  const C = (h) => new T.Color(h), air = C(day.horizon), sea = C(0x2cb6c4), abyss = C(0x0b5f9c), gut = C(0x5e1226), hemi0 = C(day.fill), hemi1 = C(0x9fe9f2), gr0 = C(day.ground), gr1 = C(0x2f9fb0);
  root.userData.eye = (cam, view) => {
    const u = under.value = sm(1.2, -3.5, cam.position.y), f = view.scene.fog, deep = sm(-3.5, -11.5, cam.position.y); f.color.copy(air).lerp(sea, u).lerp(abyss, u * deep * 0.9); f.near = day.near * (1 - u) + 30 * u; f.far = day.far * (1 - u) + (270 + 60 * deep) * u; lift.value = 32 * u * sm(-4.5, -11, cam.position.y); view.scene.background?.copy?.(f.color);
    view.hemi.color.copy(hemi0).lerp(hemi1, u); view.hemi.groundColor.copy(gr0).lerp(gr1, u); view.hemi.intensity = day.hemi * .9 * (1 - u) + 1.45 * u; view.sun.intensity = day.sun * 1.07 * (1 - u) + (2.3 - .6 * deep) * u; view.hemi.intensity -= 0.62 * u * deep; dusk.value = u * deep; { const c = cam.position, d = bay.uWay.value === 0 && c.y > 0 ? depth(toLocal(POSES[0], c.x, c.y, c.z)) : -1, want = d > 0 ? sm(0, 14, d) : 0; bay.inside.value = want; view.hemi.intensity *= 1 - 0.40 * want; view.sun.intensity *= 1 - 0.72 * want; f.color.lerp(gut, want); f.near += (55 - f.near) * want; f.far += (420 - f.far) * want; }
    for (const o of bay.deep) o.visible = cam.position.y < 0;   // podmořský svět až po ponoření kamery, jinak by vyčníval nad hladinu
     for (const o of bay.high) o.visible = cam.position.y > -0.4;
  };
}
