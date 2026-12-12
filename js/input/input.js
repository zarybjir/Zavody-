// ---------- Vstup: klávesnice, ovladače a dotyk → akce jednoho hráče a události pro menu ----------
// Herní kód zná jen akce (steer, gas, brake, drift, back, rescue). Zatím se všechna zařízení sčítají pro hráče 1;
// přiřazení zařízení hráčům a mapování tlačítek přijde v milníku M3.
// Menu dostává události (up, down, left, right, ok, back, pause) – jednu na stisk, ne po dobu držení.
import { readPad } from './pad.js';
import { Touch } from './touch.js';

const keys = new Set(), memo = {}, P = {}, events = [];
let heldUp = false, heldDown = false;
const KB = { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], gas: ['ArrowUp', 'KeyW'], brake: ['ArrowDown', 'KeyS'],
  drift: ['Space', 'ShiftLeft', 'ShiftRight'], back: ['KeyC'], rescue: ['KeyR'] };
const MENU_KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', Escape: 'pause', KeyP: 'pause', Backspace: 'back' };
const down = (a) => KB[a].some((k) => keys.has(k));

export const Input = {
  last: '–',   // poslední použité zařízení (pro test zařízení)
  onClass: null,   // (krok, číslo) – žádost o změnu rychlostní třídy ve volné jízdě: o krok, nebo přímo na třídu 0–3
  init() {
    addEventListener('keydown', (e) => { keys.add(e.code); this.last = 'klávesa ' + e.code; Touch.show(false);
      if (MENU_KEYS[e.code]) events.push(MENU_KEYS[e.code]);   // šipky se v menu opakují při držení, to je žádoucí
      if (/^Digit[1-4]$/.test(e.code) && !e.repeat && this.onClass) this.onClass(0, +e.code[5] - 1);
      if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Backspace') e.preventDefault(); });
    addEventListener('keyup', (e) => keys.delete(e.code));
    addEventListener('blur', () => keys.clear());
    Touch.init();
    Touch.onTap = (a) => { if (a === 'pause') events.push('pause'); };
  },
  pads() { return navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; },
  // události pro menu od minulého volání; volá se jednou za snímek i během jízdy (kvůli pauze a hranám tlačítek)
  menu() {
    for (const gp of this.pads()) {
      const m = memo[gp.index] || (memo[gp.index] = {}); readPad(gp, m, P);
      const edge = (name, on, ev) => { if (on && !m[name]) events.push(ev); m[name] = on; };
      edge('nu', P.navY < 0, 'up'); edge('nd', P.navY > 0, 'down'); edge('nl', P.navX < 0, 'left'); edge('nr', P.navX > 0, 'right');
      edge('ok', P.ok, 'ok'); edge('cancel', P.cancel, 'back'); edge('pause', P.pause, 'pause');
    }
    return events.splice(0);
  },
  // naplní c akcemi hráče 1
  poll(c) {
    let steer = (down('right') ? 1 : 0) - (down('left') ? 1 : 0), gas = down('gas') ? 1 : 0, brake = down('brake') ? 1 : 0;
    let drift = down('drift'), back = down('back'), rescue = down('rescue'), up = false, dn = false;
    for (const gp of this.pads()) {
      readPad(gp, memo[gp.index] || (memo[gp.index] = {}), P);
      if (P.steer || P.gas || P.brake || P.drift || P.back || P.rescue) { this.last = 'ovladač ' + gp.index; Touch.show(false); }
      steer += P.steer; gas = Math.max(gas, P.gas); brake = Math.max(brake, P.brake); drift = drift || P.drift; back = back || P.back; rescue = rescue || P.rescue; up = up || P.up; dn = dn || P.down;
    }
    if (Touch.active) {
      this.last = 'dotyk'; steer += Touch.steer; brake = Math.max(brake, Touch.brake ? 1 : 0); gas = Touch.brake ? gas : 1;
      drift = drift || Touch.drift; rescue = rescue || Touch.rescue;
    }
    // změna třídy jen při stisku, ne po dobu držení
    if (this.onClass) { if (up && !heldUp) this.onClass(1); if (dn && !heldDown) this.onClass(-1); }
    heldUp = up; heldDown = dn;
    c.steer = Math.max(-1, Math.min(1, steer)); c.gas = gas; c.brake = brake; c.drift = drift; c.rescue = rescue; c.back = back;
    return c;
  },
};
