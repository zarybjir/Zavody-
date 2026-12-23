// Sirup z barvírny a mašle z balírny na autech (jen Duhový cukrovar). Sirup stéká shora po karosérii, na konci kola zmizí.
import * as T from 'three';
import { PAL, TRIO } from './kit.js';

const PARS = 'uniform vec3 uDye; uniform vec4 uCoat; varying vec3 vCoat;\n';   // uCoat = podíl, spodek, výška, natočení vzorku
function coated(src, box, seed) {
  const mat = src.clone(), old = Object.hasOwn(src, 'onBeforeCompile') ? src.onBeforeCompile : null, key = old ? src.customProgramCacheKey() : 'plain', uDye = { value: new T.Color() }, uCoat = { value: new T.Vector4(0, box.min.y, box.max.y - box.min.y, seed) };
  delete mat.userData.toy; delete mat.userData.keep;
  mat.onBeforeCompile = (s) => { old?.(s); s.uniforms.uDye = uDye; s.uniforms.uCoat = uCoat;
    s.vertexShader = 'varying vec3 vCoat;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoat=position;');
    // spodní okraj sirupu: nepravidelné kapky kolem auta
    s.fragmentShader = PARS + s.fragmentShader.replace('#include <opaque_fragment>', `{ float a=atan(vCoat.x,vCoat.z), h=(vCoat.y-uCoat.y)/uCoat.z;
        float drip=.44+.09*sin(a*5.+uCoat.w)+.07*sin(a*11.+uCoat.w*2.)-.05*sin(a*23.);
        float edge=mix(1.08,drip,uCoat.x), w=smoothstep(edge-.012,edge+.012,h)*step(.001,uCoat.x);
        float lum=dot(outgoingLight,vec3(.35,.5,.15)), rim=smoothstep(edge+.07,edge+.012,h);
        outgoingLight=mix(outgoingLight,uDye*(.42+.75*lum)*(1.-.28*rim)+vec3(.55)*smoothstep(.72,1.05,lum),w*.93); }
      #include <opaque_fragment>`); };
  mat.customProgramCacheKey = () => 'sirup/' + key; return { mat, uDye, uCoat };
}
let bowGeo = null;
function bow() {
  const g = new T.Group(), red = new T.MeshPhongMaterial({ color: PAL.red, emissive: 0x4a0a12, shininess: 90, specular: 0x888888 }), gold = new T.MeshPhongMaterial({ color: PAL.yellow, emissive: 0x4a3605, shininess: 90, specular: 0x888888 });
  bowGeo ||= [new T.SphereGeometry(1, 14, 10), new T.SphereGeometry(0.13, 10, 8)];
  for (const s of [-1, 1]) { const l = new T.Mesh(bowGeo[0], red), t = new T.Mesh(bowGeo[0], red); l.scale.set(0.3, 0.2, 0.12); l.position.set(s * 0.29, 0.09, 0); l.rotation.z = s * 0.35; t.scale.set(0.09, 0.24, 0.05); t.position.set(s * 0.17, -0.18, -0.02); t.rotation.z = s * 0.45; g.add(l, t); }
  const k = new T.Mesh(bowGeo[1], gold); k.position.z = -0.05; g.add(k); g.traverse((o) => { o.userData.shared = true; }); g.name = 'Mašle auta'; g.visible = false; return g;
}
export function dressKarts(karts) {
  karts.forEach((m, i) => { const ch = m.chassis; if (!ch?.geometry || !ch.material) return; const G = ch.geometry; if (!G.boundingBox) G.computeBoundingBox();
    const c = coated(ch.material, G.boundingBox, i * 1.7); ch.material = c.mat; m.syrup = c; c.amount = 0;
    // mašle sedí na zádi: nejvyšší místo zadní třetiny karosérie
    const p = G.attributes.position, b = G.boundingBox, z1 = b.min.z + (b.max.z - b.min.z) * 0.2; let y = 0; for (let k = 0; k < p.count; k++) if (Math.abs(p.getX(k)) < 0.25 && p.getZ(k) < z1) y = Math.max(y, p.getY(k));
    m.bow = bow(); ch.updateMatrix(); m.bow.position.copy(new T.Vector3(0, y, b.min.z + 0.06).applyMatrix4(ch.matrix)); m.bow.position.y += 0.12; m.body.add(m.bow); });
}
export function updateSyrup(m, k, dt, time) {
  const c = m.syrup; if (!c) return; if (k.dye) c.uDye.value.set(TRIO[k.dye - 1]); c.amount += Math.max(-dt * 1.6, Math.min(dt * 2.4, (k.dye ? 1 : 0) - c.amount)); c.uCoat.value.x = c.amount;
  m.bow.visible = k.bow; if (k.bow) m.bow.rotation.z = Math.sin(time * 9) * 0.06;
}
