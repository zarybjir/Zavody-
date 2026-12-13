// ---------- Podklady: textury, obloha a 3D modely ----------
// Všechno je volitelné: co se nenačte (soubor chybí, pomalé spojení), to hra nahradí barvami a tvary z kódu.
// Textury povrchů se při načtení převedou na „detail“ (průměrná barva = bílá), protože se ve hře násobí barvou
// vrcholů – paleta tak zůstává v kódu a textura dodává jen strukturu.
import * as THREE from 'three';
import { atmosphereOf,skyWeights } from './atmosphere-data.js';
import { GLTFLoader } from '../../lib/GLTFLoader.js';

const V = new URL(import.meta.url).search;   // ?v=<sestavení> jako u modulů, aby se podklady po vydání načetly znovu
const url = (p) => new URL('../../assets/' + p, import.meta.url).href.split('?')[0] + V;
const withTimeout=(p,ms)=>new Promise(resolve=>{
  const timer=setTimeout(()=>resolve(null),ms);
  Promise.resolve(p).then(v=>{clearTimeout(timer);resolve(v);},()=>{clearTimeout(timer);resolve(null);});
});

// obrázek → opakovatelná textura detailu
function detail(img, aniso, gray, maxSize) {
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * scale)); c.height = Math.max(1, Math.round(img.height * scale));
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, m = [0, 0, 0];
  for (let i = 0; i < p.length; i += 4) { m[0] += p[i]; m[1] += p[i + 1]; m[2] += p[i + 2]; }
  for (let k = 0; k < 3; k++) m[k] = 242 / (m[k] / (p.length / 4) || 1);
  for (let i = 0; i < p.length; i += 4) { p[i] = Math.min(255, p[i] * m[0]); p[i + 1] = Math.min(255, p[i + 1] * m[1]); p[i + 2] = Math.min(255, p[i + 2] * m[2]); }
  // vozovka: jen jas, aby textura nešpinila jinak barevné povrchy (poleva, led)
  if (gray) for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = 255 - (255 - Math.min(255, 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2])) * 0.55;
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}
// vozovka z piškotu: světlý podklad s řídkými oválnými dírami (kreslený vzhled); vzniká z kódu, dlaždice se opakuje
function sponge(aniso, size = 1024) {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.scale(size / N, size / N); g.fillStyle = '#ffffff'; g.fillRect(0, 0, N, N);
  let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const blob = (x, y, rx, ry, a, fill) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, a, 0, 6.3); g.fillStyle = fill; g.fill(); } };
  for (let i = 0; i < 260; i++) blob(rnd() * N, rnd() * N, 30 + rnd() * 60, 30 + rnd() * 60, 0, `rgba(${rnd() < 0.5 ? '255,240,210' : '242,212,165'},0.08)`);   // jemné skvrny
  for (let i = 0; i < 34; i++) {   // díry: tmavší ovál se světlým spodním okrajem
    const x = rnd() * N, y = rnd() * N, rx = 7 + rnd() * 11, ry = rx * (0.45 + rnd() * 0.3), a = rnd() * 3.1;
    blob(x, y + 3, rx + 2, ry + 2, a, 'rgba(255,250,235,0.9)'); blob(x, y, rx, ry, a, '#dfab64'); blob(x, y - ry * 0.25, rx * 0.8, ry * 0.6, a, '#c98f4c');
  }
  for (let i = 0; i < 500; i++) blob(rnd() * N, rnd() * N, 1.5 + rnd() * 2, 1.5 + rnd() * 2, 0, 'rgba(210,165,105,0.3)');   // drobné póry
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
const image = (p) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url(p); });

export const Assets = {
  tex: {},      // road, ground, lake (detail), sky (panorama)
  models: {},   // jméno → THREE.Object3D (vzor; do scény se klonuje)
  ui: {},       // jméno → adresa obrázku pro HUD a menu (ikony předmětů, portréty jezdců j0–j7), jen načtené
  missing: [], // seznam nenačtených textur a modelů pro diagnostiku
  // V nízké kvalitě se načítají stejné textury, jen v menším rozlišení.
  async load(renderer, quality) {
    const aniso = Math.min(quality === 'high' ? 8 : 2, renderer.capabilities.getMaxAnisotropy());
    const jobs = [];
    const cap = Math.min(renderer.capabilities.maxTextureSize, quality === 'low' ? 512 : 2048);
    this.missing = [];
    // Po opakovaném načtení nesmí zůstat starý model nebo textura, která tentokrát chybí.
    // Assets.load se běžně volá pouze při startu; nevyměňuj ji za běhu závodu.
    this.tex={};this.models={};this.ui={};
    this.tex.road = sponge(aniso, Math.min(cap, 1024));
    this.tex.ice = softDetail('ice',Math.min(cap,512),aniso);
    this.tex.cream = softDetail('cream',Math.min(cap,512),aniso);
    for (const [key, file] of [['ground', 'tex/poleva.jpg'], ['lake', 'tex/cokolada.jpg'], ['waffle', 'tex/oplatka.jpg'], ['cookie', 'tex/susenka.jpg']])
      jobs.push(withTimeout(image(file), 25000).then((img) => {
        try { if (img) { this.tex[key] = detail(img, aniso, false, cap); return; } } catch (e) { console.warn(file, e); }
        this.missing.push(file);
      }));
    // Obloha je procedurální, bez externí textury.
    for (const name of ['bonbon', 'slehacka', 'klubicko', 'stit', 'krabice', 'rybicka', ...Array.from({ length: 8 }, (x, i) => 'j' + i)])
      jobs.push(withTimeout(image('ui/' + name + '.png'), 8000).then((img) => { if (img) this.ui[name] = img.src; }));
    // Nejdřív povrchy a obloha, aby je desítky modelů na pomalém připojení nevytlačily.
    await Promise.all(jobs); jobs.length = 0;
    const gl = new GLTFLoader();
    for (const name of ['auto-kosicek', 'auto-kosicek-t', 'auto-kosicek-l', 'auto-kobliha', 'auto-kobliha-t', 'auto-rolada', 'auto-rolada-t', 'auto-dortik', 'auto-dortik-t', 'auto-dortik-l', 'auto-makronka', 'auto-makronka-t', 'auto-kornout', 'auto-kornout-t', 'auto-kornout-l', 'kolo', 'kolo-m', 'metla', 'p-krabice', 'p-krabice-t', 'p-rybicka', 'p-bonbon', 'p-slehacka', 'p-klubicko', 'p-stit', 'kluzak', 'plamen', 'jiskra', 'stupne', 'podstavec', 'podstavec-t', 'kote', 'kote2', 'kote3', 'stene', 'kralik', 'liska', 'jezek', 'medved', 'k-kosicek', 'k-kosicek-t', 'k-zmrzlina', 'k-zmrzlina-t', 'k-lizatko', 'k-lizatko-t', 'k-zele', 'k-zele-t', 'k-susenka', 'k-susenky', 's-dort', 's-livance', 's-muffin', 's-nanuk', 's-pohar', 's-tresne', 's-jahoda', 's-kobliha', 'k-dort', 'k-dort-t', 'dum1', 'dum2', 'dum3', 'mdum1', 'mdum1-t', 'mdum2', 'mdum2-t', 'mdum3', 'mdum3-t', 'plot', 'portal', 'tunel-zebro', 'brana-sloup', 'brana-pas', 'rampa-bok'])
      jobs.push(withTimeout(gl.loadAsync(url('models/' + name + '.glb')), 30000).then((g) => { if (g && g.scene) this.models[name] = g.scene; else this.missing.push('models/' + name + '.glb'); }));
    await Promise.all(jobs);this.missing.sort();
  },
};

 // Obloha se kreslí jako první, bez zápisu do hloubky; stejná pro menu i všechny kamery.
// Obloha a oblaka se kreslí před světem, bez zápisu do hloubky.
// Nezakrývají tak vzdálené hory a dominanty ani ve split-screenu.
export function makeSky(scene) {
  const dome=new THREE.Group(), skyGeo=new THREE.SphereGeometry(1,48,32);
  const sky=new THREE.Mesh(skyGeo,new THREE.MeshBasicMaterial({
    side:THREE.BackSide,vertexColors:true,depthWrite:false,depthTest:false,fog:false,toneMapped:false
  }));
  sky.renderOrder=-100;sky.frustumCulled=false;dome.add(sky);
  const cloudGeo=new THREE.SphereGeometry(1,12,8);
  const material=new THREE.MeshBasicMaterial({vertexColors:true,depthWrite:false,fog:false,toneMapped:false});
  const im=new THREE.InstancedMesh(cloudGeo,material,22*5),o=new THREE.Object3D();
  let j=0;
  for(let i=0;i<22;i++){
    const a=i*Math.PI*2/22+.12*Math.sin(i*3.1),y=.15+.29*(.5+.5*Math.sin(i*2.7));
    const r=.68+.12*Math.sin(i*4.3);
    for(let k=0;k<5;k++){
      const t=a+(k-2)*.034;
      o.position.set(r*Math.cos(t),y+.025*Math.cos(k*2+i),r*Math.sin(t));
      o.scale.set(.055+.018*Math.sin(k*2+i)**2,.022+.035*Math.sin(k+i)**2,.042);
      o.updateMatrix();im.setMatrixAt(j++,o.matrix);
    }
  }
  im.frustumCulled=false;im.renderOrder=-99;dome.add(im);
  const c=new THREE.Color(),h=new THREE.Color(),z=new THREE.Color(),g=new THREE.Color();
  const sun=new THREE.Vector3(64,83,34).normalize();
  dome.userData.setPalette=p=>{
    h.set(p.horizon);z.set(p.zenith);g.set(p.glow);
    const pos=skyGeo.attributes.position,arr=new Float32Array(pos.count*3);
    for(let i=0;i<pos.count;i++){
      const w=skyWeights(pos.getY(i),pos.getX(i)*sun.x+pos.getY(i)*sun.y+pos.getZ(i)*sun.z);
      c.copy(h).lerp(z,w.sky).lerp(g,w.glow);c.toArray(arr,i*3);
    }
    skyGeo.setAttribute('color',new THREE.BufferAttribute(arr,3));
    h.set(p.cloudBottom);z.set(p.cloudTop);
    const cp=cloudGeo.attributes.position,ca=new Float32Array(cp.count*3);
    for(let i=0;i<cp.count;i++){
      c.copy(h).lerp(z,THREE.MathUtils.smoothstep(cp.getY(i),-1,.55));c.toArray(ca,i*3);
    }
    cloudGeo.setAttribute('color',new THREE.BufferAttribute(ca,3));
  };
  dome.userData.setPalette(atmosphereOf('zkusebni','high'));
  scene.add(dome);return dome;
}

export function setSkyPalette(dome,p){dome?.userData.setPalette?.(p);}
export function centerSky(dome, camera) {
  if (!dome) return;
  dome.position.copy(camera.position); dome.scale.setScalar(camera.far * .8);
}
