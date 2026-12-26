// ---------- Podklady: textury, obloha a 3D modely ----------
// Všechno je volitelné: co se nenačte (soubor chybí, pomalé spojení), to hra nahradí barvami a tvary z kódu.
// Textury povrchů se při načtení převedou na „detail“ (průměrná barva = bílá), protože se ve hře násobí barvou
// vrcholů – paleta tak zůstává v kódu a textura dodává jen strukturu.
import { makeSkyDome } from './sky.js';
import * as THREE from 'three';
import { atmosphereOf,skyWeights } from './atmosphere-data.js';
import { GLTFLoader } from '../../lib/GLTFLoader.js';

const V = new URL(import.meta.url).search;   // ?v=<sestavení> jako u modulů, aby se podklady po vydání načetly znovu
let skip = null;
const url = (p) => new URL('../../assets/' + p, import.meta.url).href.split('?')[0] + V;
const withTimeout=(p,ms)=>new Promise(resolve=>{
  const timer=setTimeout(()=>resolve(null),ms);
  Promise.resolve(p).then(v=>{clearTimeout(timer);resolve(v);},()=>{clearTimeout(timer);resolve(null);});
});

// obrázek → opakovatelná textura detailu
function detail(img, aniso, gray, maxSize, target=242) {
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * scale)); c.height = Math.max(1, Math.round(img.height * scale));
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, m = [0, 0, 0];
  for (let i = 0; i < p.length; i += 4) { m[0] += p[i]; m[1] += p[i + 1]; m[2] += p[i + 2]; }
  for (let k = 0; k < 3; k++) m[k] = target / (m[k] / (p.length / 4) || 1);
  for (let i = 0; i < p.length; i += 4) { p[i] = Math.min(255, p[i] * m[0]); p[i + 1] = Math.min(255, p[i + 1] * m[1]); p[i + 2] = Math.min(255, p[i + 2] * m[2]); }
  // vozovka: jen jas, aby textura nešpinila jinak barevné povrchy (poleva, led)
  if (gray) for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = 255 - (255 - Math.min(255, 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2])) * 0.55;
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}
// obrázek → opakovatelná textura beze změny barev (povrchy Pendrekové propasti)
function plain(img, aniso, maxSize) {
  let src = img; const k = Math.min(1, maxSize / img.width);
  if (k < 1) { src = document.createElement('canvas'); src.width = img.width * k; src.height = img.height * k; src.getContext('2d').drawImage(img, 0, 0, src.width, src.height); }
  const t = new THREE.Texture(src); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
// Reliéf pečených sušenek. Šikmé řady navazují na všech čtyřech okrajích dlaždice.
// tiles = false: jen póry, drobky a skvrny (vzor dlaždic pak dodá vzory.js)
function sponge(aniso, size = 1024, tiles = true) {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.scale(size / N, size / N); g.fillStyle = '#ffffff'; g.fillRect(0, 0, N, N);
  let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const blob = (x, y, rx, ry, a, fill) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, a, 0, 6.3); g.fillStyle = fill; g.fill(); } };
  for (let i = 0; i < 260; i++) blob(rnd() * N, rnd() * N, 30 + rnd() * 60, 30 + rnd() * 60, 0, `rgba(${rnd() < 0.5 ? '255,240,210' : '242,212,165'},0.08)`);   // jemné skvrny
  // Otisk formy, propečené hrany a světlá hranka podél každého zářezu.
  g.save();
  if (tiles) for (const sign of [-1,1]) for (let i=-4;i<=8;i++) {
    for (const [dy,w,col] of [[0,27,'#edc78d33'],[6,10,'#fffdf4'],[0,9,'#d3985e65'],[-2,4,'#a85b384d']]) {
      g.beginPath(); g.moveTo(0,i*256+dy); g.lineTo(N,i*256+dy+sign*N);
      g.lineWidth=w; g.strokeStyle=col; g.stroke();
    }
  }
  g.restore();
  if (tiles) for (let j=0;j<8;j++) for(let i=0;i<4;i++) {
    const x=i*256+(j%2?0:128), y=j*128;
    for(const [dx,dy] of [[0,0],[44,0],[-44,0],[0,44],[0,-44]]){
      const r=dx||dy?5:9;
      blob(x+dx,y+dy+3,r+2,r+2,0,'#fffef8');
      blob(x+dx,y+dy,r,r,0,'#da9f64');
      blob(x+dx,y+dy-2,r*.76,r*.65,0,'#b67643');
    }
  }
  const chips=['#bd7a59','#ec9565','#ff8a9e','#90dbcf','#ecb757','#fffdf7'];
  for(let i=0;i<(tiles?95:42);i++){
    const x=rnd()*N,y=rnd()*N,a=rnd()*Math.PI,w=4+9*rnd();
    blob(x,y+3,w+1,5,a,'#ae653c77');
    blob(x,y,w,4,a,chips[i%chips.length]);
    blob(x,y-1,w*.68,1.3,a,'#fff9ec99');
  }
  for(let i=0;i<(tiles?1600:900);i++)blob(rnd()*N,rnd()*N,1+rnd()*2,1+rnd()*2,0,'#c4854a44');
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}
// Světlé bezešvé mikrotextury ledu a krému; bez externích souborů.
function softDetail(kind, size, aniso) {
  const c=document.createElement('canvas');c.width=c.height=size;
  const g=c.getContext('2d');g.fillStyle='#f9f9f9';g.fillRect(0,0,size,size);
  let seed=kind==='ice'?13:29;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<96;i++){
    const x=rnd()*size,y=rnd()*size,rx=size*(.018+rnd()*.09),ry=size*(kind==='ice'?.002+rnd()*.005:.010+rnd()*.024);
    const angle=kind==='ice'?.27+rnd()*.28:rnd()*Math.PI;
    for(const ox of [-size,0,size])for(const oy of [-size,0,size]){
      g.save();g.translate(x+ox,y+oy);g.rotate(angle);g.scale(rx,ry);
      const grad=g.createRadialGradient(0,0,0,0,0,1);
      grad.addColorStop(0,kind==='ice'?'rgba(147,175,190,.20)':'rgba(190,166,142,.15)');
      grad.addColorStop(1,'rgba(200,200,200,0)');
      g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
    }
  }
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;return t;
}
const image = (p) => skip && !skip.test(p) ? Promise.resolve(null) : new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url(p); });

// Sdílená síť z GLB, materiál jednotlivých vozů se uvolní se scénou.
export function paintedModel(name){
  const source=Assets.models[name]?.getObjectByProperty('isMesh',true);
  if(!source)return null;
  const mat=source.material.clone();
  mat.metalness=.22;
  mat.emissiveMap=mat.map;
  mat.emissive.setScalar(.18);
  const mesh=new THREE.Mesh(source.geometry,mat);
  mesh.userData.shared=true;
  return mesh;
}

export const Assets = {
  tex: {},      // road, ground, lake (detail), sky (panorama)
  models: {},   // jméno → THREE.Object3D (vzor; do scény se klonuje)
  ui: {},       // jméno → adresa obrázku pro HUD a menu (ikony předmětů, portréty jezdců j0–j10), jen načtené
  missing: [], // seznam nenačtených textur a modelů pro diagnostiku
  // V nízké kvalitě se načítají stejné textury, jen v menším rozlišení.
  // only = regulární výraz jmen (jen vývojové náhledy: ostatní modely, ikony a textury se nenačtou)
  async load(renderer, quality, only) {
    const aniso = Math.min(quality === 'high' ? 8 : 2, renderer.capabilities.getMaxAnisotropy());
    const jobs = []; skip = only || null;
    const cap = Math.min(renderer.capabilities.maxTextureSize, quality === 'low' ? 512 : 2048);
    this.missing = [];
    // Po opakovaném načtení nesmí zůstat starý model nebo textura, která tentokrát chybí.
    // Assets.load se běžně volá pouze při startu; nevyměňuj ji za běhu závodu.
    this.tex={};this.models={};this.ui={};
    this.tex.road = sponge(aniso, Math.min(cap, 1024)); this.tex.dough = sponge(aniso, Math.min(cap, 1024), false);
    this.tex.ice = softDetail('ice',Math.min(cap,512),aniso);
    this.tex.cream = softDetail('cream',Math.min(cap,512),aniso);
    for (const [key, file, target=242] of [
      ['cave','tex/skala.webp',175], ['amethyst','tex/ametyst.webp',212], ['licorice','tex/pendrek.webp',198],
      ['zele', 'tex/zele.jpg'], ['karamel', 'tex/karamel.jpg'], ['ground', 'tex/poleva.jpg'], ['lake', 'tex/cokolada.jpg'], ['waffle', 'tex/oplatka.jpg'], ['cookie', 'tex/susenka.jpg'], ['biscuit', 'tex/piskot.jpg', 222]])
      jobs.push(withTimeout(image(file), 25000).then((img) => {
        try { if (img) { this.tex[key] = detail(img, aniso, false, cap, target); return; } } catch (e) { console.warn(file, e); }
        this.missing.push(file);
      }));
    for (const key of ['skala', 'fondan', 'pendrek', 'cukr', 'prkna']) { const file = `tex/propast-${key}.webp`;
      jobs.push(withTimeout(image(file), 25000).then((img) => { if (img) this.tex['p-' + key] = plain(img, aniso, cap); else this.missing.push(file); })); }
    for (const key of ['susenka', 'folie', 'krystal', 'karamel', 'mosaz', 'odraz', 'panorama']) { const file = `tex/cukrovar-${key}.webp`;
      jobs.push(withTimeout(image(file), 25000).then((img) => { if (img) this.tex['c-' + key] = plain(img, aniso, key === 'panorama' ? cap * 2 : cap); else this.missing.push(file); })); }
    for (const key of ['more', 'hlubina', 'dno', 'kuze', 'odraz']) { const file = `tex/velryba-${key}.webp`;
      jobs.push(withTimeout(image(file), 25000).then((img) => { if (img) this.tex['v-' + key] = plain(img, aniso, key === 'more' || key === 'hlubina' ? cap * 1.5 : cap); else this.missing.push(file); })); }
    // Obloha je procedurální, bez externí textury.
    for (const name of ['bonbon', 'slehacka', 'klubicko', 'stit', 'magnet', 'trojka', 'vlna', 'gumy', 'sirup', 'prisavka', 'led', 'kobliha', 'bomba', 'krabice', 'rybicka', ...Array.from({ length: 11 }, (x, i) => 'j' + i)])
      jobs.push(withTimeout(image('ui/' + name + '.png'), 8000).then((img) => { if (img) this.ui[name] = img.src; }));
    // Nejdřív povrchy a obloha, aby je desítky modelů na pomalém připojení nevytlačily.
    await Promise.all(jobs); jobs.length = 0;
    const gl = new GLTFLoader();
    for (const name of [...Array.from({ length: 11 }, (_, i) => 'jezdec-' + i), ...Array.from({ length: 11 }, (_, i) => 'muffin-' + i), 'propast-rimsa', 'propast-stena', 'propast-jehla', 'propast-medvidek', 'velryba-koral', 'velryba-dum', 'velryba-majak', 'bridlice', 'masiv', 'geoda', 'panda', 'dracek', 'myval', 'vzducholod', 'temper', 'vuz-kobliha', 'vuz-rolada', 'vuz-dortik', 'vuz-makronka', 'vuz-kornout', 'vuz-karamel', 'vuz-pistacie', 'vuz-boruvka', 'vuz-mata', 'vuz-visne', 'p-rybicka', 'p-bonbon', 'p-slehacka', 'p-klubicko', 'p-stit', 'kluzak', 'plamen', 'jiskra', 'stupne', 'podstavec', 'podstavec-t', 'k-kosicek', 'k-kosicek-t', 'k-zmrzlina', 'k-zmrzlina-t', 'k-lizatko', 'k-lizatko-t', 'k-zele', 'k-zele-t', 'k-susenka', 'k-susenky', 's-dort', 's-livance', 's-muffin', 's-nanuk', 's-pohar', 's-tresne', 's-jahoda', 's-kobliha', 'k-dort', 'k-dort-t', 'dum3', 'mdum3', 'mdum3-t', 'plot', 'portal', 'tunel-zebro', 'brana-sloup', 'brana-pas', 'rampa-bok'])
      if (!only || only.test(name)) jobs.push(withTimeout(gl.loadAsync(url('models/' + name + '.glb')), 30000).then((g) => { if (g && g.scene) this.models[name] = g.scene; else this.missing.push('models/' + name + '.glb'); }));
    await Promise.all(jobs);this.missing.sort();
  },
};

 // Obloha se kreslí jako první, bez zápisu do hloubky; stejná pro menu i všechny kamery.
// Obloha a oblaka se kreslí před světem, bez zápisu do hloubky.
// Nezakrývají tak vzdálené hory a dominanty ani ve split-screenu.
export function makeSky(scene, quality = 'high') {
  const sky = makeSkyDome(quality), dome = sky.object;
  dome.userData.setPalette = p => sky.setPalette(p);
  dome.userData.update = sky.update;
  sky.setPalette(atmosphereOf('zkusebni', quality));
  scene.add(dome); return dome;
}

export function setSkyPalette(dome,p){dome?.userData.setPalette?.(p);}
export function centerSky(dome, camera) {
  if (!dome) return;
  dome.position.copy(camera.position); dome.scale.setScalar(camera.far * .8);
}
