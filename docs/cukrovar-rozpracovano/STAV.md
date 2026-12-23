# Duhový cukrovar – stav práce (před vydáním tuto složku smazat)

Trať je na větvi `claude/ecstatic-cerf-fex053`, na `main` zatím není. Soubory `predloha-*.jpg` jsou schválené náhledy, výsledek se jim má co nejvíc podobat.

## Hotovo
- Tvar trati (`tracks/duhovy-cukrovar.js`), krátká 2068 m a dlouhá 2368 m se Skladem cukru.
- Mechaniky (`js/sim/cukrovar.js`): barvení, střídavé pásy, třídička, mašle, hromádky cukru, odraz od kroužku, zmetky na skluzu, volba pruhu u soupeřů.
- Scéna (`js/render/cukrovar.js`, `js/render/cukrovar/*`), sirup a mašle na autech (`kart-sirup.js`), zvuky, údaj o barvě v HUD, úvodní záběr v `intro.js`.
- Testy `tests/cukrovar.js`: všechny části prošly; po posledních úpravách barev (sirup, světlejší kroužek) nebyly znovu spuštěny.
- Výkon scény bez aut: nejvýš 95 vykreslovacích volání (medián 48), 222 tis. trojúhelníků ve vysoké a 114 tis. v nízké kvalitě.

## Zbývá
1. Obrázek do menu `assets/ui/cukrovar.webp` a pravidlo `#menu .track-art.sugar::before` v `index.html` (vzor: `.abyss`).
2. Zkontrolovat snímkem: úvodní záběr, třídičku a sirup ve hře, kroužek v 1. a 2. kole, rozdělenou obrazovku, nízkou kvalitu.
3. Návěstí nad pásy zakrývá část výhledu pod HUD, zvážit posun výš nebo menší tabuli.
4. Zkratky (úspora proti hlavní cestě v sekundách, dětská / nejrychlejší třída): zlab +1,6 / −1,2, skluz +1,2 / −0,8, lávka −2,9 / −3,0. V nejrychlejší třídě se žlab a skluz mají vyplatit. Test `cesty` proto bez `MERENI=1` zatím neprojde.
5. Všechny testy: `node tests/run.js` (oprava výjimky délky v `tests/sim.js` ještě neověřena celým během), grafické testy.
6. Vydání: zápis do `docs/PLAN.md` a `docs/NAVRH.md`, zvýšit `version.json`, nahrát na `main`.

## Pomůcky
Skripty v této složce mají pevné cesty k pracovní složce, před použitím je upravit. `hra2.mjs "pull+10,gates+-40"` fotí místa ve hře; záporný posun se píše `+-40`, zápis `gates-40` dá neplatnou polohu.
