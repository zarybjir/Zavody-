import * as THREE from 'three';

// Chocolate Canyon — the Bonbon Works.
// All dimensions are metres. Local +X is LEFT of the direction of travel.
export function buildHall(root, track, quality) {
  const low = quality === 'low';
  const high = quality === 'high';
  const road = track.main;
  const centre = road.at(832, 0, {});
  const cs = Math.cos(centre.yaw);
  const sn = Math.sin(centre.yaw);
  const PI = Math.PI;
  const TAU = 2 * PI;
  const V = THREE.Vector3;
  const M = THREE.Matrix4;
  const C = THREE.Color;
  const hall = new THREE.Group();
  hall.name = 'Chocolate Canyon / The Bonbon Works';
  hall.position.set(centre.x, centre.y, centre.z);
  hall.rotation.y = centre.yaw;
  root.add(hall);

  const local = p => {
    const dx = p.x - centre.x, dz = p.z - centre.z;
    return new V(cs * dx - sn * dz, p.y - centre.y, sn * dx + cs * dz);
  };
  const terrain = (x, z) => track.terrainH(
    centre.x + x * cs + z * sn,
    centre.z - x * sn + z * cs
  ) - centre.y;
  const rows = [];
  let ymax = -Infinity, ymin = Infinity;
  let wallX = 15.2;
  let bottom = -38;
  for (let s = 806; s <= 858; s += 2) {
    const hw = road.hw[road.index(s)];
    const p = local(road.at(s, 0, {}));
    const row = { s, hw, p, at: d => local(road.at(s, d, {})) };
    rows.push(row);
    ymax = Math.max(ymax, p.y);
    ymin = Math.min(ymin, p.y);
    for (const side of [-1, 1]) {
      const edge = row.at(side * (hw + 7.05));
      wallX = Math.max(wallX, Math.abs(edge.x) + 0.15);
      ymax = Math.max(ymax, row.at(side * hw).y);
    }
    for (let x = -46; x <= 46; x += 4) {
      const h = terrain(x, p.z);
      if (Number.isFinite(h)) bottom = Math.min(bottom, h - 4);
    }
  }
  bottom = Math.min(bottom, ymin - 37);
  const H = ymax;
  const floorY = ymin - 0.12;
  const radius = low ? 8 : high ? 24 : 16;
  const tubeSides = low ? 5 : high ? 12 : 8;
  const ringSides = low ? 4 : high ? 8 : 6;
  const detail = !low;
  const sides = [-1, 1];
  const seed = n => {
    let x = (n + 0x6d2b79f5) | 0;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };

  // Palette is specified in display sRGB, then converted by THREE.Color.
  const dark = 0x391826, cocoa = 0x713326, chocolate = 0x95452e;
  const fudge = 0x562329, biscuit = 0xd78a49, wafer = 0xf3b864;
  const cream = 0xffe7b0, ivory = 0xfff2d5, copper = 0xd16c37;
  const rose = 0xff9b60, brass = 0xe9ad45, gold = 0xffcf67;
  const mint = 0x58d6b0, teal = 0x237e79, berry = 0xd72f58;
  const pink = 0xff7897, iron = 0x4c3541, rubber = 0x281a2b;
  const syrup = 0x74301d, amber = 0xffac42, lemon = 0xffe69a;
  const white = 0xfff4ca;

  // Surface codes are intentionally shared by architectural and moving meshes.
  const PLAIN = 0, BRICK = 1, METAL = 2, COOKIE = 3, ICING = 4;
  const TILE = 5, WINDOW = 6, FLOW = 7, BELT = 8, STRIPE = 9;
  const BAND = 10, GLASS = 11, BULB = 12, GAUGE = 13, CANDY = 14;
  const GRATE = 15, LAMP = 16, PANEL = 17, LIQUID = 18;
  const clock = { value: 0 };

  const vertex = `
    #include <common>
    #include <fog_pars_vertex>
    attribute vec2 recipe;
    attribute vec3 color;
    varying vec3 vPaint;
    varying vec3 vP;
    varying vec3 vN;
    varying vec2 vST;
    varying vec2 vRecipe;
    void main() {
      vec4 p = vec4(position, 1.0);
      vec3 n = normal;
      #ifdef USE_INSTANCING
        mat3 im = mat3(instanceMatrix);
        n /= max(vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])),vec3(0.00001));
        n = im * n;
        p = instanceMatrix * p;
      #endif
      vP = p.xyz;
      vN = normalize(n);
      vST = uv;
      vRecipe = recipe;
      vPaint = color;
      #ifdef USE_INSTANCING_COLOR
        vPaint *= instanceColor;
      #endif
      vec4 mvPosition = modelViewMatrix * p;
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }
  `;

  const fragment = `
    #include <common>
    #include <fog_pars_fragment>
    uniform float uTime;
    uniform vec3 uEye;
    uniform vec3 uSun;
    uniform float uTop;
    varying vec3 vPaint;
    varying vec3 vP;
    varying vec3 vN;
    varying vec2 vST;
    varying vec2 vRecipe;
    float hash21(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
      p3 += dot(p3,p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }
    float noise2(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f*f*(3.0-2.0*f);
      return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),
                 mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y);
    }
    float lineAA(float d, float w, float aa) {
      return 1.0-smoothstep(w-aa,w+aa,d);
    }
    float rounded(vec2 p, vec2 b, float r) {
      vec2 q = abs(p)-b+r;
      return min(max(q.x,q.y),0.0)+length(max(q,0.0))-r;
    }
    void main() {
      vec3 N = normalize(vN);
      if (!gl_FrontFacing) N = -N;
      vec3 V = normalize(uEye-vP);
      vec2 st = vST;
      vec2 fw = max(fwidth(st),vec2(.0001));
      float aa = clamp(max(fw.x,fw.y),.001,.24);
      float k = floor(vRecipe.x+.5);
      float room = vRecipe.y;
      vec3 albedo = vPaint;
      float relief = 0.0;
      float spec = .15;
      float gloss = 22.0;
      float glow = 0.0;
      float metallic = 0.0;
      float fine = 1.0-smoothstep(.035,.25,aa);
      float grain = noise2(st*vec2(7.0,10.0));
      albedo *= .975+.05*grain;
      if (k == 1.0) {
        vec2 q = st/vec2(1.68,.78);
        q.x += .5*mod(floor(q.y),2.0);
        vec2 id = floor(q);
        vec2 f = (fract(q)-.5)*vec2(1.68,.78);
        float d = rounded(f,vec2(.804,.354),.075);
        float bar = 1.0-smoothstep(-.045-aa,.015+aa,d);
        float bevel = 1.0-smoothstep(-.14,.0,d);
        float emboss = lineAA(abs(d+.135),.012,aa);
        albedo *= mix(.30,.83+.34*hash21(id),bar);
        albedo *= 1.0-.105*emboss*fine;
        relief = .085*bevel+.009*grain-.012*emboss;
        spec = .38;
        gloss = 32.0;
      } else if (k == 2.0 || k == 10.0) {
        float brush = noise2(st*vec2(1.6,94.0));
        float tarnish = noise2(st*.78);
        albedo *= .88+.19*tarnish+.13*(brush-.5)*fine;
        relief = .003*brush*fine;
        spec = 1.05;
        metallic = .88;
        gloss = 58.0;
        if (k == 10.0) {
          vec2 q = vec2(mod(st.x+.32,.64)-.32,st.y);
          float r = length(q);
          float bead = 1.0-smoothstep(.055-aa,.085+aa,r);
          float inset = lineAA(abs(r-.093),.009,aa);
          albedo *= 1.0+.26*bead-.40*inset;
          relief += .047*bead-.008*inset;
        }
      } else if (k == 3.0) {
        float warp = noise2(st*vec2(.7,3.0));
        float rings = sin(36.0*st.y+6.0*warp+1.4*sin(st.x*3.0));
        vec2 q = fract(st/.34)-.5;
        float pit = 1.0-smoothstep(.065,.13+aa,length(q));
        albedo *= .84+.21*warp+.071*rings*fine-.22*pit*fine;
        relief = .008*rings*fine-.016*pit;
        spec = .08;
      } else if (k == 4.0) {
        float flute = cos(st.x*19.0+sin(5.0*st.y)*1.5);
        relief = .017*flute*fine;
        albedo *= .98+.045*flute*fine;
        spec = .5;
        gloss = 38.0;
      } else if (k == 5.0) {
        vec2 q = st/.91;
        vec2 cell = floor(q);
        vec2 f = abs(fract(q)-.5);
        float check = mod(cell.x+cell.y,2.0);
        float edge = .5-max(f.x,f.y);
        float mask = smoothstep(.008,.035+aa,edge);
        albedo = mix(vec3(.105,.036,.033),vec3(.88,.57,.30),check);
        albedo *= .38+.62*mask;
        relief = .026*mask;
        spec = .48;
        gloss = 50.0;
      } else if (k == 6.0) {
        vec2 q = st/vec2(.95,1.35);
        vec2 cell = floor(q);
        vec2 f = abs(fract(q)-.5);
        float edge = .5-max(f.x,f.y);
        float pane = smoothstep(.027,.057+aa,edge);
        float hot = .65+.35*hash21(cell);
        albedo = mix(vec3(.11,.045,.028),albedo*hot,pane);
        glow = pane*(1.1+.8*hot+.15*sin(cell.x+uTime*.8));
        relief = -.035*pane;
        spec = .6;
      } else if (k == 7.0 || k == 11.0 || k == 18.0) {
        float t = uTime;
        vec2 q = st;
        q.y += t*(k==18.0?.46:2.05);
        float river = noise2(vec2(q.x*5.0,q.y*1.7));
        float curls = sin(16.0*q.x+2.5*river+sin(q.y*4.0));
        float ribbon = pow(max(0.0,curls),5.0);
        albedo *= .76+.32*river+.32*ribbon;
        relief = .027*river+.015*curls;
        gloss = 76.0;
        spec = 1.16;
        if (k == 11.0) {
          vec2 g = vec2(st.x*2.7,(st.y-t*1.12)*2.2);
          vec2 cell = floor(g);
          vec2 f = fract(g)-.5;
          f.x += .15*sin(cell.y*3.0+t*1.8);
          float r = length(f);
          float bubble = lineAA(abs(r-.15-.07*hash21(cell)),.026,aa);
          albedo += vec3(.64,.42,.15)*bubble;
          albedo += vec3(.14,.20,.23)*pow(max(0.0,sin(st.x*5.0)),12.0);
          glow = .39+.58*bubble;
          metallic = .35;
        }
      } else if (k == 8.0) {
        vec2 q = vec2(st.x,st.y-uTime*2.5);
        float seam = abs(fract(q.y/.52)-.5);
        float slat = smoothstep(.025,.053+aa,seam);
        float groove = .5+.5*cos(q.x*39.0);
        albedo *= (.45+.55*slat)*(.89+.11*groove*fine);
        relief = .025*slat+.004*groove;
        spec = .32;
      } else if (k == 9.0) {
        float q = fract(st.y*.31+st.x*.105);
        float band = smoothstep(.02,.06+aa,q)*(1.0-smoothstep(.50,.55+aa,q));
        albedo = mix(albedo,vec3(.99,.80,.53),band);
        relief = .018*band;
        spec = .46;
      } else if (k == 12.0) {
        vec2 q = vec2(mod(st.x+.22,.44)-.22,st.y);
        float r = length(q);
        float lamp = 1.0-smoothstep(.115-aa,.145+aa,r);
        float seq = floor(st.x/.44);
        float pulse = .75+.25*sin(uTime*4.0-seq*.8);
        albedo = mix(vec3(.35,.125,.025),albedo,lamp);
        glow = lamp*(2.1+1.7*pulse);
        relief = .044*lamp;
      } else if (k == 13.0) {
        vec2 q = st;
        float r = length(q);
        float a = atan(q.y,q.x);
        float ticks = smoothstep(.82,.96,cos(a*30.0));
        ticks *= smoothstep(.68,.73,r)*(1.0-smoothstep(.88,.93,r));
        float ptr = 1.1+.36*sin(uTime*1.9+vP.z*.21);
        vec2 dir = vec2(cos(ptr),sin(ptr));
        float needle = lineAA(abs(q.x*dir.y-q.y*dir.x),.028,aa);
        needle *= step(0.0,dot(q,dir))*(1.0-smoothstep(.62,.70,r));
        albedo *= 1.0-.88*ticks;
        albedo = mix(albedo,vec3(.78,.025,.025),needle);
        albedo *= .65+.35*smoothstep(.08,.12,r);
        glow = .22;
      } else if (k == 14.0) {
        float thread = sin(st.x*19.0+4.0*sin(st.y*8.0));
        float stripe = smoothstep(.68,.86,thread);
        albedo = mix(albedo,vec3(.95,.55,.23),.32*stripe);
        relief = .014*stripe;
        spec = .87;
        gloss = 63.0;
      } else if (k == 15.0) {
        vec2 f = abs(fract(st*3.6)-.5);
        float grid = smoothstep(.35,.445+aa,max(f.x,f.y));
        albedo *= .38+.62*grid;
        relief = .021*grid;
        metallic = .7;
      } else if (k == 16.0) {
        glow = 2.1+.13*sin(uTime*2.0+vP.z);
        albedo *= .92+.08*cos(st.x*13.0);
      } else if (k == 17.0) {
        vec2 q = abs(fract(st/vec2(2.1,1.15))-.5);
        float d = max(q.x,q.y);
        float groove = lineAA(abs(d-.422),.012,aa);
        float edge = smoothstep(.445,.50,d);
        albedo *= 1.0-.28*groove-.38*edge;
        relief = -.017*groove-.034*edge;
        spec = .5;
      }
      // Screen-space height gradient, independent of the primitive's UV seams.
      vec3 dpdx = dFdx(vP), dpdy = dFdy(vP);
      vec3 r1 = cross(dpdy,N), r2 = cross(N,dpdx);
      float det = dot(dpdx,r1);
      vec3 grad = sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2);
      float inv = 1.0/max(abs(det),.000001);
      vec3 perturb = grad*inv;
      perturb /= max(1.0,length(perturb)*1.45);
      N = normalize(N-perturb);
      float face = max(0.0,dot(N,V));
      float fresnel = pow(1.0-face,3.0);
      vec3 sky = mix(vec3(.31,.19,.215),vec3(.73,.80,.94),N.y*.5+.5);
      vec3 sunColor = vec3(1.0,.8796,.7305);
      float sun = max(0.0,dot(N,uSun));
      vec3 outside = sky*.72+sunColor*(1.11*sun);
      vec3 hs = normalize(uSun+V);
      float shine = pow(max(0.0,dot(N,hs)),gloss)*spec;
      float y = vP.y-uTop;
      float lane = abs(vP.x);
      float dz = mod(vP.z+4.0,8.0)-4.0;
      vec3 toLight = vec3(sign(vP.x)*7.0-vP.x,12.65-y,-dz);
      float d2 = dot(toLight,toLight);
      vec3 L = toLight*inversesqrt(max(d2,.001));
      float pool = 1.0/(1.0+.064*d2);
      float diffuse = max(0.0,dot(N,L));
      float doorway = smoothstep(14.0,25.7,abs(vP.z));
      float occ = .69+.31*smoothstep(-.5,3.6,y);
      float ceiling = 1.0-.24*smoothstep(16.0,21.0,y);
      vec3 warm = vec3(1.0,.49,.20);
      vec3 inside = vec3(.32,.175,.143)*(.85+.25*N.y);
      inside += warm*pool*(.58+2.75*diffuse);
      inside += vec3(.32,.15,.076)*exp(-abs(lane-14.6)*.6);
      inside += vec3(.14,.065,.04)*(.5+.5*cos(vP.z*.7854));
      inside += doorway*vec3(.40,.35,.37);
      inside *= occ*ceiling;
      float lampSpec = pow(max(0.0,dot(N,normalize(L+V))),gloss)*spec;
      vec3 lighting = mix(outside,inside,room);
      vec3 result = albedo*lighting;
      result += mix(sunColor*shine,warm*lampSpec*(.5+3.3*pool),room)
                *mix(vec3(1.0),albedo,metallic*.65);
      vec3 reflected = reflect(-V,N);
      float studio = pow(max(0.0,1.0-abs(reflected.y-.28)),12.0);
      result += (fresnel*.22+studio*.19)*spec
                *mix(vec3(.87,.91,1.0),vec3(1.0,.53,.26),room);
      result += albedo*glow;
      gl_FragColor = vec4(result,1.0);
      #include <fog_fragment>
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;

  const uniforms = THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    { uTime: { value: 0 }, uEye: { value: new V() },
      uSun: { value: new V(.53 * cs - .28 * sn, .69, .53 * sn + .28 * cs).normalize() },
      uTop: { value: H } }
  ]);
  uniforms.uTime = clock;
  const material = low ? new THREE.MeshLambertMaterial({
    vertexColors: true, side: THREE.DoubleSide, emissive: 0x130907
  }) : new THREE.ShaderMaterial({
    uniforms, vertexShader: vertex, fragmentShader: fragment,
    fog: true, side: THREE.DoubleSide
  });
  const brightMaterial = low ? new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.DoubleSide
  }) : material;
  const floorMaterial = material.clone();
  if (!low) floorMaterial.uniforms = uniforms;
  floorMaterial.polygonOffset = true;
  floorMaterial.polygonOffsetFactor = -1;
  floorMaterial.polygonOffsetUnits = -2;

  // Non-indexed packing also permits completely custom metric UVs per face.
  class Batch {
    constructor() {
      this.p = []; this.n = []; this.c = []; this.uv = []; this.r = [];
    }
    vert(p, n, uv, color, kind, room) {
      this.p.push(p.x,p.y,p.z);
      this.n.push(n.x,n.y,n.z);
      this.c.push(color.r,color.g,color.b);
      this.uv.push(uv[0],uv[1]);
      this.r.push(kind,room);
    }
    geometry() {
      const g = new THREE.BufferGeometry();
      const attr = (a,n) => new THREE.Float32BufferAttribute(a,n);
      g.setAttribute('position',attr(this.p,3));
      g.setAttribute('normal',attr(this.n,3));
      g.setAttribute('color',attr(this.c,3));
      g.setAttribute('uv',attr(this.uv,2));
      g.setAttribute('recipe',attr(this.r,2));
      g.computeBoundingSphere();
      return g;
    }
  }
  const solid = new Batch(), lights = new Batch(), paving = new Batch();
  let batch = solid;
  let interior = 0;
  const colorCache = new Map();
  function paint(hex, kind, room) {
    const key = hex + ':' + kind + ':' + room;
    if (!colorCache.has(key)) {
      const c = new C(hex);
      if (low && room && kind !== LAMP && kind !== WINDOW && kind !== BULB) {
        c.multiply(new C(0xffd6b5)).multiplyScalar(.83);
      }
      colorCache.set(key,c);
    }
    return colorCache.get(key);
  }
  function target(kind) {
    return low && batch === solid && (kind === WINDOW || kind === LAMP || kind === BULB)
      ? lights : batch;
  }
  const unitBox = new THREE.BoxGeometry(1,1,1);
  const shapes = new Map();
  function cached(key, make) {
    if (!shapes.has(key)) shapes.set(key,make());
    return shapes.get(key);
  }
  const up = new V(0,1,0);
  const rot = (x=0,y=0,z=0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z));
  const pose = (x,y,z,q=rot(),sx=1,sy=1,sz=1) =>
    new M().compose(new V(x,y,z),q,new V(sx,sy,sz));
  const tmpP = new V(), tmpN = new V(), raw = new V();
  function emit(g,m,hex,kind=PLAIN,uvFn=null,room=interior) {
    const b = target(kind), color = paint(hex,kind,room);
    const normalM = new THREE.Matrix3().getNormalMatrix(m);
    const pa = g.attributes.position, na = g.attributes.normal, uv = g.attributes.uv;
    const index = g.index;
    const count = index ? index.count : pa.count;
    for (let j=0;j<count;j++) {
      const i = index ? index.getX(j) : j;
      raw.fromBufferAttribute(pa,i);
      tmpP.copy(raw).applyMatrix4(m);
      tmpN.fromBufferAttribute(na,i).applyNormalMatrix(normalM);
      const u = uv ? uv.getX(i) : 0, v = uv ? uv.getY(i) : 0;
      const st = uvFn ? uvFn(raw,tmpN,u,v,i) : [u,v];
      b.vert(tmpP,tmpN,st,color,kind,room);
    }
  }
  function box(x,y,z,w,h,d,c,k=PLAIN,q=rot()) {
    emit(unitBox,pose(x,y,z,q,w,h,d),c,k,(p,n,u,v,i)=>{
      const a = unitBox.attributes.normal;
      if (Math.abs(a.getY(i))>.5) return [p.x*w,p.z*d];
      if (Math.abs(a.getX(i))>.5) return [p.z*d,p.y*h];
      return [p.x*w,p.y*h];
    });
  }
  function cylinder(x,y,z,rt,rb,h,c,k=METAL,n=radius,q=rot(),open=false) {
    const key = 'c'+[rt,rb,h,n,open].join('/');
    const g = cached(key,()=>new THREE.CylinderGeometry(rt,rb,h,n,1,open));
    emit(g,pose(x,y,z,q),c,k,(p,nm,u,v,i)=>{
      if (Math.abs(g.attributes.normal.getY(i))>.99) {
        if (k===GAUGE) return [p.x/rt,p.z/rt];
        return [p.x,p.z];
      }
      return [u*PI*(rt+rb),p.y];
    });
  }
  function cyl(x,y,z,r,h,c,k=METAL,n=radius,q=rot(),open=false) {
    cylinder(x,y,z,r,r,h,c,k,n,q,open);
  }
  function ball(x,y,z,rx,ry,rz,c,k=PLAIN,n=low?6:high?14:10) {
    const g = cached('s'+n,()=>new THREE.SphereGeometry(1,n,Math.max(3,Math.floor(n*.58))));
    emit(g,pose(x,y,z,rot(),rx,ry,rz),c,k,(p,nm,u,v)=>[u*TAU*rx,(v-.5)*PI*ry]);
  }
  function ring(x,y,z,r,t,c,k=METAL,q=rot(PI/2),n=radius) {
    const g = cached('r'+[r,t,n].join('/'),()=>new THREE.TorusGeometry(r,t,ringSides,n));
    emit(g,pose(x,y,z,q),c,k,(p,nm,u,v)=>[u*TAU*r,(v-.5)*TAU*t]);
  }
  function rod(a,b,r,c,k=METAL,n=tubeSides,open=false) {
    const v = b.clone().sub(a), p = a.clone().add(b).multiplyScalar(.5);
    const q = new THREE.Quaternion().setFromUnitVectors(up,v.clone().normalize());
    cyl(p.x,p.y,p.z,r,v.length(),c,k,n,q,open);
  }
  function tube(points,r,c,k=METAL,steps=0,closed=false) {
    const pts = points.map(p=>new V(...p));
    const curve = new THREE.CatmullRomCurve3(pts,closed,'centripetal');
    const count = steps || Math.max(5,(points.length-1)*(low?2:high?6:4));
    const g = new THREE.TubeGeometry(curve,count,r,tubeSides,closed);
    const length = curve.getLength();
    emit(g,new M(),c,k,(p,n,u,v)=>[v*TAU*r,u*length]);
    g.dispose();
  }
  function face(a,b,c,d,hex,k=PLAIN,uvs=null,normal=null) {
    const n = normal || new V().crossVectors(b.clone().sub(a),c.clone().sub(a)).normalize();
    const w = a.distanceTo(b), h = a.distanceTo(d);
    const uv = uvs || [[0,0],[w,0],[w,h],[0,h]];
    const points = [a,b,c,d], out = target(k), color = paint(hex,k,interior);
    for (const i of [0,1,2,0,2,3]) out.vert(points[i],n,uv[i],color,k,interior);
  }
  function beam(a,b,w,d,c,k=METAL) {
    const delta = b.clone().sub(a), mid = a.clone().add(b).multiplyScalar(.5);
    const q = new THREE.Quaternion().setFromUnitVectors(up,delta.clone().normalize());
    box(mid.x,mid.y,mid.z,w,delta.length(),d,c,k,q);
  }
  function diskZ(x,y,z,r,h,c,k=METAL,n=radius) {
    cyl(x,y,z,r,h,c,k,n,rot(PI/2));
  }
  function diskX(x,y,z,r,h,c,k=METAL,n=radius) {
    cyl(x,y,z,r,h,c,k,n,rot(0,0,PI/2));
  }
  function panelZ(x,y,z,w,h,c,k=WINDOW) {
    box(x,y,z,w,h,.16,c,k);
  }
  function rivetRow(x,y,z,w,count,c=gold) {
    if (!high) return;
    for (let i=0;i<count;i++) {
      const xx=x+w*((i+.5)/count-.5);
      diskZ(xx,y,z,.075,.085,c,METAL,6);
    }
  }

  // Sampled floor ribbons, including a narrow painted sill inside the collision line.
  // The pavement is the only geometry deliberately placed on the running surface.
  interior = 1;
  for (const side of sides) {
    for (let i=1;i<rows.length-2;i++) {
      const a = rows[i], b = rows[i+1];
      const edge = (row,off,dy) => {
        const p = row.at(side*(row.hw+off));
        p.y += dy;
        return p;
      };
      const ribbon = (d0,d1,dy,col,kind) => {
        const p0=edge(a,d0,dy), p1=edge(b,d0,dy);
        const p2=edge(b,d1,dy), p3=edge(a,d1,dy);
        face(p0,p1,p2,p3,col,kind,
          [[d0,a.s-808],[d0,b.s-808],[d1,b.s-808],[d1,a.s-808]],up);
      };
      batch = paving;
      ribbon(-.48,-.32,.031,wafer,ICING);
      ribbon(-.29,.29,.035,dark,TILE);
      ribbon(.29,7.95,.042,cream,TILE);
      batch = solid;
      const a0=edge(a,.31,-.09), b0=edge(b,.31,-.09);
      const a1=edge(a,.31,.69), b1=edge(b,.31,.69);
      const a2=edge(a,.94,.69), b2=edge(b,.94,.69);
      const a3=edge(a,.94,-.09), b3=edge(b,.94,-.09);
      face(a0,b0,b1,a1,i%2?berry:cream,COOKIE);
      face(a1,b1,b2,a2,wafer,COOKIE,null,up);
      face(a2,b2,b3,a3,cocoa,BRICK);
      const cap0=edge(a,.38,.76), cap1=edge(b,.38,.76);
      rod(cap0,cap1,.105,gold,ICING,low?4:8,true);
      if (i===1) face(a3,a0,a1,a2,cream,COOKIE);
      if (i===rows.length-3) face(b0,b3,b2,b1,cream,COOKIE);
      if (detail && i%2===1) {
        const p=edge(a,.62,.76);
        ball(p.x,p.y,p.z,.19,.15,.19,pink,ICING,8);
      }
    }
  }

  // The long plinth extends underneath the canyon lip. There is no slab across
  // the driving surface above grade, even on the uphill end of the building.
  interior = 0;
  const baseTop = floorY-.13;
  box(0,(baseTop+bottom)/2,0,76,baseTop-bottom,51.4,cocoa,BRICK);
  for (const side of sides) {
    box(side*37.4,(bottom+H+2)/2,0,2.1,H+2-bottom,51.6,fudge,BRICK);
    for (let i=0;i<7;i++) {
      const z=-23.6+i*7.86;
      box(side*38.7,(bottom+H+2.4)/2,z,2.1,H+2.4-bottom,1.55,chocolate,PANEL);
    }
  }
  // Thick side wings, with the inner wall following the sampled road envelope.
  for (const side of sides) {
    const outer = 34.2;
    const inner = wallX+1.25;
    box(side*(inner+outer)/2,H+12.65,0,outer-inner,26.4,50.0,cocoa,BRICK);
    box(side*33.85,H+25.9,0,2.2,1.15,51.0,biscuit,COOKIE);
    box(side*34.45,H+5.1,0,.75,1.0,50.7,brass,BAND);
    box(side*34.4,H+17.1,0,.66,.8,50.7,wafer,COOKIE);
    interior=1;
    for (let i=1;i<rows.length-2;i++) {
      const a=rows[i],b=rows[i+1];
      const wallPoint = (row,off,y) => {
        const p=row.at(-side*(row.hw+7.15+off));
        p.y=y;
        return p;
      };
      const a0=wallPoint(a,0,floorY),b0=wallPoint(b,0,floorY);
      const a1=wallPoint(a,0,H+20.6),b1=wallPoint(b,0,H+20.6);
      const a2=wallPoint(a,2.15,H+20.6),b2=wallPoint(b,2.15,H+20.6);
      const a3=wallPoint(a,2.15,floorY),b3=wallPoint(b,2.15,floorY);
      face(a0,a1,b1,b0,chocolate,BRICK,
        [[a.s-808,0],[a.s-808,H+20.6-floorY],[b.s-808,H+20.6-floorY],[b.s-808,0]],new V(-side,0,0));
      face(a1,a2,b2,b1,cocoa,BRICK);
      face(a2,a3,b3,b2,cocoa,BRICK);
      if (i===1) face(a0,a3,a2,a1,fudge,BRICK);
      if (i===rows.length-3) face(b0,b1,b2,b3,fudge,BRICK);
    }
    interior=0;
  }

  // Roof sandwich, completely closed; the roof monitors are genuine wedges.
  interior=1;
  box(0,H+20.85,0,2*wallX+3.4,1.35,49.8,fudge,PANEL);
  interior=0;
  box(0,H+24.3,0,65.7,6.0,49.7,chocolate,BRICK);
  box(0,H+27.3,0,69.7,.78,50.9,biscuit,COOKIE);
  box(0,H+27.78,0,70.1,.25,51.1,cream,ICING);
  for (let i=0;i<5;i++) {
    const z=-24.5+i*9.8;
    const a=H+27.92,b=H+32.45;
    const x0=-31.9,x1=31.9;
    const p0=new V(x0,a,z),p1=new V(x1,a,z);
    const p2=new V(x1,b,z+8.8),p3=new V(x0,b,z+8.8);
    face(p0,p3,p2,p1,i%2?teal:fudge,PANEL);
    box(0,(a+b)/2,z+8.78,63.8,b-a,.29,amber,WINDOW);
    for (const side of sides) {
      const x=side*31.9;
      face(new V(x,a,z),new V(x,b,z+8.8),new V(x,a,z+8.8),new V(x,a,z),cocoa,COOKIE);
    }
    box(0,b+.06,z+8.78,64.9,.42,.61,brass,METAL);
    if (detail) {
      for (let j=-5;j<=5;j++) {
        const x=j*5.75;
        beam(new V(x,a+.12,z),new V(x,b+.12,z+8.8),.16,.19,copper,METAL);
      }
    }
  }

  // Stepped portal frames and confectionery storefronts, both approaches.
  for (const end of sides) {
    const z=end*24.82;
    box(0,H+20.05,z,2*wallX+2.6,6.1,1.26,chocolate,BRICK);
    box(0,H+16.95,z,2*wallX+2.6,.62,1.58,brass,BAND);
    box(0,H+16.48,z,2*wallX+2.2,.25,1.53,cream,ICING);
    for (const side of sides) {
      const x=side*(wallX+1.02);
      box(x,H+8.25,z,2.0,17.1,1.43,biscuit,COOKIE);
      box(x,H+8.65,z+end*.36,1.16,15.85,.97,berry,STRIPE);
      box(x,H+1.2,z,2.48,2.4,1.85,fudge,PANEL);
      box(x,H+15.55,z,2.68,1.4,1.83,gold,BAND);
      box(side*25.4,H+11.95,z,15.25,21.7,.48,chocolate,BRICK);
      for (let j=0;j<3;j++) {
        const wx=side*(19.65+j*5.16);
        for (let k=0;k<2;k++) {
          const wy=H+7.3+k*8.4;
          panelZ(wx,wy,z+end*.37,4.24,6.0,dark,PANEL);
          panelZ(wx,wy,z+end*.49,3.52,5.29,k?lemon:amber,WINDOW);
          box(wx,wy-2.83,z+end*.53,4.51,.31,.72,wafer,COOKIE);
          if (detail) box(wx,wy+2.88,z+end*.52,4.5,.26,.6,cream,ICING);
        }
      }
      box(side*25.3,H+21.55,z+end*.23,17.0,.68,.98,brass,BAND);
      box(side*25.3,H+23.52,z+end*.24,16.9,2.52,.8,teal,PANEL);
      if (detail) rivetRow(side*25.3,H+21.55,z+end*.76,16.3,15);
    }
    // Layered portal arch entirely above the camera envelope.
    for (const offset of [0,.64]) {
      const pts=[];
      for (let i=0;i<=16;i++) {
        const a=PI*i/16;
        pts.push([(wallX-.6-offset)*Math.cos(a),H+11.85+(4.42-offset)*Math.sin(a),end*25.41]);
      }
      tube(pts,offset?.17:.32,offset?gold:cream,offset?METAL:ICING,low?16:40);
    }
  }

  // Double-sided marquee: a cast heart with a chasing bulb outline.
  function heart(end) {
    const z=end*25.36;
    const y=H+22.45;
    const contour=[];
    const count=low?24:high?72:48;
    for (let i=0;i<count;i++) {
      const a=i*TAU/count;
      const x=16*Math.pow(Math.sin(a),3)*.343;
      const dy=(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*.304;
      contour.push(new V(x,y+dy,z));
    }
    const centrePoint=new V(0,y,z);
    const n=new V(0,0,end);
    const out=target(PANEL),col=paint(berry,PANEL,0);
    for (let i=0;i<count;i++) {
      const a=contour[i],b=contour[(i+1)%count];
      for (const p of [centrePoint,a,b]) out.vert(p,n,[p.x,p.y-y],col,PANEL,0);
    }
    const pts=contour.map(p=>[p.x,p.y,p.z+end*.13]);
    tube(pts,.29,brass,METAL,count,true);
    if (detail) {
      // Flat annular strip gives the bulbs a continuous metric arc coordinate.
      let length=0;
      for (let i=0;i<count;i++) {
        const a=contour[i],b=contour[(i+1)%count];
        const next=length+a.distanceTo(b);
        const p=(v,s)=>new V(v.x*s,y+(v.y-y)*s,z+end*.36);
        face(p(a,.94),p(b,.94),p(b,1.06),p(a,1.06),lemon,BULB,
          [[length,-.24],[next,-.24],[next,.24],[length,.24]],n);
        length=next;
      }
    } else {
      for (let i=0;i<count;i+=2) {
        const p=contour[i];
        diskZ(p.x,p.y,z+end*.28,.19,.14,lemon,LAMP,6);
      }
    }
    // The centre is a praline in a folded paper cup.
    diskZ(0,y-.14,z+end*.16,2.15,.31,dark,CANDY,low?12:32);
    diskZ(0,y-.14,z+end*.35,1.73,.22,chocolate,CANDY,low?12:32);
    ring(0,y-.14,z+end*.49,1.62,.13,cream,ICING,rot(),low?12:32);
    tube([[-1.12,y-.55,z+end*.48],[-.64,y+.48,z+end*.48],
      [0,y-.55,z+end*.48],[.64,y+.48,z+end*.48],[1.12,y-.55,z+end*.48]],
      .13,lemon,LAMP,low?8:24);
  }
  heart(-1);
  heart(1);

  // Three monumental copper cookers. The tanks stand on deep individual piers.
  const tankData=[];
  for (let i=0;i<3;i++) {
    const x=-36.9,z=-15+i*15;
    const y=H+3.1,h=[29.4,34.2,27.8][i],r=[6.25,6.75,6.1][i];
    const top=y+h;
    tankData.push({x,z,y,h,r,top});
    cyl(x,(bottom+y)/2,z,r+.58,y-bottom,fudge,BRICK,low?10:20);
    cyl(x,y+.4,z,r+.66,1.34,brass,BAND);
    cyl(x,y+h/2,z,r,h,i===1?rose:copper,METAL);
    for (const f of [.045,.29,.62,.94]) {
      cyl(x,y+h*f,z,r+.19,.55,f===.62?teal:brass,BAND);
      if (detail) ring(x,y+h*f+.28,z,r+.13,.095,gold,METAL);
    }
    cylinder(x,top+1.27,z,r*.64,r+.17,2.6,copper,METAL);
    cylinder(x,top+3.04,z,r*.21,r*.64,1.05,rose,METAL);
    cyl(x,top+3.78,z,r*.22,.62,brass,BAND);
    cyl(x,top+4.38,z,.72,.9,teal,METAL);
    ring(x,top+4.87,z,.73,.16,gold,METAL);
    // Site glass on the outside and another on the approach-facing quadrant.
    const angles=low?[3.92]:[PI,3.96];
    for (const a of angles) {
      const nx=Math.cos(a),nz=Math.sin(a);
      const gx=x+nx*(r+.21),gz=z+nz*(r+.21);
      const q=rot(0,Math.atan2(nx,nz),0);
      box(gx,y+h*.48,gz,1.89,h*.62,.46,dark,PANEL,q);
      box(gx+nx*.28,y+h*.48,gz+nz*.28,1.23,h*.567,.23,amber,GLASS,q);
      for (const f of [.20,.76]) {
        box(gx+nx*.3,y+h*f,gz+nz*.3,2.17,.55,.65,gold,BAND,q);
      }
      if (detail) {
        for (let j=0;j<9;j++) {
          const yy=y+h*(.24+j*.059);
          box(gx+nx*.46-nz*.48,yy,gz+nz*.46+nx*.48,j%3?.27:.51,.072,.09,cream,ICING,q);
        }
      }
    }
    tube([[x,top+4.5,z],[x,top+6,z],[x+2.1,top+7.1,z],
      [x+6.7,top+7.1,z],[x+8.2,top+5.5,z],[x+8.2,H+27.1,z]],
      .64,copper,METAL);
    if (i<2) {
      tube([[x-3.2,H+12,z+4.5],[x-5.8,H+12,z+6],
        [x-5.8,H+15,z+8.8],[x-3.4,H+15,z+10.5]],.57,teal,METAL);
    }
  }

  // Candy-striped draught stacks, flared collars and lightning-finial tips.
  const stacks=[[-23.7,8.3,65.7,3.32,berry],[23.9,10.3,61.9,3.12,teal],[7.4,-9.4,68.0,2.78,berry]];
  for (const [x,z,height,r,col] of stacks) {
    const start=H+28.3,top=H+height;
    const h=top-start;
    cylinder(x,start+h*.5,z,r*.74,r,h,col,STRIPE,low?10:radius);
    cyl(x,start+1.3,z,r+.44,2.6,cocoa,BRICK);
    for (let i=0;i<4;i++) {
      const f=.12+.24*i;
      cyl(x,start+h*f,z,r*(1-.26*f)+.13,.46,brass,BAND,low?10:radius);
      if (low) {
        const f2=f+.1;
        cylinder(x,start+h*f2,z,r*(1-.26*(f2+.032))+.03,r*(1-.26*(f2-.032))+.03,h*.064,cream,ICING,10,rot(),true);
      }
    }
    cylinder(x,top-1.48,z,r*.98,r*.74,2.3,copper,METAL);
    cyl(x,top-.32,z,r*1.04,.85,brass,BAND);
    cyl(x,top+.12,z,r*.85,.08,dark,PLAIN);
    if (detail) {
      ring(x,top+.09,z,r*.97,.16,gold,METAL);
      tube([[x+r*.88,start+3,z],[x+r*1.18,start+4,z],
        [x+r*1.18,top-4,z],[x+r*.85,top-3,z]],.17,copper,METAL);
    }
  }

  // East boiler house and the massive rotating chocolate mill.
  const wheelX=35.5,wheelY=H+15.0,wheelZ=-21.65;
  box(35.5,(bottom+H+4.2)/2,-17.5,17,H+4.2-bottom,13.5,cocoa,BRICK);
  box(36.5,H+5.0,-17.5,15.5,2.35,12.0,biscuit,COOKIE);
  box(36.5,H+6.13,-17.5,14.4,.21,11.4,syrup,LIQUID);
  for (const x of [29.8,41.2]) {
    beam(new V(x,H+5.8,-18.0),new V(wheelX,wheelY,-18),1.38,1.65,teal,METAL);
  }
  diskZ(wheelX,wheelY,-18.5,1.53,7.95,brass,METAL);
  tube([[44.5,H+5,-8],[44.5,H+19,-8],[43.8,H+24,-9],
    [40.8,H+27,-11],[36.2,H+27,-14],[35.5,H+26,-19]],1.24,copper,METAL);
  diskZ(35.5,H+26,-19.25,1.42,.65,brass,BAND);
  tube([[35.5,H+26,-19.6],[35.5,H+25.9,-20.8],[35.5,H+24,-21.3]],.84,syrup,FLOW);
  const wheel=new Batch();
  batch=wheel;
  for (const z of [-.95,.95]) {
    ring(0,0,z,9.72,.54,copper,METAL,rot(),low?20:high?48:32);
    ring(0,0,z,8.45,.24,brass,METAL,rot(),low?20:high?48:32);
  }
  const paddleCount=low?10:16;
  for (let i=0;i<paddleCount;i++) {
    const a=i*TAU/paddleCount;
    const x=Math.cos(a),y=Math.sin(a);
    box(x*5.2,y*5.2,0,8.63,.49,1.33,i%2?biscuit:wafer,COOKIE,rot(0,0,a));
    box(x*9.52,y*9.52,0,1.73,.64,2.96,i%2?teal:copper,METAL,rot(0,0,a+.32));
    if (detail) {
      diskZ(x*9.14,y*9.14,-1.23,.23,.28,gold,METAL,8);
      box(x*10.06,y*10.06,0,.52,.38,2.88,syrup,LIQUID,rot(0,0,a+.32));
    }
  }
  diskZ(0,0,0,2.06,3.0,teal,METAL);
  diskZ(0,0,-1.63,1.41,.41,brass,BAND);
  diskZ(0,0,-1.92,.82,.33,berry,CANDY);
  batch=solid;

  // Valve wheels and pressure dials on the exterior pipe gallery.
  function valveZ(x,y,z,r) {
    ring(x,y,z,r,.13,berry,METAL,rot(),low?10:20);
    diskZ(x,y,z,.22,.58,brass,METAL,8);
    for (let j=0;j<3;j++) {
      const a=j*PI/3;
      box(x,y,z,r*1.91,.105,.115,berry,METAL,rot(0,0,a));
    }
  }
  function gaugeZ(x,y,z,r) {
    diskZ(x,y,z,r,.43,brass,BAND);
    diskZ(x,y,z-.24,r*.84,.095,ivory,GAUGE);
    if (detail) ring(x,y,z-.3,r*.89,.064,copper,METAL,rot(),20);
  }
  for (const side of sides) {
    const x=side*30.3;
    tube([[x,H+1,-23.5],[x,H+11,-23.5],[x-side*1.7,H+13.3,-23.5],
      [x-side*5.4,H+13.3,-23.5],[x-side*7.3,H+15.6,-23.5],
      [x-side*7.3,H+25.1,-23.5]],.59,copper,METAL);
    valveZ(x,H+10.2,-24.6,1.19);
    gaugeZ(x-side*4,H+14.48,-24.42,1.02);
    if (detail) {
      for (let j=0;j<4;j++) {
        cyl(x,H+2.6+j*2.09,-23.5,.73,.22,brass,BAND,14);
      }
    }
  }
  for (let i=0;i<3;i++) {
    const y=H+29.8+i*1.57,z=-18.5+i*5.8;
    tube([[-21,y-2,z],[-21,y+2,z],[-19,y+3.7,z],[-12,y+3.7,z],
      [-9,y+5.4,z],[-3,y+5.4,z],[1,y+3.6,z],[13,y+3.6,z],
      [17,y+1.5,z],[17,y-2,z]],.43+i*.095,i===1?teal:copper,METAL);
  }

  // Elevated shipping bridge. Its candy instances share a draw with the hall belts.
  const bridgeY=H+34.2,bridgeZ=-20.6;
  box(0,bridgeY,bridgeZ,50.2,1.03,3.65,teal,PANEL);
  box(0,bridgeY+.59,bridgeZ,49.9,.25,2.78,rubber,BELT);
  for (const z of [bridgeZ-1.69,bridgeZ+1.69]) {
    box(0,bridgeY+1.95,z,50.0,.18,.18,brass,METAL);
    for (let i=0;i<12;i++) {
      const x=-24.8+i*4.13;
      const a=new V(x,bridgeY+.1,z),b=new V(x+4.13,bridgeY+1.95,z);
      beam(a,b,.16,.18,copper,METAL);
      if (detail) box(x,bridgeY+1.02,z,.15,2.0,.16,brass,METAL);
    }
  }
  for (const x of [-23,23]) {
    box(x,H+30.2,bridgeZ,2.15,8.2,3.33,chocolate,BRICK);
    box(x,H+34.02,bridgeZ,2.76,.55,3.73,brass,BAND);
  }

  // Production hall. Every cross-lane member is above the 10 m clear volume.
  interior=1;
  const beltX=9.77;
  const mixerX=12.24;
  const mixerSites=[];
  const pressSites=[];
  const lampSites=[];
  const vapourSites=[];
  for (const side of sides) {
    const x=side*beltX;
    box(x,H+1.43,0,1.85,.48,47.6,rubber,BELT);
    for (const off of [-.98,.98]) {
      box(x+off,H+1.36,0,.19,.66,47.9,teal,PANEL);
      box(x+off,H+1.74,0,.15,.13,47.9,gold,METAL);
    }
    for (let j=0;j<12;j++) {
      const z=-22+j*4;
      box(x,H+.66,z,1.53,1.49,.27,copper,METAL);
      if (detail) {
        diskX(x-side*1.04,H+1.41,z,.265,.21,brass,METAL,10);
        diskX(x-side*1.16,H+1.41,z,.11,.15,dark,METAL,8);
      }
    }
    // Catwalk, rolled edges and two heights of brass handrail.
    const walkX=side*12.96;
    box(walkX,H+8.26,0,3.34,.48,47.6,teal,GRATE);
    box(side*11.28,H+8.22,0,.24,.7,47.7,brass,BAND);
    for (const y of [8.99,9.69]) {
      rod(new V(side*11.35,H+y,-23.6),new V(side*11.35,H+y,23.6),.083,gold,METAL,low?4:7);
    }
    for (let j=0;j<=12;j++) {
      const z=-23.5+j*47/12;
      box(side*11.35,H+9.04,z,.13,1.48,.13,brass,METAL);
      if (j%2===0) {
        beam(new V(side*14.3,H+6.09,z),new V(side*11.55,H+8.12,z),.24,.23,copper,METAL);
      }
    }
    // Glazed upper gallery and piers.
    for (let j=0;j<6;j++) {
      const z=-20+j*8;
      box(side*14.48,H+13.5,z,.36,5.5,6.42,dark,PANEL);
      box(side*14.22,H+13.48,z,.19,4.78,5.91,amber,WINDOW);
      box(side*14.1,H+10.8,z,.61,.28,6.52,wafer,COOKIE);
      box(side*13.92,H+6.55,z+3.62,1.35,13.5,.88,chocolate,BRICK);
      box(side*13.9,H+8.0,z+3.62,1.55,.51,1.12,brass,BAND);
      if (detail) {
        box(side*14.03,H+16.07,z,.54,.26,6.64,cream,ICING);
        box(side*13.83,H+13.5,z,.29,4.86,.18,brass,METAL);
      }
    }
    // Two large open mixing bowls per side, with cascades from wall spouts.
    for (const z of [-10,10]) {
      const mx=side*mixerX;
      mixerSites.push([mx,H+4.26,z,side]);
      cyl(mx,H+.45,z,2.29,1.12,fudge,PANEL);
      cylinder(mx,H+2.0,z,2.31,1.82,2.76,copper,METAL);
      cyl(mx,H+3.33,z,2.44,.38,brass,BAND);
      cyl(mx,H+3.55,z,2.21,.13,syrup,LIQUID);
      ring(mx,H+3.6,z,2.27,.16,rose,METAL);
      if (detail) {
        ring(mx,H+1.13,z,1.96,.12,teal,METAL);
        ring(mx,H+3.63,z,1.49,.07,cream,ICING);
      }
      const sx=side*13.9;
      tube([[sx,H+7.94,z-1.16],[sx,H+7.02,z-1.16],
        [side*13.2,H+6.47,z-1.16],[side*12.87,H+6.14,z-1.16]],.41,brass,METAL);
      tube([[side*12.87,H+6.18,z-1.16],[side*12.83,H+5.72,z-1.16],
        [side*12.68,H+4.25,z-1.16],[side*12.64,H+3.52,z-1.16]],.32,syrup,FLOW,low?5:14);
      ball(side*12.64,H+3.64,z-1.16,.56,.18,.52,rose,LIQUID,low?6:10);
      vapourSites.push([mx,H+3.66,z]);
      cyl(mx,H+7.59,z,.65,1.12,teal,METAL);
      cyl(mx,H+7.07,z,.77,.29,brass,BAND);
    }
    // Six animated stamping stations, with stationary steel guide frames.
    for (const z of [-17,0,17]) {
      pressSites.push([x,H,z,side]);
      for (const dz of [-1.01,1.01]) {
        box(x+side*.91,H+3.71,z+dz,.33,4.6,.31,copper,METAL);
        box(x+side*.91,H+5.96,z+dz,.57,.26,.56,brass,BAND);
      }
      box(x+side*.43,H+6.02,z,1.72,.58,2.66,teal,PANEL);
      cyl(x,H+5.61,z,.49,1.12,copper,METAL);
      cyl(x,H+5.12,z,.63,.27,brass,BAND);
      if (detail) {
        diskX(x-side*.48,H+5.69,z,.42,.25,gold,METAL,14);
        diskX(x-side*.63,H+5.69,z,.34,.08,cream,GAUGE,14);
      }
    }
    // Steam manifold behind the line, with upright relief valves.
    rod(new V(side*13.31,H+6.73,-23.7),new V(side*13.31,H+6.73,23.7),.27,copper,METAL);
    for (const z of [-20,-4,4,20]) {
      cyl(side*13.31,H+7.17,z,.19,.89,brass,METAL,8);
      cyl(side*13.31,H+7.57,z,.29,.17,berry,METAL,8);
      vapourSites.push([side*13.31,H+7.71,z]);
    }
  }

  // Great overhead transverse trusses and the longitudinal glazed syrup arteries.
  for (let j=0;j<7;j++) {
    const z=-24+j*8;
    box(0,H+18.82,z,29.45,1.03,.92,copper,METAL);
    box(0,H+17.05,z,28.9,.31,.68,brass,BAND);
    for (let i=0;i<8;i++) {
      const x=-14.4+i*3.6;
      const a=new V(x,H+(i%2?18.6:17.1),z);
      const b=new V(x+3.6,H+(i%2?17.1:18.6),z);
      beam(a,b,.27,.32,teal,METAL);
    }
    for (const side of sides) {
      const x=side*7.0;
      rod(new V(x,H+18.62,z),new V(x,H+13.54,z),.086,brass,METAL,low?4:8);
      cylinder(x,H+13.38,z,.33,.89,.75,copper,METAL,low?8:16);
      cyl(x,H+12.96,z,.92,.17,brass,BAND,low?8:16);
      ball(x,H+12.64,z,.61,.49,.61,lemon,LAMP,low?6:12);
      lampSites.push([x,H+12.59,z,2.8]);
      if (detail) ring(x,H+12.49,z,.62,.057,gold,METAL,rot(PI/2),12);
    }
  }
  for (let j=0;j<3;j++) {
    const x=[-4.38,0,4.38][j],y=H+[14.85,15.7,14.85][j];
    for (let i=0;i<6;i++) {
      const z=-20+i*8;
      const a=new V(x,y,z-3.82),b=new V(x,y,z+3.82);
      rod(a,b,j===1?.74:.53,i%2===j%2?amber:copper,i%2===j%2?GLASS:METAL,low?8:high?16:12);
      diskZ(x,y,z-3.91,j===1?.89:.71,.36,brass,BAND,low?8:16);
      if (detail) {
        diskZ(x,y,z+3.69,j===1?.83:.65,.13,teal,METAL,14);
        if (i%2===j%2) {
          rod(new V(x-.18,y+.48,z-3.65),new V(x-.18,y+.48,z+3.65),.055,cream,ICING,6);
        }
      }
    }
  }
  for (const z of [-12,12]) {
    tube([[-13.9,H+10.8,z],[-12.8,H+12.4,z],[-9.7,H+13.8,z],
      [-5,H+13.8,z],[0,H+13.12,z],[5,H+13.8,z],[9.7,H+13.8,z],
      [12.8,H+12.4,z],[13.9,H+10.8,z]],.46,rose,METAL);
    if (detail) {
      for (const x of [-10,-5,5,10]) diskX(x,H+13.72,z,.58,.22,brass,BAND,12);
    }
  }

  // Shared moving prototypes. Instances are transformed in hall coordinates.
  const mixer=new Batch();
  batch=mixer;
  cyl(0,1.12,0,.18,3.48,brass,METAL,low?6:12);
  cyl(0,.33,0,.49,.63,copper,METAL,low?8:12);
  for (let j=0;j<3;j++) {
    const a=j*TAU/3;
    const x=Math.cos(a),z=Math.sin(a);
    box(x*.92,.18,z*.92,1.67,.19,.24,gold,METAL,rot(0,-a,0));
    box(x*1.47,-.26,z*1.47,.56,1.13,.16,teal,METAL,rot(.21,-a,0));
    if (detail) {
      ball(x*1.47,-.56,z*1.47,.32,.24,.32,syrup,LIQUID,8);
      cyl(x*1.48,.31,z*1.48,.13,.23,cream,ICING,6);
    }
  }
  const press=new Batch();
  batch=press;
  cyl(0,1.12,0,.25,2.39,rose,METAL,low?6:12);
  cylinder(0,.25,0,.43,.76,.57,copper,METAL,low?8:16);
  cyl(0,-.04,0,.82,.27,brass,BAND,low?8:16);
  cyl(0,-.23,0,.63,.18,dark,PANEL,low?8:16);
  const sweet=new Batch();
  batch=sweet;
  cylinder(0,.16,0,.52,.44,.32,0xffffff,CANDY,low?7:high?14:10);
  if (low) {
    cylinder(0,.43,0,.28,.51,.25,0xffffff,CANDY,7);
  } else {
    ball(0,.36,0,.51,.32,.51,0xffffff,CANDY,high?12:8);
    ring(0,.47,0,.36,.056,0xffd6a0,ICING,rot(PI/2),high?12:8);
    ball(0,.67,0,.14,.12,.14,0xffdeb3,ICING,8);
  }
  const puff=new Batch();
  batch=puff;
  const cloudShape=new THREE.IcosahedronGeometry(1,low?0:1);
  emit(cloudShape,new M(),0xffffff,PLAIN,(p)=>[p.x,p.y],0);
  cloudShape.dispose();
  const drip=new Batch();
  batch=drip;
  ball(0,0,0,.18,.36,.18,syrup,LIQUID,low?5:8);
  batch=solid;
  interior=0;

  // A nearby branch can pass under the cliff-side wings. Cut its sampled
  // clearance prism out of static triangles, rather than assuming empty terrain.
  // The main ribbon is handled analytically by the construction above.
  const cuts=[];
  for (const branch of (track.branches || [])) {
    const length=Number.isFinite(branch.length)?branch.length:
      Number.isFinite(branch.len)?branch.len:Number.isFinite(branch.L)?branch.L:0;
    if (!(length>0) || !branch.at || !branch.hw || !branch.index) continue;
    let previous=null;
    for (let s=0;s<=length+1.99;s+=2) {
      const ss=Math.min(length,s);
      const p=local(branch.at(ss,0,{}));
      const hw=branch.hw[branch.index(ss)];
      if (previous && Number.isFinite(hw)) {
        const mid=p.clone().add(previous.p).multiplyScalar(.5);
        const dir=p.clone().sub(previous.p); dir.y=0;
        const len=dir.length();
        if (len>.001 && Math.abs(mid.x)<60 && Math.abs(mid.z)<40 && mid.y+10>bottom) {
          dir.multiplyScalar(1/len);
          const right=new V(dir.z,0,-dir.x);
          const half=Math.max(hw,previous.hw)+1.31;
          const lo=Math.min(p.y,previous.p.y)+.075;
          const hi=Math.max(p.y,previous.p.y)+10.12;
          const plane=(n,d)=>[n.x,n.y,n.z,d];
          const planes=[plane(right,right.dot(mid)+half),
            plane(right.clone().negate(),-right.dot(mid)+half),
            plane(dir,dir.dot(mid)+len*.5+.12),
            plane(dir.clone().negate(),-dir.dot(mid)+len*.5+.12),
            [0,1,0,hi],[0,-1,0,-lo]];
          cuts.push({planes,x:mid.x,z:mid.z,r:half+len*.5+.3,lo,hi});
        }
      }
      previous={p,hw};
      if (ss===length) break;
    }
  }
  function cutBatch(source) {
    if (!cuts.length || !source.p.length) return source;
    const result=new Batch();
    const get=i=>[source.p[3*i],source.p[3*i+1],source.p[3*i+2],
      source.n[3*i],source.n[3*i+1],source.n[3*i+2],
      source.c[3*i],source.c[3*i+1],source.c[3*i+2],
      source.uv[2*i],source.uv[2*i+1],source.r[2*i],source.r[2*i+1]];
    const put=v=>{
      result.p.push(v[0],v[1],v[2]); result.n.push(v[3],v[4],v[5]);
      result.c.push(v[6],v[7],v[8]); result.uv.push(v[9],v[10]);
      result.r.push(v[11],v[12]);
    };
    const dist=(v,p)=>v[0]*p[0]+v[1]*p[1]+v[2]*p[2]-p[3];
    for (let i=0;i<source.p.length/3;i+=3) {
      const tri=[get(i),get(i+1),get(i+2)];
      const minX=Math.min(...tri.map(v=>v[0])),maxX=Math.max(...tri.map(v=>v[0]));
      const minY=Math.min(...tri.map(v=>v[1])),maxY=Math.max(...tri.map(v=>v[1]));
      const minZ=Math.min(...tri.map(v=>v[2])),maxZ=Math.max(...tri.map(v=>v[2]));
      let polys=[tri];
      for (const cut of cuts) {
        if (minX>cut.x+cut.r || maxX<cut.x-cut.r || minZ>cut.z+cut.r ||
            maxZ<cut.z-cut.r || minY>cut.hi || maxY<cut.lo) continue;
        const out=[];
        for (const poly of polys) {
          if (cut.planes.some(p=>poly.every(v=>dist(v,p)>=0))) { out.push(poly); continue; }
          let rem=poly;
          for (const plane of cut.planes) {
            if (rem.length<3) break;
            const inside=[],outside=[];
            let a=rem[rem.length-1],da=dist(a,plane);
            for (const b of rem) {
              const db=dist(b,plane);
              if ((da>0)!==(db>0)) {
                const f=da/(da-db),v=a.map((x,j)=>x+(b[j]-x)*f);
                inside.push(v); outside.push(v);
              }
              (db>0?outside:inside).push(b);
              a=b; da=db;
            }
            if (outside.length>=3) out.push(outside);
            rem=inside;
          }
        }
        polys=out;
        if (!polys.length) break;
      }
      for (const p of polys) {
        for (let j=1;j+1<p.length;j++) { put(p[0]);put(p[j]);put(p[j+1]); }
      }
    }
    return result;
  }

  const meshes=[];
  const eyeWorld=new V();
  const inverseHall=new M();
  function attach(mesh,name) {
    mesh.name=name;
    mesh.castShadow=false;
    mesh.receiveShadow=false;
    if (!low) {
      mesh.onBeforeRender=(renderer,scene,camera)=>{
        camera.getWorldPosition(eyeWorld);
        inverseHall.copy(hall.matrixWorld).invert();
        uniforms.uEye.value.copy(eyeWorld).applyMatrix4(inverseHall);
      };
    }
    hall.add(mesh);
    meshes.push(mesh);
    return mesh;
  }
  function staticMesh(b,mat,name) {
    if (!b.p.length) return null;
    return attach(new THREE.Mesh(cutBatch(b).geometry(),mat),name);
  }
  staticMesh(solid,material,'Foundry / packed architecture');
  staticMesh(lights,brightMaterial,'Foundry / luminous glass');
  staticMesh(paving,floorMaterial,'Foundry / sampled checker pavement');
  function instances(b,count,name,mat=material) {
    const mesh=new THREE.InstancedMesh(b.geometry(),mat,count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // Moving instance bounds cover the whole factory, not their t=0 positions.
    mesh.frustumCulled=false;
    return attach(mesh,name);
  }
  const wheelMesh=instances(wheel,1,'Molasses mill');
  const mixerMesh=instances(mixer,mixerSites.length,'Rotary whisk assemblies');
  const pressMesh=instances(press,pressSites.length,'Praline stamping heads');
  const beltCount=low?13:high?23:18;
  const bridgeCount=low?8:high?15:12;
  const sweetCount=beltCount*2+bridgeCount;
  const sweetMesh=instances(sweet,sweetCount,'Moving assortment');
  const sweetColors=[0x8f3c25,0xcf6b38,0x953c39,0xebaa60,0x692b24,0xd95472];
  for (let i=0;i<sweetCount;i++) {
    sweetMesh.setColorAt(i,new C(sweetColors[Math.floor(seed(i+300)*sweetColors.length)]));
  }
  const smokePer=low?5:high?13:9;
  const steamPer=low?1:high?3:2;
  const bubblePer=low?3:high?9:6;
  const puffCount=3*smokePer+vapourSites.length*steamPer+3*bubblePer;
  const puffMesh=instances(puff,puffCount,'Cocoa clouds, steam and sight-glass pearls',low?brightMaterial:material);
  const dripCount=low?5:high?17:11;
  const dripMesh=instances(drip,dripCount,'Chocolate drips');
  let ci=0;
  for (let i=0;i<3*smokePer;i++) {
    const c=new C(i%3===0?0xe5b39a:i%3===1?0xc88d78:0xffd6b5);
    puffMesh.setColorAt(ci++,c);
  }
  for (let i=0;i<vapourSites.length*steamPer;i++) puffMesh.setColorAt(ci++,new C(0xffe4bd));
  for (let i=0;i<3*bubblePer;i++) puffMesh.setColorAt(ci++,new C(i%2?0xffdc79:0xffedbc));

  // Restrict the few transparent pixels to a small instanced billboard pool.
  let haloMesh=null;
  if (!low) {
    const haloUniforms=THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
    haloUniforms.uTime=clock;
    const haloMaterial=new THREE.ShaderMaterial({
      uniforms:haloUniforms,fog:true,transparent:true,depthWrite:false,
      depthTest:true,blending:THREE.AdditiveBlending,
      vertexShader:`
        #include <common>
        #include <fog_pars_vertex>
        varying vec2 vUv;
        varying float vPhase;
        void main(){
          vUv=uv*2.0-1.0;
          vec4 centre=instanceMatrix*vec4(0.0,0.0,0.0,1.0);
          vec4 mvPosition=modelViewMatrix*centre;
          float scale=length(instanceMatrix[0].xyz);
          mvPosition.xy+=position.xy*scale;
          vPhase=centre.x+centre.z;
          gl_Position=projectionMatrix*mvPosition;
          #include <fog_vertex>
        }
      `,
      fragmentShader:`
        #include <common>
        #include <fog_pars_fragment>
        uniform float uTime;
        varying vec2 vUv;
        varying float vPhase;
        void main(){
          float d=dot(vUv,vUv);
          float a=pow(max(0.0,1.0-d),3.0)*.27/(1.0+5.0*d);
          a*=.94+.06*sin(uTime*2.0+vPhase);
          gl_FragColor=vec4(vec3(1.0,.48,.13),a);
          #include <fog_fragment>
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    const halos=lampSites.slice();
    for (const end of sides) {
      halos.push([0,H+22.5,end*25.89,7.8]);
      for (const x of [-20,20]) halos.push([x,H+15.6,end*25.74,4.4]);
    }
    haloMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2),haloMaterial,halos.length);
    halos.forEach(([x,y,z,r],i)=>haloMesh.setMatrixAt(i,pose(x,y,z,rot(),r,r,r)));
    haloMesh.instanceMatrix.needsUpdate=true;
    haloMesh.renderOrder=5;
    attach(haloMesh,'Amber lamp aureoles');
  }

  // Reuse all transient matrices, including on mobile.
  const animM=new M(),animP=new V(),animS=new V();
  const animQ=new THREE.Quaternion(),animEuler=new THREE.Euler();
  const hidden=new M().makeScale(0,0,0);
  function set(mesh,i,x,y,z,rx,ry,rz,sx=1,sy=1,sz=1,bound=0) {
    if (bound && cuts.length) {
      for (const b of cuts) {
        if (y+bound<b.lo || y-bound>b.hi || Math.abs(x-b.x)>b.r+bound || Math.abs(z-b.z)>b.r+bound) continue;
        let overlap=true;
        for (const p of b.planes) {
          if (p[0]*x+p[1]*y+p[2]*z-p[3]>bound) { overlap=false;break; }
        }
        if (overlap) { mesh.setMatrixAt(i,hidden);return; }
      }
    }
    animP.set(x,y,z);animS.set(sx,sy,sz);
    animQ.setFromEuler(animEuler.set(rx,ry,rz));
    animM.compose(animP,animQ,animS);
    mesh.setMatrixAt(i,animM);
  }
  const fract=x=>x-Math.floor(x);
  function update(t) {
    if (!Number.isFinite(t)) t=0;
    clock.value=t;
    set(wheelMesh,0,wheelX,wheelY,wheelZ,0,0,-t*.34,1,1,1,11.3);
    for (let i=0;i<mixerSites.length;i++) {
      const a=mixerSites[i];
      set(mixerMesh,i,a[0],a[1],a[2],0,t*2.13*a[3]+i*1.72,0,1,1,1,3.1);
    }
    for (let i=0;i<pressSites.length;i++) {
      const a=pressSites[i];
      const phase=.5+.5*Math.cos(t*3.82+i*2.13);
      const lift=phase*phase*(3-2*phase);
      set(pressMesh,i,a[0],a[1]+2.52+lift*1.26,a[2],0,0,0,1,1,1,2.55);
    }
    let j=0;
    for (const side of sides) {
      for (let i=0;i<beltCount;i++) {
        const z=-23.25+46.5*fract(i/beltCount+t*2.5/46.5+(side>0?.31:0));
        const scale=.78+.18*seed(j+141);
        set(sweetMesh,j,side*beltX,H+1.68,z,0,seed(j+43)*TAU,0,scale,scale,scale,.94);
        j++;
      }
    }
    for (let i=0;i<bridgeCount;i++) {
      const x=-24.2+48.4*fract(i/bridgeCount+t*3.82/48.4);
      set(sweetMesh,j++,x,bridgeY+.73,bridgeZ,0,i*.78,0,1.55,1.55,1.55,1.5);
    }
    j=0;
    for (let k=0;k<stacks.length;k++) {
      const a=stacks[k];
      for (let i=0;i<smokePer;i++) {
        const u=fract(i/smokePer+t*(.102+.009*k));
        const f=seed(i+k*77);
        const w=(1.07+u*3.15)*(.77+.39*f)*Math.min(1,(1-u)*7);
        const x=a[0]+u*8.9+Math.sin(u*8.4+k)*u*1.9+(f-.5)*1.3;
        const y=H+a[2]+.62+u*12.6;
        const z=a[1]+u*(2.2+Math.sin(i*4.1)*1.7);
        set(puffMesh,j++,x,y,z,u*.55,k+u,.23,w,w*.78,w*.87);
      }
    }
    for (let k=0;k<vapourSites.length;k++) {
      const a=vapourSites[k];
      for (let i=0;i<steamPer;i++) {
        const u=fract(t*.49+i/steamPer+k*.378);
        const burst=.58+.42*Math.sin(t*1.73+k*2.58);
        const r=Math.max(.003,(.07+.44*u)*Math.sin(PI*u)*burst);
        set(puffMesh,j++,a[0]+Math.sin(u*5+k)*u*.37,a[1]+u*2.24,
          a[2]+u*.45,0,u*2,k,r,r*1.37,r,r*1.4);
      }
    }
    for (let k=0;k<tankData.length;k++) {
      const a=tankData[k],angle=3.96;
      const nx=Math.cos(angle),nz=Math.sin(angle);
      for (let i=0;i<bubblePer;i++) {
        const u=fract(t*(.12+.025*seed(i+17))+i/bubblePer+k*.32);
        const w=.085+.135*seed(i+21*k);
        const jitter=.29*Math.sin(i*2.87+u*6.1);
        const x=a.x+nx*(a.r+.68)-nz*jitter;
        const z=a.z+nz*(a.r+.68)+nx*jitter;
        set(puffMesh,j++,x,a.y+a.h*(.225+.506*u),z,0,0,0,w,w*1.27,w);
      }
    }
    for (let i=0;i<dripCount;i++) {
      const u=fract(t*(.65+.21*seed(i+984))+i/dripCount);
      const x=wheelX+Math.sin(i*2.4+t*.23)*6.48;
      const y=wheelY-Math.sqrt(Math.max(1,9.6*9.6-(x-wheelX)*(x-wheelX)))-u*u*3.18;
      const r=.49+.62*seed(i+447);
      set(dripMesh,i,x,y,wheelZ-.51+seed(i)*1.13,0,0,0,r,r*(.8+u),r,.55);
    }
    for (const mesh of [wheelMesh,mixerMesh,pressMesh,sweetMesh,puffMesh,dripMesh]) {
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  update(0);
  // Exact counts are exposed for the game's quality/debug overlay.
  let triangles=0;
  for (const mesh of meshes) {
    const g=mesh.geometry;
    const entries=g.index?g.index.count:g.attributes.position.count;
    triangles+=entries/3*(mesh.isInstancedMesh?mesh.count:1);
  }
  hall.userData.factoryStats={quality,drawCalls:meshes.length,triangles:Math.round(triangles),
    width:92,roadLength:48,foundationBottom:centre.y+bottom,stackTop:centre.y+H+68.55};
  for (const g of shapes.values()) g.dispose();
  unitBox.dispose();
  return update;
}
