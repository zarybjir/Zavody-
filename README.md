# Sladké závody

Arkádové závody z pohledu třetí osoby: zvířátka v autíčkách z dortíků na tratích ze sladkostí.
Pro 1–4 hráče na jednom zařízení (split-screen). Běží v prohlížeči (Three.js, WebGL, Gamepad API),
bez instalace čehokoli dalšího. Cílová zařízení: Lenovo Legion Go S (SteamOS) a telefon.

Projekt je na začátku. Verze 0.4 je prototyp jízdy bez grafiky: jedno auto na zkušebním okruhu, čtyři rychlostní
třídy a objekty na trati. Trať je otevřená – místo plotů ji vymezuje terén, sráz a jezero, na dvou místech
ulička mezi perníkovými domy a tunel.

- [Návrh hry](docs/NAVRH.md) – jízdní model, tratě a zkratky, prostředí, power-upy, split-screen, ovládání, nastavení
- [Plán vývoje](docs/PLAN.md) – milníky, poučení z Hokeje, agenti, nástroje
- [Pokyny pro Claude](CLAUDE.md)

![Zkouška stylu](docs/styl-zkouska.jpg)

## Spuštění

```
python3 server.py 47120
```

a otevřít `http://127.0.0.1:47120/index.html`. Z `file://` se hra nenačte.

## Ovládání (verze 0.4)

| | Ovladač | Klávesnice | Dotyk |
|---|---|---|---|
| řízení | levá páčka nebo kříž | šipky nebo A / D | tah prstem do stran na levé polovině |
| plyn | RT nebo A | šipka nahoru nebo W | automaticky |
| brzda a zpátečka | LT nebo B | šipka dolů nebo S | BRZDA |
| drift | RB nebo X | mezerník nebo Shift | DRIFT |
| pohled dozadu | Y | C | – |
| návrat na trať | VIEW / SELECT | R | ↺ |
| rychlostní třída | kříž nahoru a dolů | 1–4 | TŘÍDA |

Drift: ve vyšší rychlosti zatoč a podrž drift. Auto jde do smyku a nabíjí mini-turbo ve třech úrovních
(barva jisker u zadních kol); po puštění driftu zrychlí. Stisk driftu na hraně rampy dá po dopadu krátké zrychlení.

### Rychlostní třídy

| Třída | Maximální rychlost | Poznámka |
|---|---|---|
| dětská | 94 km/h | zatáčky jdou projet bez brzdění |
| střední (výchozí) | 117 km/h | vlásenka chce ubrat nebo drift |
| rychlá | 140 km/h | před ostrými zatáčkami se brzdí |
| závodní | 168 km/h | bez driftu a brzd to nejde |

Třída mění jen maximální rychlost a zrychlení; zatáčení zůstává stejné, takže ve vyšší třídě vychází oblouk širší.
Zvolená třída je vidět dole u rychlosti a zůstane uložená.

### Otevřená trať

Zkušební okruh nemá ploty. Na trati hráče drží:

- **terén** – mimo silnici jsou drobky, na kterých auto jede zhruba poloviční rychlostí;
- **riziko pádu** – most bez zábradlí, násep přes čokoládové jezero, římsa mezi Cukrovou horou a jezerem.
  Pád do jezera nebo na spodní patro vrátí auto na místo, kde trať opustilo;
- **logická omezení** – ulička mezi perníkovými domy (vlásenka), tunel, cukrový les (do stromů se dá narazit),
  Cukrová hora (svah je tak strmý, že po něm auto sklouzne zpět).

Šířka trati se mění od 9 m (ulička) do 20 m (prostranství za startem). Zkrátit si cestu přes terén jde, ale přeskočit
tak víc než 120 m okruhu ne – hra auto vrátí.

### Objekty na trati

| Objekt | Chování |
|---|---|
| kostka cukru | pevná překážka, náraz zpomalí |
| cukrový strom | pevný, stojí v lese a po krajině mimo trať |
| želé | pevné, auto odhodí zpět |
| kobliha | valí se přes trať tam a zpět, auto odstrčí |
| perníček | přechází trať; náraz ho odhodí, po chvíli se vrátí |
| marshmallow | lehký, po nárazu odletí a skoro nezpomalí |
| žvýkačková koule | těžší, po nárazu se kutálí (z kopce dál), sráží další objekty |

Odstrčené objekty se po několika sekundách vrátí na své místo.

Klepnutí na údaj o snímcích vlevo nahoře (nebo F2) ukáže test zařízení: grafickou kartu, ovladače a poslední vstup.

### Ladění jízdy

Adresa s `?dev=1` přidá tlačítko **Ladění** s posuvníky všech konstant jízdního modelu (rychlost, zrychlení,
přilnavost, drift, skoky, stěny). Změny platí hned a zůstanou uložené v zařízení. **Kopírovat změny** vypíše
upravené hodnoty; ty pak přijdou do `js/sim/tune.js`. `?trida=3` zvolí rychlostní třídu, `?s=1100` postaví auto 1100 m od startu (rampa je na 1140 m,
zkratka odbočuje na 330 m, poleva začíná na 800 m).

## Legion Go S / Steam Deck (SteamOS)

1. Přepni do plochy a v aplikaci Discover nainstaluj Chromium.
2. Stáhni repo (`git clone` nebo ZIP) a ve Steamu přidej `zavody.sh` jako hru mimo Steam.
3. Spusť hru z knihovny v herním režimu. Spouštěč pustí lokální server a Chromium na celou obrazovku.
4. Vývojový panel: ve vlastnostech hry ve Steamu nastav „Možnosti spuštění“ na `dev=1`.

## Aktualizace

- **Web (telefon):** hra si při každém načtení ověří číslo verze a načte aktuální kód; stačí stránku otevřít znovu.
- **Lenovo (`zavody.sh`):** při spuštění se hra zeptá na verzi na GitHubu, novější stáhne (`git pull`, jinak ZIP)
  a načte se znovu. Potřebuje internet; bez něj se spustí stažená verze.
- Verze je vidět vlevo nahoře. Automatiku má hra od verze 0.4.1 – starší instalaci je potřeba jednou aktualizovat
  ručně: `git -C ~/Games/zavody pull`.

## Testy

```
node tests/run.js        # logika, bez prohlížeče a bez npm
node tests/browser.js    # jízda v prohlížeči v rozlišení Lenova i telefonu (potřebuje Playwright s Chromiem)
```
