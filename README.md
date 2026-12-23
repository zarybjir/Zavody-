# Sladké závody

Arkádové závody z pohledu třetí osoby: zvířátka v autíčkách z dortíků na tratích ze sladkostí.
Pro 1–4 hráče na jednom zařízení (split-screen). Běží v prohlížeči (Three.js, WebGL, Gamepad API),
bez instalace čehokoli dalšího. Hlavní cílové zařízení: Lenovo Legion Go S (SteamOS); telefon pouze pro rychlé funkční a vizuální testy.

Verze 1.14.0 nabízí třináct okruhů v dlouhé i původní variantě, čtyři rychlostní třídy,
závody až osmi aut a pět arén. Na dlouhých tratích se za kolo ujede 2,35 až 2,99 km.

- [Návrh hry](docs/NAVRH.md) – jízdní model, tratě a zkratky, prostředí, power-upy, split-screen, ovládání, nastavení
- [Plán vývoje](docs/PLAN.md) – milníky, poučení z Hokeje, agenti, nástroje
- [Pokyny pro Claude](CLAUDE.md)
- [Předání grafického vývoje (graphics-overhaul)](docs/GRAPHICS_HANDOFF.md) – aktuální stav, architektura, známé problémy, testy a další kroky.

![Zkouška stylu](docs/styl-zkouska.jpg)

## Pendreková propast ve verzi 1.14.0

V **Rychlém závodě** přibyla poslední trať v nabídce. Původní varianta měří 2,12 km, dlouhá se sirupovou řekou 2,64 km.
Z visutého mostu vede cesta do tunelů s okny do propasti, po Horní římse na můstek a přeletem na vrchol pendrekové věže.
Dolů se jede šroubovicí kolem věže. Tři souběžné cesty označují světelné šipky: horní štola, Spodní římsa s drobkovou rampou a vnitřní závit věže.
Na můstku je potřeba rychlost. Po pádu do propasti se auto rychle vrátí na trať.

## Pendreková jeskyně ve verzi 1.1.0

V **Rychlém závodě** vyber poslední trať v nabídce. Původní okruh měří 1,77 km, varianta s Rubínovým dómem 2,78 km.
Za startem se vlevo zvedá růžová galerie. V prostřední síni se napojuje na spodní cestu a pak stoupá vpravo.
Zůstaň dole pro bezpečnější průjezd nebo se na galerii rozjeď přes tyrkysový pás na žluté šipky.
Na protější straně okruhu čeká skok přes propast na všechny. Na otevřeném okraji chybí obrubník i zábradlí.

## Co vyzkoušet ve verzi 1.0.0

- V **Rychlém závodě** přepínej tratě a jejich varianty. Vedle ilustrace je mapa, délka a po prvním dojetí také rekord kola. **Grand Prix** ukazuje všechny tři tratě poháru.
- Úvodní přelet přejde do záběru na každého jezdce. Přeskočíš ho tlačítkem A, Enterem nebo klepnutím na nápis **Přeskočit**. Vypnout ho lze v nastavení hry. Hra respektuje omezení pohybu v systému.
- V **Nastavení → Ovladač** vyber Xbox nebo Nintendo. U rozložení Nintendo je A vpravo a B dole.
- Rekordy kol platí pro daný prohlížeč, trať, variantu a rychlostní třídu. Počítá se nejlepší kolo dokončivšího hráče na zařízení. Při závodě aspoň dvou aut přináší první tři místa medaile.
- Za dokončení 1, 3, 5 a 8 různých tratí postupně získáš vlaječku, Mátový šíp, zlatou hvězdu a Višňový blesk. Ozdobu antény nastavíš v garáži společně pro všechna hráčská auta. Obě varianty stejné trati se do odměn počítají jen jednou.
- Na střední a vysoké kvalitě se zapnutými efekty se při přeháňkách mění dohlednost. V Bonbónovém městě se déšť projeví i v odlescích neonů na vozovce.

## Ústí zkratek ve verzi 0.93.0

- Obrubník končí přesně v průsečíku hran obou silnic a sdílí tam řez s obrubníkem druhé silnice, takže plynule přechází z hlavní trati na zkratku. V klínu mezi rozbíhajícími se silnicemi se zužuje do špičky.
- Silnice zkratek má stejný povrch jako hlavní trať včetně propečeného okraje. V ústí se tmavý okraj nekreslí a barva těsta se řídí polohou na hlavní trati.
- Spáru mezi silnicemi v ústí zavírá lem. Povrch zkratky (led, šlehačka) platí v překryvu podle hlavní trati, pro vzhled i jízdu.
- Sloupky mostu nestojí v ústí zkratky, hlavice pilířů viaduktu neprorážejí mostovku, žebra tunelů jsou zpola ve stěně a čela domů sledují rozšiřující se okraj silnice.

## Napojení silnic a obrubníky ve verzi 0.92.0

Kde zkratka leží na hlavní silnici, leží její povrch přesně v rovině hlavní silnice (tvrdá podmínka místo
kompromisu); stoupání začíná až po úplném oddělení. V překryvu se kreslí jen hlavní silnice, zkratka až tam, kde
z ní vybočuje, a má stejný odstín. Auto ve společném úseku zůstává na silnici, po které jede.

Obrubníky se stavějí jako souvislé pásy s jedním profilem. Končí tam, kde okraj leží na jiné silnici, a na obou
koncích se plynule zužují a snižují do ztracena. V ostré zatáčce se nekříží.

Bonus zeď se nestaví na mostech, nad srázem ani u mezer. Zúžení před uličkou v Bonbonovém městě má stěny. Díly
skládaných modelů se nepatrně nafukují, aby jejich plochy neležely přesně na sobě a neblikaly.

## Textury a obrubníky ve verzi 0.91.0

Objekty, které měly jen barvu, mají jemný vzor povrchu: karosérie, lemy a volanty aut (poleva), jezdci (perník),
pneumatiky, domy, květiny, tráva, kopce, balónky, vrstvy skal a vzdálené hory. Vzor jen přidává strukturu, barva ani
jas se nemění. Bez vzoru zůstávají jen svítící efekty a silueta hor kreslená přes oblohu.

Okraj silnice má jediný obrubník: u otevřeného okraje pruhovaný krémový obrubník, jinde trojrozměrný obrubník nebo
stěna. Malovaná obruba na vozovce a druhá krémová linka uvnitř silnice se už nekreslí.

## Dětská asistence ve verzi 0.90.0

Asistence Držení na trati teď omezuje i zatáčení. U kraje silnice nejde auto natočit ke zdi: čím blíž je okraj,
tím menší natočení k němu asistence dovolí. Auto se nikdy neotočí proti směru trati a dozadu jede nejvýš 2,5 m/s.
Opřené auto se samo natočí zpátky dopředu, i když stojí. Asistence vede auto kolem objektů, pastí a spuštěného lisu
a ve vzduchu ho stáčí k ose trati. Na hlavní trať a do bezpečných zkratek se dá odbočit, do riskantních zkratek
nad srázem ne. Auto, které uvízne mimo trať, se vrátí na trať po 1,2 s.

Zkouška na všech jedenácti tratích (dlouhá varianta): auto, které dítě řídí střídavě naplno do stran, náhodně, nebo
vůbec, vždy dojede kolo. Stání celkem nejvýš 4,4 s, jízda proti směru nejvýš 0,7 s. Stará asistence při stejném
řízení nechala auto stát opřené o zábradlí 85 z 87 sekund.

## Kolize staveb ve verzi 0.89.1

Pilíře viaduktů na prodloužení dlouhých tratí a sloupy Karamelových teras mají kolize. Dřív jimi auto, které
sjelo z trati do terénu, projelo. Kolize jsou předpočítané nástrojem tools/solids.js; po změně modelů staveb
je potřeba ho spustit znovu.

## Lis orloje a rampy ve verzi 0.89.0

Lis orloje na Karamelových terasách je skutečná překážka. Jakmile tlaková deska sjede pod výšku auta, je pevná
a auto se o ni zastaví. Střed vozovky zůstává volný. Soupeři spuštěný nebo právě sjíždějící lis objíždějí.

Rampy, včetně modrých ramp pro plachtění, jsou plný klín. Najet se na ně dá jen zepředu, boky a zadní čelo
jsou pevné, takže rampou už nejde projet zboku.

## Ledový palác ve verzi 0.88.3

Na dlouhé variantě Cukrové hory stál ledový palác o 330 m jinde, než měl, a jeho části zasahovaly do silnice.
Palác teď stojí na stejném místě jako na krátké variantě a silnice vede jeho síní. Kolize paláce se přesunuly s ním.

## Napojení zkratek ve verzi 0.88.0

Kde se zkratka v půdorysu překrývá s hlavní tratí, má stejnou výšku i klopení jako povrch hlavní trati. Stoupání nebo
klesání zkratky začíná až po oddělení obou silnic. Týká se to hlavně římsy na Cukrové hoře, oplatky na Čokoládové
spirále, sesuvu na Karamelových terasách, lesní cesty na Piškotové louce a nájezdů na skoky. Výškový průběh zkratky
se v okolí přepočítá tak, aby sklon nebyl strmější než nutné. Skutečné nadjezdy (víc než 3 m nad tratí) a okolí
skoků zůstaly beze změny. Ve společném úseku se auto počítá na hlavní trati. Od verze 0.88.1 se výška a klopení
zkratky počítají jen z té části, která leží přímo na hlavní silnici, takže povrchy sedí i na hraně klopené trati
a u šikmých napojení. Terén pod srovnaným úsekem nevyčnívá nad okraj zkratky. Od verze 0.88.2 to platí i pro konce mostů
na svazích, například pro most v kráteru Čokoládové sopky.

## Zeď a želé kostky ve verzi 0.87.0

Nový předmět **zeď** postaví asi 42 m před nejbližším soupeřem tematickou překážku: nakousaný perník, nebo kopeček
šlehačky. Varianta se losuje náhodně. Zeď vyroste ze země za 0,5 s a po 9 s zase zapadne. Na úzké silnici je užší,
aby šla objet. Auto se od zdi odrazí a po čele sklouzne k bližšímu konci. Náraz nad 12 m/s zeď rozbije a auto přitom
ztratí asi 70 % rychlosti. Soupeři zeď vidí a objíždějí ji.

Za řadami dárkových krabic stojí u krajů silnice **želé kostky**, a to mimo mosty, skoky a odbočky zkratek. Auto
v kostce jede nejvýš 4,2 m/s a průjezd trvá asi sekundu. Kostka se při vjetí prohne ve směru jízdy, stlačí se
a rozvlní. Na svahu je nakloněná podle terénu.

Kde se zkratka v půdorysu překrývá s hlavní tratí, má teď povrch stejnou výšku jako hlavní trať, takže silnice
nevisí jedna nad druhou. Záměrné druhé úrovně (víc než 1,4 m nad tratí) zůstaly. Obrubník se nekreslí v místech,
která leží na jiné silnici.

## Počasí ve verzi 0.86.0

V nočním Bonbonovém městě se mění síla deště, na vozovce se po dopadu kapek
rozbíhají kroužky. Na Cukrové hoře vítr unáší sníh v poryvech. S intenzitou
srážek se mění hustota mraků a dohlednost. Každý hráč při vjezdu do tunelu
přestane ve svém výřezu vidět srážky. Počasí nemění přilnavost ani brzdnou dráhu.

Efekty jsou dostupné na střední a vysoké kvalitě se zapnutou volbou
„Pohyb krajiny a posypka“. Při pauze se animace zastaví.

## Kolize ve verzi 0.85.0

Po vytlačení auta z překážky hra znovu zkontroluje okolní překážky na tratích i v arénách.
V závodě se navíc při uvíznutí mimo vozovku nebo při opakovaném tlaku do překážky bez asistence
spustí záchrana bez ztráty rybiček. Auto se musí držet přibližně na jednom metru
po dobu 2,5 sekundy s plynem nad 55 % a bez brzdění. Běžný návrat přes obrubník
zůstává volný. Ruční záchrana má původní pravidla.

## Výzdoba ve verzi 0.84.0

Smrky na Cukrové hoře mají vzor jehličí. Na střední a vysoké kvalitě visí z větví
rampouchy a v Perníkové vesničce přibyly lamelové okenice a květinové truhlíky.
Spirálová lízátka mají cukrový povrch. Při nedostupnosti 3D modelů se na
náhradních tvarech zobrazují textury oplatek, piškotu, želé, cukru a polevy.

Na Karamelových terasách mají podpěry lávek zděný povrch a kovové objímky.

## Tribuny a průjezdy ve verzi 0.83.0

Za mantinely Zmrzlinového poháru je šest tribun s barevnými diváky a pruhovanými střechami.
V arénách s vlajkami má látka texturu a barevné lemy. Dlouhé okruhy dostaly zděné
pilíře viaduktů a ozdobné detaily na sloupech dominant. V tunelech Zkušebního okruhu
a Čokoládové spirály jsou čokoládové kazety se světelnými kosočtverci.

## Modely a textury ve verzi 0.82.0

Dárky na trati mají samostatné víko, stuhu s mašlí a čtyři medailony s otazníkem.
Na modelech podél silnice je vidět struktura těsta, oplatky, želé i cukrové polevy.
Přibyly textury bonusů, gondoly se stříškou na pouťových kolech a kovové díly orloje.
Lisy mají vlastní písty a nýtované rámy. Otáčení desky na Karamelových terasách
je vidět i podle kresby kovu. Kolize a chování předmětů zůstaly stejné.

## Světlo a počasí ve verzi 0.81.0

- V Bonbonovém městě se závodí za svitu měsíce. Nad ulicemi září lampy a jejich světlo se odráží na mokré vozovce.
- Na Karamelových terasách se nízké slunce odráží na silnici i na hladině karamelu.
- Na Čokoládové sopce žhnou břehy lávových jezírek a nad hladinou se vznášejí jiskry.
- Čokoládovým kaňonem, Piškotovou loukou a údolími Cukrové hory se táhnou pásy mlhy. Před autem mlha ustupuje.

Jiskry a pásy mlhy se zobrazují od střední kvality. Jízdní vlastnosti a přilnavost zůstávají stejné.

## Cukrárny, sady a krajina ve verzi 0.80.0

V Bonbonovém městě poznáš cukrárny podle makronky a koblihy s posypem.
Na fasádách přibylo perníkové zdivo a od střední kvality také okenice, truhlíky a odlesky ve výlohách.
Ovocné stromy mají vrstvené listy. Na dortových a želé kopcích stéká poleva přes okraj
a v dálce jsou vidět výraznější vrcholky.

## Povrchy tratí a překážek ve verzi 0.79.0

Startovní brány a oplatkové ploty mají lisovanou mřížku. Na sloupech se leskne tažený cukr,
v tunelech je vidět kresba čokolády a na perníkovém mlýně struktura těsta.
Všech sedm druhů překážek má texturu i při nízké kvalitě. Od střední kvality je vidět i reliéf.
Pod překážkami se stín postupně rozpíjí a na vysoké kvalitě vrhají stíny také další dorty a kornouty.

## Dvě nové dvojice ve verzi 0.78.0

V Garáži je jedenáct jezdců a devět aut. Při hře jednoho hráče je můžeš libovolně kombinovat.
Na rozdělené obrazovce má panda červená Pistácii a dráček Borůvkového žraloka.

- **Pistácie** má svižný rozjezd a rychle mění směr. Do těsných esíček se hodí, v tlačenici ji ale těžší soupeř snáz odtlačí.
- **Borůvkový žralok** má větší hmotnost a menší přilnavost. Do zatáčky se vyplatí poslat ho smykem o něco dřív.

V dalších závodech se mění obsazení volných míst na startu. V jednom poháru zůstávají stejní soupeři i auta.

## Jiskry, stopy a výfuky ve verzi 0.77.0

Při smyku se od zadních kol rozletí jiskry. Podle nabití turba mění barvu a přibývá jich.
Po odrazu se objeví až při kontaktu kol se zemí. Plameny obou výfuků se protahují s rychlostí a ke konci turba se zkracují.

Na střední a vysoké kvalitě se zapnutými efekty zanechává hráč při smyku a prudkém brzdění na silnici krátké stopy dezénu.
Za 2,2 sekundy vyblednou. V arénách se stopy nekreslí kvůli pohyblivým podlahám.

## Karamel GT a mýval ve verzi 0.76.0

V Garáži najdeš sedmé auto a devátého jezdce. Mývala s leteckými brýlemi můžeš posadit do kteréhokoli auta.
Karamel GT dobře drží v obloucích, po nárazu se rozjíždí pomaleji než Košíček.
Při smyku se na křídle rozsvěcují až tři dvojice světel podle nabití turba.
Na střední a vysoké kvalitě vlaje hráčům šála podle rychlosti a zatáčení.
Nad oběma variantami Bonbónového města létá pruhovaná vzducholoď.

## Čokoládovna ve verzi 0.75.0

V přízemí u průjezdů v bočních zdech najdeš čtyři měděné temperovací stroje s manometry a mosazným potrubím. Na plášti se při jízdě odrážejí okna haly. Podlahu pokrývá karamelová dlažba. Polohy zdí a šířky průjezdů zůstaly stejné.

## Kuželky a skoky ve verzi 0.74.0

- **Kuželky.** V Bonbónovém městě míř po startu trochu vpravo do trojúhelníku marshmallow. Za tři sražené předměty získáš 0,48 s turba, za šest 0,85 s. Mezi zásahy máš 1,25 s. Počítají se i perníčky a žvýkačkové koule a také předměty, které srazí odražená sladkost. Sérii uslyšíš jako stoupající tóny.
- **Nárazy.** Těžší auto při rozrážení sladkostí ztratí méně rychlosti. S turbem odpálíš kouli dál. Při lehkém škrtnutí o pevnou překážku auto snáz sklouzne po boku a udrží smyk.
- **Skoky.** Páčkou můžeš mírně posunout místo dopadu. Srovnej auto po směru letu, drž plyn a těsně před přistáním na silnici krátce stiskni drift. Za přesný dopad získáš 0,45 s turba. Pokud jsi při odrazu z rampy udělal trik, pusť drift a před dopadem ho stiskni znovu. Za oba manévry získáš celou sekundu turba.

## Řízení a smyk ve verzi 0.73.0

- **Esíčka** projedeš rychleji překlápěním páčky. Běžné řízení reaguje svižněji i v závodní třídě.
- **Dlouhý oblouk** začni smykem a drž páčku zhruba na třech čtvrtinách. Ušetříš rychlost a rychleji nabiješ mini-turbo. Plný rejd utahuje oblouk za cenu rychlosti.
- **Ve vracáku** při smyku krátce přibrzdi. Pokud míříš příliš dovnitř, vychyl páčku proti smyku. Tím otevřeš stopu a při plném vychýlení proti smyku přestaneš nabíjet turbo.

## Horká brambora a kolize ve verzi 0.72.0

- **Bomba** začíná na 15 sekundách. Po každém výbuchu se odpočet další bomby zkrátí o půl sekundy až na 12 sekund. Při prvním předání pod tři sekundy se čas dorovná na tři sekundy. Každá bomba dostane toto prodloužení jen jednou.
- **Držitel jede o 5 % rychleji** při běžné jízdě i při výpadu. Výhoda přejde s bombou na dalšího jezdce. Zápas stále trvá nejvýše 150 sekund.
- **V arénách** narazíš do podpěr, při skoku zdola i do stropu. Vlak, koule flipperu, vrata a lisy zůstanou pevné i během úhybu nebo ochrany po zásahu. Střely se od nich odrážejí.
- **Na tratích** dostaly kolize sloupy startovní brány a stěny velkých staveb v úrovni terénu. Přes nízké obrubníky se pořád můžeš vrátit na trať.

## Arény ve verzi 0.71.0

V nabídce **Arény** najdeš devět režimů na pěti mapách. Výchozí je Demolice v Čokoládovně.

| Nový režim | Jak vyhrát |
|---|---|
| Demolice | Zvyšuj soupeřům poškození. Čím vyšší procento, tím dál odlétne auto při dalším nárazu. Za červeným okrajem ztratíš život. Při shodě životů rozhodují vyhození a pak nižší poškození. |
| Horká brambora | Nárazem předej bombu. Po předání ji nelze 1,25 s vrátit. Každý výbuch sebere držiteli jeden ze dvou životů. |
| Král kopce | Drž se na zemi nejblíž středu zlatého kruhu. Za 15 s se kruh přesune. |
| Loupež | Dovez až osm sladkostí najednou do zlatého trezoru. Tvrdý náraz vysype polovinu nákladu. |
| Poslední přeživší | Zůstaň uvnitř červeného kruhu. Za hranicí máš na návrat nejvýše dvě sekundy. Pád přes rozpadlý okraj tě vyřadí ihned. |

**Souboje.** Tlačítko předmětu (výchozí LB nebo E) aktivuje zbraň, s prázdnou rukou spustí výpad. S driftem a vychýlením do strany provedeš místo toho úhyb, při kterém se dá vyhnout střele nebo soupeře vystrčit. Další výpad je po úhybu připravený za 1,6 s.

V Balónkové lize a Na vyřazení najdeš také magnet přitahující soupeře, přísavku pro rychlé přitažení k cíli, odrazovou vlnu, ledovou střelu, průraznou koblihu a bombu s dvousekundovou roznětkou. Dvojzásah, zásah odrazem střely nebo zásah ve vzduchu přidá krátké turbo.

**Mapy.** V Čokoládovně počkej na výtah u vrat, vystoupá až k mostu ve 20 m. Na ochozu hlídej lisy. V pevnosti proraz oplatku, vyjeď po padacím mostě nebo se vystřel z děla. Ve flipperu odpálíš pálku tlačítkem předmětu, brány přidávají turbo a ve sběracích režimech dva body či sladkosti. Ve vesničce najedeš na střechy nad průjezdy a u náměstí potkáš vlak. V poháru hlídej propadající se led, trysky a otáčivé plošiny.

Zvukový odpočet posledních pěti sekund doprovodí český hlas, pokud ho prohlížeč nabízí místně. Hlasitost závisí na nastavení efektů.

## Jízda ve verzi 0.70.0

- **Čisté předjetí.** Využij závětří a protáhni se těsně kolem soupeře bez kontaktu. Až ho mineš celým autem, získáš až 0,28 s turba. Další odměnu můžeš získat za čtyři sekundy.
- **Výběr auta.** Košíček má vyvážené řízení. Kobliha rychle zatáčí, Roláda dobře drží v oblouku a těžký Dortík snáz ustojí náraz. Makronka se hodí na delší smyky a Kornout má nejrychlejší rozjezd. Brzdy a maximální rychlost jsou pro všechny stejné.
- **Kamera a ovladač.** V nastavení grafiky můžeš vypnout dynamickou kameru při smyku, zrychlení a skoku. V nastavení ovladače můžeš zvlášť vypnout vibrace při jízdě po různých površích, driftu, turbu, nárazu a dopadu.

## Souboje na trati ve verzi 0.69.0

- **Závětří.** Na rovince drž plyn a jeď těsně za soupeřem. Za 0,65 s modré proudnice zezlátnou a ozve se dvojtón. Vyboč do strany pro půlsekundové turbo. Brzdění, náraz a skok přípravu přeruší. Platí také pro počítačové jezdce.
- **Souboje.** Lehký kontakt bokem auta tolik nerozhodí. Silnější náraz se projeví krátkým skluzem a náklonem podle směru rány. Při škrtnutí o zeď jde udržet drift.
- **Arény.** Síla odrazu mezi auty roste plynule. Pružinové mantinely ve flipperu dál vystřelují auta.

## Nabídka a údaje při jízdě ve verzi 0.68.0

- Hlavní nabídka má jeden sloupec. Žlutý pruh označuje aktuální výběr. Na šířku stojí auto vpravo, na výšku nad nabídkou.
- Rychlost se zobrazuje jen ve volné jízdě. V závodě se spodní řádek ukáže při driftu, zrychlení, plachtění, sběru rybiček, na zvláštních površích nebo při aktivním bonusu.

## Opravy závodů ve verzi 0.67.0

Dlouhé varianty tratí se napojují na původní okruh plynulým obloukem (dřív tam byly vlásenky užší než silnice
a auta se na nich zasekávala). Soupeři jezdí opatrněji po úzkých cestách nad srázem a nepadají ze zkratky přes
oplatku ani z lávek do jezera. Buben na trati stojí na druhé straně silnice než pružina, takže jsou to dvě různé volby.

Grand Prix ukáže výsledky hned po dojetí, body poháru se připíšou po dojetí všech aut. V pauze arény a Grand Prix
je Nastavení a nabídky si po návratu pamatují vybraný řádek. V aréně platí citlivé zatáčení a držení na trati
(auto se odkloní od zdi), rychlostní třída mění rychlost z 24 na 34 m/s. Nápověda tlačítka předmětu ukazuje
LB u ovladače a E u klávesnice. Magnet má kolem auta zlatý prstenec, želé gumy zelenou záři pod koly
a model trojitého turba ukazuje zbývající náboje. Kola, krabice s předměty a rybičky se kreslí v instancích (méně vykreslení).

## Auta a brzdy ve verzi 0.66.0

- Brzdnou dráhu ovlivňuje rychlost, síla stisku a přilnavost. Při dalším držení brzdy začne auto po zastavení couvat. V arénách auto po puštění plynu déle dojíždí.
- Všech šest aut dostalo nové disky, pneumatiky se vzorkem, dvojité výfuky a brzdová světla.
- Jezdci sedí podle tvaru každého auta. V zatáčkách otáčejí hlavu a při brzdění se předkloní.

## Zmrzlinový pohár ve verzi 0.65.0

Kolem mísy stojí dvanáct kornoutů s čokoládovou polevou. Oplatkové rampy se šipkami
míří k zavěšené třešni. Hnědý pás s čokoládovými drobky zpomaluje, modrý okraj
klouže. V Lovu krystalů se krystaly těsně před kamerou zmenšují v každém výřezu zvlášť.

## Želatinový flipper ve verzi 0.64.0

Nad odpalovací dráhou se postupně rozsvěcí osm oblouků. Na opačném konci stolu
poznáš tři horní dráhy podle barevných bran. Když prstenec na čepu pálky zežloutne,
zbývá do švihu půl sekundy. Při švihu svítí bíle. Pálky a mantinely kopírují sklon stolu.

## Dortová pevnost ve verzi 0.63.0

Mezi dortovými zídkami projedeš čtyřmi zahradními branami. Dlážděné cesty vedou
přes rozkvetlý trávník k věži s klenbami a lucernami. Každou baštu poznáš podle
barvy střech a erbů. Jízdní povrch, kolize a rozmístění skoků zůstaly stejné.

## Čokoládovna ve verzi 0.62.0

Pod středním mostem se po dvou pásech vozí pralinky. Z topenišť pod kotli dopadá
na dlažbu oranžové světlo. Nad kotli vedou měděné trubky a na střední a vysoké
kvalitě stoupá z čokolády pára. Okraje lávek zvýrazňují rošty s mosazným lemem.
Po vnějším obvodu haly unáší auta pás s viditelnými spoji mezi jednotlivými články.

## Perníková vesnička ve verzi 0.61.0

V aréně zapadá slunce a podél ulic svítí okna cukráren. Pod pruhovanými markýzami
jsou výlohy s pečivem a nad ulicemi visí světelné řetězy. Na náměstí tryská kašna,
na střední a vysoké kvalitě jsou vidět i pohybující se kapky. Průjezdy a kolize zůstaly stejné.

## Krajina a světlo ve verzi 0.60.0

Každý okruh má vlastní siluetu vzdálené krajiny. Na Cukrové hoře přibyly zasněžené
jedle a krystalové lampy podél ledových mostů. Střední a vysoká kvalita přidávají
sněžení a odlesky na ledu. Na Piškotové louce a v Malinovém motýlu poletují
okvětní lístky. Drobné efekty se při snížení detailů automaticky omezí.
V Perníkovém městečku a Bonbónovém městě spojují protější domy girlandy se světly.
Poloha vozovek, překážek a kolize zůstávají stejné.

## Střelecké balónkové režimy ve verzi 0.59.0

V **Balónkové lize** a režimu **Na vyřazení** už náraz balónky nebere – auta se jen odrazí. Po aréně leží dárky
(i na patrech a rampách), po sebrání se za 5 s obnoví. Auto bez předmětu dárek sebere a vylosuje:

- **klubíčko** (jedno, nebo tři) – střela, která letí rovně a odráží se od zdí; při výstřelu se směr přimíří nejvýš o 8° k soupeři před tebou (od verze 0.67.1, dřív bylo naváděné),
- **šlehačka** – past za autem,
- **lízátkový štít** – v ruce zachytí zásah; po stisku chrání 7 s a soupeře, kterého se dotkneš, srazí.

Předmět se použije tlačítkem **LB / E**. Bez předmětu stejné tlačítko dává výpad. Šipka v HUD ukazuje k nejbližšímu
dárku, s předmětem k soupeři; dárky jsou i na minimapě. Soupeři jezdí pro dárky, drží odstup a střílejí.

## Modely arén ve verzi 0.58.0

Stavby v arénách mají nové modely. Perníkové domky ve vesničce mají sedlové střechy, polevu na okapech, okna s okenicemi,
dveře s obloukem a komíny. Bašty Dortové pevnosti jsou dortové věže s nárožními věžičkami, cimbuřím a okny,
uprostřed stojí patrový dort na sloupech z cukrových holí. Hradby vesničky mají cimbuří a nárožní věže, kašna je patrový dort.
Plochy polevy, drobků a šlehačky mají hladké okraje, plošiny lemuje stékající poleva. Flipper má chromované zábradlí,
světelné šipky a zdobenou zadní desku, pohár šlehačkový věnec a oplatkové trubičky.

## Arény ve verzi 0.57.0

V nabídce **Aréna** je pět map. Každá je rozdělená na části se stavbami, kolem kterých se dá objet smyčka,
utéct nebo soupeře přepadnout seshora.

- **Čokoládovna** – rampy na ochoz v 10 m a mosty ve 20 m. Kolem budovy jede pás, který auta unáší proti směru hodin. Zdi mají uprostřed průjezd, v rozích jsou zídky skladů.
- **Dortová pevnost** – kopec s věží uprostřed, čtyři bašty s ochozem v 7 m a nájezdem, zahrady se zídkami z dortových plátů a příkop z polevy, na které auto klouže.
- **Želatinový flipper** – nakloněný stůl: do kopce se jede pomaleji, z kopce rychleji. Dole jsou dvě pálky, které auto vystřelí do stolu, nad nimi silné odrážeče, nahoře tři dráhy s krystaly. Kdo zajede do jamky mezi pálkami, vynoří se v odpalovacím kanálu vpravo, který ho vyveze nahoru.
- **Perníková vesnička** (nová) – ulice mezi bloky perníkových domů, dva průjezdy pod střechou, náměstí s kašnou a šlehačkou, park s drobky, ulička s polevou a hradby v 6 m se čtyřmi nájezdy.
- **Zmrzlinový pohár** (nový) – mísa, jejíž stěna stoupá do 18 m: ze stěny se jede rychle dolů, na dně je kopeček zmrzliny s třešní. Tři oplatkové skokánky s pružinou vystřelí auto přes střed, na dně brzdí roztátá zmrzlina, okraj je z polevy.

Svahy v arénách mění rychlost, z hrany rampy se letí. Korunu v Králi arény sebere jen náraz (ne pouhý dotyk) a nový král
je pak 2,6 s chráněný. Při shodě skóre mají auta stejné místo. V Grand Prix tlačítko B na výsledcích pohár neukončí.

## Opravy arén a předmětů ve verzi 0.56.0

Soupeři v arénách už nekrouží kolem sebe bez zásahu: zblízka si odjedou do odstupu a najedou rovně s výpadem, po zásahu
si dají krátký oddech a soupeře, kterého dlouho netrefí, na chvíli nechají být. Zásah počítá náraz od 12 m/s, ochrana po něm trvá 3,5 s.
Na vyřazení skončí i tehdy, když vypadnou všichni hráči. Start a chování soupeřů se mění podle semínka, takže odveta neběží stejně.
V Čokoládovně startují všichni v přízemí a šipka k cíli v jiném patře ukazuje cestu po rampách.

Želé gumy přidávají jen přilnavost (na terénu mimo trať auto dál zpomalí). Náboje trojitého turba se sčítají až do 3,2 s.
Soupeři používají cukrovou vlnu jen na nechráněné soupeře nebo proti střele a želé gumy před kluzkým povrchem.
Magnet, trojité turbo, vlna a gumy mají ikony.

## Povrchy a osvětlení ve verzi 0.55.0

V Čokoládovně má přízemí osmihrannou dlažbu a lávky protiskluzové plechy.
U kotlů přibyly manometry, nýtované obruče, čokoládová poleva a proud tekoucí z trubek.
Z obou konců haly jsou vidět věžní hodiny. Nové materiály mají také prvky dalších arén
a dominanty dlouhých tratí včetně kabinek lanovky a vlaku.

Nízká kvalita zachovává barevné textury. Střední přidává reliéf a odlesky,
vysoká také dynamické stíny konstrukcí.

## Čokoládovna a jízda ve verzi 0.54.0

V nabídce **Aréna** je výchozí mapou Čokoládovna. Čtyři tyrkysové rampy vedou na ochoz
10 m nad halou. Z něj se dá vyjet na dva zlaté mosty ve výšce 20 m nebo seskočit zpět
do přízemí. Mezi kotli jsou podjezdy, zdi a pružiny. Číslo patra uvidíš vedle směru k cíli.

V Králi arény leží koruna na prostředním ochozu. V Lovu krystalů má cenu tří bodů střed
přízemí i vrchol každého ze dvou mostů. Na ochozu jsou dvoubodové krystaly.
Balónková liga i hra na vyřazení umožňují přepadnout soupeře seskokem z lávky.

Na závodních tratích auto při brzdění před přechodem do zpátečky zastaví.
Boční rána do stojícího auta ho nerozjede dopředu. Při srážce u stěny se od sebe auta
odsouvají do volného prostoru.

## Delší závody ve verzi 0.53.0

V Rychlém závodě a Grand Prix si vyber **Varianta trati → Dlouhá** (výchozí) nebo **Původní**.
Před startem rychlého závodu uvidíš plán a délku kola. Na Cukrové hoře čekají ledové serpentiny
pod lanovkou, v Bonbónovém městě nadzemní vlak a v Malinovém motýlu dvojitá osmička.
Na nových úsecích přibyly i řady krabic a rybiček.

Pro nejtěžší závod nastav **Obtížnost soupeřů → těžká**. Nejlepší jezdci si najíždějí do zatáček,
míří na zrychlovací pásy a mají až o 12 % větší zrychlení a o 9,5 % vyšší maximální rychlost oproti základu třídy.

## Arény a pružiny ve verzi 0.52.0

V hlavní nabídce otevři **Aréna**. Šipkami do stran zvol režim a mapu, pak potvrď **Hrát**. Dortová pevnost má tři výšky a průjezd pod věží. Želatinový flipper má otevřený střed a 15 pohyblivých bubnů. Průměr obou arén je 248 metrů. Hrát lze v jednom až čtyřech, sólo má alespoň jednoho soupeře.

- **Balónková liga** trvá 90 sekund. Rychlejším nárazem nebo výpadem seber soupeři balónek. Po ztrátě všech tří se za dvě sekundy vrátíš do hry. Vyhrává počet zásahů, při shodě rozhodují zbývající balónky.
- **Král arény** trvá 90 sekund. Seber korunu uprostřed nebo dotykem držitele po odeznění ochrany. S korunou jedeš pomaleji. Vítězí nejdelší celkový čas s korunou.
- **Lov krystalů** trvá 90 sekund. Krystaly se obnovují po šesti sekundách. Prostřední má cenu tří bodů a vrací se za dvanáct sekund.
- **Na vyřazení** končí posledním autem nebo po 120 sekundách. Rozhodují zbývající balónky, mezi vyřazenými čas vyřazení a poté počet zásahů.

Drift utahuje zatáčky. **LB nebo E** spustí výpad, který se obnoví za 2,4 sekundy. Šipka s počtem metrů ukazuje k cíli. Modré pružiny tě v rychlosti vystřelí vzhůru. Růžové bubny tě odrazí, pokud je nepřeskočíš.

Pružiny a bubny jsou i na Piškotové louce, Karamelových terasách, v Bonbonovém městě, Perníkovém městečku, na Malinovém motýlu a zkušebním okruhu. Na čtyřech úzkých lávkách mají doskoky na začátku 13 metrů. Dortík má pohyblivý volant s rukavicemi a brzdové světlo.

## Návrat na trať a grafika ve verzi 0.51.0

Bez asistence můžeš růžovobílé obrubníky přejet v obou směrech. Držení na trati chrání zevnitř a nechá tě vrátit zvenčí. Po doskoku za nízký plot na zemi můžeš vjet zpět na silnici. Domy, stěny tunelů a zábradlí mostů zůstávají pevné. Když použiješ návrat u mezery hlavní trati, dostaneš prostor na nový rozjezd.

Dortík má nový kokpit, vrstvy krému, jahody a volant. Jezdci mají upravenou velikost podle auta. Na piškotové silnici uvidíš otisk formy a cukrový posyp. Na střední a vysoké kvalitě přibyla spirálová lízátka.

## Nové režimy ve verzi 0.50.0

V hlavní nabídce vybírej položky křížem, páčkou nebo šipkami. Potvrď tlačítkem A či Enter. V garáži zvol auto a jezdce pro jednoho hráče. Řádek Otočit umožňuje měnit natočení modelu po 30 stupních.

**Grand Prix** nabízí Jahodový, Karamelový, Kakaový a Nebeský pohár. V každém se jedou tři závody. Za první až osmé místo jezdec obdrží 15, 12, 10, 8, 6, 4, 2 nebo 1 bod. Shodu rozhodne lepší umístění v posledním závodě. Pohár se hraje v jednom sezení, odchod do hlavní nabídky ho ukončí.

Záznam jízdy je dostupný v rychlém závodě.

## Modely ve verzi 0.44.0

Ve výběru aut je osm zvířecích jezdců s leteckými brýlemi a šálami. Šest původních karoserií doplňují nová kola, profilovaná křídla, zadní světla a výfuky. Cukrárny s markýzami najdeš například na Karamelových terasách, ovocný sad na Piškotové louce.

## Vzhled tratí ve verzi 0.43.0

Čokoládová spirála se jede za soumraku. K věžím vedou lucerny a na konci okruhu se od povrchu odráží tyrkysové světlo soví galerie. Na střední a vysoké kvalitě se přidává záře luceren, lesk polevy aut a stíny oblaků na krajině.

## Čokoládová spirála ve verzi 0.42.0

V nabídce tratí je hned za Zkušebním okruhem. Okruh měří 1846 m. Kolem třípatrového dortu stoupá přes jednu a čtvrt otáčky. Vnější stopa nabízí zrychlení, vnitřní je kratší. Na vrcholu se otevírá sjezd pod dvojicí věží mezi čokoládovými vodopády. Před poslední vlásenkou se dá odbočit na úzkou oplatku přes jezírko. Obě cesty se spojují před soví bránou do 132 m dlouhé galerie.

Na Zkušebním okruhu hlídá nový tunel perníková kočka. Oba průjezdy mají vlastní barvy osvětlení, klenby a cukrové krápníky.

## Zkušební okruh ve verzi 0.41.0

Na mostě lze vlevo využít zrychlovací pás a skočit přes první pohyblivou koblihu. Vpravo se dá zůstat na silnici. Před podjezdem je klopené esíčko a za ním výjezd se zrychlením. Most má nové stíny, medailony a vlaječky. Změny rozlišení se provádějí před kreslením, aby se nesmazal právě dokončený snímek.

## Vyhlídkové tratě ve verzi 0.40.0

Na Zkušebním okruhu vede most mezi dvěma cukrovými oblouky 16 metrů nad spodní silnicí. Za tunelem se hlavní cesta zvedá do klopené zatáčky s rampou. Na Piškotové louce si lze vybrat mezi nízkou lesní zkratkou a horními esíčky. Za jejich spojením následuje výjezd na třicetimetrový hřeben a dlouhý sjezd k poli drobků.

Směrovky označují vnější stranu prudkých otevřených zatáček. Piškotový povrch hlavních tratí má tmavší kůrku a na střední a vysoké kvalitě světlejší jízdní stopy.

## Karamelový orloj ve verzi 0.28.0

Nový hlavní okruh 1776 m přechází přes hráz a příjezdovou část ve vyšší úrovni. Čtvrtý mechanismus je vratná rotační deska s fyzikálním bočním účinkem, strojovna má číselník a průjezd monumentální konstrukcí. Sešup má vlastní klopení a 16m plachtící skok z horní lávky na nižší terasu. Tři oblasti mají skutečnou stupňovitou výškovou mapu. Vizuální ověření a vyvážení zůstává otevřené.

## Karamelový orloj ve verzi 0.27.0

První etapa přestavby Karamelových teras: 24s cyklus stavidla, vratného pásu a lisů, centrální strojovna a širší klopený sešup. Stavové signály běží i bez ambientních animací. Plán v docs/ORLOJ_PLAN.md; testy `node tests/orloj.js` a `node tests/terasy.js`.

## Karamelové terasy ve verzi 0.26.0

Devátá trať: hlavní okruh 1481 m, převýšení 32 m, úzká lávka přes nádrž, horská štola a ledový sešup. Pohyblivé koblihy, přecházející perníčci a odstrčitelné koule využívají stávající fyziku. Test `node tests/terasy.js`, výsledky a omezení v GRAPHICS_HANDOFF.md.

## Stabilita ve verzi 0.25.0

Opravy náhradních podkladů a životnosti grafických zdrojů. Nový test CPU konstrukce scén: `node --experimental-loader ./tests/three-loader.js tests/render-geometry.js`. Stav ověření v GRAPHICS_HANDOFF.md.

## Výkon ve verzi 0.24.0

Dynamické rozlišení doplňuje adaptivní dosah drobných dekorací a obrysů. F2 ukazuje součet vykreslení všech výřezů, čas snímku a počty grafických zdrojů. Stav ověření v GRAPHICS_HANDOFF.md.

## Atmosféra ve verzi 0.23.0

Všech osm tratí má vlastní barevnou atmosféru, plynulý přechod oblohy do mlhy, jemné zastínění prohlubní a rozpočet stínů podle počtu hráčů. Stav ověření v GRAPHICS_HANDOFF.md.

## Živý svět ve verzi 0.22.0

Tematické animované atrakce na existujících kopcích, vlajky, motýli, fontány a drobné částice. Stav ověření a technické detaily v GRAPHICS_HANDOFF.md.

## Vozidla ve verzi 0.21.0

Vizuální odpružení a pohyb jezdců, dvojité výfukové plameny, měkký stín a detailní náhradní korby. Stav testů v GRAPHICS_HANDOFF.md.

## Tematické světy ve verzi 0.20.0

Všech osm tratí má tematické vrstvené kopce a dvouvrstvý horizont, sady a květy jsou seskupené do nepravidelných porostů. Kaskády používají prostorový index dekorací. Vše pouze ve vykreslování, stav ověření v GRAPHICS_HANDOFF.md.

## Krajina ve verzi 0.19.0

Nové vícefrekvenční textury terénu, plynulé barevné skvrny a kaskády s kapkami, bublinami a kruhy v bezpečných místech u jezera. Podrobnosti a omezení testování v GRAPHICS_HANDOFF.md.

## Jezera a světlo ve verzi 0.18.0

Čokoládová hladina má barvu podle hloubky, karamelový lem a v medium/high animované odlesky z normálové mapy. Při vysoké kvalitě přijímá existující stíny. Vše bez změny jízdní geometrie. Moře cukrové vaty zůstává světlé. Stav testů: viz předávací dokumentace.

## Materiály ve verzi 0.17.0

Piškot, led, karamel a krém mají odlišnou strukturu a odlesky; materiály sladkostí se liší podle druhu. Vysoká kvalita přidává jemný reliéf textur, střední jej vypíná, nízká používá jednoduché matné materiály. Stav ověření a známá rizika jsou v předávací dokumentaci.

## Piškotová louka ve verzi 0.16.0

![Úvodní rovinka s mlýnem](docs/louka-016.jpg)

Záběr ze hry 40 m za startem. Pro stejnou pozici otevři na statickém serveru
`index.html?volno=1&trat=piskotova-louka&s=40&gfx=high`. Další srovnávací snímky včetně zkratek
pořídí `node tests/visual.js /tmp/louka high 1920x1200` s Playwrightem a Chromiem.

## Krajina ve verzi 0.13.2

![Start na Zkušebním okruhu](docs/krajina-013.jpg)

Za tratí se zvedají vrstvené dortové hory. Nad nimi plují pruhované balóny, u silnice se hýbe máta
a při driftu a zrychlení odlétá od zadních kol cukrová posypka. Na střední a vysoké kvalitě se na čokoládě pohybují odlesky.
Pohyb prostředí a posypku lze vypnout v **Nastavení → Grafika → Pohyb krajiny a posypka**.
Na Legion Go S začni s vysokou kvalitou a zapnutým dynamickým rozlišením.

## Spuštění

```
python3 server.py 47120
```

a otevřít `http://127.0.0.1:47120/index.html`. Z `file://` se hra nenačte.

## Ovládání

| | Ovladač | Klávesnice | Dotyk |
|---|---|---|---|
| řízení | levá páčka nebo kříž | šipky nebo A / D | tah prstem do stran na levé polovině |
| plyn | RT nebo A | šipka nahoru nebo W | automaticky |
| brzda a zpátečka | LT nebo B | šipka dolů nebo S | BRZDA |
| drift | RB nebo X | mezerník nebo Shift | DRIFT |
| použít předmět | LB | E nebo F | PŘEDMĚT |
| pohled dozadu | Y | C | – |
| návrat na trať | VIEW / SELECT | R | ↺ |
| pauza | START | Esc nebo P | II |
| menu | kříž nebo páčka, A potvrdit, B zpět | šipky, Enter, Backspace | klepnutí |

Ve vyšší rychlosti zatoč a podrž drift. Smyk nastupuje postupně a při zatáčení na trati nabíjí mini-turbo.
Barva jisker ukazuje jednu ze tří úrovní. Po puštění nabitého driftu auto zrychlí. Stisk driftu na hraně rampy dá po dopadu krátké zrychlení.

Zatáčky podle třídy: v dětské třídě jde celý okruh projet naplno. Ve vyšších třídách auto v plné rychlosti zatáčí
méně (čím rychlejší třída, tím delší oblouk), takže ostřejší zatáčky jdou projet jen smykem nebo s přibrzděním.
Brzda ukončí běžící zrychlení (pás, mini-turbo).

Plachtění (po odrazu z modrobílé rampy): řízení zatáčí, plyn mírně zrychluje, brzda znamená strmé klesání.

### Závod

V hlavní nabídce vyber Rychlý závod a potvrď Spustit závod. Ve výchozím nastavení jedou auta tři kola a hráč startuje z poslední řady. Nahoře je pořadí, kolo a čas,
vlevo minimapa. Po dojetí se ukážou výsledky s časy a nejlepšími koly; odtud jde spustit nový závod nebo přehrát
záznam právě dojetého závodu. V pauze a ve výsledcích je **Nastavení závodu**: rychlostní třída, počet soupeřů
(0–7), obtížnost soupeřů (lehká, střední, těžká), počet kol (1–9) a dohánění (soupeř daleko před hráčem jede
o něco pomaleji, daleko za ním o něco rychleji). Změny platí od nového závodu a zůstanou uložené.

Soupeři objíždějí objekty i ostatní auta, těžší jezdí rychleji a častěji berou zkratku. Auta do sebe narážejí.
Po pádu z trati (nebo po stisku návratu na trať) auto sekundu stojí a bliká. Jízda v protisměru se hlásí uprostřed
obrazovky.

### Rychlostní třídy

| Třída | Maximální rychlost | Poznámka |
|---|---|---|
| dětská | 94 km/h | zatáčky jdou projet bez brzdění |
| střední (výchozí) | 117 km/h | vlásenka chce ubrat nebo drift |
| rychlá | 140 km/h | před ostrými zatáčkami se brzdí |
| závodní | 168 km/h | bez driftu a brzd to nejde |

Třída mění jen maximální rychlost a zrychlení; zatáčení zůstává stejné, takže ve vyšší třídě vychází oblouk širší.
Třída se volí v nastavení závodu a zůstane uložená.

### Otevřená trať

Zkušební okruh nemá ploty. Na trati hráče drží:

- **terén** – mimo silnici jsou drobky, na kterých auto jede zhruba poloviční rychlostí;
- **riziko pádu** – most bez zábradlí, násep přes čokoládové jezero, římsa mezi Cukrovou horou a jezerem.
  Pád do jezera nebo na spodní patro vrátí auto na místo, kde trať opustilo;
- **logická omezení** – ulička mezi perníkovými domy (vlásenka), tunel, cukrový les (do stromů se dá narazit),
  Cukrová hora (svah je tak strmý, že po něm auto sklouzne zpět).

Šířka trati se mění od 12 m (ulička) do 30 m (prostranství za startem). Zkrátit si cestu přes terén jde, ale přeskočit
tak víc než 120 m okruhu ne – hra auto vrátí.

### Souběžné cesty

Na čtyřech místech okruhu se dá jet jinudy než po hlavní trati. Zkratka je buď riskantní s velkým ziskem, nebo
bezpečná s malým:

| Cesta | Kde | Riziko | Zisk ve střední třídě |
|---|---|---|---|
| **průsmyk** | vlevo z prostranství za startem, po úbočí Cukrové hory | římsa široká 6 m, pod ní jezírko; za sedlem plachtění přes propast | asi 2,0 s |
| **šlehačka** | vpravo před uličkou mezi domy | kluzký pruh široký 5 m, skok přes mezeru v lávce nad jezírkem | asi 2,0 s |
| **lávka** | vpravo při sjezdu z mostu, přes čokoládové jezero | široká, bez pásů | asi 1,9 s |
| **lesní cesta** | vpravo za tunelem, cukrovým lesem | široká, u kraje stromy | asi 0,9 s |

**Skok na šlehačce:** růžová rampa a za ní mezera 8 m. Rozjeté auto ji přeskočí na širší dopadovou plochu, pomalé
(pod asi 55 km/h) spadne do jezírka. Stisk driftu těsně před odrazem dá po dopadu krátké zrychlení (trik).

**Plachtění z průsmyku:** za sedlem stojí modrobílá rampa a za ní propast s jezírkem. Po odrazu auto rozloží kluzák
z oplatky a doletí asi 58 m na hlavní trať. Za letu se řídí jako na zemi, plyn mírně zrychluje a brzda znamená strmé
klesání. Dolet nezávisí na rychlostní třídě; auto pomalejší než 36 km/h neplachtí a spadne.

Zisky jsou měřené počítačovým jezdcem, který na úzkých cestách nedriftuje; hráč se smykem získá na riskantních
cestách víc. Pád z riskantní cesty do jezírka vrací auto na hlavní trať a stojí víc, než kolik zkratka dává.
Návrat na trať (i ruční) staví auto tam, kde naposledy stálo na silnici, ne dál po trati. Riskantní stopa je
i na hlavní trati: zrychlovací pás těsně u hrany srázu na římse a na náspu z polevy. Soupeři jezdí bezpečné cesty
často, riskantní jen ti zdatnější. Na střední a těžké obtížnosti projíždějí ostré zatáčky hlavní trati smykem.

### Předměty

Na trati stojí řady dárkových krabic. Auto, které nic nedrží, krabici sebere a po krátkém losování dostane
jeden předmět (ukazuje se vpravo nahoře a jako model nad jezdcem). Krabice se za chvíli obnoví.

| Předmět | Účinek |
|---|---|
| **bonbón** | zrychlení na 2,2 s |
| **šlehačka** | položí se za auto; kdo do ní najede, roztočí se |
| **klubíčko** | kutálí se rovně vpřed (při pohledu dozadu vzad), odráží se od stěn; koho zasáhne, roztočí se |
| **lízátkový štít** | 8 s chrání před jedním zásahem |
| **magnet** | 10 s sbírá krabice a rybičky do 10 m |
| **trojité turbo** | tři samostatná zrychlení po 1,35 s, každé na jeden stisk |
| **cukrová vlna** | odstraní pasti a střely a zasáhne nechráněné soupeře do 12 m |
| **želé gumy** | na 8 s zlepší přilnavost i na ledu a karamelu |
| **zeď** | před nejbližším soupeřem vyroste perníková nebo šlehačková zeď; prudký náraz ji rozbije |

Zásah auto na 1 s roztočí (neřídí a nepřidává) a zpomalí; další 2 s je pak nezranitelné. V čele se losuje hlavně
šlehačka a štít, daleko vzadu bonbón a klubíčko. Posledních 60 m před cílem už auto zasáhnout nejde. Soupeři
předměty používají také a šlehačku na trati objíždějí: na těžké obtížnosti skoro vždy, na lehké asi v polovině
případů. Četnost předmětů (vypnuto, málo, běžně, hodně) je v nastavení závodu.

**Rybičky** leží na trati v řadách, některé u hran srázu. Každá sebraná přidá 1 % nejvyšší rychlosti, nejvýš deset;
zásah nebo návrat na trať tři sebere. Počet je vidět v řádku s rychlostí. Sebraná rybička se za 8 s obnoví.
Rybičky jdou vypnout v nastavení závodu.

### Více hráčů

V **Garáži** drží auto stálý úhel. Na řádku **Otočit** měň úhel šipkami po 30°. Potvrzením se vrátíš k pohledu šikmo zepředu.

V nabídce **Hráči** se přihlas tlačítkem A na svém ovladači nebo Enterem na klávesnici. Můžeš také klepnout na konkrétní zařízení.
Další hráči se mohou přihlásit už během výběru. Na řádcích **Jezdec**, **Auto** a **Asistent** měníš volbu doleva a doprava.
Zvol **Další hráč** a předej výběr dalšímu hráči. Poslední hráč zvolí **Připraven**. Každý jezdec smí jet jen jednou, stejná auta mít můžete.
B nebo Backspace vrátí připraveného hráče k výběru a při výběru ho odhlásí. Po potvrzení všech zvol **Potvrdit hráče** a vyber režim.
Z pauzy nebo výsledků lze sestavu potvrdit přímo spuštěním závodu.

**Spustit závod** začne závod pro 2–4 hráče na rozdělené obrazovce: dva hráči vedle sebe nebo nad sebou
(volba „Obrazovka pro 2 hráče“ v nastavení závodu), tři a čtyři ve čtvrtinách. Každý hráč má vlastní pořadí, kolo,
čas a rychlost; minimapa je společná. Zbytek pole do osmi aut doplní počítačoví soupeři podle nastavení.

### Asistence

Asistence má tři části, které se zapínají samostatně (výběr závodu → **Asistence**):

- **Držení na trati** nenechá auto vyjet ze silnice: podél celé silnice je neviditelné měkké zábradlí, po kterém auto
  sklouzne bez odrazu a skoro bez ztráty rychlosti. Odbočky a rampy zůstávají průjezdné.
- **Automatický plyn**: auto jede samo, brzda plyn přeruší.
- **Citlivé zatáčení**: auto zatáčí naplno i ve vysoké rychlosti, takže zatáčky jdou projet bez driftu.

Při hře více hráčů si každý přihlášený hráč na obrazovce **Hráči** na řádku **Asistent** zapíná pomocníka, který
zapne všechny tři části najednou.
Výsledky se ukážou, až dojedou všichni hráči. Odpojení ovladače závod pozastaví. S jedním nebo žádným přihlášeným
hraje jeden hráč na všech zařízeních jako dřív. Dotykové ovládání je jen pro hru jednoho hráče.

### Nastavení

V pauze a ve výsledcích je položka **Nastavení** s pěti kategoriemi. Vše se ukládá v zařízení.

- **Závod:** trať (Zkušební okruh, Piškotová louka, Čokoládový kaňon, Perníkové městečko, Bonbónové město, Obláčky z cukrové vaty, Čokoládová sopka, Cukrová hora nebo Karamelové terasy), rychlostní třída, soupeři, obtížnost, počet kol, dohánění, rozdělení obrazovky pro 2 hráče.
- **Zvuk:** celková hlasitost, hlasitost motoru, efektů a hudby. Zvuky se tvoří přímo ve hře (motor podle rychlosti a plynu,
  smyk, zrychlení, odpočet, krabice a předměty, zásah, rybička, dopad, náraz, kolo, cíl, menu), část efektů a hlasy zvířátek jsou nahrávky z Freesound (CC0, seznam v `sounds/ZDROJE.md`). Hudba hraje jiná v závodě a jiná v menu, po dojetí zazní znělka.
  V prohlížeči se zvuk pustí až po prvním stisku klávesy nebo dotyku, v kiosku na Lenovu hned.
- **Grafika:** kvalita (projeví se po novém načtení hry), měřítko vykreslování, dynamické rozlišení (když hra neběží
  plynule, sníží se ostrost obrazu až na polovinu a po uklidnění se vrátí), ukazatel snímků za sekundu.
- **Ovladač:** tlačítka pro plyn, brzdu a drift (po dvou), pohled dozadu a návrat na trať a mrtvá zóna páčky. Platí
  pro ovladače se standardním rozložením a pro všechny hráče stejně; menu se ovládá vždy křížem nebo páčkou, A, B, START.
- **Dotyk:** velikost a krytí tlačítek a rozložení pro leváky (drift a brzda vlevo, řízení na pravé polovině).

### Objekty na trati

| Objekt | Chování |
|---|---|
| kostka cukru | pevná překážka, náraz zpomalí |
| cukrová hůlka | strom cukrového lesa: pevná, stojí v lese a po krajině mimo trať |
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
upravené hodnoty; ty pak přijdou do `js/sim/tune.js`.

`?volno=1` spustí volnou jízdu jednoho auta bez závodu; třída se v ní přepíná klávesami 1–4 nebo křížem nahoru
a dolů a `?s=1100` postaví auto 1100 m od startu (rampa je na 1140 m, šlehačka odbočuje na 330 m, poleva začíná
na 800 m). `?trida=3` zvolí rychlostní třídu, `?auto=1` nechá řídit počítač i auto hráče, `?seed=5` dá závodu pevné
semínko (stejné chování soupeřů). S `?auto=1&cesta=prusmyk` bere sledovaný jezdec jen vyjmenované souběžné cesty
(`slehacka`, `prusmyk`, `lavka`, `lesni`, oddělené čárkou).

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
