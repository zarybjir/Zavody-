import { shadowPieces } from './stiny.js';
import { buildCavern } from './licorice.js';
import { buildAbyss } from './propast.js';
import { buildSugarWorks } from './cukrovar.js';
import { buildWhaleBay } from './velryba.js';
import { buildSymphony } from './symfonie.js';
import { sceneryMap } from './scenery-maps.js';
import { project, finishMaterial, boxUV } from './workshop-surfaces.js';
import {airEffects} from './air.js';
import {routeLights} from './route-lights.js';
import {buildCourseLandmarks} from './course-landmarks.js';
import { patisserie } from './patisserie.js';
import { glazeRoad } from './glaze.js';
import { dressRoad, roadStyle } from './vzory.js';
import { buildTunnels, tunnelTheme } from './tunely.js';
import { buildLanes } from './pruhy.js';
import { dressGlaze } from './polevy.js';
import { buildBridges } from './mosty.js';
// ---------- Geometrie trati pro vykreslení ----------
// Všechno vzniká ze stejných dat, se kterými počítá simulace (Track): silnice, okraje (plot, obrubník, řada
// perníkových domů, tunel), rampy, zrychlovací pásy, terén a jezero. Barvy jsou ve vrcholech; silnice, terén a jezero
// se k tomu násobí texturou detailu (tex z assets.js, když je načtená). Souřadnice textury jdou z polohy ve světě.
// Stromy a další objekty kreslí propsmesh.js.
import * as THREE from 'three';
import { EDGE, DECO, HOUSE } from '../sim/track.js';
import { Assets } from './assets.js';
import { themeOf } from './theme.js';
import { modelParts, mergeParts, tintMat } from './merge.js';
import { outlineMat } from './outline.js';
import { surfaceMaterial } from './materials.js';
import { buildLake } from './lake.js';
import { groundMaterial } from './ground.js';
import { styleOf, strataFactor } from './landscape-data.js';
import { terrainAO, atmosphereOf } from './atmosphere-data.js';
import { detailBudget } from './performance-data.js';
import { SURFACE_PROFILE } from './material-profiles.js';

export const SURF_COL = [0xf5c181, 0xbfe6fa, 0x68d598, 0xc98a3c, 0xfff6ea];
const GINGER = 0xb5713a, ICING = 0xfff6ea, SPONGE = 0xf2cf8f, CHOCO = 0x6b3f22, SUGAR = 0xfdfbff;
const up = (p, h) => [p[0], p[1] + h, p[2]], mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const C = new THREE.Color(), C2 = new THREE.Color();
const UV_ROAD = 9, UV_GROUND = 11;   // velikost jedné dlaždice textury (m)

const ph = (a, b, c) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// pomalý šum 0…1 pro skvrny v krajině
function patch(x, z, size, seed) {
  const fx = x / size, fz = z / size, ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz, sx = tx * tx * (3 - 2 * tx), sz = tz * tz * (3 - 2 * tz);
  return (ph(ix, iz, seed) * (1 - sx) + ph(ix + 1, iz, seed) * sx) * (1 - sz) + (ph(ix, iz + 1, seed) * (1 - sx) + ph(ix + 1, iz + 1, seed) * sx) * sz;
}

// V dálce vynecháme celé drobné ozdoby. Souvislé díly GLB spojíme podle
// shodných pozic, takže se nevyřezávají jednotlivé trojúhelníky ze stěn.
function distantHouse(geo) {
  const pos = geo.attributes.position, joins = new Map(), parent = [];
  function root(i) {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  }
  for (let i=0; i<pos.count; i++) {
    const tri = Math.floor(i/3);
    if (i%3 === 0) parent.push(tri);
    const key = pos.getX(i)+','+pos.getY(i)+','+pos.getZ(i);
    if (joins.has(key)) parent[root(tri)] = root(joins.get(key));
    else joins.set(key,tri);
  }
  const boxes = [], v = new THREE.Vector3(), indices = [];
  for (let i=0; i<pos.count; i++) {
    const id = root(Math.floor(i/3));
    (boxes[id] ??= new THREE.Box3()).expandByPoint(v.fromBufferAttribute(pos,i));
  }
  const keep = boxes.map(box => box.getSize(v).length() > .94);
  for (let i=0; i<pos.count; i+=3) if (keep[root(i/3)]) indices.push(i,i+1,i+2);
  const out = new THREE.BufferGeometry();
  for (const [name,attr] of Object.entries(geo.attributes)) out.setAttribute(name,attr);
  // Pokud jsou všechny díly drobné, nesmí dům v dálce zmizet.
  out.setIndex(indices.length?indices:Array.from({length:pos.count},(_,i)=>i));
  return out;
}

// sběrač čtyřúhelníků s barvou; a, b, c, d proti směru hodin při pohledu zepředu
class Quads {
  constructor() { this.pos = []; this.col = []; }
  quad(a, b, c, d, color, shade = 1) {
    C.set(color).multiplyScalar(shade);
    for (const p of [a, b, c, a, c, d]) { this.pos.push(p[0], p[1], p[2]); this.col.push(C.r, C.g, C.b); }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    // textura podle polohy ve světě (svislé plochy se posouvají s výškou, aby na nich nevznikly pruhy)
    const uv = new Float32Array(this.pos.length / 3 * 2);
    for (let i = 0, j = 0; i < this.pos.length; i += 3, j += 2) { uv[j] = (this.pos[i] + this.pos[i + 1] * 0.7) / UV_ROAD; uv[j + 1] = (this.pos[i + 2] + this.pos[i + 1] * 0.7) / UV_ROAD; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }
}
const edgeP = (r, i, side, out = 0, up = 0) => [r.px[i] + r.rx[i] * (r.hw[i] + out) * side, r.py[i] + r.ry[i] * (r.hw[i] + out) * side + up, r.pz[i] + r.rz[i] * (r.hw[i] + out) * side];

// Dvojice mátových oblouků spojená prověšenými karamelovými lany.
// Vše se přidá do společné geometrie dekorací, bez dalších volání vykreslovače.
function candyBridge(track, deco, low) {
  const r = track.main;
  const first = r.bridge.indexOf(1), last = r.bridge.lastIndexOf(1);
  if (first < 0) return;
  const start = r.s[first] + 8, end = r.s[last] - 12;
  const point = (s, x, y, z = 0) => {
    const p = r.at(s, x, {}), l = Math.hypot(p.tx, p.tz);
    return [p.x + z*p.tx/l, p.y + y, p.z + z*p.tz/l];
  };
  const sides = low ? 6 : 10;
  // Spojení průřezů, sklon proužků vzniká posunem švu po obvodu.
  function join(a, b, color) {
    for (let k = 0; k < sides; k++) {
      const j = (k + 1) % sides;
      deco.quad(a[k], a[j], b[j], b[k], color);
    }
  }
  const ring = fn => Array.from({length: sides}, (_, k) => fn(k * Math.PI * 2 / sides));
  for (const s of [start, end]) {
    const radius = r.hw[r.index(s)] + 1.5;
    let prev;
    for (let i = 0; i <= 32; i++) {
      const section = ring(t => {
        const angle = (i + 0.48 * Math.cos(t)) * Math.PI / 32;
        const d = radius + 0.85 * Math.cos(t);
        return point(s, d * Math.cos(angle), 4 + d * Math.sin(angle), 0.85 * Math.sin(t));
      });
      if (prev) join(prev, section, i % 2 ? ICING : 0xe72960);
      prev = section;
    }
    // Dvojitý zlatý lem, malinový střed a plastická hvězda.
    const center = 3 + radius;
    const disc = (rad, z) => ring(t => point(s,rad*Math.cos(t),center+rad*Math.sin(t),z));
    join(disc(2.1,-1),disc(2.1,1),0xa63c26);
    for (const face of [-1,1]) {
      join(disc(2.1,face),disc(1.8,1.22*face),0xffbd24);
      join(disc(1.8,1.22*face),disc(1.67,1.16*face),ICING);
      join(disc(1.67,1.16*face),disc(0,1.16*face),0xb20e44);
      const star = i => {
        const a = i*Math.PI/5, d = i%2 ? .77 : 1.54;
        return point(s,d*Math.sin(a),center+d*Math.cos(a),1.2*face);
      };
      const tip = point(s,0,center,1.75*face);
      for (let i=0;i<10;i++) deco.quad(star(i),star(i+1),tip,tip,i%2 ? 0xffba0c : 0xffef77);
    }
    for (const side of [-1, 1]) {
      // Šňůra vlaječek ze stran k medailonu. Nejméně 7 m nad silnicí.
      const cord = t => point(s, side*radius*.90*t, 11.6 - 3.2*t - 1.15*Math.sin(Math.PI*t), 0);
      for (let i=0; i<8; i++) {
        const a = cord(i/8), b = cord((i+1)/8);
        deco.quad(a,b,up(b,.09),up(a,.09),CHOCO);
        const tip = up(mix(a,b,.5),-.95);
        deco.quad(mix(a,b,.08),mix(a,b,.92),tip,tip,[0xffbd18,0xed205b,0x12cabc,ICING][i%4]);
      }
      // Perníkový pilíř sahá pod terén a nahoře podepírá i kraj mostovky.
      const [x, y0, z] = point(s, radius * side, 0);
      const bottom = track.terrainH(x, z) - y0 - 3;
      let foot;
      for (const [y, width, color] of [[bottom,1.8,GINGER],[-2,1.5,GINGER],[-1.2,2.4,CHOCO],
          [-0.55,2.4,0xfac25f],[-0.4,1.3,CHOCO],[0.5,1.3,CHOCO],[0.75,1.38,0xffbd30],
          [1,1.15,0xffe079],[3.3,1.05,0x098887],[3.7,1.28,0xffb320],[4.6,1.28,0xffdf6b]]) {
        const section = ring(t => point(s, radius * side + width*Math.cos(t), y, width*Math.sin(t)));
        if (foot) join(foot, section, color);
        foot = section;
      }
    }
  }
  for (const side of [-1, 1]) {
    let prev;
    for (let i = 0; i <= 32; i++) {
      const t = i / 32, s = start + t * (end - start);
      const x = side * (r.hw[r.index(s)] + 1.5), y = 1.4 + 11 * (t - 0.5) ** 2;
      const section = ring(a => point(s, x + 0.18*Math.cos(a), y + 0.18*Math.sin(a)));
      if (prev) join(prev, section, 0xffb329);
      prev = section;
      if (i % 2 || !i || i === 32) continue;
      const post = h => ring(a => point(s, x + 0.11*Math.cos(a), h, 0.11*Math.sin(a)));
      join(post(-0.3), post(y), ICING);
      join(ring(a => point(s, x, -0.3 + 0.11*Math.sin(a), 0.11*Math.cos(a))), ring(a => point(s, x - side*1.6, -0.3 + 0.11*Math.sin(a), 0.11*Math.cos(a))), CHOCO);
    }
  }
}

// Směrovky na vnějším okraji oblouku. Kladné x míří dovnitř zatáčky.
function bendMarkers(track, deco) {
  const r = track.main;
  let next = 0;
  for (let i = 0; i < r.n; i++) {
    if (r.s[i] < next || r.bridge[i] || r.gap[i] || r.drop[i] || r.deco[i]) continue;
    const a = r.at(r.s[i] - 10, 0, {}), b = r.at(r.s[i] + 10, 0, {});
    const turn = a.tx*b.tz - a.tz*b.tx;
    if (Math.abs(turn) < .32) continue;
    const side = -Math.sign(turn);
    if ((side < 0 ? r.eL : r.eR)[i] === EDGE.wall) continue;
    const base = edgeP(r, i, side, 2.8);
    // Odstup i od protější části hlavní trati, křižovatek a zkratek.
    const blocked = track.ribs.some(o => o.px.some((x, k) => {
      const ds = Math.abs(r.s[i] - o.s[k]);
      if (o === r && Math.min(ds, r.len - ds) < 14) return false;
      return Math.abs(o.py[k] - base[1]) < 5 &&
        (x-base[0])**2 + (o.pz[k]-base[2])**2 < (o.hw[k]+4)**2;
    }));
    if (blocked) continue;
    const ground = track.terrainH(base[0], base[2]);
    if (ground > base[1] + .8 || ground < base[1] - 3) continue;
    const p = (x, y, z = 0) => [base[0] - side*x*r.rx[i] - z*r.tx[i], base[1]+y,
      base[2] - side*x*r.rz[i] - z*r.tz[i]];
    const rect = (w, lo, hi, z, color) => deco.quad(p(-w,lo,z),p(w,lo,z),p(w,hi,z),p(-w,hi,z),color);
    rect(.15, ground-base[1]-.3, 1.5, 0, CHOCO);
    rect(1.48, 1, 2.95, .04, ICING);
    rect(1.36, 1.12, 2.83, .09, 0x502142);
    for (const x of [-1.12, -.04]) for (const dy of [-.65,.65]) {
      deco.quad(p(x,2+dy,.14),p(x+.56,2+dy,.14),p(x+1.12,2,.14),p(x+.56,2,.14),0xffcf39);
    }
    next = r.s[i] + 17;
  }
}

// Portál je zasazený do čela masivu. Nad skálou vykukuje perníková
// kočka, ve spirále hlídá vjezd sova s očima ze dvou velkých bonbonů.
function tunnelGuardian(track, group, mat, mint) {
  const r = track.main, i = r.deco.indexOf(DECO.tunnel);
  if (i < 0) return;
  const parts = [], color = new THREE.Color();
  const add = (g,c,x,y,z) => {
    g.translate(x,y,z);
    color.set(c);
    const colors = new Float32Array(g.attributes.position.count*3);
    for (let k=0;k<colors.length;k+=3) color.toArray(colors,k);
    g.setAttribute('color',new THREE.BufferAttribute(colors,3));
    parts.push({geo:g,k:0});
  };
  const oval = (x,y,z,w,h,d,c) => add(new THREE.SphereGeometry(1,20,12).scale(w,h,d),c,x,y,z);
  const gold = 0xffb52b, dark = 0x321633, coat = mint ? 0x247582 : 0xbc5026;
  oval(0,17,1,16,8.5,4,coat);
  for (const side of [-1,1]) {
    const x = side*6.2;
    oval(side*(r.hw[i]+3.95),7,.6,3.8,8,2.4,coat);
    add(new THREE.ConeGeometry(4.6,9,5).rotateZ(-side*.35),coat,side*10,24,1);
    add(new THREE.ConeGeometry(2.6,6,5).rotateZ(-side*.35),mint?gold:0xff9c86,side*10,24,3);
    oval(x,17,4.2,5.1,5,1.9,mint?gold:ICING);
    oval(x,17,5.4,4.4,4.2,1.5,ICING);
    oval(x,17,6.6,2.65,3,1,mint?0x009baf:0x9aca37);
    oval(x,17,7,1.85,2.4,1,dark);
    oval(x-.64,18.1,7.92,.67,.67,.28,SUGAR);
    oval(x+.58,16.25,8,.27,.27,.16,SUGAR);
    oval(side*10,11.6,3,2.2,1.2,1,0xff7992);
    if (!mint) {
      for (let j=-1;j<=1;j++) add(new THREE.CylinderGeometry(.19,.12,10,6)
        .rotateZ(Math.PI/2+j*side*.17),ICING,side*13,10.8+j,4);
      add(new THREE.ConeGeometry(.9,2,8).rotateZ(Math.PI),ICING,side*5,8.4,2);
    }
  }
  if (mint) add(new THREE.OctahedronGeometry(2.6).scale(1,1.25,1),gold,0,13,5.2);
  else {
    oval(-2,11.5,4.3,3.6,2.2,1.7,ICING);
    oval(2,11.5,4.3,3.6,2.2,1.7,ICING);
    oval(0,13,6,1.7,1.1,1,0xe9325a);
  }
  const mesh = new THREE.Mesh(project(mergeParts(parts),3),mat);
  for (const {geo} of parts) geo.dispose();
  mesh.position.set(r.px[i],r.py[i],r.pz[i]);
  mesh.rotation.y = Math.atan2(-r.tx[i],-r.tz[i]);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
}

// Klenba je samostatná od povrchu vozovky. Vnější plášť se na obou
// stranách zanořuje do terénu, takže na střeše nevznikne další jízdní pás.
function cavern(r, i, j, side, shell, lights, mint) {
  const lip = mint ? 0x37eddd : 0xffb632;
  const rock = mint ? 0x49244c : 0x793523;
  const vein = mint ? 0x8e416c : 0xb45a31;
  const start = r.deco[(i+r.n-1)%r.n] !== DECO.tunnel;
  const end = r.deco[j] !== DECO.tunnel;
  // Body v řezu tunelem, od paty stěny přes strop až po vnější úpatí.
  const section = k => {
    const w = r.hw[k], wave = Math.sin(k*.31), peak = 20 + 3*wave + 1.5*Math.sin(k*.8);
    const at = (x,h) => edgeP(r,k,side,x-w,h);
    return [at(w,-.6),at(w,3.8),at(w*.86,6.4),at(w*.52,8),at(0,8.7),
      at(0,peak),at(w*.95,peak-3+side*wave),at(w+5,10+wave),at(w+9,-5)];
  };
  const a = section(i), b = section(j);
  const shades = [rock,vein,rock,0x331937,0,vein,rock,vein];
  for (let k=0;k<8;k++) {
    if (k===4) continue;
    shell.quad(a[k],b[k],b[k+1],a[k+1],shades[k],.91+.09*Math.sin(i*.88));
  }
  // Kazety z lité čokolády s vystouplým rámečkem kopírují stěnu i v zatáčkách.
  if(i%6!==0&&!start&&!end){
    const point=(u,y,d)=>mix(edgeP(r,i,side,-d,y),edgeP(r,j,side,-d,y),u);
    const rect=(u,y,d)=>[point(u,y,d),point(1-u,y,d),point(1-u,3.57-y,d),point(u,3.57-y,d)];
    const rim=rect(.045,.76,.025),face=rect(.105,.95,.13);
    for(let k=0;k<4;k++){
      const l=(k+1)%4;
      shell.quad(rim[k],rim[l],face[l],face[k],k===0?0x522536:vein);
    }
    shell.quad(...face,rock);
    if(i%3===1){
      for(const sign of [-1,1]){
        const y=1.79,mid=point(.5,y,.16);
        lights.quad(point(.27,y,.16),point(.5,y+sign*.56,.16),point(.73,y,.16),mid,sign>0?lip:0xffe6ac);
      }
    }
  }
  // Oblouky a světelné pásky kopírují klopení, nikde nezasahují do stopy.
  for (const [h,thick,c] of [[.42,.15,lip],[3,.08,0xffe6ac]]) {
    const p = (k,y) => edgeP(r,k,side,-.16,y);
    lights.quad(p(i,h),p(j,h),p(j,h+thick),p(i,h+thick),c);
  }
  if (i%6===3) {
    // Fasetované cukrové krápníky v mezerách mezi žebry.
    for (const f of [.18,.52,.84]) {
      const base = mix(mix(a[2],a[3],f),mix(b[2],b[3],f),.5);
      const tip = up(mix(base,a[4],.09),-1.6-.8*Math.sin(i+f*7));
      const rim = t => [base[0]+.72*Math.cos(t),base[1]+.28,base[2]+.72*Math.sin(t)];
      for (let m=0;m<5;m++) {
        const p = rim(m*Math.PI*.4), q = rim((m+1)*Math.PI*.4);
        lights.quad(p,q,tip,tip,mint ? [0x39b6d2,0xabfaf8,0x9275ed][m%3] : [0xfe8a18,0xffd24b,0xfff0a2][m%3]);
      }
    }
  }
  if (start || end) {
    const face = start ? a : b;
    for (let k=0;k<4;k++) shell.quad(face[k],face[k+1],face[7-k],face[8-k],k%2?rock:vein);
  }
  if (start || end || i%6===0) {
    const rib = (p,k) => {
      const t = k<2 ? .045 : .022;
      return up(mix(p[k],p[4],t),k<2 ? -.43 : -.38);
    };
    for(let k=0;k<4;k++) {
      const p=rib(a,k), q=rib(a,k+1), u=rib(b,k), v=rib(b,k+1);
      const tint = start||end ? 0xffb630 : 0x985673;
      shell.quad(a[k],a[k+1],q,p,tint);
      shell.quad(b[k],b[k+1],v,u,tint);
      shell.quad(p,q,v,u,tint);
      const inset = (x,y,t) => up(mix(mix(x,y,t),mix(a[4],b[4],t),.012),-.12);
      lights.quad(inset(p,u,.39),inset(q,v,.39),inset(q,v,.61),inset(p,u,.61),lip);
    }
  }
}

export function buildTrack(track, quality, tex = {}) {
  if(track.id==='pendrekova-propast')return buildAbyss(track,quality,Quads,tex,Assets.models);
  if(track.id==='duhovy-cukrovar')return buildSugarWorks(track,quality,tex);
  if(track.id==='pulnocni-symfonie')return buildSymphony(track,quality,tex);
  if(track.id==='limonadova-velryba')return buildWhaleBay(track,quality,tex,Assets.models);
  if(track.id==='pendrekova-jeskyne')return buildCavern(track,quality,Quads,tex,Assets.models.geoda,Assets.models.masiv,Assets.models.bridlice);
  const TH = themeOf(track), HC = new THREE.Color(), patchColors = TH.patches.map(c=>new THREE.Color(c));
  const landscape=styleOf(track.id), strataColor=new THREE.Color(landscape.colors[2]);   // téma trati (barvy krajiny, hladiny a domů)
  const wav = (n) => 0.14 * Math.sin(n * 0.83) + 0.07 * Math.sin(n * 2.1);   // ručně stříkaný krém: linka se mírně vlní
  const group = new THREE.Group();
  const mat = finishMaterial('glaze',quality,.16);
  const lanes = [], spans = [], spansB = [], roofs = [], roofsB = [], vault = tunnelTheme(track.id), look = roadStyle(track.id), clock = { value: 0 };   // spans = vzdálenost od osy silnice (m)
  const pastry={
    'bonbonove-mesto':0xf4afba,'cokoladova-sopka':0xbc7158,'cokoladova-spirala':0xc4765b,
    'cokoladovy-kanon':0xd38c60,'cukrova-hora':0xabc9ed,'cukrova-vata':0xe1b4ef,
    'karamelove-terasy':0xe79a4d,'malinovy-motyl':0xf18a9a,'pernikove-mestecko':0xd69050,
    'piskotova-louka':0xffce73,'zkusebni':0xf2bc82
  }[track.id]||0xecad66;
  const extension=track.def.extension;
  const classic = look ? look.dough[0] : track.id === 'cokoladova-spirala' ? 0xc4765b : 0xecad66, longer = look ? look.dough[1] : pastry;
  const BRANCH_COL = new THREE.Color(roadStyle(track.id)?.dough[0] ?? (track.id === 'cokoladova-spirala' ? 0xc4765b : 0xecad66)).multiplyScalar(.94).getHex();   // odstín středu hlavní silnice
  const road = new Quads(), roadB = new Quads(), lanesB = [], plain = Array.from({length:5},()=>new Quads()), plainB = Array.from({length:5},()=>new Quads()), deco = new Quads(), ginger = new Quads(), waffle = new Quads();   // ginger = perník (domy), waffle = oplatkový plot
  const grotto = track.id === 'zkusebni' || track.id === 'cokoladova-spirala';
  const shell = new Quads(), lights = new Quads();
  bendMarkers(track, deco);
  if (track.id === 'zkusebni') {
    const arches = new Quads();
    candyBridge(track, arches, quality === 'low');
    const bridge = arches.mesh(finishMaterial('ginger',quality,.08));
    project(bridge.geometry,3);
    bridge.castShadow = bridge.receiveShadow = true;
    group.add(bridge);
  }
  // leží bod okraje pásu `own` uvnitř jiné silnice? (křižovatky: tam se linky krému nekreslí)
  // bod leží přímo na jiné silnici (odbočka, souběžná cesta): obrubník by se se silnicí překrýval
  const CELL = 24, cells = new Map();   // mřížka úseků silnic: test bodu prochází jen blízké úseky
  for (const o of track.ribs) { if (o.ramp) continue; for (let k = 0; k < o.segs; k++) { if (o.gap[k]) continue; const j = (k + 1) % o.n, R = Math.max(o.hw[k], o.hw[j]) + 0.5;
    const x0 = Math.floor((Math.min(o.px[k], o.px[j]) - R) / CELL), x1 = Math.floor((Math.max(o.px[k], o.px[j]) + R) / CELL), z0 = Math.floor((Math.min(o.pz[k], o.pz[j]) - R) / CELL), z1 = Math.floor((Math.max(o.pz[k], o.pz[j]) + R) / CELL);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const key = x * 4096 + z; let c = cells.get(key); if (!c) cells.set(key, c = []); c.push(o, k); } } }
  const onRoad = (own, p, tol = 0) => {
    const c = cells.get(Math.floor(p[0] / CELL) * 4096 + Math.floor(p[2] / CELL)); if (!c) return false;
    for (let q = 0; q < c.length; q += 2) { const o = c[q]; if (o === own) continue; const k = c[q + 1], j = (k + 1) % o.n, ax = o.px[k], az = o.pz[k], bx = o.px[j] - ax, bz = o.pz[j] - az;
      const u = Math.min(1, Math.max(0, ((p[0] - ax) * bx + (p[2] - az) * bz) / (bx * bx + bz * bz || 1))), dx = p[0] - ax - bx * u, dz = p[2] - az - bz * u, hw = o.hw[k] + (o.hw[j] - o.hw[k]) * u + tol;
      if (dx * dx + dz * dz < hw * hw && Math.abs(o.py[k] + (o.py[j] - o.py[k]) * u - p[1]) < 1.5) return true; }
    return false;
  };
  const openCache = new Map();   // leží okrajový bod uzlu na jiné silnici? (ústí odbočky, křižovatka)
  const open = (r, n, side) => { let c = openCache.get(r); if (!c) openCache.set(r, c = [new Int8Array(r.n).fill(-1), new Int8Array(r.n).fill(-1)]); const t = c[side < 0 ? 0 : 1]; if (t[n] < 0) t[n] = onRoad(r, edgeP(r, n, side)) ? 1 : 0; return t[n] === 1; };
  const mainSCache = new Map();
  const mainS = (r, n) => { let c = mainSCache.get(r); if (!c) mainSCache.set(r, c = new Float64Array(r.n).fill(NaN)); if (c[n] !== c[n]) c[n] = track.nearestMain(r.px[n], r.py[n], r.pz[n]); return c[n]; };
  const inRoad = (own, p) => {
    for (const o of track.ribs) { if (o === own || o.ramp) continue; for (let k = 0; k < o.n; k += 2) { const dx = o.px[k] - p[0], dz = o.pz[k] - p[2]; if (dx * dx + dz * dz < (o.hw[k] + 1) * (o.hw[k] + 1) && Math.abs(o.py[k] - p[1]) < 3) return true; } }
    return false;
  };
  // Perníkové domy z modelů (assets/models/dum1–3.glb, tools/blender/domy.py): jeden dům na čtveřici úseků, kde dům
  // stojí na všech čtyřech; osamocené úseky se kreslí z plošek níže.
  // Mezi cukrárnami zůstává každý třetí dům původní.
  const HG = TH.houseModels.map((name,i) => {
    const parts=i===2 && modelParts(name);
    if(parts && (!name.startsWith('mdum') || Assets.models[name+'-t']))return boxUV(mergeParts(parts),2.5);   // UV pro malovanou omítku
    return boxUV(patisserie(i%2, name.startsWith('mdum'), quality==='low'),2.5);
  });
  // další stavby z modelů (tools/blender/trat.py): díl plotu, portál tunelu, startovní brána, zábradlí rampy
  const GEO = (n) => { let g = null; if (Assets.models[n]) Assets.models[n].traverse((o) => { if (o.isMesh && !g) g = o.geometry; }); return g; };
  const MG = { plot: GEO('plot'), portal: GEO('portal'), zebro: GEO('tunel-zebro'), sloup: GEO('brana-sloup'), pas: GEO('brana-pas'), bok: GEO('rampa-bok') }, insts = new Map();
  const basis = (o, X, Y, Z) => new THREE.Matrix4().set(X[0], Y[0], Z[0], o[0], X[1], Y[1], Z[1], o[1], X[2], Y[2], Z[2], o[2], 0, 0, 0, 1);
  const addInst = (name, M, color = 0xffffff) => {
    const key = name + ':' + Math.floor(M.elements[12] / 90) + ':' + Math.floor(M.elements[14] / 90);
    let t = insts.get(key); if (!t) insts.set(key, t = { name, m: [], c: [] }); t.m.push(M); t.c.push(color);
  };
  const houseModel = HG.some(Boolean), modeled = new Set(), houses = new Map();
  if (houseModel) for (const r of track.ribs) for (const side of [-1, 1]) {
    const hs = side < 0 ? r.hL : r.hR;
    // souvislá řada úseků s domy se rozdělí na domy po zhruba čtyřech úsecích (2–5), aby nezbývaly holé kvádry; osamocený úsek zůstává z plošek
    for (let k = 0; k < r.segs;) {
      if (!hs[k]) { k++; continue; }
      let L = 1; while (k + L < r.segs && hs[k + L]) L++;
      const g = Math.max(1, Math.round(L / 4));
      for (let j = 0; j < g && L > 1; j++) {
        const a = k + Math.round(j * L / g), e = k + Math.round((j + 1) * L / g), cnt = e - a;
        const p0 = edgeP(r, a, side), p1 = edgeP(r, e % r.n, side), len = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]), mi = (a + (cnt >> 1)) % r.n;
        const ol = Math.hypot(r.rx[mi], r.rz[mi]) || 1, sx = Math.min(1.35, len / 8.1);
        // Čelo domu leží na spojnici krajních bodů okraje (kde se silnice rozšiřuje, není rovnoběžná s osou) a míří
        // k silnici. Na vnější straně zatáčky se dům odsune o prohnutí okraje, aby čelo nikde nezasáhlo do vozovky.
        let zx = -(p1[2] - p0[2]) / (len || 1), zz = (p1[0] - p0[0]) / (len || 1);
        if (len < 0.5 || zx * -side * r.rx[mi] + zz * -side * r.rz[mi] < 0) { zx = -zx; zz = -zz; }
        if (len < 0.5) { zx = -side * r.rx[mi] / ol; zz = -side * r.rz[mi] / ol; }
        let back = 0; for (let q = a + 1; q < e; q++) { const pq = edgeP(r, q % r.n, side); back = Math.max(back, (p0[0] - pq[0]) * zx + (p0[2] - pq[2]) * zz); }
        const M = new THREE.Matrix4().set(zz * sx, 0, zx, (p0[0] + p1[0]) / 2 - zx * back, 0, 1, 0, Math.min(p0[1], p1[1]), -zx * sx, 0, zz, (p0[2] + p1[2]) / 2 - zz * back, 0, 0, 0, 1);
        let v = (a * 7 + (side > 0 ? 1 : 0) + r.id * 3 + j) % 3;
        if (!HG[v]) v = HG.findIndex(Boolean);
        const key = v + ':' + Math.floor(p0[0] / 90) + ':' + Math.floor(p0[2] / 90);
        let t = houses.get(key); if (!t) houses.set(key, t = { v, m: [] }); t.m.push(M);
        for (let q = a; q < e; q++) modeled.add(r.id * 2e5 + side * (q + 1));
      }
      k += L;
    }
  }
  const shades = []; group.userData.shade = light => { for (const f of shades) f(light); };   // kusy v dosahu mapy stínů
  if (houses.size) {
    const hm = HG.map(g=>tintMat(quality !== 'low', track.def?.theme === 'mesto' ? 'cream' : 'house',
      g?.attributes.uv?sceneryMap('wall'):null,track.id==='bonbonove-mesto')), far = HG.map(g => g && distantHouse(g)), batches = [];
    group.userData.houseLOD = (camera,level=0) => {
      const budget=detailBudget(level);
      for (const {im, distant, outline} of batches) {
        const d = camera.position.distanceTo(im.boundingSphere.center) - im.boundingSphere.radius;
        im.visible = d < (quality === 'low' ? 65 : 115)*budget.house;
        distant.visible = !im.visible;
        if (outline) outline.visible = im.visible && d < 56*budget.outline;
      }
    };
    for (const t of houses.values()) {
      const im = new THREE.InstancedMesh(HG[t.v], hm[t.v], t.m.length); t.m.forEach((M, n) => { im.setMatrixAt(n, M); im.setColorAt(n, HC.set(TH.houses[(n * 7 + t.v * 3) % TH.houses.length])); }); im.computeBoundingSphere(); im.castShadow = im.receiveShadow = true; group.add(im);
      const distant = new THREE.InstancedMesh(far[t.v],hm[t.v],im.count);
      distant.instanceMatrix = im.instanceMatrix;
      distant.instanceColor = im.instanceColor;
      distant.boundingSphere = im.boundingSphere;
      group.add(distant);
      let outline = null;
      if (quality === 'high') {
        outline = new THREE.InstancedMesh(HG[t.v],outlineMat(.019),im.count);
        outline.instanceMatrix = im.instanceMatrix;
        outline.boundingSphere = im.boundingSphere;
        group.add(outline);
      }
      batches.push({im,distant,outline});if(quality==='high')shades.push(shadowPieces(im));
    }
  }
  for (const r of track.ribs) for (let i = 0; i < r.segs; i++) {
    if (r.gap[i]) continue;   // mezera: silnice tu chybí
    const j = (i + 1) % r.n, stripe = (i >> 1) % 2;
    const a = edgeP(r, i, -1), b = edgeP(r, i, 1), c = edgeP(r, j, 1), d = edgeP(r, j, -1);
    // silnice zkratky leží ve srovnaném překryvu na hlavní trati: díl celý na hlavní silnici se nekreslí, ostatní
    // jsou o 2 cm níž a s posunem hloubky dozadu (plainB), takže v překryvu je vždy vidět hlavní silnice
    const hidden = r.kind === 'branch' && onRoad(r, a) && onRoad(r, b) && onRoad(r, c) && onRoad(r, d);
    if (r.kind === 'branch') for (const p of [a, b, c, d]) p[1] -= 0.02;
    // rampa je růžová, rampa pro plachtění modrá s bílými pruhy
    if ((r === track.main || r.kind === 'branch') && !r.ramp && r.surf[i] === 0) {
      if (hidden) continue;
      // Propečený okraj piškotu, světlejší střed. Stejná výška a průběžné UV. Zkratka vypadá stejně jako hlavní
      // trať. Kde okraj leží na jiné silnici (ústí odbočky), tmavá kůrka se nekreslí: povrchy na sebe navazují.
      const br = r.kind === 'branch', Q = br ? roadB : road, LN = br ? lanesB : lanes, SP = br ? spansB : spans, RF = br ? roofsB : roofs;
      const oL = [open(r, i, -1), open(r, j, -1)], oR = [open(r, i, 1), open(r, j, 1)];
      const ms = br ? (r.ms0 + r.s[i] / r.len * (r.ms1 - r.ms0)) % track.len : r.s[i];
      const s0 = br ? ms : r.s[i], s1 = br ? ms + (r.s[i + 1] - r.s[i]) * (r.ms1 - r.ms0) / r.len : j ? r.s[j] : r.len;
      // barva těsta odbočky podle nejbližšího místa hlavní trati (přechod barvy běží napříč oběma silnicemi)
      const inExt = br && extension ? [i, j].map((n) => { const v = mainS(r, n); return v >= extension.a && v < extension.b; }) : null;
      const strip = (l,h,left,right) => {
        Q.quad(mix(a,b,l),mix(a,b,h),mix(d,c,h),mix(d,c,l),0xffffff);
        const section = grotto && r.deco[i] === DECO.tunnel ? 2 : track.id==='bonbonove-mesto' && r.deco[i]===DECO.tunnel ? 1.4 : 1;
        // u otevřeného okraje se příčná souřadnice drží dál od kraje (stínování okraje v glaze.js slábne)
        const lane = (t, e) => Math.max(oL[e] ? -.55 : -1, Math.min(oR[e] ? .55 : 1, t*2-1));
        const sh = (v, t, e) => v < .9 && (t < .5 ? oL[e] : oR[e]) ? .93 : v;
        while (LN.length < Q.pos.length-18) LN.push(0);
        LN.push(lane(l,0),s0,section, lane(h,0),s0,section, lane(h,1),s1,section, lane(l,0),s0,section, lane(h,1),s1,section, lane(l,1),s1,section);
        while (SP.length < LN.length/3-6) SP.push(0);
        { const wi = r.hw[i], wj = r.hw[j], L = l*2-1, H = h*2-1; SP.push(L*wi, H*wi, H*wj, L*wi, H*wj, L*wj); }
        while (RF.length < SP.length-6) RF.push(0);
        { const T = (n) => vault && r.deco[(n + r.n) % r.n] === DECO.tunnel ? 1 : 0, f0 = T(i) && T(i - 1), f1 = T(i) && T(i + 1); RF.push(f0, f0, f1, f0, f1, f1); }
        let offset = Q.col.length-18;
        for (const [shade, e] of [[sh(left,l,0),0],[sh(right,h,0),0],[sh(right,h,1),1],[sh(left,l,0),0],[sh(right,h,1),1],[sh(left,l,1),1]]) {
          const inCave = grotto && r.deco[i] === DECO.tunnel;
          C.set(inCave ? 0x583865 : extension && (br ? inExt[e] : ms>=extension.a && ms<extension.b) ? longer : classic).multiplyScalar(shade*(stripe && !look ? .98 : 1));
          C.toArray(Q.col,offset);
          offset+=3;
        }
      };
      // Tmavá kůrka, světlé těsto a dvě jemně vyšlapané stopy. Bez překrývání ploch.
      strip(0,.09,.43,.93);
      if (quality === 'low') strip(.09,.91,.93,.93);
      else {
        strip(.09,.29,.93,1.08); strip(.29,.39,1.08,.94);
        strip(.39,.61,.94,.94);
        strip(.61,.71,.94,1.08); strip(.71,.91,1.08,.93);
      }
      strip(.91,1,.93,.43);
      // U otevřeného okraje (ústí odbočky) zavřít spáru mezi silnicemi svislým lemem, aby jí nebylo vidět skrz.
      for (const [e0, e1, o] of [[a, d, oL], [b, c, oR]]) if (o[0] || o[1]) {
        const lo0 = [e0[0], e0[1] - 0.3, e0[2]], lo1 = [e1[0], e1[1] - 0.3, e1[2]], u = e0 === a ? -.55 : .55;
        for (const quad of [[e0, e1, lo1, lo0], [e1, e0, lo0, lo1]]) {
          Q.quad(...quad, 0xffffff); while (LN.length < Q.pos.length-18) LN.push(0);
          const ss = quad[0] === e0 ? [s0, s1, s1, s0, s1, s0] : [s1, s0, s0, s1, s0, s1]; for (const sv of ss) LN.push(u, sv, 1);
          C.set(extension && ms>=extension.a && ms<extension.b ? longer : classic).multiplyScalar(.93);
          for (let q = 0, off = Q.col.length-18; q < 6; q++, off += 3) C.toArray(Q.col, off);
        }
      }
    } else if (!hidden) (r.ramp ? plain[r.glide ? 1 : 4] : r.kind === 'branch' ? plainB[r.surf[i]] : r.surf[i] !== 0 ? plain[r.surf[i]] : road).quad(a, b, c, d, r.glide ? (i % 2 ? 0xffffff : 0x7fd0ff) : r.ramp ? (i % 2 ? 0xffb3cb : 0xff7fa8) : r.kind === 'branch' && r.surf[i] === 0 ? BRANCH_COL : SURF_COL[r.surf[i]], stripe ? 0.98 : 1);   // díry v piškotu jen na piškotu
    if (r.ramp) {   // boky rampy až k silnici
      const y0 = r.py[0] - 0.1, side = r.glide ? 0x4fa8e0 : 0xe0608c;
      deco.quad([a[0], y0, a[2]], [d[0], y0, d[2]], d, a, side); deco.quad(b, c, [c[0], y0, c[2]], [b[0], y0, b[2]], side);
      if (i === r.segs - 1) deco.quad(d, c, [c[0], y0, c[2]], [d[0], y0, d[2]], r.glide ? 0x3b8fc8 : 0xc94f7a);
      if (MG.bok) for (const [e0, e1] of [[a, d], [b, c]]) {   // zábradlí z pruhovaných válců
        const Z = [e1[0] - e0[0], e1[1] - e0[1], e1[2] - e0[2]], l = Math.hypot(Z[0], Z[2]) || 1;
        addInst('bok', basis([e0[0], e0[1] + 0.1, e0[2]], [Z[2] / l, 0, -Z[0] / l], [0, 1, 0], Z), i % 2 ? 0xffffff : r.glide ? 0x4fa8e0 : 0xff5f93);
      }
    }
    // čelo desky na okraji mezery
    if (i > 0 && r.gap[i - 1]) deco.quad(a, b, up(b, -0.7), up(a, -0.7), 0xc9a36a, 0.75);
    if (i + 1 < r.segs && r.gap[i + 1]) deco.quad(d, c, up(c, -0.7), up(d, -0.7), 0xc9a36a, 0.75);
    for (const side of [-1, 1]) {
      const e = side < 0 ? r.eL[i] : r.eR[i], p0 = edgeP(r, i, side), p1 = edgeP(r, j, side);
      const hs = side < 0 ? r.hL : r.hR;   // kde dům opravdu stojí (kde by zasahoval do jiné silnice, zůstává jen plot)
      if (hs[i] && modeled.has(r.id * 2e5 + side * (i + 1))) { /* dům je model */ } else if (hs[i]) {
        // řada perníkových domů: čelo stojí přesně na hraně silnice (tam je i stěna pro simulaci), dům po 4 úsecích
        const k = i - (i % 4), hgt = 4.2 + ((k * 7 + (side > 0 ? 3 : 0)) % 5) * 0.5, o0 = edgeP(r, i, side, HOUSE), o1 = edgeP(r, j, side, HOUSE);
        const style = (k / 4 + r.id + (side > 0 ? 1 : 0)) % 3;
        const roof = [0xfff0db,0xf5a4c6,0xa36a46][style];
        const wall = [0xb5713a,0xc17c47,0xa96638][style];
        ginger.quad(p0,p1,up(p1,hgt),up(p0,hgt),wall);
        ginger.quad(o0,o1,up(o1,hgt),up(o0,hgt),wall,.88);
        const m0 = up(mix(p0,o0,.5),hgt+2), m1 = up(mix(p1,o1,.5),hgt+2);
        // Každý úsek má vlastní okenní detail, krajní štít je také uzavřený.
        const panel = (a,b,inner,door=false) => {
          const mid = mix(a,b,.5), l = Math.hypot(mid[0]-inner[0],mid[2]-inner[2]) || 1;
          const nx=(mid[0]-inner[0])/l,nz=(mid[2]-inner[2])/l;
          const p=(u,y,o)=>{const t=up(mix(a,b,u),y);t[0]+=nx*o;t[2]+=nz*o;return t;};
          const q=(u,v,y,z,o,color)=>deco.quad(p(u,y,o),p(v,y,o),p(v,z,o),p(u,z,o),color);
          q(0,1,.15,.42,.045,CHOCO);q(0,1,hgt-.38,hgt-.16,.06,ICING);
          if(door){
            q(.12,.88,.42,2.75,.07,ICING);q(.20,.80,.42,2.59,.10,0x9b5435);
            q(.26,.74,1.51,2.36,.13,0x8fd4da);q(.64,.74,1.02,1.13,.14,0xffd26e);
          }else{
            q(.11,.89,1.25,2.85,.06,ICING);q(.2,.8,1.43,2.65,.10,0x52849b);
            q(.24,.76,1.50,2.58,.13,0x9fdae6);
            q(.47,.53,1.5,2.58,.15,ICING);q(.24,.76,1.99,2.06,.15,ICING);
            q(.08,.92,1.18,1.34,.12,0xffc7cf);
          }
          for(let n=0;n<3;n++){
            const t=(n+.5)/3, h=hgt-.20, drip=.24+.13*Math.sin(i+n);
            q(t-.06,t+.06,h-drip,h+.04,.07,[0xffb4c9,ICING,0xffd16a][n]);
          }
        };
        panel(p0,p1,mix(o0,o1,.5),i%4===1);
        panel(o0,o1,mix(p0,p1,.5));
        const end=(a,b,m,inside)=>{
          ginger.quad(a,b,up(b,hgt),up(a,hgt),wall,.9);
          ginger.quad(up(a,hgt),up(b,hgt),m,m,wall,.92);
          const center=mix(a,b,.5);
          panel(a,center,inside);panel(center,b,inside);
        };
        if(i%4===0||!hs[i-1])end(p0,o0,m0,mix(p1,o1,.5));
        if(i%4===3||j>=r.segs||!hs[j])end(p1,o1,m1,mix(p0,o0,.5));
        // Krémová střecha s vystouplými oplatkovými řadami.
        for(const [a,b] of [[p0,p1],[o0,o1]]){
          const a0=up(a,hgt),b0=up(b,hgt);
          deco.quad(a0,b0,m1,m0,roof);
          for(let t=0;t<3;t++){
            const u=t/3, v=u+.055;
            deco.quad(up(mix(a0,m0,u),.035),up(mix(b0,m1,u),.035),
              up(mix(b0,m1,v),.035),up(mix(a0,m0,v),.035),ICING);
          }
        }
      } else if (e === EDGE.wall && r.deco[i] === DECO.tunnel) {
        if (grotto) {
          cavern(r,i,j,side,shell,lights,track.id === 'cokoladova-spirala');
          continue;
        }
        // tunel: stěna a polovina klenby z každé strany (střed klenby je nad osou silnice)
        const c0 = up([r.px[i], r.py[i], r.pz[i]], 6.2), c1 = up([r.px[j], r.py[j], r.pz[j]], 6.2), col = MG.zebro ? (stripe ? 0xf6cf86 : 0xf2c36e) : stripe ? 0xf7a8c4 : SPONGE;   // s žebry z modelu jsou stěny jednotně piškotové
        const k0 = up(mix(p0, c0, 0.3), 5.3 - (c0[1] - p0[1]) * 0.3), k1 = up(mix(p1, c1, 0.3), 5.3 - (c1[1] - p1[1]) * 0.3);
        if (!vault) { deco.quad(p0, p1, up(p1, 4), up(p0, 4), col); deco.quad(up(p0, 4), up(p1, 4), k1, k0, col, 0.95); deco.quad(k0, k1, c1, c0, col, 0.9); }   // tratě s vlastní klenbou staví tunely.js
        const ends = i === 0 || r.deco[i - 1] !== DECO.tunnel || r.deco[j] !== DECO.tunnel;
        if (MG.zebro && !vault && side < 0 && i % 3 === 1) { const tl = Math.hypot(r.tx[i], r.tz[i]) || 1, zx = r.tx[i] / tl, zz = r.tz[i] / tl, sx = (r.hw[i] + 0.6) / 8;   // žebra klenby po 6 m; nohy žeber jsou zpola ve stěně, do jízdního prostoru nezasahují
          addInst('zebro', basis([r.px[i], r.py[i], r.pz[i]], [zz * sx, 0, -zx * sx], [0, 1, 0], [zx, 0, zz])); }
        if (ends && MG.portal) {
          if (side < 0) { const out = r.deco[j] !== DECO.tunnel, n = out ? j : i, tl = Math.hypot(r.tx[n], r.tz[n]) || 1, zx = (out ? 1 : -1) * r.tx[n] / tl, zz = (out ? 1 : -1) * r.tz[n] / tl, sx = r.hw[n] / 8;
            addInst('portal', basis([r.px[n], r.py[n], r.pz[n]], [zz * sx, 0, -zx * sx], [0, 1, 0], [zx, 0, zz])); }
        } else if (ends) {   // obruba portálu
          const a = r.deco[j] !== DECO.tunnel ? p1 : p0, kk = r.deco[j] !== DECO.tunnel ? k1 : k0, cc = r.deco[j] !== DECO.tunnel ? c1 : c0, o = edgeP(r, r.deco[j] !== DECO.tunnel ? j : i, side, 1.2);
          deco.quad(a, o, up(o, 5), up(a, 4), ICING); deco.quad(up(a, 4), up(o, 5), up(mix(kk, o, 0.2), 1.3), kk, ICING); deco.quad(kk, up(mix(kk, o, 0.2), 1.3), up(cc, 1.2), cc, ICING);
        }
      } else if (e === EDGE.wall && MG.plot) {
        // oplatkový plot z modelu: jeden díl na úsek, líc k silnici
        const ol = Math.hypot(r.rx[i], r.rz[i]) || 1, Z = [-side * r.rx[i] / ol, 0, -side * r.rz[i] / ol];
        let o = p0, X = [(p1[0] - p0[0]) / 2, (p1[1] - p0[1]) / 2, (p1[2] - p0[2]) / 2];
        if (X[0] * Z[2] - X[2] * Z[0] < 0) { o = p1; X = [-X[0], -X[1], -X[2]]; }   // bez zrcadlení
        addInst('plot', basis(o, X, [0, 1, 0], Z));
      } else if (e === EDGE.wall) {
        // oplatkový plot: panel po dvou úsecích s mezerou, tloušťka 0,5 m (stěna pro simulaci je na vnitřní hraně)
        const q0 = edgeP(r, i, side, 0.5), q1 = edgeP(r, j, side, 0.5), W = 0xf0c27a, hh = 1.15;
        waffle.quad(p0, p1, up(p1, hh), up(p0, hh), W); waffle.quad(q1, q0, up(q0, hh), up(q1, hh), W, 0.85); waffle.quad(up(p0, hh), up(p1, hh), up(q1, hh), up(q0, hh), W, 1.05);
        if (i % 2 === 0) waffle.quad(q0, p0, up(p0, hh), up(q0, hh), W, 0.8); else waffle.quad(p1, q1, up(q1, hh), up(p1, hh), W, 0.8);
        deco.quad(up(p0, hh), up(p1, hh), up(mix(p1, q1, 0.5), hh + 0.12), up(mix(p0, q0, 0.5), hh + 0.12), ICING); deco.quad(up(mix(p0, q0, 0.5), hh + 0.12), up(mix(p1, q1, 0.5), hh + 0.12), up(q1, hh), up(q0, hh), ICING, 0.92);   // krém nahoře
      }
      // obrubníky se stavějí zvlášť jako souvislé pásy (curbs() níže)
      // most a násep: bok desky silnice
      if (r.bridge[i]) { const mid = mix(p0, p1, 0.5); let n = 0;   // bok mostu: šachovnice z čokoládové a máslové sušenky
        for (const [u0, u1] of [[p0, mid], [mid, p1]]) { for (let row = 0; row < 2; row++) deco.quad(up(u0, -0.55 * row), up(u1, -0.55 * row), up(u1, -0.55 * (row + 1)), up(u0, -0.55 * (row + 1)), (n + row + i) % 2 ? 0x6b3f22 : 0xf8e3b4, 0.95); n++; }
      } else if (r.drop[i]) deco.quad(p0, p1, up(p1, -0.7), up(p0, -0.7), 0xc9a36a, 0.85);
    }
    if (r.bridge[i]) road.quad(up(a, -0.7), up(d, -0.7), up(c, -0.7), up(b, -0.7), 0xc9a36a, 0.7);   // spodek mostu
  }
  // startovní čára a zrychlovací pásy leží těsně nad silnicí
  const A = {}, B = {}, m = track.main;
  // ---------- obrubníky ----------
  // Jeden profil pro celý okraj: u úseků s obrubníkem (EDGE.curb) leží 0,8 m vně hrany silnice, u otevřeného okraje
  // (EDGE.none) 0,8 m uvnitř (za hranou nemusí být zem). Staví se jako souvislé pásy. Kde okraj vstoupí na jinou
  // silnici (odbočka, křižovatka), pás končí přesně v průsečíku hran a se sousedním pásem druhé silnice sdílí
  // koncový řez (pokos), takže obrubník plynule přechází z jedné silnice na druhou. V klínu mezi rozbíhajícími se
  // silnicemi se obrubník zužuje na necelou polovinu mezery (špička ostrůvku). U mezery, stěny a na volném konci
  // se na délce jednoho úseku zužuje a snižuje do ztracena.
  {
    const W = 0.8, H = 0.16, PROF = [[0, 0], [0.25, 1], [0.75, 1], [1, 0]];   // [poloha napříč 0–1, podíl výšky]
    const lerp3 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    const all = [], crossEnds = [];
    for (const r of track.ribs) { if (r.ramp) continue; for (const side of [-1, 1]) {
      const es = side < 0 ? r.eL : r.eR, kind = (i) => r.gap[i] ? 0 : es[i] === EDGE.curb ? 1 : es[i] === EDGE.none ? -1 : 0;
      const edge = (i, t, out = 0) => { const j = (i + 1) % r.n; return t <= 0 ? edgeP(r, i, side, out) : t >= 1 ? edgeP(r, j, side, out) : lerp3(edgeP(r, i, side, out), edgeP(r, j, side, out), t); };
      // řez obrubníkem v místě (úsek i, poloha t), f = zúžení konce
      const station = (i, t, k, f) => {
        let w = W * f;
        if (k > 0 && w > 0) { let g = 1e9; for (let o = 0.1; o < 2.3 * W; o += 0.1) if (onRoad(r, edge(i, t, o))) { g = o - 0.1; break; } w = Math.min(w, 0.45 * g); }
        const q = w / W;
        return { pts: PROF.map(([o, h]) => { const e = edge(i, t, k > 0 ? o * w : (o - 1) * w); e[1] += 0.02 + h * (H - 0.02) * q; return e; }), seg: i, w };
      };
      // kusy pásu po úsecích: [úsek, t0, t1]; v úseku s jedním uzlem na jiné silnici se průsečík hledá půlením
      const pieces = [];
      for (let i = 0; i < r.segs; i++) { const k = kind(i); if (!k) { pieces.push(null); continue; } const j = (i + 1) % r.n, a = open(r, i, side), b = open(r, j, side);
        if (a && b) { pieces.push(null); continue; }
        if (!a && !b) { pieces.push([i, 0, 1, k]); continue; }
        let lo = 0, hi = 1; for (let q = 0; q < 12; q++) { const mid = (lo + hi) / 2; if (onRoad(r, edge(i, mid)) === a) lo = mid; else hi = mid; }
        pieces.push(a ? [i, hi, 1, k] : [i, 0, lo, k]); }
      // souvislé běhy
      const runs = []; let cur = null;
      const order = []; let start = 0;
      if (r.closed) { while (start < r.segs && pieces[start] && pieces[(start + r.segs - 1) % r.segs] && pieces[start][1] === 0 && pieces[(start + r.segs - 1) % r.segs][2] === 1 && pieces[start][3] === pieces[(start + r.segs - 1) % r.segs][3]) start++; }
      const loop = r.closed && start === r.segs;
      if (loop) start = 0;
      for (let c = 0; c < r.segs; c++) { const pc = pieces[(start + c) % r.segs];
        if (pc && cur && cur.k === pc[3] && pc[1] === 0 && cur.list[cur.list.length - 1][2] === 1 && (r.closed || pc[0] > cur.list[cur.list.length - 1][0])) cur.list.push(pc);
        else { cur = pc ? { k: pc[3], list: [pc] } : null; if (cur) runs.push(cur); } }
      for (const run of runs) {
        const L = run.list, first = L[0], last = L[L.length - 1], total = L.reduce((v, pc) => v + pc[2] - pc[1], 0);
        const c0 = !loop && first[1] > 0, c1 = !loop && last[2] < 1;   // konec v průsečíku s jinou silnicí
        if (!loop && total < (c0 || c1 ? 0.25 : 2)) continue;   // osamocený střípek
        const nodes = [];
        const add = (i, t, f, cross) => {
          const st = station(i, t, run.k, f);
          // překřížení vnější hrany v ostré zatáčce: uzel se přimkne k předchozímu
          if (nodes.length) { const pv = nodes[nodes.length - 1], n = (i + 1) % r.n, tx = r.px[n] - r.px[i], tz = r.pz[n] - r.pz[i]; for (let c = 0; c < 4; c++) if ((st.pts[c][0] - pv.pts[c][0]) * tx + (st.pts[c][2] - pv.pts[c][2]) * tz <= 0) st.pts[c] = [pv.pts[c][0], st.pts[c][1], pv.pts[c][2]]; }
          st.cross = cross; nodes.push(st); return st;
        };
        // volný konec pásu na konci odbočky (její čelo vyčnívá z hlavní silnice) se páruje stejně jako průsečík
        const h0 = !loop && !c0 && !r.closed && first[0] === 0 && first[1] === 0, h1 = !loop && !c1 && !r.closed && last[0] === r.segs - 1 && last[2] === 1;
        add(first[0], first[1], loop || c0 || h0 ? 1 : 0, c0);
        for (let q = 0; q < L.length; q++) { const endF = q === L.length - 1 && !loop && !c1 && !h1 ? 0 : 1; add(L[q][0], L[q][2], endF, q === L.length - 1 && c1); }
        const rec = { nodes, side, k: run.k, r };
        all.push(rec);
        if (c0 || h0) crossEnds.push({ rec, at: 0 }); if (c1 || h1) crossEnds.push({ rec, at: nodes.length - 1 });
      }
    } }
    // párování konců v průsečíku: společný pokosový řez; nespárovaný konec se zúží do ztracena
    const used = new Set(), run_edge = (k) => k > 0 ? 0 : 3;
    for (let a = 0; a < crossEnds.length; a++) { if (used.has(a)) continue; const A = crossEnds[a], na = A.rec.nodes[A.at]; let best = -1, bd = 3;
      for (let b = a + 1; b < crossEnds.length; b++) { if (used.has(b)) continue; const B = crossEnds[b]; if (B.rec.r === A.rec.r || B.rec.k !== A.rec.k) continue; const nb = B.rec.nodes[B.at], d = Math.hypot(na.pts[0][0] - nb.pts[0][0], na.pts[0][1] - nb.pts[0][1], na.pts[0][2] - nb.pts[0][2]); if (d < bd) { bd = d; best = b; } }
      if (best < 0) continue; used.add(a); used.add(best);
      const B = crossEnds[best], nb = B.rec.nodes[B.at], e = (n) => n.pts[run_edge(A.rec.k)], o = (n) => n.pts[3 - run_edge(A.rec.k)];
      const X = lerp3(e(na), e(nb), 0.5), da = [o(na)[0] - e(na)[0], o(na)[2] - e(na)[2]], db = [o(nb)[0] - e(nb)[0], o(nb)[2] - e(nb)[2]];
      const la = Math.hypot(...da), lb = Math.hypot(...db), w = (la + lb) / 2;
      if (la < 1e-4 || lb < 1e-4) { for (const n of [na, nb]) n.pts = n.pts.map(() => X.slice()); continue; }
      let bx = da[0] / la + db[0] / lb, bz = da[1] / la + db[1] / lb; const bl = Math.hypot(bx, bz);
      if (bl < 0.2) { for (const n of [na, nb]) n.pts = n.pts.map(() => X.slice()); continue; }   // protisměrné řezy: špička
      bx /= bl; bz /= bl; const cosH = Math.max(0.6, (bx * da[0] + bz * da[1]) / la), len = w / cosH;
      const yo = (o(na)[1] + o(nb)[1]) / 2 - 0.02 - X[1] + 0.02;   // sklon napříč
      const sec = PROF.map(([f, h]) => [X[0] + bx * len * f, X[1] + yo * f + h * (H - 0.02) * (w / W), X[2] + bz * len * f]);
      for (const n of [na, nb]) n.pts = A.rec.k > 0 ? sec.map((v) => v.slice()) : sec.map((v) => v.slice()).reverse();
    }
    crossEnds.forEach((E, q) => { if (used.has(q)) return; const n = E.rec.nodes[E.at], k = E.rec.k, e = n.pts[k > 0 ? 0 : 3]; n.pts = n.pts.map(() => [e[0], e[1] - 0.0, e[2]]); });
    for (const { nodes, side } of all) for (let q = 0; q + 1 < nodes.length; q++) {
      const A = nodes[q].pts, B = nodes[q + 1].pts, col = (nodes[q + 1].seg >> 1) % 2 ? 0xff6095 : 0xfffaf0;
      for (let c = 0; c < 3; c++) { const [a0, a1, b0, b1] = side > 0 ? [A[c], A[c + 1], B[c], B[c + 1]] : [A[c + 1], A[c], B[c + 1], B[c]]; deco.quad(a0, b0, b1, a1, col, c === 1 ? 1 : 0.9); }
    }
  }
  const strip = (s0, s1, d, hw, color, r = m) => {
    for (let s = s0; s < s1 - 1e-6; s += 2) {
      const e = Math.min(s + 2, s1);
      const p = (ss, dd) => { r.at(ss, dd, A); return [A.x, A.y + 0.04, A.z]; };
      deco.quad(p(s, d - hw), p(s, d + hw), p(e, d + hw), p(e, d - hw), color, ((s - s0) / 2) % 2 ? 0.85 : 1);
    }
  };
  const pt = (r, ss, dd, lift) => { r.at(ss, dd, A); return [A.x, A.y + lift, A.z]; };
  // šipky ve směru jízdy (zrychlovací pás, rampa)
  const chevrons = (r, s0, s1, d, hw, color, lift) => {
    for (let s = s0 + 0.3; s + 1.9 < s1 + 1e-6; s += 2.2) for (const sd of [-1, 1])
      deco.quad(pt(r, s, d + sd * hw, lift), pt(r, s + 1.1, d, lift), pt(r, s + 1.9, d, lift), pt(r, s + 0.8, d + sd * hw, lift), color);
  };
  // startovní čára: šachovnice přes celou šířku
  { const hw = m.hw[0], n = Math.max(4, Math.round(hw)); for (let row = 0; row < 2; row++) for (let c = 0; c < n; c++) deco.quad(pt(m, row * 0.9, -hw + c * 2 * hw / n, 0.04), pt(m, row * 0.9, -hw + (c + 1) * 2 * hw / n, 0.04), pt(m, row * 0.9 + 0.9, -hw + (c + 1) * 2 * hw / n, 0.04), pt(m, row * 0.9 + 0.9, -hw + c * 2 * hw / n, 0.04), (row + c) % 2 ? 0xffffff : 0x4a2c1c); }
  // startovní brána: dva pruhované sloupy u okrajů a šachovnicový pás nad tratí (pevné sloupy za okrajem)
  if (MG.sloup && MG.pas) {
    const hw = m.hw[0] + 1.2, c = pt(m, 1.05, 0, 0), f = pt(m, 2.05, 0, 0), l = Math.hypot(f[0] - c[0], f[2] - c[2]) || 1, zx = -(f[0] - c[0]) / l, zz = -(f[2] - c[2]) / l;
    addInst('pas', basis(c, [zz * hw / 10, 0, -zx * hw / 10], [0, 1, 0], [zx, 0, zz]));
    for (const sd of [-1, 1]) addInst('sloup', basis(pt(m, 1.05, sd * hw, 0), [zz, 0, -zx], [0, 1, 0], [zx, 0, zz]));
  } else { const hw = m.hw[0] + 1.2, H = 6.2, n = Math.max(6, Math.round(hw * 0.8));
    for (const sd of [-1, 1]) for (let k = 0; k < 8; k++) { const y0 = k * H / 8, y1 = y0 + H / 8, c = k % 2 ? 0xffffff : 0xe8283c, w = 0.45;
      const q = (d0, s0, d1, s1) => deco.quad(pt(m, s0, sd * hw + d0, y0), pt(m, s1, sd * hw + d1, y0), pt(m, s1, sd * hw + d1, y1), pt(m, s0, sd * hw + d0, y1), c, d0 === d1 ? 0.85 : 1);
      q(-w, 0.6, w, 0.6); q(w, 1.5, -w, 1.5); q(w, 0.6, w, 1.5); q(-w, 1.5, -w, 0.6); }
    for (let row = 0; row < 2; row++) for (let c = 0; c < n; c++) for (const ss of [0.9, 1.2]) {
      const d0 = -hw + c * 2 * hw / n, d1 = -hw + (c + 1) * 2 * hw / n, y0 = H - 1.4 + row * 0.7;
      deco.quad(pt(m, ss, d0, y0), pt(m, ss, d1, y0), pt(m, ss, d1, y0 + 0.7), pt(m, ss, d0, y0 + 0.7), (row + c) % 2 ? 0xffffff : 0x4a2c1c);
    }
    deco.quad(pt(m, 0.9, -hw, H), pt(m, 0.9, hw, H), pt(m, 1.2, hw, H), pt(m, 1.2, -hw, H), 0xff9ecb); deco.quad(pt(m, 0.9, -hw, H - 1.4), pt(m, 0.9, hw, H - 1.4), pt(m, 1.2, hw, H - 1.4), pt(m, 1.2, -hw, H - 1.4), 0xff9ecb); }
  for (const p of track.pads) { const r = track.ribs[p.rib]; strip(p.s0, p.s1, p.d, p.hw, 0xffc233, r); chevrons(r, p.s0, p.s1, p.d, p.hw * 0.8, 0xff5a1f, 0.07); }
  for (const r of track.ribs) if (r.ramp) chevrons(r, 0.2, r.len - 0.2, 0, r.hw[0] * 0.6, r.glide ? 0x2f7fc0 : 0xffffff, 0.05);
  const opts = {vertexColors:true,side:THREE.DoubleSide,relief:true};
  const roadMap = (look && tex.dough) || tex.road || null, across = (mesh, list, name = 'across') => { const a = new Float32Array(mesh.geometry.attributes.position.count); a.set(list); mesh.geometry.setAttribute(name, new THREE.BufferAttribute(a, 1)); };
  const roadMat = surfaceMaterial('cookie',quality,{...opts,map:roadMap});
  if (shell.pos.length) {
    tunnelGuardian(track, group, mat, track.id === 'cokoladova-spirala');
    const rock = shell.mesh(finishMaterial('cocoa',quality,.22));
    project(rock.geometry,5);
    rock.castShadow = rock.receiveShadow = true;
    group.add(rock, lights.mesh(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
  }
  const rm = road.mesh(roadMat), dm = deco.mesh(mat); project(dm.geometry,3); rm.receiveShadow = dm.receiveShadow = true; group.add(rm, dm);
  const lane = new Float32Array(road.pos.length);
  lane.set(lanes);
  rm.geometry.setAttribute('lane',new THREE.BufferAttribute(lane,3));
  const rain=track.id==='bonbonove-mesto'&&quality!=='low'?{time:{value:0},strength:{value:0}}:null;
  across(rm, spans); across(rm, roofs, 'roof'); glazeRoad(roadMat,track.id,rain); dressRoad(roadMat,track.id,quality,clock,vault?.lamp);
  { const tubes = buildTunnels(track, quality, clock); if (tubes) group.add(tubes); }
  if (roadB.pos.length) {   // silnice zkratek: stejný povrch, v překryvu s hlavní tratí prohrává (posun hloubky)
    const matB = surfaceMaterial('cookie',quality,{...opts,map:roadMap,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2});
    const bm = roadB.mesh(matB), laneB = new Float32Array(roadB.pos.length); laneB.set(lanesB);
    bm.geometry.setAttribute('lane',new THREE.BufferAttribute(laneB,3));
    if (track.id==='bonbonove-mesto') bm.geometry.setAttribute('pool',new THREE.BufferAttribute(new Float32Array(laneB.length/3*2),2));
    across(bm, spansB); across(bm, roofsB, 'roof'); glazeRoad(matB,track.id,rain); dressRoad(matB,track.id,quality,clock,vault?.lamp); bm.receiveShadow = true; bm.name = 'silnice zkratek'; group.add(bm);
  }
  const side2 = (q, texture, profile) => { if(q.pos.length) group.add(q.mesh(surfaceMaterial(profile,quality,{...opts,map:texture||null}))); };
  side2(ginger,tex.cookie,'cookie');side2(waffle,tex.waffle,'waffle');
  const maps=[tex.road,tex.ice,tex.ground,tex.lake,tex.cream];
  plain.forEach((q,i)=>{
    if(!q.pos.length)return;
    const pm=q.mesh(dressGlaze(surfaceMaterial(SURFACE_PROFILE[i],quality,{...opts,map:maps[i]||null}),SURFACE_PROFILE[i],track.id,quality,clock));
    pm.receiveShadow=true;group.add(pm);
  });
  plainB.forEach((q,i)=>{   // silnice zkratek: stejný povrch, v překryvu s hlavní tratí prohrává
    if(!q.pos.length)return;
    const pm=q.mesh(dressGlaze(surfaceMaterial(SURFACE_PROFILE[i],quality,{...opts,map:maps[i]||null,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2}),SURFACE_PROFILE[i],track.id,quality,clock));
    pm.receiveShadow=true;pm.name='silnice zkratek';group.add(pm);
  });

  // terén
  const n = track.res + 1, pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), idx = [];
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
    const v = iz * n + ix, y = track.h[v];
    pos[v * 3] = ix * track.cell - track.size / 2; pos[v * 3 + 1] = y; pos[v * 3 + 2] = iz * track.cell - track.size / 2;
    // barva: drobky; strmé svahy a vrcholy jsou z cukru, břeh jezera z karamelu
    const hx = track.h[iz * n + Math.min(track.res, ix + 1)] - track.h[iz * n + Math.max(0, ix - 1)], hz = track.h[Math.min(track.res, iz + 1) * n + ix] - track.h[Math.max(0, iz - 1) * n + ix];
    const steep = Math.hypot(hx, hz) / (2 * track.cell), sugar = Math.min(1, Math.max(0, (steep - 0.45) / 0.3, (y - 16) / 8));
    C.set(TH.ground !== null ? TH.ground : SURF_COL[track.tsurf]).multiplyScalar((0.83 + .23*patch(ix*track.cell,iz*track.cell,24,71) + Math.min(0.12, Math.max(-0.05, y * 0.008)))).lerp(C2.set(TH.rock), sugar);
    // velké skvrny polevy (růžová, krémová, mátová), aby krajina nebyla jednobarevná
    if (track.tsurf === 2 || TH.ground !== null) { const px = ix * track.cell, pz = iz * track.cell, q = patch(px, pz, 60, 1), w = Math.min(1, Math.max(0, (patch(px, pz, 38, 2) - 0.5) * 5)) * (1 - sugar); const k=q*2, lo=Math.min(1,Math.floor(k)), b=k-lo; C2.copy(patchColors[lo]).lerp(patchColors[lo+1],b*b*(3-2*b)); C.lerp(C2,w*.78); }
    // Šikmé stěny dostávají průběžné vrstvy podle výšky a nepravidelného šumu; žádný nový mesh.
    C.lerp(strataColor,strataFactor(landscape.type,y,patch(ix*track.cell,iz*track.cell,37,96),steep));
    if (track.lakeY !== null && y < track.lakeY + 2.8) {
      // Pozvolný přechod suchého terénu k mokrému karamelu, bez změny výšky.
      const wet = Math.max(0,Math.min(1,(track.lakeY+2.8-y)/2.8));
      C.lerp(C2.set(TH.shore).multiplyScalar(.78+.18*(1-wet)),wet*wet*.86);
    }
    // Levná aproximace okolního zastínění v prohlubních; nepřidává render pass.
    const ao=terrainAO(y,[track.h[iz*n+Math.max(0,ix-1)],track.h[iz*n+Math.min(track.res,ix+1)],track.h[Math.max(0,iz-1)*n+ix],track.h[Math.min(track.res,iz+1)*n+ix]],track.cell);
    col[v*3]=C.r*ao;col[v*3+1]=C.g*ao;col[v*3+2]=C.b*(.35+.65*ao);
    if (ix < track.res && iz < track.res) idx.push(v, v + n, v + 1, v + 1, v + n, v + n + 1);
  }
  // Měkké stíny zapečené do vrcholů terénu, bez dalšího průchodu na telefonu.
  const shade = new Float32Array(n*n);
  // Kontaktní stín u paty a měkká stopa koruny podle sklonu slunce.
  // Omezíme délku při západu, aby stín nepřeskočil protější kopec.
  const [sx,sy,sz] = atmosphereOf(track.id,quality).direction ?? [64,68,34];
  for (const o of track.scenery.items) {
    const radius = track.id === 'piskotova-louka' && o.k === 'lolly' ? o.s * 1.24 : Math.max(4, o.r*1.6);
    const x = (o.x + track.size/2)/track.cell, z = (o.z + track.size/2)/track.cell;
    const distance = Math.min(.78*(o.top-o.y)/sy, 2.8*radius/Math.hypot(sx,sz))/track.cell;
    const dx = -sx*distance, dz = -sz*distance, len2 = dx*dx+dz*dz || 1;
    const r = Math.max(1.25, radius/track.cell);
    const xmax = Math.min(n-1,x+Math.max(0,dx)+r), zmax = Math.min(n-1,z+Math.max(0,dz)+r);
    for(let j=Math.max(0,Math.ceil(z+Math.min(0,dz)-r));j<=zmax;j++){
      for(let i=Math.max(0,Math.ceil(x+Math.min(0,dx)-r));i<=xmax;i++){
        const a=i-x, b=j-z, t=Math.min(1,Math.max(0,(a*dx+b*dz)/len2));
        const width=r*(.68+.32*t);
        const falloff=Math.max(0,1-((a-t*dx)**2+(b-t*dz)**2)/(width*width));
        const foot=Math.max(0,1-(a*a+b*b)/(r*r));
        shade[j*n+i]=Math.max(shade[j*n+i],foot*foot,falloff*falloff*(.54+.34*t));
      }
    }
  }
  for (let i = 0; i < shade.length; i++) {
    col[i*3] *= 1-.46*shade[i]; col[i*3+1] *= 1-.41*shade[i]; col[i*3+2] *= 1-.22*shade[i];
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  tg.setIndex(idx); tg.computeVertexNormals();
  { const uv = new Float32Array(pos.length / 3 * 2); for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) { uv[j] = pos[i] / UV_GROUND; uv[j + 1] = pos[i + 2] / UV_GROUND; } tg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  const tm = new THREE.Mesh(tg, groundMaterial(track,quality)); tm.receiveShadow = true; group.add(tm);

  if(track.def.theme==='sopka'&&track.lakeY!==null){
    // Rozptýlené světlo od lávy se započítá jen na březích skutečných jezírek.
    const heat=new Float32Array(n*n);
    for(let i=0;i<heat.length;i++){
      if(track.h[i]>=track.lakeY)continue;
      const x=i%n,z=Math.floor(i/n);
      for(let j=Math.max(0,z-2);j<=Math.min(z+2,n-1);j++)for(let k=Math.max(0,x-2);k<=Math.min(x+2,n-1);k++){
        const d=(j-z)**2+(k-x)**2,v=j*n+k;
        heat[v]=Math.max(heat[v],Math.exp(-.63*d-.3*Math.max(0,track.h[v]-track.lakeY)));
      }
    }
    tg.setAttribute('heat',new THREE.BufferAttribute(heat,1));
    const mat=tm.material,compile=mat.onBeforeCompile,key=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>key+'|shore';
    mat.onBeforeCompile=function(sh,r){
      compile.call(this,sh,r);
      sh.vertexShader='attribute float heat; varying float shoreHeat;\n'+sh.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nshoreHeat=heat;');
      sh.fragmentShader='varying float shoreHeat;\n'+sh.fragmentShader.replace(
        '#include <opaque_fragment>','outgoingLight+=vec3(.85,.16,.012)*shoreHeat;\n#include <opaque_fragment>');
    };
  }
  // Nová hladina, hloubkové barvy a animovaný normálový detail.
  buildLake(group,track,TH,quality);
  if (insts.size) {
    // obrys hrazení má pár centimetrů: ve větší dálce je tenčí než třetina obrazového bodu, proto se nekreslí
    const trims = [];
    group.userData.trimLOD = (camera) => { for (const o of trims) o.visible = camera.position.distanceTo(o.boundingSphere.center) - o.boundingSphere.radius < 140; };
    const C = new THREE.Color();
    const skins={plot:['wafer',1.8,.08],portal:['ginger',3,.12],zebro:['cocoa',3,.23],
      sloup:['glaze',2.4,.45],pas:['wafer',2.5,.22],bok:['glaze',2,.32]};
    for (const t of insts.values()) {
      const [skin,size,gloss]=skins[t.name],source=MG[t.name];
      // UV patří jen této trati, původní model v paměti zůstane beze změny.
      const geo=project(source.index?source.toNonIndexed():source.clone(),size);
      const im=finishMaterial(skin,quality,gloss);
      const mesh = new THREE.InstancedMesh(geo, im, t.m.length); t.m.forEach((M, n) => { mesh.setMatrixAt(n, M); mesh.setColorAt(n, C.set(t.c[n])); });
      mesh.computeBoundingSphere(); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); if (quality === 'high') shades.push(shadowPieces(mesh));
      if (quality === 'high' && t.name !== 'bok') { const o = new THREE.InstancedMesh(geo, outlineMat(t.name === 'plot' ? 0.03 : 0.05), t.m.length); o.instanceMatrix = mesh.instanceMatrix; o.boundingSphere = mesh.boundingSphere; group.add(o); trims.push(o); }
    }
  }
  const lamps=[];
  routeLights(group,track,quality,lamps,rm.geometry);
  airEffects(group,track,quality,lamps);
  buildCourseLandmarks(group,track,quality);
  { const posts=buildBridges(track,quality,clock); if(posts)group.add(posts); }
  if(look){ const flow=group.userData.flow; group.userData.flow=(t,...rest)=>{flow?.(t,...rest);clock.value=t;}; }
  if(rain){
    const flow=group.userData.flow;
    group.userData.flow=(t,strength=0)=>{flow?.(t);rain.time.value=t;rain.strength.value=strength;};
  }
  // světelné pruhy čtou čas závodu, aby svítily shodně se simulací i při vypnutých efektech prostředí
  { const lanes=buildLanes(track,quality); if(lanes){ group.add(lanes); const flow=group.userData.flow; group.userData.flow=(t,weather,world)=>{flow?.(t,weather,world);lanes.userData.tick(world?.time??t);}; } }
  return group;
}
