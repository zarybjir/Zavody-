// ---------- Spojování dílů modelu z Blenderu (tools/blender/*.py) ----------
// Model má díl s pevnými barvami (<název>.glb) a díly, které barví hra: <název>-t.glb (plná barva) a <název>-l.glb
// (světlejší odstín). Spojením vznikne jedna síť, tedy jedno vykreslení místo tří.
import * as THREE from 'three';
import { Assets } from './assets.js';
import { surfaceMaterial } from './materials.js';

export const LIGHT = 0.45;   // podíl barvy u světlejšího odstínu
export function modelGeo(name) { let m = null; if (Assets.models[name]) Assets.models[name].traverse((o) => { if (o.isMesh && !m) m = o; }); return m && m.geometry; }
// díly modelu [{ geo, k }]: k = jak silně se díl barví (0 pevné barvy, 1 plná barva, LIGHT světlejší odstín); null bez základního dílu
export function modelParts(name) {
  const a = modelGeo(name); if (!a) return null;
  const list = [{ geo: a, k: 0 }], t = modelGeo(name + '-t'), l = modelGeo(name + '-l');
  if (t) list.push({ geo: t, k: 1 }); if (l) list.push({ geo: l, k: LIGHT });
  return list;
}
// Spojí díly do jedné sítě. S barvou `tint` se zabarvení zapíše rovnou do barev vrcholů (auta); bez ní síť dostane
// atribut tintK a zabarví ji až materiál tintMat() barvou instance (dekorace).
export function mergeParts(list, tint = null) {
  const pos = [], nor = [], col = [], tk = [], C = tint !== null ? new THREE.Color(tint) : null;
  for (const { geo, k } of list) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, norm = c && c.normalized !== false && !(c.array instanceof Float32Array);
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i));
      let r = c ? c.getX(i) : 1, gg = c ? c.getY(i) : 1, b = c ? c.getZ(i) : 1;
      if (C && k) { r *= 1 + (C.r - 1) * k; gg *= 1 + (C.g - 1) * k; b *= 1 + (C.b - 1) * k; }
      col.push(r, gg, b); tk.push(k);
    }
    if(g!==geo)g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (!C) out.setAttribute('tintK', new THREE.Float32BufferAttribute(tk, 1));
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}
// materiál pro instance: barva instance se uplatní jen na dílech s tintK > 0; gloss = lesklý povrch (odlesky světla)
const tm = {};
export function tintMat(gloss = false, profile = 'candy', map = null, lit = false) {
  const key = (gloss ? 'g' : 'm') + ':' + profile + ':' + (map?.uuid||'') + (lit?'lit':''); if (tm[key]) return tm[key];
  const m = tm[key] = surfaceMaterial(profile,gloss?'medium':'low',{vertexColors:true,map});
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;   // prop-look.js už materiál upravuje; obě úpravy se řetězí
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r);
    if(lit){
      // Pevné barvy skel z patisserie.js. Barva omítky se mění podle instance.
      sh.vertexShader='varying vec3 windowLight;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        windowLight=vec3(0.);
        if(tintK<.01){
          if(color.r>.94 && color.g>.38 && color.b<.54)
            windowLight=vec3(1.,.51,.13);
          if(color.b>color.r*2. && color.g<.27)
            windowLight=vec3(.035,.22,.35);
        }`);
      sh.fragmentShader='varying vec3 windowLight;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
        outgoingLight+=windowLight;
        #include <opaque_fragment>`);
    }
    sh.vertexShader = 'attribute float tintK;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\n  vColor.xyz = color.xyz * mix(vec3(1.0), instanceColor.xyz, tintK);\n#endif');
  };
  m.customProgramCacheKey = () => 'tintK' + key + (prevKey ? prevKey.call(m) : ''); m.userData.keep = true;   // sdílený materiál: při úklidu scény se neruší
  return m;
}
