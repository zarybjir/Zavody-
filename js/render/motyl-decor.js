import * as THREE from 'three';

// Raspberry Butterfly — confectionery landmarks, in metres.
// All mesh construction is CPU-side; no renderer or browser globals are needed.
export function buildMotylDecor(root, track, quality) {
  if (track.id !== 'malinovy-motyl') return () => {};

  const low = quality === 'low';
  const high = quality === 'high';
  const q = (a, b, c) => low ? a : high ? c : b;
  const PI = Math.PI, TAU = 2 * PI;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const C = x => new THREE.Color(x);
  const main = track.main;
  const water = Number.isFinite(track.lakeY) ? track.lakeY : 0;
  const terrain = (x, z) => {
    const h = track.terrainH(x, z);
    return Number.isFinite(h) ? h : water;
  };
  let state = 0x3c94b729;
  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }
  function lengthOf(r, fallback) {
    for (const k of ['length', 'totalLength', 'len', 'L', 'total', 'lengthM']) {
      if (Number.isFinite(r[k]) && r[k] > 1) return r[k];
    }
    if (r.s && r.s.length > 1 && Number.isFinite(r.s[r.s.length - 1])) {
      return r.s[r.s.length - 1];
    }
    return fallback;
  }
  const length = lengthOf(main, 1843);
  const wrap = s => ((s % length) + length) % length;
  function sample(r, s, d = 0) {
    const out = {};
    const p = r.at(s, d, out) || out;
    return {x: p.x, y: p.y, z: p.z, yaw: p.yaw};
  }
  function width(r, s) {
    const w = r.hw[r.index(s)];
    return Number.isFinite(w) ? w : 13;
  }
  function frame(p) {
    const a = p.yaw;
    const X = V(cos(a), 0, -sin(a)); // local +X is the driver's LEFT
    const Z = V(sin(a), 0, cos(a));
    const O = V(p.x, p.y, p.z);
    return {
      O, X, Z, a,
      at(x, y, z) {
        return V(O.x + X.x * x + Z.x * z, O.y + y,
          O.z + X.z * x + Z.z * z);
      }
    };
  }
  const group = new THREE.Group();
  group.name = 'Raspberry Butterfly / sugar garden';
  root.add(group);

  const vanilla = 0xffedbf, milk = 0xfff7e0, pink = 0xff91b2;
  const raspberry = 0xe82265, cherry = 0xb90d4c, blush = 0xffbdc5;
  const gold = 0xffbf39, lemon = 0xffe589, mint = 0x59d8b2;
  const blue = 0x4640a5, deep = 0x201850, sky = 0x898ce5;
  const peach = 0xff9854, almond = 0xeaa957;
  const K = {cream: 0, jelly: 1, metal: 2, berry: 3, biscuit: 4,
    glass: 5, eye: 6, glow: 7, drop: 8, ripple: 9};

  // The exclusion grid is shared by the static mesh builder and site searches.
  // Road samples have both longitudinal extent and lateral extent. Unlike a
  // nearest-centreline test this also accounts for stacked roads at crossings.
  const cell = 16;
  const grid = new Map();
  const road = [];
  const branchRoad = [];
  const flight = [];
  const bounds = {x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity};
  const key = (x, z) => x * 65536 + z;
  const branches = track.branches || [];
  function indexRoad(r, isMain) {
    const len = isMain ? length : lengthOf(r, length);
    const n = Math.ceil(len / 1.25);
    let previous = null, repeated = 0;
    for (let i = 0; i <= n; i++) {
      const s = isMain ? i * len / n % len : Math.min(i * len / n, len - 0.001);
      const p = sample(r, s);
      if (![p.x, p.y, p.z, p.yaw].every(Number.isFinite)) break;
      if (previous && Math.hypot(p.x - previous.x, p.z - previous.z) < 0.001) {
        if (++repeated > 3 && !isMain) break;
      } else repeated = 0;
      previous = p;
      const fly = isMain && s >= 879 && s <= 1261;
      const a = sin(p.yaw), b = cos(p.yaw);
      const hw = width(r, s);
      const w = hw + (fly ? 4.45 : 1.65);
      const left = sample(r, s, -hw), right = sample(r, s, hw);
      const y0 = Math.min(p.y, left.y, right.y) - 0.25;
      const y1 = Math.max(p.y, left.y, right.y) + 10.45;
      const e = {x: p.x, z: p.z, y: p.y, a, b, w, hw, y0, y1,
        s, fly, r, id: road.length, stamp: 0};
      road.push(e);
      if (fly) flight.push(e);
      if (!isMain) branchRoad.push(e);
      if (isMain) {
        bounds.x0 = Math.min(bounds.x0, p.x);
        bounds.x1 = Math.max(bounds.x1, p.x);
        bounds.z0 = Math.min(bounds.z0, p.z);
        bounds.z1 = Math.max(bounds.z1, p.z);
      }
      const ex = abs(b) * w + abs(a) * 1.25 + 0.5;
      const ez = abs(a) * w + abs(b) * 1.25 + 0.5;
      for (let u = Math.floor((p.x - ex) / cell); u <= Math.floor((p.x + ex) / cell); u++) {
        for (let v = Math.floor((p.z - ez) / cell); v <= Math.floor((p.z + ez) / cell); v++) {
          const k = key(u, v);
          if (!grid.has(k)) grid.set(k, []);
          grid.get(k).push(e);
        }
      }
    }
  }
  indexRoad(main, true);
  for (const b of branches) indexRoad(b, false);

  let stamp = 0;
  function blocked(x0, x1, y0, y1, z0, z1, pad = 0) {
    x0 -= pad; x1 += pad; z0 -= pad; z1 += pad;
    const x = (x0 + x1) * 0.5, z = (z0 + z1) * 0.5;
    const rx = (x1 - x0) * 0.5, rz = (z1 - z0) * 0.5;
    const tick = ++stamp;
    for (let u = Math.floor(x0 / cell); u <= Math.floor(x1 / cell); u++) {
      for (let v = Math.floor(z0 / cell); v <= Math.floor(z1 / cell); v++) {
        const bucket = grid.get(key(u, v));
        if (!bucket) continue;
        for (const e of bucket) {
          if (e.stamp === tick) continue;
          e.stamp = tick;
          if (!e.fly && (y0 > e.y1 || y1 < e.y0)) continue;
          const dx = x - e.x, dz = z - e.z;
          if (abs(dx * e.a + dz * e.b) > 1.1 + rx * abs(e.a) + rz * abs(e.b)) continue;
          if (abs(dx * e.b - dz * e.a) > e.w + rx * abs(e.b) + rz * abs(e.a)) continue;
          return true;
        }
      }
    }
    return false;
  }
  function clearBall(p, radius, bottom = p.y - radius, top = p.y + radius) {
    return !blocked(p.x - radius, p.x + radius, bottom, top,
      p.z - radius, p.z + radius);
  }
  function diskClear(x, z, radius, y0, y1) {
    for (const e of road) {
      if (!e.fly && (y0 > e.y1 || y1 < e.y0)) continue;
      const dx = x - e.x, dz = z - e.z;
      const a = Math.max(0, abs(dx * e.a + dz * e.b) - 1.2);
      const b = Math.max(0, abs(dx * e.b - dz * e.a) - e.w);
      if (a * a + b * b < radius * radius) return false;
    }
    return true;
  }

  // One material covers all opaque confectionery. Surface coordinates are in
  // object metres, so the procedural patterns travel with rotating ornaments.
  const time = {value: 0};
  const vert = `
    #include <common>
    #include <fog_pars_vertex>
    attribute vec3 color;
    attribute vec3 candy;
    uniform float uTime;
    varying vec3 vColor;
    varying vec3 vP;
    varying vec3 vN;
    varying vec3 vEye;
    varying vec3 vCandy;
    void main() {
      vec3 p = position;
      vec3 n = normal;
      vColor = color;
      vCandy = candy;
      vP = position;
      if (candy.x > 7.5 && candy.x < 8.5) {
        float f = fract(uTime * 0.47 + candy.y);
        p.y -= candy.z * f * f;
      }
      #ifdef USE_INSTANCING
        mat3 im = mat3(instanceMatrix);
        n /= max(vec3(0.00001), vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
        n = im * n;
        p = (instanceMatrix * vec4(p,1.0)).xyz;
        #ifdef USE_INSTANCING_COLOR
          vColor *= instanceColor;
        #endif
      #endif
      vec4 mvPosition = modelViewMatrix * vec4(p,1.0);
      vN = normalMatrix * n;
      vEye = -mvPosition.xyz;
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }
  `;
  const frag = `
    #include <common>
    #include <fog_pars_fragment>
    uniform float uTime;
    varying vec3 vColor;
    varying vec3 vP;
    varying vec3 vN;
    varying vec3 vEye;
    varying vec3 vCandy;
    float hash21(vec2 p) {
      vec3 a = fract(vec3(p.xyx) * vec3(0.1031,0.1030,0.0973));
      a += dot(a,a.yzx + 33.33);
      return fract((a.x + a.y) * a.z);
    }
    float noise2(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f*f*(3.0-2.0*f);
      return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),
        mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y);
    }
    float line(float d, float w) {
      float aa = max(fwidth(d),0.001);
      return 1.0-smoothstep(w,w+aa,abs(d));
    }
    vec3 relief(vec3 n, vec3 p, float h) {
      vec3 dx = dFdx(p), dy = dFdy(p);
      vec3 r1 = cross(dy,n), r2 = cross(n,dx);
      float det = dot(dx,r1);
      vec3 g = sign(det)*(dFdx(h)*r1+dFdy(h)*r2);
      return normalize(n-g/max(abs(det),0.00001));
    }
    void main() {
      vec3 V = normalize(vEye);
      vec3 N = normalize(vN);
      if (dot(N,V)<0.0) N = -N;
      vec3 L = normalize(mat3(viewMatrix)*vec3(0.53,0.69,0.28));
      vec3 U = normalize(mat3(viewMatrix)*vec3(0.0,1.0,0.0));
      vec3 H = normalize(V+L);
      float kind = vCandy.x;
      vec2 uv = vCandy.yz;
      vec3 base = vColor;
      vec3 p = vP;
      vec2 st = vec2(p.x+0.39*p.z,p.y+0.61*p.z);
      float grain = noise2(st*3.2);
      float fine = noise2(st*13.0);
      float h = 0.008*grain;
      float gloss = 38.0;
      float spec = 0.26;
      float transmission = 0.0;
      float emissive = 0.0;
      float alpha = 1.0;
      float edge = pow(1.0-max(dot(N,V),0.0),2.4);
      float sugar = 0.0;
      float vein = 0.0;
      if (kind < 0.5) {
        float fold = sin(6.2831853*(uv.x*12.0+uv.y*0.72));
        float flute = 0.5+0.5*fold;
        float icing = sin(6.2831853*(uv.y*4.0+uv.x*0.5));
        h = 0.027*flute+0.011*icing+0.011*grain+0.004*fine;
        base *= 0.89+0.095*flute+0.055*grain+0.035*icing;
        base += vec3(0.039,0.022,0.009)*pow(flute,5.0);
        spec = 0.19;
        sugar = 0.75;
        transmission = 0.12;
      } else if (kind < 1.5 || (kind > 7.5 && kind < 8.5)) {
        float swirl = sin(3.0*st.x+2.3*st.y+3.0*noise2(st*0.42));
        float pulp = smoothstep(0.70,1.0,grain);
        base *= 0.91+0.09*swirl+0.12*pulp;
        h = 0.008*swirl+0.008*fine;
        gloss = 105.0;
        spec = 0.85;
        transmission = 0.53;
        sugar = 0.18;
      } else if (kind < 2.5) {
        float brush = noise2(vec2(st.x*1.4,st.y*48.0));
        float motif = sin(uv.x*75.3982+2.0*sin(uv.y*18.8496));
        float engraving = 1.0-smoothstep(0.0,0.16,abs(motif));
        h = 0.004*brush-0.014*engraving;
        base *= 0.80+0.24*brush+0.15*grain-0.13*engraving;
        gloss = 72.0;
        spec = 1.04;
        emissive = 0.10;
        sugar = 0.4;
      } else if (kind < 3.5) {
        float bloom = noise2(st*1.6+grain);
        float freckles = smoothstep(0.78,0.96,fine);
        base *= 0.8+0.3*bloom;
        base += vec3(0.055,0.070,0.15)*(bloom+0.25*freckles);
        h = 0.011*grain+0.005*fine;
        gloss = 64.0;
        spec = 0.51;
        transmission = 0.24;
      } else if (kind < 4.5) {
        vec2 wood = vec2(uv.y*5.0,uv.x*24.0);
        float fibre = noise2(wood+noise2(wood*0.43)*2.3);
        float pore = smoothstep(0.76,0.88,fine);
        float toast = smoothstep(0.26,0.5,abs(uv.x-0.5));
        base *= 0.77+0.30*fibre+0.12*grain-0.18*pore;
        base = mix(base,base*vec3(1.0,0.65,0.39),0.35*toast);
        h = 0.023*fibre-0.025*pore;
        gloss = 20.0;
        spec = 0.14;
        sugar = 0.36;
      } else if (kind < 5.5) {
        vec2 a = vec2(p.x-15.0,p.y-25.0);
        float r = length(a);
        float angle = atan(a.y,a.x);
        float ribbon = sin(0.92*r-4.0*angle+0.18*p.z+1.5*noise2(a*0.09));
        float spiral = smoothstep(0.20,0.95,ribbon);
        float spun = sin(0.68*r+3.0*angle+0.37*sin(r*0.39));
        float thread = line(spun,0.048);
        float bubbles = smoothstep(0.78,0.94,noise2(st*2.2));
        base = mix(base,vec3(1.0,0.40,0.42),0.38*spiral);
        base = mix(base,vec3(1.0,0.85,0.48),0.34*thread);
        base += vec3(0.08,0.038,0.055)*bubbles;
        h = 0.021*ribbon+0.009*grain;
        gloss = 120.0;
        spec = 1.1;
        transmission = 0.63;
        emissive = 0.16+0.12*spiral;
        alpha = clamp(0.53+0.19*spiral+0.27*edge+0.08*thread,0.0,0.97);
        vein = 0.32*edge;
        sugar = 0.18;
      } else if (kind < 6.5) {
        float iris = 0.5+0.5*sin(uv.x*150.796+grain*3.0);
        base *= 0.83+0.17*iris+0.18*grain;
        h = 0.002*iris;
        gloss = 148.0;
        spec = 1.15;
        transmission = 0.32;
      } else if (kind < 7.5) {
        emissive = 0.73+0.12*sin(uTime*1.8+st.x);
        gloss = 75.0;
        spec = 0.68;
        sugar = 0.3;
      } else if (kind > 8.5) {
        base *= 0.82+0.18*sin(uv.x*31.416+uTime*1.7);
        emissive = 0.24;
        gloss = 100.0;
        spec = 0.65;
      }
      N = relief(N,-vEye,h);
      float nv = max(dot(N,V),0.0);
      float nl = dot(N,L);
      float up = 0.5+0.5*dot(N,U);
      float rim = pow(1.0-nv,3.0);
      vec3 ambient = mix(vec3(0.34,0.22,0.33),vec3(0.61,0.72,0.87),up);
      vec3 sun = vec3(1.0,0.8796,0.7305);
      vec3 light = ambient+sun*(0.67*max(nl,0.0)+0.11);
      vec3 col = base*light;
      col += base*transmission*(0.25+0.8*max(-nl,0.0)+0.52*rim);
      col += base*emissive;
      col += sun*spec*pow(max(dot(N,H),0.0),gloss);
      col += vec3(0.76,0.87,1.0)*rim*(0.13+0.27*spec);
      col += vec3(1.0,0.55,0.25)*vein;
      vec2 crystal = st*7.5;
      vec2 f = fract(crystal)-0.5;
      float seed = hash21(floor(crystal));
      float star = smoothstep(0.965,1.0,seed)*(1.0-smoothstep(0.05,0.22,length(f)));
      float fade = 1.0-smoothstep(0.25,1.0,length(fwidth(crystal)));
      col += vec3(1.0,0.89,0.69)*star*fade*sugar*(0.8+0.7*sin(seed*103.0+uTime*2.5));
      gl_FragColor = vec4(col,alpha);
      #include <fog_fragment>
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;
  function candyMaterial(glass = false) {
    if (low) return new THREE.MeshLambertMaterial({
      vertexColors: true, side: THREE.DoubleSide
    });
    const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
    uniforms.uTime = time;
    const mat = new THREE.ShaderMaterial({
      uniforms, vertexShader: vert, fragmentShader: frag,
      fog: true, side: THREE.DoubleSide, transparent: glass,
      depthWrite: !glass
    });
    mat.forceSinglePass = true;
    return mat;
  }
  const opaque = candyMaterial();
  const glassMat = low ? opaque : candyMaterial(true);

  // Indexed patch accumulator. UV seams are welded for shading but not for
  // interpolation. A patch can carry an arbitrary world-space clearance test.
  class Batch {
    constructor(test = null) {
      this.p = []; this.c = []; this.a = []; this.i = [];
      this.seams = []; this.test = test;
    }
    patch(n, m, col, kind, fn, options = {}) {
      const start = this.p.length / 3;
      const positions = [];
      const color = C(col);
      for (let j = 0; j <= m; j++) {
        for (let i = 0; i <= n; i++) {
          const u = i / n, v = j / m;
          const p = fn(u, v);
          positions.push(p);
          this.p.push(p.x, p.y, p.z);
          const tint = options.tint ? options.tint(u, v) : 1;
          this.c.push(color.r * tint, color.g * tint, color.b * tint);
          this.a.push(kind, options.phase === undefined ? u : options.phase,
            options.fall === undefined ? v : options.fall);
        }
      }
      const tri = (a, b, c) => {
        if (this.test && !this.test(positions[a], positions[b], positions[c])) return;
        this.i.push(start + a, start + b, start + c);
      };
      for (let j = 0; j < m; j++) {
        for (let i = 0; i < n; i++) {
          const a = j * (n + 1) + i, b = a + n + 1;
          if (!(options.poles && j === 0)) tri(a, a + 1, b);
          if (!(options.poles && j === m - 1)) tri(a + 1, b + 1, b);
        }
      }
      if (options.wrapU) for (let j = 0; j <= m; j++) {
        const a = start + j * (n + 1);
        this.seams.push(a, a + n);
      }
      if (options.wrapV) for (let i = 0; i <= n; i++) {
        this.seams.push(start + i, start + i + m * (n + 1));
      }
    }
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      g.setAttribute('candy', new THREE.Float32BufferAttribute(this.a, 3));
      g.setIndex(this.i);
      g.computeVertexNormals();
      const a = g.attributes.normal;
      const n = V(), b = V();
      for (let i = 0; i < this.seams.length; i += 2) {
        const j = this.seams[i], k = this.seams[i + 1];
        n.fromBufferAttribute(a, j).add(b.fromBufferAttribute(a, k)).normalize();
        a.setXYZ(j, n.x, n.y, n.z); a.setXYZ(k, n.x, n.y, n.z);
      }
      for (let i = 0; i < a.count; i++) {
        n.fromBufferAttribute(a, i);
        if (n.lengthSq() < 0.0001) a.setXYZ(i, 0, 1, 0);
      }
      g.computeBoundingSphere();
      return g;
    }
    mount(parent, name, material = opaque) {
      if (!this.i.length) return null;
      const mesh = new THREE.Mesh(this.geometry(), material);
      mesh.name = name;
      mesh.castShadow = mesh.receiveShadow = false;
      parent.add(mesh);
      return mesh;
    }
  }
  function triangleFree(a, b, c, pad = 0, down = 0) {
    return !blocked(Math.min(a.x,b.x,c.x), Math.max(a.x,b.x,c.x),
      Math.min(a.y,b.y,c.y)-down, Math.max(a.y,b.y,c.y),
      Math.min(a.z,b.z,c.z), Math.max(a.z,b.z,c.z), pad);
  }
  const world = new Batch((a,b,c) => triangleFree(a,b,c));
  function oval(batch, center, rx, ry, rz, col, kind,
    n = q(7,12,16), m = q(4,7,9), transform = null, extra = {}) {
    batch.patch(n,m,col,kind,(u,v) => {
      const a = TAU*u, b = PI*(v-0.5), r = cos(b);
      const p = V(rx*r*cos(a), ry*sin(b), rz*r*sin(a));
      if (transform) transform(p,u,v);
      return p.add(center);
    }, {wrapU:true,poles:true,...extra});
  }
  function tube(batch, curve, radius, col, kind, steps, sides, closed = false, opts = {}) {
    const centers = [], normals = [], binormals = [];
    let last = null;
    for (let i = 0; i <= steps; i++) {
      const t = i/steps;
      const p = curve(t);
      const t0 = closed ? (t-0.001+1)%1 : Math.max(0,t-0.001);
      const t1 = closed ? (t+0.001)%1 : Math.min(1,t+0.001);
      const dir = curve(t1).sub(curve(t0)).normalize();
      if (!last) last = abs(dir.y)<0.9 ? V(0,1,0) : V(1,0,0);
      let normal = last.clone().addScaledVector(dir,-last.dot(dir));
      if (normal.lengthSq()<0.00001) normal = V(0,0,1).cross(dir);
      normal.normalize();
      centers.push(p); normals.push(normal);
      binormals.push(dir.clone().cross(normal).normalize());
      last = normal;
    }
    if (closed) {
      normals[steps] = normals[0]; binormals[steps] = binormals[0];
    }
    batch.patch(sides,steps,col,kind,(u,v) => {
      const j = Math.round(v*steps), a = TAU*u;
      const r = typeof radius === 'function' ? radius(v,u) : radius;
      return centers[j].clone().addScaledVector(normals[j],r*cos(a))
        .addScaledVector(binormals[j],r*sin(a));
    }, {wrapU:true,wrapV:closed,...opts});
  }
  function ring(batch, center, radius, pipe, col, kind, n, m, wave = 0, lobes = 12) {
    batch.patch(m,n,col,kind,(u,v) => {
      const a = TAU*v, b = TAU*u;
      const r = radius+pipe*cos(b)+wave*sin(lobes*a);
      return V(center.x+r*cos(a),center.y+pipe*sin(b),center.z+r*sin(a));
    },{wrapU:true,wrapV:true});
  }
  function bezier(a,b,c,d) {
    return t => {
      const s = 1-t;
      return a.clone().multiplyScalar(s*s*s).addScaledVector(b,3*s*s*t)
        .addScaledVector(c,3*s*t*t).addScaledVector(d,t*t*t);
    };
  }
  function rotateY(p,a) {
    const x = p.x, z = p.z;
    p.x = x*cos(a)+z*sin(a); p.z = z*cos(a)-x*sin(a);
    return p;
  }
  function rotateZ(p,a) {
    const x = p.x, y = p.y;
    p.x = x*cos(a)-y*sin(a); p.y = x*sin(a)+y*cos(a);
    return p;
  }

  // Vanilla cocoon: each transverse arch is a separate squeezed piping loop.
  // The central bridge/flight opening is sampled, not guessed from its heading.
  const tunnelStart = 68, tunnelEnd = 204;
  const tunnelMid = (tunnelStart+tunnelEnd)/2;
  const tunnel = frame(sample(main,tunnelMid));
  const portal = frame(sample(main,tunnelEnd));
  const archCount = q(12,15,16);
  const spacing = (tunnelEnd-tunnelStart)/archCount;
  function archSite(s) {
    const f = frame(sample(main,s));
    const hw = width(main,s);
    return {f,hw};
  }
  function nearFlight(p, radius) {
    for (const e of flight) {
      const dx = p.x-e.x, dz = p.z-e.z;
      if (abs(dx*e.a+dz*e.b)<1.3+radius && abs(dx*e.b-dz*e.a)<e.w+radius) return true;
    }
    return false;
  }
  for (let j = 0; j < archCount; j++) {
    const s = tunnelStart+(j+0.5)*spacing;
    const {f,hw} = archSite(s);
    const rx = hw+5.3, ry = 16.8+0.75*sin(j*0.75);
    const thick = 3.65+0.27*sin(j*1.7);
    const axial = spacing*0.64;
    if (nearFlight(f.O,axial+0.6) && nearFlight(f.at(rx,0,0),axial) &&
        nearFlight(f.at(-rx,0,0),axial)) continue;
    const arch = (u,v) => {
      const a = PI*v, b = TAU*u;
      const fold = 1+0.065*cos(8*b+2.5*a)+0.024*cos(16*b-a);
      const dr = thick*fold*cos(b);
      return f.at((rx+dr)*cos(a),0.05+(ry+dr)*sin(a),axial*fold*sin(b));
    };
    world.patch(q(8,15,20),q(14,25,32),j%3===1?milk:vanilla,K.cream,arch,{
      wrapU:true,tint:(u,v) => 0.79+0.21*sin(PI*v)+0.035*cos(TAU*u*8)
    });
    if (!low) {
      const cord = t => arch(0.065+0.023*sin(t*PI*8),t);
      tube(world,cord,0.33,j%2?blush:lemon,K.cream,q(12,22,30),q(4,5,6));
    }
    for (const side of [-1,1]) {
      const x = side*rx;
      const p = f.at(x,0,0);
      const bottom = Math.min(terrain(p.x,p.z)-1.8,p.y-2.5);
      const height = p.y-bottom;
      oval(world,V(p.x,bottom+height*0.46,p.z),3.65,height*0.7+0.7,axial,
        j%2?vanilla:milk,K.cream,q(6,10,12),q(4,6,7),p => rotateY(p,f.a));
      const foot = f.at(side*(rx+2.6),-0.8,0.7);
      foot.y = Math.min(foot.y,terrain(foot.x,foot.z)+0.9);
      oval(world,foot,3.8,2.1,3.4,j%2?pink:blush,K.jelly,
        q(6,9,12),q(4,5,6),p => rotateY(p,f.a));
      if (!low && j%2===0) {
        const crumb = f.at(side*(rx+3.1),3.2,0.8);
        oval(world,crumb,0.91,0.91,0.91,gold,K.metal,8,5);
      }
    }
    const pearls = q(2,5,7);
    for (let k = 0; k < pearls; k++) {
      const a = PI*(k+0.5)/pearls;
      const p = f.at((rx+thick+0.23)*cos(a),(ry+thick+0.23)*sin(a),0);
      const r = k%2 ? 0.64 : 0.83;
      oval(world,p,r,r,r,k%3===0?gold:k%3===1?pink:milk,
        k%3===0?K.metal:K.jelly,q(5,7,8),q(3,4,5));
    }
  }

  // Portal face. The face and antennae sit on the outside of the tunnel shell.
  const headW = width(main,tunnelEnd)+6.3;
  world.patch(q(10,18,24),q(20,32,42),milk,K.cream,(u,v) => {
    const a=PI*v,b=TAU*u;
    const r=(1+0.048*cos(9*b+3*a))*cos(b);
    return portal.at((headW+4.2*r)*cos(a),0.2+(20.4+5.8*r)*sin(a),
      1.0+6.4*sin(b));
  },{wrapU:true,tint:(u,v)=>0.82+0.18*sin(PI*v)});
  for (const side of [-1,1]) {
    const cheek=portal.at(13.7*side,12.7,5.3);
    oval(world,cheek,3.3,2.0,1.85,pink,K.jelly,q(7,12,16),q(4,7,9),p=>rotateY(p,portal.a));
    for (let i=0;i<3&&!low;i++) {
      const p=portal.at(side*(12.6+i*0.9),13.05+0.40*sin(i*2.1),7.05);
      oval(world,p,0.27,0.27,0.21,milk,K.glow,7,4);
    }
    const base=portal.at(12.4*side,17.3,-0.6);
    const c1=portal.at(17.0*side,31,-2.0);
    const c2=portal.at(29.0*side,39.5,-4.2);
    const end=portal.at(25.5*side,46.8,-3.1);
    const stalk=bezier(base,c1,c2,end);
    tube(world,stalk,(v,u)=>1.22*(1-0.25*v)*(1+0.035*sin(TAU*u*6)),
      raspberry,K.jelly,q(14,25,34),q(6,9,12));
    const curl=t=>{
      const a=PI*1.68*t;
      const r=6.6-4.4*t;
      return portal.at(side*(18.9+r*cos(a)),46.8+r*sin(a),-3.1+1.2*t);
    };
    tube(world,curl,t=>0.94-0.30*t,raspberry,K.jelly,q(14,22,30),q(5,8,10));
    if (!low) {
      for (const path of [stalk,curl]) {
        const stripe=t=>{
          const p=path(t), a=TAU*t*(path===stalk?7:4);
          const tangent=path(Math.min(1,t+0.002)).sub(path(Math.max(0,t-0.002))).normalize();
          const n=portal.Z.clone().cross(tangent).normalize();
          const b=tangent.clone().cross(n).normalize();
          const r=path===stalk?1.22*(1-0.25*t):0.94-0.30*t;
          return p.addScaledVector(n,r*cos(a)).addScaledVector(b,r*sin(a));
        };
        tube(world,stripe,0.25,milk,K.cream,high?64:48,5);
      }
    }
    oval(world,curl(1),1.85,1.85,1.85,gold,K.metal,q(7,12,15),q(4,7,8));
  }
  const eyeGroup=new THREE.Group();
  eyeGroup.name='Blueberry eyes / blink';
  eyeGroup.position.copy(portal.at(0,19.2,6.0));
  eyeGroup.rotation.y=portal.a;
  group.add(eyeGroup);
  const eyes=new Batch();
  const pupils=new Batch();
  for (const side of [-1,1]) {
    const x=side*7.15;
    oval(eyes,V(x,0,0),4.8,5.65,3.45,deep,K.eye,q(10,18,24),q(6,11,14));
    oval(eyes,V(x,0.05,0.85),4.43,5.2,3.32,blue,K.berry,q(10,18,22),q(6,10,13));
    oval(pupils,V(x,0.12,3.05),2.95,3.8,1.72,deep,K.eye,q(9,16,20),q(5,9,12));
    oval(pupils,V(x-0.85,1.65,4.56),0.98,1.25,0.34,milk,K.glow,q(6,10,12),q(4,6,7));
    oval(pupils,V(x+1.15,-0.5,4.67),0.39,0.46,0.19,sky,K.glow,q(5,7,9),q(3,4,5));
  }
  // Animated objects are admitted only when their entire swept volume is clear.
  let eyeMesh=null,pupilMesh=null;
  const faceSafe=[-1,1].every(side=>{
    const p=portal.at(side*7.15,19.2,7.6);
    return diskClear(p.x,p.z,6.9,p.y-5.9,p.y+5.9);
  });
  if (faceSafe) {
    if (low) {
      const offset=eyes.p.length/3;
      eyes.p.push(...pupils.p);eyes.c.push(...pupils.c);eyes.a.push(...pupils.a);
      for(const i of pupils.i) eyes.i.push(i+offset);
      eyeMesh=eyes.mount(eyeGroup,'Blueberry face');
    } else {
      eyeMesh=eyes.mount(eyeGroup,'Glossy blueberry eyes');
      pupilMesh=pupils.mount(eyeGroup,'Looking pupils');
    }
  }
  const smile=t=>portal.at(5.0*(2*t-1),13.8+1.15*Math.pow(2*t-1,2),6.0);
  tube(world,smile,0.32,cherry,K.jelly,q(8,14,20),q(4,6,8));

  // Search for the four submerged hollows. The loop bounds and the crossing
  // establish the quadrants; terrain samples establish the actual lake centres.
  function lakeSite(sx,sz) {
    const ox=tunnel.O.x,oz=tunnel.O.z;
    const ex=sx>0?bounds.x1-ox:ox-bounds.x0;
    const ez=sz>0?bounds.z1-oz:oz-bounds.z0;
    let best=null,score=-Infinity;
    function consider(x,z,precise) {
      const h=terrain(x,z);
      let wet=0,depth=0;
      for(let k=0;k<12;k++) {
        const a=TAU*k/12;
        for(const r of [10,19,26]) {
          const y=terrain(x+r*cos(a),z+r*sin(a));
          wet+=y<water-0.02?1:0;
          depth+=clamp(water-y,-2,3);
        }
      }
      const dx=(x-ox)/Math.max(1,ex),dz=(z-oz)/Math.max(1,ez);
      const bias=Math.hypot(abs(dx)-0.65,abs(dz)-0.59);
      const dry=h>=water?45:0;
      let value=wet*3+depth*0.35-dry-bias*19-clamp(h-water,-5,5)*0.8;
      if(value<score-10&&!precise) return;
      if(!diskClear(x,z,22.8,water-0.4,water+11.5)) value-=160;
      if(value>score) {score=value;best={x,z};}
    }
    for(let x=0.22*ex;x<=ex*0.94;x+=8) {
      for(let z=0.18*ez;z<=ez*0.95;z+=8) consider(ox+sx*x,oz+sz*z,false);
    }
    if(!best) return null;
    const bx=best.x,bz=best.z;
    for(let i=-5;i<=5;i++) for(let j=-5;j<=5;j++) consider(bx+i*1.4,bz+j*1.4,true);
    if(!diskClear(best.x,best.z,21.9,water-0.5,water+11.5)) return null;
    return best;
  }
  const lakes=[];
  const sparks=[];
  function spark(p,size,col,phase,drift=0) {
    if(low||!clearBall(p,drift+0.35,p.y-drift,p.y+drift)) return;
    sparks.push({p,size,col:C(col),phase,drift});
  }
  function rosette(site,id) {
    const batch=new Batch();
    const base=V(0,0,0);
    const n=q(24,44,60),m=q(4,7,8);
    oval(batch,V(0,0.2,0),18.5,1.34,18.5,mint,K.jelly,n,q(4,7,9),
      (p,u,v)=>{const f=1+0.047*sin(TAU*u*12);p.x*=f;p.z*=f;});
    ring(batch,V(0,0.85,0),17.6,1.35,milk,K.cream,n,m,0.64,12);
    ring(batch,V(0,1.65,0),12.6,1.35,blush,K.cream,n,m,0.33,12);
    ring(batch,V(0,2.15,0),7.4,1.5,milk,K.cream,n,m,0.2,12);
    if(!low) {
      ring(batch,V(0,2.06,0),16.65,0.29,gold,K.metal,n,5,0.49,12);
      ring(batch,V(0,2.72,0),9.55,0.38,raspberry,K.jelly,n,5,0.17,12);
    }
    const petals=q(9,12,12);
    for(let i=0;i<petals;i++) {
      const a=TAU*i/petals;
      const p=V(14.3*cos(a),2.15,14.3*sin(a));
      oval(batch,p,4.2,1.55,2.3,i%2?peach:0xffb564,K.jelly,
        q(6,10,12),q(4,6,7),(p,u,v)=>{
          p.y+=0.075*p.x*p.x;
          p.z*=1-0.17*p.x/4.2;
          rotateY(p,-a);
        });
      if(!low) {
        const curve=t=>{
          const x=10.5+7.55*t;
          return V(x*cos(a),3.38+0.6*sin(PI*t),x*sin(a));
        };
        tube(batch,curve,t=>0.06+0.15*sin(PI*t),lemon,K.jelly,8,4);
      }
      const b=a+PI/petals;
      const berry=V(10.35*cos(b),3.05,10.35*sin(b));
      oval(batch,berry,1.87,1.8,1.87,blue,K.berry,q(6,9,11),q(4,6,7));
      if(!low) {
        const top=berry.clone();top.y+=1.68;
        ring(batch,top,0.48,0.15,deep,K.berry,10,4,0.1,5);
      }
      if(high) {
        const p=V(18.65*cos(b),2.65,18.65*sin(b));
        oval(batch,p,0.49,0.49,0.49,milk,K.glow,7,4);
      }
    }
    oval(batch,V(0,3.15,0),6.0,2.45,6.0,raspberry,K.jelly,q(10,18,22),q(5,9,11));
    oval(batch,V(0,5.72,0),4.3,4.3,4.3,gold,K.metal,q(12,20,26),q(7,12,15));
    if(!low) {
      ring(batch,V(0,4.05,0),4.7,0.45,lemon,K.glow,36,6,0.12,12);
      for(let i=0;i<10;i++) {
        const a=i*TAU/10;
        oval(batch,V(5.8*cos(a),4.45,5.8*sin(a)),0.53,0.6,0.53,milk,K.jelly,7,4);
      }
    }
    const mesh=batch.mount(group,'Floating peacock eye '+(id+1));
    mesh.position.set(site.x,water+0.42,site.z);
    lakes.push({mesh,site,id});
    // Ripples stay at the water surface rather than rising with the pastry.
    const rad=q(20.2,20.4,20.4);
    if(diskClear(site.x,site.z,22.6,water,water+0.19)) {
      ring(world,V(site.x,water+0.095,site.z),rad,0.075,0xb6fff0,K.ripple,q(32,56,72),3,0.22,6);
      if(!low) ring(world,V(site.x,water+0.075,site.z),21.85,0.047,0x92e9ef,K.ripple,64,3,0.16,7);
    }
    spark(V(site.x,water+6.9,site.z),11.5,0xffd365,id*0.3,0.25);
    if(!low) for(let i=0;i<10;i++) {
      const a=TAU*i/10;
      spark(V(site.x+5.5*cos(a),water+6+3*random(),site.z+5.5*sin(a)),
        0.35+0.65*random(),lemon,random(),0.6);
    }
  }
  let lakeId=0;
  for(const sx of [-1,1]) for(const sz of [-1,1]) {
    const p=lakeSite(sx,sz);
    if(p) rosette(p,lakeId);
    lakeId++;
  }

  // Butterfly gate. Each half is a closed, convex-thickness candy shell with
  // a scalloped outline. Ribs and settings are opaque, glass is drawn once.
  const gateS=900;
  const gate=frame(sample(main,gateS));
  const gateW=width(main,gateS);
  const wings=[];
  const flapMax=0.49;
  const edgePoints=[
    [0.5,7],[0,19],[1.4,32],[6.6,46],[15.5,55.5],[25.4,59],
    [34.8,55.3],[39.3,48],[38,40.2],[34.2,34],[28,29.1],
    [35.5,27.0],[39.0,21.2],[37.8,14.0],[32.4,8.5],
    [25.3,6.1],[20.9,7.8],[15.5,3.6],[8.4,3.0],[3.5,5.0]
  ];
  const outlineCurve=new THREE.CatmullRomCurve3(edgePoints.map(p=>V(p[0],p[1],0)),true,'catmullrom',0.42);
  function edgePoint(t) {
    t=((t%1)+1)%1;
    const p=outlineCurve.getPoint(t);
    const k=1+0.009*sin(t*TAU*20);
    p.x=15+(p.x-15)*k;p.y=25+(p.y-25)*k;
    return p;
  }
  function wingPoint(t,r,side) {
    const e=edgePoint(t);
    const x=mix(13.1,e.x,r),y=mix(25.2,e.y,r);
    const z=0.027*x+0.014*y+side*(0.24+1.28*(1-r*r));
    return V(x,y,z);
  }
  function wingWorld(base,sign,angle,p) {
    const x=p.x*cos(angle)+p.z*sin(angle);
    const z=p.z*cos(angle)-p.x*sin(angle);
    return base.clone().addScaledVector(gate.X,sign*x).addScaledVector(gate.Z,z)
      .addScaledVector(V(0,1,0),p.y);
  }
  function gateHalf(sign) {
    // Extra setback covers shell thickness and the complete angular sweep.
    let setback=gateW+7.5;
    let base=gate.at(sign*setback,0,0);
    for(let j=0;j<18;j++) {
      let ok=true;
      for(let k=0;k<=6;k++) {
        const p=wingWorld(base,sign,flapMax*k/6,V(1.0,5,0));
        if(!clearBall(p,2.05,base.y-6,base.y+13)) ok=false;
      }
      if(ok) break;
      setback+=0.8;base=gate.at(sign*setback,0,0);
    }
    const parent=new THREE.Group();
    parent.name=sign<0?'Gate / right wing':'Gate / left wing';
    parent.position.copy(base);
    parent.rotation.y=gate.a;
    parent.scale.x=sign;
    group.add(parent);
    const pivot=new THREE.Group();parent.add(pivot);
    const test=(a,b,c)=>{
      // Bound each sub-arc independently. Sagitta padding covers rotation
      // between samples, including the extrema between two angular endpoints.
      const steps=5;
      let A=wingWorld(base,sign,0,a),B=wingWorld(base,sign,0,b),D=wingWorld(base,sign,0,c);
      for(let j=1;j<=steps;j++) {
        const angle=flapMax*j/steps;
        const E=wingWorld(base,sign,angle,a),F=wingWorld(base,sign,angle,b),G=wingWorld(base,sign,angle,c);
        if(blocked(Math.min(A.x,B.x,D.x,E.x,F.x,G.x),Math.max(A.x,B.x,D.x,E.x,F.x,G.x),
          Math.min(A.y,B.y,D.y),Math.max(A.y,B.y,D.y),
          Math.min(A.z,B.z,D.z,E.z,F.z,G.z),Math.max(A.z,B.z,D.z,E.z,F.z,G.z),0.09)) return false;
        A=E;B=F;D=G;
      }
      return true;
    };
    const metal=new Batch(test);
    const glass=low?metal:new Batch(test);
    const n=q(36,72,96),m=q(4,7,10);
    for(const s of [-1,1]) {
      glass.patch(n,m,sign<0?0xf04b90:0xf75b81,K.glass,
        (u,v)=>wingPoint(u,v,s),{wrapU:true,
          tint:(u,v)=>0.76+0.21*v+0.11*sin(TAU*u*3+v*6)});
    }
    glass.patch(n,1,pink,K.glass,(u,v)=>wingPoint(u,1,2*v-1),{wrapU:true});
    const rim=t=>wingPoint(t,1,0);
    tube(metal,rim,0.77,gold,K.metal,n,q(5,7,9),true);
    const heart=V(2.2,9.2,0.62);
    const targets=low?[0.11,0.27,0.4,0.54,0.69,0.81]:
      [0.075,0.15,0.235,0.31,0.385,0.465,0.54,0.62,0.70,0.78,0.88];
    for(let i=0;i<targets.length;i++) {
      const t=targets[i],e=rim(t);
      const curve=bezier(heart,V(5.4,16,0.9),V(e.x*0.55+4,e.y*0.86,1.0),e);
      tube(metal,curve,v=>0.61-0.29*v,gold,K.metal,q(7,13,17),q(4,6,7));
    }
    for(const w of [[22.7,43.2,8.7,10.0],[24.4,17.6,6.5,6.6]]) {
      const [x,y,rx,ry]=w;
      const setting=(r,z,col,kind,depth)=>{
        oval(metal,V(x,y,z),rx*r,ry*r,depth,col,kind,q(9,15,19),q(5,8,10),
          p=>rotateZ(p,-0.31));
      };
      setting(1.0,0.95,gold,K.metal,1.55);
      setting(0.88,1.02,milk,K.cream,1.86);
      setting(0.74,1.10,blue,K.berry,2.12);
      setting(0.53,1.17,0x32d6bd,K.jelly,2.40);
      setting(0.35,1.24,deep,K.eye,2.58);
      if(!low) {
        oval(metal,V(x-1.45,y+1.65,-1.38),1.01,1.29,0.52,lemon,K.glow,10,6);
        oval(metal,V(x-1.45,y+1.65,3.87),1.01,1.29,0.52,milk,K.glow,10,6);
      }
    }
    const beads=q(7,19,28);
    for(let i=0;i<beads;i++) {
      const p=rim((i+0.5)/beads);
      const r=i%3===0?1.06:0.71;
      oval(metal,p,r,r,r,i%3===0?milk:lemon,i%3===0?K.jelly:K.glow,q(5,7,8),q(3,4,5));
    }
    metal.mount(pivot,'Honey filigree and peacock cabochons');
    if(!low) {
      const shell=glass.mount(pivot,'Spun raspberry glass',glassMat);
      if(shell) shell.renderOrder=3;
    }
    wings.push({pivot,sign,base});
    // Biscuit pedestal is fixed; only the butterfly moves on its sugar hinge.
    const floor=Math.min(terrain(base.x,base.z),base.y)-3.5;
    const center=base.clone();center.y=(floor+base.y+7)/2;
    const depth=base.y+7-floor;
    world.patch(q(10,18,24),q(4,7,9),almond,K.biscuit,(u,v)=>{
      const a=TAU*u,r=(3.25+0.8*cos(PI*v))*(1+0.045*cos(8*a));
      return V(center.x+r*cos(a),floor+depth*v,center.z+r*sin(a));
    },{wrapU:true});
    oval(world,V(base.x,base.y+7,base.z),3.15,2.1,3.15,raspberry,K.jelly,q(8,13,16),q(5,7,9));
    for(let j=0;j<3;j++) ring(world,V(base.x,base.y+1.2+j*2.3,base.z),
      3.42-j*0.32,0.38,j===1?milk:gold,j===1?K.cream:K.metal,q(12,20,26),q(4,6,7));
    if(!low) for(let i=0;i<q(0,48,80);i++) {
      const x=4+random()*35,y=5+random()*51,z=(random()-0.5)*10;
      const p=wingWorld(base,sign,0.2,V(x,y,z));
      spark(p,0.3+random()*1.05,i%4===0?milk:gold,random(),0.8+random()*1.7);
    }
  }
  gateHalf(-1);gateHalf(1);

  // Nectar flower. Find the lake adjacent to the nectar branch, then choose
  // a submerged position near the branch with clearance for the whole bloom.
  const nectar=branches.find(b=>b.name==='nektar');
  function flowerSite() {
    if(!lakes.length) return null;
    const branch=nectar?branchRoad.filter(e=>e.r===nectar):branchRoad;
    const approach=frame(sample(main,tunnelStart));
    let selected=null,best=Infinity;
    for(const lake of lakes) {
      const site=lake.site;
      let nearest=null,d=Infinity;
      for(const p of branch) {
        const r=Math.hypot(site.x-p.x,site.z-p.z);
        if(r<d) {d=r;nearest=p;}
      }
      // The jumping branch belongs to the lobe on the approach side of the cocoon.
      const sameX=(site.x-tunnel.O.x)*(approach.O.x-tunnel.O.x)>0;
      const sameZ=(site.z-tunnel.O.z)*(approach.O.z-tunnel.O.z)>0;
      const cost=(nearest?d:0)+(sameX?0:65)+(sameZ?0:55);
      if(cost<best) {best=cost;selected={site,nearest};}
    }
    if(!selected) return null;
    const {site,nearest}=selected;
    const target=nearest||approach.O;
    const a0=Math.atan2(target.z-site.z,target.x-site.x);
    let choice=null,score=-Infinity;
    for(let k=0;k<48;k++) {
      const a=a0+TAU*k/48;
      for(const r of [29,33,37,41,46]) {
        const x=site.x+r*cos(a),z=site.z+r*sin(a);
        const h=terrain(x,z);
        if(!diskClear(x,z,19.7,Math.min(h,water)-5,water+31)) continue;
        const d=Math.hypot(target.x-x,target.z-z);
        const wet=h<water?10:0;
        const value=wet-0.28*d-0.08*r+1.6*cos(a-a0);
        if(value>score) {score=value;choice={x,z,a,h,site};}
      }
    }
    return choice;
  }
  const flower=flowerSite();
  if(flower) {
    const {x,z,a,h,site}=flower;
    const top=V(x,water+16.2,z);
    const bottom=V(x+2.1*cos(a),Math.min(h,water)-4.2,z+2.1*sin(a));
    const stem=bezier(bottom,V(x+4,water+4,z-2),V(x-3,water+11,z+3),top);
    tube(world,stem,(v,u)=>(2.35-0.64*v)*(1+0.07*cos(TAU*u*8)),mint,K.jelly,
      q(10,18,24),q(7,11,14));
    for(let i=0;i<3;i++) {
      const b=a+TAU*i/3;
      const c=stem(0.32+i*0.13);
      c.x+=5*cos(b);c.z+=5*sin(b);
      oval(world,c,6.9,1.02,3.35,i%2?mint:0x43be92,K.jelly,q(7,11,14),q(4,7,8),p=>{
        p.y+=0.27*p.x+0.042*p.x*p.x;rotateY(p,-b);
      });
    }
    const tilt=0.29;
    const orient=p=>{
      rotateZ(p,tilt);rotateY(p,-a);return p;
    };
    const local=(x,y,z)=>orient(V(x,y,z)).add(top);
    const layers=low?2:3;
    for(let layer=0;layer<layers;layer++) {
      const count=layer===0?12:layer===1?10:8;
      for(let i=0;i<count;i++) {
        const b=TAU*(i+0.5*layer)/count;
        const l=layer===0?8.6:layer===1?7.1:5.8;
        const w=layer===0?3.9:layer===1?3.65:3.1;
        const d=layer===0?9.5:layer===1?8.0:6.5;
        const cy=layer*1.15;
        const center=local(d*cos(b),cy,d*sin(b));
        const col=layer===0?(i%2?blush:0xffd4bd):layer===1?(i%2?pink:0xf9608e):raspberry;
        oval(world,center,l,1.12,w,col,layer===0?K.biscuit:K.jelly,
          q(7,12,16),q(4,7,9),(p,u,v)=>{
            const t=p.x/l;
            p.z*=1-0.20*t;
            p.y+=1.8*t*t+0.95*t+0.10*p.z*p.z;
            rotateY(p,-b);orient(p);
          });
        if(!low&&layer<2) {
          const line=t=>{
            const s=2*t-1;
            const r=d+l*s*0.9;
            return local(r*cos(b),cy+1.08+1.8*s*s+0.95*s,r*sin(b));
          };
          tube(world,line,t=>0.07+0.13*sin(PI*t),layer===0?milk:blush,K.cream,10,4);
        }
      }
    }
    oval(world,local(0,3.1,0),6.8,4.55,6.8,cherry,K.jelly,q(12,20,24),q(7,11,14),orient);
    const drupelets=q(12,29,42);
    for(let i=0;i<drupelets;i++) {
      const b=i*2.39996323,r=5.95*Math.sqrt((i+0.4)/drupelets);
      const y=3.35+4.1*Math.sqrt(Math.max(0,1-r*r/45));
      const p=local(r*cos(b),y,r*sin(b));
      oval(world,p,1.30,1.34,1.30,i%3?raspberry:0xff3966,K.jelly,q(5,8,10),q(3,5,6));
    }
    const stamens=q(6,10,13);
    for(let i=0;i<stamens;i++) {
      const b=TAU*i/stamens,r=6.3;
      const p0=local(4.6*cos(b),3,4.6*sin(b));
      const p1=local(6*cos(b),5.8,6*sin(b));
      const p2=local(7.1*cos(b),7,7.1*sin(b));
      const p3=local(r*cos(b),8.5+1.6*sin(i*2.3),r*sin(b));
      tube(world,bezier(p0,p1,p2,p3),0.21,lemon,K.metal,q(5,9,12),q(4,5,6));
      oval(world,p3,0.76,1.03,0.76,gold,K.glow,q(6,8,10),q(4,5,6));
      spark(p3,3.4,0xffd65a,random(),0.12);
    }
    // Syrup falls only over wet terrain; swept drop cylinders are tested too.
    for(let i=0;i<7;i++) {
      const b=PI+(i-3)*0.25;
      const p=local(6.3*cos(b),2.35,6.3*sin(b));
      const dx=site.x-p.x,dz=site.z-p.z;
      const d=Math.hypot(dx,dz)||1;
      let tip=p.clone();
      for(let k=0;k<=12;k++) {
        const x=p.x+dx/d*k,z=p.z+dz/d*k;
        if(terrain(x,z)<water-0.05&&diskClear(x,z,1.05,water,p.y+1)) {
          tip=V(x,p.y-1.8,z);break;
        }
      }
      if(terrain(tip.x,tip.z)>=water-0.05) continue;
      if(!diskClear(tip.x,tip.z,1.15,water-0.2,tip.y+1.5)) continue;
      const root=p.clone();root.y+=0.5;
      const mid=p.clone().lerp(tip,0.53);mid.y+=0.65;
      tube(world,bezier(root,mid,tip.clone().add(V(0,0.6,0)),tip),
        t=>0.48-0.23*t,raspberry,K.jelly,q(6,10,13),q(4,6,7));
      const fall=Math.max(0.1,tip.y-water-0.9);
      const drop=tip.clone();drop.y-=0.4;
      if(low) drop.y-=fall*random();
      oval(world,drop,0.48,0.88,0.48,raspberry,low?K.jelly:K.drop,
        q(5,8,10),q(3,5,6),(p,u,v)=>{p.x*=1-0.4*v;p.z*=1-0.4*v;},
        {phase:random(),fall});
      if(!low) ring(world,V(tip.x,water+0.09,tip.z),0.92,0.045,pink,K.ripple,14,3);
    }
  }

  // Outer-loop embroidery. Estimate signed curvature over a sufficiently long
  // chord to avoid switching sides at individual spline knots. Look ahead for
  // reversals, flip the colour sequence, and leave breathing room at crossings.
  const kisses=[],berries=[];
  function turn(s) {
    const a=sample(main,wrap(s-14)).yaw,b=sample(main,wrap(s+14)).yaw;
    return Math.atan2(sin(b-a),cos(b-a));
  }
  let lastSide=0,pattern=0;
  const stride=low?8.5:7.0;
  for(let s=2;s<length;s+=stride) {
    if((s>=tunnelStart-12&&s<=tunnelEnd+12)||(s>=865&&s<=1276)) continue;
    const curvature=turn(s);
    const future=turn(wrap(s+14));
    const side=abs(future)>0.025?Math.sign(future):abs(curvature)>0.018?Math.sign(curvature):lastSide;
    if(!side) continue;
    // Increasing yaw bends toward local +X; positive d is the outside.
    if(lastSide&&side!==lastSide) pattern^=1;
    lastSide=side;
    const r=0.93+0.37*random(),height=1.8+1.25*random();
    const d=side*(width(main,s)+4.7+0.42*sin(s*0.21));
    const p=sample(main,s,d);
    const h=terrain(p.x,p.z);
    if(h<water-0.05||abs(h-p.y)>4.0) continue;
    if(!diskClear(p.x,p.z,r+0.22,h-0.65,h+height+0.3)) continue;
    const color=pattern?pink:vanilla;
    kisses.push({p:V(p.x,h-0.28,p.z),r,h:height,a:random()*TAU,color});
    pattern^=1;
    const ss=wrap(s+stride*0.50);
    const bp=sample(main,ss,side*(width(main,ss)+4.75));
    const bh=terrain(bp.x,bp.z);
    if(bh<water-0.02||abs(bh-bp.y)>4) continue;
    const br=0.68+0.30*random();
    if(!diskClear(bp.x,bp.z,br+0.12,bh-0.25,bh+br*2.1)) continue;
    berries.push({p:V(bp.x,bh+br*0.72,bp.z),r:br,h:br,a:random()*TAU,color:blue});
  }
  const staticMesh=world.mount(group,'Cocoon, nectar blossom and spun-sugar foundations');
  if(staticMesh&&!low) {
    // Shader-displaced syrup remains inside a conservative culling volume.
    staticMesh.geometry.boundingSphere.radius+=24;
  }
  function triangleCount() {
    let n=0;
    group.traverse(o=>{
      if(!o.isMesh) return;
      const g=o.geometry;
      n+=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
    });
    return n;
  }
  const maxTriangles=low?39800:high?248000:182000;
  const remaining=Math.max(0,maxTriangles-triangleCount());
  let kn=q(7,12,15),km=q(4,6,8),bn=q(5,8,10),bm=q(3,5,6);
  function embroideryCost() {
    return kisses.length*kn*(2*km-1)+berries.length*bn*2*(bm-1);
  }
  while(embroideryCost()>remaining&&(kn>5||km>3||bn>5||bm>3)) {
    if(kn>5) kn--;
    else if(km>3) km--;
    else if(bn>5) bn--;
    else bm--;
  }
  const fraction=Math.min(1,remaining/Math.max(1,embroideryCost()));
  function instances(list,batch,name) {
    if(!list.length) return;
    const count=Math.floor(list.length*fraction);
    if(!count) return;
    const mesh=new THREE.InstancedMesh(batch.geometry(),opaque,count);
    mesh.name=name;
    const matrix=new THREE.Matrix4(),quat=new THREE.Quaternion();
    const up=V(0,1,0);
    for(let i=0;i<count;i++) {
      const item=list[Math.floor(i*list.length/count)];
      quat.setFromAxisAngle(up,item.a);
      matrix.compose(item.p,quat,V(item.r,item.h,item.r));
      mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,C(item.color));
    }
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();
    mesh.castShadow=mesh.receiveShadow=false;
    group.add(mesh);
  }
  const kiss=new Batch();
  kiss.patch(kn,km,0xffffff,K.cream,(u,v)=>{
    const a=TAU*u+1.65*v;
    const body=Math.pow(Math.max(0,1-v),0.56)*(0.92+0.27*sin(PI*v));
    const r=body*(1+0.135*cos(6*a-7*v));
    return V(r*cos(a)+0.29*v*v*v,v,r*sin(a)+0.095*v*v);
  },{wrapU:true,tint:(u,v)=>0.77+0.20*v+0.07*cos(TAU*u*6)});
  // Remove the degenerate half of the last tip band.
  const tipStart=(km-1)*kn*6;
  const tip=[];
  for(let i=tipStart;i<kiss.i.length;i+=6) tip.push(kiss.i[i],kiss.i[i+1],kiss.i[i+2]);
  kiss.i.length=tipStart;kiss.i.push(...tip);
  const berry=new Batch();
  oval(berry,V(),1,0.98,1,0xffffff,K.berry,bn,bm,(p,u,v)=>{
    const a=TAU*u;
    if(v>0.70) p.y-=0.12*Math.pow((v-0.70)/0.30,2);
    const r=1+0.035*cos(5*a)*v;
    p.x*=r;p.z*=r;
  });
  instances(kisses,kiss,'Piped vanilla and raspberry kisses');
  instances(berries,berry,'Wild blueberry embroidery');

  // One additive point pass. Point sizes are in metres and perspective-scaled.
  // Stars have a finite soft core and a cross-shaped diffraction glint.
  if(!low&&sparks.length) {
    const positions=[],colors=[],params=[];
    for(const s of sparks) {
      positions.push(s.p.x,s.p.y,s.p.z);
      colors.push(s.col.r,s.col.g,s.col.b);
      params.push(s.size,s.phase,s.drift);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('tint',new THREE.Float32BufferAttribute(colors,3));
    geometry.setAttribute('pollen',new THREE.Float32BufferAttribute(params,3));
    geometry.computeBoundingSphere();geometry.boundingSphere.radius+=5;
    const uniforms=THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
    uniforms.uTime=time;uniforms.uPixels={value:600};
    const mat=new THREE.ShaderMaterial({
      uniforms,fog:true,transparent:true,depthWrite:false,
      blending:THREE.AdditiveBlending,
      vertexShader:`
        #include <common>
        #include <fog_pars_vertex>
        attribute vec3 tint;
        attribute vec3 pollen;
        uniform float uTime;
        uniform float uPixels;
        varying vec3 vTint;
        varying float vGlow;
        varying float vHalo;
        void main(){
          float phase=pollen.y*6.2831853;
          float a=uTime*0.85+phase;
          vec3 p=position+vec3(sin(a)*0.49,sin(a*1.51)*0.71,cos(a)*0.49)*pollen.z;
          vec4 mvPosition=modelViewMatrix*vec4(p,1.0);
          gl_Position=projectionMatrix*mvPosition;
          float size=pollen.x*uPixels*projectionMatrix[1][1]/max(1.0,-mvPosition.z);
          gl_PointSize=clamp(size,1.0,88.0);
          vTint=tint;
          vGlow=(0.64+0.35*sin(phase*3.0+uTime*2.7))*smoothstep(0.3,1.8,size);
          vHalo=step(2.0,pollen.x);
          #include <fog_vertex>
        }
      `,
      fragmentShader:`
        #include <common>
        #include <fog_pars_fragment>
        varying vec3 vTint;
        varying float vGlow;
        varying float vHalo;
        void main(){
          vec2 p=gl_PointCoord*2.0-1.0;
          float r=dot(p,p);
          float core=exp(-r*8.0);
          float rays=exp(-abs(p.x*p.y)*58.0)*max(0.0,1.0-r);
          float aura=exp(-r*3.7)*max(0.0,1.0-r);
          float opacity=mix(core+0.5*rays,0.42*aura,vHalo)*vGlow;
          gl_FragColor=vec4(vTint*1.25,opacity);
          #include <fog_fragment>
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    const points=new THREE.Points(geometry,mat);
    const viewport=new THREE.Vector4();
    points.name='Golden pollen and sugar halos';points.renderOrder=4;
    points.onBeforeRender=renderer=>{
      renderer.getCurrentViewport(viewport);
      uniforms.uPixels.value=viewport.w*0.5;
    };
    group.add(points);
  }

  // Expose measured construction statistics for the track's performance HUD.
  let calls=0;
  group.traverse(o=>{if(o.isMesh||o.isPoints) calls++;});
  group.userData.motylDecor={quality,drawCalls:calls,triangles:triangleCount(),
    lakes:lakes.length,flower:!!flower,kisses:Math.floor(kisses.length*fraction),
    blueberries:Math.floor(berries.length*fraction),pollen:sparks.length};
  let lastTime=NaN,boost=0,phase=0;
  return function animateMotylDecor(t,mainS) {
    if(!Number.isFinite(t)) return;
    const dt=Number.isFinite(lastTime)?clamp(t-lastTime,0,0.15):0;
    lastTime=t;time.value=t;
    let proximity=0;
    if(Number.isFinite(mainS)) {
      const ds=abs(wrap(mainS-gateS+length*0.5)-length*0.5);
      const u=clamp(1-ds/105,0,1);
      proximity=u*u*(3-2*u);
    }
    boost+=(proximity-boost)*(1-Math.exp(-dt*5.5));
    phase+=dt*boost*3.65;
    const wave=0.5+0.5*sin(t*0.72+phase+0.35);
    for(const w of wings) {
      w.pivot.rotation.y=0.035+(flapMax-0.035)*(0.12+0.88*wave);
    }
    for(const l of lakes) {
      const k=l.id;
      l.mesh.position.y=water+0.42+0.21*sin(t*0.81+k*1.71);
      l.mesh.rotation.y=k*0.79+(k%2?1:-1)*t*(0.044+0.004*k);
      l.mesh.rotation.x=0.009*sin(t*0.56+k);
      l.mesh.rotation.z=0.009*cos(t*0.62+k*2.1);
    }
    if(eyeMesh) {
      const cycle=((t+1.7)%6.7+6.7)%6.7;
      const blink=Math.exp(-Math.pow((cycle-4.85)/0.125,2))+
        0.74*Math.exp(-Math.pow((cycle-5.25)/0.093,2));
      eyeGroup.scale.y=Math.max(0.075,1-0.944*blink);
      if(pupilMesh) {
        pupilMesh.position.x=0.52*sin(t*0.53+0.4)+0.18*sin(t*1.21);
        pupilMesh.position.y=0.36*cos(t*0.65)-0.15;
      }
    }
  };
}
