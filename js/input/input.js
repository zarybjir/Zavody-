// ---------- Vstup: klávesnice, ovladače a dotyk → akce jednoho hráče ----------
// Herní kód zná jen akce (steer, gas, brake, drift, back, rescue). Zatím se všechna zařízení sčítají pro hráče 1;
// přiřazení zařízení hráčům a mapování tlačítek přijde v milníku M3.
// Rychlostní třída se do té doby přepíná přímo za jízdy: kříž nahoru/dolů, klávesy 1–4, na dotyku tlačítko TŘÍDA.
import { readPad } from './pad.js';
import { Touch } from './touch.js';

const keys = new Set(), memo = {}, P = {};
let heldUp = false, heldDown = false;
const KB = { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], gas: ['ArrowUp', 'KeyW'], brake: ['ArrowDown', 'KeyS'],
  drift: ['Space', 'ShiftLeft', 'ShiftRight'], back: ['KeyC'], rescue: ['KeyR'] };
const down = (a) => KB[a].some((k) => keys.has(k));

export const Input = {
  last: '–',   // poslední použité zařízení (pro test zařízení)
  onClass: null,   // (krok, číslo, dokola) – žádost o změnu rychlostní třídy: o krok, přímo na třídu 0–3, nebo o krok dokola
  init() {
    addEventListener('keydown', (e) => { keys.add(e.code); this.last = 'klávesa ' + e.code; Touch.show(false);
      if (/^Digit[1-4]$/.test(e.code) && !e.repeat && this.onClass) this.onClass(0, +e.code[5] - 1); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); });
    addEventListener('keyup', (e) => keys.delete(e.code));
    addEventListener('blur', () => keys.clear());
    Touch.init();
    Touch.onTap = (a) => { if (a === 'cls' && this.onClass) this.onClass(1, undefined, true); };
  },
  pads() { return navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; },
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
