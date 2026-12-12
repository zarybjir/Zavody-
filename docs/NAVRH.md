# Sladké závody – návrh hry

Pracovní název. Arkádové závody z pohledu třetí osoby: zvířátka v autíčkách z dortíků na tratích ze sladkostí.
Hra pro 1–4 hráče na jednom zařízení, proti počítači i proti sobě. Čísla v tomto dokumentu jsou výchozí
hodnoty pro první prototyp; ladí se při hraní na zařízení.

Obsah: [1 Jízdní model](#1-jízdní-model) · [2 Svět a kolize](#2-svět-a-kolize) · [3 Tratě a zkratky](#3-tratě-a-zkratky) ·
[4 Prostředí](#4-prostředí) · [5 Power-upy](#5-power-upy) · [6 Závod a soupeři](#6-závod-a-soupeři) ·
[7 Kamera](#7-kamera) · [8 Split-screen](#8-split-screen) · [9 Ovládání](#9-ovládání) · [10 Nastavení](#10-nastavení) ·
[11 Grafika a výkon](#11-grafika-a-výkon) · [12 Zvuk](#12-zvuk) · [13 Režimy a obsah](#13-režimy-a-obsah)

---

## 1 Jízdní model

### Volba přístupu

| Možnost | Pro | Proti |
|---|---|---|
| Fyzikální engine (tuhé těleso, čtyři kola s pérováním) | realistické chování samo od sebe | těžko se ladí arkádový pocit, nestabilita ve skocích, výpočetně drahé pro 8 aut × 4 pohledy, cizí knihovna |
| **Vlastní arkádový model** (bod s orientací, rychlost rozložená na podélnou a boční složku) | každá vlastnost má svůj parametr, levné, opakovatelné, běží v Node | co nenapíšeme, to není |

Volím vlastní arkádový model. Autíčko je pro simulaci jeden bod s natočením; naklánění, pérování, hopsání
a kola jsou jen vizuální vrstva odvozená ze stavu simulace. Stejný princip používá většina arkádových
závodů a je to jediný přístup, u kterého jde pocit z jízdy ladit po jednotlivých posuvnících.

### Stav autíčka

Poloha `(x, y, z)`, rychlost `(vx, vy, vz)`, natočení `yaw`, stav `zem | vzduch | záchrana | zásah`,
povrch pod koly, stav driftu (směr, nabití), časovače zrychlení, držený předmět, průběh tratí.

### Krok na zemi (120× za sekundu)

1. **Dotaz na povrch** (oddíl 2): výška, normála, druh povrchu.
2. **Osy auta**: `f` = směr natočení promítnutý do roviny povrchu, `r` = kolmice doprava. Rychlost se rozloží
   na podélnou `vf` a boční `vr`.
3. **Motor**: zrychlení klesá s rychlostí (`a = aMax · (1 − vf/vMax)` s tvarovací křivkou), takže rozjezd je svižný
   a maximální rychlost se dosahuje plynule. Brzda je silná, zpátečka pomalá.
4. **Odpor**: valivý (lineární) + vzdušný (kvadratický). Bez plynu auto dojíždí asi 4 s.
5. **Přilnavost**: `vr` se tlumí exponenciálně, `vr *= exp(−grip · dt)`. Jeden parametr určuje, jestli auto drží
   stopu (grip 12), klouže v driftu (2,5) nebo plave po polevě (násobek povrchu 0,35).
6. **Zatáčení**: úhlová rychlost = řízení × křivka podle rychlosti (2,4 rad/s v pomalé jízdě → 1,3 rad/s
   v maximální rychlosti dětské třídy, tedy poloměr asi 12 m). Ve stoje se auto netočí. Nad rychlostí dětské
   třídy zatáčení bez smyku slábne: `ω = 1,3 · (vMax/v)^2,5`. Poloměr oblouku naplno tak s každou třídou roste
   zhruba na dvojnásobek a ostřejší zatáčky jdou ve vyšších třídách projet jen smykem (ten zatáčí stejně ve všech
   třídách) nebo s přibrzděním. Brzda ukončí běžící zrychlení, aby šlo přibrzdit i po přejetí pásu.
7. **Svah**: složka gravitace v rovině povrchu přidává zrychlení (z kopce rychleji, do kopce pomaleji).
8. **Držení u země**: pokud se povrch pod autem propadá rychleji, než stihne gravitace (horizont, hrana rampy),
   auto přejde do stavu `vzduch`.

### Drift a mini-turbo

Jádro zábavy; inspirováno ověřeným schématem arkádových závodů.

- Stisk driftu při zatáčení ve vyšší rychlosti → krátké poskočení a **drift se směrem zamčeným** podle řízení.
- V driftu auto zatáčí trvale do zvolené strany; řízením se oblouk jen utahuje nebo povoluje (1,0–2,6 rad/s).
  Přilnavost je nízká, auto míří dovnitř zatáčky víc, než kam jede.
- Drift **nabíjí mini-turbo**: tři úrovně po 0,6 / 1,4 / 2,4 s (rychleji při utaženém oblouku). Úroveň ukazuje
  barva posypky od zadních kol.
- Puštění driftu → zrychlení na 0,5 / 1,0 / 1,6 s (+25 % maximální rychlosti).
- Asistence „automatický drift“: drift se spustí sám v ostré zatáčce, mini-turbo jen první úrovně.

### Vzduch

- Balistický let s vyšší gravitací (28 m/s² místo 9,8), aby skoky byly krátké a čitelné.
- Malé ovládání ve vzduchu (natočení), žádné zrychlování.
- **Plachtění.** Rampa označená `glide` stojí před větší propastí. Po odrazu z ní (od 10 m/s) auto rozloží kluzák
  a plachtí až do dopadu: letí tam, kam míří (řídí se jako na zemi), sklon dráhy se během prvních metrů srovná do
  klouzavého (6 m dopředu na 1 m klesání), plyn mírně zrychluje a brzda znamená strmé klesání (3,5×). Sklon se mění
  s uletěnou vzdáleností, ne s časem, takže dráha letu a dolet jsou ve všech rychlostních třídách stejné a propast
  jde navrhnout jednou pro všechny. Počítačoví jezdci za letu jen řídí po stopě, kterou cesta v datech trati přes
  propast myšleně pokračuje.
- Trik: stisk driftu na hraně rampy → po dopadu krátké zrychlení. Jednoduchá odměna za načasování.
- Dopad: rychlost se promítne do roviny povrchu, tvrdý dopad ubere trochu rychlosti, vizuálně se auto zhoupne.

### Povrchy

| Povrch | Max. rychlost | Přilnavost | Poznámka |
|---|---|---|---|
| sušenka, piškot (silnice) | 100 % | 100 % | základ |
| poleva, led | 100 % | 35 % | dlouhé smyky, drift se nabíjí rychleji |
| drobky, cukr (mimo trať) | 55 % | 80 % | se zrychlením se nezpomaluje → zkratky |
| karamel | 40 % | 120 % | lepí, past i povrch |
| šlehačka | 85 % | 50 % | měkká, cáká |
| želé | 100 % | 100 % | odráží (trampolína) |
| zrychlovací pás | +35 % na 1,2 s | – | |

### Srážky

- **Auto × auto**: kruhy o poloměru 0,8 m s kontrolou výšky. Impulz podle hmotnosti (lehké 0,8 / střední 1,0 /
  těžké 1,25), malý odraz. Šťouchnutí má soupeře vychýlit, ne zastavit.
- **Auto × stěna**: vytlačení po normále, kolmá složka rychlosti se odrazí slabě, tečná zůstává. Škrtnutí o stěnu
  stojí málo, čelní náraz zastaví. Auto se po nárazu samo srovná podél stěny.
- **Auto × objekt na trati** (válec): pevný a pohyblivý objekt odrazí auto jako stěna, pohyblivý mu navíc předá
  svoji rychlost; odstrčitelný objekt si s autem vymění hybnost podle hmotnosti (viz oddíl 2, Objekty na trati).

### Vlastnosti autíček a zvířátek

Čtyři vlastnosti: rychlost, zrychlení, ovladatelnost, hmotnost. Zvířátko určuje váhovou třídu, dortík upravuje
zbytek. Rozdíly malé (±8 %), aby volba byla hlavně o vzhledu a děti nebyly trestané za oblíbené zvířátko.

### Rychlostní třídy

| Třída | Max. rychlost | Zrychlení | Jízda |
|---|---|---|---|
| dětská | 26 m/s (94 km/h) | ×1 | všechny zatáčky jdou projet bez brzdění |
| střední | 32,5 m/s (117 km/h) | ×1,15 | ostré zatáčky chtějí ubrat nebo drift |
| rychlá | 39 m/s (140 km/h) | ×1,3 | před ostrými zatáčkami se brzdí |
| závodní | 47 m/s (168 km/h) | ×1,45 | bez driftu a brzd to nejde |

Třída mění jen maximální rychlost a zrychlení. Zatáčení (rad/s) a brzdy zůstávají, takže poloměr oblouku roste
s rychlostí a jedna trať dává čtyři obtížnosti. Tratě se navrhují pro střední třídu. Třída je volba hráče
(nastavení Hra); od M2 platí pro celý závod. Vlastnosti aut a zvířátek násobí stejné dvě hodnoty.
Zpětná vazba k 0.2: původní rychlost (26 m/s) působila pomalu a nikde nebylo potřeba brzdit; zůstala jako dětská.

### Asistence (pro každého hráče zvlášť)

Automatický plyn, pomoc se zatáčením (jemné navádění zpět na trať a neviditelná stěna před pádem), automatický
drift, zpomalení soupeřů. Na dotykovém ovládání je automatický plyn výchozí.

### Ladění

Všechny konstanty v jedné tabulce (`js/sim/tune.js`). Vývojový panel (`?dev=1`) má pro každou posuvník, graf
rychlosti a tlačítko „zkopírovat hodnoty“. Ladí se na zařízení, do repa jde až výsledek.
Měřitelné cíle pro testy: čas 0 → max. rychlost, brzdná dráha, poloměr zatáčky v plné rychlosti, zisk
z mini-turba, délka skoku z referenční rampy.

---

## 2 Svět a kolize

Bez obecné kolize s trojúhelníky. Svět pro simulaci tvoří několik analytických vrstev – jsou rychlé,
přesné a fungují stejně v Node i v prohlížeči.

1. **Pásy** (silnice): křivka středem trati s řídicími body `(x, y, z, šířka, klopení, povrch, levý a pravý okraj)`.
   Hlavní okruh je jeden uzavřený pás, zkratky a odbočky další pásy napojené na hlavní. Dotaz: nejbližší bod
   křivky → vzdálenost po trati `s`, boční odchylka `d`, výška a normála. Každé auto si pamatuje poslední `s`,
   takže se hledá jen v okolí.
2. **Terén**: výšková mapa (mřížka) pro krajinu mimo silnici.
3. **Výběr vrstvy**: pod autem může být víc ploch nad sebou (most přes trať, tunel, patra). Platí nejvyšší plocha,
   která není výš než kola + malý schod. Tím fungují mosty, tunely i skok z rampy na jiný pás.
4. **Okraje pásu**: `nic` (výchozí; za okrajem je terén nebo sráz), `obrubník` (jen značení), `stěna` (odrazí).
   Stěna se používá jen tam, kde dává smysl jako stavba: řada domů, tunel (viz Otevřená trať níže).
5. **Objekty na trati**: válce pevné, pohyblivé po dané dráze s daným časováním, nebo odstrčitelné (viz níže).
6. **Spouště**: zrychlovací pásy, rampy s trikem, řady krabic s předměty, kontrolní brány, zóny pádu
   (čokoládová řeka), kanóny (řízený let po křivce), vstupy do zkratek s podmínkou.

Geometrie pro vykreslení se generuje ze stejných dat (pás → síť silnice s okraji, výšková mapa → terén),
takže to, co hráč vidí, je vždy to, s čím simulace počítá.

### Otevřená trať

Zpětná vazba k 0.3: trať nemá být uzavřená bariérou. Hráče na ní mají držet tři věci, ne plot:

1. **Terén.** Mimo silnici jsou drobky (55 % rychlosti), takže vyjetí stojí čas, ale nezastaví. Krátké zkrácení přes
   terén je možné a je to rozhodnutí hráče (pomalejší povrch × kratší cesta).
2. **Riziko pádu.** Most bez zábradlí, násep přes čokoládové jezero, římsa na úbočí. Bod pásu s `drop` říká, že se
   terén k silnici nedosypává – za okrajem zůstává přirozený svah nebo sráz. Jezero má hladinu (`terrain.lake`);
   auto, které do něj spadne, se vrací na místo, kde trať opustilo. Stejně se vrací po pádu z mostu na spodní patro.
3. **Logická omezení.** Místa, kde stěna dává smysl: ulička mezi perníkovými domy, tunel (`deco: 'houses' | 'tunnel'`,
   stěny jsou tam vysoké a nejde je přeskočit), cukrový les (stromy jsou pevné objekty – projet lesem jde, ale je to
   risk) a Cukrová hora (svah strmější než asi 37° bere tah i přilnavost a auto sklouzne zpět).

- **Šířka trati je proměnná** (bod `w`, mezi body se mění plynule): úzká místa 12–15 m (ulička, tunel, most), běžná
  18–22 m, prostranství 26–30 m. Úzké místo je samo o sobě překážka, široké dává prostor pro předjíždění, objekty
  a volbu stopy.
- **Souběžné cesty.** Okruh není jedna čára: na několika místech se dá jet jinudy (viz oddíl 3). Auto, které jede
  terénem vedle souběžné cesty, postupuje po trati podle ní; pád z ní do jezera vrací auto na hlavní trať.
- **Přeskočení okruhu.** Kdo se mimo silnici dostane na část trati vzdálenou víc než 120 m po směru okruhu
  (přes vnitřek osmičky, pádem z mostu), toho hra vrátí tam, kde trať opustil. Krátká zkrácení tím nejsou dotčená,
  odbočky se počítají jako trať. Kontrolní brány v M2 z toho udělají pravidlo pro počítání kol.
- Stěna jako obyčejný plot zůstává možná, ale na tratích se nemá objevovat bez důvodu.

### Objekty na trati

Trať bez překážek je jen o stopě. Objekty dávají důvod uhýbat, mění se kolo od kola a reagují na hráče.
Každý je válec (poloměr, výška) na povrchu; chování určují dvě věci – hmotnost a dráha:

| Chování | Hmotnost | Co dělá |
|---|---|---|
| pevný | 0 | stojí; auto se odrazí jako od stěny |
| pohyblivý | 0 + dráha | jede tam a zpět (napříč, podél) nebo dokola po trati; autu předá svoji rychlost |
| odstrčitelný | > 0 | po nárazu odletí nebo se kutálí (i ze svahu), odráží se od stěn, sráží další objekty; po čase se vrátí |

Druhy ve verzi 0.3 (tabulka `PROP` v `js/sim/props.js`):

| Objekt | Poloměr | Chování |
|---|---|---|
| kostka cukru | 1,0 m | pevná |
| cukrový strom | 0,45 m | pevný, vypadá jako cukrová hůlka; stojí v lesích a po krajině mimo trať (`forests` v datech trati) |
| želé | 1,2 m | pevné, odhodí auto zpět nejméně 8 m/s |
| kobliha | 1,3 m | pohyblivá, valí se přes trať |
| perníček | 0,5 m | chodí po dráze; lehký (0,08 auta), náraz ho odhodí |
| marshmallow | 0,55 m | lehký (0,05 auta), odletí, auto zpomalí o pár procent; staví se do skupin jako kuželky |
| žvýkačková koule | 0,9 m | těžší (0,3 auta), kutálí se, na svahu nad 3,5 % sama dál |

- Odstrčený objekt se vrací na místo po 8–14 s, ale jen když u jeho místa není žádné auto.
- Zápis v datech trati: `{ t: 'cube', s, d }`; skupiny `n` + `form` (`row`, `line`, `tri`); pohyb `s1`, `d1`, `period`,
  `phase` (tam a zpět) nebo `v` (stále po trati).
- Počítačový jezdec objekty na svém místě objíždí; odstrčené neřeší.
- Vše je součást deterministické simulace (pevný krok, žádná náhoda), takže záznam jízdy i testy zůstávají opakovatelné.
- Další druhy podle prostředí (oddíl 4): vozíky v dolech, kry na polevě, kutálející se pomeranče; power-upy
  (klubíčko, žvýkačka) použijí stejný model.

---

## 3 Tratě a zkratky

### Formát

Jeden soubor na trať v `tracks/`, čistá data:

```js
export default {
  id: 'louka', name: 'Piškotová louka', env: 'louka', laps: 3,
  main: { closed: true, points: [ { p: [0, 0, 0], w: 12, bank: 0, surf: 'cookie', L: 'curb', R: 'wall' }, … ] },
  branches: [ { id: 'drobky', from: 310, to: 420, kind: 'boost', points: [ … ] } ],
  terrain: { size: 600, res: 128, seed: 7, hills: [ … ] },
  objects: [ { t: 'boost', s: 120, d: 0 }, { t: 'items', s: 200 }, { t: 'ramp', s: 500, d: -2, trick: true },
             { t: 'mover', kind: 'valecek', path: [ … ], period: 4 } ],
  scenery: [ { model: 'lizatko', scatter: { side: 'both', from: 0, to: 300, density: 0.2, seed: 3 } } ],
  sky: 'louka', music: 'louka',
};
```

Kontrolní brány, startovní rošt, body záchrany, trasy soupeřů a minimapa se z toho počítají samy.

### Pravidla návrhu trati

- Délka 900–1800 m, kolo 45–80 s ve střední třídě, 3 kola. Šířka běžně 18–22 m, úzká místa 12–15 m.
- Trať není lineární: aspoň čtyři místa na kolo, kde se dá jet jinudy (souběžná cesta, rozdvojení), a široké úseky
  s více stopami. Hlavní trať je vždy bezpečná volba bez zisku.
- Rytmus: střídání rychlého úseku, technické pasáže a „události“ (skok, tunel, výhled). Žádné dvě stejné zatáčky za sebou.
- Ve střední třídě je každá zatáčka buď na plný plyn, nebo na drift; brzdit se musí až v rychlé a závodní třídě.
  Poloměr se kontroluje proti jízdnímu modelu.
- Objekty na trati: na každých 150–250 m jedno místo, kde je potřeba uhnout nebo načasovat průjezd; nikdy přes
  celou šířku, vždy zůstává volná stopa. Ne u startu, ne na rampě a ne hned za slepým horizontem.
- Čitelnost: z pohledu za autem musí být další zatáčka poznat 2 s předem (šipky z lízátek, barva okrajů, výhled z kopce).
- Tři výškové prvky na trať (stoupání, klesání, skok) – trať v rovině působí ploše.
- Pády a pasti nejsou v prvních 10 s kola a nikdy hned za slepým horizontem.
- První trať každého poháru je odpouštějící (široká, vedle silnice rovný terén), poslední trestá chyby (srázy, úzká místa).
- Trať nevymezuje plot, ale terén, pád a stavby (viz oddíl 2, Otevřená trať). Šířka se v průběhu trati mění.

### Druhy zkratek

Každá trať má aspoň čtyři souběžné cesty různých druhů: aspoň jednu viditelnou pro začátečníky a jednu pro zkušené.

**Riziko odpovídá zisku.** Každá zkratka patří do jedné ze dvou skupin, nic mezi tím:

| Skupina | Jak vypadá | Zisk proti hlavní trati | Chyba stojí |
|---|---|---|---|
| **riskantní** | úzká (do 6 m, dopadová plocha do 8 m), bez zábradlí, vedle jezero nebo sráz, případně kluzký povrch; má skok přes mezeru nebo plachtění přes propast | velký: 2–5 s | pád a návrat na hlavní trať, ztráta větší než zisk |
| **bezpečná** | široká (od 9 m), bez pádu, nejvýš stromy u kraje | malý: 0,5–1,5 s | skoro nic |

Riskantní stopa může vést i po hlavní trati: zrychlovací pás těsně u hrany srázu. Počítačoví soupeři berou bezpečné
cesty často, riskantní jen ti zdatnější (`ai` u cesty v datech trati).

Zkušební okruh: průsmyk po úbočí Cukrové hory a šlehačka podél jezírka jsou riskantní, lávka přes jezero a lesní
cesta bezpečné.

**Mezera a skok.** Bod pásu s `gap: true` začíná mezeru: úsek nemá povrch, stěny ani síť a terén se pod ním
neupravuje. Pás přes mezeru vede dál jen myšleně – určuje polohu na trati a stopu počítačových jezdců. Před mezerou
stojí rampa (`{ t: 'ramp', rib: 'jméno cesty', … }`); s `glide: true` se z ní plachtí. Krátká mezera (do 12 m) je skok
na rychlost: délka skoku roste s rychlostní třídou, proto za ní musí být dost rovné a širší dopadové plochy. Propast
delší než 40 m se přelétá plachtěním, jehož dolet na třídě nezávisí. Pod mezerou má být jezero, aby pád skončil
návratem na trať. Zkušební okruh: šlehačka má mezeru 8 m v lávce nad jezírkem (auto ji přeskočí od asi 16 m/s),
průsmyk končí za sedlem rampou a auto plachtí 58 m přes propast na hlavní trať.

| Druh | Princip | Příklad |
|---|---|---|
| **Za předmět** | vede přes pomalý povrch, vyplatí se jen se zrychlením | přes pole drobků uvnitř zatáčky |
| **Za dovednost** | úzká cesta bez stěn nebo těsný průjezd, chyba = pád a záchrana | hřeben oplatky nad čokoládovou řekou |
| **Za rychlost** | rampa, kterou přeletí jen auto v plné rychlosti nebo s mini-turbem | skok přes zákrut řeky |
| **Za načasování** | průjezd, který se otevírá a zavírá | pod váčkem na těsto, mezi dvířky trouby |
| **Skrytá** | vjezd není vidět, dokud o něm hráč neví | za čokoládovým vodopádem, perníkovou chaloupkou |
| **Proměnná** | otevře se až ve 2. nebo 3. kole | spadlý sloup z rolády vytvoří most |
| **Rozdvojení** | dvě rovnocenné větve různého charakteru | horní cesta se zrychlovači a dírami × dolní bezpečná |

### Vyvážení zkratek (měří se, neodhaduje)

- Riskantní zkratka ušetří 2–5 s, bezpečná 0,5–1,5 s; riskantní musí dát znatelně víc než nejlepší bezpečná.
- Test v Node projede počítačovým jezdcem úsek kolem každé cesty po ní a po hlavní trati (průměr tří jízd)
  a porovná časy. Cesta mimo rozmezí své skupiny test neprojde.
- Kolo se počítá z ujeté vzdálenosti po trati; cesty se přepočítávají na úsek hlavní trati, který nahrazují.
  Zkrácení mimo cesty o víc než 120 m okruhu vrací auto zpět.

### Nástroje pro tratě

- `tools/trackmap.js` – půdorys trati s barvou podle výšky, výškový profil, zkratky, objekty → PNG. Trať jde
  posoudit bez hraní.
- Validátor v testech: uzavřenost, šířka, sklon, poloměry zatáček proti jízdnímu modelu, napojení odboček, body
  záchrany na silnici, počítačový jezdec dojede všechna kola bez uvíznutí, čas kola v rozmezí.
- Vývojový režim ve hře (`?dev=1`): volná kamera, zobrazení křivek, bran a tras soupeřů, posun řídicích bodů
  a uložení dat trati do souboru.

---

## 4 Prostředí

Osm tratí ve dvou pohárech, každá jiné prostředí, jiný hlavní povrch a jiná událost. Pořadí odpovídá obtížnosti.

| # | Trať | Prostředí | Čím je jiná | Zkratky |
|---|---|---|---|---|
| 1 | **Piškotová louka** | kopce z piškotu, lízátkové stromy, mraky ze šlehačky | výuková, široká, stěny | pole drobků (předmět); nízká rampa přes potok |
| 2 | **Čokoládový kaňon** | čokoládová řeka, vodopády, mosty z oplatek | výškové rozdíly, pády do řeky | hřeben oplatky (dovednost); za vodopádem (skrytá) |
| 3 | **Perníkové městečko** | uličky, náměstí s trhem, večer se světly | pravoúhlé zatáčky, těsné průjezdy | průjezd chaloupkou (skrytá); dvůr s bednami (dovednost) |
| 4 | **Cukrová hora** | hora z cukru a zmrzliny, moučkový cukr, ledová poleva | stoupání ve spirále okolo hory až na vrchol, z vrcholu skok a dlouhé plachtění dolů; nízká přilnavost | ledová jeskyně skrz horu (rychlost); užší vnitřní římsa spirály (dovednost) |
| 5 | **Želé džungle** | želé listy, gumoví medvídci, liány z pendreku | odrazové plochy, skoky | odraz přes zatáčku (rychlost); lepkavá mýtina (předmět) |
| 6 | **Karamelové doly** | horký karamel, vozíky, krystaly cukru | tma se světly, lepivé kaluže, pohyblivé vozíky | kolej s vozíky (načasování); rozdvojení šachet |
| 7 | **Velká kuchyně** | obří linka, trouba, dřez, spící kočka | změna měřítka, váleček, mixér | po ocase spící kočky (dovednost); dvířka trouby (načasování) |
| 8 | **Cukrová vata v oblacích** | duha z pendreku, ostrovy z cukrové vaty | bez stěn, kanóny, dlouhé skoky | proměnná lávka ve 3. kole; rozdvojení duhy |

Trať 4 vychází z tvého námětu (12. 12. 2026): stoupání okolo cukrové hory a skok z vrcholu. Spirála vede po
římsách nad sebou (trať je vrstvená, stejně jako mosty), vrchol končí plachtící rampou; místo přistání a dolet určuje
tvar letu jako u průsmyku na zkušebním okruhu, takže je stejný ve všech třídách. Nahrazuje původní Zmrzlinové hory.

Každé prostředí má vlastní paletu (4–5 barev), oblohu, mlhu, hudbu a sadu 8–12 modelů dekorací, které se
rozmisťují pravidly (`scatter`) – ne ručně kus po kusu. Další prostředí (např. kočičí pokojíček s klubíčky)
až po verzi 1.0.

---

## 5 Power-upy

### Princip

- **Krabice s předměty** (dárkové krabičky s mašlí) stojí v řadách napříč tratí, 3–4 řady na kolo. Po sebrání
  se krabice za 2 s obnoví.
- Hráč drží **jeden předmět** (volitelně v nastavení dva). Některé předměty jdou **držet za autem** jako ochrana
  (podržením tlačítka) a některé **hodit dopředu nebo dozadu** (směr řízení při použití).
- **Rozdělení podle pořadí**: první dostává hlavně obranné předměty, poslední silné dohánějící. Tabulka
  pravděpodobností je v datech (`js/sim/items.js`), váží se podle odstupu od prvního, ne jen podle pořadí.
- **Bez frustrace**: zásah nezastaví na dlouho (0,8–1,2 s), po zásahu 2 s nezranitelnost, žádný předmět
  nezasáhne hráče těsně před cílem bez možnosti obrany.
- Neutrální, nenásilné: nikdo nevybuchuje, zvířátka se zatočí, zalepí nebo zamotají.

### Sbírání rybiček

Na trati leží rybičky (mince). Každá přidá 1 % maximální rychlosti, nejvýš 10. Zásah nebo pád tři sebere.
Dává důvod jezdit ideální stopou a vybírat riskantní linie.

### Předměty

| Předmět | Účinek | Použití | Kdo ho dostává |
|---|---|---|---|
| **Bonbón** | zrychlení na 1,5 s | okamžitě | všichni |
| **Tři bonbóny** | tři zrychlení po sobě | 3× | střed a zadní |
| **Šlehačka** | louže na trati, auto se v ní roztočí | položit za sebe / hodit dopředu, lze držet jako štít | přední |
| **Žvýkačka** | lepivá past, zpomalí na 2 s | položit za sebe, lze držet | přední a střed |
| **Klubíčko** | kutálí se rovně, odráží se od stěn, zásah zamotá | hodit dopředu / dozadu, lze držet | střed |
| **Myška na klíček** | běží po trati k nejbližšímu autu vpředu | vypustit | střed a zadní |
| **Lízátkový štít** | ochrání před jedním zásahem, vydrží 8 s | okamžitě | přední |
| **Mléko** | 6 s nezranitelnost, vyšší rychlost, pomalé povrchy nezpomalují | okamžitě | zadní |
| **Laserové ukazovátko** | soupeři vpředu 2 s sledují červenou tečku: počítač vybočí, hráči se chvěje kamera a ubere se přilnavost | okamžitě | zadní |
| **Hlasité zavolání** | zvířátko za volantem hlasitě zavolá svým hlasem (kotě mňoukne, štěně štěkne, medvídek zabručí… viz 13) a soupeři v okruhu asi 30 m se na 1 s leknou: auto jede dál setrvačností, ale neřídí a nepřidává | okamžitě; lízátkový štít a mléko před ním chrání | střed a zadní |
| **Raketa z kornoutu** | 4 s autopilot po trati vysokou rychlostí | okamžitě | poslední místa |

Hlasité zavolání nahrazuje původně navrženou cukrovou bouři (obojí je plošný účinek pro hráče vzadu). Působí jen
v okolí, takže se mu dá ujet nebo se před ním schovat za štít, a leknutí je kratší než běžný zásah. Klakson
(tichý hlas zvířátka na tlačítko) zůstává jen pro radost a nic nedělá.

Deset předmětů pokrývá čtyři role: zrychlení, past, střela, ochrana. První hratelná verze
předmětů (milník M4) obsahuje čtyři – bonbón, šlehačku, klubíčko, štít – po jednom z každé role; zbytek se
přidává až po ověření, že základ baví.

### Co předměty vyžadují od simulace

- Střely a pasti jsou samostatné objekty simulace: používají stejný dotaz na povrch jako auta (drží se trati,
  padají z okrajů), mají kruhovou kolizi a životnost.
- Naváděná myška jede po trasové křivce trati (stejné, jakou používají počítačoví soupeři).
- Raketa a kanóny používají stejný „řízený let po křivce“.
- Vše deterministické (náhoda ze seedu závodu) – předměty fungují i v záznamech jízd a v testech.

### Počítačoví soupeři a předměty

Používají předměty podle jednoduchých pravidel a obtížnosti: zrychlení na rovince nebo do zkratky, past když je
někdo těsně za nimi, štít drží, střelu když je cíl v dosahu. Na nízké obtížnosti s prodlevou a nepřesně.

### Nastavení power-upů

Četnost (vypnuto / málo / běžně / hodně), sada (všechny / jen zrychlení / bez dohánějících / vlastní výběr),
počet držených (1 / 2), dohánění podle pořadí (zapnuto / vypnuto), rybičky (zapnuto / vypnuto).

### Testy vyváženosti

Hromadná simulace závodů počítač × počítač v Node (stovky závodů za sekundy): průměrné pořadí podle výchozí
pozice, počet zásahů na hráče, podíl času v čele. Hlídá, že poslední má reálnou šanci a první není bezbranný.

---

## 6 Závod a soupeři

- **Průběh tratí**: každé auto má `kolo + s/délka`; zkratky se mapují na úsek hlavní trati. Pořadí = řazení podle průběhu.
- **Kontrolní brány** v pořadí, detekce jízdy v protisměru, **záchrana** (balónek z cukrové vaty vrátí auto na trať
  po pádu, při uvíznutí nebo na tlačítko; stojí asi 2,5 s). Auto se vrací tam, kde naposledy stálo na silnici.
- **Start**: odpočet, zrychlený start při stisku plynu ve správný okamžik.
- **Počítačoví soupeři**: jedou po trasových křivkách (ideální stopa + varianty přes zkratky), řídí se bodem
  před sebou, rychlost podle zakřivení, drift v ostrých zatáčkách, vyhýbání autům a pastem, zotavení z uvíznutí.
  Drift používají od střední obtížnosti, jen na široké hlavní trati s dobrou přilnavostí; jinde přibrzdí.
  Obtížnost mění maximální rychlost, přesnost stopy, používání zkratek a driftu a prodlevy.
- **Dohánění**: mírné (soupeři daleko vpředu jedou o pár procent pomaleji, vzadu rychleji); vypínatelné, hlavní
  roli mají předměty. Dětská obtížnost má dohánění silné.
- **Záznam jízdy**: simulace je deterministická, proto stačí ukládat vstupy. Slouží pro duchy v jízdě na čas,
  opakované záběry a hlášení chyb (tlačítko „uložit záznam“ → soubor, který se přehraje v testu).

---

## 7 Kamera

Pohled třetí osoby za autem, pro každého hráče vlastní.

- Sleduje směr pohybu (ne natočení auta), takže v driftu je vidět úhel smyku; plynulé dotažení pružinou.
- Zorné pole se rozšiřuje s rychlostí a při zrychlení; lehké zatřesení při dopadu a zásahu (vypínatelné).
- Náklon do zatáčky, pohled dozadu na tlačítko, výhled dopředu před horizontem (kamera se zvedne).
- Kamera se drží nad terénem a neprochází stěnami tunelu.
- Nastavení: vzdálenost (blízko / středně / daleko), výška, zorné pole, třesení, náklon, citlivost dotažení.

---

## 8 Split-screen

- 2 hráči: obraz dělený vodorovně nebo svisle (volba; na širokém displeji Lenova vychází lépe svisle,
  na televizi vodorovně). 3–4 hráči: čtvrtiny; při třech hráčích je ve čtvrté mapa a pořadí.
- Jeden renderer, pro každého hráče výřez a vlastní kamera; scéna se kreslí víckrát, simulace běží jednou.
- HUD pro každý výřez zvlášť (pořadí, kolo, předmět, minimapa), společné prvky (odpočet, výsledky) přes celý obraz.
- Přihlášení hráčů v lobby: „stiskni tlačítko na svém ovladači“; každý si vybere zvířátko, dortík a asistence.
  Odpojený ovladač závod pozastaví a nabídne převzetí jiným zařízením.
- Výkon: při více pohledech se automaticky sníží měřítko vykreslování, dohled a hustota dekorací (oddíl 11).
- Telefon: 1 hráč dotykem; 2 hráči jen s připojenými ovladači (hodí se pro tablet). Lenovo: vestavěný ovladač +
  další přes Bluetooth nebo USB, případně dvě klávesová schémata.
- Zvuk: motory a efekty všech hráčů se míchají do jednoho výstupu, hlasitost podle vzdálenosti k nejbližšímu hráči.

---

## 9 Ovládání

### Akce

`řízení` (osa), `plyn`, `brzda / zpátečka`, `drift`, `předmět`, `pohled dozadu`, `záchrana`, `změna kamery`,
`klakson` (hlas zvířátka), `pauza`; v menu `potvrdit`, `zpět`, směry, přepínání karet.

### Zařízení

- **Ovladače** (Gamepad API): standardní rozložení i nestandardní (spouště a kříž jako osy), detekce podle
  hlášení zařízení, mrtvá zóna, spouště v klidu se nesmí číst jako výchylka. Vibrace volitelné.
- **Klávesnice**: dvě schémata pro dva hráče na jedné klávesnici.
- **Dotyk**: řízení tlačítky vlevo/vpravo, posuvníkem, nebo nakláněním telefonu (volba); vpravo drift, předmět,
  brzda. Automatický plyn výchozí. Velikost, průhlednost a rozložení tlačítek nastavitelné, režim pro leváky.

### Mapování tlačítek

- Pro každého hráče a každé zařízení zvlášť, uložené podle názvu zařízení.
- Obrazovka mapování: seznam akcí → „stiskni tlačítko“ → uloží se tlačítko, osa nebo klávesa. Upozornění na
  kolizi, návrat k výchozímu, víc tlačítek na jednu akci.
- Osy: mrtvá zóna, citlivost, křivka řízení (lineární / jemná kolem středu), obrácení.
- Test ovladače: živé zobrazení os a tlačítek (základ je už v kostře projektu).
- Nastavení ovládání je dostupné z hlavního menu i z pauzy.

---

## 10 Nastavení

Všechny volby jsou řádky jedné tabulky (`SCHEMA`); menu se z ní generuje a je rozdělené do karet.
Změny se projeví hned, bez restartu. Nastavení je dostupné i z pauzy.

| Karta | Volby |
|---|---|
| **Grafika** | předvolba (automaticky / nízká / střední / vysoká / vlastní), měřítko vykreslování (50–100 %), dynamické rozlišení (cílové sn./s), omezení snímků (30 / 60 / bez omezení), stíny (vypnuto / kruhové / nízké / vysoké), vyhlazování, dohled, hustota dekorací, částice, odlesky hladin, záře, barevné ladění, kvalita textur, ukazatel snímků |
| **Kamera** | vzdálenost, výška, zorné pole, třesení, náklon, čáry rychlosti |
| **Obraz** | dělení při 2 hráčích (vodorovně / svisle), velikost HUD, minimapa (vypnuto / roh / střed), průhlednost HUD |
| **Ovládání** | pro hráče 1–4: zařízení, mapování, osy, vibrace, dotykové rozložení, test ovladače |
| **Hra** | rychlostní třída, obtížnost soupeřů, počet soupeřů, počet kol, dohánění, power-upy (oddíl 5), asistence podle hráče |
| **Zvuk** | celková hlasitost, hudba, efekty, hlasy zvířátek |
| **Systém** | jazyk textů (česky; další později), aktualizace, test zařízení, smazání uložených dat |

Uložené nastavení má číslo verze; neznámé nebo neplatné hodnoty se nahradí výchozími (už pokryto testy).

---

## 11 Grafika a výkon

### Styl

Stylizované 3D s jednoduchými tvary, měkké stínování, pastelová paleta, čitelné siluety. Sladkosti se dobře
skládají ze základních těles (válec, toroid, koule, rotační tvary), takže velká část světa vznikne
z kódu a textur – bez závislosti na generátoru 3D modelů. První zkouška stylu: `docs/styl-zkouska.jpg`.

### Kde se použije generování obrázků (Gemini)

- **Stylový průvodce**: sada konceptů (zvířátka, dortíky, každé prostředí) – schvaluje se před výrobou podkladů.
- **Textury**: povrchy tratí a terénu (dlaždicové), obloha a panorama každého prostředí, dekorace jako ploché
  kulisy v dálce, částice (posypka, drobky, cákance).
- **Rozhraní**: logo, pozadí menu, portréty zvířátek, ikony předmětů, náhledy tratí.
- **Předlohy pro 3D modely**: pohledy na zvířátko a dortík pro převod obrázku na model (Meshy).

Texty zadání pro generátor se ukládají do repa (`tools/art/`), aby šel každý podklad vyrobit znovu ve stejném stylu.

### 3D modely

| Co | Jak |
|---|---|
| trať, terén, okraje, tunely, mosty | generováno z dat trati |
| dekorace z jednoduchých tvarů (lízátka, bonbóny, sušenky, dorty) | z kódu + textury |
| zvířátka (8), dortíková auta (6–8), několik hlavních kulis | Meshy z předloh, zjednodušení a zmenšení textur skriptem |

Zvířátko v autě sedí: stačí několik póz (naklonění do zatáčky, otočení hlavy, radost, zásah) složených z pohybu
částí modelu. Žádná kostra s chůzí – tím odpadá nejpracnější část, na které se u Hokeje strávilo nejvíc času.

### Rozpočet výkonu

| Situace | Cíl | Rozpočet na jeden pohled |
|---|---|---|
| Lenovo, 1 hráč, vysoká | 60 sn./s při 1920×1200 | 250 vykreslení, 400 tis. trojúhelníků |
| Lenovo, 4 hráči | 60 sn./s, dynamické rozlišení | 120 vykreslení, 150 tis. trojúhelníků |
| telefon, 1 hráč, nízká | 60 sn./s, nejméně 30 | 120 vykreslení, 150 tis. trojúhelníků |

Prostředky: statická geometrie trati spojená po úsecích, instancované dekorace, atlas textur, viditelnost po
úsecích trati, úrovně detailu, kruhové stíny na nízké kvalitě, dynamické rozlišení, žádné následné zpracování
obrazu na nízké kvalitě. Test v prohlížeči měří počet vykreslení a trojúhelníků a hlídá rozpočet.
Celková velikost hry ke stažení do 40 MB.

---

## 12 Zvuk

- Motor syntetizovaný (WebAudio), výška podle rychlosti; každé auto vlastní, hlasitost podle vzdálenosti.
- Efekty z Freesound (přednostně CC0; seznam zdrojů a licencí v `sounds/ZDROJE.md`): smyk, náraz, sebrání
  krabice, předměty, hlasy zvířátek (tichý pro klakson, hlasitý pro power-up), publikum v cíli.
- Hudba: jedna smyčka na prostředí + menu + cíl; generovaná (Lyria) nebo z volných zdrojů, rozhodne se podle ukázek.
- Hlášení startu a kol volitelně mluveným hlasem (česky).

---

## 13 Režimy a obsah

Verze 1.0:

- **Rychlý závod** – jedna trať, 1–4 hráči + soupeři do osmi aut.
- **Pohár** – čtyři tratě, body, dva poháry (8 tratí).
- **Jízda na čas** – jeden hráč, duch nejlepšího kola.
- **Výuka** – krátké vysvětlení jízdy, driftu a předmětů na první trati.
- 8 zvířátek, 6–8 dortíků; část se odemyká výsledky v pohárech.

### Zvířátka

Koťata zůstávají hlavními postavami (tři z osmi), ostatní zvířátka přidávají rozmanitost siluet a hlasů.
Váhová třída mění jen chování při srážkách a nepatrně zrychlení; hlas se používá pro klakson a power-up Hlasité zavolání.

| Zvířátko | Váha | Hlas |
|---|---|---|
| zrzavé kotě | lehká | mňouknutí |
| mourovaté kotě | lehká | vyšší mňouknutí |
| černobílé kotě | střední | hlubší mňouknutí |
| štěně | střední | štěknutí |
| králíček | lehká | zapištění a zadupání |
| liška | střední | zaštěknutí lišky |
| ježek | lehká | zafunění |
| medvídek | těžká | zabručení |

Seznam je návrh k úpravě; počet osm odpovídá startovnímu roštu a rozpočtu na 3D modely.

Po verzi 1.0 (jen po domluvě): bitva o balónky v arénách, další pohár, zrcadlené tratě, další prostředí.
