# Zdroje 2D podkladů (ikony, portréty, textury, obloha)

> **Stav (12. 12.):** vygenerováno a zpracováno vše kromě `tex/cukr.jpg` (generování selhalo, hra ji zatím nepoužívá).
> Kontrolní arch `assets/nahled-obrazky.jpg` vzniká při zpracování a do repozitáře se neukládá.

## Výroba

```
python3 tools/art/generuj_obrazky.py <složka pro surové PNG>     # 10 generování (2 archy, 7 textur, obloha)
python3 tools/art/zpracuj_obrazky.py <složka pro surové PNG>     # rozřezání, klíčování, bezešvost, kontrolní arch
```

Oba skripty berou jako další parametry jména listů (např. `piskot oplatka`), když se má zopakovat jen něco.
Zadání (anglicky, doslova) jsou v `tools/art/obrazky.json`: společný popis stylu `styl_figurka` / `styl_textura` + zadání listu.
Generuje se přes službu Scenario modelem Gemini pro obrázky (`model_google-gemini-3-1-flash`), přístup zajišťuje prostředí.

## Soubory a jejich zadání

| Soubor | List v `obrazky.json` | Co je v zadání |
|---|---|---|
| `ui/bonbon.png`, `slehacka.png`, `klubicko.png`, `stit.png`, `krabice.png`, `rybicka.png` | `arch-ikony` (16:9, 2K, mřížka 3×2) | šest předmětů ve figurkovém podání na sytě zeleném pozadí: růžový zabalený bonbón, kopeček šlehačky, fialové klubíčko, spirálové lízátko, pastelová krabička s mašlí, oranžový krekr-rybička |
| `ui/j0.png` … `ui/j7.png` | `arch-jezdci` (16:9, 2K, mřížka 4×2) | osm portrétů (hlava a ramena zepředu, brýle na čele) na sytě zeleném pozadí: zrzavé, šedé a černobílé kotě, bígl, králíček, lišče, ježek, medvídě – barvy brýlí a kombinéz podle `docs/styl/zviratka.jpg` (králíček má brýle lila místo mátových, aby se nepletly s klíčovací zelenou) |
| `tex/piskot.jpg` | `piskot` | zlatý piškot s jemnými póry |
| `tex/poleva.jpg` | `poleva` | světle zelená poleva s řídkým barevným sypáním |
| `tex/susenka.jpg` | `susenka` | sušenka s kousky mléčné čokolády |
| `tex/cokolada.jpg` | `cokolada` | hladká mléčná čokoláda s jemnými vlnkami |
| `tex/cukr.jpg` | `cukr` | bílý krystalový cukr / sníh |
| `tex/oplatka.jpg` | `oplatka` | oplatka s pravoúhlou mřížkou 8×8 |
| `tex/drobky.jpg` | `drobky` | hrubé sušenkové drobky |
| `tex/obloha.jpg` | `obloha` (21:9, 2K) | jen obloha: modrá nahoře, k obzoru světlejší, krémové mraky |

## Postup úprav (`tools/art/zpracuj_obrazky.py`)

- **Ikony a portréty:** zelené pozadí se vyklíčuje podle převahy zelené složky (práh podle rohů archu), hrana se vyhladí
  a o zlomek pixelu stáhne dovnitř; zelený nádech se odstraní jen v pásu u hrany (uvnitř objektu zelená zůstává).
  Arch se rozdělí na řady a sloupce podle prázdných mezer, každý kus se vystředí do čtverce s 6% okrajem a zmenší
  na 256×256 s přednásobenou alfou (bez barevného lemu). Lízátko-štít dostane navíc skriptem měkkou světle žlutou záři.
- **Textury:** výřez na čtverec, odečtení velmi rozmazané kopie (srovná vinětu a nerovné světlo), zmenšení na 512×512,
  pak v obou osách prolnutí s kopií posunutou o polovinu (přechod 22 % rozměru, se zachováním kontrastu kresby), takže
  protější okraje na sebe navazují. U oplatky se nejdřív autokorelací změří rozteč mřížky a vyřízne se sudý počet celých polí,
  aby čáry na švu seděly. Volitelně lze v JSON u listu nastavit `kontrast` (např. 0.8) a `jas` (cílový průměrný jas 0–1).
  Skript vypíše průměrný jas a velikost skoku na švu ve srovnání se skoky uvnitř textury.
- **Obloha:** ořez na 2:1 (zachová se horní část), zmenšení na 2048×1024, prolnutí levého a pravého okraje (přechod 12 % šířky).
- **Kontrolní arch** `assets/nahled-obrazky.jpg`: ikony a portréty na šachovnici, každá textura vydlážděná 3×3 (dlaždice 192 px),
  dole obloha dvakrát vedle sebe (šev je uprostřed).

Skript byl vyzkoušen jen na náhradních vstupech (předměty z `docs/styl/predmety.jpg` s dosazeným zeleným pozadím,
výřez piškotu z `docs/styl/louka.jpg`, uměle nakreslená mřížka) – rozřezání, klíčování, záře, bezešvost i mřížka fungovaly.
Na skutečných obrázcích bude možná potřeba doladit prahy klíčování a kontrast textur.

## Obrázky a písmo menu (verze 0.12.0)

- `assets/ui/poleva.png` (pruh polevy nad panelem), `logo.png` (obrázek u názvu hry), `pohar.png` (pohár u výsledků),
  `vzor.jpg` (podklad panelu): služba Scenario, model `model_google-gemini-3-1-flash`, každý na jedno generování.
  První tři vznikly na zeleném pozadí, které bylo převedeno na průhlednost; pak ořez a zmenšení.
- `assets/fonts/baloo2*.woff2`: písmo **Baloo 2** (Ek Type, licence SIL Open Font License 1.1), staženo z Google Fonts
  (části latin a latin-ext).
