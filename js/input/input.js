// ---------- Vstup: klávesnice, ovladače a dotyk → akce jednoho hráče a události pro menu ----------
// Herní kód zná jen akce (steer, gas, brake, drift, back, rescue). Zařízení: 'kb' klávesnice, 'pad:N' ovladač s indexem N,
// 'touch' dotyk, 'any' všechna dohromady (hra jednoho hráče). Mapování tlačítek přijde později v milníku M3.
// Menu dostává události { ev, dev }: ev = up, down, left, right, ok, back, pause (jedna na stisk, ne po dobu držení),
// dev = zařízení, ze kterého přišla (přihlašování hráčů).
import { readPad, MAP, buttonName } from './pad.js';
import { Touch } from './touch.js';
import { BTN } from '../core/settings.js';

const keys = new Set(), memo = {}, P = {}, events = [];
let heldUp = false, heldDown = false;
const KB = { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], gas: ['ArrowUp', 'KeyW'], brake: ['ArrowDown', 'KeyS'],
  drift: ['Space', 'ShiftLeft', 'ShiftRight'], back: ['KeyC'], rescue: ['KeyR'], item: ['KeyE', 'KeyF'] };
const MENU_KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', Escape: 'pause', KeyP: 'pause', Backspace: 'back' };
const down = (a) => KB[a].some((k) => keys.has(k));

export const Input = {
  map: undefined,   // mapování tlačítek ovladače (mapFrom z pad.js); bez něj výchozí
  last: '–',   // poslední použité zařízení (pro test zařízení)
  onClass: null,   // (krok, číslo) – žádost o změnu rychlostní třídy ve volné jízdě: o krok, nebo přímo na třídu 0–3
  init() {
    addEventListener('keydown', (e) => { keys.add(e.code); this.last = 'klávesa ' + e.code; Touch.show(false);
      if (MENU_KEYS[e.code]) events.push({ ev: MENU_KEYS[e.code], dev: 'kb' });   // šipky se v menu opakují při držení, to je žádoucí
      if (/^Digit[1-4]$/.test(e.code) && !e.repeat && this.onClass) this.onClass(0, +e.code[5] - 1);
      if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Backspace') e.preventDefault(); });
    addEventListener('keyup', (e) => keys.delete(e.code));
    addEventListener('blur', () => keys.clear());
    Touch.init();
    Touch.onTap = (a) => { if (a === 'pause') events.push({ ev: 'pause', dev: 'touch' }); };
  },
  pads() { return navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; },
  // je zařízení připojené? (klávesnice a 'any' vždy)
  connected(dev) { return !dev.startsWith('pad:') || this.pads().some((gp) => 'pad:' + gp.index === dev && gp.connected !== false); },
  name(dev) { return dev === 'kb' ? 'klávesnice' : dev === 'touch' ? 'dotyk' : dev.startsWith('pad:') ? 'ovladač ' + (+dev.slice(4) + 1) : 'všechna zařízení'; },
  // události pro menu od minulého volání; volá se jednou za snímek i během jízdy (kvůli pauze a hranám tlačítek)
  menu() {
    for (const gp of this.pads()) {
      const m = memo[gp.index] || (memo[gp.index] = {}); readPad(gp, m, P, this.map);
      const dev = 'pad:' + gp.index, edge = (name, on, ev) => { if (on && !m[name]) { events.push({ ev, dev }); this.last = 'ovladač ' + gp.index; } m[name] = on; };
      edge('nu', P.navY < 0, 'up'); edge('nd', P.navY > 0, 'down'); edge('nl', P.navX < 0, 'left'); edge('nr', P.navX > 0, 'right');
      // Při změně rozložení se držené A nesmí stát novým stiskem B.
      if (m.layout !== undefined && m.layout !== !!this.map?.nintendo) {
        m.ok = P.ok; m.cancel = P.cancel;
      }
      m.layout = !!this.map?.nintendo;
      edge('ok', P.ok, 'ok'); edge('cancel', P.cancel, 'back'); edge('pause', P.pause, 'pause');
    }
    return events.splice(0);
  },
  // popisek tlačítka pro předmět a výpad na zařízení dev; 'any' (jeden hráč na všech zařízeních) podle naposledy použitého
  itemKey(dev) {
    const last = this.last.split(' ')[0], d = dev !== 'any' ? dev : last === 'ovladač' ? 'pad' : last === 'klávesa' ? 'kb' : last === 'dotyk' ? 'touch' : '';
    const pad = buttonName(this.map?.itemLabel ?? (this.map || MAP).item[0], this.map?.nintendo ? 'Nintendo' : 'Xbox', BTN) || 'LB';
    return d === 'kb' ? 'E' : d.startsWith('pad') ? pad : d === 'touch' ? 'PŘEDMĚT' : 'E / ' + pad;
  },
  // naplní c akcemi ze zařízení dev
  read(dev, c) {
    const any = dev === 'any', kb = any || dev === 'kb';
    let steer = kb ? (down('right') ? 1 : 0) - (down('left') ? 1 : 0) : 0, gas = kb && down('gas') ? 1 : 0, brake = kb && down('brake') ? 1 : 0;
    let drift = kb && down('drift'), back = kb && down('back'), rescue = kb && down('rescue'), item = kb && down('item'), up = false, dn = false;
    for (const gp of this.pads()) {
      if (!any && dev !== 'pad:' + gp.index) continue;
      readPad(gp, memo[gp.index] || (memo[gp.index] = {}), P, this.map);
      item = item || P.item;
      if (P.steer || P.gas || P.brake || P.drift || P.back || P.rescue || P.item) { this.last = 'ovladač ' + gp.index; Touch.show(false); }
      steer += P.steer; gas = Math.max(gas, P.gas); brake = Math.max(brake, P.brake); drift = drift || P.drift; back = back || P.back; rescue = rescue || P.rescue; up = up || P.up; dn = dn || P.down;
    }
    if (any && Touch.active) {
      this.last = 'dotyk'; steer += Touch.steer; brake = Math.max(brake, Touch.brake ? 1 : 0); gas = Touch.brake ? gas : 1;
      drift = drift || Touch.drift; rescue = rescue || Touch.rescue; item = item || Touch.item;
    }
    // změna třídy jen při stisku, ne po dobu držení
    if (any) { if (this.onClass) { if (up && !heldUp) this.onClass(1); if (dn && !heldDown) this.onClass(-1); } heldUp = up; heldDown = dn; }
    c.steer = Math.max(-1, Math.min(1, steer)); c.gas = gas; c.brake = brake; c.drift = drift; c.rescue = rescue; c.back = back; c.item = item;
    return c;
  },
};
