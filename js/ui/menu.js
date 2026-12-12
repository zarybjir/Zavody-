// ---------- Menu: seznam položek ovládaný klávesnicí, ovladačem i dotykem ----------
// Položka: { label, act } = akce po potvrzení, nebo { label, value(), step(krok, dokola) } = hodnota měněná do stran.
export class Menu {
  constructor() {
    const el = this.el = document.createElement('div'); el.id = 'menu'; el.hidden = true;
    el.innerHTML = '<div class="box"><h2></h2><div class="extra"></div><div class="rows"></div><p class="note"></p></div>';
    document.body.appendChild(el);
    this.h = el.querySelector('h2'); this.extra = el.querySelector('.extra'); this.rows = el.querySelector('.rows'); this.note = el.querySelector('.note');
    this.items = []; this.sel = 0; this.id = '';
    this.rows.addEventListener('click', (e) => {
      const row = e.target.closest('.row'); if (!row) return;
      const it = this.items[this.sel = +row.dataset.i], d = e.target.dataset.d;
      if (d) it.step(+d, false); else if (it.act) { it.act(); return; } else it.step(1, true);
      this.render();
    });
  }
  get isOpen() { return !this.el.hidden; }
  // id = název obrazovky (pro stavovou logiku a testy), extra = HTML nad položkami (např. tabulka výsledků)
  open(id, title, items, extra = '', note = '') { this.id = id; this.items = items; this.sel = 0; this.h.textContent = title; this.extra.innerHTML = extra; this.note.textContent = note; this.el.hidden = false; document.body.classList.add('menu'); this.render(); }
  close() { this.el.hidden = true; this.id = ''; document.body.classList.remove('menu'); }
  render() {
    this.rows.innerHTML = this.items.map((it, i) => `<div class="row${i === this.sel ? ' sel' : ''}" data-i="${i}"><span>${it.label}</span>`
      + (it.value ? `<span class="val"><button data-d="-1">◀</button><b>${it.value()}</b><button data-d="1">▶</button></span>` : '') + '</div>').join('');
    const s = this.rows.children[this.sel]; if (s && s.scrollIntoView) s.scrollIntoView({ block: 'nearest' });
  }
  // událost ze vstupu: up, down, left, right, ok
  event(ev) {
    const n = this.items.length, it = this.items[this.sel]; if (!n) return;
    if (ev === 'up') this.sel = (this.sel + n - 1) % n;
    else if (ev === 'down') this.sel = (this.sel + 1) % n;
    else if ((ev === 'left' || ev === 'right') && it.step) it.step(ev === 'left' ? -1 : 1, false);
    else if (ev === 'ok') { if (it.act) { it.act(); return; } it.step(1, true); }
    this.render();
  }
}
