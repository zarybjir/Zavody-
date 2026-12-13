// ---------- Malinový motýl ----------
// Obří motýl na vanilkovém dortu. Čtyři křídla tvoří oblouky o poloměru 59.4 m, mezi horním a dolním
// křídlem na každé straně je opačně zatočený výřez o stejném poloměru. Dvě diagonály se kříží uprostřed:
// spodní vede tunelem v úrovni 4 m, horní po mostě v úrovni 16 m. Okruh přibližně 1850 m, převýšení 21 m.
// Start na jihovýchodě, nejdřív k severozápadu spodní diagonálou (Vanilková kukla), levý horní a levý dolní
// oblouk, návrat k severovýchodu po horní diagonále (Motýlí rozlet), pravý horní a pravý dolní oblouk.
// Na levých křídlech se stoupá, na pravých se závodí nízko nad malinovým nektarem. Barevný vzor křídel
// tvoří čtyři jezírka, vyvýšené vanilkové okraje a skupiny cukrových hůlek. Každé křídlo má vlastní rytmus.
// Běžná šířka 19–21 m, start 24 m, rozlet a přistávací dráha 26 m, nejužší výřezy mezi křídly 18 m.
// Souběžné cesty (branches):
//   zilka – vnitřní žilka levého horního křídla: vynechá vnější oblouk se želé, ale také řadu předmětů;
//           úzká cesta se zrychlovacím pásem a kluzkým výjezdem                         (střední riziko, velký zisk)
//   nektar – napříč pravým dolním křídlem: rovná lávka s desetimetrovou mezerou, za ní dva oblouky
//            zpět do cílové diagonály; vnější cesta je delší, zato široká a s předměty   (velké riziko, velký zisk)
// Motýlí rozlet je součást hlavní trati. Rampa zabírá pouze střed rovinky; pod celou stopou letu pokračuje
// vozovka, takže lze bezpečně projet i bez odrazu. Od rampy k začátku pravého horního oblouku je asi 355 m.
// Tunel je průkop s klenbou, horní diagonála ho přechází mostem. Uprostřed je mezi vozovkami 12 m.
// Krátké body po 25.5 m na bocích oddělují protisměrné oblouky; kratší body na lávce vymezují hrany skoku.
// Body: p = [x, y, z]; vynechaná vlastnost se dědí z předchozího bodu (viz js/sim/track.js).
export default {
  id: 'malinovy-motyl', name: 'Malinový motýl', laps: 3,
  main: { closed: true, points: [
    { p: [96, 4, 96], w: 24, surf: 'cookie', L: 'curb', R: 'curb', bank: 0 },                    // start: spodní diagonála motýla, směr severozápad
    { p: [48, 4, 48], w: 22, L: 'wall', R: 'wall', deco: 'tunnel' },                          // Vanilková kukla: jižní portál
    { p: [0, 4, 0] },                                                                          // střed tělíčka, nahoře most ve výšce 16 m
    { p: [-48, 4, -48], w: 22, L: 'curb', R: 'curb', deco: '' },                             // severní portál: výhled na první křídlo
    { p: [-96, 4, -96], w: 21, L: 'none', R: 'curb' },                                        // vlevo odbočuje vnitřní žilka
    { p: [-144, 4, -144], w: 20, L: 'curb', R: 'curb', bank: -0.05 },                         // Želatinové očko: začátek levého půlkruhu
    { p: [-186, 4.4, -161.4], bank: -0.09 },                                                  // vnější okraj horního křídla
    { p: [-228, 5, -144] },                                                                   // slalom mezi malinovými kapkami
    { p: [-245.4, 5.6, -102] },                                                               // nejzápadnější bod horního křídla
    { p: [-228, 6.2, -60], bank: -0.04 },                                                     // krátká tečna mezi protisměrnými oblouky
    { p: [-210, 6.6, -42], w: 19, bank: 0, L: 'none' },                                       // začátek pravého výřezu
    { p: [-192.6, 7, 0], w: 18, bank: 0.06 },                                                 // Pas motýla: návrat žilky zleva
    { p: [-210, 8.5, 42], w: 19, bank: 0, L: 'curb' },                                        // konec výřezu, nájezd na spodní křídlo
    { p: [-228, 10.2, 60], w: 20, bank: -0.04 },                                              // Vanilkový lem: začátek dlouhého stoupání
    { p: [-245.4, 13.8, 102], bank: -0.08, R: 'wall' },                                       // po vnější straně zábradlí nad úpatím dortu
    { p: [-228, 17.4, 144] },                                                                 // za zatáčkou se kutálejí cukrové perly
    { p: [-186, 21, 161.4], w: 21, bank: -0.06 },                                             // otevřený výhled přes obě pravá křídla
    { p: [-144, 24, 144], w: 24, bank: 0, R: 'curb' },                                        // konec oblouku, široký nájezd na rozlet
    { p: [-96, 25, 96], w: 26 },                                                              // Motýlí rozlet: nejvyšší bod okruhu
    { p: [-48, 20.5, 48], bridge: true, L: 'wall', R: 'wall' },                              // horní diagonála přechází na most
    { p: [0, 16, 0] },                                                                        // nad Vanilkovou kuklou, 12 m mezi vozovkami
    { p: [48, 11.5, -48], bridge: false, L: 'curb', R: 'curb' },                             // začátek dlouhé přistávací dráhy
    { p: [96, 7, -96] },                                                                      // rovný dojezd pod stopou letu
    { p: [144, 4, -144], w: 22, bank: 0.04 },                                                 // Malinové zrcátko: nájezd do pravého půlkruhu
    { p: [186, 4, -161.4], w: 21, bank: 0.07, surf: 'ice', R: 'curb', L: 'wall' },           // lesklý proužek polevy na horním křídle
    { p: [228, 4, -144] },                                                                    // kluzký vrchol oblouku bez pevných překážek
    { p: [245.4, 4, -102], surf: 'cookie', bank: 0.06 },                                      // návrat na sušenku: pohyblivé očko
    { p: [228, 4, -60], w: 20, bank: 0.02, L: 'curb' },                                       // tečna k pravému výřezu
    { p: [210, 4, -42], w: 19, bank: 0, R: 'none' },                                          // nájezd do levého oblouku mezi křídly
    { p: [192.6, 4, 0], w: 18, bank: -0.05 },                                                 // Nektarová vidlička: vpravo odbočuje lávka
    { p: [210, 4, 42], w: 20, bank: 0, R: 'curb' },                                            // hlavní cesta se stáčí k vnějšímu lemu
    { p: [228, 4, 60], w: 21, bank: 0.04 },                                                   // Cukrové pihy: začátek posledního pravého půlkruhu
    { p: [245.4, 4, 102], bank: 0.08 },                                                       // nejvzdálenější bod posledního křídla
    { p: [228, 4, 144] },                                                                      // měkké kuželky z marshmallow
    { p: [186, 4, 161.4], w: 22, bank: 0.05 },                                                // vnější zrychlovací pás před cílem
    { p: [144, 4, 144], w: 24, bank: 0, R: 'none' },                                           // výjezd do cílové diagonály, zprava návrat lávky
  ] },
  // ai = [a, b]: pravděpodobnost, že cestu zvolí nejslabší a nejlepší počítačový jezdec
  branches: [
    { id: 'zilka', ai: [0.12, 0.66], points: [
      { p: [-96, 4, -96], w: 13, bank: 0, surf: 'cookie', L: 'none', R: 'none' },             // z vnitřní strany horního křídla
      { p: [-137, 4.4, -113], w: 12, bank: -0.05 },                                           // žilka se oddělí od vnějšího lemu
      { p: [-170, 5, -103], w: 11, bank: -0.08, L: 'curb', R: 'wall' },                         // úzký oblouk podél jezírka
      { p: [-187, 5.8, -75], bank: -0.04 },                                                    // zrychlovací pás před narovnáním
      { p: [-190, 6.4, -38], w: 12, bank: 0, surf: 'cream', L: 'none', R: 'none' },            // kluzký výjezd, nutno srovnat auto
      { p: [-192.6, 7, 0], w: 14, surf: 'cookie' },                                           // návrat v pase motýla
    ] },
    { id: 'nektar', ai: [0, 0.48], points: [
      { p: [192.6, 4, 0], w: 12, bank: 0, surf: 'cookie', L: 'none', R: 'none' },              // z pravého výřezu rovnou k jihu
      { p: [192.6, 4, 40], w: 10, bridge: true, L: 'curb', R: 'curb' },                        // přímá lávka nad malinovým nektarem
      { p: [192.6, 4, 58], gap: true, L: 'none', R: 'none' },                                  // odrazová hrana
      { p: [192.6, 4, 68], gap: false, w: 14, L: 'curb', R: 'curb' },                          // dopad za desetimetrovou mezerou
      { p: [192.6, 4, 106], bridge: false, bank: 0.04, L: 'wall' },                            // 38 m rovného dojezdu, pak vpravo
      { p: [174, 4, 134], bank: 0.08 },                                                        // vnitřní lem posledního křídla
      { p: [140, 4, 136], bank: 0.03, L: 'none', R: 'none' },                                  // srovnání s cílovou diagonálou
      { p: [96, 4, 96], bank: 0 },                                                             // návrat přesně na startovní bod
    ] },
  ],
  terrain: { size: 640, res: 160, seed: 73, amp: 0.85, scale: 62, base: 3.2, lake: 0, margin: 24, surf: 'cream', hills: [
    // vanilkový dort: vyvýšené jihozápadní křídlo a náběh k horní diagonále
    { x: -181, z: 124, r: 97, h: 10 }, { x: -127, z: 123, r: 69, h: 10 }, { x: -88, z: 89, r: 54, h: 8 },
    { x: -221, z: 63, r: 63, h: 4 }, { x: -173, z: -37, r: 62, h: 3 },
    // nízké kopečky po stranách tělíčka; pod mostem zůstává volný průkop pro spodní diagonálu
    { x: -71, z: -4, r: 34, h: 6 }, { x: 71, z: 4, r: 34, h: 5 },
    { x: 2, z: -73, r: 30, h: 5 }, { x: -2, z: 73, r: 30, h: 5 },
    // malinová očka: prohlubně v křídlech, všechna jezírka mají společnou hladinu
    { x: -215, z: -108, r: 29, h: -11 }, { x: -205, z: -124, r: 22, h: -8 },
    { x: -188, z: 103, r: 36, h: -24 }, { x: -171, z: 113, r: 24, h: -18 },
    { x: 186, z: -102, r: 40, h: -12 }, { x: 166, z: -88, r: 29, h: -8 },
    { x: 212, z: 96, r: 30, h: -11 }, { x: 208, z: 73, r: 26, h: -10 },
    // úzký jazyk nektaru pod mezerou v lávce
    { x: 193, z: 63, r: 19, h: -12 }, { x: 179, z: 63, r: 16, h: -9 }, { x: 165, z: 63, r: 12, h: -7 },
    // menší kapky podél vnitřních okrajů křídel
    { x: -112, z: -49, r: 23, h: -8 }, { x: 112, z: 49, r: 23, h: -8 },
    { x: -107, z: -4, r: 16, h: -7 }, { x: 107, z: 4, r: 16, h: -7 },
    // nadýchaný okraj dortu vně motýla
    { x: -275, z: -205, r: 54, h: 13 }, { x: -155, z: -246, r: 62, h: 17 },
    { x: -42, z: -218, r: 48, h: 10 }, { x: 62, z: -244, r: 57, h: 14 },
    { x: 190, z: -239, r: 65, h: 16 }, { x: 284, z: -178, r: 45, h: 11 },
    { x: -285, z: 22, r: 39, h: 9 }, { x: 285, z: -8, r: 40, h: 9 },
    { x: -260, z: 231, r: 58, h: 13 }, { x: -120, z: 246, r: 53, h: 11 },
    { x: 2, z: 217, r: 47, h: 9 }, { x: 134, z: 247, r: 60, h: 16 }, { x: 268, z: 223, r: 55, h: 12 },
  ] },
  forests: [
    // symetrické chomáčky cukrových tyčinek kolem okrajů křídel; střed zůstává otevřený pro výhled z rozletu
    { x: -252, z: -193, r: 27, n: 31, seed: 81 }, { x: 252, z: -193, r: 27, n: 31, seed: 82 },
    { x: -252, z: 193, r: 27, n: 31, seed: 83 }, { x: 252, z: 193, r: 27, n: 31, seed: 84 },
    { x: -140, z: -211, r: 25, n: 26, seed: 85 }, { x: 140, z: -211, r: 25, n: 26, seed: 86 },
    { x: -140, z: 211, r: 25, n: 26, seed: 87 }, { x: 140, z: 211, r: 25, n: 26, seed: 88 },
    { x: -263, z: 0, r: 20, n: 22, seed: 89 }, { x: 263, z: 0, r: 20, n: 22, seed: 90 },
    { x: -39, z: -156, r: 21, n: 18, seed: 91 }, { x: 39, z: 156, r: 21, n: 18, seed: 92 },
  ],
  objects: [
    // Motýlí rozlet: středová rampa, po obou stranách zbývá volná cesta na most
    { t: 'ramp', s: 900, w: 12, len: 10, h: 1.8, glide: true },
    // Nektarová lávka: rampa končí na hraně mezery, dopad na širší pokračování lávky
    { t: 'ramp', rib: 'nektar', s: 52, w: 10, len: 6, h: 1.3 },
    // zrychlovací pásy: po výjezdu z kukly, na vnitřní žilce, ve stoupání a před cílem
    { t: 'boost', s: 231, d: 3, w: 6, len: 9 },
    { t: 'boost', rib: 'zilka', s: 101, d: 0, w: 5, len: 8 },
    { t: 'boost', s: 642, d: -3, w: 5, len: 8 },
    { t: 'boost', s: 814, d: 3, w: 6, len: 10 },
    { t: 'boost', s: 1016, d: 8, w: 4, len: 10 },                                               // odměna pro auta, která místo plachtění jedou po mostě
    { t: 'boost', s: 1220, d: -4, w: 5, len: 9 },
    { t: 'boost', s: 1578, d: -3, w: 5, len: 8 },
    { t: 'boost', s: 1743, d: -6, w: 4, len: 10 },                                              // rychlá vnější stopa posledního křídla
    // řady krabic s předměty; první a poslední vnější křídlo odměňují delší cestu
    { t: 'items', s: 178 }, { t: 'items', s: 373 }, { t: 'items', s: 690 },
    { t: 'items', s: 1243 }, { t: 'items', s: 1490 }, { t: 'items', s: 1628 },
    // rybičky kreslí tečkované žilky křídel a vyznačují nájezd na plachtění
    { t: 'fish', s: 35, d: -3, n: 4 }, { t: 'fish', s: 103, d: 3, n: 5 },
    { t: 'fish', s: 247, d: -4, n: 4 }, { t: 'fish', s: 320, d: 2, n: 4 },
    { t: 'fish', s: 396, d: -4, n: 4 }, { t: 'fish', s: 498, d: 3, n: 4 },
    { t: 'fish', s: 566, d: 3, n: 4 }, { t: 'fish', s: 621, d: -3, n: 3 },
    { t: 'fish', s: 719, d: -4, n: 4 }, { t: 'fish', s: 790, d: 3, n: 3 },
    { t: 'fish', s: 865, d: 0, n: 5 }, { t: 'fish', s: 972, d: 8, n: 5 },
    { t: 'fish', s: 1050, d: 8, n: 5 }, { t: 'fish', s: 1154, d: -3, n: 5 },
    { t: 'fish', s: 1273, d: 4, n: 4 }, { t: 'fish', s: 1330, d: 3, n: 5 },
    { t: 'fish', s: 1390, d: -3, n: 4 }, { t: 'fish', s: 1452, d: 3, n: 4 },
    { t: 'fish', s: 1538, d: -3, n: 4 }, { t: 'fish', s: 1594, d: 3, n: 3 },
    { t: 'fish', s: 1661, d: 4, n: 3 }, { t: 'fish', s: 1714, d: -6, n: 4 },
    { t: 'fish', s: 1794, d: 3, n: 4 },
    // objekty na trati (js/sim/props.js); start, kukla, výřezy, celý rozlet i přistávací dráha zůstávají volné
    { t: 'mallow', s: 303, d: 0, n: 3, form: 'row', gap: 2.6 },                                // cukrový pyl na vstupu do prvního křídla
    { t: 'jelly', s: 423, d: 4.5 }, { t: 'jelly', s: 451, d: -3.5 },                          // malinové kapky: střídavý slalom
    { t: 'jelly', s: 479, d: 4 },
    { t: 'gumball', s: 748, d: -2.5 }, { t: 'gumball', s: 762, d: 3.5 },                      // cukrové perly se po nárazu kutálejí ze stoupání
    { t: 'donut', s: 1427, d: -5, d1: 5, period: 6.5 },                                       // pohyblivé očko až za kluzkou polevou
    { t: 'mallow', s: 1608, d: 2, n: 3, form: 'row', gap: 2.5 },                               // první řada cukrových pih
    { t: 'mallow', s: 1685, d: -1, n: 6, form: 'tri', gap: 2.2 },                             // měkké kuželky v posledním oblouku
    { t: 'walker', s: 1764, d: -5, d1: 5, period: 9, n: 2, form: 'line', gap: 3 },            // dva sběrači pylu přecházejí vnější lem
  ],
};
