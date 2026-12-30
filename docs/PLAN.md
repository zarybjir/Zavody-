# Sladké závody – plán vývoje

Návrh hry (jízdní model, tratě, power-upy, nastavení) je v [NAVRH.md](NAVRH.md). Tento dokument říká, v jakém
pořadí se bude stavět, co se bere z vývoje Hokeje, kdo co dělá a jakými nástroji.

## 1 Poučení z vývoje Hokeje

Prošel jsem všech 217 commitů repa Hokej (21. 11. – 4. 12. 2026) a jeho `CLAUDE.md`.

### Co fungovalo – přebírá se

| Z Hokeje | V závodech |
|---|---|
| Bez build kroku a npm, Three.js přibalené, běh offline ze složky | stejně |
| `hokej.sh` + `server.py`: kiosk na SteamOS, přístup flatpak prohlížeče k ovladačům, aktualizace z GitHubu | převzato jako `zavody.sh` + `server.py` (port 47120) |
| Testy v Node s pevným seedem, zápasy počítač × počítač s kontrolou „rozumných čísel“ | závody počítač × počítač, validátor tratí, vyváženost zkratek a power-upů |
| `version.json` s poznámkami, hra nabídne aktualizaci | stejně |
| Zpětná kompatibilita uložených dat | stejně, nastavení má číslo verze od začátku |
| Čeština všude, krátký kompaktní kód | stejně |
| Podklady s volnou licencí (CC0), zdroje modelů mimo repo | stejně + seznam zdrojů a licencí v repu |

### Co stálo zbytečnou práci – dělá se jinak

| Co se stalo | Doklad v historii | Opatření |
|---|---|---|
| Hra začala jako 2D seshora a tentýž den se přepisovala do 3D | první dva commity | 3D, split-screen i telefon jsou v návrhu od začátku |
| `CLAUDE.md`, rozdělení `game.js` a testy přišly až po desítkách commitů | `a9b7bce`, `8080377` (verze 1.53) | pokyny, oddělená simulace a testy jsou v prvním commitu |
| Bruslení se ladilo metodou pokus–omyl: asi 35 commitů během dvou dnů, směr se několikrát otočil | verze 2.29–2.34 („širší postoj“ → „užší postoj“, „bruslení z videa“ → „zpět počítané“ → „zpět v plné síle“) | pocit z jízdy se ladí posuvníky ve vývojovém panelu na zařízení, do kódu jde až výsledek; měřitelné cíle předem; zvířátka v autě sedí, takže složitá animace postav odpadá |
| Modely z generátoru se vracely zpět | „branka zpět z kódu“, „rolba zpět původní“, „diváci zpět původní“, helma na pět pokusů, Revert mantinelu | náhled každého podkladu se schvaluje před zapojením do hry; jednoduché tvary z kódu; původní řešení zůstává jako záloha |
| Rozsah se rozrostl o fotbal, vodní pólo a curling; fotbal a pólo se pak odstranily a v kódu po nich zůstaly nepoužívané větve | verze 1.57–1.74, odstranění 2.35 | rozsah verze 1.0 je daný návrhem; nové režimy až po 1.0 a po domluvě; odstraněné věci mizí celé |
| Číslo verze rostlo po drobných úpravách (osm verzí za den kvůli kolečku pod hráčem) | 2.01–2.08 | verze = ucelená změna, kterou má smysl zkoušet na zařízení |
| Telefon se doplňoval dodatečně (nízká grafika od startu, ztráta WebGL, hláška chyby na obrazovce) | commity z 21. 11. | obojí zařízení se zkouší na konci každého milníku; kostra už má test zařízení a chyby na obrazovce |
| Ovladače přinesly řadu oprav (nestandardní rozložení, spouště v klidu, odpojení během zápasu) | 1.37, 1.73, 2.38 | vstupní vrstva s těmito případy počítá od první verze a má na ně testy |
| Nastavení rostlo po kouskách (kategorie, vypínače efektů, přístup z pauzy) | 1.47, 2.30, 2.37 | nastavení je od začátku tabulka; menu se z ní generuje |
| „Oprava syntaxe po předchozí úpravě“ | `21cfc88` | testy před každým commitem |
| Stopy jako jednotka a převod os mezi hrou a Three.js | `CLAUDE.md` Hokeje | metry a souřadnice Three.js všude |
| Nástroj na video pro kontrolu pohybu vznikl až ve verzi 2.21 | `1ba63f2` | nástroje na snímky, videa a mapy tratí vznikají v M1–M2 |

## 2 Rozhodnutí

| Oblast | Rozhodnutí | Důvod |
|---|---|---|
| Technologie | Three.js (r170, stejné jako Hokej), ES moduly, bez build kroku | ověřeno na obou zařízeních; moduly umožní importovat simulaci přímo do testů |
| Fyzika | vlastní arkádový model, žádný fyzikální engine | laditelnost, výkon, opakovatelnost (NAVRH 1) |
| Kolize | analytické vrstvy (pásy trati + výšková mapa + jednoduchá tělesa) | rychlé, stejné v Node i prohlížeči, podporují mosty a patra (NAVRH 2) |
| Tratě | data + společný generátor + validátor | tratě jdou vyrábět souběžně a kontrolovat strojově |
| Menu | DOM a CSS generované ze schématu, vlastní navigace ovladačem; HUD v závodě na 2D plátně | rozsáhlé nastavení s posuvníky a dotykem je v DOM výrazně levnější než kreslené |
| Grafika | tvary z kódu + textury z generátoru obrázků; Meshy jen pro zvířátka, dortíky a pár kulis | menší závislost na kvalitě generovaných 3D modelů |
| Distribuce | Lenovo: `zavody.sh` jako hra mimo Steam; telefon: webová adresa (GitHub Pages) s instalací na plochu | bez obchodů s aplikacemi; případný balíček APK až podle potřeby |
| Větve | vydané verze na `main` (odtud se aktualizuje; povoleno trvale), práce na pracovní větvi | aktualizace na zařízení nerozbije rozpracovaný stav |

## 3 Milníky

Každý milník končí verzí, kterou vyzkoušíš na Lenovu i na telefonu podle krátkého seznamu, co zkontrolovat.
Další milník začíná až po tvé zpětné vazbě. Prototypy do M4 jsou záměrně bez grafiky (šedé kvádry) – nejdřív
musí bavit jízda.

### M0 – Základ (hotovo, verze 0.1)

Repo, `CLAUDE.md`, návrh a plán, kostra hry s testem zařízení, testy v Node a v prohlížeči, server a spouštěč.

### M1 – Jízda (verze 0.2 až 0.4) – 0.4 čeká na vyzkoušení na zařízeních

- Simulace: jízdní model na zemi a ve vzduchu, drift a mini-turbo, povrchy, stěny.
- Svět: pás trati z křivky, výšková mapa, výběr vrstvy; jedna zkušební trať s kopcem, skokem, ledem a odbočkou.
- Vykreslení: síť trati a terénu z dat, auto jako kvádr s koly, kamera za autem.
- Vstup: akce, ovladač, klávesnice, základní dotyk (řízení + automatický plyn).
- Vývojový panel s posuvníky jízdního modelu; nástroj `tools/trackmap.js`.
- Testy: zrychlení, brzdná dráha, poloměr zatáčky, zisk z mini-turba, skok, stabilita (žádné neplatné polohy),
  nezávislost na frekvenci displeje.
- **Přijetí:** jízda po zkušební trati tě baví na obou zařízeních; hodnoty z ladění jsou v repu.
- Stav: vše výše je hotové a pokryté testy (30 testů logiky, test v prohlížeči). Kolo počítačového jezdce trvá 62,7 s.
  Výchozí konstanty jsou první odhad; na zařízeních zatím nebyly laděné.
- Nezávislá kontrola kódu simulace (agent) našla a 0.2 opravuje: poloha na trati po průjezdu zkratkou, propadnutí při
  dopadu na stoupající silnici, schodovitý povrch na svahu, přesah stěny za její konec, otevřená trať, jezdec `?auto=1`
  závislý na sn./s. Ke každému nálezu je test.
- Zpětná vazba k 0.2 (vyzkoušeno na zařízení): jízda působí pomalu, nikde není potřeba brzdit, na trati nejsou
  objekty, kterým se vyhýbat; přání: rychlost řídit třídami a mít po trati pohyblivé a interaktivní objekty.
- Verze 0.3 na to odpovídá: čtyři rychlostní třídy (původní rychlost je dětská, výchozí je střední), objekty na trati
  (pevné, pohyblivé, odstrčitelné – `js/sim/props.js`), kamera ve vyšší rychlosti blíž a s širším záběrem.
  40 testů logiky, test v prohlížeči. Kolo počítačového jezdce: 61 / 50 / 42 / 37 s podle třídy.
- Zpětná vazba k 0.3: trať má mít větší volnost – ne bariéra, ale terén, riziko pádu a logická omezení (tunel, ulička
  mezi perníkovými domy, cukrový les, cukrová hora); šířka trati proměnná.
- Verze 0.4: otevřená trať. Okraje bez plotů, sráz za okrajem (`drop`), čokoládové jezero s návratem na trať, strmý
  svah, stromy jako pevné objekty (lesy), stěny jen jako domy a tunel, most bez zábradlí, šířka 9–20 m, návrat při
  přeskočení víc než 120 m okruhu. Zkušební okruh je podle toho přestavěný. 45 testů logiky, test v prohlížeči.
- Verze 0.4.1: na zařízení se spouštěla stará verze (mezipaměť prohlížeče na webu, na Lenovu hra aktualizaci
  nevolala, i když ji `server.py` umí). Zavaděč `boot.js` načítá moduly podle čísla sestavení a přes místní server
  hru při spuštění aktualizuje. Poučení: převzít z Hokeje server nestačilo, chyběla klientská část.

### M2 – Závod (verze 0.5) – čeká na vyzkoušení na zařízeních

- Kola, pořadí, start s odpočtem, cíl a výsledky, záchrana po pádu, jízda v protisměru.
- Počítačoví soupeři (obtížnosti, zkratky), srážky aut, dohánění.
- HUD (pořadí, kolo, čas, minimapa), pauza.
- Záznam jízdy ze vstupů; nástroj na snímky a videa z pevných kamer.
- Testy: závod osmi soupeřů dojede na každé trati, časy kol v rozmezí, zkratky ve stanoveném zisku.
- **Přijetí:** celý závod proti soupeřům od startu po výsledky.
- Stav 0.5: hotové je vše kromě nástroje na videa (přesunut do M5, kde bude potřeba pro kontrolu vzhledu).
  55 testů logiky, test v prohlížeči (závod, pauza, menu, výsledky, záznam, dotyk).
  - Kola se počítají z ujeté vzdálenosti po trati (`kart.dist`), ne z kontrolních bran: poloha na trati se hledá jen
    v okolí té předchozí (pád na spodní patro ji neposune) a přeskočení víc než 120 m okruhu vrací auto zpět, takže
    vzdálenost roste jen skutečnou jízdou. Brány by řešily totéž podruhé.
  - Soupeři nejezdí po předem nakreslené křivce, ale míří na bod před sebou ve vlastní boční stopě, zpomalují podle
    zakřivení a povrchu a řídí podle směru pohybu (na polevě se auto veze bokem). Obtížnost mění rychlost v zatáčkách,
    maximální rychlost a ochotu jet zkratkou. Časy kol soupeřů: dětská 60–73 s, střední 48–58 s, rychlá 41–52 s,
    závodní 34–46 s.
  - Záznam: vstupy hráče se zaokrouhlují a ukládají po krocích; se stejným semínkem dá přehrání stejný závod.
    Zatím jen přehrání posledního závodu z výsledků; ukládání záznamů a duchové přijdou s časovkou (M6).
  - Stromy mají vzhled cukrových hůlek (přání ze zpětné vazby).
  - Hra zatím začíná rovnou závodem; hlavní menu, výběr tratě a jezdce přijdou v M3 a M6.
- Zpětná vazba k 0.5: trať má být širší a nabízet víc možností, kudy jet, klidně víc souběžných cest – mapa je
  příliš lineární; zkratky mají být buď s velkým rizikem a velkým ziskem, nebo s malým rizikem a malým ziskem.
- Verze 0.5.1: silnice 12–30 m široká (dřív 9–20 m), čtyři souběžné cesty na okruh – riskantní průsmyk a šlehačka
  (úzké, vedle jezírka, zisk asi 2,5 s), bezpečná lávka a lesní cesta (široké, zisk asi 1,3 s) – a zrychlovací pásy
  u hrany srázu jako riskantní stopa na hlavní trati. Simulace: poloha na trati se mimo silnici počítá i podle
  souběžných cest, pásy mohou ležet na cestě, protisměr se pozná z couvání po trati, soupeři volí cestu podle
  rizika a obtížnosti. Pravidlo „riziko odpovídá zisku“ je v NAVRH 3 a hlídá ho test. 60 testů logiky.
  Osa hlavní trati zůstala; větší přestavba okruhu (rozdvojení na dvě rovnocenné větve, skok přes jezero) patří
  k návrhu skutečných tratí v M6.
- Zpětná vazba k 0.5.1: celkově odpovídá; riskantní zkratky mají být ještě o něco těžší, může tam být skok
  a ve výskoku nad větší propastí by auta mohla plachtit.
- Verze 0.5.2: šlehačka zúžena na 5 m a v lávce nad jezírkem má rampu a mezeru 8 m (skok na rychlost, pomalé auto
  spadne); průsmyk zúžen na 6 m a za sedlem končí rampou, ze které auto plachtí 58 m přes propast s jezírkem
  na hlavní trať. Simulace: mezera v pásu (`gap`), rampy na cestách (`rib`), plachtění (`glide`; dráha letu daná
  tvarem, dolet stejný ve všech třídách, řízení, plyn, brzda = klesání), povrch končí přesně na hraně mezery
  a rampy. Soupeři: oba skoky umějí, za letu jen řídí, s rychlostí při dopadu počítají už před odrazem a před
  zúžením trati (tunel, ulička) se zařadí včas. Vzhled: kluzák z oplatky, modrobílá rampa pro plachtění, čelo desky
  u mezery. Zisky ve střední třídě: šlehačka 2,4 s, průsmyk 2,7 s, lávka 1,5 s, lesní cesta 1,1 s. V rychlé
  a závodní třídě dává průsmyk počítačovému jezdci jen 0,5–1,2 s (na úzké římse jede opatrně). 65 testů logiky.
- Zpětná vazba k 0.5.2: v plné rychlosti mají jít zatáčky projet jen smykem nebo s přibrzděním, a to ve vyšších
  rychlostních třídách.
- Verze 0.5.3: zatáčení bez smyku slábne nad rychlostí dětské třídy (`turnFade` 2,5; `turnRate` v `kart.js`).
  Poloměr oblouku naplno: dětská asi 12 m, každá další třída zhruba dvojnásobek; smyk zatáčí jako dřív. Jízda
  naplno bez smyku: dětská projede celý okruh, střední vyjede ve vlásence, rychlá navíc v šikaně, závodní na osmi
  místech. Brzda ukončí běžící zrychlení. Návrat na trať staví auto na místo, kde naposledy stálo na silnici
  (`k.safe`), takže se nevyplácí jako zkratka. Soupeři: brzdí podle nového zatáčení a na střední a těžké obtížnosti
  driftují (jen na hlavní trati široké aspoň 16 m, ne na kluzkém povrchu a ne během mini-turba). Trať: pás u nájezdu
  na průsmyk posunut ke kraji, lávka bez pásů. Zisky ve střední třídě (počítačový jezdec): šlehačka 2,0 s, průsmyk
  2,0 s, lávka 1,9 s, lesní cesta 0,9 s – lávka je pro počítač skoro stejně výhodná jako riskantní cesty, protože
  na úzkých cestách nedriftuje; k vyvážení při návrhu skutečných tratí. Závody osmi aut: bez návratů na trať
  v dětské až rychlé třídě, v závodní 1–2 za závod. 68 testů logiky.

### M3 – Více hráčů, ovládání, nastavení (verze 0.6) – rozpracováno

- Verze 0.6.0 (hotovo, čeká na vyzkoušení na zařízeních): rozdělená obrazovka pro 2–4 hráče (`js/render/layout.js`,
  kamera a panel HUD pro každý výřez, společná minimapa), obrazovka Hráči s přihlášením zařízení (ovladače,
  klávesnice), vstupy podle zařízení (`Input.read`), pauza při odpojení ovladače, výsledky po dojetí všech hráčů,
  záznam závodu více hráčů. Výkon se čtyřmi výřezy na Lenovu není změřený.
- Verze 0.6.1 (hotovo, čeká na vyzkoušení na zařízeních): menu Nastavení po kategoriích generované ze schématu
  (Závod, Grafika, Ovladač, Dotyk), mapování tlačítek ovladače a mrtvá zóna páčky (společné pro všechny hráče,
  jen standardní rozložení), nastavení dotyku (velikost, krytí, leváci), dynamické rozlišení (`js/core/dynres.js`),
  výběr jezdce na obrazovce Hráči (`World` `opts.drivers`, `kart.look`).
- Zbývá z M3: mapování zvlášť pro každého hráče a pro ovladače bez standardního rozložení, test ovladače
  v menu, mapování kláves, další karty nastavení z NAVRH 10 (zvuk, asistence), měření rozpočtu výkonu v testu.

- Split-screen 2–4 hráči, lobby s přihlášením zařízení, odpojení ovladače.
- Mapování tlačítek pro hráče a zařízení, nastavení os, test ovladače, nastavitelné dotykové rozložení.
- Menu nastavení generované ze schématu, všechny karty z NAVRH 10, dostupné z pauzy.
- Předvolby grafiky, dynamické rozlišení, měření rozpočtu výkonu v testu.
- **Přijetí:** čtyři hráči na Lenovu s vlastními ovladači; na telefonu pohodlné ovládání dotykem.

### M4 – Power-upy (verze 0.7) – rozpracováno

- Verze 0.7.0 (hotovo, čeká na vyzkoušení na zařízeních): krabice s předměty (`{ t: 'items', s }` v datech trati),
  jeden držený předmět, losování podle odstupu od prvního, čtyři předměty (bonbón, šlehačka, klubíčko, lízátkový
  štít), zásah = roztočení 1 s a nezranitelnost 2 s, soupeři předměty používají, nastavení četnosti, předměty
  v záznamu. Simulace `js/sim/items.js`, vzhled `js/render/itemsmesh.js`. V závodech počítačových jezdců
  (střední třída, běžná četnost) se sebere asi 35 předmětů a padne 2–6 zásahů za závod.
- Zpětná vazba k 0.7.0: vyřešit, že se soupeři šlehačce nevyhýbají.
- Verze 0.7.1 (hotovo, čeká na vyzkoušení na zařízeních): soupeři šlehačku na hlavní trati objíždějí (všimnou si
  jí podle obtížnosti: lehká asi polovina, těžká přes 90 %; měřeno na volném úseku 6 / 5 / 2 nájezdy z 36 proti
  12 bez vyhýbání), rybičky (`{ t: 'fish' }` v datech trati, +1 % rychlosti, nejvýš 10, zásah a návrat −3),
  ochrana posledních 60 m před cílem.
- Zbývá z M4: šlehačku na souběžných cestách soupeři neobjíždějí, držení předmětu za autem jako štít, dva držené
  předměty, sada předmětů v nastavení, širší test vyváženosti (pořadí podle výchozí pozice), soupeři rybičky
  cíleně nesbírají.

- Krabice s předměty, držení a použití, rozdělování podle pořadí a odstupu, rybičky.
- Čtyři základní předměty (bonbón, šlehačka, klubíčko, lízátkový štít) – po jednom z každé role.
- Soupeři používají předměty; nastavení power-upů; test vyváženosti hromadnou simulací.
- **Přijetí:** závod s předměty je zábavnější než bez nich a nikdo není bezmocný.

### M5 – Styl a první trať naostro (verze 0.8) – rozpracováno

- Verze 0.8.0 (hotovo, neposloucháno – ověřeno jen testem, že se efekty spouštějí): syntetizovaný zvuk
  (`js/audio/sound.js`): motor a smyk pro každého hráče, efekty událostí, nastavení hlasitosti. Zvuky z Freesound,
  hlasy zvířátek, motory soupeřů podle vzdálenosti a hudba zbývají.
- Stylový průvodce ke schválení: `docs/STYL.md` se čtyřmi listy konceptů (`docs/styl/`), zadání v `tools/art/`.
  Schváleno 12. 12.: podání plastové figurky, obsah beze změn, stromy cukrové hůlky. 
- Verze 0.8.1 (hotovo; zvuky neposlouchány, na zařízeních nezkoušeno): první podklady ve hře. `assets/models/` –
  autíčka košíček a kobliha (střídají se, zabarvená barvou jezdce) a figurky kotěte (jezdec 0) a štěněte (jezdec 3),
  ostatní jezdci mají zatím hlavu z tvarů; `assets/tex/` – detail vozovky, trávy a jezera, obloha; `assets/ui/` –
  ikony předmětů a portréty jezdců; `sounds/` – efekty a hlasy z Freesound (CC0). Načítá `js/render/assets.js`,
  co chybí, nahradí tvary a barvy z kódu. Zbývá: modely ostatních zvířátek, otáčivá kola, menší mraky na obloze,
  textura cukru (generování selhalo), smyk z nahrávky, hudba, motory soupeřů.
- Verze 0.8.2 (po připomínce „bez detailů a low res“): textury povrchů a modelů 1024 px, obloha poskládaná třikrát
  dokola (menší mraky), dekorace krajiny `js/render/decor.js` (želé bonbony, pusinky, lízátka, želé kopečky; jen na
  pohled, velké kusy nejméně 28 m od silnice; při nízké kvalitě vypnuté), větší figurka jezdce.
- Verze 0.8.3 (po připomínce „hrozně prázdně“): husté dekorace – košíčky a zmrzliny od 6 m, lízátka a želé kopečky
  od 10 m od silnice, háje podle šumu, balóny ve vzduchu, hory na obzoru, barevné skvrny polevy v terénu. Dekorace
  jsou dál jen na pohled: auto mimo trať jimi projede. Výkon na zařízeních neměřen.
- Verze 0.8.4 (přiblížení ke zkoušce stylu `docs/styl-zkouska.jpg`): tmavé obrysy (`js/render/outline.js`) u aut,
  objektů a dekorací, skutečné stíny v okolí auta (jen vysoká kvalita), sytější tráva a piškot, teplejší světlo,
  dvě linky krému podél otevřeného okraje, auta kreslená o 30 % větší a kamera blíž. Proti zkoušce stylu chybí:
  oplatkové ploty, dortové kopce s polevou, sušenky, díry v piškotu, jiskry a plamen v kresleném podání.
- Verze 0.8.5 (po připomínce „hrozně plochá“): 54 pahorků v terénu dál od trati (data trati, nejméně 48 m od
  silnice), dortové kopce s polevou v dekoracích (od 20 m), plastické linky krému, silnější slunce a slabší okolní
  světlo, kamera míří výš (víc krajiny, míň vozovky).
- Verze 0.9.0: asistent pro děti (neviditelné měkké zábradlí podél celé trati, `Track.buildGuards`, `k.assist`;
  zapíná se pro každého hráče zvlášť na obrazovce Hráči), modely všech osmi jezdců, vozovka s dírami v piškotu,
  perníková textura domů, oplatkové ploty místo holých stěn, příprava výběru trati a hudby.
- Verze 0.9.1: druhá trať **Cukrová hora** (`tracks/cukrova-hora.js`, 1801 m, převýšení 45 m): spirála 1,5 otáčky,
  nahoře led, z vrcholu plachtění na přistávací dráhu, odbočky soutěska (bezpečná) a římsa (riskantní). Výběr trati
  v nastavení závodu. Ověřeno závody počítačových jezdců ve všech třídách; hráčem nejeto. Známé: celé kolo zatáčí
  vpravo, římsa dává počítači málo, skutečný tunel skrz horu simulace neumí (je to otevřený průkop).
- Verze 0.9.2: řada perníkových domů je pevný blok. Dosud byla stěna jen na hraně silnice, takže auto, které
  vyjelo z trati před uličkou, jelo vnitřkem celé řady. Nově `Track.buildHouses()` určí, kde dům stojí (`hL/hR`;
  kde by zasahoval do jiné silnice, zůstane jen plot), a `walls()` auto z půdorysu vytlačí zadní stěnou nebo štítem.
  Podle téhož pole se domy kreslí.
- Verze 0.9.3: velké dekorace krajiny jsou pevné (košíčky, zmrzliny, lízátka, želé kopečky, dortové kopce).
  Rozmístění počítá simulace (`js/sim/scenery.js`, `track.scenery`), náraz řeší `Track.bump()` uvnitř `walls()`;
  `render/decor.js` kreslí stejný seznam, při nízké kvalitě (telefon) jen pevné kusy. Drobné bonbony a pusinky
  u trati zůstávají průjezdné. Trať s `scenery: false` dekorace nemá (zkušební plochy v testech).
- Verze 0.9.4: třetí trať **Piškotová louka** (`tracks/piskotova-louka.js`, 1294 m, převýšení 13 m): široký ovál
  s esíčky do kopce, odbočky potok (riskantní, skok 8 m přes jezírko), lesní cesta a pole drobků (bezpečné).
  Ověřeno závody počítačových jezdců (4 třídy × 4 semínka, vždy 8/8); hráčem nejeto. Známé: kolo ve střední třídě
  jen asi 41 s, drobky v rychlých třídách nic nedávají, jen tři odbočky.
- Verze 0.9.5: čtvrtá trať **Čokoládový kaňon** (`tracks/cokoladovy-kanon.js`, 1595 m, převýšení 24 m): okruh po obou
  březích řeky, římsy, vysoký a nízký most, serpentina; odbočky skok (mezera 10 m) a hřeben (riskantní), údolí
  (bezpečná). Závody počítačových jezdců vždy 8/8, 0–1 návrat; hráčem nejeto. Známé: tři odbočky místo čtyř,
  tři rychlé zatáčky mají zábradlí, auto spadlé na svah nad hladinou se samo nevrátí (hráč musí požádat o návrat).
- Verze 0.9.6: vzhled objektů na trati (tvary z kódu, barvy ve vrcholech): zaoblená kostka cukru s polevou,
  pruhovaný marshmallow a žvýkačka, kobliha s polevou a posypkou, perníček s polevou, dárková krabice s mašlí,
  rybička s ploutvemi, šlehačka v patrech; šipky na zrychlovacích pásech a rampách, šachovnice na startu.
- Verze 0.9.7: velké dekorace krajiny mají modely (`assets/models/d-*.glb`: košíček, zmrzlina, lízátko, želé, dort;
  předlohy Scenario, převod Meshy, 120–900 trojúhelníků, textura 512); bez modelu se kreslí tvar z kódu. Pátá trať
  **Perníkové městečko** (`tracks/pernikove-mestecko.js`, 1393 m, převýšení 12 m): mřížka ulic mezi domy, náměstí
  s kašnou, podloubí; odbočky dvorek (riskantní, skok přes kanál), kašna a park (bezpečné). Startovní brána.
  Známé u městečka: kolo ve střední třídě asi 45 s, počítačoví jezdci ve vyšších třídách narážejí do stěn v rozích.
- Verze 0.9.8: perníkové domy jsou modely z Blenderu (`tools/blender/domy.py` → `assets/models/dum1–3.glb`, barvy ve
  vrcholech, 2400–3100 trojúhelníků): jeden dům na čtveřici úseků řady, kreslí `trackmesh.js` po dlaždicích 90 m;
  zbytky řady a nízká kvalita zůstávají z plošek. Blender běží jako modul `bpy` (pip install bpy), bez okna.
- Verze 0.9.9: další stavby z Blenderu (`tools/blender/trat.py`, společné funkce `spolecne.py`): díl oplatkového
  plotu, portál a žebra tunelu, sloup a pás startovní brány, zábradlí ramp. `trackmesh.js` je klade jako instance
  po dlaždicích 90 m; bez modelů a při nízké kvalitě zůstávají původní plošky.
- Verze 0.10.0: vzhled podle cílového obrázku od uživatele (čisté barvy, lesklé bonbony, piškot s krémovými okraji).
  `tools/blender/krajina.py`: dekorace `k-*` (košíček, zmrzlina, lízátko, želé, sušenka, dort), auta `auto-kosicek`
  a `auto-kobliha`, koblihové `kolo` (otáčí se). Část modelu, kterou hra barví, je ve zvláštním souboru `*-t.glb`.
  Modely dekorací a aut z Meshy (`d-*`, `kosicek`, `kobliha`) jsou odstraněny. Obrubník je pruh krému, piškot světlejší,
  kamera blíž k autu.
  Šest korb aut (`auto-*`: košíček, kobliha, roláda, dortík, makronka, kornout; volba Auto), čepička s metličkou.
  Díly modelu spojuje `js/render/merge.js` do jedné sítě (auta: barva zapsaná do vrcholů; dekorace: atribut `tintK`
  a barva instance). Hra začíná obrazovkou Výběr závodu (trať, zvířátko, auto, třída, asistent); `?hned=1` ji přeskočí.
  Sušenky: stojící sušenka místo části želé kopečků, hromádky sušenek místo části košíčků a mezi drobnými kusy.
- Verze 0.11.0: tři tratě od agentů: Čokoládová sopka (1693 m, plachtění z kráteru, skok přes proud), Obláčky z cukrové
  vaty (1688 m, šest ostrovů, dvě plachtění) a Bonbónové město (1697 m, osmička s mostem, tunel, kruhové náměstí).
  Téma trati (`theme` v definici, `js/render/theme.js`): barvy terénu, hladiny, mlhy, světla a dekorací, chomáče vaty
  na hladině, měkké domy `mdum1–3` (`tools/blender/mesto.py`). Známé: tunel Sopky je průkop, jezírko v kráteru nemá hladinu.
- Verze 0.11.1: detaily podle připomínky uživatele: lesklý materiál (Phong) pro auta, dekorace a domy mimo nízkou
  kvalitu, hladší kola a lízátka, koncová světla a tabulka čokolády na autech, jiskřičky za výfuky hráče, vlnité linky krému.
  Soupeři a nízká kvalita mají jednodušší kolo `kolo-m`. Srážky aut mezi sebou používají poloměr `kartR` 1,2 m (dřív
  0,8 m jako u stěn; auta se kreslí 1,3× větší, takže se vizuálně prolínala).
- Verze 0.11.2: detaily krajiny: trsy trávy a hrsti želé fazolek u trati (jen mimo nízkou kvalitu), lesklé drobné
  bonbony, silnější linky krému, šachovnicový bok mostů. Kamera od 0.11.1 výš (3,9 m), aby byla přes auto vidět trať.
- Verze 0.11.3: pruhovaný papír košíčků (`lathe(..., alt=)`), výraznější póry piškotu, parametr `?vuz=<0–5>` pro nástroje.
- Verze 0.12.0: menu v cukrovém vzhledu (krémový panel s polevou, písmo Baloo 2, obrázky ze služby Scenario v `assets/ui`:
  `poleva.png`, `logo.png`, `pohar.png`, `vzor.jpg`). Výstavní scéna `js/render/stage.js`: při výběru závodu stojí vybrané
  auto se zvířátkem čelem ke kameře na dortovém podstavci, po závodě stojí první tři na stupních vítězů z dortů
  (`tools/blender/stupne.py`); panel menu je u kraje (na výšku dole) a záběr se posouvá do volné části obrazovky.
  Dekorace u trati doplněny o 8 modelů ze sady Kenney Food Kit (CC0; převod `tools/blender/kenney.py`, modely `s-*.glb`).
  Změna zvířátka nebo auta ve výběru už nespouští závod znovu. Neověřeno na skutečném Lenovu ani telefonu.
- Verze 0.12.1: při výběru závodu stojí zvířátko celé vedle auta (auto je bez jezdce); `buildKart` vrací jezdce jako `drv`.
- Verze 0.12.2: zvířátko je při výběru zpět v autě; auta ve výběru i na stupních vítězů jsou pootočená o 30°, aby příď nezakrývala hlavu.
- Verze 0.12.3: po dojetí všech hráčů se zbytek závodu dopočítá zrychlenou simulací (10 ms na snímek, pojistka
  `Race.forceFinish()` po 300 s) a hned se ukážou výsledky. Svah z kopce nezrychluje nad největší rychlost auta
  (zrychlení z turba zůstává). Drift: `driftGrip` 4 → 5 (boční skluz o 20 % menší). Vedlejší účinek: bezpečná lávka na
  zkušebním okruhu teď dává zisk 2,1 s, skoro jako riskantní zkratky (mez testu zvednuta z 1,9 na 2,2 s).
- Verze 0.12.4: předměty mají modely z Blenderu (`tools/blender/predmety.py`, `p-*.glb`): dárková krabice s otazníkem,
  rybička, šlehačka (past), klubíčko (střela) a držený předmět nad jezdcem (bonbón, šlehačka, klubíčko, lízátko).
  Krabice a rybička jsou jedna síť místo pěti, vykreslení ubylo. Z tvarů v kódu zůstávají: kluzák, plamen zrychlení,
  jiskry driftu, bublina štítu a pohyblivé objekty na trati (perníček, želé, žvýkačka, kobliha – kreslené v `propsmesh.js`).
- Verze 0.12.5: modely `kluzak` (oplatkové křídlo s pruhovanými vzpěrami), `plamen` (zrychlení) a `jiskra` (hvězdička při driftu) z `tools/blender/predmety.py`.
- Verze 0.12.6: výsledky se ukážou 1,5 s po dojetí hráčů a zbytek závodu se dopočítá pod nimi (není vidět; stupně
  vítězů až s konečným pořadím). Položka „Ukončit hru“ ve výběru závodu a v pauze, jen s místním serverem
  (`POST /api/quit` ukončí skupinu procesů spouštěče; na skutečném Lenovu neověřeno). Sebrané rybičky mizí, jedna
  za 10 s (`FISH_FADE`). Obrazovka Hráči ukazuje počet připojených ovladačů a výzvu k přihlášení.
- Verze 0.13.0: převzata větev `graphics-overhaul` (vznikla souběžně mimo tuto řadu): dortové hory na obzoru jako jedna síť
  (`js/render/festival.js`), pruhované horkovzdušné balóny, trsy máty ve větru, krystalky cukru při driftu a zrychlení,
  stíny dekorací zapečené do barev terénu, pohyblivá hladina čokolády, červenobílé krajnice, teplejší světlo. Detailní
  dekorace mimo záběr kamery se nekreslí (méně trojúhelníků i vykreslení). Volba „Pohyb krajiny a posypka“ v nastavení grafiky.
- Verze 0.13.1: i při nízké kvalitě (telefon) se domy, plot, portály a brána kreslí z modelů a na hladině Vaty jsou chomáče (řidší). Dřív tam byly jen kvádry a holá bílá hladina.
- Verze 0.13.2: domy (`dum1–3`, `mdum1–3`) mají okna, zadní dvířka, polevu a bonbony i na bocích a vzadu (`around()` a `win()` ve `spolecne.py`). Souvislá řada úseků s domy se dělí na domy po 2–5 úsecích, takže nezbývají holé kvádry (jen osamocený úsek).
- Verze 0.14.0: asistence má tři samostatné části (obrazovka Asistence ve výběru závodu): držení na trati (`assist`,
  dosavadní zábradlí), automatický plyn (`autoGas`; doplňuje se ve `World.step`, brzda ho přeruší) a citlivé zatáčení
  (`easyTurn`; rychlost zatáčení neklesne pod `T.easyTurn` 1,7 rad/s, takže drift není potřeba). Při více hráčích zapíná
  asistent hráče všechny tři najednou.
- Verze 0.14.1: zvuk motoru místo pily a obdélníku měkké vrnění (trojúhelník + sinus o oktávu níž, dolní propust do 900 Hz, jemné chvění), užší rozsah výšky, zhruba poloviční hlasitost; tišší šum smyku a zrychlení. Nikdo to neslyšel – jen podle kódu.
- Verze 0.26.0: sloučena větev `graphics-overhaul` (její verze 0.13.1–0.25.0: tematická krajina a atmosféra osmi tratí, jezera, materiálové profily, pohyb aut a jezdců, živé atrakce, adaptivní detail, nové testy grafických dat) s 0.14.0 a 0.14.1 (asistence ve třech částech, zvuk). Číslování verzí navazuje na vyšší z obou řad. Rozpočet vykreslení v testu prohlížeče zvednut z 250 na 270 (naměřeno 258 kvůli novým druhům dekorací; na Legionu neměřeno). Podrobnosti grafiky: docs/GRAPHICS_HANDOFF.md.
- Verze 0.26.1: předměty – klubíčko zatáčí za nejbližším autem ve směru letu (dohled 70 m, 2,6 rad/s), bez cíle sleduje střed hlavní trati, větší dosah zásahu (1,7 m) a rychlost; lízátko v ruce samo zachytí jeden zásah, po použití 8 s chrání a první soupeř na dotek se roztočí; bonbón 2,2 s, šlehačka širší (2 m); u drženého předmětu krátká nápověda. Kamera: po spojnici od auta hledá volné místo, takže nekončí v domě, zdi ani dortovém kopci. Dekorace ze sady Kenney se zmenší tak, aby nepřesahovaly kolizní válec (třešně přesahovaly až o 1 m). Vyváženost předmětů neověřena hraním.
- Verze 0.29.0: sloučena devátá trať Karamelový orloj z větve `graphics-overhaul` (její verze 0.26.0–0.28.0; časované mechanismy v js/sim/orloj.js, plán v docs/ORLOJ_PLAN.md). Úpravy: definice trati přepsána do čitelné podoby, start vede ulicí s domy, otevřené úseky mají obrubníky, kontrastní barva terénu, dominanta (hrad), pilíře viaduktu už nestojí ve vozovce spodní cesty (kontrola dřív nepoznala tutéž trať o patro níž), tlumenější barvy lisů. Číslování verzí navazuje na vyšší z obou řad. Odbočky a mechanismy neověřeny hraním, jen testy a snímky hlavní trati.
- Verze 0.30.0: desátá trať Malinový motýl (tracks/malinovy-motyl.js). Data trati, popis a paletu navrhl model GPT Astra 6.3 přes OpenAI API jedním dotazem (zadání: formát tratí, ukázka Čokoládové sopky, pravidla motoru); použita beze změny dat. Okruh 1843 m ve tvaru motýla: spodní diagonála tunelem, čtyři křídla, horní diagonála mostem s rampou a plachtěním, odbočky žilka a nektar (skok přes mezeru). Zkouška: 8 počítačových jezdců, 1 kolo, všechny čtyři třídy, bez návratu na trať. Navržené dominanty (tykadla u tunelu, paví oka v jezírkách, brána rozletu) zatím nejsou vymodelované. Hraním neověřeno.
- Verze 0.30.1: dominanty Malinového motýla (js/render/motyl-decor.js) – portál tunelu s očima a tykadly, kruhy na hladině jezírek, brána z průsvitných motýlích křídel u rampy (při průjezdu prvního auta se rozevře), květ u skoku přes nektar, lem křídel z pusinek a borůvek. Kód napsal model GPT Astra 6.3 jedním dotazem, použit beze změny; před spuštěním zkontrolováno, že používá jen Three.js. Na snímcích ověřena brána, portál z jihu a lem; květ, tykadla a animace neviděny.
- Verze 0.31.0: velké průjezdné stavby (kód napsal model GPT Astra 6.3, po jednom dotazu na stavbu, použit beze změny; zkontrolováno, že používá jen Three.js). Karamelový orloj: věž orloje (js/render/orloj-vez.js) v úseku s = 988–1042, hala 48 × 54 m s otáčejícími se koly a kyvadlem, věž asi 80 m; úsek má nově stěny, původní brána u točny je skrytá. Perníkové městečko: zámek (js/render/zamek.js) v úseku s = 712–738 místo podloubí (deco tunnel → stěna), šířka asi 89 m, věže do 60 m, trůnní síň. Počet vykreslení na těchto tratích neměřen; křídla zámku se mohou prolínat se sousedními domy.
- Verze 0.32.0: stínovaná hladina (js/render/water.js, shader napsal model GPT Astra 6.3 jedním dotazem bez omezení na ploché materiály): optické vlny, Fresnel s odrazem oblohy, lesk slunce, barva podle hloubky z výškové mapy terénu, pěna u břehu; varianty sirup, žhavá čokoláda (Sopka) a moře z vaty. Platí pro střední a vysokou kvalitu, nízká kvalita má dál jednoduchou desku. Výkon na Legionu neměřen.
- Verze 0.33.0: vzhled celé scény (js/render/look.js, napsal model GPT Astra 6.3 jedním dotazem): úprava shader chunků Three.js před první kompilací – wrap lighting s barevnými stíny, obrysové světlo, odraz od země, cukrový lesk, mlha zářící ke slunci a závislá na výšce, filmové tónování s vibrancí. Bez dalšího průchodu vykreslení. Nízká kvalita má jen tónování a mlhu. Volá se v js/main.js hned po vytvoření rendereru. Výkon na Legionu neměřen.
- Verze 0.34.0: procedurální reliéf povrchů (js/render/surface.js, napsal model GPT Astra 6.3 jedním dotazem): enhanceSurface(material, kind, quality) přes onBeforeCompile přidává ve světových souřadnicích póry, praskliny a zapečené skvrny piškotu, praskliny a jiskření ledu, vrstvy na svazích terénu, vafli, karamel a šlehačku; detail se s dálkou filtruje podle stopy pixelu. Zapíná se volbou relief:true v surfaceMaterial (vozovka, okraje, terén), jen pro střední a vysokou kvalitu. Výkon na Legionu neměřen.
- Verze 0.35.0: porost terénu (js/render/groundcover.js napsal model GPT Astra 6.3 jedním dotazem; hustotu a velikost – konstanty DENSITY a SIZE – jsem podle snímků zvýšil sám; js/render/cover.js připravuje data trati: výšku, masku obsazených míst v mřížce po 1 m, vzorky vozovky, paletu a druh porostu). Trsy cukrové trávy, květy, pusinky a krystaly do 110 m od trati, pět instancovaných proudů (5 vykreslení), vlnění ve vertex shaderu, plynulé mizení s dálkou, strop 216 tis. trojúhelníků (střední kvalita 142 tis.). Nízká kvalita porost nemá. Stavba trvala v kontejneru asi 0,6 s; výkon na Legionu neměřen.
- Verze 0.36.0: perníkový zámek podruhé (js/render/zamek.js, napsal model GPT Astra 6.3 jedním dotazem s uvolněným zadáním: vlastní shadery, až 30 vykreslení). Trať vede 52 m vnitřkem (s = 690–742; domy u trati v tomto úseku zrušeny volbou deco: ''): klenba 27 m, dvanáct sloupů, devět vitráží, tři lustry, koberec, trůn; zvenku čtyři nárožní věže, bašty, rozeta, vlajky, nejvyšší bod asi 72 m. Podle poznámek modelu 9 vykreslení (nízká kvalita 7). js/render/cover.js vynechává porost v půdorysu zámku a haly orloje. Výkon na Legionu neměřen.
- Verze 0.37.0: tři části od modelu GPT Astra 6.3 (každá jedním dotazem, uvolněné zadání s vlastními shadery a procedurálními texturami). js/render/sky.js – obloha: přechod, slunce se září, objemově stínovaná kupovitá oblaka a řasy z šumové textury 512², pomalý posun; makeSky v assets.js ji jen obaluje. js/render/orloj-vez.js – věž orloje podruhé: krytá hala 54 m s klenbou 24 m, soukolí, kyvadlo 16 m, čtyři astronomické ciferníky 20 m, cihlová textura, 8 vykreslení. js/render/motyl-decor.js – dominanty motýla podruhé: křídla u rampy vysoká 59 m, housenka s očima a tykadly nad tunelem, růžice 40 m v jezírkách, květ 36 m, výšivky; 14 vykreslení. Výkon na Legionu neměřen.
- Verze 0.38.0: čtyři průjezdné stavby od modelu GPT Astra 6.3 (každá jedním dotazem, rozhraní buildHall(root, track, quality) → animace(t); výběr podle trati je v tabulce BIG v js/render/decor.js): palac-hora.js (Cukrová hora, s = 1640–1700, křišťálový palác 88 m), chram-sopka.js (Čokoládová sopka, s = 160–222, stupňovitý chrám s lávou; model ho navrhl pro s = 1085–1147, to je ale přistávací dráha pod letem z kráteru, proto jsem úsek v kódu přepsal), pavilon-louka.js (Piškotová louka, s = 385–433, čajová konvice 56 m a skleník; přesunuto z s = 170–218, kde ústí odbočka potok), tovarna-kanon.js (Čokoládový kaňon, s = 808–856, továrna s komíny 68 m). Tratě mají v těchto úsecích stěny (L/R: 'wall'), aby auta nevyjela do zdí stavby. Nová vlastnost trati clear: [[s0, s1, poloměr]] – v půdorysu stavby nestojí dekorace krajiny (js/sim/scenery.js) ani porost (js/render/cover.js). Výkon na Legionu neměřen.
- Verze 0.39.0: povrchy dekorací a kopců (js/render/prop-look.js, napsal model GPT Astra 6.3 jedním dotazem): enhanceProp(material, profile, quality) přidává přes onBeforeCompile procedurální reliéf, lesk, průsvitnost a jiskření podle druhu materiálu (cake, cream, candy, jelly, cookie, waffle, chocolate, caramel, ice, foliage, fabric, house). Volá se ze surfaceMaterial pro všechno kromě vozovky a terénu (ty má surface.js); tintMat v merge.js obě úpravy shaderu řetězí. Po převzetí jsem opravil jednu chybu: funkce se vkládaly před deklaraci vViewPosition a shader se nepřeložil. Tímto dotazem byl vyčerpán kredit OpenAI; dvě další zadané stavby (kolotoč pro Cukrovou vatu, automat pro Bonbónové město) už API odmítlo. Výkon na Legionu neměřen.

- Stylový průvodce (koncepty zvířátek, dortíků a prostředí) → tvoje schválení.
- Piškotová louka v konečné podobě: textury, dekorace, obloha, částice, zvuk motoru a efektů, hudba.
- Dvě zvířátka (kotě a štěně) a dva dortíky jako modely; ikony předmětů; vzhled menu a HUD.
- **Přijetí:** jedna trať vypadá a zní jako hotová hra na obou zařízeních a drží rozpočet výkonu.
- Stylový průvodce lze připravit souběžně už během M1–M3, protože na kódu nezávisí.

### M6 – Obsah (verze 0.9)

- Námět ke 4. trati (12. 12.): stoupání okolo cukrové hory a skok z vrcholu → trať Cukrová hora (NAVRH 4).

- Tratě 2–8 s prostředími, zbylá zvířátka a dortíky, zbylé power-upy.
- Pohár, jízda na čas s duchem, výuka, odemykání.
- **Přijetí:** oba poháry se dají odehrát; každá trať projde validátorem a tvým vyzkoušením.

### M7 – Dokončení (verze 1.0)

- Vyvážení, výkon na obou zařízeních, instalace na plochu telefonu a běh offline, README s návodem, drobnosti.

## 4 Agenti

Hlavní relace drží architekturu a všechny sdílené soubory. Podřízení agenti dostávají jen práci, která je
ohraničená, má vlastní soubory a dá se přijmout měřením. Agent nevidí naši konverzaci a jeho výsledek musím
zkontrolovat – proto se vyplatí až tam, kde běží víc nezávislých věcí vedle sebe.

| Práce | Kdo | Poznámka |
|---|---|---|
| Jízdní model, kolize, formát tratí, vstup, nastavení, split-screen (M1–M4) | hlavní relace | části na sobě závisí; souběžná práce by vedla ke konfliktům a nejednotnému návrhu |
| Ladění pocitu z jízdy | ty na zařízení + hlavní relace | agent neumí posoudit, jestli jízda baví |
| Nezávislá kontrola kódu před koncem milníku | agent | čte změny bez znalosti mého záměru, hledá chyby |
| Průzkum (chování ovladačů v Chromiu na SteamOS, limity WebGL na telefonech) | agent, jednorázově | výsledek je krátké shrnutí |
| Tratě 2–8 (M6) | jeden agent na trať, souběžně, každý ve vlastní pracovní kopii | zadání = formát trati + pravidla návrhu; přijetí = validátor, mapa trati a tabulka zkratek; zapojení dělá hlavní relace |
| Podklady pro prostředí (M6) | jeden agent na prostředí | podle stylového průvodce; výstup = náhledový arch ke schválení, ne commit do hry |
| Zvuky | agent | vyhledání na Freesound, kontrola licencí, srovnání hlasitosti, seznam zdrojů |
| Zkušební hraní v prohlížeči | agent | odehraje závody robotem, projde snímky a hlásí vizuální chyby |

Hromadné spuštění mnoha agentů najednou (workflow) stojí hodně tokenů; použiju ho jen na tvůj výslovný pokyn,
nejspíš pro M6.

## 5 Nástroje

### Externí (ověřeno 12. 12. 2026 z tohoto prostředí)

| Nástroj | K čemu | Stav |
|---|---|---|
| **Gemini – obrázky** | koncepty, textury, obloha, ikony, předlohy pro modely | přímé API odmítá obrázkové modely (kvóta bezplatného tarifu je 0); **přes Scenario funguje** (modely Gemini 3.1 a Gemini 3.0 Pro, zkušební obrázek stál 12 kreditů). Viz otevřené otázky. |
| **Scenario** | přístup k obrázkovým modelům, generátor oblohy, zvětšování, případně hudba (Lyria) | funguje |
| **Meshy** | převod předloh na 3D modely (zvířátka, dortíky, kulisy) | funguje, zůstatek 560 kreditů – stačí zhruba na 20 modelů s texturou, proto jen na hlavní modely |
| **Freesound** | zvukové efekty | funguje |
| **Gemini – text a hlas** | hlášení startu (hlas), pomocné texty | text funguje; hlas a hudbu ověřím, až na ně přijde řada |
| **Playwright + Chromium** | testy v prohlížeči, snímky, videa | nainstalováno |
| **ffmpeg** | videa, náhledové archy, převod a srovnání hlasitosti zvuků | nainstalováno |
| **Blender** | zjednodušení a úprava modelů (v Hokeji `tools/*.py`) | v tomto prostředí není; v M5 ověřím modul `bpy` nebo jiný nástroj na zjednodušení sítí |
| **GitHub** | repo, aktualizace hry, webová adresa pro telefon (Pages) | repo připojeno; Pages se zapnou až na tvůj pokyn |

### Interní (vzniknou v repu)

| Nástroj | Milník | K čemu |
|---|---|---|
| `tests/run.js` | M0 ✔ | testy logiky v Node; později závody počítač × počítač, validátor tratí, vyváženost |
| `tests/browser.js` | M0 ✔ | načtení hry v rozlišení Lenova a telefonu, chyby v konzoli, později rozpočet výkonu |
| test zařízení ve hře | M0 ✔ | grafická karta, snímky za sekundu, ovladače, dotyk |
| vývojový panel `?dev=1` | M1 ✔ | posuvníky jízdního modelu; zobrazení kolizí a křivek, volná kamera a měření výkonu později |
| `tools/trackmap.js` | M1 ✔ | půdorys a výškový profil trati jako obrázek |
| `tools/shot.js` | M1 ✔ | snímky ze hry při jízdě počítače, náhledové archy |
| `tools/video.js` | M5 | videa z pevných kamer a ze záznamů jízd |
| záznam jízdy | M2 ✔ | přehrání posledního závodu; později přehrání chyby nahlášené ze zařízení, duchové |
| `tools/gen_art.js` | M5 | generování obrázků podle uložených zadání, zpracování do `gfx/`, náhledový arch |
| `tools/gen_model.js` | M5 | Meshy → zjednodušení → `models/`, náhled |
| editor trati ve vývojovém režimu | M6 | posun řídicích bodů a uložení dat trati |

## 6 Rizika

| Riziko | Opatření |
|---|---|
| Jízda nebude bavit | M1 je jen o jízdě a končí tvým schválením; dřív se nic dalšího nestaví |
| Výkon ve split-screenu a na telefonu | rozpočet na pohled od M1, dynamické rozlišení v M3, měření v testu |
| Nejednotná generovaná grafika | stylový průvodce a uložená zadání; schvalování náhledů; tvary z kódu jako základ |
| Kredity na generátory | Meshy jen pro hlavní modely; obrázky v nízkém rozlišení pro náhledy, vysoké až po schválení |
| Rozdíly ovladačů a prohlížečů | test zařízení v kostře; převzaté postupy z Hokeje; zkoušení na zařízení každý milník; ovladač bez standardního rozložení, který má na osách 2 a 5 pravou páčku místo spouští, může hlásit napůl sešlápnutý plyn i brzdu – vyřeší mapování v M3 (Legion má standardní rozložení) |
| Rozrůstání rozsahu | rozsah 1.0 v NAVRH 13; ostatní až poté |

## 7 Otevřené otázky

Žádná neblokuje M1; u každé je uvedeno, s čím počítám, dokud neřekneš jinak.

1. **Obrázky z Gemini**: přímé API má nulovou kvótu na obrázky. Počítám s generováním přes Scenario
   (stejné modely). Pokud chceš přímé API, je potřeba zapnout placený tarif u klíče.
2. **Název hry**: pracovně „Sladké závody“.
3. **Telefon**: počítám s Androidem a prohlížečem Chrome; hra poběží z webové adresy. Pro iPhone by se
   některé věci (celá obrazovka, naklánění) řešily jinak.
4. **Počet hráčů**: počítám se split-screenem až pro čtyři na Lenovu.
5. **Řidiči**: osm zvířátek, z toho tři koťata (seznam v NAVRH 13). Řekni, pokud chceš jiná.
- Verze 0.56.0: revize verzí 0.40–0.55 (dodal model GPT Astra) – prověrka pěti agenty s nezávislým ověřením. Aréna (js/sim/arena.js): bot() už nekrouží v dvojicích (odjezd do odstupu pod 9 m, oddech po zásahu, vynechání cíle po 5–8 s bez úspěchu, výpad i v patrech Čokoládovny), HIT_V = 12 m/s a IMMUNE = 3,5 s, start podle semínka (w.arena.shift, turn), v Čokoládovně osm startovních míst v přízemí (FACTORY_SPAWN), Na vyřazení končí po vyřazení všech hráčů. js/sim/factory.js: waypoint() volí v přízemí viditelný uzel s nejkratší zbývající cestou (dřív kmital mezi dvěma uzly). HUD: šipka k cíli v jiném patře vede přes waypoint(). Předměty: želé gumy jen přilnavost (kart.js), trojka sčítá náboje, AI pro vlnu a gumy, ikony assets/ui/magnet|trojka|vlna|gumy.png (vykreslené z modelů v itemsmesh.js), stat.used počítá trojku jednou.
- Verze 0.57.0: arény nad společnou stavebnicí js/sim/plan.js – makePlan(spec): desky (deck, i natočené a se sklonem = rampy s pevnými boky), překážky (block, natočené, bounce), zóny (povrch SURF, pás flow/spin, warp), souvislá výška base(x, z), ohrada kruh/obdélník, navigace (uzly z rohů překážek + řetězy po deskách, Floyd–Warshall, výchozí uzel s nejkratší zbývající cestou; na desce jen uzly na téže desce – každá rampa potřebuje uzel u obou konců). Plány arén: js/sim/factory.js (Čokoládovna), js/sim/arenas.js (pevnost, flipper, vesnička, pohár). Jízda v aréně (js/sim/arena.js drive): rychlost a přilnavost podle povrchu, vliv svahu SLOPE_G, posuv pásem, jamka, odskok z hrany rampy rychlostí stoupání (k.gvy). Nové zařízení pálka flipperu (js/sim/playground.js flipper). Model: js/render/arena-build.js (terén, zóny, desky, stavby podle druhu, ohrada, dominanty) a nové vzory dílny (wafer, ginger, cobble, jelly, sponge); Čokoládovna dál js/render/factory.js nad plánem. Minimapa a kamera čtou plán. Pravidla: koruna jen nárazem nad KING_V = 7 m/s a ochrana 2,6 s, dělená místa při shodě. Z prověrky: B na výsledcích GP pohár neruší, štítek verze se při více hráčích skryje. Ladění: index.html?hned=1&arena=<id>&rezim=<blitz|king|gems|balloons>.
- Verze 0.58.0: modely arén (js/render/arena-models.js): frame() pro stavbu v místních osách, gingerHouse (sedlová střecha gable(), poleva na okapech, okna s rámem a okenicemi, dveře s obloukem, komín, bonbony na hřebeni), cakeKeep (pruhy piškotu, džemu a krému, cimbuří, nárožní věžičky, okna, znak), cakeWall, candyTree, cakeFountain, waferRoll, turret, parapet. js/render/arena-build.js: zóny povrchu jako samostatné hladké plochy (poleva průsvitná a lesklá), boky desek s krémem a polevou, sloupy jako cukrové hole, všechny vlajky v jedné síti, nové dílny (roof, cake, fluff, wafer, water). Arény mají 10–15 sítí a 60–320 tis. trojúhelníků (vysoká kvalita).
- Verze 0.59.0: střelecké balónkové režimy (js/sim/arena.js: SHOOT(mode) pro blitz a balloons). Dárky jsou w.items.boxes na místech krystalů z plánu (vykresluje je ItemsView jako krabice), střely a pasti w.items.ents (klubíčko 'ball' s naváděním, odrazem od zdí a sledováním podlahy, šlehačka 'pud'). Los giftRoll: klubíčko ×1 (46 %), ×3 (20 %), šlehačka (20 %), štít (14 %). pop() bere balónek (ochrana, štít aktivní i v ruce); contact() ve střeleckých režimech balónky nebere, jen aktivní štít srazí soupeře. Výpad jen bez předmětu. Bot: bez předmětu jede pro dárek (target() vrací dárek), s klubíčkem drží odstup 13 m a střílí při míření < 0,3 rad, past položí za soupeře, štít použije proti blížící se střele. HUD: nápověda předmětů v aréně, počet nábojů, dárky na minimapě.
- Verze 0.67.0: opravy z prověrky sloučené s Astřinými verzemi 0.60–0.66. js/sim/long-course.js: přechodové body lead/tail u napojení prodloužení (9 zlomů, test R − hw > 3 m a ≤ 60° na 20 m pro všech 11 dlouhých tratí). js/sim/ai.js: opatrnost na úzkých cestách nad srázem bez okraje (CARE = 0,85, bez smyku), opuštění zkratky, na kterou se z místa nedá najet; pády do jezera na Čokoládové spirále 279 → 0 ve 144 závodech, Zkušební okruh 55 → 10. js/sim/playground.js: buben na opačné straně než pružina. js/main.js, js/ui/menu.js, js/ui/hud.js, js/input/input.js: výsledky GP hned (catchUp), Nastavení v pauze arény a GP, paměť výběru v nabídkách, Input.itemKey podle zařízení. js/sim/arena.js: citlivé zatáčení (EASY_TURN) a odklon od zdi pro hráče, třídy 24–34 m/s. Výkon: pneumatiky všech aut v instancovaných sítích podle druhu (View.tyres), krabice a rybičky v instancích jen do 150 m od hráčů. tests/track-graphics.js: kaskády jen u jezera dost daleko od silnic.
- Verze 0.67.1: klubíčko v arénách bez navádění (js/sim/arena.js): letí rovně, jen při výstřelu aimFix() natočí směr k předpokládanému místu setkání se soupeřem v kuželu AIM = 0,14 rad. Bot míří s předstihem podle doby letu a střílí, jen když je soupeř v kuželu. V závodě zůstává klubíčko naváděné.
- Verze 0.87.0: předmět zeď (js/sim/items.js: ITEM[9], wall(), wallHit(); WALL_AHEAD 42 m, šířka clamp(2hw−9, 3, 7), rozbití nad WALL_BREAK = 12 m/s, variant 0 perník / 1 šlehačka z this.rnd(); modely ze Scenaria assets/models/zed-pernik|zed-smetana.glb, ikona assets/ui/zed.png; AI dodge vidí zeď vždy). Želé kostky (js/sim/props.js: druh goo, gooRows() za řadami krabic mimo mosty, mezery a úseky odboček; hitGoo() se čtvercem GOO_HALF natočeným po trati, rychlost nejvýš GOO_V; vykreslení js/render/propsmesh.js jelly(): shader s prohnutím, vlnou a zmáčknutím z pružiny jiggle(), textura assets/tex/zele.jpg, náklon podle čtyř rohů). Track.fitBranch(): výška odbočky se v překryvu s hlavní tratí srovná s jejím povrchem (do 0,8 m plně, nad 1,4 m beze změny, vyhlazení ±4 vzorky). trackmesh.js: obrubník se nekreslí na jiné silnici (onRoad).
- Verze 0.88.0: Track.fitBranch() přepracováno: v překryvu odbočky s hlavní tratí (do 1 m za okrajem) cíl = povrch hlavní trati na obou okrajích odbočky (mainEdgeY na patře podle výšky, klopení po okraj), odbočka převezme i klopení; výška se pak spočítá jako nejmenší čtverce (fair(): váha 40 v překryvu, 0,1 jinde, 400 u mezery, druhá diference FAIR = 1000, pětidiagonální soustava). Zbytkový rozdíl nejvýš 0,25 m na hraně klopené trati, nejstrmější odbočky: drobky −22 % (dřív −16 %), římsa 21 % (dřív 16 %), oplatka −19 % (dřív −12 %). Track.ground(): hlavní trať má přednost před odbočkou do 3 cm. Testy: oplatka nad tratí přesunuta na 1380 m, čas na zkratce počítá i stav AI.
- Verze 0.88.1: fitBranch(): cíl z přímky proložené výškou hlavní trati v 9 bodech napříč odbočkou, které leží na její silnici (jinak okraje), překryv rozhoduje i bod na silnici (šikmé napojení), klopení v překryvu plnou vahou, váha 1200·√F, okolí skoku drží původní výšku i cíl. buildTerrain(): pod srovnaným úsekem odbočky (±8 vzorků, i most) terén nejvýš 0,3 m pod jejím povrchem do buňky za okrajem. Zbytkový rozdíl nejvýš 0,14 m v jednotlivých bodech šikmého dotyku (oplatka, drobky, lesní). Test skoku na šlehačce uznává dopad do společného úseku. Známé: most v kráteru (Čokoládová sopka, s = 191 m) má terén 0,17 m nad okrajem už od dřívějška.
- Verze 0.88.2: buildTerrain(): stejné omezení terénu (nejvýš 0,3 m pod povrchem do buňky za okrajem) i pod všemi úseky mostů (u konce mostu na svahu terén mezi vrcholy přečníval, kráter na Čokoládové sopce o 0,17 m). Mění se nejvýš 36 vrcholů na trať, nejvíc o 0,67 m, jen u konců mostů. Terén teď na krátkých i dlouhých tratích nikde nepřečnívá vozovku (vzorky −0,9/0/0,9 šířky).
- Verze 0.88.3: js/render/palac-hora.js převádí kilometráž paláce (1640–1700 m původní trati) přes track.def.extension.shift; na dlouhé Cukrové hoře stál palác o 330 m dál (na s 1670 místo 2858) a pilíře a ledové díly zasahovaly do silnice. solids-data.js: přegenerována jen mřížka cukrova-hora+ (tools/solids.js); ostatní tratě nástroj také mění (+25 až +187 buněk u dlouhých variant, Karamelové terasy i krátká) – nesouvisí s touto opravou, k prověření. Ostatní velké stavby (zámek, pavilon, továrna, orloj, spirála, chrám) prodloužení neposouvá. Kontrola předmětů v jízdním prostoru (0,3–2,8 m nad vozovkou): mimo mlhu zbývá lis orloje na Karamelových terasách (záměrný mechanismus, deska sjíždí až 1,3 m nad vozovku a auto jí projede) a markýzy na kraji rozšířené ulice v Perníkovém městečku.
- Verze 0.89.0: js/sim/orloj.js orlojBlock(): tlakové desky lisu (pressHeads: z.from + 5 + 9k, 7,8 m po trati, od 3 m od středu po okraj na state.side) jsou pevné při amount ≥ PRESS_SOLID = 0,85 (spodní hrana desky pod 1,8 m); volá se ve World.step po stepKart. ai.js dodge(): desky, které budou při příjezdu dole, sjíždějí nebo hlásí výstrahu, jsou překážka. Track.resolveContacts(): rampa je plný klín – boky a zadní čelo vytlačí auto, které je víc než 0,45 m pod povrchem rampy. tests/orloj.js: pevné desky. Měření: 3 závody 8 soupeřů na Karamelových terasách – 0 kroků pod spuštěnou deskou, 0 záchran.
- Verze 0.89.1: solids-data.js celé přegenerováno (tools/solids.js, dvakrát se stejným výsledkem). Přibyly hlavně pilíře viaduktů course-landmarks na dlouhých variantách (Bonbonové město +108, Čokoládová sopka +94, Čokoládová spirála +75, Čokoládový kaňon +25, Malinový motýl +187 buněk) a sloupy Karamelových teras (+46 / +92, u 37 / 208 buněk jiná výška). Žádná změněná buňka neleží na silnici ani na jejím okraji. Dominanty z landmarks.js stojí 54 m za okrajem terénu (nedosažitelné), drobná výzdoba má kolize přes track.scenery. 22 závodů (11 tratí × 2 semínka, dlouhé varianty) bez záchrany.
- Verze 0.90.0: js/sim/kart.js steerGuide() pro k.assist mimo arény: na silnici povolená odchylka od směru trati min(T.assistMaxDev = 0,9 rad, atan(mezera k okraji / předhled max(8, 0,9·v))); řízení ke zdi se u limitu tlumí, za limitem guide vrací; při malé rychlosti natočení přímo (over). Okraj se nehlídá, když bod 6/12/20 m před autem leží na hlavní trati nebo bezpečné zkratce (Track.onOtherRoad, r.ai[0] > 0), pak limit 1,35 rad. Ve vzduchu a mimo silnici směr k bodu hlavní trati před autem (max 0,2 rad), let ze zkratky bez zásahu (k.roadRib). Cíl napříč silnicí k.assistAim z World.step přes ai.js dodge() (objekty, pasti, lis); po stání s plynem (k.slowT > 0,6 s) střed silnice. T.assistRev = 2,5 m/s dozadu. Záchrana zaseknutého auta i s asistencí (slowT > 1), mimo trať po 1,2 s. Měření: 33 dětských jízd (11 tratí × 3 styly) dojede; počítačový jezdec s asistencí o −1 až +8 s pomalejší (riskantní zkratky zavřené). Test asistence: dítě.
- Verze 0.91.0: workshop-surfaces.js boxUV() (UV podle normály vrcholu), surfaceGain()/skinMat() (vzor se zachováním jasu). Vzory: view.js karosérie/lemy/volant glaze, srst ginger, pneumatiky sponge; decor.js květiny sugar (meadow.js tintMat, má přednost), kopce sponge, balónky glaze, tráva (festival.js mint) jelly, UV pro texturované druhy bez UV; landscape.js vrstvy skal mimo sladké krajiny cocoa/sugar, vzdálené hory sponge/sugar; trackmesh.js domy boxUV (pak sceneryMap('wall')). decor.js: instancované sítě mají jméno druhu. Soupis v prohlížeči: bez textury z ~30 mil. vrcholů na ~20 tis. na trať (svítící efekty, Hřebeny přes oblohu). Obrubník: glaze.js bez malované cukrové obruby (zůstává ztmavení u kraje a světla v tunelu), trackmesh.js u EDGE.none jen jedna pruhovaná krémová linka.
- Verze 0.92.0: fitBranch() přepsáno na tvrdou podmínku (váha 1e6) – dokud některý z 9 bodů průřezu odbočky leží na hlavní silnici, cíl = přímka proložená povrchem (≥ 3 body) nebo rovina hlavní silnice prodloužená pod průřez (mainEdgeY()[2]); klopení v překryvu přesně, návrat během 7 vzorků. Zbytek ≤ 0,09 m, max sklon římsa 21 %. Track.ground(..., prefer): ve stejné výšce má přednost pás, po kterém auto jede (kart.js předává k.rib); dřív vždy hlavní trať → soupeři v trychtýři zkratek chybovali (Bonbonové město 15 záchran / 6 závodů t3, teď 0). trackmesh.js: silnice odboček v plainB (polygonOffset +1/+2, −2 cm, odstín BRANCH_COL), díl celý na jiné silnici se nekreslí; curbs(): obrubníky jako běhy s profilem PROF, zúžení na koncích, bez wav, ochrana proti překřížení. items.js wall(): hledá místo bez mostu/srázu/mezery do +60 m. workshop.js separate(): nafouknutí dílů o 0,06–0,3 % (proti z-fightingu). tracks/bonbonove-mesto.js: stěny na zúžení uličky. Nástroje ve scratchpadu: zfight (detektor souběžných ploch), sweep (132 závodů), kidall.
- Verze 0.93.0: trackmesh.js onRoad() přesný test bodu proti úsekům silnic (mřížka 24 m); obrubníky po kusech [úsek, t0, t1] s průsečíkem půlením, konce v průsečíku se párují (do 3 m) a sdílejí pokosový řez, šířka v klínu min(0,8; 0,45·mezera); silnice odboček v síti roadB (stejný materiál a atribut lane jako hlavní, polygonOffset), open() ruší kůrku a přidává lem 0,3 m; track.js: povrch úseků odbočky se středem na hlavní silnici = povrch hlavní trati; terrace-decor.js sloupky mimo jiné silnice; course-landmarks.js hlavice pilíře pod nejnižším bodem desky; žebra tunelu (hw+0,6)/8; domy orientované podle tětivy okraje.
- Verze 1.14.0: trať Pendreková propast (tracks/pendrekova-propast.js, vykreslení js/render/propast.js a js/render/propast/*). def.propast = popis světa (zóny, značky, look = natočení, zdvih a rozšíření záběru kamery), def.air = rychlý návrat z pádu a pomoc při přeletu (kart.js, jen s těmito daty). kit.js slučuje díly podle materiálu a kreslí je přes multi draw s ořezem po shlucích pro každý výřez. Auta z košíčků a jezdci z modelů (view.js, assets/models/muffin-*). Testy: node tests/propast.js trat|cesty|zavody|let|deti|scena-kratka|scena-dlouha. Neměřeno na Legion Go S: snímková frekvence a doba stavby scény (zde asi 4 s).
- Verze 1.14.2: přidělování aut soupeřům a dalším hráčům v js/main.js je zpět jako v 1.13.0 (verze 1.14.0 dala všem košíček). Modely muffin-* používá jen auto 0 (košíček), příchuť podle jezdce.
- Verze 1.16.0: nové modely deseti aut ve stylu košíčku (`vuz-*.glb`), každé s vlastním tvarem. Úchyty jezdce, volantu, kol, světel, výfuků a antény jsou v `js/render/kart-fit.js` a hlídá je `tests/auta.js`. Růžová poleva aut 1–5 dostává barvu jezdce a snáší se s místním světlem v propasti. Dřívější modely zůstávají v repozitáři jako záloha, hra je nenačítá.
- Verze 1.16.2: rampa na věž v Pendrekové propasti měla pevnou plochu 15 m, viditelnou s lany skoro 18 m; auto na levém kraji (7,5–8 m od osy) projelo povrchem a boční stěna klínu ho vytlačila z můstku. Pevná šířka je teď 17,4 m a začátek rampy má sklon silnice (nová volba `bank` u objektu `ramp`). Kontrola: tests/propast.js let (nájezd po kraji).
- Verze 1.17.0: trať Duhový cukrovar (tracks/duhovy-cukrovar.js, vykreslení js/render/cukrovar.js a js/render/cukrovar/*, mechaniky js/sim/cukrovar.js). def.cukrovar = rozměry haly a kroužku, značky a natočení kamery. Barva auta k.dye, mašle k.bow, stav pásů beltState a třídičky litState počítá simulace z vlastního času, vykreslení a soupeři je jen čtou. Objekt na trati může mít `rib` (jede po odbočce) a `own` (kreslí ho scéna). Kontrola: tests/cukrovar.js po částech. Zbývá: zkratky Mycí žlab a Skluz v nejrychlejší třídě soupeře o 0,5–1,2 s zdrží, ověřit plynulost na cílovém zařízení.
- Verze 1.18.0: Duhový cukrovar má fyzikální materiály s mapou odrazů a fotografickými texturami (`assets/tex/cukrovar-*.webp`, v Assets.tex jako `c-*`), panorama a duny v `horizon.js`, drobné detaily v `trim.js`. Mosaz pozná shader podle barvy PAL.mint2. Pásy jsou v `M.belts` (tři úseky), skoky jsou objekty `ramp` bez `glide`. Balírna stojí na obručích ukotvených v silnici; visící díly hlídá tests/cukrovar-letajici.js (argument dl = dlouhá trať).
- Limonádová velryba, první podoba (před verzí 1.19.0) (`tracks/limonadova-velryba.js`), jízdní kostra a první grafika (velryba, tunel, moře); spuštění `?trat=limonadova-velryba`. Přepínané cesty jsou v `js/sim/cesty.js`: `def.ways` = tři hlavní pásy stejné délky, závory a páka. Každé auto jede po své variantě trati `k.trk` (zavřená cesta v ní není, ústí uzavírá běžný mantinel), objekty jen pro jednu cestu mají `way`. Simulace, která potřebuje trať auta, bere `k.trk || world.track`. Trasa se zadává lomenou čarou s poloměry zatáček. Kontrola: tests/velryba.js. Kreslení: `js/render/velryba.js` a složka `velryba/` (tvar.js = páteř a tři polohy těla bez Three.js, telo.js, tunel.js, more.js, utes.js, pristav.js). Každá cesta má vlastní vrstvu, vidět je jen otevřená; pod hladinou se podle kamery mění mlha a pozadí. Vykreslení, minimapa, kamera a objekty už cesty znají. Zbývá: přístav, útes, gejzír, zdymadlo a hráz do detailu, zvuky, nabídka.
- Limonádová velryba, druhá podoba: kolo 2 032 m, každý úsek má vlastní mechaniku v `js/sim/velryba.js` (střídavé pásy, vlna na molu, gejzír mláděte, limonádový vír, vodní skluz se závorou); stejné funkce čte simulace, soupeři i kreslení (`js/render/velryba/stroje.js`). Velryba a mládě mají společnou stavbu v `telo.js`, tvar hlavy a úsměvu je v `tvar.js`. Testy `tests/velryba.js` jsou rozšířené o `stroje` a `gejzir`. Okolí (domy, majáky, ostrůvky, lampy, bóje, rackové, fontána) staví `js/render/velryba/okoli.js`, zvuky trati jsou v `js/audio/velryba.js`; test `telo` hlídá, že velryba nezasahuje do silnic.
- Verze 1.19.0: Limonádová velryba je v nabídce tratí s vlastním obrázkem (`assets/ui/velryba.webp`) a přeletem před startem. Má jedinou délku (`def.single`), nastavení varianty trati na ni nemá vliv.
- Limonádová velryba, opravy po vydání 1.19.0: `def.fence` drží auto ve skoku nad silnicí, ze které vyskočilo; hřbet a dopad do víru mají zábradlí; zavřené ústí ukazuje zvednutá zábrana. Povrchy silnice a tkáně jsou v `js/render/velryba/povrchy.js`. Testy `skoky` a `scena-0` až `scena-2`.
- Verze 1.19.1: vydané opravy Limonádové velryby (okraje při skoku, volná silnice, zábrany, povrchy).
- Podmořská scéna velryby: `js/render/velryba/hlubina.js` (brány, město, záře, mládě nad tunelem), společné uniformy `uDusk`, `uSun`, `uLift` v `velryba.js`; hladina se pod vodou klene vzhůru, u ústí tunelu zůstává na místě. Kroužek cukrovaru se otáčí jen kolem své osy, kolizi těla, padáku a kamery hlídá test `krouzek`.
- Verze 1.19.2: oprava koblihy v cukrovaru, nový vzhled podmořských tunelů a cukrovaru.
- Břicho velryby: `js/render/velryba/bricho.js` (ostrov, maják, vrak, záře lamp, bubliny); společný uniform `uIn` (0 venku, 1 uvnitř) řídí šero a odlesky, nastavuje ho `more.js` podle polohy kamery.
- Verze 1.19.3: světlo a předměty v břiše velryby, moře nad vodou, světelné pásy v cukrovaru.
- Tělo velryby (`js/render/velryba/telo.js`): trup z průřezů v `tvar.js` s vybouleninami `bumps`, oči kreslené v materiálu `oko`, poleva jako výšková síť `cover`/`lift`, která pod silnicí třetí cesty zůstává níž než vozovka.
- Verze 1.19.4: nové tělo velryby a mláděte, nový obrázek trati v nabídce.
- Půlnoční symfonie (`tracks/pulnocni-symfonie.js`): noční koncert na jezeře, 1511 m. Pravidla rytmu jsou v `js/sim/symfonie.js` (120 úderů za minutu, takt 2 s, vše se řídí časem simulace): pruhy kláves a strun, otáčení desky, tlakové vlny v tubě, fanfára, bubny; kyvadlo metronomu je předmět `donut` s `own: true`, kreslí ho scéna. Zkratka `xylofon`.
- Grafika symfonie: `js/render/symfonie.js` a složka `symfonie/` (`svetlo.js` obloha a záře, `silnice.js` povrch cesty, `latky.js` materiály, `nastroje.js` nástroje); odraz v jezeře je zrcadlená kopie scény, jen při vysoké kvalitě.
- Zvuk symfonie: `js/audio/symfonie.js`; hudba se drží času simulace, klávesy, struny a xylofon hrají tóny právě znějícího akordu (`CHORDS` musí odpovídat skladbě). Zkoušky: `node tests/symfonie.js [část]`.
- Verze 1.20.0: nová trať Půlnoční symfonie, okraje tratí bez švů, velryba s mátovými zuby a jeřáby dál od obličeje.
- Výkon ve verzi 1.20.0 (obraz beze změny): obloha a obzory se kreslí až za pevnými tělesy (`js/render/pozadi.js`), instance nových tratí jsou po čtvercích (`kit.inst(…, { cell, far, dist })`), předměty na trati se vybírají podle záběru (`PropsView.cull`), aditivní oboustranné plochy mají jeden průchod, shadery trati se překládají při nahrávání (`View.bind`). Kontrola překladu shaderů běží jen při testech a s `?dev`.
- Verze 1.21.0: povrchy silnic starších tratí (`js/render/vzory.js`: vzor v metrech napříč a podél silnice, výška, odstín, lesk, odraz oblohy podle `ATM`; při přidání trati doplnit záznam do `STYLES`), zprůhlednění soupeře před kamerou (`js/render/pruhled.js`, hodnoty zvlášť pro každý výřez), záře želé gum u kol, pilíře Čokoládové spirály pod nejnižším místem mostovky, vnitřek tuby bez odrazu oblohy.
- Verze 1.22.0: klenby tunelů starších tratí (`js/render/tunely.js`: záznam v `THEMES` podle id trati, profil, světelné oblouky po 6 m, vlna světla; silnice pod klenbou má atribut `roof`), pilíře lanovek a vláčku hledají místo mimo silnice (`course-landmarks.js`), balony se zvedají nad vyvýšené silnice (`decor.js`).
- Verze 1.23.0: světelné pruhy na starších tratích (`js/sim/pruhy.js`: `compileLanes` samo hledá rovné úseky bez překážek, odboček, skoků a ledu, nejvýš tři na okruh; `js/render/pruhy.js`: pruhy a návěstní brána, barvy v `LOOK`; `tests/pruhy.js`), asistent vede auto i za letu (`airGuide` v `js/sim/kart.js`).
- Verze 1.24.0: nový led a šlehačka na silnicích (`js/render/polevy.js`, vzor ve světových souřadnicích, hloubka ledu posunem podle pohledu), výzdoba dlouhých mostů (`js/render/mosty.js`: ozdoby v `TOP`, přiřazení tratím v `THEMES`, místa hledá `bridgePosts`; `tests/mosty.js`).
- Verze 1.25.0: příprava grafické karty při nahrávání (`js/render/predehrev.js`, `warmUp` volá `View.bind`): jednou se vykreslí celá scéna včetně skrytých a vzdálených sítí do plochy 1×1 bod, takže se za jízdy nesestavují shadery ani nenahrávají sítě. Věci, které vznikají až v závodě, dodá `ItemsView.samples()`; instance s barvami kusů musí mít `setColorAt` už při vzniku; propast má `userData.prepare`. `tests/predehrev.js`. Do mapy stínů se z instancovaných sítí kreslí jen kusy v jejím dosahu (`js/render/stiny.js`, `tests/stiny.js`); stín dekorace nezmizí, když sama opustí záběr.
- Verze 1.26.0: časovka (`js/sim/casovka.js`: `Trial` vede pro každou medaili vlastní svět s jezdcem počítače souběžně s hráčem, `Run` je záznam jízdy desetkrát za sekundu; obtížnost medailí v `MEDALS`; `js/core/duchove.js` ukládá časy, medaile a záznam nejlepší jízdy, při plném uložišti maže nejstarší záznam; `js/render/duch.js` kreslí ducha; nabídka `timeTrial` a výsledky `openTrial` v `js/main.js`; pro ladění `?casovka=1&hned=1`; `tests/casovka.js`). Po úpravě délky trati se starý záznam jízdy nepoužije.
- Verze 1.27.0: hudba podle prostředí (`js/audio/hudba.js`: `SONGS` trať → skladba, `LOOPS` délky smyček, `ARENA`; stahuje se až při potřebě a rozbalená se drží jen jedna závodní; poslední kolo `HASTE`, pauza `HUSH`; chybějící soubor nahradí `hudba-zavod`). Nahrávky CC0 z Freesound, úpravy v `sounds/ZDROJE.md`. `Sound.frame(running, scene)`: `menu`, `zavod`, `pauza`. Symfonie se dál drží času simulace. Nová trať potřebuje záznam v `SONGS` (hlídá `tests/hudba.js`).
- Verze 1.28.0: soupeři ve zvuku a varování před střelou. `js/audio/souperi.js`: tři motory nejbližších soupeřů (`VOICES`, doslech `HEAR`), strana přes StereoPanner (při více hráčích uprostřed), výška podle vzájemné rychlosti, předjetí a zásahy opodál. `js/sim/hrozba.js` `threat(world, k)` jen čte stav; výběr cíle klubíčka je společný (`ballTarget` v items.js). Štítek `.hrozba` kreslí hud.js. Testy `tests/souperi.js`.
- Verze 1.29.0: nový vzhled bonusů. Modely jsou v `js/render/bonus-modely.js` (jeden lesklý materiál), efekty v `js/render/bonusy.js` (částice jedním voláním, štít, plameny, vlna, magnet, gumy, vlákno klubíčka), ikony v `assets/ui` jsou vykreslené ze stejných modelů. Test `tests/bonusy.js`.
- Verze 1.30.0: obměna bonusů (`js/sim/items.js`). Magnet: `pullTarget`, tah `PULL_GAIN`/`PULL_DRAG` přes `k.pull` v `kart.js`, u dotaženého auta zrychlení `SLING`. Želé gumy: rychlost silnice na každém povrchu. Zeď (ITEM[9]) nahradil sirupový déšť `rain()`: auta vpředu 3 s na 80 % rychlosti, štít ho zachytí, v první polovině ztráty nepadá a v čele se nespotřebuje. Štít při použití zrychlí na 0,9 s. Modely zdi `zed-*.glb` zůstávají v repozitáři jako záloha, hra je nenačítá.
- Verze 1.31.0: arénové zbraně ve stylu bonusů. Modely v `bonus-modely.js` (`prisavka`, `led`, `kobliha`, `bomba`, `namraza`, `balonek*`), přiřazení `GEAR` v `bonusy.js`, vlny a výbuchy z `arena.fx` kreslí `BonusFx.arenaFrame` (drobky v `battle.js` odpadly, záznam má navíc `weapon`). Zkratky se želé gumami změřené na 15 tratích: na nejvýhodnějším místě úspora nejvýš 3,7 s, velká část i bez gum.
- Verze 1.32.0: záznam jako přenos. `js/render/rezie.js` (`Director` střídá záběry, `RIDES` = kamery jedoucí s autem), `js/ui/prenos.js` (`Broadcast`: lišta, auto, kamera, rychlost; `lens` dá sledované auto na místo prvního hráče pro HUD a zvuk). Místa kamer v `js/render/kamery-data.js` počítá `node tools/kamery.mjs trat…` ze sítí tratě; po změně průběhu tratě nebo dekorací u silnice je potřeba data přepočítat (`tests/prenos.js` hlídá délku okruhu). Trať bez dat ukazuje kameru za autem.
- Verze 1.33.0: grafická větev `grafika/velryba-132` (popis v `docs/GRAPHICS_HANDOFF.md`) s úpravami po kontrole na všech tratích: odlesk oblohy u Phong materiálů (`look.js`) má barvu materiálu a strop, jinak bělaly pilíře Čokoládové spirály a šedla čokoláda i silnice; mokrá místa silnice u velryby jsou matnější (`velryba/povrchy.js`), jinak v nízkém slunci zrnila; světlá srst zůstává bílá i ve stínu, slabší obrys (`povrch-aut.js`); teplejší stíny u velryby.
