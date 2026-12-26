// ---------- Menu: seznam položek ovládaný klávesnicí, ovladačem i dotykem ----------
// Položka: { label, act } = akce po potvrzení, nebo { label, value(), step(krok, dokola) } = hodnota měněná do stran.
const ICON = { results: 'assets/ui/pohar.png' };
// Jednobarevné značky režimů, bez externího písma nebo stahování obrázků.
const symbols = [
  'M4 21V4Q8 1 13 4T21 4V15Q17 18 13 15T4 15M4 9Q8 6 13 9T21 9M12 4V14',
  'M12 9V13L15 15M12 5V2M9 2H15M20 13a8 8 0 1 1-16 0a8 8 0 1 1 16 0',
  'M6 3H18V8C18 17 6 17 6 8ZM6 5H2Q2 11 7 11M18 5H22Q22 11 17 11M12 15V20M7 21H17',
  'M12 2L15 7L21 5L19 11L23 15L17 16L16 22L12 18L7 22L6 16L1 15L5 11L3 5L9 7Z',
  'M3 17V12L6 5H18L21 12V17ZM3 12H21M6 15H8M16 15H18M5 18V20M19 18V20',
  'M13 8a4 4 0 1 1-8 0a4 4 0 1 1 8 0M2 20a7 6 0 0 1 14 0M16 5a4 4 0 0 1 0 7M18 15Q22 16 22 20',
  'M3 7H7M13 7H21M3 17H11M17 17H21M13 7a3 3 0 1 1-6 0a3 3 0 1 1 6 0M17 17a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  'M12 2V11M6 5a9 9 0 1 0 12 0'
];
const symbol = i => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[i]}"/></svg>`;
export class Menu {
  constructor() {
    const el = this.el = document.createElement('div'); el.id = 'menu'; el.hidden = true;
    el.innerHTML = '<div class="box"><div class="in"><h2></h2><div class="extra"></div><div class="rows"></div><p class="note"></p></div></div>';
    document.body.appendChild(el);
    this.box = el.querySelector('.box'); this.h = el.querySelector('h2'); this.extra = el.querySelector('.extra'); this.rows = el.querySelector('.rows'); this.note = el.querySelector('.note');
    this.items = []; this.sel = 0; this.id = ''; this.mem = {};   // mem = vybraný řádek podle id obrazovky (návrat z podnabídky); maže se při zavření
    this.rows.addEventListener('click', (e) => {
      const row = e.target.closest('.row'); if (!row) return;
      const it = this.items[this.sel = +row.dataset.i], d = e.target.dataset.d;
      if (d) it.step(+d, false); else if (it.act) { it.act(); return; } else it.step(1, true);
      this.render();
    });
  }
  get isOpen() { return !this.el.hidden; }
  // id = název obrazovky (pro stavovou logiku, vzhled a testy), extra = HTML nad položkami (např. tabulka výsledků);
  // u výsledků je před nadpisem obrázek
  open(id, title, items, extra = '', note = '') { if (id !== this.id && this.box) {
      const inner = this.box.firstElementChild;
      inner.classList.remove('enter');
      void inner.offsetWidth;
      inner.classList.add('enter');
    }
    if (this.id) this.mem[this.id] = this.sel; this.preview=null; this.lastPreview=null; this.id = id; this.items = items; this.sel = Math.max(0, Math.min(this.mem[id] || 0, items.length - 1)); this.el.dataset.id = id; this.h.textContent = title; if(this.h.dataset) delete this.h.dataset.winner;
    if (id === 'start') this.h.innerHTML = 'Sladké <strong>závody</strong>';
    if (ICON[id]) { const im = new Image(); im.alt = ''; im.src = ICON[id]; this.h.prepend(im); } this.extra.innerHTML = extra; this.note.textContent = note; this.el.hidden = false; document.body.classList.add('menu'); this.render(); }
  close() { this.el.hidden = true; this.id = ''; this.mem = {}; document.body.classList.remove('menu'); }
  render() {
    if (this.preview) {
      const html = this.preview();
      if (this.lastPreview !== html) this.extra.innerHTML = html;
      this.lastPreview = html;
    }
    this.rows.innerHTML = this.items.map((it, i) => `<div class="row${i === this.sel ? ' sel' : ''}" data-i="${i}">${this.id === 'start' ? symbol(i) : ''}<span>${it.label}</span>`
      + (it.value ? `<span class="val"><button data-d="-1" aria-label="Předchozí">‹</button><b>${it.value()}</b><button data-d="1" aria-label="Další">›</button></span>` : '') + '</div>').join('');
    // první položka: panel ukáže začátek (nadpis a případnou tabulku), jinak se posune k vybrané položce
    const s = this.rows.children[this.sel], box = this.rows.parentNode; if (this.sel === 0) { box.scrollTop = 0; this.rows.scrollTop = 0; } else if (s && s.scrollIntoView) s.scrollIntoView({ block: 'nearest' });
  }
  // událost ze vstupu: up, down, left, right, ok
  event(ev) {
    const n = this.items.length, it = this.items[this.sel]; if (!n) return;
    if(this.id==='start'){
      if(ev==='left')ev='up';
      if(ev==='right')ev='down';
    }
    if (ev === 'up') this.sel = (this.sel + n - 1) % n;
    else if (ev === 'down') this.sel = (this.sel + 1) % n;
    else if ((ev === 'left' || ev === 'right') && it.step) it.step(ev === 'left' ? -1 : 1, false);
    else if (ev === 'ok') { if (it.act) { it.act(); return; } it.step(1, true); }
    this.render();
  }
}

// Obrys vybírané trati vychází přímo z jejích řídicích bodů.
export function previewRoute(track){
  const pts=track.main.points.map(o=>o.p);
  const x=pts.map(p=>p[0]),z=pts.map(p=>p[2]);
  const a=Math.min(...x),b=Math.min(...z),w=Math.max(...x)-a,h=Math.max(...z)-b;
  const path=pts.map(p=>p[0]+','+p[2]).join(' ');
  return `<svg class="route" viewBox="${a-30} ${b-30} ${w+60} ${h+60}" aria-label="${track.name}">
  ${(track.branches||[]).map(b=>'<polyline points="'+b.points.map(o=>o.p[0]+','+o.p[2]).join(' ')+'" fill="none" stroke="#55f2ed" stroke-width="8" stroke-dasharray="14 8"/>').join('')}
  <polygon points="${path}" fill="none" stroke="#ffe8b7" stroke-width="14" stroke-linejoin="round"/>
  <circle cx="${x[0]}" cy="${z[0]}" r="19" fill="#ff457e" stroke="white" stroke-width="7"/></svg>`;
}

// Pořadí obrázků v atlasu 3 × 4, nezávislé na pořadí tratí v nastavení.
const scenery = [
  'zkusebni','piskotova-louka','cokoladovy-kanon',
  'pernikove-mestecko','cukrova-hora','bonbonove-mesto',
  'cukrova-vata','cokoladova-sopka','karamelove-terasy',
  'malinovy-motyl','cokoladova-spirala'
];
export function trackArt(id) {
  if(id==='pendrekova-jeskyne')return '<div class="track-art cave" aria-hidden="true"></div>';
  if(id==='pendrekova-propast')return '<div class="track-art abyss" aria-hidden="true"></div>';
  if(id==='duhovy-cukrovar')return '<div class="track-art sugar" aria-hidden="true"></div>';
  if(id==='pulnocni-symfonie')return '<div class="track-art symphony" aria-hidden="true"></div>';
  if(id==='limonadova-velryba')return '<div class="track-art whale" aria-hidden="true"></div>';
  const i = scenery.indexOf(id);
  if (i < 0) return '';
  return `<div class="track-art" aria-hidden="true" style="--tile:${(i%3)*50}% ${Math.floor(i/3)*100/3}%"></div>`;
}
