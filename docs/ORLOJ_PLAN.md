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
