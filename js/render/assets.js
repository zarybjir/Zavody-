// ---------- Podklady: textury, obloha a 3D modely ----------
// Všechno je volitelné: co se nenačte (soubor chybí, pomalé spojení), to hra nahradí barvami a tvary z kódu.
// Textury povrchů se při načtení převedou na „detail“ (průměrná barva = bílá), protože se ve hře násobí barvou
// vrcholů – paleta tak zůstává v kódu a textura dodává jen strukturu.
import * as THREE from 'three';
import { GLTFLoader } from '../../lib/GLTFLoader.js';

const V = new URL(import.meta.url).search;   // ?v=<sestavení> jako u modulů, aby se podklady po vydání načetly znovu
const url = (p) => new URL('../../assets/' + p, import.meta.url).href.split('?')[0] + V;
const withTimeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]).catch(() => null);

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
const image = (p) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url(p); });

export const Assets = {
  tex: {},      // road, ground, lake (detail), sky (panorama)
  models: {},   // jméno → THREE.Object3D (vzor; do scény se klonuje)
  ui: {},       // jméno → adresa obrázku pro HUD a menu (ikony předmětů, portréty jezdců j0–j7), jen načtené
  missing: [], // seznam nenačtených textur pro diagnostiku
  // V nízké kvalitě se načítají stejné textury, jen v menším rozlišení.
  async load(renderer, quality) {
    const aniso = Math.min(quality === 'high' ? 8 : 2, renderer.capabilities.getMaxAnisotropy());
    const jobs = [];
    const cap = Math.min(renderer.capabilities.maxTextureSize, quality === 'low' ? 512 : 2048);
    this.missing = [];
    this.tex.road = sponge(aniso, Math.min(cap, 1024));
    for (const [key, file] of [['ground', 'tex/poleva.jpg'], ['lake', 'tex/cokolada.jpg'], ['waffle', 'tex/oplatka.jpg'], ['cookie', 'tex/susenka.jpg']])
      jobs.push(withTimeout(image(file), 25000).then((img) => {
        try { if (img) { this.tex[key] = detail(img, aniso, false, cap); return; } } catch (e) { console.warn(file, e); }
        this.missing.push(file);
      }));
    jobs.push(withTimeout(image('tex/obloha.jpg'), 25000).then((img) => {
      // Menší panorama, přímé UV mapování na kopuli místo převodu na cubemap.
      const c = document.createElement('canvas');
      c.width = Math.min(renderer.capabilities.maxTextureSize, quality === 'low' ? 1024 : 2048);
      c.height = c.width / 2;
      const g = c.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 0, c.height);
      grad.addColorStop(0, '#78bde9'); grad.addColorStop(.38, '#bde6fc');
      grad.addColorStop(.62, '#fff0e2'); grad.addColorStop(1, '#ffe6e2');
      g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height);
      if (img) {
        try {
          const w = c.width / 3, h = Math.min(c.height * .45, w * img.height / img.width), y0 = c.height * .573 - h;
          g.drawImage(img, 0, 0, img.width, 2, 0, 0, c.width, y0 + 2);
          g.drawImage(img, 0, img.height - 2, img.width, 2, 0, y0 + h - 2, c.width, c.height - y0 - h + 2);
          for (let i = 0; i < 3; i++) g.drawImage(img, i * w, y0, w + 1, h);
        } catch (e) { this.missing.push('tex/obloha.jpg'); console.warn(e); }
      } else this.missing.push('tex/obloha.jpg');
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      this.tex.sky = t;
    }).catch(e => { this.missing.push('tex/obloha.jpg'); console.warn(e); }));
    for (const name of ['bonbon', 'slehacka', 'klubicko', 'stit', 'krabice', 'rybicka', ...Array.from({ length: 8 }, (x, i) => 'j' + i)])
      jobs.push(withTimeout(image('ui/' + name + '.png'), 8000).then((img) => { if (img) this.ui[name] = img.src; }));
    // Nejdřív povrchy a obloha, aby je desítky modelů na pomalém připojení nevytlačily.
    await Promise.all(jobs); jobs.length = 0;
    const gl = new GLTFLoader();
    for (const name of ['auto-kosicek', 'auto-kosicek-t', 'auto-kosicek-l', 'auto-kobliha', 'auto-kobliha-t', 'auto-rolada', 'auto-rolada-t', 'auto-dortik', 'auto-dortik-t', 'auto-dortik-l', 'auto-makronka', 'auto-makronka-t', 'auto-kornout', 'auto-kornout-t', 'auto-kornout-l', 'kolo', 'kolo-m', 'metla', 'p-krabice', 'p-krabice-t', 'p-rybicka', 'p-bonbon', 'p-slehacka', 'p-klubicko', 'p-stit', 'kluzak', 'plamen', 'jiskra', 'stupne', 'podstavec', 'podstavec-t', 'kote', 'kote2', 'kote3', 'stene', 'kralik', 'liska', 'jezek', 'medved', 'k-kosicek', 'k-kosicek-t', 'k-zmrzlina', 'k-zmrzlina-t', 'k-lizatko', 'k-lizatko-t', 'k-zele', 'k-zele-t', 'k-susenka', 'k-susenky', 's-dort', 's-livance', 's-muffin', 's-nanuk', 's-pohar', 's-tresne', 's-jahoda', 's-kobliha', 'k-dort', 'k-dort-t', 'dum1', 'dum2', 'dum3', 'mdum1', 'mdum1-t', 'mdum2', 'mdum2-t', 'mdum3', 'mdum3-t', 'plot', 'portal', 'tunel-zebro', 'brana-sloup', 'brana-pas', 'rampa-bok'])
      jobs.push(withTimeout(gl.loadAsync(url('models/' + name + '.glb')), 30000).then((g) => { if (g && g.scene) this.models[name] = g.scene; }));
    await Promise.all(jobs);
  },
};

 // Obloha se kreslí jako první, bez zápisu do hloubky; stejná pro menu i všechny kamery.
export function makeSky(scene) {
  if (!Assets.tex.sky) return null;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16),
    new THREE.MeshBasicMaterial({ map: Assets.tex.sky, side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  dome.renderOrder = -10000; dome.frustumCulled = false; scene.add(dome);
  return dome;
}
export function centerSky(dome, camera) {
  if (!dome) return;
  dome.position.copy(camera.position); dome.scale.setScalar(camera.far * .8);
}
