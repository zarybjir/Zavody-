// ---------- Konstanty jízdního modelu ----------
// Jediná tabulka: [klíč, výchozí hodnota, nejmenší, největší, popis]. Z ní vzniká objekt TUNE i posuvníky
// ve vývojovém panelu (?dev=1). Ladí se na zařízení; sem se přepisuje až výsledek.
export const TUNE_DEF = [
  // motor a rychlost
  ['vMax', 26, 10, 45, 'maximální rychlost dětské třídy (m/s)'],
  ['accel', 20, 5, 50, 'zrychlení ve stoje, dětská třída (m/s²)'],
  ['brake', 24, 10, 60, 'brzdění (m/s²)'],
  ['vRev', 8, 2, 15, 'rychlost zpátečky (m/s)'],
  ['accelRev', 10, 3, 30, 'zrychlení zpátečky (m/s²)'],
  ['coast', 0.35, 0, 2, 'zpomalování bez plynu (1/s)'],
  ['over', 2, 0.3, 6, 'návrat nad max. rychlostí (1/s)'],
  ['slope', 0.6, 0, 1.5, 'vliv svahu na rychlost'],
  ['steep', 0.8, 0.5, 1, 'strmý svah: od tohoto sklonu auto ztrácí tah (kosinus úhlu)'],
  // zatáčení a přilnavost
  ['steerRate', 9, 2, 20, 'rychlost natočení řízení (1/s)'],
  ['turnLow', 2.4, 1, 4, 'zatáčení v pomalé jízdě (rad/s)'],
  ['turnHigh', 1.3, 0.5, 3, 'zatáčení v plné rychlosti (rad/s)'],
  ['turnMin', 4, 1, 10, 'rychlost pro plné zatáčení (m/s)'],
  // nad rychlostí dětské třídy zatáčení slábne (auto je nedotáčivé): zatáčku pak projede jen s přibrzděním nebo driftem
  ['turnFade', 1.15, 0, 4, 'slábnutí zatáčení nad rychlostí dětské třídy (mocnina; 0 = žádné)'],
  ['easyTurn', 1.7, 1, 3, 'citlivé zatáčení (asistence): nejmenší rychlost zatáčení v každé rychlosti (rad/s)'],
  ['assistMaxDev', 0.9, 0.3, 1.5, 'držení na trati: největší odchylka od směru trati (rad), u okraje méně'],
  ['assistRev', 2.5, 0, 10, 'držení na trati: největší rychlost dozadu (m/s)'],
  ['grip', 12, 2, 30, 'přilnavost (1/s)'],
  ['keep', 0.9, 0, 1, 'zachování rychlosti v zatáčce'],
  // drift a mini-turbo
  ['driftMinSpeed', 12, 4, 25, 'nejmenší rychlost pro drift (m/s)'],
  ['driftCancel', 8, 2, 20, 'rychlost, pod kterou drift skončí (m/s)'],
  ['driftGrip', 5, 1, 12, 'přilnavost v driftu (1/s)'],
  ['driftMin', 0.38, 0.2, 2, 'drift – povolený oblouk (rad/s)'],
  ['driftMax', 1.62, 1, 4, 'drift – utažený oblouk (rad/s)'],
  ['driftFade', 0.55, 0, 2, 'slábnutí smyku s rychlostí (mocnina)'],
  ['mt1', 0.75, 0.2, 2, 'mini-turbo 1 – nabití (s)'],
  ['mt2', 1.4, 0.5, 3, 'mini-turbo 2 – nabití (s)'],
  ['mt3', 2.4, 1, 5, 'mini-turbo 3 – nabití (s)'],
  ['mtBoost1', 0.38, 0.1, 2, 'mini-turbo 1 – délka zrychlení (s)'],
  ['mtBoost2', 0.8, 0.2, 3, 'mini-turbo 2 – délka zrychlení (s)'],
  ['mtBoost3', 1.3, 0.3, 4, 'mini-turbo 3 – délka zrychlení (s)'],
  // zrychlení (boost)
  ['boostSpeed', 0.25, 0.05, 0.8, 'zrychlení – přídavek k max. rychlosti'],
  ['boostAccel', 2.5, 1, 6, 'zrychlení – násobek tahu motoru'],
  ['padBoost', 1.2, 0.3, 3, 'zrychlovací pás – délka (s)'],
  ['trickBoost', 0.7, 0.2, 2, 'trik na rampě – délka zrychlení (s)'],
  ['trickWin', 0.35, 0.1, 1, 'trik – okno pro stisk před odrazem (s)'],
  // vzduch
  ['gravity', 28, 10, 50, 'gravitace (m/s²)'],
  ['airTurn', 1.0, 0, 3, 'otáčení ve vzduchu (rad/s)'],
  ['airDrag', 0.05, 0, 0.5, 'odpor ve vzduchu (1/s)'],
  // plachtění po odrazu z rampy před propastí: dráha letu je daná tvarem (sklonem), ne časem, takže dolet nezávisí
  // na rychlostní třídě
  ['glideRatio', 6, 2, 15, 'plachtění – klouzavost (m dopředu na 1 m klesání)'],
  ['glideEase', 10, 2, 30, 'plachtění – vzdálenost, na které se dráha srovná do klouzavého sklonu (m)'],
  ['glideDive', 3.5, 1, 8, 'plachtění – kolikrát strměji auto klesá při brzdě'],
  ['glideTurn', 1.1, 0.2, 3, 'plachtění – zatáčení (rad/s)'],
  ['glideMin', 10, 0, 30, 'plachtění – nejmenší rychlost při odrazu (m/s)'],
  ['glideAccel', 2.5, 0, 10, 'plachtění – zrychlení za letu s plynem (m/s²)'],
  ['glideSpeed', 1.15, 0.5, 2, 'plachtění – nejvyšší rychlost za letu (násobek max. rychlosti)'],
  ['launch', 2.5, 0.5, 8, 'odlepení na horizontu (m/s)'],
  ['snap', 0.3, 0.05, 1, 'přichycení k zemi (m)'],
  ['stepUp', 0.6, 0.2, 1.5, 'nejvyšší schod (m)'],
  // srážky
  ['radius', 0.8, 0.4, 1.5, 'poloměr auta (m)'],
  ['kartR', 1.2, 0.6, 2, 'poloměr auta pro srážky aut mezi sebou (m); odpovídá kreslené velikosti auta'],
  ['wallBounce', 0.2, 0, 1, 'odraz od stěny'],
  ['wallFric', 0.3, 0, 1, 'ztráta rychlosti o stěnu'],
  ['wallAlign', 6, 0, 20, 'srovnání auta podél stěny (1/s)'],
  ['wallH', 1.2, 0.5, 3, 'výška stěny (m)'],
  // závod
  ['rescueT', 1, 0, 3, 'stání po návratu na trať (s)'],
  ['kartBounce', 0.3, 0, 1, 'odraz při srážce aut'],
];
const defaults = Object.fromEntries(TUNE_DEF.map((r) => [r[0], r[1]]));
export const TUNE = { ...defaults };

// Profil patří jednomu závodu. Původní tabulku nemění ani načtení záznamu.
export function raceTune(handling) {
  if (handling !== 'sport') return TUNE;
  return { ...defaults, sport: true, steerRate: 14, returnRate: 19, turnFade: .72,
    grip: 14, driftGrip: 6, driftMin: .08, driftFade: .43, mt1: .55, mtBoost1: .45,
    spinDuration: .7 };
}

// ---------- Rychlostní třídy ----------
// Třída násobí maximální rychlost a zrychlení; zatáčení a brzdy zůstávají, takže ve vyšší třídě už zatáčky nejdou
// projet naplno a je potřeba brzdit nebo driftovat. Jedna trať tak dává čtyři obtížnosti.
export const CLASSES = [
  { id: 'detska', name: 'dětská', speed: 1, accel: 1 },
  { id: 'stredni', name: 'střední', speed: 1.25, accel: 1.15 },
  { id: 'rychla', name: 'rychlá', speed: 1.5, accel: 1.3 },
  { id: 'zavodni', name: 'závodní', speed: 1.8, accel: 1.45 },
];
export const classIndex = (id) => Math.max(0, CLASSES.findIndex((c) => c.id === id));

// ---------- Povrchy ----------
// speed = násobek max. rychlosti, grip = násobek přilnavosti, charge = násobek nabíjení mini-turba
export const SURF_IDS = ['cookie', 'ice', 'crumbs', 'caramel', 'cream'];
export const SURF = [
  { name: 'sušenka', speed: 1, grip: 1, charge: 1 },
  { name: 'poleva', speed: 1, grip: 0.35, charge: 1.3 },
  { name: 'drobky', speed: 0.55, grip: 0.8, charge: 1 },
  { name: 'karamel', speed: 0.4, grip: 1.2, charge: 1 },
  { name: 'šlehačka', speed: 0.85, grip: 0.5, charge: 1 },
];
export const surfId = (name) => Math.max(0, SURF_IDS.indexOf(name));
