// ---------- Tmavý obrys jako v kresleném stylu ----------
// Obrys je druhá kopie tvaru vykreslená zevnitř (jen zadní stěny) a nafouknutá podél normál o `w` metrů v měřítku tvaru.
import * as THREE from 'three';

const cache = new Map();
export const OUTLINE_COL = 0x5a2f1c;
export function outlineMat(w) {
  let m = cache.get(w); if (m) return m;
  m = new THREE.MeshBasicMaterial({ color: OUTLINE_COL, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n  transformed += normalize(normal) * ${w.toFixed(4)};`); };
  m.customProgramCacheKey = () => 'outline' + w;
  m.userData.keep = true;   // sdílený materiál: při úklidu scény se neruší
  cache.set(w, m); return m;
}
