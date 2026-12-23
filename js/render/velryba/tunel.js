// Tunel pod vodou: skleněná trouba s mosaznými obručemi kolem silnice, portály na obou koncích a sloupy ve dně.
import { BRASS_GLSL } from './povrchy.js';
export const TUBE = 10.2, LIFT = 3.4;   // poloměr trouby a výška její osy nad silnicí
export function buildTunnel(kit) {
  const { T, low, make, patch, mats, put, bay } = kit, t = bay.full[1], main = t.main, short = t.branches.find((b) => b.name === 'skleny') || t.ribs.find((r) => r.name === 'skleny'), A = {};
  const G = kit.layer('Cesta 1'), center = (r, s) => { r.at(s, 0, A); return [A.x, A.y + LIFT, A.z, A.tx, A.tz]; };
  let a = bay.from; while (main.at(a, 0, A).y > 2.5 || a < bay.B0) a += 1; let b = a + 60; while (main.at(b, 0, A).y < 1.5) b += 1;
  const list = [{ r: main, a, b, R: TUBE }, { r: short, a: 0.5, b: short.len - 0.5, R: 7.6 }];
  for (const L of list) { L.pts = []; const n = Math.ceil((L.b - L.a) / (low ? 5 : 2.6)); for (let i = 0; i <= n; i++) { const s = L.a + (L.b - L.a) * i / n; L.pts.push([...center(L.r, s), s]); } }
  const away = (L, p) => { const O = list[1 - list.indexOf(L)]; let d = 1e9; for (const q of O.pts) d = Math.min(d, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])); return Math.max(-9, Math.min(9, d - O.R + 0.25)); };
  // sklo: uv.x = metry délky, uv.y = vzdálenost od druhé trouby (uvnitř ní se sklo nekreslí)
  mats.sklo = patch(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide }), 'sklo', { raw: true, vertPars: 'varying vec3 vGN;\n', pars: 'varying vec3 vGN;\n', vert: 'vGN=normal;', color: `if(vTex.y<0.) discard;
      vec3 gn=normalize(vGN), gv=normalize(cameraPosition-vPos); float gf=pow(1.-abs(dot(gn,gv)),2.5);
      vec3 gr=reflect(-gv,dot(gn,gv)<0.?-gn:gn); float streak=smoothstep(.72,.98,sin(gr.x*7.+gr.y*9.+vTex.x*.08))*.17, deep=vPos.y<0.?caustic(vPos.xz*.9+vPos.y*.5):0.;
      diffuseColor=vec4(mix(vec3(.50,.95,.98),vec3(.92,1.,1.),gf),clamp(.055+gf*.42+streak*1.3+deep*.16,0.,.72)); if(distance(vPos,cameraPosition)<2.) diffuseColor.a*=.3;` });
  const BRASS = 0xffa93a, rivet = kit.inst('Světla obručí', new T.SphereGeometry(1, 8, 6), 'tecky', { shadow: false }), M = low ? 12 : 22, hoop = 18;
  for (const L of list) {
    const pos = [], uv = [], idx = [], P = L.pts, spot = (p, k, R = L.R) => { const f = k / M * Math.PI * 2, c = Math.cos(f) * R; return [p[0] - p[4] * c, p[1] + Math.sin(f) * R, p[2] + p[3] * c]; };
    P.forEach((p, i) => { for (let k = 0; k <= M; k++) { const q = spot(p, k); pos.push(...q); uv.push(p[5], away(L, q)); if (i && k) { const c = (i - 1) * (M + 1) + k - 1, d = c + M + 1; idx.push(c, d, c + 1, c + 1, d, d + 1); } } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = kit.mesh(g, mats.sklo, 'Sklo tunelu'); m.renderOrder = 6; m.receiveShadow = false;
    // obruče a podélné lišty; přeruší se uvnitř druhé trouby
    let h = 0; const cut = (Q, r, color, mat = 'gloss') => { let run = []; const flush = () => { if (run.length > 1) put(mat, kit.tube(run, r, { sides: low ? 4 : 6 }), { color, shadow: false }); run = []; }; for (const q of Q) if (away(L, q) > 0) run.push(q); else flush(); flush(); };
    for (let s = L.a + 1.5; s < L.b; s += hoop) { const p = center(L.r, s); cut(Array.from({ length: 2 * M + 1 }, (_, k) => spot(p, k / 2, L.R + 0.05)), 0.86, BRASS, 'obruc'); h++;
      if (!low) for (let k = 0; k < 2 * M; k += 2) { const q = spot(p, k / 2, L.R - 0.5); if (away(L, q) > 0.6) rivet({ p: q, s: 0.27, color: [0xffd27a, 0xff9ac0, 0x8ff0e0][h % 3] }); } }
    // neonová linka po obou stranách: světelné pulzy běží ve směru jízdy
    for (const k of [-M * 0.02, M * 0.52]) cut(P.map((p) => spot(p, k, L.R - 0.15)), 0.15, 0xffffff, 'neon');
    // světla ve stropě: bonbon na každé obruči
    for (let s = L.a + 1.5, n = 0; s < L.b - 3; s += hoop, n++) { const p = center(L.r, s), q = spot(p, M / 4, L.R - 1.2); if (away(L, q) > 0.6) (bay.lamps ||= []).push({ p: q, s: 9, c: [0xffb84a, 0xff6fa8, 0x5fe8d0][n % 3] }), put('lampa', new T.SphereGeometry(0.85, 10, 8).translate(...q), { color: [0xffd76a, 0xff8fb0, 0x8ff0d0][n % 3], shadow: false }); }
    // nohy do dna
    for (let s = L.a + 20; s < L.b - 14; s += 27) { const p = center(L.r, s); for (const o of [-1, 1]) { const x = p[0] - p[4] * o * L.R * 0.72, z = p[2] + p[3] * o * L.R * 0.72; if (away(L, [x, p[1] - 8, z]) < 2) continue; bay.legs.push([x, p[1] - L.R * 0.7, z]); } }
  }
  // světelné tečky na obručích: vlna světla běží tunelem dopředu
  mats.tecky = patch(make({ vertexColors: true, roughness: 0.2 }), 'tecky', { vertPars: 'varying float vWave;\n', pars: 'varying float vWave;', vert: 'vWave=.5+.5*sin(dot(instanceMatrix[3].xz,vec2(.115,-.10))+instanceMatrix[3].y*.25-uTime*3.2);', glow: 'outgoingLight=diffuseColor.rgb*(.55+2.2*vWave*vWave*vWave);' });
  mats.obruc = patch(make({ vertexColors: true, roughness: 0.24, metalness: 0.55, envMapIntensity: 1.1 }), 'obruc', { pars: BRASS_GLSL, color: 'diffuseColor.rgb*=.86+.2*band(vTex.x*.55,.93);', glow: 'float br=1.-abs(dot(normal,normalize(vViewPosition))); vec3 wN=normalize((vec4(normalize(normal),0.)*viewMatrix).xyz), wV=normalize(cameraPosition-vPos); outgoingLight=outgoingLight*.10+brassEnv(wN,wV,uSun,uDusk)*(.82+.3*band(vTex.x*.55,.93)); outgoingLight+=vec3(1.,.55,.16)*(uDusk*.42*pow(.5+.5*sin(dot(vPos.xz,vec2(.115,-.10))+vPos.y*.25-uTime*3.2),4.))+vec3(1.,.8,.5)*.12*caustic(vPos.xz+vPos.y*.6)*step(vPos.y,0.);' });
  mats.neon = patch(make({ vertexColors: true, roughness: 0.3 }), 'neon', { glow: 'float np1=pow(.5+.5*sin(vTex.x*.16-uTime*6.),5.); vec3 nc=mix(vec3(.05,.85,.95),vec3(1.,.25,.62),.5+.5*sin(vTex.x*.021)); outgoingLight=mix(diffuseColor.rgb*.5+nc*.3,nc*(1.1+3.*np1)+vec3(1.)*np1,max(.35,uDusk));' });
  mats.lampa = patch(make({ vertexColors: true, roughness: 0.2 }), 'lampa', { glow: 'outgoingLight+=diffuseColor.rgb*1.1;' });
  // portály: oblouk z cukrové hůlky a šlehačkový límec tam, kde trouba začíná a končí
  for (const [s, o] of [[a, 1], [b, -1]]) { const p = center(main, s), arc = (R, y = 0) => Array.from({ length: 25 }, (_, k) => { const f = -0.42 + (Math.PI + 0.84) * k / 24, c = Math.cos(f) * R; return [p[0] - p[4] * c, p[1] + y + Math.sin(f) * R, p[2] + p[3] * c]; });
    put('cane', kit.tube(arc(TUBE + 1.1), 1.5, { sides: 10, cap: true }), { color: 0xe8447a }); put('gloss', kit.tube(arc(TUBE - 0.2), 0.7, { sides: 8 }), { color: 0xfff4e6 });
    arc(TUBE + 2.6).forEach((q, k) => { if (k % 2 === 0) put('gloss', new T.SphereGeometry(1.05, 10, 8).translate(...q), { color: [0xffc94d, 0x7fe0b0, 0xff8fb0, 0xfff4e6][k / 2 % 4] }); }); }
  kit.layer(); bay.tube = { a, b }; return G;
}
