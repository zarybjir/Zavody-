// Velkolepost pod hladinou: obří koblihové brány, potopené perníkové město, bonbonové skály, záře kolem světel a mládě plující nad tunelem.
import { POSES, depth, toLocal } from './tvar.js';
import { BUMP } from './povrchy.js';

// Kobliha: uv.x = po obvodu, uv.y = kolem těsta; poleva stéká nepravidelně přes okraj, na ní posyp a cukrový lesk.
const donut = (kit, key, cu, cv, vc = true) => kit.patch(kit.make({ vertexColors: vc, roughness: 0.3 }), key, { pars: BUMP, color: `
      float dv=cos(vTex.y*6.2832), edge=dv+.30+.22*sin(vTex.x*56.5)+.13*sin(vTex.x*119.+1.7), ice=smoothstep(-.03,.05,edge), lipD=(1.-smoothstep(0.,.22,abs(edge-.02)));
      vec2 sc=vTex*vec2(${cu}.,${cv}.), si=floor(sc), sf=fract(sc)-.5; float r1=h2(si), r2=h2(si+31.), an=r1*6.28; vec2 sq=mat2(cos(an),-sin(an),sin(an),cos(an))*(sf-(vec2(r2,r1)-.5)*.3); float fw=fwidth(sc.x)+fwidth(sc.y);
      float spr=(1.-smoothstep(.09,.13+fw*.2,length(vec2(max(0.,abs(sq.x)-.20),sq.y))))*step(.35,r2)*smoothstep(.18,.32,edge)*(1.-smoothstep(.5,1.1,fw));
      vec3 sprC=r1<.2?vec3(1.,.95,.85):r1<.4?vec3(1.,.68,.05):r1<.6?vec3(.05,.62,.75):r1<.8?vec3(.95,.08,.22):vec3(.35,.75,.12);
      float crumbs=h2(floor(vPos.xz*9.)+floor(vPos.yy*9.)); vec3 dough=mix(vec3(.60,.24,.05),vec3(.96,.56,.20),smoothstep(-1.,-.2,dv))*(.84+.22*crumbs);
      diffuseColor.rgb=mix(dough*(1.-.35*lipD),mix(diffuseColor.rgb*(.92+.12*sin(vTex.x*31.+vTex.y*9.)),sprC,spr),ice);`,
  surf: 'roughnessFactor=mix(.75,.16,ice);', norm: 'normal=bumpN(normal,vViewPosition,ice*.30+spr*.16,1.);',
  glow: `vec3 dN=normalize((vec4(normalize(normal),0.)*viewMatrix).xyz), dV=normalize(cameraPosition-vPos), dR=reflect(-dV,dN); float dr=pow(1.-abs(dot(dN,dV)),3.);
      outgoingLight+=diffuseColor.rgb*(.16+.25*uDusk)+ice*(vec3(.55,.9,1.)*(.30*smoothstep(.62,.8,dR.y)+.35*dr)+vec3(1.,.72,.35)*pow(max(0.,dot(dR,uSun)),18.)*1.1);` });

// záře: čtverec otočený ke kameře, přičítá se
export const haloMat = (kit) => kit.mats.zare ||= kit.patch(new kit.T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: kit.T.AdditiveBlending, fog: false }), 'zare', { raw: true,
  vert: 'transformed=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*position.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*position.y;', color: 'float hr=clamp(1.-length(vObj.xy)*2.,0.,1.), hd=distance(vPos,cameraPosition); diffuseColor=vec4(diffuseColor.rgb,(hr*hr*.26+pow(hr,7.)*.42)*uDusk*exp(-hd*.006)*smoothstep(9.,34.,hd));' });

export function buildDeep(kit, { inst, spots, near, rnd, others }) {
  const { T, low, bay, patch, make, put, mats } = kit, R = bay.full[1].main, { a, b } = bay.tube, A = {}, halo = [], POP = [0xff4f86, 0x25c4a4, 0xffa62b, 0x8d5cf0, 0x2f9fee], clear = (x, y, z) => -depth(toLocal(POSES[1], x, y, z));
  // ---------- brány: tunel projíždí dírou obří koblihy ----------
  mats.brana = donut(kit, 'brana', 84, 13); const gates = [], GR = 17.6, Gr = 4.9;
  for (let s = a + 74; s < b - 40; s += 4) {
    if (gates.length && s - gates.at(-1) < 104) continue; R.at(s, 0, A); const c = [A.x, A.y + 3.4, A.z], ux = -A.tz, uz = A.tx, yaw = Math.atan2(A.tx, A.tz);
    if (bay.crest.some((q) => Math.hypot(q[0] - c[0], q[1] - c[2]) < 72)) continue;   // u ústí je málo vody, hladina by bránu uřízla
    // místo: rovný úsek, dost daleko od druhé trouby i od velryby
    const q0 = R.at(s - 14, 0, {}), q1 = R.at(s + 14, 0, {}); if (q0.tx * q1.tx + q0.tz * q1.tz < 0.93) continue;
    if (others.some((r) => { for (let i = 0; i < r.segs; i++) if (Math.hypot(r.px[i] - c[0], r.pz[i] - c[2]) < GR + Gr + 9) return true; return false; })) continue;
    let own = false; for (let i = 0; i < R.segs; i += 2) if (Math.abs(R.s[i] - s) > 34 && Math.hypot(R.px[i] - c[0], R.pz[i] - c[2]) < GR + Gr + 11) own = true; if (own) continue;
    if ([-1, 0, 1].some((k) => clear(c[0] + ux * k * (GR + Gr), c[1] + 8, c[2] + uz * k * (GR + Gr)) < 3)) continue;
    put('brana', new T.TorusGeometry(GR, Gr, low ? 9 : 18, low ? 28 : 60).rotateY(yaw).translate(...c), { color: [0xff5f9e, 0x39c9b4, 0x9a63f2, 0xff9a3d][gates.length % 4], shadow: false }); gates.push(s);
  }
  // ---------- koblihy a cukrové homole na dně ----------
  const ring = donut(kit, 'kobliha', 20, 7, false);
  inst(new T.TorusGeometry(1, 0.52, low ? 6 : 9, low ? 14 : 22).rotateX(Math.PI / 2), ring, spots(low ? 26 : 84, 13.6, 46).map((p, k) => { const big = k % 6 === 0, s = big ? 4.4 + rnd() * 3 : 1.5 + rnd() * 2; return { p: [p[0], p[1] + s * 0.28, p[2]], s, rx: (rnd() - 0.5) * (big ? 1.5 : 0.7), rz: (rnd() - 0.5) * 0.7, c: POP[k % 5] }; }), 'Koblihy na dně');
  // ---------- potopené perníkové město ----------
  const homes = [], towers = [];
  for (let s = a + 40, k = 0; s < b - 24; s += low ? 26 : 11, k++) { const sd = k % 2 ? 1 : -1, d = 27 + (k * 7) % 14; R.at(s, sd * d, A); const y = bay.floor(A.x, A.z), tower = k % 9 === 4; if (near(A.x, A.z) < 25 || y > -13 || y < -36 || clear(A.x, y + 10, A.z) < 14 || [...homes, ...towers].some((h) => Math.hypot(h.p[0] - A.x, h.p[2] - A.z) < 19)) continue;
    const c = R.at(s, 0, {}), yaw = Math.atan2(A.x - c.x, A.z - c.z), e = { p: [A.x, y - 1.6, A.z], yaw: yaw + (rnd() - 0.5) * 0.5, rz: (rnd() - 0.5) * 0.16, s: tower ? 0.62 : 1.0 + rnd() * 0.5, c: [0xffffff, 0xffe2ea, 0xe6f4ff][k % 3] };
    (tower ? towers : homes).push(e); halo.push(tower ? { p: [A.x, y + 20, A.z], s: 26, c: 0xffc860 } : { p: [A.x + (c.x - A.x) / d * 7, y + 5.5, A.z + (c.z - A.z) / d * 7], s: 17, c: 0xff9a38 }); }
  const chunk = (L) => { const m = new Map(); for (const e of L) { const q = Math.floor(e.p[0] / 90) + ':' + Math.floor(e.p[2] / 90); (m.get(q) || m.set(q, []).get(q)).push(e); } return m.values(); };
  for (const [name, h, L] of [['velryba-dum', 19, homes], ['velryba-majak', 46, towers]]) {
    let geo = null, map = null; bay.models[name]?.traverse((o) => { if (o.isMesh && !geo) { o.updateWorldMatrix(true, false); geo = o.geometry.clone(); for (const k of ['position', 'normal', 'uv']) { const q = geo.attributes[k], f = new Float32Array(q.count * q.itemSize); for (let i = 0; i < q.count; i++) for (let n = 0; n < q.itemSize; n++) f[i * q.itemSize + n] = q.getComponent(i, n); geo.setAttribute(k, new T.BufferAttribute(f, q.itemSize)); } geo.applyMatrix4(o.matrixWorld); map = o.material.map; } }); if (!geo) continue;
    geo.computeBoundingBox(); const q = geo.boundingBox, k = h / (q.max.y - q.min.y); geo.translate(-(q.min.x + q.max.x) / 2, -q.min.y, -(q.min.z + q.max.z) / 2); geo.scale(k, k, k);
    const m = patch(make({ map, roughness: 0.4 }), 'potopeny-' + name, { glow: 'float win=smoothstep(.25,.6,diffuseColor.r)*smoothstep(.22,.02,diffuseColor.b)*smoothstep(.12,.35,diffuseColor.g); outgoingLight+=diffuseColor.rgb*vec3(.34,.42,.48)+vec3(1.,.55,.13)*win*(1.1+.25*sin(uTime*2.+vPos.x));' }); for (const c of chunk(L)) inst(geo, m, c, name === 'velryba-dum' ? 'Potopené domy' : 'Potopené majáky');
  }
  bay.gates = gates; bay.homes = homes; return halo;
}

// Mládě pluje nad tunelem s hráčem: dožene ho zezadu, předpluje ho a odbočí do hlubiny. Tělo se sdílí s mládětem v zátoce.
export function buildSwimmer(kit, calf) {
  const { bay } = kit, G = calf.group.clone(), R = bay.full[1].main, { a, b } = bay.tube, K = 0.165, P = {}, sm = (x, y, v) => { const t = Math.min(1, Math.max(0, (v - x) / (y - x))); return t * t * (3 - 2 * t); }; G.name = 'Mládě nad tunelem'; G.scale.set(K, K, -K); kit.root.add(G); bay.deep.push(G);
  // vyhlazená dráha: průměr osy trouby v okolí 60 m
  const at = (s) => { let x = 0, z = 0; for (let k = -5; k <= 5; k++) { R.at(Math.min(b, Math.max(a, s + k * 6)), 0, P); x += P.x / 11; z += P.z / 11; } return [x, z]; }; let last = 0;
  return { group: G, move(t, world) {
    const k = world?.karts?.[0], s = k ? k.prog : a + 200; if (s > a - 60 && s < b + 60) last = s; const p = last - a, near = sm(50, 170, p), over = sm(230, 330, p), gone = sm(400, 520, p), lead = -70 + 138 * near + 18 * over + 170 * gone, w = last + lead, off = 43 + 3 * Math.sin(t * 0.3) - 52 * over + 34 * gone;
    const c = at(w), f = at(w + 14), dx = f[0] - c[0], dz = f[1] - c[1], l = Math.hypot(dx, dz) || 1, hx = dx / l, hz = dz / l, nose = 170 * K; const px = c[0] - hz * off + hx * nose, pz = c[1] + hx * off + hz * nose;
    G.position.set(px, -6 + 17 * over + 1.4 * Math.sin(t * 0.7), pz); G.rotation.set(0.10 * Math.sin(t * 0.5), Math.atan2(hz, -hx) + 0.07 * Math.sin(t * 0.9), 0.06 * Math.sin(t * 0.7 + 1)); } };
}
