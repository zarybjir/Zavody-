// Obří cukrový kroužek na dvou válcích. Podle kola vedoucího auta se dodělává: bílý → pruhovaný → posypaný a rozsvícený.
import { mulberry32 } from '../../core/util.js';
import { PAL, TRIO } from './kit.js';
import { POOL } from './hall.js';

const TURN = 0.045;   // otáčení kroužku (rad/s)
export function buildRing(kit) {
  const { T, track, low } = kit, { YC, RO, RI } = track.def.cukrovar, R = (RO + RI) / 2, r = (RO - RI) / 2, stage = { value: 1 };
  const mat = kit.patch(kit.make({ color: 0xffffff, roughness: 0.2, envMapIntensity: 1 }), 'krouzek', { uniforms: { uStage: stage },
    pars: 'uniform float uStage;\n',
    color: `
      // Dvanáct širokých pásů, beze švu v obou směrech toru.
      float t=vTex.x*12.+vTex.y*3.+.013*sin(vTex.x*37.699+vTex.y*12.566);
      float k=mod(floor(t),3.), on=min(uStage,1.);
      vec3 hue=k<.5?vec3(.83,.003,.009):k<1.5?vec3(1.,.55,.004):vec3(.005,.36,.027);
      float reveal=smoothstep(0.,.08,on-fract(vTex.x*3.+vTex.y*.5)*.92);
      float seam=smoothstep(.43,.495,abs(fract(t)-.5));
      // Nepravidelné záhyby podél tažených pruhů. Celé periody přes oba švy.
      float fold=t*6.283185+.21*sin(vTex.x*144.513+sin(vTex.y*56.549));
      float ripple=sin(fold*9.)*.58+sin(fold*17.+vTex.y*25.133)*.32;
      float ridge=sin(fold*3.+sin(vTex.y*37.699))*.65+sin(fold*5.)*.35;
      float detail=1.-smoothstep(.006,.027,fwidth(t));
      diffuseColor.rgb=mix(vec3(1.,.97,.90),hue,reveal*(1.-smoothstep(.30-fwidth(t),.30+fwidth(t),abs(fract(t)-.5))))*(1.-.21*seam+.12*ripple*detail+.085*ridge);`,
    surf: 'roughnessFactor=clamp(.2+.16*ripple*detail+.25*seam,.08,1.);',
    norm: 'normal=normalize(normal+.10*(ridge*.5+ripple*detail)*normalize(cross(normal,vec3(.31,.9,.29))));',
    glow: `
      // Krystalky cukru: drobné plošky, které se při pohybu zablesknou.
      vec2 gq=vec2(vTex.x*520.,vTex.y*170.), gi=floor(gq); float gs=h2(gi), gd=length(fract(gq)-vec2(.3+.4*gs,.3+.4*h2(gi+5.)));
      float near=1.-smoothstep(.25,.9,fwidth(gq.x)+fwidth(gq.y)), grain=near*step(.45,gs)*(1.-smoothstep(.16,.3,gd))*(.10+.55*pow(max(0.,sin(gs*40.+dot(normalize(vViewPosition),vec3(17.,23.,11.)))),8.));
      float contact=1.-smoothstep(0.,8.,length(vec2(vPos.y-10.1,abs(vPos.z)-36.35))-10.);
      float sideLight=1.-abs(dot(normal,normalize(vViewPosition)));
      // Prosvítání: cukr na okrajích a proti slunci svítí vlastní barvou.
      outgoingLight+=grain*vec3(1.,.98,.92)+diffuseColor.rgb*(.13+.3*sideLight*sideLight+.12*max(0.,uStage-1.));
      outgoingLight*=1.-.49*contact;` });
  const g = new T.TorusGeometry(R, r, low ? 18 : 34, low ? 90 : 180), spin = kit.mesh(g, mat, 'Kroužek', true); spin.rotation.order = 'YXZ'; spin.position.set(0, YC, 0); spin.rotation.y = Math.PI / 2;
  // posyp: krátké tyčinky na povrchu, vyrostou až ve třetím kole
  const rnd = mulberry32(5), n = low ? 160 : 340, bits = new T.InstancedMesh(new T.CapsuleGeometry(0.46, 1.8, 1, low ? 4 : 5), kit.mats.gloss, n), o = new T.Object3D(), C = new T.Color(), N = new T.Vector3(), Z = new T.Vector3(0, 0, 1), Q = new T.Quaternion(), BC = [...TRIO, 0xffffff, 0xff8fb8, 0x8fd6f2]; bits.name = 'Posyp';
  const BG = bits.geometry; BG.setAttribute('color', new T.BufferAttribute(new Float32Array(BG.attributes.position.count * 3).fill(1), 3));
  const place = (k) => { for (let i = 0; i < n; i++) { const [a, b, y, c] = P[i]; N.set(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)); o.position.set(Math.cos(a) * R, Math.sin(a) * R, 0).addScaledVector(N, r + 0.1); o.quaternion.setFromUnitVectors(Z, N).multiply(Q.setFromAxisAngle(Z, y)); o.scale.setScalar(Math.max(0.001, k)); o.updateMatrix(); bits.setMatrixAt(i, o.matrix); if (c !== undefined) bits.setColorAt(i, C.set(c)); } bits.instanceMatrix.needsUpdate = true; };
  const P = Array.from({ length: n }, () => [rnd() * 6.283, rnd() * 6.283, rnd() * 3.14, BC[Math.floor(rnd() * 6)]]); place(1); bits.computeBoundingSphere(); spin.add(bits);

  // Z kroužku tečou na obou stranách dva prameny do sběrných misek.
  kit.mats.pour=kit.patch(kit.make({color:0xffffff,shininess:105,specular:0x888888}), 'proud',{
    color:`float v=vTex.x-uTime*5.;
      float u=vTex.y+.012*sin(.53*v+vTex.y*12.566);
      float fibre=sin(u*144.51+sin(v*.83))*.5+.5;
      diffuseColor.rgb=mix(vec3(.81,.021,.022),vec3(1.,.51,.018),smoothstep(.2,.3,sin(u*12.566)));
      diffuseColor.rgb*=.79+.27*fibre;`,
    glow:`float rim=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=diffuseColor.rgb*.29+vec3(1.,.76,.42)*(.39*rim*rim+.14*pow(fibre,6.));`
  });
  for(const sign of [-1,1]){
    const z=sign*22;
    const pts=[[9,31,z],[12,26,z],[14,20,z],[14,8,z],[14,POOL+2,z]];
    kit.put('pour',kit.tube(pts,u=>3.7-.85*Math.sin(u*Math.PI),{sides:low?12:24,flat:.82}),{name:'Proudy cukru'});
    for(const [y,r,c] of [[POOL+1,6,PAL.cream],[POOL+2.25,5.25,PAL.mint2],[POOL+2.65,4.7,PAL.yellow]])
      kit.put('gloss',new T.CylinderGeometry(r,r-.36,1.8,low?12:24).translate(14,y,z),{color:c,name:'Misky'});
  }
  // ---------- válce a stojany ----------
  const rr = 10, a = 34 * Math.PI / 180, L = 46, roll = [];
  const face = kit.patch(kit.make({ color: 0xffffff, shininess: 90, specular: 0x777777 }), 'valec', { color: 'diffuseColor.rgb=mix(vec3(.34,.74,.60),vec3(1.,.95,.86),band(vTex.x*9.,.16));' });
  for (const sd of [-1, 1]) { const y = YC - Math.cos(a) * (RO + rr), z = sd * Math.sin(a) * (RO + rr), m = new T.Mesh(new T.CylinderGeometry(rr, rr, L, low ? 28 : 56, 1, true).rotateZ(Math.PI / 2), face); m.position.set(0, y, z); m.name = 'Válec'; const ends = []; m.castShadow = m.receiveShadow = !low; roll.push(m); kit.root.add(m);
    for (const e of [-1, 1]) { const add = (g, c) => { const C = new T.Color(c), n = g.attributes.position.count, A = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.toArray(A, i * 3); g.setAttribute('color', new T.BufferAttribute(A, 3)); ends.push(g.toNonIndexed()); };
      add(new T.CylinderGeometry(rr * 0.99, rr * 0.99, 0.5, low ? 28 : 56).rotateZ(Math.PI / 2).translate(e * L / 2, 0, 0), PAL.cream);
      for (let k = 0; k < 6; k++) { const q = k / 6 * 6.283; add(new T.SphereGeometry(1.3, low ? 8 : 14, low ? 5 : 9).translate(e * (L / 2 + 0.3), Math.cos(q) * 6.6, Math.sin(q) * 6.6), k % 2 ? PAL.cream : PAL.yellow); }
      const x = e * (L / 2 + 4.5); kit.put('frame', new T.BoxGeometry(5, y - POOL, 8).translate(x, (y + POOL) / 2, z), { color: PAL.steel, name: 'Stojany' }); kit.put('gloss', new T.CylinderGeometry(4, 4, 5.4, low ? 14 : 26).rotateZ(Math.PI / 2).translate(x, y, z), { color: PAL.mint, name: 'Stojany' }); kit.put('gloss', new T.BoxGeometry(8, 3, 12).translate(x, POOL + 1.5, z), { color: PAL.mint, name: 'Stojany' });
      // Smaltovaná patka a dvojitá obruba uložení válce.
      const trim=(g,color)=>kit.put('gloss',g,{color,name:'Stojany'});
      trim(new T.BoxGeometry(6.7,.74,10.4).translate(x,POOL+3.32,z),PAL.cream);
      trim(new T.BoxGeometry(5.8,.26,9.3).translate(x,POOL+3.8,z),PAL.mint2);
      for(const [r,offset,c] of [[3.46,2.78,PAL.steel],[3.14,2.96,PAL.mint2],[2.87,3.14,PAL.mint]])
        trim(new T.CylinderGeometry(r,r,.24,low?12:22).rotateZ(Math.PI/2).translate(x+e*offset,y,z),c);
      kit.put('gloss', new T.SphereGeometry(2, low ? 10 : 18, low ? 7 : 12).translate(x + e * 2.7, y, z), { color: PAL.red, name: 'Stojany' }); }
    kit.put('gloss', new T.CylinderGeometry(1.8, 1.8, L + 12, low ? 10 : 18).rotateZ(Math.PI / 2).translate(0, y, z), { color: PAL.white, name: 'Stojany' });
    const g = new T.BufferGeometry(); for (const [k, w] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const A = new Float32Array(ends.reduce((n, q) => n + q.attributes.position.count * w, 0)); let o = 0; for (const q of ends) { A.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new T.BufferAttribute(A, w)); }
    const d = new T.Mesh(g, kit.mats.gloss); d.name = 'Čela válců'; m.add(d); }

  let shown = -1; kit.ticks.push((t, world) => { spin.rotation.z = -t * TURN;   // kolem vlastní osy, kroužek zůstává svisle
     for (const m of roll) m.rotation.x = t * TURN * RO / rr;
    // kolo vedoucího auta; mimo závod (náhledy, volná jízda) je kroužek hotový
    let want=2;
    const race=world?.race;
    if(race && world.karts.length){
      // První várka se vybarví ještě před prvním skokem. Posyp patří poslednímu kolu.
      const distance=Math.max(0,...world.karts.map(k=>k.dist));
      const paint=.45+.55*Math.min(1,distance/(track.main.gap0*.8));
      const lap=Math.floor(distance/track.main.len);
      want=lap===0 ? paint : race.laps>1 && lap>=race.laps-1 ? 2 : 1;
    }
    const dt=Math.max(0,t-(stage.last??t));
    stage.now=stage.now===undefined || !race || t<1 || t<stage.last ? want :
      stage.now+Math.max(-1.2*dt,Math.min(.6*dt,want-stage.now));
    stage.last=t;
    stage.value=stage.now;
    const k = Math.max(0, Math.min(1, stage.now - 1)); if (Math.abs(k - shown) > 0.02 || (k !== shown && (k === 0 || k === 1))) { shown = k; bits.visible = k > 0; if (k > 0) place(k); } });
}
