// ---------- Časovka: jízda bez soupeřů proti duchům ----------
// Duchy medailí řídí skutečně počítač: každý má vlastní svět na stejné trati a jede souběžně s hráčem. Vlastní duch je záznam
// nejlepší jízdy. Duchové do světa hráče nijak nezasahují, takže záznam závodu se přehraje stejně.
import { World } from './world.js';
import { angDiff } from '../core/util.js';

export const LAPS = 2;        // první kolo s pevným startem, druhé letmé
export const MEDALS = [       // od nejsnazší; barvy používá i ukazatel a vykreslení
  { id: 1, name: 'Bronz', skill: 0.25, look: 7, car: 1, color: 0xd4702c },
  { id: 2, name: 'Stříbro', skill: 0.7, look: 5, car: 3, color: 0xc4d4f4 },
  { id: 3, name: 'Zlato', skill: 0.92, look: 4, car: 5, color: 0xffbe1e },
];
export const OWN = { id: 0, name: 'Rekord', color: 0x36d6ff };

const EVERY = 12, W = 9, HZ = 120 / EVERY;   // vzorek desetkrát za sekundu
const P = 32, A = 5000, N = 30000, D = 4;    // převod na celá čísla: poloha, natočení, normála, ujetá vzdálenost
const GROUND = 1, GLIDE = 2, HIDE = 4;

// záznam jízdy: poloha, natočení, náklon a ujetá vzdálenost
export class Run {
  constructor(data = []) { this.d = data; this.time = 0; }
  get n() { return this.d.length / W | 0; }
  get end() { return Math.max(0, this.n - 1) / HZ; }
  add(k) {
    const c = (v, m) => Math.max(-32767, Math.min(32767, Math.round(v * m)));
    this.d.push(c(k.x, P), c(k.y, P), c(k.z, P), c(angDiff(0, k.yaw), A), c(k.ground ? k.nx : 0, N), c(k.ground ? k.nz : 0, N), c(k.dist, D), (k.ground ? GROUND : 0) | (k.glide ? GLIDE : 0) | (k.resT > 0 ? HIDE : 0), c(k.vf, 100));
  }
  dist(t) { const n = this.n; if (!n) return -1e9; const u = Math.max(0, Math.min(n - 1, t * HZ)), i = Math.min(n - 1, u | 0), j = Math.min(n - 1, i + 1), a = this.d[i * W + 6], b = this.d[j * W + 6]; return (a + (b - a) * (u - i)) / D; }
  // kdy jízda dosáhla dané vzdálenosti (NaN = ještě ne)
  timeAt(dist) {
    const n = this.n, v = dist * D; if (!n || this.d[(n - 1) * W + 6] < v) return NaN; if (this.d[6] >= v) return 0;
    let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.d[m * W + 6] < v) a = m; else b = m; }
    const p = this.d[a * W + 6], q = this.d[b * W + 6]; return (a + (q > p ? (v - p) / (q - p) : 0)) / HZ;
  }
  // plynulá poloha mezi vzorky; přesun při návratu na trať se neprokládá
  pose(t, o) {
    const n = this.n, d = this.d; if (n < 2) return null; const u = Math.max(0, Math.min(n - 1.001, t * HZ)), i = u | 0, f = u - i, a = i * W, b = a + W, z = Math.max(0, i - 1) * W, e = Math.min(n - 1, i + 2) * W;
    const far = Math.hypot(d[b] - d[a], d[b + 2] - d[a + 2]) > 9 * P, cr = (k) => { if (far) return (f < 0.5 ? d[a + k] : d[b + k]) / P; const p0 = d[z + k], p1 = d[a + k], p2 = d[b + k], p3 = d[e + k]; return (p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)))) / P; };
    o.x = cr(0); o.y = cr(1); o.z = cr(2); const y0 = d[a + 3] / A; o.yaw = y0 + angDiff(y0, d[b + 3] / A) * f;
    o.nx = (d[a + 4] + (d[b + 4] - d[a + 4]) * f) / N; o.nz = (d[a + 5] + (d[b + 5] - d[a + 5]) * f) / N; o.ny = Math.sqrt(Math.max(0.01, 1 - o.nx * o.nx - o.nz * o.nz));
    const g = d[(f < 0.5 ? a : b) + 7]; o.glide = !!(g & GLIDE); o.hidden = !!(g & HIDE); o.v = d[a + 8] / 100; return o;
  }
  // úsporný text pro uložení a zpět
  pack() { const b = new Uint8Array(Int16Array.from(this.d).buffer); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }
  static unpack(text) { try { const s = atob(text), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); const d = Array.from(new Int16Array(b.buffer, 0, b.length >> 1)); return d.length >= 2 * W && d.length % W === 0 ? new Run(d) : null; } catch { return null; } }
}

export class Trial {
  // own = { run, time, look, car } nejlepší jízda hráče nebo null; medal = už získaná medaile; show = 'oba' | 'medaile' | 'rekord' | 'zadny'
  constructor(world, { own = null, medal = 0, show = 'oba' } = {}) {
    this.world = world; this.run = new Run(); this.own = own; this.before = medal; this.laps = world.race.laps; this.done = false;
    this.rivals = MEDALS.map((m) => ({ ...m, run: new Run(), time: 0,
      world: new World(world.track.def, 1, world.T, world.cls, { track: world.track, ai: 1, race: true, laps: this.laps, skill: m.skill, seed: 7, catchup: 0, cars: [m.car], drivers: [m.look] }) }));
    const next = this.rivals.find((m) => m.id > medal), list = [];
    if (next && (show === 'oba' || show === 'medaile')) list.push(next);
    else if (show === 'medaile') list.push(this.rivals[2]);
    if (own?.run && (show === 'oba' || show === 'rekord')) list.push({ ...OWN, run: own.run, time: own.time, look: own.look, car: own.car });
    this.ghosts = list;
  }
  get t() { return this.world.race.t; }
  // po každém kroku světa hráče
  step() {
    const w = this.world, k = w.karts[0], R = w.race;
    for (const m of this.rivals) if (!m.time) this.advance(m);
    if (R.phase === 'count' || this.done) return;
    if (R.t * HZ + 1e-6 >= this.run.n) this.run.add(k);
    if (R.info[0].fin) { this.run.add(k); this.run.time = R.info[0].time; this.done = true; }
  }
  advance(m) {
    const w = m.world; w.step(); const R = w.race; if (R.phase === 'count') return;
    if (R.t * HZ + 1e-6 >= m.run.n) m.run.add(w.karts[0]);
    if (R.info[0].fin) { m.run.add(w.karts[0]); m.time = R.info[0].time; }
  }
  // náskok ducha v sekundách: kladný = hráč je pozadu; null = nelze určit
  gap(g) {
    const t = this.done ? this.run.time : this.t, k = this.world.karts[0]; if (t <= 0.5 || !this.run.n) return null;
    if (this.done) return g.time ? t - g.time : null;
    const gd = g.time && t >= g.time ? Infinity : g.run.dist(t), late = gd >= k.dist ? t - g.run.timeAt(k.dist) : this.run.timeAt(gd) - t;
    return Number.isFinite(late) ? late : null;
  }
  // po dojetí: dopočítá zbylé duchy a vrátí medaili podle času
  finish() {
    for (const m of this.rivals) for (let n = 0; !m.time && n < 120 * 900; n++) this.advance(m);
    const t = this.run.time; let medal = 0; for (const m of this.rivals) if (t > 0 && m.time && t <= m.time) medal = m.id;
    return this.result = { time: t, medal };
  }
}
