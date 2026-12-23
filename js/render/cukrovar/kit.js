import {DX,DZ,ribsX,ribsZ} from './daylight.js';
import { bakeHall, roofMask, radiance, satin, fill } from './irradiance.js';
import { hallFinish } from './finish.js';
// Dílna Duhového cukrovaru: paleta, materiály, trubky a skládání geometrie po částech (ořez mimo záběr, málo vykreslovacích volání).
import * as T from 'three';

export const PAL = { cream: 0xfff6ea, cream2: 0xffeed8, mint: 0xb4e6d2, mint2: 0x86cdb4, white: 0xffffff, biscuit: 0xffebce, baked: 0xe9c69e, red: 0xe5263f, yellow: 0xffc51f, green: 0x35b35f, rope: 0xffd04a };
export const TRIO = [PAL.red, PAL.yellow, PAL.green];
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// names = díly zůstanou zvlášť pod svými jmény (kontrola scény v testech); ve hře se spojí podle materiálu a části světa
export function makeKit(track, quality, tex, names = false) {
  const low = quality === 'low', root = new T.Group(), chunks = new Map(), instances = new Map(), time = { value: 0 }, ticks = [];
  const light={value:null}, roof={value:null};
  const make = (o) => { const { shininess, specular, ...rest } = o; return low ? new T.MeshLambertMaterial(rest) : new T.MeshPhongMaterial({ shininess: 20, specular: 0x222222, ...rest, ...(shininess ? { shininess, specular } : {}) }); };
  // vlastní úprava barvy: color = kód za color_fragment (diffuseColor), glow = kód přičtený k výslednému světlu
  const patch = (m, key, { pars = '', color = '', glow = '', vertPars = '', vert = '', uniforms = {} }) => {
    const volume=!low && (m.isMeshPhongMaterial || m.isMeshLambertMaterial);
    if(volume){
      uniforms.uHallLight=light;
      uniforms.uRoof=roof;
      pars='uniform highp sampler3D uHallLight; uniform sampler2D uRoof;\n'+pars;
      glow=radiance(key==='krouzek')+glow+fill;
    }
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uTime: time }, uniforms);
      s.vertexShader = 'varying vec3 vPos; varying vec2 vTex; varying vec3 vObj; uniform float uTime;\n' + vertPars + s.vertexShader.replace('#include <project_vertex>', vert + `
        vec4 wp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp=instanceMatrix*wp;
        #endif
        vPos=(modelMatrix*wp).xyz; vObj=position; vTex=uv;
        #include <project_vertex>`);
      s.fragmentShader = 'varying vec3 vPos; varying vec2 vTex; varying vec3 vObj; uniform float uTime;\nfloat h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }\nfloat band(float x,float w){ float f=fract(x), e=max(fwidth(x),.0001); return clamp((min(f,1.-f)-.5+w*.5)/e+.5,0.,1.); }\n' + pars
        + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + color).replace('#include <opaque_fragment>', glow + '\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => 'cukrovar/' + key + quality; return m;
  };
  // Průmět vazníků ve směru slunce. Stejná maska funguje i bez stínové mapy.
  const skylight = !low ? '' : `
    vec2 gridP=vPos.xz+(134.-vPos.y)*vec2(${DX},${DZ});
    float hallMask=(1.-smoothstep(185.,205.,abs(vPos.x+7.5)))*(1.-smoothstep(118.,126.,abs(vPos.z)));
    vec2 cell=abs(fract((gridP+vec2(205.,0.))/vec2(35.91,27.6)+.5)-.5);
    float blur=.009+.00024*max(0.,134.-vPos.y);
    float lit=min(smoothstep(.03-blur*.45,.032+blur,cell.x),smoothstep(.021-blur*.4,.024+blur,cell.y));
    // Měkký průmět kroužku na spodní patro včetně barevného světla pod cukrem.
    float travel=-vPos.x/${DX};
    vec2 disk=vec2(vPos.y+travel-64.,vPos.z+${DZ}*travel);
    float gap=abs(length(disk)-41.5);
    float shade=(1.-smoothstep(10.,23.,gap))*smoothstep(-6.,15.,travel);
    vec3 canopy=mix(vec3(.42,.465,.54),vec3(1.,.99,.96),lit);
    outgoingLight*=mix(vec3(1.),canopy*mix(vec3(1.),vec3(.86,.78,.76),shade),hallMask);`;
  const mats = {
    road: patch(make({ map: tex.biscuit || null, vertexColors: true, shininess: 14, specular: 0x2a1c0c }), 'road', { color: 'diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb,.65);',
      glow: `float rimRoad=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=diffuseColor.rgb*vec3(.042,.032,.024);`+skylight+(low?'':satin) }),
    matte: patch(make({ vertexColors: true, shininess: 24, specular: 0x24221e, emissive: 0x4a443a }), 'matte', { glow: 'outgoingLight+=diffuseColor.rgb*.035;'+skylight }),
    // lesklá poleva: část vlastní barvy svítí, aby odvrácené strany zůstaly syté jako cukroví na slunci
    gloss: patch(make({ vertexColors: true, shininess: 95, specular: 0x8a8a8a }), 'gloss', { glow: `vec3 specR=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      outgoingLight+=diffuseColor.rgb*.062+vec3(.26,.29,.32)*pow(max(0.,1.-abs(specR.y-.68)),14.);` }),
    // cukrová hůlka: šikmé pruhy podle délky trubky (uv.x = metry, uv.y = úhel); bílý základ dává barvu vrcholů
    cane: patch(make({ vertexColors: true, shininess: 100, specular: 0x909090 }), 'cane', { color: `
      // Podélný mátový profil u pevných okrajů, výstražné šrafy u otevřených hran.
      float mintRail=step(diffuseColor.r+.1,diffuseColor.g);
      float stripe=mix(band(vTex.x*.19+vTex.y,.5),band(vTex.y*2.,.57)*(1.-band(vTex.x*.17,.08)),mintRail);
      diffuseColor.rgb=mix(vec3(1.,.95,.83),diffuseColor.rgb,stripe);`,
      glow: 'outgoingLight+=diffuseColor.rgb*.06;'+skylight }),
    // cukr: bílá krupice s jiskřením
    sugar: patch(make({ vertexColors: true, shininess: 60, specular: 0x555555 }), 'sugar', { color: 'vec2 g=floor((vPos.xz+vPos.yy*vec2(.7,.31))*7.); diffuseColor.rgb*=.9+.13*h2(g);', glow: low ? 'outgoingLight+=diffuseColor.rgb*.22;' : 'outgoingLight+=diffuseColor.rgb*.22+step(.985,h2(g+floor(uTime*1.6+h2(g.yx)*9.)))*.55;' }),
  };
  hallFinish({ mats, make, patch, low });
  for (const [k, m] of Object.entries(mats)) m.name = 'cukrovar/' + k;
  const C = new T.Color();

  // geometrie → společná síť podle materiálu a části světa; color = jedna barva, pokud ji geometrie nemá vlastní
  function put(mat, geo, { color = 0xffffff, key, name = mat, m, shadow = true } = {}) {
    if (m) geo.applyMatrix4(m); if (!geo.attributes.normal) geo.computeVertexNormals(); const n = geo.attributes.position.count;
    if (!geo.attributes.uv) geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
    if (!geo.attributes.color) { C.set(color); const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.toArray(c, i * 3); geo.setAttribute('color', new T.BufferAttribute(c, 3)); }
    if (key === undefined || !names) { geo.computeBoundingSphere(); const c = geo.boundingSphere.center; key = Math.floor((c.x + 60) / 160) + ':' + Math.floor((c.z + 80) / 160); }
    // Výsadba používá společný materiál obou pater.
    if (!names && mat === 'foliage') key = 'zahrada';
    if (!names) name = mat; const id = mat + '|' + name + '|' + key + shadow; let ch = chunks.get(id); if (!ch) chunks.set(id, ch = { mat, name, shadow, list: [] }); ch.list.push(geo);
  }
  function inst(name, geo, mat, { shadow = true } = {}) { if (!geo.attributes.color) geo.setAttribute('color', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3)); let I = instances.get(name); if (!I) instances.set(name, I = { name, geo, mat, shadow, list: [] }); return (o) => I.list.push(o); }

  // trubka po bodech [[x, y, z], …]; r = číslo nebo funkce podílu délky; uv = (metry délky, úhel)
  function tube(pts, r, { sides = low ? 6 : 9, cap = false, closed = false, flat = 1 } = {}) {
    const n = pts.length, pos = [], nor = [], uv = [], idx = [], L = [0]; for (let k = 1; k < n; k++) L.push(L[k - 1] + Math.hypot(...[0, 1, 2].map((q) => pts[k][q] - pts[k - 1][q])));
    const t = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), up = new T.Vector3(0, 1, 0), X = new T.Vector3(1, 0, 0);
    for (let k = 0; k < n; k++) { const p = pts[closed && k === 0 ? n - 2 : Math.max(0, k - 1)], q = pts[closed && k === n - 1 ? 1 : Math.min(n - 1, k + 1)], R = typeof r === 'function' ? r(L[k] / (L[n - 1] || 1)) : r;
      t.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(); a.crossVectors(t, Math.abs(t.y) > 0.95 ? X : up).normalize(); b.crossVectors(a, t);
      for (let s = 0; s <= sides; s++) { const u = s / sides * Math.PI * 2, c = Math.cos(u), d = Math.sin(u) * flat, x = a.x * c + b.x * d, y = a.y * c + b.y * d, z = a.z * c + b.z * d; pos.push(pts[k][0] + x * R, pts[k][1] + y * R, pts[k][2] + z * R); nor.push(a.x * c + b.x * d / flat / flat, a.y * c + b.y * d / flat / flat, a.z * c + b.z * d / flat / flat); uv.push(L[k], s / sides); }
      if (k) for (let s = 0; s < sides; s++) { const o = (k - 1) * (sides + 1) + s, w = sides + 1; idx.push(o, o + w, o + 1, o + 1, o + w, o + w + 1); } }
    if (cap) for (const e of [0, n - 1]) { const o = pos.length / 3, w = sides + 1; pos.push(...pts[e]); const q = pts[e ? n - 2 : 1], v = [0, 1, 2].map((i) => pts[e][i] - q[i]), l = Math.hypot(...v); nor.push(...v.map((x) => x / l)); uv.push(L[e], 0); for (let s = 0; s < sides; s++) e ? idx.push(o, e * w + s + 1, e * w + s) : idx.push(o, s, s + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) { t.fromBufferAttribute(N, i).normalize(); N.setXYZ(i, t.x, t.y, t.z); } return g;
  }
  // čtyřúhelníky do jedné sítě: q(a, b, c, d, barva | [4 barvy], uv?)
  function quads() { const pos = [], col = [], uv = [], c = new T.Color();
    return { q(a, b, d, e, color, tx) { const P = [a, b, d, a, d, e], w = [0, 1, 2, 0, 2, 3]; for (let i = 0; i < 6; i++) { pos.push(P[i][0], P[i][1], P[i][2]); c.set(Array.isArray(color) ? color[w[i]] : color); col.push(c.r, c.g, c.b); const t = tx ? tx[w[i]] : [0, 0]; uv.push(t[0], t[1]); } },
      get empty() { return !pos.length; }, geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; } }; }
  const beam = (a, b, w, h = w) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), l = A.distanceTo(B), o = new T.Object3D(); o.position.copy(A).lerp(B, 0.5); o.lookAt(B); o.updateMatrix(); return new T.BoxGeometry(w, h, l).applyMatrix4(o.matrix); };
  const mesh = (geo, mat, name, shadow = false) => { const m = new T.Mesh(geo, mat); m.name = name; m.castShadow = shadow && !low; m.receiveShadow = !low; root.add(m); return m; };

  function finish() {
    for (const ch of chunks.values()) { let n = 0, t = 0; for (const g of ch.list) { n += g.attributes.position.count; t += g.index ? g.index.count : g.attributes.position.count; }
      const out = new T.BufferGeometry(), idx = n > 65535 ? new Uint32Array(t) : new Uint16Array(t); for (const [k, w] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const a = new Float32Array(n * w); let o = 0; for (const g of ch.list) { a.set(g.attributes[k].array.subarray(0, g.attributes[k].count * w), o); o += g.attributes[k].count * w; } out.setAttribute(k, new T.BufferAttribute(a, w)); }
      let o = 0, v = 0; for (const g of ch.list) { const c = g.attributes.position.count; if (g.index) for (let i = 0; i < g.index.count; i++) idx[o++] = g.index.array[i] + v; else for (let i = 0; i < c; i++) idx[o++] = i + v; v += c; g.dispose(); }
      out.setIndex(new T.BufferAttribute(idx, 1)); mesh(out, mats[ch.mat], ch.name, ch.shadow); }
    const o = new T.Object3D(), c = new T.Color(); for (const I of instances.values()) if (I.list.length) { const m = new T.InstancedMesh(I.geo, mats[I.mat], I.list.length); m.name = I.name; m.castShadow = I.shadow && !low; m.receiveShadow = !low;
      I.list.forEach((e, k) => { o.position.set(...e.p); o.rotation.set(e.pitch || 0, e.yaw || 0, e.roll || 0); Array.isArray(e.s) ? o.scale.set(...e.s) : o.scale.setScalar(e.s ?? 1); o.updateMatrix(); m.setMatrixAt(k, o.matrix); m.setColorAt(k, c.set(e.color ?? 0xffffff)); }); m.computeBoundingSphere(); root.add(m); }
    root.userData.flow = (t, weather, world) => { time.value = t; for (const f of ticks) f(t, world); };
    if(!low){
      light.value=bakeHall(root,T);
      roof.value=roofMask(T,track.def.cukrovar.hall,ribsX,ribsZ);
      mats.road.userData.ownedTextures=[light.value,roof.value];
    }
    return root;
  }
  return { T, low, root, mats, time, ticks, make, patch, put, inst, tube, quads, beam, mesh, finish, track, tex };
}
