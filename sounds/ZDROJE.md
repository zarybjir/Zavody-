# Zdroje zvuků

Všechny nahrávky pocházejí z [Freesound](https://freesound.org) a mají licenci
**Creative Commons 0 (CC0 1.0, public domain)** – https://creativecommons.org/publicdomain/zero/1.0/.
Uvedení autora není povinné, zde je pro pořádek. Staženy byly náhledy `preview-hq-mp3` (ne originály).

**Zvuky nikdo neposlechl.** Výběr proběhl jen podle názvu, popisu, značek, hodnocení a délky na Freesound
a podle měření (délka, špička, průměr, průběh hlasitosti po 30 ms). Sloupec „Jistota“ říká, jak moc popis
odpovídá zadání; před vydáním je potřeba všechno jednou přehrát.

Výstup: MP3, mono, 44,1 kHz, 96 kb/s, bez metadat. Celkem asi 160 kB (bez tohoto souboru). Délky v tabulkách jsou po dekódování.

## Společné úpravy

1. Výřez uvedeného úseku z náhledu, převod na mono 44,1 kHz, horní propust 50 Hz (pokud není uvedena jiná).
2. Oříznutí ticha na začátku (pod −40 dB vůči špičce, ponechány 3 ms).
3. Sjednocení hlasitosti: hlasitější polovina 20ms oken na −16 dBFS (RMS), zesílení nejvýš tak, aby špička
   před omezením vyšla na +3 dB; měkký omezovač (tanh, koleno −7,4 dB) drží špičku pod −3 dBFS.
4. Náběh a doběh (lineární náběh, kosinový doběh) – délky v tabulce.
5. Kódování `libmp3lame -b:a 96k`.

Výsledné průměry (ffmpeg volumedetect) jsou −18,5 až −21 dB, špičky −2,5 až −10 dB.

## Hlasy

| Soubor | Délka | Nahrávka | Autor | Odkaz | Úpravy | Jistota |
|---|---|---|---|---|---|---|
| hlas0.mp3 (kotě) | 0,44 s | Cat Meow1.wav | steffcaffrey | https://freesound.org/people/steffcaffrey/sounds/262312/ | úsek 0,02–0,52 s; posun o 2 půltóny výš převzorkováním (×1,122, tím se i zkrátí); náběh 5 ms, doběh 30 ms | střední až vysoká – „Male cat meow greeting“, značky kitten, cute, happy; hodnocení 4,8 (55×); je to dospělý kocour, proto posun výš (změřený základní tón po úpravě asi 800 Hz) |
| hlas1.mp3 (kotě, vyšší) | 0,58 s | Cute Kitten Meow | Breviceps | https://freesound.org/people/Breviceps/sounds/448084/ | úsek 0,00–0,58 s; bez posunu výšky; náběh 5 ms, doběh 30 ms | vysoká – „A cute kitten meow“, hodnocení 4,8 (44×); změřený základní tón klesá z asi 1900 na 1050 Hz, tedy zřetelně výš než hlas0 |
| hlas2.mp3 (kočka, hlubší) | 0,83 s | cat meow II | tuberatanka | https://freesound.org/people/tuberatanka/sounds/110010/ | úsek 0,10–0,80 s; posun o 3 půltóny níž (×0,841, tím se i prodlouží); náběh 10 ms, doběh 30 ms | vysoká – „my hungry cat meowing“, hodnocení 4,7 (104×); základní tón po úpravě asi 500–570 Hz |
| hlas3.mp3 (štěně) | 0,36 s | Chihuahua Puppy Bark | AustinXYZ | https://freesound.org/people/AustinXYZ/sounds/350591/ | úsek 0,00–0,36 s; náběh 5 ms, doběh 40 ms | střední až vysoká – „10-month old Chihuahua giving a little bark“; značka growl, náhled má špičku −0,2 dB (originál může být lehce přebuzený) |
| hlas4.mp3 (králík) | 0,42 s | Cartoon - Bat / Mouse Squeak | Breviceps | https://freesound.org/people/Breviceps/sounds/445958/ | celé; náběh 5 ms, doběh 30 ms | střední – není to králík, ale kreslené zapištění malého zvířátka (netopýr/myš); skutečný králík s CC0 se nenašel |
| hlas5.mp3 (liška) | 0,41 s | foxBark2.wav | Setzilla | https://freesound.org/people/Setzilla/sounds/173208/ | úsek 0,69–1,13 s (dvě štěknutí po sobě); horní propust 250 Hz, odšumění `afftdn=nr=18:nf=-38`; náběh 15 ms, doběh 20 ms | nízká až střední – popis jen „fox bark“; nahrávka je tichá a zašuměná (štěknutí jen asi 13 dB nad šumem), po odšumění může znít nepřirozeně |
| hlas6.mp3 (ježek) | 1,01 s | Angry hedgehog huffing snorting 1 | fthgurdy | https://freesound.org/people/fthgurdy/sounds/528177/ | úsek 0,74–1,76 s (jedno zafunění); horní propust 120 Hz; náběh 20 ms, doběh 40 ms | střední až vysoká – skutečný mladý ježek, „angrily huffs and snorts“; tichá nahrávka zesílená asi o 20 dB, může být slyšet šum |
| hlas7.mp3 (medvídě) | 0,40 s | huf grizzly bear | Nivatius | https://freesound.org/people/Nivatius/sounds/519597/ | úsek 0,06–0,48 s; náběh 8 ms, doběh 40 ms | střední – skutečný grizzly (zdroj Yellowstone NP, public domain), ale je to spíš odfrknutí/funění dospělého medvěda než zabručení medvíděte; hodnocení 4,0 (2×) |

## Efekty

| Soubor | Délka | Nahrávka | Autor | Odkaz | Úpravy | Jistota |
|---|---|---|---|---|---|---|
| naraz.mp3 | 0,28 s | Light Body thud (on clothing) | JonasTisell | https://freesound.org/people/JonasTisell/sounds/496187/ | úsek 0,03–0,34 s; náběh 5 ms, doběh 40 ms | vysoká – lehké tlumené žuchnutí, hodnocení 4,8 (38×) |
| dopad.mp3 | 0,36 s | Thud.ogg | egomassive | https://freesound.org/people/egomassive/sounds/536766/ | úsek 0,07–0,45 s; náběh 5 ms, doběh 40 ms | střední až vysoká – „Something heavy landing on dirt“ (ne přímo auto); odvozeno z CC0 nahrávky „Post_in_the_Ground“ (Wjoojoo) |
| krabice.mp3 | 0,50 s | Item Sparkle | Mr._Fritz_ | https://freesound.org/people/Mr._Fritz_/sounds/545238/ | úsek 0,00–0,50 s; náběh 5 ms, doběh 60 ms | vysoká – „Item Sparkle sound. Shiny item“, hodnocení 4,6 (97×) |
| zasah.mp3 | 0,94 s | Boing 2 | magnuswaker | https://freesound.org/people/magnuswaker/sounds/540790/ | úsek 0,00–0,95 s; náběh 5 ms, doběh 150 ms | vysoká – kreslené „boing“ na brumli, hodnocení 4,6 (162×) |
| slehacka.mp3 | 0,52 s | Cartoon Splat | Breviceps | https://freesound.org/people/Breviceps/sounds/445117/ | úsek 0,00–0,56 s; náběh 5 ms, doběh 30 ms | vysoká – „A cartoony SPLAT!“, hodnocení 4,6 (107×); asi po 0,4 s následuje druhé kratší plácnutí, které patří k nahrávce |
| stit.mp3 | 0,23 s | Bubble Pop | TheBuilder15 | https://freesound.org/people/TheBuilder15/sounds/411462/ | úsek 0,13–0,38 s; náběh 5 ms, doběh 30 ms | vysoká – prasknutí bubliny, hodnocení 4,6 (31×) |
| rybicka.mp3 | 0,14 s | coin object | Leszek_Szary | https://freesound.org/people/Leszek_Szary/sounds/146723/ | celé; náběh 5 ms, doběh 20 ms | vysoká – zvuk sebrání mince pro hry, hodnocení 4,9 (74×) |
| publikum.mp3 | 3,51 s | Cheer 2.wav | jayfrosting | https://freesound.org/people/jayfrosting/sounds/333404/ | úsek 0,08–3,60 s; náběh 20 ms, doběh 1,3 s | vysoká – „Small audience cheering with delight“, hodnocení 4,5 (134×); je to menší publikum s potleskem, ne stadion |

## Limonádová velryba

Také **CC0 1.0**, ověřeno v odpovědi API u každé nahrávky; staženy náhledy `preview-hq-mp3`. Mono, 80–96 kb/s, horní propust 45 Hz,
hlasitost sjednocená filtrem `loudnorm`. **Nikdo je neposlechl**, výběr je podle popisu, hodnocení a průběhu hlasitosti.

| Soubor | Délka | Autor | Odkaz | Úpravy |
|---|---|---|---|---|
| velryba.mp3 | 5,1 s | davidou | https://freesound.org/people/davidou/sounds/88449/ | celé, doběh 1,2 s |
| gejzir.mp3 | 5,0 s | tec_studio | https://freesound.org/people/tec_studio/sounds/222641/ | celé, doběh 1,6 s |
| zavora.mp3 | 0,9 s | kyles | https://freesound.org/people/kyles/sounds/454148/ | první sekunda |
| racek.mp3 | 3,5 s | Snapper4298 | https://freesound.org/people/Snapper4298/sounds/166703/ | úsek 0,5–4 s |
| hlubina.mp3 | 12 s, smyčka | Fission9 | https://freesound.org/people/Fission9/sounds/504641/ | úsek od 4 s, konec prolnutý do začátku |
| more.mp3 | 15 s, smyčka | kkenny101 | https://freesound.org/people/kkenny101/sounds/852826/ | úsek od 1 s, konec prolnutý do začátku |

## Hudba

Také z Freesound, licence **CC0 1.0** ověřena u každé nahrávky v odpovědi API (`license` =
`http://creativecommons.org/publicdomain/zero/1.0/`). Staženy náhledy `preview-hq-mp3`.
Na rozdíl od efektů: MP3 **stereo**, 44,1 kHz, 112 kb/s, bez metadat; dohromady asi 1,39 MB.

**Hudbu nikdo neposlechl.** Výběr jen podle názvu, popisu, značek, hodnocení a počtu stažení a podle měření
(tempo z autokorelace onsetů, poloha dob na mřížce, podobnost taktů, průběh hlasitosti). Před vydáním přehrát.

| Soubor | Délka souboru / smyčky | Velikost | Nahrávka | Autor | Odkaz | Úpravy | Jistota |
|---|---|---|---|---|---|---|---|
| hudba-zavod.mp3 | 56,989 s / smyčka 56,889 s (32 taktů, 135 BPM) | 799 kB | Happy 8bit Pixel Adenture.wav (id 240376) | edtijo | https://freesound.org/people/edtijo/sounds/240376/ | úsek 8–72 s originálu (takty 5–36 ze 120 BPM); zrychleno ×1,125 převzorkováním (120 → 135 BPM, tím i o 2 půltóny výš, bez artefaktů časového roztahování); prolnutí 30 ms dozvuku těsně před první dobou; −4,0 dB | střední až vysoká – značky 8bit, happy, fun, game, loop; hodnocení 4,9 (284×), 19 800 stažení; doby sedí přesně na mřížce 0,5 s; popis autora je jen „Just a song i made“, náladu tedy dokládají jen značky a hodnocení |
| hudba-menu.mp3 | 38,500 s / smyčka 38,400 s (16 taktů, 100 BPM) | 540 kB | Nodens (Field Song) (id 172707) | axtoncrolley | https://freesound.org/people/axtoncrolley/sounds/172707/ | úsek 0–38,4 s (tichý úvod 4 takty + hlavní část 12 taktů; závěrečné 4 takty jsou opakování úvodu, proto vynechány); prolnutí 250 ms začátku s pokračováním za koncem; −2,2 dB | střední až vysoká – „A relaxing but lighthearted piece that I imagined for a menu screen“, hodnocení 4,8 (150×), 15 000 stažení; nástroje popis neuvádí, takže „hravost“ je nejistá; prvních 9,6 s je asi o 6 dB tišších než zbytek (patří ke skladbě) |
| hudba-cil.mp3 | 3,48 s (bez smyčky) | 50 kB | Level win.wav (id 258142) | Tuudurt | https://freesound.org/people/Tuudurt/sounds/258142/ | celé; +1,9 dB; náběh 3 ms, doběh 250 ms | střední až vysoká – „When you complete the level“, značky happy, victory, winning; hodnocení 4,8 (121×); nahrávka končí při −27 dB (dozvuk je v originále useknutý, proto delší doběh) |

Hlasitost (po dekódování): závod −18,5 LUFS / průměr −19,8 dB / špička −3,5 dB; menu −18,6 LUFS / −20,2 dB / −2,4 dB;
cíl −17,4 LUFS / −20,7 dB / −6,5 dB. Bez omezovače (jen zeslabení/zesílení).

### Přehrávání smyček (Web Audio)

Soubory smyček **nejsou dlouhé přesně jako smyčka**: obsahují 0,05 s periodického pokračování před začátkem
a 0,05 s za koncem smyčky. Díky tomu smyčka sedí, i když dekodér MP3 posune zvuk o výplň (ověřeno pro posun ±25 ms).
Je proto **nutné** nastavit `loopStart`/`loopEnd`; při pouhém `loop = true` by se na švu zopakovalo 0,1 s.

| Soubor | `loopStart` | `loopEnd` | Délka smyčky |
|---|---|---|---|
| hudba-zavod.mp3 | 0.05 | 56.938889 | 56,888889 s = 2 508 800 vzorků |
| hudba-menu.mp3 | 0.05 | 38.45 | 38,4 s = 1 693 440 vzorků |

```js
src.loop = true; src.loopStart = 0.05; src.loopEnd = 0.05 + DELKA_SMYCKY; src.start(0, 0.05);
```

`loopEnd` zadávat jako pevné číslo z tabulky, ne počítat z `buffer.duration` (ta se podle dekodéru může lišit
o výplň; ffmpeg dekóduje přesně 56,9889 s a 38,5000 s). Pokud má `AudioContext` jinou vzorkovací frekvenci
(48 kHz), časy v sekundách platí dál. Závodní hudbu lze dál zrychlit přes `playbackRate` (např. 1,1 v posledním kole).

Kontrola švu (dekódovaný soubor přehraný dvakrát za sebou): průběh RMS po 20 ms kolem švu se od nepřerušené
hudby liší nejvýš o 1 dB, skok mezi sousedními vzorky na švu (0,002–0,04) je menší než běžné rozdíly v okolí.
Prolnutí: křivka se stejným výkonem (sin/cos) s opravou na změřenou korelaci obou úseků (0,13 a 0,04, tedy téměř čisté sin/cos).

Zvažované náhrady (vše CC0, nestaženo do repa): závod – „Fun Cute Simple Song“ (Seth_Makes_Sounds, id 701610),
„Rabbit Bop“ (code_box, id 575759); menu – „BirdFish Happy Loop“ (pinkinblue, id 425971, marimba, 16 s),
„(Cute Loop) Pink Bunny Death Metal“ (plasterbrain, id 464914, zvonkohra, 17 s); cíl – „Success Fanfare Trumpets“
(FunWithSound, id 456966), „Gewonnen2“ (Kastenfrosch, id 162458).

Půlnoční symfonie: `hudba-symfonie` (24 taktů, 120 úderů za minutu, smyčka 48 s začíná 0,05 s uvnitř souboru), `klavesa`, `struna`,
`xylofon`, `buben`, `fanfara` a `tik` jsou vlastní skladba a nástroje složené výpočtem pro tuto hru, bez převzatých nahrávek.

## Hudba podle prostředí

Také Freesound, licence **CC0 1.0** ověřena v odpovědi API u každé nahrávky, staženy náhledy `preview-hq-mp3`. Úpravy: výřez na hranici taktu, zrychlení
převzorkováním (tím i o něco vyšší tón), prolnutí švu 30 ms, hlasitost −18 LUFS (jeskyně −20), MP3 stereo 112 kb/s. Soubor má 0,05 s navíc na obou koncích smyčky,
délky smyček jsou v `js/audio/hudba.js`. **Nikdo z lidí je zatím neposlechl**; výběr je podle značek, hodnocení, měření tempa a poslechu jazykovým modelem,
který hodnotil i slyšitelnost švu. Skladby se stahují až při první jízdě v daném prostředí.

| Soubor | Prostředí | Nahrávka | Autor | Odkaz | Úsek | Zrychlení | Tempo | Smyčka |
|---|---|---|---|---|---|---|---|---|
| hudba-louka.mp3 | Piškotová louka | Fun Happy Song | Seth_Makes_Sounds | https://freesound.org/people/Seth_Makes_Sounds/sounds/684614/ | takty 17–40 | ×1,08 | 129,6 BPM | 44,444 s |
| hudba-mesto.mp3 | Bonbónové město | Funky Beats 2 | Ncone | https://freesound.org/people/Ncone/sounds/723173/ | celé | ×1,08 | 129,6 BPM | 66,667 s |
| hudba-hora.mp3 | Cukrová hora | Video Game Music Seamless.wav | x1shi | https://freesound.org/people/x1shi/sounds/685206/ | takty 21–52 | ×1,1 | 132 BPM | 58,182 s |
| hudba-vata.mp3 | Obláčky z cukrové vaty, Malinový motýl | Bubbglegum Pop Song | Seth_Makes_Sounds | https://freesound.org/people/Seth_Makes_Sounds/sounds/686610/ | takty 21–52 | ×1,12 | 128,8 BPM | 59,627 s |
| hudba-kanon.mp3 | Čokoládový kaňon, Čokoládová spirála | Desert Snake | code_box | https://freesound.org/people/code_box/sounds/651670/ | celé | ×1,18 | 113,3 BPM | 33,898 s |
| hudba-sopka.mp3 | Čokoládová sopka | Dope Video Game Boss Music | Seth_Makes_Sounds | https://freesound.org/people/Seth_Makes_Sounds/sounds/683457/ | takty 13–52 | ×1,08 | 129,6 BPM | 74,074 s |
| hudba-tovarna.mp3 | Duhový cukrovar, Karamelový orloj | Electro Swing Vinyl Sound Music (Step to It) | SG80_MED1A | https://freesound.org/people/SG80_MED1A/sounds/789403/ | takty 9–48 | ×1,2 | 120 BPM | 80,0 s |
| hudba-velryba.mp3 | Limonádová velryba | crazy accordions loop | LagMusics | https://freesound.org/people/LagMusics/sounds/654167/ | takty 19–54 | bez změny | 140 BPM | 61,714 s |
| hudba-jeskyne.mp3 | Pendreková jeskyně a propast | Moody Mysterious 80s Inspired Electronic Music (Climbing Through the Matrix) | SG80_MED1A | https://freesound.org/people/SG80_MED1A/sounds/789406/ | takty 29–60 | ×1,1 | 132 BPM | 58,182 s |
| hudba-pernik.mp3 | Perníkové městečko | Rabbit Bop | code_box | https://freesound.org/people/code_box/sounds/575759/ | celé | ×1,18 | 118 BPM | 32,542 s |
| hudba-arena.mp3 | aréna | Happy Summer EDM Song | Seth_Makes_Sounds | https://freesound.org/people/Seth_Makes_Sounds/sounds/687014/ | takty 33–80 | ×1,06 | 135,7 BPM | 84,906 s |
