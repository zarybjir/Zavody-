import { limitShadow } from './stiny.js';
import { project, surfaceMap, boxUV, surfaceGain } from './workshop-surfaces.js';
import { contactShadow } from './contact-shadow.js';
import {breeze} from './breeze.js';
import {ridges} from './ridges.js';
// ---------- Dekorace krajiny: bonbony, pusinky, košíčky, zmrzliny, lízátka, želé kopečky, balóny a hory na obzoru ----------
// Drobné kusy (do půl metru) leží hned u trati a jsou jen na pohled. Střední a velké kusy (od 6 a 10 m od okraje
// silnice) jsou pevné: jejich seznam počítá simulace (sim/scenery.js) a tady se jen kreslí. Rozmístění je dané hashem polohy, takže je vždy stejné; hustotu řídí
// pomalý šum, aby vznikaly háje a paseky. Kusy jsou rozdělené do dlaždic (InstancedMesh na druh a dlaždici):
// kreslí se jen dlaždice v záběru a drobné jen do určité vzdálenosti (cull).
import * as THREE from 'three';
import { workshop } from './workshop.js';
import { mint, sugarTrail } from './festival.js';
import { landscapeModels, themedHorizon } from './landscape.js';
import { chooseRides } from './living-data.js';
import { buildLiving } from './living.js';
import {buildTerraceDecor} from './terrace-decor.js';
import {buildOrloj} from './orloj.js';
import { buildMotylDecor } from './motyl-decor.js';
import { buildOrlojTower } from './orloj-vez.js';
import { buildZamek } from './zamek.js';
import { buildHall as buildPalac } from './palac-hora.js';
import { buildHall as buildChram } from './chram-sopka.js';
import { buildHall as buildPavilon } from './pavilon-louka.js';
import { buildHall as buildTovarna } from './tovarna-kanon.js';
// Velké stavby, kterými trať projíždí (každá trať nejvýš jedna)
import { buildSpiral } from './spirala.js';
const BIG = { 'cokoladova-spirala': buildSpiral, 'karamelove-terasy': buildOrlojTower, 'pernikove-mestecko': buildZamek, 'cukrova-hora': buildPalac, 'cokoladova-sopka': buildChram, 'piskotova-louka': buildPavilon, 'cokoladovy-kanon': buildTovarna };
import { meadowModels } from './meadow.js';
import { buildLandmarks } from './landmarks.js';
import { outlineMat } from './outline.js';
import { hash, noise } from '../sim/scenery.js';
import { themeOf } from './theme.js';
import { modelParts, mergeParts, tintMat } from './merge.js';
import { surfaceMaterial } from './materials.js';
import { decorProfile } from './material-profiles.js';
import { detailBudget,selectChanged } from './performance-data.js';

const TILE = 120, TILE_LOW = 200;
const PASTEL = [0xffc4dc, 0xcdb8ff, 0xb8e6ff, 0xfff0b8, 0xc8f0d0];
// Dvoubarevná cukrová spirála z obou stran. Všechny kusy sdílejí jednu síť.
function swirlPop() {
  const {add,ring,finish}=workshop(true);
  add(new THREE.CylinderGeometry(.078,.097,1.8,8),0xffedc4,0,.9,0);
  add(new THREE.CylinderGeometry(.52,.52,.2,24).rotateX(Math.PI/2),0xfff8d7,0,2,0);
  add(new THREE.TorusGeometry(.515,.094,6,24),0xffffff,0,2,0,1);
  ring(0xffbd38,0,1.32,0,.093,.027,'y');
  for(const side of [-1,1]){
    const points=[];
    for(let i=0;i<=44;i++){
      const a=i*.303,r=.024+.0103*i;
      points.push(new THREE.Vector3(side*r*Math.cos(a),r*Math.sin(a),side*.103));
    }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),44,.059,5,false),0xffffff,0,2,0,1);
  }
  return finish();
}

const FAR = { flower: 80, orchard: 380, bean: 100, tuft: 80, mCookies: 210, mCup: 210, mCone: 210, mLolly: 380, drop: 100, kiss: 100, shadow: 200, cupBase: 300, cupTop: 300, ball: 300, waffle: 300, stick: 420, head: 420 };   // dál se druh nekreslí (m); ostatní vždy
const FAR_LOW = { flower: 65, orchard: 160, tuft: 65, mCookies: 90, mCup: 90, mCone: 90, mLolly: 160, mMound: 220, mCookie: 220, cupBase: 130, cupTop: 130, ball: 130, waffle: 130, stick: 200, head: 200 };   // nízká kvalita (telefon): kreslí se jen pevné kusy a blíž
const OUTL = { mCookies: 0.02, mCup: 0.02, mCone: 0.02, mLolly: 0.012, mMound: 0.012, mCookie: 0.012, mCake: 0.007, cupBase: 0.02, cupTop: 0.02, ball: 0.035, waffle: 0.02, head: 0.012, mound: 0.012, cake: 0.007, icing: 0.007 };   // tloušťka obrysu v měřítku tvaru
const WHITE = new THREE.Color(0xffffff);
const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

function shapes(hi, low) {
  const seg = hi ? 10 : low ? 6 : 8, big = low ? 14 : 28, G = {};   // nízká kvalita: hrubší tvary
  G.drop = new THREE.SphereGeometry(1, seg, 4, 0, Math.PI * 2, 0, Math.PI / 2); G.drop.scale(1, 1.15, 1);            // želé bonbon / kopeček / hora
  G.kiss = lathe([[0.6, 0], [0.62, 0.22], [0.42, 0.5], [0.12, 0.8], [0, 1]], seg);                                           // pusinka
  G.stick = new THREE.CylinderGeometry(0.09, 0.09, 1, 6); G.stick.translate(0, 0.5, 0);                                       // tyčka lízátka (výška 1)
  G.head = new THREE.SphereGeometry(0.42, seg + 2, 6); G.head.scale(1, 1, 0.75); G.head.translate(0, 1.3, 0);        // lízátko
  G.cupBase = lathe([[0,0],[.40,0],[.44,.05],[.58,.50],[.59,.55],[0,.55]], low ? 16 : 32);
  { const p=G.cupBase.attributes.position; for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),f=1+.065*Math.cos(a*8);p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f);} G.cupBase.computeVertexNormals(); }                                                        // košíček: papírový kalíšek
  G.cupTop = lathe([[.59,.55],[.67,.61],[.69,.71],[.55,.79],[.57,.86],[.53,.95],[.42,1.02],[.43,1.09],[.30,1.19],[.24,1.24],[.14,1.32],[0,1.40]], low?12:24);
  { const p=G.cupTop.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),f=1+.085*Math.sin(6*a-p.getY(i)*10);p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f);}G.cupTop.computeVertexNormals(); }           // košíček: krém
  G.ball = new THREE.SphereGeometry(1, seg, 6);                                                                      // třešnička, kopeček zmrzliny, balón
  G.waffle = lathe([[0,0],[.07,.08],[.42,1.12],[.5,1.26],[.46,1.3],[0,1.3]],low?10:20);                // kornout špičkou dolů
  G.mound = G.drop;
  // dortový kopec: korpus a poleva se stékajícími kapkami
  G.cake = lathe([[0, 0], [1, 0], [1, 0.86], [0.9, 1], [0, 1]], big);
  G.icing = lathe([[0, 1.05], [0.9, 1.05], [1.04, 0.97], [1.06, 0.62]], low ? 20 : 40);
  { const p = G.icing.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.7) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, 0.8 - 0.32 * Math.max(0, Math.sin(a * 5) + 0.5 * Math.sin(a * 13 + 1))); } G.icing.computeVertexNormals(); }
  G.bean = new THREE.SphereGeometry(1, 7, 4); G.bean.scale(1.5, 0.75, 0.9); G.bean.translate(0, 0.6, 0);                 // želé fazolka
  G.shadow = new THREE.CircleGeometry(1, 12); G.shadow.rotateX(-Math.PI / 2);
  return G;
}

export function buildDecor(track, quality) {
  const root = new THREE.Group(); root.userData.cull = () => {};
  if(track.id==='pendrekova-jeskyne'||track.id==='pendrekova-propast'||track.id==='duhovy-cukrovar'||track.id==='limonadova-velryba'||track.id==='pulnocni-symfonie'){root.userData.animate=()=>{};return root;}
  const low = quality === 'low', hi = quality === 'high', G = shapes(hi, low), half = track.size / 2, { grid, ok, items } = track.scenery, tile = low ? TILE_LOW : TILE, far = low ? FAR_LOW : FAR;
  // modely velkých dekorací (assets/models/d-*.glb); kde model chybí, kreslí se tvar z kódu
  const clock = { value: 0 }, leaves = mint(clock), MATS = { tuft: leaves.mat };
  G.tuft = leaves.g;
  const meadow = track.id === 'piskotova-louka';
  const style = landscapeModels(G,MATS,track,quality);
  const rideAnchors=chooseRides(track,low), reserved=new Set(rideAnchors);
  const alpine=track.id==='cukrova-hora';
  const blossom=meadow||track.id==='malinovy-motyl'||track.id==='pernikove-mestecko';
  if (style.garden||alpine) meadowModels(G, MATS, low,alpine?'fir':blossom?'bloom':'fruit');
  // (tools/blender/krajina.py); díly modelu se spojí do jedné sítě, barva instance platí jen pro díly k zabarvení
  if(!low){ G.mLolly=project(swirlPop(),.84); MATS.mLolly=tintMat(true,'candy',surfaceMap('sugar')); }
  // Projekce v místním měřítku sloučeného modelu i při různých velikostech instancí.
  const pastry=(kind,parts)=>{
    const g=G[kind]=mergeParts(parts);
    const skin=({mCup:'sponge',mCone:'wafer',mMound:'jelly',mCake:'sponge',
      mCookie:'ginger',mCookies:'ginger','s-dort':'sponge','s-livance':'ginger',
      's-muffin':'sponge','s-kobliha':'sugar','s-jahoda':'jelly','s-pohar':'jelly'})[kind]||'glaze';
    const size=g.boundingBox.getSize(new THREE.Vector3());
    project(g,Math.max(size.x,size.y,size.z,.01)*(skin==='wafer'?.47:.79));
    MATS[kind]=tintMat(!low,decorProfile(kind),surfaceMap(skin));
  };
  const MH = {};
  for (const [kind, name] of [['mCup', 'k-kosicek'], ['mCone', 'k-zmrzlina'], ['mLolly', 'k-lizatko'], ['mMound', 'k-zele'], ['mCake', 'k-dort'], ['mCookie', 'k-susenka'], ['mCookies', 'k-susenky']]) {
    if (kind === 'mLolly' && !low) continue;
    const parts = modelParts(name); if (!parts) continue;
    pastry(kind,parts); MH[kind] = G[kind].boundingBox.max.y;
  }
  const mh = (kind) => MH[kind];   // výška modelu
  // další druhy ze sady Kenney Food Kit (CC0; tools/blender/kenney.py): střídají se s košíčky, zmrzlinami a kopečky.
  // Každý druh je vykreslení navíc (rozpočet 250 na snímek), proto jich je jen osm
  const CLASS = {}, FOOT = {}, VAR = { mCup: [], mCone: [], mMound: [] };
  for (const [cls, names] of [['mCup', ['s-dort', 's-livance', 's-muffin']], ['mCone', ['s-nanuk', 's-pohar', 's-tresne']], ['mMound', ['s-jahoda', 's-kobliha']]]) for (const name of names) {
    const parts = modelParts(name); if (!parts) continue;
    pastry(name,parts); CLASS[name] = cls; VAR[cls].push(name);
    { const p = G[name].attributes.position; let R = 0; for (let i = 0; i < p.count; i++) R = Math.max(R, Math.hypot(p.getX(i), p.getZ(i))); FOOT[name] = R; }
  }
  const vary = (cls, q) => VAR[cls][Math.floor(q * VAR[cls].length)];
  // model nesmí přesahovat kolizní válec dekorace (auto by do něj vjelo): širší kus se zmenší
  const fit = (name, sc, r) => Math.min(sc, (r + 0.3) / FOOT[name]);
  const base = (kind) => CLASS[kind] || kind;
  const both = (...a) => put(...a);
  const tiles = new Map(), M = new THREE.Matrix4(), Qt = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();
  const put = (kind, x, y, z, yaw, sx, sy, color, far) => {
    const key = far ? kind + ':far' : kind + ':' + Math.floor(x / tile) + ':' + Math.floor(z / tile);
    let t = tiles.get(key); if (!t) tiles.set(key, t = { kind, far, m: [], c: [] });
    M.compose(P.set(x, y, z), Qt.setFromEuler(E.set(0, yaw, 0)), S.set(sx, sy, sx)); t.m.push(...M.elements); C.set(color); t.c.push(C.r, C.g, C.b);
  };
  const TH = themeOf(track), TINT = TH.tint;
  const tint = (ix, iz, k) => TINT[Math.floor(hash(ix, iz, k) * TINT.length)];
  const mix = (c, w) => C.set(c).lerp(WHITE, w).getHex();   // zesvětlená barva (modely mají vlastní texturu)
  // drobné: bonbony a pusinky, u trati hustě
  if (!low && !meadow) grid(hi ? 4.5 : 6, 1, (x, z, d, ix, iz, h) => {
    if (d < 2 || d > 70 || h(3) > (d < 35 ? 0.75 : 0.35)) return;
    const y = ok(x, z, 0.5); if (y === null) return;
    const sc = 0.2 + 0.24 * h(5);
    if (h(4) < 0.3) put('drop', x, y - 0.02, z, 0, sc, sc, tint(ix, iz, 6));
    else if (h(4) < 0.6) for (let i = 0; i < 3; i++) put('bean', x + (h(20 + i) - 0.5) * 1.6, y - 0.03, z + (h(23 + i) - 0.5) * 1.6, h(26 + i) * 6.28, sc * 0.8, sc * 0.8, tint(ix + i, iz, 6));   // hrst želé fazolek
    else if (h(4) > 0.9 && G.mCookies) put('mCookies', x, y - 0.02, z, h(7) * 6.28, sc * 1.6, sc * 1.6, 0xffffff);   // hromádka sušenek
    else put('kiss', x, y - 0.02, z, h(7) * 6.28, sc * 1.4, sc * 1.4, h(4) < 0.85 ? 0xfffaf2 : 0xffd9e6);
  });
  // Máta v nepravidelných skupinkách, mimo jízdní pásy a vodu.
  if (!TH.glow && !TH.puffs) grid(low ? 7 : hi ? 3.8 : 5, 3, (x, z, d, ix, iz, h) => {
    if (d < 5 || d > 38 || h(3) > .20 + .75 * noise(x,z,27,83)) return;
    const y = ok(x, z, .28); if (y === null) return;
    const size = .6 + .65 * h(5);
    put('tuft', x, y, z, h(7)*6.28, size, size, h(6)<.5 ? 0xb5ffdf : 0xffffff);
    if (style.garden && noise(x,z,24,17) > .40) {
      const petal = noise(x,z,36,13) < .45 ? style.trees[0] : 0xfff9d5;
      for (let i=0; i<(low?1:3); i++) {
        const X=x+1.9*(h(11+i)-.5), Z=z+1.9*(h(14+i)-.5), Y=ok(X,Z,.32);
        if (Y !== null && track.scenery.dAt(X,Z) > 4) put('flower',X,Y,Z,h(17+i)*6.28,size,size*(.85+.65*h(20+i)),petal);
      }
    } else if (!low && h(9)<.6) {
      const X=x+.65, Z=z+.4, Y=ok(X,Z,.35);
      if(Y!==null && track.scenery.dAt(X,Z)>4)put('tuft',X,Y,Z,h(8)*6.28,.62,.7,0xfff0a2);
    }
  });
  // pevné kusy ze simulace: košíčky, zmrzliny, lízátka, želé kopečky a dortové kopce (stín jen mimo nízkou kvalitu)
  const SPONGE = [0xf2c36e, 0xe9a95c, 0x8a5a3a, 0xf7a8c4], ICE = [0xfffaf2, 0xff9ecb, 0x7a4a2a, 0xfff0b8];
  for (const o of items) {
    const { x, y, z, s, ix, iz } = o, h = (k) => hash(ix, iz, o.salt + k), yaw = h(7) * 6.28, col = tint(ix, iz, 6);
    const shadow = (r) => { if (!low) put('shadow', x, y + (o.k === 'cake' ? 0.08 : 0.06), z, 0, r*1.35, 1, 0xffffff); };
    if ((style.garden||alpine) && o.k === 'lolly' && h(12) < (alpine?.93:meadow?.88:.30+.55*noise(x,z,52,84))) {
      const grove = noise(x,z,62,85);
      shadow(s*.64);
      put('orchard',x,y,z,yaw,s,s,alpine?(grove<.53?0x30798e:0x195776):style.trees[grove<.33?0:grove<.66?1:2]);
    } else if (o.k === 'cake' && (reserved.has(o)||h(12)<style.ratio)) {
      const variant=h(8)<.5?0:1;
      shadow(s*1.05);
      put('strata'+variant,x,y-1.5,z,yaw,s,o.hh+1.5,0xffffff);
    } else if (o.k === 'cup' && G.mCookies && h(12) < 0.25) { shadow(s * 0.7); put('mCookies', x, y - 0.05, z, yaw, s * 0.62, s * 0.62, 0xffffff); }   // místo části košíčků hromádka sušenek
    else if (o.k === 'cup' && VAR.mCup.length && h(12) < 0.62) { shadow(s * 0.7); const nm = vary('mCup', h(14)), sc = fit(nm, s * 0.85, o.r); put(nm, x, y - 0.05, z, yaw, sc, sc, 0xffffff); }
    else if (o.k === 'cup' && G.mCup) { shadow(s * 0.8); both('mCup', x, y - 0.05, z, yaw, s, s, mix(col, 0.3)); }
    else if (o.k === 'cone' && VAR.mCone.length && h(12) < 0.45) { shadow(s * 0.5); const nm = vary('mCone', h(14)), sc = fit(nm, s, o.r); put(nm, x, y - 0.1, z, yaw, sc, sc, 0xffffff); }
    else if (o.k === 'cone' && G.mCone) { shadow(s * 0.8); both('mCone', x, y - 0.1, z, yaw, s, s, mix(col, 0.3)); }
    else if (o.k === 'lolly' && G.mLolly) { shadow(s * 0.3); both('mLolly', x, y - 0.2, z, yaw, s, s, col); }
    else if (o.k === 'mound' && G.mCookie && h(11) < 0.4) put('mCookie', x, y - 0.25 * s, z, yaw, s * 0.9, s * 0.9, 0xffffff);   // část kopečků je sušenka zapíchnutá v zemi
    else if (o.k === 'mound' && VAR.mMound.length && h(11) < 0.7) { const nm = vary('mMound', h(14)), sc = fit(nm, s * 0.9, o.r); put(nm, x, y - 0.12 * s, z, yaw, sc, sc, 0xffffff); }
    else if (o.k === 'mound' && G.mMound) both('mMound', x, y - 0.15, z, yaw, s, s * 0.9 * 1.15 / mh('mMound'), mix(col, 0.1));
    else if (o.k === 'cake' && G.mCake) { shadow(s * 1.12); both('mCake', x, y - 1.5, z, yaw, s, (o.hh * 1.5 + 1.5) / mh('mCake'), h(8) < 0.6 ? 0xfff6e6 : mix(PASTEL[Math.floor(h(9) * PASTEL.length)], 0.3)); }
    else if (o.k === 'cup') { shadow(s * 0.8); put('cupBase', x, y - 0.05, z, yaw, s, s, h(8) < 0.5 ? 0xf2cf8f : 0x8a5a3a); put('cupTop', x, y - 0.05, z, yaw, s, s, h(9) < 0.3 ? 0xfffaf2 : col); put('ball', x, y - 0.05 + 1.42 * s, z, 0, 0.13 * s, 0.13 * s, 0xe8283c); }
    else if (o.k === 'cone') { shadow(s * 0.8); put('waffle', x, y - 0.1, z, yaw, s, s, 0xe9b872); put('ball', x, y - 0.1 + 1.45 * s, z, 0, 0.52 * s, 0.5 * s, col); put('ball', x, y - 0.1 + 2.1 * s, z, 0, 0.4 * s, 0.4 * s, tint(ix, iz, 10)); }
    else if (o.k === 'lolly') { shadow(s * 0.3); put('stick', x, y - 0.2, z, 0, s * 0.8, s, 0xffffff); put('head', x, y - 0.2, z, yaw, s, s, col); }
    else if (o.k === 'mound') put('mound', x, y - 0.15, z, 0, s, s * 0.9, col);
    else {
      const r = s, hh = o.hh, c = Math.floor(h(8) * 4), ic = Math.floor(h(9) * 4);
      shadow(r * 1.12);
      put('cake', x, y - 1.5, z, yaw, r, hh + 1.5, SPONGE[c]); put('icing', x, y - 1.5, z, yaw, r, hh + 1.5, ICE[ic === 2 && c === 2 ? 0 : ic]);
      if (h(10) < 0.4) { put('cake', x, y + hh, z, yaw, r * 0.58, hh * 0.6, SPONGE[(c + 1) % 4]); put('icing', x, y + hh, z, yaw + 1, r * 0.58, hh * 0.6, ICE[(ic + 1) % 4]); put('ball', x, y + hh * 1.63 + r * 0.12, z, 0, r * 0.13, r * 0.13, 0xe8283c); }
      else put('ball', x, y + hh * 1.05 + r * 0.14, z, 0, r * 0.16, r * 0.16, 0xe8283c);
    }
  }
  // Pruhované horkovzdušné balóny s košíkem, všechny v jedné dávce.
  const parts = [];
  for (let i = 0; i < 10; i++) {
    const profile = [[.2,-1.05],[.45,-.76],[.89,-.21],[1,.22],[.9,.65],[.63,.98],[0,1.18]];
    const geo = new THREE.LatheGeometry(profile.map(([r,y]) => new THREE.Vector2(r,y)), 2, i*Math.PI/5, Math.PI/5);
    parts.push({geo, k:i%2});
  }
  const basket = new THREE.CylinderGeometry(.24,.18,.3,8).translate(0,-1.48,0);
  const brown = new THREE.Color(0x9b4726);
  basket.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({length:basket.attributes.position.count}, () => brown.toArray()).flat(),3));
  parts.push({geo:basket, k:0});
  for (const side of [-1,1]) parts.push({geo:new THREE.CylinderGeometry(.022,.022,.42,4).translate(.16*side,-1.18,0), k:0});
  G.balloon=boxUV(mergeParts(parts),.8);for(const p of parts)p.geo.dispose();MATS.balloon=tintMat(!low,'fabric',surfaceMap('glaze'));
  grid(low ? 108 : 76, 60, (x, z, d, ix, iz, h) => {
    if (d > 160 || h(3) > (meadow ? .26 : .67)) return;
    let y = track.terrainH(x,z) + 24 + 20*h(4); const s = 3 + 2*h(5);
    // nad vyvýšenou silnicí se balon zvedne tak, aby koš ani při houpání nezasahoval do jízdy
    for (const r of track.ribs) for (let i = 0; i < r.n; i += 2) if (Math.hypot(r.px[i]-x, r.pz[i]-z) < r.hw[i] + s + 6) y = Math.max(y, r.py[i] + 15 + 2*s);
    put('balloon', x, y, z, h(7)*6.28, s, s, tint(ix,iz,6), true);
  });
  // téma s mořem mraků: chomáče vaty na hladině mezi ostrovy
  if (TH.puffs && track.lakeY !== null) grid(low ? 52 : 34, 70, (x, z, d, ix, iz, h) => {
    if (track.terrainH(x, z) > track.lakeY - 1.5) return;
    const s = 9 + 9 * h(3);
    for (let i = 0; i < 3; i++) put('ball', x + (h(4 + i) - 0.5) * s * 1.6, track.lakeY - s * 0.25 + h(7 + i) * s * 0.15, z + (h(10 + i) - 0.5) * s * 1.6, 0, s * (0.7 + 0.5 * h(13 + i)), s * 0.5, TH.puffs[Math.floor(h(16 + i) * TH.puffs.length)], true);
  });
  themedHorizon(root,half,style,low,track.id);
  const skyline=ridges(track.id,quality);root.add(skyline);
  const wind=breeze(root,track,quality);
  let windTime=null;
  const animateLandmarks = buildLandmarks(root, track, low);
  const animateLiving=buildLiving(root,track,quality,rideAnchors);
  buildTerraceDecor(root,track);
  const animateOrloj=buildOrloj(root,track,quality);
  const animateMotyl = buildMotylDecor(root, track, quality);
  // velké průjezdné stavby: věž orloje a perníkový zámek
  const animateBig = BIG[track.id] ? BIG[track.id](root, track, quality) : () => {};
  const trail = sugarTrail(root, low), floating = [];
  root.userData.animate = (world, cars, enabled) => {
    windTime=enabled?world.time:null;
    const t = clock.value = enabled ? world.time : 0;
    for (const mesh of floating) mesh.position.set(3*Math.sin(t*.32), 1.4*Math.sin(t*.78), 1.8*Math.sin(t*.47));
    animateLandmarks(t);animateLiving(t);animateMotyl(t, world.karts[0] ? world.karts[0].dist : NaN);animateBig(t);animateOrloj(world.time); // kritické signály i při vypnutém ambientFx
    trail(world, cars, enabled);
  };
  const simpleMats = new Map(), smat = contactShadow(.49);
  // Náhradní tvary při nedostupném GLB mají vlastní UV z geometrie Three.js.
  const skins={cupBase:'wafer',cupTop:'glaze',waffle:'wafer',cake:'sponge',icing:'glaze',
    head:'sugar',stick:'sugar',ball:'glaze',bean:'jelly',drop:'jelly',mound:'jelly',kiss:'sugar',flower:'sugar'};
  const materialFor = kind => {
    if(kind==='shadow')return smat;
    if(MATS[kind])return MATS[kind];
    const profile=decorProfile(kind);
    const skin=skins[kind],key=profile+'/'+(skin||'');
    if(!simpleMats.has(key)){const m=surfaceMaterial(profile,quality,{map:skin?surfaceMap(skin):null});if(kind==='flower')m.color.multiplyScalar(surfaceGain(skin));simpleMats.set(key,m);}   // květiny: vzor nezmění jas okvětí
    return simpleMats.get(key);
  };
  const list = [], detailed = [];
  let count = 0;
  for (const t of tiles.values()) {
    const mat = materialFor(t.kind); if (mat.map) boxUV(G[t.kind], .5);   // texturovaný druh bez UV dostane projekci
    const m = new THREE.InstancedMesh(G[t.kind], mat, t.m.length / 16); m.name = t.kind;   // druh dekorace (ladění, soupisy)
    m.instanceMatrix.array.set(t.m); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(t.c), 3);
    m.computeBoundingSphere(); root.add(m); count += m.count;
    if(t.far&&(t.kind==='ball'||t.kind==='balloon')){floating.push(m);m.boundingSphere.radius+=4;}
    const bk = base(t.kind);
    if(hi&&!t.far&&['mCup','mCone','mCake','mCookies','mMound','orchard','mLolly','cupBase','cupTop','stick','head'].includes(bk)){
      m.castShadow=true;m.receiveShadow=true;
    }
    if (!t.far && far[bk]) list.push({m,c:m.boundingSphere.center,radius:m.boundingSphere.radius,range:far[bk],small:['flower','bean','tuft','drop','kiss','mCookies','shadow'].includes(bk)});
    // Drahé modely na okraji záběru filtrujeme i uvnitř dlaždice.
    let batch;
    if (!t.far && m.geometry.attributes.position.count >= 900) {
      const spheres = [];
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, M);
        const sphere = m.geometry.boundingSphere.clone().applyMatrix4(M);
        sphere.radius += .6;   // rezerva na obrys
        spheres.push(sphere);
      }
      batch = { m, spheres, matrices: t.m, colors: t.c, selected:new Uint32Array(m.count), previous:{count:m.count,ids:Uint32Array.from(spheres,(_,i)=>i)} };
      detailed.push(batch);if(m.castShadow)limitShadow(m);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    }
    // tmavý obrys středních a velkých kusů (jen vysoká kvalita, jen poblíž)
    if (hi && !t.far && OUTL[bk]) { const ol = new THREE.InstancedMesh(G[t.kind], outlineMat(OUTL[bk]), m.count); ol.instanceMatrix = m.instanceMatrix; ol.boundingSphere = m.boundingSphere; root.add(ol); if (batch) batch.outline = ol; list.push({m:ol,c:m.boundingSphere.center,radius:m.boundingSphere.radius,outline:true,range:(t.kind === 'cake' || t.kind === 'icing' || bk === 'mCake' ? 240 : t.kind !== bk ? 40 : bk === 'mMound' || bk === 'mCookie' ? 55 : 90)}); }   // obrys doplňkových druhů a drobných kusů jen zblízka (úspora vykreslení)
  }
  // Neuplatněné alternativní modely (např. nepoužité GLB varianty) nejsou ve scéně.
  const used=new Set();root.traverse(n=>{if(n.isMesh)used.add(n.geometry);});
  for(const geo of new Set(Object.values(G)))if(!used.has(geo))geo.dispose();
  root.userData.count = count;
  // před vykreslením každého výřezu: vzdálené dlaždice drobných a středních kusů se nekreslí
  const frustum = new THREE.Frustum();
  root.userData.cull = (camera,level=0,kart,light=null) => {
    wind?.(windTime,kart,level);
    const budget=detailBudget(level);
    const p = camera.position;
    skyline.position.copy(p);skyline.scale.setScalar(camera.far*.83);
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for(const t of list){
      const dx=t.c.x-p.x,dz=t.c.z-p.z;
      const radius=t.radius+t.range*(t.outline?budget.outline:t.small?budget.small:1);
      t.m.visible=dx*dx+dz*dz<radius*radius;
    }
    for (const {m,outline,spheres,matrices,colors,selected,previous} of detailed) {
      const seen=m.visible&&frustum.intersectsSphere(m.boundingSphere),shade=m.visible&&m.castShadow&&light?.intersectsSphere(m.boundingSphere);
      if (!seen && !shade) {
        if (outline) outline.visible = false;
        continue;
      }
      // Nejdřív kusy v dosahu mapy stínů, i když jsou mimo záběr (jejich stín může být vidět), potom ostatní viditelné.
      let n=0;
      if(shade)for(let i=0;i<spheres.length;i++)if(light.intersectsSphere(spheres[i]))selected[n++]=i;
      m.userData.inShadow=n;
      if(seen)for(let i=0;i<spheres.length;i++)if(frustum.intersectsSphere(spheres[i])&&!(shade&&light.intersectsSphere(spheres[i])))selected[n++]=i;
      if(selectChanged(previous,selected,n)){
        for(let j=0;j<n;j++){const i=selected[j];m.setMatrixAt(j,M.fromArray(matrices,i*16));m.setColorAt(j,C.fromArray(colors,i*3));}
        previous.ids.set(selected.subarray(0,n));previous.count=n;
        if(n)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
      }
      m.count=n;if(outline)outline.count=n;
    }
  };
  return root;
}
