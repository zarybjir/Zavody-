import * as THREE from 'three';

// THE SUN-KILN OF CACAO
// All architectural dimensions are metres. Architectural X points to the
// driver's left; Z follows the road. The road itself owns the centre datum.

const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a + (b - a) * t;
const V = THREE.Vector3;

// Surface families. The same atlas of procedural signals is shared by all
// of them, but the interpretation, relief and lighting differ considerably.
const BLOCK = 0;
const GLYPH = 1;
const FUDGE = 2;
const WAFER = 3;
const GOLD = 4;
const CREAM = 5;
const CANDY = 6;
const GLASS = 7;
const LIGHT = 8;
const RIVER = 9;
const FALL_Z = 10;
const FIRE = 11;
const PAINT = 12;
const SUN = 13;
const FALL_X = 14;

const cocoa = 0x713324;
const bitter = 0x3d1c26;
const black = 0x261628;
const milk = 0xa95430;
const caramel = 0xd77a35;
const cookie = 0xe7a459;
const brass = 0xdd8529;
const gold = 0xffbf45;
const cream = 0xffe6b6;
const cherry = 0xd92536;
const obsidian = 0x30223f;
const amber = 0xff8011;
const lemon = 0xffdf67;

function sequence(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Periodic value noise. No browser image APIs, shader hash precision issues,
// upload-time colour conversions or external texture requests.
function confectionNoise(low) {
  const n = low ? 128 : 256;
  const data = new Uint8Array(n * n * 4);
  const rand = sequence(0x51ab4c23);
  const grids = [4, 8, 16, 32, 64, 128].map(size => {
    const a = new Float32Array(size * size);
    for (let i = 0; i < a.length; i++) a[i] = rand();
    return { a, size };
  });
  function sample(g, x, y) {
    const { a, size } = g;
    x *= size; y *= size;
    const i = Math.floor(x), j = Math.floor(y);
    const u = x - i, v = y - j;
    const f = u * u * (3 - 2 * u), h = v * v * (3 - 2 * v);
    const i1 = (i + 1) % size, j1 = (j + 1) % size;
    return mix(mix(a[j * size + i], a[j * size + i1], f),
      mix(a[j1 * size + i], a[j1 * size + i1], f), h);
  }
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x / n, v = y / n;
      const k = (y * n + x) * 4;
      const a = sample(grids[0], u, v);
      const b = sample(grids[1], u, v);
      const c = sample(grids[2], u, v);
      const d = sample(grids[3], u, v);
      const e = sample(grids[4], u, v);
      const f = sample(grids[5], u, v);
      const cloud = a * .42 + b * .26 + c * .17 + d * .1 + e * .05;
      if (low) {
        const mortar = Math.min(u, 1 - u, v, 1 - v);
        const bevel = clamp(mortar * 38, 0, 1);
        const value = clamp(174 + cloud * 72 + f * 12 - 65 * (1 - bevel), 0, 255);
        data[k] = value; data[k + 1] = value; data[k + 2] = value;
      } else {
        data[k] = 255 * cloud;
        data[k + 1] = 255 * (c * .55 + d * .3 + e * .15);
        data[k + 2] = 255 * (e * .55 + f * .45);
      }
      data[k + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  tex.name = low ? 'Kiln / baked biscuit' : 'Kiln / periodic confection noise';
  return tex;
}

const solidVertex = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
attribute vec2 surface;
attribute vec3 tint;
uniform float clock;
varying vec3 vP;
varying vec3 vN;
varying vec3 vEye;
varying vec3 vTint;
varying vec2 vSurface;
varying vec3 vWorldN;
void main() {
  vec4 q = vec4(position, 1.0);
  vec3 n = normal;
  #ifdef USE_INSTANCING
    q = instanceMatrix * q;
    n = normalize(mat3(instanceMatrix) * n);
  #endif
  if (abs(surface.x - 11.0) < 0.25) {
    float h = surface.y;
    q.x += h*h*(0.27*sin(clock*4.8 + q.z*1.7 + q.y*1.9)
              + 0.16*sin(clock*7.6 + q.x*2.3));
    q.z += h*h*0.17*cos(clock*5.6 + q.x*1.3);
    q.y += h*h*0.29*sin(clock*6.2 + q.x + q.z);
  }
  vec4 mvPosition = modelViewMatrix * q;
  vP = q.xyz;
  vN = n;
  vWorldN = mat3(modelMatrix) * n;
  vEye = -mvPosition.xyz * mat3(modelViewMatrix);
  vTint = tint;
  vSurface = surface;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const solidFragment = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform sampler2D noiseMap;
uniform float clock;
uniform float detail;
varying vec3 vP;
varying vec3 vN;
varying vec3 vEye;
varying vec3 vTint;
varying vec2 vSurface;
varying vec3 vWorldN;

float sat(float x) { return clamp(x, 0.0, 1.0); }
float outline(float d, float w, float aa) {
  return 1.0 - smoothstep(w-aa, w+aa, abs(d));
}
float boxDistance(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, vec2(0.0))) + min(max(q.x,q.y),0.0);
}
// A repeating stepped sun, cacao bean, and four stylised nibs.
float seal(vec2 p, float aa) {
  vec2 a = abs(p);
  float diamond = outline(a.x+a.y-0.345,0.025,aa);
  float shell = outline(length(p*vec2(1.65,1.0))-0.171,0.023,aa);
  float splitBean = outline(p.x+0.024*sin(p.y*23.0),0.014,aa)
                    * (1.0-smoothstep(0.105,0.145,a.y));
  float nib = outline(boxDistance(a-vec2(0.31,0.30),vec2(0.057)),0.017,aa);
  float stepLine = outline(max(a.x,a.y)-0.444,0.016,aa);
  return max(max(diamond,shell),max(splitBean,max(nib,stepLine)));
}
vec3 magma(vec2 uv, float fall, float seed) {
  float t = clock;
  vec2 flow = uv;
  flow.y += t * mix(-0.64, 1.70, fall);
  vec3 broad = texture2D(noiseMap,flow*vec2(.105,.052)+seed).rgb;
  flow.x += (broad.r-.5)*1.45 + .085*sin(uv.y*1.7+t*2.1);
  vec3 threads = texture2D(noiseMap,flow*vec2(.25,.075)).rgb;
  vec3 foam = texture2D(noiseMap,flow*vec2(.53,.15)+vec2(0.0,t*.076)).rgb;
  float vein = .51*broad.r+.31*threads.g+.18*foam.g;
  float streak = .5+.5*sin(flow.x*8.1+threads.r*13.0+broad.g*5.0);
  float hot = smoothstep(.29,.69,vein+.075*streak);
  float crust = 1.0-smoothstep(.27,.43,vein);
  vec3 c = mix(vec3(.88,.037,.003),vec3(2.65,.47,.019),hot);
  c = mix(c,vec3(3.6,1.62,.18),smoothstep(.68,.91,hot*foam.g+.2*streak));
  c *= 1.0-.73*crust;
  c += vec3(.56,.16,.015)*pow(streak,8.0)*(.4+hot);
  return c;
}
void main() {
  vec3 p = vP;
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 eye = normalize(vEye);
  vec3 an = abs(n);
  vec2 uv = an.y > max(an.x,an.z) ? p.xz : (an.x > an.z ? p.zy : p.xy);
  float k = vSurface.x;
  float aux = vSurface.y;
  vec3 albedo = vTint;
  vec3 emission = vec3(0.0);
  float height = 0.0;
  float gloss = .23;
  float metal = 0.0;
  float cavity = 1.0;
  float direct = 0.0;
  float pix = max(length(fwidth(uv)),.0001);
  vec3 coarse = texture2D(noiseMap,uv*.085).rgb;
  vec3 fine = texture2D(noiseMap,uv*.41).rgb;
  float grain = (fine.b-.5);
  float micro = (coarse.r-.5)*.25+grain*.065;
  if (k < 1.5) {
    bool carved = k > .5;
    vec2 scale = carved ? vec2(2.12,1.95) : vec2(3.05,1.49);
    vec2 tile = uv/scale;
    if (!carved) tile.x += .5*mod(floor(tile.y),2.0);
    vec2 cell = fract(tile)-.5;
    vec2 edge = (.5-abs(cell))*scale;
    float d = min(edge.x,edge.y);
    float aa = min(.08,pix*.43+.004);
    float mortar = smoothstep(.018,.058+aa,d);
    float roundEdge = smoothstep(.024,.145,d);
    float tileNoise = texture2D(noiseMap,(floor(tile)+.5)/32.0).g;
    float glaze = outline(d-.104,.013,aa);
    height = .074*roundEdge + .012*coarse.g + .005*grain;
    cavity = (.36+.64*mortar)*(.81+.19*roundEdge);
    albedo *= .77+.44*tileNoise+micro;
    albedo += vec3(.052,.019,.007)*glaze;
    if (carved) {
      float rune = seal(cell,min(.07,pix*.27+.003));
      float fade = 1.0-smoothstep(.12,.57,pix);
      rune *= fade;
      height -= .047*rune;
      albedo = mix(albedo,vec3(.68,.255,.041),rune*.74);
      emission += vec3(.14,.028,.002)*rune;
      gloss += .25*rune;
    }
  } else if (k < 2.5) {
    float swirl = sin(uv.y*3.6+coarse.r*18.0+fine.r*3.0);
    albedo *= .97+micro+.044*swirl;
    height = .022*coarse.r+.008*fine.g;
    gloss = .54;
  } else if (k < 3.5) {
    float curl = coarse.r*13.0+coarse.g*2.7;
    float rings = sin(uv.y*19.0+curl+sin(uv.x*1.5));
    float pores = smoothstep(.67,.83,fine.b);
    float toast = .5+.5*sin(uv.y*6.0+curl*.38);
    albedo *= .79+.19*toast+.075*rings+.22*coarse.g-.28*pores;
    height = .012*rings+.021*coarse.r-.018*pores;
    gloss = .13;
  } else if (k < 4.5) {
    float brush = texture2D(noiseMap,uv*vec2(.11,2.1)).b;
    float etched = outline(fract(uv.y*2.5)-.5,.035,min(.09,pix));
    albedo *= .85+.23*brush+.095*coarse.r-.09*etched;
    height = .004*brush-.005*etched;
    metal = .83;
    gloss = .94;
  } else if (k < 5.5) {
    float toast = smoothstep(.48,.72,coarse.r+.14*grain);
    albedo = mix(albedo,vec3(.76,.29,.073),toast*.56);
    height = .023*coarse.g+.009*grain;
    gloss = .21;
  } else if (k < 6.5) {
    float stripe = sin((uv.x+uv.y*.58)*8.2+coarse.r*.8);
    albedo *= .93+micro;
    albedo = mix(albedo,vec3(1.0,.65,.38),.33*smoothstep(.78,.94,stripe));
    height = .008*stripe;
    gloss = 1.0;
  } else if (k < 7.5) {
    float crack = outline(coarse.g-.51,.017,.012);
    albedo *= .66+coarse.r*.79;
    emission = vec3(.23,.02,.008)*crack;
    gloss = .95;
    metal = .33;
    height = .007*fine.g;
  } else if (k < 8.5) {
    direct = 1.0;
    emission = vTint*(1.77+.24*coarse.g+.085*sin(clock*3.0+p.y*2.2));
  } else if (k < 10.5 || k > 13.5) {
    direct = 1.0;
    bool pool = k < 9.5;
    vec2 lavaUV = pool ? vec2(abs(p.x)*1.22,p.z) :
                  (k > 13.5 ? p.zy : p.xy);
    emission = magma(lavaUV,pool?0.0:1.0,aux);
    if (pool) {
      float bank = smoothstep(10.1,10.75,abs(p.x));
      emission *= .75+.25*bank;
    }
  } else if (k < 11.5) {
    direct = 1.0;
    float h = sat(aux);
    float flicker = texture2D(noiseMap,vec2(p.x*.36+p.z*.19,p.y*.23-clock*.68)).g;
    emission = mix(vec3(3.7,2.0,.29),vec3(2.4,.105,.003),sat(h+.43*flicker-.19));
    emission *= 1.12-.38*h+.30*flicker;
  } else if (k < 12.5) {
    albedo *= .89+.18*coarse.g;
    gloss = .46;
    emission = vTint*.18;
  } else {
    direct = 1.0;
    vec2 q = vec2(p.x,p.y-29.3);
    float r = length(q);
    float a = atan(q.y,q.x);
    float rays = .5+.5*cos(16.0*a+clock*.17+coarse.r*2.7);
    float pulse = .5+.5*sin(r*6.5-clock*1.2+coarse.g*3.0);
    emission = mix(vec3(2.2,.18,.009),vec3(3.7,1.68,.24),sat(.70-.09*r+.27*rays+.22*pulse));
  }
  // Perturb a geometric normal directly in architectural space. Use the
  // screen-space surface gradient rather than requiring tangent attributes.
  vec3 px = dFdx(p), py = dFdy(p);
  vec3 rx = cross(py,n), ry = cross(n,px);
  float det = dot(px,rx);
  vec3 gradient = (rx*dFdx(height)+ry*dFdy(height))*sign(det)/max(abs(det),.000001);
  float bumpFade = 1.0-smoothstep(.06,.40,pix);
  vec3 nn = normalize(n-gradient*bumpFade*detail);
  float rim = pow(1.0-sat(dot(nn,eye)),3.0);
  float inside = (1.0-smoothstep(28.7,31.5,abs(p.z)))
               * (1.0-smoothstep(21.6,23.6,abs(p.x)))
               * (1.0-smoothstep(21.9,24.8,p.y));
  float groundAO = .57+.43*smoothstep(-1.5,4.0,p.y);
  float sun = sat(dot(normalize(vWorldN),normalize(vec3(.53,.69,.28))));
  float sky = sat(.50+.50*nn.y);
  vec3 outdoor = mix(vec3(.35,.225,.24),vec3(.74,.72,.84),sky)
               + vec3(1.0,.88,.73)*sun*.96;
  outdoor *= groundAO;
  float floorHeat = exp(-max(p.y-.7,0.0)*.155);
  float nearBank = exp(-abs(abs(p.x)-14.3)*.085);
  float hotWall = exp(-abs(abs(p.x)-21.1)*.44)
                * (1.0-smoothstep(11.0,15.0,abs(p.z)));
  float beat = .95+.05*sin(clock*2.6+p.z*.83+p.x*.51);
  float lamp = exp(-abs(mod(p.z+5.0,10.0)-5.0)*.65);
  vec3 toFire = normalize(vec3((p.x<0.0?-1.0:1.0)*14.3-p.x,-max(p.y,1.0),1.3));
  float under = .33+.67*sat(dot(nn,toFire));
  float heat = (floorHeat*nearBank*(1.2+under*2.1)+hotWall*.86+lamp*.12)*beat;
  vec3 indoor = vec3(.125,.063,.092)+vec3(.085,.047,.029)*sky
              + vec3(1.0,.245,.047)*heat;
  vec3 light = mix(outdoor,indoor,inside);
  vec3 halfVec = normalize(eye+normalize(vec3(.46,.76,.33)));
  float spec = pow(sat(dot(nn,halfVec)),mix(13.0,76.0,gloss));
  float hotSpec = pow(sat(dot(nn,normalize(eye+toFire))),24.0);
  vec3 reflected = mix(vec3(1.0,.86,.68),albedo,metal);
  vec3 sheen = reflected*gloss*(spec*(1.0-inside)*.62+rim*.19);
  sheen += vec3(1.0,.29,.045)*gloss*inside*(hotSpec*.74+rim*.22)*(.35+heat);
  vec3 result = (albedo*light*cavity+sheen)*(1.0-direct)+emission;
  gl_FragColor = vec4(max(result,vec3(0.0)),1.0);
  #include <fog_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const moteVertex = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
attribute vec4 motion;
attribute vec3 tint;
uniform float clock;
varying vec3 vTint;
varying float vAlpha;
varying float vMode;
void main() {
  vec3 p = position;
  float mode = motion.w;
  float phase = fract(motion.x+clock*motion.y);
  float size = motion.z;
  vAlpha = 1.0;
  if (mode < .5) {
    p.y += phase*9.0;
    p.x += sin(phase*8.0+motion.x*41.0)*.48;
    p.z += cos(phase*6.0+motion.x*21.0)*.45;
    vAlpha = sin(phase*3.14159265)*(.74+.26*sin(clock*10.0+motion.x*58.0));
  } else if (mode < 1.5) {
    p.y += phase*12.0;
    p.x += phase*(2.0+sin(motion.x*43.0+phase*4.0));
    p.z += phase*cos(motion.x*21.0+phase*3.0)*1.2;
    size *= .55+phase*1.1;
    vAlpha = sin(phase*3.14159265)*.44;
  } else {
    vAlpha = .60+.05*sin(clock*3.3+motion.x*31.0);
  }
  vec4 mvPosition = modelViewMatrix*vec4(p,1.0);
  gl_Position = projectionMatrix*mvPosition;
  gl_PointSize = clamp(size*780.0/max(1.0,-mvPosition.z),1.0,148.0);
  vTint = tint;
  vMode = mode;
  #include <fog_vertex>
}`;

const moteFragment = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
varying vec3 vTint;
varying float vAlpha;
varying float vMode;
void main() {
  vec2 p = gl_PointCoord*2.0-1.0;
  float r = dot(p,p);
  float a = max(0.0,1.0-r);
  if (vMode < .5) a = a*a;
  else if (vMode < 1.5) a = a*a*(.75+.25*cos(p.x*8.0+p.y*5.0));
  else a = a*a*a;
  gl_FragColor = vec4(vTint,a*vAlpha);
  #include <fog_fragment>
  #ifdef USE_FOG
    gl_FragColor.a *= 1.0-fogFactor;
  #endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function buildHall(root, track, quality) {
  const low = quality === 'low';
  const high = quality === 'high';
  const rand = sequence(0xcacaa117);
  const road = track.main;
  const sample = (s, d = 0) => {
    const p = {};
    road.at(s, d, p);
    return p;
  };
  const origin = sample(191);
  const sn = Math.sin(origin.yaw), cs = Math.cos(origin.yaw);
  const hall = new THREE.Group();
  hall.name = 'Chocolate Volcano | Sun-Kiln of Cacao';
  hall.position.set(origin.x, origin.y, origin.z);
  hall.rotation.y = origin.yaw;
  root.add(hall);

  function local(p) {
    const x = p.x - origin.x, z = p.z - origin.z;
    return [cs*x-sn*z, p.y-origin.y, sn*x+cs*z];
  }
  const frames = [];
  for (let z = -33; z <= 33; z += 2) {
    const s = 191 + z;
    const c = sample(s);
    const w = road.hw[road.index(s)];
    const left = local(sample(s, -w));
    const right = local(sample(s, w));
    const centre = local(c);
    const da = c.yaw-origin.yaw;
    frames.push({ z, w, centre, left, right,
      ux: Math.cos(da), uz: -Math.sin(da),
      top: Math.max(centre[1], left[1], right[1]) });
  }
  function frame(z) {
    const u = clamp((z+33)*.5,0,frames.length-1);
    const i = Math.min(frames.length-2,Math.floor(u));
    const a = frames[i], b = frames[i+1], t = u-i;
    return {
      x: mix(a.centre[0],b.centre[0],t),
      y: mix(a.top,b.top,t),
      z: mix(a.centre[2],b.centre[2],t),
      ux: mix(a.ux,b.ux,t), uz: mix(a.uz,b.uz,t),
      w: mix(a.w,b.w,t)
    };
  }
  function architectural(x,y,z) {
    const f = frame(z);
    // Preserve the architectural aperture even if a road-width sample varies.
    const dx = x + Math.sign(x)*Math.max(0,f.w-9)*clamp(Math.abs(x)/9,0,1);
    return [f.x+dx*f.ux, f.y+y, f.z+dx*f.uz];
  }
  function edgePoint(z, side, excess, height) {
    const s = 191+z;
    const w = road.hw[road.index(s)];
    const a = local(sample(s,-side*w));
    const b = local(sample(s,-side*(w+excess)));
    return [b[0],a[1]+height,b[2]];
  }
  function roadPoint(z, d, lift) {
    const p = local(sample(191+z,d)); p[1] += lift; return p;
  }

  const noiseMap = confectionNoise(low);
  const clock = { value: 0 };
  function shaderMaterial() {
    const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
    uniforms.noiseMap = { value: noiseMap };
    uniforms.clock = clock;
    uniforms.detail = { value: high ? .86 : .62 };
    return new THREE.ShaderMaterial({
      name: 'Kiln | carved chocolate, spun sugar and liquid gold',
      vertexShader: solidVertex, fragmentShader: solidFragment,
      uniforms, fog: true, side: THREE.DoubleSide
    });
  }
  const solidMat = low ? new THREE.MeshBasicMaterial({
    name: 'Kiln | baked portable shading', vertexColors: true,
    map: noiseMap, side: THREE.DoubleSide, fog: true
  }) : shaderMaterial();
  const paintMat = low ? solidMat.clone() : shaderMaterial();
  paintMat.name = 'Kiln | road inlay';
  paintMat.polygonOffset = true;
  paintMat.polygonOffsetFactor = -2;
  paintMat.polygonOffsetUnits = -2;
  const cache = new Map();
  function colour(hex) {
    if (!cache.has(hex)) {
      const c = new THREE.Color(hex);
      cache.set(hex,[c.r,c.g,c.b]);
    }
    return cache.get(hex);
  }

  // Small non-indexed architectural mesh compiler. Geometry is emitted into
  // one opaque batch, one road batch and two reusable instance prototypes.
  function batch(name, template = false) {
    return { name, template, positions: [], normals: [], colours: [],
      surfaces: [], uvs: [], count: 0 };
  }
  const masonry = batch('01 | The terraced sun-kiln');
  const paint = batch('02 | Inlaid road markings');
  const column = batch('03 | Twelve cacao colossi',true);
  const wheel = batch('04 | Geared confection cranes',true);
  let out = masonry;
  let raw = false;
  function point(p) {
    return raw || out.template ? p : architectural(p[0],p[1],p[2]);
  }
  function tri(a,b,c,hex,kind=FUDGE,aux=0) {
    const A = point(a), B = point(b), C = point(c);
    const abx=B[0]-A[0], aby=B[1]-A[1], abz=B[2]-A[2];
    const acx=C[0]-A[0], acy=C[1]-A[1], acz=C[2]-A[2];
    let nx=aby*acz-abz*acy, ny=abz*acx-abx*acz, nz=abx*acy-aby*acx;
    const len = Math.hypot(nx,ny,nz);
    if (len < 1e-7) return;
    nx/=len; ny/=len; nz/=len;
    const col = colour(hex);
    const ax=Math.abs(nx), ay=Math.abs(ny), az=Math.abs(nz);
    const shaderGlow = kind===LIGHT || kind===FIRE || kind===SUN ||
      kind===RIVER || kind===FALL_X || kind===FALL_Z;
    function vertex(p,source) {
      out.positions.push(p[0],p[1],p[2]);
      out.normals.push(nx,ny,nz);
      if (low) {
        const indoor = out.template || (Math.abs(p[0])<22.4 && Math.abs(p[2])<30 && p[1]<23);
        const shade = .67+.22*ny+.10*nx+.055*nz;
        const glow = Math.exp(-Math.max(0,p[1])*.16);
        let r=col[0], g=col[1], b0=col[2];
        if (shaderGlow) {
          const f = 1.25+.16*Math.sin(p[1]*1.97+p[0]*1.5+p[2]*2.6);
          r*=f; g*=f; b0*=f;
        } else if (indoor) {
          r=r*(.50+glow*.98)*shade+.036*glow;
          g=g*(.34+glow*.49)*shade+.009*glow;
          b0=b0*(.39+glow*.22)*shade;
        } else {
          r*=shade*1.24; g*=shade*1.19; b0*=shade*1.23;
        }
        out.colours.push(r,g,b0);
        if (shaderGlow) out.uvs.push(.48,.51);
        else {
          const u = ay>ax && ay>az ? p[0] : (ax>az?p[2]:p[0]);
          const v = ay>ax && ay>az ? p[2] : p[1];
          const f = kind===BLOCK || kind===GLYPH ? 1 : .48;
          out.uvs.push(u*f/2.8,v*f/1.42);
        }
      } else {
        out.colours.push(col[0],col[1],col[2]);
        out.surfaces.push(kind,source[3] === undefined ? aux : source[3]);
      }
    }
    vertex(A,a); vertex(B,b); vertex(C,c);
    out.count++;
  }
  function quad(a,b,c,d,col,k,aux=0) {
    tri(a,b,c,col,k,aux); tri(a,c,d,col,k,aux);
  }
  function cap(ring,col,k,reverse=false) {
    for (let i=1;i<ring.length-1;i++) {
      if (reverse) tri(ring[0],ring[i+1],ring[i],col,k);
      else tri(ring[0],ring[i],ring[i+1],col,k);
    }
  }
  function bridge(a,b,col,k) {
    for (let i=0;i<a.length;i++) {
      const j=(i+1)%a.length;
      quad(a[i],a[j],b[j],b[i],col,k);
    }
  }
  function box(x,y,z,w,h,d,col,k=FUDGE,bevel=0) {
    if (w<=0 || h<=0 || d<=0) return;
    const a=w*.5, b=h*.5, c=d*.5;
    const e=low ? 0 : Math.min(bevel,a*.44,b*.44,c*.44);
    function ring(dy,inset,cut) {
      const X=a-inset, Z=c-inset;
      const q=cut;
      const coords = q>0 ? [
        [-X,-Z+q],[-X,Z-q],[-X+q,Z],[X-q,Z],
        [X,Z-q],[X,-Z+q],[X-q,-Z],[-X+q,-Z]
      ] : [[-X,-Z],[-X,Z],[X,Z],[X,-Z]];
      return coords.map(p=>[x+p[0],y+dy,z+p[1]]);
    }
    if (e>.001) {
      const A=ring(-b,e,.35*e), B=ring(-b+e,0,e);
      const C=ring(b-e,0,e), D=ring(b,e,.35*e);
      cap(A,col,k,true); bridge(A,B,col,k); bridge(B,C,col,k);
      bridge(C,D,col,k); cap(D,col,k);
    } else {
      const A=ring(-b,0,0), B=ring(b,0,0);
      cap(A,col,k,true); bridge(A,B,col,k); cap(B,col,k);
    }
  }
  // Frusta in arbitrary orientations: fluted columns, teeth, chains, rays,
  // spikes, cauldrons and the tapered flames all use the same sweep.
  function tube(a,b,r0,r1,n,col,k=FUDGE,phase=0,ends=true,h0=0,h1=0) {
    const axis=new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    if (axis.lengthSq()<1e-8) return;
    axis.normalize();
    const ref=Math.abs(axis.y)>.91?new V(0,0,1):new V(0,1,0);
    const u=new V().crossVectors(ref,axis).normalize();
    const v=new V().crossVectors(axis,u).normalize();
    const A=[], B=[];
    for (let i=0;i<n;i++) {
      const t=i*TAU/n+phase, co=Math.cos(t), si=Math.sin(t);
      const dx=u.x*co+v.x*si, dy=u.y*co+v.y*si, dz=u.z*co+v.z*si;
      A.push([a[0]+r0*dx,a[1]+r0*dy,a[2]+r0*dz,h0]);
      B.push([b[0]+r1*dx,b[1]+r1*dy,b[2]+r1*dz,h1]);
    }
    bridge(A,B,col,k);
    if (ends && r0>.001) cap(A,col,k,true);
    if (ends && r1>.001) cap(B,col,k);
  }
  function shaft(x,z,y0,y1,r0,r1,n,col,k=FUDGE,phase=0) {
    tube([x,y0,z],[x,y1,z],r0,r1,n,col,k,phase);
  }
  function bar(a,b,r,col,k=GOLD,n=6) {
    tube(a,b,r,r,n,col,k,Math.PI*.25);
  }
  function disc(x,y,z,depth,r,col,k=GOLD,n=16) {
    tube([x,y,z-depth*.5],[x,y,z+depth*.5],r,r,n,col,k);
  }
  function ringZ(x,y,z,r,thickness,depth,n,col,k=GOLD) {
    const A=[],B=[],C=[],D=[];
    for (let i=0;i<n;i++) {
      const t=i*TAU/n, u=Math.cos(t), v=Math.sin(t);
      A.push([x+r*u,y+r*v,z-depth*.5]);
      B.push([x+r*u,y+r*v,z+depth*.5]);
      C.push([x+(r-thickness)*u,y+(r-thickness)*v,z-depth*.5]);
      D.push([x+(r-thickness)*u,y+(r-thickness)*v,z+depth*.5]);
    }
    bridge(A,B,col,k); bridge(D,C,col,k);
    bridge(B,D,col,k); bridge(C,A,col,k);
  }
  function meshGeometry(b) {
    const g=new THREE.BufferGeometry();
    const attr=(name,a,size)=>g.setAttribute(name,new THREE.Float32BufferAttribute(a,size));
    attr('position',b.positions,3); attr('normal',b.normals,3);
    attr(low?'color':'tint',b.colours,3);
    if (low) attr('uv',b.uvs,2); else attr('surface',b.surfaces,2);
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }
  function mount(b,mat) {
    const m=new THREE.Mesh(meshGeometry(b),mat);
    m.name=b.name; m.castShadow=false; m.receiveShadow=false;
    hall.add(m); return m;
  }

  const motes={p:[],c:[],m:[]};
  function mote(x,y,z,size,col,mode,speed) {
    if (low) return;
    const p=architectural(x,y,z);
    motes.p.push(...p); motes.c.push(...colour(col));
    motes.m.push(rand(),speed,size,mode);
  }
  function glow(x,y,z,size,col=0xff6816) {
    mote(x,y,z,size,col,2,0);
  }

  // Continuous road-edge coping, sampled independently from the main masonry.
  // The projecting gold rail is contained in the special 0.3--1.0 m strip.
  function kerbBand(side,z0,z1,x0,x1,y0,y1,col,k) {
    const section=z=>[
      edgePoint(z,side,x0,y0),edgePoint(z,side,x1,y0),
      edgePoint(z,side,x1,y1),edgePoint(z,side,x0,y1)
    ];
    const A=section(z0), B=section(z1);
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      quad(A[i],A[j],B[j],B[i],col,k);
    }
    if(z0===-31) cap(A,col,k,true);
    if(z1===31) cap(B,col,k);
  }
  raw=true;
  for (const side of [-1,1]) {
    for(let z=-31;z<31;z+=2) {
      kerbBand(side,z,z+2,.34,.96,-.46,.62,bitter,GLYPH);
      kerbBand(side,z,z+2,.30,.99,.62,.83,gold,GOLD);
      kerbBand(side,z,z+2,.36,.94,.83,.935,
        ((z+31)/2)%2===0?cherry:cream,((z+31)/2)%2===0?CANDY:CREAM);
      if(!low) kerbBand(side,z,z+2,.305,.35,.32,.43,amber,LIGHT);
    }
  }
  raw=false;

  // A narrow shoulder inlay, deliberately NOT a replacement road surface.
  out=paint; raw=true;
  for(const side of [-1,1]) {
    for(let z=-31;z<31;z+=2) {
      const w0=road.hw[road.index(191+z)];
      const w1=road.hw[road.index(1118+z)];
      const q=(zz,w,offset)=>roadPoint(zz,side*(w-offset),.035);
      quad(q(z,w0,.32),q(z+2,w1,.32),q(z+2,w1,.47),q(z,w0,.47),gold,PAINT);
      if(((z+31)/2)%3===0) {
        const wm=road.hw[road.index(1117+z)];
        const a=q(z,w0,.84), b=q(z+1,wm,1.58), c=q(z+2,w1,.84);
        const d=q(z+1,wm,1.12);
        tri(a,b,d,caramel,PAINT); tri(b,c,d,gold,PAINT);
      }
    }
  }
  raw=false; out=masonry;

  // Sunken raceway. The two streams rise toward the outer lavafalls, so the
  // far bank reads as an incandescent slope rather than a flat orange plane.
  for(const side of [-1,1]) {
    for(let z=-31;z<31;z+=2) {
      const P=(x,y,zz)=>[side*x,y,zz];
      const offsets=[10.32,12.2,15.7,18.5,21.75];
      const levels=[.16,.33,.86,1.52,2.72];
      for(let i=0;i<4;i++) {
        const x0=offsets[i],x1=offsets[i+1];
        const y0=levels[i],y1=levels[i+1];
        const a=.045*Math.sin(z*.83+i), b=.045*Math.sin((z+2)*.83+i);
        quad(P(x0,y0,z),P(x1,y1+a,z),P(x1,y1+b,z+2),P(x0,y0,z+2),
          i%2?0xff7a0b:0xffad20,RIVER,side*.27);
      }
      // Thick structural side wall, with the visible inner face at 21.7 m.
      box(side*23.7,-4.8,z+1,4,54.4,2,bitter,BLOCK);
      if(!low) {
        box(side*21.51,4.18,z+1,.42,1.13,2,cocoa,GLYPH);
        box(side*21.4,4.89,z+1,.57,.21,2,brass,GOLD);
      }
    }
  }

  // Deep footings and four great lower terraces. The middle remains hollow.
  for(const side of [-1,1]) {
    box(side*35.25,-14.0,0,26.5,36.2,51.5,bitter,BLOCK);
    for(let i=0;i<4;i++) {
      const outer=48.6-i*3.4, inner=22.1;
      const z=25.35-i*1.08, y=3.2+i*5.95;
      const cx=side*(outer+inner)*.5;
      box(cx,y+2.95,0,outer-inner,5.9,z*2,i%2?cocoa:milk,BLOCK,.24);
      box(cx,y+4.87,0,outer-inner+.24,1.36,z*2+.35,bitter,GLYPH,.09);
      box(cx,y+5.66,0,outer-inner+.66,.32,z*2+.67,brass,GOLD,.08);
      box(cx,y+5.97,0,outer-inner+.91,.39,z*2+.94,cocoa,FUDGE,.10);
      if(!low) {
        box(cx,y+.36,0,outer-inner+.23,.35,z*2+.24,caramel,WAFER);
        for(let t=-1;t<=1;t+=2) {
          for(let j=0;j<4;j++) {
            const x=side*(24.2+(outer-25.5)*j/3);
            box(x,y+2.43,t*(z+.12),1.22,3.76,.53,cocoa,GLYPH,.13);
            box(x,y+2.45,t*(z+.41),.23,2.87,.16,gold,GOLD);
          }
        }
      }
    }
  }
  // A continuous structural roof, plus a deep dark soffit.
  box(0,24.50,0,46.8,5.4,61.4,cocoa,BLOCK,.18);
  box(0,21.78,0,43.6,.48,59.8,bitter,GLYPH);
  for(let i=0;i<6;i++) {
    const w=36.4-i*4.7, z=21.48-i*2.48, y=27+i*5.75;
    box(0,y+2.78,0,w*2,5.57,z*2,i%2?milk:cocoa,BLOCK,.30);
    box(0,y+4.38,0,w*2+.42,1.62,z*2+.45,bitter,GLYPH,.10);
    box(0,y+5.26,0,w*2+.88,.35,z*2+.89,gold,GOLD,.07);
    box(0,y+5.65,0,w*2+1.19,.47,z*2+1.16,cocoa,FUDGE,.12);
    for(const face of [-1,1]) {
      const count=low?4:8;
      for(let j=0;j<count;j++) {
        const x=mix(-w+1.2,w-1.2,j/(count-1));
        box(x,y+2.12,face*(z+.16),.64,3.02,.52,brass,GOLD,.07);
        box(x,y+2.12,face*(z+.46),.28,2.28,.12,amber,LIGHT);
      }
    }
    if(!low) for(const side of [-1,1]) {
      for(let j=-2;j<=2;j++) {
        box(side*(w+.15),y+2.12,j*z*.36,.5,2.76,1.2,cocoa,GLYPH,.08);
        box(side*(w+.43),y+2.12,j*z*.36,.14,2.12,.36,amber,LIGHT);
      }
    }
  }

  // Chocolate furnace stacks, with terraced marshmallow collars and an
  // actual open-looking glowing throat above the projecting black lip.
  function stack(x,z,base,r,h) {
    const n=low?8:high?16:12;
    shaft(x,z,base-.65,base+h,r*1.15,r*.83,n,bitter,BLOCK);
    for(const f of [.08,.65,.84]) {
      const y=base+h*f;
      shaft(x,z,y,y+.63,r*1.12,r*1.12,n,brass,GOLD);
      if(!low) shaft(x,z,y+.63,y+.93,r*1.06,r*1.06,n,cream,CREAM);
    }
    shaft(x,z,base+h-.68,base+h+.32,r*1.08,r*1.20,n,obsidian,GLASS);
    shaft(x,z,base+h+.32,base+h+.51,r*1.18,r*1.18,n,gold,GOLD);
    shaft(x,z,base+h+.52,base+h+.58,r*.94,r*.94,n,amber,LIGHT);
    for(let j=0;j<(low?3:6);j++) {
      const a=TAU*j/(low?3:6);
      const dx=Math.cos(a)*r*.91, dz=Math.sin(a)*r*.91;
      bar([x+dx,base+h*.19,z+dz],[x+dx*.92,base+h*.59,z+dz*.92],
        r*.065,amber,LIGHT,4);
    }
    for(let i=0;i<(high?15:9);i++) {
      mote(x+(rand()-.5)*r,yAtTop()+rand()*.8,z+(rand()-.5)*r,
        r*(1.25+rand()),i%3?0xff6521:0xffb044,1,.071+rand()*.055);
    }
    function yAtTop(){return base+h+.45;}
    glow(x,base+h+.8,z,r*4.8);
  }
  stack(0,0,61.3,5.1,11.7);
  for(const side of [-1,1]) {
    stack(side*17.9,-2,44.2,2.65,15.4);
    stack(side*29.3,4.2,32.5,2.22,12.9);
    if(!low) stack(side*11.5,6.4,49.8,1.68,10.2);
  }

  // Volcanic rock-candy teeth at the stepped silhouette.
  for(const side of [-1,1]) for(const face of [-1,1]) {
    const count=low?4:8;
    for(let i=0;i<count;i++) {
      const x=side*(38.5+rand()*7.4);
      const z=face*(11.2+rand()*12.4);
      const y=8.6+rand()*1.3, h=4.5+rand()*8;
      tube([x,y,z],[x+side*(.5+rand()*1.5),y+h,z+face*rand()*1.7],
        1.0+rand()*1.15,.055,low?5:7,obsidian,GLASS,rand());
      if(!low) tube([x-.35,y+1,z],[x+side*.5,y+h*.75,z+.4],
        .24,.025,5,cherry,CANDY);
    }
  }

  // Sloping ornamental portal arch. The vertical jambs stop at x=16.42;
  // all material that projects over the raceway starts well above 10 m.
  function portal(face) {
    const Z=x=>face*x;
    for(const side of [-1,1]) {
      box(side*19.61,-4.5,Z(28.36),6.38,55,5.15,cocoa,BLOCK,.18);
      box(side*19.63,10.95,Z(31.05),6.4,21.8,.69,bitter,GLYPH,.12);
      box(side*16.86,10.98,Z(31.53),.75,21.72,.56,gold,GOLD,.12);
      box(side*17.53,10.92,Z(31.53),.31,21.66,.49,amber,LIGHT);
      for(let i=0;i<5;i++) {
        const y=2.34+i*4.23;
        box(side*19.67,y,Z(31.58),3.03,3.48,.74,milk,GLYPH,.17);
        disc(side*19.67,y,Z(32.01),.33,.78,brass,GOLD,low?6:10);
        disc(side*19.67,y,Z(32.23),.14,.46,cherry,CANDY,low?6:10);
      }
      const steps=[ [16.42,13.35],[14.8,15.8],[12.8,18.0],[10.45,20.0],[7.85,21.6] ];
      for(let i=0;i<steps.length-1;i++) {
        const a=steps[i], b=steps[i+1];
        const x0=side*a[0],x1=side*b[0];
        const A=[x0,a[1],Z(27.8)], B=[x1,b[1],Z(27.8)];
        const C=[x1,b[1],Z(31.02)],D=[x0,a[1],Z(31.02)];
        quad(A,B,C,D,cocoa,GLYPH);
        quad(D,C,[x1,22.75,Z(31.02)],[x0,22.75,Z(31.02)],milk,BLOCK);
        quad(B,A,[x0,22.75,Z(27.8)],[x1,22.75,Z(27.8)],bitter,BLOCK);
        bar([x0,a[1]+.08,Z(31.37)],[x1,b[1]+.08,Z(31.37)],.47,gold,GOLD,6);
        bar([x0,a[1]+.59,Z(31.51)],[x1,b[1]+.59,Z(31.51)],.13,amber,LIGHT,5);
      }
    }
    box(0,29.35,Z(25.87),23.6,15.5,9.65,cocoa,BLOCK,.29);
    box(0,29.36,Z(30.82),23.88,15.76,.73,bitter,GLYPH,.18);
    box(0,37.06,Z(26.1),24.75,.75,10.34,brass,GOLD,.13);
    box(0,37.72,Z(25.6),21.75,.78,9.5,milk,FUDGE,.15);
    for(const side of [-1,1]) {
      box(side*10.92,29.27,Z(31.33),1.08,15.81,.67,gold,GOLD,.15);
      shaft(side*10.92,Z(30.46),37.36,42.68,1.3,.05,7,obsidian,GLASS);
    }
    // Large sculpted solar reliquary: sixteen separate chased rays,
    // a faceted rim, concentric candy seals and the molten core.
    const cy=29.3, n=low?16:high?40:28;
    disc(0,cy,Z(31.13),.67,7.48,black,GLASS,n);
    for(let i=0;i<16;i++) {
      const a=TAU*i/16, co=Math.cos(a), si=Math.sin(a);
      const length=i%2?8.02:9.14;
      const r=6.5;
      tube([co*r,cy+si*r,Z(31.5)],[co*length,cy+si*length,Z(31.5)],
        .77,.08,low?4:6,i%2?brass:gold,GOLD,Math.PI/4);
      if(!low) disc(co*6.39,cy+si*6.39,Z(32.04),.23,.31,
        i%2?amber:cherry,i%2?LIGHT:CANDY,8);
    }
    ringZ(0,cy,Z(31.75),7.08,.55,.58,n,gold,GOLD);
    ringZ(0,cy,Z(31.91),5.98,.56,.48,n,caramel,WAFER);
    ringZ(0,cy,Z(32.15),5.49,.32,.34,n,gold,GOLD);
    disc(0,cy,Z(32.19),.37,5.19,amber,SUN,n);
    ringZ(0,cy,Z(32.48),3.63,.155,.16,n,lemon,LIGHT);
    disc(0,cy,Z(32.55),.26,2.16,cherry,CANDY,n);
    disc(0,cy,Z(32.73),.16,1.64,lemon,SUN,n);
    glow(0,cy,Z(32.87),15,0xff8b23);
  }
  portal(-1); portal(1);

  function flame(x,y,z,r,h) {
    const n=low?5:high?9:7;
    const base=[x,y,z], belly=[x+r*.12,y+h*.33,z];
    const tip=[x-r*.32,y+h,z+r*.16];
    tube(base,belly,r*.66,r,n,amber,FIRE,0,true,0,.32);
    tube(belly,tip,r,.018,n,amber,FIRE,0,true,.32,1);
    if(!low) {
      tube([x+r*.27,y+.05,z-r*.23],[x+r*.84,y+h*.76,z],
        r*.58,.018,n,lemon,FIRE,0,true,.02,.81);
      tube([x-r*.41,y+.04,z+r*.19],[x-r*.93,y+h*.63,z],
        r*.51,.018,n,amber,FIRE,0,true,.03,.79);
    }
    glow(x,y+h*.34,z,r*5.1,0xff7716);
    for(let j=0;j<(high?12:5);j++) {
      mote(x+(rand()-.5)*r,y+.15,z+(rand()-.5)*r,.10+rand()*.13,
        j%2?lemon:amber,0,.20+rand()*.21);
    }
  }
  function brazier(x,z,y,r) {
    const n=low?7:12;
    shaft(x,z,y-5.6,y-.55,r*.64,r*.52,n,cocoa,GLYPH);
    shaft(x,z,y-1.6,y-.93,r*.81,r*.81,n,gold,GOLD);
    shaft(x,z,y-1.1,y+.23,r*.62,r*1.35,n,brass,GOLD);
    shaft(x,z,y+.23,y+.52,r*1.38,r*1.38,n,obsidian,GLASS);
    shaft(x,z,y+.52,y+.67,r*1.35,r*1.35,n,gold,GOLD);
    flame(x,y+.65,z,r*.91,r*2.82);
  }

  // Four monumental jaguar confectioners. Heads have a stepped snout,
  // inset eye masks, gilded brows, mallow fangs and red sugar headdresses.
  function guardian(side,face) {
    const x=side*25.35, z=face*27.39;
    const B=(dx,y,dz,w,h,d,col,k=FUDGE,e=.15)=>
      box(x+dx,y,z+face*dz,w,h,d,col,k,e);
    B(0,-13.8,0,9.04,35.1,7.12,bitter,BLOCK,.26);
    B(0,3.82,0,9.49,1.22,7.68,brass,GOLD,.15);
    B(0,4.72,0,8.75,.76,7.03,cream,CREAM,.16);
    B(0,9.31,0,6.59,8.56,5.47,cocoa,FUDGE,.42);
    B(0,13.92,0,7.17,2.92,5.75,milk,FUDGE,.47);
    B(0,14.77,.23,7.47,1.15,5.82,gold,GOLD,.24);
    B(0,15.54,0,6.13,.64,5.31,cherry,CANDY,.13);
    B(0,18.98,.18,7.13,6.37,5.82,cocoa,FUDGE,.48);
    B(0,21.97,.08,7.41,1.13,6.03,brass,GOLD,.21);
    B(0,22.65,.03,6.76,.59,5.66,cherry,CANDY,.13);
    for(const s of [-1,1]) {
      B(s*2.35,6.44,1.18,2.83,3.2,4.23,milk,FUDGE,.29);
      B(s*3.55,11.27,.69,2.52,6.15,3.75,cocoa,FUDGE,.35);
      B(s*3.57,9.33,.94,2.71,1.08,3.92,gold,GOLD,.17);
      B(s*3.57,8.32,1.18,2.53,1.49,3.66,milk,FUDGE,.21);
      B(s*2.53,22.66,.06,1.96,2.83,3.21,cocoa,FUDGE,.27);
      B(s*2.53,22.82,1.65,1.01,1.51,.34,cherry,CANDY,.11);
      B(s*1.72,19.31,3.13,2.52,1.73,.66,black,GLASS,.14);
      B(s*1.72,19.34,3.54,1.62,.64,.27,lemon,LIGHT,.08);
      B(s*1.72,19.36,3.72,.25,.71,.12,obsidian,GLASS,.03);
      bar([x+s*.48,19.91,z+face*3.58],[x+s*3.04,20.86,z+face*3.32],.34,gold,GOLD,5);
      B(s*1.17,16.71,3.48,.55,1.56,.73,cream,CREAM,.13);
      if(!low) {
        for(let j=-1;j<=1;j++) B(s*2.34+j*.66,5.66,3.27,.42,.92,.38,cream,CREAM,.08);
        for(let j=0;j<3;j++) {
          disc(x+s*2.74,17.3+j*.54,z+face*3.15,.2,.22,brass,GOLD,7);
        }
      }
    }
    B(0,17.72,3.11,3.83,2.19,1.85,caramel,WAFER,.30);
    B(0,18.37,4.07,1.74,.92,.68,black,GLASS,.17);
    B(0,16.92,4.09,2.09,.28,.49,cherry,CANDY,.06);
    disc(x,12.14,z+face*3.02,.68,1.68,brass,GOLD,low?8:14);
    disc(x,12.14,z+face*3.44,.28,1.13,cherry,CANDY,low?8:14);
    disc(x,12.14,z+face*3.63,.17,.63,amber,LIGHT,low?8:14);
    for(let j=-2;j<=2;j++) {
      const h=3.6-Math.abs(j)*.72;
      tube([x+j*1.16,22.74,z],[x+j*1.44,22.74+h,z-face*.42],
        .76,.075,low?5:7,j%2?cherry:gold,j%2?CANDY:GOLD);
    }
  }
  for(const side of [-1,1]) for(const face of [-1,1]) {
    guardian(side,face);
    // The exterior caramel spillway stands proud of the chocolate steps.
    const x=side*33.32, z=face*27.1;
    box(x,-11.62,z,6.35,31.35,6.61,bitter,BLOCK,.22);
    box(x,4.12,z,6.82,.64,6.83,brass,GOLD,.12);
    box(x,4.55,z,5.96,.31,5.84,amber,RIVER);
    for(const s of [-1,1]) {
      box(x+s*2.19,14.17,face*25.7,.72,20.75,2.23,cocoa,GLYPH,.12);
      box(x+s*2.19,14.26,face*26.91,.31,20.69,.36,gold,GOLD,.08);
    }
    box(x,24.76,face*24.07,5.44,1.18,5.81,brass,GOLD,.16);
    const count=low?3:high?9:6;
    for(let j=0;j<count;j++) {
      const a=-1.81+3.62*j/count, b=-1.81+3.62*(j+1)/count;
      const z0=face*(26.91+.11*Math.cos(j*1.6));
      const z1=face*(26.91+.11*Math.cos((j+1)*1.6));
      quad([x+a,5.0,z0+face*.91],[x+b,5.0,z1+face*.91],
        [x+b,24.98,z1],[x+a,24.98,z0],j%2?amber:0xffad25,FALL_Z,j*.09);
    }
    brazier(side*41.8,face*25.5,8.31,2.1);
    box(side*41.8,-10.55,face*25.5,5.23,28.42,5.33,cocoa,BLOCK,.21);
    glow(x,6.1,face*28.26,7.0);
  }

  // Column prototype. Octagonal mouldings, stepped feet, wafer flutes,
  // gilded rings and the illuminated sockets are all instanced together.
  out=column;
  const sides=low?8:high?16:12;
  shaft(0,0,-30,2.35,2.49,2.49,sides,bitter,BLOCK);
  shaft(0,0,2.35,3.03,2.54,2.54,sides,brass,GOLD);
  shaft(0,0,3.03,3.82,2.39,2.08,sides,cocoa,GLYPH);
  shaft(0,0,3.82,4.06,2.18,2.18,sides,amber,LIGHT);
  shaft(0,0,4.06,16.95,1.88,1.70,sides,milk,GLYPH);
  for(const y of [4.3,8.05,13.45,16.87]) {
    shaft(0,0,y,y+.37,2.05,2.05,sides,brass,GOLD);
    if(!low) shaft(0,0,y+.38,y+.57,1.99,1.99,sides,cream,CREAM);
  }
  const flutes=low?4:8;
  for(let i=0;i<flutes;i++) {
    const a=i*TAU/flutes, x=Math.cos(a),z=Math.sin(a);
    tube([x*1.91,4.72,z*1.91],[x*1.74,16.78,z*1.74],.17,.15,
      low?4:6,cookie,WAFER);
    if(!low) {
      tube([x*2.016,8.74,z*2.016],[x*1.93,12.99,z*1.93],.085,.085,5,amber,LIGHT);
      tube([x*1.93,6.12,z*1.93],[x*2.24,6.12,z*2.24],.42,.39,7,cherry,CANDY);
    }
  }
  shaft(0,0,17.25,18.52,1.79,2.36,sides,cocoa,GLYPH);
  shaft(0,0,18.52,19.21,2.45,2.45,sides,gold,GOLD);
  shaft(0,0,19.21,20.07,2.32,2.55,sides,bitter,GLYPH);
  shaft(0,0,20.07,22.3,2.54,2.54,sides,milk,BLOCK);
  out=masonry;
  const pillarPositions=[];
  for(const side of [-1,1]) for(const z of [-25,-15,-5,5,15,25]) {
    pillarPositions.push(architectural(side*19.04,0,z));
    glow(side*17.19,4.13,z,3.3);
  }

  // Deep ceiling coffers and transverse trusses. Repetition establishes
  // speed parallax; the central roof is continuous behind every coffer.
  for(const z of [-25,-15,-5,5,15,25]) {
    box(0,20.64,z,38.5,2.20,2.34,cocoa,GLYPH,.17);
    box(0,19.46,z,37.65,.34,2.49,brass,GOLD,.08);
    box(0,19.22,z,34.31,.21,1.02,amber,LIGHT);
    for(const side of [-1,1]) {
      bar([side*18.2,15.41,z],[side*12.72,19.57,z],.88,milk,GLYPH,8);
      bar([side*18.1,14.72,z],[side*12.69,18.92,z],.24,gold,GOLD,6);
      disc(side*14.24,18.02,z,2.69,.83,cherry,CANDY,low?7:12);
      disc(side*14.24,18.02,z-1.43,.22,.46,amber,LIGHT,8);
    }
    if(!low) for(let i=-3;i<=3;i++) {
      box(i*4.18,19.03,z,1.47,.31,1.54,brass,GOLD,.09);
      box(i*4.18,18.83,z,.75,.20,.83,cherry,CANDY,.06);
    }
  }
  for(const x of [-12,-6,0,6,12]) {
    box(x,21.02,0,.89,1.22,59.5,bitter,GLYPH,.13);
    if(!low) box(x,20.32,0,.28,.19,59.1,brass,GOLD);
  }

  // Great caramel curtains on both inside walls. Folded strips have shared
  // boundaries and a lip that projects over the spillway at the bottom.
  for(const side of [-1,1]) {
    const x=side*21.24;
    box(side*21.13,18.16,0,1.04,1.87,28.5,cocoa,GLYPH,.16);
    box(side*20.76,17.19,0,1.03,.33,28.9,gold,GOLD,.065);
    const count=low?12:high?40:24;
    const fold=j=>side*(21.15+.14*Math.sin(j*1.91)+.065*Math.sin(j*4.31));
    for(let j=0;j<count;j++) {
      const a=mix(-13.78,13.78,j/count), b=mix(-13.78,13.78,(j+1)/count);
      const xa=fold(j), xb=fold(j+1);
      quad([xa,17.21,a],[xb,17.21,b],[xb-side*.29,4.04,b],[xa-side*.29,4.04,a],
        j%3?amber:0xffaf24,FALL_X,.13*side);
      quad([xa-side*.29,4.04,a],[xb-side*.29,4.04,b],
        [side*19.94,2.06,b],[side*19.94,2.06,a],amber,FALL_X,.13*side);
    }
    for(const z of [-13.99,13.99]) {
      shaft(side*20.83,z,2.75,17.35,.58,.58,8,brass,GOLD);
    }
    for(let j=0;j<7;j++) glow(side*20.02,3.6,-12+j*4,4.6);
    // Toasted sconces on the darker wall panels near each portal.
    for(const z of [-20,20]) {
      box(x,10.7,z,.66,10.53,5.38,cocoa,GLYPH,.12);
      box(side*20.74,10.71,z,.33,8.45,3.91,bitter,BLOCK,.08);
      for(const dz of [-1.26,1.26]) {
        shaft(side*20.41,z+dz,7.28,14.17,.32,.32,7,gold,GOLD);
      }
      flame(side*20.03,7.91,z,.88,3.83);
    }
  }

  // Praline stalactites, with a short hot droplet suspended at the tip.
  const pralines=low?38:high?105:70;
  for(let i=0;i<pralines;i++) {
    const x=(rand()-.5)*32.3;
    const z=(rand()-.5)*55.8;
    const r=.30+rand()*.77;
    const y=21.65, h=1.72+rand()*4.96;
    const n=low?5:7;
    const dx=(rand()-.5)*.63;
    const A=[x,y,z], B=[x+dx*.34,y-h*.48,z], C=[x+dx,y-h,z+.18];
    tube(A,B,r,r*.71,n,i%3?cocoa:milk,FUDGE);
    tube(B,C,r*.71,.12,n,i%4?bitter:caramel,i%4?FUDGE:WAFER);
    tube(C,[C[0],C[1]-.46,C[2]],.19,.025,n,amber,LIGHT);
    if(!low && i%3===0) {
      shaft(C[0],C[2],C[1]-.73,C[1]-.55,.092,.13,5,lemon,LIGHT);
    }
  }

  // Floating overhead crane on two fixed rails. The rotating split-rim
  // gears use their own instanced prototype, not a separate draw per wheel.
  for(const side of [-1,1]) {
    box(side*8.85,18.39,0,.61,.85,37.63,brass,GOLD,.11);
    box(side*8.85,17.93,0,.92,.26,37.82,obsidian,GLASS,.06);
  }
  for(const z of [-9.2,9.2]) {
    box(0,17.93,z,22.3,1.27,1.12,bitter,GLYPH,.14);
    box(0,18.67,z,22.72,.31,1.49,gold,GOLD,.08);
    for(const side of [-1,1]) {
      bar([side*6.72,17.96,z],[side*6.72,15.86,z],.39,brass,GOLD,8);
      disc(side*6.72,15.81,z,2.13,.68,obsidian,GLASS,10);
    }
  }
  out=wheel;
  const teeth=low?10:16;
  ringZ(0,0,0,3.37,.63,.71,low?16:32,brass,GOLD);
  ringZ(0,0,0,2.72,.18,.78,low?16:32,amber,LIGHT);
  disc(0,0,0,1.01,.88,cocoa,FUDGE,low?8:14);
  disc(0,0,-.57,.22,.51,cherry,CANDY,low?8:14);
  disc(0,0,.57,.22,.51,cherry,CANDY,low?8:14);
  for(let j=0;j<teeth;j++) {
    const a=TAU*j/teeth, x=Math.cos(a),y=Math.sin(a);
    tube([x*3.12,y*3.12,0],[x*3.91,y*3.91,0],.43,.35,4,gold,GOLD,Math.PI/4);
    if(j%2===0) {
      tube([x*.64,y*.64,0],[x*2.83,y*2.83,0],.28,.29,4,brass,GOLD,Math.PI/4);
      if(!low) disc(x*3.04,y*3.04,-.39,.15,.12,cream,CREAM,6);
    }
  }
  out=masonry;

  // Giant pouring spoons. The bowl is an open, double-walled vessel made
  // of graduated sweeps, with a visible molten filling and a hanging chain.
  function ladle(side,z) {
    const x=side*12.39, y=12.03;
    const n=low?8:high?18:12;
    shaft(x,z,y,y+.51,1.04,1.77,n,brass,GOLD);
    shaft(x,z,y+.51,y+1.56,1.77,2.23,n,cocoa,FUDGE);
    shaft(x,z,y+1.56,y+1.89,2.35,2.35,n,gold,GOLD);
    shaft(x,z,y+1.91,y+1.98,2.11,2.11,n,amber,RIVER);
    bar([x+side*1.52,y+1.13,z],[side*17.81,18.34,z+2.25],.37,gold,GOLD,8);
    bar([side*17.81,18.34,z+2.25],[side*18.39,19.11,z+2.52],.54,cherry,CANDY,8);
    for(const s of [-1,1]) {
      bar([x+s*1.44,y+1.52,z],[x+s*.49,17.76,z],.092,brass,GOLD,5);
    }
    glow(x,14.12,z,4.51);
  }
  ladle(-1,-17.45); ladle(1,1.7); ladle(-1,16.81);

  // Distinct little trails of popping sugar above the streams. These have
  // no depth writes and share one point draw with flame halos and smoke.
  if(!low) {
    const count=high?460:245;
    for(let i=0;i<count;i++) {
      const side=i%2?1:-1;
      const x=side*(10.71+rand()*9.22);
      const z=(rand()-.5)*59.71;
      mote(x,.42+rand()*1.54,z,.045+rand()*.139,
        i%5?0xff9628:0xffed90,0,.102+rand()*.26);
    }
    for(const side of [-1,1]) for(let j=0;j<13;j++) {
      mote(side*(11.15+rand()*3.7),1.02,-28+j*4.65,2.2+rand()*1.3,
        0xff5010,2,0);
    }
  }

  mount(masonry,solidMat);
  mount(paint,paintMat);
  const pillars=new THREE.InstancedMesh(meshGeometry(column),solidMat,pillarPositions.length);
  pillars.name=column.name;
  const matrix=new THREE.Matrix4();
  for(let i=0;i<pillarPositions.length;i++) {
    const p=pillarPositions[i];
    matrix.makeTranslation(p[0],p[1],p[2]);
    pillars.setMatrixAt(i,matrix);
  }
  pillars.instanceMatrix.needsUpdate=true;
  pillars.computeBoundingBox(); pillars.computeBoundingSphere();
  pillars.castShadow=false; pillars.receiveShadow=false;
  hall.add(pillars);

  const gearPositions=[];
  for(const z of [-9.2,9.2]) for(const side of [-1,1]) {
    gearPositions.push({p:architectural(side*6.72,15.81,z-.72),side,z});
  }
  const gears=new THREE.InstancedMesh(meshGeometry(wheel),solidMat,gearPositions.length);
  gears.name=wheel.name;
  gears.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  gears.castShadow=false; gears.receiveShadow=false;
  function turn(t) {
    for(let i=0;i<gearPositions.length;i++) {
      const g=gearPositions[i], p=g.p;
      matrix.makeRotationZ(g.side*t*.39+(g.z>0?.18:0)+i*.23);
      matrix.setPosition(p[0],p[1],p[2]);
      gears.setMatrixAt(i,matrix);
    }
    gears.instanceMatrix.needsUpdate=true;
  }
  turn(0);
  gears.computeBoundingBox(); gears.computeBoundingSphere();
  gears.boundingSphere.radius+=.35;
  hall.add(gears);

  if(!low && motes.p.length) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(motes.p,3));
    g.setAttribute('tint',new THREE.Float32BufferAttribute(motes.c,3));
    g.setAttribute('motion',new THREE.Float32BufferAttribute(motes.m,4));
    g.computeBoundingSphere(); g.boundingSphere.radius+=16;
    const uniforms=THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
    uniforms.clock=clock;
    const mat=new THREE.ShaderMaterial({
      name:'Kiln | embers, sugar smoke and local halos',
      uniforms,vertexShader:moteVertex,fragmentShader:moteFragment,
      fog:true,transparent:true,depthTest:true,depthWrite:false,
      blending:THREE.AdditiveBlending
    });
    const points=new THREE.Points(g,mat);
    points.name='05 | Effervescent caramel';
    points.renderOrder=3;
    hall.add(points);
  }

  // Counts include instance multiplicity; points are recorded separately.
  // This is also useful for asset-budget CI running entirely under Node.
  hall.userData.forgeStats={
    quality:low?'low':high?'high':'medium',
    drawCalls:hall.children.length,
    triangles:masonry.count+paint.count+column.count*pillarPositions.length+
      wheel.count*gearPositions.length,
    points:motes.p.length/3,
    roadInterval:[160,222],
    sampledInterval:[158,224],
    batches:{masonry:masonry.count,paint:paint.count,
      pillars:column.count*pillarPositions.length,gears:wheel.count*gearPositions.length}
  };
  return function updateChocolateKiln(t) {
    clock.value=t;
    turn(t);
  };
}
