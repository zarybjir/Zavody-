// Sirupová řeka (jen dlouhá varianta): podzemní soutěska s černou sirupovou řekou podél silnice, kotel s vírem uprostřed
// vracečky, přeliv přes silnici a vodopád otvorem do propasti. Tvar skály: river-field.js, hladina a opar: river-syrup.js.
import { riverField } from './river-field.js';
import { syrupKit } from './river-syrup.js';
import { polar, thOf, dth } from './shape.js';

export function buildRiver(kit, sh) {
  if (!sh.long || !sh.S.lip) return;
  const { PAL, low, put, hi } = kit, T = kit.T, { S, W, smooth, noise } = sh, F = riverField(sh), { st, at, near, pool, field, probe, normal } = F, rnd = F.rnd;
  // hrana vodopádu: bez okrajové trubky (road.js nastaví sh.openLip) teče sirup přes oblou hranu a jen u neviditelné zdi se zvedá
  // do nízké vlny s pěnou; s trubkou ji přetéká jako val
  const hump = (s) => { if (!sh.openLip) return 0.86; let w = 0; for (let k = -3; k <= 3; k++) w += sh.main.eL[sh.main.index(s + k * 1.3)] ? 1 / 7 : 0; return 0.12 + 0.34 * w * (1 - 0.8 * smooth(LIP - 22, LIP - 19, s) * smooth(LIP - 9, LIP - 12, s)); };
  const lerp = (a, b, t) => a + (b - a) * t, LIP = S.lip, W0 = 525, W1 = 591.5, lights = [], C = new T.Color();
  const rr = (a, b) => a + (b - a) * rnd(), pick = (a) => a[Math.floor(rnd() * a.length)], partOf = (s) => Math.floor((s - S.river) / 50), tag = (s) => 'reka' + partOf(s);
  const lamp = (p, o) => { kit.lamp(p, o); C.set(o.color); lights.push({ p, r: o.r, c: [C.r * o.power, C.g * o.power, C.b * o.power] }); };

  // ---------- materiály ----------
  // skála: textura podle předlohy promítaná ze tří stran, reliéf z jejího jasu; vlhký odlesk u hladiny
  const rockTex = kit.mats.rock.map, rockMat = kit.abyssal(new T.MeshPhongMaterial({ vertexColors: true, shininess: 22, specular: 0x2c2230, side: T.DoubleSide }), { key: 'rekaskala' + (low ? 0 : 1), uniforms: { tRock: { value: rockTex } },
    vertPars: 'varying vec3 vTriN;\n', vert: 'vTriN=normal;\n#ifdef USE_INSTANCING\n vTriN=mat3(instanceMatrix)*vTriN;\n#endif\n', pars: 'uniform sampler2D tRock; varying vec3 vTriN; float triH;\n',
    color: `vec3 tw=pow(abs(normalize(cross(dFdx(vAirP),dFdy(vAirP)))*.75+normalize(vTriN)*.25*sign(dot(vTriN,cross(dFdx(vAirP),dFdy(vAirP))))),vec3(6.)); tw/=tw.x+tw.y+tw.z; vec3 tp=vAirP/21.;
      vec3 tri=texture2D(tRock,tp.zy).rgb*tw.x+texture2D(tRock,tp.xy+.37).rgb*tw.z+texture2D(tRock,tp.xz*1.3+.61).rgb*tw.y; triH=dot(tri,vec3(.5,.35,.15)); diffuseColor.rgb*=tri*1.3;`,
    frag: 'float litR=.5+.5*dot(normal,normalize((viewMatrix*vec4(.25,.9,.3,0.)).xyz)); outgoingLight=min(outgoingLight*.5,diffuseColor.rgb*.5)+diffuseColor.rgb*(vec3(.115,.078,.150)*(.25+1.1*litR)+vGlow*vec3(.70,.66,.78));' });
  if (!low) { const base = rockMat.onBeforeCompile; rockMat.onBeforeCompile = (s) => { base(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `
      vec3 bx=dFdx(-vViewPosition), by=dFdy(-vViewPosition), br1=cross(by,normal), br2=cross(normal,bx); float bd=dot(bx,br1); vec2 bh=vec2(dFdx(triH),dFdy(triH))*.75;
      normal=normalize(abs(bd)*normal-sign(bd)*(bh.x*br1+bh.y*br2));`); }; }
  rockMat.name = 'propast/reka-skala'; kit.mats.rekaskala = rockMat;
  // bílý cukrový krystal: průsvitné plošky, zářící jádro u paty a světlé hrany
  kit.mats.rekakrystal = kit.abyssal(new T.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x9ab0c8, flatShading: true, transparent: true }), { key: 'rekakrystal3', vertPars: 'varying float vTip; varying vec2 vEd;\n', vert: 'vTip=position.y; vEd=uv;\n', pars: 'varying float vTip; varying vec2 vEd;\n',
    color: 'float eK=abs(vEd.x/max(vEd.y,1e-4)), hK=smoothstep(.80,.97,eK), cK=1.-smoothstep(.0,.75,eK); diffuseColor.a=.78+.22*hK;',
    frag: 'float facet=abs(dot(normal,normalize(vViewPosition))), base=smoothstep(1.7,.0,vTip), sK=fract(sin(dot(floor(vAirP*9.),vec3(12.98,78.23,37.7)))*43758.5); float lfK=.5+.5*dot(normal,normalize((viewMatrix*vec4(-.45,.55,.5,0.)).xyz)); outgoingLight=diffuseColor.rgb*(mix(vec3(.26,.26,.36),vec3(.78,.80,.98),lfK*lfK)+vec3(3.0,2.25,1.45)*base*(.35+.65*cK)*(.35+.65*facet)+vec3(1.0,1.05,1.2)*hK+vec3(.30,.34,.46)*pow(1.-facet,2.))+vec3(.5,.5,.6)*step(.965,sK)*facet+outgoingLight*.15; diffuseColor.a=min(1.,diffuseColor.a+.35*base*cK);' });
  kit.mats.rekakrystal.name = 'propast/reka-krystal';
  // hladký lesk bez vláken: rudé tkanice a černé salmiakové kosočtverce
  kit.mats.rekalesk = kit.abyssal(new T.MeshPhongMaterial({ vertexColors: true, shininess: 95, specular: 0x584a54 }), { key: 'rekalesk' + (low ? 0 : 1), frag: 'outgoingLight-=max(vec3(0.),reflectedLight.indirectDiffuse-diffuseColor.rgb*.9)*.96; vec3 upL=(viewMatrix*vec4(0.,1.,0.,0.)).xyz+normalize(vViewPosition); float wetL=pow(max(dot(normal,normalize(upL)),0.),40.), rimL=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.); outgoingLight+=diffuseColor.rgb*(min(vGlow,vec3(.6))*.7-vGlow)+(vGlow*.5+.20)*wetL+vGlow*.10*rimL;' });
  kit.mats.rekalesk.name = 'propast/reka-lesk';
  // salmiak: broušené plošky, každá chytá jiné světlo (teplé od luceren, studené od krystalů)
  kit.mats.rekasalmiak = kit.abyssal(new T.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x8a7c96, flatShading: true }), { key: 'rekasalmiak', frag: 'vec3 vD=normalize(vViewPosition), rD=reflect(-vD,normal); float fD=pow(max(0.,dot(rD,normalize(vec3(.45,.75,.5)))),5.), gD=pow(max(0.,dot(rD,normalize(vec3(-.6,.25,.75)))),4.); outgoingLight=diffuseColor.rgb*(.5+vGlow*.5)+(vec3(.055,.05,.08)+vGlow*.05)*fD+(vGlow*.10+vec3(.02,.018,.03))*gD+vec3(.35,.33,.45)*pow(max(0.,dot(rD,normalize(vec3(.2,.8,.55)))),40.);' });
  kit.mats.rekasalmiak.name = 'propast/reka-salmiak';
  // bonbony v řece a na silnici: syté barvy i mimo dosah luceren, cukr jiskří
  kit.mats.rekabonbon = kit.abyssal(new T.MeshPhongMaterial({ vertexColors: true, map: kit.mats.candy.map, bumpMap: low ? null : kit.mats.candy.map, bumpScale: 0.25, shininess: 30, specular: 0x5a5058 }), { key: 'rekabonbon' + (low ? 0 : 1), frag: `outgoingLight=outgoingLight*.42+diffuseColor.rgb*(vec3(.50,.46,.50)+vGlow*.10);
    // Cukr je ukotvený na povrchu. Pod rozlišením pixelu zrníčka vyhasnou.
    vec3 grain=vAirP*7.;
    float fade=1.-smoothstep(.45,1.8,length(fwidth(grain)));
    vec3 seed=fract(floor(grain)*vec3(.1031,.11369,.13787));
    seed+=dot(seed,seed.yzx+19.19);
    float sugar=fract((seed.x+seed.y)*seed.z);
    outgoingLight+=fade*(.04*(sugar-.5)+1.1*smoothstep(.86,1.,sugar))*sqrt(diffuseColor.rgb);` });
  kit.mats.rekabonbon.name = 'propast/reka-bonbon';

  // ---------- skála ----------
  const tintRock = (x, y, z) => { const k = 0.92 + 0.16 * noise(x / 11, y / 9, z / 11) - 0.012 * Math.max(0, y - 14), r = Math.max(0.35, k), f = (v) => Math.min(255, Math.round(255 * r * v)); return f(1) << 16 | f(0.93) << 8 | f(1); };
  for (const [k, g] of F.rock()) { const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(g.pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(g.nor, 3)); put('rekaskala', geo, { key: 'reka' + k, uv: 15, color: tintRock, name: 'Řeka – soutěska' }); }
  // břehy: vlevo skalní lavice od okraje silnice ke stěně, vpravo sráz do koryta
  const inU = (s) => s > 396 && s < 509;
  for (let k = 0; k < Math.ceil((S.gate - S.river) / 50); k++) { const a = S.river + k * 50 - (k ? 0 : 3), b = Math.min(S.gate + 3, S.river + (k + 1) * 50), n = Math.ceil((b - a) / 2.5);
    const left = [[-0.25, -0.5], [0.9, 0.12], [2.6, 0.5], [6, 0.7], [9, 1]], right = [[-0.25, -0.4], [0.8, 0.02], [1.7, -0.75], [2.4, -3.2]];
    for (const [side, prof] of [[-1, left], [1, right]]) put('rekaskala', kit.sheet(prof.length - 1, n, (u, v, i) => { const s = lerp(a, b, v), q = near(s), [o, h] = prof[i], w = side * (q.hw + o + (i > 1 ? 0.5 * noise(s / 3, i, side) : 0)), p = at(s, w, h); if (i) p[1] += (i > 1 ? 0.4 : 0.1) * noise(p[0] / 2.3, i, p[2] / 2.3); if (side < 0 && i > 1) p[1] -= 3.4 * smooth(26, 22, Math.abs(s - LIP)); const l = Math.hypot(p[0], p[2]); if (l < 173) { p[0] *= 173 / l; p[2] *= 173 / l; } return p; }, { flip: side < 0, skip: (i, j) => { const s = a + (j + 0.5) * (b - a) / n; return side < 0 ? s > LIP - 21.5 && s < LIP + 21.5 : s > W0 + 2 && s < W1 - 3; } }), { key: 'reka' + k, uv: 15, color: 0xe8dcea, name: 'Řeka – soutěska' }); }

  // ---------- hladina ----------
  // výška hladiny vůči vozovce: vnější větev −1,2 m, pak kaskáda do kotle, z něj po rovině k přelivu a za ním zase koryto
  const level = (s) => { const y = near(s).y; if (s < 380) return y - 1.2 + 0.8 * smooth(196, 184, s); if (s < 394) return lerp(y - 1.2, pool.y - 0.03, smooth(380, 394, s)); if (s < 512) return pool.y - 0.03; if (s < W0) return lerp(pool.y - 0.03, y + 0.04, smooth(508, W0 - 2, s)); if (s < 578) return y + 0.04; return y - 0.02 - 1.18 * smooth(578, 596, s); };
  const SY = syrupKit(kit, lights, at(LIP, -9, 6));
  decorate(); river(); froth(); finish();
  function open(p) { return Math.max(0, 1 - Math.hypot(p[0] - at(LIP, -9)[0], p[2] - at(LIP, -9)[2]) / 46); }
  function river() {
    // koryto po částech; hranice u = okraj břehu … za pravou stěnu
    for (let k = 0; k < Math.ceil((S.gate - S.river) / 25); k++) {
      const a = Math.max(S.river + k * 25, S.river + 5), b = Math.min(S.river + (k + 1) * 25, 936), n = Math.ceil((b - a) / 2), back = a > 715, nu = low ? 6 : 9; if (n < 2) continue;
      SY.surface('Řeka – hladina', nu, n, (i, j) => { const s = lerp(a, b, j / n), q = near(s), wet = s > W0 && s < W1 + 1, u0 = q.hw + 0.55, u1 = q.hw + Math.min(q.wr + 3.5, 30 - q.hw), t = i / nu, u = lerp(u0, u1, t); const p = at(s, u), sw = s + (s > 372 && s < 402 ? 5 * noise(u / 4.5, 3, 8) : 0); if (inU(s) && Math.hypot(p[0] - pool.x, p[2] - pool.z) < 26.4) p[1] = pool.y - 0.3; else p[1] = level(sw) + (sw !== s ? near(s).y - near(sw).y : 0) + 0.05 * noise(s / 4, u / 3, 1);
        const wall = q.wr + q.hw - u, bank = u - q.hw - 1.3, foam = 0.16 + (inU(s) ? 0 : 0.55) * Math.max(0, 1 - wall / 3.2) + 0.42 * Math.max(0, 1 - bank / 1.8) + 0.42 * bump(s + 2.5 * noise(u / 3.5, 7, 2), 391, 3.4) + 0.5 * bump(s, 188, 8) + 0.3 * bump(s, 716, 9), dir = back ? -1 : 1;
        return { p, uv: [u, dir * s], aux: [foam, 0.35 * bump(s, 387, 6), open(p), 1], dir: [q.tx * dir, 0, q.tz * dir] }; });
    }
    lake(); overflow();
  }
  function bump(x, c, w) { return Math.exp(-(((x - c) / w) ** 2)); }

  // kotel: kruhová hladina s vírem uprostřed; uv.x = poloměr, uv.y = po obvodu (celé násobky vzoru)
  function lake() {
    const nr = low ? 9 : 14, na = low ? 32 : 56;
    SY.surface('Řeka – kotel', na, nr, (i, j) => { const t = j / nr, r = 0.5 + t ** 1.1 * 27, a = i / na * Math.PI * 2, x = pool.x + Math.cos(a) * r, z = pool.z + Math.sin(a) * r;
      const y = pool.y - 3.0 * Math.exp(-((r / 4.2) ** 2)) + 0.10 * Math.sin(3 * a - r * 0.55) * smooth(3, 9, r) * smooth(24, 15, r);
      const L = F.local(x, 6, z), shore = L && inU(L.s) ? 0.75 * bump(L.u - L.hw, 1.9, 1.3) * (0.75 + 0.5 * noise(x / 3, 5, z / 3)) : 0;   // pěna u břehu pod silnicí
      return { p: [x, y, z], uv: [x, z], aux: [0.08 + shore + 0.72 * bump(r, 26, 1.7) + 0.62 * bump(r, 3.6, 1.1), 0.3 * Math.exp(-((r / 4) ** 2)), 0, 1], dir: [-Math.sin(a), 0, Math.cos(a)] }; }, [pool.x, pool.y, pool.z]);
    // pramen sirupu z nálevky do víru
    const hTop = pool.y + 10.5, ns = low ? 10 : 16, rows = low ? 9 : 14;
    SY.surface('Řeka – kotel', ns, rows, (i, j) => { const t = j / rows, a = i / ns * Math.PI * 2, y = lerp(hTop, pool.y - 2.6, t), r = 2.5 - 0.9 * smooth(0, 0.4, t) + 1.7 * smooth(0.86, 1, t) + 0.16 * Math.sin(a * 3 + y * 0.25); return { p: [pool.x + Math.cos(a) * r, y, pool.z + Math.sin(a) * r], uv: [a / (Math.PI * 2) * 7, hTop - y], aux: [0.14 + 0.55 * smooth(0.8, 0.95, t), 1, 0.25, 1], dir: [0, -1, 0] }; });
  }

  // hrana vodopádu v půdorysu: kolik metrů za okrajem vozovky se sirup láme. Na začátku otvoru těsně u silnice, pak se stočí
  // ven: čelo jazyka s prameny míří proti jezdci (k6). Daleko vybíhá jen první jazyk, za neviditelnou zdí; kde se dá spadnout
  // (open0 = 1), jsou jazyky krátké a sirup se láme dolů hned za okrajem vozovky, takže nevypadají sjízdně
  function lipOut(s) { const o = s - LIP, T = (h, a, b, c, d) => h * smooth(a, b, o) * smooth(d, c, o); return 0.45 + T(14, -12.8, -10.2, -5.4, -2.6) + T(2.4, 1.2, 3.4, 6, 8.2) + T(2.1, 12, 14.4, 17.8, 20.5) + 0.3 * noise(s / 1.9, 3, 5) * smooth(-20, -18, o); }
  function open0(s) { return smooth(LIP - 2.6, LIP - 0.4, s); }
  function sag(s) { return lerp(0.014, 0.17, open0(s)); }   // prohnutí a sklon jazyka za okrajem
  function slope0(s) { return lerp(0.05, 0.14, open0(s)); }
  // přeliv přes silnici a vodopád: jeden pás od pravého břehu přes levý okraj a oblý převis až do hloubky
  function overflow() {
    const n = low ? 28 : 46, hole = sh.openings.find((o) => o.id === 'reka'), S0 = LIP - 20.5, S1 = LIP + 21, m = low ? 24 : 36, cs = (j) => lerp(W0 - 3, W1 + 3, j / m), U = low ? 8 : 14, edge = (s) => Math.min(s - (W0 - 3), W1 + 3 - s) / 5, fe = (s) => Math.min(s - S0, S1 - s) / 5;
    // sloupce pádu hustší tam, kde hrana uhýbá: stejné kroky po délce hrany
    const cols = [S0], fine = [[S0, 0]]; { let l = 0, x = lipOut(S0); for (let k = 1; k <= 200; k++) { const s = lerp(S0, S1, k / 200), y = lipOut(s); l += Math.hypot((S1 - S0) / 200, y - x); x = y; fine.push([s, l]); } for (let j = 1, k = 0; j <= n; j++) { const L = l * j / n; while (k < 199 && fine[k + 1][1] < L) k++; const [a, b] = [fine[k], fine[k + 1]]; cols.push(lerp(a[0], b[0], Math.min(1, (L - a[1]) / (b[1] - a[1])))); } }
    const row = (s, u) => { const q = near(s), p = at(s, u), w = Math.abs(u) - q.hw; p[1] += 0.012 + (u < 0 ? 0.55 * hump(s) * smooth(-1.65, -0.15, w) * (0.8 + 0.2 * Math.sin(s * 0.9)) : 0.02 * smooth(0, 1, w)); return p; };
    // hladina na vozovce: proud se stáčí z podélného směru vlevo přes hranu
    SY.surface('Řeka – přeliv', U, m, (i, j) => { const s = cs(j), q = near(s), us = i / U, u = us < 0.6 ? lerp(q.hw + 1.4, -q.hw + 0.4, us / 0.6) : lerp(-q.hw + 0.4, -q.hw - 0.62, (us - 0.6) / 0.4), p = row(s, u), turn = (v) => lerp(0.5, 1, smooth(q.hw * 0.7, -q.hw, v)), t = turn(u); let G = 0, H = 0; for (let k = 0; k < 12; k++) { const d = (u + q.hw) / 12, c = turn(-q.hw + (k + 0.5) * d); G += (1 - c) / c * d; H += Math.hypot(1, (1 - c) / c) * d; } if (i === U) p[1] -= 0.045;   // proudnice: q.x stálé podél toku
      return { p, uv: [s + G, q.hw - H], aux: [0.08 + 0.30 * bump(u, q.hw + 0.8, 1) + (0.5 + 0.5 * noise(s / 2.3, 4, 11)) * bump(u, -q.hw - 0.05, 0.4 + 0.5 * Math.max(0, noise(s / 3.1, 2, 9))), 0.05, 0.35 + 0.65 * t, Math.min(1, edge(s) * 1.4 - 0.32)], dir: [lerp(q.tx, -q.rx, t), 0, lerp(q.tz, -q.rz, t)] }; });
    // řádky: skloněný pás za hranou [podíl], oblý ohyb [úhel], pak volný pád [hloubka]
    const R = 1.5, A = low ? [0, 0.5, 1] : [0, 0.3, 0.65, 1], B = low ? [0.5, 1] : [0.33, 0.66, 1], rows = [...A.map((a) => [a, 0, 0]), ...B.map((b) => [1, b, 0])]; { const cap = low ? 11 : 6.6; for (let y = 0, d = 0.8; y < 160; d = Math.min(cap, d * 1.34)) rows.push([1, 1, y += d]); }
    const track = cols.map((s) => { const q = near(s), p = row(s, -q.hw - 0.32), th0 = thOf(p[0], p[2]), r0 = Math.hypot(p[0], p[2]), O = lipOut(s), f0 = Math.atan(slope0(s) + 2 * sag(s) * O), out = []; let r = r0, L = 0, py = p[1], pr = r0;
      for (const [a, b, d] of rows) { const x = a * O, f = lerp(f0, Math.PI / 2, b), X = x + R * (Math.sin(f) - Math.sin(f0)), y = p[1] - slope0(s) * x - sag(s) * x * x - R * (Math.cos(f0) - Math.cos(f)) - d, free = r0 - X - 1.8 * (1 - Math.exp(-d / 6)), th = hole.th + dth(th0, hole.th) * (1 - 0.3 * smooth(-4, -110, y));
        const wall = d > 1 ? Math.min(sh.wallR(th, y), sh.wallR(th, y - 3), sh.wallR(th, y + 3)) - 1.1 + 4 * smooth(9, 1, d) * smooth(4, 1.5, Math.min(s - S0, S1 - s)) : 1e9; r = d > 1 ? Math.min(free, wall, r + 0.22 * (d - out[out.length - 1].d)) : free; L += Math.hypot(py - y, pr - r); py = y; pr = r; out.push({ p: polar(th, r, y), d, L, a, b }); }
      return out; });
    for (let pass = 0; pass < 2; pass++) for (let j = 1; j < rows.length - 1; j++) for (let k = 1; k < n; k++) { if (rows[j][2] < 6) continue; const g = track[k][j].p, a = track[k - 1][j].p, b = track[k + 1][j].p, l = Math.hypot(g[0], g[2]), m = Math.min(l, (Math.hypot(a[0], a[2]) + Math.hypot(b[0], b[2])) / 2); g[0] *= m / l; g[2] *= m / l; }
    // části pádu po výšce (vlastní nejbližší světla, ořez mimo záběr)
    const cut = rows.findIndex((d) => d[2] > 26); for (const [j0, j1] of [[0, cut], [cut, rows.length - 1]]) SY.surface('Řeka – vodopád', n, j1 - j0, (i, j) => { const o = track[i][j + j0], s = cols[i], d = o.d, q = near(s), e = fe(s) - (0.55 + 0.75 * noise(d / 7, s < LIP ? 3 : 8, 2) + 0.3 * noise(d / 2.6, s < LIP ? 3 : 8, 6)) * smooth(2, 9, d), F0 = o.b ? 0.35 + 0.4 * o.b + 0.25 * smooth(0, 4, d) : lerp(0.10 + 0.4 * o.a ** 2, 0.24 + 0.11 * o.a, open0(s));
      return { p: o.p, uv: [s + o.a * lipOut(s), q.hw + 0.32 + o.L], aux: [0.10 + 0.7 * Math.max(0, 1 - Math.max(0, e) / 0.95) + 0.3 * Math.max(0, 1 - Math.max(0, e) / 3) + 0.5 * bump(o.L, lipOut(s) + 0.2, 0.75) * (1 - 0.6 * open0(s)) + (0.42 + 0.42 * noise(s / 2.3, 4, 11)) * bump(o.L, 0, 0.45) + 0.20 * smooth(8, 110, d), F0, 1, Math.min(1, e * 1.2 + 0.05 + 0.5 * smooth(3, 0, d)) * (1 - 0.75 * smooth(125, 160, d))], dir: o.b ? [-q.rx * (1 - o.b), -o.b - 0.05, -q.rz * (1 - o.b)] : [-q.rx, -0.15, -q.rz] }; });
    F.fallTrack = track; F.fallCols = cols; F.crest = A.length; F.row = row;
  }

  // ---------- výzdoba ----------
  function decorate() {
    const springFoam = [];
    const flat = (g) => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };
    const jag = (g, k, seed) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + k * noise(x * 2.3 + seed, y * 2.3, z * 2.3) + k * 0.7 * noise(x * 5 + seed, y * 5, z * 5 + 3); p.setXYZ(i, x * n, y * n, z * n); } return g; };
    // spodek zapuštěných dílů není vidět: vynechat trojúhelníky pod výškou y
    const trim = (g, y) => { const q = g.index ? g.toNonIndexed() : g, keep = [], p = q.attributes.position; for (let i = 0; i < p.count; i += 3) if (Math.max(p.getY(i), p.getY(i + 1), p.getY(i + 2)) > y) keep.push(i, i + 1, i + 2); const o = new T.BufferGeometry(); for (const k in q.attributes) { const a = q.attributes[k], w = a.itemSize, b = new Float32Array(keep.length * w); keep.forEach((i, n) => { for (let c = 0; c < w; c++) b[n * w + c] = a.array[i * w + c]; }); o.setAttribute(k, new T.BufferAttribute(b, w)); } return o; };
    const inst = (name, geo, mat) => { const add = kit.inst('Řeka – ' + name, geo, mat); return (o) => { let s = 0, d = 1e9; for (let k = 0; k < st.length; k += 4) { const q = st[k], e = (q.x - o.p[0]) ** 2 + (q.z - o.p[2]) ** 2; if (e < d) { d = e; s = q.s; } } add({ ...o, key: Math.floor((s - 460) / (name.startsWith('pěna') ? 45 : 90)) }); }; }, up = new T.Vector3(0, 1, 0), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), M = new T.Matrix4();
    // natočení: osa y podél a, osa z co nejblíž směru b
    const basis = (a, b) => { Y.copy(a).normalize(); X.crossVectors(Y, b); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize(); Z.crossVectors(X, Y); return new T.Quaternion().setFromRotationMatrix(M.makeBasis(X, Y, Z)); };
    // bod na stěně: z osy silnice vodorovně na stranu side ve výšce v
    const wallAt = (s, side, v) => { const q = near(s), o = at(s, side * q.hw, v), d = probe(o[0], o[1], o[2], q.rx * side, 0, q.rz * side, 40); if (d === null) return null; const p = [o[0] + q.rx * side * d, o[1], o[2] + q.rz * side * d]; return { p, d, n: normal(...p) }; };
    const roofAt = (s, u, v = 7.2) => { const o = at(s, u, v), d = probe(...o, 0, 1, 0, 40); return d === null ? null : [o[0], o[1] + d, o[2]]; };
    const lantern = (p, k, o = {}) => { const r = o.r || 18, power = o.power || 1.15; kit.lantern(p, k, { r, power, color: 0xffb040 }); C.set(0xffa030); lights.push({ p, r, c: [C.r * power, C.g * power, C.b * power] }); };
    const inHole = (s) => s > LIP - 26 && s < LIP + 26;

    // balvany: podél stěn a jako skalky v korytě
    const boulders = [0, 1, 2].map((k) => inst('balvan ' + k, trim(flat(jag(new T.IcosahedronGeometry(1, low ? 0 : 1), 0.3, k * 9)), -0.6), 'rekaskala')), rockAt = (p, r, h = r) => pick(boulders)({ p, s: [r * rr(0.85, 1.2), h, r * rr(0.85, 1.2)], yaw: rr(0, 6.28), pitch: rr(-0.25, 0.25), color: pick([0xffffff, 0xe6d8e8, 0xf4e4e0]) });
    for (let s = 181; s < 938; s += rr(5, 9)) {
      const q = near(s), low7 = q.h < 9;
      if (!inU(s) && !low7 && q.wr > 8) { const w = wallAt(s, 1, 0.5); if (w) { const r = rr(1.1, 2.3), p = at(s, q.hw + w.d - r * 0.5); p[1] = level(s) + r * 0.25; if (w.d > 6) rockAt(p, r, r * rr(0.9, 1.7)); } }
      if (!inHole(s) && !low7) { const w = wallAt(s, -1, 1.5); if (w && w.d > 2.6) { const r = Math.min(w.d * 0.42, rr(0.8, 1.9)); rockAt(at(s, -q.hw - w.d + r * 0.35, r * 0.3), r, r * rr(0.9, 1.6)); } }
    }
    for (const [s, u, r] of [[179.5, 2.6, 2.2], [182, 3.6, 2.8], [184, 6.5, 2.4], [936, 1.9, 1.7], [938, 3, 2.1]]) { const p = at(s, near(s).hw + u); p[1] -= 0.6; rockAt(p, r); }

    // krápníky: převrácené rozeklané kužely, nejhustší na horní hraně otvoru
    const spikes = [0, 1].map((k) => inst('krápník ' + k, flat(jag(new T.ConeGeometry(1, 1, low ? 5 : 7, 3, true).rotateX(Math.PI).translate(0, -0.42, 0), 0.3, 40 + k * 7)), 'rekaskala')), spike = (p, r, h) => pick(spikes)({ p: [p[0], p[1] + h * 0.06 + 0.5, p[2]], s: [r, h, r], yaw: rr(0, 6.28), color: 0xe8dcee });
    for (let k = -6; k <= 6; k++) { const s = LIP + k * 2.9 + rr(-0.8, 0.8), p = roofAt(s, -near(s).hw - rr(0.6, 2.2), 6.6); if (p) { const h = Math.min(p[1] - at(s, 0)[1] - 7, rr(2.2, 6.5)); if (h > 1) spike(p, rr(0.7, 1.4), h); } }
    for (let s = 200; s < 920; s += rr(9, 17)) { const q = near(s); if (q.h < 13) continue; const p = roofAt(s, rr(-q.hw, q.hw + q.wr * 0.6)); if (p) { const h = Math.min(p[1] - q.y - 9, rr(2, 6)); if (h > 1.2) spike(p, rr(0.7, 1.5), h); } }

    // krystaly: trsy šestibokých hranolů se špičkou, mají vlastní studené světlo
    // uv.x / uv.y = poloha napříč ploškou (−1 … 1): podle ní shader kreslí hrany a jádro
    const edges = (g) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i += 3) { const a = [0, 1, 2].map((k) => Math.hypot(p.getX(i + k), p.getZ(i + k)) < 1e-3 ? null : Math.atan2(p.getX(i + k), p.getZ(i + k))), m = a.find((v) => v !== null), d = a.map((v) => v === null ? 0 : Math.atan2(Math.sin(v - m), Math.cos(v - m))), c = (Math.min(...d) + Math.max(...d)) / 2; a.forEach((v, k) => v === null ? u.setXY(i + k, 0, 0) : u.setXY(i + k, d[k] > c ? 1 : -1, 1)); } return g; };
    const prism = (r, h, tilt, yaw, x, z) => { const g = new T.CylinderGeometry(r, r * 0.86, h, 6, 1, true).translate(0, h / 2, 0), t = new T.ConeGeometry(r, r * 1.5, 6, 1, true).translate(0, h + r * 0.75, 0); return [g, t].map((q) => edges(flat(q)).rotateX(tilt).rotateY(yaw).translate(x, 0, z)); };
    const cluster = (n, seed) => { const L = [...prism(0.21, 1.35, 0.05, seed, 0, 0)]; for (let k = 0; k < n; k++) { const a = seed + k / n * 6.283, h = 0.32 + 0.6 * ((k * 0.618 + seed) % 1); L.push(...prism(0.1 + 0.08 * h, h, 0.16 + 0.34 * ((k * 0.37 + seed) % 1), a, Math.sin(a) * 0.27, Math.cos(a) * 0.27)); } return kit.mergeGeo(L); };
    const crystals = [cluster(5, 0.3), cluster(4, 1.9), cluster(6, 3.1)].map((g, k) => inst('krystal ' + k, g, 'rekakrystal'));
    const crystal = (p, n, r, light = true) => { const d = new T.Vector3(n.x * 0.9, Math.max(0.15, n.y) + 0.95, n.z * 0.9); pick(crystals)({ p, q: basis(d, new T.Vector3(rr(-1, 1), 0.1, rr(-1, 1))), s: r }); const c = d.normalize().multiplyScalar(r * 0.75 + 0.5); if (light) lamp([p[0] + c.x, p[1] + c.y, p[2] + c.z], { color: 0xffe6cc, r: 9 + r * 2.8, power: 1.15, halo: 0 }); kit.halo([p[0] + c.x * 0.6, p[1] + c.y * 0.6, p[2] + c.z * 0.6], r * 2.1, 0xffe2c4, 0.55); };
    const wallCrystal = (s, side, v, r, light) => { const w = wallAt(s, side, v); if (w && v < 7.5) r = Math.min(r, (w.d - 0.25) / 1.3); if (w && r > 0.6) crystal([w.p[0] - w.n.x * 0.15, w.p[1], w.p[2] - w.n.z * 0.15], w.n, r, light); };
    // trsy na předloze: u přelivu po obou stranách, jinak střídavě
    for (const [s, side, v, r] of [[586, -1, 2, 2.6], [590, -1, 5, 2], [597, -1, 1.2, 2.2], [608, -1, 1.5, 1.7], [548, 1, 0.8, 3], [556, 1, 6.5, 3.6], [562, 1, 0.4, 2.6], [571, 1, 1.2, 1.9], [579, 1, 0.6, 2.4], [592, 1, 0.8, 2], [603, 1, 0.3, 1.6], [540, 1, 7, 2.4], [532, 1, 1, 2.6], [527, -1, 2, 2.2], [880, -1, 1.5, 2.4], [888, 1, 0.8, 2.8], [896, 1, 4.5, 2.4], [899, -1, 1.6, 2.2], [907, 1, 1, 2.6], [914, -1, 1.4, 1.8], [926, 1, 1.4, 2], [922, -1, 1, 1.9], [930, -1, 1.6, 1.5]]) wallCrystal(s, side, v, r, true);
    for (let s = 190, k = 0; s < 930; s += rr(12, 19), k++) { if (s > 520 && s < 612 || s > 872) continue; const q = near(s); if (inU(s)) { wallCrystal(s, -1, rr(1, 5), rr(1.6, 2.8), true); continue; } const side = k % 3 ? 1 : -1, r = q.h < 9 ? rr(0.7, 1.1) : rr(1.4, 2.8); wallCrystal(s, side, side > 0 ? rr(-0.2, 2.5) : rr(0.8, 3.5), r, true); if (k % 2) wallCrystal(s + 3, side, rr(6, 11), rr(1.2, 2.4), false); }
    // skalka v kotli: ostrůvky s krystaly proti silnici
    for (const [a, d] of [[thOf(pool.x, pool.z) - 80, 14.5], [thOf(pool.x, pool.z) + 45, 15], [thOf(pool.x, pool.z) + 165, 13.5]]) { const e = polar(a, d), p = [pool.x + e[0], pool.y, pool.z + e[2]]; for (let k = 0; k < 4; k++) rockAt([p[0] + rr(-2.4, 2.4), pool.y + rr(-0.6, 0.4), p[2] + rr(-2.4, 2.4)], rr(1.6, 3), rr(1.6, 3.6)); crystal([p[0], pool.y + 1.6, p[2]], up, rr(3, 4), true); }

    lamp([pool.x, pool.y + 15, pool.z], { color: 0xb08cff, r: 36, power: 0.55, halo: 0 }); lamp([pool.x + 9, pool.y + 9, pool.z - 6], { color: 0xffa040, r: 30, power: 0.7, halo: 0 });   // výplň nad kotlem
    // salmiakové kosočtverce na stěnách
    const dia = (() => { const o = [[0, 1.35], [0.85, 0], [0, -1.35], [-0.85, 0]], pos = [], tri = (...q) => q.forEach((p) => pos.push(...p)); for (let k = 0; k < 4; k++) { const a = o[k], b = o[(k + 1) % 4], A = [a[0], a[1], 0], B = [b[0], b[1], 0], P = [a[0] * 0.42, a[1] * 0.42, 0.42], Q = [b[0] * 0.42, b[1] * 0.42, 0.42]; tri(A, P, B, B, P, Q); tri(A, B, [0, 0, -0.5]); tri(P, [0, 0, 0.62], Q); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); return flat(g); })();
    const diamond = inst('salmiak', dia, 'rekasalmiak'), salmiak = (s, side, v, k) => { const w = wallAt(s, side, v); if (!w || (v - k * 1.4 < 6.5 && w.d < 1.4)) return; const n = new T.Vector3(w.n.x, 0.25 * w.n.y, w.n.z).normalize(), y = new T.Vector3(rr(-0.12, 0.12), 1, rr(-0.12, 0.12)); y.addScaledVector(n, -y.dot(n)); diamond({ p: [w.p[0] + n.x * 0.35, w.p[1], w.p[2] + n.z * 0.35], q: basis(y, n), s: k * 1.35, color: 0x17111b }); };
    for (const [s, side, v, k] of [[584, -1, 8, 1.1], [588.5, -1, 9.5, 1.3], [593, -1, 6.5, 1], [552, 1, 3.6, 1.5], [558, 1, 11.5, 1.8], [546, 1, 5.5, 1.5], [566, 1, 7.5, 1.4], [575, 1, 4.6, 1.2], [583, 1, 8.6, 1.4], [600, 1, 5, 1.1], [537, 1, 10, 1.7], [606, -1, 5.4, 1.1], [886, -1, 6, 1.4], [892, 1, 6.5, 1.6], [903, -1, 5.5, 1.3], [904, 1, 7, 1.5], [912, 1, 5, 1.1], [919, -1, 5, 1.1]]) salmiak(s, side, v, k);
    for (let s = 196; s < 925; s += rr(8, 15)) { if (near(s).h < 12 || (s > 530 && s < 610)) continue; const side = rnd() < 0.5 || inU(s) ? -1 : 1, v = rr(4, 11); salmiak(s, side, v, rr(0.9, 1.7)); if (rnd() < 0.5) salmiak(s + 2.6, side, v + rr(-1.6, 2), rr(0.7, 1.1)); }

    // červené pendrekové tkanice: svazky smyček a volných konců, visí podél stěny mimo silnici
    const round = (g, pts, n) => { const p = g.attributes.position, m = g.attributes.normal; for (let i = 0; i < p.count; i++) { const c = pts[Math.floor(i / (n + 1))]; X.set(p.getX(i) - c[0], p.getY(i) - c[1], p.getZ(i) - c[2]).normalize(); m.setXYZ(i, X.x, X.y, X.z); } return g; };
    const strand = (pts, r, s, c, tip = false) => put('rekalesk', round(kit.tube(pts, tip ? (_, k) => k > 0.99 ? 0.03 : r : r, { sides: low ? 4 : 5, color: c, uvLen: 2, cap: false }), pts, low ? 4 : 5), { key: tag(s), name: 'Řeka – tkanice' }), reds = [0xe0142c, 0xc20d22, 0xf0202f];
    const bundle = (s, side, out, n, len) => { const q = near(s), u = side * (q.hw + out), A = roofAt(s, u), B = roofAt(s + rr(3, 4.8), u + side * rr(0, 0.8)); if (!A || !B) return; const y0 = q.y + (side < 0 && inHole(s) ? 8 : 1.5);
      for (let k = 0; k < n; k++) { const a = [A[0] + rr(-0.45, 0.45), A[1] + 0.6, A[2] + rr(-0.45, 0.45)], b = k % 3 === 2 ? null : [B[0] + rr(-0.4, 0.4), B[1] + 0.6, B[2] + rr(-0.4, 0.4)], r = rr(0.18, 0.27), N = low ? 7 : 8, pts = [], d = Math.min(len * rr(0.65, 1.1), (a[1] - y0) / (b ? 1 : 1.25));
        for (let i = 0; i <= N; i++) { const t = i / N; if (b) { const g = Math.PI * t, e = 0.5 - 0.5 * Math.cos(g) * (1 - 0.18 * Math.sin(g)); pts.push([lerp(a[0], b[0], e), lerp(a[1], b[1], t) - d * Math.sin(g) ** 0.85, lerp(a[2], b[2], e)]); } else pts.push([a[0] + 0.3 * Math.sin(t * 5 + k), a[1] - d * 1.25 * t, a[2] + 0.3 * Math.cos(t * 4 + k)]); }
        if (!b) { const e = pts[N], h = pts[N - 1]; pts.push([e[0] + (e[0] - h[0]) * 0.15, e[1] - r * 1.1, e[2] + (e[2] - h[2]) * 0.15]); } strand(pts, r, s, pick(reds), !b); } };
    for (const [s, side, out, n, len] of [[540, -1, 1.6, 11, 11], [546, -1, 2.4, 9, 9], [553, -1, 3, 8, 8], [564, -1, 2.6, 8, 8], [575, -1, 1.5, 12, 13], [583, -1, 1.3, 8, 10], [545, 1, 5, 13, 15], [557, 1, 9, 10, 13], [568, 1, 4.5, 12, 14], [596, 1, 4, 9, 10], [606, -1, 1.4, 7, 9], [529, 1, 6, 11, 14], [518, 1, 4, 8, 12], [616, 1, 4, 7, 9], [580, 1, 6, 11, 12], [858, -1, 1.4, 5, 9], [874, 1, 4, 6, 11], [889, 1, 3, 5, 10], [901, -1, 1.4, 5, 8], [908, 1, 4, 5, 9]]) bundle(s, side, out, n, len);
    for (let s = 205; s < 915; s += rr(24, 36)) { const q = near(s); if (q.h < 14 || (s > 505 && s < 625) || s > 850) continue; const side = rnd() < 0.4 || inU(s) ? -1 : 1; bundle(s, side, side < 0 ? 1.3 : rr(2, q.wr * 0.6), low ? 4 : 8, rr(6, q.h * 0.55)); }
    // girlandy napříč soutěskou vysoko nad silnicí
    for (const s of [222, 262, 350, 566, 590, 612, 884]) { const a = wallAt(s, -1, Math.min(13, near(s).h - 5)), b = wallAt(s + 5, 1, Math.min(14, near(s).h - 4)); if (!a || !b) continue; for (const [d, r] of [[3.2, 0.17], [4.4, 0.14]]) { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([lerp(a.p[0], b.p[0], t), Math.max(near(s).y + 7.4, lerp(a.p[1], b.p[1], t) - d * 4 * t * (1 - t)), lerp(a.p[2], b.p[2], t)]); } strand(pts, r, s, pick(reds)); } }

    // lucerny: vlevo na rameni ze stěny nebo na skalce, vpravo na provaze od stropu nad korytem
    for (let s = 187, k = 0; s < 930; s += 27, k++) {
      const q = near(s), side = k % 2 ? 1 : -1; if (side < 0 && inHole(s)) { const w = wallAt(s, 1, 4.5); if (w) hang(s, 1, Math.max(1.6, w.d - 3), 5.4); continue; }
      if (side > 0 && q.h > 9.5) { hang(s, 1, inU(s) ? 2.4 : 2 + rr(0, 1.4), rr(4.8, 6)); continue; }
      const w = wallAt(s, side, 4.2); if (!w) continue;
      if (k % 4 === 2 && w.d > 3.4) { const p = at(s, side * (q.hw + 2.3)); rockAt([p[0], p[1] + 0.4, p[2]], 1.05, 1.5); lantern([p[0], p[1] + 2.75, p[2]], 1.15); continue; }
      const o = Math.min(1.3, w.d - 0.75), p = [w.p[0] - q.rx * side * o, w.p[1], w.p[2] - q.rz * side * o]; if (w.d < 1.4) { const t = roofAt(s, side * (q.hw + 0.9), 3); if (t) { const e = at(s, side * (q.hw + 0.9), 0); lantern([e[0], t[1] - 1.5, e[2]], 0.9); } continue; }
      strand([[w.p[0] + q.rx * side, w.p[1] + 1.2, w.p[2] + q.rz * side], [lerp(w.p[0], p[0], 0.6), p[1] + 1.75, lerp(w.p[2], p[2], 0.6)], [p[0], p[1] + 1.55, p[2]], [p[0], p[1] + 0.95, p[2]]], 0.13, s, PAL.black2); lantern(p, 1.1);
    }
    for (const [s, side, out, v] of [[536, 1, 3.2, 5.6], [552, 1, 5.5, 6.4], [573, 1, 3, 5.2], [588, -1, 1.1, 5.8], [600, -1, 1.1, 5.4], [602, 1, 2.6, 5.6], [612, 1, 1.8, 5.2]]) hang(s, side, out, v);
    hang(932, 1, 0.9, 5.2); hang(934, -1, 0.9, 5.2);
    function hang(s, side, out, v) { const q = near(s), u = side * (q.hw + out), t = roofAt(s, u), p = at(s, u, v); if (!t) return; const pts = []; for (let i = 0; i <= 9; i++) pts.push([p[0] + 0.12 * Math.sin(i * 2.2), lerp(p[1] + 0.95, t[1] + 0.5, i / 9), p[2] + 0.12 * Math.cos(i * 2.2)]); strand(pts, 0.13, s, 0xb8122a); lantern(p, 1.2); }

    // nálevka nad kotlem: zkroucený pendrek ze stropu, z něj padá sirup do víru (dominanta vracečky)
    function funnel() {
      const y0 = pool.y + 9.8, y1 = pool.y + 8 + (probe(pool.x, pool.y + 8, pool.z, 0, 1, 0, 40) ?? 20) + 2, nu = low ? 24 : 36, nv = low ? 7 : 11, cols = [PAL.black, PAL.black, 0xd01228], prof = (v) => 2.9 + 0.7 * smooth(0.12, 0, v) + 5.2 * smooth(0.12, 1, v) ** 1.5;
      const cone = (r0, r1, w) => kit.sheet(nu, nv, (u, v) => { const a = u * Math.PI * 2 + v * 1.9, r = prof(v) * (1 + 0.07 * Math.abs(Math.sin(u * Math.PI * 12))); return [pool.x + Math.cos(a) * r, lerp(y0, y1, v), pool.z + Math.sin(a) * r]; }, { flip: true });
      put('rekalesk', cone(), { key: 'kotel', color: (x, y, z, i) => cols[Math.floor(Math.floor(i / 6) % nu / (nu / 12)) % 3], name: 'Řeka – nálevka' });
      const ring = (y, r, R, c) => { const pts = []; for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI * 2; pts.push([pool.x + Math.cos(a) * r, y, pool.z + Math.sin(a) * r]); } put('rekalesk', kit.tube(pts, R, { sides: low ? 5 : 7, color: c, cap: false }), { key: 'kotel', name: 'Řeka – nálevka' }); };
      ring(y0 + 0.1, 3.5, 0.5, 0xd01228); ring(y0 + 1.5, 3.3, 0.34, PAL.black);
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.3, p = [pool.x + Math.cos(a) * 4.7, y0 - 0.9, pool.z + Math.sin(a) * 4.7], e = [pool.x + Math.cos(a) * 3.4, y0 + 1.4, pool.z + Math.sin(a) * 3.4]; strand([e, [lerp(e[0], p[0], 0.75), e[1] + 0.1, lerp(e[2], p[2], 0.75)], [p[0], p[1] + 1.6, p[2]], [p[0], p[1] + 0.9, p[2]]], 0.14, 440, PAL.black2); lantern(p, 1.15, { r: 20, power: k % 2 ? 1.2 : 0.8 }); }
    }

    // přítoky: sirup padá ze stěny do koryta; na začátku z roury Pendrekárny, na konci pramení ze skály
    function springs() {
      for (const [s, v, w, pipe] of [[189, 5.4, 1.35, 1], [917, 5.2, 1.7, 0], [241, 7.5, 1.1, 0]]) {
        const h = wallAt(s, 1, v); if (!h || h.d < 3) continue; const q = near(s), y1 = level(s) - 0.15, y0 = h.p[1], dx = -q.rx, dz = -q.rz, nx = q.tx, nz = q.tz, R = w * 1.12, E = pipe ? 1.9 : 0;
        const P = (o, y, a) => [h.p[0] + dx * o + nx * a, y, h.p[2] + dz * o + nz * a], n = low ? 6 : 10, m = low ? 8 : 14, H = y0 - y1;
        SY.surface('Řeka – přítok', n, m, (i, j) => { const t = i / n * 2 - 1, f = j / m, a = Math.max(0, f - 0.22) / 0.78, o = (pipe ? E : -0.6) + 1.7 * Math.min(1, f / 0.22) + 1.15 * Math.sqrt(a) + 0.3 * (1 - t * t), y = y0 + (pipe ? -0.35 : 0.1) - H * a ** 1.6 + (pipe ? 0.5 * t * t * (1 - a) : -0.25 * t * t); return { p: P(o, Math.max(y1, y), t * w * (1 + 0.25 * a)), uv: [t * w, f * (H + 2)], aux: [0.1 + 0.5 * smooth(0.86, 1, f) + 0.55 * smooth(0.72, 1, Math.abs(t)), smooth(0.1, 0.4, f), 0.2, 1], dir: [dx * (1 - a), -a - 0.05, dz * (1 - a)] }; });
        if (pipe) { const c = [P(-1.6, y0, 0), P(1.05 + E, y0 - 0.05, 0)], tb = (r, a, b, col) => put('rekalesk', kit.tube([lp(a), lp(b)], r, { sides: low ? 9 : 14, color: col, cap: false }), { key: tag(s), name: 'Řeka – roura' }), lp = (k) => c[0].map((x, i) => lerp(x, c[1][i], k)); tb(R + 0.28, 0, 1, PAL.black2); tb(R, 0.98, 0, PAL.black); tb(R + 0.5, 0.86, 1.02, 0xc8142a); tb(R + 0.5, 0.5, 0.62, 0xc8142a); const e = lp(1.02), e2 = [], n2 = low ? 9 : 14; for (let k = 0; k <= n2; k++) { const a = k / n2 * Math.PI * 2; e2.push([e[0] + nx * Math.cos(a) * (R + 0.24), e[1] + Math.sin(a) * (R + 0.24), e[2] + nz * Math.cos(a) * (R + 0.24)]); } put('rekalesk', kit.tube(e2, 0.28, { sides: 6, color: 0xc8142a, cap: false }), { key: tag(s), name: 'Řeka – roura' }); }
        else { for (const a of [-1, 1]) { rockAt(P(0.5, y0 - 0.5, a * (w + 1)), 1.5, 1.9); rockAt(P(0.7, y0 - 2.9, a * (w + 1.3)), 1.5, 2); } rockAt(P(0.1, y0 + 1.3, 0), 1.7, 1.2); }
        springFoam.push([s, q.hw + h.d - 2.6 - E, y1 + 0.15]);
      }
    }

    // podjezd pod Pendrekárnou: roury kotlů podél stropu, svody do řeky a jantarové průzory v klenbě
    function cellar() {
      const a = 666, b = 744, line = (u, v) => { const o = []; for (let s = a; s <= b; s += 3) o.push(at(s, near(s).hw + u, v)); return o; }, name = 'Řeka – roury';
      for (const [u, v, r, c] of [[3.3, 5.1, 0.62, PAL.black], [2.3, 6.45, 0.36, 0xb8122a]]) { const pts = line(u, v), H = (s) => near(s).hw + u, into = (s, d) => [at(s + d * 2.6, H(s) + 9, v), at(s + d * 2.4, H(s) + 2.4, v), at(s + d * 1.7, H(s) + 0.7, v)]; pts.unshift(...into(a, -1)); pts.push(...into(a + 3 * (pts.length - 4), 1).reverse()); for (let k = 0; k < pts.length - 1; k += 13) { const q = pts.slice(k, k + 14); if (q.length > 1) put('rekalesk', round(kit.tube(q, r, { sides: low ? 6 : 9, color: c, cap: false }), q, low ? 6 : 9), { key: tag(a + k * 3), name }); }
        for (let s = a + 5; s < b; s += 7.5) { const e = near(s).hw + u; put('rekalesk', kit.tube([at(s, e, v), at(s + 0.55, e, v)], r + 0.13, { sides: low ? 7 : 10, color: c === PAL.black ? 0xc8142a : PAL.black }), { key: tag(s), name }); } }
      for (let s = a + 9; s < b - 4; s += 15) { const u = near(s).hw + 3.3, y1 = level(s) - near(s).y; put('rekalesk', kit.tube([at(s, u, 5), at(s, u, 1.5)], 0.42, { sides: low ? 6 : 9, color: PAL.black }), { key: tag(s), name }); put('rekalesk', kit.tube([at(s, u, 1.95), at(s, u, 1.45)], 0.6, { sides: low ? 7 : 10, color: 0xffcf3f }), { key: tag(s), name });
        SY.surface('Řeka – přítok', 8, 5, (i, j) => { const g = i / 8 * Math.PI * 2, t = j / 5, r = 0.36 - 0.08 * t + 0.3 * smooth(0.8, 1, t), p = at(s, u, lerp(1.5, y1 - 0.1, t)); return { p: [p[0] + Math.cos(g) * r, p[1], p[2] + Math.sin(g) * r], uv: [g / 6.283 * 7, t * 3], aux: [0.15 + 0.5 * smooth(0.75, 1, t), 1, 0.2, 1], dir: [0, -1, 0] }; }); springFoam.push([s, u, level(s) + 0.05]); }
      const disc = inst('průzor', new T.CircleGeometry(1.15, low ? 10 : 18).rotateX(Math.PI / 2), 'glow'), rim = inst('průzor – obruč', kit.mergeGeo([new T.TorusGeometry(1.28, 0.24, low ? 5 : 7, low ? 10 : 18).rotateX(Math.PI / 2), new T.CylinderGeometry(3, 1.42, 1.9, low ? 10 : 18, 1, true).translate(0, 0.95, 0), new T.BoxGeometry(2.4, 0.12, 0.14), new T.BoxGeometry(0.14, 0.12, 2.4)]), 'rekalesk');
      for (let s = a + 4; s < b; s += 13) { const p = roofAt(s, 0, 4); if (!p) continue; let y = p[1]; for (const [x, z] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) { const d = probe(p[0] + x, p[1] - 3, p[2] + z, 0, 1, 0, 8); if (d !== null) y = Math.min(y, p[1] - 3 + d); } y = Math.max(y - 0.05, near(s).y + 7); disc({ p: [p[0], y + 0.12, p[2]], color: 0xffb040 }); rim({ p: [p[0], y, p[2]], yaw: Math.atan2(near(s).tx, near(s).tz) + 0.78, color: PAL.black2 }); lamp([p[0], y - 1.2, p[2]], { color: 0xffa83c, r: 14, power: 1.1, halo: 2.6 }); }
    }

    // rámy na koncích: spletený pendrek kolem ústí tunelu
    for (const [end, s] of [[0, st[0].s], [1, st[st.length - 1].s]]) { const t = F.tunnels[end], pts = [], w = t.w + 0.75, h = t.h + 0.75; for (let k = 0; k <= 26; k++) { const a = Math.PI * k / 26, c = Math.cos(a), b = Math.sin(a); pts.push(at(s, c * w, 0.35 * h + 0.65 * h * b)); } pts.unshift(at(s, w, -1)); pts.push(at(s, -w, -1)); for (const g of kit.rope(pts, 0.62, { strands: 3, pitch: 4, colors: [PAL.black, 0xb8122a, PAL.black], sides: low ? 5 : 6, step: 0.8 })) put('rekalesk', g, { key: tag(s), name: 'Řeka – rám' });
      // skalní límec za rámem uzavře spáru, i kdyby byl konec tunelu širší než soutěska
      const e = end ? 0.25 : -0.25; put('rekaskala', kit.sheet(18, 2, (u, v) => { const a = Math.PI * (u * 1.24 - 0.12), g = 1 + v * 0.75, p = at(s + e * (1 + v), Math.cos(a) * (t.w + 0.35) * g, a < 0 || a > Math.PI ? 0.35 * h + Math.sin(a) * 9 * g : 0.35 * h + (0.65 * h - 0.3) * Math.sin(a) * g); return p; }), { key: tag(s), uv: 15, color: 0xe8dcea, name: 'Řeka – soutěska' }); }

    // allsorts: zaoblený plát; v korytě stojí celé bonbony, na silnici jen zapuštěné plošky
    const plate = (w, l, h, r) => { const sh2 = new T.Shape(), a = w / 2 - r, b = l / 2 - r; sh2.absarc(a, b, r, 0, Math.PI / 2); sh2.absarc(-a, b, r, Math.PI / 2, Math.PI); sh2.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); sh2.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); const g = new T.ExtrudeGeometry(sh2, { depth: h - 0.16, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelOffset: -0.08, bevelSegments: 1, curveSegments: low ? 1 : 2 }); return trim(kit.boxProject(g.rotateX(-Math.PI / 2).translate(0, 0.08, 0), 1.6), 0.09); };
    const slab = inst('allsorts', plate(3.2, 2.5, 0.46, 0.4), 'rekabonbon');
    // jedna stezka středem: stejný krok i velikost, barvy se střídají; body plochy leží na hladině přelivu (do 5 cm nad vozovkou)
    const tones = [[0xff4f9c, 0xffc02a], [0xffc02a, 0xfff6ee], [0xfff6ee, 0xffc02a]], list = [];
    for (let k = 0; k < 11; k++) { const s = 529.5 + k * 5.6, u0 = k % 2 ? 0.75 : -0.75, q = near(s), grid = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const p = at(s - 3.6 + 5.8 * j / 3, u0 - 2.6 + 2.6 * i, 0.036); grid.push(p); } list.push({ grid, r: [q.rx, 0, q.rz], f: [q.tx, 0, q.tz], c: tones[k % 3][0], c2: tones[k % 3][1] }); }
    SY.steps('Řeka – šlápoty', list);
    const pile = (p, layers, k, yaw) => { for (const [i, c] of layers.entries()) slab({ p: [p[0], p[1] + i * 0.46 * k, p[2]], s: k, yaw, color: c }); }, stack = (s, u, y, layers, k, yaw) => { const p = at(s, u); p[1] = y; pile(p, layers, k, Math.atan2(near(s).tx, near(s).tz) + yaw); };
    const PK = 0xff5fa6, YE = 0xffc02a, WH = 0xfff6ee, BK = 0x181018;
    for (const [s, o, L, k, yaw] of [[529, 2.1, [YE, BK, PK], 1, 0.12], [534.5, 2.3, [BK, YE, BK, WH], 1, -0.1], [540, 2.1, [WH, BK, YE], 1, 0.05], [545.5, 2.2, [BK, YE, BK, PK], 1, -0.13], [551, 2.1, [YE, BK, WH], 1, 0.1], [556.5, 2.3, [WH, BK, PK], 1, 0.14], [562, 2.1, [BK, WH, BK, YE], 1, -0.08], [567.5, 2.2, [YE, BK, PK], 1, 0.1], [573, 2.1, [YE, BK, WH], 1, -0.12], [578.5, 2.2, [BK, PK, BK, YE], 1, 0.06], [584, 2.1, [WH, BK, PK], 1, -0.1], [588.6, 2.2, [PK, BK, YE], 1, 0.1], [543, 7, [YE, BK, PK], 1.25, 0.35], [559, 6.8, [YE, BK, WH], 1.1, -0.3], [572, 6.4, [WH, BK, YE], 1.0, -0.25], [508, 4, [WH, BK, PK], 1.15, 0.4], [517, 6, [YE, BK, YE], 1.1, 0], [262, 6, [WH, BK, PK], 1.2, 0.3], [268, 9, [YE, BK, YE, BK, WH], 1.2, -0.2], [342, 6.5, [PK, BK, YE], 1.2, 0.5], [352, 9, [WH, BK, PK, BK, YE], 1.1, 0.1], [625, 5, [WH, BK, PK], 1, 0.2], [788, 6, [YE, BK, PK], 1.2, 0.2], [796, 8, [PK, BK, WH, BK, YE], 1.1, -0.3], [868, 5, [PK, BK, WH], 1.1, 0.1], [884, 6, [WH, BK, YE], 1.1, 0.3], [892, 2.6, [YE, BK, PK], 1, -0.2], [900, 5, [PK, BK, YE, BK, WH], 1.1, 0.4], [908, 2.4, [WH, BK, PK], 1, 0.15], [921, 2.6, [YE, BK, WH], 1, -0.2]]) stack(s, near(s).hw + o, level(s) - 0.5, L, k, yaw);

    // bonbony plující kolem víru po celém kotli (i proti výjezdu na jihozápadě)
    for (const [a, r, L, k] of [[150, 19.5, [YE, BK, PK], 1.3], [172, 15.5, [WH, BK, YE], 1.1], [196, 20.5, [PK, BK, WH, BK, YE], 1.25], [214, 14.5, [YE, BK, WH], 1], [236, 19, [BK, PK, BK, YE], 1.3], [262, 15, [PK, BK, YE], 1.1], [20, 17, [WH, BK, PK], 1.2], [58, 20, [YE, BK, PK], 1.25], [95, 16, [PK, BK, WH], 1.1], [312, 20, [WH, BK, YE, BK, PK], 1.2]]) { const e = polar(a, r), p = [pool.x + e[0], pool.y - 0.5, pool.z + e[2]], l = F.local(p[0], 6, p[2]); if (l && l.u - l.hw < 4.2) { const q = at(l.s, l.hw + 4.4); p[0] = q[0]; p[2] = q[2]; } pile(p, L, k, a * 0.7); }
    // dominanta druhé půlky: obří krystalová drúza v zálivu koryta
    { const s = 806, w = wallAt(s, 1, 0.5), p = at(s, near(s).hw + Math.max(6, (w ? w.d : 12) - 3.6)); p[1] = level(s) - 0.4; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283; rockAt([p[0] + Math.cos(a) * 3, p[1] + 0.2, p[2] + Math.sin(a) * 3], rr(1.3, 2.1), rr(1.4, 2.4)); }
      const lean = new T.Vector3(-near(s).rx * 0.16, 1, -near(s).rz * 0.16); crystals[2]({ p: [p[0], p[1] + 0.7, p[2]], q: basis(lean, X.set(1, 0, 0).clone()), s: [7.4, 8, 7.4] }); crystals[0]({ p: [p[0] + near(s).tx * 2.4, p[1] + 0.8, p[2] + near(s).tz * 2.4], q: basis(lean, new T.Vector3(0, 0, 1)), s: 3.4 });
      lamp([p[0] - near(s).rx * 2.6, p[1] + 5, p[2] - near(s).rz * 2.6], { color: 0xffe2c0, r: 34, power: 1.7, halo: 0 }); kit.halo([p[0], p[1] + 3.4, p[2]], 9.5, 0xffd2a4, 0.42);
    }

    funnel(); cellar(); springs();
    F.springFoam = springFoam; F.wallAt = wallAt;
  }
  // ---------- pěna ----------
  // chomáče bublin: souvislý pruh po celé hraně pádu, trhaný pruh podél okraje vozovky, břehy, kotel a paty přítoků
  function froth() {
    const Tr = F.fallTrack, cols = F.fallCols, parts = new Map(), many = low ? 0.5 : 1, add = (p, r, fall = 0) => { let s = 0, d = 1e9; for (let k = 0; k < st.length; k += 4) { const e = (st[k].x - p[0]) ** 2 + (st[k].z - p[2]) ** 2; if (e < d) { d = e; s = st[k].s; } } const key = Math.floor((s - 460) / 70); if (!parts.has(key)) parts.set(key, []); parts.get(key).push({ p, r, fall, c: rnd() }); };
    const mix = (a, b, t) => a.map((v, k) => lerp(v, b[k], t)), size = () => rnd() ** 2.2;
    // hrana: bod mezi sloupci k a k + 1, kousek před ohybem až na začátek pádu
    const crest = (x, o) => { const k = Math.min(Tr.length - 2, Math.floor(x)), j = Math.max(0, Math.min(Tr[0].length - 2, F.crest - 1 + o)), i = Math.floor(j); return mix(mix(Tr[k][i].p, Tr[k][i + 1].p, j - i), mix(Tr[k + 1][i].p, Tr[k + 1][i + 1].p, j - i), x - k); }, N = Tr.length - 1, near1 = (o) => cols.findIndex((s) => s >= LIP + o);
    // chuchvalec: velké chomáče uprostřed, drobné po okraji; f(podél, napříč) → bod, L a w = poloosy
    const clump = (f, L, w, n, R) => { for (let k = 0; k < n * many; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()), e = 1 - d * d, r = 0.07 + R * (0.25 + 0.75 * rnd()) * (0.18 + e), p = f(Math.cos(a) * d * L, Math.sin(a) * d * w); if (p) { p[1] += r * (0.2 + 0.5 * e * rnd()); add(p, Math.min(0.5, r)); } } };
    for (let x = 0.3; x < N - 0.3;) { const O = lipOut(cols[Math.floor(x)]), b = rnd() ** 1.4 * smooth(0, 3, O), x0 = x; clump((a, o) => crest(Math.max(0, Math.min(N - 0.01, x0 + a)), o - 0.2), 0.3 + 0.9 * b, 0.3 + 0.9 * b, 5 + 26 * b, 0.16 + 0.4 * b); x += (0.5 + 1.2 * b) * rr(0.8, 2.1); }
    // pěna stržená pádem: padá v pramenech, nejhustší po stranách jazyka
    for (let k = 0; k < 300 * many; k++) { const x = k % 3 ? rnd() * N : [0.5, N - 0.5, near1(-12.6), near1(-2.8), near1(1.4), near1(8)][k % 6] + rr(-0.9, 0.9), p = crest(Math.max(0, Math.min(N - 0.01, x)), low ? 2.5 : 3.6), l = Math.hypot(p[0], p[2]), o = rr(0.1, 0.9); add([p[0] * (l - o) / l, p[1], p[2] * (l - o) / l], rr(0.12, 0.34), rr(9, 26)); }
    // okraj vozovky: chuchvalce s mezerami, místy zakousnuté do silnice; v zálivu před jazykem nízké, ať je vidět čelo pádu
    for (let s = W0 - 1; s < W1 + 1.5;) { const b = rnd() ** 1.3 * (s > LIP - 21 && s < LIP - 9 ? 0.2 : 1), s0 = s, out = s < LIP - 20 || s > LIP + 20, o = out ? -0.7 : 0.1 + 0.55 * b * rnd(); clump((a, v) => { const x = s0 + a, h = near(x).hw, u = Math.min(1.7, o + v - 0.35 * a * Math.sin(s0)) - h, p = F.row(x, Math.max(u, -h - 0.3)); if (u < -h - 0.3) { const q = at(x, u); p[0] = q[0]; p[2] = q[2]; p[1] -= out ? 0 : 0.12; } return p; }, 0.5 + 1.9 * b, 0.22 + 0.65 * b, 8 + 46 * b, 0.13 + 0.3 * b); s += (0.7 + 2 * b) * rr(0.8, 1.3) + (rnd() < 0.3 ? rr(0.5, 2) : 0); }
    // drobná krajka mezi chuchvalci: okraj vozovky zůstává čitelný po celé délce přelivu
    for (let s = LIP - 20.5; s < LIP + 21; s += (low ? 0.45 : 0.22) * rr(0.4, 1.8)) { const r = 0.05 + 0.12 * size(), p = F.row(s, -near(s).hw + rr(-0.3, 0.16)); p[1] += r * 0.3; add(p, r); }
    // cákance na hladině u okraje: osamělé ostrůvky unášené k hraně
    for (let k = 0; k < 16; k++) { const s0 = rr(W0 + 3, W1 - 3), o = rr(1.1, 2.6), b = rnd(); clump((a, v) => { const x = s0 + a; return at(x, -near(x).hw + o + v + 0.5 * a * Math.sin(k), 0.03); }, 0.3 + 0.7 * b, 0.15 + 0.25 * b, 5 + 8 * b, 0.08 + 0.1 * b); }
    for (let k = 0; k < 40 * many; k++) { const s = rr(W0 + 2, W1 - 2), u = rr(-near(s).hw + 1.8, near(s).hw), r = rr(0.05, 0.11), p = at(s, u, r * 0.75); add(p, r); }   // drobné bublinky na hladině
    for (let k = 0; k < 150 * many; k++) { const e = k % 2, s = e ? W1 + rr(-0.6, 1.6) : W0 - rr(-0.6, 1.6), h = near(s).hw, r = rr(0.05, 0.13), p = at(s, rr(-h, h), r * 0.5); add(p, r); }   // lem na začátku a konci přelivu
    // pravý břeh: pruh u paty stěny a u okraje silnice
    for (let s = 507; s < 630; s += low ? 0.62 : 0.3) { const w = F.wallAt(s, 1, 0.4), d = w ? w.d : near(s).wr, t = 0.5 + 0.5 * noise(s / 4, 3, 4), r = 0.14 + 0.42 * size() * (0.5 + t); if (d > 2.4) { const p = at(s, near(s).hw + d - 0.2 - rnd() * (0.5 + 1.5 * t)); p[1] = level(s) + r * 0.4; add(p, r); } if (rnd() < 0.55 * t + 0.1 && s > W0 && s < W1) { const p = at(s, near(s).hw + rr(0.9, 1.9)); p[1] = level(s) + 0.1; add(p, rr(0.12, 0.34)); } }
    for (let s = 186; s < 934; s += low ? 1.7 : 0.85) { if (s > 505 && s < 632 || inU(s) || s > 660 && s < 748) continue; const w = noise(s / 9, 6, 2) > -0.15 && F.wallAt(s, 1, -0.6); if (w && w.d > 3) { const p = at(s, near(s).hw + w.d - 0.2 - rnd() * 1.3), r = rr(0.16, 0.5); p[1] = level(s) + r * 0.4; add(p, r); } }
    // kotel: břeh pod silnicí, zadní stěna a okraj víru
    for (let k = 0; k < 380 * many; k++) { const a = k * 2.39996, e = k % 9 === 0, r0 = e ? rr(3.6, 5) : rr(24.5, 27.5), x = pool.x + Math.cos(a) * r0, z = pool.z + Math.sin(a) * r0, L = F.local(x, 6, z); let q = [x, pool.y, z]; if (!e && L && L.u - L.hw < 1.6) { if (!inU(L.s)) continue; q = at(L.s, L.hw + rr(1.7, 2.8)); } const r = rr(0.14, 0.5); q[1] = pool.y + (e ? -3 * Math.exp(-((r0 / 4.2) ** 2)) : 0) + r * 0.35; add(q, r); }
    for (const [s, u, y] of F.springFoam) { const big = u - near(s).hw > 3.6; for (let k = 0; k < (big ? 26 : 8) * many; k++) { const r = rr(0.15, big ? 0.6 : 0.35), p = at(s + rr(-1, 1) * (big ? 1.8 : 0.7), u + rr(-1, 1) * (big ? 1.4 : 0.6)); p[1] = y + r * 0.3; add(p, r); } }
    for (const [, l] of parts) SY.froth('Řeka – pěna', l);
  }

  // ---------- opar, tříšť a viditelnost ----------
  function finish() {
    const Tr = F.fallTrack, n = Tr.length - 1, puffs = [], drops = [], put2 = (p, r, k, rise, sp, c) => puffs.push({ p, r, k, rise, sp, c });
    for (let k = 0; k < (low ? 10 : 22); k++) { const c = Tr[Math.floor(rr(0, n))], o = c[F.crest + 1].p, l = Math.hypot(o[0], o[2]), e = rr(0.3, 3); put2([o[0] * (l - e) / l, o[1] + rr(-1.5, 1), o[2] * (l - e) / l], rr(1.6, 3.4), 0.18, 3.6, rr(0.05, 0.1), k % 3 ? 0xffa6d2 : 0xe6cdea); }   // růžová mlha nad hranou
    for (let k = 0; k < (low ? 9 : 20); k++) { const c = Tr[Math.floor(k % 2 ? rr(0, n) : F.fallCols.findIndex((s) => s > LIP - 13) + rr(-1, low ? 3 : 6))], o = c[F.crest].p; put2([o[0] * 0.994, o[1] + rr(-0.6, 0.6), o[2] * 0.994], rr(1.1, 2.6), 0.34, 3.2, rr(0.08, 0.16), k % 3 ? 0xf2cfe4 : 0xd8d2f2); }   // pára stoupající nad hranou
    for (let k = 0; k < (low ? 6 : 12); k++) { const s = rr(W0, W1 + 14), q = near(s); put2(at(s, q.hw + rr(4, q.wr), rr(0.3, 1.4)), rr(2, 3.6), 0.22, 2, rr(0.04, 0.08), 0xb9a2c8); }
    for (let k = 0; k < (low ? 10 : 24); k++) { const c = Tr[Math.floor(rr(0, n))], o = c[Math.floor(rr(0.3, 1) * (c.length - 1))].p; put2([o[0] * 0.965, o[1], o[2] * 0.965], rr(4, 9) * (o[1] < -110 ? 1.7 : 1), o[1] < -110 ? 0.5 : 0.24, 5, rr(0.04, 0.08), o[1] < -110 ? 0xa8c4ea : 0xc4b4dc); }
    for (let k = 0; k < (low ? 8 : 18); k++) { const c = Tr[k % 2 ? 0 : n], o = c[Math.floor(rr(0.1, 0.5) * (c.length - 1))].p; put2([o[0] * 0.985, o[1], o[2] * 0.985], rr(2, 4), 0.28, 3, rr(0.06, 0.12), 0xff9ecb); }   // růžová tříšť po krajích pádu
    for (let k = 0; k < (low ? 110 : 300); k++) { const e = k % 3 ? (rnd() < 0.5 ? 0 : n) : Math.floor(rr(0, n)), c = Tr[Math.max(0, Math.min(n, e + (e ? -1 : 1) * Math.floor(rr(0, 3))))], j = k % 2 ? F.crest : F.crest + Math.floor(rr(0, 7)), o = c[j].p, l = Math.hypot(o[0], o[2]); drops.push({ p: [o[0] * (l - rr(0.1, 1.6)) / l, o[1] + 0.3, o[2] * (l - rr(0.1, 1.6)) / l], r: 0.035 + 0.14 * rnd() ** 2.4, k: 0.95, rise: rr(0.7, 2.4), sp: rr(0.35, 0.7), c: pick([0xff86bd, 0xffa8d0, 0xf06aa8]), drop: true }); }
    SY.mist('Řeka – opar', puffs);
    // fialovomodrý opar v otvoru: velké chomáče daleko za pádem, kreslí se jen při pohledu zevnitř
    const haze = [], hole = sh.openings.find((o) => o.id === 'reka'); for (let k = 0; k < (low ? 9 : 16); k++) haze.push({ p: polar(hole.th + rr(-32, 32), rr(96, 150), hole.y + rr(-34, 16)), r: rr(17, 30), k: 0.8, rise: 5, sp: rr(0.012, 0.025), c: pick([0xa3a8f4, 0xc0b6fa, 0x93aefa]) }); SY.mist('Řeka – dálka', haze); SY.mist('Řeka – tříšť', drops);

    // viditelnost: uvnitř soutěsky jen části v dohledu podél řeky, z propasti jen okolí otvoru
    let list = null; const c = new T.Vector3(), at0 = new T.Vector3(...at(LIP, 0, 4)), holes = sh.openings.filter((o) => o.id !== 'reka' && o.id !== 'most').map((o) => new T.Vector3(...polar(o.th, W.RW, o.y)));
    kit.culls.push((eye) => {
      if (!list) { list = kit.root.children.filter((m) => m.name.startsWith('Řeka')).map((m) => { if (!m.boundingSphere && !m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const b = m.isInstancedMesh ? m.boundingSphere : m.geometry.boundingSphere; c.copy(b.center); let s = 0, d = 1e9; for (const q of st) { const e = (q.x - c.x) ** 2 + (q.z - c.z) ** 2; if (e < d) { d = e; s = q.s; } } return { m, s, r: Math.min(60, b.radius), far: /pěna/.test(m.name) ? 65 : /allsorts|šlápota/.test(m.name) ? 80 : /tříšť/.test(m.name) ? 70 : 0, rock: /soutěska|hladina|kotel|přeliv|nálevka/.test(m.name), fall: /vodopád|opar|tříšť|přeliv/.test(m.name), haze: /dálka/.test(m.name) }; }); }
      let s = 0, d = 1e9; for (let k = 0; k < st.length; k += 3) { const q = st[k], e = (q.x - eye.x) ** 2 + (q.z - eye.z) ** 2 + 4 * (q.y + 6 - eye.y) ** 2; if (e < d) { d = e; s = q.s; } }
      const deep = Math.hypot(eye.x, eye.z) > W.RW, hall = deep && (d >= 1500 || s > 640 && s < 770 && eye.y > near(s).y + 8.6) && Math.hypot(eye.x - st[0].x, eye.y - st[0].y, eye.z - st[0].z) < 95, last = st[st.length - 1], tail = deep && !hall && d >= 1500 && Math.hypot(eye.x - last.x, eye.y - last.y, eye.z - last.z) < 110, inside = d < 1500 || hall || tail, out = !inside && (!deep || holes.some((h) => h.distanceTo(eye) < 48));   // hall = ze síně je ústím vidět začátek soutěsky (podjezd pod ní se nekreslí)
      if (hall) s = st[0].s; else if (tail) s = last.s;
      for (const o of list) o.m.visible = o.haze ? inside && !hall && !tail && Math.abs(LIP - s) < 70 : out ? o.fall || Math.abs(o.s - LIP) - o.r < (o.rock ? 180 : 24) && !(o.far && eye.distanceTo(at0) > 160) : !inside ? false : Math.abs(o.s - s) - o.r < ((hall || tail) && !o.rock ? 60 : o.far || (hall || tail ? 120 : o.rock ? 195 : 110));
    });
  }
}
