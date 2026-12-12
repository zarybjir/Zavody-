// ---------- Nastavení ----------
// Jediný zdroj pravdy je tabulka SCHEMA: z ní se berou výchozí hodnoty, kontrola uložených dat
// i řádky v menu nastavení. Nová volba = nový řádek tady, nic dalšího.
// Typy: 'pick' (výběr z opts), 'range' (min, max, step), 'bool'.
export const SCHEMA = [
  { key: 'cls', cat: 'hra', name: 'Rychlostní třída', type: 'pick', opts: ['detska', 'stredni', 'rychla', 'zavodni'], def: 'stredni' },   // viz CLASSES v js/sim/tune.js
  { key: 'laps', cat: 'hra', name: 'Počet kol', type: 'range', min: 1, max: 9, step: 1, def: 3 },
  { key: 'opp', cat: 'hra', name: 'Soupeři', type: 'range', min: 0, max: 7, step: 1, def: 7 },
  { key: 'diff', cat: 'hra', name: 'Obtížnost soupeřů', type: 'pick', opts: ['lehka', 'stredni', 'tezka'], def: 'stredni' },   // viz SKILL v js/sim/ai.js
  { key: 'catchup', cat: 'hra', name: 'Dohánění', type: 'bool', def: true },
  { key: 'split', cat: 'hra', name: 'Obrazovka pro 2 hráče', type: 'pick', opts: ['side', 'stack'], def: 'side' },   // viz js/render/layout.js
  { key: 'gfx', cat: 'grafika', name: 'Kvalita grafiky', type: 'pick', opts: ['auto', 'low', 'medium', 'high'], def: 'auto' },
  { key: 'scale', cat: 'grafika', name: 'Měřítko vykreslování', type: 'range', min: 0.5, max: 1, step: 0.05, def: 1 },
  { key: 'fps', cat: 'grafika', name: 'Ukazatel snímků', type: 'bool', def: false },
];

export const KEY = 'zavody';
export const VERSION = 1;

export function defaults() { const d = { v: VERSION }; for (const s of SCHEMA) d[s.key] = s.def; return d; }

// hodnota podle schématu, nebo výchozí, když uložená nedává smysl (starší verze, ruční zásah)
export function valid(s, v) {
  if (s.type === 'bool') return typeof v === 'boolean' ? v : s.def;
  if (s.type === 'pick') return s.opts.includes(v) ? v : s.def;
  if (s.type === 'range') return typeof v === 'number' && isFinite(v) ? Math.min(s.max, Math.max(s.min, v)) : s.def;
  return s.def;
}

export const Settings = {
  data: defaults(),
  store: null,
  // načítá se před 3D enginem, aby se kvalita grafiky použila hned od startu
  load(store = globalThis.localStorage) {
    this.store = store; this.data = defaults();
    try {
      const raw = JSON.parse(store.getItem(KEY) || '{}');
      for (const s of SCHEMA) if (s.key in raw) this.data[s.key] = valid(s, raw[s.key]);
    } catch (e) { /* poškozená nebo nedostupná data → výchozí hodnoty */ }
    return this.data;
  },
  set(key, v) {
    const s = SCHEMA.find((x) => x.key === key);
    if (!s) return;
    this.data[key] = valid(s, v);
    try { this.store.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* bez úložiště platí jen do zavření */ }
  },
};
