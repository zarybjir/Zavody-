// ---------- Zkušební okruh ----------
// Trať pro ladění jízdního modelu, bez grafiky. Osmička s mostem (dvě patra nad sebou), kopec s horizontem,
// klopená zatáčka, šikana, vlásenka se zkratkou přes šlehačku, úsek na polevě, rampa, zrychlovací pás a objekty
// na trati (kostky cukru, želé, koblihy, žvýkačkové koule, marshmallow, perníčci).
// Body: p = [x, y, z]; vynechaná vlastnost se dědí z předchozího bodu (viz js/sim/track.js).
export default {
  id: 'zkusebni', name: 'Zkušební okruh', laps: 3,
  main: { closed: true, points: [
    { p: [110, 0, 90], w: 13, surf: 'cookie', L: 'wall', R: 'wall' },   // start
    { p: [175, 1, 115] },
    { p: [235, 3, 95], bank: -0.12 },
    { p: [262, 6, 45], bank: -0.18 },                                   // klopená levá, stoupání
    { p: [245, 8.5, -10], bank: -0.06, L: 'curb' },                     // horizont
    { p: [200, 6, -25], bank: 0 },                                      // šikana
    { p: [175, 4, -60], R: 'curb' },                                    // odbočka zkratky
    { p: [195, 3, -100], L: 'wall', R: 'wall' },                        // vlásenka
    { p: [170, 2, -135] },
    { p: [125, 2, -125] },
    { p: [105, 3, -90], R: 'curb' },                                    // návrat zkratky
    { p: [70, 4.5, -58], R: 'wall' },
    { p: [30, 8, -25], bridge: true },                                  // most přes spodní patro
    { p: [0, 9, 0] },
    { p: [-30, 8, 25] },
    { p: [-70, 4.5, 58], bridge: false },
    { p: [-115, 1.5, 95], surf: 'ice', L: 'curb', R: 'curb', w: 15 },   // poleva
    { p: [-170, 0.5, 120] },
    { p: [-235, 0, 105] },
    { p: [-270, 0, 50], surf: 'cookie', w: 13 },
    { p: [-262, 0, -15], L: 'wall', R: 'wall' },
    { p: [-230, 0, -70] },                                              // rovinka s rampou
    { p: [-170, 0, -110] },
    { p: [-100, 0, -95] },
    { p: [-45, 0, -45] },
    { p: [0, 0, 0] },                                                   // pod mostem
    { p: [45, 0, 40] },
  ] },
  branches: [
    { id: 'slehacka', points: [
      { p: [176, 4, -58], w: 5.5, surf: 'cream', L: 'none', R: 'none' },
      { p: [160, 3.6, -72] },
      { p: [130, 3.2, -84] },
      { p: [104, 3, -91] },
    ] },
  ],
  terrain: { size: 720, res: 144, seed: 3, amp: 2, scale: 70, hills: [
    { x: 60, z: -190, r: 70, h: 16 }, { x: -160, z: 10, r: 55, h: 11 }, { x: 185, z: 35, r: 40, h: 7 }, { x: -300, z: -200, r: 90, h: 20 }, { x: 300, z: 220, r: 80, h: 14 },
  ] },
  objects: [
    { t: 'boost', s: 40, d: -3 },
    { t: 'ramp', s: 1140, d: 2, w: 5, len: 7, h: 1.6 },
    // objekty na trati (js/sim/props.js): pevné, pohyblivé a odstrčitelné
    { t: 'cube', s: 110, d: -3 }, { t: 'cube', s: 140, d: 2.5 }, { t: 'cube', s: 170, d: -1 }, { t: 'cube', s: 200, d: 3.5 },   // slalom do kopce
    { t: 'gumball', s: 288, d: -2.5 }, { t: 'gumball', s: 296, d: 2 },                    // za horizontem: po nárazu se kutálí z kopce
    { t: 'jelly', s: 545, d: -2 }, { t: 'jelly', s: 568, d: 2.5 },                        // želé před mostem
    { t: 'donut', s: 655, d: -4.8, d1: 4.8, period: 5 },                                  // koblihy se valí přes most
    { t: 'donut', s: 690, d: -4.8, d1: 4.8, period: 5, phase: 0.5 },
    { t: 'gumball', s: 735, d: 3 }, { t: 'gumball', s: 750, d: -3.5 },                    // sjezd z mostu
    { t: 'mallow', s: 900, d: 0, n: 10, form: 'tri' },                                    // kuželky na polevě
    { t: 'mallow', s: 985, d: 1, n: 5, form: 'row', gap: 2.2 },
    { t: 'walker', s: 1245, d: -5, d1: 5, period: 9, n: 3, form: 'line', gap: 3 },        // perníčci přecházejí trať
    { t: 'donut', s: 1395, d: -4.8, d1: 4.8, period: 4 },                                 // rovinka pod mostem
    { t: 'cube', s: 1440, d: -3.5 }, { t: 'cube', s: 1465, d: 0 }, { t: 'cube', s: 1490, d: 3.5 },
  ],
};
