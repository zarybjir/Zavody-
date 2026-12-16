// ---------- Téma trati: barvy krajiny, hladiny, mlhy a dekorací (jen vzhled) ----------
// Trať volí téma klíčem `theme` v definici (tracks/*.js); bez něj platí výchozí cukrová krajina.
// ground = barva terénu, patches = tři barvy velkých skvrn, rock = strmé svahy a vrcholy,
// shore = břeh u hladiny, lake = barva hladiny, glow = svit hladiny, lakeTex = použít texturu čokolády,
// fog = barva mlhy, sun a sky = barva slunce a rozptýleného světla, tint = paleta dekorací, hills = kopce na obzoru,
// puffs = barvy chomáčů vaty na hladině (moře mraků),
// houseModels = modely domů, houses = barvy těla domu (jen u modelů s dílem k zabarvení).
const BASE = {
  ground: null, patches: [0xf9b4d0, 0xffe9a8, 0x5fcf8a], rock: 0xfdfbff, shore: 0xd9a860, lake: 0x6b3f22, glow: 0x000000, lakeTex: true,
  fog: null, sun: 0xfff0d2, sky: 0xffffff,
  tint: [0xff6fa8, 0xffc233, 0x7be08a, 0x6fd3ff, 0xb48cff, 0xff8a3c, 0xe84a4a, 0xff9ecb, 0x8fe3d0],
  hills: [0xf5cd85, 0xf2bd6e, 0xf8d79a, 0xf9bdd2], houses: [0xffffff], houseModels: ['dum1', 'dum2', 'dum3'], puffs: null,
};
export const THEMES = {
  // sopka s horkou čokoládou: tmavá čokoládová země, svítící hladina, teplé světlo
  sopka: { ground: 0x8a5230, patches: [0x6b3a20, 0xa9683a, 0xd9542e], rock: 0x4d2a18, shore: 0xff9a3c, lake: 0xc8621e, glow: 0x8a2a00, lakeTex: true,
    fog: 0xffc79a, sun: 0xffd2a0, sky: 0xffe2c8, tint: [0xe84a4a, 0xff8a3c, 0xffc233, 0x7a4a2a, 0xfff0d2, 0xd9542e], hills: [0x6b3f22, 0x8a5230, 0x5a301a, 0xa9683a] },
  // oblaka z cukrové vaty: růžová a modrá vata, hladina je bílé moře mraků
  vata: { ground: 0xffc4e0, patches: [0xbfe6ff, 0xffffff, 0xe0c8ff], rock: 0xffb8dc, shore: 0xffffff, lake: 0xffffff, glow: 0x9a8a96, lakeTex: false,
    fog: 0xffe4f2, sun: 0xfff4e6, sky: 0xfff0fa, tint: [0xff9ecb, 0x9fd8ff, 0xcdb8ff, 0xfff0b8, 0xffffff, 0xb8f0e0], hills: [0xffc4e0, 0xbfe6ff, 0xe0c8ff, 0xffffff], puffs: [0xffffff, 0xffd6ea, 0xd6ecff, 0xffffff] },
  // město z měkkých bonbonů: mátová dlažba, syté bonbonové barvy, pastelové domy
  mesto: { ground: 0xbdebd3, patches: [0xffd1e3, 0xfff1b0, 0xcfd8ff], tint: [0xff5fa2, 0xffd23c, 0x5fdc7a, 0x4fc3ff, 0xa97bff, 0xff7a3c, 0xff4a5a], houses: [0xffffff, 0xffb8d6, 0xb0dcff, 0xc8f5c0, 0xffe9a0, 0xd8c0ff], houseModels: ['mdum1', 'mdum2', 'mdum3'] },
};
// Vlastní barevný podpis pro původní tratě, které neměly samostatné téma.
const TRACK_PALETTES = {
  'cokoladova-spirala': { ground:0xbd7655, patches:[0x954953,0xd78f66,0xe9ba83],
    rock:0x983f51, lake:0x632837, shore:0xf2bc68, sky:0xffedfc, sun:0xffe6c6,
    hills:[0x8e628a,0xd5807a,0xa84b66], tint:[0xff486b,0xffcf54,0x3cdac0,0xff9365,0xd078df] },
  zkusebni: { ground:0x50bf88, patches:[0x47a899,0x88d976,0xc0e56a], rock:0xffe6d9,
    hills:[0x52acbe,0x7094cd,0x998ad3,0xe68eb1], sky:0xd9eeff, sun:0xffedcd },
  'malinovy-motyl': { ground:0xffe8cc,patches:[0xffd2c7,0xffb8c9,0xffefe2],rock:0xc89474,shore:0xffb292,lake:0xd02366,glow:0x200008,fog:0xffeaec,sun:0xfff7db,sky:0xfff3f6,tint:[0xff4d8f,0xffa3c0,0xffde78,0xf7db75,0xa5d3d5,0x81d9b3],hills:[0xffb289,0xf0aad9,0xc1dce2] },
  'karamelove-terasy': { ground:0xbfe0a4,patches:[0xffe2a6,0x93d3a3,0xf7c98a],rock:0xc98a4e,shore:0xffd08a,lake:0xc9762c,glow:0x120600,fog:0xffe9cf,sun:0xffe6bd,sky:0xfff3e2,tint:[0xff9d3c,0xffd76a,0x6fd6b4,0xff7f8e,0xf7a8d0,0xfff0ce,0x8fc7ff],hills:[0xe2a865,0xa9cf95,0xf5cd96], houses:[0xffffff,0xffe0a8,0xffc9a0,0xcfeedd] },
  'piskotova-louka': { ground:0x8dd568, patches:[0xc2e66c,0xa0e392,0x42b789], hills:[0x76ceb1,0x86b9cf,0xdb99ad], fog:0xfff3e5, sky:0xfffaff, sun:0xfff1de },
  'cokoladovy-kanon': { ground:0xc4a079, patches:[0x98704e,0xd7b68b,0xedcda0], rock:0x936542, hills:[0x996c49,0xb08258,0xd6ac7d], fog:0xf1d6b7, sun:0xffdeb4 },
  'pernikove-mestecko': { ground:0xd9b58e, patches:[0xf3dbba,0xcfa77a,0xeac4a9], hills:[0xc58a5a,0xe0ad83,0xf2d3a9], fog:0xfce6d5 },
  'cukrova-hora': { ground:0xd9e8f4, patches:[0xc0d9eb,0xe4d9f2,0xf7f5ff], hills:[0xb6d1ed,0xd1c4ef,0xe7f4ff], rock:0xf3f8ff, fog:0xdde9fc, sun:0xfff5e8 },
};
export function themeOf(track) { return { ...BASE, ...(TRACK_PALETTES[track?.id] || {}), ...(THEMES[track?.def?.theme] || {}) }; }
