// ---------- Čokoládový kaňon ----------
// Druhá trať poháru: okruh po obou stranách kaňonu s čokoládovou řekou, převýšení 24 m. Jižní břeh je nízký (start
// 4 m nad hladinou), severní vysoký (nejvyšší místo 28 m). Trať jede proti směru hodinových ručiček: rovinka po jižním
// břehu, objížďka boční zátoky (vpravo – vlásenka vlevo – vpravo), jižní římsa, vysoký východní most, severní římsa
// kolem skalního ostrohu, stoupání na vrchol, serpentina dolů (vlásenka vlevo a vpravo) a nízký západní most šikmo
// přes řeku zpět na start. Široké bezpečné úseky (18–20 m, vedle silnice terén) se střídají s římsami a mosty
// (14–15 m, drop: true, bez okrajů): pád do řeky vrací auto na trať. Zábradlí je jen na vnější straně tří rychlých
// zatáček (nájezd na východní most a most sám, zatáčka za ostrohem, výjezd z druhé vlásenky na západní most).
// Prvních 440 m okruhu (start a objížďka zátoky) je bez srázů; ve vlásenkách a na vrcholu sráz také není.
// Souběžné cesty (branches):
//   skok   – úzká lávka rovně přes ústí boční zátoky, uprostřed rampa a skok přes 10 m širokou mezeru nad řekou;
//            dopadová plocha je rovná, 8 m široká a 46 m dlouhá, pak se cesta zužuje na 6 m   (velké riziko, velký zisk)
//   hřeben – úzký klopený hřeben z oplatky obloukem nad řekou uvnitř smyčky s východním mostem,
//            6 m bez zábradlí, stoupá o 8 m                                                     (velké riziko, velký zisk)
//   údolí  – široká cesta údolím za skalním ostrohem; hlavní trať ostroh objíždí po římse       (malé riziko, malý zisk)
// Riskantní stopa vede i po hlavní trati: zrychlovací pásy na hraně jižní a severní římsy.
// Pád z lávky nebo z hřebene do řeky vrací auto na hlavní trať. Kaňon tvoří terén: řada záporných kopců podél osy
// řeky (hills se záporným h) a hladina terrain.lake; severní stranu zvedají kladné kopce, aby římsy měly na straně
// od řeky svah, ne další sráz. Oblouk hřebene a kopce koryta spočítal pomocný skript; ručně se ladí šířky, okraje
// a objekty.
// Body: p = [x, y, z]; vynechaná vlastnost se dědí z předchozího bodu (viz js/sim/track.js).
export default {
  id: 'cokoladovy-kanon', clear: [[804, 860, 48]], name: 'Čokoládový kaňon', laps: 3,
  main: { closed: true, points: [
    { p: [-150, 4, 84], w: 20, surf: 'cookie', L: 'curb', R: 'curb', bank: 0 },            // start: rovinka po jižním břehu
    { p: [-80, 4, 85] },
    { p: [-20, 4.5, 80] },                                                                 // rovně pokračuje lávka se skokem
    { p: [36, 5, 86], L: 'none', R: 'none' },                                              // objížďka boční zátoky: ostře vpravo
    { p: [66, 5.8, 106] },
    { p: [73, 6.3, 133] },
    { p: [81, 6.8, 153] },
    { p: [100, 7.2, 161], w: 22 },                                                         // čelo zátoky: vlásenka vlevo
    { p: [119, 7.6, 153] },
    { p: [127, 8.1, 133], w: 20 },
    { p: [136, 9, 106] },
    { p: [160, 10.2, 80] },                                                                // vpravo, návrat lávky
    { p: [195, 12, 58], w: 15, drop: true },                                               // jižní římsa, vlevo řeka
    { p: [236, 14, 41], R: 'wall' },                                                       // zábradlí na vnější straně nájezdu na most a mostu
    { p: [257, 14.8, 23], w: 14, bridge: true },                                           // východní most
    { p: [264, 15.5, 0] },
    { p: [259, 16.4, -22], w: 15, bridge: false, R: 'none' },
    { p: [244, 17.6, -43] },
    { p: [200, 19.5, -54] },                                                               // severní římsa
    { p: [140, 21, -50], w: 18 },
    { p: [75, 22, -46], w: 20, drop: false },                                              // vpravo odbočuje údolí
    { p: [30, 23, -24], w: 15, drop: true, L: 'wall', R: 'wall' },                                               // římsa kolem ostrohu
    { p: [-14, 24, 8], L: 'none', R: 'none' },
    { p: [-44, 24.5, 12] },
    { p: [-72, 25, 4], L: 'wall' },                                                        // zábradlí na vnější straně pravé zatáčky za ostrohem
    { p: [-93, 25.5, -18] },
    { p: [-108, 26, -44], w: 20, drop: false, L: 'none' },                                 // návrat údolí
    { p: [-136, 27, -82] },
    { p: [-173, 28, -108] },                                                               // nejvyšší místo
    { p: [-216, 27.6, -120] },
    { p: [-235.8, 26, -111.8], w: 18 },                                                    // serpentina: první vlásenka vlevo
    { p: [-244, 24.3, -92] },
    { p: [-235.8, 22.6, -72.2] },
    { p: [-216, 20.9, -64] },
    { p: [-198, 19.6, -64] },
    { p: [-176, 18, -64] },                                                                // druhá vlásenka vpravo
    { p: [-154.8, 16.5, -55.2] },
    { p: [-146, 15, -34], L: 'wall' },                                                     // zábradlí na vnější straně výjezdu z vlásenky a první půlky mostu
    { p: [-156.8, 13.4, -10.9], w: 15, drop: true },
    { p: [-172, 12.2, 2], w: 14, bridge: true },                                           // západní most: rovně šikmo přes řeku
    { p: [-203, 9.6, 27.6], L: 'none' },
    { p: [-226, 7.6, 47], bridge: false },
    { p: [-242, 6.2, 60], w: 18, drop: false },
    { p: [-259, 5, 80], w: 20 },                                                           // levá zatáčka zpět na start
    { p: [-258, 4.5, 97] },
    { p: [-243, 4.2, 108] },
    { p: [-215, 4, 103], L: 'curb', R: 'curb' },
  ] },
  // ai = [a, b]: pravděpodobnost, že cestu zvolí nejslabší a nejlepší počítačový jezdec
  branches: [
    { id: 'skok', ai: [0, 0.7], points: [
      { p: [-22, 4.5, 79.5], w: 6, surf: 'cookie', L: 'none', R: 'none' },                 // rovně z konce startovní rovinky
      { p: [10, 4.8, 78] },
      { p: [45, 5.3, 76] },
      { p: [72, 5.8, 75], bridge: true },                                                  // lávka nad ústím zátoky, na ní rampa
      { p: [94, 6.2, 74.5], gap: true },                                                   // mezera 10 m: skok
      { p: [104, 6.4, 74.3], gap: false, w: 13 },                                           // širší dopadová plocha
      { p: [128, 7.5, 73.5], w: 8, bridge: false },
      { p: [150, 9, 72] },
      { p: [186, 11.4, 65.5], w: 6 },                                                         // návrat před jižní římsou
    ] },
    { id: 'hreben', ai: [0, 0.6], points: [
      { p: [195, 12, 58], w: 6, surf: 'cookie', L: 'none', R: 'none', drop: true, bank: 0 },   // odbočuje vlevo z jižní římsy
      { p: [207.2, 13.2, 42.2], bridge: true, bank: -0.1 },                                  // klopený levý oblouk nad řekou
      { p: [214.5, 14.4, 24.7] },
      { p: [217.2, 15.6, 5] },
      { p: [214.6, 16.8, -14.8] },
      { p: [205.5, 18, -32.5], bridge: false },
      { p: [191.6, 19.2, -45.3], bank: 0 },
      { p: [173.2, 20.4, -52.8] },                                                         // návrat na severní římsu
    ] },
    { id: 'udoli', ai: [0.45, 0.8], points: [
      { p: [72, 22, -46.5], w: 10, surf: 'cookie', L: 'none', R: 'none' },                 // rovně ze severní římsy
      { p: [40, 22.6, -53] },
      { p: [0, 23.5, -57] },
      { p: [-40, 24.5, -55] },
      { p: [-80, 25.5, -49] },
      { p: [-106.5, 26, -45] },
    ] },
  ],
  terrain: { size: 680, res: 136, seed: 23, amp: 1.5, scale: 70, base: 7, lake: 0, hills: [
    // severní strana kaňonu je vyšší a stoupá k západu (vrchol se serpentinou), skalní ostroh, jižní římsa na východě
    { x: 215, z: -88, r: 70, h: 11 }, { x: 125, z: -90, r: 70, h: 12 }, { x: 35, z: -88, r: 70, h: 13 }, { x: -55, z: -84, r: 70, h: 14 },
    { x: -180, z: -125, r: 85, h: 22 }, { x: -270, z: -100, r: 50, h: 8 }, { x: -25, z: -20, r: 42, h: 18 }, { x: 218, z: 95, r: 60, h: 11 }, { x: 274, z: -48, r: 35, h: 8 }, { x: -178, z: -32, r: 22, h: 4 },
    // pahorky v krajině dál od trati, aby okolí nebylo ploché
    { x: -250, z: 265, r: 60, h: 14 }, { x: 0, z: 285, r: 70, h: 12 }, { x: 245, z: 270, r: 60, h: 16 }, { x: -285, z: -265, r: 60, h: 14 }, { x: 60, z: -275, r: 70, h: 16 }, { x: 295, z: -235, r: 60, h: 12 },
    // koryto řeky: záporné kopce po 18 m podél osy; hladina (lake) je 7 m pod okolním terénem
    { x: -330, z: 22, r: 20, h: -12 }, { x: -312, z: 22, r: 20, h: -12 }, { x: -294, z: 22, r: 20, h: -12 }, { x: -276, z: 22, r: 20, h: -12 }, { x: -258, z: 22, r: 20, h: -12 },
    { x: -240, z: 20, r: 20, h: -12 }, { x: -222, z: 18, r: 20, h: -12 }, { x: -204, z: 16, r: 20, h: -12 }, { x: -186, z: 15, r: 20, h: -12 }, { x: -168, z: 13, r: 20, h: -12 },
    { x: -151, z: 11, r: 20, h: -12 }, { x: -133, z: 12, r: 20, h: -12 }, { x: -115, z: 17, r: 20, h: -12 }, { x: -98, z: 21, r: 20, h: -12 }, { x: -81, z: 26, r: 20, h: -12 },
    { x: -64, z: 31, r: 20, h: -12 }, { x: -46, z: 37, r: 20, h: -12 }, { x: -29, z: 42, r: 20, h: -12 }, { x: -12, z: 42, r: 20, h: -12 }, { x: 5, z: 36, r: 20, h: -12 },
    { x: 21, z: 29, r: 20, h: -12 }, { x: 38, z: 23, r: 20, h: -12 }, { x: 55, z: 17, r: 20, h: -12 }, { x: 72, z: 11, r: 20, h: -12 }, { x: 89, z: 6, r: 20, h: -12 },
    { x: 107, z: 4, r: 20, h: -12 }, { x: 125, z: 2, r: 20, h: -12 }, { x: 143, z: 0, r: 20, h: -12 }, { x: 161, z: -1, r: 20, h: -12 }, { x: 179, z: -3, r: 20, h: -12 },
    { x: 197, z: -4, r: 20, h: -12 }, { x: 215, z: -3, r: 20, h: -12 }, { x: 233, z: -1, r: 20, h: -12 }, { x: 251, z: 0, r: 20, h: -12 }, { x: 269, z: 0, r: 20, h: -12 },
    { x: 287, z: 1, r: 20, h: -12 }, { x: 305, z: 1, r: 20, h: -12 }, { x: 323, z: 2, r: 20, h: -12 },
    // boční zátoka na jižním břehu (objíždí ji hlavní trať, přes její ústí vede lávka se skokem)
    { x: 100, z: 24, r: 19, h: -11 }, { x: 100, z: 42, r: 19, h: -11 }, { x: 100, z: 60, r: 19, h: -11 }, { x: 100, z: 78, r: 19, h: -11 },
  ] },
  forests: [
    { x: -70, z: 135, r: 30, n: 40, seed: 2 }, { x: 185, z: 150, r: 28, n: 35, seed: 3 }, { x: 60, z: -112, r: 30, n: 40, seed: 4 }, { x: -95, z: -140, r: 28, n: 35, seed: 5 },
    { x: -205, z: 160, r: 26, n: 30, seed: 6 }, { x: 290, z: -105, r: 26, n: 30, seed: 7 }, { x: 10, z: 150, r: 22, n: 25, seed: 8 }, { x: -290, z: -30, r: 24, n: 30, seed: 9 },
  ],
  objects: [
    { t: 'ramp', rib: 'skok', s: 110, w: 6, len: 6, h: 1.1 },                              // odraz přes mezeru v lávce
    // zrychlovací pásy: bezpečné uprostřed, riskantní na hraně římsy (počítačoví jezdci se hraně vyhýbají)
    { t: 'boost', s: 60, d: 4 },                                                          // vpravo: mimo nájezd na lávku
    { t: 'boost', s: 462, d: -5.5, w: 3 },                                                // na hraně jižní římsy
    { t: 'boost', s: 700, d: -7.2, w: 3 },                                                // na hraně severní římsy
    { t: 'boost', s: 1000, d: 0 },                                                        // stoupání k nejvyššímu místu
    // řady krabic s předměty (js/sim/items.js)
    { t: 'items', s: 215 }, { t: 'items', s: 610 }, { t: 'items', s: 1035 }, { t: 'items', s: 1440 },
    // rybičky: řady na ideální stopě a u hran říms (riskantní)
    { t: 'fish', s: 30, d: -3 }, { t: 'fish', s: 165, d: 4 }, { t: 'fish', s: 290, d: -5 }, { t: 'fish', s: 395, d: 3 },
    { t: 'fish', s: 480, d: -5.5, n: 4 }, { t: 'fish', s: 530, d: 0 }, { t: 'fish', s: 640, d: 3 }, { t: 'fish', s: 720, d: -7.2, n: 4 },
    { t: 'fish', s: 830, d: 0 }, { t: 'fish', s: 900, d: -5.5, n: 4 }, { t: 'fish', s: 1080, d: 0 }, { t: 'fish', s: 1150, d: -5 },
    { t: 'fish', s: 1215, d: 0 }, { t: 'fish', s: 1350, d: 0, n: 6 }, { t: 'fish', s: 1470, d: -4 }, { t: 'fish', s: 1545, d: 2 },
    // objekty na trati (js/sim/props.js); u startu, na mostech, na římse kolem ostrohu a ve vlásenkách žádné nejsou
    { t: 'cube', s: 185, d: 5 }, { t: 'cube', s: 212, d: -3.5 }, { t: 'cube', s: 240, d: 2 },   // slalom na objížďce zátoky (až za odbočením lávky)
    { t: 'mallow', s: 380, d: 0, n: 6, form: 'tri' },                                     // kuželky za vlásenkou
    { t: 'gumball', s: 618, d: 2.5 }, { t: 'gumball', s: 628, d: -2 },                    // severní římsa: po nárazu se kutálí
    { t: 'walker', s: 728, d: -7, d1: 7, period: 10, n: 3, form: 'line', gap: 3 },        // perníčci přecházejí před rozcestím údolí
    { t: 'donut', s: 1055, d: -7, d1: 7, period: 6 },                                     // kobliha se valí přes plošinu na vrcholu
    { t: 'jelly', s: 1228, d: -4 }, { t: 'jelly', s: 1236, d: 4 },                        // želé mezi vlásenkami
    { t: 'mallow', s: 1452, d: 0, n: 3, form: 'row', gap: 2.2 },                          // za západním mostem
  ],
};
