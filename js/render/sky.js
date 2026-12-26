import { FAR } from './pozadi.js';
import * as THREE from 'three';

// A seamless, four-channel relief atlas. R: cloud banks, G: individual
// billows, BA: independent, band-limited noise for distortion and cirrus.
// Shared by all domes; no renderer or browser APIs are needed to build it.
const ATLAS_SIZE = 512;
const ATLAS_WORLD = 16;
let sharedAtlas = null;

function makeAtlas() {
  if (sharedAtlas) return sharedAtlas;

  const n = ATLAS_SIZE;
  const mask = n - 1;
  const count = n * n;
  const pixels = new Uint8Array(count * 4);
  const scale = n / ATLAS_WORLD;
  let seed = 0x51c0ffee;

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function byte(x) {
    return Math.round(Math.max(0, Math.min(1, x)) * 255);
  }

  const field = new Float32Array(count);

  // Smooth unions of spherical distance profiles, rasterised with wraparound.
  // The varying radii and satellite lobes give the banks a scalloped contour.
  function puff(cx, cy, radius, blend) {
    const reach = (radius + 0.39) * scale;
    const px = cx * scale;
    const py = cy * scale;
    const x0 = Math.floor(px - reach);
    const x1 = Math.ceil(px + reach);
    const y0 = Math.floor(py - reach);
    const y1 = Math.ceil(py + reach);
    for (let y = y0; y <= y1; ++y) {
      const dy = (y - py) / scale;
      const row = (y & mask) * n;
      for (let x = x0; x <= x1; ++x) {
        const dx = (x - px) / scale;
        const d = radius - Math.sqrt(dx * dx + dy * dy);
        const i = row + (x & mask);
        const old = field[i];
        const h = Math.max(blend - Math.abs(old - d), 0);
        field[i] = Math.max(old, d) + h * h * (0.25 / blend);
      }
    }
  }

  field.fill(-0.45);
  for (let i = 0; i < 196; ++i) {
    const x = random() * ATLAS_WORLD;
    const y = random() * ATLAS_WORLD;
    const size = 0.62 + random() * 0.79;
    const heading = random() * Math.PI * 2;
    const ca = Math.cos(heading);
    const sa = Math.sin(heading);
    puff(x, y, size * (0.28 + random() * 0.13), 0.095);
    const lobes = 5 + Math.floor(random() * 5);
    for (let j = 0; j < lobes; ++j) {
      const a = (j + random() * 0.8) * Math.PI * 2 / lobes;
      const reach = size * (0.22 + random() * 0.24);
      const dx = Math.cos(a) * reach * 1.22;
      const dy = Math.sin(a) * reach * 0.81;
      puff(x + dx * ca - dy * sa, y + dx * sa + dy * ca,
        size * (0.12 + random() * 0.15), 0.065);
    }
  }
  for (let i = 0; i < count; ++i) {
    pixels[i * 4] = byte(0.48 + field[i] * 1.53);
  }

  // A separate, finer relief field supplies convex folds inside each bank.
  field.fill(-0.45);
  for (let i = 0; i < 1580; ++i) {
    puff(random() * ATLAS_WORLD, random() * ATLAS_WORLD,
      0.125 + random() * 0.195, 0.047);
  }
  for (let i = 0; i < count; ++i) {
    pixels[i * 4 + 1] = byte(0.46 + field[i] * 2.65);
  }

  // Periodic quintic value noise, baked once instead of evaluating fBm per pixel.
  function noiseChannel(channel, base, persistence) {
    field.fill(0);
    let amplitude = 1;
    let weight = 0;
    for (let cells = base; cells <= 256; cells *= 2) {
      const lattice = new Float32Array(cells * cells);
      for (let i = 0; i < lattice.length; ++i) lattice[i] = random() - 0.5;
      const index = new Int32Array(n);
      const ease = new Float32Array(n);
      for (let x = 0; x < n; ++x) {
        const u = x * cells / n;
        const k = Math.floor(u);
        const f = u - k;
        index[x] = k;
        ease[x] = f * f * f * (f * (f * 6 - 15) + 10);
      }
      const cm = cells - 1;
      for (let y = 0; y < n; ++y) {
        const a = index[y] * cells;
        const b = ((index[y] + 1) & cm) * cells;
        const v = ease[y];
        for (let x = 0; x < n; ++x) {
          const i = index[x];
          const j = (i + 1) & cm;
          const u = ease[x];
          const lo = lattice[a + i] * (1 - u) + lattice[a + j] * u;
          const hi = lattice[b + i] * (1 - u) + lattice[b + j] * u;
          field[y * n + x] += (lo + (hi - lo) * v) * amplitude;
        }
      }
      weight += amplitude;
      amplitude *= persistence;
    }
    for (let i = 0; i < count; ++i) {
      pixels[i * 4 + channel] = byte(0.5 + field[i] * (1.58 / weight));
    }
  }
  noiseChannel(2, 8, 0.55);
  noiseChannel(3, 16, 0.57);

  const atlas = new THREE.DataTexture(pixels, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
  atlas.name = 'CandySky / seamless cloud relief';
  atlas.wrapS = atlas.wrapT = THREE.RepeatWrapping;
  atlas.magFilter = THREE.LinearFilter;
  atlas.minFilter = THREE.LinearMipmapLinearFilter;
  atlas.generateMipmaps = true;
  atlas.colorSpace = THREE.NoColorSpace;
  atlas.needsUpdate = true;
  sharedAtlas = atlas;
  return atlas;
}

const vertexShader = /* glsl */ `
  varying vec3 vSkyDirection;

  void main() {
    // Translation is deliberately excluded: the sky is infinitely distant.
    vSkyDirection = mat3(modelMatrix) * position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    ${FAR}
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform vec3 uHorizon;
  uniform vec3 uZenith;
  uniform vec3 uCloudTop;
  uniform vec3 uCloudBottom;
  uniform vec3 uGlow;
  uniform vec3 uSun;
  uniform bool uTwilight, uNight, uEmbers;
  uniform vec2 uWind;
  uniform float uShower;

  varying vec3 vSkyDirection;

  const float INV_WORLD = 0.0625;
  const mat2 ROT_A = mat2(0.8, 0.6, -0.6, 0.8);
  const mat2 ROT_B = mat2(0.38461538, -0.92307692, 0.92307692, 0.38461538);

  float saturateSky(float x) {
    return clamp(x, 0.0, 1.0);
  }

  // The atlas stores data, not display colours. Its distance-like channels
  // remain useful for directional density probes even at the soft boundary.
  vec4 atlas(vec2 p) {
    return texture2D(uAtlas, p * INV_WORLD);
  }

  float bankHeight(vec4 bank) {
    return bank.r + (bank.g - 0.5) * 0.34;
  }

  float foldedHeight(vec4 bank, vec4 folds) {
    return bankHeight(bank) + (folds.g - 0.5) * 0.17
         + (folds.a - 0.5) * 0.095;
  }

  // A smoothly curved projection: the distance to a thin spherical shell.
  // This compresses distant clouds without a polar seam or a horizon singularity.
  vec2 cloudProjection(vec3 d) {
    float h = max(d.y, 0.0);
    return d.xz * (3.05 / (h + sqrt(h * h + 0.18)));
  }

  vec3 atmosphere(vec3 d, float sunDist, float mu) {
    float h = max(d.y, 0.0);
    float elevation = smoothstep(0.008, 0.99, h);
    float grad = 1.0 - pow(max(1.0 - elevation, 0.0), 1.65);
    grad = mix(grad, sqrt(h), 0.29);
    vec3 sky = mix(uHorizon, uZenith, max(grad,smoothstep(.0,.55,h)));
    if(uTwilight){
      sky = mix(uHorizon,vec3(.42,.049,.35),smoothstep(.0,.145,h));
      sky = mix(sky,uZenith,smoothstep(.08,.38,h));
    }

    if(uNight)return sky+uGlow*(.035*exp(-3.*sunDist)+.22*exp(-11.*sunDist));
    if(uEmbers) return sky+uGlow*(.65*exp(-3.*sunDist)+.18*exp(-8.*h));
    // A pearly belt of light above the fog, strongest on the sunset side.
    float belt = exp2(-h * 6.8) * smoothstep(0.0, 0.19, h);
    float facing = saturateSky(mu * 0.65 + 0.35);
    sky = mix(sky, uGlow, belt * (0.11 + 0.22 * facing * facing));

    float halo = exp2(-sunDist * sunDist * 10.0);
    float aureole = exp2(-sunDist * 13.5);
    vec3 warm = mix(uGlow, vec3(1.0, 0.93, 0.78), 0.24);
    sky = mix(sky, warm, 0.32 * halo + 0.36 * aureole);

    #if SKY_QUALITY > 0
      // Smooth complex-angle harmonics: no atan seam and no rotating starburst.
      vec3 axis = normalize(vec3(uSun.z, 0.0, -uSun.x));
      vec2 r = vec2(dot(d, axis), dot(d, cross(uSun, axis)));
      r *= inversesqrt(max(dot(r, r), 0.00001));
      vec2 r2 = vec2(r.x * r.x - r.y * r.y, 2.0 * r.x * r.y);
      vec2 r4 = vec2(r2.x * r2.x - r2.y * r2.y, 2.0 * r2.x * r2.y);
      vec2 r8 = vec2(r4.x * r4.x - r4.y * r4.y, 2.0 * r4.x * r4.y);
      float rays = saturateSky(0.5 + 0.29 * r8.x + 0.21 * dot(r8, r2));
      rays *= rays;
      float rayMask = smoothstep(0.045, 0.115, sunDist)
                    * (1.0 - smoothstep(0.13, 0.55, sunDist));
      sky += warm * (0.085 * rays * rayMask);
    #endif

    // Broad bloom, a narrow luminous rim, then a cream-coloured solar disc.
    float bloom = exp2(-max(sunDist - 0.043, 0.0) * 39.0);
    sky = mix(sky, vec3(1.0, 0.955, 0.84), 0.40 * bloom);
    float disc = 1.0 - smoothstep(0.043, 0.048, sunDist);
    vec3 discColor = mix(vec3(1.0, 0.90, 0.68), vec3(1.0, 0.995, 0.945),
                         1.0 - smoothstep(0.008, 0.047, sunDist));
    return mix(sky, discColor, disc);
  }

  #if SKY_QUALITY > 0
  vec3 cirrus(vec3 sky, vec2 plane, float h, float mu) {
    // A separate, faster, wind-combed layer, projected much farther away.
    vec2 uv = ROT_B * (plane * 1.34 - uWind * 0.72);
    uv *= vec2(0.57, 2.45);
    vec4 veil = atlas(uv + vec2(6.73, 2.41));
    float filaments = veil.b * 0.64 + veil.a * 0.36;
    #if SKY_QUALITY == 2
      vec2 fineUV = uv * vec2(1.63, 1.87) + (veil.ba - 0.5) * 0.72;
      vec4 silk = atlas(fineUV + vec2(2.17, 8.11));
      filaments += (silk.a - 0.5) * 0.23 + (silk.b - 0.5) * 0.13;
    #endif
    float opacity = smoothstep(0.52, 0.81, filaments)
                  * smoothstep(0.075, 0.34, h)
                  * (0.18 + 0.12 * saturateSky(mu));
    vec3 ice = mix(uCloudTop, vec3(1.0), 0.24);
    return mix(sky, ice, opacity);
  }
  #endif

  vec3 cumulus(vec3 sky, vec3 d, vec2 plane, float mu, float sunDist) {
    float h = max(d.y, 0.0);
    // Positive world-X motion. A second scale of moving distortion keeps
    // the silhouettes alive without cross-fades or reseeding the cloud banks.
    vec2 base = plane - uWind + vec2(3.71, 9.23);
    vec4 distortion = atlas(ROT_A * (plane - uWind * 0.83) * 0.91 + vec2(8.4, 1.7));
    vec2 p = base + (distortion.ba - 0.5) * vec2(0.39, 0.31);
    vec4 bank = atlas(p);

    // Project the light onto the shell. The inward component lights the
    // higher edge of each bank even when looking away from the sun.
    vec2 inward = -d.xz * inversesqrt(max(dot(d.xz, d.xz), 0.012));
    vec2 lightDir = uSun.xz * 0.82 + inward * (0.92 - 0.39 * h);
    lightDir *= inversesqrt(max(dot(lightDir, lightDir), 0.035));

    float density;
    float light;
    float occlusion;
    float ridge;
    float detail = 0.0;

    #if SKY_QUALITY == 0
      // Three taps total, including the large-scale domain warp.
      density = bankHeight(bank);
      float toward = bankHeight(atlas(p + lightDir * 0.145));
      float slope = density - toward;
      light = saturateSky(0.52 + slope * 1.75 + (bank.g - 0.5) * 0.30);
      occlusion = saturateSky((toward - 0.46) * 1.65);
      ridge = saturateSky(0.48 + slope * 2.4);
    #else
      vec2 foldUV = ROT_A * p * 2.19 + vec2(4.54, 1.23);
      vec4 folds = atlas(foldUV);
      density = foldedHeight(bank, folds);
      detail = (folds.a - 0.5) * 0.055;
      vec2 nearStep = lightDir * 0.105;
      vec4 nearBank = atlas(p + nearStep);
      vec4 backBank = atlas(p - nearStep);
      float toward;
      float behind;
      float farDensity;

      #if SKY_QUALITY == 2
        vec2 foldStep = ROT_A * nearStep * 2.19;
        toward = foldedHeight(nearBank, atlas(foldUV + foldStep));
        behind = foldedHeight(backBank, atlas(foldUV - foldStep));
        farDensity = bankHeight(atlas(p + lightDir * 0.285));
        // Fine confectioner's-sugar breakup, restricted to the visible relief.
        vec4 crumb = atlas(ROT_B * p * 4.73 + vec2(1.71, 7.56));
        density += (crumb.a - 0.5) * 0.054 + (crumb.g - 0.5) * 0.036;
        detail += (crumb.b - 0.5) * 0.045;
      #else
        toward = bankHeight(nearBank);
        behind = bankHeight(backBank);
        farDensity = toward;
      #endif

      // Finite differences approximate a lit volume rather than a flat cutout.
      // The deeper probe supplies broad self-shadow; the paired close probes
      // pick up curled bright edges and the rounded interiors of the lobes.
      float slope = behind - toward;
      float curvature = density - 0.5 * (toward + behind);
      float transmission = density - farDensity;
      occlusion = saturateSky((farDensity - 0.39) * 1.65
                           + (toward - density) * 0.74);
      light = saturateSky(0.52 + slope * 1.22 + transmission * 0.62
                        + curvature * 0.69 + (bank.g - 0.5) * 0.18
                        + detail - occlusion * 0.17);
      ridge = saturateSky(0.39 + slope * 1.48 + curvature * 1.1
                        + transmission * 0.55);
    #endif

    // Preserve a clean fog line. The main cloud belt peaks at race-camera
    // elevations, becoming progressively sparser towards the zenith.
    float overhead = smoothstep(0.54, 0.97, h);
    float threshold = 0.477 + overhead * 0.255
                    + (distortion.b - 0.5) * 0.105;
    float edge = density - threshold + .15*uShower;
    float softness = mix(0.066, 0.038, smoothstep(0.09, 0.48, h));
    float coverage = smoothstep(-softness, softness * 1.35, edge);
    float belt = smoothstep(0.065, 0.185, h) * (1.0 - 0.23 * overhead);
    float opacity = coverage * belt;

    // Coloured ambient bounce, warm direct light and a translucent fringe.
    float depth = smoothstep(-0.025, 0.33, edge);
    float lit = smoothstep(0.025, 0.965, light);
    vec3 underside = mix(uCloudBottom, uHorizon, 0.13 + 0.13 * (1.0 - depth));
    vec3 top = mix(uCloudTop, vec3(1.0, 0.98, 0.94), 0.10 * lit);
    vec3 cloud = mix(underside, top, 0.10 + 0.90 * lit);
    cloud = mix(cloud, uCloudBottom, 0.15 * occlusion * depth * (1.0 - lit));
    cloud += top * (0.042 * ridge * depth + detail * 0.55);

    float forward = exp2(-sunDist * sunDist * 5.3);
    float fringe = 1.0 - smoothstep(0.015, 0.22, abs(edge));
    float silver = fringe * (0.085 + forward * 0.76) * (0.28 + 0.72 * ridge);
    vec3 lining = mix(uCloudTop, vec3(1.0, 0.975, 0.90), 0.48 + 0.42 * forward);
    cloud = mix(cloud, lining, saturateSky(silver));
    cloud += lining * (forward * fringe * ridge * 0.085);

    // Atmospheric perspective and a small amount of transmitted sunlight.
    float haze = 0.38 * exp2(-h * 5.8);
    cloud = mix(cloud, uHorizon, haze);
    float sunThrough = exp2(-sunDist * sunDist * 95.0);
    opacity *= 1.0 - sunThrough * (0.24 + 0.32 * (1.0 - depth));
    vec3 result = mix(sky, cloud, opacity);
    float outerGlow = (1.0 - coverage) * smoothstep(-0.15, 0.015, edge);
    result += lining * (outerGlow * forward * belt * 0.14);
    return result;
  }

  void main() {
    vec3 d = normalize(vSkyDirection);
    float mu = clamp(dot(d, uSun), -1.0, 1.0);
    float sunDist = length(d - uSun);
    vec3 sky = atmosphere(d, sunDist, mu);
    vec2 plane = cloudProjection(d);
    #if SKY_QUALITY > 0
      sky = cirrus(sky, plane, d.y, mu);
    #endif
    if(uNight){
      // Pevné hvězdy na sféře a měsíční srpek. Mraky je částečně zakrývají.
      vec3 cell=d*43.;
      vec3 center=floor(cell)+.5;
      float star=fract(dot(fract(center*.1031),center.yzx+33.33));
      float sparkle=(1.-smoothstep(.015,.105,length(cell-center)))*smoothstep(.16,.42,d.y);
      sky+=vec3(.69,.86,1.)*sparkle*step(.48,star);
      vec3 offset=normalize(uSun+vec3(-.004,.016,.034));
      float moon=(1.-smoothstep(.062,.065,sunDist))*smoothstep(.054,.057,length(d-offset));
      sky+=vec3(.84,.97,1.)*moon;
    }
    vec3 clouds=cumulus(sky, d, plane, mu, sunDist);
    sky=mix(sky,clouds,uNight?.58:uEmbers?.77:1.);

    if(uTwilight) {
      // Zapadající kotouč, rozptýlené světlo a pevné hvězdy na nebeské sféře.
      sky += vec3(.82,.31,.06)*exp(-8.*sunDist);
      sky = mix(sky,vec3(1.,.94,.65),1.-smoothstep(.068,.070,sunDist));
      vec3 cell = d*66.;
      vec3 center = floor(cell)+.5;
      float star = fract(dot(fract(center*.1031),center.yzx+33.33));
      float r = length(cell-center);
      sky += smoothstep(.12,.32,d.y)*step(.81,star)*(1.-smoothstep(.02,.13,r));
    }
    // Last operation in linear space: an exact match to the track fog at
    // and below the horizon, including the entire lower hemisphere.
    float clearHorizon = smoothstep(0.0, 0.064, d.y);
    sky = mix(uHorizon, sky*mix(vec3(1.),vec3(.62,.69,.83),uShower), clearHorizon);
    gl_FragColor = vec4(clamp(sky, 0.0, 1.0), 1.0);
    #include <colorspace_fragment>
  }
`;

const DEFAULT_PALETTE = {
  horizon: 0xffd6e7,
  zenith: 0x69adf5,
  cloudTop: 0xfffaf1,
  cloudBottom: 0xc8afe3,
  glow: 0xffcb91
};

/**
 * Camera-centred procedural candy sky. Scale object uniformly to 0.8 * far.
 * @param {'low'|'medium'|'high'} [quality='high']
 * @returns {{object: THREE.Object3D, setPalette: Function, update: Function}}
 */
export function makeSkyDome(quality = 'high') {
  const level = quality === 'low' ? 0 : quality === 'medium' ? 1 : 2;
  const uniforms = {
    uAtlas: { value: makeAtlas() },
    uHorizon: { value: new THREE.Color() },
    uZenith: { value: new THREE.Color() },
    uCloudTop: { value: new THREE.Color() },
    uCloudBottom: { value: new THREE.Color() },
    uGlow: { value: new THREE.Color() },
    uTwilight: {value:false}, uNight:{value:false}, uEmbers:{value:false},
    uSun: { value: new THREE.Vector3(64, 83, 34).normalize() },
    uShower: { value: 0 },
    uWind: { value: new THREE.Vector2() }
  };

  const material = new THREE.ShaderMaterial({
    name: 'CandySky / ' + ['low', 'medium', 'high'][level],
    defines: { SKY_QUALITY: level },
    uniforms,
    vertexShader,
    fragmentShader,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    transparent: false,
    blending: THREE.NoBlending,
    precision: 'highp'
  });

  const geometry = new THREE.SphereGeometry(1, 48, 24);
  const object = new THREE.Mesh(geometry, material);
  object.name = 'CandySky';
  object.renderOrder = 1000;   // po pevných tělesech (viz pozadi.js)
  object.frustumCulled = false;
  object.castShadow = false;
  object.receiveShadow = false;

  function setPalette(p) {
    // Explicit source colour space keeps palette values consistent with fog.
    uniforms.uHorizon.value.setHex(p.horizon, THREE.SRGBColorSpace);
    uniforms.uZenith.value.setHex(p.zenith, THREE.SRGBColorSpace);
    uniforms.uCloudTop.value.setHex(p.cloudTop, THREE.SRGBColorSpace);
    uniforms.uCloudBottom.value.setHex(p.cloudBottom, THREE.SRGBColorSpace);
    uniforms.uTwilight.value = !!p.twilight;
    uniforms.uNight.value=!!p.night;
    uniforms.uEmbers.value=!!p.embers;
    uniforms.uSun.value.set(...(p.direction??(p.twilight ? [.57,.14,-1] : [64,68,34]))).normalize();
    uniforms.uGlow.value.setHex(p.glow, THREE.SRGBColorSpace);
  }

  function update(t,shower=0) {
    uniforms.uShower.value=shower;
    // Absolute time: deterministic when paused, scrubbed or replayed.
    uniforms.uWind.value.set(t * 0.014, 0);
  }

  setPalette(DEFAULT_PALETTE);
  update(0);
  return { object, setPalette, update };
}
