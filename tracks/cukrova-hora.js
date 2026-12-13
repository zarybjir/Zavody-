// ---------- Cukrová hora ----------
// Trať č. 4 (docs/NAVRH.md, oddíl 4): stoupání ve spirále okolo cukrové hory, z vrcholu skok a dlouhé plachtění dolů.
// Spirála má 1,5 otáčky (poloměr 148 → 62 m, každá otáčka leží uvnitř předchozí) a zatáčí stále vpravo: hora je
// vpravo, vlevo je sráz. Vnější hranu hlídá stěna, jen dvě místa jsou otevřená (pád na nižší patro = návrat na trať).
// Dole je sušenka, od poloviny stoupání ledová poleva. Na vrcholu vede ostruha ven z hory a končí plachtící rampou
// přes celou šířku. Body v mezeře jsou ideální stopa letu: rovně přes spodní patro spirály a pak obloukem vpravo
// nad přistávací dráhu na úpatí. Dolet určuje tvar letu (klouzavost 6 : 1), ne rychlostní třída: běžný let dosedá
// asi 140–155 m za začátkem dráhy; dráha začíná už pod letem, aby na ni dosedlo i auto, které letí střemhlav.
// Dvě pravidla, která hlídá stavba trati (plynou z návratu na trať, viz SKIP v js/sim/track.js a rescue v kart.js):
//   – let smí křížit jinou část silnice jen do 120 m za rampou (auto, které tam spadne na spodní patro, se vrací
//     před rampu); dál už pod stopou letu smí být jen terén a přistávací dráha,
//   – terén mezi spodním patrem a přistávací dráhou musí být sjízdný a krátký (počítačový jezdec žádá o návrat
//     po 6 s mimo silnici; z delšího úseku by se vracel stále na stejné místo).
// Souběžné cesty (branches):
//   soutěska – průkop úbočím po vnitřní straně první otáčky, se stěnami a zrychlovacími pásy   (malé riziko, malý zisk)
//   římsa    – úzký ledový pruh výš ve svahu uvnitř druhé otáčky, bez zábradlí, o 60 m kratší  (velké riziko, velký zisk)
// Čísla bodů spočítal pomocný skript (spirála, tvar letu); ručně se ladí šířky, okraje a objekty.
// Body: p = [x, y, z]; vynechaná vlastnost se dědí z předchozího bodu (viz js/sim/track.js).
export default {
  id: 'cukrova-hora', clear: [[1636, 1704, 52]], name: 'Cukrová hora', laps: 3,
  main: { closed: true, points: [
    { p: [-65, 2, 138], w: 24, surf: 'cookie', L: 'curb', R: 'curb', bank: 0 },             // start na úpatí, začátek spirály
    { p: [-136.6, 5.3, 114], w: 22, L: 'wall', R: 'none', bank: 0.05 },                     // vnější stěna (vlevo), vpravo svah hory
    { p: [-184.9, 8.4, 59.2] },
    { p: [-198.7, 11.5, -10], w: 20 },
    { p: [-176.6, 14.4, -74.4] },
    { p: [-127.1, 17.2, -117.5], w: 18, L: 'none', drop: true },                            // otevřená hrana nad úpatím
    { p: [-65, 19.9, -129.3], w: 20, L: 'wall', drop: false },
    { p: [-7.7, 22.6, -109.2] },
    { p: [30.1, 25.1, -64.9], w: 22, surf: 'ice', bank: 0.07 },                             // ledová poleva: nízká přilnavost až na vrchol
    { p: [40, 27.5, -10] },
    { p: [21.8, 29.8, 40.1], w: 18 },
    { p: [-17.3, 32, 72.7], w: 16, L: 'none', drop: true },                                 // úzké místo bez zábradlí nad spodním patrem
    { p: [-65, 34, 80.7], w: 18, L: 'wall', drop: false },
    { p: [-107.9, 36, 64.4] },
    { p: [-135.2, 37.9, 30.6], w: 22 },
    { p: [-141.3, 39.7, -10] },
    { p: [-127, 41.3, -45.8], w: 18, bank: 0.04 },
    { p: [-98.4, 42.9, -67.8], w: 16, bank: 0, R: 'wall' },                                 // brána před vrcholem
    { p: [-65, 44.3, -72] },                                                                // vrchol: ostruha ven z hory
    { p: [-41.1, 46.3, -74.6] },
    { p: [-17.7, 47, -79.9], gap: true, L: 'none', R: 'none' },                             // hrana: konec rampy, dál vede cesta jen vzduchem (ideální stopa letu)
    { p: [13.5, 47.1, -86.9], w: 20 },
    { p: [44.7, 41.3, -93.8] },                                                             // nad spodním patrem spirály
    { p: [76, 36.3, -100.8] },
    { p: [104.7, 8, -104.4] },                                                              // poslední bod mezery leží níž než let, aby dráha začínala rovně
    { p: [129.6, 3, -103], gap: false, w: 30, surf: 'cookie', L: 'curb', R: 'curb' },       // přistávací dráha na úpatí: začíná už pod letem
    { p: [173.5, 3, -89.7] },
    { p: [211.3, 3, -63.8] },
    { p: [239.6, 3, -27.8] },                                                               // sem dosedá běžný let
    { p: [253.7, 3, 7], w: 26 },                                                            // konec přistávací dráhy
    { p: [250.5, 2.8, 77.2], w: 20, L: 'none', R: 'none' },                                 // zatáčka cukrovým lesem
    { p: [207.7, 2.5, 132.9] },
    { p: [140.6, 2.3, 154] },
    { p: [96.6, 2.16, 155.0], w: 18.67, L: 'wall', R: 'wall' },   // průjezd stavbou: stěny drží auta na vozovce
    { p: [74.8, 2.1, 153], w: 18 },                                                         // šikana
    { p: [33.4, 2.02, 145.1], w: 20.47, L: 'none', R: 'none' },   // konec průjezdu stavbou
    { p: [9, 2, 141], w: 22 },
  ] },
  // ai = [a, b]: pravděpodobnost, že cestu zvolí nejslabší a nejlepší počítačový jezdec
  branches: [
    { id: 'souteska', ai: [0.45, 0.8], points: [
      { p: [-191.4, 9.9, 25.1], w: 10, surf: 'cookie', L: 'none', R: 'none' },              // nájezd z vnitřní strany první otáčky
      { p: [-189.3, 10.8, 3] },
      { p: [-180.4, 11.7, -17.2] },
      { p: [-173.7, 12.6, -35.4], L: 'wall', R: 'wall', deco: 'tunnel' },                   // průkop: vysoké ledové stěny
      { p: [-166.5, 13.5, -52.4] },
      { p: [-156.8, 14.5, -67.9] },
      { p: [-144.8, 15.4, -81.3], L: 'none', R: 'none', deco: '' },
      { p: [-132.5, 16.3, -94.3] },
      { p: [-120.6, 17.3, -109.9] },
      { p: [-104.3, 18.2, -120.7] },
    ] },
    { id: 'rimsa', ai: [0, 0.7], points: [
      { p: [8.9, 23.7, -88], w: 6, surf: 'cookie', L: 'none', R: 'none', drop: true },      // nájezd z vnitřní strany těsně před polevou
      { p: [19, 26.3, -63.4], surf: 'ice' },
      { p: [17.3, 30.3, -37.3] },
      { p: [12.6, 33.1, -15.7] },
      { p: [9.3, 34.2, 2.9] },
      { p: [1.9, 35.3, 19.7] },
      { p: [-9.2, 36.4, 33.7] },                                                            // nejvyšší místo: pád vlevo = skluz po svahu zpět na hlavní trať
      { p: [-22.9, 37.4, 44.3] },
      { p: [-38.3, 38.4, 50.8] },
      { p: [-54.3, 39.4, 53.3] },
      { p: [-69.9, 40.3, 51.9] },
      { p: [-86.2, 39.5, 53] },
      { p: [-105.5, 37.7, 53] },
      { p: [-122, 37.1, 43.5] },
    ] },
  ],
  terrain: { size: 640, res: 128, seed: 11, amp: 1.5, scale: 70, hills: [
    { x: -65, z: -10, r: 100, h: 62 },      // Cukrová hora: kopule, po které stoupá spirála
    { x: -65, z: -10, r: 36, h: 26 },       // špička nad vrcholovou římsou
    // pahorky v krajině dál od trati, aby okolí nebylo ploché
    { x: -275, z: -250, r: 60, h: 18 }, { x: 10, z: -280, r: 50, h: 12 }, { x: 255, z: -235, r: 70, h: 22 }, { x: 318, z: -60, r: 36, h: 10 },
    { x: -295, z: 160, r: 60, h: 16 }, { x: -110, z: 285, r: 65, h: 14 }, { x: 160, z: 295, r: 60, h: 18 }, { x: 300, z: 250, r: 50, h: 12 },
  ] },
  forests: [
    { x: 85, z: 45, r: 34, n: 45, seed: 2 }, { x: 40, z: 190, r: 28, n: 40, seed: 3 }, { x: 140, z: 185, r: 24, n: 30, seed: 4 }, { x: 240, z: 110, r: 24, n: 30, seed: 5 },
    { x: -270, z: 50, r: 30, n: 40, seed: 6 }, { x: -125, z: -200, r: 30, n: 40, seed: 7 }, { x: -150, z: 190, r: 26, n: 35, seed: 8 }, { x: 135, z: -160, r: 30, n: 40, seed: 9 },
  ],
  objects: [
    { t: 'ramp', s: 1031.1, w: 16, len: 10, h: 1.6, glide: true },
    // zrychlovací pásy: bezpečné uprostřed, riskantní u otevřené hrany (počítačoví jezdci se hraně vyhýbají)
    { t: 'boost', s: 120, d: 3 },
    { t: 'boost', s: 385, d: -6, w: 3 },                                                  // na hraně nad úpatím
    { t: 'boost', s: 728, d: -5, w: 3 },                                                  // na hraně ledové římsy
    { t: 'boost', s: 992, d: 0 },                                                         // rozjezd na rampu
    { t: 'boost', s: 1600, d: 0 },
    { t: 'boost', rib: 'souteska', s: 55, d: 0, w: 5 }, { t: 'boost', rib: 'souteska', s: 110, d: 0, w: 5 },   // v soutěsce
    // řady krabic s předměty (js/sim/items.js)
    { t: 'items', s: 250 }, { t: 'items', s: 620 }, { t: 'items', s: 1376 }, { t: 'items', s: 1690 },
    // rybičky: řady na ideální stopě, u hran (riskantní) a ve vzduchu na stopě letu
    { t: 'fish', s: 40, d: -3 }, { t: 'fish', s: 180, d: 5 }, { t: 'fish', s: 330, d: 4 }, { t: 'fish', s: 380, d: -6, n: 4 },
    { t: 'fish', s: 500, d: 3 }, { t: 'fish', s: 690, d: 4 }, { t: 'fish', s: 722, d: -5, n: 4 }, { t: 'fish', s: 900, d: 5 },
    { t: 'fish', s: 1062, d: 0, n: 5, gap: 11 },                                           // ve vzduchu
    { t: 'fish', s: 1440, d: 3 }, { t: 'fish', s: 1560, d: -2 }, { t: 'fish', s: 1740, d: 0 },
    // objekty na trati (js/sim/props.js); před rampou a na přistávací dráze žádné nejsou
    { t: 'cube', s: 190, d: -4 }, { t: 'cube', s: 215, d: 3 }, { t: 'cube', s: 240, d: -1 }, { t: 'cube', s: 270, d: 5 },   // slalom do kopce
    { t: 'gumball', s: 455, d: -2 }, { t: 'gumball', s: 463, d: 3.5 },                    // po nárazu se kutálí z kopce
    { t: 'jelly', s: 560, d: -5 }, { t: 'jelly', s: 585, d: 4 },                          // želé na začátku polevy
    { t: 'donut', s: 872, d: -8, d1: 8, period: 6 },                                      // kobliha se valí přes širokou část polevy
    { t: 'mallow', s: 1470, d: 0, n: 6, form: 'tri' },                                    // kuželky za přistávací dráhou
    { t: 'cube', s: 1535, d: -5 }, { t: 'cube', s: 1570, d: 4 },                          // před šikanou
    { t: 'walker', s: 1625, d: -7, d1: 7, period: 10, n: 3, form: 'line', gap: 3 },       // perníčci přecházejí trať
  ],
};
