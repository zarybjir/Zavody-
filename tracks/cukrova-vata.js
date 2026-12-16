// ---------- Obláčky z cukrové vaty ----------
// Trať vysoko v oblacích: šest ostrovů z cukrové vaty nad mořem mraků, spojených mosty, dvěma plachtěními a lávkou
// se skokem. Délka 1688 m, výška silnice 10–25,7 m nad hladinou mraků (terrain.lake = 0; terén mezi ostrovy leží
// 12 m pod ní). Pád z mostu nebo z břehu ostrova do mraků vrací auto na trať. Jede se proti směru hodinových ručiček
// po obvodu čtyřlístku: startovní ostrov (jihozápad) – první most se zábradlím – východní ostrov (dlouhý levý oblouk,
// stoupání) – esíčko vlevo a vpravo na druhý most – severní ostrov (pravá a hned stoupavá levá smyčka na nejvyšší
// místo) – třetí most dolů na prostřední ostrůvek (vpravo) – čtvrtý most – západní ostrov (levý oblouk) – pátý most,
// malý ostrůvek s pravou zatáčkou a šestý most – levý oblouk po startovním ostrově na cílovou rovinku.
// Silnice je na ostrovech široká 18–20 m a bez stěn (vedle ní je 8–60 m sjízdného terénu, pak břeh), mosty mají
// 15–16 m. Zábradlí je na celém prvním mostě a jeho nájezdu (prvních 10 s kola je bez pádu) a na vnější straně
// zatáček (druhý most, konec třetího, pátý most, malý ostrůvek a půlka šestého) a levého oblouku před pátým mostem;
// rovné části mostů jsou otevřené. Mosty jsou schválně užší než 16 m: počítačoví jezdci na nich nejezdí smykem.
// Souběžné cesty (branches); zisk je medián osmi jízd počítačového jezdce ve střední třídě (obtížnost 0,6):
//   zahrada – široká cesta (10 m) středem východního ostrova uvnitř levého oblouku, o 31 m kratší  (malé riziko, zisk 1,1 s)
//   vánek   – úzký jazyk (6 m) rovně na sever, plachtící rampa a let přes 59 m širokou mezeru mezi východním
//             a severním ostrovem; hlavní trať mezeru objíždí po druhém mostě, o 84 m delší    (velké riziko, zisk 2,6 s)
//   vichr   – úzký jazyk z nejvyššího místa rovně na západ, plachtící rampa a let přes 73 m širokou mezeru na západní
//             ostrov; hlavní trať jede dolů přes prostřední ostrůvek a dva mosty, o 72 m delší (velké riziko, zisk 2,5 s)
//   skok    – úzká lávka (6 m) rovně na jih ze západního ostrova na startovní, uprostřed rampa a skok přes 7 m
//             širokou mezeru; dopadová plocha je rovná, 8 m široká a 46 m dlouhá; o 98 m kratší (velké riziko, zisk 2,7 s)
// Plachtění: jazyk, mezera i přistávací pruh (12 m široký, začíná už pod letem) leží v jedné přímce, takže auto
// dosedne na pruh i bez řízení; dolet nezávisí na rychlostní třídě (let 74 m a 84 m, dosednutí 11–20 m za začátkem
// pruhu). Body v mezeře jsou stopa letu; poslední z nich leží níž než let, aby pruh začínal rovně. Pás mezery je široký
// 16 m, aby pod letem nestály pevné dekorace krajiny. Rampy končí přesně na hraně mezery (s = začátek mezery − len).
// Skok je na rychlost: v dětské třídě auto dosedá 3–5 m za hranou, v závodní 15–19 m.
// Riskantní stopa vede i po hlavní trati: zrychlovací pásy na hraně třetího a čtvrtého mostu (bez zábradlí).
// Ostrovy tvoří terén: kopce (hills) se středy po silnici mimo mosty a mezery, s výškou dopočítanou tak, aby terén
// ležel těsně pod silnicí; pod mosty a mezerami drží záporné a malé kopce terén pod hladinou. Na konci seznamu jsou
// vrcholky uvnitř ostrovů a rozšíření břehů. Čísla kopců spočítal pomocný skript; ručně se ladí body, šířky, okraje
// a objekty. theme: 'vata' je klíč pro vzhled (motor ho zatím nezná).
// Body: p = [x, y, z]; vynechaná vlastnost se dědí z předchozího bodu (viz js/sim/track.js).
export default {
  id: 'cukrova-vata', name: 'Obláčky z cukrové vaty', theme: 'vata', laps: 3,
  main: { closed: true, points: [
    { p: [-122, 10, 175], w: 20, surf: 'cookie', L: 'curb', R: 'curb', bank: 0 },           // start: rovinka po startovním ostrově
    { p: [-76, 10, 174], L: 'wall', R: 'wall' },                                            // zábradlí po obou stranách až za první most
    { p: [-35, 10.5, 166], w: 16, bridge: true },                                           // první most
    { p: [0, 12, 158] },
    { p: [35, 12.5, 152], w: 18, bridge: false, L: 'none', R: 'none' },                     // východní ostrov
    { p: [79, 13.5, 158], w: 20 },                                                          // vlevo odbočuje zahrada; dlouhý levý oblouk, stoupání
    { p: [128, 15, 165] },
    { p: [158, 16.2, 156] },
    { p: [178, 17.3, 134] },
    { p: [184, 19, 98] },                                                                   // návrat zahrady
    { p: [176, 21, 53], w: 18 },                                                            // rovně pokračuje jazyk k plachtění (vánek); esíčko vlevo a vpravo
    { p: [163, 21, 21] },
    { p: [135, 20, -2] },
    { p: [115, 19, -23], w: 15, bridge: true, L: 'wall' },                                  // druhý most: zábradlí na vnější straně pravé zatáčky
    { p: [108, 17.2, -49] },
    { p: [118, 15.6, -76], w: 18, bridge: false },                                          // severní ostrov
    { p: [147, 14.6, -93], w: 20, L: 'none' },
    { p: [186, 15.5, -95] },                                                                // zprava se vrací přistávací pruh; stoupavá levá smyčka
    { p: [209, 17.5, -112] },
    { p: [213, 19.5, -142] },
    { p: [195, 21.5, -170] },
    { p: [157, 23.5, -180] },
    { p: [110, 25.5, -168] },                                                               // nejvyšší místo; rovně pokračuje jazyk k plachtění (vichr)
    { p: [83, 25.5, -141], w: 18 },
    { p: [57, 24, -108], w: 15, bridge: true },                                             // třetí most: klesání, první půlka bez zábradlí
    { p: [32, 21.5, -80], L: 'wall' },                                                      // zábradlí na vnější straně pravé zatáčky
    { p: [4, 19, -65], w: 18, bridge: false, L: 'none' },                                   // prostřední ostrůvek
    { p: [-28, 18, -66] },
    { p: [-59, 17.5, -81], w: 15, bridge: true },                                           // čtvrtý most: rovný, bez zábradlí
    { p: [-91, 17, -106] },
    { p: [-118, 16.5, -136], w: 18, bridge: false },                                        // západní ostrov
    { p: [-150, 16, -150], w: 20 },                                                         // zprava se vrací přistávací pruh; levý oblouk
    { p: [-185, 15.5, -142] },
    { p: [-206, 15, -114], R: 'wall' },                                                     // zábradlí na vnější straně až do půlky pátého mostu
    { p: [-206, 14.5, -79], w: 18 },                                                        // rovně pokračuje lávka se skokem
    { p: [-185, 14, -47], w: 15, bridge: true },                                            // pátý most
    { p: [-144, 13.5, -24], R: 'none', L: 'wall' },                                         // zábradlí na vnější straně pravé zatáčky přes ostrůvek
    { p: [-119, 13.2, -6], w: 18, bridge: false },                                          // malý ostrůvek
    { p: [-106, 12.9, 22] },
    { p: [-118, 12.5, 50], w: 15, bridge: true },                                           // šestý most
    { p: [-152, 12, 69], L: 'none' },
    { p: [-195, 11.5, 87], w: 18, bridge: false },                                          // startovní ostrov, zleva se vrací lávka; levý oblouk
    { p: [-215, 11, 122], w: 20 },
    { p: [-207, 10.5, 158] },
    { p: [-173, 10, 177], L: 'curb', R: 'curb' },
  ] },
  // ai = [a, b]: pravděpodobnost, že cestu zvolí nejslabší a nejlepší počítačový jezdec
  branches: [
    { id: 'zahrada', ai: [0.45, 0.8], points: [
      { p: [58.5, 12.94, 154.6], w: 10, surf: 'cookie', L: 'none', R: 'none' },             // nájezd z hlavní trati před obloukem
      { p: [85, 13.5, 154] },
      { p: [112, 14.4, 146] },
      { p: [138, 15.6, 132] },
      { p: [161, 17, 115] },
      { p: [176, 18.4, 99] },
      { p: [182.7, 19.61, 84.3] },                                                          // návrat za obloukem
    ] },
    { id: 'vanek', ai: [0, 0.7], points: [
      { p: [176, 20.95, 53], w: 6, surf: 'cookie', L: 'none', R: 'none' },                  // jazyk rovně na sever
      { p: [175, 21.4, 29] },
      { p: [177, 21.8, 8] },
      { p: [179, 22.2, -8], gap: true, w: 16 },                                             // hrana: konec rampy, dál vede cesta jen vzduchem (stopa letu)
      { p: [181, 24.1, -28] },
      { p: [182, 18, -49] },                                                                // poslední bod mezery leží níž než let, aby pruh začínal rovně
      { p: [184, 16.5, -66], gap: false, w: 12 },                                           // přistávací pruh na severním ostrově: začíná už pod letem
      { p: [189, 15.6, -88] },
      { p: [201, 17, -110] },                                                               // návrat ve smyčce
    ] },
    { id: 'vichr', ai: [0, 0.7], points: [
      { p: [145.4, 24, -178.9], w: 6, surf: 'cookie', L: 'none', R: 'none' },               // nájezd souběžně s hlavní tratí, pak jazyk rovně na západ
      { p: [112, 25.1, -178.5] },
      { p: [86, 25.4, -177] },
      { p: [59, 25.6, -175.3] },
      { p: [33, 25.7, -173.2], gap: true, w: 16 },                                          // hrana: konec rampy, dál stopa letu
      { p: [10, 27.1, -171.4] },
      { p: [-14, 18.5, -169.4] },
      { p: [-38, 17.5, -167.5], gap: false, w: 12 },                                        // přistávací pruh na západním ostrově
      { p: [-81, 17, -164] },
      { p: [-119, 16.4, -158] },
      { p: [-150, 15.95, -150] },                                                           // návrat na začátku levého oblouku
    ] },
    { id: 'skok', ai: [0, 0.7], points: [
      { p: [-206, 14.45, -79], w: 6, surf: 'cookie', L: 'none', R: 'none' },                // rovně na jih z konce levého oblouku
      { p: [-205, 13.9, -47] },
      { p: [-203, 13.4, -21], bridge: true },                                               // lávka nad mraky, na ní rampa
      { p: [-202, 13, 0], gap: true },                                                      // mezera 7 m: skok
      { p: [-202, 12.5, 7], gap: false, w: 13 },                                             // širší dopadová plocha, o půl metru níž
      { p: [-199, 12.1, 53], w: 8 },
      { p: [-196, 11.7, 76], w: 6 },
      { p: [-195, 11.45, 87] },                                                             // návrat na startovním ostrově
    ] },
  ],
  terrain: { size: 680, res: 136, seed: 31, amp: 1.2, scale: 70, base: -12, lake: 0, hills: [
    // kopce po silnici (ostrovy) a pod mosty a mezerami (moře mraků); posledních dvanáct jsou vrcholky a rozšíření břehů
    { x: -122, z: 175, r: 32, h: 12.6 }, { x: -87, z: 175, r: 32, h: 5.8 }, { x: -62, z: 172, r: 22, h: 16.3 }, { x: -23, z: 163, r: 20, h: 3.8 },
    { x: 4, z: 157, r: 20, h: 3.4 }, { x: 40, z: 152, r: 22, h: 11.5 }, { x: 75, z: 157, r: 32, h: 18 }, { x: 110, z: 163, r: 32, h: 8.1 },
    { x: 145, z: 162, r: 32, h: 14.6 }, { x: 173, z: 143, r: 32, h: 15.9 }, { x: 184, z: 111, r: 32, h: 16.5 }, { x: 181, z: 76, r: 32, h: 16.4 },
    { x: 173, z: 43, r: 32, h: 15.5 }, { x: 155, z: 13, r: 32, h: 15.6 }, { x: 133, z: -3, r: 22, h: 22.5 }, { x: 110, z: -34, r: 20, h: 4 },
    { x: 110, z: -60, r: 20, h: -4.1 }, { x: 122, z: -80, r: 22, h: 22.3 }, { x: 152, z: -94, r: 32, h: 15.7 }, { x: 188, z: -96, r: 32, h: 8.3 },
    { x: 212, z: -119, r: 32, h: 19.6 }, { x: 209, z: -153, r: 32, h: 18.1 }, { x: 184, z: -176, r: 32, h: 19.2 }, { x: 150, z: -179, r: 32, h: 21 },
    { x: 116, z: -171, r: 32, h: 16 }, { x: 89, z: -149, r: 32, h: 16.3 }, { x: 73, z: -129, r: 22, h: 25.4 }, { x: 49, z: -98, r: 20, h: 3.2 },
    { x: 30, z: -79, r: 20, h: 2.6 }, { x: -1, z: -64, r: 22, h: 23.7 }, { x: -35, z: -68, r: 22, h: 26.3 }, { x: -68, z: -87, r: 20, h: 3 },
    { x: -90, z: -105, r: 20, h: 4.6 }, { x: -108, z: -126, r: 20, h: -6.8 }, { x: -125, z: -141, r: 22, h: 20.3 },
    { x: -158, z: -150, r: 32, h: 17.6 }, { x: -190, z: -139, r: 32, h: 13.3 }, { x: -207, z: -109, r: 32, h: 13.2 },
    { x: -204, z: -74, r: 32, h: 16.6 }, { x: -192, z: -54, r: 22, h: 6.6 }, { x: -170, z: -37, r: 20, h: -0.2 }, { x: -147, z: -26, r: 20, h: 4.1 },
    { x: -115, z: -1, r: 22, h: 20.7 }, { x: -106, z: 26, r: 22, h: 20.3 }, { x: -126, z: 56, r: 20, h: 3 }, { x: -150, z: 68, r: 20, h: 4.2 },
    { x: -176, z: 78, r: 20, h: -1.2 }, { x: -199, z: 91, r: 22, h: 16.7 }, { x: -215, z: 122, r: 32, h: 15.5 }, { x: -209, z: 155, r: 32, h: 10 },
    { x: -181, z: 175, r: 32, h: 13.1 }, { x: 124, z: 140, r: 32, h: 9.4 }, { x: 154, z: 121, r: 32, h: 1.1 }, { x: 176, z: 17, r: 22, h: 13.6 },
    { x: 180, z: -19, r: 20, h: 0.5 }, { x: 182, z: -45, r: 20, h: -1.4 }, { x: 185, z: -71, r: 22, h: 18.7 }, { x: 90, z: -177, r: 32, h: 17.4 },
    { x: 59, z: -175, r: 22, h: 25.8 }, { x: 21, z: -172, r: 20, h: 2.7 }, { x: -5, z: -170, r: 20, h: 3.4 }, { x: -43, z: -167, r: 22, h: 20.3 },
    { x: -77, z: -164, r: 32, h: 26.6 }, { x: -205, z: -41, r: 22, h: 15.8 }, { x: -202, z: -8, r: 20, h: 2.3 }, { x: -201, z: 18, r: 20, h: 3.8 },
    { x: -200, z: 44, r: 20, h: 4.1 }, { x: -162, z: 135, r: 34, h: 23.8 }, { x: 122, z: 78, r: 40, h: 40.6 }, { x: 157, z: -133, r: 28, h: 33 },
    { x: -160, z: -106, r: 30, h: 28.9 }, { x: -11, z: -38, r: 20, h: 25.9 }, { x: 238, z: 142, r: 26, h: 25.4 }, { x: 90, z: 195, r: 28, h: 16.8 },
    { x: -242, z: -128, r: 24, h: 20.1 }, { x: -104, z: 201, r: 28, h: 12.7 }, { x: -95, z: 142, r: 28, h: 16.1 }, { x: 40, z: 128, r: 20, h: 17 },
    { x: 42, z: 178, r: 20, h: 15.2 },
  ] },
  // háje cukrových hůlek uvnitř ostrovů, mimo dráhy letů a dopadové plochy
  forests: [
    { x: 128, z: 150, r: 12, n: 10, seed: 2 }, { x: 118, z: 100, r: 22, n: 24, seed: 3 }, { x: -160, z: 135, r: 22, n: 24, seed: 4 },
    { x: 165, z: -135, r: 20, n: 14, seed: 5 }, { x: -160, z: -108, r: 20, n: 14, seed: 6 }, { x: -12, z: -42, r: 14, n: 8, seed: 7 },
  ],
  objects: [
    { t: 'ramp', rib: 'vanek', s: 53.3, w: 6, len: 8, h: 1.6, glide: true },                // odraz k plachtění přes mezeru mezi ostrovy
    { t: 'ramp', rib: 'vichr', s: 104.6, w: 6, len: 8, h: 1.6, glide: true },
    { t: 'ramp', rib: 'skok', s: 73.1, w: 6, len: 6, h: 1.1 },                               // odraz přes mezeru v lávce
    // zrychlovací pásy: bezpečné uprostřed, riskantní na hraně mostů bez zábradlí
    { t: 'boost', s: 40, d: -4 },
    { t: 'boost', s: 592, d: 0 },                                                         // rovinka po severním ostrově
    { t: 'boost', s: 915, d: -6, w: 3 },                                                  // na levé hraně třetího mostu
    { t: 'boost', s: 1062, d: 6, w: 3 },                                                  // na pravé hraně čtvrtého mostu
    { t: 'boost', s: 1122, d: 0 },
    { t: 'boost', s: 1518, d: 3 },
    // řady krabic s předměty (js/sim/items.js)
    { t: 'items', s: 172 }, { t: 'items', s: 612 }, { t: 'items', s: 975 }, { t: 'items', s: 1535 },
    // rybičky: řady na ideální stopě a u hran mostů (riskantní)
    { t: 'fish', s: 30, d: 3 }, { t: 'fish', s: 110, d: 0 }, { t: 'fish', s: 230, d: 4 }, { t: 'fish', s: 330, d: -3 },
    { t: 'fish', s: 420, d: 2 }, { t: 'fish', s: 530, d: 0 }, { t: 'fish', s: 640, d: -3 }, { t: 'fish', s: 720, d: 4 },
    { t: 'fish', s: 800, d: -2 }, { t: 'fish', s: 905, d: -6, n: 4 }, { t: 'fish', s: 990, d: 0 }, { t: 'fish', s: 1052, d: 6, n: 4 },
    { t: 'fish', s: 1160, d: -3 }, { t: 'fish', s: 1230, d: 2 }, { t: 'fish', s: 1320, d: 0 }, { t: 'fish', s: 1395, d: 3 },
    { t: 'fish', s: 1460, d: 0 }, { t: 'fish', s: 1585, d: -4 }, { t: 'fish', s: 1645, d: 2 },
    // objekty na trati (js/sim/props.js); u startu, na mostech a na jazycích žádné nejsou, želé jen tam, kde je vedle silnice dost místa
    { t: 'jelly', s: 255, d: -3 }, { t: 'jelly', s: 292, d: 3 },                          // oblouk východního ostrova (zahrada je objíždí)
    { t: 'mallow', s: 440, d: 0, n: 3, form: 'row', gap: 2.2 },                           // před esíčkem
    { t: 'donut', s: 690, d: -7, d1: 7, period: 6 },                                      // kobliha se valí přes smyčku severního ostrova
    { t: 'cube', s: 834, d: -4 }, { t: 'cube', s: 858, d: 4 },                            // klesání ke třetímu mostu
    { t: 'walker', s: 1008, d: -6, d1: 6, period: 10, n: 3, form: 'line', gap: 3 },       // perníčci přecházejí prostřední ostrůvek
    { t: 'gumball', s: 1200, d: 3 }, { t: 'gumball', s: 1210, d: -2.5 },                  // západní ostrov: po nárazu se kutálí
    { t: 'mallow', s: 1560, d: 0, n: 6, form: 'tri' },                                    // kuželky v posledním oblouku
  ],
};
