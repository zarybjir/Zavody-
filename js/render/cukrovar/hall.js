import { sugarLight } from './daylight.js';
// Prosklená hala: bílá žebra klenby, sloupy silnice, lana doskokové plošiny, hladina sirupu a cukrové kopce venku.
import { mulberry32 } from '../../core/util.js';
import { PAL, TRIO } from './kit.js';

export const POOL = -13;
export function buildHall(kit, road) {
  const { T, track, put, low } = kit, G = track.def.cukrovar, { x0, x1, z0, z1, top } = G.hall, wall = 84, rise = top - wall + 6, NX = 11, NA = 14, V = kit.beam;
  const contacts=kit.quads();
  const baseShadow=(x,z,r=6)=>{
    const y=POOL+.045;
    contacts.q([x-r,y,z-r],[x-r,y,z+r],[x+r,y,z+r],[x+r,y,z-r],0xffffff,
      [[0,0],[0,1],[1,1],[1,0]]);
  };
  candyTunnel(kit, road);
  winterGarden(kit);
  galleries(kit, x0 + (x1-x0)*4/NX,baseShadow);
  // ---------- žebra ----------
  const X = (i) => x0 + (x1 - x0) * i / NX, roof = (k) => { const a = Math.PI * k / NA; return [wall + Math.sin(a) * rise, -Math.cos(a) * z1]; }, rib = (g, x) => put('frame', g, { key: 'h' + Math.floor((x - x0) / 135), name: 'Hala', shadow: false, color: 0xffffff });
  for (let i = 0; i <= NX; i++) { const x = X(i), main = i % 3 === 0 || i === NX; for (const z of [z0, z1]) { rib(V([x, POOL, z], [x, wall, z], main ? 2.6 : 1.6), x); if (main) put('gloss', new T.CylinderGeometry(2.6, 3.2, 3, low ? 10 : 18).translate(x, POOL + 1.5, z), { color: PAL.mint, name: 'Patky haly' }); } for (let k = 0; k < NA; k++) { const [y, z] = roof(k), [v, w] = roof(k + 1); rib(V([x, y, z], [x, v, w], main ? 2.3 : 1.3), x); } }
  for (let i = 0; i < NX; i++) { const a = X(i), b = X(i + 1); for (let k = 0; k <= NA; k++) { const [y, z] = roof(k); rib(V([a, y, z], [b, y, z], k % 7 ? 0.8 : 2), a); } for (const z of [z0, z1]) for (let y = 11; y < wall; y += 24) rib(V([a, y, z], [b, y, z], 0.8), a); }
  // Zasklení tvoří jeden plášť. Jemné příčky se vykreslí přímo na něm.
  const panes=kit.quads();
  const panel=(a,b,c,d,rows)=>panes.q(a,b,c,d,0xffffff,[[0,0],[NX*3,0],[NX*3,rows],[0,rows]]);
  for(let i=0;i<NA;i++){
    const [y,z]=roof(i),[v,w]=roof(i+1);
    panel([x0,y,z],[x1,y,z],[x1,v,w],[x0,v,w],2);
  }
  for(const z of [z0,z1]) panel([x0,-13,z],[x1,-13,z],[x1,wall,z],[x0,wall,z],8);
  const glass=kit.patch(new T.MeshBasicMaterial({transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide}), 'panes', {
    color:`float bars=max(band(vTex.x+.5,.039),band(vTex.y+.5,.04));
      float sheen=smoothstep(.78,.97,sin(vTex.x*.73+vTex.y*.42))*.32;
      diffuseColor.rgb=mix(vec3(.39,.75,.96),vec3(1.,.98,.83),min(1.,bars+sheen));
      diffuseColor.a=.17+.52*bars+sheen;`
  });
  glass.forceSinglePass=true;
  kit.mesh(panes.geo(),glass,'Skleněná klenba',false);
  // Ztužení bočních oken haly a nadsvětlíky pod klenbou.
  for(const z of [z0,z1]) for(let i=0;i<NX;i++){
    const a=X(i), b=X(i+1), mid=(a+b)/2;
    rib(V([a,79,z],[b,79,z],1.6),a);
    for(const x of [a,b]) {
      const dx=mid-x;
      rib(V([x,63,z],[x+.28*dx,74,z],1.25),a);
      rib(V([x+.28*dx,74,z],[mid,79,z],1.25),a);
      if(!low) for(let j=0;j<3;j++)
        rib(V([x+j*dx/3,79,z],[x+(j+1)*dx/3,84,z],.48),a);
    }
  }
  // čelní stěny: mřížka vynechá průjezdy a průlet silnic (žebro nesmí být blíž než 5 m od vozovky)
  const near = (x, y, z) => track.ribs.some((r) => { for (let i = 0; i < r.segs; i++) if (!r.gap[i] && Math.abs(r.px[i] - x) < 5 && Math.abs(r.pz[i] - z) < r.hw[i] + 4 && y > r.py[i] - 2.5 && y < r.py[i] + 13) return true; return false; });
  const piece = (a, b, w) => { const n = Math.ceil(Math.hypot(b[1] - a[1], b[2] - a[2]) / 4), P = (t) => a.map((v, i) => v + (b[i] - v) * t); let s = -1; for (let k = 0; k <= n; k++) { const free = k < n && !near(...P((k + 0.5) / n)); if (free && s < 0) s = k; if (!free && s >= 0) { rib(V(P(s / n), P(k / n), w), a[0]); s = -1; } } };
  for (const x of [x0, x1]) { for (let z = -93; z <= 93; z += 31) piece([x, POOL, z], [x, wall + Math.sqrt(1 - (z / z1) ** 2) * rise, z], 1.3); for (let y = 11; y < top; y += 24) { const z = y <= wall ? z1 : z1 * Math.sqrt(Math.max(0, 1 - ((y - wall) / rise) ** 2)); piece([x, y, -z], [x, y, z], 0.9); } }

  // ---------- sloupy pod silnicí ----------
  const col = kit.inst('Sloupy', new T.CylinderGeometry(1.25, 1.55, 1, low ? 9 : 16, 1, true), 'porcelain'), collar = kit.inst('Hlavice sloupů', new T.CylinderGeometry(2.3, 1.35, 1.5, low ? 8 : 13), 'gloss'), foot = kit.inst('Patky sloupů', new T.CylinderGeometry(1.75, 2.5, 1.6, low ? 8 : 13), 'gloss');
  const free = (x, z, y, own) => !track.ribs.some((r) => { if (r.ramp) return false; for (let i = 0; i < r.segs; i++) if (!r.gap[i] && r.py[i] < y - 4 && Math.hypot(r.px[i] - x, r.pz[i] - z) < r.hw[i] + 3.6) return true; return false; }) && Math.abs(x) + 0 < 1e4 && !(Math.abs(x) < 33 && Math.abs(z) < 62) && !(z > -34 && z < 34 && x < 62 && x > -150 && y > 20);
  for (const r of track.ribs) { if (r.ramp) continue; let last = -99; for (let i = 0; i < r.segs; i++) { const y = r.py[i] - 1.5, d = r.s[i] - last; if (r.gap[i] || d < 26 || y < POOL + 3 || r !== track.main && road.other(r, [r.px[i], r.py[i], r.pz[i]], 2)) continue; if (!free(r.px[i], r.pz[i], r.py[i], r)) continue; last = r.s[i]; baseShadow(r.px[i],r.pz[i]); const h = y - 1.5 - POOL; col({ p: [r.px[i], POOL + h / 2, r.pz[i]], s: [1, h, 1], color: PAL.cream }); collar({ p: [r.px[i], y - 0.75, r.pz[i]], color: PAL.mint }); foot({ p: [r.px[i], POOL + 0.8, r.pz[i]], color: PAL.mint }); } }

  for(const e of [-1,1]) for(const side of [-1,1])
    baseShadow(27.5*e,side*Math.sin(34*Math.PI/180)*(G.RO+10),12);
  // Jedna společná síť, bez světel a stínových map navíc.
  const contact=kit.patch(new T.MeshBasicMaterial({color:0x14434a,transparent:true,depthWrite:false}), 'contact',{
    color:`float radius=length(vTex-.5);
      diffuseColor.a=.36*(1.-smoothstep(.13,.5,radius));`
  });
  kit.mesh(contacts.geo(),contact,'Stíny patek');
  // ---------- lana doskokové plošiny ----------
  for (const s of [G.marks.land + 5, G.marks.land + 22, G.marks.plat]) for (const sd of [-1, 1]) { const w = track.main.hw[track.main.index(s)] + 1.1, p = road.at(track.main, s, sd * w, -0.6), y = wall + Math.sqrt(1 - (p[2] / z1) ** 2) * rise; put('cane', kit.tube([p, [p[0], y, p[2]]], 0.42, { sides: low ? 6 : 9 }), { color: PAL.yellow, name: 'Lana', key: 'lana' }); put('gloss', new T.SphereGeometry(1.15, low ? 9 : 16, low ? 6 : 10).translate(...p), { color: PAL.red, name: 'Lana', key: 'lana' }); }

  // ---------- hladina ----------
  const water = kit.patch(kit.make({ color: 0x68b7c1, shininess: 120, specular: 0x9a9a9a }), 'hladina', {
    pars: 'float wv(vec2 p){ return sin(p.x*.9+uTime*.8)*sin(p.y*1.1-uTime*.6)+.6*sin(p.x*.37-p.y*.53+uTime*.5); }\n',
    color: `vec2 q=vPos.xz*.16; float n=wv(q+vec2(wv(q*.6),wv(q.yx*.7))*.7), d=distance(vPos,cameraPosition);
      float fr=pow(1.-clamp(normalize(cameraPosition-vPos).y,0.,1.),3.);
      float near=exp(-d*.0045), v=abs(wv(q*1.7+n*.35)), vein=1.-smoothstep(.02,.26,v);
      diffuseColor.rgb=mix(diffuseColor.rgb*(.86+.13*n), vec3(.74,.93,.97), fr*.8);
      diffuseColor.rgb+=vein*near*.18;
      // Stín pod ochozem a eliptické vlny kolem dopadu každé kaskády.
      vec2 bank=vec2(vPos.x,abs(vPos.z));
      float shade=(1.-smoothstep(54.,64.,abs(bank.x+12.)))*(1.-smoothstep(5.,15.,abs(bank.y-66.)));
      diffuseColor.rgb*=1.-.39*shade;
      float dx=min(abs(bank.x+46.),min(abs(bank.x+13.),abs(bank.x-23.)));
      // Světlé odrazy padající vody, rozbité pohybem hladiny.
      float streak=1.-smoothstep(3.,7.,dx+1.7*n);
      float reach=smoothstep(25.,49.,bank.y)*(1.-smoothstep(50.,55.,bank.y));
      diffuseColor.rgb+=vec3(.62,.67,.67)*streak*reach*(.42+.32*n+.27*vein);
      float radius=length(vec2(dx*.55,bank.y-50.))+.4*n;
      float wave=sin(radius*3.1-uTime*4.+n);
      float froth=1.-smoothstep(1.7,6.6,radius+n+wave*.56);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.97,1.),froth);
      diffuseColor.rgb+=vec3(.35,.52,.56)*smoothstep(.68,1.,wave)*(1.-smoothstep(3.,11.,radius))*near;` });
  const w = kit.mesh(new T.PlaneGeometry(2200, 1700).rotateX(-Math.PI / 2).translate(-60, POOL, 0), water, 'Hladina'); w.receiveShadow = !low;

  // ---------- kopce ----------
  const rnd = mulberry32(77), hill = kit.inst('Kopce', new T.SphereGeometry(1, low ? 10 : 16, low ? 5 : 7, 0, Math.PI * 2, 0, Math.PI / 2), 'sugar', { shadow: false }), HC = [0xd5efb8, 0xffd3df, 0xfff0b8, 0xc4ecd9, 0xe2d8ff];
  for (let k = 0; k < 64; k++) { const far = k % 2, a = k * 2.399, d = (far ? 560 : 400) + rnd() * 90, x = -60 + Math.cos(a) * d * 1.15, z = Math.sin(a) * d * 0.8, r = 46 + rnd() * 56; if (Math.abs(z) < 190 && x > -470 && x < 380) continue; hill({ p: [x, POOL - 3, z], s: [r * 1.25, r * (0.42 + rnd() * 0.3), r], color: HC[k % 5], yaw: rnd() * 6 }); }
}

// Ochoz zavěšený nad jižní stranou haly, s výhledem do středu prstence.
function winterGarden(kit) {
  const { T, put, beam, low }=kit;
  const add=(g,color)=>put('matte',g,{color,name:'Zimní zahrada'});
  const strut=(a,b,w,c)=>add(beam(a,b,w),c);
  const rnd=mulberry32(344), beds=kit.quads();
  const leaf=(x,y,z,r,h,c,fruit=false)=>{
    const g=new T.SphereGeometry(1,low?6:8,low?4:5);
    const v=g.attributes.position, col=new T.Color(c), rgb=[];
    for(let i=0;i<v.count;i++){
      const a=v.getX(i), b=v.getY(i), d=v.getZ(i);
      const k=.74+.37*b+.13*Math.cos(a*11+d*8);
      rgb.push(col.r*k,col.g*k,col.b*k);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    put(fruit?'gloss':'foliage',g.scale(r,h,r).translate(x,y,z),{color:c,name:'Zimní zahrada'});
  };
  // Profil parapetu pokračuje bez spár i v zatáčkách.
  const profile=[[-6,0],[-6,-.6],[-5.7,-.6],[-5.7,-2.5],[-6,-2.5],[-6,-3],[6,-3],[6,0]];
  const trim=[PAL.cream,PAL.cream,0x75b8a2,PAL.mint,PAL.cream,0xc0ad96,PAL.cream,PAL.cream];
  function terrace(at,n) {
    for(let i=0;i<n;i++){
      const a=at(i/n), b=at((i+1)/n);
      for(let j=0;j<profile.length;j++){
        const p=profile[j], q=profile[(j+1)%profile.length];
        beds.q(a(...p),b(...p),b(...q),a(...q),trim[j]);
      }
      strut(a(-5.65,3),b(-5.65,3),.49,0x559b89);
      strut(a(-5.65,0),a(-5.65,3),.47,PAL.cream);
      if(!low) strut(a(-5.65,0),b(-5.65,3),.26,PAL.mint2);
      strut(a(5.65,3),b(5.65,3),.49,0x559b89);
      if(i%2===0) strut(a(5.65,0),a(5.65,3),.47,PAL.cream);
      if(i===n-1) for(const d of [-5.65,5.65]) strut(b(d,0),b(d,3),.47,PAL.cream);
      if(i%4===0){
        const [x,y,z]=a(0,0), ceiling=84+50*Math.sqrt(1-(z/124)**2);
        strut([x,y-3,z],[x,ceiling,z],.86,PAL.cream);
        for(const d of [-1,1]) strut(a(0,10),a(d*5.7,0),.66,PAL.mint);
        add(new T.CylinderGeometry(2.4,1.3,1.8,8).translate(x,y-3.85,z),PAL.mint2);
      }
      if(i%2===0 && i!==0){
        const [x,y,z]=a(-2,0);
        const h=3+2.6*rnd();
        add(new T.CylinderGeometry(3.9,3.3,1.6,low?7:10).translate(x,y+.76,z),PAL.cream);
        leaf(x,y+1.8,z,3.55,2.4,0x47702c);
        leaf(x,y+3,z,2.6,h,0x85ad32);
        if(!low) {
          leaf(x+1.4,y+2.7,z-1.6,1.9,2.5,0x257342);
          leaf(x-1,y+h+2,z,1.28,1.39,TRIO[(i/2)%3],true);
        }
      }
    }
  }
  terrace(u=>(d,h)=>[-145+238*u-d*Math.max(0,1-12*u),73-26*u+h,49+19*Math.sin(Math.PI*u*1.35)+d],low?20:36);
  // Příčná lávka na západním konci nad doskokem.
  terrace(u=>(d,h)=>[-145-d,73+h,-124+173*u+d*Math.max(0,12*u-11)],low?12:24);
  const endZ=49+19*Math.sin(Math.PI*1.35);
  const ceiling=84+50*Math.sqrt(1-(endZ/124)**2);
  strut([93,44,endZ],[93,ceiling,endZ],.86,PAL.cream);
  strut([93,50,endZ-5.65],[93,50,endZ+5.65],.49,PAL.mint2);
  add(new T.BoxGeometry(.4,3,12).translate(93,45.5,endZ),PAL.cream);
  put('matte',beds.geo(),{name:'Zimní zahrada'});
}

// Boční galerie mezi tratí a lisem. Voda přetéká přes hranu do spodní nádrže.
function galleries(kit, xBeam, baseShadow) {
  const { T, low, put, beam, tube } = kit;
  const solid = (geo, color) => put('matte',geo,{ color, name:'Galerie' });
  const enamel = (geo, color) => put('gloss',geo,{ color, name:'Galerie' });
  const box = (x,y,z,w,h,d,c) => solid(new T.BoxGeometry(w,h,d).translate(x,y,z),c);
  const post = (x,z,top) => {
    baseShadow(x,z);
    put('porcelain',new T.CylinderGeometry(1.45,1.9,top-POOL,low?8:14,1,true)
      .translate(x,(top+POOL)/2,z),{color:PAL.cream,name:'Galerie'});
    for(const y of [POOL+1,top-1]) enamel(new T.CylinderGeometry(2.1,2.1,1.8,low?8:14).translate(x,y,z),PAL.mint2);
  };
  kit.mats.cascade=kit.patch(kit.make({color:0xffffff,side:T.DoubleSide}), 'cascade',{
    pars:`float current(vec2 p){
      vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),
                 mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);
    }\n`,
    color:`vec2 p=vTex;
      float travel=p.y*9.-uTime*2.7;
      float mass=current(vec2(p.x*12.,travel*.45));
      float strand=current(vec2(p.x*85.+mass*2.,travel*1.6));
      float fleck=current(vec2(p.x*42.,travel*4.));
      float foam=smoothstep(.72,1.,p.y+.11*fleck)+.26*(1.-smoothstep(0.,.20,p.y));
      float edge=smoothstep(.38,.51,abs(p.x-.5));
      if(edge>mass*.75+strand*.46) discard;
      float lace=smoothstep(.35,.68,strand+.24*fleck);
      float mist=clamp(.17+lace*.46+mass*.23+foam+.23*fleck*p.y,0.,1.);
      if(p.y>.15 && p.y<.8 && strand+.28*mass<.24) discard;
      diffuseColor.rgb=mix(vec3(.10,.43,.54),vec3(.94,.99,1.),mist);`,
    glow:'outgoingLight+=diffuseColor.rgb*(.25+.52*strand)+vec3(.37)*smoothstep(.72,.93,fleck)*mist;'
  });
  const rnd=mulberry32(716);
  for(const s of [-1,1]){
    const z=s*66;
    box(-12,23,z,112,3.8,14,PAL.cream);
    box(-12,23.5,z-s*7,112,1.15,.42,PAL.mint2);
    const supports=[-62,-31,5,39];
    for(const x of supports) post(x,z,21.2);
    // Mělká klenba mezi sloupy s mátovým podhledem.
    for(let i=1;i<supports.length;i++){
      const left=supports[i-1], span=supports[i]-left, n=low?6:12;
      const path=Array.from({length:n+1},(_,j)=>{
        const a=Math.PI*j/n;
        return [left+span*(1-Math.cos(a))*.5,9+11.7*Math.sin(a),z];
      });
      for(let j=1;j<=n;j++) solid(beam(path[j-1],path[j],2.65,1.45),PAL.cream);
      if(!low) enamel(tube(path.map(([x,y])=>[x,y-.45,z-s*1.35]),.34,{sides:5}),PAL.mint2);
    }
    for(const y of [21.5,24.8]) box(-12,y,z-s*7,112,.5,1.1,PAL.cream);
    for(const x of [-62,-30,5,39]){
      const w=x===39?4:8;
      box(x,28,z-s*6,w*2,.4,.5,PAL.mint2);
      for(const d of [-w,0,w]) box(x+d,26.4,z-s*6,.42,3.2,.42,PAL.cream);
    }
    for(const x of [-46,-13,23]){
      // Keramický přepad s hladinou napojenou na horní hranu vodopádu.
      box(x,25.09,z,10.2,.51,12.2,0x68c8cf);
      for(const d of [-1,1]) box(x+d*5.36,25.45,z,.72,1.14,13,PAL.cream);
      box(x,25.45,z+s*6.4,11.4,1.14,.8,PAL.mint2);
      const sheet=new T.PlaneGeometry(10,1,low?4:12,low?5:12);
      const {position:p,uv}=sheet.attributes;
      for(let i=0;i<p.count;i++){
        const f=1-uv.getY(i), u=2*uv.getX(i)-1;
        uv.setY(i,f);
        p.setXYZ(i,x+u*(5+f*.9),25.35-(25.35-POOL)*f*f,
          z-s*(6+f*10+.22*Math.sin(u*11)*f));
      }
      sheet.computeVertexNormals();
      put('cascade',sheet,{name:'Vodopády',shadow:false});
      for(let k=-3;k<=3;k++){
        const radius=1.35+1.25*rnd();
        solid(new T.IcosahedronGeometry(radius,low?0:1).scale(1,.52,1.2)
          .translate(x+k*1.72,POOL+.23,z-s*(15.9+rnd())),0xeaffff);
      }
      if(!low) for(let j=0;j<12;j++){
        const a=j*2.4, r=.14+.25*Math.abs(Math.sin(a));
        solid(new T.OctahedronGeometry(r).scale(1,1.6,1)
          .translate(x+6*Math.cos(a),POOL+1.5+2*Math.abs(Math.sin(4*a)),z-s*(17+2*Math.sin(a))),0xe3fbff);
      }
      const bx=x+11;
      box(bx,25.6,z,11,1.5,8,PAL.mint);
      box(bx,26.35,z,11.6,.38,8.5,PAL.cream);
      box(bx,26.55,z,10.6,.16,7.5,0x538449);
      for(let i=0;i<(low?5:12);i++){
        const r=1+rnd()*1.8;
        const px=bx+8*rnd()-4, pz=z+5*rnd()-2.5;
        const g=new T.SphereGeometry(r,low?7:8,low?4:5);
        const v=g.attributes.position;
        for(let j=0;j<v.count;j++){
          const a=v.getX(j), b=v.getY(j), d=v.getZ(j);
          const f=1+.088*Math.sin(a*4+b*2)*Math.cos(d*4-b);
          v.setXYZ(j,a*f,b*f*1.25,d*f);
        }
        g.computeVertexNormals();
        put('foliage',g.translate(px,26.45+r*.5,pz),{color:[0x358644,0x9ec245,0x20714b][i%3],name:'Galerie'});
        if(i%2===0 && i!==0){
          const y=26.75+r*1.62;
          enamel(new T.SphereGeometry(.97,8,4).translate(px,y,pz),TRIO[i%3]);
          if(!low) for(let j=0;j<5;j++){
            const angle=j*2.513+i, c=Math.cos(angle), s=Math.sin(angle);
            const pt=(u,v,h)=>[px+c*u-s*v,y+h,pz+s*u+c*v];
            const blade=kit.quads();
            blade.q(pt(.2,0,.47),pt(1,.54,.96),pt(1.6,0,.8+.64*Math.cos(angle)),pt(1,-.54,.96),
              [0x286131,0x9fc63c,0xc0df55,0x51842a]);
            solid(blade.geo(),0xffffff);
          }
        }
      }
    }
    if(!low) for(const x of supports){
      for(const d of [-1,1]) {
        solid(beam([x,10,z],[x+d*8,21,z],.85),PAL.cream);
        solid(beam([x,18,z],[x+d*6,21,z],.52),PAL.mint);
      }
    }
    // Zavěšené pásy taženého cukru na kladkách pod žebrem klenby.
    for(let i=0;i<2;i++){
      const pts=Array.from({length:11},(_,j)=>[xBeam+3*395/11,89-14*Math.sin(Math.PI*j/10),s*(53+31*(i+j/10))]);
      enamel(tube(pts,3.8,{sides:low?5:12,flat:.6}),[PAL.red,PAL.yellow][i]);
    }
    for(let j=0;j<=2;j++){
      const a=s*(53+31*j), x=xBeam+3*395/11;
      solid(beam([x,89,a],[x,84+50*Math.sqrt(1-(a/124)**2),a],.65),PAL.cream);
      solid(new T.CylinderGeometry(4,4,10,low?8:18).rotateZ(Math.PI/2).translate(x,89,a),PAL.cream);
    }
    for(let i=0;i<3;i++){
      const a=s*(4+i*37);
      const pts=Array.from({length:13},(_,j)=>[xBeam,93-17*Math.sin(Math.PI*j/12),a+s*37*j/12]);
      enamel(tube(pts,3.4,{sides:low?6:12,flat:.55}),[PAL.green,PAL.yellow,PAL.red][i]);
    }
    for(let j=0;j<=3;j++){
      const a=s*(4+37*j), top=84+50*Math.sqrt(1-(a/124)**2);
      solid(beam([xBeam,93,a],[xBeam,top,a],.7),PAL.mint2);
      solid(new T.CylinderGeometry(4,4,9,low?10:20).rotateZ(Math.PI/2).translate(xBeam,93,a),PAL.cream);
      enamel(new T.CylinderGeometry(1.85,1.85,10,low?8:16).rotateZ(Math.PI/2).translate(xBeam,93,a),PAL.mint2);
    }
  }
}

// Průsvit taženého cukru zevnitř, odraz skleněné střechy zvenku.
// Dutý plášť nechává střed dopravníku volný i pro kameru.
function candyTunnel(kit, road) {
  const { T, track, low, tube, put }=kit;
  const start=track.def.cukrovar.marks.belt+49;
  const along=d=>road.at(track.main,start+d,0,4.2);
  const pts=Array.from({length:13},(_,i)=>along(i*6));
  kit.mats.tunnel=kit.patch(kit.make({color:0xffffff,side:T.DoubleSide,shininess:86,specular:0x878787}), 'tunel',{
    pars:sugarLight,
    color:`float t=vTex.x/9.+vTex.y*3.+.013*sin(vTex.y*31.416);
      float k=mod(floor(t),3.);
      vec3 candy=k<.5?vec3(.69,.012,.027):k<1.5?vec3(1.,.51,.012):vec3(.017,.34,.058);
      float thread=sin(t*113.097+sin(vTex.y*50.265));
      float ripple=thread*.048+.036*sin(t*49.+sin(vTex.y*31.416)*2.);
      float pocket=smoothstep(.35,.5,abs(fract(t)-.5));
      float joint=band(t+.5,.045);
      diffuseColor.rgb=candy*(.93+.085*thread-.29*joint-.17*pocket);`,
    glow:`float inner=gl_FrontFacing?0.:1.;
      outgoingLight=outgoingLight*.78+diffuseColor.rgb*(.09+.18*inner);
      outgoingLight+=glaze(diffuseColor.rgb,normal,normalize(vViewPosition),ripple,joint);`
  });
  const shell=tube(pts,12.25,{sides:low?24:48});
  kit.mesh(shell,kit.mats.tunnel,'Cukrový tunel',true);
  for(const d of [0,72]){
    const [x,y,z]=along(d);
    const lip=new T.TorusGeometry(12.25,.48,low?5:9,low?24:48)
      .rotateY(Math.PI/2).rotateZ(.118).translate(x,y,z);
    put('gloss',lip,{color:PAL.cream,name:'Lem tunelu'});
  }
}
