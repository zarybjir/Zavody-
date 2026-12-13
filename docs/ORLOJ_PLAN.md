# Karamelový orloj – plán přestavby Karamelových teras

Zachovat ID karamelove-terasy, původní verze 0.26.0 je dohledatelná v commitu 0ee798984697ed85480592f8fe708c3db724ed62. Žádná změna jiných tratí. Cílem je závod uvnitř obrovského cukrářského stroje, kde načasování a výška mění optimální stopu.

## Etapa A – funkční jádro (0.27)
Stav: implementováno první hratelné jádro, čeká na WebGL kontrolu a ruční vyvážení; simulace dvou závodů prošla.
- Přesměrovat hráz blíž do kotliny; rozšířit a klopit ledový sešup jako volbu stopy.
- 24s cyklus stavidla (průjezd volný / varování / karamel zpomaluje), vratného pásu v štole a střídavých lisů na horní terase. Vždy průjezdné: žádné uzamčení hráče, bezpečný střed u lisů. AI odhaduje stav při příjezdu; bez náhodného pohybu.
- Centrální stroj, ozubená kola, potrubí, měnící se stavové signály; kritická animace se nesmí vypnout ambientFx. Fyzika a vizuál používají stejný mechanismState.
- Test všech fází, průjezdy AI, časové rozdíly, původní tratě beze změny.

## Etapa B – skutečná vícepatrová síť
- Navrhnout dolní odtok křižující horní most ve dvou výškách; přeměřit legální postup kola a bezpečné návraty (SKIP).
- Doplnit řízený skok na nižší patro s návaznou dopadovou plochou a alternativní objížďkou. Prověřit všechny rychlostní třídy a AI.
- Pohyblivá nosná lávka/rotační křižovatka potřebují dynamický povrch, přenos rychlosti platformy, bezpečné odpojení, synchronizaci kolizí a vizuálu. Nezaměňovat dekorativní rotor za fungující vozovku.

## Etapa C – architektura a závodní čitelnost
- Strojovna jako silueta, terasa lisů, odtok, horní štola, směrové šipky a časové signály viditelné před odbočením.
- Balancovat časové zisky v různých fázích a vyhnout se dominantní zkratce.
- Ověřit 1/2/4 výřezy, výkon na Legion Go S, ruční průjezdy, čitelnost a skutečné WebGL snímky. Neslučovat PR bez ověření.


### Ověření etapy A
- Commit 8762500a110b7f1fd3bbe6088066e7312f423605: tests/orloj.js 1164/1164 asercí, tests/terasy.js 1052/1052. Skutečné moduly z GitHubu, izolovaný V8 převod ESM a náhrada základních asercí Node. Nejde o přímý běh Node.
- 24/24 konstrukčních kontrol skutečným Three.js r170 (3 kvality × 8 časových okamžiků, včetně změn fáze a resetu). 39 sítí, 3612 trojúhelníků low / 4780 medium a high včetně instancí, atributy, indexy a matice konečné. Bez WebGL, bez měření skutečných FPS. Zkušební okruh nemá aktivní režim orloje (compileOrloj vrací null); plná regresní sada starých tratí dosud neprovedena.
- Aktuální etapa nemá skutečně pohyblivou nosnou lávku ani nový vícepatrový layout s křížením. Hlavní silnice nebyla přetrasována. Stavidlo, pás a lisy jsou synchronizované rychlostní zóny, ne simulace kapaliny ani pevné pohyblivé kolize. Vizuální ověření umístění a čitelnosti signálů, synchronizace v split-screenu, skutečné časové zisky a další etapy B/C zůstávají otevřené. Neslučovat PR bez ověření.

## 0.28 – vícepatrová přestavba
Hlavní okruh protažen přes nádrž, dva výškové průjezdy, rotační deska s tangenciální silou a nový průjezd věží, sešup přeložený a opatřený volitelnou rampou. Čeká na skutečný vizuální audit a finální vyvážení. Pohyblivá nosná lávka a skok mezi odlišnými pásy zatím neimplementovány.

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

## Kontrolní bod 0.29.0 – průjezdná architektura, nikoli koncept

- Reakce na uživatele: předchozí mapu vnímal jako několik netexturovaných lávek, nikoli komplexní továrnu. Přidána souvislá architektura podél skutečných jízdních pásů: lisovna 680–772, strojovna 990–1060, galerie 1110–1236 (main), stavidlo 50–130 (hraz), štola 35–158 (stola); celkem 491 m pásů. Otevřený rozchod u skoku mezi strojovnou a galerií. Opláštění viaduktu, perníkové pilastry, mosazné klenby, skleněné/smaltované panely, vnější zásobníky, podélné trubky s přírubami, teplé emisní svítilny, střídání krytých a otevřených polí galerie, sektorové portály, stropní válce a tlakové potrubí. Nepřidává kolize ani nemění layout; konstrukce sleduje výšku a šířku Ribbon. Animace pomocných válců jsou ambientní, závodní mechanismy stále používají world.time.
- orloj-textures.js: 9 procedurálních barevných dlaždic (biscuit, copper, brass, waffle, enamel, tread, cream, detail, caramel), 128 px low / 256 px medium/high, repeat, mipmaps, sRGB, high bump z nezávislé výškové mapy. UV podle délky pásu a výšky nebo projekce dominantní normály, nikoli jen vrcholové barvy. Mechanismy včetně desky, pásu a karamelu mají UV a map; animovaný posun karamelu. Geometrie architektury seskupená po materiálu a 24m dlaždicích. Okenní materiál je stylizovaný neprůhledný odlesk, ne skutečné transparentní sklo. Žádné skutečné lokální světelné zdroje, pouze emisní materiály. 
- Oprava prvního návrhu: 133 vzorků zasahovalo do odbočky na skok; zkrácena hala a posunuta galerie, otevřený rozchod. Po opravě před posledními portály/válci 128560 centroidů v 3 kvalitách bez zásahu do jízdního profilu (výška .15–3.2 m, boční rezerva .5 m), 191 sítí, 41580/55332 trojúhelníků low/high pro orloj+architekturu. Dílčí CPU test skutečným Three.js, žádný WebGL. Finální ověření viz dodatek.
- Rozšířen tests/visual.js o parametr trackId a 13 pohledů na orloj (včetně split-screenu). Lokální git ls-remote i pokus stáhnout archiv selhaly (DNS/URL). Skript zatím přímo nespouštěn. Nelze potvrdit vizuální výsledek, čitelnost interiéru z kamery, stíny nebo FPS bez skutečného snímku. Není dovoleno nahrazovat screenshoty koncepčními obrázky. Main a simulace v tomto kroku nedotčeny.


### Finální ověření 0.29.0 (commit b7fcc14814d5d3e1cd19f59120e47a2ca6f5c765)
- Nový tests/orloj-architecture.js prošel 160815/160815 asercí v izolovaném V8 se skutečnými zdrojovými moduly a Three.js r170. ESM převedeno, základní node:assert/strict nahrazen, Assets prázdné (procedurální stavby nezávisí na GLB); nejde o přímý běh Node nebo WebGL.
- 3 kvality × 6 časových stavů včetně resetu: všechny texturované sítě mají konečné UV a atributy, instanční matice konečné, 10 barevných map na scénu. Po sloučení válců 273 sítí v každé kvalitě (47176 trojúhelníků low / 64176 medium-high včetně instancí, pro orloj+architekturu, bez ostatní krajiny); dříve 318–338 sítí. Kontrola 151844 centroidů trojúhelníků (41084 low, 55380 medium, 55380 high) bez zjištěného zásahu do vymezeného jízdního profilu, ne plná kontrola všech ploch/kolizí. Textové portály vyžadují DOM, takže jejich skutečný vzhled netestován. 
- Ostatní tratě, simulace a layout nezměněny. Prohlížečový snímek, skutečná obrazová kvalita, kamera pod střechami a výkon Legion Go S dosud neověřeny; lokální síť blokuje stažení repozitáře, ani archiv se nepodařilo načíst. Před hodnocením vzhledu spustit tests/visual.js s parametrem karamelove-terasy; neprezentovat koncepční ilustrace jako výsledek.
