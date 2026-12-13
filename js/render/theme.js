// ---------- Téma trati: barvy krajiny, hladiny, mlhy a dekorací (jen vzhled) ----------
// Trať volí téma klíčem `theme` v definici (tracks/*.js); bez něj platí výchozí cukrová krajina.
// ground = barva terénu (jen u travnatého povrchu), patches = tři barvy velkých skvrn, rock = strmé svahy a vrcholy,
// shore = břeh u hladiny, lake = barva hladiny, glow = svit hladiny, lakeTex = použít texturu čokolády,
// fog = barva mlhy, sun a sky = barva slunce a rozptýleného světla, tint = paleta dekorací, hills = kopce na obzoru,
// houses = odstíny domů (násobí barvy modelu).
const BASE = {
  ground: null, patches: [0xf9b4d0, 0xffe9a8, 0x5fcf8a], rock: 0xfdfbff, shore: 0xd9a860, lake: 0x6b3f22, glow: 0x000000, lakeTex: true,
  fog: null, sun: 0xfff0d2, sky: 0xffffff,
  tint: [0xff6fa8, 0xffc233, 0x7be08a, 0x6fd3ff, 0xb48cff, 0xff8a3c, 0xe84a4a, 0xff9ecb, 0x8fe3d0],
  hills: [0xf5cd85, 0xf2bd6e, 0xf8d79a, 0xf9bdd2], houses: [0xffffff],
};
export const THEMES = {
  // sopka s horkou čokoládou: tmavá čokoládová země, svítící hladina, teplé světlo
  sopka: { ground: 0x8a5230, patches: [0x6b3a20, 0xa9683a, 0xd9542e], rock: 0x4d2a18, shore: 0xff9a3c, lake: 0xc8621e, glow: 0x8a2a00, lakeTex: true,
    fog: 0xffc79a, sun: 0xffd2a0, sky: 0xffe2c8, tint: [0xe84a4a, 0xff8a3c, 0xffc233, 0x7a4a2a, 0xfff0d2, 0xd9542e], hills: [0x6b3f22, 0x8a5230, 0x5a301a, 0xa9683a] },
  // oblaka z cukrové vaty: růžová a modrá vata, hladina je bílé moře mraků
  vata: { ground: 0xffc4e0, patches: [0xbfe6ff, 0xffffff, 0xe0c8ff], rock: 0xffffff, shore: 0xffffff, lake: 0xffffff, glow: 0x9a8a96, lakeTex: false,
    fog: 0xffe4f2, sun: 0xfff4e6, sky: 0xfff0fa, tint: [0xff9ecb, 0x9fd8ff, 0xcdb8ff, 0xfff0b8, 0xffffff, 0xb8f0e0], hills: [0xffc4e0, 0xbfe6ff, 0xe0c8ff, 0xffffff] },
  // město z měkkých bonbonů: mátová dlažba, syté bonbonové barvy, pastelové domy
  mesto: { ground: 0xbdebd3, patches: [0xffd1e3, 0xfff1b0, 0xcfd8ff], tint: [0xff5fa2, 0xffd23c, 0x5fdc7a, 0x4fc3ff, 0xa97bff, 0xff7a3c, 0xff4a5a], houses: [0xffffff, 0xffc4dc, 0xbfe6ff, 0xd9ffd0, 0xfff0b8, 0xe0c8ff] },
};
export function themeOf(track) { return { ...BASE, ...(THEMES[track && track.def && track.def.theme] || {}) }; }
