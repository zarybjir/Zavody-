// Standardní materiály Three.js, žádný nový shader ani další render pass.
import * as THREE from 'three';
import { materialOptions } from './material-profiles.js';
export function surfaceMaterial(name, quality, {map=null,bump=true,...options}={}) {
  const C = quality === 'low' ? THREE.MeshLambertMaterial : THREE.MeshPhongMaterial;
  return new C({...materialOptions(name,quality,map,bump),...options});
}
