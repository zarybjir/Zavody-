// Stěna propasti: skalní plášť s pilíři a lavicemi, otvory s lemem z roztavené lékořice, konzoly pod římsami, vzpěry můstku.
// Výzdobu rozmisťuje shaft-deco.js (dřív než vznikne plášť, protože si do skály vyhloubí lůžka), strop je v shaft-top.js.
import { mulberry32 } from '../../core/util.js';
import { polar, thOf, dth, noise } from './shape.js';
import { planDeco, buildDeco } from './shaft-deco.js';
import { buildTop } from './shaft-top.js';

const RAD = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const M = RAD * 170;   // metrů po obvodu stěny na stupeň
const STEP = 23, K0 = -11, K1 = 8, CELLS = 72, TILES = 34;   // lavice po 23 m, pilíře po ~15 m, vzor skály ~31 m

// skála je matná (odlesky nesmí přebít vzor), tmavá a fialová; teplé světlo luceren svítí jen v ohraničených kalužích (slabý okraj dosahu se odřízne), tyrkysové od vody zůstává
const KALUZE = `float gT=max(0.,vGlow.r-.04*vGlow.b), gV=max(0.,vGlow.b-.06*vGlow.r); vec3 gS=vec3(1.,.50,.15)*min(gT,2.4)*smoothstep(.22,1.4,gT)+vec3(.05,.62,.90)*gV*.8;
  outgoingLight=min(outgoingLight-diffuseColor.rgb*(vGlow-gS),diffuseColor.rgb*(1.04+gS)+vec3(.004,.004,.010));`;
// šneci: černá lékořice s úzkým leskem po hřbetu závitu; světlo shora jen tenká čára, teplé odlesky luceren; do dálky slábne. nW = normála ve světě
export const SNEK = `vec3 nW=inverseTransformDirection(normal,viewMatrix), vL=normalize(cameraPosition-vAirP), rL=reflect(-vL,nW); float fL=pow(1.-abs(dot(nW,vL)),5.), farL=smoothstep(45.,170.,distance(cameraPosition,vAirP));
  float gL=pow(max(dot(rL,vec3(.577,.590,.565)),0.),60.)+pow(max(dot(rL,vec3(-.620,.480,.620)),0.),60.)+pow(max(dot(rL,vec3(.545,.440,-.713)),0.),60.)+pow(max(dot(rL,vec3(-.690,.560,-.459)),0.),60.);
  outgoingLight=diffuseColor.rgb*(.62+.3*rL.y+min(vGlow,vec3(1.))*.6)+vec3(.15,.145,.16)*pow(max(dot(nW,normalize(vL+vec3(0.,1.1,0.))),0.),90.)*mix(1.,.6,farL)
    +(vec3(.10,.085,.075)+min(vGlow,vec3(1.))*vec3(.30,.22,.13))*min(gL,1.)*mix(1.,.4,farL)+vec3(.02,.022,.035)*fL;`;
// roztavená lékořice: mělké rýhy vedou podél tvaru (uv.y), takže odlesky jsou dlouhé a klidné; okraj hřejí lucerny
const RYHY = `vec3 tavN(vec3 n, vec2 u, vec3 p){ float f=6.2832*(2.*u.x+.22*sin(u.y)+.12*sin(u.y*2.+1.7)), w=fwidth(f); vec3 px=dFdx(p), py=dFdy(p), a=cross(py,n), b=cross(n,px); float d=dot(px,a); vec3 g=sign(d)*(a*dFdx(f)+b*dFdy(f)); float l=length(g);
  return l<1e-6?n:normalize(n-g/l*cos(f)*.46*(1.-smoothstep(.5,2.,w))); }
`, TAV = (low) => `vec3 nW=inverseTransformDirection(normal,viewMatrix); ${low ? '' : 'nW=tavN(nW,vTav,vAirP);'}
  vec3 vL=normalize(cameraPosition-vAirP), rL=reflect(-vL,nW); float fL=pow(1.-abs(dot(nW,vL)),3.), farL=smoothstep(45.,170.,distance(cameraPosition,vAirP));
  float gL=pow(max(dot(rL,vec3(.577,.590,.565)),0.),38.)+pow(max(dot(rL,vec3(-.620,.480,.620)),0.),38.)+pow(max(dot(rL,vec3(.545,.440,-.713)),0.),38.)+pow(max(dot(rL,vec3(-.690,.560,-.459)),0.),38.);
  outgoingLight=diffuseColor.rgb*(.75+.35*rL.y+vGlow*.5)+vec3(.17,.22,.34)*${low ? '.25' : '1.'}*pow(smoothstep(.62,1.,rL.y),3.)*mix(1.,.3,farL)
    +(vec3(.14,.10,.07)+min(vGlow,vec3(1.2))*vec3(.62,.44,.24))*gL*mix(1.,.35,farL)+(vec3(.020,.022,.035)+vGlow*vec3(.07,.038,.015))*fL;`;
// vzdálené vrstvy se noří do modrého oparu: za 90 m se plochy zvedají k chladné modré, níž v propasti víc
export const DALKA = (k) => `float dO=smoothstep(80.,330.,distance(vAirP,cameraPosition))*(.55+.45*smoothstep(110.,-20.,vAirP.y)); outgoingLight=mix(outgoingLight,vec3(.030,.085,.235),dO*${k.toFixed(2)});`;
// skála: do střední vzdálenosti zůstává tmavě fialová, modrá přibývá až za 130 m a hlavně v hloubce
const DALKA_SKALA = `float dO=smoothstep(130.,380.,distance(vAirP,cameraPosition))*(.42+.58*smoothstep(70.,-60.,vAirP.y)); outgoingLight=mix(outgoingLight,vec3(.030,.066,.190),dO*.62);`;
// vzdálená výzdoba drží barvu: do vzduchu se noří jen dílem k
export const clearAir = (m, k) => { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('airAmount(vAirP,cameraPosition));', k.toFixed(2) + '*airAmount(vAirP,cameraPosition));'); }; return m; };

export function buildShaft(kit, sh) {
  const { T, put, low, PAL } = kit, { W, openings, holeAt, smooth, main, ledge } = sh;
  const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const sector = (th) => Math.floor((((th % 360) + 360) % 360) / 30);

  // ---------- meze stěny: tunely za ní a silnice před ní ----------
  const bucket = () => { const m = Array.from({ length: 180 }, () => []); m.add = (th, o) => { const c = Math.round(th / 2); for (let k = -1; k <= 1; k++) m[(((c + k) % 180) + 180) % 180].push(o); }; m.at = (th) => m[((Math.round(th / 2) % 180) + 180) % 180]; return m; };
  const inside = bucket(), roads = bucket(), cross = bucket();
  for (const r of sh.track.ribs) { if (r.ramp || r === sh.inner) continue; for (let i = 0; i < r.segs; i++) {
    const q = sh.rAt(r, i), th = thOf(r.px[i], r.pz[i]), y = r.py[i], w = r.hw[i] / Math.max(0.45, Math.abs(-r.tx[i] * r.pz[i] + r.tz[i] * r.px[i]) / q / Math.hypot(r.tx[i], r.tz[i])); if (r.gap[i]) continue;   // w = polovina silnice měřená po paprsku od středu
    if (q > 155 && q < 184) cross.add(th, { th, q, a: q - w, b: q + w, y });
    if (q > W.RW && q - r.hw[i] < 192) { const T0 = sh.tube(r, i); inside.add(th, { r: q - (T0 ? T0.w : r.hw[i] + 1.4) - 1.6, a: y - (T0 ? 2 : 8), b: y + (T0 ? T0.h + 1.2 : 24) }); }
    if (q < W.RW - 1 && q > W.RW - 34 && y > 40) roads.add(th, { r: Math.min(q + w + 0.9, 171.4), i: q - r.hw[i], y });
  } }
  const maxR = (th, y) => { let m = 1e9; for (const o of inside.at(th)) { const d = Math.max(o.a - y, y - o.b, 0); m = Math.min(m, Math.max(o.r, 169.5) + d * 1.2); } return m; };
  const minR = (th, y) => { let m = 0; for (const o of roads.at(th)) if (y > o.y - 4 && y < o.y + 12) m = Math.max(m, o.r); return m; };
  // bod (th, y, r) uvnitř jízdního prostoru se posune k bližšímu okraji silnice
  const dodge = (th, y, r, e = 0.35) => { let b = null, m = 0.8; for (const o of cross.at(th)) { const d = Math.abs(dth(o.th, th)); if (d < m && y > o.y - 0.4 && y < o.y + 6.8) { m = d; b = o; } } return !b || r < b.a - e || r > b.b + e ? r : r - b.a < b.b - r ? b.a - e : b.b + e; };
  const nearRoad = (th, y, below, above) => roads.at(th).some((o) => y > o.y - below && y < o.y + above && (y < o.y || o.r > 161));   // cesta dál od stěny výzdobě nad sebou nevadí

  // ---------- tvar skály ----------
  const cell = (th) => { const u = (((th % 360) + 360) % 360) / 360 * CELLS + 0.35 * noise((((th % 360) + 360) % 360) * 0.21, 3, 1) * smooth(0, 8, Math.abs(dth(th, 0))); const id = Math.floor(u); return { id: ((id % CELLS) + CELLS) % CELLS, f: u - id }; };
  const crack = (f) => 1 - smooth(0.02, 0.2, Math.min(f, 1 - f));
  function base(th, y, c = cell(th)) {
    const a = th * RAD, cx = Math.cos(a), cz = Math.sin(a), g = 8.84, big = noise(cx * 2.6 + 9, y / 78, cz * 2.6), rib = 1 - Math.abs(noise(cx * g, y / 190 + 4, cz * g)) * 2, mid = noise(cx * 13.5, y / 21, cz * 13.5), band = Math.floor(y / 38 + hash(c.id, 5) * 3);
    let r = W.RW + 2 - 6.5 * big - 4 * Math.max(0, rib) - 2.2 * mid + 3.4 * crack(c.f) * (0.6 + 0.4 * mid) + 3.6 * (hash(c.id, band) - 0.5);
    // mohutné opěry po ~45 m: střídavě vystupují a ustupují, v každém patře jinak
    const bu = (((th % 360) + 360) % 360) / 15 + 0.25 * noise(cx * 5, y / 60, cz * 5), bi = Math.floor(bu), bf = bu - bi, bh = (i) => hash(((i % 24) + 24) % 24, Math.floor(y / 62 + hash(((i % 24) + 24) % 24, 9) * 4) + 300) * 9;
    r += mix(bh(bi), bh(bi + 1), smooth(0.78, 1, bf)) - 2.5;
    r -= 26 * smooth(88, W.ceil, y) ** 1.4 * 3.6; return r + 14 * smooth(-20, -200, y);
  }
  const level = (th, k, c = cell(th)) => { const a = th * RAD; return STEP * k + 5.5 * noise(Math.cos(a) * 3.1 + k * 7.3, 2, Math.sin(a) * 3.1) + 2.6 * (hash(c.id, k + 40) - 0.5); };
  const depth = (th, k) => { const a = th * RAD; return 12 * smooth(-0.4, 0.5, noise(Math.cos(a) * 4.3, k * 5.7 + 20, Math.sin(a) * 4.3)); };
  // výklenek podél Horní římsy a nástupu na můstek: mezi silnicí a skálou zůstane police pro lucerny, sloupce a šneky
  const niche = (th, y) => { const d = dth(th, -180); return (d < 0 ? 1 - smooth(50, 57, -d) : 1 - smooth(27, 34, d)) * smooth(53, 58, y) * (1 - smooth(80, 92, y)); };
  const beds = [];   // lůžka ve skále: { th, y, w, h (poloviny v m), r, box } → rovná plocha o poloměru r
  function form(th, y, k, f, c) {   // f = podíl výšky mezi lavicí k a k + 1
    let r = base(th, y, c), keep = 0;
    const d0 = depth(th, k), d1 = depth(th, k + 1); r += 0.6 * d0 * (1 - f) ** 1.6 - 0.4 * d1 * f ** 2.6;
    const nk = niche(th, y); if (nk > 0) r = mix(r, Math.max(174.6 + 1.6 * noise(th * 0.21, y / 9, 6) + 1.5 * crack(c.f), Math.min(r, 178)), nk);
    for (const b of beds) { const dy = Math.abs(y - b.y); if (dy > b.h * 1.5 + 4) continue; const dx = Math.abs(dth(th, b.th)) * M; if (dx > b.w * 1.5 + 4) continue; const q = b.box ? Math.max((dx - b.w) / 3.5, (dy - b.h) / 3.5, 0) : Math.max(0, (Math.hypot(dx / b.w, dy / b.h) - 1) * b.w / 3.5); const t = 1 - smooth(0, 1, q); r = mix(r, b.deep ? Math.max(r, b.r) : b.r, t); }
    for (const o of openings) { const h = holeAt(o, th, y); if (h < 6) keep = Math.max(keep, 1 - smooth(1.6, 6, h)); }
    r = mix(spurR(th, y, r), W.RW + 0.6, keep); const kt = smooth(146, 176, y); if (kt > 0) r = mix(r, 79 + 3.5 * noise(Math.cos(th * RAD) * 1.6, 5, Math.sin(th * RAD) * 1.6), kt); r = Math.min(r, maxR(th, y)); return Math.max(r, minR(th, y));
  }
  // výběžek vlevo od ústí (k1): stěna natočená k výjezdu z tunelu nese velké šneky, sloupec a lucernu; čelo je rovná plocha od bodu A k bodu B
  const spur = { a: [-104.5, 171.5], b: [-97, 152.8], at: (f) => [mix(-104.5, -97, f), mix(171.5, 152.8, f)] };
  const spurR = (th, y, r) => { const d = dth(th, 0); if (d < -106 || d > -88) return r; const w = smooth(28, 50, y) * (1 - smooth(90, 108, y)); if (!w) return r; const f = (d + 104.5) / 7.5, q = f < 1 ? mix(171.5, 152.8, Math.max(0, f)) : 152.8 + 1.5 * noise(d * 0.3, y / 9, 5) + 19 * smooth(-93.4, -90, d); return mix(r, Math.min(r, q), w); };
  const topY = (th) => 181 + 3 * noise(Math.cos(th * RAD) * 1.3, 9, Math.sin(th * RAD) * 1.3);
  function rockR(th, y) { const c = cell(th); let k = Math.floor(y / STEP) + 1; while (level(th, k, c) > y) k--; const a = level(th, k, c), b = level(th, k + 1, c); return form(th, y, k, (y - a) / (b - a), c); }
  // okraje Spodní a Horní římsy (a = vnitřní, b = u stěny)
  const low0 = []; for (let i = 0; i < ledge.segs; i++) if (!sh.buried(ledge, i)) { const L = sh.edge(ledge, i, -1), R = sh.edge(ledge, i, 1); low0.push({ th: thOf(ledge.px[i], ledge.pz[i]), ta: thOf(L[0], L[2]), tb: thOf(R[0], R[2]), y: ledge.py[i], a: Math.hypot(L[0], L[2]), b: Math.hypot(R[0], R[2]) }); }
  const lowAt = (th) => { let q = null, m = 1.6; for (const o of low0) { const d = Math.abs(dth(o.tb, th)); if (d < m) { m = d; q = o; } } return q; };
  const up = []; for (let i = main.index(W.marks.rim - 9); i < main.index(W.marks.pier + 14); i++) { const L = sh.edge(main, i, -1), R = sh.edge(main, i, 1), q = { th: thOf(main.px[i], main.pz[i]), ta: thOf(L[0], L[2]), tb: thOf(R[0], R[2]), y: main.py[i], a: Math.hypot(L[0], L[2]), b: Math.hypot(R[0], R[2]), yb: R[1], ya: L[1] }; if (q.b < 158) break; if (q.b < 171.5) up.push(q); }
  sh.rim = up;   // Horní římsa pro výzdobu
  sh.maxR = maxR; sh.rockR = rockR;   // skutečný povrch pro ostatní moduly (vodopády): r skály v místě th, y
  const env = { spur, low0, sector, rockR, base, maxR, minR, nearRoad, beds, hash, level, depth, clamp, mix, consoleOf, topY, ceilR: (th) => form(th, topY(th), K1 - 1, 1, cell(th)) };
  // lucerna pro vzdálené stěny: stejný tvar i světlo jako kit.lantern, čtvrtina trojúhelníků
  const lathe = (l, n) => new T.LatheGeometry(l.map((q) => new T.Vector2(...q)), n), farBody = kit.inst('Lucerny na skále', lathe([[0, -0.62], [0.46, -0.56], [0.54, -0.41], [0.43, -0.21], [0.56, 0], [0.43, 0.21], [0.54, 0.41], [0.46, 0.56]], 8), 'glow', { size: 260, far: 460 }), farCap = kit.inst('Lucerny na skále – víčka', kit.mergeGeo([lathe([[0.62, 0.56], [0.46, 0.84], [0.1, 0.92], [0.1, 1.1], [0, 1.12]], 7), lathe([[0, -0.78], [0.44, -0.78], [0.52, -0.58]], 7)]), 'gloss', { size: 260, far: 230 });
  env.lantern = (p, s, o = {}) => { const key = 'q' + Math.floor(sector(thOf(p[0], p[2])) / 3); farBody({ key, p, s, yaw: o.yaw || 0, color: o.color || 0xffb640 }); farCap({ key, p, s, yaw: o.yaw || 0, color: 0x211820 }); kit.lamp(p, { color: 0xffb640, r: 20, power: 1.2, halo: 2.7 * s, ...o }); };
  // vzpěry můstku a ostrohu: [s, th paty, y paty, poloměr, volby]; výzdoba se jejich patám vyhne
  const pierS = [W.marks.pier, W.marks.gap - 9], braces = [[0.3, 140.5, 43, 0], [0.52, 134.5, 41, 1], [0.74, 129, 40, 0], [0.95, 118.6, 41, 1]].map(([f, th, y, red]) => [mix(...pierS, f), th, y, 1.75, { red: !!red, belly: 13 }]);   // krátká ramena vysoko pod můstkem: mimo vodopád na 122° a mimo výhled od řeky (k6)
  for (const [ds, th, y, dd, red] of [[21, -107, 34, 0, 0], [54, -115, 16, 0, 1], [83, -127, 12, 0, 0], [97, -138, 10, -4, 1]]) braces.push([W.marks.mouth + ds, th, y, 1.75, { dd, red: !!red, key: 'ostroh' }]);
  env.braces = braces;
  const plan = sh.shaftPlan = planDeco(kit, sh, env);

  // ---------- plášť: řady kopírují lavice, takže hrany a ploché vršky jsou ostré ----------
  const FINE = [0, 0.13, 0.28, 0.43, 0.58, 0.72, 0.87, 1], ROUGH = [0, 0.22, 0.48, 0.75, 1], NF = low ? 240 : 360;
  const zones = [{ k0: K0, k1: -2, n: NF / 2, F: ROUGH, id: 'dno' }, { k0: -2, k1: 4, n: NF, F: low ? ROUGH : FINE, id: 'stred' }, { k0: 4, k1: K1, n: NF / 2, F: ROUGH, id: 'vrch' }];
  for (const z of zones) {
    const rows = z.id === 'dno' ? [] : [[z.k0 - 1, 1]]; for (let k = z.k0; k < z.k1; k++) for (const f of z.F) rows.push([k, f]);
    const n = z.n, R = rows.length, P = new Float32Array(n * R * 3), C = new Float32Array(n * R * 3), H = new Float32Array(n * R), NRM = new Float32Array(n * R * 3), split = z.id === 'stred';
    const P0 = (th, m) => m ? Math.sin(th * RAD) : Math.cos(th * RAD);
    const point = (i, j) => {
      const th = i / n * 360, [k, f] = rows[j], c = cell(th), a = level(th, k, c), b = level(th, k + 1, c); let y = mix(a, b, f), tt = th; H[j * n + i] = 9;
      for (const o of openings) { const h = holeAt(o, tt, y) / (o.id === 'okno' ? 1.38 : 1); if (h < 9) H[j * n + i] = Math.min(H[j * n + i], h); if (h < 1) { const s = Math.max(h, 1e-6) ** (-1 / 2.6); tt = o.th + dth(tt, o.th) * s; y = o.y + (y - o.y) * s; break; } }   // vrchol uvnitř otvoru se posune na obrys
      if (k === K1 - 1 && f > 0) y = mix(y, topY(tt), f * f);   // horní okraj leží na hladké čáře
      const r = dodge(tt, y, form(tt, y, k, f, c), 0.9), cr = crack(c.f), ao = (1 - 0.5 * cr) * (f === 0 ? 0.62 : f < 0.15 ? 0.8 : 1) * (1 - 0.32 * smooth(0.6, 0.86, f) * (1 - smooth(0.88, 1, f))), lip = f === 1 ? smooth(1, 4, depth(th, k + 1)) : 0;
      const patch = 1 + 0.34 * noise(P0(tt, 0) * 2.8, y / 34, P0(tt, 1) * 2.8 + 7), lift = ao * patch * mix(2.05, 3.1, smooth(35, 130, y));   // velké světlejší a tmavší plochy rozbijí opakování vzoru
      return { q: polar(tt, r, y), c: [lift * (1.0 + 0.5 * lip), lift * (0.94 + 0.24 * lip), lift * 1.06] };
    };
    for (let j = 0; j < R; j++) for (let i = 0; i < n; i++) {
      let p; const edge = split && i % 2 && (j === 0 || j === R - 1);   // napojení na hrubší síť: liché vrcholy leží na spojnici sousedů
      if (edge) { const a = point(i - 1, j), b = point((i + 1) % n, j); p = { q: a.q.map((x, m) => (x + b.q[m]) / 2), c: a.c }; } else p = point(i, j);
      const o = j * n + i; P.set(p.q, o * 3); C.set(p.c, o * 3);
    }
    const tris = [], e1 = [0, 0, 0], e2 = [0, 0, 0], FN = [];
    for (let j = 0; j < R - 1; j++) for (let i = 0; i < n; i++) { const i1 = (i + 1) % n, a = j * n + i, b = j * n + i1, c = a + n, d = b + n; for (const q of (i + j) % 2 ? [[a, b, c, i], [b, d, c, i]] : [[a, d, c, i], [a, b, d, i]]) if (!(H[q[0]] < 1 && H[q[1]] < 1 && H[q[2]] < 1)) tris.push(q); }
    for (const t of tris) {
      const [a, b, c] = t; for (let m = 0; m < 3; m++) { e1[m] = P[b * 3 + m] - P[a * 3 + m]; e2[m] = P[c * 3 + m] - P[a * 3 + m]; }
      const N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; FN.push(N); for (const v of [a, b, c]) for (let m = 0; m < 3; m++) NRM[v * 3 + m] += N[m];
    }
    const parts = new Map();
    const inRoad = (t) => { for (const w of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.34, 0.33, 0.33], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5]]) { const q = [0, 1, 2].map((m) => P[t[0] * 3 + m] * w[0] + P[t[1] * 3 + m] * w[1] + P[t[2] * 3 + m] * w[2]), r = Math.hypot(q[0], q[2]), th = thOf(q[0], q[2]); if (q[1] > 48 && q[1] < 70 && dodge(th, q[1], r, 0) !== r) return true; } return false; };
    tris.forEach((t, m) => {
      if (split && inRoad(t)) return;
      const F = FN[m], fl = Math.hypot(...F); if (fl < 1e-3) return; const id = Math.floor(t[3] / n * (split ? 12 : 6)) + z.id; let p = parts.get(id); if (!p) parts.set(id, p = { pos: [], nor: [], uv: [], col: [] });
      for (const v of [t[0], t[1], t[2]]) { p.pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); const l = Math.hypot(NRM[v * 3], NRM[v * 3 + 1], NRM[v * 3 + 2]) || 1, nn = [0, 1, 2].map((q) => NRM[v * 3 + q] / l * 0.5 + F[q] / fl * 0.5), w = Math.hypot(...nn) || 1; p.nor.push(nn[0] / w, nn[1] / w, nn[2] / w); const up = Math.max(0, F[1] / fl), xx = P[v * 3], zz = P[v * 3 + 2], sd = 1 - 0.5 * smooth(0.5, 0.95, Math.abs(F[2] * xx - F[0] * zz) / fl / Math.hypot(xx, zz)); /* boky pilířů ve stínu */ p.col.push(C[v * 3] * (1 - 0.42 * up) * sd, C[v * 3 + 1] * (1 - 0.54 * up) * sd, C[v * 3 + 2] * (1 - 0.6 * up) * sd);
        }
      for (const w of rockUv([t[0], t[1], t[2]].map((v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]), F[0] / fl, F[1] / fl, F[2] / fl)) p.uv.push(w[0], w[1]);
    });
    for (const [id, p] of parts) put('skala', geo(p), { key: 'stena' + id, name: 'Stěna propasti' });
  }
  function geo(p) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p.pos, 3)); if (p.nor) g.setAttribute('normal', new T.Float32BufferAttribute(p.nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(p.uv, 2)); if (p.col) g.setAttribute('color', new T.Float32BufferAttribute(p.col, 3)); if (!p.nor) g.computeVertexNormals(); return g; }

  // skála stěny: zblízka jemný vzor, z dálky se prolne do čtyřikrát většího (mohutné pilíře místo drobného zdiva)
  const rock = kit.mats.rock; kit.mats.skala = kit.abyssal(new T.MeshPhongMaterial({ vertexColors: true, map: rock.map, bumpMap: low ? null : rock.map, bumpScale: 2.6, shininess: 20, specular: 0x0c0a10 }), { key: 'skala',
    color: `float dSk=distance(vAirP,cameraPosition), farSk=smoothstep(35.,170.,dSk); vec3 bigSk=texture2D(map,vMapUv*.27+vec2(.13,.31)).rgb;
      vec3 fineSk=texture2D(map,vMapUv).rgb; vec3 mSk=mix(fineSk*mix(1.,dot(bigSk,vec3(.33))*5.2,.45),bigSk*mix(1.,dot(fineSk,vec3(.33))*5.2,.35),farSk);
      diffuseColor.rgb=mix(mSk*vec3(.92,1.42,1.8),dot(mSk,vec3(.55,.35,.10))*vec3(1.26,.84,1.85),.82)*vColor*mix(1.,.58,smoothstep(-25.,45.,vAirP.y));`, frag: KALUZE + DALKA_SKALA }); clearAir(kit.mats.skala, 0.5); kit.mats.skala.name = 'propast/skala';
  // roztavená lékořice: hnědočerná s teplými odlesky (k5)
  kit.mats.tavenina = kit.abyssal(new T.MeshPhongMaterial({ vertexColors: true, specular: 0 }), { key: 'tavenina' + low, vertPars: 'varying vec2 vTav;\n', vert: 'vTav=uv;', pars: 'varying vec2 vTav;\n' + RYHY, frag: TAV(low) + DALKA(0.75) }); kit.mats.tavenina.name = 'propast/tavenina';
  // ---------- lemy otvorů: tlustý prstenec z roztavené lékořice, nahoře stéká ----------
  openings.forEach((o, m) => {
    if (o.id === 'reka') return;   // otvor řeky lemuje skála soutěsky (river.js)
    const nu = low ? 40 : Math.round((o.w + o.h) * (o.w > 30 ? 1.3 : 1.6)), nv = low ? 5 : 7, rnd = mulberry32(900 + m), kx = Math.min(o.w, 30) / 14, okno = o.id === 'okno', thick = okno ? 0.62 : o.w > 30 ? 1.25 : 0.85, deep = okno ? 0.5 : o.w > 30 ? 1 : 0.55;   // úzký hladký rám, ať neubírá výhled
    const outline = (u) => { const a = u * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 2.6 + Math.abs(s) ** 2.6) ** (-1 / 2.6); return [c * k * o.w / 2, s * k * o.h / 2, c, s]; };
    const PR = [[2.3, 171.8], [2.15, 169.6], [1.55, 168.2], [0.75, 167.7], [0.05, 168.3], [-0.22, 169.4], [-0.15, 171], [0, 172.4]];
    const bad = Array.from({ length: nu + 1 }, (_, i) => { const [x, y, c, s] = outline(i / nu), l = Math.hypot(c, s); return PR.some(([w, r]) => { const th = o.th + (x + c / l * w * thick * 1.2) / M, Y = o.y + y + s / l * w * thick * 1.2, q = 172 - (172 - r) * 1.2; return r < 170 && dodge(th, Y, q, 0.3) !== q; }) ? 1 : 0; });
    const calm = bad.map((_, i) => { let m = 1; for (let k = -5; k <= 5; k++) if (bad[(i + k + nu) % nu]) m = Math.min(m, Math.max(0, Math.abs(k) - 1) / 5); return m * m * (3 - 2 * m); });
    const wall = (x, y) => clamp(rockR(o.th + x / M, y), 164, 174);
    const g = kit.sheet(nu, nv, (u, v, i0) => {
      const st = calm[i0], [x, y, c, s] = outline(u), f = v * (PR.length - 1), i = Math.min(PR.length - 2, Math.floor(f)), t = f - i, w = PR.map((q) => q);
      const lump = 1 + 0.3 * noise(c * 1.7 + m * 9, s * 1.7, 4), river = o.id === 'reka' && s < -0.2 ? 0.45 : 1, out = mix(w[i][0], w[i + 1][0], t) * thick * lump * river * st, r0 = mix(w[i][1], w[i + 1][1], t);
      const drip = s > 0.12 ? Math.max(0, noise(c * 6 + m * 5, 7, m)) ** 2 * (okno ? 0.3 : 1.2) * Math.sin(Math.PI * clamp(v * 1.05, 0, 1)) * st : 0;
      const nx = Math.sign(c) * Math.abs(c) ** 0.8, ny = Math.sign(s) * Math.abs(s) ** 0.8, l = Math.hypot(nx, ny), X = x + nx / l * out, Y = y + ny / l * out - drip, bulge = (172 - r0) * (0.75 + 0.45 * lump) * deep * river * st;
      const rr = 172.3 + ((v < 0.001 ? wall(X, o.y + Y) + 1.6 : r0 > 172 ? 172.4 : 172 - bulge) - 172.3) * st; return polar(o.th + X / M, dodge(o.th + X / M, o.y + Y, rr, 0.9), o.y + Y);
    }, { skip: (i) => calm[i] + calm[i + 1] < 0.02, uv: (u, v) => [v * (okno ? 1.6 : 2.2), u * 6.28318 * Math.round((o.w + o.h) / 10)] });
    // hladký šev na začátku a konci prstence
    const N = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, q = [N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)], l = Math.hypot(...q) || 1; for (const e of [a, b]) N.setXYZ(e, q[0] / l, q[1] / l, q[2] / l); }
    put('tavenina', g, { color: 0x0e0809, key: 'lem' + Math.floor(sector(o.th) / 3), name: 'Lem otvoru' });
    // pramínky roztavené lékořice visící z horního okraje (nad jízdní prostor nezasahují)
    const cnt = Math.round(o.w / 4); for (let k = 0; k < cnt; k++) { const x = (k + 0.5 + 0.5 * (rnd() - 0.5)) / cnt * 1.5 - 0.75, u = Math.acos(clamp(x, -1, 1)) / 6.28318, [X, Y] = outline(u), room = Y + o.y - o.floor - 7.4, L = Math.min(0.6 + rnd() * 1.1 * kx, room); if (L < 0.5 || o.id === 'okno' || calm[Math.round(u * nu) % nu] < 0.9) continue; const r = Math.max(170 + rnd(), minR(o.th + X / M, o.y + Y - L) + 0.2), R0 = 0.24 + 0.2 * rnd() * kx; put('tavenina', kit.tube([0.5, 0.2, 0, -0.35, -0.7, -0.92, -1].map((h) => polar(o.th + X / M, r, o.y + Y + (h > 0 ? h : h * L))), (s, f) => R0 * (f < 0.25 ? 2.2 - 4 * f : f > 0.8 && f < 0.95 ? 1.25 : f >= 0.95 ? 0.35 : 0.85), { sides: 7, color: 0x0e0809 }), { key: 'lem' + Math.floor(sector(o.th) / 3), name: 'Lem otvoru' }); }
    if (o.w > 16) for (const e of [-1, 1]) kit.lamp(polar(o.th + e * (o.w / 2 + 3.4) / M, 162, o.y + 1), { r: 17, power: 0.8, halo: 0 });
  });

  // ---------- konzola: skalní spodek římsy. st = [{ th, y, a (vnitřní okraj), b (kam ke stěně), h (výška) }] ----------
  function consoleOf(st, { key, seed = 0, warm = 1, ends = true, rows = low ? 4 : 7 } = {}) {
    const nu = st.length - 1; if (nu < 2) return;
    const g = kit.sheet(nu, rows, (u, v, i, j) => {
      const q = st[i], c = cell(q.th), e = ends ? smooth(0, 3, i) * smooth(0, 3, nu - i) : 1, h = q.h * (0.75 + 0.5 * hash(c.id, seed)) * (0.35 + 0.65 * e), t = v, k = t < 0.16 ? 0 : (t - 0.16) / 0.84;
      const n = 1.5 * noise(q.th * 0.42, (q.y - t * h) / 4.5, seed) + 1.6 * crack(c.f), r = mix(q.a + 0.18, q.b, k ** 1.7) + (j ? Math.min(1, j / 2) * (n + 0.8) * (1 - k * 0.6) : 0);
      return polar(q.th, Math.max(r, q.a + 0.12), q.y - (j === 0 ? 0 : t * h));
    }, { flip: dth(st[nu].th, st[0].th) > 0, uv: (u, v, p) => [thOf(p[0], p[2]) / 360 * TILES, p[1] / 31] });
    put('skala', facet(g, 0.5, true), { key, name: 'Skalní konzoly' });
  }
  // vzor skály bez natažení: čelní plochy metry po obvodu a výšce, boční plochy hloubka a výška, vodorovné obvod a hloubka
  function rockUv(q, Nx, Ny, Nz) {
    const x = (q[0][0] + q[1][0] + q[2][0]) / 3, z = (q[0][2] + q[1][2] + q[2][2]) / 3, l = Math.hypot(x, z) || 1, ref = thOf(x, z), rad = Math.abs(Nx * x + Nz * z) / l, tan = Math.abs(-Nx * z + Nz * x) / l, flat = Math.abs(Ny) > 0.78;
    return q.map((p) => { const u = (ref + dth(thOf(p[0], p[2]), ref)) / 360 * TILES, r = Math.hypot(p[0], p[2]) / 31; return flat ? (Ny > 0 ? [u * 2, r * 2.1] : [u, r]) : tan > rad ? [r + Math.round(ref / 12) * 0.37, p[1] / 31] : [u, p[1] / 31]; });
  }
  // lomený vzhled: normály napůl hladké a napůl podle plošek; wrap = vzor podle rockUv, off = posun vzoru (samostatný kus se jinak kreslí stejně jako stěna za ním a vypadá průsvitně)
  function facet(g, k = 0.5, wrap = false, off = 0) { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, col = wrap ? new Float32Array(p.count * 3) : null, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c).normalize(); for (let j = i; j < i + 3; j++) { a.fromBufferAttribute(n, j).multiplyScalar(1 - k).addScaledVector(b, k).normalize(); n.setXYZ(j, a.x, a.y, a.z); } if (wrap) { const u = Math.max(0, b.y), s = 2 - 1.1 * Math.max(0, -b.y); for (let j = 0; j < 9; j++) col[i * 3 + j] = s * (1 - [0.42, 0.54, 0.6][j % 3] * u); } if (wrap) rockUv([0, 1, 2].map((m) => [p.getX(i + m), p.getY(i + m), p.getZ(i + m)]), b.x, b.y, b.z).forEach((w, m) => t.setXY(i + m, w[0] + off * 0.37, w[1] + off * 0.61)); } if (wrap) g.setAttribute('color', new T.BufferAttribute(col, 3)); return g; }
  env.facet = sh.facet = facet; sh.dth = dth;

  // ---------- Horní a Spodní římsa ----------
  // podlaha mezi silnicí a skálou; Spodní římsa ji má jen tam, kde vedle ní neběží Horní
  const lowOnly = low0.filter((q) => q.a < 171 && !up.some((o) => Math.abs(dth(o.tb, q.tb)) < 1.2 && o.y - q.y < 7));
  function apron(list, key) { if (list.length < 3) return; const g = kit.sheet(list.length - 1, 4, (u, v, i, j) => { const q = list[i], e = Math.max(q.b + 2.6, rockR(q.tb, q.y + 1.5) + 2), t = (j - 1) / 3, w = j === 0 ? q.b - 0.3 : mix(q.b + 0.5, e, t); return polar(q.tb, w, (q.yb ?? q.y) + (j === 0 ? -0.12 : j === 1 ? 0.06 : 0.35 * t + 0.5 * t * noise(q.th * 0.5, j, 8) + 0.5 * t * t)); }); if (g.attributes.normal.getY(1) < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } g.computeVertexNormals(); } put('skala', facet(g, 0.5, true), { key, name: 'Podlaha u stěny' }); }
  const chunks = (list, n, f) => { for (let i = 0; i < list.length - 1; i += n) f(list.slice(i, Math.min(list.length, i + n + 1)), i / n); };
  chunks(up, 24, (l, k) => apron(l, 'rimsa' + sector(l[0].th))); chunks(lowOnly, 24, (l) => apron(l, 'rimsa' + sector(l[0].th)));
  // spodek horní římsy: kde pod ní vede spodní cesta, padá svislý útes až k jejímu okraji; jinde konzola ke stěně
  const cliff = kit.sheet(up.length - 1, 7, (u, v, i, j) => {
    const q = up[i], L = lowAt(q.ta), gap = L ? q.y - L.y : 0, two = L && gap > 1.6, c = cell(q.th), n = 1.1 * noise(q.th * 0.45, j * 0.8, 3) + 1.2 * crack(c.f), e = smooth(0, 6, up.length - 1 - i) * smooth(0, 5, i), wt = 1 - smooth(0, 5, i), wrap = (r, y) => polar(q.ta + wt * (2.4 * (q.y - y) / 11 + 1.1 * noise(y / 3.5, i * 0.8, 5)), mix(176, r, smooth(0, 4, i + 0.6)), y);   // na začátku se útes stáčí ke stěně
    if (two) { const foot = Math.max(L.b + 0.6, Math.min(q.a + 0.3, L.b + 7)) + 5 * smooth(162, 167, L.b), t = j / 7; return wrap(j === 0 ? q.a + 0.18 : Math.max(mix(q.a + 0.5, foot, t) + (0.7 + n) * Math.sin(Math.PI * t), L.b + 0.55), mix(q.y - 0.9, L.y - 0.4, t)); }
    if (L && gap > -0.5) return polar(q.ta, mix(q.a, q.a + 1.5, j / 7), q.y - 0.9 - j * 0.12);
    const h = 17 * (0.75 + 0.5 * hash(c.id, 77)) * (0.45 + 0.55 * e), t = j / 7, k = t < 0.15 ? 0 : (t - 0.15) / 0.85; return polar(q.ta, Math.max(mix(q.a + 0.18, 173, k ** 1.7) + (j ? (n + 0.7) * (1 - k) : 0), q.a + 0.12), q.y - (j ? t * h : 0.9));
  }, { uv: (u, v, p) => [thOf(p[0], p[2]) / 360 * TILES, p[1] / 31] });
  if (up.length > 3) { put('skala', facet(cliff, 0.5, true), { key: 'rimsa-utes', name: 'Skalní konzoly' }); }
  chunks(low0, 26, (l, k) => consoleOf(l.map((q) => ({ th: q.ta, y: q.y - 0.95, a: q.a, b: 172, h: 17 + 7 * smooth(0, 14, low0[low0.length - 1] === q ? 0 : low0.length - low0.indexOf(q)) })), { key: 'rimsa' + sector(l[0].th), seed: 77, ends: false }));

  for (let i = 12; i < low0.length - 4; i += 11) kit.lamp(polar(low0[i].ta, low0[i].a - 3, low0[i].y - 9), { r: 22, power: 0.85, halo: 0 });   // teplé světlo pod římsou

  // teplé světlo po stranách výjezdů: hřeje vnitřní okraj lemu (samostatná brána před stěnou zakrývala věž, rámem je lem)
  for (const r of [main, ledge]) {
    const o = openings.find((q) => q.id === (r === main ? 'usti' : 'spodni')); let i = r.index(o.s); while (i < r.segs - 2 && sh.rAt(r, i) > 166.5) i++;
    const l = Math.hypot(r.tx[i], r.tz[i]), hw = r.hw[i] + 2.6; for (const x of [-1, 1]) kit.lamp([r.px[i] + r.rx[i] * x * hw + r.tx[i] / l, r.py[i] + 4, r.pz[i] + r.rz[i] * x * hw + r.tz[i] / l], { r: 16, power: 1.1, halo: 0 });
  }

  // ---------- vzpěry můstku a ostrohu: mohutná ramena spletená z pendreku, vetknutá do skalních pat ----------
  // rameno vyroste ze stěny (th, y), pod silnicí se zvedne svisle a končí pod deskou; dd = posun od osy silnice
  function brace(s, th, y, R, { dd = 0, red = false, key = 'mustek', belly = 26 } = {}) {
    const p = sh.at(main, s, dd, -1.35), rp = Math.hypot(p[0], p[2]), tp = thOf(p[0], p[2]), rf = rockR(th, y) + 2.5, pts = [];
    const B = [polar(th, rf, y), polar(mix(th, tp, 0.25), mix(rf, rp, 0.55), y - 1), polar(tp, rp + 1, p[1] - belly), p], bz = (t) => [0, 1, 2].map((m) => (1 - t) ** 3 * B[0][m] + 3 * (1 - t) ** 2 * t * B[1][m] + 3 * (1 - t) * t * t * B[2][m] + t ** 3 * B[3][m]);
    for (let k = 0; k <= 26; k++) pts.push(bz(k / 26));
    for (const g of kit.rope(pts, R, { strands: 3, pitch: R * 7.5, step: 1.7, sides: low ? 6 : 9, colors: red ? [PAL.black, PAL.red, PAL.black] : [PAL.black, PAL.black2, PAL.black] })) put('gloss', g, { key, name: 'Vzpěry silnice' });
    // skalní pata u stěny a hlavice pod deskou
    const foot = kit.tube([0, 0.06, 0.13, 0.19].map((t) => bz(t)), (q, t) => R * (2.6 - 1.25 * t) * (1 + 0.16 * noise(q, th, 2)), { sides: 9, color: 0xffffff }); put('skala', facet(foot, 0.7, true), { key, name: 'Vzpěry silnice' });
    put('tavenina', new T.LatheGeometry([[0, -2.6], [R * 1.25, -2.5], [R * 1.5, -2], [R * 1.4, -1.4], [R * 1.9, -0.9], [R * 2.1, -0.3], [R * 2, 0.1], [0, 0.1]].map((q) => new T.Vector2(...q)), low ? 10 : 16).translate(...p), { color: 0x0e0809, key, uv: 3, name: 'Vzpěry silnice' });
    const c = bz(0.62), cr = Math.hypot(c[0], c[2]); kit.lamp(polar(thOf(c[0], c[2]), cr - R - 5, c[1] + 3), { r: 18, power: 0.7, halo: 0 });
  }
  for (const b of braces) brace(...b);

  buildDeco(kit, sh, env, plan); buildTop(kit, sh, env);
}
