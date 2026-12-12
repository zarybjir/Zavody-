// ---------- Dotykové ovládání ----------
// Vlevo se řídí tažením prstu do stran (kdekoli na levé polovině), vpravo jsou tlačítka. Plyn je automatický.
// Velikost a krytí tlačítek a rozložení pro leváky se berou z nastavení (layout).
const FULL = 60;   // tah v pixelech pro plné natočení řízení

export const Touch = {
  off: false,   // při hře více hráčů se dotykové ovládání neukazuje
  active: false, steer: 0, drift: false, brake: false, rescue: false, pause: false, item: false,
  onTap: null,   // (akce) – volá se hned při stisku tlačítka; krátké klepnutí by čtení jednou za snímek mohlo minout
  held: [],
  init() {
    this.root = document.createElement('div'); this.root.id = 'touch'; this.root.hidden = true;
    document.body.appendChild(this.root);
    this.layout();
    // ovládání se ukáže po prvním dotyku a schová, jakmile hráč použije klávesnici nebo ovladač
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') this.show(true); }, true);
  },
  // rozložení podle nastavení: size = násobek velikosti tlačítek, alpha = krytí, left = drift a brzda vlevo a řízení vpravo
  // (návrat na trať a pauza zůstávají vpravo nahoře, vlevo nahoře je minimapa)
  layout({ size = 1, alpha = 1, left = false } = {}) {
    const root = this.root, side = left ? 'left' : 'right', u = (v) => (v * size).toFixed(2) + 'vh';
    this.steer = 0; this.drift = this.brake = this.rescue = this.pause = this.item = false; this.held = [];
    root.innerHTML = `<div class="zone" style="${left ? 'left:50vw' : 'left:0'}"><div class="bar"><div class="knob"></div></div></div>`
      + `<div class="btn" data-a="drift" style="${side}:4vw;bottom:8vh;width:${u(22)};height:${u(22)};font-size:${u(2.6)}">DRIFT</div>`
      + `<div class="btn" data-a="brake" style="${side}:calc(8vw + ${u(22)});bottom:6vh;width:${u(16)};height:${u(16)};font-size:${u(2.6)}">BRZDA</div>`
      + `<div class="btn" data-a="item" style="${side}:4vw;bottom:calc(11vh + ${u(22)});width:${u(15)};height:${u(15)};font-size:${u(2.2)}">PŘEDMĚT</div>`
      + `<div class="btn" data-a="rescue" style="right:4vw;top:6vh;width:${u(11)};height:${u(11)};font-size:${u(5.5)}">↺</div>`
      + `<div class="btn" data-a="pause" style="right:calc(6vw + ${u(11)});top:6vh;width:${u(11)};height:${u(11)};font-size:${u(4.5)}">II</div>`;
    for (const e of root.querySelectorAll('.btn')) e.style.opacity = alpha;
    const zone = root.querySelector('.zone'), bar = root.querySelector('.bar'), knob = root.querySelector('.knob');
    let id = null, x0 = 0;
    const end = (e) => { if (e.pointerId !== id) return; id = null; this.steer = 0; knob.style.transform = ''; bar.style.opacity = ''; };
    zone.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; x0 = e.clientX; zone.setPointerCapture(id); bar.style.left = x0 + 'px'; bar.style.top = e.clientY + 'px'; bar.style.opacity = 1; });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; this.steer = Math.max(-1, Math.min(1, (e.clientX - x0) / FULL)); knob.style.transform = `translateX(${this.steer * FULL}px)`; });
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    for (const b of root.querySelectorAll('.btn')) {
      const ids = new Set(); this.held.push(ids);   // tlačítko drží, dokud na něm zůstává aspoň jeden prst
      const set = (on) => (e) => { e.preventDefault(); if (on) { if (!ids.size && this.onTap) this.onTap(b.dataset.a); ids.add(e.pointerId); b.setPointerCapture(e.pointerId); } else ids.delete(e.pointerId);
        this[b.dataset.a] = ids.size > 0; b.classList.toggle('on', ids.size > 0); };
      b.addEventListener('pointerdown', set(true)); b.addEventListener('pointerup', set(false)); b.addEventListener('pointercancel', set(false)); b.addEventListener('lostpointercapture', set(false));
    }
  },
  show(on) { if (on && this.off) return; if (this.active === on) return; this.active = on; this.root.hidden = !on; if (!on) { this.steer = 0; this.drift = this.brake = this.rescue = this.pause = this.item = false; for (const h of this.held) h.clear(); } },
};
