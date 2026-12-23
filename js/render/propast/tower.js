// Věž z obřího zkrouceného pendreku: tělo z pramenů, krémová plošina s bloky po obvodu, doskokový jazyk na ohnutých
// pendrecích a konzoly pod šroubovicemi. Co by zasáhlo do jízdního prostoru, odhalí clearance() a díl se vynechá nebo zúží.
import { dth } from './shape.js';

const RAD = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t;
const shade = (c, k) => { const f = (s) => Math.min(255, Math.round((c >> s & 255) * k)) << s; return f(16) | f(8) | f(0); };

// ---------- společné díly věže a mostu ----------
// Pramenec: jedna trubka s vypouklými prameny (rýhy mají vlastní hrany a stín), řádově levnější než lano z jednotlivých trubek.
// R = číslo nebo (podíl) → číslo; pitch = metry na otáčku, colors = barvy pramenů dokola, per = dílků na pramen
export function braid(kit, pts, R, { lobes = 3, per = 3, pitch = 3, step = 0.5, colors = [0x130d13], depth = 0.34, dark = 0.4, uvLen = 3, phase = 0 } = {}) {
  const T = kit.T, F = kit.frames(kit.resample(pts, step)), len = F[F.length - 1].s || 1, rr = typeof R === 'function' ? R : () => R, pos = [], nor = [], uv = [], col = [], idx = [], C = new T.Color(), D = new T.Color();
  for (let k = 0; k < lobes; k++) { const o = pos.length / 3; C.set(colors[k % colors.length]);
    F.forEach((f, j) => { const r0 = rr(f.s / len), tw = f.s / pitch * Math.PI * 2 + phase;
      for (let i = 0; i <= per; i++) { const u = i / per, w = 2 * u - 1, a = tw + (k + u) / lobes * Math.PI * 2, r = r0 * (1 - depth * (1 - Math.sqrt(1 - w * w * 0.96))), c = Math.cos(a), d = Math.sin(a);
        const lean = w * 0.85, m = Math.cos(lean), q = Math.sin(lean), nc = c * m - d * q, nd = d * m + c * q;   // normála se u rýhy odklání do strany
        pos.push(f.p.x + (f.n.x * c + f.b.x * d) * r, f.p.y + (f.n.y * c + f.b.y * d) * r, f.p.z + (f.n.z * c + f.b.z * d) * r); nor.push(f.n.x * nc + f.b.x * nd, f.n.y * nc + f.b.y * nd, f.n.z * nc + f.b.z * nd);
        uv.push(u * 0.5 + k * 0.37, f.s / uvLen); D.copy(C).multiplyScalar(1 - (1 - dark) * w ** 4); col.push(D.r, D.g, D.b);
        if (j && i) { const e = o + j * (per + 1) + i, g = e - per - 1; idx.push(g - 1, g, e, g - 1, e, e - 1); } } }); }
  const g = new T.BufferGeometry(); for (const [n, a, w] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(n, new T.Float32BufferAttribute(a, w)); g.setIndex(idx); return g;
}
// bonbon allsorts: kvádr 1 × 1 × 1 se zkosenou hranou (b = podíl zkosení v osách x, y, z). Rohy stěn mají normálu stěny,
// takže zkosení vyjde jako plynulé zaoblení a kus má jen 44 trojúhelníků.
export function brick(kit, b = [0.09, 0.13, 0.09]) {
  const pos = [], nor = [], uv = [], S = [-1, 1], P = (s, f) => { const p = s.map((q, k) => q * (k === f ? 0.5 : 0.5 - b[k])), n = [0, 0, 0]; n[f] = s[f]; return [p, n]; };
  const tri = (l) => { const [p, q, r] = l.map((v) => v[0]), e = p.map((x, k) => q[k] - x), g = p.map((x, k) => r[k] - x), m = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]; if (m.reduce((a, x, k) => a + x * (p[k] + q[k] + r[k]), 0) < 0) l = [l[0], l[2], l[1]];
    for (const [v, n] of l) { pos.push(...v); nor.push(...n); uv.push((v[0] + v[2]) * 0.6, (v[1] + v[2] * 0.7) * 0.6); } }, quad = (a, c, d, e) => { tri([a, c, d]); tri([a, d, e]); };
  for (let f = 0; f < 3; f++) { const g = (f + 1) % 3, h = (f + 2) % 3, at = (x, y, z) => { const s = [0, 0, 0]; s[f] = x; s[g] = y; s[h] = z; return s; };
    for (const x of S) quad(P(at(x, -1, -1), f), P(at(x, 1, -1), f), P(at(x, 1, 1), f), P(at(x, -1, 1), f));
    for (const x of S) for (const y of S) quad(P(at(x, y, -1), f), P(at(x, y, 1), f), P(at(x, y, 1), g), P(at(x, y, -1), g)); }
  for (const x of S) for (const y of S) for (const z of S) tri([0, 1, 2].map((f) => P([x, y, z], f)));
  const G = new kit.T.BufferGeometry(); for (const [n, a, w] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) G.setAttribute(n, new kit.T.Float32BufferAttribute(a, w)); return G;
}
// klecová lucerna z náhledů: jantarové tělo, tmavé dno, víčko s kuličkou a žebra; počátek uprostřed těla, výška 2 m
export function cageLantern(kit) {
  if (kit.cage) return kit.cage;   // věž i most sdílejí jednu sadu instancí
  const { T, low, inst, PAL } = kit, sd = low ? 6 : 9, L = (pts, s = sd) => new T.LatheGeometry(pts.map((q) => new T.Vector2(...q)), s), bars = [];
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2; bars.push(new T.CylinderGeometry(0.05, 0.05, 1.24, 3, 1, true).translate(Math.cos(a) * 0.53, 0, Math.sin(a) * 0.53)); }
  const body = inst('Klecové lucerny', L([[0.38, -0.62], [0.5, -0.28], [0.5, 0.28], [0.38, 0.62]]), 'glow', { far: 420 });
  const cage = inst('Klecové lucerny – kování', kit.mergeGeo([L([[0.3, -0.9], [0.6, -0.76], [0.6, -0.62], [0.34, -0.56]]), L([[0.34, 0.56], [0.65, 0.6], [0.6, 0.76], [0.15, 0.95], [0.19, 1.1], [0, 1.2]]), ...bars]), 'gloss', { far: 150 });
  return kit.cage = (p, s = 1, { light = true, r = 16, power = 0.95, yaw = 0, color = 0xffb640 } = {}) => { body({ p, s, yaw, color }); cage({ p, s, yaw, color: PAL.black2 }); if (light) kit.lamp(p, { r, power, halo: 2.5 * s }); else kit.halo(p, 2.4 * s, PAL.amber, 0.55); };
}
// volno(bod, poloměr): nezasahuje koule do jízdního prostoru? (povrch −1 m až +6,4 m, šířka silnice + okraj)
export function clearance(sh) {
  const cell = new Map(), key = (x, z) => Math.floor(x / 12) * 4096 + Math.floor(z / 12);
  for (const r of [sh.main, sh.inner]) for (let i = 0; i < r.segs; i++) { if (r.gap[i]) continue; const x = r.px[i], z = r.pz[i]; if (sh.rAt(r, i) > sh.W.RW + 12) continue; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const k = key(x + a * 12, z + b * 12); if (!cell.has(k)) cell.set(k, []); cell.get(k).push([r, i]); } }
  return (p, rad = 0, up = 6.4) => { for (const [r, i] of cell.get(key(p[0], p[2])) || []) { const dx = p[0] - r.px[i], dz = p[2] - r.pz[i], l = Math.hypot(r.tx[i], r.tz[i]) || 1; if (Math.abs(dx * r.tx[i] + dz * r.tz[i]) / l > 1.6) continue;
    const d = dx * r.rx[i] + dz * r.rz[i], h = p[1] - r.py[i] - r.ry[i] * d; if (Math.abs(d) < r.hw[i] + 0.55 + rad && h > -1 - rad && h < up + rad) return false; } return true; };
}
// Vlastní materiály věže: 'vez' = mokrý pendrek (hluboká barva, úzký odlesk po hřbetu pramene, slabý studený lem proti hloubce)
// a 'cista' = lesklá cukrová poleva bez vzoru, která drží čistou bílou, červenou a černou i ve stínu (startovní oblouk, šachovnice).
// Společný styl (look.js) přidává všem materiálům světlý okraj, ze kterého černá zešedne; u 'vez' se z větší části odečte.
export function wetLicorice(kit) {
  if (kit.mats.vez) return; const { T, low } = kit, tx = kit.tex['p-pendrek'] || kit.mats.gloss.map, wet = (n) => `vec3 upV=(viewMatrix*vec4(0.,1.,0.,0.)).xyz+normalize(vViewPosition); float wet=pow(max(dot(normal,normalize(upV)),0.),${n}.)*smoothstep(.7,1.35,length(upV));`;
  const reg = (name, o, frag) => { const m = kit.mats[name] = kit.abyssal(new T.MeshPhongMaterial({ vertexColors: true, ...o }), { key: name, frag }); m.name = 'propast/' + name; };
  // věž je z dálky hlavní dominanta: vlastní přísvit drží sytou červenou i v oparu, do hloubky slábne
  reg('vez', { map: tx, bumpMap: low ? null : tx, bumpScale: 0.4, shininess: 110, specular: 0x342d32, envMap: low ? null : kit.environment(), combine: T.AddOperation, reflectivity: 0.028 },
    `outgoingLight-=max(vec3(0.),reflectedLight.indirectDiffuse-diffuseColor.rgb*.8)*.96; ${wet(34)} outgoingLight+=(vGlow*.6+vec3(.12,.145,.21))*wet; float rimW=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.5); outgoingLight+=vec3(.02,.04,.085)*rimW+vGlow*(.02+.12*rimW); float farV=smoothstep(80.,190.,length(vViewPosition)); outgoingLight+=diffuseColor.rgb*(.14+(.5+.35*farV)*smoothstep(-150.,15.,vAirP.y)+(.6+.45*farV)*smoothstep(48.,70.,vAirP.y));
    // mokrý odlesk svislých ploch: dvě studená světla propasti po stranách oka kreslí čáry po hřbetech pramenů, čitelné i z dálky
    vec3 eyeV=normalize(vViewPosition), nW=normalize(normal+normalize(vNormal)*1.4); float streak=pow(max(dot(nW,normalize(eyeV+vec3(-.72,.5,.42))),0.),52.)*.62+pow(max(dot(nW,normalize(eyeV+vec3(.85,.22,.3))),0.),80.)*.4; outgoingLight+=(vec3(.42,.5,.66)+diffuseColor.rgb*.5)*streak*(1.+.6*farV);`);
  reg('cista', { shininess: 90, specular: 0x000000 }, `${wet(34)} float upN=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz); outgoingLight=diffuseColor.rgb*(.80+.16*upN+min(.2,vGlow.r*.1))+(vec3(.36,.40,.50)+vGlow*.8)*wet; float dark=1.-smoothstep(.02,.12,diffuseColor.r); outgoingLight+=dark*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.)*(vec3(.02,.03,.065)+vGlow*.08);`);
}
// tělo z pramenů se sklonem ~45° jako v náhledech, černé tlustší než červené: R(y, úhel) = poloměr, clona = (y) → ztmavení,
// strands = [šířka ve stupních, barva] dokola (součet 360)
const RED_T = 0xcf1020, BLACK_T = 0x18111a, TWIST = [0, 1, 2, 3].flatMap(() => [[40, RED_T], [50, BLACK_T]]);
export function twisted(kit, at, R, { top, bot, pitch, nu: NU, nv, key, name, clona = () => 1, D = 3, strands = TWIST }) {
  const { T } = kit; let a0 = 0;
  for (let k = 0; k < strands.length; k++) {
    const [w, tone] = strands[k], red = tone !== BLACK_T, H = top - bot, nu = w < 20 ? Math.max(3, NU >> 1) : NU;
    const g = kit.sheet(nu, nv, (u, v) => { const y = mix(top, bot, v), q = 2 * u - 1, th = a0 + u * w - 360 * y / pitch, r0 = R(y, th), d = Math.min(w < 20 ? D * 0.3 : red ? D * 0.77 : D, r0 * 0.14); return at(th, r0 - d * (1 - Math.sqrt(1 - q * q * 0.97)) - (red ? d * 0.15 : 0), y); }, { uv: (u, v) => [u * (red ? 1 : 1.3) + k * 0.31, (v * H + 1.25 * (R(mix(top, bot, v), a0 + u * w - 360 * mix(top, bot, v) / pitch) - R(top, a0))) / 17] });
    const col = new Float32Array((nu + 1) * (nv + 1) * 3), C = new T.Color(), B = new T.Color(tone);
    for (let j = 0, n = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, n++) { const q = 2 * i / nu - 1; C.copy(B).multiplyScalar((1 - 0.8 * Math.abs(q) ** 4) * clona(mix(top, bot, j / nv))); C.toArray(col, n * 3); }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); kit.put('vez', g, { key, name }); a0 += w;
  }
}
// hladká křivka řídicími body
export function curve(kit, pts, n = 24) { const T = kit.T; return new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q)), false, 'centripetal').getPoints(n).map((v) => [v.x, v.y, v.z]); }

// nohy koruny: [úhel od osy jazyka, vzdálenost od osy věže, poloměr, stočení]; vlevo tři mohutné, vpravo řada užších mezi doskokem a vnitřní cestou
export const LEGS = [[50, 21.5, 4.4, 10], [90, 20.9, 5.3, 12], [124, 19.6, 3.9, 14], [-138, 17.6, 2, 8], [-110, 16.2, 3.1, 8], [-80, 16.2, 3.1, 8], [-58, 17.3, 2.4, 8]];
// ozdobná šroubovice koruny vyrůstá z volného levého okraje plošiny: úhel od osy jazyka, kde začíná, a kam až stojí nad plošinou
export const RISE = [34, 134];

export function buildTower(kit, sh) {
  const { T, put, PAL, low, rand } = kit, { W, main, inner, S, edge } = sh, [CX, CZ] = W.TC, YM = W.YMESA, free = clearance(sh);
  const P = (th, r, y) => [CX + r * Math.cos(th * RAD), y, CZ + r * Math.sin(th * RAD)], thAt = (x, z) => Math.atan2(z - CZ, x - CX) / RAD, rAt = (x, z) => Math.hypot(x - CX, z - CZ);
  const sm = sh.smooth, RED = 0xb80f1c, BLACK = PAL.black, lantern = cageLantern(kit);
  wetLicorice(kit);

  // ---------- tělo ----------
  // Pod nejnižším závitem vnitřní cesty se tělo rozšíří až k okraji vnější šroubovice (31 m), takže z jízdy stojí mohutně vlevo (k3).
  const TOP = 45.5, BOT = -232, lowest = Array(120).fill(1e9);
  for (let i = 0; i < inner.segs; i++) if (inner.s[i] > 56 && rAt(inner.px[i], inner.pz[i]) - inner.hw[i] < 32) { const k = Math.round(thAt(inner.px[i], inner.pz[i]) / 3); for (let q = -7; q <= 7; q++) { const c = ((k + q) % 120 + 120) % 120; lowest[c] = Math.min(lowest[c], inner.py[i] - 2.9); } }
  const kneeRaw = lowest.map((y) => Math.min(y, 30)), knee = kneeRaw.map((_, i) => { let s = 0; for (let k = -5; k <= 5; k++) s += kneeRaw[(i + k + 120) % 120]; return s / 11; });
  const kneeAt = (th) => { const q = ((th % 360) + 360) % 360 / 3, i = Math.floor(q); return mix(knee[i % 120], knee[(i + 1) % 120], q - i); };
  const R = (y, th) => mix(21.15 + 5.4 * sm(5, -42, y), 30.6, sm(0, 21, kneeAt(th) - y)) + 9 * sm(-150, -232, y);
  twisted(kit, P, R, { top: TOP, bot: BOT, pitch: 122, nu: low ? 6 : 10, nv: low ? 72 : 118, key: 'telo', name: 'Věž', clona: (y) => 1 - 0.35 * sm(40, 46, y) });

  // pata: stočený prstenec tam, kde pendrek (body pts od osy ven, poloměr w) vychází z povrchu těla nebo koruny
  const collar = kit.inst('Paty pendreků', new T.TorusGeometry(1, 0.34, 5, low ? 8 : 11), 'gloss', { far: 320 }), Z = new T.Vector3(0, 0, 1), D1 = new T.Vector3(), Q1 = new T.Quaternion();
  const root = kit.pata = (pts, w, surf = (y, th) => R(y, th) - 1.1) => { for (let i = 1; i < pts.length; i++) { const f = (p) => rAt(p[0], p[2]) - surf(p[1], thAt(p[0], p[2])), a = f(pts[i - 1]), b = f(pts[i]); if (a < 0 && b >= 0) { const t = a / (a - b), p = pts[i - 1].map((q, k) => mix(q, pts[i][k], t)); D1.set(...pts[i].map((q, k) => q - pts[i - 1][k])).normalize(); collar({ p, q: Q1.setFromUnitVectors(Z, D1), s: [w * 1.12, w * 1.12, w * 1.5], color: BLACK }); return; } } };

  // ---------- plošina ----------
  // Poloměr ve směru th pro vrstvu se spodkem yb: kde kolem věže klesá vnitřní cesta, plošina ustoupí k tělu věže.
  const N = low ? 72 : 120, step = 360 / N;
  const roads = []; for (const r of [main, inner]) for (let i = 0; i < r.segs; i++) if (!r.gap[i] && (r === inner ? r.s[i] > 40 : r.s[i] > S.helix)) { const q = rAt(r.px[i], r.pz[i]); if (q < 50) roads.push([thAt(r.px[i], r.pz[i]), q - r.hw[i], r.py[i]]); }
  const profile = (yb, max) => { const raw = Array.from({ length: N }, (_, i) => { let m = max; for (const [th, q, y] of roads) if (y > yb - 6.9 && y < 47.5 && Math.abs(dth(th, i * step)) < 3.5) m = Math.min(m, Math.max(20.6, q - 0.75)); return m; });
    const lo = raw.map((_, i) => { let m = 99; for (let k = -3; k <= 3; k++) m = Math.min(m, raw[(i + k + N) % N]); return m; });
    return lo.map((_, i) => { let s = 0; for (let k = -3; k <= 3; k++) s += lo[(i + k + N) % N]; return s / 7; }); };
  const RP = 29, rim = profile(45.2, RP), at = (a, i) => a[((i % N) + N) % N], rimAt = (th) => { const q = ((th % 360) + 360) % 360 / step, i = Math.floor(q); return mix(at(rim, i), at(rim, i + 1), q - i); };
  // povrch těsně pod cestami, které přes plošinu vedou
  const surf = []; for (const r of [main, inner]) for (let i = 0; i < r.segs; i++) if (!r.gap[i] && r.py[i] > (r === inner ? 46.75 : 45) && rAt(r.px[i], r.pz[i]) < 52 && (r !== main || r.s[i] > S.tongue - 1)) surf.push([r, i]);
  const topY = (x, z) => { let y = YM - 0.05; for (const [r, i] of surf) { const dx = x - r.px[i], dz = z - r.pz[i], d = dx * r.rx[i] + dz * r.rz[i], a = dx * r.tx[i] + dz * r.tz[i]; if (Math.abs(a) < 4 && Math.abs(d) < r.hw[i] + 3) y = Math.min(y, r.py[i] + r.ry[i] * Math.max(-r.hw[i], Math.min(r.hw[i], d)) - 0.1); } return y; };
  kit.rimVeze = rimAt; kit.povrchVeze = topY; const rings = low ? 7 : 9;
  put('road', kit.sheet(N, rings, (u, v, i, j) => { const th = i * step, r = at(rim, i) * Math.sqrt(j / rings) + 0.01, q = P(th, r, 0); q[1] = topY(q[0], q[2]); return q; }, { uv: (u, v, q) => [q[0] / 17, q[2] / 17] }), { color: PAL.cream, key: 'plosina', name: 'Plošina věže' });
  // spodek: souvislá mísa s barevnými pásy, která se u těla věže uzavře; nad klesající cestou ustupuje
  { const Q = [[45.25, 0.4], [44.7, 0.9], [44.7, 1], [43.9, 1.5], [43.9, 1.6], [43.1, 2.7], [43.1, 2.8], [42.3, 4.6], [41.6, 7.2]], pal = [PAL.pink, PAL.pink, PAL.pink, BLACK, BLACK, 0xe8c9b8, 0xe8c9b8, 0x8a4a62, 0x8a4a62], L = Q.map(([y, o]) => profile(y, RP - o)); L.forEach((p, j) => p.forEach((q, i) => { p[i] = Math.max(19, Math.min(q, j ? L[j - 1][i] - 0.02 : 99)); })); L.push(Array(N).fill(18.6)); Q.push([40.6, 0]); pal.push(0x8a4a62);
    for (let k = 0; k < Q.length - 1; k++) put('candy', kit.sheet(N, 1, (u, v, i, j) => P(i * step, at(L[k + j], i), Q[k + j][0]), { uv: (u, v) => [u * 34, (Q[0][0] - Q[k][0] + v * 0.9) * 0.4] }), { color: pal[k], key: 'plosina', name: 'Plošina věže' });
    for (const [k, w] of [[3, 0.3], [7, 0.34]]) { const p = []; for (let i = 0; i <= N; i++) p.push(P(i * step, at(L[k], i) + 0.05, Q[k][0])); put('gloss', kit.tube(p, w, { sides: low ? 5 : 7, color: BLACK, cap: false }), { key: 'plosina', name: 'Plošina věže' }); } }
  // obvod: střídavě žluté a černé bloky, výškou navazují na povrch
  const blocks = kit.inst('Bloky plošiny', brick(kit, [0.05, 0.08, 0.1]), 'candy'), per = []; let sum = 0; for (let i = 0; i <= N; i++) { const q = P(i * step, at(rim, i), 0); if (i) sum += Math.hypot(q[0] - per[i - 1].q[0], q[2] - per[i - 1].q[2]); per.push({ q, s: sum }); }
  const nb = Math.round(sum / 3.1 / 2) * 2;
  for (let k = 0, i = 0; k < nb; k++) { const s = (k + 0.5) * sum / nb; while (per[i + 1].s < s) i++; const t = (s - per[i].s) / (per[i + 1].s - per[i].s), a = per[i].q, b = per[i + 1].q, p = [mix(a[0], b[0], t), 0, mix(a[2], b[2], t)], yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); p[1] = topY(p[0], p[2]) + 0.42 - 1.1;
    if (!free([p[0], p[1] + 1.4, p[2]], 1.1)) continue;   // u vozovky a pod ní by z bloků zbyly dlaždice v cestě
    const c = [CX - p[0], CZ - p[2]], l = Math.hypot(...c); p[0] += c[0] / l * 0.35; p[2] += c[1] / l * 0.35; blocks({ p, yaw, s: [sum / nb * 1.005, 2.2, 1.5], color: k % 2 ? PAL.yellow : 0x1a1218 }); }

  // ozdoby na plošině: jen mimo cesty
  const cane = kit.mergeGeo([braid(kit, curve(kit, [[0, -0.4, 0], [0, 2.6, 0], [0, 4.1, 0], [0.5, 5, 0], [1.4, 5.1, 0], [1.9, 4.3, 0], [1.95, 3.9, 0]], 26), 0.3, { lobes: 4, per: 2, pitch: 2.4, step: 0.42, depth: 0.12, dark: 0.9 })]);
  { const n = cane.attributes.position.count, c = new Float32Array(n * 3), q = n / 4; for (let i = 0; i < n; i++) new T.Color(Math.floor(i / q) % 2 ? PAL.red : PAL.white).toArray(c, i * 3); cane.setAttribute('color', new T.BufferAttribute(c, 3)); }
  const canes = kit.inst('Cukrové hůlky', cane, 'gloss', { far: 330 }), drop = kit.inst('Želé na plošině', new T.SphereGeometry(1, low ? 7 : 11, 5, 0, Math.PI * 2, 0, Math.PI / 2), 'candy', { far: 260 }), sweet = kit.inst('Bonbony na plošině', brick(kit), 'candy', { far: 330 });
  const under = (th, r) => { const d = dth(th, W.thT); return r > 25.6 && d > RISE[0] - 5 && d < RISE[1] + 4; };   // pod patou šroubovice koruny
  const atLeg = (p, rad) => LEGS.some(([d, q, w]) => { const f = P(W.thT + d, q, 0); return Math.hypot(p[0] - f[0], p[2] - f[2]) < w * 1.1 + 0.9 + rad; });
  const spot = (th, inset, rad = 1, h = 0) => { const p = P(th, rimAt(th) - inset, 0); p[1] = topY(p[0], p[2]) + h; return free([p[0], p[1] + 1, p[2]], rad) && !under(th, rimAt(th) - inset + rad) && !atLeg(p, rad) ? p : null; };
  for (const th of [2, -24, -116, -142, -170, -198, 40, 78, 104]) { const p = spot(th, 1.5, 0.5); if (!p) continue; sweet({ p: [p[0], p[1] + 0.35, p[2]], s: [1.5, 0.9, 1.5], yaw: th, color: PAL.pink }); lantern([p[0], p[1] + 1.75, p[2]], 1.15, { r: 16, power: 0.6 }); }
  for (const [th, y] of [[-12, 0.4], [-34, 2], [-129, 1.2], [-156, 3], [-184, 5], [-206, 0]]) { const p = spot(th, 1.9, 0.5); if (p && free([p[0], p[1] + 4, p[2]], 2)) canes({ p, yaw: y, s: 1.05 }); }
  const flags = [[-20, 0], [-150, 1.2]].map(([th, w]) => [spot(th, 3.2, 0.4), w]).filter((q) => q[0]);
  kit.mats.vlajka = kit.abyssal(new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, shininess: 18, specular: 0x302028 }), { key: 'vlajka', vert: 'float vl=uv.x*uv.x; transformed.z+=sin(uTime*3.6-uv.x*5.5+position.x)*.55*vl; transformed.y+=sin(uTime*2.9-uv.x*4.)*.18*vl;' }); kit.mats.vlajka.name = 'propast/vlajka';
  for (const [p, w] of flags) { put('gloss', kit.tube([[p[0], p[1] - 0.3, p[2]], [p[0], p[1] + 4, p[2]], [p[0], p[1] + 8.6, p[2]]], 0.17, { sides: 7, color: BLACK }), { key: 'plosina-ozdoby', name: 'Stožáry' }); drop({ p: [p[0], p[1] + 8.5, p[2]], s: 0.36, color: PAL.yellow });
    put('vlajka', kit.sheet(12, 3, (u, v) => [p[0] + Math.cos(w) * u * 4.2, p[1] + 8.2 - v * 2.3, p[2] + Math.sin(w) * u * 4.2]), { color: (x, y, z, i) => Math.floor(i / 72) === 1 ? PAL.white : 0xd31836, key: 'vlajky', name: 'Vlaječky' }); }
  // hromádky cukrovinek na volných úsečích plošiny (mimo cesty): je vidět, že tudy se nejezdí
  let placed = 0; for (let k = 0; k < 420 && placed < (low ? 18 : 34); k++) { const th = rand() * 360, r = 12 + rand() * 15, big = rand(), rad = 0.7 + big * 0.9; if (r > rimAt(th) - 2.6 - rad || under(th, r + rad)) continue; const p = P(th, r, 0); if (atLeg(p, rad + 1.3)) continue; p[1] = topY(p[0], p[2]); if (!free([p[0], p[1] + 0.8, p[2]], rad + 0.5)) continue; placed++;
    if (big < 0.45) drop({ p, s: [rad, rad * 1.05, rad], color: [PAL.pink, PAL.yellow, PAL.orange, PAL.violet, PAL.mint][k % 5] }); else for (let j = 0; j < 1 + (k % 3); j++) sweet({ p: [p[0], p[1] + 0.45 + j * 0.9, p[2]], yaw: k + j * 0.35, s: [rad * 1.35, 0.9, rad * 1.35], color: [PAL.black2, PAL.pink, PAL.yellow, PAL.white, PAL.orange][(k + j) % 5] }); }

  // ---------- doskokový jazyk ----------
  // okraj jazyka od špičky k věži: [levý, pravý] bod s odsazením dovnitř
  const tg = []; let i0 = main.index(S.tongue) - 6; while (main.gap[i0]) i0++;   // i0 = první vzorek desky za mezerou
  for (let i = i0; i < main.segs && rAt(main.px[i], main.pz[i]) > 21; i++) tg.push(i);
  const outline = (inset, y) => { const n = Math.max(0, Math.floor(inset / 1.5)), L = tg.slice(n), f = (i, sd) => { const q = edge(main, i, sd, -inset), a = i === L[0] ? inset - n * 1.5 : 0; return [q[0] + main.tx[i] * a, main.py[i] + y, q[2] + main.tz[i] * a]; }; return [...L.map((i) => f(i, -1)).reverse(), ...L.map((i) => f(i, 1))]; };
  const slabs = [[-1.3, -2.3, 0.7, 2.7], [-2.3, -3.4, 2.3, 2.9]], pal = [PAL.pink, BLACK, PAL.yellow, BLACK, PAL.white, BLACK, PAL.orange, PAL.pink, BLACK, PAL.blue], big = kit.inst('Cukrovinky jazyka', brick(kit), 'candy', { far: 420 });
  slabs.forEach(([a, b, inset, w], n) => { const L = kit.resample(outline(inset, (a + b) / 2), w); for (let k = 0; k < L.length - 1; k++) { const p = L[k], q = L[k + 1], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; if (!free([m[0], m[1] - 0.5, m[2]], 0.1) || rAt(m[0], m[2]) < 21) continue; big({ p: m, yaw: Math.atan2(-(q[2] - p[2]), q[0] - p[0]), s: [Math.hypot(q[0] - p[0], q[2] - p[2]) * 1.01, a - b, 1.9], color: pal[(k * 3 + n) % pal.length] }); } });
  { const O = tg.filter((i) => rAt(main.px[i], main.pz[i]) < 71.5); put('candy', kit.sheet(4, O.length - 1, (u, v, i, j) => { const a = edge(main, O[j], -1, -3), b = edge(main, O[j], 1, -3); return [mix(a[0], b[0], u), main.py[O[j]] - 3.1, mix(a[2], b[2], u)]; }, { flip: true }), { color: 0xa85a78, key: 'jazyk', name: 'Doskokový jazyk', uv: 5 }); }
  // spodek jazyka: růžová deska s černými příčníky a dvěma podélníky (je vidět z mostu)
  { const O = tg.filter((i) => { const q = rAt(main.px[i], main.pz[i]); return q < 70.5 && q > 34; }), bar = (p, w, c) => { if (p.length > 2 && p.every((q) => free(q, w * 0.6))) put('gloss', kit.tube(p, w, { sides: low ? 5 : 7, color: c }), { key: 'jazyk', name: 'Doskokový jazyk' }); };
    for (let k = 1; k < O.length; k += 3) { const a = edge(main, O[k], -1, -2.9, -3.15), b = edge(main, O[k], 1, -2.9, -3.15); bar([0, 0.25, 0.5, 0.75, 1].map((t) => [mix(a[0], b[0], t), mix(a[1], b[1], t) - 0.25 * Math.sin(t * Math.PI), mix(a[2], b[2], t)]), 0.42, k % 2 ? BLACK : 0x7a1326); }
    for (const sd of [-1, 1]) bar(O.map((i) => edge(main, i, sd, -main.hw[i] * 0.52, -3.25)), 0.55, BLACK); }
  // čelo špičky: střídavé bloky za stočenými pendreky
  { const i = tg[0], a = edge(main, i, -1), b = edge(main, i, 1), f = main.tx[i] * 0.05, h = main.tz[i] * 0.05; for (let k = 0; k < 10; k++) put('candy', kit.sheet(1, 1, (u, v) => [mix(a[0], b[0], (k + u) / 10) - f, a[1] - 0.02 - v * 1.6, mix(a[2], b[2], (k + u) / 10) - h], { flip: true }), { color: k % 2 ? PAL.yellow : BLACK, key: 'jazyk', name: 'Doskokový jazyk' }); }
  // stočené pendreky kolem okraje (k2)
  const coilPts = [[0, 0.42]]; coilPts[0][1] = 0.36; for (let k = 0; k < 3; k++) coilPts.push([0.22 + k * 0.36, 0.5 - k * 0.03], [0.4 + k * 0.36, 0.26]); coilPts.push([1.3, 0], [1.1, -0.36], [0, -0.36]);
  const disc = new T.LatheGeometry(coilPts.map((q) => new T.Vector2(...q)).reverse(), low ? 9 : 12); { const t = disc.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getY(i) * 0.9, t.getX(i) * 3); }   // vlákna běží dokola
  const coil = kit.inst('Stočené pendreky', disc, 'gloss', { far: 300 });
  { const L = kit.resample(outline(-0.65, -1.5), 2.8); for (let k = 0; k < L.length; k++) { const p = L[k], q = L[Math.min(L.length - 1, k + 1)], o = L[Math.max(0, k - 1)]; if (rAt(p[0], p[2]) < 33.5 || sh.track.onOtherRoad(p[0], p[1] + 1, p[2], main.id, 0.8)) continue; coil({ p, yaw: Math.atan2(-(q[2] - o[2]), q[0] - o[0]), pitch: 1.05, s: 1.05, color: k % 4 === 0 ? 0x3a1420 : BLACK }); } }
  // lucerny na růžových soudcích: v rozích špičky po dvou, dál po stranách, ať jazyk z letu svítí jako ostrov (k2)
  for (const [f, sd] of [0.04, 0.15, 0.36, 0.56].flatMap((f) => [[f, -1], [f, 1]])) { const i = tg[Math.round(f * tg.length)], p = edge(main, i, sd, 1.1, 0); if (!free([p[0], p[1] + 0.6, p[2]], 0.3)) continue; const c = edge(main, i, sd, -4.5, 3.4); kit.lamp(c, { color: 0xffd9a0, r: 19, power: 0.5, halo: 0 }); sweet({ p: [p[0], p[1] - 0.15, p[2]], s: [1.7, 1.1, 1.7], color: PAL.pink }); lantern([p[0], p[1] + 1.45, p[2]], 1.25, { r: 18, power: 0.7 }); }
  // mohutné ohnuté pendreky od věže: vnější oblouk obchází šroubovici, vnitřní vzpěry drží jazyk nad ní
  const sideAt = (r, lat, y) => { const a = W.thT * RAD, c = Math.cos(a), s = Math.sin(a); return [CX + c * r - s * lat, y, CZ + s * r + c * lat]; };
  for (const lat of [-12, 5]) { const pts = curve(kit, [sideAt(10, lat * 1.5, -16), sideAt(30, lat * 1.75, -10), sideAt(47, lat * 1.6, 4), sideAt(54, lat * 1.25, 22), sideAt(56, lat, 36), sideAt(59, lat * 0.85, 45)], 40); root(pts, 2.5);
    put('vez', braid(kit, pts, (t) => mix(2.6, 1.5, t), { lobes: 4, per: low ? 3 : 4, pitch: 20, step: 1.7, colors: [RED, 0x17101a], depth: 0.22, uvLen: 9 }), { key: 'jazyk', name: 'Vzpěry jazyka' }); }
  for (const lat of [-7, 7]) { const pts = curve(kit, [sideAt(18, lat * 0.8, 35.2), sideAt(25, lat * 0.9, 38.8), sideAt(33, lat, 43), sideAt(46, lat, 43.3), sideAt(58, lat, 43.8)], 24); if (pts.every((p) => free(p, 0.9))) put('vez', braid(kit, pts, 0.95, { lobes: 3, per: 3, pitch: 12, step: 1.5, colors: [BLACK], uvLen: 6 }), { key: 'jazyk', name: 'Vzpěry jazyka' }); }

  // ---------- konzoly šroubovic ----------
  // cesta po kružnici r0 kolem věže: každých ~30° pendrek vyrostlý z těla věže a ohnutý pod desku
  const arm = (pts, r0, r1, col) => { root(pts, r0 * 1.15); put('vez', kit.tube(pts, (s, t) => mix(r0, r1, t) * (1 + 0.35 * (1 - t) ** 6), { sides: low ? 6 : 7, color: col, uvLen: 4 }), { key: 'konzoly', name: 'Konzoly šroubovic' }); };
  let lastTh = 999, n = 0;
  for (let i = 0; i < inner.segs; i++) { const x = inner.px[i], z = inner.pz[i], r = rAt(x, z), th = thAt(x, z), y = inner.py[i]; if (inner.s[i] < 56 || r > 27.8 || Math.abs(dth(th, lastTh)) < 27) continue; 
    const pts = curve(kit, [P(th + 3, 17.5, y - 6), P(th + 2, 22.4, y - 4.9), P(th + 0.6, 26, y - 2.9), P(th, 28.6, y - 1.7), P(th - 0.4, 30.2, y - 0.75)], 10); if (!pts.slice(0, -3).every((p) => free(p, 0.5))) continue; lastTh = th; arm(pts, 0.8, 0.36, BLACK); n++; }
  lastTh = 999; let ribs = -9, count = 0; const spine = [[], []], rib = kit.inst('Žebra šroubovice', kit.tube(curve(kit, [[-7.2, -1.2, 0], [-6, -1.9, 0], [-2.4, -2.55, 0], [2.4, -2.55, 0], [6, -1.9, 0], [7.2, -1.2, 0]], 7), (s, t) => 0.34 + 0.2 * Math.sin(t * Math.PI), { sides: low ? 5 : 6, color: 0xffffff }), 'gloss', { far: 300 });
  for (let i = main.index(S.helix) + 1; i < main.segs; i++) { if (main.s[i] > S.exit + 4) break; const x = main.px[i], z = main.pz[i], th = thAt(x, z), y = main.py[i];
    if (main.s[i] - ribs > 7.4) { ribs = main.s[i]; rib({ p: [x, y, z], yaw: Math.atan2(-main.rz[i], main.rx[i]), roll: Math.atan(main.ry[i]), color: count++ % 2 ? 0x2a1620 : 0x7a1f33 }); for (const [k, d] of [[0, -3.4], [1, 3.4]]) spine[k].push([x + main.rx[i] * d, y + main.ry[i] * d - 2, z + main.rz[i] * d]); }
    if (Math.abs(dth(th, lastTh)) < 28) continue;
    const r = rAt(x, z), sgn = Math.sign(main.rx[i] * (x - CX) + main.rz[i] * (z - CZ)); for (const drop of [5, 8, 11.5, 15.5]) { const pts = curve(kit, [P(th + 3, 17, y - drop - 1.4), P(th + 2.4, 23.5, y - drop), P(th + 1.2, 31, y - mix(2.6, drop, 0.55)), P(th, 37.5, y - 2.75 + main.ry[i] * (37.5 - r) * sgn), P(th, 42, y - 1.9 + main.ry[i] * (42 - r) * sgn), P(th - 0.3, 44, y - 0.7 + main.ry[i] * (44 - r) * sgn)], 14); if (!pts.slice(0, -4).every((p) => free(p, 0.6))) continue; lastTh = th; arm(pts, 1.3, 0.5, n++ % 3 ? BLACK : RED); break; } }
  for (const q of spine) put('gloss', kit.tube(q, 0.42, { sides: low ? 5 : 7, color: BLACK }), { key: 'konzoly', name: 'Konzoly šroubovic' });
}
