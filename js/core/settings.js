// ---------- Nastavení ----------
// Jediný zdroj pravdy je tabulka SCHEMA: z ní se berou výchozí hodnoty, kontrola uložených dat
// i řádky v menu nastavení. Nová volba = nový řádek tady, nic dalšího.
// Typy: 'pick' (výběr z opts), 'range' (min, max, step), 'bool'. `names` = popisky hodnot rozsahu (index = hodnota).
// Kategorie `cat` určuje obrazovku nastavení: hra, zvuk, grafika, pad (ovladač), dotyk; kategorie hraci se nastavuje na obrazovce Hráči.
export const BTN = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'VIEW', 'START', 'L3', 'R3', 'kříž nahoru', 'kříž dolů', 'kříž doleva', 'kříž doprava', 'HOME'];   // tlačítka ovladače se standardním rozložením
const JEZDCI = ['zrzavé kotě', 'mourovaté kotě', 'černobílé kotě', 'štěně', 'králíček', 'liška', 'ježek', 'medvídek', 'mýval', 'panda červená', 'dráček'];   // stejné pořadí jako DRIVERS v js/sim/world.js
const AUTA = ['košíček', 'kobliha', 'roláda', 'dortík', 'makronka', 'kornout', 'Karamel GT', 'Pistácie', 'Borůvkový žralok', 'Mátový šíp', 'Višňový blesk'];   // stejné pořadí jako CARS v js/render/view.js
const btn = (key, name, def) => ({ key, cat: 'pad', name, type: 'range', min: 0, max: 16, step: 1, def, names: BTN, wrap: true });
export const SCHEMA = [
  { key: 'cls', cat: 'hra', name: 'Rychlostní třída', type: 'pick', opts: ['detska', 'stredni', 'rychla', 'zavodni'], def: 'stredni' },   // viz CLASSES v js/sim/tune.js
  { key: 'handling', cat: 'hra', name: 'Jízdní model', type: 'pick', opts: ['classic', 'sport'], names: { classic: 'Původní', sport: 'Svižný' }, def: 'classic' },
  { key: 'laps', cat: 'hra', name: 'Počet kol', type: 'range', min: 1, max: 9, step: 1, def: 3 },
  { key: 'opp', cat: 'hra', name: 'Soupeři', type: 'range', min: 0, max: 7, step: 1, def: 7 },
  { key: 'intro', cat: 'hra', name: 'Přelet před závodem', type: 'bool', def: true },
  { key: 'diff', cat: 'hra', name: 'Obtížnost soupeřů', type: 'pick', opts: ['lehka', 'stredni', 'tezka'], def: 'stredni' },   // viz SKILL v js/sim/ai.js
  { key: 'catchup', cat: 'hra', name: 'Dohánění', type: 'bool', def: true },
  { key: 'items', cat: 'hra', name: 'Předměty', type: 'pick', opts: ['off', 'malo', 'bezne', 'hodne'], def: 'bezne' },   // četnost; viz FREQ v js/sim/items.js
  { key: 'fish', cat: 'hra', name: 'Rybičky', type: 'bool', def: true },
  { key:'course', cat:'hra', name:'Varianta trati', type:'pick', opts:['long','classic'], names:{long:'Dlouhá',classic:'Původní'}, def:'long' },
  { key: 'ghosts', cat: 'hra', name: 'Duchové v časovce', type: 'pick', opts: ['oba', 'medaile', 'rekord', 'zadny'], names: { oba: 'Medaile i rekord', medaile: 'Další medaile', rekord: 'Můj rekord', zadny: 'Vypnuto' }, def: 'oba' },   // viz js/sim/casovka.js
  { key: 'trat', cat: 'hra', name: 'Trať', type: 'pick', opts: ['zkusebni', 'cokoladova-spirala', 'piskotova-louka', 'cokoladovy-kanon', 'pernikove-mestecko', 'bonbonove-mesto', 'cukrova-vata', 'cokoladova-sopka', 'cukrova-hora', 'karamelove-terasy', 'malinovy-motyl', 'pendrekova-jeskyne', 'pendrekova-propast', 'duhovy-cukrovar', 'limonadova-velryba', 'pulnocni-symfonie'], def: 'zkusebni' },   // id tratí; viz TRACKS v js/main.js
  { key: 'split', cat: 'hra', name: 'Obrazovka pro 2 hráče', type: 'pick', opts: ['side', 'stack'], def: 'side' },   // viz js/render/layout.js
  { key: 'drv', cat: 'hraci', name: 'Jezdec', type: 'range', min: 0, max: JEZDCI.length - 1, step: 1, def: 0, names: JEZDCI, wrap: true },   // jezdec při hře jednoho hráče
  { key:'charm', cat:'hraci', name:'Anténa', type:'range', min:0, max:2, step:1, def:0, names:['Bez ozdoby','Vlaječka','Zlatá hvězda'], wrap:true },
  { key: 'car', cat: 'hraci', name: 'Auto', type: 'range', min: 0, max: AUTA.length - 1, step: 1, def: 0, names: AUTA, wrap: true },   // korba auta při hře jednoho hráče
  { key: 'assist', cat: 'hraci', name: 'Držení na trati', type: 'bool', def: false },   // asistence: neviditelné zábradlí, auto nevyjede z trati (při hře jednoho hráče)
  { key: 'autoGas', cat: 'hraci', name: 'Automatický plyn', type: 'bool', def: false },   // asistence: auto jede samo, brzda plyn přeruší
  { key: 'easyTurn', cat: 'hraci', name: 'Citlivé zatáčení', type: 'bool', def: false },   // asistence: zatáčí naplno i ve vysoké rychlosti, drift není potřeba
  { key: 'vol', cat: 'zvuk', name: 'Hlasitost', type: 'range', min: 0, max: 1, step: 0.1, def: 0.7 },
  { key: 'volEng', cat: 'zvuk', name: 'Motor', type: 'range', min: 0, max: 1, step: 0.1, def: 0.6 },
  { key: 'volFx', cat: 'zvuk', name: 'Efekty', type: 'range', min: 0, max: 1, step: 0.1, def: 1 },
  { key: 'volMus', cat: 'zvuk', name: 'Hudba', type: 'range', min: 0, max: 1, step: 0.1, def: 0.5 },
  { key: 'gfx', cat: 'grafika', name: 'Kvalita grafiky', type: 'pick', opts: ['auto', 'low', 'medium', 'high'], def: 'auto' },
  { key: 'scale', cat: 'grafika', name: 'Měřítko vykreslování', type: 'range', min: 0.5, max: 1, step: 0.05, def: 1 },
  { key: 'dyn', cat: 'grafika', name: 'Dynamické rozlišení', type: 'bool', def: true },   // viz js/core/dynres.js
  { key: 'ambientFx', cat: 'grafika', name: 'Pohyb krajiny a posypka', type: 'bool', def: true },
  { key: 'actionCam', cat: 'grafika', name: 'Dynamická kamera', type: 'bool', def: true },
  { key: 'fps', cat: 'grafika', name: 'Ukazatel snímků', type: 'bool', def: false },
  // ovladač: každá akce má dvě tlačítka; platí pro ovladače se standardním rozložením a pro všechny hráče
  { key: 'layout', cat: 'pad', name: 'Rozložení tlačítek', type: 'pick', opts: ['Xbox', 'Nintendo'], def: 'Xbox' },
  btn('bGas', 'Plyn', 7), btn('bGas2', 'Plyn (druhé tlačítko)', 0), btn('bBrake', 'Brzda a zpátečka', 6), btn('bBrake2', 'Brzda (druhé tlačítko)', 1),
  btn('bDrift', 'Drift', 5), btn('bDrift2', 'Drift (druhé tlačítko)', 2), btn('bBack', 'Pohled dozadu', 3), btn('bRescue', 'Návrat na trať', 8), btn('bItem', 'Použít předmět', 4),
  { key: 'dead', cat: 'pad', name: 'Mrtvá zóna páčky', type: 'range', min: 0.05, max: 0.4, step: 0.05, def: 0.15 },
  { key: 'rumble', cat: 'pad', name: 'Vibrace', type: 'bool', def: true },
  { key: 'tSize', cat: 'dotyk', name: 'Velikost tlačítek', type: 'range', min: 0.7, max: 1.4, step: 0.1, def: 1 },
  { key: 'tAlpha', cat: 'dotyk', name: 'Krytí tlačítek', type: 'range', min: 0.3, max: 1, step: 0.1, def: 1 },
  { key: 'tLeft', cat: 'dotyk', name: 'Tlačítka vlevo (pro leváky)', type: 'bool', def: false },
];

export const KEY = 'zavody';
export const VERSION = 1;

export function defaults() { const d = { v: VERSION }; for (const s of SCHEMA) d[s.key] = s.def; return d; }

// hodnota podle schématu, nebo výchozí, když uložená nedává smysl (starší verze, ruční zásah)
export function valid(s, v) {
  if (s.type === 'bool') return typeof v === 'boolean' ? v : s.def;
  if (s.type === 'pick') return s.opts.includes(v) ? v : s.def;
  if (s.type === 'range') return typeof v === 'number' && isFinite(v) ? Math.round(Math.min(s.max, Math.max(s.min, v)) * 100) / 100 : s.def;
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
