# Sladké závody – pokyny pro Claude

Arkádové závody z pohledu třetí osoby v prohlížeči (Three.js, WebGL, Gamepad API). Koťata v autíčkách z dortíků,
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
5. **Nikdy nečti** `lib/` (přibalené Three.js), `models/`, `sounds/` ani `gfx/` – binárky nebo cizí kód.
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

- **ES moduly** (`import`/`export`), žádné globální proměnné. `index.html` má importmap pro `three`.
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

- `index.html` – canvas, importmap, zachycení chyb na obrazovku; `js/main.js` – start hry (zatím test zařízení).
- `js/core/` – `util.js` (matematika, náhoda), `loop.js` (pevný krok), `settings.js` (schéma a ukládání nastavení).
- `js/sim/` – jízdní model, trať, závod, počítačoví soupeři, předměty (od milníku M1).
- `js/render/` – Three.js scéna, kamera, split-screen, efekty; `js/input/` – zařízení, akce, mapování, dotyk;
  `js/ui/` – menu (DOM) a HUD; `js/audio/` – zvuk. Vznikají podle plánu, tento seznam se doplňuje s nimi.
- `tracks/` – data tratí; `gfx/`, `models/`, `sounds/` – hotové podklady; `art-src/` – zdroje před zpracováním (není v gitu).
- `tests/run.js` – testy logiky v Node; `tests/browser.js` – test v prohlížeči (Playwright).
- `tools/` – vývojové nástroje (generování grafiky, mapy tratí, snímky a videa). Do hry se nepřibalují.
- `server.py` + `zavody.sh` – lokální server (port 47120) a spouštěč pro SteamOS, aktualizace z GitHubu (větev `main`).

Nový soubor nebo složku zapiš sem jednou větou. Tento soubor má zůstat krátký; podrobnosti patří do `docs/`.

## Ukládání (localStorage)

Klíč `zavody` (nastavení, pole `v` = verze formátu). Další klíče sem doplň, až vzniknou.
Při změně formátu zachovej zpětnou kompatibilitu (chybějící pole doplň výchozí hodnotou).
Přístup vždy v `try/catch`; hra musí běžet i bez úložiště.

## Spuštění a ověření

- `python3 server.py 47120` a otevřít `http://127.0.0.1:47120/index.html` (z `file://` se moduly nenačtou).
- **Po každé změně logiky spusť `node tests/run.js`** (bez prohlížeče a bez npm). Jeden test: `node tests/run.js smyčka`.
- Po změně menu, vykreslování nebo vstupu spusť i `node tests/browser.js` (Playwright s Chromiem; rozlišení
  Lenova i telefonu, hlídá chyby v konzoli). `node tests/browser.js snimek.png` uloží snímek obrazovky.
- **Když opravíš chybu nebo přidáš pravidlo, přidej k tomu test**, ať se chyba nevrátí. Testy používají pevný seed.
- Necommituj, dokud testy neprojdou.

## Vydání verze

- Verze je ucelená změna, kterou má smysl vyzkoušet na zařízení – ne každý drobný commit.
- Při vydání zvyš `build` a `version` ve `version.json`, nastav `date` a do `notes` dej 2–4 krátké české body.
- Commit ve stylu `0.3: krátký popis změn`. Změny viditelné pro hráče zapiš i do `README.md`.

## Styl

- Texty ve hře, komentáře v kódu, dokumentace i commity česky. Texty ve hře neutrálním tónem
  (věcně, bez vykřičníků a přehánění).
- Krátké názvy, kompaktní kód, sekce oddělené `// ---------- název ----------`.
