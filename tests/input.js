// ---------- Testy vstupu: čtení ovladače ----------
import { test, ok, near } from './lib.js';
import { readPad, MAP, mapFrom } from '../js/input/pad.js';
import { defaults } from '../js/core/settings.js';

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

test('ovladač: menu – kříž i páčka dávají směr, A potvrzuje, B vrací, START je pauza', () => {
  const c = {};
  readPad(pad('standard', [0, 0, 0, 0]), {}, c); ok(c.navX === 0 && c.navY === 0 && !c.ok && !c.cancel && !c.pause, 'ovladač v klidu hlásí menu: ' + JSON.stringify(c));
  readPad(pad('standard', [0, 0, 0, 0], { 12: 1 }), {}, c); ok(c.navY === -1 && c.navX === 0, 'kříž nahoru');
  readPad(pad('standard', [0, 0.9, 0, 0]), {}, c); ok(c.navY === 1 && !c.up && !c.down, 'páčka dolů řídí menu, ale třídu nepřepíná');
  readPad(pad('standard', [-0.9, 0, 0, 0], { 15: 1 }), {}, c); ok(c.navX === 0, 'kříž doprava a páčka doleva se vyruší');
  readPad(pad('standard', [0.9, 0.3, 0, 0]), {}, c); ok(c.navX === 1 && c.navY === 0, 'páčka doprava');
  readPad(pad('standard', [0, 0, 0, 0], { 0: 1, 9: 1 }), {}, c); ok(c.ok && c.pause && !c.cancel, 'A a START');
  readPad(pad('standard', [0, 0, 0, 0], { 1: 1 }), {}, c); ok(c.cancel && !c.ok && !c.pause, 'B');
  // nestandardní rozložení (Linux): START je tlačítko 7, kříž osy 6 a 7
  readPad(pad('', [0, 0, -1, 0, 0, -1, -1, 1], { 7: 1 }), {}, c); ok(c.pause && c.navX === -1 && c.navY === 1, 'START a kříž na osách');
});

test('ovladač: mapování tlačítek z nastavení', () => {
  const c = {}, S = defaults();
  ok(JSON.stringify(mapFrom(S)) === JSON.stringify(MAP), 'výchozí nastavení dává výchozí mapování');
  const map = mapFrom({ ...S, bGas: 0, bGas2: 0, bBrake: 2, bBrake2: 2, bDrift: 7, bDrift2: 7, bBack: 4, bRescue: 3, dead: 0.3 });
  readPad(pad('standard', [0.25, 0, 0, 0], { 7: 1 }), {}, c, map); ok(c.gas === 0 && c.drift && c.steer === 0, 'RT je drift, páčka v mrtvé zóně neřídí');
  readPad(pad('standard', [0, 0, 0, 0], { 0: 1, 2: 1, 4: 1, 3: 1 }), {}, c, map); ok(c.gas === 1 && c.brake === 1 && c.back && c.rescue && !c.drift, 'A plyn, X brzda, LB pohled dozadu, Y návrat');
  readPad(pad('standard', [0, 0, 0, 0], { 0: 1, 1: 1, 9: 1 }), {}, c, map); ok(c.ok && c.cancel && c.pause, 'menu se ovládá stále A, B a START');
});

import { Input } from '../js/input/input.js';
test('vstup: tlačítko výpadu podle zařízení hráče (jeden hráč podle naposledy použitého)', () => {
  const last = Input.last, map = Input.map;
  try {
    Input.map = undefined;
    ok(Input.itemKey('kb') === 'E' && Input.itemKey('pad:1') === 'LB', 'klávesnice E, ovladač LB');
    const any = (l) => { Input.last = l; return Input.itemKey('any'); };
    ok(any('–') === 'E / LB', 'bez použitého zařízení obojí');
    ok(any('ovladač 0') === 'LB' && any('klávesa KeyW') === 'E' && any('dotyk') === 'PŘEDMĚT', 'podle posledního zařízení');
    Input.map = mapFrom({ ...defaults(), bItem: 3 });
    ok(Input.itemKey('pad:0') === 'Y' && any('–') === 'E / Y', 'přemapované tlačítko předmětu');
    Input.map = mapFrom({ ...defaults(), layout: 'Nintendo' });
    ok(Input.itemKey('pad:0') === 'L', 'Nintendo používá L');
    Input.map = mapFrom({ ...defaults(), layout: 'Nintendo', bItem: 2 });
    ok(Input.itemKey('pad:0') === 'X' && Input.map.item[0] === 3, 'Nintendo X je nahoře');
  } finally { Input.last = last; Input.map = map; }
});

test('vibrace: jen správný ovladač, povrch, drift, náraz a zastavení',async()=>{
  const {Rumble}=await import('../js/input/rumble.js');
  const rumble=new Rumble(),events=[];
  const pads=[0,1].map(index=>({index,vibrationActuator:{
    playEffect(type,opts){events.push({index,type,...opts});},reset(){events.push('stop');}
  }}));
  const k={ground:true,vf:26,surf:0,contactId:0},w={auto:[false],karts:[k]};
  const tick=t=>rumble.frame(pads,[{dev:'pad:1'}],'ovladač 0',w,t);
  tick(0);ok(!events.length,'rovina');
  k.surf=2;tick(1);tick(10);ok(events.length===1 && events[0].index===1,'povrch');
  k.drift=1;tick(90);ok(events[1].weakMagnitude>events[0].weakMagnitude,'drift');
  k.contactId=1;k.contactT=.14;k.lastImpact=18;tick(100);tick(110);
  ok(events.length===3 && events[2].strongMagnitude>.8,'jediný silný náraz');
  rumble.stop();ok(events.at(-1)==='stop','pauza');
  rumble.frame(pads,[{dev:'any'}],'klávesa KeyW',w,230);ok(events.length===4,'klávesnice');
  pads[0].vibrationActuator.playEffect=()=>{throw Error('nepodporováno');};
  rumble.frame(pads,[{dev:'any'}],'ovladač 0',w,300);
  rumble.frame([{index:0}],[{dev:'pad:0'}],'',w,400);
});

test('Nintendo: A vpravo, B dole, X nahoře, Y vlevo', () => {
  const map = mapFrom({...defaults(), layout:'Nintendo'}), c = {};
  readPad(pad('standard',[0,0],{1:1,3:1}),{},c,map);
  ok(c.ok && !c.cancel && c.gas && c.drift && !c.back);
  readPad(pad('standard',[0,0],{0:1,2:1}),{},c,map);
  ok(!c.ok && c.cancel && c.brake && c.back && !c.drift);
});
