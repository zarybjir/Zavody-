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

