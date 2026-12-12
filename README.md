# Sladké závody

Arkádové závody z pohledu třetí osoby: zvířátka v autíčkách z dortíků na tratích ze sladkostí.
Pro 1–4 hráče na jednom zařízení (split-screen). Běží v prohlížeči (Three.js, WebGL, Gamepad API),
bez instalace čehokoli dalšího. Cílová zařízení: Lenovo Legion Go S (SteamOS) a telefon.

Projekt je na začátku. Verze 0.2 je prototyp jízdy bez grafiky: jedno auto na zkušebním okruhu
(most přes trať, kopec, klopená zatáčka, vlásenka se zkratkou, úsek na polevě, rampa, zrychlovací pás).

- [Návrh hry](docs/NAVRH.md) – jízdní model, tratě a zkratky, prostředí, power-upy, split-screen, ovládání, nastavení
- [Plán vývoje](docs/PLAN.md) – milníky, poučení z Hokeje, agenti, nástroje
- [Pokyny pro Claude](CLAUDE.md)

![Zkouška stylu](docs/styl-zkouska.jpg)

## Spuštění

```
python3 server.py 47120
```

a otevřít `http://127.0.0.1:47120/index.html`. Z `file://` se hra nenačte.

## Ovládání (verze 0.2)

| | Ovladač | Klávesnice | Dotyk |
|---|---|---|---|
| řízení | levá páčka nebo kříž | šipky nebo A / D | tah prstem do stran na levé polovině |
| plyn | RT nebo A | šipka nahoru nebo W | automaticky |
| brzda a zpátečka | LT nebo B | šipka dolů nebo S | BRZDA |
| drift | RB nebo X | mezerník nebo Shift | DRIFT |
| pohled dozadu | Y | C | – |
| návrat na trať | VIEW / SELECT | R | ↺ |

Drift: ve vyšší rychlosti zatoč a podrž drift. Auto jde do smyku a nabíjí mini-turbo ve třech úrovních
(barva jisker u zadních kol); po puštění driftu zrychlí. Stisk driftu na hraně rampy dá po dopadu krátké zrychlení.

Klepnutí na údaj o snímcích vlevo nahoře (nebo F2) ukáže test zařízení: grafickou kartu, ovladače a poslední vstup.

### Ladění jízdy

Adresa s `?dev=1` přidá tlačítko **Ladění** s posuvníky všech konstant jízdního modelu (rychlost, zrychlení,
přilnavost, drift, skoky, stěny). Změny platí hned a zůstanou uložené v zařízení. **Kopírovat změny** vypíše
upravené hodnoty; ty pak přijdou do `js/sim/tune.js`. `?s=1100` postaví auto 1100 m od startu (rampa je na 1140 m,
zkratka odbočuje na 330 m, poleva začíná na 800 m).

## Legion Go S / Steam Deck (SteamOS)

1. Přepni do plochy a v aplikaci Discover nainstaluj Chromium.
2. Stáhni repo (`git clone` nebo ZIP) a ve Steamu přidej `zavody.sh` jako hru mimo Steam.
3. Spusť hru z knihovny v herním režimu. Spouštěč pustí lokální server a Chromium na celou obrazovku.
4. Vývojový panel: ve vlastnostech hry ve Steamu nastav „Možnosti spuštění“ na `dev=1`.

## Testy

```
node tests/run.js        # logika, bez prohlížeče a bez npm
node tests/browser.js    # jízda v prohlížeči v rozlišení Lenova i telefonu (potřebuje Playwright s Chromiem)
```
