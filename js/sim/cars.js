// Pořadí odpovídá volbě Auto v garáži. Hmotnost je relativní ke Košíčku.
// Všechna auta mají stejnou maximální rychlost a brzdy.
export const CARSPEC = [
  {mass:1,   turn:1,    grip:1,    launch:1,    note:'Vyvážené řízení i rozjezd.'},
  {mass:.82, turn:1.12, grip:.94,  launch:1.10, note:'Lehká a obratná. Při střetu snadno uhne.'},
  {mass:1.2, turn:.94,  grip:1.12, launch:.94,  note:'Těžší vůz s dobrou přilnavostí v zatáčkách.'},
  {mass:1.4, turn:.90,  grip:1.06, launch:.90,  note:'Nejtěžší vůz. Udrží stopu při kontaktu, zatáčej dřív.'},
  {mass:.92, turn:1.04, grip:.78,  launch:1.04, note:'Snadno přejde do smyku a déle v něm vydrží.'},
  {mass:.88, turn:.97,  grip:1.08, launch:1.16, note:'Rychlý rozjezd a jistý výjezd ze zatáček.'},
  {mass:1.08, turn:1.045, grip:1.08, launch:.91, note:'Karamel GT drží stopu v rychlých zatáčkách. Po nárazu se rozjíždí pomaleji.'},
  {mass:.87, turn:1.07, grip:1.03, launch:1.08, note:'Pistácie rychle mění směr a dobře startuje. Při kontaktu ji těžší auta snadno odsunou.'},
  {mass:1.28, turn:.94, grip:.91, launch:1.01, note:'Borůvkový žralok ustojí souboj bok po boku. Do ostrých zatáček začni smyk dřív.'},
  {mass:.91,turn:1.13,grip:1.02,launch:.95,note:'Mátový šíp se rychle stáčí do ostrých zatáček.'},
  {mass:1.12,turn:.97,grip:.96,launch:1.15,note:'Višňový blesk má prudký rozjezd a delší smyk.'}
];
