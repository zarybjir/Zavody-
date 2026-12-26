// ---------- Hrozba: klubíčko, které právě letí na dané auto ----------
// Jen čte stav světa (HUD a zvuk). V závodě střela hledá cíl sama, proto se bere stejný výběr cíle jako v items.js;
// v aréně letí rovně, varuje se tedy jen před střelou mířící přímo na auto.
import { ballTarget } from './items.js';

export const SEE = 55;   // dohled varování (m)
const HIT = 1.7;

// nejbližší hrozba autu k: { d vzdálenost (m), eta čas do zásahu (s), side −1 vlevo … 1 vpravo, back zezadu, safe štít zásah zachytí }, jinak null
export function threat(world, k) {
  const I = world.items; if (!I?.ents?.length || k.resT > 0 || k.out || k.safeT > 0) return null;
  let best = null;
  for (const e of I.ents) {
    if (e.type !== 'ball' || (e.owner === k.id && (e.arm > 0 || !world.arena)) || Math.abs(k.y - e.y) > 3) continue;
    const dx = k.x - e.x, dz = k.z - e.z, d = Math.hypot(dx, dz); if (d > SEE || (best && d >= best.d)) continue;
    const close = ((e.vx - k.vx) * dx + (e.vz - k.vz) * dz) / (d || 1); if (close < 2) continue;   // střela se nepřibližuje
    if (world.arena ? Math.abs(e.vx * dz - e.vz * dx) / (Math.hypot(e.vx, e.vz) || 1) > 3.5 : ballTarget(e, world.karts) !== k) continue;
    const s = Math.sin(k.yaw), c = Math.cos(k.yaw);
    best = { d, eta: Math.max(0, d - HIT) / close, side: d > 0.1 ? (dx * c - dz * s) / d : 0, back: dx * s + dz * c > 0, safe: k.shield > 0 || k.item === 4 };
  }
  return best;
}
