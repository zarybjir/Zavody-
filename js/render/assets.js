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
function detail(img, aniso) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, m = [0, 0, 0];
  for (let i = 0; i < p.length; i += 4) { m[0] += p[i]; m[1] += p[i + 1]; m[2] += p[i + 2]; }
  for (let k = 0; k < 3; k++) m[k] = 242 / (m[k] / (p.length / 4) || 1);
  for (let i = 0; i < p.length; i += 4) { p[i] = Math.min(255, p[i] * m[0]); p[i + 1] = Math.min(255, p[i + 1] * m[1]); p[i + 2] = Math.min(255, p[i + 2] * m[2]); }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}
const image = (p) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url(p); });

export const Assets = {
  tex: {},      // road, ground, lake (detail), sky (panorama)
  models: {},   // jméno → THREE.Object3D (vzor; do scény se klonuje)
  ui: {},       // jméno → adresa obrázku pro HUD a menu (ikony předmětů, portréty jezdců j0–j7), jen načtené
  // quality: 'low' načítá jen modely a oblohu (bez textur povrchů)
  async load(renderer, quality) {
    const aniso = Math.min(quality === 'high' ? 8 : 2, renderer.capabilities.getMaxAnisotropy());
    const jobs = [];
    if (quality !== 'low') for (const [key, file] of [['road', 'tex/piskot.jpg'], ['ground', 'tex/poleva.jpg'], ['lake', 'tex/cokolada.jpg']])
      jobs.push(withTimeout(image(file), 8000).then((img) => { if (img) this.tex[key] = detail(img, aniso); }));
    jobs.push(withTimeout(image('tex/obloha.jpg'), 8000).then((img) => {
      if (!img) return; const t = new THREE.Texture(img); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; this.tex.sky = t;
    }));
    for (const name of ['bonbon', 'slehacka', 'klubicko', 'stit', 'krabice', 'rybicka', ...Array.from({ length: 8 }, (x, i) => 'j' + i)])
      jobs.push(withTimeout(image('ui/' + name + '.png'), 8000).then((img) => { if (img) this.ui[name] = img.src; }));
    const gl = new GLTFLoader();
    for (const name of ['kote', 'stene', 'kosicek', 'kobliha'])
      jobs.push(withTimeout(gl.loadAsync(url('models/' + name + '.glb')), 12000).then((g) => { if (g && g.scene) this.models[name] = g.scene; }));
    await Promise.all(jobs);
  },
};
