// ---------- Čokoládová sopka ----------
// Sopka, ze které teče horká čokoláda (theme: 'sopka'). Okruh 1693 m, převýšení hlavní trati 25 m (start 3 m nad
// hladinou, vjezd do tunelu 28 m), s okrajem kráteru 34 m. Jede se proti směru hodinových ručiček: start na jižním
// úpatí, dlouhé stoupání po spirále vlevo kolem východního úbočí (poloměr 212 → 131 m), na severu úzká římsa se
// srázem vpravo, vlásenka vlevo na vyšší patro, po něm zpět k východu a vpravo do tunelu skrz sopku (114 m, klesá
// k jihu). Za jižním portálem serpentina (vlevo, vlásenka vpravo), klesání na širokou přistávací dráhu v ose letu
// z kráteru, dlouhý oblouk vlevo (poloměr 72 m) kolem čokoládového proudu a rovinka zpět na start.
// Běžná šířka 18–20 m (start 22, přistávací dráha 24), římsa 15 m, horní patro 16 m, tunel 13 m. Prvních 530 m okruhu
// je bez srázu; sráz (drop: true) má jen severní římsa a stezka ke kráteru. Zábradlí je na vnější straně horního patra.
// Souběžné cesty (branches):
//   úbočí  – široká cesta po vnitřní straně spirály, o 20 m kratší, se zrychlovacím pásem          (malé riziko, malý zisk)
//   kráter – úzká stezka z horního patra po východním úbočí, mostem vysoko nad tunelem na jižní okraj kráteru
//            (37 m); z ostruhy rampa a plachtění 190 m na přistávací dráhu, vynechá tunel i serpentinu
//                                                                                                 (velké riziko, velký zisk)
//   skok   – lávka napříč dlouhým obloukem: klopený nájezd, rampa a skok přes 10 m širokou mezeru nad proudem;
//            dopadová plocha je rovná, 8 m široká a 36 m dlouhá                                    (velké riziko, velký zisk)
// Riskantní stopa vede i po hlavní trati: zrychlovací pás na hraně severní římsy.
// Hladina terrain.lake je horká čokoláda v korytě proudu uvnitř oblouku (řada záporných kopců); pád z lávky nebo
// krátký skok vrací auto na hlavní trať. Body cesty kráter za hranou jsou ideální stopa letu: dolet nezávisí na
// rychlostní třídě (188–191 m), dráha začíná už pod letem, aby na ni dosedlo i auto, které letí střemhlav.
// Zvláštnosti motoru, kterým se data přizpůsobila:
//   – tunel není pod zemí: silnice pod terénem (bridge: true) auto na portálu vynese na terén, proto je tunel průkop
//     (terén se k silnici přizpůsobí) se stěnami a klenbou tunelu; stezka ke kráteru ho přechází mostem,
//   – hladina je jen jedna, takže jezírko v kráteru je prohlubeň v terénu (záporný kopec) bez hladiny; auto z ní vyjede,
//   – zdatný počítačový jezdec projíždí oblouky úzké cesty asi o 5 % rychleji, než dovolí zatáčení, a vynese ho to
//     o 2–3 m ven; nájezdový oblouk lávky proto leží na zemi (ne na mostě) a lávka začíná až 14 m před rampou,
//   – zrychlovací pás na odbočce funguje jen mimo překryv s hlavní tratí; rybičky a objekty jdou klást jen na hlavní trať.
// Čísla bodů spočítal pomocný skript (spirála, oblouky, osa letu, koryto proudu); ručně se ladí šířky, okraje a objekty.
// Body: p = [x, y, z]; vynechaná vlastnost se dědí z předchozího bodu (viz js/sim/track.js).
export default {
  id: 'cokoladova-sopka', clear: [[156, 226, 52]], name: 'Čokoládová sopka', theme: 'sopka', laps: 3,
  main: { closed: true, points: [
    { p: [-112, 3, 261.6], w: 22, surf: 'cookie', L: 'curb', R: 'curb', bank: 0 },                // start na jižním úpatí
    { p: [-55, 3, 236] },
    { p: [0, 3, 218], w: 20, L: 'none', R: 'none' },
    { p: [36.8, 3, 208.8], L: 'wall', R: 'wall' },                                                                      // začátek spirály: stoupání po úbočí vlevo kolem sopky
    { p: [100.7, 5.6, 174.4], L: 'none', R: 'none' },
    { p: [146.1, 8.1, 122.6] },                                                                   // vlevo odbočuje úbočí
    { p: [169.3, 10.7, 61.6] },
    { p: [169.5, 13.2, 0] },
    { p: [149.3, 15.8, -54.4], w: 18 },                                                           // návrat úbočí
    { p: [117.7, 18.1, -92], w: 15, drop: true },                                                 // severní římsa: vpravo sráz bez zábradlí
    { p: [78.2, 20.4, -115.9] },
    { p: [38.2, 22.6, -125.1], w: 18, drop: false },
    { p: [18.1, 23.1, -128.7], w: 20 },
    { p: [-0.4, 23.6, -123.9] },
    { p: [-10.1, 24, -107.5] },                                                                   // vlásenka vlevo: obrat zpět po vyšším patře
    { p: [-5.4, 24.5, -88.9] },
    { p: [11.1, 25, -79.2], w: 16, L: 'wall' },                                                   // horní římsa: vlevo zábradlí
    { p: [31.3, 25.7, -73.6] },                                                                   // vlevo odbočuje stezka ke kráteru
    { p: [41.2, 26.1, -68.6] },
    { p: [50.3, 26.4, -62.2] },
    { p: [57.9, 27.5, -52.7] },
    { p: [60.7, 27.8, -40.9], w: 14 },                                                            // vpravo k severnímu portálu
    { p: [58.3, 28, -29], w: 13, L: 'wall', R: 'wall', deco: 'tunnel' },                          // tunel skrz sopku: nejvyšší místo hlavní trati, klesá k jihu
    { p: [42.8, 26.5, 5.7] },
    { p: [27.4, 25, 40.4] },
    { p: [11.9, 23.5, 75.1] },                                                                    // jižní portál
    { p: [3.8, 22.2, 93.4], w: 18, L: 'none', R: 'none', deco: '' },
    { p: [1.8, 21.4, 111.3], w: 20 },                                                             // serpentina: vlevo
    { p: [10.4, 20.5, 127.2] },
    { p: [22.1, 20.1, 142.6] },
    { p: [22.6, 19.7, 154.1] },
    { p: [17.5, 19.3, 164.4] },                                                                   // vlásenka vpravo
    { p: [8, 18.8, 170.9] },
    { p: [-3.5, 18.4, 172] },
    { p: [-14, 18, 167.4], w: 18 },
    { p: [-31.9, 17.7, 153.5] },
    { p: [-58.6, 17.2, 132.5] },                                                                  // klesání pod stopou letu z kráteru
    { p: [-85.4, 16.6, 111.6] },
    { p: [-103.3, 16.3, 97.7], w: 20 },
    { p: [-114.6, 16.1, 91.5] },
    { p: [-127.2, 15.8, 89.2], w: 24 },
    { p: [-139.9, 15.5, 91] },                                                                    // přistávací dráha: široká, rovná, v ose letu
    { p: [-174, 13.4, 101.8] },
    { p: [-222.3, 10.4, 117] },                                                                   // vlevo odbočuje lávka se skokem
    { p: [-276.2, 7, 134], w: 20 },                                                               // konec dráhy
    { p: [-309.7, 6.5, 156.4], w: 18 },
    { p: [-325.9, 6, 193.3] },                                                                    // dlouhý oblouk vlevo kolem čokoládového proudu
    { p: [-319.8, 5.5, 233.1] },
    { p: [-293.2, 5, 263.4] },
    { p: [-254.5, 4.5, 274.6], w: 20 },                                                           // návrat lávky
    { p: [-179.5, 3.5, 271.6], L: 'curb', R: 'curb' },
  ] },
  // ai = [a, b]: pravděpodobnost, že cestu zvolí nejslabší a nejlepší počítačový jezdec
  branches: [
    { id: 'uboci', ai: [0.45, 0.8], points: [
      { p: [109.2, 6.1, 161.9], w: 10, surf: 'cookie', L: 'none', R: 'none' },                    // nájezd z vnitřní strany spirály
      { p: [130.8, 7.5, 135.4] },
      { p: [139.4, 8.9, 101.3] },
      { p: [145, 10.3, 70.7] },
      { p: [150.6, 12.2, 29.3] },
      { p: [145.1, 14.2, -10.1] },
      { p: [141.5, 15.3, -35.3] },
      { p: [138, 16.4, -61.5] },
      { p: [122.3, 17.7, -82.5] },
    ] },
    { id: 'krater', ai: [0, 0.7], points: [
      { p: [34.2, 25.8, -73.4], w: 6, surf: 'cookie', L: 'none', R: 'none', drop: true },         // odbočuje vlevo z horní římsy
      { p: [53.4, 27.1, -63.6] },
      { p: [68.8, 28.4, -46.4] },
      { p: [78.9, 29.8, -25.6] },                                                                 // po úbočí nad severním portálem
      { p: [78, 31.2, -2.7] },
      { p: [69.7, 32.4, 17.4] },
      { p: [56.9, 33.6, 32.9] },
      { p: [44, 34.7, 45], bridge: true },                                                        // most vysoko nad tunelem
      { p: [22, 36, 48] },
      { p: [0, 37, 49.5], bridge: false },                                                        // jižní okraj kráteru: vpravo jezírko horké čokolády
      { p: [-16.7, 37, 52.2] },                                                                   // ostruha ven z kráteru, na ní rampa
      { p: [-32, 37, 57], gap: true },                                                            // hrana: dál vede cesta jen vzduchem (ideální stopa letu a dojezdu)
      { p: [-60.6, 36.3, 66] },
      { p: [-89.2, 31.3, 75] },
      { p: [-117.8, 26.3, 84.1] },
      { p: [-146.4, 21.3, 93.1] },
      { p: [-175.1, 16.3, 102.1] },
      { p: [-208.4, 11.3, 112.6] },
      { p: [-222.7, 10.4, 117.1] },                                                               // dosednutí na přistávací dráhu
    ] },
    { id: 'skok', ai: [0, 0.7], points: [
      { p: [-241.5, 9.2, 124.1], w: 6, surf: 'cookie', L: 'none', R: 'none' },                    // odbočuje vlevo z konce přistávací dráhy
      { p: [-260.7, 8.4, 135.9], bank: -0.1 },                                                    // klopený levý oblouk
      { p: [-271.9, 7.7, 155.4] },
      { p: [-272.6, 7, 177.9], bank: 0 },
      { p: [-269.6, 6.6, 191.6], bridge: true },                                                  // lávka nad proudem, na ní rampa
      { p: [-266.5, 6.2, 205.3], gap: true },                                                     // mezera 10 m: skok přes proud
      { p: [-264.4, 5.9, 215], gap: false, w: 13 },                                                // širší dopadová plocha
      { p: [-258.7, 5.1, 240.4], w: 8, bridge: false },
      { p: [-256.6, 4.8, 250.2], w: 6 },
      { p: [-248.2, 4.7, 263.7] },
      { p: [-230.1, 4.1, 269] },                                                                  // návrat za obloukem
    ] },
  ],
  terrain: { size: 720, res: 144, seed: 31, amp: 1.2, scale: 70, base: 3, lake: 0, hills: [
    // sopka: široký kužel, strmější vrchol a kráter
    { x: 0, z: 0, r: 170, h: 15 }, { x: 0, z: 0, r: 95, h: 30 }, { x: -20, z: 13, r: 24, h: -13 },
    // úbočí pod horními patry (sever) a pod serpentinou (jih)
    { x: 20, z: -125, r: 60, h: 6 }, { x: 90, z: -95, r: 50, h: 4 }, { x: -10, z: 140, r: 45, h: 5 }, { x: -90, z: 100, r: 45, h: 4 }, { x: -200, z: 105, r: 60, h: 5 },
    // pahorky v krajině dál od trati, aby okolí nebylo ploché
    { x: -290, z: -230, r: 60, h: 14 }, { x: -60, z: -290, r: 60, h: 12 }, { x: 220, z: -250, r: 70, h: 16 }, { x: 300, z: 20, r: 50, h: 10 },
    { x: 280, z: 260, r: 60, h: 14 }, { x: 80, z: 300, r: 50, h: 9 }, { x: -310, z: 40, r: 45, h: 9 },
    // koryto čokoládového proudu uvnitř oblouku (záporné kopce po 12 m): teče od úpatí sopky k západu
    { x: -191.1, z: 186.7, r: 10, h: -11 }, { x: -202.5, z: 190.3, r: 10, h: -11 }, { x: -214, z: 193.9, r: 10, h: -11 }, { x: -225.4, z: 197.5, r: 10, h: -11 }, { x: -236.8, z: 201.1, r: 10, h: -11 }, { x: -248.3, z: 204.7, r: 10, h: -11 }, { x: -259.7, z: 208.3, r: 10, h: -11 }, { x: -271.2, z: 212, r: 10, h: -11 }, { x: -282.6, z: 215.6, r: 10, h: -11 },
  ] },
  forests: [
    { x: 262, z: 30, r: 30, n: 40, seed: 2 }, { x: 205, z: -185, r: 30, n: 40, seed: 3 }, { x: -70, z: -235, r: 30, n: 40, seed: 4 }, { x: -215, z: -90, r: 28, n: 35, seed: 5 },
    { x: 30, z: 305, r: 26, n: 30, seed: 6 }, { x: 205, z: 215, r: 28, n: 35, seed: 7 }, { x: -150, z: 20, r: 22, n: 25, seed: 8 }, { x: -300, z: -5, r: 24, n: 30, seed: 9 },
  ],
  objects: [
    { t: 'ramp', rib: 'krater', s: 220.6, w: 6, len: 8, h: 1.6, glide: true },                  // odraz z ostruhy na okraji kráteru: plachtění
    { t: 'ramp', rib: 'skok', s: 90.1, w: 6, len: 6, h: 1.3 },                                  // odraz přes mezeru v lávce nad proudem
    // zrychlovací pásy: bezpečné uprostřed, riskantní na hraně severní římsy (počítačoví jezdci se hraně vyhýbají)
    { t: 'boost', s: 70, d: 4 }, { t: 'boost', s: 576, d: 5.5, w: 3 }, { t: 'boost', s: 1227, d: 6 }, { t: 'boost', s: 1624, d: -4 },
    { t: 'boost', rib: 'uboci', s: 130, d: 0, w: 5 },                                           // na úbočí
    // řady krabic s předměty (js/sim/items.js)
    { t: 'items', s: 205 }, { t: 'items', s: 639 }, { t: 'items', s: 1120 }, { t: 'items', s: 1480 },
    // rybičky: řady na ideální stopě a u hrany římsy (riskantní)
    { t: 'fish', s: 35, d: -3 }, { t: 'fish', s: 150, d: 3 }, { t: 'fish', s: 300, d: 5 }, { t: 'fish', s: 420, d: -4 }, { t: 'fish', s: 546, d: 5.5, n: 4 }, { t: 'fish', s: 596, d: -3 },
    { t: 'fish', s: 713, d: -4 }, { t: 'fish', s: 832, d: 0, n: 6 }, { t: 'fish', s: 971, d: -4 }, { t: 'fish', s: 1065, d: 3 }, { t: 'fish', s: 1145, d: -3 },
    { t: 'fish', s: 1262, d: -5 }, { t: 'fish', s: 1385, d: -4 }, { t: 'fish', s: 1455, d: 3 }, { t: 'fish', s: 1569, d: 4 }, { t: 'fish', s: 1649, d: 0 },
    // objekty na trati (js/sim/props.js); u startu, na římse, v tunelu, ve vlásenkách a na přistávací dráze žádné nejsou
    { t: 'mallow', s: 128, d: 0, n: 3, form: 'row', gap: 2.4 },                                 // za startovní rovinkou
    { t: 'cube', s: 335, d: 4.5 }, { t: 'cube', s: 362, d: -3 }, { t: 'cube', s: 390, d: 2.5 }, // slalom na stoupání (souběžná cesta úbočí je volná)
    { t: 'gumball', s: 462, d: -2.5 }, { t: 'gumball', s: 471, d: 3 },                          // po nárazu se kutálí z kopce
    { t: 'jelly', s: 1077, d: -4 }, { t: 'jelly', s: 1087, d: 4 },                              // želé za vlásenkou
    { t: 'donut', s: 1155, d: -6, d1: 6, period: 6 },                                           // kobliha se valí přes klesání k dráze
    { t: 'mallow', s: 1415, d: 0, n: 6, form: 'tri' },                                          // kuželky v dlouhém oblouku
    { t: 'walker', s: 1495, d: -6, d1: 6, period: 10, n: 3, form: 'line', gap: 3 },             // perníčci přecházejí před koncem oblouku
  ],
};
