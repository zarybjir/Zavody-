// Prosklená hala: bílá žebra klenby, sloupy silnice, lana doskokové plošiny, hladina sirupu a cukrové kopce venku.
import { mulberry32 } from '../../core/util.js';
import { PAL } from './kit.js';

export const POOL = -13;
export function buildHall(kit, road) {
  const { T, track, put, low } = kit, G = track.def.cukrovar, { x0, x1, z0, z1, top } = G.hall, wall = 84, rise = top - wall + 6, NX = 11, NA = 14, V = kit.beam;
  galleries(kit, x0 + (x1-x0)*4/NX);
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
  // čelní stěny: mřížka vynechá průjezdy a průlet silnic (žebro nesmí být blíž než 5 m od vozovky)
  const near = (x, y, z) => track.ribs.some((r) => { for (let i = 0; i < r.segs; i++) if (!r.gap[i] && Math.abs(r.px[i] - x) < 5 && Math.abs(r.pz[i] - z) < r.hw[i] + 4 && y > r.py[i] - 2.5 && y < r.py[i] + 13) return true; return false; });
  const piece = (a, b, w) => { const n = Math.ceil(Math.hypot(b[1] - a[1], b[2] - a[2]) / 4), P = (t) => a.map((v, i) => v + (b[i] - v) * t); let s = -1; for (let k = 0; k <= n; k++) { const free = k < n && !near(...P((k + 0.5) / n)); if (free && s < 0) s = k; if (!free && s >= 0) { rib(V(P(s / n), P(k / n), w), a[0]); s = -1; } } };
  for (const x of [x0, x1]) { for (let z = -93; z <= 93; z += 31) piece([x, POOL, z], [x, wall + Math.sqrt(1 - (z / z1) ** 2) * rise, z], 1.3); for (let y = 11; y < top; y += 24) { const z = y <= wall ? z1 : z1 * Math.sqrt(Math.max(0, 1 - ((y - wall) / rise) ** 2)); piece([x, y, -z], [x, y, z], 0.9); } }

  // ---------- sloupy pod silnicí ----------
  const col = kit.inst('Sloupy', new T.CylinderGeometry(1.25, 1.55, 1, low ? 9 : 16, 1, true), 'matte'), collar = kit.inst('Hlavice sloupů', new T.CylinderGeometry(2.3, 1.35, 1.5, low ? 9 : 16), 'gloss'), foot = kit.inst('Patky sloupů', new T.CylinderGeometry(1.75, 2.5, 1.6, low ? 9 : 16), 'gloss');
  const free = (x, z, y, own) => !track.ribs.some((r) => { if (r.ramp) return false; for (let i = 0; i < r.segs; i++) if (!r.gap[i] && r.py[i] < y - 4 && Math.hypot(r.px[i] - x, r.pz[i] - z) < r.hw[i] + 3.6) return true; return false; }) && Math.abs(x) + 0 < 1e4 && !(Math.abs(x) < 33 && Math.abs(z) < 62) && !(z > -34 && z < 34 && x < 62 && x > -150 && y > 20);
  for (const r of track.ribs) { if (r.ramp) continue; let last = -99; for (let i = 0; i < r.segs; i++) { const y = r.py[i] - 1.5, d = r.s[i] - last; if (r.gap[i] || d < 26 || y < POOL + 3 || r !== track.main && road.other(r, [r.px[i], r.py[i], r.pz[i]], 2)) continue; if (!free(r.px[i], r.pz[i], r.py[i], r)) continue; last = r.s[i]; const h = y - 1.5 - POOL; col({ p: [r.px[i], POOL + h / 2, r.pz[i]], s: [1, h, 1], color: PAL.cream }); collar({ p: [r.px[i], y - 0.75, r.pz[i]], color: PAL.mint }); foot({ p: [r.px[i], POOL + 0.8, r.pz[i]], color: PAL.mint }); } }

  // ---------- lana doskokové plošiny ----------
  for (const s of [G.marks.land + 5, G.marks.land + 22, G.marks.plat]) for (const sd of [-1, 1]) { const w = track.main.hw[track.main.index(s)] + 1.1, p = road.at(track.main, s, sd * w, -0.6), y = wall + Math.sqrt(1 - (p[2] / z1) ** 2) * rise; put('cane', kit.tube([p, [p[0], y, p[2]]], 0.42, { sides: low ? 6 : 9 }), { color: PAL.yellow, name: 'Lana', key: 'lana' }); put('gloss', new T.SphereGeometry(1.15, low ? 9 : 16, low ? 6 : 10).translate(...p), { color: PAL.red, name: 'Lana', key: 'lana' }); }

  // ---------- hladina ----------
  const water = kit.patch(kit.make({ color: 0x68b7c1, shininess: 120, specular: 0x9a9a9a }), 'hladina', {
    pars: 'float wv(vec2 p){ return sin(p.x*.9+uTime*.8)*sin(p.y*1.1-uTime*.6)+.6*sin(p.x*.37-p.y*.53+uTime*.5); }\n',
    color: `vec2 q=vPos.xz*.16; float n=wv(q+vec2(wv(q*.6),wv(q.yx*.7))*.7), d=distance(vPos,cameraPosition);
      float fr=pow(1.-clamp(normalize(cameraPosition-vPos).y,0.,1.),3.);
      float near=exp(-d*.0045), v=abs(wv(q*1.7+n*.35)), vein=1.-smoothstep(.02,.26,v);
      diffuseColor.rgb=mix(diffuseColor.rgb*(.86+.13*n), vec3(.74,.93,.97), fr*.8);
      diffuseColor.rgb+=vein*near*.18;` });
  const w = kit.mesh(new T.PlaneGeometry(2200, 1700).rotateX(-Math.PI / 2).translate(-60, POOL, 0), water, 'Hladina'); w.receiveShadow = !low;

  // ---------- kopce ----------
  const rnd = mulberry32(77), hill = kit.inst('Kopce', new T.SphereGeometry(1, low ? 16 : 24, low ? 8 : 11, 0, Math.PI * 2, 0, Math.PI / 2), 'sugar', { shadow: false }), HC = [0xd5efb8, 0xffd3df, 0xfff0b8, 0xc4ecd9, 0xe2d8ff];
  for (let k = 0; k < 64; k++) { const far = k % 2, a = k * 2.399, d = (far ? 560 : 400) + rnd() * 90, x = -60 + Math.cos(a) * d * 1.15, z = Math.sin(a) * d * 0.8, r = 46 + rnd() * 56; if (Math.abs(z) < 190 && x > -470 && x < 380) continue; hill({ p: [x, POOL - 3, z], s: [r * 1.25, r * (0.42 + rnd() * 0.3), r], color: HC[k % 5], yaw: rnd() * 6 }); }
}

// Boční galerie mezi tratí a lisem. Voda přetéká přes hranu do spodní nádrže.
function galleries(kit, xBeam) {
  const { T, low, put, beam, tube } = kit;
  const solid = (geo, color) => put('matte',geo,{ color, name:'Galerie' });
  const enamel = (geo, color) => put('gloss',geo,{ color, name:'Galerie' });
  const box = (x,y,z,w,h,d,c) => solid(new T.BoxGeometry(w,h,d).translate(x,y,z),c);
  const post = (x,z,top) => {
    solid(new T.CylinderGeometry(1.45,1.9,top-POOL,low?8:14).translate(x,(top+POOL)/2,z),PAL.cream);
    for(const y of [POOL+1,top-1]) enamel(new T.CylinderGeometry(2.1,2.1,1.8,low?8:14).translate(x,y,z),PAL.mint2);
  };
  kit.mats.cascade=kit.patch(kit.make({color:0xffffff,side:T.DoubleSide}), 'cascade',{
    color:`vec2 p=vTex;
      float lane=p.x*54.+.24*sin(19.*p.y+uTime*2.);
      float streak=.5+.5*sin(lane+.62*sin(lane*2.35));
      float foam=smoothstep(.73,1.,p.y)+.4*(1.-smoothstep(.0,.11,p.y));
      float splash=sin(p.y*84.-uTime*12.+lane)*sin(p.y*43.-uTime*7.-lane*.38);
      diffuseColor.rgb=mix(vec3(.24,.62,.68),vec3(.98,1.,1.),clamp(.24+streak*.32+foam+splash*.21,0.,1.));`,
    glow:'outgoingLight+=diffuseColor.rgb*(.43+.32*streak);'
  });
  const rnd=mulberry32(716);
  for(const s of [-1,1]){
    const z=s*66;
    box(-12,23,z,112,3.8,14,PAL.cream);
    box(-12,23.5,z-s*7,112,1.15,.42,PAL.mint2);
    for(const x of [-62,-31,5,39]) post(x,z,21.2);
    for(const x of [-46,-13,23]){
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
      for(let k=-2;k<=2;k++) solid(new T.IcosahedronGeometry(1.85,low?0:1).scale(1,.55,1.2).translate(x+k*2.3,POOL+.2,z-s*16),0xeaffff);
      const bx=x+11;
      box(bx,25.6,z,11,1.5,8,PAL.mint);
      for(let i=0;i<(low?5:12);i++){
        const r=1+rnd()*1.8;
        solid(new T.IcosahedronGeometry(r,low?0:1).translate(bx+8*rnd()-4,26+r*.5,z+5*rnd()-2.5),[0x49864b,0x88af4e,0x32825e,0xf06159,0xffc72b][i%5]);
      }
    }
    if(!low) for(const x of [-62,-31,5,39]){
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
