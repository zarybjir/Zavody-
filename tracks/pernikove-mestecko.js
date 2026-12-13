// ---------- Perníkové městečko ----------
// Třetí trať poháru: mřížka ulic mezi řadami perníkových domů s náměstím uprostřed. Jede se proti směru hodinových
// ručiček, start je na Dolní třídě. Dlouhá ulice stoupá na pahorek východní čtvrti, odtud vede sjezd k podloubí
// a na široké náměstí s kašnou; z náměstí stoupá ulice k hornímu městu (nejvyšší místo, 12 m nad startem) a úzkou
// Kostelní ulicí se zalomením klesá zpět. Rohy jsou pravoúhlé (poloměr osy 24–28 m, ulice 15–20 m): ve střední
// třídě je jde projet smykem bez brzdění. Těsná místa: podloubí 13 m, Kostelní ulice 14 m, zalomení 15 m.
// Stěny ulic jsou řady domů (deco houses, pevný blok 6 m za okrajem); zástavba začíná vždy na rovince, kde se
// silnice nejdřív rozšíří, aby auto nenarazilo do štítu prvního domu.
// Souběžné cesty (branches):
//   dvorek – úzká ulička šikmo přes dvůr uvnitř jihovýchodního rohu, uprostřed skok přes 8 m širokou mezeru
//            v lávce nad kanálem; o 70 m kratší než hlavní trať                                (velké riziko, velký zisk)
//   kašna  – přímý průjezd náměstím po vnitřní straně kašny; hlavní trať ji objíždí širokým
//            obloukem se slalomem mezi kostkami                                                (malé riziko, malý zisk)
//   park   – z Kostelní ulice rovně do městského parku a obloukem do Západní ulice, se dvěma
//            zrychlovacími pásy; vynechává zalomení ulice                                      (malé riziko, malý zisk)
// Pád z lávky do kanálu vrací auto na hlavní trať a stojí víc, než zkratka dává. Každá odbočka začíná na konci dlouhé rovinky:
// počítačový jezdec, který se pro ni rozhodl, míří přímo na její začátek a zatáčky hlavní trati před ní nevidí.
// Ze stejného důvodu nejsou objekty na hlavní trati 100 m před odbočkou ani těsně za jejím návratem.
// Čísla bodů spočítal pomocný skript (lomená čára se zaoblenými rohy, výšky podle kopců); ručně se ladí šířky,
// okraje a objekty.
// Body: p = [x, y, z]; vynechaná vlastnost se dědí z předchozího bodu (viz js/sim/track.js).
export default {
  id: 'pernikove-mestecko', clear: [[686, 746, 36]], name: 'Perníkové městečko', laps: 3,
  main: { closed: true, points: [
    { p: [-100, 1.1, 130], w: 22, surf: 'cookie', L: 'curb', R: 'curb', bank: 0, deco: '' },   // start: Dolní třída, míří na východ; po 200 m vlevo odbočuje ulička do dvorku
    { p: [-83.9, 1.2, 130] },
    { p: [-67.8, 1.2, 130] },
    { p: [-51.7, 1.1, 130] },
    { p: [-35.6, 1.1, 130] },
    { p: [-19.4, 1, 130] },
    { p: [-3.3, 1, 130] },
    { p: [12.8, 0.9, 130] },
    { p: [28.9, 0.8, 130] },
    { p: [45, 0.7, 130] },
    { p: [61.1, 0.6, 130] },
    { p: [77.2, 0.5, 130] },
    { p: [93.3, 0.5, 130] },
    { p: [109.4, 0.4, 130] },
    { p: [125.6, 0.3, 130] },
    { p: [141.7, 0.3, 130] },
    { p: [157.8, 0.2, 130] },
    { p: [173.9, 0.2, 130] },
    { p: [190, 0.1, 130], w: 26, L: 'wall', R: 'wall', deco: 'houses' },                  // začátek zástavby: silnice se před prvními domy rozšiřuje
    { p: [203, 0.1, 130] },
    { p: [216, 0.1, 130], w: 20 },                                                        // roh: vlevo na Dlouhou ulici, mírně do kopce
    { p: [229, 0.1, 126.5] },
    { p: [238.5, 0.1, 117] },
    { p: [242, 0.1, 104] },
    { p: [242, 0.1, 87.6] },
    { p: [242, 0.1, 71.2] },
    { p: [242, 0.2, 54.8] },
    { p: [242, 0.3, 38.4] },
    { p: [242, 0.6, 22] },
    { p: [242, 1, 5.6] },
    { p: [242, 1.6, -10.8] },
    { p: [242, 2.6, -27.2] },
    { p: [242, 3.7, -43.6] },
    { p: [242, 4.8, -60], w: 18 },                                                        // roh: vlevo, vrchol pahorku
    { p: [238.8, 5.8, -72] },
    { p: [230, 6.8, -80.8] },
    { p: [218, 7.5, -84] },
    { p: [208, 7.7, -84] },                                                               // roh: vlevo, sjezd Východní čtvrtí
    { p: [196, 7.5, -80.8] },
    { p: [187.2, 6.8, -72] },
    { p: [184, 5.9, -60] },
    { p: [184, 4.3, -40], w: 16 },
    { p: [184, 3.3, -27] },
    { p: [184, 2.5, -14] },                                                               // roh: vpravo k náměstí
    { p: [180.8, 1.8, -2] },
    { p: [172, 1.5, 6.8] },
    { p: [160, 1.4, 10], deco: '' },                                                      // odtud vede trať 52 m vnitřkem perníkového zámku (js/render/zamek.js)
    { p: [149, 1.5, 10] },
    { p: [138, 1.6, 10], w: 13 },
    { p: [124, 1.8, 10] },
    { p: [110, 2, 10], deco: 'houses' },
    { p: [94, 2.4, 10], w: 28 },                                                          // náměstí: široká dlažba, vpravo odbočuje průjezd druhou stranou kašny
    { p: [77.2, 2.8, 10] },
    { p: [60.4, 3.2, 10] },
    { p: [43.6, 3.7, 10] },
    { p: [26.8, 4.1, 10] },
    { p: [10, 4.6, 10], R: 'none' },
    { p: [-5, 5, 10], w: 20 },                                                            // široký pravý oblouk okolo kašny, slalom mezi kostkami
    { p: [-20.3, 5.4, 7] },
    { p: [-33.3, 6.2, -1.7] },
    { p: [-42, 7.1, -14.7] },
    { p: [-45, 8, -30] },
    { p: [-45, 8.9, -45] },
    { p: [-45, 9.7, -60], w: 22, R: 'wall' },                                             // ulice stoupá k hornímu městu, zprava se vrací průjezd
    { p: [-45, 10.5, -74], w: 18 },
    { p: [-45, 11.1, -88] },                                                              // roh: vlevo na Horní ulici (nejvyšší místo)
    { p: [-48.2, 11.7, -100] },
    { p: [-57, 12.1, -108.8] },
    { p: [-69, 12.4, -112] },
    { p: [-80, 12.4, -112] },                                                             // roh: vlevo, sjezd Kostelní ulicí
    { p: [-92, 12.3, -108.8] },
    { p: [-100.8, 11.9, -100] },
    { p: [-104, 11.3, -88] },
    { p: [-104, 10.7, -74] },
    { p: [-104, 9.9, -60], w: 16 },
    { p: [-104, 9, -44] },
    { p: [-104, 8.1, -28], w: 14 },                                                       // těsný průjezd; rovně pokračuje cesta parkem
    { p: [-104, 6.9, -8], w: 15 },
    { p: [-104, 6.3, 2] },                                                                // zalomení ulice: vpravo a hned vlevo
    { p: [-107.8, 5.4, 16] },
    { p: [-118, 4.8, 26.2] },
    { p: [-132, 4.4, 30] },
    { p: [-148, 4.1, 30] },
    { p: [-162, 3.7, 33.8] },
    { p: [-172.2, 3.1, 44] },
    { p: [-176, 2.6, 58] },
    { p: [-176, 2, 76], w: 16 },                                                          // Západní ulice, zleva se vrací cesta parkem
    { p: [-176, 1.7, 90] },
    { p: [-176, 1.3, 104], w: 18 },                                                       // roh: vlevo na Dolní třídu
    { p: [-172.5, 1.1, 117] },
    { p: [-163, 1, 126.5] },
    { p: [-150, 1, 130] },
    { p: [-134, 1.1, 130], w: 22, L: 'curb', R: 'curb', deco: '' },                       // konec zástavby
    { p: [-117, 1.1, 130] },
  ] },
  // ai = [a, b]: pravděpodobnost, že cestu zvolí nejslabší a nejlepší počítačový jezdec
  branches: [
    { id: 'dvorek', ai: [0, 0.7], points: [
      { p: [98, 0.5, 126], w: 6, surf: 'cookie', L: 'none', R: 'none' },                    // z Dolní třídy šikmo vlevo do dvora
      { p: [102.7, 0.5, 126] },
      { p: [115.4, 0.4, 124.6] },
      { p: [127.5, 0.4, 120.6] },
      { p: [138.6, 0.3, 114.1] },
      { p: [147.9, 0.4, 105.4] },
      { p: [155.8, 0.4, 96.3] },
      { p: [163.7, 0.4, 87.3] },
      { p: [171.6, 0.4, 78.2], bridge: true },                                              // lávka přes kanál, na ní rampa
      { p: [181.5, 0.4, 66.9], gap: true },                                                 // mezera 8 m: skok
      { p: [186.8, 0.4, 60.8], w: 8, gap: false },                                          // širší dopadová plocha
      { p: [196.6, 0.5, 49.5], w: 7, bridge: false },
      { p: [203.3, 0.5, 41.8] },
      { p: [210, 0.6, 34.1], w: 6, L: 'wall', R: 'wall', deco: 'houses' },                  // úzká ulička mezi domy
      { p: [216.6, 0.7, 26.5] },
      { p: [223.2, 0.8, 18.9] },
      { p: [231.3, 1, 7.1] },
      { p: [236.3, 1.5, -6.3] },
      { p: [238, 2.3, -23] },                                                               // návrat na Dlouhou ulici
    ] },
    { id: 'kasna', ai: [0.4, 0.8], points: [
      { p: [40, 3.8, 6.5], w: 10, surf: 'cookie', L: 'curb', R: 'curb' },                   // přímo přes náměstí, kašna zůstává vlevo
      { p: [29.7, 4.1, 6.5] },
      { p: [16.8, 4.6, 4.8] },
      { p: [4.7, 5.2, -0.2] },
      { p: [-5.6, 5.9, -8.1] },
      { p: [-16.2, 6.7, -18.8] },
      { p: [-26.9, 7.6, -29.4] },
      { p: [-34.8, 8.4, -39.7] },
      { p: [-39.8, 9.2, -51.8] },
      { p: [-41.5, 10, -64.7] },
      { p: [-41.5, 10.6, -75] },
    ] },
    { id: 'park', ai: [0.45, 0.8], points: [
      { p: [-100, 6, 8], w: 12, surf: 'cookie', L: 'curb', R: 'curb' },                     // z Kostelní ulice rovně do parku
      { p: [-100, 5.6, 15.3] },
      { p: [-102.7, 4.7, 29.7] },
      { p: [-110.4, 4, 42.2] },
      { p: [-122.1, 3.5, 51.1] },
      { p: [-136, 3.1, 58] },
      { p: [-149.9, 2.7, 64.9] },                                                           // široký oblouk mezi stromy
      { p: [-161.6, 2.2, 73.8] },
      { p: [-169.3, 1.8, 86.3] },
      { p: [-172, 1.3, 103] },                                                              // návrat do Západní ulice
    ] },
  ],
  terrain: { size: 720, res: 144, seed: 21, amp: 1.2, scale: 70, lake: -2.6, hills: [
    { x: -80, z: -150, r: 180, h: 13 },       // návrší, na kterém stojí horní město: ulice k němu stoupají od jihu
    { x: 210, z: -95, r: 70, h: 7 },          // pahorek pod východní čtvrtí
    { x: 156.9, z: 40.4, r: 9, h: -9 },       // kanál napříč dvorem (sedm jam v řadě), přes něj vede lávka dvorku
    { x: 165.9, z: 48.2, r: 9, h: -9 }, { x: 175, z: 56.1, r: 9, h: -9 }, { x: 184, z: 64, r: 9, h: -9 }, { x: 193, z: 71.9, r: 9, h: -9 },
    { x: 202.1, z: 79.8, r: 9, h: -9 }, { x: 211.1, z: 87.6, r: 9, h: -9 },
    // pahorky v krajině dál od města, aby okolí nebylo ploché
    { x: -300, z: 250, r: 60, h: 14 }, { x: -40, z: 290, r: 65, h: 12 }, { x: 180, z: 280, r: 55, h: 16 }, { x: 330, z: 150, r: 50, h: 11 },
    { x: 335, z: -40, r: 45, h: 12 }, { x: 290, z: -250, r: 70, h: 18 }, { x: 60, z: -300, r: 60, h: 10 }, { x: -315, z: -60, r: 50, h: 12 },
  ] },
  forests: [
    { x: -125, z: 90, r: 22, n: 26, seed: 2 }, { x: -128, z: 56, r: 8, n: 5, seed: 3 }, { x: -70, z: 60, r: 24, n: 24, seed: 4 },   // městský park
    { x: 20, z: 180, r: 30, n: 35, seed: 5 }, { x: -215, z: 60, r: 22, n: 22, seed: 6 },                                          // stromy za městem
  ],
  objects: [
    { t: 'ramp', rib: 'dvorek', s: 101, w: 5, len: 6, h: 1.3 },
    // zrychlovací pásy
    { t: 'boost', s: 39, d: 4 }, { t: 'boost', s: 506, d: 4 }, { t: 'boost', rib: 'park', s: 5, w: 5 }, { t: 'boost', rib: 'park', s: 71, w: 5 },
    // řady krabic s předměty (js/sim/items.js)
    { t: 'items', s: 140 }, { t: 'items', s: 411 }, { t: 'items', s: 780 }, { t: 'items', s: 1104 },
    // rybičky
    { t: 'fish', s: 30, d: -3 }, { t: 'fish', s: 251, d: 5 }, { t: 'fish', s: 461, d: 4, n: 4 }, { t: 'fish', s: 562, d: 2 }, { t: 'fish', s: 647, d: -3 },
    { t: 'fish', s: 724, d: 0 }, { t: 'fish', s: 983, d: 2 }, { t: 'fish', s: 1030, d: -3 }, { t: 'fish', s: 1141, d: 0 }, { t: 'fish', s: 1293, d: -2 },
    // objekty na trati (js/sim/props.js); u startu, před odbočkami, těsně za nimi a v podloubí žádné nejsou
    { t: 'cube', s: 55, d: -5 }, { t: 'cube', s: 73, d: 4 }, { t: 'cube', s: 91, d: -1 },
    { t: 'donut', s: 386, d: -7, d1: 7, period: 6 },
    { t: 'walker', s: 426, d: -8, d1: 8, period: 10, n: 3, form: 'line', gap: 3 },
    { t: 'jelly', s: 615, d: 3 }, { t: 'jelly', s: 636, d: -3 },
    { t: 'cube', s: 873, d: -5 }, { t: 'cube', s: 900, d: 4 },
    { t: 'mallow', s: 1019, d: 0, n: 6, form: 'tri' },
    { t: 'gumball', s: 1259, d: 3 }, { t: 'gumball', s: 1269, d: -3 },
    // kašna na náměstí: pevné kusy mimo silnici (ostrůvek mezi hlavní tratí a průjezdem)
    { t: 'tree', x: -23, z: -12 }, { t: 'cube', x: -20.4, z: -12 }, { t: 'cube', x: -21.7, z: -9.7 }, { t: 'cube', x: -24.3, z: -9.7 }, { t: 'cube', x: -25.6, z: -12 }, { t: 'cube', x: -24.3, z: -14.3 }, { t: 'cube', x: -21.7, z: -14.3 },
  ],
};
