# Sladké závody – pokyny pro Claude

Arkádové závody z pohledu třetí osoby v prohlížeči (Three.js, WebGL, Gamepad API). Zvířátka (koťata, štěně, králíček…) v autíčkách z dortíků,
tratě ze sladkostí. Bez build kroku a bez závislostí z npm.
Cíl: Lenovo Legion Go S (SteamOS, Chromium v kiosku, ovladače, split-screen 2–4 hráči) a telefon (dotyk, na šířku).

Návrh hry je v `docs/NAVRH.md`, plán vývoje a poučení z Hokeje v `docs/PLAN.md`. Čti z nich jen část, které se úkol týká.

## Jak pracovat (šetři kód i tokeny)

1. **Než něco napíšeš, najdi, jestli to už neexistuje.** Grepni název nebo podobnou funkci.
   Pomocné funkce jsou v `js/core/util.js` (`clamp`, `lerp`, `damp`, `angDiff`, `mulberry32`).
2. **Nejmenší změna, která funguje.** Žádné refaktory, přejmenovávání ani „úklid“, o které nikdo
   nežádal. Nepřidávej abstrakce pro jedno použití.
3. **Žádné nové závislosti ani build nástroje.** Hra musí běžet offline jen ze složky repa.
   (`package.json` jen říká Node, že `.js` jsou ES moduly; nic se neinstaluje.)
4. **Nečti celé velké soubory.** Grepni název a čti jen okolí (Read s offset/limit).
5. **Nikdy nečti** `lib/` (přibalené Three.js), `assets/` ani `sounds/` – binárky nebo cizí kód.
6. Když zadání jde udělat jednodušeji, než bylo popsáno, řekni to dřív, než začneš psát.
7. **Drž se rozsahu v `docs/PLAN.md`.** Nový režim, mechanika nebo prostředí mimo plán se nejdřív
   domluví s uživatelem. Co se ze hry odstraní, odstraní se celé (žádné mrtvé větve).
8. **Pocit z jízdy se neladí commity.** Konstanty jízdního modelu jsou v jedné tabulce (`js/sim/tune.js`),
   ladí se posuvníky ve vývojovém panelu (`?dev=1`) přímo na zařízení a do kódu se přepíše až výsledek.
9. **Vzhled se kontroluje před commitem.** Po změně vykreslování pořiď snímek nebo video nástrojem
   z `tools/` a podívej se na něj. Grafika a modely z generátorů jdou do hry až po schválení náhledu
   uživatelem; původní řešení zůstává jako záloha, dokud nové není schválené.
10. Práci pro podřízené agenty zadávej jen tam, kde to určuje `docs/PLAN.md` (oddíl Agenti):
    ohraničený úkol, vlastní soubory, měřitelné přijetí. Sdílené soubory mění jen hlavní relace.

## Architektura (závazná)

- **ES moduly** (`import`/`export`), žádné globální proměnné. Import mapu (`three` a moduly hry s číslem sestavení)
  vytváří zavaděč `boot.js`.
- **Simulace je oddělená od vykreslování.** `js/core/` a `js/sim/` nesmí importovat Three.js, sahat na DOM,
  ani volat `Math.random`, `Date.now` a `performance.now` (hlídá to test). Náhoda jen přes `mulberry32` se seedem.
  Díky tomu běží celé závody v Node bez prohlížeče a jsou opakovatelné (testy, záznamy jízd, duchové).
- **Pevný krok** simulace `STEP` = 1/120 s (`js/core/loop.js`); vykreslování interpoluje podle `alpha`.
  Nic v simulaci nesmí záviset na obnovovací frekvenci displeje.
- **Jednotky metry, sekundy, radiány. Souřadnice jako Three.js** (x doprava, y nahoru, z k pozorovateli)
  v simulaci i ve vykreslování – žádné převody os.
- **Nastavení řídí tabulka `SCHEMA`** v `js/core/settings.js`: nová volba = nový řádek, menu se generuje z ní.
  Načítá se před 3D enginem. Každý grafický efekt musí jít vypnout a každá úroveň kvality musí běžet na telefonu.
- **Trať jsou data** (jeden soubor v `tracks/` na trať), ne kód. Geometrii, kolize, kontrolní body i trasy
  počítačových soupeřů z nich staví společný kód; platnost hlídá validátor v testech.
- **Vstup jde přes akce** (zatáčení, plyn, brzda, drift, předmět…), ne přes konkrétní tlačítka. Herní kód nezná
  zařízení; mapování je v nastavení pro každého hráče a zařízení zvlášť.

## Struktura

- `index.html` – canvas, styly rozhraní, zachycení chyb na obrazovku; načítá `boot.js`.
- `boot.js` – zavaděč (klasický skript, načítá se s časem v adrese): zjistí `build` z `version.json`, projde importy
  od `js/main.js` a načte moduly s `?v=<build>` přes import mapu (na webu se tak po vydání nenačte starý kód
  z mezipaměti); přes `server.py` navíc při spuštění stáhne novější verzi z GitHubu a hru načte znovu.
- `js/main.js` – start hry, stavy závod / pauza / výsledky, nový závod a přehrání záznamu, hlavní smyčka.
  Parametry adresy: `?dev=1` vývojový panel, `?auto=1` řídí počítač, `?trida=3` rychlostní třída 1–4, `?seed=5` semínko závodu,
  `?volno=1` volná jízda jednoho auta bez závodu (s ní `?s=340&d=2` start jinde na trati), `?auto=1&cesta=prusmyk`
  sledovaný jezdec bere jen vyjmenované souběžné cesty.
- `js/core/` – `util.js` (matematika, náhoda), `loop.js` (pevný krok), `settings.js` (schéma a ukládání nastavení).
- `js/sim/` – simulace bez Three.js a DOM:
  - `tune.js` – tabulka konstant jízdního modelu `TUNE_DEF` → `TUNE`, rychlostní třídy `CLASSES` a povrchy `SURF`;
    jediné místo pro čísla jízdy.
  - `track.js` – `Ribbon` (pás silnice z křivky: vzorky po 2 m, `locate`, `at`; vlastnosti bodů včetně okrajů,
    `bridge`, `drop` = sráz za okrajem, `deco` = podoba stěn: domy, tunel, `gap` = mezera bez povrchu pro skok;
    `gap0`–`gap1` = první mezera pásu) a `Track` (pásy, výšková mapa terénu
    přizpůsobená silnici, jezero `lakeY`, prostorová mřížka; dotazy `ground` = povrch pod bodem včetně pater,
    `walls` = srážka se stěnami, `mainS` = vzdálenost po hlavní trati, `onPad`). Rampa je krátký pás, souběžná cesta
    (`branches`: `name`, `ai` = jak často ji berou soupeři, `ms0`–`ms1` = úsek hlavní trati, který nahrazuje) další
    pás; zrychlovací pás i rampa mohou ležet na cestě (`rib`), rampa s `glide` spouští plachtění. `SKIP` = o kolik metrů okruhu smí auto poskočit mimo silnici.
  - `kart.js` – stav auta (`makeKart`; `dist` = ujetá vzdálenost po trati, `resT` = stání po návratu), `stepKart`
    (země, vzduch, plachtění `glide` po odrazu z plachtící rampy, drift a mini-turbo, stěny, strmý svah, záchrana
    po pádu do jezera a při přeskočení části okruhu), `place`, `rescue` (návrat na `safe` = poslední místo
    na silnici), `turnRate` (zatáčení bez smyku; nad rychlostí dětské třídy slábne podle `turnFade`).
  - `props.js` – objekty na trati (`PROP` = tabulka druhů, `Props`): pevné, pohyblivé po dráze a odstrčitelné;
    srážky s auty, se stěnami a mezi sebou, návrat na místo. V datech trati jsou v `objects` vedle rampy a pásů;
    stromy vznikají z `forests` (les = kruh se stromy, nebo roztroušeně po mapě).
  - `world.js` – `World`: trať + auta + objekty + vstupy `ctl`, `step()` (soupeři, auta, srážky aut, objekty,
    závod), `setClass()`, záznam a přehrání vstupů (`pack`, `unpack`), jezdci `DRIVERS`.
  - `race.js` – `Race`: odpočet, kola z `kart.dist`, pořadí, časy, cíl, protisměr.
  - `ai.js` – `autoDrive` (jízda středem trati pro testy a volnou jízdu), `aiDrive` + `makeDriver` (soupeř v závodě:
    vlastní stopa, objíždění aut a objektů, volba souběžné cesty podle rizika, skoky a plachtění po stopě cesty,
    brzdění do zatáček podle `turnRate`, smyk v ostrých zatáčkách hlavní trati od střední obtížnosti,
    obtížnost `SKILL`).
- `js/sim/items.js` – předměty: `ITEM` (tabulka), `Items` (krabice z `{ t: 'items' }` v datech trati, losování `pickItem`,
  použití `use`, pasti a střely `ents`, zásah `hit`, rybičky `fish`, pravidla počítačových jezdců; pasti s polohou
  na hlavní trati (`s`, `d`) objíždí `dodge` v `ai.js`). Stav na autě: `item`, `itemT`, `shield`,
  `spinT`, `safeT`. `World` `opts.items` = četnost 0–3 (výchozí 0, testy jízdy běží bez předmětů). Vzhled
  `js/render/itemsmesh.js`. Vstup `c.item`; v záznamu jsou i bity `item` a `back`.
- `js/audio/sound.js` – `Sound`: syntetizovaný motor a smyk pro každého hráče a efekty (`play(jméno)`); události pozná
  ze změn stavu aut ve `frame`, do simulace nezapisuje; `count` = počty přehraných efektů pro testy.
- `js/render/layout.js` – `splitRects` (výřezy obrazovky pro 1–4 hráče) a `fitFov` (zorný úhel podle poměru stran);
  bez Three.js, testuje se v Node. `View.bind(world, rects)` má kameru pro každý výřez, `Hud.bind(world, tag, rects)`
  panel pro každý výřez. Vstupy: `Input.read(zařízení, c)` (`'kb'`, `'pad:N'`, `'any'`), události menu `{ ev, dev }`.
  Hráči se přihlašují na obrazovce Hráči v `main.js` (`players`, `nextPlayers` = `{ dev, drv }`); `World.humans` = počet
  hráčů, `opts.drivers` a `kart.look` = jezdec auta.
- Nastavení: řádek v `SCHEMA` (`js/core/settings.js`) s `cat` se sám objeví v menu své kategorie (`CATS` v `main.js`);
  co se má projevit hned, patří do `applySettings`. Mapování ovladače: `mapFrom` a `readPad(gp, memo, c, map)` v `pad.js`.
  Dynamické rozlišení: `js/core/dynres.js` (při automatickém testu vypnuté).
- `js/render/` – `trackmesh.js` (geometrie trati, okrajů, domů, tunelu, terénu a jezera z dat `Track`), `decor.js` (dekorace krajiny; velké kusy jsou pevné a jejich seznam dává `js/sim/scenery.js`), `outline.js` (tmavý obrys), `assets.js` (načtení podkladů), `propsmesh.js` (objekty na trati,
  jeden `InstancedMesh` na druh; stromy jsou cukrové hůlky), `view.js` (`View`: scéna, auta jezdců `LOOK` s kluzákem pro plachtění, kamera
  za autem `ChaseCam`; čte stav simulace a interpoluje; `bind(world)` pro nový závod).
- `js/input/` – `pad.js` (`readPad`: ovladač → akce, čistá funkce s testy), `touch.js` (dotykové ovládání),
  `input.js` (`Input.poll`: klávesnice + ovladače + dotyk → akce hráče; `Input.menu`: události pro menu a pauzu).
- `js/ui/` – `hud.js` (pořadí, kolo, čas, hlášení, minimapa), `menu.js` (seznam položek pro pauzu, výsledky
  a nastavení závodu), `dev.js` (vývojový panel s posuvníky z `TUNE_DEF`).
- `tracks/` – data tratí (`zkusebni.js`, `cukrova-hora.js`; seznam `TRACKS` v `js/main.js`); `assets/` (`models/`, `tex/`, `ui/`; načítá `js/render/assets.js`) a `sounds/` – hotové podklady se seznamy zdrojů (`ZDROJE*.md`); `art-src/` – zdroje před zpracováním (není v gitu).
- `tests/` – `run.js` spouští `core.js`, `sim.js`, `input.js` (společné pomůcky v `lib.js`: `flatWorld`, `run`);
  `browser.js` – test v prohlížeči (Playwright).
- `tools/` – `trackmap.js` (mapa a výškový profil trati → SVG/PNG), `shot.js` (snímky ze závodu počítačových jezdců nebo z volné jízdy).
  Do hry se nepřibalují.
- `server.py` + `zavody.sh` – lokální server (port 47120) a spouštěč pro SteamOS, aktualizace z GitHubu (větev `main`).

Nový soubor nebo složku zapiš sem jednou větou. Tento soubor má zůstat krátký; podrobnosti patří do `docs/`.

## Ukládání (localStorage)

Klíče: `zavody` (nastavení, pole `v` = verze formátu), `zavody-tune` (rozladěné konstanty jízdy, čte se jen s `?dev=1`).
Další klíče sem doplň, až vzniknou.
Při změně formátu zachovej zpětnou kompatibilitu (chybějící pole doplň výchozí hodnotou).
Přístup vždy v `try/catch`; hra musí běžet i bez úložiště.

## Spuštění a ověření

- `python3 server.py 47120` a otevřít `http://127.0.0.1:47120/index.html` (z `file://` se moduly nenačtou).
- **Po každé změně logiky spusť `node tests/run.js`** (bez prohlížeče a bez npm). Jeden test: `node tests/run.js drift`.
- Po změně menu, vykreslování nebo vstupu spusť i `node tests/browser.js` (Playwright s Chromiem; rozlišení
  Lenova i telefonu, jízda ovladačem a dotykem, hlídá chyby v konzoli).
- Vzhled: `node tools/shot.js arch.png 2,9,17,27` (snímky v časech simulace), `node tools/shot.js a.png 0.3 "s=318"` (konkrétní místo).
  Po změně trati: `node tools/trackmap.js zkusebni mapa.png` a podívej se na mapu.
- **Když opravíš chybu nebo přidáš pravidlo, přidej k tomu test**, ať se chyba nevrátí. Testy používají pevný seed.
- Necommituj, dokud testy neprojdou.

## Vydání verze

- Verze je ucelená změna, kterou má smysl vyzkoušet na zařízení – ne každý drobný commit.
- Vydaná verze se po průchodu testů posílá i na větev `main` (odtud se hra na zařízeních aktualizuje); uživatel to
  12. 12. 2026 povolil trvale, není třeba se ptát. Rozpracovaný stav na `main` nepatří.
- Při vydání zvyš `build` a `version` ve `version.json`, nastav `date` a do `notes` dej 2–4 krátké české body.
  **Bez zvýšení `build` se změna k hráči nedostane**: web načítá moduly podle čísla sestavení a Lenovo se
  aktualizuje, jen když je `build` na `main` vyšší než místní. Platí to i pro opravu o jednom řádku (verze 0.4.1).
- Commit ve stylu `0.3: krátký popis změn`. Změny viditelné pro hráče zapiš i do `README.md`.

## Styl

- Texty ve hře, komentáře v kódu, dokumentace i commity česky. Texty ve hře neutrálním tónem
  (věcně, bez vykřičníků a přehánění).
- Krátké názvy, kompaktní kód, sekce oddělené `// ---------- název ----------`.
