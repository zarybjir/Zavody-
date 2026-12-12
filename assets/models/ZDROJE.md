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
