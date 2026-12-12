// ---------- Dotykové ovládání ----------
// Vlevo se řídí tažením prstu do stran (kdekoli na levé polovině), vpravo jsou tlačítka. Plyn je automatický.
// Zatím pevné rozložení; velikost, průhlednost a režim pro leváky přijdou s nastavením v milníku M3.
const FULL = 60;   // tah v pixelech pro plné natočení řízení

export const Touch = {
  off: false,   // při hře více hráčů se dotykové ovládání neukazuje
  active: false, steer: 0, drift: false, brake: false, rescue: false, pause: false,
  onTap: null,   // (akce) – volá se hned při stisku tlačítka; krátké klepnutí by čtení jednou za snímek mohlo minout
  held: [],
  init() {
    const root = this.root = document.createElement('div'); root.id = 'touch'; root.hidden = true;
    root.innerHTML = '<div class="zone"><div class="bar"><div class="knob"></div></div></div>'
      + '<div class="btn" data-a="drift" style="right:4vw;bottom:8vh;width:22vh;height:22vh">DRIFT</div>'
      + '<div class="btn" data-a="brake" style="right:calc(8vw + 22vh);bottom:6vh;width:16vh;height:16vh">BRZDA</div>'
      + '<div class="btn" data-a="rescue" style="right:4vw;top:6vh;width:11vh;height:11vh;font-size:5.5vh">↺</div>'
      + '<div class="btn" data-a="pause" style="right:calc(6vw + 11vh);top:6vh;width:11vh;height:11vh;font-size:4.5vh">II</div>';
    document.body.appendChild(root);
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
    // ovládání se ukáže po prvním dotyku a schová, jakmile hráč použije klávesnici nebo ovladač
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') this.show(true); }, true);
  },
  show(on) { if (on && this.off) return; if (this.active === on) return; this.active = on; this.root.hidden = !on; if (!on) { this.steer = 0; this.drift = this.brake = this.rescue = this.pause = false; for (const h of this.held) h.clear(); } },
};
