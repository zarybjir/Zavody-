// ---------- Piškotová louka ----------
// První trať poháru: výuková a odpouštějící. Protáhlý ovál na louce, proti směru hodinových ručiček – dlouhá startovní
// rovinka, široká vlásenka okolo jezírka, esíčka (vpravo, vlevo, vpravo) do kopce s výhledem, dlouhé klesání po západní
// straně a poslední stálý levý oblouk. Délka 1294 m, převýšení 13 m. Silnice je široká 20–24 m (nejužší místo 15 m
// v esíčkách), bez stěn; louka vedle ní stoupá a klesá se silnicí, takže je rovná a jen zpomaluje (dál od silnice
// stojí pevné dekorace krajiny). Hlavní trať nikde nevede nad vodou ani podél srázu (jezírko je nejblíž 25 m od jejího
// okraje) a všechny zatáčky jdou ve střední třídě projet naplno nebo smykem.
// Souběžné cesty (branches); zisk je změřený počítačovým jezdcem ve střední třídě:
//   potok   – úzká hráz napříč vlásenkou přes jezírko, uprostřed skok z rampy přes 8 m širokou mezeru,
//             za ní širší rovná dopadová plocha; o 109 m kratší                                 (velké riziko, zisk asi 3,5 s)
//   lesní   – široká rovná cesta cukrovým lesem pod prvními dvěma oblouky esíček                (malé riziko, zisk asi 1,2 s)
//   drobky  – pole drobků uvnitř klesání a poslední zatáčky; drobky zpomalují, proto na něm leží dva
//             zrychlovací pásy a vyplatí se jen tomu, kdo je trefí                              (malé riziko, zisk asi 1,3 s)
// Pád z hráze do jezírka vrací auto stojící na hlavní trať do vlásenky (na místo odpovídající ujeté vzdálenosti). Odbočky začínají a končí těsně pod povrchem hlavní
// trati (o několik cm níž), aby jejich povrch nepřekrýval silnici.
// Body: p = [x, y, z]; vynechaná vlastnost se dědí z předchozího bodu (viz js/sim/track.js).
export default {
  id: 'piskotova-louka', clear: [[381, 437, 40]], name: 'Piškotová louka', laps: 3,
  main: { closed: true, points: [
    { p: [-60, 0, 138], w: 24, surf: 'cookie', L: 'curb', R: 'curb', bank: 0 },   // start: dlouhá rovinka
    { p: [20, 0, 138] },                                                // vlevo odbočuje hráz přes potok
    { p: [95, 0, 137], w: 22 },
    { p: [170, 0.5, 125], bank: -0.04 },                                // vlásenka okolo jezírka: stálý levý oblouk, mírně stoupá
    { p: [228, 1.5, 85] },
    { p: [245, 2.5, 25], L: 'wall', R: 'wall' },   // průjezd čajovým pavilonem (js/render/pavilon-louka.js): stěny drží auta na vozovce
    { p: [212, 3.5, -30], L: 'curb', R: 'curb' },
    { p: [165, 4, -50], bank: 0, w: 24 },                               // návrat hráze
    { p: [105, 4.5, -52], w: 22 },                                      // vlevo rovně pokračuje lesní cesta
    { p: [55, 5.5, -98], w: 20 },                                       // esíčka: vpravo a hned dlouhý levý oblouk okolo cukrového lesa
    { p: [-10, 6.5, -105] },
    { p: [-65, 8, -58], w: 22 },                                        // návrat lesní cesty, další oblouk vpravo do kopce
    { p: [-120, 10.5, -35], w: 15 },                                    // nejužší místo
    { p: [-180, 13, -55], w: 20 },                                      // vrchol kopce: výhled na celou louku
    { p: [-224, 12, -48], w: 22 },
    { p: [-254, 9, -5] },                                               // dlouhé klesání po západní straně, vlevo odbočuje pole drobků
    { p: [-258, 5.2, 75], w: 24 },                                      // uvnitř zatáčky vede pole drobků
    { p: [-247, 2.8, 117], w: 22 },                                     // poslední zatáčka: stálý levý oblouk
    { p: [-212, 1.2, 139] },
    { p: [-165, 0.3, 140] },
    { p: [-120, 0, 138], w: 24 },                                       // návrat pole drobků, cílová rovinka
  ] },
  // ai = [a, b]: pravděpodobnost, že cestu zvolí nejslabší a nejlepší počítačový jezdec
  branches: [
    { id: 'potok', ai: [0, 0.7], points: [
      { p: [60, 0, 136], w: 6, surf: 'cookie', L: 'none', R: 'none' },
      { p: [100, 0.1, 130] },
      { p: [136, 0.4, 116] },
      { p: [160, 0.9, 95], bridge: true },                              // hráz přes jezírko, na ní rampa
      { p: [170, 1.3, 72], gap: true },                                 // mezera 8 m: skok
      { p: [172.9, 1.5, 64.5], w: 8, gap: false },                      // širší rovná dopadová plocha
      { p: [180, 2.2, 38], bridge: false },
      { p: [183, 2.9, 8], w: 6 },
      { p: [176, 3.5, -20] },
      { p: [158, 3.9, -42] },
      { p: [135, 4.2, -51] },
    ] },
    { id: 'lesni', ai: [0.45, 0.8], points: [
      { p: [100, 4.5, -51], w: 10, surf: 'cookie', L: 'none', R: 'none' },
      { p: [70, 4.9, -50] },
      { p: [30, 5.5, -52] },
      { p: [-15, 6.6, -58] },
      { p: [-45, 7.4, -60] },
      { p: [-68, 8, -57] },
    ] },
    { id: 'drobky', ai: [0.4, 0.8], points: [
      { p: [-255, 8.15, 8], w: 12, surf: 'crumbs', L: 'none', R: 'none' },
      { p: [-249, 6.4, 45] },
      { p: [-232, 4.7, 80] },
      { p: [-205, 1.7, 110] },
      { p: [-168, 0.25, 130] },
      { p: [-125, -0.08, 138] },
    ] },
  ],
  terrain: { size: 680, res: 136, seed: 5, amp: 0.8, scale: 80, margin: 20, lake: -2.6, hills: [
    { x: 172, z: 62, r: 20, h: -13 },        // jezírko uvnitř vlásenky
    // široké kopule proložené výškou silnice (pomocný skript): louka stoupá a klesá se silnicí, takže terén vedle ní je rovný
    { x: -210, z: 10, r: 110, h: 9.8 }, { x: -210, z: -110, r: 110, h: 5.4 }, { x: -90, z: 10, r: 110, h: 5.3 }, { x: 30, z: -110, r: 110, h: 4.2 },
    { x: 150, z: 10, r: 110, h: 2.3 }, { x: 270, z: 10, r: 110, h: 1.7 }, { x: -90, z: -110, r: 110, h: 0.9 }, { x: 150, z: -110, r: 110, h: 0.8 },
    { x: -330, z: 130, r: 110, h: 2.2 }, { x: -330, z: -110, r: 110, h: -2.6 }, { x: -330, z: 10, r: 110, h: -2 }, { x: -210, z: 130, r: 110, h: -2.9 },
    { x: -90, z: 130, r: 110, h: -1.6 }, { x: 150, z: 130, r: 110, h: -0.8 }, { x: 270, z: -110, r: 110, h: -0.6 },
    // pahorky v krajině dál od trati, aby obzor nebyl plochý
    { x: -295, z: -265, r: 55, h: 14 }, { x: 0, z: -280, r: 60, h: 16 }, { x: 285, z: -235, r: 60, h: 18 }, { x: 300, z: 240, r: 55, h: 12 },
    { x: 120, z: 290, r: 50, h: 10 }, { x: -60, z: 295, r: 60, h: 14 }, { x: -300, z: 275, r: 55, h: 16 },
  ] },
  forests: [
    { x: 40, z: -75, r: 15, n: 22, seed: 2 }, { x: -22, z: -80, r: 14, n: 20, seed: 3 },    // cukrový les mezi lesní cestou a esíčky
    { x: 45, z: -26, r: 20, n: 32, seed: 4 }, { x: -25, z: -32, r: 20, n: 32, seed: 5 },    // a na druhé straně lesní cesty
    { x: 290, z: 55, r: 22, n: 28, seed: 6 }, { x: 0, z: 190, r: 26, n: 34, seed: 7 }, { x: -315, z: 30, r: 22, n: 28, seed: 8 }, { x: -170, z: -115, r: 22, n: 28, seed: 9 },
  ],
  objects: [
    { t: 'ramp', rib: 'potok', s: 130.5, w: 5, len: 6, h: 1.3 },                           // skok přes mezeru v hrázi
    { t: 'ramp', s: 1012, d: 7, w: 5, len: 7, h: 1.2 },                                    // nízká rampa na klesání: skok pro radost, bez zisku
    // zrychlovací pásy: na poli drobků drží rychlost (mimo ně drobky zpomalují), na hlavní trati je jen jeden na startovní rovince
    { t: 'boost', rib: 'drobky', s: 50, d: -1, w: 7 }, { t: 'boost', rib: 'drobky', s: 125, d: 0, w: 7 },
    { t: 'boost', s: 60, d: 5 },                                                           // vpravo: mimo nájezd na hráz
    // řady krabic s předměty (js/sim/items.js): druhá a čtvrtá leží na úseku, který zkratka vynechává
    { t: 'items', s: 165 }, { t: 'items', s: 335 }, { t: 'items', s: 765 }, { t: 'items', s: 1095 },
    // rybičky: řady na ideální stopě
    { t: 'fish', s: 25, d: -3 }, { t: 'fish', s: 110, d: 4 }, { t: 'fish', s: 255, d: -4 }, { t: 'fish', s: 395, d: -3 }, { t: 'fish', s: 525, d: 3 },
    { t: 'fish', s: 640, d: -4 }, { t: 'fish', s: 715, d: 3 }, { t: 'fish', s: 890, d: 0 }, { t: 'fish', s: 975, d: -3 }, { t: 'fish', s: 1150, d: -4 },
    { t: 'fish', s: 1235, d: 0 },
    // objekty na trati (js/sim/props.js): málo a vždy na široké silnici s volnou stopou; žádný není u startu, v nejužším místě ani hned za vrcholem
    { t: 'cube', s: 240, d: 5 }, { t: 'cube', s: 268, d: -3 }, { t: 'cube', s: 296, d: 2 },   // slalom na začátku vlásenky
    { t: 'mallow', s: 455, d: 1, n: 6, form: 'tri' },                                      // kuželky na výjezdu z vlásenky
    { t: 'jelly', s: 600, d: -4 }, { t: 'jelly', s: 628, d: 4 },                           // želé v esíčkách
    { t: 'gumball', s: 955, d: -3 }, { t: 'gumball', s: 968, d: 2.5 },                     // po nárazu se kutálí z kopce
    { t: 'walker', s: 1060, d: -7, d1: 7, period: 10, n: 3, form: 'line', gap: 3 },        // perníčci přecházejí trať
  ],
};
