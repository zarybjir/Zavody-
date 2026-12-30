import * as THREE from 'three';

// Procedural confectionery surfaces for THREE.MeshPhongMaterial, r170.
// All dimensions used by the fragment shader are approximately metres.
const plProfiles = new Set([
  'cake', 'cream', 'candy', 'jelly', 'cookie', 'waffle',
  'chocolate', 'caramel', 'ice', 'foliage', 'fabric', 'house'
]);
const plInstalled = new WeakMap();
const plSun = new THREE.Vector3(0.53, 0.69, 0.28).normalize();
const plVersion = 'confectionery-7';

const plVertexDecl = /* glsl */ `
varying vec3 vPlWorld;
varying vec3 vPlObject;
varying vec3 vPlScale;
`;

const plVertexMain = /* glsl */ `
{
  mat4 plModel = modelMatrix;
  #ifdef USE_INSTANCING
    plModel = modelMatrix * instanceMatrix;
  #endif
  vPlScale = max(vec3(
    length(plModel[0].xyz),
    length(plModel[1].xyz),
    length(plModel[2].xyz)
  ), vec3(0.00001));
  vPlObject = position * vPlScale;
  vPlWorld = (plModel * vec4(transformed, 1.0)).xyz;
}
`;

const plFragmentDecl = /* glsl */ `
varying vec3 vPlWorld;
varying vec3 vPlObject;
varying vec3 vPlScale;
uniform vec3 uPlSun;

// These are deliberately separate from Phong's material structure. This
// leaves the renderer's maps, shadows and patched lighting chunks intact.
float plHeight;
float plCoat;
float plPower;
float plRim;
float plWrap;
float plTransmission;
float plGlitter;
float plNear;
float plPixel;
float plDistance;
vec3 plTint;
vec3 plNormalWorld;
vec3 plBase;
vec3 plW;
vec3 plP;

float plSat(float plX) { return clamp(plX, 0.0, 1.0); }
float plSq(float plX) { return plX * plX; }

// Integer avalanche hash: no large sin arguments or large floating-point
// multipliers. WebGL2's native integer operations make this deterministic.
uvec2 plHashBits(ivec2 plI) {
  uvec2 plU = uvec2(plI);
  plU = plU * uvec2(1664525u, 22695477u) + uvec2(1013904223u, 1u);
  plU.x += plU.y * 1664525u;
  plU.y += plU.x * 22695477u;
  plU ^= plU >> 16u;
  plU *= uvec2(2246822519u, 3266489917u);
  plU ^= plU >> 13u;
  return plU;
}
vec2 plHash2(vec2 plI) {
  return vec2(plHashBits(ivec2(plI)) >> 8u) * (1.0 / 16777216.0);
}
float plHash(vec2 plI) { return plHash2(plI).x; }

float plNoise(vec2 plUV) {
  vec2 plI = floor(plUV);
  vec2 plF = fract(plUV);
  plF = plF * plF * (3.0 - 2.0 * plF);
  vec2 plA = vec2(plHash(plI), plHash(plI + vec2(1.0, 0.0)));
  vec2 plB = vec2(plHash(plI + vec2(0.0, 1.0)), plHash(plI + vec2(1.0)));
  return mix(mix(plA.x, plA.y, plF.x), mix(plB.x, plB.y, plF.x), plF.y);
}

// Frequency expressed in cycles per metre. Fade before the Nyquist limit.
float plFilter(float plFrequency) {
  return (1.0 - smoothstep(0.18, 0.60, plPixel * plFrequency)) * plNear;
}
float plDisc(float plD, float plR, float plAA) {
  return 1.0 - smoothstep(max(0.0, plR - plAA), plR + plAA, plD);
}
float plLine(float plD, float plWidth, float plAA) {
  return 1.0 - smoothstep(max(0.0, plWidth - plAA), plWidth + plAA, abs(plD));
}
float plPulse(float plX, float plRadius) {
  float plD = abs(fract(plX + 0.5) - 0.5);
  return plSat(1.0 - plSq(plD / max(plRadius, 0.0001)));
}
vec2 plRotate(vec2 plV, float plA) {
  float plS = sin(plA), plC = cos(plA);
  return vec2(plC * plV.x - plS * plV.y, plS * plV.x + plC * plV.y);
}
// A skew projection for stochastic detail. Unlike box projection this has
// no axis-selection seam. The second projection is used on grazing faces.
vec2 plGrainUV(vec3 plV) {
  return vec2(plV.x + 0.413 * plV.z - 0.217 * plV.y,
              plV.y + 0.683 * plV.z + 0.139 * plV.x);
}
vec2 plBoxUV(vec3 plV, vec3 plN) {
  vec3 plA = abs(plN);
  if (plA.y >= max(plA.x, plA.z)) return plV.xz;
  if (plA.x > plA.z) return plV.zy;
  return plV.xy;
}
vec3 plObjectNormal() {
  vec3 plC = cross(dFdx(vPlObject), dFdy(vPlObject));
  return plC * inversesqrt(max(dot(plC, plC), 1.0e-24));
}

// One bounded, jittered pit per cell. Its centre and radius cannot cross a
// cell boundary, so the inexpensive single-cell search stays continuous.
vec3 plPit(vec2 plUV, float plAA) {
  vec2 plI = floor(plUV);
  vec2 plR = plHash2(plI);
  vec2 plD = fract(plUV) - 0.5 - (plR - 0.5) * 0.50;
  float plRadius = 0.055 + 0.155 * fract(plR.x * 7.37 + plR.y * 3.41);
  float plLen = length(plD);
  float plBody = plDisc(plLen, plRadius, min(0.12, 0.028 + plAA));
  float plLip = plLine(plLen - plRadius, 0.028, min(0.10, 0.018 + plAA));
  return vec3(plBody, plLip, plR.y);
}

// Sparkles live in the scenery, not in screen space. A narrow analytic
// glint is weighted by cell coverage so it cannot become a white pixel storm.
float plSugar(vec2 plUV, float plFrequency, float plAmount) {
  vec2 plQ = plUV * plFrequency;
  vec2 plR = plHash2(floor(plQ));
  vec2 plD = fract(plQ) - 0.5 - (plR - 0.5) * 0.55;
  float plAA = min(0.17, plPixel * plFrequency * 0.58);
  float plDot = plDisc(length(plD), 0.095, 0.035 + plAA);
  float plSelect = smoothstep(0.68, 0.96, plR.y);
  return plDot * plSelect * plAmount * plFilter(plFrequency);
}

void plInit(vec3 plN, vec3 plColor) {
  plW = vPlWorld;
  plP = vPlObject;
  plBase = plColor;
  plNormalWorld = normalize(plN * mat3(viewMatrix));
  plDistance = length(vViewPosition);
  plNear = 1.0 - smoothstep(85.0, 150.0, plDistance);
  // fwidth is evaluated unconditionally, before any material-specific
  // branches. The upper bound avoids runaway widths at silhouettes.
  plPixel = clamp(0.55 * length(fwidth(vPlWorld)), 0.00005, 20.0);
  plHeight = 0.0;
  plCoat = 0.08;
  plPower = 42.0;
  plRim = 0.035;
  plWrap = 0.025;
  plTransmission = 0.0;
  plGlitter = 0.0;
  plTint = vec3(1.0, 0.91, 0.83);
}
`;

const plCake = /* glsl */ `
// A signed distance to a repeating icing shelf. The top remains almost
// straight while the underside develops long, rounded, uneven drips.
vec4 plCakeShelf(vec3 plV, float plPeriod, float plBig) {
  float plInv = 1.0 / plPeriod;
  vec2 plAlong = plV.xz * plInv;
  float plSlow = plNoise(plAlong * 1.45 + vec2(7.3, 3.5));
  float plFine = plNoise(plAlong * 4.7 + vec2(21.1, 13.7));
  float plWave = (plSlow - 0.5) * 0.052 + (plFine - 0.5) * 0.014;
  float plY = fract(plV.y * plInv + 0.17 + plWave + 0.5) - 0.5;
  float plDrip = 0.030 + 0.245 * smoothstep(0.49, 0.88, plSlow)
               * (0.65 + 0.35 * plFine);
  float plAA = clamp(plPixel * plInv * 0.75, 0.001, 0.085);
  float plUpper = 1.0 - smoothstep(0.055 - plAA, 0.055 + plAA, plY);
  float plLower = smoothstep(-plDrip - plAA, -plDrip + plAA, plY);
  float plIcing = plUpper * plLower;
  float plJam = plLine(plY - 0.080, 0.018, plAA);
  float plEdge = plLine(plY + plDrip, 0.014, plAA + 0.005);
  float plPipe = plPulse(plY - 0.017, 0.046);
  float plRepeat = (plV.x * 0.81 + plV.z * 0.59) * plInv * 7.0;
  float plPearl = 0.5 + 0.5 * cos(6.2831853 * (plRepeat + plFine * 0.35));
  float plPipeFilter = plFilter(7.0 * plInv);
  plPipe *= mix(0.72, 0.48 + 0.52 * plPearl, plPipeFilter);
  float plRelief = (plIcing * 0.016 + plPipe * 0.029 + plEdge * 0.008
                  - plJam * 0.006) * plPeriod;
  return vec4(plIcing, plJam, plPipe + plEdge * 0.36, plRelief);
}

void plSurface() {
  float plUp = smoothstep(0.38, 0.88, plNormalWorld.y);
  float plSide = 1.0 - plUp;
  // Props may be unit meshes scaled by instances, or baked metre-sized
  // geometry. The two independent patterns crossfade rather than changing
  // their frequency across the surface of a baked hill.
  float plExtent = max(max(vPlScale.x, vPlScale.z),
                       max(vPlScale.y, max(length(plP.xz), abs(plP.y))));
  float plBig = smoothstep(3.0, 7.5, plExtent);
  float plSmallPeriod = clamp(max(vPlScale.y, 0.65) * 0.42, 0.30, 0.82);
  vec4 plShelf = vec4(0.0);
  if (plBig < 1.0) plShelf = plCakeShelf(plP, plSmallPeriod, 0.0);
  if (plBig > 0.0) {
    vec4 plHill = plCakeShelf(plW, 4.65, 1.0);
    plShelf = mix(plShelf, plHill, plBig);
  }
  float plIcing = plShelf.x * plSide;
  float plJam = plShelf.y * plSide;
  float plPipe = plShelf.z * plSide;
  float plSponge = plSide * (1.0 - plIcing) * (1.0 - plJam);
  float plY = mix(plP.y, plW.y, plBig);
  vec2 plUV = plGrainUV(mix(plP, plW, plBig));
  float plMacro = plNoise(vec2(plUV.x * 0.48, plY * 1.65));
  float plBand = sin(plY * mix(15.0, 3.15, plBig) + plMacro * 0.65);
  plBase *= 1.0 + plSponge * (0.052 * plBand + 0.105 * (plMacro - 0.5));
  plBase *= mix(vec3(1.0), vec3(1.025, 0.72, 0.78), plJam * 0.84);
  plBase = mix(plBase, plBase * vec3(1.04, 1.015, 0.98)
              + vec3(0.165, 0.135, 0.102), plIcing * 0.77);
  plBase += vec3(0.075, 0.062, 0.048) * plPipe;
  plHeight += plShelf.w * plSide * mix(0.48, 0.78, plBig);
  plHeight += (plMacro - 0.5) * mix(0.009, 0.048, plBig) * plSponge * plNear;

  if (plNear > 0.0) {
    float plFreq = mix(13.5, 4.8, plBig);
    float plMask = plFilter(plFreq);
    vec3 plCrumb = plPit(plUV * plFreq, plPixel * plFreq * 0.48);
    float plPores = plCrumb.x * (0.38 + 0.62 * plCrumb.z) * plMask;
    float plLip = plCrumb.y * plMask;
    plBase *= 1.0 + plSponge * (-0.29 * plPores + 0.065 * plLip);
    plHeight += (-0.080 * plPores + 0.020 * plLip) / plFreq * plSponge;
    #ifdef PL_HIGH
      float plFineF = plFreq * 2.85;
      vec3 plFineCrumb = plPit(plRotate(plUV, 0.78) * plFineF + 9.7,
                              plPixel * plFineF * 0.45);
      float plFineMask = plFilter(plFineF) * plSponge;
      plBase *= 1.0 - 0.135 * plFineCrumb.x * plFineMask;
      plHeight -= 0.039 * plFineCrumb.x * plFineMask / plFineF;
    #endif
    // Small candy rods embedded in the top frosting. Capsule distance
    // gives round ends and a convex crown under the directional light.
    if (plUp > 0.001) {
      float plSf = mix(5.4, 2.35, plBig);
      vec2 plQ = mix(plP.xz, plW.xz, plBig) * plSf;
      vec2 plId = floor(plQ);
      vec2 plR = plHash2(plId + 44.0);
      vec2 plD = fract(plQ) - 0.5 - (plR - 0.5) * 0.39;
      plD = plRotate(plD, 6.2831853 * plR.x);
      plD.x -= clamp(plD.x, -0.13, 0.13);
      float plLen = length(plD);
      float plRod = plDisc(plLen, 0.052, 0.012 + min(0.11, plPixel * plSf * 0.50));
      plRod *= plUp * plFilter(plSf * 2.2) * smoothstep(0.14, 0.32, plR.y);
      vec3 plSprinkle = 0.52 + 0.46 * cos(6.2831853 * (plR.y + vec3(0.0, 0.33, 0.67)));
      plBase = mix(plBase, plSprinkle * 0.89 + 0.055, plRod * 0.87);
      plHeight += plRod * 0.049 / plSf;
      plGlitter += plSugar(plW.xz + plW.y * 0.11, plSf * 3.0, 0.36) * plUp;
    }
  }
  plCoat = 0.045 + 0.32 * plJam + 0.12 * plIcing + 0.105 * plUp + 0.075 * plPipe;
  plPower = 29.0 + 99.0 * plJam + 28.0 * (plIcing + plUp);
  plWrap = 0.061 + 0.068 * (plIcing + plUp);
  plRim = 0.025 + 0.040 * (plIcing + plUp);
  plTint = vec3(1.0, 0.87, 0.73);
}
`;

const plCream = /* glsl */ `
void plSurface() {
  float plRadius = length(plP.xz);
  float plSize = clamp(max(vPlScale.x, vPlScale.z), 0.40, 3.5);
  float plAngle = atan(plP.z, plP.x + 0.000001);
  float plPhase = plAngle * 9.0 - plP.y * 8.4 / plSize
                + 0.68 * sin(plP.y * 3.2 / plSize);
  float plFreq = 1.435 / max(plRadius, 0.025);
  float plFade = plFilter(plFreq) * smoothstep(0.012, 0.10, plRadius / plSize);
  float plFold = 0.5 + 0.5 * cos(plPhase);
  float plCrown = plFold * plFold * (3.0 - 2.0 * plFold);
  float plValley = plSq(1.0 - plFold);
  float plTurn = 0.5 + 0.5 * cos(plP.y * 19.0 / plSize - plAngle * 2.0);
  float plTurnF = plFilter(3.1 / plSize);
  plBase *= 1.0 + plFade * (0.089 * plCrown - 0.103 * plValley)
                 + (plTurn - 0.5) * 0.036 * plTurnF;
  plHeight = plSize * (0.024 * (plCrown - 0.5) * plFade
           + 0.006 * (plTurn - 0.5) * plTurnF);
  #ifdef PL_HIGH
    float plSilk = plNoise(plGrainUV(plP) * 16.0);
    float plSilkF = plFilter(16.0);
    plHeight += (plSilk - 0.5) * 0.0024 * plSilkF;
    plBase *= 1.0 + (plSilk - 0.5) * 0.045 * plSilkF;
  #endif
  plCoat = 0.12 + 0.075 * plCrown * plFade;
  plPower = 50.0;
  plRim = 0.115;
  plWrap = 0.15;
  plTransmission = 0.055;
  plTint = vec3(1.0, 0.91, 0.85);
}
`;

const plCandy = /* glsl */ `
void plSurface() {
  vec3 plON = plObjectNormal();
  // Pick a stable disc plane using the thinnest transformed axis when
  // possible. Isotropic sweets default to the local XY spiral.
  vec3 plS = vPlScale;
  vec2 plDiscUV = plP.xy;
  float plFace = abs(plON.z);
  if (plS.x < min(plS.y, plS.z) * 0.72) {
    plDiscUV = plP.zy;
    plFace = abs(plON.x);
  } else if (plS.y < min(plS.x, plS.z) * 0.72) {
    plDiscUV = plP.xz;
    plFace = abs(plON.y);
  }
  float plR = length(plDiscUV);
  float plSize = clamp(max(max(plS.x, plS.z), plS.y * 0.60), 0.35, 4.0);
  float plA = atan(plDiscUV.y, plDiscUV.x + 0.000001);
  float plSpiral = plA * 5.0 + plR * 15.0 / plSize;
  float plSpiralF = plFilter(0.80 / max(plR, 0.02) + 2.4 / plSize)
                  * smoothstep(0.012, 0.058, plR);
  float plStripePhase = (plP.y * 0.87 + plP.x * 0.49 + plP.z * 0.51) * 15.5;
  float plStripeF = plFilter(2.6);
  float plDiscWeight = smoothstep(0.12, 0.78, plFace);
  float plTall = smoothstep(1.35, 2.80, plS.y / max(max(plS.x, plS.z), 0.001));
  plDiscWeight *= 1.0 - plTall * 0.93;
  float plSine = mix(sin(plStripePhase) * plStripeF,
                     sin(plSpiral) * plSpiralF, plDiscWeight);
  float plBand = smoothstep(-0.34, 0.34, plSine);
  float plPattern = mix(plStripeF, plSpiralF, plDiscWeight);
  float plSeam = (1.0 - smoothstep(0.025, 0.25, abs(plSine))) * plPattern;
  plBase *= 1.0 + (plBand - 0.5) * 0.19 * plPattern - 0.045 * plSeam;
  plBase += vec3(0.062, 0.052, 0.043) * plBand * plPattern;
  plHeight = 0.008 * plSine - 0.0030 * plSeam;
  #ifdef PL_HIGH
    float plPull = sin(plStripePhase * 4.0 + 0.6 * sin(plP.x * 9.0));
    plHeight += plPull * 0.00065 * plFilter(10.0);
    plBase *= 1.0 + 0.013 * plPull * plFilter(10.0);
  #endif
  plCoat = 0.63 - 0.095 * plSeam;
  plPower = 125.0 + 49.0 * plBand * plPattern;
  plWrap = 0.058;
  plTransmission = 0.095;
  plRim = 0.145;
  plTint = vec3(1.0, 0.965, 0.94);
}
`;

const plJelly = /* glsl */ `
void plSurface() {
  vec2 plUV = plGrainUV(plP);
  float plCloud = plNoise(plUV * 1.85 + 5.7);
  float plUp = plSat(plNormalWorld.y * 0.5 + 0.5);
  plBase *= 0.944 + 0.098 * plUp + 0.095 * (plCloud - 0.5);
  plHeight = (plCloud - 0.5) * 0.012 * plFilter(1.85);
  float plSugarMask = 0.0;
  if (plNear > 0.0) {
    float plF = 15.0;
    vec2 plQ = plGrainUV(plW) * plF;
    vec2 plId = floor(plQ);
    vec2 plR = plHash2(plId);
    vec2 plD = fract(plQ) - 0.5 - (plR - 0.5) * 0.36;
    plD = plRotate(plD, plR.y * 3.14159265);
    float plCrystal = max(abs(plD.x), abs(plD.y));
    float plAA = min(0.13, plPixel * plF * 0.53);
    float plMask = plDisc(plCrystal, 0.115 + 0.095 * plR.x, 0.026 + plAA);
    plSugarMask = plMask * plFilter(plF) * (0.36 + 0.64 * plR.y);
    plHeight += plSugarMask * 0.0038;
    plBase += vec3(0.115, 0.109, 0.099) * plSugarMask;
    plGlitter = plSugarMask * smoothstep(0.69, 0.99, plR.x) * 0.88;
    #ifdef PL_HIGH
      plGlitter += plSugar(plW.xz + plW.y * vec2(0.51, 0.32), 23.0, 0.64);
      float plFrost = plNoise(plUV * 32.0 + 17.0);
      plHeight += (plFrost - 0.5) * 0.0015 * plFilter(32.0);
    #endif
  }
  plCoat = 0.48 + 0.18 * plSugarMask;
  plPower = 103.0 + 65.0 * plSugarMask;
  plWrap = 0.105;
  plTransmission = 0.29;
  plRim = 0.17;
  plTint = vec3(1.0, 0.94, 0.92);
}
`;

const plCookie = /* glsl */ `
void plSurface() {
  vec3 plON = plObjectNormal();
  vec2 plUV = plBoxUV(plP, plON);
  vec3 plS = max(vPlScale, vec3(0.001));
  vec2 plRaw = plBoxUV(plP / plS, plON);
  float plEdge = smoothstep(0.32, 0.57, length(plRaw));
  float plToast = plNoise(plUV * 3.3 + 1.7);
  float plBaked = plSat(0.58 * plEdge + 0.53 * (1.0 - plToast));
  plBase *= mix(vec3(1.065, 1.04, 0.98), vec3(0.83, 0.70, 0.56), plBaked);
  plHeight = (plToast - 0.5) * 0.011 * plFilter(3.3);
  float plChip = 0.0;
  if (plNear > 0.0) {
    float plF = 13.0;
    vec3 plPore = plPit(plUV * plF, plPixel * plF * 0.42);
    float plPoreF = plFilter(plF);
    plBase *= 1.0 + (-0.25 * plPore.x + 0.060 * plPore.y) * plPoreF;
    plHeight += (-0.0046 * plPore.x + 0.0011 * plPore.y) * plPoreF;
    // A broken, warped network of shallow baking fissures.
    vec2 plWarp = plUV * 4.3 + vec2(plToast * 0.65, plToast * 0.39);
    vec2 plCell = abs(fract(plWarp + 0.5) - 0.5);
    float plCrackD = min(plCell.x, plCell.y);
    float plCrack = plLine(plCrackD, 0.015, 0.009 + min(0.09, plPixel * 2.4));
    plCrack *= smoothstep(0.28, 0.67, plToast) * plFilter(7.5);
    plBase *= 1.0 - 0.22 * plCrack;
    plHeight -= 0.0041 * plCrack;
    // Chocolate nuggets: irregular rounded quadrilaterals with a domed
    // top, a darker baked socket and a separate glossy response.
    float plChipF = 3.6;
    vec2 plQ = plRotate(plUV, 0.39) * plChipF + 3.71;
    vec2 plI = floor(plQ);
    vec2 plR = plHash2(plI);
    vec2 plD = fract(plQ) - 0.5 - (plR - 0.5) * 0.44;
    plD = abs(plRotate(plD, plR.y * 5.13));
    float plD2 = mix(length(plD), max(plD.x, plD.y), 0.38);
    float plRadius = 0.115 + 0.105 * plR.y;
    float plAA = 0.017 + min(0.12, plPixel * plChipF * 0.55);
    float plSelection = smoothstep(0.27, 0.37, plR.x) * plFilter(plChipF);
    plChip = plDisc(plD2, plRadius, plAA) * plSelection;
    float plSocket = plLine(plD2 - plRadius, 0.030, plAA) * plSelection;
    float plDome = plSat(1.0 - plSq(plD2 / plRadius));
    plBase *= 1.0 - 0.18 * plSocket;
    plBase = mix(plBase, plBase * vec3(0.24, 0.135, 0.10)
                 + vec3(0.014, 0.005, 0.003), plChip * 0.96);
    plHeight += plChip * (0.007 + 0.015 * plDome) - 0.0027 * plSocket;
    #ifdef PL_HIGH
      float plMeal = plNoise(plUV * 32.0);
      plBase *= 1.0 + (plMeal - 0.5) * 0.13 * plFilter(32.0);
      plHeight += (plMeal - 0.5) * 0.0022 * plFilter(32.0);
    #endif
  }
  plCoat = 0.035 + 0.34 * plChip;
  plPower = 24.0 + 77.0 * plChip;
  plWrap = 0.051;
  plRim = 0.028 + 0.032 * plChip;
  plTint = vec3(1.0, 0.84, 0.66);
}
`;

const plWaffle = /* glsl */ `
void plSurface() {
  vec3 plON = plObjectNormal();
  vec2 plUV = plBoxUV(plP, plON);
  vec2 plQ = plRotate(plUV, 0.78539816) * 5.8;
  vec2 plD = abs(fract(plQ + 0.5) - 0.5);
  float plDist = min(plD.x, plD.y);
  float plAA = min(0.16, 0.015 + plPixel * 3.2);
  float plGrid = plLine(plDist, 0.105, plAA) * plFilter(5.8);
  float plCrown = plSat(1.0 - plSq(plDist / 0.145)) * plFilter(5.8);
  float plToast = plNoise(plUV * 3.2);
  float plWood = sin(plUV.y * 67.0 + plToast * 12.0 + sin(plUV.x * 8.3));
  float plStrand = plWood * plFilter(11.0);
  plBase *= 0.986 + 0.13 * plGrid + 0.12 * (plToast - 0.5) + 0.033 * plStrand;
  plBase *= mix(vec3(1.0), vec3(1.025, 0.955, 0.84), (1.0 - plGrid) * 0.58);
  plHeight = 0.015 * plCrown + 0.003 * plGrid + 0.0009 * plStrand;
  #ifdef PL_HIGH
    vec3 plPore = plPit(plUV * 21.0, plPixel * 9.0);
    float plF = plFilter(21.0);
    plBase *= 1.0 - 0.14 * plPore.x * plF;
    plHeight -= 0.0021 * plPore.x * plF;
  #endif
  plCoat = 0.046 + 0.038 * plGrid;
  plPower = 32.0;
  plWrap = 0.046;
  plRim = 0.032;
  plTint = vec3(1.0, 0.83, 0.65);
}
`;

const plChocolate = /* glsl */ `
void plSurface() {
  vec2 plUV = plBoxUV(plP, plObjectNormal());
  vec2 plQ = plUV * vec2(1.95, 2.55);
  vec2 plD = abs(fract(plQ + 0.5) - 0.5);
  float plEdge = min(plD.x, plD.y);
  float plAA = min(0.10, plPixel * 1.35 + 0.006);
  float plGroove = plLine(plEdge, 0.034, plAA) * plFilter(2.55);
  float plBevel = (1.0 - smoothstep(0.015, 0.115, plEdge)) * plFilter(2.55);
  float plCurl = plNoise(plUV * 2.3 + 12.0);
  float plSwirl = sin(31.0 * plUV.x + 15.0 * plCurl + 2.1 * sin(plUV.y * 5.5));
  float plStroke = plSwirl * plFilter(7.3);
  plBase *= 1.0 - 0.23 * plGroove - 0.065 * plBevel
           + 0.036 * plStroke + 0.054 * (plCurl - 0.5);
  plHeight = -0.013 * plBevel - 0.0065 * plGroove + 0.0012 * plStroke;
  #ifdef PL_HIGH
    float plBrush = sin(104.0 * plUV.x + plCurl * 22.0);
    plHeight += 0.00038 * plBrush * plFilter(18.0);
  #endif
  plCoat = 0.37 - 0.21 * plGroove + 0.040 * plStroke;
  plPower = 91.0 + 15.0 * plStroke;
  plWrap = 0.026;
  plRim = 0.078;
  plTint = vec3(1.0, 0.85, 0.72);
}
`;

const plCaramel = /* glsl */ `
void plSurface() {
  vec2 plUV = vec2(plP.x + 0.63 * plP.z, plP.y);
  float plFlow = plNoise(plUV * vec2(3.1, 0.87));
  float plThread = sin(plUV.x * 24.0 + plFlow * 7.8 + sin(plUV.y * 2.15));
  float plStreak = plSq(0.5 + 0.5 * plThread) * plFilter(5.0);
  float plFine = sin(plUV.x * 55.0 + 9.2 * plFlow) * plFilter(10.5);
  plBase *= 0.973 + 0.095 * plStreak + 0.075 * (plFlow - 0.5) + 0.017 * plFine;
  plBase += vec3(0.028, 0.012, 0.003) * plStreak;
  plHeight = (plFlow - 0.5) * 0.017 * plFilter(3.1) + 0.008 * plStreak + 0.0008 * plFine;
  plCoat = 0.52 + 0.12 * plStreak;
  plPower = 107.0 + 33.0 * plStreak;
  plWrap = 0.066;
  plTransmission = 0.115;
  plRim = 0.105;
  plTint = vec3(1.0, 0.88, 0.69);
}
`;

const plIce = /* glsl */ `
void plSurface() {
  vec2 plUV = plGrainUV(plP);
  vec2 plQ = plUV * 3.85;
  plQ.x += plQ.y * 0.47;
  vec2 plI = floor(plQ);
  vec2 plD = fract(plQ);
  float plA = plHash(plI);
  float plB = plHash(plI + vec2(1.0, 0.0));
  float plC = plHash(plI + vec2(0.0, 1.0));
  float plD4 = plHash(plI + 1.0);
  // Piecewise planar interpolation gives actual discontinuities in slope,
  // but continuous height at every edge of the triangular lattice.
  float plFacet = plD.x + plD.y < 1.0
    ? plA + (plB - plA) * plD.x + (plC - plA) * plD.y
    : plD4 + (plC - plD4) * (1.0 - plD.x) + (plB - plD4) * (1.0 - plD.y);
  float plF = plFilter(3.85);
  float plEdge = min(min(min(plD.x, 1.0 - plD.x), min(plD.y, 1.0 - plD.y)),
                     abs(plD.x + plD.y - 1.0) * 0.7071);
  float plFrost = plLine(plEdge, 0.025, 0.012 + min(0.10, plPixel * 2.1)) * plF;
  plHeight = (plFacet - 0.5) * 0.049 * plF;
  plBase *= 1.0 + 0.16 * (plFacet - 0.5) * plF;
  plBase += vec3(0.062, 0.082, 0.096) * plFrost;
  plGlitter = plSugar(plGrainUV(plW), 9.2, 1.15);
  #ifdef PL_HIGH
    plGlitter += plSugar(plW.xz + plW.y * vec2(0.42, 0.71), 18.0, 0.68);
  #endif
  plCoat = 0.55 + 0.10 * plFrost;
  plPower = 143.0;
  plWrap = 0.080;
  plTransmission = 0.19;
  plRim = 0.205;
  plTint = vec3(0.78, 0.92, 1.0);
}
`;

const plFoliage = /* glsl */ `
void plSurface() {
  vec2 plUV = plGrainUV(plP);
  float plCloud = plNoise(plUV * 1.13);
  float plTuft = plNoise(plRotate(plUV, 0.84) * 3.85 + plCloud * 1.31);
  float plTip = plSat(0.49 + plNormalWorld.y * 0.34
                    + 0.13 * plP.y / max(vPlScale.y, 0.6));
  float plMass = 0.62 * plCloud + 0.38 * plTuft;
  float plLoft = smoothstep(0.25, 0.79, plMass);
  plBase *= 0.885 + 0.17 * plTip + 0.115 * plLoft;
  plBase += vec3(0.026, 0.020, 0.025) * plTip * plLoft;
  plHeight = (plCloud - 0.5) * 0.055 * plFilter(1.13)
           + (plTuft - 0.5) * 0.025 * plFilter(3.85);
  if (plNear > 0.0) {
    float plCurl = 5.8 * plCloud + 2.3 * plTuft;
    float plFibre = sin(plUV.x * 58.0 + plCurl * 3.6 + sin(plUV.y * 7.0));
    float plF = plFilter(12.0);
    plBase *= 1.0 + plFibre * 0.034 * plF;
    plHeight += plFibre * 0.0016 * plF;
    #ifdef PL_HIGH
      float plFluff = plNoise(plUV * vec2(25.0, 10.0) + plCurl);
      float plFF = plFilter(25.0);
      plBase *= 1.0 + (plFluff - 0.5) * 0.115 * plFF;
      plHeight += (plFluff - 0.5) * 0.0037 * plFF;
    #endif
  }
  plCoat = 0.026;
  plPower = 18.0;
  plWrap = 0.185;
  plTransmission = 0.105;
  plRim = 0.205;
  plTint = vec3(1.0, 0.91, 0.96);
}
`;

const plFabric = /* glsl */ `
void plSurface() {
  vec2 plUV = plBoxUV(plP, plObjectNormal());
  float plF = plFilter(26.0);
  vec2 plPhase = plUV * 163.36282;
  vec2 plThread = sin(plPhase);
  float plOver = sin(plPhase.x * 0.5) * sin(plPhase.y * 0.5);
  float plWeave = mix(plThread.x, plThread.y, 0.5 + 0.5 * plOver);
  float plDye = plNoise(plUV * 4.4);
  plBase *= 1.0 + plWeave * 0.056 * plF + (plDye - 0.5) * 0.052 * plFilter(4.4);
  plHeight = plWeave * 0.0014 * plF + (plDye - 0.5) * 0.0018 * plFilter(4.4);
  plCoat = 0.072;
  plPower = 29.0;
  plWrap = 0.085;
  plTransmission = 0.045;
  plRim = 0.125;
  plTint = vec3(1.0, 0.95, 0.93);
}
`;

const plHouse = /* glsl */ `
void plSurface() {
  float plUp = smoothstep(0.35, 0.83, plNormalWorld.y);
  float plWall = 1.0 - smoothstep(0.28, 0.68, abs(plNormalWorld.y));
  float plAlong = abs(plNormalWorld.x) > abs(plNormalWorld.z) ? plW.z : plW.x;
  vec2 plUV = vec2(plAlong, plW.y);
  vec2 plQ = plUV / vec2(0.67, 0.325);
  plQ.x += mod(floor(plQ.y), 2.0) * 0.5;
  vec2 plId = floor(plQ);
  vec2 plD = abs(fract(plQ) - 0.5);
  vec2 plBox = plD - vec2(0.427, 0.38);
  float plDist = length(max(plBox, vec2(0.0))) + min(max(plBox.x, plBox.y), 0.0) - 0.052;
  float plAA = min(0.11, 0.008 + plPixel * 1.5);
  float plTile = 1.0 - smoothstep(-plAA, plAA, plDist);
  float plBevel = 1.0 - smoothstep(-0.086, 0.026, plDist);
  float plBrickF = plFilter(3.08) * plWall;
  float plBrick = (plHash(plId) - 0.5) * plTile;
  float plMortar = (1.0 - plTile) * plBrickF;
  float plGrain = plNoise(plGrainUV(plW) * 5.2);
  float plGF = plFilter(5.2);
  plBase *= 1.0 + (0.081 * plBrick - 0.026 * (1.0 - plBevel)) * plBrickF
           + (plGrain - 0.5) * 0.103 * plGF;
  plBase += vec3(0.067, 0.049, 0.035) * plMortar;
  plHeight = (plBevel - 0.65) * 0.016 * plBrickF
           + (plGrain - 0.5) * 0.007 * plGF;
  float plSnow = plUp * (0.61 + 0.39 * smoothstep(0.26, 0.67, plGrain));
  plBase = mix(plBase, plBase * vec3(1.018, 1.024, 1.04)
              + vec3(0.105, 0.108, 0.115), plSnow * 0.73);
  plGlitter = plSugar(plW.xz + plW.y * 0.16, 9.5, 0.94) * plUp;
  #ifdef PL_HIGH
    vec3 plPore = plPit(plGrainUV(plW) * 14.0, plPixel * 6.0);
    float plPF = plFilter(14.0) * (1.0 - plUp * 0.72);
    plBase *= 1.0 - 0.15 * plPore.x * plPF;
    plHeight -= 0.0033 * plPore.x * plPF;
    plGlitter += plSugar(plW.xz - plW.y * 0.21, 18.0, 0.48) * plUp;
  #endif
  plCoat = 0.052 + 0.155 * plSnow + 0.07 * plMortar;
  plPower = 31.0 + 42.0 * plSnow;
  plWrap = 0.056 + 0.053 * plSnow;
  plRim = 0.035 + 0.057 * plSnow;
  plTint = vec3(1.0, 0.91, 0.82);
}
`;

const plSurfaces = {
  cake: plCake, cream: plCream, candy: plCandy, jelly: plJelly,
  cookie: plCookie, waffle: plWaffle, chocolate: plChocolate,
  caramel: plCaramel, ice: plIce, foliage: plFoliage,
  fabric: plFabric, house: plHouse
};

const plRelief = /* glsl */ `
// Surface-gradient bump mapping in view space. Position and height are
// both in metres, so the effect does not grow with distance or resolution.
// This also works with flat normals, mirrored instances and double sides.
vec3 plBump(vec3 plN, float plH) {
  vec3 plDx = -dFdx(vViewPosition);
  vec3 plDy = -dFdy(vViewPosition);
  float plHx = dFdx(plH);
  float plHy = dFdy(plH);
  vec3 plRx = cross(plDy, plN);
  vec3 plRy = cross(plN, plDx);
  float plDet = dot(plDx, plRx);
  vec3 plGradient = (plHx * plRx + plHy * plRy)
                  * (sign(plDet) / max(abs(plDet), 1.0e-12));
  // Limit slopes at projection seams, subpixel silhouettes and corners.
  float plG2 = dot(plGradient, plGradient);
  plGradient *= inversesqrt(1.0 + plG2 * 1.28);
  return normalize(plN - plGradient);
}

// A thin confectioner's coat is evaluated independently of native Phong.
// Conserving the native light path avoids overriding globally patched
// lighting, specular maps, material shininess or shadow calculations.
vec3 plFinish(vec3 plLit, vec3 plN, vec3 plL) {
  vec3 plV = normalize(vViewPosition);

  vec3 plHV = plV + plL;
  vec3 plH = plHV * inversesqrt(max(dot(plHV, plHV), 0.00001));
  float plNV = plSat(dot(plN, plV));
  float plNL = dot(plN, plL);
  float plNH = plSat(dot(plN, plH));
  float plFront = smoothstep(-0.09, 0.26, plNL);
  float plFresnel = plSq(1.0 - plNV);
  plFresnel *= 0.38 + 0.62 * (1.0 - plNV);
  float plExponent = mix(min(plPower, 54.0), plPower, 0.36 + 0.64 * plNear);
  float plSpec = pow(plNH, max(2.0, plExponent)) * plFront;
  #ifdef PL_HIGH
    float plSoft = pow(plNH, max(2.0, plExponent * 0.19)) * plFront;
    plSpec = plSpec * 0.89 + plSoft * 0.16;
  #endif
  float plBack = plSat(-plNL);
  float plThrough = plSq(plBack) * (0.32 + 0.68 * plSat(dot(-plL, plV)));
  float plWrapLight = plSat((plNL + 0.48) / 1.48) - max(plNL, 0.0);
  vec3 plBody = sqrt(max(plBase, vec3(0.0)));
  vec3 plResult = plLit;
  // Gentle energy compensation keeps the saturated candy palette legible.
  plResult *= 1.0 - 0.035 * plCoat;
  plResult += plTint * plCoat * plSpec * (0.73 + 0.27 * plFresnel);
  plResult += (0.38 * plTint + 0.62 * plBody) * plRim * plFresnel
            * (0.59 + 0.41 * plSat(plNL * 0.5 + 0.5));
  plResult += plBody * plTint * (plWrap * plWrapLight
            + plTransmission * plThrough);
  float plGlint = plGlitter * (0.18 + 0.82 * plFront)
                * (0.37 + 0.63 * plSq(plNH));
  plResult += plGlint * mix(plTint, vec3(1.0), 0.62);
  return max(plResult, vec3(0.0));
}
`;

// Only exact include directives are anchors. No ShaderChunk text is read,
// copied, patched or assumed to have a particular implementation.
function plAfter(plSource, plAnchor, plCode, plBefore = false) {
  const plLines = plSource.split('\n');
  const plToken = '#include <' + plAnchor + '>';
  const plIndex = plLines.findIndex(plLine => plLine.trim() === plToken);
  if (plIndex < 0) {
    throw new Error('[prop-look] Missing shader anchor: ' + plToken);
  }
  plLines.splice(plIndex + (plBefore ? 0 : 1), 0, plCode);
  return plLines.join('\n');
}

/**
 * Upgrade an existing MeshPhongMaterial in place. No geometry changes,
 * textures, renderer extensions, animation uniforms or extra passes.
 * Repeated calls can change profile or quality without stacking callbacks.
 */
export function enhanceProp(material, profile, quality) {
  if (!plProfiles.has(profile) || (quality !== 'medium' && quality !== 'high')) {
    return material;
  }
  if (!material || !material.isMeshPhongMaterial) return material;

  let plState = plInstalled.get(material);
  if (plState && plState.profile === profile && plState.quality === quality) {
    return material;
  }
  if (!plState) {
    const plOriginalCompile = material.onBeforeCompile;
    const plOriginalKey = material.customProgramCacheKey;
    // Three's default key uses this.onBeforeCompile.toString(). Capture it
    // before installing our wrapper so different existing hooks stay unique.
    const plDefaultKey = plOriginalKey === THREE.Material.prototype.customProgramCacheKey;
    plState = {
      compile: plOriginalCompile,
      key: plOriginalKey,
      originalKey: plDefaultKey ? plOriginalKey.call(material) : null,
      defaultKey: plDefaultKey,
      profile,
      quality
    };
    plInstalled.set(material, plState);

    material.customProgramCacheKey = function () {
      const plPrior = plState.defaultKey ? plState.originalKey : plState.key.call(this);
      return String(plPrior) + '|' + plVersion + '|' + plState.profile + '|' + plState.quality;
    };

    material.onBeforeCompile = function (plShader, plRenderer) {
      plState.compile.call(this, plShader, plRenderer);
      const plHigh = plState.quality === 'high';
      const plDefines = plHigh ? '\n#define PL_HIGH 1\n' : '\n';
      const plFunctions = plDefines + plFragmentDecl + '\n'
        + plSurfaces[plState.profile] + '\n' + plRelief;
      let plVS = plShader.vertexShader;
      let plFS = plShader.fragmentShader;
      plVS = plAfter(plVS, 'common', plVertexDecl);
      plVS = plAfter(plVS, 'worldpos_vertex', plVertexMain);
      plFS = plAfter(plFS, 'clipping_planes_pars_fragment', plFunctions);   // až za deklarací vViewPosition (oprava po převzetí)
      // At this point diffuseColor includes the map, vertex colors and
      // instanceColor. Native normal/bump maps have already been applied.
      plFS = plAfter(plFS, 'normal_fragment_maps', /* glsl */ `
        plInit(normal, diffuseColor.rgb);
        plSurface();
        diffuseColor.rgb = max(plBase, vec3(0.0));
        normal = plBump(normal, plHeight);
      `);
      // Apply the supplementary coat in linear space, before fog, output
      // transfer, dithering and the renderer's optional tone mapping.
      plFS = plAfter(plFS, 'opaque_fragment', /* glsl */ `
        #if NUM_DIR_LIGHTS > 0
          outgoingLight = plFinish(outgoingLight, normal, directionalLights[0].direction);
        #else
          outgoingLight = plFinish(outgoingLight, normal, normalize(mat3(viewMatrix)*uPlSun));
        #endif
      `, true);
      plShader.uniforms.uPlSun = { value: plSun };
      plShader.vertexShader = plVS;
      plShader.fragmentShader = plFS;
    };
  } else {
    plState.profile = profile;
    plState.quality = quality;
  }
  material.needsUpdate = true;
  return material;
}
