import * as THREE from 'three';

// Sugar gardens. All distances are in metres, all colours in the shaders are linear.
// Static spatial cells feed a small set of compact, opaque GPU instance streams.
// This decouples the number of visible cells from the number of draw calls.

const CELL = 24;
const GRID = 4;
const STRIDE = 12;
const MAX_CANDIDATES = 240000;
const TRI_BUDGET = 216000;
const BINS = 256;
const TAU = Math.PI * 2;
const DENSITY = 4.5, SIZE = 1.45;   // hustota a velikost porostu (laděno podle snímků)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);

function randomStream(seed) {
  let s = seed >>> 0;
  return function random() {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), s | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function noiseField(size, period, random) {
  const n = Math.ceil(size / period) + 3;
  const data = new Float32Array(n * n);
  for (let i = 0; i < data.length; ++i) data[i] = random();
  return (x, z) => {
    const u = (x + size * 0.5) / period;
    const v = (z + size * 0.5) / period;
    const i = Math.floor(u), j = Math.floor(v), k = i + j * n;
    const a = smooth(u - i), b = smooth(v - j);
    return mix(mix(data[k], data[k + 1], a), mix(data[k + n], data[k + n + 1], a), b);
  };
}

// A tiny indexed modelling toolkit. Each vertex has an authored shading normal,
// a linear additive colour + instance-tint weight, and (rise, flexibility, gloss).
function model() {
  const p = [], n = [], paint = [], detail = [], indices = [];
  function vertex(x, y, z, nx, ny, nz, c, h, bend, gloss) {
    const id = p.length / 3;
    const q = 1 / (Math.hypot(nx, ny, nz) || 1);
    p.push(x, y, z);
    n.push(nx * q, ny * q, nz * q);
    paint.push(c[0], c[1], c[2], c[3]);
    detail.push(h, bend, gloss);
    return id;
  }
  function tri(a, b, c) { indices.push(a, b, c); }
  function quad(a, b, c, d) { tri(a, b, c); tri(a, c, d); }
  function finish() {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('aPaint', new THREE.Float32BufferAttribute(paint, 4));
    g.setAttribute('aDetail', new THREE.Float32BufferAttribute(detail, 3));
    g.setIndex(indices);
    g.instanceCount = 0;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    return g;
  }
  return { vertex, tri, quad, finish };
}

const TINT = [0, 0, 0, 1];
const MILK = [0.96, 0.88, 0.74, 0];
const GOLD = [1.0, 0.51, 0.065, 0];
const LEAF = [0.074, 0.32, 0.095, 0.18];

// A curved, tapered ribbon with a broad, rounded-looking shoulder. Each blade
// occupies its own radial plane; the camera never determines its orientation.
function blade(m, angle, root, length, width, spread, curl, paint, tip, flex, gloss, base = -0.045) {
  const x = Math.cos(angle), z = Math.sin(angle);
  const point = (r, y, w, h, tilt, col) => m.vertex(
    x * r - z * w, base + y, z * r + x * w,
    x - z * w * 4, tilt, z + x * w * 4, col, h, flex, gloss);
  const a = point(root, 0, -width * 0.48, 0, 0.12, paint);
  const b = point(root, 0, width * 0.48, 0, 0.12, paint);
  const c = point(root + spread * 0.32, length * 0.58, width * 0.42 + curl * 0.3, 0.57, 0.48, paint);
  const d = point(root + spread * 0.32, length * 0.58, -width * 0.42 + curl * 0.3, 0.57, 0.48, paint);
  const e = point(root + spread, length, curl, 1, 1.08, tip);
  m.quad(a, b, c, d);
  m.tri(d, c, e);
}

function makeTuft(kind) {
  const m = model();
  const cocoa = kind === 'chocolate', ice = kind === 'snow';
  const cloud = kind === 'cloud';
  const tip = ice ? [0.48, 0.59, 0.65, 0.52] : cocoa ? [0.18, 0.079, 0.019, 0.91] : [0.135, 0.155, 0.07, 0.91];
  const count = kind === 'town' ? 5 : 7;
  for (let i = 0; i < count; ++i) {
    const u = i / count, a = i * 2.39996323;
    const height = (0.76 - 0.32 * u) * (0.91 + 0.12 * Math.cos(i * 4.2));
    blade(m, a, 0.019 + 0.095 * u, height * (cloud ? 0.82 : 1),
      (cocoa ? 0.177 : cloud ? 0.19 : 0.135) * (1 - 0.29 * u),
      0.095 + u * (cocoa ? 0.38 : 0.32), Math.sin(i * 3.9) * (cocoa ? 0.15 : 0.074),
      TINT, tip, ice ? 0.49 : 1, ice ? 0.65 : cocoa ? 0.42 : 0.14);
  }
  return m.finish();
}

// Ring profiles allow the same rig to make ridged piped cream, little fondant
// drops and toasted pralines. The final ring is pinched into a bent peak.
function makeKiss(kind) {
  const m = model(), cloud = kind === 'cloud', cocoa = kind === 'chocolate';
  const sides = cloud ? 8 : 10;
  const profile = cloud ? [[0.18,-0.046,-0.35],[0.37,0.15,0.04],[0.32,0.36,0.56],[0.17,0.49,1.05]] :
    cocoa ? [[0.13,-0.036,-0.22],[0.25,0.105,0.08],[0.19,0.245,0.73],[0.087,0.30,1.3]] :
    [[0.196,-0.045,-0.18],[0.292,0.104,0.09],[0.215,0.255,0.53],[0.098,0.372,0.75]];
  let prev = [];
  for (let j = 0; j < profile.length; ++j) {
    const [radius, y, slope] = profile[j], ring = [];
    for (let i = 0; i < sides; ++i) {
      const a = i * TAU / sides + j * (cocoa ? 0.055 : 0.19);
      const x = Math.cos(a), z = Math.sin(a);
      const flute = (i & 1) ? (cloud ? 0.87 : 0.76) : 1;
      const r = radius * flute;
      const light = (i & 1) ? 0.91 : 1;
      const col = j === 3 ? [0.13,0.104,0.07,0.88] : [0,0,0,light];
      ring.push(m.vertex(x * r + j * j * 0.003, y, z * r,
        x, slope, z, col, j * 0.255, cloud ? 0.39 : 0.12, cocoa ? 0.42 : 0.67));
    }
    if (j) for (let i = 0; i < sides; ++i) {
      const k = (i + 1) % sides;
      m.quad(prev[i], ring[i], ring[k], prev[k]);
    }
    prev = ring;
  }
  const peak = m.vertex(cloud ? 0.036 : 0.106, cloud ? 0.56 : cocoa ? 0.342 : 0.51,
    -0.033, 0.25, 1, 0, [0.19,0.16,0.12,0.81], 1, cloud ? 0.42 : 0.23, 0.73);
  for (let i = 0; i < sides; ++i) m.tri(prev[i], peak, prev[(i + 1) % sides]);
  return m.finish();
}

function makeCrystal(kind) {
  const m = model(), snow = kind === 'snow';
  const count = snow ? 3 : 2;
  for (let j = 0; j < count; ++j) {
    const angle = j * 2.33, dx = Math.cos(angle), dz = Math.sin(angle);
    const high = (j === 0 ? 0.58 : j === 1 ? 0.36 : 0.29) * (snow ? 1.12 : 0.79);
    const radius = j === 0 ? 0.118 : 0.088;
    const offset = j === 0 ? 0 : 0.13;
    const sides = 5;
    for (let i = 0; i < sides; ++i) {
      const a = TAU * i / sides + j, b = a + TAU / sides;
      const nx = Math.cos((a + b) * 0.5), nz = Math.sin((a + b) * 0.5);
      const shade = 0.78 + 0.22 * ((i * 3 + j) % 5) / 4;
      const col = [0,0,0,shade];
      function pt(t, y, r, h, top) {
        const lean = offset + y * (j ? 0.36 : 0.105);
        return m.vertex(dx * lean + Math.cos(t) * r, y, dz * lean + Math.sin(t) * r,
          nx, top ? 1.02 : 0.11, nz, top ? [0.24,0.255,0.28,0.77] : col, h, 0.035, 1);
      }
      const v0 = pt(a,-0.045,radius * 0.82,0,false), v1 = pt(b,-0.045,radius * 0.82,0,false);
      const v2 = pt(a,high * 0.7,radius,0.68,false), v3 = pt(b,high * 0.7,radius,0.68,false);
      m.quad(v0,v2,v3,v1);
      m.tri(pt(a,high * 0.7,radius,0.7,true), pt(0,high,0,1,true), pt(b,high * 0.7,radius,0.7,true));
    }
  }
  return m.finish();
}

function makeFlower(kind) {
  const m = model();
  const h = kind === 'town' ? 0.47 : 0.64;
  const stem = kind === 'chocolate' ? [0.27,0.095,0.031,0.04] : LEAF;
  // Three-sided, tapered stem.
  const lo = [], hi = [];
  for (let i = 0; i < 3; ++i) {
    const a = i * TAU / 3, x = Math.cos(a), z = Math.sin(a);
    lo.push(m.vertex(x * 0.029,-0.044,z * 0.029,x,0,z,stem,0,0.85,0.15));
    hi.push(m.vertex(x * 0.017 + 0.05,h,z * 0.017,x,0.2,z,stem,0.83,0.85,0.15));
  }
  for (let i = 0; i < 3; ++i) m.quad(lo[i],hi[i],hi[(i+1)%3],lo[(i+1)%3]);
  blade(m,0.6,0,0.32,0.137,0.26,0.03,stem,stem,0.69,0.16);
  blade(m,3.6,0,0.41,0.127,0.24,-0.04,stem,stem,0.69,0.16);
  // Plump, folded petals, with their whole head tilted slightly off-axis.
  const petals = 5;
  const center = m.vertex(0.05,h + 0.082,0,0,1,0,GOLD,1,0.85,0.76);
  const rim = [];
  for (let i = 0; i < petals; ++i) {
    const a = i * TAU / petals, x = Math.cos(a), z = Math.sin(a);
    function petal(r,w,y,c,up) {
      return m.vertex(0.05 + x*r-z*w,h+y+0.22*x*r,z*r+x*w,
        x * 0.49-z*w*3,up,z*0.49+x*w*3,c,0.92,0.85,0.51);
    }
    const a0 = petal(0.026,0,0,TINT,0.96);
    const b = petal(0.142,-0.09,0.026,TINT,0.88);
    const c = petal(0.242,-0.036,0.065,[0.155,0.132,0.12,0.89],0.79);
    const d = petal(0.231,0.045,0.066,[0.155,0.132,0.12,0.89],0.79);
    const e = petal(0.13,0.091,0.02,TINT,0.88);
    const f = petal(0.136,0,0.076,TINT,1.32);
    m.tri(a0,f,b); m.tri(b,f,c); m.tri(c,f,d); m.tri(d,f,e); m.tri(e,f,a0);
    rim.push(petal(0.087,0,0.048,GOLD,1.1));
  }
  for (let i = 0; i < petals; ++i) m.tri(center,rim[(i+1)%petals],rim[i]);
  return m.finish();
}

function makeSprinkles(kind) {
  const m = model();
  // Three little solid sugar rods with bevel-like coloured ends.
  for (let j = 0; j < 3; ++j) {
    const a = 0.37 + j * 2.07, dx = Math.cos(a), dz = Math.sin(a);
    const ox = Math.cos(j * 2.4) * 0.15, oz = Math.sin(j * 2.4) * 0.15;
    const c = j === 0 ? TINT : j === 1 ? (kind === 'chocolate' ? GOLD : MILK) : [0.16,0.046,0.071,0.66];
    const ends = [[],[]];
    for (let k = 0; k < 2; ++k) for (let i = 0; i < 4; ++i) {
      const t = i * TAU / 4 + 0.785, u = Math.cos(t), v = Math.sin(t);
      const l = (k - 0.5) * (0.207 + 0.028 * j);
      ends[k].push(m.vertex(ox+dx*l-dz*u*0.052,0.049+v*0.055+0.016*k,oz+dz*l+dx*u*0.052,
        -dz*u+dx*(k-0.5),v,dx*u+dz*(k-0.5),c,0.48+v*0.34,0,0.83));
    }
    for (let i = 0; i < 4; ++i) m.quad(ends[0][i],ends[1][i],ends[1][(i+1)%4],ends[0][(i+1)%4]);
    for (const r of ends) m.quad(r[0],r[1],r[2],r[3]);
  }
  return m.finish();
}

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uCut;
  uniform vec3 uSun;
  uniform vec3 uSunColor;
  attribute vec4 iRoot;
  attribute vec4 iFrame;
  attribute vec4 iCandy;
  attribute vec4 aPaint;
  attribute vec3 aDetail;
  varying vec3 vCandy;
  #include <fog_pars_vertex>

  void main() {
    vec3 root = iRoot.xyz;
    vec3 eye = cameraPosition - root;
    float dist = length(eye);
    vec3 viewDir = eye / max(dist, 0.001);
    float fade = 1.0 - smoothstep(0.69, 1.0, dist / max(0.001, iCandy.w * uCut));
    // Terrain-local orthonormal frame, followed by random spin about the normal.
    vec3 up = vec3(iFrame.x, sqrt(max(0.001, 1.0-dot(iFrame.xy,iFrame.xy))), iFrame.y);
    vec3 side = normalize(vec3(up.y, -up.x, 0.0));
    vec3 front = cross(side, up);
    float cs = cos(iFrame.z), sn = sin(iFrame.z);
    vec3 X = side * cs + front * sn;
    vec3 Z = front * cs - side * sn;
    vec3 P = X * position.x + up * position.y + Z * position.z;
    float h = max(position.y, 0.0);
    float phase = dot(root.xz, vec2(0.137, 0.083));
    float wave = sin(phase - 1.32*uTime) + 0.43*sin(dot(root.xz,vec2(-0.085,0.191)) - 0.81*uTime);
    float flutter = sin(dot(root.xz,vec2(0.87,-0.61)) + iFrame.z + 3.8*uTime + h*2.1);
    float movement = aDetail.y * h*h;
    vec3 wind = vec3(0.19*wave + 0.056*flutter, 0.0, 0.083*wave - 0.064*flutter);
    P += wind * movement + X * (h * iFrame.w);
    P -= up * (0.026 * abs(wave) * movement);
    vec3 world = root + P * (iRoot.w * fade);
    vec3 N = normalize(X * normal.x + up * normal.y + Z * normal.z - wind * (0.55 * aDetail.y * h));
    float rise = aDetail.x;
    float ndl = dot(N, uSun);
    float wrap = clamp(0.47 + 0.53 * ndl, 0.0, 1.0);
    float sky = clamp(0.5 + 0.5*N.y, 0.0, 1.0);
    float ao = mix(0.38, 1.04, smoothstep(0.0, 0.84, rise));
    vec3 base = iCandy.rgb * aPaint.w + aPaint.rgb;
    vec3 ambientLight = mix(vec3(0.42,0.33,0.35),vec3(0.66,0.735,0.83),sky);
    vec3 lit = base * (ambientLight + uSunColor * (0.58*wrap + 0.085)) * ao;
    // Warm sugar translucency when the player looks into a low sun.
    float through = max(dot(-viewDir, uSun), 0.0);
    through *= through;
    through *= through;
    lit += base * uSunColor * (0.36*through*rise*(0.35 + aDetail.y));
    // Narrow glints on crystal facets and broad satin highlights on fondant.
    vec3 halfway = uSun + viewDir;
    halfway *= inversesqrt(max(dot(halfway,halfway), 0.0001));
    float spec = max(dot(N,halfway),0.0);
    float s2 = spec*spec, s4 = s2*s2, s8 = s4*s4;
    float s16 = s8*s8, s32 = s16*s16;
    float gloss = aDetail.z;
    lit += uSunColor * gloss * ao * (0.19*s8 + gloss*(0.48*s32 + 0.55*s32*s32));
    vCandy = max(lit, vec3(0.0));
    vec4 mvPosition = viewMatrix * vec4(world,1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vCandy;
  #include <fog_pars_fragment>
  void main() {
    gl_FragColor = vec4(vCandy, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

function colourTables(kind, palette) {
  const ground = new THREE.Color(palette.ground);
  const patches = palette.patches.map(c => new THREE.Color(c));
  const accents = palette.tint.length ? palette.tint.map(c => new THREE.Color(c)) : patches;
  const schemes = {
    meadow: [[0x66b94b,0x98dc60,0xb6e777,0x49bc8a],[0xfff1c0,0xffccd7,0xfaf8df],[0x8ce5dd,0xffeca5,0xffa6cb]],
    snow: [[0x92c9df,0xc4e3ef,0x9ed9db,0xe4f1ff],[0xe8f8ff,0xcbdffb,0xfff5fa],[0xb1eaff,0xe7faff,0xa8ccff]],
    chocolate: [[0x9e502b,0xc78239,0x754025,0xe4a74c],[0xe5ac69,0xa95e30,0xf1cd86],[0xf8c36b,0xb16c3e,0xffdb96]],
    town: [[0x64bb67,0x94cd57,0x69c999,0xb0db78],[0xffe1cb,0xffbbdf,0xfff0bb],[0xffb2a0,0xf8d679,0x7be3da]],
    cloud: [[0xe8a9ed,0x99d9ed,0xffbbdc,0xbab1f9],[0xffdaed,0xe0ceff,0xc6efff],[0xf3d4fa,0xbdecfa,0xffccdc]]
  };
  const scheme = schemes[kind] || schemes.meadow;
  const table = new Float32Array(5 * 256 * 3);
  const temp = new THREE.Color();
  for (let type = 0; type < 5; ++type) {
    let ramp;
    if (type === 0) ramp = scheme[0].map((hex,i) => new THREE.Color(hex).lerp(patches[i % patches.length] || ground,0.23).lerp(ground,0.07));
    else if (type === 1) ramp = scheme[1].map((hex,i) => new THREE.Color(hex).lerp(accents[i % accents.length] || ground,kind === 'snow' ? 0.035 : 0.13));
    else if (type === 2) ramp = scheme[2].map(hex => new THREE.Color(hex));
    else ramp = kind === 'snow' ? [new THREE.Color(0xf9e9ee),new THREE.Color(0xc2e9fa),new THREE.Color(0xe1d5ff)] : accents;
    if (!ramp.length) ramp = [ground];
    for (let i = 0; i < 256; ++i) {
      const u = i / 255 * (ramp.length - 1), k = Math.floor(u);
      temp.copy(ramp[k]).lerp(ramp[Math.min(k+1,ramp.length-1)],smooth(u-k));
      temp.toArray(table,(type * 256 + i) * 3);
    }
  }
  return table;
}

// Discrete distance-to-ribbon field. Stamping the samples once is substantially
// cheaper than querying road segments for every blade. The blocked mask remains
// authoritative, including for bridges, junctions and overlapping ribbons.
function roadField(size, road) {
  const n = Math.ceil(size / GRID) + 1, half = size * 0.5;
  const field = new Float32Array(n * n);
  field.fill(160);
  for (let k = 0; k + 3 < road.length; k += 4) {
    const x = road[k] + half, z = road[k+2] + half, w = road[k+3];
    const r = 117 + w, r2 = r*r;
    const x0 = Math.max(0,Math.ceil((x-r)/GRID)), x1 = Math.min(n-1,Math.floor((x+r)/GRID));
    const z0 = Math.max(0,Math.ceil((z-r)/GRID)), z1 = Math.min(n-1,Math.floor((z+r)/GRID));
    for (let j = z0; j <= z1; ++j) {
      const dz = j*GRID-z, dz2 = dz*dz;
      for (let i = x0, id = j*n+x0; i <= x1; ++i, ++id) {
        const dx = i*GRID-x, d2 = dx*dx+dz2;
        if (d2 >= r2) continue;
        const old = field[id] + w;
        if (old > 0 && d2 < old*old) field[id] = Math.sqrt(d2)-w;
      }
    }
  }
  return {n,field};
}

// An unbiased, bounded reservoir prevents huge or very convoluted tracks from
// exceeding the build-time mask-query budget. Occupancy is evaluated afterwards.
function scatter(size, road, kind, random, clumps, drifts) {
  const {n,field} = roadField(size,road);
  const half = size*0.5, out = new Float32Array(MAX_CANDIDATES*5);
  let seen = 0;
  const amount = kind === 'town' ? 0.48 : kind === 'snow' ? 0.84 : 1;
  for (let j=0; j<n-1; ++j) for (let i=0; i<n-1; ++i) {
    const id = j*n+i;
    const a=field[id], b=field[id+1], c=field[id+n], d=field[id+n+1];
    const near = Math.min(a,b,c,d), far = Math.max(a,b,c,d);
    if (near > 110 || far < 1.35) continue;
    const x0=i*GRID-half, z0=j*GRID-half;
    const res = near < 12 ? 12 : near < 47 ? 8 : 4;
    const area = GRID*GRID/(res*res);
    for (let iz=0; iz<res; ++iz) for (let ix=0; ix<res; ++ix) {
      const u=(ix+0.08+0.84*random())/res, v=(iz+0.08+0.84*random())/res;
      const x=x0+u*GRID, z=z0+v*GRID;
      if (x>half-1.4 || z>half-1.4 || x<1.4-half || z<1.4-half) continue;
      const edge = mix(mix(a,b,u),mix(c,d,u),v)-0.36;
      if (edge<1.35 || edge>110) continue;
      const clump=clumps(x,z), drift=drifts(x,z);
      const richness=0.21+1.31*smooth(clamp((clump*0.68+drift*0.32-0.16)/0.68,0,1));
      const verge=1-smooth(clamp((edge-3.5)/10.5,0,1));
      const meadow=1-smooth(clamp((edge-34)/33,0,1));
      const tail=1-smooth(clamp((edge-66)/44,0,1));
      const density=(1.49*verge+0.395*meadow+0.076*tail)*amount*richness*DENSITY;
      if (random()>=density*area) continue;
      ++seen;
      let slot=seen-1;
      if (slot>=MAX_CANDIDATES) slot=Math.floor(random()*seen);
      if (slot>=MAX_CANDIDATES) continue;
      const k=slot*5;
      out[k]=x; out[k+1]=z; out[k+2]=edge; out[k+3]=clump; out[k+4]=drift;
    }
  }
  return out.subarray(0,Math.min(seen,MAX_CANDIDATES)*5);
}

function chooseType(kind, r, drift, clump) {
  const flowers=smooth(clamp((drift-0.26)*2.1,0,1));
  const patch=smooth(clamp((clump-0.37)*2.5,0,1));
  if (kind === 'snow') return r<0.51 ? 0 : r<0.79+0.08*patch ? 2 : r<0.972 ? 1 : 3;
  if (kind === 'cloud') return r<0.40 ? 0 : r<0.79 ? 1 : r<0.86 ? 2 : r<0.97 ? 3 : 4;
  if (kind === 'town') return r<0.49 ? 0 : r<0.56 ? 1 : r<0.59 ? 2 : r<0.84 ? 3 : 4;
  if (kind === 'chocolate') return r<0.68 ? 0 : r<0.83 ? 1 : r<0.88 ? 2 : r<0.92 ? 3 : 4;
  if (r < 0.041+0.142*flowers*patch) return 3;
  if (r < 0.10+0.142*flowers*patch) return 1;
  if (r < 0.145+0.142*flowers*patch) return 2;
  if (r < 0.206+0.142*flowers*patch) return 4;
  return 0;
}

export function buildGroundCover(opts) {
  const {size,height,blocked,road,palette,kind,quality,sunDir,sunColor,fogColor}=opts;
  const seed=opts.seed>>>0, medium=quality==='medium';
  const group=new THREE.Group();
  group.name='Sugar gardens';
  const random=randomStream(seed^0x8b4513), noiseRandom=randomStream(seed^0x7632f4a1);
  const clumps=noiseField(size,4.9,noiseRandom);
  const drifts=noiseField(size,24,noiseRandom);
  const colours=noiseField(size,38,noiseRandom);
  const candidates=scatter(size,road,kind,random,clumps,drifts);
  const count=candidates.length/5;
  const table=colourTables(kind,palette);
  const records=new Float32Array(count*STRIDE);
  const species=new Uint8Array(count), totals=new Uint32Array(5);
  const cellMap=new Map(), cells=[];
  const across=Math.ceil(size/CELL)+1;
  const keep=randomStream(seed^0xbad00bad);
  const radiusByType=[1.42,0.87,0.99,1.18,0.65];
  const radii=new Float32Array(count);
  let used=0;
  const epsilon=0.39, slopeLimit=Math.cos(40*Math.PI/180);
  for (let i=0; i<count; ++i) {
    const k=i*5, x=candidates[k], z=candidates[k+1], edge=candidates[k+2];
    const clump=candidates[k+3], drift=candidates[k+4];
    // Independent per-candidate stream: medium is a stable subset of high.
    const retained=keep();
    if (medium && retained>=0.60) continue;
    if (blocked(x,z)) continue;
    // Four diagonal probes provide a ~1 m clearance around the placement.
    // The separate ribbon distance test protects narrow road verges as well.
    const pad=1.04;
    if (blocked(x-pad,z-pad)||blocked(x+pad,z-pad)||blocked(x-pad,z+pad)||blocked(x+pad,z+pad)) continue;
    const y=height(x,z);
    const dx=height(x-epsilon,z)-height(x+epsilon,z);
    const dz=height(x,z-epsilon)-height(x,z+epsilon);
    const inv=1/Math.sqrt(dx*dx+dz*dz+4*epsilon*epsilon);
    if (2*epsilon*inv<slopeLimit || !Number.isFinite(y+inv)) continue;
    const rng=randomStream((seed ^ Math.imul(i+1,0x9e3779b1))>>>0);
    let type=chooseType(kind,rng(),drift,clump);
    if (edge<4.7 && type===3) type=rng()<0.69 ? 0 : 4;
    const shade=clamp(0.56*colours(x,z)+0.29*drift+0.15*clump+(rng()-0.5)*(type===0?0.19:0.38),0,1);
    const ci=(type*256+Math.floor(shade*255))*3;
    const brightness=(0.83+0.31*rng())*(0.95+0.10*clump);
    let scale=SIZE*(0.68+0.66*rng())*(0.84+0.28*clump);
    if (type===0) scale*=kind==='town'?0.77:kind==='cloud'?1.14:1.07;
    if (type===1) scale*=kind==='cloud'?1.34:1.05;
    if (type===3) scale*=1.07;
    if (edge<7.5) {
      const open=smooth(clamp((edge-4.5)/3,0,1));
      scale*=mix(0.51,1,open);
      if (edge<4.5) scale=Math.min(scale,type===4?0.94:0.49);
    }
    // Continuous per-instance LOD: short-lived small items, long-lived silhouette
    // tufts, varied fade bands instead of hard density rings or prefix popping.
    const rank=rng();
    const range=type===0 ? 44+76*rank : type===1 ? 38+55*rank : type===2 ? 32+57*rank : type===3 ? 39+65*rank : 22+33*rank;
    const o=used*STRIDE;
    records[o]=x; records[o+1]=y-0.008; records[o+2]=z; records[o+3]=scale;
    records[o+4]=dx*inv; records[o+5]=dz*inv; records[o+6]=rng()*TAU;
    records[o+7]=(rng()-0.5)*(type===0?0.39:type===3?0.23:0.105);
    records[o+8]=table[ci]*brightness; records[o+9]=table[ci+1]*brightness; records[o+10]=table[ci+2]*brightness;
    records[o+11]=range;
    species[used]=type; ++totals[type];
    const radius=radiusByType[type]*scale+0.09;
    radii[used]=radius;
    const key=Math.floor((x+size*0.5)/CELL)+across*Math.floor((z+size*0.5)/CELL);
    let cell=cellMap.get(key);
    if (!cell) {
      cell={ids:[],minX:Infinity,minY:Infinity,minZ:Infinity,maxX:-Infinity,maxY:-Infinity,maxZ:-Infinity,range:0,sphere:new THREE.Sphere()};
      cellMap.set(key,cell); cells.push(cell);
    }
    cell.ids.push(used++);
    cell.minX=Math.min(cell.minX,x-radius); cell.maxX=Math.max(cell.maxX,x+radius);
    cell.minY=Math.min(cell.minY,y-radius); cell.maxY=Math.max(cell.maxY,y+radius);
    cell.minZ=Math.min(cell.minZ,z-radius); cell.maxZ=Math.max(cell.maxZ,z+radius);
    cell.range=Math.max(cell.range,range);
  }
  for (const cell of cells) {
    cell.ids=new Uint32Array(cell.ids);
    cell.sphere.center.set((cell.minX+cell.maxX)*0.5,(cell.minY+cell.maxY)*0.5,(cell.minZ+cell.maxZ)*0.5);
    cell.sphere.radius=0.5*Math.hypot(cell.maxX-cell.minX,cell.maxY-cell.minY,cell.maxZ-cell.minZ);
  }
  cellMap.clear();

  const uniforms=THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
  uniforms.fogColor.value.set(fogColor);
  uniforms.uTime={value:0}; uniforms.uCut={value:1};
  uniforms.uSun={value:sunDir.clone().normalize()};
  uniforms.uSunColor={value:new THREE.Color(sunColor)};
  const material=new THREE.ShaderMaterial({
    name:'Sugar gardens / satin and spun sugar', uniforms, vertexShader, fragmentShader,
    fog:true, side:THREE.DoubleSide, transparent:false, depthTest:true, depthWrite:true,
    toneMapped:true, precision:'highp'
  });
  const constructors=[makeTuft,makeKiss,makeCrystal,makeFlower,makeSprinkles];
  const labels=['Marzipan blades','Piped fondant','Sugar crystals','Candy blossoms','Jimmies'];
  const batches=[], costs=new Uint16Array(5);
  const budget=medium?142000:TRI_BUDGET;
  for (let t=0;t<5;++t) {
    if (!totals[t]) { batches.push(null); continue; }
    const geometry=constructors[t](kind);
    costs[t]=geometry.index.count/3;
    const capacity=Math.min(totals[t],Math.floor(budget/costs[t]));
    const data=new Float32Array(capacity*STRIDE);
    const stream=new THREE.InstancedInterleavedBuffer(data,STRIDE,1);
    stream.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('iRoot',new THREE.InterleavedBufferAttribute(stream,4,0));
    geometry.setAttribute('iFrame',new THREE.InterleavedBufferAttribute(stream,4,4));
    geometry.setAttribute('iCandy',new THREE.InterleavedBufferAttribute(stream,4,8));
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name=labels[t]; mesh.castShadow=false; mesh.receiveShadow=false;
    mesh.matrixAutoUpdate=false; mesh.visible=false; mesh.frustumCulled=true;
    // Dynamic bounds are assigned in update; shader positions are world-space.
    mesh.raycast=()=>{};
    group.add(mesh);
    batches.push({mesh,geometry,data,stream,written:0});
  }

  const cameraPos=new THREE.Vector3(), matrix=new THREE.Matrix4(), frustum=new THREE.Frustum();
  const heads=new Int32Array(BINS), next=new Int32Array(used), binCosts=new Uint32Array(BINS);
  const stats={instances:used,cells:cells.length,visibleInstances:0,triangles:0,drawCalls:0,rangeScale:1};
  group.userData.groundCover=stats;
  let disposed=false;

  function update(t,camera) {
    if (disposed) return;
    uniforms.uTime.value=t;
    camera.updateWorldMatrix(true,false);
    cameraPos.setFromMatrixPosition(camera.matrixWorld);
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(matrix,camera.coordinateSystem);
    const planes=frustum.planes, cx=cameraPos.x, cy=cameraPos.y, cz=cameraPos.z;
    heads.fill(-1); binCosts.fill(0);
    let requested=0;
    for (let c=0;c<cells.length;++c) {
      const cell=cells[c], sphere=cell.sphere;
      const far=cell.range+sphere.radius;
      if (sphere.center.distanceToSquared(cameraPos)>far*far || !frustum.intersectsSphere(sphere)) continue;
      const ids=cell.ids;
      for (let j=0;j<ids.length;++j) {
        const id=ids[j], k=id*STRIDE;
        const x=records[k], y=records[k+1], z=records[k+2];
        const dx=x-cx, dy=y-cy, dz=z-cz;
        const d2=dx*dx+dy*dy+dz*dz, range=records[k+11];
        if (d2>=range*range) continue;
        const r=radii[id];
        let visible=true;
        for (let p=0;p<6;++p) {
          const plane=planes[p], normal=plane.normal;
          if (normal.x*x+normal.y*y+normal.z*z+plane.constant < -r) { visible=false; break; }
        }
        if (!visible) continue;
        const b=Math.min(BINS-1,Math.floor(Math.sqrt(d2)/range*BINS));
        next[id]=heads[b]; heads[b]=id;
        const cost=costs[species[id]];
        binCosts[b]+=cost; requested+=cost;
      }
    }
    // Quantile budget guard. Normally the authored range distribution fits as-is.
    // If a particularly dense junction fills the screen, move every fade envelope
    // inward together. No item at the selected cutoff has nonzero projected area.
    let limit=BINS, triangles=requested;
    if (requested>budget) {
      triangles=0; limit=0;
      while (limit<BINS && triangles+binCosts[limit]<=budget) triangles+=binCosts[limit++];
    }
    uniforms.uCut.value=limit/BINS;
    for (const batch of batches) if (batch) batch.written=0;
    let visibleCount=0;
    for (let b=0;b<limit;++b) {
      for (let id=heads[b];id!==-1;id=next[id]) {
        const batch=batches[species[id]], dst=batch.data;
        const o=batch.written*STRIDE, k=id*STRIDE;
        dst[o]=records[k]; dst[o+1]=records[k+1]; dst[o+2]=records[k+2]; dst[o+3]=records[k+3];
        dst[o+4]=records[k+4]; dst[o+5]=records[k+5]; dst[o+6]=records[k+6]; dst[o+7]=records[k+7];
        dst[o+8]=records[k+8]; dst[o+9]=records[k+9]; dst[o+10]=records[k+10]; dst[o+11]=records[k+11];
        ++batch.written; ++visibleCount;
      }
    }
    let draws=0;
    for (const batch of batches) {
      if (!batch) continue;
      const n=batch.written;
      batch.geometry.instanceCount=n;
      batch.mesh.visible=n!==0;
      if (!n) continue;
      ++draws;
      batch.stream.clearUpdateRanges();
      batch.stream.addUpdateRange(0,n*STRIDE);
      batch.stream.needsUpdate=true;
      batch.geometry.boundingSphere.center.copy(cameraPos);
      batch.geometry.boundingSphere.radius=120*uniforms.uCut.value+4;
    }
    stats.visibleInstances=visibleCount; stats.triangles=triangles;
    stats.drawCalls=draws; stats.rangeScale=uniforms.uCut.value;
  }

  group.userData.dispose=()=>{
    if (disposed) return;
    disposed=true;
    for (const batch of batches) if (batch) batch.geometry.dispose();
    material.dispose();
    group.clear();
    cells.length=0; batches.length=0;
  };
  return {group,update};
}
