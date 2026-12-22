// ---------- Čtení ovladače (Gamepad API) → akce ----------
// Čistá funkce bez DOM, aby šla testovat v Node. Výchozí rozložení (MAP); u ovladače se standardním rozložením ho
// lze změnit parametrem map (nastavení Ovladač): každá akce = seznam čísel tlačítek, dead = mrtvá zóna páčky.
//   plyn RT nebo A · brzda a zpátečka LT nebo B · drift RB nebo X · pohled dozadu Y · záchrana VIEW/SELECT · předmět LB
//   menu: kříž nebo levá páčka (navX, navY), A potvrdit (ok), B zpět (cancel), START pauza (pause)
export const MAP = { gas: [7, 0], brake: [6, 1], drift: [5, 2], back: [3], rescue: [8], item: [4], dead: 0.15 };
// mapování z nastavení (klíče bGas… viz js/core/settings.js)
// Nastavení ukládá názvy tlačítek. Gamepad API vrací fyzické pozice.
export function buttonName(i, layout, names) {
  return (layout === 'Nintendo' && ['A','B','X','Y','L','R','ZL','ZR','−','+'][i]) || names[i];
}
export function mapFrom(S) {
  const map = { gas: [S.bGas, S.bGas2], brake: [S.bBrake, S.bBrake2], drift: [S.bDrift, S.bDrift2], back: [S.bBack], rescue: [S.bRescue], item: [S.bItem], dead: S.dead };
  if (S.layout === 'Nintendo') {
    for (const key of Object.keys(map)) {
      if (Array.isArray(map[key])) map[key] = map[key].map(i => i < 4 ? i ^ 1 : i);
    }
    map.nintendo = true;
    map.itemLabel = S.bItem;
  }
  return map;
}

// memo = objekt, který si volající drží pro každý ovladač zvlášť (pamatuje, které spouště už hlásily klidovou polohu)
export function readPad(gp, memo, c, map = MAP) {
  const DEAD = map.dead, dz = (a) => (Math.abs(a) < DEAD ? 0 : Math.sign(a) * (Math.abs(a) - DEAD) / (1 - DEAD));
  const std = gp.mapping === 'standard', any = (list) => { let v = 0; for (const i of list) v = Math.max(v, b(i)); return v; };
  const b = (i) => { const x = gp.buttons[i]; return !x ? 0 : x.value > 0 ? x.value : x.pressed ? 1 : 0; };   // analogová spoušť hlásí hodnotu, tlačítko jen stisk
  const ax = (i) => gp.axes[i] || 0;
  let steer = dz(ax(0)), gas, brake, rescue, up, down, left, right, pause;
  if (gp.mapping === 'standard') {
    steer += b(15) - b(14); gas = any(map.gas); brake = any(map.brake); rescue = any(map.rescue) > 0.5; up = b(12) > 0.5; down = b(13) > 0.5; left = b(14) > 0.5; right = b(15) > 0.5; pause = b(9) > 0.5;
  } else {
    // ovladač bez standardního rozložení (Linux xpad/evdev): spouště jsou osy 2 a 5 s klidem v −1, kříž osa 6.
    // Dokud se spoušť poprvé nepohne, hlásí ovladač 0 – to se nesmí číst jako napůl sešlápnutý plyn.
    const trig = (i) => { const a = ax(i); if (a < -0.9) memo['t' + i] = true; return memo['t' + i] ? (a + 1) / 2 : 0; };
    if (Math.abs(ax(6)) > 0.5) steer += Math.sign(ax(6));
    gas = Math.max(trig(5), b(map.nintendo ? 1 : 0)); brake = Math.max(trig(2), b(map.nintendo ? 0 : 1)); rescue = b(6) > 0.5; up = ax(7) < -0.5; down = ax(7) > 0.5; left = ax(6) < -0.5; right = ax(6) > 0.5; pause = b(7) > 0.5;
  }
  c.steer = Math.max(-1, Math.min(1, steer)); c.gas = gas; c.brake = brake;
  c.drift = std ? any(map.drift) > 0.5 : b(5) > 0.5 || b(map.nintendo ? 3 : 2) > 0.5; c.back = std ? any(map.back) > 0.5 : b(map.nintendo ? 2 : 3) > 0.5; c.rescue = rescue;
  c.item = std ? any(map.item) > 0.5 : b(4) > 0.5;
  c.up = up; c.down = down;   // jen kříž: ve volné jízdě přepíná rychlostní třídu
  c.navY = (down || ax(1) > 0.6 ? 1 : 0) - (up || ax(1) < -0.6 ? 1 : 0); c.navX = (right || ax(0) > 0.6 ? 1 : 0) - (left || ax(0) < -0.6 ? 1 : 0);
  c.ok = b(map.nintendo ? 1 : 0) > 0.5; c.cancel = b(map.nintendo ? 0 : 1) > 0.5; c.pause = pause;
  return c;
}
