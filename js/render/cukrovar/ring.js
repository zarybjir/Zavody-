// Obří cukrový kroužek na dvou válcích. Podle kola vedoucího auta se dodělává: bílý → pruhovaný → posypaný a rozsvícený.
import { mulberry32 } from '../../core/util.js';
import { PAL, TRIO } from './kit.js';
import { POOL } from './hall.js';

const TURN = 0.045;   // otáčení kroužku (rad/s)
export function buildRing(kit) {
  const { T, track, low } = kit, { YC, RO, RI } = track.def.cukrovar, R = (RO + RI) / 2, r = (RO - RI) / 2, stage = { value: 1 };
  const mat = kit.patch(kit.make({ color: 0xffffff, shininess: 120, specular: 0x8c8c8c }), 'krouzek', { uniforms: { uStage: stage },
    pars: 'uniform float uStage;\n',
    color: `float t=vTex.x*30.+vTex.y*3., k=mod(floor(t),3.), on=min(uStage,1.);
      vec3 hue=k<.5?vec3(.78,.022,.05):k<1.5?vec3(1.,.52,.012):vec3(.036,.45,.115);
      float reveal=smoothstep(0.,.08,on-fract(vTex.x*3.+vTex.y*.5)*.92);
      vec3 base=mix(vec3(1.,.97,.92),hue,band(t+.5,.5)*reveal);
      vec2 g=vec2(vTex.x*900.,vTex.y*300.), c=floor(g); float s=h2(c); vec2 o=fract(g)-.5;
      base=mix(base,vec3(1.),step(.72,s)*smoothstep(.42,.2,length(o))*.38);
      diffuseColor.rgb=base*(.97+.05*sin(vTex.x*188.+vTex.y*12.));`,
    glow: 'outgoingLight+=diffuseColor.rgb*(.2+max(uStage-1.,0.)*.14);' });
  const g = new T.TorusGeometry(R, r, low ? 18 : 34, low ? 90 : 180), spin = kit.mesh(g, mat, 'Kroužek', true); spin.rotation.order = 'YXZ'; spin.position.set(0, YC, 0); spin.rotation.y = Math.PI / 2;
  // posyp: krátké tyčinky na povrchu, vyrostou až ve třetím kole
  const rnd = mulberry32(5), n = low ? 160 : 420, bits = new T.InstancedMesh(new T.CapsuleGeometry(0.46, 1.8, 1, low ? 4 : 6), kit.mats.gloss, n), o = new T.Object3D(), C = new T.Color(), N = new T.Vector3(), Z = new T.Vector3(0, 0, 1), Q = new T.Quaternion(), BC = [...TRIO, 0xffffff, 0xff8fb8, 0x8fd6f2]; bits.name = 'Posyp';
  const BG = bits.geometry; BG.setAttribute('color', new T.BufferAttribute(new Float32Array(BG.attributes.position.count * 3).fill(1), 3));
  const place = (k) => { for (let i = 0; i < n; i++) { const [a, b, y, c] = P[i]; N.set(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)); o.position.set(Math.cos(a) * R, Math.sin(a) * R, 0).addScaledVector(N, r + 0.1); o.quaternion.setFromUnitVectors(Z, N).multiply(Q.setFromAxisAngle(Z, y)); o.scale.setScalar(Math.max(0.001, k)); o.updateMatrix(); bits.setMatrixAt(i, o.matrix); if (c !== undefined) bits.setColorAt(i, C.set(c)); } bits.instanceMatrix.needsUpdate = true; };
  const P = Array.from({ length: n }, () => [rnd() * 6.283, rnd() * 6.283, rnd() * 3.14, BC[Math.floor(rnd() * 6)]]); place(1); bits.computeBoundingSphere(); spin.add(bits);

  // ---------- válce a stojany ----------
  const rr = 10, a = 34 * Math.PI / 180, L = 46, roll = [];
  const face = kit.patch(kit.make({ color: 0xffffff, shininess: 90, specular: 0x777777 }), 'valec', { color: 'diffuseColor.rgb=mix(vec3(.46,.80,.67),vec3(1.,.95,.86),band(vTex.x*9.,.16));' });
  for (const sd of [-1, 1]) { const y = YC - Math.cos(a) * (RO + rr), z = sd * Math.sin(a) * (RO + rr), m = new T.Mesh(new T.CylinderGeometry(rr, rr, L, low ? 28 : 56, 1, true).rotateZ(Math.PI / 2), face); m.position.set(0, y, z); m.name = 'Válec'; const ends = []; m.castShadow = m.receiveShadow = !low; roll.push(m); kit.root.add(m);
    for (const e of [-1, 1]) { const add = (g, c) => { const C = new T.Color(c), n = g.attributes.position.count, A = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.toArray(A, i * 3); g.setAttribute('color', new T.BufferAttribute(A, 3)); ends.push(g.toNonIndexed()); };
      add(new T.CylinderGeometry(rr * 0.99, rr * 0.99, 0.5, low ? 28 : 56).rotateZ(Math.PI / 2).translate(e * L / 2, 0, 0), PAL.cream);
      for (let k = 0; k < 6; k++) { const q = k / 6 * 6.283; add(new T.SphereGeometry(1.3, low ? 8 : 14, low ? 5 : 9).translate(e * (L / 2 + 0.3), Math.cos(q) * 6.6, Math.sin(q) * 6.6), k % 2 ? PAL.cream : PAL.yellow); }
      const x = e * (L / 2 + 4.5); kit.put('matte', new T.BoxGeometry(5, y - POOL, 8).translate(x, (y + POOL) / 2, z), { color: PAL.cream, name: 'Stojany' }); kit.put('gloss', new T.CylinderGeometry(4, 4, 5.4, low ? 14 : 26).rotateZ(Math.PI / 2).translate(x, y, z), { color: PAL.mint, name: 'Stojany' }); kit.put('gloss', new T.BoxGeometry(8, 3, 12).translate(x, POOL + 1.5, z), { color: PAL.mint, name: 'Stojany' });
      kit.put('gloss', new T.SphereGeometry(2, low ? 10 : 18, low ? 7 : 12).translate(x + e * 2.7, y, z), { color: PAL.red, name: 'Stojany' }); }
    kit.put('gloss', new T.CylinderGeometry(1.8, 1.8, L + 12, low ? 10 : 18).rotateZ(Math.PI / 2).translate(0, y, z), { color: PAL.white, name: 'Stojany' });
    const g = new T.BufferGeometry(); for (const [k, w] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const A = new Float32Array(ends.reduce((n, q) => n + q.attributes.position.count * w, 0)); let o = 0; for (const q of ends) { A.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new T.BufferAttribute(A, w)); }
    const d = new T.Mesh(g, kit.mats.gloss); d.name = 'Čela válců'; m.add(d); }

  let shown = -1; kit.ticks.push((t, world) => { spin.rotation.x = -t * TURN; for (const m of roll) m.rotation.x = t * TURN * RO / rr;
    // kolo vedoucího auta; mimo závod (náhledy, volná jízda) je kroužek hotový
    let want = 2; const race = world?.race; if (race && world.karts.length) { const lap = Math.max(0, Math.floor(Math.max(...world.karts.map((k) => k.dist)) / track.main.len)); want = race.laps > 1 ? Math.min(2, lap * 2 / (race.laps - 1)) : 1; }
    stage.now = stage.now === undefined || !race || t < 1 ? want : stage.now + Math.max(-0.02, Math.min(0.006, want - stage.now)); stage.value = stage.now;
    const k = Math.max(0, Math.min(1, stage.now - 1)); if (Math.abs(k - shown) > 0.02 || (k !== shown && (k === 0 || k === 1))) { shown = k; bits.visible = k > 0; if (k > 0) place(k); } });
}
