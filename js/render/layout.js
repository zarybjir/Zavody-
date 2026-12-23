// ---------- Rozdělení obrazovky ----------
// Čistá funkce bez Three.js a DOM (jde testovat v Node). Vrací výřezy pro n hráčů jako podíly okna
// { x, y, w, h } s počátkem vlevo nahoře. Dva hráči: mode 'side' vedle sebe, 'stack' nad sebou; tři a čtyři: čtvrtiny
// (při třech hráčích zůstává pravá dolní čtvrtina volná pro minimapu).
export function splitRects(n, mode = 'side') {
  if (n <= 1) return [{ x: 0, y: 0, w: 1, h: 1 }];
  if (n === 2) return mode === 'stack' ? [{ x: 0, y: 0, w: 1, h: 0.5 }, { x: 0, y: 0.5, w: 1, h: 0.5 }] : [{ x: 0, y: 0, w: 0.5, h: 1 }, { x: 0.5, y: 0, w: 0.5, h: 1 }];
  return [0, 1, 2, 3].slice(0, Math.min(4, n)).map((i) => ({ x: (i % 2) * 0.5, y: (i >> 1) * 0.5, w: 0.5, h: 0.5 }));
}

// Svislý zorný úhel (stupně) pro výřez s poměrem stran aspect: úzký výřez dostane větší úhel, aby bylo vidět do stran,
// velmi široký menší, aby obraz nebyl na krajích roztažený. Mezi poměry 1,3 a 2,4 se základní úhel nemění.
export function fitFov(fov, aspect, limit = 95) {
  const t = Math.tan(fov * Math.PI / 360), k = aspect < 1.3 ? 1.3 / aspect : aspect > 2.4 ? 2.4 / aspect : 1;
  return Math.min(limit, Math.atan(t * k) * 360 / Math.PI);
}
