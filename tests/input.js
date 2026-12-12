// ---------- Testy vstupu: čtení ovladače ----------
import { test, ok, near } from './lib.js';
import { readPad } from '../js/input/pad.js';

const pad = (mapping, axes, pressed = {}) => ({ mapping, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: !!pressed[i], value: pressed[i] || 0 })) });

test('ovladač: standardní rozložení – páčka s mrtvou zónou, spouště, tlačítka', () => {
  const c = {};
  readPad(pad('standard', [0.1, 0, 0, 0]), {}, c);
  ok(c.steer === 0 && c.gas === 0 && c.brake === 0 && !c.drift && !c.rescue, 'ovladač v klidu něco hlásí: ' + JSON.stringify(c));
  readPad(pad('standard', [1, 0, 0, 0], { 7: 0.6, 5: 1 }), {}, c);
  near(c.steer, 1, 'plná výchylka'); near(c.gas, 0.6, 'plyn na spoušti'); ok(c.drift, 'drift na RB');
  readPad(pad('standard', [-0.575, 0, 0, 0], { 0: 1, 6: 1, 3: 1, 8: 1 }), {}, c);
  near(c.steer, -0.5, 'poloviční výchylka po odečtení mrtvé zóny', 1e-9); ok(c.gas === 1 && c.brake === 1 && c.back && c.rescue, 'tlačítka A, LT, Y, VIEW');
  readPad(pad('standard', [0, 0, 0, 0], { 14: 1 }), {}, c); near(c.steer, -1, 'kříž doleva'); ok(!c.up && !c.down, 'kříž do strany nemá měnit třídu');
  readPad(pad('standard', [0, 0, 0, 0], { 12: 1 }), {}, c); ok(c.up && !c.down && c.steer === 0, 'kříž nahoru');
  readPad(pad('standard', [0, 0, 0, 0], { 13: 1 }), {}, c); ok(c.down && !c.up, 'kříž dolů');
});

test('ovladač: nestandardní rozložení – spoušť se nečte, dokud nenahlásí klidovou polohu', () => {
  const c = {}, memo = {};
  readPad(pad('', [0, 0, 0, 0, 0, 0, 0, 0]), memo, c);
  ok(c.gas === 0 && c.brake === 0, 'nedotčené spouště (osa 0) se čtou jako napůl sešlápnuté');
  readPad(pad('', [0, 0, -1, 0, 0, -1, 0, 0]), memo, c); ok(c.gas === 0 && c.brake === 0, 'spouště v klidu (osa −1)');
  readPad(pad('', [0, 0, -1, 0, 0, 0, 0, 0]), memo, c); near(c.gas, 0.5, 'napůl sešlápnutý plyn');
  readPad(pad('', [0, 0, 1, 0, 0, 1, 1, 0]), memo, c); ok(c.gas === 1 && c.brake === 1 && c.steer === 1, 'plný plyn, brzda a kříž doprava');
  readPad(pad('', [0, 0, -1, 0, 0, -1, 0, -1]), memo, c); ok(c.up && !c.down, 'kříž nahoru na ose 7');
});
