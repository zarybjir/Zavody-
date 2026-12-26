import { ringPush } from '../sim/cukrovar.js';
import { dressKarts, updateSyrup } from './cukrovar/kart-sirup.js';
import { EDGE } from '../sim/track.js';
import { introShot } from './intro.js';
import { shower } from './breeze.js';
import {battleView,crumble} from './battle.js';
import {gear} from '../sim/weapons.js';
import {buildFactory} from './factory.js';
import {inside,level} from '../sim/plan.js';
import { machines } from './playground.js';
import { balloons } from './fort.js';
import { buildArena, arenaSky } from './arena-build.js';
import { workshop } from './workshop.js';
import { prizeKart, antenna, scarfRibbon, turboLights, racer, tyre, trim, cakeKart, steeringGear, brakeStrip } from './racers.js';
import { glazeBody } from './glaze.js';
import { boxUV, skinMat } from './workshop-surfaces.js';
// ---------- Vykreslení: scéna, auta, kamera za autem ----------
// Čte stav simulace (World) a mezi dvěma kroky interpoluje podle alpha. Do simulace nezapisuje.
import * as THREE from 'three';
import { angDiff, clamp, damp, lerp } from '../core/util.js';
import { STEP } from '../core/loop.js';
import { mtLevel } from '../sim/kart.js';
import { buildTrack } from './trackmesh.js';
import { warmUp } from './predehrev.js';
import { shadowFrustum } from './stiny.js';
import { GhostView } from './duch.js';
import { PropsView } from './propsmesh.js';
import { splitRects, fitFov } from './layout.js';
import { ItemsView, ITEM_COL, HELD, itemGeo, itemMat } from './itemsmesh.js';
import { Assets, paintedModel, makeSky, centerSky,setSkyPalette } from './assets.js';
import { atmosphereOf,shadowBudget } from './atmosphere-data.js';
import {disposeVisual} from './dispose.js';
import { buildDecor } from './decor.js';
import { buildCover } from './cover.js';
import { outlineMat } from './outline.js';
import { themeOf } from './theme.js';
import { modelGeo } from './merge.js';
import { Stage } from './stage.js';
import { poseTarget } from './kart-motion.js';
import { FIT } from './kart-fit.js';
import { seeThrough, patch as seeThroughMat, aim } from './pruhled.js';
import { fallbackKartGeo,softKartShadow,twinJet,driftSpray,skidMarks } from './kart-detail.js';

const SKY = 0xffe6e2, MT_COL = [0xffffff, 0x4fc3f7, 0xffb300, 0xff4fa3];
// Vzhled jezdců ve stejném pořadí jako DRIVERS v js/sim/world.js: barva auta, hlavy a uší.
export const LOOK = [
  { kart: 0xff6fa8, head: 0xf2a65a, ear: 0xf2a65a },   // zrzavé kotě
  { kart: 0x6fd3ff, head: 0x9a8c7c, ear: 0x6e6257 },   // mourovaté kotě
  { kart: 0xffc233, head: 0xfafafa, ear: 0x2b2b2b },   // černobílé kotě
  { kart: 0x7be08a, head: 0xd9b382, ear: 0x8a5a33 },   // štěně
  { kart: 0xb48cff, head: 0xffffff, ear: 0xffd9e6 },   // králíček
  { kart: 0xff8a3c, head: 0xe8662a, ear: 0x3a2a22 },   // liška
  { kart: 0x35c9b5, head: 0xc9a27a, ear: 0x6b4a33 },   // ježek
  { kart: 0xe84a4a, head: 0x8a5a3a, ear: 0x6b422a },   // medvídek
  { kart: 0x159d9e, head: 0x938892, ear: 0x362a42 },   // mýval
  { kart: 0x9aca32, head: 0xe25724, ear: 0xffe6be },   // panda červená
  { kart: 0x5764fa, head: 0x40cec4, ear: 0xff9023 },   // dráček
];
LOOK.forEach((l, i) => { l.id = i; });
// želé gumy: na zemi u každého kola kruh, jehož záře od středu slábne do ztracena
function gripGlow(wheels){
  const pos=[],col=[],n=20,R=[.0,.26,.44,.62],L=[.55,.80,.22,0];
  for(const {piv} of wheels)for(let i=0;i<n;i++)for(let j=0;j<3;j++){
    const p=(k,q)=>{const a=k/n*Math.PI*2;pos.push(piv.position.x+Math.sin(a)*R[q]*.86,0,piv.position.z+Math.cos(a)*R[q]*1.25);col.push(L[q],L[q],L[q]);};
    p(i,j);p(i,j+1);p(i+1,j+1);p(i,j);p(i+1,j+1);p(i+1,j);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g;
}
const KART_SCALE = 1.3;   // auta se kreslí větší, než jsou v simulaci, aby byla na široké trati vidět
const Q = {}, V = new THREE.Vector3(), UP = new THREE.Vector3(), F = new THREE.Vector3(), LEFT = new THREE.Vector3(), M = new THREE.Matrix4();

// ---------- auto: modely ze souborů (assets/models), náhradou tvary z kódu ----------
export const CARS = ['kosicek', 'kobliha', 'rolada', 'dortik', 'makronka', 'kornout', 'karamel', 'pistacie', 'boruvka'];   // auta v pořadí volby Auto; modely muffin-*.glb a vuz-*.glb, bez nich tvary z kódu
const SEAT = [.99,.72,1.0,.66,.97,.92,.72,.765,.78];   // výška sedadla v jednotlivých korbách
let GLOSS = true;   // lesklé korby a kola (mimo nízkou kvalitu)
const TM=new THREE.Matrix4(),MIRROR=new THREE.Matrix4().makeScale(-1,1,1),ZERO=new THREE.Matrix4().makeScale(0,0,0);
const tyreGeos=new Map();
// geometrie pneumatiky; pro levá kola zrcadlená (s obráceným pořadím vrcholů, aby zůstala přední strana venku)
function tyreGeo(kind,side){
  const key=kind+':'+side;if(tyreGeos.has(key))return tyreGeos.get(key);
  const [simple,color,car]=kind.split(':');
  let g=tyre(simple==='true',+color,+car);
  if(side<0){g=g.clone().scale(-1,1,1);if(g.index){const a=g.index.array;for(let i=0;i<a.length;i+=3){const t=a[i+1];a[i+1]=a[i+2];a[i+2]=t;}}else{const flip=attr=>{const a=attr.array,n=attr.itemSize;for(let i=0;i<attr.count;i+=3)for(let c=0;c<n;c++){const t=a[(i+1)*n+c];a[(i+1)*n+c]=a[(i+2)*n+c];a[(i+2)*n+c]=t;}};for(const k in g.attributes)flip(g.attributes[k]);}}
  boxUV(g,.4);tyreGeos.set(key,g);return g;
}
const vcMat = (color = 0xffffff) => skinMat(GLOSS ? glazeBody(new THREE.MeshPhongMaterial({ vertexColors: true, color, specular: 0xbbbadb, shininess: 42 })) : new THREE.MeshLambertMaterial({ vertexColors: true, color }), 'glaze');   // karosérie a lemy: polevová struktura
// malovaný model hračky (tools: předloha → 3D): barva z textury, měkký lesk, bez kovu
const toyMats=new Map();
// Přebarvení růžové polevy na barvu jezdce: pixel = bílý lesk + k × růžová; růžová se vymění, lesk, těsto, krém a jahody zůstanou.
const TINT='vec3 glaze(vec3 c){ float s=c.r-c.g, q=(c.b-c.g)/max(s,1e-4), m=smoothstep(.03,.1,q)*(1.-smoothstep(.55,.85,q))*smoothstep(.02,.08,s), k=s/.77; return mix(c,max(vec3(0.),vec3(c.g-.004*k))+k*uGlaze,m); }\n';
function tinted(mat,color){
  const uGlaze={value:new THREE.Color(color)};
  mat.onBeforeCompile=(sh)=>{ sh.uniforms.uGlaze=uGlaze; sh.fragmentShader='uniform vec3 uGlaze;\n'+TINT+sh.fragmentShader
    .replace('#include <map_fragment>','vec4 sampled=texture2D(map,vMapUv); diffuseColor*=vec4(glaze(sampled.rgb),sampled.a);')
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=glaze(texture2D(emissiveMap,vEmissiveMapUv).rgb);'); };
  mat.customProgramCacheKey=()=>'glaze'; return mat;
}
// Jezdec v kokpitu: co je pod hranou otvoru (ocas, nohy, boky), se přitiskne k tělu, aby neprorazilo korbu.
const seatedGeos=new Map();
function seated(name,src){
  if(!seatedGeos.has(name)){ const g=src.clone(), p=g.attributes.position, open=(y,a,b)=>{const t=clamp((y-a)/(b-a),0,1);return t*t*.5;};
    for(let i=0;i<p.count;i++){ const y=p.getY(i), side=.29+open(y,.36,.62); p.setXYZ(i,clamp(p.getX(i),-side,side),y,clamp(p.getZ(i),-.2-open(y,.42,.66),.25+open(y,.3,.52))); }
    seatedGeos.set(name,g); }
  return seatedGeos.get(name);
}
function toyModel(name,color=null){
  const src=Assets.models[name]?.getObjectByProperty('isMesh',true); if(!src)return null;
  const id=name+':'+color+':'+GLOSS, body=!name.startsWith('jezdec');
  if(!toyMats.has(id)){ const mat=new (GLOSS?THREE.MeshPhongMaterial:THREE.MeshLambertMaterial)({map:src.material.map,emissiveMap:src.material.map,emissive:0x4a4a4a,...(GLOSS?{shininess:body?46:12,specular:body?0x554a50:0x1a1618}:{})}); mat.userData.toy=id; mat.userData.keep=true; toyMats.set(id,color===null?mat:tinted(mat,color)); }
  const m=new THREE.Mesh(body?src.geometry:seated(name,src.geometry),toyMats.get(id)); m.userData.shared=true; m.name=name; return m;
}
// vlastní kopie sdíleného materiálu pro jedno auto (místní světlo); clone() nepřenáší úpravu shaderu s barvou polevy
function ownToy(mat){ const own=mat.clone(); if(Object.hasOwn(mat,'onBeforeCompile')){own.onBeforeCompile=mat.onBeforeCompile;own.customProgramCacheKey=mat.customProgramCacheKey;} delete own.userData.toy; delete own.userData.keep; return own; }
let wheelGeo=null;
const probes=new Map();
// místa na košíčku v souřadnicích auta: výška polevy před jezdcem (rim: sloupek volantu), zadní stěna (back: brzdová světla, wall: kontrolky turba)
// a kuličky výfuků (jet: střed zadních kuliček nad košíčkem)
function probe(mesh){
  if(!probes.has(mesh.name)){ const p=mesh.geometry.attributes.position; let rim=.8,back=-.4;
    for(let i=0;i<p.count;i++){ const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i); if(x<.2&&z>.34&&z<.56)rim=Math.max(rim,y); if(Math.abs(x-.24)<.13&&y>.46&&y<.7)back=Math.min(back,z); }
    let tip=0; const wall=[0,0,0], balls=[0,0,0,0];
    for(let i=0;i<p.count;i++){ const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i); if(y>.72)tip=Math.min(tip,z); if(y>.52&&y<.74)for(let k=0;k<3;k++)if(Math.abs(x*1.24-.055-k*.103)<.09)wall[k]=Math.min(wall[k],z); }
    for(let i=0;i<p.count;i++){ const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i); if(y>.72&&z<tip+.13&&x>.04&&x<.5){ balls[0]+=x;balls[1]+=y;balls[2]+=z;balls[3]++; } }
    const n=balls[3]||1;
    probes.set(mesh.name,{rim:rim*1.06,back:back*1.2-.03,wall:[.67,...wall.map(z=>z*1.2-.04)],jet:balls[3]?[balls[0]/n*1.24,balls[1]/n*1.06,balls[2]/n*1.2-.03]:[.28,.7,-1.05]}); }
  return probes.get(mesh.name);
}
const lights=new Map(), axleGeos=new Map();   // drobné díly: jedna sdílená geometrie pro každý typ auta
function tailLights([x,y,z]){ const key=[x,y,z.toFixed(3)].join(); if(!lights.has(key)){ const {egg,finish}=workshop(true); for(const s of [-1,1])egg(0xffffff,s*x,y,z,.075,.075,.05); lights.set(key,finish()); } return lights.get(key); }
const pipeGeos=new Map();
function pipes([x,y,z]){   // dva stříbrné výfuky zapuštěné do zádi
  const key=[x,y,z].join(); if(!pipeGeos.has(key)){ const {add,ring,egg,finish}=workshop(true); for(const s of [-1,1]){ add(new THREE.CylinderGeometry(.062,.078,.3,14,1,true).rotateX(-Math.PI/2),0x8f95a6,s*x,y,z+.1); ring(0xa9aebd,s*x,y,z-.05,.06,.011); add(new THREE.CylinderGeometry(.06,.06,.01,14).rotateX(Math.PI/2),0x1d1420,s*x,y,z-.035); } pipeGeos.set(key,finish()); }
  return pipeGeos.get(key);
}
function axles([xf,zf,xr,zr]){   // krátké nápravy schované pod korbou, jen spojují kola s korbou
  const key=[xf,zf,xr,zr].join(); if(!axleGeos.has(key)){ const {add,finish}=workshop(true); for(const [x,z] of [[xf,zf],[xr,zr]])add(new THREE.CylinderGeometry(.09,.09,2*x-.26,8).rotateZ(Math.PI/2),0x2a2030,0,.4,z); axleGeos.set(key,finish()); }
  return axleGeos.get(key);
}
function toyWheel(){   // volant na sloupku, který vychází z polevy
  if(!wheelGeo){ const {add,egg,box,ring,finish}=workshop(true); ring(0x2a1c30,0,0,0,.175,.034); box(0xffb028,0,0,0,.32,.035,.03); egg(0xf42849,0,0,-.02,.055,.055,.035); add(new THREE.CylinderGeometry(.034,.05,.54,8).rotateX(Math.PI/2).translate(0,0,.26),0x2a1c30,0,0,0); wheelGeo=finish(); }
  return wheelGeo;
}
// závěs pro přelet: obloukové křídlo z cukrových pruhů v barvě jezdce na čtyřech tkanicích
const canopies=new Map();
function canopy(color){
  if(canopies.has(color))return canopies.get(color);
  const {add,finish}=workshop(true), N=10, SPAN=2.25, white=0xfff6ea;
  const at=(u,v,h)=>{ const x=(2*u-1), s=Math.sin(x*1.12); return [s*SPAN/Math.sin(1.12), 1.3-1.0*(1-Math.cos(x*1.12))+h+.16*Math.sin(Math.PI*Math.min(1,v*1.25)), .72-1.35*v+.22*x*x]; };
  for(let i=0;i<N;i++){ const pos=[],q=3,m=2; // každý pruh má líc, rub a čela, ať má křídlo tloušťku
    const face=(h,flip)=>{ for(let a=0;a<m;a++)for(let b=0;b<q;b++){ const P=[[a,b],[a+1,b],[a+1,b+1],[a,b+1]].map(([j,k])=>{const u=(i+j/m)/N; return at(u,k/q,h);}); for(const k of flip?[0,2,1,0,3,2]:[0,1,2,0,2,3])pos.push(...P[k]); } };
    face(.1,false); face(0,true);
    for(const v of [0,1])for(let a=0;a<m;a++){ const u0=(i+a/m)/N,u1=(i+(a+1)/m)/N,A=at(u0,v,0),B=at(u1,v,0),C=at(u1,v,.1),D=at(u0,v,.1); for(const p of v?[B,A,D,B,D,C]:[A,B,C,A,C,D])pos.push(...p); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.computeVertexNormals(); add(g,i%2?white:color,0,0,0); }
  for(const sx of [-1,1])for(const [u,v,z] of [[.5+sx*.47,.1,.34],[.5+sx*.47,.85,-.42],[.5+sx*.24,.45,-.05]]){ const a=new THREE.Vector3(...at(u,v,0)),b=new THREE.Vector3(sx*.52,-.92,z),d=a.clone().sub(b),L=d.length();
    const g=new THREE.CylinderGeometry(.018,.018,L,5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize())); g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2); add(g,0x2a1c30,0,0,0); }
  const out=finish(); canopies.set(color,out); return out;
}
const bodyGeo = new Map();   // spojená a zabarvená síť korby podle druhu a barvy
// car = index korby, hero = auto hráče (obrys i na kolech)
export function buildKart(look, car = look.id % 2, hero = true, standalone = false, charm = 0) {
  const color = look.kart;
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  // Původní korby mají polevu v barvě jezdce, při chybě načtení je nahradí geometrie z kódu.
  const prize=car===9||car===10 ? car : 0;
  if(prize)car=3;
  car = ((car % CARS.length) + CARS.length) % CARS.length;
  const simple=!hero || !GLOSS;
  const key = (prize||car) + ':' + (prize?0:color) + (car===3 ? ':'+simple : ''); let bg = bodyGeo.get(key);
  // Košíček: dort v papírovém košíčku, příchuť podle jezdce; jezdec: plyšové zvířátko v celku (bez modelů původní tvary)
  // Ostatní auta: vlastní model s úchyty v kart-fit.js, poleva aut 1–5 má barvu jezdce.
  const spec=FIT[prize||car], muffin=car===0 && !prize ? toyModel('muffin-'+look.id) : null, toy=toyModel('jezdec-'+look.id);
  const shell=muffin || spec && toyModel(spec.model,spec.tint?color:null);
  const p0=muffin&&probe(muffin), fit=!shell ? null : spec || {seat:SEAT[0],driver:-.112,wheels:[.73,.5,.67,-.47],wheel:[p0.rim+.07,.37,.8],brake:[.29,.52,p0.back],lamps:p0.wall,jet:p0.jet};
  let chassis = shell;
  if(shell){
    if(muffin){shell.scale.set(1.24,1.06,1.2);shell.position.z=-.03;} else shell.position.z=spec.dz;
    shell.castShadow=true;
    body.add(shell);
  }else if (bg === undefined) { bg = prize ? prizeKart(prize===9,simple) : car===3 ? cakeKart(color,simple) : fallbackKartGeo(car,color); bodyGeo.set(key, bg); }
  if (!shell && bg) { boxUV(bg, .6); const m = new THREE.Mesh(bg, vcMat()); chassis = m; m.castShadow = true; m.userData.shared = true; const ol = new THREE.Mesh(bg, outlineMat(0.009)); ol.userData.shared = true; m.add(ol); body.add(m); }
  const seatY = fit ? fit.seat : SEAT[car];
  // Jezdec se naklání kolem bodu u sedadla.
  const drv = new THREE.Group(); drv.userData.seatY = seatY + 0.03; body.add(drv);   // jezdec s čepičkou zvlášť: výstavní scéna ho umí postavit vedle auta
  drv.scale.setScalar(fit ? .97 : [.97,.94,.93,.9,.95,.9,.95,.94,.94][car]);
  const fitted=(geo,parent,mat)=>{
    if(mat.map)boxUV(geo,.45);
    const mesh=new THREE.Mesh(geo,mat);
    mesh.castShadow=hero;mesh.userData.shared=true;parent.add(mesh);
    return mesh;
  };
  if(fit) fitted(axles(fit.wheels),body,vcMat());
  else if(!prize) fitted(trim(car,color,simple),body,vcMat());
  if(charm){ const mast=fitted(antenna(charm),body,vcMat()); if(fit?.mast)mast.position.set(fit.mast[0]-.49,fit.mast[1]-.615,fit.mast[2]+.7); }
  let steering=null;
  if(fit||car===3||car>=6||toy){
    steering=fitted(toy?toyWheel():steeringGear(simple),body,vcMat());
    if(fit){const [y,z,tilt]=fit.wheel;steering.position.set(0,y,z);steering.rotation.order='YXZ';steering.rotation.x=tilt;}
    else steering.position.set(0,car===3?.902:seatY+.26,car===3?.356:toy?.3:.18);
  }
  const brakeLight=fitted(fit?tailLights(fit.brake):brakeStrip(car),body,new THREE.MeshBasicMaterial({color:0xc01837}));
  const fur=skinMat(new THREE.MeshPhongMaterial({vertexColors:true,shininess:18,specular:0x271c2f}),'ginger');   // srst: jemná struktura
  if(!toy)fitted(racer(look,simple,!!steering,'body'),drv,fur);
  const model=toy || look.id>=8 && paintedModel(['myval','panda','dracek'][look.id-8]);
  const head=model||fitted(racer(look,simple,!!steering,'head'),drv,fur);
  if(toy){ head.castShadow=hero; drv.add(head); }
  else if(model){
    head.scale.set(1.03,look.id===9?1.14:1.04,look.id===8?.91:1);
    head.castShadow=hero;
    drv.add(head);
  }
  if(toy)head.position.set(0,-.36,.02); else head.position.set(0,model?(look.id===8?.82:.865):.45,-.08);
  const scarf=simple||toy?null:scarfRibbon(look.id), lamps=hero?turboLights(car,fit?.lamps):null;
  if(scarf)drv.add(scarf);
  if(lamps)body.add(lamps);
  drv.position.z=fit ? fit.driver : [-.112,-.095,-.118,0,-.116,-.16,-.116,-.11,-.11][car];
  const seatPivot=seatY+.03;
  drv.position.y=seatPivot;
  // Nová kola se otáčejí ve stejném závěsu jako původní.
  const W4=fit?.wheels||[.74,.6,.74,-.6];
  const wheels = [[W4[0], W4[1]], [-W4[0], W4[1]], [W4[2], W4[3]], [-W4[2], W4[3]]].map(([x, z]) => {
    const piv = new THREE.Group(); piv.position.set(x, 0.4, z); body.add(piv);
    const rubber=skinMat(new THREE.MeshPhongMaterial({vertexColors:true,shininess:31,specular:0x393146}),'sponge');
    const w=standalone?fitted(tyre(simple,color,car),piv,rubber):new THREE.Object3D();piv.add(w);   // v závodě kreslí kola instancované sítě (View.tyres), ve výstavní scéně vlastní
    piv.scale.x=Math.sign(x);
    return { piv, w, front: z > 0, side:Math.sign(x) };
  });
  const gWing=modelGeo('kluzak');
  const spray=driftSpray(simple,W4[2]), sparks=[spray];
  body.add(spray);
  const flame=twinJet(car,!GLOSS,fit?.jet);body.add(flame);
  const jet=[flame.userData.x,flame.position.y,flame.position.z];
  if(spec?.pipes&&fit) fitted(pipes(fit.jet),body,vcMat());
  // jiskřičky za výfuky (jen auto hráče): hvězdičky, které za jízdy odlétají dozadu
  const stars = hero ? Array.from({ length: 6 }, (x, i) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffffff : 0xffb8e6 })); m.userData.ph = i / 6; m.userData.sx = i % 2 ? 0.28 : -0.28; body.add(m); return m; }) : [];
  // kluzák z oplatky: rozloží se při plachtění (viz kart.js)
  const wing = new THREE.Group(); wing.position.set(0, fit ? 1.95-SEAT[0]+seatY : 1.95, -0.1);   // lana končí u korby i na nízkých autech
  wing.visible = false; body.add(wing);
  if (toy) { const m = new THREE.Mesh(canopy(color), new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 30, specular: 0x332a30 })); m.userData.shared = true; m.castShadow = true; wing.add(m); }
  else if (gWing) { const m = new THREE.Mesh(gWing, vcMat()); m.userData.shared = true; wing.add(m); }
  else {
    for (const sx of [-1, 1]) {
      const half = new THREE.Group(); half.rotation.z = sx * 0.14; wing.add(half);
      for (let j = 0; j < 4; j++) {   // křídlo ze čtyř dílů, ke konci užší; střídá se oplatka a krém
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 1.25 - j * 0.2), lam(j % 2 ? 0xfff1f6 : 0xf0c27a)); p.position.set(sx * (0.28 + j * 0.55), 0, -j * 0.06); half.add(p);
      }
    }
    for (const sx of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.75, 0.06), lam(0xe0608c)); st.position.set(sx * 0.45, -0.38, 0.1); wing.add(st); }
  }
  // lízátkový štít: průhledná bublina kolem auta; držený předmět: barevná kulička nad jezdcem
  const bubble = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 12), new THREE.MeshBasicMaterial({ color: ITEM_COL[4], transparent: true, opacity: 0.3, depthWrite: false })); bubble.position.y = 0.8; bubble.visible = false; g.add(bubble);
  const held = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); held.position.set(0, 2.05, -0.2); held.visible = false; body.add(held);
  // držený předmět jako model (bez modelů zůstává barevná kulička)
  held.userData.kids=HELD.map(n=>{const g=n&&itemGeo(n);if(!g)return null;const c=new THREE.Mesh(g,itemMat());c.userData.shared=true;c.visible=false;c.scale.setScalar(n==='p-slehacka'?.26:.44);held.add(c);return c;});
  held.position.y=held.userData.kids.some(Boolean)?2.8:2.05;
  // trojité turbo: model podle zbývajících nábojů
  held.userData.troj=[null,'trojka1','trojka2'].map(n=>{if(!n)return null;const c=new THREE.Mesh(itemGeo(n),itemMat());c.userData.shared=true;c.visible=false;c.scale.setScalar(.44);held.add(c);return c;});
  // magnet: zlatý prstenec kolem auta, želé gumy: měkká zelená záře kolem každého kola
  const magnet=new THREE.Mesh(new THREE.TorusGeometry(1.9,.07,6,40),new THREE.MeshBasicMaterial({color:0xffc24a,transparent:true,opacity:.8,depthWrite:false}));magnet.rotation.x=-Math.PI/2;magnet.position.y=.6;magnet.visible=false;g.add(magnet);
  const grip=new THREE.Mesh(gripGlow(wheels),new THREE.MeshBasicMaterial({color:0x48de83,vertexColors:true,transparent:true,opacity:.44,depthWrite:false,blending:THREE.AdditiveBlending}));grip.position.y=.07;grip.visible=false;g.add(grip);
  const wave=new THREE.Mesh(new THREE.RingGeometry(.925,1,44),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,color:0x42fafe,depthWrite:false,transparent:true}));
  wave.rotation.x=-Math.PI/2;wave.position.y=.35;wave.visible=false;g.add(wave);
  const shadow=softKartShadow();
  g.scale.setScalar(KART_SCALE);
  return { jet, track:Math.abs(W4[2]), chassis, simple, scarf, lamps, tyreKey: simple+':'+color+':'+car, g, body, drv, head, steering, brakeLight, hero, seatPivot, wheels, sparks, stars, flame, wing, bubble, held, shadow, wave, magnet, grip, up: new THREE.Vector3(0, 1, 0), spin: 0, roll: 0, pitch:0, suspension:0, prevSpeed:null, glide: 0 };
}

// ---------- kamera za autem ----------
// Sleduje směr pohybu (ne natočení auta), takže je v driftu vidět úhel smyku.
const PROBE = { x: 0, y: 0, z: 0, vx: 0, vz: 0, assist: false, wtx: 0, wtz: 0 }, CAM_T = { radius: 0.7, wallFric: 0, wallBounce: 0, wallH: 1 };
export class ChaseCam {
  constructor() { this.cam = new THREE.PerspectiveCamera(62, 1, 0.3, 900); this.yaw = null; this.y = 0; this.fov = 62; this.pull = 1; }
  update(k, pos, yaw, track, T, dt, back, dynamic=true) {
    const sp = Math.hypot(k.vx, k.vz);
    const want = track.isArena ? yaw : sp > 3 && k.vf > 0 ? Math.atan2(k.vx, k.vz) : yaw;
    if (this.yaw === null) {
      this.yaw=want;this.y=pos.y;this.sweep=this.lift=this.surge=this.view=this.rise=this.wide=0;this.speed=sp;
    }
    // Při driftu ukázat vnitřek zatáčky. Ve vzduchu rozšířit pohled na doskok.
    const action=dynamic && !back && !track.isArena;
    const accel=dt>0?clamp((sp-this.speed)/dt,0,20):0;
    this.speed=sp;
    this.sweep=damp(this.sweep,action?k.drift*clamp(sp/23,0,1):0,6,dt);
    this.lift=damp(this.lift,action && !k.ground?clamp(k.airT*3,0,1):0,6,dt);
    this.surge=damp(this.surge,action?Math.max(accel/20,k.boostT>0?1:0):0,7,dt);
    this.yaw += angDiff(this.yaw, want) * (1 - Math.exp((track.isArena?-12:-5) * dt));
    this.y = damp(this.y, pos.y, k.ground ? 10 : 4, dt);
    const dir = back ? this.yaw + Math.PI : this.yaw, sx = Math.sin(dir), sz = Math.cos(dir);
    const pace = dynamic?clamp((sp-26)/22,0,1):0;
    // Na otevřené římse pomalu rozšířit pohled dolů, bez pohybu při
    // vypnuté dynamické kameře. Za zatáčkou dál platí kontrola stěn.
    let open=0;
    if(action && (track.id==='pendrekova-jeskyne'||track.id==='pendrekova-propast') && k.rib===0){
      const road=track.main;
      for(const ahead of [0,8,16]){
        const i=road.index((k.ms+ahead)%road.len);
        if(road.eL[i]===EDGE.none || road.eR[i]===EDGE.none)open+=1/3;
      }
    }
    this.ledge=damp(this.ledge??0,open,2.4,dt);
    // trať může v datech předepsat mírné natočení k výhledu a zdvih kamery (look v popisu světa); auto zůstává v záběru
    let turn=0,rise=0,wide=0; const L=(track.def?.propast||track.def?.cukrovar)?.look;
    if(L&&action&&k.ground){ if(k.rib===0){ const s=((k.ms%track.main.len)+track.main.len)%track.main.len; for(const [a,b,w,h=0,f=0] of L.main)if(s>a&&s<b){turn=w;rise=h;wide=f;} } else turn=L.branches[track.ribs[k.rib]?.name]||0; }
    this.view=damp(this.view??0,turn,1.5,dt);
    this.rise=damp(this.rise??0,rise,1.5,dt);
    this.wide=damp(this.wide??0,wide,1.5,dt);
    // Na rampě chybí k.ms. Průlet proto rámujeme podle vzdálenosti od hrany
    // podél hlavní trati, včetně prvních metrů letu s otevřeným křídlem.
    const factory=track.def?.cukrovar;
    let framing=0;
    if(action && factory && (k.rib===0 || k.gramp || k.glide)){
      const d=(k.prog ?? k.ms)-factory.marks.gap;
      const u=clamp(Math.min((d+57)/49,(48-d)/38),0,1);
      if(Number.isFinite(u)) framing=u*u*(3-2*u);
    }
    this.panorama=action && factory ? damp(this.panorama??0,framing,9,dt) : 0;
    const panorama=this.panorama<.0001 ? 0 : this.panorama;
    const dist = 6.3 + this.ledge*1.65 + this.surge*.74 + this.lift*.85 - 1.2*pace;   // ve vyšších třídách je kamera blíž a níž, rychlost je víc znát
    let cx = pos.x - sx * dist, cz = pos.z - sz * dist, cy = this.y + 3.9 + this.ledge*1.65 - .5*pace + this.lift*.95 + this.rise;   // kamera je nad autem, aby přes něj byla vidět trať
    cy=lerp(cy,pos.y+5.25,panorama);
    if(track.isArena){
      cx-=sx*5;cz-=sz*5;cy=pos.y+9.4;
    }
    // kamera nesmí skončit ve zdi, domě ani velké dekoraci: po spojnici od auta se hledá nejvzdálenější volné místo
    let free = 1;
    for (let n = 2; n <= 8; n++) {
      const t = n / 8; PROBE.x = pos.x + (cx - pos.x) * t; PROBE.z = pos.z + (cz - pos.z) * t; PROBE.y = pos.y + (cy - pos.y) * t - 0.6; PROBE.vx = PROBE.vz = 0;
      const x0 = PROBE.x, z0 = PROBE.z; track.walls(PROBE, CAM_T);
      if (Math.hypot(PROBE.x - x0, PROBE.z - z0) > 0.02) { free = (n - 1) / 8; break; }
    }
    this.pull = free < this.pull ? damp(this.pull, free, 14, dt) : damp(this.pull, free, 3, dt);
    if (this.pull < 0.995) { cx = pos.x + (cx - pos.x) * this.pull; cz = pos.z + (cz - pos.z) * this.pull; }
    if(track.plan){
      // Paprsek od hlavy řidiče nesmí projít stropem ani přilehlou rampou.
      cy=pos.y+6.6;
      for(let j=0;j<=16;j++){
        const t=j/16,x=lerp(pos.x,cx,t),z=lerp(pos.z,cz,t);
        for(const p of track.plan.decks)if(inside(p,x,z,.45)){
          const h=level(p,x,z);
          if(h>pos.y+3&&h<cy+2.1)cy=Math.max(pos.y+2.3,h-2.1);
        }
      }
    }
    track.ground(cx, track.plan?pos.y+.5:track.def?.air?pos.y+2.5:cy+3, cz, 0, Q); if (cy < Q.y + 0.8) cy = Q.y + 0.8;   // kamera zůstává nad povrchem (kde vedou cesty nad sebou, nehledat vyšší patro)
    if(factory){   // pohled neprojde obřím kroužkem ani při letu těsně u jeho okraje
      const p=ringPush({y:factory.YC,R:(factory.RO+factory.RI)/2,r:(factory.RO-factory.RI)/2},cx,cy,cz,1.6);
      if(p){ cx+=p.nx*p.gap; cy+=p.ny*p.gap; cz+=p.nz*p.gap; }
    }
    this.cam.position.set(cx, cy, cz);
    const look=7+this.lift*3,side=back?0:this.sweep*1.6-look*Math.tan(this.view);
    const aimY=lerp(this.y,pos.y,.5)+1.3-this.lift*.85-this.ledge*1.4-this.rise*.6;
    this.cam.lookAt(pos.x+sx*look-sz*side,lerp(aimY,cy-.245*(look+dist),panorama),pos.z+sz*look+sx*side);
    this.fov = damp(this.fov, dynamic ? 62+18*clamp((sp-12)/32,0,1)+this.surge*7+this.lift*3 : 70, 4, dt);   // širší záběr ve vyšší rychlosti
    const aspect=this.cam.aspect;
    const base=fitFov(this.fov+this.wide,aspect);
    // Úzké výřezy dvou hráčů si ponechají limit 95°, široké zohlední výšku okna.
    const limit=95+9*clamp((aspect-1.3)/.3,0,1);
    const target=panorama>0 ? fitFov(104,aspect,limit) : base;
    this.cam.fov = lerp(base,target,panorama); this.cam.updateProjectionMatrix();
  }
}

const fullScreen=splitRects(1);
export class View {
  constructor(renderer, world, quality, rects) {
    this.renderer = renderer; this.world = world; this.quality = quality; this.detailLevel=0; GLOSS = quality !== 'low';
    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color(0xbfe9ff); this.skyDome = makeSky(scene, quality); scene.fog = new THREE.Fog(SKY, quality === 'low' ? 105 : 135, quality === 'low' ? 565 : 735);
    const hemi = this.hemi = new THREE.HemisphereLight(0xffffff, 0xe7c2b2, quality === 'low' ? 1.42 : 1.15); scene.add(hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xfff0d2, quality === 'low' ? 1.96 : 2.22); sun.position.set(0.5, 1, 0.3); scene.add(sun, sun.target);
    // skutečné stíny jen při vysoké kvalitě: auta a objekty vrhají stín na trať v okolí kamery
    this.shadows = quality === 'high'; renderer.shadowMap.enabled = this.shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (this.shadows) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = c.bottom = -38; c.right = c.top = 38; c.near = 10; c.far = 220; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; }
    this.track = null; this.trackMesh = null; this.decor = null;
    this.cams = [new ChaseCam()]; this.backs = [false]; this.rects = splitRects(1); this.karts = []; this.props = null; this.items = null; this.w = this.h = 1;
    this.stage = null; this.show = null;   // show = { mode, list, free }: místo závodu se kreslí výstavní scéna (stage.js)
    this.bind(world,rects);
  }
  get cc() { return this.cams[0]; }   // kamera prvního hráče (nástroje)
  // nový závod na stejné trati: auta a objekty se vytvoří znovu, trať zůstává.
  // rects = výřezy obrazovky (viz layout.js); výřez i sleduje auto i
  bind(world, rects = splitRects(1)) {
    this.world = world; this.rects = rects;
    this.crumble?.restore();this.crumble=null;
    disposeVisual(this.battle);
    this.battle=world.arena?battleView(world,this.quality):null;
    if(this.battle)this.scene.add(this.battle);
    if (world.track !== this.track) {   // jiná trať: geometrie trati a dekorace se postaví znovu
      for(const o of [this.trackMesh,this.decor])disposeVisual(o);
      if(this.cover){this.scene.remove(this.cover.group);this.cover.group.userData.dispose?.();}
      this.track = world.track; this.trackMesh = world.arena ? new THREE.Group() : buildTrack(world.track, this.quality, Assets.tex); this.decor = world.arena?.factory ? buildFactory(world.arena.plan,this.quality) : world.arena ? buildArena(world,this.quality) : buildDecor(world.track, this.quality); this.scene.add(this.trackMesh, this.decor);
      this.machines=machines(world,this.quality);this.trackMesh.add(this.machines);
      this.cover = world.arena ? null : buildCover(world.track, this.quality); if(this.cover) this.scene.add(this.cover.group);
      const TH=themeOf(world.track), atm=atmosphereOf(world.arena?(world.arena.factory?'cokoladova-spirala':arenaSky(world.track.def.id)):world.track.id,this.quality);
      this.scene.background.set(atm.horizon);this.scene.fog.color.set(atm.horizon);
      this.weatherFar=!world.arena&&['bonbonove-mesto','cukrova-hora'].includes(world.track.id)?atm.far:0;
      this.weatherNear=atm.near;this.scene.fog.near=atm.near;this.scene.fog.far=atm.far;
      this.skyDome.visible=!world.track.def.propast&&!world.track.def.symfonie&&!(world.track.def.velryba&&Assets.tex['v-more'])&&!(world.track.def.cukrovar&&Assets.tex['c-panorama']);   // propast má vlastní pozadí
      setSkyPalette(this.skyDome,atm);this.lightDirection=atm.direction?new THREE.Vector3(...atm.direction).normalize().multiplyScalar(100):null;
      this.sun.color.set(atm.key??(world.track.id==='pernikova-vesnicka'?0xffc089:TH.sun));this.sun.intensity=atm.sun*1.07;
      this.fresh=true;
      this.hemi.color.set(atm.fill??(world.track.id==='pernikova-vesnicka'?0xdad7ff:TH.sky));this.hemi.groundColor.set(atm.ground);this.hemi.intensity=atm.hemi*.9;
    }
    if(this.shadows){
      const b=shadowBudget(rects.length),shadow=this.sun.shadow;
      if(shadow.mapSize.x!==b.size){shadow.map?.dispose();shadow.map=null;shadow.mapSize.set(b.size,b.size);}
      const c=shadow.camera;c.left=c.bottom=-b.radius;c.right=c.top=b.radius;c.updateProjectionMatrix();
    }
    if(world.arena?.mode==='last')this.crumble=crumble(this.decor,world.arena);
    while (this.cams.length < rects.length) this.cams.push(new ChaseCam());
    this.cams.length = rects.length;
    for(const c of this.cams){c.yaw=null;c.pull=1;} this.backs = rects.map(() => false);
    for(const m of this.karts){disposeVisual(m.g);disposeVisual(m.shadow);disposeVisual(m.marks);}
    if (this.props) this.props.dispose();
    this.props = new PropsView(this.scene, world, this.quality);
    if (this.items) this.items.dispose();
    this.items = new ItemsView(this.scene, world);
    for(const t of this.tyres||[]){t.removeFromParent();t.dispose();}
    this.karts = world.karts.map((k, i) => { const m = buildKart(LOOK[k.look], k.car, i < Math.max(1, world.humans), false, i<world.humans ? world.charm : 0); if(['balloons','blitz'].includes(world.arena?.mode))balloons(m); m.shadow.material.opacity = this.shadows ? 0.30 : 0.53; this.scene.add(m.g, m.shadow); return m; });
    if (this.trackMesh.userData.sampleLamp) for (const m of this.karts) {
      // Textury zůstávají společné, barvu má každá motokára vlastní.
      m.litParts = [];
      for (const part of [m.chassis, m.head]) {
        if (!part?.material?.color || !part.material.emissive) continue;
        if (part.material.userData.toy) part.material = ownToy(part.material);
        const mat = part.material;
        m.litParts.push({ mat, base: mat.color.clone() });
      }
    }
    if (world.sugar) dressKarts(this.karts);   // sirup a mašle v Duhovém cukrovaru
    // V arénách se podlahy pohybují nebo propadají.
    if(!world.arena && GLOSS)for(const m of this.karts)if(m.hero){
      m.marks=skidMarks(m.track*KART_SCALE);this.scene.add(m.marks);
    }
    for (const c of this.cams) c.yaw = null;
    // pneumatiky všech aut: jedna síť na úroveň detailu a stranu (zrcadlená kola mají vlastní geometrii)
    this.tyres=[];
    const kinds=[...new Set(this.karts.map(m=>m.tyreKey))];
    for(const key of kinds)for(const side of [1,-1]){
      const list=[];for(const m of this.karts)if(m.tyreKey===key)for(const w of m.wheels)if(w.side===side)list.push(w.w);
      if(!list.length)continue;
      const mesh=new THREE.InstancedMesh(tyreGeo(key,side),this.tyreMat||(this.tyreMat=skinMat(new THREE.MeshPhongMaterial({vertexColors:true,shininess:31,specular:0x393146}),'sponge')),list.length);
      mesh.userData.list=list;mesh.frustumCulled=false;mesh.castShadow=this.shadows;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.scene.add(mesh);this.tyres.push(mesh);
    }
    for(const m of this.karts)seeThrough(m.g);
    if(this.tyreMat)seeThroughMat(this.tyreMat);
    for(const g of this.ghosts||[])g.dispose();
    this.ghosts=(world.trial?.ghosts||[]).map(g=>new GhostView(this.scene,g,buildKart,LOOK[g.look],KART_SCALE));   // časovka
    // shadery celé tratě se připraví při nahrávání, ne až při prvním pohledu během jízdy
    const fresh=this.fresh;this.fresh=false;
    if(fresh)this.renderer.compile(this.scene,this.cams[0].cam);
    this.trackMesh.userData.prepare?.(this.cams.map(c=>c.cam));
    if(this.renderer.setScissor)warmUp(this.renderer,this.scene,this.cams[0].cam,this.items.samples(),fresh?[]:[this.trackMesh,this.decor,this.cover?.group]);
  }
  resize(w, h) { this.w = w; this.h = h; }

  // alpha = podíl mezi posledními dvěma kroky simulace, dt = čas od minulého snímku
  frame(alpha, dt, ambientFx = true) {
    this.renderer.info.autoReset=false;this.renderer.info.reset();
    if (this.show) { if (!this.stage) this.stage = new Stage((l, c, h, charm) => buildKart(l, c, h, true, charm), LOOK, this.quality); this.stage.set(this.show.mode, this.show.list); this.stage.render(this.renderer, this.w, this.h, this.show.free, this.show.angle); return; }
    const T = this.world.T, track = this.world.track;
    this.world.karts.forEach((k, i) => {
      const m = this.karts[i];
      const x = lerp(k.px, k.x, alpha), y = lerp(k.py, k.y, alpha), z = lerp(k.pz, k.z, alpha), yaw = k.pyaw + angDiff(k.pyaw, k.yaw) * alpha;
      if (m.litParts) {
        const [r,g,b] = this.trackMesh.userData.sampleLamp(x, y + 1, z);
        for (const { mat, base } of m.litParts) {
          mat.color.setRGB(base.r*(.89+.65*r/(1+r)), base.g*(.95+.56*g/(1+g)), base.b*(1.04+.62*b/(1+b)));
        }
      }
      // orientace: nahoru podle povrchu (vyhlazeně), vpřed podle natočení; v driftu je korba vytočená dovnitř zatáčky
      m.up.lerp(V.set(k.ground ? k.nx : 0, k.ground ? k.ny : 1, k.ground ? k.nz : 0), 1 - Math.exp(-(k.ground ? 14 : 3) * dt)).normalize();
      const vy = yaw - k.drift * 0.2;
      // při plachtění se rozloží kluzák a auto se skloní podle dráhy letu a nakloní do zatáčky
      m.glide = damp(m.glide, k.glide ? 1 : 0, k.glide ? 12 : 18, dt);
      m.wing.visible = m.glide > 0.03; m.wing.scale.set(m.glide, 1, 0.4 + 0.6 * m.glide);
      const pitch = k.glide ? clamp(k.vy / (Math.hypot(k.vx, k.vz) || 1), -0.7, 0.4) : 0;
      UP.copy(m.up); F.set(Math.sin(vy), pitch, Math.cos(vy)); if (!k.glide) F.addScaledVector(UP, -UP.dot(F)); F.normalize();
      if (k.glide) UP.addScaledVector(F, -UP.dot(F)).normalize();
      LEFT.crossVectors(UP, F);
      m.g.quaternion.setFromRotationMatrix(M.makeBasis(LEFT, UP, F));
      const hop = k.hopT > 0 ? Math.sin(Math.PI * (1 - k.hopT / 0.25)) * 0.22 : 0;
      m.g.position.set(x, y + hop, z);
      m.g.visible = !(k.resT > 0) || this.world.tick % 24 < 14;   // po návratu na trať auto bliká
      const pose=poseTarget(k,m.prevSpeed??k.vf,dt,T.vMax,ambientFx?this.world.time:0,m.hero);
      m.prevSpeed=k.vf;
      m.roll=damp(m.roll,pose.roll,8,dt);m.pitch=damp(m.pitch,pose.pitch,9,dt);
      m.suspension=damp(m.suspension,pose.compression,15,dt);
      m.body.rotation.z=m.roll;m.body.rotation.x=m.pitch;
      m.body.position.y=damp(m.body.position.y,pose.bob,13,dt);
      m.body.scale.y=1-m.suspension;
      if(this.world.arena){
        const squash=clamp(k.hitV/28,0,1)*.15;
        m.body.scale.x=1-squash*Math.abs(k.kickSide);
        m.body.scale.z=1-squash*Math.abs(k.kickLong);
        m.body.scale.y+=squash*.42;
      }
      if(m.steering){
        m.steering.rotation.z=damp(m.steering.rotation.z,-k.steer*.34,14,dt);
      }
      if (m.syrup) updateSyrup(m, k, dt, this.world.time);
      const braking=this.world.ctl?.[i]?.brake>.1&&k.vf>0;
      m.brakeLight.material.color.setHex(braking?0xff7350:0xb40e2e);
      m.scarf?.userData.update(ambientFx?this.world.time:0,pose.speed,k.drift||k.steer,k.boostT>0);
      m.head.rotation.y=damp(m.head.rotation.y,-k.steer*.24-k.drift*.1,10,dt);
      m.head.rotation.x=damp(m.head.rotation.x,pose.driverPitch*.48+(braking?.066:0),12,dt);
      m.head.rotation.z=damp(m.head.rotation.z,-pose.driverLean*.39,9,dt);
      m.drv.rotation.z=damp(m.drv.rotation.z,m.steering?pose.driverLean*.62:pose.driverLean,9,dt);
      m.drv.rotation.x=damp(m.drv.rotation.x,pose.driverPitch,9,dt);
      m.drv.rotation.y=damp(m.drv.rotation.y,-k.steer*.10,8,dt);
      m.drv.position.y=m.seatPivot+(ambientFx?pose.driverBob:0);
      m.body.rotation.y = k.spinT > 0 ? (1 - k.spinT) * Math.PI * 4 : 0;   // po zásahu se auto dvakrát otočí
      m.bubble.visible = k.blockT > 0 || (k.shield > 0 && (k.shield > 1.5 || this.world.tick % 16 < 10));   // před koncem štít bliká
      m.magnet.visible=k.magnetT>0&&(k.magnetT>1.5||this.world.tick%16<10);if(m.magnet.visible){m.magnet.rotation.z=this.world.tick/12;m.magnet.scale.setScalar(1+.08*Math.sin(this.world.tick/6));}
      m.grip.visible=k.gripT>0&&k.ground&&(k.gripT>1.5||this.world.tick%16<10);if(m.grip.visible)m.grip.material.opacity=.44+(ambientFx?.10*Math.sin(this.world.time*7):0);
      m.wave.visible=k.waveT>0;
      if(m.wave.visible){m.wave.scale.setScalar(12*(1-k.waveT/.48)/KART_SCALE);m.wave.material.opacity=k.waveT*2;}
      m.held.visible = k.item > 0 || k.itemT > 0; if (m.held.visible) { const extra=this.world.arena&&gear[k.item],it = extra?99:k.item || 1 + (this.world.tick >> 3) % (HELD.length-1), kids = m.held.userData.kids; const ch=it===6&&k.item===6?k.charges||3:3,tr=m.held.userData.troj;kids?.forEach((c,j)=>{if(c)c.visible=j===it&&!(j===6&&ch<3&&tr?.[ch]);});tr?.forEach((c,j)=>{if(c)c.visible=it===6&&j===ch;});m.held.material.visible=!kids?.[it];m.held.material.color.set(extra?extra[2]:ITEM_COL[it]??0xffffff);m.held.rotation.y=this.world.tick/40; }
      m.spin = (m.spin + k.vf * dt / 0.395) % (2*Math.PI);
      // Stejných šest jisker pro náraz, závětří i výfuk. Náraz vychází z místa kontaktu.
      for (const s of m.stars) {
        const seed=s.userData.ph, ph=(seed+this.world.tick/60)%1;
        s.visible=k.draft>0 || (ambientFx && (k.contactT>0 || k.landingT>.5 || Math.abs(k.vf)>8 && k.boostT>0));
        if(!s.visible)continue;
        if(k.contactT>0){
          const u=1-k.contactT/.18, power=Math.min(1,k.lastImpact/12),fan=(seed-.42)*u*1.6;
          s.position.set(k.contactX*(.93+u*.36)+fan,.42+u*(1+seed)*power-u*u*.5,k.contactZ-u*(.6+seed));
          s.scale.setScalar((1-u)*(.6+power));
          s.material.color.setHex(seed<.5?0xffffff:k.contactKind==='wall'?0xffa52f:0xffe566);
        }else if(ambientFx && k.landingT>.5){
          // Krátký vějíř zpod kol po přesném dopadu.
          const u=(.85-k.landingT)/.35;
          s.position.set(Math.sign(s.userData.sx)*(.65+u*(1+seed)),.16+Math.sin(u*Math.PI)*(.25+seed),.45-u*3);
          s.scale.setScalar(1.45*(1-u));
          s.material.color.setHex(seed<.5?0xffde55:0x81fff0);
        }else if(k.draft>0){
          s.position.set(Math.sign(s.userData.sx)*(1.02+ph*.28),.38+seed*.8,1.3-ph*3.1);
          s.scale.set(.32,.32,(1+k.draft*6)*Math.sin(ph*Math.PI));
          s.material.color.setHex(k.draft>=1?0xffdc58:0x98faff);
          s.rotation.set(0,0,0);
          continue;
        }else{
          s.position.set(Math.sign(s.userData.sx)*m.jet[0]+Math.sin(ph*9+seed*20)*.12,m.jet[1]+ph*.5+Math.sin(ph*13)*.08,m.jet[2]-ph*1.6);
          s.scale.set(.46*(1-ph),.46*(1-ph),2.6*(1-ph));
          s.rotation.set(.16,0,0);
          s.material.color.setHex(seed<.5?0xfffdd5:0xffbb42);
          continue;
        }
        s.rotation.set(ph*6,ph*9,0);
      }
      for(const w of m.wheels){
        w.w.rotation.x=m.spin;
        w.piv.rotation.y=damp(w.piv.rotation.y,w.front?-k.steer*.43:0,16,dt);
        w.piv.position.y=damp(w.piv.position.y,.4+pose.wheelTravel-w.side*m.roll*.32,15,dt);
      }
      const lv = mtLevel(k, T);
      if(m.lamps){
        m.lamps.visible=lv>0;
        m.lamps.geometry.setDrawRange(0,lv*m.lamps.userData.pairSize);
        m.lamps.material.color.setHex(MT_COL[lv]);
      }
      const contact=k.ground && k.hopT<=0 && k.resT<=0 && !k.out && !(k.falling>0) && k.spinT<=0;
      const spray=m.sparks[0];
      spray.visible=contact && k.drift!==0;
      if(spray.visible)spray.userData.update(ambientFx?this.world.time:0,lv,MT_COL[lv],k.drift,pose.speed);
      if(m.marks){
        const sliding=contact && ambientFx && k.rib>=0 && (k.drift!==0 || (braking && this.world.ctl[i].brake>.72 && k.vf>12));
        V.set(x,y,z).addScaledVector(F,-.6*KART_SCALE).addScaledVector(UP,.035);
        m.marks.userData.update(this.world.time,sliding,V,LEFT);
      }
      m.flame.visible=k.boostT>0;
      const pulse=ambientFx?.11*Math.sin(this.world.time*39+i):0;
      m.flame.scale.set(1,1,(.68+.46*pose.speed+pulse)*clamp(k.boostT*8,0,1));
      // stín na povrchu pod autem – při skoku ukazuje, kam auto dopadne
      (k.trk||track).ground(x, y + 0.3, z, 0, Q);
      m.shadow.position.set(x + Q.nx * 0.05, Q.y + Q.ny * 0.05, z + Q.nz * 0.05);
      m.shadow.quaternion.setFromUnitVectors(V.set(0, 0, 1), UP.set(Q.nx, Q.ny, Q.nz));
      const shadowScale=clamp(1+(y-Q.y)*.035,1,1.65);
      m.shadow.scale.set(shadowScale*1.24,shadowScale*1.29,1);
      m.shadow.material.opacity=(this.shadows?.72:.82)*clamp(1-(y-Q.y)*.085,.10,1);
      if(this.world.arena){
        m.balloons?.forEach((b,j)=>{b.visible=j<k.lives;});
        m.g.visible=!k.out;m.shadow.visible=!k.out&&!(k.falling>0);
        if(k.falling>0)m.g.visible=k.falling>.56;
        m.bubble.visible=k.immune>0||k.shield>0;
      }
      m.yaw = yaw;
    });
    if(this.ghosts?.length){ const t=this.world.race.t+(alpha-1)*STEP; for(const g of this.ghosts)g.frame(t,dt,this.cams[0].cam.position,this.world.time); }
    // pneumatiky: matice z kol (po pózách aut), skrytá auta bez kol
    if(this.tyres.length){
      for(const m of this.karts)m.g.updateMatrixWorld(true);
      for(const mesh of this.tyres){
        mesh.userData.list.forEach((w,i)=>{
          let a=w;while(a&&a.visible)a=a.parent===this.scene?null:a.parent;
          if(a&&!a.visible){mesh.setMatrixAt(i,ZERO);return;}
          TM.copy(w.matrixWorld);if(w.parent.scale.x<0)TM.multiply(MIRROR);mesh.setMatrixAt(i,TM);
        });
        mesh.instanceMatrix.needsUpdate=true;
      }
    }
    this.battle?.userData.update(dt);
    this.crumble?.update();
    this.machines.userData.update(this.world);
    const weather=this.weatherFar&&ambientFx&&this.quality!=='low'&&this.detailLevel<2?shower(this.world.time):0;
    if(this.weatherFar){
      this.scene.fog.near=this.weatherNear*(1-.32*weather);
      this.scene.fog.far=this.weatherFar*(1-.24*weather);
    }
    this.decor.userData.animate(this.world, this.karts, ambientFx);
    this.trackMesh.userData.flow?.(ambientFx ? this.world.time : 0,weather,this.world);
    this.props.frame(alpha, dt); this.items.frame(dt);
    // každý hráč má svůj výřez a kameru; scéna je společná
    // Přelet ukazuje stejné místo všem. Výřezy se rozdělí až u detailu jezdců.
    const rects = this.intro && this.intro.time<3 ? fullScreen : this.rects;
    const R = this.renderer, n = rects.length;
    R.setScissorTest(n > 1);
    if (n === 3) { R.setViewport(0, 0, this.w, this.h); R.setScissor(0, 0, this.w, this.h); R.setClearColor(0x1b1020); R.clear(); }   // volná čtvrtina
    rects.forEach((r, i) => {
      const cc = this.cams[i], k = this.world.karts[i], m = this.karts[i], w = Math.round(r.w * this.w), h = Math.round(r.h * this.h), x = Math.round(r.x * this.w), y = this.h - Math.round(r.y * this.h) - h;
      cc.cam.aspect = w / Math.max(1, h);
      if(this.intro){
        const [cx,cy,cz,tx,ty,tz,fov]=introShot(this.intro,m.g.position,m.yaw);
        cc.cam.position.set(cx,cy,cz);
        cc.cam.lookAt(tx,ty,tz);
        cc.cam.fov=fitFov(fov,cc.cam.aspect);
        cc.cam.updateProjectionMatrix();
      }else if(k.out && this.world.arena.mode!=='blitz'){
        const lead=this.world.race.order.find(id=>!this.world.karts[id].out)??this.world.race.order[0];
        cc.update(this.world.karts[lead],this.karts[lead].g.position,this.karts[lead].yaw,track,T,dt,false,this.actionCam);
      }else cc.update(k, m.g.position, m.yaw, k.trk||track, T, dt, this.backs[i],this.actionCam);
      R.setViewport(x, y, w, h); if (n > 1) R.setScissor(x, y, w, h);
      this.sun.target.position.copy(m.g.position); this.sun.position.copy(m.g.position).add(this.lightDirection??(this.track.id==='pernikova-vesnicka'?V.set(51,34,-83):this.track.id === 'cokoladova-spirala' ? V.set(64, 52, -62) : V.set(64, 68, 34)));   // světlo (a stíny) sleduje auto výřezu
      const light=shadowFrustum(this.sun);
      this.decor.userData.cull(cc.cam,this.detailLevel,k,light);
      this.trackMesh.userData.shade?.(light);
      this.props.cull(cc.cam,m.g.position);
      this.trackMesh.userData.cullCave?.(cc.cam);
      this.trackMesh.userData.houseLOD?.(cc.cam,this.detailLevel);
      this.trackMesh.userData.trimLOD?.(cc.cam);
      this.cover?.update(ambientFx ? this.world.time : 0, cc.cam);
      this.skyDome.userData.update?.(ambientFx ? this.world.time : 0,weather);
      this.trackMesh.userData.eye?.(cc.cam,this);   // pod hladinou jiná mlha a pozadí
      cc.cam.updateMatrixWorld(); aim(cc.cam,this.intro||k.out?null:m.g.position,x,w,R.getPixelRatio());   // soupeř mezi kamerou a hráčem se zprůhlední
      centerSky(this.skyDome, cc.cam); R.render(this.scene, cc.cam);
    });
    aim();
  }
}
