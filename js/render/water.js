import * as THREE from 'three';

// Všechny vzdálenosti jsou v metrech, čas v sekundách.
const vertexShader = /* glsl */ `
#include <fog_pars_vertex>

varying vec3 vWorld;
varying vec2 vDepthUV;

uniform float uSize;

void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorld = worldPosition.xyz;
    vDepthUV = worldPosition.xz / uSize + 0.5;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    #include <fog_vertex>
}
`;

const fragmentShader = /* glsl */ `
#include <common>
#include <fog_pars_fragment>

varying vec3 vWorld;
varying vec2 vDepthUV;

uniform sampler2D uDepthMap;
uniform float uDepthMax;
uniform float uTime;

uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uFoam;
uniform vec3 uSkyZenith;
uniform vec3 uSkyHorizon;
uniform vec3 uSunColor;
uniform vec3 uSunDir;
uniform vec3 uGlow;

// Různé orientace omezují viditelnost os šumové mřížky.
const mat2 ROT_A = mat2(0.8000, 0.6000, -0.6000, 0.8000);
const mat2 ROT_B = mat2(0.3846, -0.9231, 0.9231, 0.3846);
const mat2 ROT_C = mat2(-0.6727, 0.7399, -0.7399, -0.6727);

float sat(float x) {
    return clamp(x, 0.0, 1.0);
}

float pow5(float x) {
    float x2 = x * x;
    return x2 * x2 * x;
}

// Čtyři rohy jedné buňky současně, bez trigonometrie.
vec4 hashCorners(vec2 cell) {
    vec4 x = cell.x + vec4(0.0, 1.0, 0.0, 1.0);
    vec4 y = cell.y + vec4(0.0, 0.0, 1.0, 1.0);
    vec4 a = fract(x * 0.1031);
    vec4 b = fract(y * 0.1030);
    vec4 c = fract(x * 0.0973);
    vec4 d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
    a += d;
    b += d;
    c += d;
    return fract((a + b) * c);
}

// X = hodnota 0..1, YZ = analytická derivace podle vstupních souřadnic.
// Kvintická interpolace dává spojitou křivost a klidnější odlesky.
vec3 noiseD(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec4 h = hashCorners(i);

    vec2 w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    vec2 dw = 30.0 * f * f * (f * (f - 2.0) + 1.0);

    float bx = h.y - h.x;
    float by = h.z - h.x;
    float bxy = h.x - h.y - h.z + h.w;
    float value = h.x + bx * w.x + by * w.y + bxy * w.x * w.y;
    vec2 grad = dw * (vec2(bx, by) + bxy * w.yx);
    return vec3(value, grad);
}

// Plynulé potlačení detailů menších než několik pixelů.
float detailFade(float footprint, float frequency) {
    return 1.0 - smoothstep(0.14, 0.55, footprint * frequency);
}

// Měkký pás s vyhlazením jeho hran.
float band(float x, float center, float halfWidth, float aa) {
    return 1.0 - smoothstep(halfWidth, halfWidth + aa, abs(x - center));
}

vec3 skyReflection(vec3 r) {
    float elevation = sat(r.y);
    float skyMix = sqrt(elevation) * (0.82 + 0.18 * elevation);
    return mix(uSkyHorizon, uSkyZenith, skyMix);
}

#if defined(KIND_CLOUD)

vec3 shadeCloud(vec2 p, float depth, float footprint, vec3 V) {
    float t = uTime;
    float midFade = detailFade(footprint, 0.43);
    float fineFade = detailFade(footprint, 1.08);

    // Velké polštáře se pomalu přelévají přes sebe.
    vec3 a = noiseD(ROT_A * p * 0.105 + vec2(0.013, -0.009) * t + vec2(7.3, 24.7));
    vec3 b = noiseD(ROT_B * p * 0.215 + vec2(-0.019, 0.012) * t + vec2(32.1, 5.6));
    vec3 c = noiseD(ROT_C * p * 0.43 + vec2(0.023, 0.015) * t + vec2(12.8, 41.3));

    float h = 0.56 * a.x + 0.30 * b.x + 0.14 * mix(0.5, c.x, midFade);
    vec2 slope = (a.yz * ROT_A) * 0.46
               + (b.yz * ROT_B) * 0.36
               + (c.yz * ROT_C) * (0.23 * midFade);

    #ifdef WATER_HIGH
        vec3 d = noiseD(ROT_A * p * 1.08 + vec2(-0.038, 0.022) * t + vec2(53.7, 18.2));
        h += (d.x - 0.5) * 0.075 * fineFade;
        slope += (d.yz * ROT_A) * (0.13 * fineFade);
    #endif

    float shore = smoothstep(0.0, 0.65, depth);
    slope *= mix(0.42, 1.0, shore);
    vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));

    float diffuse = sat(dot(N, uSunDir) * 0.58 + 0.48);
    float crown = smoothstep(0.28, 0.78, h);
    float cavity = 1.0 - smoothstep(0.22, 0.53, h);
    float rim = pow5(1.0 - sat(dot(N, V)));

    // Studené prohlubně a teplé, lehce růžové vršky.
    vec3 blue = vec3(0.60, 0.75, 1.00);
    vec3 pink = vec3(1.00, 0.72, 0.86);
    vec3 tint = mix(blue, pink, smoothstep(0.18, 0.82, b.x));
    vec3 base = mix(vec3(0.91, 0.94, 1.0), tint, 0.32);
    base = mix(base, uShallow, 0.12);
    base = mix(base, vec3(1.0, 0.985, 0.97), 0.52 * crown);

    vec3 col = base * (0.68 + 0.23 * diffuse + 0.13 * crown);
    col *= 1.0 - 0.21 * cavity;
    col += vec3(0.045, 0.062, 0.105) * cavity;
    col += uSunColor * (0.085 * diffuse * crown);
    col += vec3(0.11, 0.10, 0.13) * rim;

    float edge = (1.0 - smoothstep(0.0, 0.32, depth)) * (0.58 + 0.42 * c.x);
    col = mix(col, uFoam, edge * 0.36);
    return col;
}

#elif defined(KIND_LAVA)

vec3 shadeLava(vec2 p, float depth, float footprint, vec3 V) {
    float t = uTime;
    float midFade = detailFade(footprint, 0.62);
    float fineFade = detailFade(footprint, 1.65);
    float shore = smoothstep(0.02, 0.85, depth);

    // Pomalá deformace souřadnic vytváří viskózní proudy.
    vec3 a = noiseD(ROT_A * p * 0.135 + vec2(0.016, -0.010) * t + vec2(14.7, 8.3));
    vec3 b = noiseD(ROT_B * p * 0.235 + vec2(-0.012, 0.019) * t + vec2(3.8, 37.2));
    vec2 warp = vec2(a.x, b.x) - 0.5;
    vec2 q = p + warp * 1.65;

    vec3 c = noiseD(ROT_C * q * 0.62 + vec2(0.027, -0.014) * t + vec2(28.4, 11.2));
    float flow = 0.52 * a.x + 0.31 * b.x + 0.17 * mix(0.5, c.x, midFade);

    vec2 slope = (a.yz * ROT_A) * 0.125
               + (b.yz * ROT_B) * 0.095
               + (c.yz * ROT_C) * (0.075 * midFade);

    float fine = 0.5;
    #ifdef WATER_HIGH
        vec3 d = noiseD(ROT_A * q * 1.65 + vec2(-0.035, 0.018) * t + vec2(44.3, 6.1));
        fine = mix(0.5, d.x, fineFade);
        slope += (d.yz * ROT_A) * (0.037 * fineFade);
        flow += (fine - 0.5) * 0.056;
    #endif

    slope *= mix(0.12, 1.0, shore);
    vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
    float NoV = sat(dot(N, V));
    vec3 R = reflect(-V, N);
    vec3 H = normalize(V + uSunDir + vec3(0.0, 0.0001, 0.0));

    float body = smoothstep(0.24, 0.76, flow);
    float depthBlend = 1.0 - exp(-depth * 0.92);
    vec3 col = mix(uShallow, uDeep, depthBlend * 0.86);
    col *= 0.64 + 0.43 * body + 0.14 * fine;
    col *= 0.82 + 0.22 * sat(dot(N, uSunDir));

    // Rozžhavené žíly: úzké jádro a široká záře.
    float veinField = flow + 0.028 * sin(t * 0.42 + a.x * 7.0);
    float aa = max(0.006, fwidth(veinField));
    float veinDist = abs(veinField - 0.49);
    float vein = 1.0 - smoothstep(0.009, 0.021 + aa, veinDist);
    float halo = 1.0 - smoothstep(0.018, 0.092 + aa, veinDist);
    float veinFade = detailFade(footprint, 0.26);
    float heat = (0.36 * halo + 1.32 * vein) * veinFade;
    heat *= 0.70 + 0.30 * smoothstep(0.24, 0.72, b.x);

    float edgeWidth = 0.13 + 0.14 * c.x + 0.035 * sin(t * 0.91 + a.x * 8.0);
    float edge = 1.0 - smoothstep(0.015, edgeWidth + 0.08, depth);
    heat += edge * (0.95 + 0.30 * a.x);

    // Řídké bubliny s rostoucím prstencem a zhasnutím.
    vec2 bubbleP = ROT_B * q * 0.72;
    vec2 cell = floor(bubbleP);
    vec4 seed = hashCorners(cell + vec2(73.0, 19.0));
    vec2 center = 0.27 + 0.46 * seed.xy;
    vec2 localP = fract(bubbleP) - center;
    float radius = length(localP);
    float phase = fract(t * (0.13 + 0.12 * seed.z) + seed.w);
    float life = smoothstep(0.0, 0.16, phase) * (1.0 - smoothstep(0.66, 1.0, phase));
    float bubbleAA = max(0.008, footprint * 0.58);
    float ring = band(radius, 0.035 + 0.18 * phase, 0.012, bubbleAA);
    float bubble = ring * life * smoothstep(0.56, 0.83, seed.x);
    bubble *= detailFade(footprint, 1.25) * shore;
    heat += bubble * 1.15;

    float fresnel = 0.035 + 0.28 * pow5(1.0 - NoV);
    col = mix(col, skyReflection(R), fresnel * 0.53);
    float spec = pow(sat(dot(N, H)), 105.0);
    col += uSunColor * (0.46 * spec * sat(uSunDir.y * 4.0));
    // Žhavé okraje a chladnoucí ostrůvky na hladině.
    col *= .54 + .46 * smoothstep(.14,.66,b.x);
    col += uGlow * (1.38 * heat + .22 * halo);
    col += vec3(1.,.61,.14)*smoothstep(.93,1.52,heat);
    return col;
}

#else

vec3 shadeSyrup(vec2 p, float depth, float footprint, vec3 V) {
    float t = uTime;
    float dist = length(cameraPosition - vWorld);
    float midFade = detailFade(footprint, 0.88);
    float fineFade = detailFade(footprint, 2.35)
                   * (1.0 - smoothstep(38.0, 125.0, dist));
    float microFade = detailFade(footprint, 5.20)
                    * (1.0 - smoothstep(20.0, 67.0, dist));

    // Tři hlavní proudy mají odlišná měřítka, směr i rychlost.
    vec3 a = noiseD(ROT_A * p * 0.145 + vec2(0.038, -0.021) * t + vec2(17.1, 4.3));
    vec3 b = noiseD(ROT_B * p * 0.365 + vec2(-0.052, 0.036) * t + vec2(5.6, 31.8));
    vec3 c = noiseD(ROT_C * p * 0.88 + vec2(0.083, 0.047) * t + vec2(42.7, 13.4));

    // Derivace se převádějí zpět do světových os XZ.
    vec2 broadSlope = (a.yz * ROT_A) * 0.105
                    + (b.yz * ROT_B) * 0.083;
    vec2 slope = broadSlope + (c.yz * ROT_C) * (0.059 * midFade);

    float fine = 0.5;
    float micro = 0.5;
    #ifdef WATER_HIGH
        vec3 d = noiseD(ROT_A * p * 2.35 + vec2(-0.132, 0.095) * t + vec2(8.2, 56.3));
        vec3 e = noiseD(ROT_B * p * 5.20 + vec2(0.185, -0.117) * t + vec2(62.4, 21.6));
        fine = mix(0.5, d.x, fineFade);
        micro = mix(0.5, e.x, microFade);
        slope += (d.yz * ROT_A) * (0.034 * fineFade);
        slope += (e.yz * ROT_B) * (0.016 * microFade);
    #else
        fine = mix(0.5, c.x, midFade);
        micro = fine;
    #endif

    // Podélné vlny rozbíjejí typický vzhled samotného value noise.
    vec2 dir1 = vec2(0.894427, 0.447214);
    vec2 dir2 = vec2(-0.351123, 0.936329);
    float phase1 = dot(p, dir1) * 1.17 + t * 0.69 + a.x * 1.35;
    float phase2 = dot(p, dir2) * 2.31 - t * 0.93 + b.x * 1.12;
    float wave1 = cos(phase1);
    float wave2 = cos(phase2);
    slope += dir1 * (0.046 * wave1 * detailFade(footprint, 0.19));
    slope += dir2 * (0.031 * wave2 * detailFade(footprint, 0.37));

    // U břehu je povrch téměř klidný. Geometrie se vůbec neposouvá.
    float shore = smoothstep(0.015, 0.72, depth);
    float farCalm = mix(1.0, 0.52, smoothstep(65.0, 230.0, dist));
    slope *= mix(0.13, 1.0, shore) * farCalm;
    vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));

    float NoV = sat(dot(N, V));
    float NoL = sat(dot(N, uSunDir));
    vec3 R = reflect(-V, N);
    vec3 H = normalize(V + uSunDir + vec3(0.0, 0.0001, 0.0));
    float NoH = sat(dot(N, H));

    // Optická délka roste při pohledu pod nízkým úhlem.
    float opticalDepth = depth / mix(0.48, 1.0, NoV);
    float absorption = 1.0 - exp(-opticalDepth * 0.88);
    float shallowLight = exp(-depth * 1.75);
    vec3 body = mix(uShallow, uDeep, absorption);

    // Barevné proudy pod lesklou slupkou.
    float marbling = (a.x - 0.5) * 0.15 + (b.x - 0.5) * 0.09;
    float crest = 0.5 + 0.5 * wave1 * wave2;
    body *= 0.91 + 0.14 * NoL + marbling * shore;
    body += uShallow * (0.048 * crest * shore * (1.0 - 0.65 * absorption));

    // Stylizované světelné proužky v mělčině.
    float causticField = abs(0.62 * b.x + 0.38 * c.x - 0.51);
    float caustic = 1.0 - smoothstep(0.012, 0.066, causticField);
    body += uShallow * (0.105 * caustic * shallowLight * midFade * NoL);

    // Schlickova aproximace; sirup má výraznější lesklou slupku.
    float F0 = 0.052;
    float fresnel = F0 + (1.0 - F0) * pow5(1.0 - NoV);
    vec3 sky = skyReflection(R);
    vec3 col = mix(body, sky, fresnel * 0.91);

    // Dvě šířky slunečního odlesku. V dálce se jádro rozšiřuje.
    float sunVisible = smoothstep(-0.035, 0.15, uSunDir.y);
    float roughFade = smoothstep(0.025, 0.24, footprint);
    float corePower = mix(360.0, 92.0, roughFade);
    float core = pow(NoH, corePower) * mix(1.0, 0.42, roughFade);
    float soft = pow(NoH, 38.0);
    float sunSpec = (1.72 * core + 0.24 * soft) * sunVisible;
    sunSpec *= 0.42 + 0.58 * NoL;
    col += uSunColor * sunSpec;

    // Jemné cukrové třpytky, jen uvnitř širší oblasti odlesku.
    float glitterField = 0.58 * micro + 0.42 * fine;
    float glitterAA = max(0.012, fwidth(glitterField));
    float glitter = smoothstep(0.715 - glitterAA, 0.79 + glitterAA, glitterField);
    float flicker = 0.68 + 0.32 * sin(t * 2.8 + b.x * 31.0 + c.x * 17.0);
    float glitterMask = pow(NoH, 24.0) * sunVisible * shore;
    #ifdef WATER_HIGH
        glitter *= microFade;
    #else
        glitter *= 0.44 * fineFade;
    #endif
    col += uSunColor * (1.45 * glitter * flicker * glitterMask);

    // Pěna sleduje izočáry hloubky, ne okraj čtverce mapy.
    float foamNoise = 0.46 * b.x + 0.34 * mix(0.5, c.x, midFade) + 0.20 * fine;
    float pulse = sin(t * 1.27 + a.x * 6.4 + b.x * 2.1);
    float foamCenter = 0.105 + (foamNoise - 0.5) * 0.19 + 0.033 * pulse;
    float foamWidth = 0.024 + 0.033 * foamNoise;
    float depthAA = clamp(fwidth(depth) * 0.78, 0.009, 0.18);
    float foamLine = band(depth, foamCenter, foamWidth, depthAA);
    float wetEdge = 1.0 - smoothstep(0.005, 0.055 + depthAA, depth);

    // Druhý, přerušovaný lem se pomalu zvedá a rozpadá.
    float outerCenter = foamCenter + 0.125 + 0.052 * sin(t * 0.82 + b.x * 7.3);
    float outer = band(depth, outerCenter, 0.014, depthAA + 0.012);
    outer *= smoothstep(0.42, 0.68, foamNoise) * midFade;
    float lace = smoothstep(0.24, 0.68, foamNoise);
    float foamAmount = foamLine * (0.50 + 0.39 * lace)
                     + 0.56 * wetEdge + 0.45 * outer;
    foamAmount *= 1.0 - smoothstep(0.30, 0.62, depth);

    vec3 foamColor = uFoam * (0.83 + 0.16 * NoL + 0.12 * fine);
    foamColor += uSunColor * (0.065 * soft);
    col = mix(col, foamColor, sat(foamAmount));
    return col;
}

#endif

void main() {
    vec2 p = vWorld.xz;
    float depth = texture2D(uDepthMap, vDepthUV).r * uDepthMax;
    vec3 V = normalize(cameraPosition - vWorld);

    // Velikost stopy pixelu v metrech, včetně pohledu téměř po hladině.
    vec2 px = dFdx(p);
    vec2 py = dFdy(p);
    float footprint = sqrt(max(dot(px, px), dot(py, py)));

    vec3 col;
    #if defined(KIND_CLOUD)
        col = shadeCloud(p, depth, footprint, V);
    #elif defined(KIND_LAVA)
        col = shadeLava(p, depth, footprint, V);
    #else
        col = shadeSyrup(p, depth, footprint, V);
    #endif

    // Až po derivacích, aby zůstaly definované i na hraně souše.
    if (depth <= 0.00001) discard;

    gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);

    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
`;

/**
 * Jedna neprůhledná hladina bez pomocných render targetů.
 * Barvy se očekávají v lineárním prostoru Three.js.
 * Čas předaný update() je absolutní čas v sekundách.
 */
export function makeWater(opts) {
    if (!opts || typeof opts !== 'object') {
        throw new TypeError('makeWater: chybí objekt parametrů opts.');
    }

    const {
        size,
        level = 0,
        depthMap,
        depthMax,
        deep,
        shallow,
        foam,
        skyZenith,
        skyHorizon,
        sunColor,
        sunDir,
        kind = 'syrup',
        quality = 'high',
        glow = new THREE.Color(1.0, 0.18, 0.025)
    } = opts;

    if (!Number.isFinite(size) || size <= 0) {
        throw new RangeError('makeWater: size musí být kladné číslo.');
    }
    if (!Number.isFinite(level)) {
        throw new RangeError('makeWater: level musí být konečné číslo.');
    }
    if (!Number.isFinite(depthMax) || depthMax <= 0) {
        throw new RangeError('makeWater: depthMax musí být kladné číslo.');
    }
    if (!depthMap?.isDataTexture) {
        throw new TypeError('makeWater: depthMap musí být THREE.DataTexture.');
    }
    if (!['syrup', 'lava', 'cloud'].includes(kind)) {
        throw new RangeError('makeWater: neznámý druh hladiny: ' + kind);
    }
    if (!['medium', 'high'].includes(quality)) {
        throw new RangeError('makeWater: quality musí být medium nebo high.');
    }

    const colors = { deep, shallow, foam, skyZenith, skyHorizon, sunColor, glow };
    for (const [name, value] of Object.entries(colors)) {
        if (!value?.isColor) {
            throw new TypeError('makeWater: ' + name + ' musí být THREE.Color.');
        }
    }
    if (!sunDir?.isVector3 || !Number.isFinite(sunDir.lengthSq()) || sunDir.lengthSq() < 1e-12) {
        throw new TypeError('makeWater: sunDir musí být nenulový THREE.Vector3.');
    }

    // Hloubka je datový kanál, nikoli barevný obrázek.
    // Textura zůstává ve vlastnictví volajícího.
    const textureNeedsUpdate =
        depthMap.colorSpace !== THREE.NoColorSpace ||
        depthMap.minFilter !== THREE.LinearFilter ||
        depthMap.magFilter !== THREE.LinearFilter ||
        depthMap.wrapS !== THREE.ClampToEdgeWrapping ||
        depthMap.wrapT !== THREE.ClampToEdgeWrapping ||
        depthMap.generateMipmaps;

    if (textureNeedsUpdate) {
        depthMap.colorSpace = THREE.NoColorSpace;
        depthMap.minFilter = THREE.LinearFilter;
        depthMap.magFilter = THREE.LinearFilter;
        depthMap.wrapS = THREE.ClampToEdgeWrapping;
        depthMap.wrapT = THREE.ClampToEdgeWrapping;
        depthMap.generateMipmaps = false;
        depthMap.needsUpdate = true;
    }

    const defines = {};
    if (quality === 'high') defines.WATER_HIGH = 1;
    if (kind === 'lava') defines.KIND_LAVA = 1;
    if (kind === 'cloud') defines.KIND_CLOUD = 1;

    // Fog se klonuje, uživatelská textura se naopak nesmí klonovat.
    const uniforms = THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
            uSize: { value: size },
            uDepthMax: { value: depthMax },
            uTime: { value: 0 },
            uDeep: { value: deep },
            uShallow: { value: shallow },
            uFoam: { value: foam },
            uSkyZenith: { value: skyZenith },
            uSkyHorizon: { value: skyHorizon },
            uSunColor: { value: sunColor },
            uSunDir: { value: sunDir.clone().normalize() },
            uGlow: { value: glow }
        }
    ]);
    uniforms.uDepthMap = { value: depthMap };

    // Dva trojúhelníky stačí: veškerá kresba vzniká ve fragment shaderu.
    const geometry = new THREE.PlaneGeometry(size, size, 1, 1);
    geometry.rotateX(-Math.PI * 0.5);

    const material = new THREE.ShaderMaterial({
        name: 'SweetWater_' + kind + '_' + quality,
        defines,
        uniforms,
        vertexShader,
        fragmentShader,
        fog: true,
        lights: false,
        transparent: false,
        opacity: 1,
        depthTest: true,
        depthWrite: true,
        side: THREE.FrontSide,
        blending: THREE.NoBlending,
        toneMapped: true
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'SweetWater_' + kind;
    mesh.position.set(0, level, 0);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = true;

    function update(t) {
        if (Number.isFinite(t)) uniforms.uTime.value = t;
    }

    return { mesh, update };
}
