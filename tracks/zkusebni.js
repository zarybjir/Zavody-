// ---------- Zkušební okruh ----------
// Trať pro ladění jízdního modelu, bez grafiky. Osmička s mostem (dvě patra nad sebou). Trať je otevřená: hráče na ní
// drží terén (drobky zpomalují), riziko pádu (most a násep přes čokoládové jezero bez zábradlí, svah pod Cukrovou
// horou) a logická omezení (ulička mezi perníkovými domy, tunel, cukrový les). Šířka se mění od 9 do 20 m.
// Dál: kopec s horizontem, klopená zatáčka, šikana, vlásenka se zkratkou přes šlehačku, úsek na polevě, rampa,
// zrychlovací pás a objekty na trati (kostky cukru, želé, koblihy, žvýkačkové koule, marshmallow, perníčci).
// Body: p = [x, y, z]; vynechaná vlastnost se dědí z předchozího bodu (viz js/sim/track.js).
export default {
  id: 'zkusebni', name: 'Zkušební okruh', laps: 3,
  main: { closed: true, points: [
    { p: [110, 0, 90], w: 16, surf: 'cookie', L: 'curb', R: 'curb' },   // start
    { p: [175, 1, 115], w: 20 },                                        // široké prostranství se slalomem
    { p: [235, 3, 95], w: 14, bank: -0.12, drop: true, L: 'none', R: 'none' },   // římsa pod Cukrovou horou
    { p: [262, 6, 45], w: 11, bank: -0.18 },                            // klopená levá, stoupání
    { p: [245, 8.5, -10], w: 12, bank: -0.06, L: 'curb' },              // horizont
    { p: [200, 6, -25], w: 13, bank: 0, drop: false, L: 'none' },       // šikana cukrovým lesem
    { p: [175, 4, -60], w: 12 },                                        // odbočka zkratky
    { p: [195, 3, -100], w: 9, L: 'wall', R: 'wall', deco: 'houses' },  // vlásenka uličkou mezi perníkovými domy
    { p: [170, 2, -135] },
    { p: [125, 2, -125] },
    { p: [105, 3, -90], w: 12, L: 'none', R: 'none', deco: '' },        // návrat zkratky
    { p: [70, 4.5, -58] },
    { p: [30, 8, -25], w: 11, bridge: true },                           // most přes spodní patro, bez zábradlí
    { p: [0, 9, 0] },
    { p: [-30, 8, 25] },
    { p: [-70, 4.5, 58], w: 13, bridge: false },
    { p: [-115, 1.5, 95], w: 18, surf: 'ice', drop: true },             // poleva: násep přes čokoládové jezero
    { p: [-170, 0.5, 120], w: 14 },
    { p: [-235, 0, 105], w: 10 },
    { p: [-270, 0, 50], w: 10, surf: 'cookie', drop: false, L: 'wall', R: 'wall', deco: 'tunnel' },   // tunel
    { p: [-262, 0, -15], w: 13, L: 'none', R: 'none', deco: '' },
    { p: [-230, 0, -70] },                                              // rovinka s rampou
    { p: [-170, 0, -110], w: 16 },
    { p: [-100, 0, -95], w: 13 },
    { p: [-45, 0, -45], w: 12 },
    { p: [0, 0, 0] },                                                   // pod mostem
    { p: [45, 0, 40], w: 14 },
  ] },
  branches: [
    { id: 'slehacka', points: [
      { p: [176, 4, -58], w: 5.5, surf: 'cream', L: 'none', R: 'none' },
      { p: [160, 3.6, -72] },
      { p: [130, 3.2, -84] },
      { p: [104, 3, -91] },
    ] },
  ],
  terrain: { size: 720, res: 144, seed: 3, amp: 2, scale: 70, lake: -2.6, hills: [
    { x: 60, z: -190, r: 70, h: 16 }, { x: -160, z: 10, r: 55, h: 11 }, { x: -300, z: -200, r: 90, h: 20 }, { x: 300, z: 220, r: 80, h: 14 },
    { x: 216, z: 50, r: 32, h: 42 },      // Cukrová hora: tak strmá, že přes ni cesta nevede
    { x: -190, z: 125, r: 75, h: -11 },   // pánev čokoládového jezera pod polevou
    { x: 318, z: 50, r: 42, h: -11 },     // jezero pod římsou
  ] },
  forests: [
    { x: 232, z: -45, r: 26, n: 40, seed: 2 }, { x: 168, z: -20, r: 22, n: 30, seed: 3 },   // cukrový les kolem šikany
    { x: -180, z: -55, r: 35, n: 50, seed: 4 }, { x: 140, z: 140, r: 26, n: 30, seed: 6 },
    { n: 110, seed: 5, gap: 8, keep: 6 },                                                   // roztroušené stromy
  ],
  objects: [
    { t: 'boost', s: 40, d: -3 },
    { t: 'ramp', s: 1140, d: 2, w: 5, len: 7, h: 1.6 },
    // objekty na trati (js/sim/props.js): pevné, pohyblivé a odstrčitelné
    { t: 'cube', s: 110, d: -3 }, { t: 'cube', s: 140, d: 2.5 }, { t: 'cube', s: 170, d: -1 }, { t: 'cube', s: 200, d: 3.5 },   // slalom do kopce
    { t: 'gumball', s: 288, d: -2.5 }, { t: 'gumball', s: 296, d: 2 },                    // za horizontem: po nárazu se kutálí z kopce
    { t: 'jelly', s: 545, d: -2 }, { t: 'jelly', s: 568, d: 2.5 },                        // želé před mostem
    { t: 'donut', s: 655, d: -4, d1: 4, period: 5 },                                      // koblihy se valí přes most
    { t: 'donut', s: 690, d: -4, d1: 4, period: 5, phase: 0.5 },
    { t: 'gumball', s: 735, d: 3 }, { t: 'gumball', s: 750, d: -3.5 },                    // sjezd z mostu
    { t: 'mallow', s: 900, d: 0, n: 10, form: 'tri' },                                    // kuželky na polevě
    { t: 'mallow', s: 985, d: 0, n: 3, form: 'row', gap: 2.2 },
    { t: 'walker', s: 1245, d: -5, d1: 5, period: 9, n: 3, form: 'line', gap: 3 },        // perníčci přecházejí trať
    { t: 'donut', s: 1395, d: -4.5, d1: 4.5, period: 4 },                                 // rovinka pod mostem
    { t: 'cube', s: 1440, d: -3.5 }, { t: 'cube', s: 1465, d: 0 }, { t: 'cube', s: 1490, d: 3.5 },
  ],
};
