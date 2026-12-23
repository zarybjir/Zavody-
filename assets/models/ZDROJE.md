# Zdroje 3D modelů

Čtyři modely pro hru vznikly strojově ve dvou krocích: předloha (obrázek) → převod obrázku na 3D → zmenšení a sjednocení. Vyrobeno 12. 12. 2026.

## Společný postup

1. **Předloha** – služba Scenario, model `model_google-gemini-3-1-flash`, `aspectRatio 1:1`, `resolution 1K`, `numOutputs 1`. Každá předloha vyšla napoprvé (4 generování celkem). Uložena jako `nahled-<jméno>.jpg`.
2. **Převod na 3D** – Meshy, `POST https://api.meshy.ai/openapi/v1/image-to-3d`, obrázek poslán jako data URI. Parametry: `should_remesh: true`, `topology: "triangle"`, `target_polycount: 6000`, `should_texture: true`, `enable_pbr: false`, `ai_model` neuveden (výchozí). Každý převod vyšel napoprvé (4 převody, 30 kreditů za kus). Výstup: GLB, přesně 6 000 trojúhelníků, jedna textura základní barvy 2048×2048 JPEG, asi 2–2,5 MB.
3. **Zmenšení a sjednocení** – skript nad knihovnou glTF-Transform (`@gltf-transform/core` + `functions`, `sharp`): `dedup`, `flatten`, `weld`; textura zmenšena na 512×512 JPEG (kvalita 84); otočení kolem Y, změna měřítka, posun (nejnižší bod y = 0, střed v x a z) zapečeny přímo do vrcholů; materiál `roughness 0,85`, `metallic 0`. Zjednodušení sítě nebylo potřeba (Meshy dodal 6 000 trojúhelníků). Žádná rozšíření glTF (bez Draco, Meshopt, KTX2) – stačí obyčejný GLTFLoader.
4. **Kontrola** – každý model vyrenderován v Three.js r170 (GLTFLoader) zepředu, z boku, shora a šikmo; `nahled-3d-<jméno>.jpg` je pohled šikmo zepředu (kamera ve směru +X, +Y, +Z).

## Souřadnice

Všechny modely: jednotka metr, osa Y nahoru, **předek / obličej míří k +Z**, stojí na zemi (min. y = 0), vystředěné v x a z. Jeden uzel, jedna síť, jeden materiál s jednou texturou, bez kostry a animací. Kola autíček jsou součástí jedné sítě (nelze je samostatně otáčet).

Jezdci sedí s nohama nataženýma dopředu a rukama před sebou; v autíčku budou potřebovat posadit tak, aby nohy zmizely v kokpitu (pod úroveň polevy).

## Společný začátek zadání předlohy

> Single collectible vinyl designer toy figurine, 3D render. Smooth matte plastic surfaces, simple rounded chunky shapes, pastel candy colors, no outlines, cute and friendly, nothing scary. One object centered, entire object fully visible with margin, three-quarter front view from slightly above, plain solid very light grey background, soft even studio lighting, no cast shadows, no text, no logos, no extra objects.

## Kotě (jezdec) – `kote.glb`

- Předloha: `nahled-kote.jpg`, náhled modelu: `nahled-3d-kote.jpg`
- Trojúhelníků: 6 000, textura 512×512 JPEG, velikost souboru 224 kB
- Rozměry (šířka X × výška Y × délka Z): 0,56 × 0,90 × 0,76 m
- Úprava: bez otočení, měřítko 0,472 (výška vsedě 0,9 m)
- Úloha Meshy: `01a26bd1-3a3b-77e2-a0be-0921a2abb238`
- Zadání předlohy (za společným začátkem):

> A cute ginger orange tabby kitten character with a big round head and small body, darker orange tabby stripes, dot eyes, tiny pink nose, wearing a light blue racing jumpsuit with a small paw badge and orange boots, blue racing goggles pushed up on its forehead, striped tail. The kitten is SITTING upright as if in an invisible go-kart seat: legs bent forward at the knees, both arms stretched straight forward as if holding a steering wheel, but there is NO steering wheel, no seat and no vehicle, hands empty.

## Štěně bígla (jezdec) – `stene.glb`

- Předloha: `nahled-stene.jpg`, náhled modelu: `nahled-3d-stene.jpg`
- Trojúhelníků: 6 000, textura 512×512 JPEG, velikost souboru 222 kB
- Rozměry (šířka X × výška Y × délka Z): 0,68 × 0,90 × 0,61 m
- Úprava: bez otočení, měřítko 0,472 (výška vsedě 0,9 m)
- Úloha Meshy: `01a26bd2-4ab7-76c2-8cd1-447ad34a25b1`
- Zadání předlohy (za společným začátkem):

> A cute beagle puppy character with a big round head and small body, white muzzle with brown patches, long floppy brown ears, dot eyes, black nose, wearing a blue and white racing jumpsuit with a small bone badge and red sneakers, red racing goggles pushed up on its forehead. The puppy is SITTING upright as if in an invisible go-kart seat: legs bent forward at the knees, both arms stretched straight forward as if holding a steering wheel, but there is NO steering wheel, no seat and no vehicle, hands empty.

## Košíček (autíčko) – `kosicek.glb`

- Předloha: `nahled-kosicek.jpg`, náhled modelu: `nahled-3d-kosicek.jpg`
- Trojúhelníků: 6 000, textura 512×512 JPEG, velikost souboru 251 kB
- Rozměry (šířka X × výška Y × délka Z): 1,21 × 1,10 × 1,70 m
- Úprava: otočení +90° kolem Y (předek z −X na +Z), měřítko 0,893 (délka 1,7 m). Sedátko: horní plocha y ≈ 0,50 m v z ≈ −0,1…+0,1, opěradlo za z ≈ −0,3, volant (preclík) v z ≈ +0,3
- Úloha Meshy: `01a26bd2-5209-746e-a107-4bd533f3ee95`
- Zadání předlohy (za společným začátkem):

> A toy go-kart car made from a pink cupcake: body is a pastel pink ribbed cupcake wrapper base topped with swirled pink frosting, a red cherry with a stem on top at the rear, four wheels made of glazed donuts with pink icing and sprinkles, an open empty cockpit hole with a chocolate brown seat in the middle for a driver, a small chocolate pretzel steering wheel. No driver, empty seat. Elongated car shape, front of the car facing the viewer's left-front.

## Kobliha (autíčko) – `kobliha.glb`

- Předloha: `nahled-kobliha.jpg`, náhled modelu: `nahled-3d-kobliha.jpg`
- Trojúhelníků: 6 000, textura 512×512 JPEG, velikost souboru 256 kB
- Rozměry (šířka X × výška Y × délka Z): 1,30 × 0,99 × 1,70 m
- Úprava: otočení +90° kolem Y, měřítko 0,988 v osách Y a Z (délka 1,7 m) a 0,681 v ose X – model byl kulatý (širší než delší), proto je NEROVNOMĚRNĚ zúžen na šířku 1,3 m; kobliha je tím oválná a sušenková kola tenčí, z boku zůstávají kulatá. Sedátko: horní plocha y ≈ 0,53 m v z ≈ −0,2…+0,1, opěradlo za z ≈ −0,4, volant v z ≈ +0,3
- Úloha Meshy: `01a26bd2-5ab2-7416-bba1-bfaec4643c97`
- Zadání předlohy (za společným začátkem):

> A toy go-kart car made from a big chocolate glazed donut: body is a golden donut lying flat with glossy-free matte chocolate icing and pastel sprinkles, four wheels made of round chocolate chip sandwich cookies with cream filling, an open empty cockpit in the donut hole with a caramel tan seat for a driver, a small steering wheel. No driver, empty seat. Slightly elongated oval car shape, front of the car facing the viewer's left-front.

## Dalších šest jezdců (doplněno 12. 12. 2026)

Stejný postup jako u kotěte a štěněte, s těmito rozdíly: v zadání předlohy je místo `plain solid very light grey background` uvedeno `plain solid pure white background`; textura je zmenšena na 1024×1024 JPEG (kvalita 86, u ježka 70 kvůli velikosti souboru). Vzhled a barvy podle portrétů `assets/ui/j1.png` … `j7.png`. Každá předloha i každý převod vyšly napoprvé (6 generování Scenario, 6 převodů Meshy = 180 kreditů). Všechny modely vyšly z Meshy obličejem k +Z, žádný nebylo třeba otáčet (ověřeno renderem zepředu, z boku a shora).

### Mourované kotě (jezdec 1) – `kote2.glb`

- Předloha: `nahled-kote2.jpg`, náhled modelu: `nahled-3d-kote2.jpg`
- Trojúhelníků: 6 000, textura 1024×1024 JPEG (kvalita 86), velikost souboru 274 kB
- Rozměry (šířka X × výška Y × délka Z): 0,59 × 0,90 × 0,83 m
- Úprava: bez otočení, měřítko 0,472 (výška vsedě 0,9 m)
- Úloha Meshy: `01a26c16-d978-709f-9e00-80997b933623`
- Zadání předlohy (za společným začátkem):

> A cute grey tabby kitten character with a big round head and small body, light grey fur with darker grey tabby stripes on the cheeks and forehead, pink inner ears, dot eyes, rosy cheeks, tiny pink nose, wearing a pink racing jumpsuit with a small yellow star badge and darker pink boots, pink racing goggles pushed up on its forehead, grey striped tail. The kitten is SITTING upright as if in an invisible go-kart seat: legs bent forward at the knees, both arms stretched straight forward as if holding a steering wheel, but there is NO steering wheel, no seat and no vehicle, hands empty.

### Černobílé kotě (jezdec 2) – `kote3.glb`

- Předloha: `nahled-kote3.jpg`, náhled modelu: `nahled-3d-kote3.jpg`
- Trojúhelníků: 6 000, textura 1024×1024 JPEG (kvalita 86), velikost souboru 313 kB
- Rozměry (šířka X × výška Y × délka Z): 0,53 × 0,90 × 0,70 m
- Úprava: bez otočení, měřítko 0,472 (výška vsedě 0,9 m)
- Úloha Meshy: `01a26c16-e048-736c-b158-228e962e07b3`
- Zadání předlohy (za společným začátkem):

> A cute black and white tuxedo kitten character with a big round head and small body, black fur on the top of the head and ears, white muzzle, white blaze between the eyes and white chin, pink inner ears, dot eyes, rosy cheeks, tiny pink nose, white paws, wearing a yellow racing jumpsuit with a small orange bow tie and orange boots, yellow racing goggles pushed up on its forehead, black tail with a white tip. The kitten is SITTING upright as if in an invisible go-kart seat: legs bent forward at the knees, both arms stretched straight forward as if holding a steering wheel, but there is NO steering wheel, no seat and no vehicle, hands empty.

### Králíček (jezdec 4) – `kralik.glb`

- Předloha: `nahled-kralik.jpg`, náhled modelu: `nahled-3d-kralik.jpg`
- Trojúhelníků: 6 000, textura 1024×1024 JPEG (kvalita 86), velikost souboru 259 kB
- Rozměry (šířka X × výška Y × délka Z): 0,46 × 0,90 × 0,59 m
- Úprava: bez otočení, měřítko 0,473 (výška vsedě 0,9 m)
- Úloha Meshy: `01a26c16-e811-72d4-a727-0d23c4afa484`
- Zadání předlohy (za společným začátkem):

> A cute white bunny rabbit character with a big round head and small body, white fur, two long upright ears with pink insides, dot eyes, rosy cheeks, tiny pink nose, wearing a pastel lilac pink racing jumpsuit with a small orange carrot badge and pink boots, light purple lilac racing goggles pushed up on its forehead in front of the ears, small round white fluffy tail. The bunny is SITTING upright as if in an invisible go-kart seat: legs bent forward at the knees, both arms stretched straight forward as if holding a steering wheel, but there is NO steering wheel, no seat and no vehicle, hands empty.

### Liška (jezdec 5) – `liska.glb`

- Předloha: `nahled-liska.jpg`, náhled modelu: `nahled-3d-liska.jpg`
- Trojúhelníků: 6 000, textura 1024×1024 JPEG (kvalita 86), velikost souboru 382 kB
- Rozměry (šířka X × výška Y × délka Z): 0,58 × 0,90 × 0,81 m
- Úprava: bez otočení, měřítko 0,473 (výška vsedě 0,9 m)
- Úloha Meshy: `01a26c16-f0a9-76c3-8e27-d204a3961066`
- Zadání předlohy (za společným začátkem):

> A cute fox character with a big round head and small body, bright orange fur, white cheeks and white muzzle, big pointed ears with dark brown tips and cream insides, dot eyes, rosy cheeks, small black nose, dark brown paws, wearing an orange racing jumpsuit with a small green leaf badge and darker orange boots, orange racing goggles pushed up on its forehead, big bushy orange tail with a white tip. The fox is SITTING upright as if in an invisible go-kart seat: legs bent forward at the knees, both arms stretched straight forward as if holding a steering wheel, but there is NO steering wheel, no seat and no vehicle, hands empty.

### Ježek (jezdec 6) – `jezek.glb`

- Předloha: `nahled-jezek.jpg`, náhled modelu: `nahled-3d-jezek.jpg`
- Trojúhelníků: 5 999, textura 1024×1024 JPEG (kvalita 70), velikost souboru 426 kB
- Rozměry (šířka X × výška Y × délka Z): 0,66 × 0,90 × 0,72 m
- Úprava: bez otočení, měřítko 0,474 (výška vsedě 0,9 m)
- Úloha Meshy: `01a26c16-f79f-7031-b5ac-ec289fddf5a9`
- Zadání předlohy (za společným začátkem):

> A cute hedgehog character with a big round head and small body, beige cream face, a chunky dark brown spiky coat of short rounded blunt spikes covering the top and back of the head and the back, small round ears, dot eyes, rosy cheeks, small brown nose, wearing a purple racing jumpsuit with a small berry badge and darker purple boots, purple racing goggles pushed up on its forehead. The hedgehog is SITTING upright as if in an invisible go-kart seat: legs bent forward at the knees, both arms stretched straight forward as if holding a steering wheel, but there is NO steering wheel, no seat and no vehicle, hands empty.

### Medvídek (jezdec 7) – `medved.glb`

- Předloha: `nahled-medved.jpg`, náhled modelu: `nahled-3d-medved.jpg`
- Trojúhelníků: 6 000, textura 1024×1024 JPEG (kvalita 86), velikost souboru 368 kB
- Rozměry (šířka X × výška Y × délka Z): 0,64 × 0,90 × 0,72 m
- Úprava: bez otočení, měřítko 0,473 (výška vsedě 0,9 m)
- Úloha Meshy: `01a26c16-ff41-7561-8627-0e37936da5fc`
- Zadání předlohy (za společným začátkem):

> A cute brown teddy bear cub character with a big round head and small body, warm brown fur, lighter tan muzzle, round ears with lighter insides, dot eyes, rosy cheeks, dark brown nose, wearing an orange racing jumpsuit with a small honey pot badge and darker orange boots, blue racing goggles pushed up on its forehead, tiny round tail. The bear cub is SITTING upright as if in an invisible go-kart seat: legs bent forward at the knees, both arms stretched straight forward as if holding a steering wheel, but there is NO steering wheel, no seat and no vehicle, hands empty.

## Dekorace krajiny – `d-kosicek.glb`, `d-zmrzlina.glb`, `d-lizatko.glb`, `d-zele.glb`, `d-dort.glb`

Vyrobeno 12. 12. 2026 stejným postupem (předloha Scenario `model_google-gemini-3-1-flash` 1:1 → Meshy image-to-3d →
zjednodušení a sjednocení). Předlohy jsou `nahled-d-<jméno>.jpg`. Barvy jsou záměrně světlé: hra kusy tónuje barvou instance.

| Model | Trojúhelníků | Rozměr | Úloha Meshy |
|---|---|---|---|
| d-kosicek | 260 | výška 1,35 | `01a26c88-d375-7359-95f6-9cb63c5a6c8f` |
| d-zmrzlina | 240 | výška 2,5 | `01a26c88-d185-717b-9942-ef06953b5dcf` |
| d-lizatko | 200 | výška 1,72 | `01a26c89-50dc-736e-9f85-74c4c0791155` |
| d-zele | 120 | šířka 2 | `01a26c89-7a8c-705e-84fc-09b1977305d1` |
| d-dort | 900 | šířka 2 | `01a26c89-f80a-74b2-b927-a955d0aeabf8` |

Textura 512×512 JPEG. Společný začátek zadání: jedna sběratelská vinylová hračka, hladké matné plochy, zaoblené tvary,
pastelové barvy, bez obličeje, světle šedé pozadí. Meshy: `target_polycount` 800–3000, `should_remesh`, bez PBR.


## Modely z Blenderu od verze 0.10.0

Dekorace `k-*.glb`, auta `auto-kosicek*.glb`, `auto-kobliha*.glb` a `kolo.glb` vznikají skriptem `tools/blender/krajina.py`
(barvy ve vrcholech, bez textur). Nahradily modely `d-*.glb`, `kosicek.glb` a `kobliha.glb` z Meshy, které byly odstraněny;
jejich popis výše zůstává jen jako záznam.

## Převzaté modely od verze 0.12.0

Modely `s-*.glb` (dort, lívance, muffin, nanuk, pohár, třešně, jahoda, kobliha) pocházejí ze sady **Kenney Food Kit** (autor Kenney, licence CC0 1.0), stažené z
`https://opengameart.org/content/food-kit`. Skript `tools/blender/kenney.py <složka se sadou>` je převádí: barvy z palety
sady zapíše do vrcholů, model postaví na zem a uloží bez textur. Skript umí převést 15 druhů; hra jich kvůli počtu
vykreslení používá osm.

`stupne.glb` (stupně vítězů) a `podstavec*.glb` (dortový podstavec při výběru auta) vznikají skriptem `tools/blender/stupne.py`.

`p-*.glb` (předměty: krabice, rybička, bonbón, šlehačka, klubíčko, lízátkový štít) vznikají skriptem `tools/blender/predmety.py`.

## Pendreková geoda (22. 12. 2026)

`geoda.glb` – vlastní zadání pro Meshy T3 Preview (01a29ee9-9759-767e-8f9e-6f24b6da2920), textura Meshy 7 PBR (01a29eea-1b66-77d1-97ec-9a73a3dc7a84). 18 318 trojúhelníků, 16bitové indexy, barva 1024 px, normály a drsnost s kovovostí 512 px, JPEG. Vějíř krystalů doplňuje hra.

## Karamelový hřeben (22. 12. 2026)

`masiv.glb` – vlastní předloha vytvořená v Meshy (01a29ef2-b71c-73fb-94cb-f0deb232502d), převod Meshy T3 Preview s materiálem Meshy 7 PBR (01a29ef4-b48f-7427-9f0d-b3b3ca474c38). 14 764 trojúhelníků, 16bitové indexy, barva 1024 px, normály a drsnost s kovovostí 512 px, JPEG.

## Karamelová břidlice (22. 12. 2026)

`bridlice.glb` – vlastní předloha vytvořená v Meshy (01a29f02-3320-7082-aae1-ff191f9eb42c), Meshy T3 Preview a Meshy 7 PBR (01a29f03-0a68-701c-a18a-9f12e0a67143). 10 042 trojúhelníků, 16bitové indexy, barva 1024 px, normály a drsnost s kovovostí 512 px, JPEG.

## Pendreková propast (23. 12. 2026)

`propast-rimsa.glb`, `propast-stena.glb`, `propast-jehla.glb` (skalní římsa, stěna a jehla; 3 000, 3 000 a 2 500 trojúhelníků), `propast-medvidek.glb` (lucerna z gumového medvídka, 2 200) – vlastní předlohy a převod v Meshy (text-to-image, image-to-3D), barevná textura 512 px (medvídek 256 px).
Textury `assets/tex/propast-skala.webp`, `propast-fondan.webp`, `propast-pendrek.webp`, `propast-cukr.webp`, `propast-prkna.webp` a náhled `assets/ui/propast.webp` – vlastní zadání v Meshy, bezešvé prolnutí; fondán a pendrek převedené na neutrální jas (barvu dávají vrcholy).

## Jezdci a dortíkové korby (23. 12. 2026)

`jezdec-0` až `jezdec-10.glb` (pořadí jako `DRIVERS`), `muffin-0` až `muffin-10.glb` (příchuť Košíčku podle jezdce) – vlastní předlohy a převod v Meshy, po 3 200 trojúhelnících, textura 512 px, přepočtené do herních jednotek (předek +z, sedák v počátku). Portréty `assets/ui/j0`–`j10.png` vznikly ze stejných předloh.

## Auta (23. 12. 2026)

`vuz-kobliha`, `vuz-rolada`, `vuz-dortik`, `vuz-makronka`, `vuz-kornout`, `vuz-karamel`, `vuz-pistacie`, `vuz-boruvka`, `vuz-mata`, `vuz-visne.glb` (pořadí jako auta 1–10 v garáži) – vlastní předlohy a převod v Meshy (text-to-image, image-to-3D), po 3 600 trojúhelnících, barevná textura 640 px, přepočtené do herních jednotek (předek +z, spodek y = 0,2 m). Kola, volant, světla a plameny doplňuje hra podle `js/render/kart-fit.js`. Růžovou polevu aut 1–5 hra přebarvuje na barvu jezdce, proto jiná část předlohy růžová být nesmí. Dřívější modely `auto-*`, `karamel-gt`, `pistacie` a `boruvka` zůstávají jako záloha a hra je nenačítá.

Limonádová velryba: `velryba-koral.glb` (trs korálů) z Meshy text-to-3D, zjednodušeno na 1 700 trojúhelníků, textura WebP 768 px. `velryba-dum.glb` (2 880 trojúhelníků) a `velryba-majak.glb` (4 320) také z Meshy text-to-3D, textura WebP 1024 px. Textury `assets/tex/velryba-*.webp` (kůže, dno, panorama nad a pod vodou) z Meshy text-to-image, upravené na bezešvé dlaždice a zrcadlená panoramata; `velryba-odraz` je odvozený z panoramatu.
