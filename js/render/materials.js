// Standardní materiály Three.js; střední a vysoká kvalita k nim přidává procedurální reliéf (surface.js).
import * as THREE from 'three';
import { materialOptions } from './material-profiles.js';
import { enhanceSurface } from './surface.js';
export function surfaceMaterial(name, quality, {map=null,bump=true,relief=false,...options}={}) {
  const C = quality === 'low' ? THREE.MeshLambertMaterial : THREE.MeshPhongMaterial;
  const m = new C({...materialOptions(name,quality,map,bump),...options});
  return quality === 'low' || !relief ? m : enhanceSurface(m, name, quality);
}
