import * as THREE from 'three';

// js/render/surface.js
// All procedural dimensions are in world metres. Colours are linear RGB.

const kinds = new Set(['cookie', 'waffle', 'ice', 'ground', 'caramel', 'cream']);
const originalHooks = new WeakMap();
const revision = 'sf-9';

const vertexPars = /* glsl */ `
varying highp vec3 vSfPosition;
varying highp vec3 vSfNormal;
`;

const vertexBody = /* glsl */ `
vSfPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
vSfNormal = normalize((vec4(transformedNormal, 0.0) * viewMatrix).xyz);
`;

const fragmentPars = /* glsl */ `
varying highp vec3 vSfPosition;
varying highp vec3 vSfNormal;

struct SfSurface {
    vec3 tint;
    float height;
    float spec;
    float power;
    float coat;
    float sparkle;
    float seed;
};

// Integer avalanche: no trigonometric hashes or large floating-point products.
highp uint sfHash(highp ivec2 p) {
    highp uint h = uint(p.x) * 0x8da6b343u ^ uint(p.y) * 0xd8163841u;
    h ^= h >> 16u;
    h *= 0x7feb352du;
    h ^= h >> 15u;
    h *= 0x846ca68bu;
    return h ^ (h >> 16u);
}

vec3 sfRandom(ivec2 p) {
    highp uint h = sfHash(p);
    return vec3(uvec3(h, h >> 10u, h >> 20u) & uvec3(1023u)) * (1.0 / 1023.0);
}

// Four independent lattice corners evaluated together.
float sfNoise(vec2 p) {
    highp uvec2 i = uvec2(ivec2(floor(p)));
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    highp uvec4 h = (i.x + uvec4(0u, 1u, 0u, 1u)) * 0x8da6b343u
                  ^ (i.y + uvec4(0u, 0u, 1u, 1u)) * 0xd8163841u;
    h ^= h >> 16u;
    h *= 0x7feb352du;
    h ^= h >> 15u;
    h *= 0x846ca68bu;
    h ^= h >> 16u;
    vec4 v = vec4(h >> 8u) * (2.0 / 16777215.0) - 1.0;
    return mix(mix(v.x, v.y, f.x), mix(v.z, v.w, f.x), f.y);
}

const mat2 sfRot = mat2(0.8000, 0.6000, -0.6000, 0.8000);
const mat2 sfRot2 = mat2(0.3846, -0.9231, 0.9231, 0.3846);

// Conservative spectral rolloff, including at grazing angles.
float sfBand(float footprint, float period) {
    return 1.0 - smoothstep(0.105, 0.47, footprint / period);
}

float sfFiltered(vec2 p, float footprint, float period) {
    float b = sfBand(footprint, period);
    if (b <= 0.0) return 0.0;
    return sfNoise(p / period) * b;
}

// A jittered isolated feature. Its maximum radius stays inside its cell.
vec2 sfCell(vec2 p, out vec3 rnd) {
    rnd = sfRandom(ivec2(floor(p)));
    return fract(p) - 0.5 - (rnd.xy - 0.5) * 0.40;
}

float sfDisc(float d, float radius, float aa) {
    return 1.0 - smoothstep(radius - aa, radius + aa, d);
}

// Faceted sugar with a stable per-crystal orientation and highlight seed.
void sfSugar(inout SfSurface s, vec2 p, float fw, float size, float density,
             float amount) {
    float b = sfBand(fw, size * 0.48) * amount;
    if (b <= 0.001) return;
    vec3 r;
    vec2 q = sfCell(sfRot2 * p / size + 17.31, r);
    vec2 axis = normalize(r.xy - 0.5 + vec2(0.001, -0.002));
    q = vec2(dot(q, axis), dot(q, vec2(-axis.y, axis.x)));
    vec2 a = abs(q);
    float d = max(max(a.x, a.y * 1.28), (a.x + a.y) * 0.78);
    float radius = 0.095 + 0.10 * r.x;
    float aa = min(0.085, 0.018 + fw / size * 0.60);
    float mask = sfDisc(d, radius, aa) * step(1.0 - density, r.z) * b;
    float facet = max(0.0, 1.0 - d / radius);
    s.height += size * 0.028 * facet * mask;
    s.tint *= 1.0 + mask * (0.19 + 0.32 * r.y);
    s.spec += 0.16 * mask;
    s.power = mix(s.power, 104.0, mask);
    s.sparkle = mask;
    s.seed = r.x * 0.73 + r.y * 0.27;
}

#if defined(SF_COOKIE)
// Broad baked lip, dark caramelised rim and a soft concave interior.
void sfPores(inout SfSurface s, vec2 p, float fw, float size, float strength) {
    float b = sfBand(fw, size * 0.50) * strength;
    if (b <= 0.001) return;
    vec3 r;
    vec2 q = sfCell(p / size, r);
    q = sfRot2 * q;
    q.y *= 1.0 + 0.46 * r.y;
    float d = length(q);
    float radius = 0.090 + 0.143 * r.z;
    float aa = min(0.070, 0.012 + 0.58 * fw / size);
    float live = smoothstep(0.09, 0.35, r.x) * b;
    float pit = sfDisc(d, radius * 0.72, aa + radius * 0.20);
    float rim = sfDisc(d, radius * 1.12, aa + radius * 0.12) - pit;
    float core = max(0.0, 1.0 - d / radius);
    s.height += size * live * (0.011 * rim - 0.046 * core * pit);
    s.tint *= vec3(1.0) - live * (pit * vec3(0.32, 0.43, 0.51)
                               + rim * vec3(0.075, 0.17, 0.245));
    s.spec *= 1.0 - 0.64 * pit * live;
}
#endif

#if defined(SF_ICE)
// Distance to the bisector of the two closest jittered Voronoi sites.
vec2 sfIceEdges(vec2 p) {
    ivec2 cell = ivec2(floor(p));
    vec2 f = fract(p);
    float a = 20.0, b = 20.0;
    vec2 va = vec2(0.0), vb = vec2(0.0);
    for (int j = -1; j <= 1; ++j) {
        for (int i = -1; i <= 1; ++i) {
            ivec2 g = ivec2(i, j);
            vec2 v = vec2(g) + 0.14 + 0.72 * sfRandom(cell + g).xy - f;
            float d = dot(v, v);
            if (d < a) { b = a; vb = va; a = d; va = v; }
            else if (d < b) { b = d; vb = v; }
        }
    }
    return vec2(0.5 * (b - a) * inversesqrt(max(dot(vb-va, vb-va), 0.001)), a);
}
#endif

SfSurface sfEvaluate(vec3 wp, vec3 wn, float fw) {
    SfSurface s;
    s.tint = vec3(1.0);
    s.height = 0.0;
    s.spec = 0.032;
    s.power = 22.0;
    s.coat = 0.0;
    s.sparkle = 0.0;
    s.seed = 0.5;
    vec2 p = wp.xz;

    // These broad fields remain visible long after the granular detail fades.
    float broad = sfFiltered(sfRot * p + 13.7, fw, 19.0);
    float mid = sfFiltered(sfRot2 * p - 7.2, fw, 5.2);
    float bake = 0.68 * broad + 0.44 * mid;

#if defined(SF_COOKIE)
    s.spec = 0.022;
    s.power = 16.0;
    float crumb = sfFiltered(p + 2.7, fw, 0.69);
    float grain = sfFiltered(sfRot2 * p, fw, 0.165);
    float fine = sfFiltered(sfRot * p + 4.2, fw, 0.061);
    float toast = bake + 0.26 * crumb;
    s.tint *= vec3(1.035, 1.052, 1.068) + toast * vec3(0.092, 0.174, 0.245);
    s.tint *= 1.0 + 0.070 * crumb + 0.105 * grain + 0.084 * fine;
    s.height = 0.029 * bake + 0.012 * crumb + 0.0046 * grain + 0.00165 * fine;

    // Mottled sugar glaze collects in broad shallow patches.
    float syrupField = 0.74 * mid + 0.57 * broad + 0.34 * crumb + 0.095 * grain;
    float glaze = smoothstep(0.37, 0.67, syrupField) * sfBand(fw, 3.2);
    vec2 porous = p + vec2(0.036 * crumb, 0.027 * mid);
    sfPores(s, sfRot * porous + 2.17, fw, 0.285, 1.0 - 0.72 * glaze);
    sfPores(s, sfRot2 * porous - 5.83, fw, 0.126, 0.76 - 0.53 * glaze);
#ifdef SF_HIGH
    sfPores(s, porous + 13.7, fw, 0.065, 0.47 - 0.34 * glaze);
    float dust = sfFiltered(sfRot2 * p + 1.9, fw, 0.027);
    s.height += 0.00059 * dust;
    s.tint *= 1.0 + 0.052 * dust;
#endif
    // Broken, branching fissures rather than directional tyre marks.
    float crackBand = sfBand(fw, 0.135);
    if (crackBand > 0.0) {
        float field = sfNoise(sfRot2 * p / 1.11 + vec2(0.14 * grain, 0.19 * crumb));
        float width = 0.012 + min(0.09, fw * 1.3);
        float fissure = (1.0 - smoothstep(0.0, width + 0.019, abs(field)))
                      * smoothstep(0.01, 0.50, crumb - 0.26 * mid) * crackBand;
        s.height -= 0.0065 * fissure;
        s.tint *= vec3(1.0) - vec3(0.23, 0.34, 0.42) * fissure;
    }
    s.height = mix(s.height, 0.028 * bake + 0.007 * crumb + 0.005, glaze * 0.82);
    s.tint *= mix(vec3(1.0), vec3(1.045, 1.015, 0.955), glaze);
    s.spec = mix(s.spec, 0.135, glaze);
    s.power = mix(s.power, 88.0, glaze);
    s.coat = glaze * 0.56;
    sfSugar(s, p, fw, 0.205, 0.34, 0.94);

#elif defined(SF_GROUND)
    float steep = 1.0 - smoothstep(0.42, 0.86, abs(wn.y));
    // Oblique projections retain grain on vertical walls without triplanar seams.
    vec2 a = vec2(wp.x + 0.47 * wp.z, wp.y);
    vec2 b = vec2(wp.z - 0.53 * wp.x, wp.y);
    float sideWeight = wn.z * wn.z / max(0.001, dot(wn.xz, wn.xz));
    float lumps = sfFiltered(sfRot * p + 3.1, fw, 1.18);
    float grit = sfFiltered(p - 1.6, fw, 0.245);
    float sand = sfFiltered(sfRot2 * p, fw, 0.078);
    float wall = 0.0;
    if (steep > 0.001) {
        wall = mix(sfFiltered(b, fw, 0.34), sfFiltered(a, fw, 0.34), sideWeight);
        grit = mix(grit, wall, steep);
        sand = mix(sand, mix(sfFiltered(sfRot*b, fw, 0.095),
                             sfFiltered(sfRot*a, fw, 0.095), sideWeight), steep);
    }
    s.tint *= vec3(1.015) + bake * vec3(0.16, 0.19, 0.205);
    s.tint *= 1.0 + 0.115 * lumps + 0.135 * grit + 0.10 * sand;
    s.height = 0.060 * bake + 0.026 * lumps + 0.009 * grit + 0.0025 * sand;
    s.spec = 0.019 + 0.012 * (0.5 + 0.5 * grit);
    s.power = 16.0;
    if (steep > 0.001) {
        float z = wp.y + 0.70 * broad + 0.23 * mid + 0.055 * lumps + 0.024 * wall;
        float phase = z * 0.71;
        float layers = cos(6.2831853 * phase) * sfBand(fw, 1.41);
        float seam = 1.0 - smoothstep(0.030, 0.105 + min(fw, 0.12), abs(fract(phase) - 0.5));
        seam *= sfBand(fw, 0.56);
        float sugarLine = cos(6.2831853 * (z * 3.29 + 0.08 * wall)) * sfBand(fw, 0.304);
        s.tint *= vec3(1.0) + steep * (layers * vec3(0.10, 0.145, 0.19)
                 + seam * vec3(0.24, 0.265, 0.28) + sugarLine * 0.055);
        s.height += steep * (0.038 * layers + 0.019 * seam + 0.004 * sugarLine);
    }
    // Short candy rods with rounded ends, baked-in contact shading and caps.
    float rods = sfBand(fw, 0.22) * (1.0 - steep);
    if (rods > 0.001) {
        vec3 r;
        vec2 q = sfCell(sfRot * p / 0.67 + 3.41, r);
        vec2 axis = normalize(r.xy - 0.5 + vec2(0.002, 0.001));
        q -= axis * clamp(dot(q, axis), -0.105, 0.105);
        float d = length(q);
        float aa = 0.010 + min(0.041, fw / 0.67 * 0.65);
        float live = rods * step(0.69, r.z);
        float rod = sfDisc(d, 0.043, aa) * live;
        float contact = sfDisc(d, 0.078, aa + 0.018) * live - rod;
        vec3 candy = r.x < 0.33 ? vec3(1.72, 0.67, 0.83)
                   : r.x < 0.66 ? vec3(0.65, 1.43, 1.58) : vec3(1.62, 1.38, 0.57);
        s.tint *= mix(vec3(1.0), candy, rod) * (1.0 - 0.26 * contact);
        s.height += 0.022 * rod * sqrt(max(0.0, 1.0 - d*d / 0.0030));
        s.spec += 0.09 * rod;
        s.power += 38.0 * rod;
    }
    sfSugar(s, p + 3.7, fw, 0.24, 0.49, 1.0 - steep);

#elif defined(SF_ICE)
    float frost = sfFiltered(sfRot * p + 6.1, fw, 0.86);
    float micro = sfFiltered(sfRot2 * p, fw, 0.115);
    s.tint *= vec3(0.985, 1.015, 1.045) + bake * vec3(0.14, 0.10, 0.054);
    s.tint *= 1.0 + 0.047 * frost + 0.032 * micro;
    s.height = 0.018 * bake + 0.004 * frost + 0.00070 * micro;
    s.spec = 0.17 + 0.045 * frost;
    s.power = 116.0 - 30.0 * frost;
    s.coat = 0.92;
    float edgeBand = sfBand(fw, 0.75);
    if (edgeBand > 0.001) {
        vec2 warp = vec2(mid, broad) * 0.32 + vec2(frost, -frost) * 0.064;
        vec2 e = sfIceEdges((sfRot2 * p + warp) / 3.75);
        float d = e.x * 3.75;
        float aa = min(0.12, fw * 0.72);
        float crack = sfDisc(d, 0.031, 0.013 + aa) * sfBand(fw, 0.17);
        float halo = (1.0 - smoothstep(0.012, 0.145 + aa, d)) * edgeBand;
        float vein = crack * (1.15 + 0.45 * frost);
        s.tint *= vec3(1.0) + halo * vec3(-0.14, 0.018, 0.10)
                + vein * vec3(0.38, 0.46, 0.50) + (e.y - 0.17) * 0.055 * edgeBand;
        s.height -= 0.008 * crack + 0.0035 * halo;
        s.spec *= 1.0 - 0.46 * crack;
#ifdef SF_HIGH
        float secondary = sfBand(fw, 0.095);
        if (secondary > 0.0) {
            float hair = abs(sfNoise(p * 1.95 + vec2(frost * 0.22, micro * 0.065)));
            hair = (1.0 - smoothstep(0.0, 0.041 + fw, hair)) * halo * secondary;
            s.tint *= 1.0 + 0.29 * hair;
            s.height -= 0.002 * hair;
        }
#endif
    }
    sfSugar(s, p - 12.0, fw, 0.29, 0.27, 0.76);

#elif defined(SF_CREAM)
    // Piped folds; rounded crests and narrow, softly occluded valleys.
    vec2 q = sfRot * p;
    float curl = sfFiltered(sfRot2 * p, fw, 2.75);
    float phase = (q.x + 0.32 * wp.y + 0.67 * mid + 0.32 * curl) * 1.27;
    float band = sfBand(fw, 0.67);
    float wave = 0.5 + 0.5 * cos(6.2831853 * phase);
    float ridge = sqrt(0.055 + wave);
    float valley = (1.0 - smoothstep(0.025, 0.32, wave)) * band;
    float air = sfFiltered(sfRot * p + 2.6, fw, 0.12);
    s.height = 0.069 * bake + 0.045 * curl + 0.071 * (ridge - 0.68) * band + 0.0016 * air;
    s.tint *= vec3(1.035, 1.030, 1.022) + 0.065 * bake + 0.035 * air;
    s.tint *= vec3(1.0) - valley * vec3(0.115, 0.142, 0.17);
    s.spec = 0.049;
    s.power = 19.0;
    s.coat = 0.18;

#elif defined(SF_CARAMEL)
    vec2 q = sfRot2 * p;
    float flow = sfFiltered(q + vec2(2.7 * mid, 2.2 * broad), fw, 3.2);
    float fold = sfFiltered(sfRot * q + vec2(flow * 1.2, mid), fw, 1.36);
    float phase = 1.10 * flow + 0.41 * fold + 0.095 * q.x;
    float ribbons = cos(6.2831853 * phase) * sfBand(fw, 0.62);
    float thread = cos(18.849556 * phase + 0.7 * fold) * sfBand(fw, 0.19);
    float pool = smoothstep(-0.30, 0.48, flow + 0.38 * mid);
    s.tint *= vec3(1.02, 1.015, 1.01) + (0.55 * bake + 0.45 * flow) * vec3(0.14, 0.22, 0.27);
    s.tint *= 1.0 + 0.070 * ribbons + 0.026 * thread;
    s.height = 0.034 * bake + 0.022 * flow + 0.0068 * ribbons + 0.0013 * thread;
    s.spec = mix(0.105, 0.19, pool);
    s.power = mix(53.0, 119.0, pool);
    s.coat = 0.78;

#elif defined(SF_WAFFLE)
    vec2 q = sfRot2 * p / 0.61;
    vec2 edge = abs(fract(q) - 0.5);
    float d = max(edge.x, edge.y);
    float band = sfBand(fw, 0.48);
    float aa = min(0.10, fw / 0.61 * 0.60);
    float ridge = smoothstep(0.285 - aa, 0.445 + aa, d);
    float cavity = (1.0 - smoothstep(0.18, 0.39, d)) * band;
    float crust = sfFiltered(sfRot * p, fw, 0.095);
    s.height = 0.018 * bake + (ridge - 0.35) * 0.046 * band + 0.0024 * crust;
    s.tint *= vec3(1.035, 1.05, 1.062) + bake * vec3(0.11, 0.17, 0.21);
    s.tint *= vec3(1.0) - cavity * vec3(0.15, 0.205, 0.255)
            + (ridge - 0.35) * band * 0.115 + 0.070 * crust;
    s.spec = 0.029 + 0.020 * ridge * band;
    s.power = 24.0;
#endif
    return s;
}
`;

const surfaceBody = /* glsl */ `
vec3 sfDx = dFdx(vSfPosition);
vec3 sfDy = dFdy(vSfPosition);
float sfFootprint = max(0.00001, sqrt(max(dot(sfDx, sfDx), dot(sfDy, sfDy))));
vec3 sfWN = normalize(vSfNormal);
SfSurface sfSurface = sfEvaluate(vSfPosition, sfWN, sfFootprint);

// Crystal flashes are spatially stationary. Only the viewing direction changes.
// Modulating albedo here keeps these highlights inside the shadowed light path.
vec3 sfEye = normalize((vec4(normalize(vViewPosition), 0.0) * viewMatrix).xyz);
float sfFlash = 0.0;
if (sfSurface.sparkle > 0.001) {
    vec3 sfAxis = normalize(vec3(sfSurface.seed - 0.5, 0.83,
                            fract(sfSurface.seed * 7.37) - 0.5));
    float sfAlign = max(0.0, dot(sfAxis, reflect(-sfEye, sfWN)));
    float sfBurst = pow(sfAlign, 46.0);
    sfFlash = sfSurface.sparkle * sfBurst;
}
diffuseColor.rgb *= clamp(sfSurface.tint, vec3(0.32), vec3(2.1)) * (1.0 + sfFlash * 1.35);
`;

const normalBody = /* glsl */ `
// Surface-gradient bump mapping, without UV tangents or world-axis assumptions.
// Derivatives are deliberately outside all footprint-dependent control flow.
vec3 sfN = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
vec3 sfR1 = cross(sfDy, sfN);
vec3 sfR2 = cross(sfN, sfDx);
float sfDet = dot(sfDx, sfR1);
float sfHx = dFdx(sfSurface.height);
float sfHy = dFdy(sfSurface.height);
vec3 sfGrad = (sfR1 * sfHx + sfR2 * sfHy)
            * (sign(sfDet) / max(abs(sfDet), 1.0e-12));
// Bound rare derivative outliers at silhouettes and discontinuous triangles.
sfGrad *= inversesqrt(1.0 + 1.45 * dot(sfGrad, sfGrad));
normal = normalize(mat3(viewMatrix) * (sfN - sfGrad));
`;

const phongBody = /* glsl */ `
// Retain the material's specular tint while establishing a reliable baseline
// for materials originally authored with nearly black Phong specular.
vec3 sfSpecTint = material.specularColor / max(0.035, dot(material.specularColor,
                  vec3(0.2126, 0.7152, 0.0722)));
sfSpecTint = mix(vec3(1.0), clamp(sfSpecTint, vec3(0.5), vec3(1.5)), 0.25);
float sfGrazing = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
float sfFresnel = sfGrazing * sfGrazing * sfGrazing;
material.specularColor = sfSpecTint * (sfSurface.spec * (1.0 + 0.72 * sfSurface.coat * sfFresnel)
                       + 0.16 * sfFlash);
material.specularStrength = 1.0;
material.specularShininess = clamp(sfSurface.power, 8.0, 128.0);
`;

const finishBody = /* glsl */ `
// Rozptýlené stíny oblaků spojují povrch trati s okolní krajinou.
vec2 sfCloudPos = (vSfPosition.xz - vSfPosition.y*vec2(.8,.45))*.023;
float sfCloud = smoothstep(-.54,.24,sfNoise(sfCloudPos)+.25*sfNoise(sfRot*sfCloudPos*2.7));
outgoingLight *= mix(vec3(.54,.65,.84),vec3(1.02),sfCloud);
#ifdef SF_ICE
    // Chladná hloubka pod ledem a odlesk světlých mraků podle směru pohledu.
    vec3 sfRay=reflect(-sfEye,normalize(sfN-sfGrad*.46));
    vec2 sfRaft=sfRay.xz/max(.16,sfRay.y+.12);
    float sfSkyPatch=smoothstep(-.4,.46,sfNoise(sfRaft*2.7)+.33*sfNoise(sfRaft*6.));
    float sfPocket=sfNoise(sfCloudPos*7.)+.36*sfNoise(sfCloudPos*23.);
    vec3 sfIceDeep=mix(vec3(.27,.58,.89),vec3(.69,1.05,1.1),smoothstep(-.8,.72,sfPocket));
    outgoingLight*=sfIceDeep;
    outgoingLight+=mix(vec3(.035,.075,.16),vec3(.44,.67,.78),sfSkyPatch)*(.17+.52*sfFresnel);
    outgoingLight+=vec3(.12,.21,.23)*smoothstep(.59,.98,sfPocket);
#endif
// A restrained hemispherical reflection substitute for the clear coatings.
// Referencing indirect illumination prevents an emissive appearance in shade.
float sfSky = sfSurface.coat * (0.025 + 0.24 * sfFresnel);
#if defined(SF_ICE)
    outgoingLight += reflectedLight.indirectDiffuse * vec3(0.64, 0.91, 1.18) * sfSky;
#elif defined(SF_CARAMEL)
    outgoingLight += reflectedLight.indirectDiffuse * vec3(1.13, 0.98, 0.81) * sfSky;
#else
    outgoingLight += reflectedLight.indirectDiffuse * sfSky;
#endif
`;

// Operate exclusively on top-level include tokens, never expanded chunk text.
function inject(source, name, code, before = false, disable = false) {
  const token = `#include <${name}>`;
  const index = source.indexOf(token);
  if (index < 0) throw new Error(`[surface] Missing shader anchor: ${token}`);
  const include = disable ? `#if 0\n${token}\n#endif` : token;
  const replacement = before ? `${code}\n${include}` : `${include}\n${code}`;
  return source.slice(0, index) + replacement + source.slice(index + token.length);
}

export function enhanceSurface(material, kind, quality, keepMap=false) {
  if (!kinds.has(kind)) return material;
  const high = quality === 'high';
  const tier = high ? 'high' : 'medium';
  const variant = `${revision}:${kind}:${tier}` + (keepMap ? ':map' : '');

  let original = originalHooks.get(material);
  if (!original) {
    const key = material.customProgramCacheKey;
    original = {
      compile: material.onBeforeCompile,
      key: key === THREE.Material.prototype.customProgramCacheKey ? null : key,
      defaultKey: material.onBeforeCompile.toString(),
      variant: null
    };
    originalHooks.set(material, original);
  }
  if (original.variant === variant) return material;
  original.variant = variant;

  const defines = `#define SF_${kind.toUpperCase()} 1\n` + (high ? '#define SF_HIGH 1\n' : '');
  material.onBeforeCompile = function (shader, renderer) {
    original.compile.call(this, shader, renderer);
    let vs = shader.vertexShader;
    let fs = shader.fragmentShader;
    vs = inject(vs, 'common', vertexPars);
    vs = inject(vs, 'worldpos_vertex', vertexBody);
    fs = inject(fs, 'common', defines + fragmentPars);
    // Pečený vzor doplňuje procedurální póry a odlesky i ve vysoké kvalitě.
    if (!keepMap && kind !== 'cookie') fs = inject(fs, 'map_fragment', '', false, true);
    fs = inject(fs, 'color_fragment', surfaceBody);
    fs = inject(fs, 'normal_fragment_maps', normalBody, false, true);
    fs = inject(fs, 'lights_phong_fragment', phongBody);
    fs = inject(fs, 'opaque_fragment', finishBody, true);
    shader.vertexShader = vs;
    shader.fragmentShader = fs;
  };
  material.customProgramCacheKey = function () {
    const base = original.key ? original.key.call(this) : original.defaultKey;
    return `${base}|${variant}`;
  };
  material.needsUpdate = true;
  return material;
}
