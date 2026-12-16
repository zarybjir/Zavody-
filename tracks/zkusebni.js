// ---------- Zkušební okruh ----------
// Trať pro ladění jízdního modelu. Osmička s mostem (dvě patra nad sebou). Trať je otevřená: hráče na ní
// drží terén (drobky zpomalují), riziko pádu (most a násep přes čokoládové jezero bez zábradlí, svah pod Cukrovou
// horou) a logická omezení (ulička mezi perníkovými domy, tunel, cukrový les). Šířka se mění od 12 do 30 m.
// Okruh má čtyři souběžné cesty (branches). Zkratka je buď riskantní s velkým ziskem, nebo bezpečná s malým:
//   průsmyk   – úzká římsa po úbočí Cukrové hory nad jezírkem; za sedlem rampa, ze které auto
//               plachtí přes propast na hlavní trať                                            (velké riziko, velký zisk)
//   šlehačka  – úzký kluzký pruh podél jezírka uvnitř vlásenky, skok přes mezeru v lávce       (velké riziko, velký zisk)
//   lávka     – široká lávka přes čokoládové jezero se zrychlovacími pásy, o něco kratší         (malé riziko, malý zisk)
//   lesní     – široká cesta cukrovým lesem, o něco kratší než oblouk s rampou                  (malé riziko, malý zisk)
// Pád z riskantní cesty do jezera vrací auto na hlavní trať. Zisky hlídá test v tests/sim.js.
// Body: p = [x, y, z]; vynechaná vlastnost se dědí z předchozího bodu (viz js/sim/track.js).
export default {
  id: 'zkusebni', name: 'Zkušební okruh', laps: 3,
  main: { closed: true, points: [
    { p: [110, 0, 90], w: 22, bank: 0, surf: 'cookie', L: 'curb', R: 'curb' },   // start
    { p: [175, 1, 115], w: 30 },                                        // široké prostranství se slalomem, vlevo odbočuje průsmyk
    { p: [235, 3, 95], w: 20, bank: -0.12, drop: true, L: 'none', R: 'none' },   // římsa pod Cukrovou horou
    { p: [262, 6, 45], w: 16, bank: -0.18 },                            // klopená levá, stoupání
    { p: [245, 8.5, -10], w: 18, bank: -0.06, L: 'curb' },              // horizont
    { p: [200, 6, -25], w: 20, bank: 0, drop: false, L: 'none' },       // šikana cukrovým lesem, návrat průsmyku
    { p: [175, 4, -60], w: 18 },                                        // odbočka šlehačky
    { p: [195, 3, -100], w: 12, L: 'wall', R: 'wall', deco: 'houses' }, // vlásenka uličkou mezi perníkovými domy
    { p: [170, 2, -135] },
    { p: [125, 2, -125] },
    { p: [105, 3, -90], w: 18, L: 'none', R: 'none', deco: '' },        // návrat šlehačky
    { p: [70, 7, -58] },
    { p: [30, 13, -25], w: 15, bridge: true },                           // most přes spodní patro, bez zábradlí
    { p: [0, 16, 0] },
    { p: [-30, 11.5, 25] },
    { p: [-70, 4.5, 58], w: 18, bridge: false },                        // vpravo odbočuje lávka
    { p: [-115, 1.5, 95], w: 26, surf: 'ice', drop: true },             // poleva: násep přes čokoládové jezero
    { p: [-170, 0.5, 120], w: 22 },
    { p: [-235, 0, 105], w: 26 },                                       // široký návrat lávky
    { p: [-270, 0, 50], w: 13, surf: 'cookie', drop: false, L: 'wall', R: 'wall', deco: 'tunnel' },   // tunel
    { p: [-262, 0, -15], w: 18, L: 'none', R: 'none', deco: '' },       // vpravo odbočuje lesní cesta
    { p: [-230, 0, -70], w: 22 },                                       // oblouk s rampou
    { p: [-170, 5, -110], w: 23, bank: 0.14 },
    { p: [-100, 0, -95], w: 20, bank: 0 },                                       // návrat lesní cesty
    // Klopené esíčko před spodním patrem mostu.
    { p: [-70, 1, -56], w: 22, bank: -0.13 },
    { p: [-31, 0, -38], w: 20, bank: 0.13 },
    { p: [0, 0, 0], w: 18, bank: 0 },                                   // pod mostem
    { p: [45, 0, 40], w: 22 },
  ] },
  // ai = [a, b]: pravděpodobnost, že cestu zvolí nejslabší a nejlepší počítačový jezdec
  branches: [
    { id: 'slehacka', ai: [0, 0.7], points: [
      { p: [176, 4, -58], w: 5, surf: 'cream', L: 'none', R: 'none', drop: true },
      { p: [163, 3.65, -69.5] },
      { p: [150, 3.45, -75.4], drop: false, bridge: true },             // lávka přes rameno jezírka, na ní rampa
      { p: [141, 3.33, -78.5], gap: true },                             // mezera 8 m: skok
      { p: [133.4, 3.23, -81], w: 7.5, gap: false },                    // širší dopadová plocha
      { p: [124, 3.15, -84.2], w: 5, bridge: false, drop: true },
      { p: [104, 3, -91] },
    ] },
    { id: 'prusmyk', ai: [0, 0.7], points: [
      { p: [148, 0.5, 109.5], w: 6, surf: 'cookie', L: 'none', R: 'none', drop: true },
      { p: [161, 0.75, 107] },
      { p: [174, 1.6, 95] },
      { p: [181, 3.6, 74] },
      { p: [181, 6.6, 52] },
      { p: [180, 9, 34] },                                              // sedlo, za ním rampa pro plachtění
      { p: [180.5, 9.2, 20], gap: true },                               // hrana propasti: dál vede cesta jen vzduchem
      { p: [182, 8.5, 2] },                                             // (zbytek bodů je ideální stopa letu a dojezdu:
      { p: [183.5, 7.3, -16] },                                         //  rovně přes propast, přistání na hlavní trati
      { p: [184, 5.6, -34] },                                           //  a po vnitřní straně její zatáčky dál)
      { p: [182, 4.6, -46] },
      { p: [178.5, 4, -58] },
    ] },
    { id: 'lavka', ai: [0.4, 0.8], points: [
      { p: [-70, 4.55, 57.5], w: 9, surf: 'cookie', L: 'none', R: 'none', bridge: true },
      { p: [-90, 2.73, 72] },
      { p: [-112, 1.85, 81] },
      { p: [-140, 1.5, 83.5] },
      { p: [-170, 1.2, 82] },
      { p: [-205, 1, 82.5] },
      { p: [-232, 0.5, 85] },
      { p: [-250, 0.15, 82] },
      { p: [-259.5, 0, 74] },
    ] },
    { id: 'lesni', ai: [0.45, 0.8], points: [
      { p: [-249, 0, -38], w: 10, surf: 'cookie', L: 'none', R: 'none' },
      { p: [-232, 0, -52] },
      { p: [-205, 0.3, -62] },
      { p: [-170, 0.5, -72] },
      { p: [-135, 0.3, -80] },
      { p: [-108, 0, -86] },
      { p: [-87.4, 0, -83] },
    ] },
  ],
  terrain: { size: 720, res: 144, seed: 3, amp: 2, scale: 70, lake: -2.6, hills: [
    { x: 60, z: -190, r: 70, h: 16 }, { x: -160, z: 10, r: 55, h: 11 }, { x: -300, z: -200, r: 90, h: 20 }, { x: 300, z: 220, r: 80, h: 14 },
    { x: 216, z: 50, r: 32, h: 42 },      // Cukrová hora: tak strmá, že přes ni cesta nevede
    { x: -190, z: 125, r: 75, h: -11 },   // pánev čokoládového jezera pod polevou
    { x: 318, z: 50, r: 42, h: -11 },     // jezero pod římsou
    { x: 156, z: 48, r: 28, h: -13 },     // jezírko pod průsmykem
    { x: 148, z: -98, r: 16, h: -10 },    // jezírko uvnitř vlásenky, podél šlehačky
    { x: 140, z: -86, r: 13, h: -9 },     // jeho rameno pod lávkou šlehačky
    { x: 184, z: -3, r: 15, h: -14 },     // propast s jezírkem za sedlem průsmyku
    // pahorky v krajině dál od trati (nejméně 48 m), aby okolí nebylo ploché
    { x: -284, z: -327, r: 30, h: 11 }, { x: -175, z: -336, r: 30, h: 14 }, { x: -132, z: -329, r: 30, h: 10 }, { x: -23, z: -338, r: 30, h: 13 },
    { x: 86, z: -324, r: 30, h: 16 }, { x: 129, z: -340, r: 30, h: 12 }, { x: 238, z: -326, r: 30, h: 15 }, { x: -329, z: -283, r: 30, h: 18 },
    { x: -286, z: -276, r: 30, h: 14 }, { x: -177, z: -285, r: 30, h: 17 }, { x: -68, z: -271, r: 30, h: 9 }, { x: -25, z: -287, r: 30, h: 16 },
    { x: 84, z: -273, r: 30, h: 8 }, { x: 193, z: -282, r: 30, h: 11 }, { x: 236, z: -275, r: 30, h: 18 }, { x: -222, z: -218, r: 30, h: 13 },
    { x: -179, z: -234, r: 30, h: 9 }, { x: -70, z: -220, r: 30, h: 12 }, { x: 39, z: -229, r: 30, h: 15 }, { x: 82, z: -222, r: 30, h: 11 },
    { x: 300, z: -217, r: 30, h: 17 }, { x: -224, z: -167, r: 29, h: 16 }, { x: -115, z: -176, r: 28, h: 8 }, { x: -72, z: -169, r: 30, h: 15 },
    { x: 298, z: -166, r: 30, h: 9 }, { x: -269, z: -123, r: 26, h: 12 }, { x: -8, z: -111, r: 30, h: 14 }, { x: 35, z: -127, r: 30, h: 10 },
    { x: 253, z: -122, r: 27, h: 16 }, { x: 296, z: -115, r: 30, h: 12 }, { x: -339, z: -28, r: 30, h: 11 }, { x: -164, z: -7, r: 28, h: 10 },
    { x: -341, z: 23, r: 30, h: 14 }, { x: -320, z: 97, r: 26, h: 17 }, { x: -18, z: 144, r: 30, h: 18 }, { x: 25, z: 128, r: 30, h: 14 },
    { x: 286, z: 140, r: 28, h: 16 }, { x: -20, z: 195, r: 30, h: 10 }, { x: 132, z: 193, r: 30, h: 9 }, { x: 241, z: 184, r: 30, h: 12 },
    { x: -326, z: 250, r: 30, h: 15 }, { x: -283, z: 234, r: 30, h: 11 }, { x: -174, z: 248, r: 30, h: 14 }, { x: -65, z: 239, r: 30, h: 17 },
    { x: -22, z: 246, r: 30, h: 13 }, { x: 196, z: 251, r: 30, h: 8 }, { x: 239, z: 235, r: 30, h: 15 }, { x: -328, z: 301, r: 30, h: 18 },
    { x: -219, z: 292, r: 30, h: 10 }, { x: -176, z: 299, r: 30, h: 17 }, { x: -67, z: 290, r: 30, h: 9 }, { x: 42, z: 304, r: 30, h: 12 },
    { x: 194, z: 302, r: 30, h: 11 }, { x: 303, z: 293, r: 30, h: 14 },
  ] },
  forests: [
    { x: 232, z: -45, r: 26, n: 40, seed: 2 }, { x: 168, z: -20, r: 22, n: 30, seed: 3 },   // cukrový les kolem šikany
    { x: -180, z: -55, r: 35, n: 50, seed: 4 }, { x: 140, z: 140, r: 26, n: 30, seed: 6 },
    { n: 110, seed: 5, gap: 8, keep: 6 },                                                   // roztroušené stromy
  ],
  objects: [
    { t: 'boost', s: 40, d: 4 },                                                          // vpravo: mimo nájezd na průsmyk
    // riskantní stopa na hlavní trati: zrychlovací pásy těsně u hrany srázu (počítačoví jezdci se jim vyhýbají)
    { t: 'boost', s: 186, d: 6.3, w: 3 },                                                 // na vnější hraně římsy
    { t: 'boost', s: 868, d: -9, w: 3 },                                                  // na hraně náspu z polevy
    { t: 'ramp', s: 1140, d: 2, w: 5, len: 7, h: 1.6 },
    { t: 'ramp', rib: 'slehacka', s: 35.2, w: 5, len: 6, h: 1.3 },                         // skok přes mezeru v lávce
    { t: 'ramp', rib: 'prusmyk', s: 101, w: 6, len: 7, h: 1.6, glide: true },             // odraz k plachtění přes propast
    // řady krabic s předměty (js/sim/items.js)
    { t: 'items', s: 235 }, { t: 'items', s: 610 }, { t: 'items', s: 1060 }, { t: 'items', s: 1320 },
    // rybičky: řady na ideální stopě a u hran (riskantní)
    { t: 'fish', s: 20, d: -3 }, { t: 'fish', s: 180, d: 5.5, n: 4 }, { t: 'fish', s: 330, d: 0 }, { t: 'fish', s: 470, d: 3 }, { t: 'fish', s: 700, d: -2 },
    { t: 'fish', s: 860, d: -7.5, n: 4 }, { t: 'fish', s: 1100, d: 2, n: 4 }, { t: 'fish', s: 1280, d: 0 }, { t: 'fish', s: 1420, d: 4 },
    // objekty na trati (js/sim/props.js): pevné, pohyblivé a odstrčitelné
    { t: 'cube', s: 110, d: -3 }, { t: 'cube', s: 140, d: 2.5 }, { t: 'cube', s: 170, d: -1 }, { t: 'cube', s: 200, d: 5.5 },   // slalom do kopce
    { t: 'cube', s: 82, d: 7 }, { t: 'cube', s: 96, d: -9 }, { t: 'cube', s: 125, d: 8.5 }, { t: 'cube', s: 155, d: -7 },      // další kostky na širokém prostranství
    { t: 'gumball', s: 288, d: -2.5 }, { t: 'gumball', s: 296, d: 2 },                    // za horizontem: po nárazu se kutálí z kopce
    { t: 'jelly', s: 545, d: -2 }, { t: 'jelly', s: 568, d: 2.5 },                        // želé před mostem
    { t: 'donut', s: 655, d: -5.5, d1: 5.5, period: 5 },                                  // koblihy se valí přes most
    { t: 'donut', s: 690, d: -5.5, d1: 5.5, period: 5, phase: 0.5 },
    { t: 'gumball', s: 735, d: 3 }, { t: 'gumball', s: 750, d: -3.5 },                    // sjezd z mostu
    { t: 'mallow', s: 900, d: 0, n: 10, form: 'tri' },                                    // kuželky na polevě
    { t: 'mallow', s: 985, d: 0, n: 3, form: 'row', gap: 2.2 },
    { t: 'walker', s: 1245, d: -9, d1: 9, period: 11, n: 3, form: 'line', gap: 3 },       // perníčci přecházejí trať
    { t: 'donut', s: 1395, d: -7, d1: 7, period: 5 },                                     // rovinka pod mostem
    { t: 'boost', s: 1507, d: -5, w: 4 },   // vnitřní stopa na výjezdu do cíle
    // Na mostě lze vlevo skočit přes první koblihu, pravá strana zůstává volná.
    { t: 'boost', s: 617, d: -4, w: 4 },
    { t: 'ramp', s: 637, d: -4, w: 4.5, len: 7, h: 2.1 },
  ],
};
