// ---------- Bonbónové město ----------
// Rychlý městský okruh ve městě z měkkých bonbonů (želé, marshmallow, žvýkačky), 1,7 km, převýšení 7 m. Půdorys je
// osmička z oblouků: východní smyčka se jede vlevo, západní vpravo a uprostřed se trať kříží mostem.
// Start je na Želatinovém bulváru (24–26 m, dva zrychlovací pásy), který podjíždí most a vede mezi řadami domů.
// Dlouhý levý oblouk (poloměr 84 m) ho převádí na Lékořicovou ulici s krátkým tunelem (13 m široký, 27 m dlouhý);
// za parkem na návrší zatáčí Karamelová třída vlevo ke kruhovému náměstí. Náměstí se objíždí: nájezd vpravo, asi
// 200° kruhu vlevo okolo želé kašny (poloměr osy 38 m) a výjezd vpravo. Odtud stoupá nájezd na most (16 m, se
// zábradlím, 7 m nad bulvárem); za mostem pravý oblouk okolo Želé parku, rovinka a velká pravá otočka okolo
// Marshmallow parku (poloměr 64 m) zpět na bulvár. Zatáčky jsou na plný plyn nebo na smyk; nejmenší poloměr osy má
// nájezd a výjezd kruhového náměstí (26 m).
// Souběžné cesty (branches):
//   ulička – úzká ulička mezi domy (6,5 m) mimo kruhové náměstí, o 100 m kratší; nájezd je
//            širší (10 m), mezi domy se auto při chybě otře o zdi                              (velké riziko, velký zisk)
//   kanál  – lávka (6 m, bez zábradlí) přes Marshmallow park uvnitř velké otočky, na ní rampa
//            a skok přes 8 m širokou mezeru nad kanálem; dopadová plocha je rovná, 8 m široká
//            a 21 m dlouhá, pak se cesta rozšiřuje na 12 m do pravé zatáčky                    (velké riziko, velký zisk)
//   park   – cesta Želé parkem uvnitř pravého oblouku za mostem (11 m), uprostřed úsek pěny
//            (povrch cream: pomalejší a kluzký); o 30 m kratší                                 (malé riziko, malý zisk)
// Pád do kanálu vrací auto na hlavní trať a stojí víc, než zkratka dává. Kanál tvoří řada záporných kopců (hills)
// a hladina terrain.lake. Objekty na trati jsou jen měkké: marshmallow a žvýkačkové koule jdou odstrčit, želé auto
// odrazí. Želé stojí jen na rovných úsecích (bulvár, nájezd na most): v zatáčkách, které počítačoví jezdci jedou
// smykem (kruhové náměstí, ve vyšších třídách velká otočka), objekty neobjíždějí a želé by je odráželo do stran.
// Zjištěné vlastnosti motoru, kterým se data přizpůsobila:
//   – jezdec, který se rozhodl pro odbočku, míří přímo na její začátek a brzdí podle směru odbočky 12 m za ním:
//     každá odbočka proto začíná rovným úsekem (aspoň 18 m) rovnoběžným s hlavní tratí a na konci rovinky,
//   – zdatní počítačoví jezdci projíždějí zatáčky úzké cesty rychleji, než auto zatočí, a vyjedou až 4 m z osy:
//     zatáčky riskantních cest mají nejvýš 40° (kanál), nebo jsou širší (nájezd uličky), nebo mají zdi (ulička),
//   – stěny s domy a tunel zasahují 8 m nad silnici: pod mostem a u něj proto žádné nejsou; most má jen zábradlí,
//   – před odbočkou (100 m) a těsně za jejím návratem nejsou na hlavní trati objekty; řada domů na Karamelové
//     třídě stojí jen vpravo, aby jezdci mířící do uličky nenaráželi do štítu.
// Klíč theme: 'mesto' je určen pro vzhled (motor ho zatím nečte).
// Čísla bodů spočítal pomocný skript (lomená čára se zaoblenými rohy, kružnice náměstí a otočky, výšky podle
// zadaných bodů); ručně se ladí šířky, okraje a objekty.
// Body: p = [x, y, z]; vynechaná vlastnost se dědí z předchozího bodu (viz js/sim/track.js).
export default {
  id: 'bonbonove-mesto', name: 'Bonbónové město', theme: 'mesto', laps: 3,
  main: { closed: true, points: [
    { p: [-110, 1, 30], w: 24, surf: 'cookie', L: 'curb', R: 'curb', deco: '', bank: 0, bridge: false },   // start: Želatinový bulvár, míří na východ
    { p: [-93.1, 0.9, 30] },
    { p: [-76.2, 0.9, 30] },
    { p: [-59.3, 0.8, 30] },
    { p: [-42.4, 0.8, 30] },
    { p: [-25.5, 0.7, 30] },
    { p: [-5.6, 0.7, 29.5] },                                                             // pod mostem
    { p: [7.8, 0.6, 28.9] },
    { p: [21.1, 0.6, 27.9] },
    { p: [34.5, 0.7, 26.5] },
    { p: [52.2, 0.7, 24.2] },
    { p: [70, 0.8, 22], w: 26, L: 'wall', R: 'wall', deco: 'houses' },                    // začátek zástavby: bulvár mezi řadami domů
    { p: [86, 0.9, 20] },
    { p: [102, 1, 18] },
    { p: [118, 1, 16] },
    { p: [134, 1.1, 14] },
    { p: [150, 1.2, 12], w: 22 },
    { p: [165.8, 1.3, 10.3] },
    { p: [181.5, 1.4, 8.6] },
    { p: [197.3, 1.5, 6.9] },
    { p: [213.1, 1.6, 5.1], w: 24 },                                                      // dlouhý levý oblouk na Lékořicovou ulici
    { p: [226.5, 1.7, 2.6] },
    { p: [239.3, 1.8, -2.1] },
    { p: [251.1, 1.8, -8.8] },
    { p: [261.8, 1.9, -17.4] },
    { p: [270.9, 2, -27.5] },
    { p: [278.2, 2.2, -39] },
    { p: [283.6, 2.3, -51.5] },
    { p: [286.9, 2.5, -64.8] },
    { p: [288, 2.7, -78.4] },
    { p: [288, 2.8, -88], w: 13, deco: 'tunnel' },                                        // tunel pod žvýkačkovým domem
    { p: [288, 3, -101.5] },
    { p: [288, 3.1, -115], w: 18, L: 'curb', R: 'curb', deco: '' },                       // park na návrší
    { p: [288, 3.3, -124] },                                                              // levá zatáčka na Karamelovou třídu (nejvyšší místo mimo most)
    { p: [285.8, 3.4, -137.6] },
    { p: [279.6, 3.5, -149.9] },
    { p: [269.9, 3.5, -159.6] },
    { p: [257.6, 3.5, -165.8] },
    { p: [244, 3.5, -168] },
    { p: [236, 3.4, -168], w: 18, L: 'curb', R: 'wall', deco: 'houses' },                 // řada domů jen vpravo: vlevo se chystá nájezd do uličky
    { p: [222.3, 3.3, -168] },
    { p: [208.5, 3.2, -168], w: 20, L: 'curb', R: 'curb', deco: '' },                     // konec zástavby; vlevo odbočuje ulička
    { p: [191.8, 3.1, -168] },
    { p: [175.2, 3.1, -168] },
    { p: [158.5, 3, -168] },                                                              // kruhové náměstí: nájezd vpravo, objezd vlevo okolo středu, výjezd vpravo
    { p: [144.3, 3, -172.2] },
    { p: [134.7, 3, -183.4] },
    { p: [126.4, 3, -195.3] },
    { p: [114.2, 3, -203.3], w: 20 },
    { p: [99.9, 3, -206] },
    { p: [85.6, 3, -203.2] },
    { p: [73.5, 3, -195.2] },
    { p: [65.2, 3, -183.3] },
    { p: [62, 3, -169.1] },
    { p: [64.4, 3, -154.7] },
    { p: [72, 3, -142.3] },
    { p: [78.4, 3, -129.1] },
    { p: [76.6, 3, -114.4], w: 18 },
    { p: [69.7, 3.1, -98.5] },
    { p: [62.7, 3.2, -82.6] },
    { p: [55.8, 3.3, -66.7], w: 17 },                                                     // zleva se vrací ulička
    { p: [49.6, 3.5, -52.3] },
    { p: [43.3, 4, -38], w: 16, L: 'wall', R: 'wall', bridge: true },                     // nájezd na most
    { p: [37.7, 4.7, -25.2] },
    { p: [32.1, 5.6, -12.4] },
    { p: [26.5, 6.5, 0.5] },
    { p: [20.9, 7.2, 13.3] },
    { p: [14.5, 7.4, 28] },                                                               // most přes bulvár (nejvyšší místo)
    { p: [8.1, 7, 42.7] },
    { p: [1.3, 6.2, 58.3] },
    { p: [-5.5, 5, 73.9] },
    { p: [-12.3, 3.8, 89.4] },
    { p: [-19.1, 2.8, 105], w: 18, L: 'curb', R: 'curb', deco: '', bridge: false },       // konec mostu
    { p: [-24.3, 2.1, 116.9] },
    { p: [-29.5, 1.7, 128.8] },                                                           // vpravo odbočuje pěnová cesta parkem
    { p: [-35.2, 1.5, 141.8] },
    { p: [-40.8, 1.3, 154.8] },
    { p: [-46.5, 1.2, 167.7] },
    { p: [-52.2, 1.2, 180.7], w: 20 },                                                    // pravý oblouk okolo Želé parku
    { p: [-59.9, 1.1, 193] },
    { p: [-70.9, 1, 202.4] },
    { p: [-84.2, 0.9, 208] },
    { p: [-98.6, 0.9, 209.5] },
    { p: [-112.8, 0.9, 206.5] },
    { p: [-127.5, 0.9, 201.1] },
    { p: [-142.2, 1, 195.7] },
    { p: [-156.8, 1, 190.2] },
    { p: [-171.5, 1, 184.8], w: 18 },                                                     // zprava se vrací pěnová cesta
    { p: [-183.3, 1.1, 180.5] },                                                          // vpravo odbočuje lávka se skokem
    { p: [-198.7, 1.1, 174.8] },
    { p: [-214.1, 1.1, 169.1] },
    { p: [-229.4, 1.2, 163.4] },
    { p: [-244.8, 1.2, 157.7] },
    { p: [-260.2, 1.2, 152], w: 20 },                                                     // velká pravá otočka okolo Marshmallow parku
    { p: [-274.5, 1.2, 144.5] },
    { p: [-286.6, 1.2, 133.7] },
    { p: [-295.5, 1.2, 120.2] },
    { p: [-300.7, 1.2, 104.9] },
    { p: [-301.9, 1.2, 88.8] },
    { p: [-299.1, 1.1, 72.8] },
    { p: [-292.3, 1.1, 58.2] },
    { p: [-282.1, 1.1, 45.6] },
    { p: [-269.1, 1.1, 36] },
    { p: [-254, 1.1, 30] },
    { p: [-238, 1.1, 28], w: 22 },
    { p: [-221, 1.1, 28.5] },
    { p: [-204, 1.1, 29] },
    { p: [-187, 1, 29.5] },
    { p: [-170, 1, 30], w: 24 },                                                          // zprava se vrací lávka
    { p: [-155, 1, 30] },
    { p: [-140, 1, 30] },
    { p: [-125, 1, 30] },
  ] },
  // ai = [a, b]: pravděpodobnost, že cestu zvolí nejslabší a nejlepší počítačový jezdec
  branches: [
    { id: 'ulicka', ai: [0, 0.7], points: [
      { p: [204.5, 3.2, -164], w: 10, surf: 'cookie', L: 'none', R: 'none' },               // z Karamelové třídy šikmo vlevo; nájezd je širší
      { p: [194.2, 3.2, -164] },
      { p: [183.9, 3.2, -164] },
      { p: [168.8, 3.2, -160] },
      { p: [157.9, 3.3, -148.9], L: 'wall', R: 'wall' },                                        // zúžení před uličkou: stěny, auto nesjede vedle
      { p: [149.6, 3.3, -134.5], w: 6.5, L: 'wall', R: 'wall', deco: 'houses' },            // úzká ulička mezi domy
      { p: [147.6, 3.3, -131] },
      { p: [139.4, 3.3, -119.5] },
      { p: [129, 3.3, -109.8] },
      { p: [116.8, 3.3, -102.5] },
      { p: [102.7, 3.3, -95.8] },
      { p: [88.6, 3.4, -89.1], L: 'none', R: 'none', deco: '' },
      { p: [82.1, 3.4, -86] },
      { p: [72, 3.4, -79.7] },
      { p: [63.6, 3.4, -71.1] },
      { p: [55.5, 3.4, -56] },                                                              // návrat před most
    ] },
    { id: 'park', ai: [0.45, 0.8], points: [
      { p: [-33.1, 1.7, 127.2], w: 11, surf: 'cookie', L: 'curb', R: 'curb' },              // z úhlopříčky za mostem vpravo do Želé parku
      { p: [-38.8, 1.7, 140.2] },
      { p: [-46.2, 1.6, 152.8] },
      { p: [-56.4, 1.6, 163.2] },
      { p: [-68.9, 1.5, 170.8] },
      { p: [-82.8, 1.5, 175.2] },
      { p: [-86.9, 1.4, 176], surf: 'cream' },                                              // pěnová cesta: pomalejší a kluzká
      { p: [-100.4, 1.4, 178.6] },
      { p: [-114, 1.3, 181.1], surf: 'cookie' },
      { p: [-127.3, 1.3, 183.6] },
      { p: [-140.6, 1.2, 186] },
      { p: [-151.3, 1.2, 186.5] },
      { p: [-161.7, 1.1, 184.2] },
      { p: [-177.7, 1.1, 178.3] },                                                          // návrat na rovinku před otočkou
    ] },
    { id: 'kanal', ai: [0, 0.7], points: [
      { p: [-181.9, 1.1, 176.7], w: 8, surf: 'cookie', L: 'none', R: 'none' },              // z rovinky před otočkou vpravo do Marshmallow parku
      { p: [-190.4, 1.1, 173.5] },
      { p: [-199, 1.2, 170.4] },
      { p: [-211.4, 1.2, 164.1] },
      { p: [-222, 1.2, 155.1] },
      { p: [-230.2, 1.3, 143.9] },
      { p: [-234.8, 1.3, 135.9], w: 6, bridge: true },                                      // lávka přes kanál, na ní rampa
      { p: [-242.2, 1.3, 122.9], gap: true },                                               // mezera 8 m: skok
      { p: [-246.2, 1.2, 115.9], w: 8, gap: false },                                        // širší dopadová plocha
      { p: [-252.6, 1.2, 104.6], w: 8, bridge: false },
      { p: [-258.2, 1.2, 94.8], w: 12 },                                                    // širší pravá zatáčka za dopadem
      { p: [-262.5, 1.2, 82.6] },
      { p: [-262.2, 1.2, 69.7] },
      { p: [-257.4, 1.2, 57.7] },
      { p: [-254.2, 1.2, 52.6] },                                                           // šikmý výjezd na bulvár
      { p: [-245.3, 1.2, 42.7] },
      { p: [-233.6, 1.1, 36.2] },
      { p: [-220.4, 1.1, 34] },
      { p: [-210.4, 1.1, 34] },                                                             // návrat na bulvár
    ] },
  ],
  terrain: { size: 720, res: 144, seed: 33, amp: 1, scale: 70, lake: -2.6, hills: [
    { x: 295, z: -150, r: 90, h: 3 },         // návrší pod severovýchodní čtvrtí
    { x: -218.1, z: 104.6, r: 8, h: -9 },     // kanál (řada jam), přes něj vede lávka skoku
    { x: -226.8, z: 109.5, r: 8, h: -9 }, { x: -235.5, z: 114.5, r: 8, h: -9 }, { x: -244.2, z: 119.4, r: 8, h: -9 }, { x: -252.9, z: 124.4, r: 8, h: -9 },
    { x: -261.6, z: 129.3, r: 8, h: -9 }, { x: -270.3, z: 134.3, r: 8, h: -9 },
    // pahorky v krajině dál od města, aby okolí nebylo ploché
    { x: -330, z: 260, r: 55, h: 12 }, { x: 60, z: 300, r: 60, h: 13 }, { x: 240, z: 200, r: 60, h: 14 }, { x: 345, z: 60, r: 40, h: 10 },
    { x: 330, z: -280, r: 60, h: 15 }, { x: -60, z: -310, r: 60, h: 12 }, { x: -230, z: -200, r: 70, h: 14 }, { x: -340, z: -60, r: 40, h: 10 },
  ] },
  forests: [
    { x: -238, z: 92, r: 34, n: 34, seed: 2 },   // Marshmallow park uvnitř otočky
    { x: 100, z: -168, r: 3, n: 3, gap: 2, seed: 3 },   // střed kruhového náměstí
    { x: 215, z: -110, r: 26, n: 22, seed: 4 }, { x: 310, z: -165, r: 22, n: 18, seed: 5 }, { x: -110, z: 190, r: 22, n: 18, seed: 6 },   // parky
  ],
  objects: [
    { t: 'ramp', rib: 'kanal', s: 78, w: 5, len: 6, h: 1.3 },
    // zrychlovací pásy
    { t: 'boost', s: 45, d: -5 }, { t: 'boost', s: 205, d: 5 }, { t: 'boost', s: 1598, d: -5 },
    // řady krabic s předměty (js/sim/items.js)
    { t: 'items', s: 150 }, { t: 'items', s: 565 }, { t: 'items', s: 1025 }, { t: 'items', s: 1392 },
    // rybičky
    { t: 'fish', s: 20, d: -3 }, { t: 'fish', s: 125, d: 4 }, { t: 'fish', s: 330, d: -5 }, { t: 'fish', s: 420, d: -4 }, { t: 'fish', s: 578, d: 2 }, { t: 'fish', s: 668, d: 4 },
    { t: 'fish', s: 815, d: -1 }, { t: 'fish', s: 935, d: 3 }, { t: 'fish', s: 1122, d: -3 }, { t: 'fish', s: 1215, d: 5 }, { t: 'fish', s: 1312, d: 0 }, { t: 'fish', s: 1450, d: 6 }, { t: 'fish', s: 1630, d: -3 },
    // měkké objekty na trati (js/sim/props.js): marshmallow a žvýkačkové koule jdou odstrčit, želé auto odrazí.
    // U startu, 100 m před odbočkami, těsně za jejich návratem a v tunelu žádné nejsou.
    { t: 'mallow', s: 72, d: 3, n: 6, form: 'tri' },
    { t: 'jelly', s: 238, d: -6 }, { t: 'jelly', s: 262, d: 5 },
    { t: 'mallow', s: 505, d: -2, n: 3, form: 'row', gap: 2.4 },
    { t: 'gumball', s: 705, d: 6 }, { t: 'mallow', s: 755, d: -5, n: 3, form: 'line', gap: 5 }, { t: 'gumball', s: 800, d: 6 },
    { t: 'jelly', s: 950, d: -4 }, { t: 'jelly', s: 978, d: 4 },
    { t: 'gumball', s: 1150, d: -4 }, { t: 'gumball', s: 1168, d: 4 },
    { t: 'mallow', s: 1470, d: 0, n: 6, form: 'tri' },
    { t: 'mallow', s: 1530, d: -5, n: 3, form: 'line', gap: 5 },
    // želé kašna uprostřed kruhového náměstí: pevné kusy mimo silnici
    { t: 'jelly', x: 106, z: -168 }, { t: 'jelly', x: 104.2, z: -163.8 }, { t: 'jelly', x: 100, z: -162 }, { t: 'jelly', x: 95.8, z: -163.8 }, { t: 'jelly', x: 94, z: -168 }, { t: 'jelly', x: 95.8, z: -172.2 }, { t: 'jelly', x: 100, z: -174 }, { t: 'jelly', x: 104.2, z: -172.2 },
  ],
};
