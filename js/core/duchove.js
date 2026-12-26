// ---------- Uložené časovky: nejlepší čas, medaile a záznam jízdy pro ducha ----------
import { Run } from '../sim/casovka.js';
const KEY = 'zavody.casovka.v1', GHOST = 'zavody.duch.v1/';
export const trialKey = ({ track, course, cls }) => [track, course, cls].join('/');

export class Trials {
  constructor(store) {
    try { this.store = store ?? globalThis.localStorage; this.rows = JSON.parse(this.store.getItem(KEY) || '{}'); } catch { /* uložiště není dostupné */ }
    if (!this.rows || typeof this.rows !== 'object' || Array.isArray(this.rows)) this.rows = {};
    this.live = new Map();   // záznamy z tohoto spuštění, kdyby se nevešly do uložiště
  }
  get(cfg) {
    const r = this.rows[trialKey(cfg)], num = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
    return { time: num(r?.time), medal: [1, 2, 3].includes(r?.medal) ? r.medal : 0, look: num(r?.look) | 0, car: num(r?.car) | 0, len: num(r?.len) };
  }
  // vlastní duch; záznam z jiné podoby trati (po úpravě hry) se nepoužije
  own(cfg, len) {
    const r = this.get(cfg), key = trialKey(cfg); if (!r.time) return null; let run = this.live.get(key) || null;
    if (!run) try { const text = this.store.getItem(GHOST + key); run = text ? Run.unpack(text) : null; } catch { /* bez záznamu */ }
    return { ...r, run: Math.abs(r.len - len) < 0.5 ? run : null };
  }
  // vrátí text pro výsledky
  save(cfg, len, result, run, look, car, now = 0) {
    const key = trialKey(cfg), old = this.get(cfg), out = []; if (!(result.time > 0)) return '';
    const row = { ...old, medal: Math.max(old.medal, result.medal) }, best = !old.time || result.time < old.time; let ok = true;
    if (best) { Object.assign(row, { time: result.time, look, car, len, at: now }); this.live.set(key, run); ok = this.write(GHOST + key, run.pack(), key); out.push('Nový rekord časovky'); }
    this.rows[key] = best ? row : { ...this.rows[key], medal: row.medal };
    if (!this.write(KEY, JSON.stringify(this.rows), key)) ok = false;
    if (!ok) out.push('Uloženo jen do zavření hry');
    return out.join(' · ');
  }
  // plné uložiště: nejstarší záznamy jízd se odstraní, časy a medaile zůstanou
  write(name, text, keep) {
    for (let n = 0; n < 40; n++) {
      try { this.store.setItem(name, text); return true; } catch {
        const old = Object.keys(this.rows).filter((k) => k !== keep && this.has(GHOST + k)).sort((a, b) => (this.rows[a].at || 0) - (this.rows[b].at || 0))[0];
        if (!old) return false; try { this.store.removeItem(GHOST + old); } catch { return false; }
      }
    }
    return false;
  }
  has(name) { try { return this.store.getItem(name) !== null; } catch { return false; } }
}
