// ---------- Přehrávání záznamu jako přenos ----------
// Lišta s jezdcem a ovládáním, volba sledovaného auta, kamery a rychlosti. Do simulace nezasahuje, mění jen pohled, zvuk a tempo.
import { Director, MODES } from '../render/rezie.js';
import { Assets } from '../render/assets.js';

export const SPEEDS = [0.25, 0.5, 1, 2], SPEED_NAMES = ['čtvrtinová', 'poloviční', 'běžná', 'dvojnásobná'];

// svět očima přenosu: sledované auto je na místě prvního hráče, takže ho HUD i zvuk berou jako hlavní; ostatní se čte ze skutečného světa
export function lens(world, focus) {
  const swap = (a) => { const b = [...a]; [b[0], b[focus]] = [b[focus], b[0]]; return b; }, own = { humans: 1, karts: swap(world.karts), ctl: swap(world.ctl), auto: world.karts.map(() => true) };
  if (world.race) own.race = Object.create(world.race, { info: { value: swap(world.race.info) } });
  return Object.create(world, Object.fromEntries(Object.entries(own).map(([k, value]) => [k, { value }])));
}

export class Broadcast {
  constructor(use) { this.use = use; this.on = false; this.speed = 1; this.txt = ''; }
  start(world, view, course) {
    this.world = world; this.view = view; this.on = true; this.gear = 2; this.speed = 1; view.director = new Director(world.track, course, world.props?.list);
    if (!this.root) this.build(); this.follow(0);
  }
  stop() { this.on = false; this.speed = 1; if (this.root) this.root.hidden = true; }
  build() {
    this.root = document.createElement('div'); this.root.id = 'prenos';
    const b = (ev, label, title) => `<button data-ev="${ev}" aria-label="${title}">${label}</button>`;
    this.root.innerHTML = `<div class="kdo"><img alt=""><b></b></div><div class="volby"><span>${b('left', '◀', 'Předchozí auto')}<i>Auto</i>${b('right', '▶', 'Další auto')}</span>`
      + `<span>${b('ok', '<small>Kamera</small><b></b>', 'Změnit kameru')}</span><span>${b('down', '−', 'Zpomalit')}<i class="tempo"></i>${b('up', '+', 'Zrychlit')}</span><span>${b('pause', 'II', 'Pauza')}</span></div>`;
    this.root.addEventListener('click', (e) => { const q = e.target.closest('button'); if (!q) return; q.blur(); if (q.dataset.ev === 'pause') this.use.pause(); else this.event(q.dataset.ev); });
    document.body.appendChild(this.root);
  }
  follow(i) {
    this.view.focus = i; this.view.director.cut(); for (const c of this.view.cams) { c.yaw = null; c.pull = 1; }
    const w = lens(this.world, i); this.use.hud(w); this.use.sound(w);
  }
  // left, right: auto podle pořadí v závodě; ok: kamera; up, down: rychlost
  event(ev) {
    const R = this.world.race;
    if (ev === 'left' || ev === 'right') { const o = R.order, n = o.length, at = o.indexOf(this.view.focus); this.follow(o[(at + (ev === 'left' ? n - 1 : 1)) % n]); }
    else if (ev === 'ok') this.view.director.next();
    else if (ev === 'up' || ev === 'down') { this.gear = Math.max(0, Math.min(SPEEDS.length - 1, this.gear + (ev === 'up' ? 1 : -1))); this.speed = SPEEDS[this.gear]; }
  }
  frame(menu) {
    document.body.classList.toggle('prenos', this.on); if (!this.root) return; this.root.hidden = !this.on || menu; if (this.root.hidden) return;
    const f = this.view.focus, k = this.world.karts[f], cam = this.view.director.data ? MODES[this.view.director.mode] : 'Za autem', s = f + cam + this.gear; if (s === this.txt) return; this.txt = s;
    const q = (e) => this.root.querySelector(e), img = q('img'), src = Assets.ui['j' + k.look]; img.hidden = !src; if (src) img.src = src;
    q('.kdo b').textContent = k.name + (f < (this.world.humans || 1) ? this.world.humans > 1 ? ` (hráč ${f + 1})` : ' (hráč)' : ''); q('[data-ev=ok] b').textContent = cam; q('.tempo').textContent = SPEED_NAMES[this.gear];
  }
}
