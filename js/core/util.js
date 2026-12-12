// ---------- Pomocné funkce ----------
// Bez závislostí; používá je simulace (Node i prohlížeč) i vykreslování.
export const TAU = Math.PI * 2;
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
// plynulé přiblížení k cíli nezávislé na délce kroku (k = rychlost přiblížení za sekundu)
export const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
// nejkratší rozdíl úhlů b − a v rozsahu (−π, π]
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; else if (d <= -Math.PI) d += TAU; return d; };

// opakovatelná náhoda: stejný seed = stejná řada čísel (simulace nesmí volat Math.random)
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
