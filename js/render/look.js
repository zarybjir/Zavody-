import * as THREE from 'three';

// Sladké závody — globální výtvarný styl pro Three.js r170.
// Instalovat před první kompilací materiálů.

let installed = false;

// Konstanty se při instalaci zapíšou přímo do GLSL.
const SUN_DIRECTION = 'normalize( vec3( 0.50, 1.00, 0.30 ) )';
const SUN_COLOR = 'vec3( 1.00, 0.94, 0.82 )';

function replaceChunk(name, search, replacement) {
  const source = THREE.ShaderChunk[name];

  if (typeof source !== 'string' || !source.includes(search)) {
    console.warn(`[look] ${name}: očekávaný úsek nenalezen, úpravu přeskakuji.`, search);
    return false;
  }

  THREE.ShaderChunk[name] = THREE.ShaderChunk[name].replace(search, replacement);
  return true;
}

function appendChunk(name, anchor, code) {
  const source = THREE.ShaderChunk[name];

  if (typeof source !== 'string' || !source.includes(anchor)) {
    console.warn(`[look] ${name}: kontrolní řetězec nenalezen, úpravu přeskakuji.`, anchor);
    return false;
  }

  THREE.ShaderChunk[name] += '\n' + code + '\n';
  return true;
}

// Difuzní světlo a přímý cukrový odlesk.
function installDirectLighting(phong, high) {
  const name = phong
    ? 'lights_phong_pars_fragment'
    : 'lights_lambert_pars_fragment';

  const original = 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );';

  const gloss = phong ? `
    // Širší měkká složka pod původním Blinn-Phong odleskem.
    float candyRefl = max( 0.0,
      2.0 * max( candyNL, 0.0 ) * dot( geometryNormal, geometryViewDir )
      - dot( directLight.direction, geometryViewDir ) );
    float candyGloss = candyRefl * candyRefl;
    candyGloss *= candyGloss;
    candyGloss *= candyGloss;
    ${high ? 'candyGloss = mix( candyGloss, candyGloss * candyGloss, 0.38 );' : ''}

    vec3 candySpec = material.specularColor * 0.85
      + material.diffuseColor * 0.035;
    reflectedLight.directSpecular += directLight.color
      * candySpec * candyGloss * material.specularStrength
      * smoothstep( 0.0, 0.32, candyNL ) * 0.48;
  ` : `
    // Lambert nesčítá directSpecular do výsledku, proto použijeme directDiffuse.
    float candyRefl = max( 0.0,
      2.0 * max( candyNL, 0.0 ) * dot( geometryNormal, geometryViewDir )
      - dot( directLight.direction, geometryViewDir ) );
    float candySheen = candyRefl * candyRefl;
    candySheen *= candySheen;
    reflectedLight.directDiffuse += directLight.color
      * mix( vec3( 1.0 ), material.diffuseColor, 0.30 )
      * candySheen * smoothstep( 0.0, 0.40, candyNL ) * 0.026;
  `;

  const replacement = `
  {
    // Wrap s měkkým přechodem přes terminátor.
    float candyNL = dot( geometryNormal, directLight.direction );
    float candyWrap = clamp( ( candyNL + 0.18 ) / 1.18, 0.0, 1.0 );
    candyWrap *= 0.70 + 0.30 * candyWrap;

    // Chladnější polostín, teplá osvětlená strana.
    vec3 candyLightTint = mix(
      vec3( 0.84, 0.93, 1.10 ),
      vec3( 1.055, 1.015, 0.945 ),
      smoothstep( -0.20, 0.72, candyNL )
    );

    // directLight.color již obsahuje útlum a případné stíny.
    reflectedLight.directDiffuse += directLight.color
      * candyLightTint * candyWrap
      * BRDF_Lambert( material.diffuseColor );

    ${gloss}
  }
  `;

  if (!replaceChunk(name, original, replacement)) return;

  // Značka platí pouze v shaderech s upraveným světelným modelem.
  appendChunk(name, originalFunctionName(phong), `
#define CANDY_STYLIZED_LIGHTING 1
  `);

  if (phong) {
    // Původní úzké jádro odlesku zachová parametr shininess i specularMap.
    replaceChunk(
      name,
      'irradiance * BRDF_BlinnPhong(',
      'irradiance * 1.14 * BRDF_BlinnPhong('
    );
  }
}

function originalFunctionName(phong) {
  return phong ? 'RE_Direct_BlinnPhong' : 'RE_Direct_Lambert';
}

// Nepřímé světlo, obloha, odraz od země a Fresnel.
function installIndirectLighting(high) {
  const begin = THREE.ShaderChunk.lights_fragment_begin;

  if (typeof begin !== 'string' || !begin.includes('geometryNormal') ||
      !begin.includes('geometryViewDir') || !begin.includes('geometryPosition')) {
    console.warn('[look] lights_fragment_begin: chybí geometrické proměnné, nepřímé efekty přeskakuji.');
    return;
  }

  appendChunk('lights_fragment_end', 'RE_IndirectDiffuse', `
// Pozice a směr pohledu jsou dostupné také pozdějšímu fog_fragment.
#define CANDY_HAS_LIGHT_GEOMETRY 1

#if defined( CANDY_STYLIZED_LIGHTING ) || defined( STANDARD )
{
  vec3 candyWorldN = inverseTransformDirection( geometryNormal, viewMatrix );
  float candyUp = clamp( candyWorldN.y, -1.0, 1.0 );
  float candyDown = max( -candyUp, 0.0 );

  // Náhradní paleta funguje i bez HemisphereLight.
  vec3 candySky = vec3( 0.56, 0.77, 1.00 );
  vec3 candyGround = vec3( 1.00, 0.65, 0.43 );

  float candyFill = 1.0;
  #if NUM_HEMI_LIGHTS > 0
    // Použijeme odstín světla, nikoli znovu jeho plnou intenzitu.
    vec3 candySkyRaw = hemisphereLights[ 0 ].skyColor;
    vec3 candyGroundRaw = hemisphereLights[ 0 ].groundColor;
    float candySkyPeak = max( candySkyRaw.r, max( candySkyRaw.g, candySkyRaw.b ) );
    float candyGroundPeak = max( candyGroundRaw.r, max( candyGroundRaw.g, candyGroundRaw.b ) );
    candyFill = clamp( candySkyPeak, 0.0, 1.0 );
    candySky = mix( candySky, candySkyRaw / max( candySkyPeak, 0.001 ),
      0.68 * smoothstep( 0.0, 0.12, candySkyPeak ) );
    candyGround = mix( candyGround, candyGroundRaw / max( candyGroundPeak, 0.001 ),
      0.52 * smoothstep( 0.0, 0.12, candyGroundPeak ) );
  #endif

  // Směr prvního slunce je ve stejném prostoru jako geometryNormal.
  vec3 candySunView;
  vec3 candyKey = ${SUN_COLOR};
  float candyKeyStrength = 0.0;
  #if NUM_DIR_LIGHTS > 0
    candySunView = directionalLights[ 0 ].direction;
    vec3 candyKeyRaw = directionalLights[ 0 ].color;
    float candyKeyPeak = max( candyKeyRaw.r, max( candyKeyRaw.g, candyKeyRaw.b ) );
    candyKey = candyKeyRaw / max( 0.001, candyKeyPeak );
    candyKeyStrength = smoothstep( 0.0, 2.8, candyKeyPeak );
  #else
    candySunView = mat3( viewMatrix ) * ${SUN_DIRECTION};
  #endif

  float candySunSide = smoothstep( -0.42, 0.78,
    dot( geometryNormal, candySunView ) );

  // Barevná výplň stínů bez zesvětlení černých materiálů.
  vec3 candyCool = mix( vec3( 0.83, 0.93, 1.08 ),
    candySky * 0.46 + vec3( 0.58 ), 0.48 );
  reflectedLight.indirectDiffuse *= mix( candyCool, vec3( 1.0 ),
    0.30 + 0.58 * candySunSide );

  // Orientační okluze: spodní plochy a boky mají méně světla oblohy.
  float candyOcclusion = 0.80 + 0.20 * max( candyUp, 0.0 )
    - 0.20 * candyDown * candyDown;
  reflectedLight.indirectDiffuse *= candyOcclusion;

  // Teplé světlo odražené od země.
  float candyBounce = candyDown * ( 0.55 + 0.45 * candyDown );
  reflectedLight.indirectDiffuse += material.diffuseColor
    * candyGround * candyBounce * 0.10 * candyFill;

  // Fresnel bez pow: široký základ a jasnější úzký okraj.
  float candyEdge = 1.0 - clamp( dot( geometryNormal, geometryViewDir ), 0.0, 1.0 );
  float candyEdge2 = candyEdge * candyEdge;
  float candyRim = ${high
    ? 'candyEdge2 * ( 0.38 + 0.62 * candyEdge2 )'
    : 'candyEdge2 * candyEdge'};

  // Barevný odraz obzoru na straně odvrácené od slunce.
  float candyHorizon = ( 1.0 - abs( candyUp ) ) * ( 1.0 - candySunSide );
  reflectedLight.indirectDiffuse += material.diffuseColor * candySky * candyHorizon * 0.14;

  // Odlesk oblohy se při otáčení kamery posouvá podle odraženého paprsku.
  vec3 candyReflection = reflect( -geometryViewDir, geometryNormal );
  float candyElevation = dot( candyReflection, viewMatrix[ 1 ].xyz );
  float candyWindow = smoothstep( -0.07, 0.25, candyElevation )
    * ( 1.0 - smoothstep( 0.35, 0.92, candyElevation ) );
  float candyBack = max( 0.0, -dot( geometryViewDir, candySunView ) );
  vec3 candyRimColor = candySky * ( 0.14 + 0.20 * candyFill ) * ( 0.65 + 0.55 * candySunSide )
    + candyKey * candyKeyStrength * candyBack * candyBack * ( 0.16 + 0.40 * candySunSide );
  #ifdef STANDARD
    // U kovu je odlesk zbarvený materiálem. Mapa prostředí už obsahuje oblohu.
    float candyGloss = 1.0 - material.roughness;
    #ifdef USE_ENVMAP
      candyGloss *= 0.56;
    #endif
    reflectedLight.indirectSpecular += candyGloss * (
      candyRimColor * candyRim + candySky * candyFill * candyWindow
      * material.specularColor * ( 0.26 + 0.88 * candyEdge2 ) );
  #else
    reflectedLight.indirectDiffuse += candyRimColor * candyRim
      * mix( vec3( 1.0 ), material.diffuseColor, 0.28 );
    #ifdef PHONG
      // Odlesk přebírá barvu materiálu; tmavá čokoláda ani silnice tak nešednou a pilíře nezbělají.
      reflectedLight.indirectSpecular += candySky * candyFill * candyWindow
        * min( material.specularColor, vec3( 0.4 ) ) * material.specularStrength
        * mix( material.diffuseColor, vec3( 1.0 ), 0.16 + 0.22 * candyEdge2 ) * ( 0.22 + 0.60 * candyEdge2 );
    #endif
  #endif
}
#endif
  `);
}

// Mlha je v r170 za převodem do výstupního barevného prostoru.
function installFog(low, high) {
  const original = 'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );';

  if (low) {
    // Zachováme původní lineární i exponenciální výpočet hustoty.
    replaceChunk('fog_fragment', original, `
  {
    float candyFog = clamp( fogFactor * ( 0.94 + 0.06 * fogFactor ), 0.0, 1.0 );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, candyFog );
  }
    `);
    return;
  }

  replaceChunk('fog_fragment', original, `
  {
    // Směr osy kamery ve světě: funguje také pro Basic, Points a Sprite.
    vec3 candyForward = -vec3( viewMatrix[ 0 ].z,
      viewMatrix[ 1 ].z, viewMatrix[ 2 ].z );
    float candyWorldY = cameraPosition.y + candyForward.y * vFogDepth;

    #ifdef CANDY_HAS_LIGHT_GEOMETRY
      // Osvětlené materiály mají přesný paprsek i výšku fragmentu.
      candyWorldY = cameraPosition.y
        + ( geometryPosition * mat3( viewMatrix ) ).y;
    #endif

    // Výška ve světových jednotkách; vyšší objekty vystupují z oparu.
    float candyHeight = smoothstep( -3.0, 19.0, candyWorldY );
    float candyDensity = mix( 1.12, 0.87, candyHeight );

    // Úprava zachovává úplné splynutí na fogFar.
    float candyFog = clamp( fogFactor + ( candyDensity - 1.0 )
      * fogFactor * ( 1.0 - fogFactor ) * 2.0, 0.0, 1.0 );

    // Aerosolový rozptyl směrem ke slunci.
    float candySun = 0.0;
    #if defined( CANDY_HAS_LIGHT_GEOMETRY ) && NUM_DIR_LIGHTS > 0
      candySun = clamp( dot( -geometryViewDir, directionalLights[ 0 ].direction ), 0.0, 1.0 );
    #endif
    float candySun2 = candySun * candySun;
    float candySun4 = candySun2 * candySun2;
    float candyGlare = ${high
      ? 'candySun4 * ( 0.35 + 0.65 * candySun4 )'
      : 'candySun4'};

    vec3 candyFogColor = mix( fogColor,
      max( fogColor, ${SUN_COLOR} ), candyGlare * 0.46 * ( 1.0 - candyFog ) );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, candyFogColor, candyFog );
  }
  `);
}

// Filmová křivka pracuje v lineárních barvách před colorspace_fragment.
function installToneMapping(low) {
  // Původní podmínku Three ponecháme; renderer používá NoToneMapping.
  appendChunk('tonemapping_fragment', 'toneMapping(', `
#ifndef TONE_MAPPING
{
  vec3 candyRGB = max( gl_FragColor.rgb, vec3( 0.0 ) );

  // Expozice a mírná kontrastní pata bez drcení tmavých barev.
  candyRGB *= 1.08;
  float candyPeak = max( candyRGB.r, max( candyRGB.g, candyRGB.b ) );
  float candyToe = smoothstep( 0.0, 0.46, candyPeak );
  candyRGB *= 0.84 + 0.22 * candyToe;

  // Dělené tónování: studené stíny, broskvová světla.
  float candyLight = smoothstep( 0.08, 0.95, candyPeak );
  candyRGB *= mix( vec3( 0.960, 0.989, 1.045 ),
    vec3( 1.026, 1.005, 0.974 ), candyLight );

  float candyLuma = dot( candyRGB, vec3( 0.2126, 0.7152, 0.0722 ) );
  candyPeak = max( candyRGB.r, max( candyRGB.g, candyRGB.b ) );
  float candyMin = min( candyRGB.r, min( candyRGB.g, candyRGB.b ) );

  // Vibrance posílí především méně syté barvy.
  float candyChroma = ( candyPeak - candyMin ) / max( candyPeak, 0.001 );
  float candyVibrance = ${low ? '0.105' : '0.155'} * ( 1.0 - candyChroma );
  candyRGB = max( vec3( 0.0 ), mix( vec3( candyLuma ),
    candyRGB, 1.0 + candyVibrance ) );

  // Filmové rameno podle maxima RGB místo po jednotlivých kanálech.
  // Zachová poměry kanálů, takže růžová poleva nevybledne do bíla.
  candyPeak = max( candyRGB.r, max( candyRGB.g, candyRGB.b ) );
  float candyExcess = max( candyPeak - 0.56, 0.0 );
  float candyMapped = min( candyPeak, 0.56 )
    + 0.44 * candyExcess / ( candyExcess + 0.44 );
  candyRGB *= candyMapped / max( candyPeak, 0.00001 );

  gl_FragColor.rgb = candyRGB;
}
#endif
  `);
}

export function installLook(renderer, quality) {
  // Vlastní filmová křivka nesmí být kombinovaná s druhým tone mappingem.
  if (renderer != null) {
    renderer.toneMapping = THREE.NoToneMapping;
  }

  // ShaderChunk je globální pro celou instanci Three.js.
  if (installed) return;
  installed = true;

  if (String(THREE.REVISION) !== '170') {
    console.warn(`[look] Modul je určen pro Three.js r170, nalezena r${THREE.REVISION}. Kontroluji kompatibilitu chunků.`);
  }

  const low = quality === 'low';
  const high = quality === 'high';

  if (!low) {
    installDirectLighting(false, high);
    installDirectLighting(true, high);
    installIndirectLighting(high);
  }

  installFog(low, high);
  installToneMapping(low);
}
