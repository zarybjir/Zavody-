import {DX,DZ,ribsX,ribsZ} from './daylight.js';
import { bakeHall, roofMask, radiance, fill } from './irradiance.js';
import { hallFinish } from './finish.js';
// Dílna Duhového cukrovaru: paleta, materiály, trubky a skládání geometrie po částech (ořez mimo záběr, málo vykreslovacích volání).
import * as T from 'three';

// Bílý smalt, světlá máta a mosaz. Mosaz se podle barvy vykreslí jako kov.
export const PAL = { cream: 0xfaf0df, cream2: 0xefdcc0, mint: 0x86d8c0, mint2: 0xd09a48, white: 0xf6f1e8, biscuit: 0xfff0d8, baked: 0xc98d4e, red: 0xc8102a, yellow: 0xf2a90f, green: 0x178a43, rope: 0xd09a48, steel: 0xf3eee2 };
export const TRIO = [PAL.red, PAL.yellow, PAL.green];
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// names = díly zůstanou zvlášť pod svými jmény (kontrola scény v testech); ve hře se spojí podle materiálu a části světa
// open = venkovní scéna bez světelných dat haly: { env, glow } (glow = kód světla společný všem materiálům)
export function makeKit(track, quality, tex, names = false, open = null) {
  const low = quality === 'low', root = new T.Group(), layers = new Map(); let into = root, tag = '';
  // vrstva: další díly patří do vlastní skupiny, kterou lze celou skrýt (cesty velryby); bez jména zpět do kořene
  const layer = (name) => { if (!name) { into = root; tag = ''; return root; } if (!layers.has(name)) { const g = new T.Group(); g.name = name; layers.set(name, g); root.add(g); } into = layers.get(name); tag = name; return into; };
  const chunks = new Map(), instances = new Map(), time = { value: 0 }, ticks = [];
  const light={value:null}, roof={value:null};
  // Fyzikální materiál s odrazem okolí (tex c-odraz); v nízké kvalitě jen rozptyl.
  const env = tex[open?.env || 'c-odraz'] || null; if (env) env.mapping = T.EquirectangularReflectionMapping;
  const make = (o) => { const { shininess = 0, specular, roughness, metalness = 0, bumpMap, bumpScale = 1, envMapIntensity = 0.62, ...rest } = o;
    return low ? new T.MeshLambertMaterial(rest) : new T.MeshStandardMaterial({ ...rest, metalness, roughness: roughness ?? Math.max(0.16, 0.78 - shininess / 170), envMap: env, envMapIntensity, ...(bumpMap ? { bumpMap, bumpScale } : {}) }); };
  // vlastní úprava barvy: color = kód za color_fragment (diffuseColor), glow = kód přičtený k výslednému světlu
  const patch = (m, key, { pars = '', color = '', surf = '', norm = '', glow = '', vertPars = '', vert = '', raw = false, uniforms = {} }) => {
    const volume=!low && !open && (m.isMeshStandardMaterial || m.isMeshLambertMaterial);
    if(volume){
      uniforms.uHallLight=light;
      uniforms.uRoof=roof;
      pars='uniform highp sampler3D uHallLight; uniform sampler2D uRoof;\n'+pars;
      glow=radiance(key==='krouzek')+glow+fill+`
        { // sytější barvy a hlubší stíny, světla beze změny
          float gl=dot(outgoingLight,vec3(.3,.55,.15)); outgoingLight=max(vec3(0.),mix(vec3(gl),outgoingLight,1.16))*mix(vec3(.80,.74,.74),vec3(1.),smoothstep(.04,.62,gl)); }
      `;
    }
    if (open) { if (!raw) glow += open.glow || ''; pars = (open.pars || '') + pars; Object.assign(uniforms, open.uniforms); }
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uTime: time }, uniforms);
      s.vertexShader = 'varying vec3 vPos; varying vec2 vTex; varying vec3 vObj; uniform float uTime;\n' + vertPars + s.vertexShader.replace('#include <project_vertex>', vert + `
        vec4 wp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp=instanceMatrix*wp;
        #endif
        vPos=(modelMatrix*wp).xyz; vObj=position; vTex=uv;
        #include <project_vertex>`);
      if (pars) pars += '\n';
      s.fragmentShader = 'varying vec3 vPos; varying vec2 vTex; varying vec3 vObj; uniform float uTime;\nfloat h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }\nfloat band(float x,float w){ float f=fract(x), e=max(fwidth(x),.0001); return clamp((min(f,1.-f)-.5+w*.5)/e+.5,0.,1.); }\n' + pars
        + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + color).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + surf).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (low ? '' : norm)).replace('#include <opaque_fragment>', glow + '\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => (open ? open.key : 'cukrovar/') + key + quality; return m;
  };
  // Průmět vazníků ve směru slunce. Stejná maska funguje i bez stínové mapy.
  const skylight = !low || open ? '' : `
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
    vec3 canopy=mix(vec3(.69,.66,.68),vec3(1.05,1.03,.99),lit);
    outgoingLight*=mix(vec3(1.),canopy*mix(vec3(1.),vec3(.86,.78,.76),shade),hallMask);`;
  // Zrnitost povrchu z fotografie kovu, promítnutá podle převažující osy. Mosaz se pozná podle barvy vrcholu.
  const grainTex = tex['c-mosaz'] || null, grain = (scale, k) => grainTex && !low ? { uniforms: { uGrain: { value: grainTex } }, pars: 'uniform sampler2D uGrain;\n',
    color: `vec3 gA=abs(cross(dFdx(vPos),dFdy(vPos))); vec2 gUV=gA.y>gA.x&&gA.y>gA.z?vPos.xz:gA.x>gA.z?vPos.zy:vPos.xy;
      float grainV=texture2D(uGrain,gUV*${scale}).r/.61; diffuseColor.rgb*=mix(1.,grainV,${k});` } : { uniforms: {}, pars: '', color: 'float grainV=1.;' };
  const BR = new T.Color(PAL.mint2), brass = low ? '' : `float brassK=1.-smoothstep(.015,.07,distance(vColor.rgb,vec3(${BR.toArray().map((v) => v.toFixed(4)).join(',')})));
      metalnessFactor=mix(metalnessFactor,1.,brassK); roughnessFactor=clamp(mix(roughnessFactor,.27,brassK)+(1.-grainV)*.55,.08,1.);`;
  const biscuit = tex['c-susenka'] || tex.biscuit || null, crystal = tex['c-krystal'] || null, strand = tex['c-karamel'] || null;
  const mats = {
    road: patch(make({ map: biscuit, vertexColors: true, roughness: 0.74, bumpMap: biscuit, bumpScale: 0.9, envMapIntensity: 0.4 }), 'road', { color: `{ // zlatavá sušenka: fotografie dodá póry a připečená místa, základní tón je světlejší
        vec3 crumb=diffuseColor.rgb/max(vColor.rgb,vec3(.02)); float cl=dot(crumb,vec3(.3,.6,.1))/.36;
        diffuseColor.rgb=mix(vec3(.98,.58,.20),vec3(1.,.77,.42),clamp(cl*.6,0.,1.))*mix(1.,cl,.24)*1.12*mix(vec3(1.),vColor.rgb,.8);
        // důlky po propíchání těsta: střídavé řady po 2,2 m, okraj důlku je propečenější
        vec2 dk=vPos.xz/2.2; dk.x+=.5*mod(floor(dk.y),2.); float dr=length(fract(dk)-.5)*2.2, df=1.-smoothstep(.02,.09,fwidth(dk.x)+fwidth(dk.y));
        diffuseColor.rgb*=1.-df*(.5*(1.-smoothstep(.09,.17,dr))+.17*(1.-smoothstep(.15,.42,dr))); }`,
      glow: `float rimRoad=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=diffuseColor.rgb*vec3(.15,.12,.10);`+skylight+(low ? '' : `
      { // tenká cukrová poleva: při pohledu podél silnice se v ní zrcadlí nebe, klenba haly a sloupy
        vec3 gv=normalize(cameraPosition-vPos); float gt=max(.02,gv.y), gf=pow(1.-gt,5.), far=(9./gt)*.5; vec2 gp=vPos.xz-gv.xz/gt*7.;
        float patchG=.5+.5*sin(vPos.x*.21+1.7*sin(vPos.z*.13))*sin(vPos.z*.24+1.3*sin(vPos.x*.11)), bars=smoothstep(.30,.48,abs(fract(gp.x/7.)-.5))*.5+smoothstep(.32,.48,abs(fract(gp.y/9.)-.5))*.5;
        vec3 sky=mix(vec3(1.,.78,.52),vec3(.86,.90,.92),smoothstep(.02,.30,gt))*(1.-.34*bars); outgoingLight=mix(outgoingLight,sky,gf*(.08+.34*smoothstep(.35,.8,patchG))); }`) }),
    matte: patch(make({ vertexColors: true, roughness: 0.68 }), 'matte', { ...grain('.11', '.38'), surf: brass, glow: 'outgoingLight+=diffuseColor.rgb*.05;'+skylight }),
    // lesklá poleva: část vlastní barvy svítí, aby odvrácené strany zůstaly syté jako cukroví na slunci
    gloss: patch(make({ vertexColors: true, roughness: 0.2, envMapIntensity: 0.95 }), 'gloss', { ...grain('.16', '.3'), surf: brass, glow: 'outgoingLight+=diffuseColor.rgb*.05;' }),
    // cukrová hůlka: šikmé pruhy podle délky trubky (uv.x = metry, uv.y = úhel); bílý základ dává barvu vrcholů
    cane: patch(make({ vertexColors: true, roughness: 0.2, envMapIntensity: 0.95, map: null }), 'cane', { color: `
      float cw=vTex.x*.19+vTex.y, stripe=band(cw,.5)+band(cw+.5,.09)*.75;
      diffuseColor.rgb=mix(vec3(.93,.87,.77),diffuseColor.rgb,min(1.,stripe))*(.95+.05*sin(cw*88.));`,
      glow: 'outgoingLight+=diffuseColor.rgb*.06;'+skylight+(low ? '' : `
      { // glazura hůlky: ostrý pás oblohy na hřbetu, měkký okraj a tmavší spodek
        vec3 kn=normalize((vec4(normalize(normal),0.)*viewMatrix).xyz), kv=normalize(cameraPosition-vPos), kr=reflect(-kv,kn); float kf=pow(1.-abs(dot(kn,kv)),4.);
        outgoingLight*=.80+.20*smoothstep(-.6,.35,kn.y); outgoingLight+=vec3(1.,.97,.92)*(.20*smoothstep(.70,.80,kr.y)*smoothstep(.99,.90,kr.y)+.03*smoothstep(.1,.6,kr.y)+.12*kf); }`) }),
    // cukr: bílá krupice s jiskřením
    sugar: patch(make({ vertexColors: true, roughness: 0.5 }), 'sugar', { ...(crystal ? { uniforms: { uCrystal: { value: crystal } }, pars: 'uniform sampler2D uCrystal;\n' } : {}),
      color: 'vec2 gq=vPos.xz+vPos.yy*vec2(.7,.31), g=floor(gq*24.); ' + (crystal ? 'float cr=texture2D(uCrystal,gq*.21).r*.75+texture2D(uCrystal,gq*.047).r*.68; diffuseColor.rgb*=cr;' : 'diffuseColor.rgb*=.9+.13*h2(g);'), glow: low ? 'outgoingLight+=diffuseColor.rgb*.22;' : 'outgoingLight+=diffuseColor.rgb*.12+step(.988,h2(g+floor(uTime*1.6+h2(g.yx)*9.)))*.7*smoothstep(.45,.1,length(fract(gq*24.)-.5))*smoothstep(34.,8.,length(vViewPosition));' }),
  };
  hallFinish({ mats, make, patch, low, grain, brass });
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
    if (!names) name = mat; const id = tag + '|' + mat + '|' + name + '|' + key + shadow; let ch = chunks.get(id); if (!ch) chunks.set(id, ch = { into, mat, name, shadow, list: [] }); ch.list.push(geo);
  }
  // cell = strana čtverce (m), po kterém se instance rozdělí do samostatných sítí (mimo záběr se nekreslí); far = hrubší tvar pro sítě dál než dist metrů
  function inst(name, geo, mat, { shadow = true, cell = 0, far = null, dist = 60 } = {}) { if (far && !far.attributes.color) far.setAttribute('color', new T.BufferAttribute(new Float32Array(far.attributes.position.count * 3).fill(1), 3)); if (!geo.attributes.color) geo.setAttribute('color', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3)); let I = instances.get(tag + name); if (!I) instances.set(tag + name, I = { into, name, geo, mat, shadow, cell, far, dist, list: [] }); return (o) => I.list.push(o); }

  // trubka po bodech [[x, y, z], …]; r = číslo nebo funkce podílu délky; uv = (metry délky, úhel)
  // navázání dílů jedné dlouhé trubky: u0 = délka před dílem, prev a next = sousední body, podle nichž mají díly na spoji stejný průřez
  function tube(pts, r, { sides = low ? 6 : 9, cap = false, closed = false, flat = 1, u0 = 0, prev, next } = {}) {
    const n = pts.length, pos = [], nor = [], uv = [], idx = [], L = [0]; for (let k = 1; k < n; k++) L.push(L[k - 1] + Math.hypot(...[0, 1, 2].map((q) => pts[k][q] - pts[k - 1][q])));
    const t = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), up = new T.Vector3(0, 1, 0), X = new T.Vector3(1, 0, 0);
    const steep = pts.some((p, k) => k && Math.abs(p[1] - pts[k - 1][1]) > 0.9 * (L[k] - L[k - 1]));
    for (let k = 0; k < n; k++) { const p = (!k && prev) || pts[closed && k === 0 ? n - 2 : Math.max(0, k - 1)], q = (k === n - 1 && next) || pts[closed && k === n - 1 ? 1 : Math.min(n - 1, k + 1)], R = typeof r === 'function' ? r(L[k] / (L[n - 1] || 1)) : r;
      t.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(); // trubka se svislým úsekem: průřez se přenáší z předchozího bodu, aby se v oblouku nepřetočil
      if (steep && k) a.addScaledVector(t, -a.dot(t)).normalize(); else a.crossVectors(t, Math.abs(t.y) > 0.95 ? X : up).normalize(); b.crossVectors(a, t);
      for (let s = 0; s <= sides; s++) { const u = s / sides * Math.PI * 2, c = Math.cos(u), d = Math.sin(u) * flat, x = a.x * c + b.x * d, y = a.y * c + b.y * d, z = a.z * c + b.z * d; pos.push(pts[k][0] + x * R, pts[k][1] + y * R, pts[k][2] + z * R); nor.push(a.x * c + b.x * d / flat / flat, a.y * c + b.y * d / flat / flat, a.z * c + b.z * d / flat / flat); uv.push(u0 + L[k], s / sides); }
      if (k) for (let s = 0; s < sides; s++) { const o = (k - 1) * (sides + 1) + s, w = sides + 1; idx.push(o, o + w, o + 1, o + 1, o + w, o + w + 1); } }
    if (cap) for (const e of [0, n - 1]) { const o = pos.length / 3, w = sides + 1; pos.push(...pts[e]); const q = pts[e ? n - 2 : 1], v = [0, 1, 2].map((i) => pts[e][i] - q[i]), l = Math.hypot(...v); nor.push(...v.map((x) => x / l)); uv.push(L[e], 0); for (let s = 0; s < sides; s++) e ? idx.push(o, e * w + s + 1, e * w + s) : idx.push(o, s, s + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) { t.fromBufferAttribute(N, i).normalize(); N.setXYZ(i, t.x, t.y, t.z); } return g;
  }
  // čtyřúhelníky do jedné sítě: q(a, b, c, d, barva | [4 barvy], uv?)
  function quads() { const pos = [], col = [], uv = [], c = new T.Color();
    return { q(a, b, d, e, color, tx) { const P = [a, b, d, a, d, e], w = [0, 1, 2, 0, 2, 3]; for (let i = 0; i < 6; i++) { pos.push(P[i][0], P[i][1], P[i][2]); c.set(Array.isArray(color) ? color[w[i]] : color); col.push(c.r, c.g, c.b); const t = tx ? tx[w[i]] : [0, 0]; uv.push(t[0], t[1]); } },
      get empty() { return !pos.length; }, geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; } }; }
  const beam = (a, b, w, h = w) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), l = A.distanceTo(B), o = new T.Object3D(); o.position.copy(A).lerp(B, 0.5); o.lookAt(B); o.updateMatrix(); return new T.BoxGeometry(w, h, l).applyMatrix4(o.matrix); };
  const mesh = (geo, mat, name, shadow = false) => { const m = new T.Mesh(geo, mat); m.name = name; m.castShadow = shadow && !low; m.receiveShadow = !low; into.add(m); return m; };

  const lods = [], cells = (I) => { if (!I.cell) return I.list.length ? [I.list] : []; const C = new Map(); for (const e of I.list) { const k = Math.floor(e.p[0] / I.cell) + ':' + Math.floor(e.p[2] / I.cell); (C.get(k) || C.set(k, []).get(k)).push(e); } return [...C.values()]; };
  // hrubší tvar vzdálených sítí; volá se pro každou kameru zvlášť
  const detail = (cam) => { for (const m of lods) { const b = m.boundingSphere, l = m.userData.lod; m.geometry = cam.position.distanceTo(b.center) - b.radius > l.dist ? l.far : l.near; } };
  function finish() {
    for (const ch of chunks.values()) { let n = 0, t = 0; for (const g of ch.list) { n += g.attributes.position.count; t += g.index ? g.index.count : g.attributes.position.count; }
      const out = new T.BufferGeometry(), idx = n > 65535 ? new Uint32Array(t) : new Uint16Array(t); for (const [k, w] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const a = new Float32Array(n * w); let o = 0; for (const g of ch.list) { a.set(g.attributes[k].array.subarray(0, g.attributes[k].count * w), o); o += g.attributes[k].count * w; } out.setAttribute(k, new T.BufferAttribute(a, w)); }
      let o = 0, v = 0; for (const g of ch.list) { const c = g.attributes.position.count; if (g.index) for (let i = 0; i < g.index.count; i++) idx[o++] = g.index.array[i] + v; else for (let i = 0; i < c; i++) idx[o++] = i + v; v += c; g.dispose(); }
      out.setIndex(new T.BufferAttribute(idx, 1)); into = ch.into; mesh(out, mats[ch.mat], ch.name, ch.shadow); }
    const o = new T.Object3D(), c = new T.Color(); for (const I of instances.values()) for (const list of cells(I)) { const m = new T.InstancedMesh(I.geo, mats[I.mat], list.length); if (I.far) { m.userData.lod = { near: I.geo, far: I.far, dist: I.dist }; lods.push(m); } m.name = I.name; m.castShadow = I.shadow && !low; m.receiveShadow = !low;
      list.forEach((e, k) => { o.position.set(...e.p); o.rotation.set(e.pitch || 0, e.yaw || 0, e.roll || 0); Array.isArray(e.s) ? o.scale.set(...e.s) : o.scale.setScalar(e.s ?? 1); o.updateMatrix(); m.setMatrixAt(k, o.matrix); m.setColorAt(k, c.set(e.color ?? 0xffffff)); }); m.computeBoundingSphere(); I.into.add(m); }
    root.userData.flow = (t, weather, world) => { time.value = t; for (const f of ticks) f(t, world); };
    if(!low && !open){
      light.value=bakeHall(root,T);
      roof.value=roofMask(T,track.def.cukrovar.hall,ribsX,ribsZ);
      mats.road.userData.ownedTextures=[light.value,roof.value];
    }
    return root;
  }
  return { T, low, root, layer, mats, time, ticks, make, patch, put, inst, tube, quads, beam, mesh, finish, detail, names, track, tex, grain, brass, strand };
}
