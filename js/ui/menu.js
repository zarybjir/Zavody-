// ---------- Menu: seznam položek ovládaný klávesnicí, ovladačem i dotykem ----------
// Položka: { label, act } = akce po potvrzení, nebo { label, value(), step(krok, dokola) } = hodnota měněná do stran.
const ICON = { start: 'assets/ui/logo.png', results: 'assets/ui/pohar.png' };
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
  // u výběru závodu a výsledků je před nadpisem obrázek
  open(id, title, items, extra = '', note = '') { if (this.id) this.mem[this.id] = this.sel; this.preview=null; this.id = id; this.items = items; this.sel = Math.max(0, Math.min(this.mem[id] || 0, items.length - 1)); this.el.dataset.id = id; this.h.textContent = title; if (ICON[id]) { const im = new Image(); im.alt = ''; im.src = ICON[id]; this.h.prepend(im); } this.extra.innerHTML = extra; this.note.textContent = note; this.el.hidden = false; document.body.classList.add('menu'); this.render(); }
  close() { this.el.hidden = true; this.id = ''; this.mem = {}; document.body.classList.remove('menu'); }
  render() {
    if(this.preview)this.extra.innerHTML=this.preview();
    this.rows.innerHTML = this.items.map((it, i) => `<div class="row${i === this.sel ? ' sel' : ''}" data-i="${i}">${it.icon?tile(it):'<span>'+it.label+'</span>'}`
      + (it.value ? `<span class="val"><button data-d="-1">◀</button><b>${it.value()}</b><button data-d="1">▶</button></span>` : '') + '</div>').join('');
    // první položka: panel ukáže začátek (nadpis a případnou tabulku), jinak se posune k vybrané položce
    const s = this.rows.children[this.sel], box = this.rows.parentNode; if (this.sel === 0) box.scrollTop = 0; else if (s && s.scrollIntoView) s.scrollIntoView({ block: 'nearest' });
  }
  // událost ze vstupu: up, down, left, right, ok
  event(ev) {
    const n = this.items.length, it = this.items[this.sel]; if (!n) return;
    if(this.id==='start' && ev!=='ok'){
      const i=this.sel;
      if(ev==='right'||ev==='left')this.sel=i<6?i^1:i;
      if(ev==='down')this.sel=i<4?i+2:n===7&&i<6?6:i%2;
      if(ev==='up')this.sel=i===6?4:i>=2?i-2:n===7?6:i+4;
    }
    else if (ev === 'up') this.sel = (this.sel + n - 1) % n;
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
const pictures={
  flag:'<path d="M10 55L18 8" stroke="#fff" stroke-width="5"/><path fill="#fff" d="M18 9h39l-5 30H13z"/><path fill="#2c1c50" d="M18 9h13l-2 10H16zm24 10h13l2-10H44zM29 19h13l-2 10H27zM14 29h13l-2 10H13zm26 0h13l-1 10H38z"/>',
  cup:'<path d="M20 14H6q1 23 19 19m19-19h14Q57 37 39 33M32 36v14m-13 4h26" fill="none" stroke="#ffed98" stroke-width="6"/><path fill="#ffcf48" d="M14 7h36q-1 34-18 34T14 7"/><path fill="#fff" d="M32 11l4 7 8 1-6 6 1 8-7-4-7 4 1-8-6-6 8-1z"/>',
  ball:'<path stroke="white" stroke-width="2" fill="none" d="M15 37l17 22 17-22M32 32v27"/><ellipse cx="15" cy="27" rx="12" ry="15" fill="#ff74aa"/><ellipse cx="49" cy="27" rx="12" ry="15" fill="#50ecdb"/><ellipse cx="32" cy="19" rx="13" ry="16" fill="#ffcf49"/><circle cx="28" cy="13" r="4" fill="white"/>',
  wheel:'<circle cx="32" cy="32" r="24" fill="#322453" stroke="#fff" stroke-width="6"/><path d="M10 26l22 6 22-6M32 32v22" stroke="#ffbf43" stroke-width="7"/><circle cx="32" cy="32" r="8" fill="#fff"/>',
  team:'<circle cx="45" cy="22" r="11" fill="#ffcc57"/><path d="M30 50q15-36 31 0" fill="#ffcc57"/><circle cx="22" cy="19" r="13" fill="white"/><path d="M2 54q20-41 41 0" fill="white"/>',
  gear:'<circle cx="32" cy="32" r="17" stroke="white" stroke-width="9" fill="none"/>'+Array.from({length:8},(_,i)=>'<path d="M32 4v13" stroke="white" stroke-width="10" transform="rotate('+45*i+' 32 32)"/>').join('')
};
function tile(it){
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${pictures[it.icon]}</svg><span>${it.label}<small>${it.hint}</small></span>`;
}
