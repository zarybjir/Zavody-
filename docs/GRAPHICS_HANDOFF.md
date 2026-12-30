# Předání grafického vývoje – Sladké závody

Aktualizováno 2026-12-13, verze 0.28.0, build 58. Tento soubor je živý: po každém významném zásahu doplň změny, výsledky testů a zbývající rizika. Nezaměňuj implementovanou změnu s ověřeným výsledkem.

## Start pro další nástroj

- Repo: zarybjir/Zavody-. Pracovní větev: graphics-overhaul. [PR #1](https://github.com/zarybjir/Zavody-/pull/1). Výchozí větev v době zahájení: claude/ecstatic-cerf-fex053 (bb43cabb677e50165338a2fd912470610b95a3f0); main byla na stejném commitu. Před prací vždy ověř aktuální stav. Neslučuj PR ani neměň produkční větev bez výslovného souhlasu.
- Hlavní zařízení: Lenovo Legion Go S, SteamOS, 1920 × 1200. Telefon pouze k testům. Cíl je výrazně lepší pohádkový kart racing vzhled, nikoli fotorealismus. Priorita: čitelná dráha, členitá krajina, osobnost každé trati, živé prostředí. Výkon měřit zejména v split-screenu.
- Existující Three.js/WebGL hra bez npm pro běžný provoz. Zachovej fyziku, AI, kolize, data tratí a všechny zkratky. Grafické doplňky mimo vozovku nesmí měnit chování simulace.
- Další kontext: README.md, docs/NAVRH.md, docs/PLAN.md, CLAUDE.md.

## Historie a skutečný stav

| Verze | Implementace | Ověření |
| --- | --- | --- |
| 0.13.0 | Dortový obzor, balóny, máta, cukrové částice, měkké stíny, animace jezera, culling instancí. | Dříve 93/93 logických testů; všech osm tratí vykresleno v Chromium se softwarovým WebGL; 47 kontrol vstupu a herních funkcí bez kreslení trojúhelníků. Kompletní browser suite skončila na krátkém stisku START. Jediný porovnaný záběr 964034 → 713770 trojúhelníků. Nejde o měření FPS. |
| 0.13.1 | Textury i v low, menší canvas, delší timeouty podkladů, diagnostika chybějících textur, override ?gfx=high/medium/low. | Uživatel stále hlásil černé nebe a jednoduché části domů. |
| 0.14.0 | Ozdoby boků a zadních stěn GLB domů (house-detail.js), vylepšené náhradní fasády, střechy, košíčky, krém, listy. Modré pozadí a geometrická oblaka namísto obrázkové kopule. | Commit b3a70c1618bf5c95451f9ca0c216cfd83f2a744f. Vizuální ověření po změnách neprovedeno. |
| 0.15.0 | landmarks.js, osm druhů dominant, statické dávky a jednoduché animace; čtyři nové palety. Dokumentace předání. | Změny zdrojového kódu; testy ani browser render v tomto kroku neprovedeny. |
| 0.16.0 | Referenční louka, obloha a domy. Výchozí stav graphics-overhaul 9b74061, začleněny změny z claude/ecstatic-cerf-fex053 4c0bf01 (0.13.2), také main na 4c0bf01. Obě větve pouze čteny. | 93/93, podrobnosti níže. |

## Kontrolní bod 0.28.0 – vícepatrový Orloj

- Layout z 702a9b210d261ac88fa39c73b64b7b136e982b08: hlavní 1776.41 m, 893 vzorků, průjezd přes nádrž ve výšce 20–26 m nad dolní hrází a příjezdovým pásem. Hráz 196.9 m, zisk 22.5 m; štola 190.6 m, zisk 118.5 m; přeložený sešup 226.3 m, zisk 48.2 m (nikoli 347 m z odmítnutého návrhu). Hlavní silnice vstupuje do nové konstrukce orloje. Rampou na sešupu lze volitelně skočit na pokračování stejné odbočky, ne přes mezery na jiné patro. Původní tratě a jejich tuning neměněny.
- Rotační deska (main 1024–1044 m): poloměr 10 m, vratný pohyb, náběh i brzdění, .48 rad/s, tangenciální síla v kroku groundStep jen uvnitř desky. Vizuální úhel je integrál rychlosti; geometrie sleduje existující sklon vozovky. Nejde o pohyblivou nosnou lávku ani o přenos auta na jinou větev. Stavidlo, pás, lisy zachovány. Centrální věž s číselníkem a soukolími přemístěna podle odstupu od tratí. Pilíře viaduktu vynechávají jiné pásy pod sebou. UI trať přejmenována na Karamelový orloj, ID zůstává. 
- Před přidáním rotační síly a rampy: nové pásy 893+102+99+116 vzorků, bez neplatných středů či zasypání. 4 AI, seeds 42/73, 2 kola, střední třída, dokončeno 120.142/120.792 s simulace bez návratů, všechny 3 odbočky navštívené. Finální verze vyžaduje opakování testů a kontrolu křížení a modelů; další zápis níže. 
- Záměrně nedokončena skutečně pohyblivá nosná plošina, přeskok mezi rozdílnými pásy a ruční vizuální audit. Hlavní/výchozí větev nezměněna.

### Dokončení vícepatrového layoutu
- Commit 16b4072ced67e62765e8bc2b3bf924109e1ef851: tři volitelné stupňovité oblasti terénu po 5–6 m před standardním přizpůsobením silnici. V ostatních datech není def.terrain.terraces, takže se nic nemění. Čtyři závody 4 AI, 2 kola, třídy 0/1/2/3, seeds 42/73/19/42, dokončeny 144.950/120.792/103.183/91.333 s simulace bez návratů, všechny tři větve navštívené. Hráz a horní viadukt skutečně kříží (příklad x58.47/z90.12, y24.31 vs 8.89). 
- Commit ea3e1ac39b136ecf540aff82a44db322370f5f7a: sešup nově obsahuje 16.05 m skutečnou mezeru mezi horní lávkou a nižší terasou (s68.03–84.08), rampu s plachtěním, širokou dopadovou plochu; geometrická úspora 47.85 m. Vynucené AI průjezdy 2 kol, všechny čtyři rychlostní třídy: 2 plachtění v každé, nejméně 2 dopady na odbočku, žádný návrat. Časy 142.75/119.758/101.867/95.042 s simulace. Přidány odrazové/dopadové značky a test orloj-jump.js; starý test terasy vynechává neexistující povrch mezery.
- Ověření před změnou mezery: tests/orloj.js 1550/1550 a tests/terasy.js 1228/1228 v izolovaném V8, skutečné zdroje, náhrada node:assert/strict. 30/30 konstrukčních kontrol skutečným Three.js (3 kvality × 10 časů), 59 sítí, 13136/15840 trojúhelníků low/high pro orloj+terasy. Lokální git ls-remote znovu selhal na DNS github.com; žádný WebGL snímek. Nové značky, skutečný vzhled, FPS a ruční vyvážení se nesmí vydávat za ověřené.
- Rotační deska působí tangenciální silou, ale není nosnou plošinou měnící výšku nebo připojující různé větve. Tato složitější mechanika není součástí 0.28.0. Hlavní bezpečná trasa zůstává vždy dostupná.

### Finální ověření 0.28.0 (commit 55d93770d2f17b0c83533947c8b5d0d7a3bfc6d9)
- tests/orloj.js 1550/1550, tests/terasy.js 1222/1222, tests/orloj-jump.js 17/17; celkem 2789 asercí, skutečné zdrojové moduly v izolovaném V8 s převodem ESM a náhradou základních funkcí node:assert/strict. Nejde o přímý běh Node.
- 4 AI, 2 kola, items 2, fish true, skill .8: třídy 0/1/2/3 (seed 42/73/19/42) dokončeny v 144.958 / 120.608 / 102.808 / 91.075 s simulace, žádný návrat, všechny tři větve navštívené alespoň částečně. Počet zahájených plachtění 2/4/4/0; nejrychlejší třída skok v tomto běhu neprovedla, samostatný vynucený test všech tříd ověřuje dva skoky v každé.
- Reálné Three.js r170, skutečný Track, buildOrloj + buildTerraceDecor, 30/30 konstrukčních kontrol (3 kvality × 10 časů), 64 sítí, 13848 trojúhelníků low / 16552 medium-high včetně instancí, atributy/indexy/matice platné. Bez DOM textur a WebGL. 4 kaskády high / 2 low a 2 kotvy atrakcí high. Lokální git ls-remote znovu selhal na DNS; prohlížečový vizuální audit, FPS, ruční průjezdy, skutečná časová výhodnost cest a úplná regresní sada ostatních tratí zatím neověřeny.
- Zůstává stabilní hlavní bezpečná cesta a tři alternativy. Pohyblivá nosná lávka/rotační křižovatka přepojující pásy není implementována: deska je rotující povrch s tangenciální silou, ne změna topologie silnice. Skok je skutečná mezera s nižší dopadovou plochou. Nepovažovat za vizuálně schválenou finální mapu. Před sloučením PR zkontrolovat ve hře zejména průjezd věžemi, značení, průhledy na viadukt, kolize a split-screen.

## Kontrolní bod 0.27.0 – Orloj, etapa A
- Simulační mezikrok ed3a6ac02deb705f0714ebd4c614901b05fda35d: 1039 vzorků jízdních pásů (745+102+99+93), bez neplatných povrchů nebo zasypání >.4 m. Dvě kola autoDrive za 119.725 s simulace bez návratů. Dva závody 4 AI, třída 1, skill .8, seeds 42/73, 2 kola, items 2, fish true, dokončeno 98.675/96.417 s, bez návratů; v obou navštíveny všechny 3 větve. Skutečné moduly v izolovaném V8; nikoli Node/WebGL. Hráz nově 196.9 m vs 219.4 m, štola a sešup délka beze změny. Šířka sešupu až 22 m, klopení až .18 rad. Hlavní geometrie zůstává stejná, další přestavba layoutu v etapě B.
- MechanismState je společný zdroj fáze (24 s): stavidlo 12–15 s varování, 15–24 s vrstva karamelu, minimum násobku vmax .27; pás s posunem fáze 8 s, vpřed 0–11, zpět 14–22, jinak výstraha, síla ±7 m/s², vmax ×1.18/.45; lis střídá strany po 12 s, varuje před sestupem a zpomaluje boční pruh, střed ±3 m volný. Žádné skutečné blokování povrchu, rozdrcení ani fyzikální kapalina. AI předpovídá průjezd; bezpečná hlavní cesta vždy průjezdná. World volá mechanismus pouze když track.def.orloj; stepKart má volitelný efekt, původní parametry/tuning beze změny. 
- orloj.js v render: centrální strojovna a dvě soukolí, zelené/žluté/červené signály, karamelový povrch, pohyb vratných šipek a lisovacích hlav. Stav se aktualizuje world.time i při vypnutém ambientFx. Bez dalších render passů. Vizuální geometrie sama není kolizní; herní účinek je rychlostní zóna. Rozcestníky aktualizovány. Přidán tests/orloj.js a upraven tests/terasy.js. Vizuální test skutečného WebGL, čitelnost signálů a měření FPS zůstávají otevřené. 
- Další etapa B: skutečné křížení pater a dynamické nosné povrchy, vyvážení časových zisků. Přesný plán níže. Původní osm tratí neměněny; sdílená simulace upravena volitelně, souhrnné regresní testy je ještě potřeba spustit. Hlavní/výchozí větev nezměněny.

### Ověření etapy A
- Commit 8762500a110b7f1fd3bbe6088066e7312f423605: tests/orloj.js 1164/1164 asercí, tests/terasy.js 1052/1052. Skutečné moduly z GitHubu, izolovaný V8 převod ESM a náhrada základních asercí Node. Nejde o přímý běh Node.
- 24/24 konstrukčních kontrol skutečným Three.js r170 (3 kvality × 8 časových okamžiků, včetně změn fáze a resetu). 39 sítí, 3612 trojúhelníků low / 4780 medium a high včetně instancí, atributy, indexy a matice konečné. Bez WebGL, bez měření skutečných FPS. Zkušební okruh nemá aktivní režim orloje (compileOrloj vrací null); plná regresní sada starých tratí dosud neprovedena.
- Aktuální etapa nemá skutečně pohyblivou nosnou lávku ani nový vícepatrový layout s křížením. Hlavní silnice nebyla přetrasována. Stavidlo, pás a lisy jsou synchronizované rychlostní zóny, ne simulace kapaliny ani pevné pohyblivé kolize. Vizuální ověření umístění a čitelnosti signálů, synchronizace v split-screenu, skutečné časové zisky a další etapy B/C zůstávají otevřené. Neslučovat PR bez ověření.

### Plán a mezikrok
- Plán: [ORLOJ_PLAN.md](ORLOJ_PLAN.md). Původní 0.26.0 zachována v historii 0ee798984697ed85480592f8fe708c3db724ed62.
- Přesměrování hráze, širší klopený sešup, nové čisté orloj.js. Volitelný efekt v kroku simulace pouze při def.orloj; AI předvídá fázi odboček. Odstraněny staré boosty/rampa na hrázi a boost ve štole, dvě koblihy v místě lisů. Vizuální integrace a ověření následují; tato meziverze není finální testovací vydání.

## Kontrolní bod 0.26.0 – Karamelové terasy

- Uživatel požádal o rafinovanou novou mapu s terénem a aktivními prvky. Přidána devátá trať tracks/karamelove-terasy.js, registrace v main a Settings. Hlavní okruh 1480.9 m, výška 4–36 m, terén 640×640 m, mřížka 160×160, 17 kopců a depresí. Nádrž v jižní kotlině, severní plošina, šikmé sestupy a serpentina, povrchy cookie/cream/ice/caramel. Vše využívá původní Track/Props/Race; žádná změna fyziky ani osmi původních tratí.
- Odbočky: hraz 192 vs 219 m (27 m úspora, karamel, úzký most, boost a volitelná rampa), stola 191 vs 308 m (118 m úspora, stěny a tunel, boost), sesup 178 vs 278 m (100 m úspora, ledový svah a karamelový návrat). Zisky jsou geometrické, nikoli garantovaný čas. 33 skupin objektů/spouští, 7 pohybujících se překážek po rozbalení, 151 fyzikálních dekorací včetně lesů; žvýkačky mohou po nárazu sjíždět ze svahu, koblihy a perníčci mají fázované dráhy.
- Geometrický a jízdní test skutečných modulů ze zdrojového commitu 942f2ee8d78988f1f002fa35d046b62d23396322 v izolovaném V8 (ESM převod): 1040 vzorků pásů (745 hlavní + 98/99/93 větve + 5 rampa), všechny konečné, střed pokryt silnicí, bez vzorků zasypaných o >0.4 m. AutoDrive dvě kola hlavní trati za 120.217 s simulace bez návratů; čtyři AI, třída 1, skill .8, seed 42, items 2, fish true, 2 kola, race done v 98.808 s simulace, žádné návraty, každý navštívil všechny 3 větve alespoň částečně. Nejde o uživatelský nebo GPU test. Přidán tests/terasy.js; nový Node soubor nebyl přímo spuštěn. Před finálním vydáním ověřit jiné rychlostní třídy, AI seed, ruční průjezdy všech zkratek a split-screen.
- Vlastní karamelovo-pistáciová paleta, vrstvené útesy, sady, atmosféra, atrakce. terrace-decor.js přidává barevné rozcestníky se šipkou (text pouze s DOM canvas), pilíře pod mostem; čistě vizuální, bez kolizí, pouze pokud nalezne vhodné místo. Nový vizuální kód zatím bez WebGL ověření. Staré testy počtu tematických sad upraveny na devět; samostatný test nové mapy vedle původní sady.
- Hlavní/výchozí větev nezměněny. PR neslučovat bez vizuálního testu a vyřešení konfliktů. Další krok je herní audit nové tratě, zejména čitelnost rozcestí a vyvážení časových zisků alternativních tras.

### Dodatečné ověření nové mapy

- V8 s reálným Three.js r170 a skutečnou Track z commitu d125ab2e631a2da97268cb75a15667afb1c528f8: buildTerraceDecor vytvořil 3 rozcestníky (bez DOM, náhradní šipky), 5 pilířů a 15 ozdobných prstenců, celkem 14 meshů, žádný nekonečný atribut ani matice instancí. Vzhled textové CanvasTexture a směrových šipek ve hře nutno ověřit vizuálně.
- Skutečné výpočty umístění: 4 kaskády high / 2 low, 2 vhodné kotvy atrakcí high, 28 letících efektů high; kontrola rezervy kaskád od jízdních pásů prošla. Testy track-graphics.js a render-geometry.js rozšířeny o devátou trať. Plné Node/WebGL sady v tomto kroku nespouštěny. Online odkaz a FPS na Legion Go S neověřeny.

## Kontrolní bod 0.25.0 – kontrola regresí

- Výchozí commit e49e8f192681aa29fac2f62d9223c4e442c769c7. Opravy: částečně chybějící GLB předmětu nad autem nyní použije barevnou kuličku i pokud jiné předměty mají model; náhradní kola se vytvářejí jen při potřebě. DistantHouse při prázdném výběru použije všechny trojúhelníky. Sdílená geometrie staveb ze zdrojových GLB v trackmesh.js označena shared; disposeVisual respektuje sdílení i při smíšených značkách. Úklid nepoužitých alternativ dekorací a pomocných dílů balónu, větší mez pro pohyb plovoucích instancí. Assets.load ruší vypršené časovače po dokončení načtení a třídí diagnostiku chyb. Je určen pro jednorázový start, ne výměnu zdrojů za běhu.
- Strom GitHubu (bez zkrácení) ověřil přítomnost všech 74 očekávaných GLB souborů. Nejde o ověření parsování jejich binárního obsahu. Lokální git ls-remote selhal na DNS github.com; skutečný WebGL render není dostupný. Vendored Three.js r170 lze načíst přes konektor a spustit v izolovaném V8; pokus načíst celou scénu narazil na limit počtu volání konektoru. Přidán reprodukovatelný CPU test: node --experimental-loader ./tests/three-loader.js tests/render-geometry.js [id trati], Node 22, skutečná knihovna z lib/, bez externí sítě; ověří atributy a indexy road/decor/sky při chybějících GLB ve všech třech kvalitách. Tento nový soubor zatím nebyl spuštěn v Node.
- Před sloučením nadále nutné skutečné WebGL snímky (všechny tratě a split-screen), kontrola FPS na Legion Go S a vyřešení dříve zjištěných konfliktů PR. Simulace, hlavní/výchozí větev a tracks/** nedotčeny.

### Dílčí testy reálného Three.js po opravách

- Pro commit 742f2a0566e4694e3f2337083251468f6fd07d5b byla přes GitHub načtena přesná vendored knihovna Three.js r170 (lib/three.module.min.js, blob 282d1087068fab752a7e59b65aaa61c8b0a4be8c). Izolovaný V8 loader převáděl ESM exporty/importy; Assets/GLTFLoader a URL byly pro nevyužité načítání podkladů nahrazeny prázdným rozhraním. Bez WebGL.
- 24/24 kombinací témat a low/medium/high: skutečné landscapeModels, themedHorizon, buildLiving, animace v čase 1.7 a 0, konečné atributy a matice, indexy v rozsahu a uvolnění scén. Syntetické kotvy, nikoli plná trať.
- 8/8 palet oblohy, konečné barvy a vypnutý zápis hloubky; 6/6 kombinací hladiny s/bez čokoládového efektu ve třech kvalitách, animace a konečné atributy/matice, úklid. Syntetická výšková mapa.
- Celou konstrukci buildTrack/buildDecor nad všemi skutečnými tratěmi limit konektoru nepovolil dokončit. Nový test render-geometry.js je připraven, ale nebyl přímo spuštěn. Nelze vydávat dílčí CPU kontroly za vizuální test nebo plný Node/WebGL test. Před sloučením je potřeba skutečný snímek, kontrola grafických regresí a FPS na Legion Go S.

## Kontrolní bod 0.24.0 – adaptivní výkon a diagnostika

- Výchozí commit b531a022f257a9be35a1a7b6ae1a25cdb6743a59. performance-data.js: 3 úrovně doplňkového detailu, pokles po 1.5 s pod 48 FPS, návrat po 8 s nad 57 FPS. Pouze při zapnutém dynamickém rozlišení, mimo menu/pauzu a automatické testy. Vedle stávající DynRes, nikoli její náhrada. Zmenšuje dosah drobných dekorací a obrysů, posouvá práh LOD domů. Velké tematické kopce, hlavní modely, vozovka a fyzika beze změny. Vypnutí dynamiky obnoví detail i měřítko. Nejde o garantovaný FPS cíl.
- Decor: výběr instancí do předalokovaného Uint32Array, přepis matrix/color GPU atributů jen při změně seznamu viditelných indexů, zachování samostatného výběru pro každý výřez; přepínání detailu nezasahuje do simulace. HouseLOD reaguje na rozpočet, levná síť domů zůstává viditelná. dispose.js deduplikuje geometrie/materiály/vlastní textury při úklidu jedné větve, respektuje shared/keep, použit v View a Stage. mergeParts uvolní dočasnou neindexovanou kopii. Cache assetů se ponechávají pro opětovné použití; nejde o úplný audit životnosti GPU objektů.
- Diagnostika F2 nyní sčítá render.info za celý snímek včetně všech výřezů, uvádí průměr a p95 času snímku z reálných RAF intervalů (ne omezeného sim dt), úroveň detailu, počty geometrií a textur (nikoli velikost VRAM). Ignoruje návrat z neaktivní karty a dlouhé přerušení >2 s. Změny rozlišení zůstávají v existujícím nastavení, redundance resize omezena. P95 je čas snímku, nikoli čistá GPU latence.
- Ověření: 14 kontrol čistých výpočtů a zdrojové integrace prošlo v JavaScriptu. Přidán tests/performance.js do tests/graphics.js. Lokální git ls-remote skutečně selhal na DNS github.com; Node a Chromium jsou instalovány, ale kompletní checkout a binární assety nejsou dostupné. Plné WebGL testy, stabilita GPU paměti při opakovaném přepínání tratí a FPS na Legion Go S nejsou ověřené. Před sloučením otestovat 1/2/4 hráče, pokles a obnovu detailu, restart, změny tratí a F2. Hlavní/výchozí větev, js/sim/** a tracks/** nedotčeny.

## Kontrolní bod 0.23.0 – atmosféra, světlo a kontrola dosavadních změn

- Výchozí commit 113a4885c57272bbc3a6a8542f5be791a2a1a953. atmosphere-data.js definuje osm barevných profilů oblohy, oparu, oblaků a intenzit světla; low má kratší dosah mlhy. Assets.makeSky používá existující geometrickou kopuli bez externích map; odstín horizontu souhlasí s fog, vrchol oblohy a jemný sluneční nádech jsou barvy vrcholů. Sky i oblaka mají depthWrite=false a záporné renderOrder, takže oblaka nemají zakrývat vzdálené objekty svým zápisem hloubky. Scene.background je vždy neprázdná barva. Stage přebírá louku. Vzdálená vrstva tematických hor dostává jemný opar už ve vrcholových barvách.
- View přizpůsobuje vysoké kvalitě rozlišení stínové mapy podle počtu výřezů: 2048 / 1536 / 1024 px pro 1 / 2 / 3–4 hráče, poloměr 38 / 36 / 34 m. Při změně rozměru uvolní mapu a nechá Three.js vytvořit novou. Nejde o nové průchody ani záruku FPS. Trackmesh přidává levné zastínění prohlubní podle okolních výšek do barev vrcholů. Žádné skutečné SSAO ani postprocessing.
- Kontrola skutečných dat tratí v JS (zdrojové moduly z GitHubu, jednoduchý převod ESM pro izolované spuštění): verze 0.22.0 měla 2 vhodné kotvy atrakcí na každé trati, 28 letících efektů kromě vaty (13), 4 kaskády na zkušební/kaňonu, 2 na perníku/sopce, 1 v bonbonovém městě, 0 na louce. Přidán záložní jemnější výběr mělkého břehu s nezměněnou rezervou >15 m od silnic a dekorací. V prototypu skutečných dat louky vznikla 1 vhodná kaskáda; finální ověření viz případný následující zápis.
- 50 dílčích kontrol atmosféry, zastínění a integrace prošlo v JavaScriptu. Přidán tests/atmosphere.js. git ls-remote zde skutečně selhal na DNS github.com; Chromium je instalováno, ale celý repozitář a binární assety nejsou lokálně dostupné. Žádný nový WebGL snímek ani měření FPS. Ověřit zejména oblohu ve všech kamerách, stíny při přepnutí 1/2/4 hráčů, vzhled břehů, viditelnost atrakcí a barvy sněhové trati. Před sloučením nutné souhrnné vizuální testy; PR má dříve zjištěný konflikt.
- Fyzika a data tratí nedotčeny. Hlavní/výchozí větev nezměněny. Následuje optimalizace a integrace testů, skutečný Legion Go S zůstává jediným zdrojem měření cílových FPS.

### Souhrnná kontrola po 0.23.0

- Ověření proti konkrétním commitům 21e69ffdd5f2fdad7f6a9310be9f36578e644012 a f7dc5b3288cc405bc9bcbe41702be0a1a714cb71: sedm testovacích souborů (materials, lake, landscape, landscape-themes, kart-visual, living, atmosphere) prošlo v izolovaném V8 prostředí s načtenými skutečnými zdrojovými moduly přes GitHub, jednoduchým převodem ESM importů/exportů a náhradou základních funkcí node:assert/strict. První běh odhalil zápornou nulu v flagOffset; opravena na +0 a living.js znovu prošel. Celkem 20 373 ověření assertion, převážně kontrola bodů geometrie/prostorového indexu. Nejde o běh v Node ani o render. Šest ostatních sad od opravy vlajky nezměněno.
- Finální výpočty skutečných dat všech osmi tratí (Track z repozitáře; 24 dodatečných ověření bezpečných vzdáleností):

| Trať | Kaskády high / low | Atrakce high | Letící efekty high |
| --- | --- | --- | --- |
| zkusebni | 4 / 2 | 2 | 28 |
| piskotova-louka | 1 / 1 | 2 | 28 |
| cokoladovy-kanon | 4 / 2 | 2 | 28 |
| pernikove-mestecko | 2 / 2 | 2 | 28 |
| bonbonove-mesto | 1 / 1 | 2 | 28 |
| cukrova-vata | 0 / 0 (bez čokoládových kaskád) | 2 | 13 |
| cokoladova-sopka | 2 / 2 | 2 | 28 |
| cukrova-hora | 0 / 0 (bez jezera) | 2 | 28 |

- Přidán samostatný reprodukovatelný Node test tests/track-graphics.js a vstupní soubor tests/graphics.js pro všech osm grafických sad. Tyto nové soubory v Node ještě nespouštěny; ekvivalentní výpočty a aserce proběhly výše. Před sloučením spustit node tests/graphics.js, node tests/run.js, node tests/visual.js /tmp/louka high 1920x1200 a testy pro další tratě. Vizuální ověření, externí testovací URL a měření FPS zůstávají otevřené.

## Kontrolní bod 0.22.0 – živý svět

- Výchozí commit dc826b63fce7c4a424c5afb85768b4ea6cbaa7ea. living-data.js definuje osm tematických kombinací (kolotoč, vyhlídkové kolo, fontána, oblačná a krystalová atrakce), čistý výběr kotev a animace. chooseRides vybírá max 1 low / 2 medium-high z existujících dortových kopců; rezervuje vzdálenost středu > poloměr + 25 m od mapy všech jízdních pásů, odstup 75 m mezi atrakcemi a vynechává kotvy mlýnů na louce. Při absenci vhodné kotvy se atrakce nevytvoří. Decor zachová pozici a kolizní rozměry kopce, vynutí tematickou vrstvenou variantu pod atrakcí. Nejde o nové herní překážky.
- living.js slučuje statickou konstrukci i rotor; kabinky vyhlídkového kola mají vlastní jedinou instancovanou dávku a udržují svislost. Fontána má 12/24 animovaných kapek, vlajky jsou malé deformované plochy. Drobné okolní efekty (motýli, cukrové jiskry, vata, žhavé kapky) max 10/28 na trať v jedné instancované dávce, kotvené u existujících dekorací, ne na silnici. Aktualizace jednou za snímek, stejný čas nevyvolá přepočet, ambientFx=off zmrazí animace v čase 0. Bez externích assetů, postprocessingu nebo nového render passu. Opraveno uvolnění pomocné geometrie rotoru mlýna.
- Ověření: 176 kontrol čistých výpočtů a zdrojové integrace v JS (včetně bezpečných kotev, 96 kombinací letu, 72 poloh fontány). Přidán tests/living.js pro Node; zde zatím přímo nespouštěn. Pokus git ls-remote selhal na DNS github.com; žádný nový vizuální test ani měření FPS. Nutno ověřit počty a viditelnost atrakcí na skutečných osmi tratích, průnik podstavce do kopce, vzdálenost od zkratek včetně plachtění, střih při změně kamery, reset a ambientFx. Před sloučením prioritně provést plný test od 0.16.0.
- Hlavní/výchozí větev, js/sim/** a tracks/** nedotčeny. Další etapa: sjednocení osvětlení, materiálů a atmosféry, reálné GPU profilování a řešení konfliktů PR pouze na pracovní větvi.

## Kontrolní bod 0.21.0 – vozidla, postavy a závodní efekty

- Výchozí commit 3d011e00186897687d4d7e9c849257f82f34a33e. Z původních Blender modelů zachovány detailní korby, nárazníky, kola i výfuky. Nový kart-detail.js nabízí šest různých procedurálních náhradních korb (včetně cukrového nárazníku, světel a výfuků), sloučených a cachovaných podle barvy/typu; fallback není identický s GLB. Původní kolo při chybě modelu má nyní poloměr .395 jako GLB. Kart-motion.js obsahuje čistou funkci vizuálního pohybu, která pouze čte stav k, předchozí rychlost a dt.
- View: tlumené naklánění, zvedání a komprese korby podle dopadu/zrychlení, posun kol a vyhlazené řízení. Jezdec (i fallback) má pivot v sedadle, naklání se a lehce pohupuje; Stage používá stejný pivot při výběru a na stupních. Nejde o kosterní animaci uší/končetin ani fyzikální odpružení. Jednoduché dvojité kuželové plameny (jeden sloučený mesh na auto) nahrazují starý jeden plamen; pozice podle tools/blender/krajina.py. Měkký kontaktní stín z malé sdílené DataTexture, zeslabuje a rozšiřuje se při skoku. Posypka ve festival.js rozlišuje drobky od driftu/boostu, stále jedna instancovaná dávka pro hráče; lokální jiskřičky jen při driftu/boostu. AmbientFx vypíná doplňkovou posypku a kolísání plamene.
- Ověření: 43 dílčích kontrol čistých výpočtů a zdrojové integrace v JavaScriptu prošlo, včetně 36 kombinací rychlosti, dt a dopadu. Izolovaný node tests/kart-visual.js prošel v Node v22.16.0 (OK: vizuální animace a kontaktní stín). Oba zdrojové soubory byly lokálně rekonstruovány a jejich Git blob SHA se přesně shodují s commitem: kart-motion.js 8f1f3430d6055e507d5e77827dde1be646d991c0, kart-visual.js 5442cad92c064232bad39bf58ce706ec5a93ca4b. git ls-remote v tomto kroku skutečně selhal na DNS github.com. Bez plného repozitáře a lokálního WebGL nebyl ověřen vzhled, výkon ani kompletní testy. Na skutečném zařízení ověř všech šest korb a osm jezdců, výběr auta/podium, dopad, drift, jízdu pozpátku, plachtění, předměty, zásah, low/high a 2/4 hráče. Zvláště prověř průniky postavy a výfuku, směr otáčení zrcadlených kol, chování stínu ve svahu a čitelnost jisker. Před sloučením zkontroluj celý rozsah změn od posledního vizuálně ověřeného 0.16.0.
- Simulace, kolize a data tratí nedotčeny. Výchozí větev ani main neměněny. Následuje živý svět a finální sjednocení, ale prioritou zůstává reprodukovatelný GPU test.

## Kontrolní bod 0.20.0 – větší tematická úprava všech tratí

- Výchozí commit d54fd026d67c4e09bede4d3549a079a00b1e1d35. Uživatel požádal o pokračování ve větších celcích. Rozsah: krajina všech osmi tratí, ne nová jízdní geometrie. landscape-data.js definuje osm palet a šest geometrických profilů: piškotový kopec, dort, čokoládový útes, želé, vata a krystal. Dvě varianty tvaru na téma, 10 segmentů low / 22 medium-high; normovaný poloměr nejvýše 1 a výška 0–1. landscape.js vytváří barevné sítě a instancuje přes stávající decor.js. Nahrazuje 55–95 % stávajících dortových dekorací (deterministicky), zachovává x/z, poloměr a fyzikální horní okraj; vrchol není kolizní plocha. Starší GLB zůstávají u zbývajících objektů.
- Dvě vrstvy tematického horizontu v jediné síti; vně terénu, rozdílné šířky a výšky. Původní skyline ve festival.js ponechán jako nevyužitý helper. V trackmesh.js obarvené vrstevnice skutečných svahů podle sklonu, výšky a šumu; žádná změna terénní geometrie. Žádné nové render pass ani externí soubory.
- Sady na zkušebním okruhu, louce, Perníkovém městečku a Bonbónovém městě nahrazují část lízátek v deterministických skupinách, používají existující meadowModels. Květinové skupiny a máta řidší v otevřených místech, s kontrolou vzdálenosti od pásu i pro vedlejší trsy. Ostatní témata ponechávají původní drobné sladkosti.
- Lake-sites.js: index překážek po 16 m dlaždicích, přesný původní kruhový test uvnitř buňky; výpočet kaskád již neprohledává všechny dekorace při každém vzorku. Lake-effects.js: low kaskáda Lambert; při stejném čase (ambientFx vypnuté) nepřepisuje instance opakovaně.
- Ověření v JS: 70 kontrol (8 témat × 2 kvality × 2 varianty × 2 kontroly geometrie, rozdílné siluety, vrstvy svahů, shoda indexu s původním testem na 7 800 bodech, integrace). Přidán tests/landscape-themes.js. Celý repozitář nelze v lokálním prostředí naklonovat (ověřeno git ls-remote: Could not resolve host github.com), vizuální ani plné logické testy této verze nebyly spuštěny. Výkon na Legion Go S neměřen. Ověřit kompozici všech osmi tratí v high/low, zejména čokoládové útesy, krystaly, viditelnost dominant proti obzoru, přepnutí tratí, výřezy 2/4, kolize původních dekorací a případný vizuální průnik. PR před prací hlásil mergeable=false; neslučovat bez ověření konfliktů.
- Zachováno js/sim/**, tracks/**, hlavní i výchozí větev. Další větší celek: detailní auta/postavy, lepší animace kol a jezdce, efekty driftu, pak skutečné GPU profilování a odstranění vizuálních regresí.

## Kontrolní bod 0.19.0 – terén a živé břehy

- Výchozí commit 442cf3992c90fd10e81e4acff29afe38b4cebd37. Uživatel požádal o kvalitnější texturu krajiny a vodopády, bubliny, proudy, oplatkové břehy. Ground-data.js vytváří periodický vícefrekvenční neutrální detail ve třech variantách (crumb, crystal, cream), ground.js cache 256 nebo 512 px, anisotropie, mipmapy; standardní Lambert/Phong a existující high bump. Původní tex.ground se používá nadále na drobkové vozovce, ne na terénu. Plynulejší barevné skvrny a makrovariace ve vrcholech, beze změny pos a idx. Nejde o nový heightmap terénu.
- Lake-sites.js vybírá max 4 (low 2) vhodné přirozené svahy: 0.9–5.5 m pod hladinou v ústí, 0.65–16 m nad hladinou u zdroje, rezerva >15 m od mapy všech silnic/ramp/zkratek, vyloučení průniků střednice s dekoracemi, min. 55 m mezi ústími. Pokud žádné místo nevyhoví, efekt nevznikne. Lake-effects.js kreslí sloučenou kaskádu podél svahu a vrstvené oplatky v ústí, dvě instance dávek pro kapky/bubliny a zvětšující se kruhy. Vše vizuální; žádná změna fyziky. Pohyb řídí world.time/ambientFx, bez zrcadlového průchodu. Nejde o fyzikální proud, samostatné skutečné víry ani simulaci bublin. Vylepšen periodický normálový vzor jezera.
- Ověření: 10 kontrol čisté matematiky a integrace zdrojového textu v JavaScriptu prošlo (periodic ground all modes, texture shape/alpha, texture contrast, different material variants, sites exist, wet endpoints, road excluded, no lake excluded, distance spacing, flow integration); syntetický břeh vytvořil 2 míst. Přidán tests/landscape.js, v Node přímo nespouštěn. Nelze stáhnout celý repo do lokálního prostředí kvůli DNS github.com; žádný nový vizuální test ani měření FPS. Nutno ověřit počet a viditelnost kaskád na skutečných tratích, zejména Piškotová louka, kaňon, sopka. Zkontrolovat průniky pásu do terénu a zakrytí ústí. Kaskáda může být jen mírná peřej podle sklonu. Ověřit břehy, přepínání tratí, split-screen a vypnutí ambientFx. Před sloučením zopakovat plné testy. Main ani výchozí větev nezměněny.

## Kontrolní bod 0.18.0 – jezera a osvětlení

- Výchozí commit 2190b2a046ddc7019ef4cf8e430a4718ad36c7b4. Uživatel upozornil, že se mu nelíbí jezero. Zvolený styl: hustá tekutá čokoláda, nikoli modrá voda. Vyměněna fotografická dlaždice hladiny za hloubkový barevný detail a animovanou normal mapu. Původní tex.lake zůstává pro karamelovou vozovku.
- lake-data.js je čistá matematika: vzorkuje stejnou triangulaci výškové mapy jako trackmesh.js, světlejší mělký karamelový lem a tmavší hlubinu, periodické vlny. lake.js vytváří 256×256 (low) nebo 512×512 barevnou DataTexture, v medium/high navíc periodickou 128×128 normal mapu s posunem UV. Hladina má pořád pouze dva trojúhelníky a stejnou fyzikální výšku; žádná změna simulace, žádný nový render pass, žádné zrcadlové renderování okolí. Ztmavení břehů je pouze barva vrcholů terénu.
- High přijímá existující stíny na hladině. Low je statický Lambert, medium/high Phong. Moře cukrové vaty zachováno bez čokoládových vln, sopka má teplejší lem. AmbientFx předává nulu jako dříve. Vlastní mapy hladiny se uvolní při přepnutí tratě v View.bind.
- Světlo: mírně snížené hemisférické světlo v medium/high, zesílené slunce, méně růžová barva odrazu od země. Bez postprocessingu a nového stínového průchodu. Nutno zkontrolovat případné přesvícení.
- Ověření: 12 kontrol čistých funkcí a integrace zdrojového textu v JavaScriptu prošlo (terrain corner, terrain triangle A, terrain triangle B, terrain clamp, periodic waves, shore brighter, hot color, texture shape and opacity, UV orientation, normal texture, normal variation, one surface and no changed sim). Přidán reprodukovatelný node tests/lake.js, v tomto kroku nebyl přímo spuštěn v Node. Lokální git ls-remote selhal na DNS github.com; plné herní a WebGL testy ani skutečný Legion Go S nebyly ověřeny. Zkontroluj vizuálně jezero na louce, kaňonu a sopce v high/medium/low, břehy zblízka, split-screen, přepnutí tratě, pohled vzad a ambientFx. Nejde o skutečné odrazy okolí nebo simulaci kapaliny.

## Kontrolní bod 0.17.0

- Výchozí commit d729c6423b450ec1b6fd37cf0184168b33c890eb. Změny pouze renderu, dokumentace a samostatného testu; simulace a definice tratí beze změny. Výchozí větev ani PR nebyly sloučeny.
- material-profiles.js definuje 13 profilů; materials.js vytváří standardní Lambert (low) nebo Phong (medium/high). V high používá existující barevné textury také jako slabý bump (přibližný reliéf; žádná změna geometrie), v medium bez bump. Žádné nové průchody ani externí zdroje. Nejvýše čtyři samostatné skupiny neprázdných nepiškotových úseků místo jedné; existující plošky a UV zachovány.
- assets.js vytváří dva malé bezešvé detaily ledu a krému deterministicky při všech kvalitách. Karamel sdílí existující texturu čokolády, drobky terénní detail. Chybějící obrázky nezabrání vykreslení jednobarevného materiálu. Animace jezera zůstává v medium/high, low je statické.
- merge.js cachuje materiály podle lesku a profilu; staré volání tintMat(bool) zůstává kompatibilní. Dekorace v decor.js a meadow.js rozlišují pečivo, krém, želé, listy, lízátka a látku balónů; domy mají tlumenější odlesk. Nejde o skutečnou průsvitnost želé ani fyzikální PBR.
- Izolovaný Node test materiálů prošel: soubory material-profiles.js a tests/materials.js byly lokálně rekonstruovány z GitHubu, ověřeny shodným Git blob SHA (f103c10d37b603a8cab3f2e8c4ee4e2559838307 a ad99c2d7ed620fd1adeb9f4d1f3b244a88365f1c); závislost tune.js byla nahrazena pouze přesným exportem SURF_IDS z repozitáře. Výsledek: OK: materiálové profily, povrchy, fallbacky a režimy kvality. Nejde o integrační test celého repozitáře. Při této etapě se nepodařilo stáhnout celý repozitář do lokálního prostředí (DNS github.com); plnou sadu ani WebGL render se nepodařilo spustit. Staticky ověřeny mapování ID podle tune.js, změněné importy, rozsah změn a data profilů. Výsledky 0.16.0 se nesmí vydávat za testy 0.17.0.
- Před sloučením zkontroluj v high/medium/low led na Cukrové hoře, karamel a čokoládovou hladinu v kaňonu/sopce, krém na zkratkách, domy, louku a přepnutí tratí. Pozor na příliš silný bump, lesk a výkon na GPU. Zopakuj tests/run.js, tests/visual.js a tests/browser.js, zaznamenej FPS na Legion Go S.

## Kontrolní bod 0.16.0

![Piškotová louka 40 metrů za startem](louka-016.jpg)

- `js/render/meadow.js` staví dávkované modely třešňového sadu, pistáciových kopců a květů. V decor.js nahrazují vybraná lízátka a dorty, květy používají mřížku máty. Animace máty i mlýnů respektuje ambientFx. V landmarks.js jsou oba mlýny na stávajících pevných kopcích poblíž (78,105) a (-237,-134). Při změně seedu ověř kotvy. Horní části mlýnů a koruny jsou dekorativní. Simulace, výšková mapa, kolize a data tratí jsou beze změny proti oběma rodičům.
- `trackmesh.js` rozděluje horní plochu hlavní piškotové silnice do tří proužků s barevným přechodem. Na krajnici vidíš tmavší kůrku. Stíny pod stromy jsou ve vrcholech terénu. Paleta v theme.js. Obloha v assets.js má barevné vrcholy bez obrázku, stínovaná oblaka a modré pozadí scény.
- Z výchozí větve jsou převzaté GLB, jejich generátory i rozdělení řad domů včetně low. Starý house-detail.js odstraněn, jinak by se okna překrývala. Při výpadku modelu včetně těla mdum-t se použije funkční varianta nebo náhradní fasáda. F2 hlásí i nedostupné GLB. Dálkové modely domů vynechávají malé souvislé díly pod 0,94 m podle úhlopříčky. View přepíná dávky před každou kamerou ve vzdálenosti 115 m (low 65 m) od povrchu obalové koule, kontury do 56 m. Zkontroluj přechody za jízdy.
- `node tests/run.js` 93/93. `node tests/visual.js /tmp/louka high 1920x1200` 9/9 záběrů v Chromium se softwarovým WebGL (lokální cesta k binárce nastavena přes preload). Čtyři místa, potok před rampou, lesní cesta, drobky a výřezy 2/4 s vypnutou animací prostředí. Kontroluje chyby WebGL, konzoli a podklady. Snímky prohlédni ručně, skript neporovnává pixely.
- Doplňková kontrola v Chromium/SwiftShader 960×600 přes statický server, stejný postup přes view.bind a view.frame jako v tests/visual.js. Všech osm tratí v high i low, včetně Perníkového městečka 347 m a Bonbónového města 208 m. Vždy načteno 74 modelů, žádná chybějící textura ani chyba WebGL. Na statickém serveru vrací kontrola api/version očekávané 404. Na prohlédnutých snímcích obloha barevná, fasády zdobené. Fyzický telefon a Legion neověřeny.
- Srovnání trojúhelníků high pro jednu kameru 0.15.0 → 0.16.0 na 40/300/670/930 m ve stejném pořadí: 911998 → 807270, 687996 → 612134, 954570 → 836546, 689418 → 636958. Perníkové městečko 80 m před a po zapnutí zjednodušení vzdálených domů v rámci 0.16.0: 2768702 → 1550786. FPS na zařízení zbývá změřit.
- `node tests/browser.js` s plným vykreslováním během práce na této verzi skončil na START (150 ms) a následném čtení bGas z null na řádku 70. Samostatný běh se zakázanými metodami drawArrays, drawElements a oběma instancovanými variantami přes Playwright addInitScript prošel 47/47 včetně ovladačů, odpojení, záznamu a dotyku. Zopakuj plný test na GPU a ověř včasné snímání událostí.

## Mapa kódu

- js/main.js: výběr tratí, grafická kvalita, renderer, smyčka, diagnostika, nastavení a menu.
- js/core/settings.js: schéma voleb, ukládání; ambientFx zapíná pohyb krajiny a posypku. DynRes řídí rozlišení.
- boot.js / version.json: import mapa s verzovanými moduly; zvyšuj build při každém vydání. Lokální server podporuje automatické aktualizace; pro test použij statický server, aby se testovací větev nechtěně nepřepsala.
- js/render/assets.js: podklady z assets/tex, assets/models, assets/ui, procedurální obloha, textury a diagnostika. GLTFLoader; náhradní tvary při nedostupnosti souborů.
- js/render/view.js a stage.js: závodní a výstavní scéna; jedna společná scéna, více kamer; správa životnosti geometrie a materiálů.
- js/render/trackmesh.js: geometrie vozovky, terénu, staveb a hladin; vizuál vychází z dat simulace. distantHouse a houseLOD řídí detaily domů.
- js/render/decor.js: dekorace dle track.scenery, dlaždice, instance, culling per kamera; festival.js: obzor, máta, posypka. landmarks.js: samostatná vizuální kulisa vně terénu (výjimkou jsou oba mlýny), volba pomocí track.id; 2 (low) nebo 3 dominanty, každá sloučená do jedné statické sítě, případně animovaný větrník/kapky/plovoucí ostrov. Umístění dle blízkosti k hlavní trati. Žádné castShadow.
- js/render/theme.js: barevné palety podle ID trati a theme.
- js/render/merge.js a outline.js: mergeParts, tintMat, kontury. Blender zdroje v tools/blender/; původní GLB jsou v assets/models.
- js/sim/** a tracks/**: autoritativní simulace a data. Nepřepisuj kvůli vizuálu.

## Dominanty 0.15.0

| ID | Kulisa |
| --- | --- |
| zkusebni | Vícepatrový dort s lízátky |
| piskotova-louka | Piškotový větrný mlýn |
| cokoladovy-kanon | Čokoládová kaskáda |
| pernikove-mestecko | Perníkový hrad |
| bonbonove-mesto | Bonbónový palác |
| cukrova-vata | Plovoucí sladkostové ostrovy |
| cokoladova-sopka | Kaskáda horké čokolády |
| cukrova-hora | Cukrové krystaly |

## Reprodukce a testy

1. Checkout graphics-overhaul v samostatném adresáři; ověř aktuální HEAD a version.json. Spusť z kořene `python3 -m http.server 47120` (statický server, bez autoupdate).
2. Otevři http://127.0.0.1:47120/index.html?gfx=high&hned=1 ; `?trat=pernikove-mestecko&gfx=high&hned=1` pro domy. Pro automatickou jízdu přidej `&auto=1&seed=5`. Pro split-screen použij `?hraci=4&gfx=high&hned=1` s odpovídajícími ovladači, jinak hra může pozastavit závod.
3. `node tests/run.js` a `node tests/browser.js` (druhý vyžaduje Playwright a Chromium). U browser suite zaznamenej GPU, rozlišení, zda jde o software, a všechny chyby; pokud selže, neoznačuj ji jako prošlou.
4. Vizuálně zkontroluj menu a závod, všechny tratě v high i low, nové dominanty za různých úhlů, pohled vzad, přepnutí tratí, 2/4 hráče, vypnutí ambientFx, hladiny a zkratky. Na domcích sleduj švy, průniky oken, střechy a odsazení dekorací. Ověř webglcontextlost a chybějící podklady.
5. Na Legion Go S změř skutečné FPS a stabilitu snímků při 1920×1200 s high i medium, dynres zap/vyp a 1/2/4 hráči. F2 nebo klepnutí na diagnostiku ukáže GPU, textury, počet vykreslení a trojúhelníků. Zaznamenej model APU a nastavení TDP. Neodvozuj FPS z počtu trojúhelníků.
6. Rychlá online kontrola: GitHack lze použít s konkrétním SHA z graphics-overhaul, `https://rawcdn.githack.com/zarybjir/Zavody-/<SHA>/index.html?gfx=high`. Je to externí služba a funkčnost není zaručena. GitHub Pages konfiguraci se nepodařilo ověřit/upravit. Preferuj lokální test nebo izolované staging nasazení.

## Známá rizika a další priority

- Černá obloha byla uživatelem hlášena i po 0.13.1; nový postup z 0.14.0 zatím nepotvrzený na jeho zařízení. Ověř skutečné číslo verze, načítání a konzoli. Nepředpokládej, že bug zmizel.
- U domků uživatel hlásil detaily pouze místy. Původní GLB mají zdobená průčelí, zbytek stěn jednoduchý; fallback dříve obsahoval ploché panely. V 0.16.0 nahrazena modely z výchozí větve.
- Modely při timeoutu přecházejí na fallback. Diagnostika rozšířena v 0.16.0, testovat pomalé připojení. Původní mergeParts bere první mesh; při budoucích importech více meshů a UV mapování ověř transforms, textury a barvy.
- Dominanty mimo louku jsou vnější kulisy, ne nová jízdní geometrie. Mohou být zakryty existujícími horami nebo mlhou; ověř čitelnost na všech tratích a dolaď polohu. Vodopády jsou stylizované kaskády s pohyblivými kapkami, ne fyzikální kapalina.
- Další etapa: ručně komponované okolí hlavních zatáček, větší rozmanitost prostředí v bezpečných zónách, detailní materiály a skutečné LOD pro drahé GLB. Kontroluj uvolnění geometrie při výměně tratě a výkon při více kamerách.
- Neslučuj před kontrolou grafiky a testů. Zapiš do tohoto souboru výsledky, přesné příkazy, commity, chyby a rozhodnutí.

## 0.40.0 – vyhlídkové tratě (16. 12. 2026)

- Zkušební okruh má šestnáctimetrový most, dva pruhované oblouky, pilíře a lana. Sjezd navazuje na upravený začátek lávky. Za tunelem je vyvýšená klopená zatáčka.
- Piškotová louka má 1332 m, hřeben 30 m nad startem a dvě výškové úrovně v lesní části. Upravené klopení, terén, napojení drobků a pozice objektů. Původní časy zkratek je třeba přeměřit.
- Společné směrovky a odstíny piškotu se přidávají do stávajících sítí. Dekorativní pilíře a směrovky nemají kolize.
- Ověření: node tests/run.js (95/95), mapy obou tratí, vzorkování terénu a zjednodušená projekce geometrie bez textur. Test render-geometry.js kontroluje deset tratí ve třech kvalitách bez GLB a WebGL.
- Chybí kontrola výsledného obrazu v Chromium (chyběla binárka), pohledu při sjezdu, průjezdů se čtyřmi hráči a výkonu na zařízení.

## 0.41–0.42 · 16. 12. 2026

- Adaptivní rozlišení mění velikost bufferu před kreslením. Změna po vykreslení mazala hotový snímek. Na Legion Go S ještě ověřit černé a bílé záblesky při kolísání výkonu.
- Zkušební okruh dostal klopené esíčko, skok na levé straně mostu a kočičí portál. Jeskyně v trackmesh.js sleduje profil trati a sdílí konstrukci se sovím tunelem.
- Čokoládová spirála je druhá ve výběru. Polohu dortu, arkád a stavidla v js/render/spirala.js váže na trasu střed (100, 65) a vzdálenosti podél trati. Při změně spline překontrolovat průjezd spodním závitem. Dort a stavby jsou jedna síť, animované proudy druhá.
- Ověření zahrnuje tests/run.js, tests/render-geometry.js ve třech kvalitách a simulaci kola osmi aut ve všech třídách. Náhledy přes Three.js a OpenGL ES neověřují výkon prohlížeče na Lenovu.

## 0.43 · 16. 12. 2026

- Materiál piškotové silnice skládá glazeRoad s předchozím shaderem povrchu. Atribut lane ukládá příčnou polohu, vzdálenost v metrech a typ úseku (0 bez značení, 1 silnice, 2 galerie). Kontrola v tests/render-geometry.js porovnává počet hodnot s počtem vrcholů.
- Odlesky aut v glazeBody používají směr kamery aktuálního hráče. Záře luceren na spirále se kreslí v jedné průhledné síti s testem hloubky. Na nízké kvalitě zůstávají rozsvícená tělesa bez záře.
- Profil twilight v atmosphere-data.js zapíná soumrak v sky.js. Přímé světlo ve view.js zůstává výš než kotouč slunce, aby i při západu byly stíny čitelné na vozovce.
- Při další zkoušce na Legion Go S změřit FPS na horní mostovce a v děleném obrazu.

## 0.44 · 16. 12. 2026

- workshop.js spojuje ručně tvarované díly do sítí s barvami vrcholů. racers.js sdílí geometrii jezdců, kol a zadních dílů mezi závody. Soupeři a nízká kvalita používají méně detailní modely. Při výměně výběru aut se sdílené sítě zachovají.
- Šest základních karoserií zůstalo z GLB. Původní soubory jezdců a kol jsou v repozitáři, hra je už nestahuje. Obrázky jezdců v HUD se neměnily.
- patisserie.js staví dvě průčelí v rozsahu parcely 8 × 6 m. Třetí varianta zůstává původní dům. Stromy v meadow.js využívají stávající instance i pozice kmenů.
- tests/render-geometry.js kontroluje rozměry a konečné hodnoty geometrie pro všech 48 kombinací jezdce a vozu ve dvou úrovních detailu. Náhledy z OpenGL ES zahrnují výběr všech osmi jezdců i záběry z tratí. Zbývá měření na Legion Go S.

## 0.50 · 16. 12. 2026

- Nová domovská obrazovka v index.html a js/ui/menu.js používá dvě dlaždice na řádek a scénu výběru vozu. Garáž předává výstavní scéně úhel, který lze měnit i za běhu animace.
- js/sim/cup.js počítá výsledky po uzavření každého závodu. Soupisku drží js/main.js pro celý pohár.
- Dortová pevnost sdílí funkci height a polohu pilířů mezi js/sim/arena.js a js/render/fort.js. Vnější okruh je ve výšce 0, ochoz 5 a nádvoří 10 metrů. V aréně se používá vlastní řízení a fyzika střetů se stejným pevným krokem jako závod.
- Ověření zahrnuje simulace, kontrolu geometrie, zkušební průchod ovládáním nabídky bez prohlížeče a snímky z Three.js přes OpenGL ES. Playwright v tomto prostředí neměl spustitelný Chromium. Na zařízení zbývá zkontrolovat rozložení menu, ovladače a výkon.

## 0.51 · 16. 12. 2026 · build 78

- Dortík používá profilovanou korbu z racers.js s otvorem pro sedadlo, volantem, krémem, jahodami a nápravami. Jednodušší síť pro soupeře a nízkou kvalitu. Velikost jezdce se řídí korbou, konce šály jsou kratší.
- assets.js vytváří dlaždici piškotů s tištěným vzorem, póry a posypem. Povrch cookie ji používá i s procedurálním reliéfem. Dekorace lízátek mají ve střední a vysoké kvalitě spirálu po obou stranách.
- Virtuální ochrana okraje neblokuje návrat zvenku. Na zemi lze přejet nízké oplocení z terénu dovnitř. Na krajních 1,5 m vozovky se lze vrátit i z terénu až 2 m pod vozovkou mimo mosty a rampy. Záchrana z mezery hlavního pásu nechává 55 m na rozjezd.
- 108/108 testů včetně 12 doskoků vedle dráhy na Cukrové hoře a Malinovém motýlu. 33 kontrol geometrie. Statická kontrola 48 kombinací v garáži a záběry z Piškotové louky a Karamelových teras přes Three.js a Mesa GLES. Playwright postrádá Chromium. Na Lenovu ověřit plynulost, chování při driftu a nájezdy pod ostrým úhlem.

## 0.52 · 16. 12. 2026 · build 79

- Arény mají poloměr 124 m. Dortová pevnost má rozšířený vnější okruh, Želatinový flipper je rovný s otevřeným středem. Režimy blitz, king, gems a balloons mají společné řízení, kameru a směrovou nápovědu pro každého hráče. V lize se vůz vrátí za dvě sekundy. Animace a fyzika používají stejný seznam prvků z js/sim/playground.js. Instance se vykreslují jednou na druh a výřez.
- Pružiny a pojízdné odrážeče leží na šesti tratích mimo střední stopu. Při zkoušce na zkušebním okruhu auto po skoku vyjelo mimo zatáčku, proto je pružina na rovnějším úseku. Nižší závodní bubny lze přeskočit. Doskoky na čtyřech lávkách mají plynulý přechod ze 13 na 8 m. Dortík má samostatný volant s rukavicemi a zadní brzdový panel.
- node tests/run.js prošlo 113/113, včetně 24 skoků ve čtyřech rychlostech. node --experimental-loader ./tests/three-loader.js tests/render-geometry.js prošlo 33 kombinací. Osm zápasů řízených počítačem, kontrola nabídky s náhradou DOM a snímky přes Three.js a OpenGL ES pro jeden a čtyři výřezy. node tests/browser.js chybí Chromium. Na zařízení zbývá ověřit čitelnost směru na dělené obrazovce, odezvu výpadu, kameru u věže a výkon.

## 0.53.0 · build 80 · 17. 12. 2026

- Dlouhé varianty všech 11 okruhů sestavuje js/sim/long-course.js. Při úpravě původní trati ověř body napojení, posun vzdáleností objektů a návaznost zkratek. Ve víceúrovňových úsecích musí terén uvolnit i spodní vozovku.
- Pohyblivé dominanty jsou v js/render/course-landmarks.js. Na Lenovu zkontrolovat hlavně plynulost průjezdu pod vlakem a lanovkou, viditelnost dolní vozovky a čitelnost nových bonusů při rozdělené obrazovce.
- Na původních okruzích se součet vítězných časů snížil z 542,64 na 499,31 s. Měřeno vždy jedno kolo, čtyři těžcí boti, třída 1, seed 53, bez předmětů a dorovnávání. Změny zahrnují i zvýšení výkonu nejrychlejších botů.
- Prošlo 116 testů simulace a 66 kombinací geometrie. Osm botů dojelo na všech dlouhých okruzích ve třídách 0, 1 a 3 s předměty a rybičkami. V nejrychlejší třídě se občas uplatní návrat na trať. Snímky z rendereru přes Mesa bez HUD. Playwright neměl k dispozici Chromium, výkon v prohlížeči ani na Lenovu nebyl ověřen.

## 0.54.0 · build 81 · 17. 12. 2026

Čokoládovna je výchozí aréna. Rozměry plošin a překážek v js/sim/factory.js sdílí model,
minimapa i fyzika. Při úpravě rozložení zkontrolovat také napojení navigačních bodů,
pozice startů a krystalů. Kamera pod ochozem omezuje výšku podle spodní strany mostu.
Snímky přes Mesa zahrnují podjezd, ochoz a celou halu. Vyzkoušet na Lenovu zejména
sjezd z horní rampy při pohledu dozadu a čitelnost ukazatele patra ve čtyřech výřezech.

Simulace odehrála 48 zápasů s 2, 4 a 8 boty ve všech čtyřech třídách a režimech.
Menu včetně restartu ověřeno s náhradním DOM. Prohlížeč Chromium v testovacím prostředí
chyběl, ovládání a výkon na skutečném zařízení zůstávají k ověření.

## 0.55.0 · build 82 · 17. 12. 2026

Modul js/render/workshop-surfaces.js vytváří a sdílí šest sad textur až při prvním použití.
Na nízkou kvalitu stačí barevná mapa, střední a vysoká kvalita přidávají normálové mapy. Odraz světlíků
je aproximace v shaderu. Textury pohyblivého proudu mají vlastní posun, uvolní je disposeVisual.
Projekce UV očekává nespojené trojúhelníky z workshop.finish(). Při změnách geometrie
zkontrolovat spáry na válcích, přechody po hranách a odlesky v pohybu.

Kontrola přes Mesa zahrnula tři kvality Čokoládovny, obě původní arény a lanovku na Cukrové hoře.
Na Lenovu zbývá změřit čas prvního načtení, stíny ve čtyřech výřezech a výkon při průjezdu kolem kotlů.
Chromium pro test Playwrightu nebylo dostupné.

## 0.60.0 · build 87 · 17. 12. 2026

Základem je 0.59.0 včetně pěti arén a střeleckých režimů. Úpravy jsou ve vykreslování tratí.
Modul js/render/ridges.js staví ze dvou pásů jednu síť za terénem, při každém výřezu ji
vycentruje cull. Vzor záměrně nemá kolize ani paralaxu blízkých objektů. Při kontrole
sledovat spoj obou konců panoramatu a přechod do mlhy. Sníh a lístky v breeze.js používají
jeden instancovaný průchod, vypínají se při nízké kvalitě, při poklesu detailů na úroveň 2
a v označených tunelech. Led používá stylizovaný odlesk oblohy, bez dalšího průchodu scény.

Porovnány záběry z Mesa na stejných místech dlouhých tratí. Cukrová hora 1820 m,
Piškotová louka 120 m a Perníkové městečko 348 m. Na Lenovu ověřit plynulost hlavně
na vysoké kvalitě se stíny stromů ve více výřezech. Chromium pro Playwright chybělo.

## 0.61.0 – Perníková vesnička

- `shopfront.js` staví výlohy a odděluje rámy od svítících tabulek. `arena-build.js` slučuje fasády do čtyř sítí na blok, aby Three.js mohl vynechat bloky mimo záběr.
- `village.js` přidává řetězy světel a vodu. Kapky používají jednu instancovanou síť, nízká kvalita ponechává jen pevné proudy. Polohu domů i kolize dál určuje původní plán.
- Ve srovnávacím záběru z (33, 0, 47) směrem k zápornému Z na vysoké kvalitě v 1920 × 1080 klesl počet trojúhelníků z 802 530 na 737 466, počet volání vzrostl z 69 na 108. Jde o jeden snímek přes Mesa. Na Legion Go S zbývá změřit plynulost včetně rozdělené obrazovky.
- Test geometrie kontroluje počet výloh a okenních sítí i pohyb kapek. V tomto prostředí chyběl Chromium pro Playwright.

## 0.62.0 – Čokoládovna

- `chocolate-line.js` staví dopravníky, topeniště a potrubí. Pralinky používají jednu instancovanou síť. Druhá vykresluje páru nad kotli na střední a vysoké kvalitě.
- Odlesky topenišť a zářivek počítá materiál dlažby v místních souřadnicích haly. Při posunu kotlů z (±23, ±21) nebo úpravě mostu upravit i polohu světel a linky.
- Rošty sledují sklon lávek. Vnější pás používá materiál pochozích plechů. Jízdní plochy, průjezdná výška v simulaci i chování pásu zůstávají stejné.
- V záběru z (0, 0, 49) k zápornému Z na vysoké kvalitě v 1920 × 1080 se počet volání změnil z 64 na 66 a počet trojúhelníků z 357 724 na 422 948. Měřeno na Mesa, výkon na Lenovu zbývá ověřit.

## 0.63.0 – Dortová pevnost

- Modely bran, zahrad, kleneb, znaků a vnějších hradeb staví `castle.js`. Brány spojují zídky v místních souřadnicích (−6, 72) a (6, 78). Při úpravě plánu pevnosti přeměřit také jejich polohy a cesty.
- Dlažba a trávník se míchají přímo na terénu. Textura trávy 512 × 512 se se stálým seedem vytvoří jen jednou. Kolize a povrchy v simulaci zůstaly stejné.
- `tests/render-geometry.js` ověřuje výšku osmi průjezdů paprskem od povrchu vzhůru na všech třech kvalitách. Ověřeno vykreslení na Mesa. Chromium pro Playwright chybí, plynulost na Lenovu zbývá změřit.

## 0.64.0 – Želatinový flipper

- `pinball.js` staví neonovou desku, brány, noční město, mantinely a model pálky. Značení pevných terčů v materiálu stolu vychází z poloh (±18, 42) a (0, 62).
- `playground.js` zachovává kruhové čepy a přizpůsobuje modely sklonu stolu po natočení. Obě pálky sdílejí geometrii stejné délky. Výstraha používá čas závodu, periodu a fázi z fyziky. Kolize a načasování švihu zůstaly stejné.
- Test ověřuje délku ramene a jeho výšku před švihem i během něj, tři barvy signalizace a výšku osmi oblouků. Na Mesa prošly všechny tři kvality. Ve stejném záběru z (0, −56) při vysoké kvalitě vzrostl počet volání z 89 na 96 a počet trojúhelníků z 308 726 na 336 618. Chromium pro Playwright chybí, výkon na Lenovu zbývá změřit.

## 0.65.0 – Zmrzlinový pohár

- `sundae.js` staví kornouty, makronky, šlehačku, oblouky a zavěšenou třešeň. Oblouky spojují původní sloupy na kružnici o poloměru 32 m. Věnec je samostatná animovaná síť. Průjezd kontroluje paprsek ze středu 3 m nad povrchem, nad modelem koruny.
- Tři varianty materiálu zvýrazňují mramorovanou zmrzlinu, zpomalující prstenec a kluzký okraj. Hranice povrchů a kolize zůstaly beze změny. V `playground.js` mění vertex shader velikost krystalu podle hloubky ve výřezu konkrétního hráče. Sběr předmětů se nemění.
- V pohledu z (0, 94) k zápornému Z na vysoké kvalitě v 1920 × 1080 zůstalo 81 volání a počet trojúhelníků vzrostl z 376 414 na 497 510. Všechny kvality vykresleny na Mesa. Chromium pro Playwright chybí, na Lenovu zbývá ověřit plynulost.

## 0.66.0 – Auta, jezdci a brzdy

- V `view.js` se výška a podélná poloha sedadla řídí indexem karoserie. Při výměně GLB zkontrolovat také polohu rukavic vůči volantu. Dortík má vlastní volant s rukavicemi. Hlava se otáčí kolem krku, trup kolem sedadla.
- `racers.js` skládá disky podle karoserie a barvy jezdce. Brzdové segmenty mají pro každé auto samostatný materiál. Test geometrie kontroluje spodní část trupu při náklonu pro 6 aut × 8 jezdců ve dvou úrovních detailu. Při vydání proběhla i kontrola s načtenými modely a vykreslení garáže a Perníkového městečka na Mesa. Chromium pro Playwright chybí, výkon na Lenovu zbývá ověřit.
- `brakeSpeed` v kart.js sdílejí arény a okruhy. Na rovině při 26 m/s s automatickým plynem a plnou brzdou vychází v obou případech 13,98 m za 1,09 s. Testy v tests/sim.js hlídají průběh zpomalení.

## 0.68.0 – Hlavní nabídka a závodní HUD

- Rozměry panelu v index.html čte stageInfo v js/main.js pro posun 3D kamery. Při změnách zachovat stejnou hranici pro orientaci na výšku v CSS a v kódu kamery. Pohyb v seznamu je stejný pro místní verzi s ukončením hry a pro web.
- js/ui/hud.js skládá spodní řádek pro každý výřez samostatně. Prázdný řádek skryje CSS. Volná jízda zachovává rychloměr, arény používají vlastní navigaci a pokyny k předmětům.

## 0.69.0 – Kontakty a závětří

- V js/sim/contact.js počítá bumpPair impuls podél spojnice aut. slideWall tlumí rychlost podél stěny podle úhlu. V aréně používá funkci jen fyzika aut, střely a speciální mantinely mají vlastní odraz. Virtuální zábradlí asistence nespouští kontakt.
- kickSide a kickLong popisují směr rány vzhledem ke karoserii. contactId umožňuje ozvučit událost jen jednou, contactT drží efekt 0,18 s přes několik kroků simulace. Pohyb karoserie a záblesk na straně zásahu se počítají bez otřesu kamery.
- Závětří v závodě vyžaduje stejnou větev silnice, podobný směr, rychlost obou aut alespoň 14 m/s, odstup 2,5 až 14 m a boční rozdíl do 1,65 m. Při vybočení se započítá i boční rychlost. Po 0,52 s turba lze další připravovat až po doběhnutí dvousekundové prodlevy měřené od aktivace.
- Vykreslení využívá stávajících šest jisker hráče. Proudnice závětří jsou herní ukazatel, zůstávají i při vypnuté posypce. Náraz, závětří a turbo ověřeny v simulaci a na Mesa. Playwright zde nemá Chromium.

## 0.70.0 (build 98) – kamera, auta a souboje

- `js/sim/cars.js` drží parametry šesti aut v pořadí garáže. World přebírá volbu přes `opts.cars`. Při změnách parametrů ověř i přehrání závodu se smíšenými auty a přenos nárazu v aréně.
- `cleanPasses` v `js/sim/contact.js` sleduje dvojice po aktualizaci pořadí. Při míjení je mezera nejvýše 0,95 m. Kontakt nebo brzdění předjíždějícího pokus zruší. Odměna prodlouží turbo až o 0,28 s do limitu 0,65 s a zachová případné delší turbo.
- `ChaseCam` v `js/render/view.js` reaguje na drift, let a zrychlení. Přepínač `actionCam` je v grafice. Test kamery je v `tests/render-geometry.js`.
- `js/input/rumble.js` používá dual-rumble, pokud ho prohlížeč a ovladač podporují. Přepínač `rumble` je v nastavení ovladače. Testy používají simulované ovladače. Na Legion Go S zbývá posoudit intenzitu vibrací.

## 0.71.0 (build 99) – arény

- Pravidla a cíle nových režimů jsou v `js/sim/battle.js`. V `arena.js` se řeší vstup, pořadí a návraty. Demolice ponechává zbývající životy během návratu. Trezor v Čokoládovně je v přízemí, koruna zůstala na ochozu.
- `js/sim/machinery.js` počítá polohy pohyblivých objektů v pevném kroku. Jejich stav je v konkrétním zápase, plán mapy se sdílí. `js/render/battle.js` vytváří modely s povrchy dílny, vyznačuje cíle a přidává materiálům scény efekt rozpadu. Při opakovaném použití stejné mapy musí View.bind nejprve obnovit původní shadery.
- V arénách mají předměty 5 až 10 vlastní význam v `js/sim/weapons.js`. Nevkládat je do tabulky losování silničních závodů. Standardní střela i speciální projektily využívají odrazy od statické geometrie plánu. Pohyblivé stroje reagují na auta, dráhu střely neblokují.
- Testy simulace zahrnují 25 kombinací nových režimů s osmi boty. `node --experimental-loader ./tests/three-loader.js tests/battle-view.js` ověřuje nové modely a ukazatele čtyř hráčů ve všech 45 kombinacích se simulovaným DOM. Na zařízení zkontrolovat ovládání úhybu, čitelnost menších výřezů, dostupnost českého hlasu a výkon.

## 0.72.0 (build 100) – kolize modelů

- Po změně dominant nebo tvaru trati obnovit data pomocí `node --experimental-loader ./tests/three-loader.js tools/solids.js`. Využívá přibalené Three.js a uloží řezy modelů u terénu do `js/sim/solids-data.js`. Hotová hra čte přímo data, obejde se bez instalace a generování. Klíče s + jsou dlouhé okruhy. Malé ozdoby, vzdálené kulisy a rostliny nemají samostatné pevné obrysy.
- `Track.structures()` doplňuje sloupy bran a zkušebního mostu. `sc.solid` obsahuje i původní pevné dekorace. Vykreslování dekorací dál používá `sc.items`.
- Sloupy v arénách sdílejí lokální polohu v `p.posts` a světový obrys v `P.supports`. `machineWalls` v `js/sim/machinery.js` odděluje reakci na pevný stroj od poškození. Platí také pro střely. Průjezdy pod mostem a jízdu po střeše testuje `node tests/run.js "oprava 72"`.

## 0.73.0 (build 101) – řízení v závodě

- V simulaci se během prvních 0,18 s poskoku postupně mění přilnavost i rychlost otáčení. Pro další ladění zachovat vazbu mezi časem poskoku a nástupem smyku v `js/sim/kart.js`. Jiskry i HUD čtou společné `mtLevel`.
- Na rovině bez asistence v závodní třídě při nájezdu rychlostí 46,8 m/s se za první sekundu směr pohybu při plném rejdu změní o 33° běžně, 49° smykem a 54° smykem s brzdou od 0,3 do 0,5 s. Jde o směr rychlosti, karoserie je ve smyku natočená víc. Ověření pomocí `node tests/run.js 'zatáčení:'`.
- Při úpravě závislosti smyku na rychlosti je potřeba udržet v souladu `driftRate` a výpočet nájezdové rychlosti v `cornerSpeed` v `js/sim/ai.js`.

## 0.74.0 (build 102) – kuželky a dopady

- V závodech počítá `Props` přímé a řetězové zásahy přes číslo jezdce `striker`. Při návratu se vlastník maže. Série `pins` vyprší po 1,25 s. Rozmáčknutí měkkých objektů využívá původní matice instancí, pro dopad se znovu používá šest jisker.
- `airStep` mění po dobu 0,8 s vodorovný směr rychlosti, plachtění má vlastní řízení. Po letu dlouhém alespoň 0,4 s se započítá první stisk driftu při klesání do 0,16 s před dopadem. Vyžaduje plyn, srovnané auto a dopad na trať.
- Ověření pomocí `node tests/run.js 'akce 74'`. Na zařízení vyzkoušej trojúhelník po pravé straně 72 m za startem Bonbónového města a dopad po skoku z pružiny.

## 0.75.0 (build 103) – Čokoládovna

- Model `assets/models/temper.glb` vytvořený pro hru přes Meshy T3 Preview a Meshy 7, úloha 01a28d07-7537-7651-a42c-b48f98f03f41. Má 3 729 trojúhelníků. Původní mapy 2K jsou pro hru zmenšené na 1024 px pro barvu a 512 px pro normály a kovovost s drsností. Čtyři instance sdílí geometrii. Výklenky odpovídají bočním stěnám v x = ±81 m, bez modelu se zobrazí původní zdivo.
- `assets/tex/karamel.jpg` ze Scenario, FLUX.2 dev, úloha job_LkvU8eduZ8V9BNQzpD95xmtF. Vzor 4 × 4 na 9 m. Zrcadlové opakování, mimo nízkou kvalitu také reliéf ze stejné mapy. Při chybě načtení se použije původní vzorek.
- `.github/workflows/factory-texture.yml` je ruční nástroj. Zadání ID úlohy načte hotový obrázek do archivu GitHub Actions, hodnota NOVA objedná jednu novou placenou generaci. Přihlašovací údaje patří pouze do GitHub Actions. Hra pracuje s místními soubory.

## 0.76.0 — Garáž a Bonbónové město

Původní návrhy z Meshy Pro (T3 Preview, texturování Meshy 7).
GLB v assets/models mají barevnou mapu 1024 px a normály i kovovost s drsností 512 px.
Hra je načítá lokálně. Každý vůz sdílí geometrii a textury, materiál se uvolní se scénou.

- karamel-gt.glb (01a28d13-1b2c-738e-911e-667a31cd2f62) obsahuje dvě hlavní části karoserie, 1 767 trojúhelníků. Při výměně vynechat pevná kola, dvojité sedadlo a volant. Kokpit, nápravy a ovládání doplňuje hra.
- myval.glb (01a28d12-f43d-73b1-ad9d-2d08046f63fa) je samostatná hlava. Kombinézu, ruce a šálu staví racers.js. Hlas vychází ze zpomalené nahrávky lišky.
- vzducholod.glb (01a28d13-0931-710e-bbd9-42432ab4b253) létá po elipse v landmarks.js na obou variantách Bonbónového města. Nemá kolize.

## 0.78.0 (build 106) – panda červená a dráček

Modely z Meshy Pro (T3 Preview a Meshy 7, PBR). Herní GLB mají barevnou mapu 1024 px, normály a drsnost s kovovostí 512 px. Všechny rozměry jsou místní jednotky motokáry, osazení v buildKart. Portréty j8 až j10 jsou rendery stejných hlav v Blenderu.

- panda.glb (01a28f16-484f-7292-9217-218b024f2b61) a dracek.glb (01a28f16-6278-75eb-97e0-b596dc81074e) jsou po oddělení těla vystředěné na hlavě. Ponechat volný prostor pro šálu, samostatný pohyb hlavy a ruce u volantu.
- pistacie.glb (01a28f16-748d-706b-9895-14c247a6f52c) má příď ve směru +Z. boruvka.glb (01a28f16-882f-700d-9961-3ebaad95755a) má příď podél −X a ve hře se otáčí o čtvrt otáčky kolem Y.
- Pro nové modely slouží stejná kola, volant a animace jako pro Karamel GT. Hlasy jsou výškově upravené nahrávky králíčka a medvídka.

## 30. 12. 2026 – Limonádová velryba, návrh nad 1.32.0

[Srovnání stejných kamer](velryba-srovnani.jpg) má vlevo původní verzi, vpravo návrh.
Slunce svítí ze směru západu na panoramatu. U vjezdu je jazyk ve stínu čelisti.
Pohled velryby se sklání s otevřením tlamy. Na vysoké kvalitě se textura kůže prolíná ze tří os.
Pěna a tmavý odraz na hladině vycházejí ze statických průřezů trupu a ploutví pro každou cestu.
Při ponoru efekt zhasne. Maska nezahrnuje pohyb čelisti ani mládě.
Zabírá 400 KiB na vysoké a 100 KiB na nízké kvalitě.

Ověřeno přes node tests/velryba.js a node tests/velryba-pena.js, dále osm pohledů v Chromium v obou kvalitách.
U sedmi porovnaných pohledů na vysoké kvalitě se počet volání a trojúhelníků nezměnil.
Zbývá měření času GPU na Legion Go S při dělené obrazovce, zejména kvůli vzorkování kůže a vody.

## 30. 12. 2026 – společné světlo a kontaktní stíny

[Srovnání pěti tratí](svetlo-srovnani.jpg) ukazuje vlevo stav na 44ac507 a vpravo změny větve.
Vysoká a střední kvalita používají pro odlesk oblohy normálu a směr pohledu, pro opar směr světla scény.
Nízká kvalita zachovává jednodušší shader. Všechny kvality dostaly úpravu kontrastu a masky stínů podle kol.
Piškotová louka má nižší slunce. Limonádová velryba už při přepnutí kamery nepřepisuje povrchový profil starými hodnotami.

Kontrola v Chromium při volné jízdě na 38 m, seed 7, vysoká kvalita, 960 × 540.
Louka vzrostla z 327 na 342 volání a z 1 514 284 na 1 568 908 trojúhelníků. Ostatní čtyři pohledy mají shodný počet volání.
Při statickém serveru chybí /api/version. Testy vizuálu s herním serverem na nízkou a střední kvalitu
prošly včetně dvou a čtyř hráčů, 640 × 400. Ověřeno také tests/svetlo.js, kart-visual, stiny, atmosphere, battle-view a render-geometry.
Dál změřit GPU při čtyřech hráčích na cílovém hardwaru, hlavně rozsah mapy stínů na louce.

## 30. 12. 2026 – krajina, dosvit a materiály aut

[Srovnání tratí](trate-detail.jpg) a [detail aut](auta-detail.jpg) mají vlevo stav na 9999897 a vpravo výslednou větev.
Krajina používá členitější vrstvy a směrové stíny ve vrcholech terénu na tratích se společným generátorem.
Test scenery-maps teď kontroluje skutečnou texturu jedlí a její UV.
Dosvit běží pouze na vysokou kvalitu při jediném výřezu, plném detailu a nejvýše 3 686 400 pixelech.
Kopíruje obraz z framebufferu a přidá jedno volání pro vyhlazení hran, rozptyl světel a vinětaci.
Na Piškotové louce, v Duhovém cukrovaru i Pendrekové propasti přibylo v záběru na 38 m jedno volání a jeden trojúhelník.
Materiály vozů a jezdců využívají stávající modely. Jemný povrch a lesk se uplatní u Phong materiálů.
Stín na pódiu sleduje otočení podvozku.

Kontrola v Chromium přes tests/visual.js s lokálním spustitelným souborem, 640 × 400, high.
Sedm samostatných pohledů a výřezy dvou i čtyř hráčů bez chyb WebGL a chybějících assetů.
Další testy jsou tests/landscape.js, landscape-themes, scenery-maps s three-loader, atmosphere,
svetlo, dosvit, povrch-aut, auta a kart-visual. Zbývá měření doby snímku při 1920 × 1200 na Legion Go S.
