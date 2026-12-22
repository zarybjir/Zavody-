// Standardní materiály Three.js; střední a vysoká kvalita k nim přidává procedurální reliéf (surface.js).
import * as THREE from 'three';
import { materialOptions } from './material-profiles.js';
import { enhanceSurface } from './surface.js';
import { enhanceProp } from './prop-look.js';
export function surfaceMaterial(name, quality, {map=null,bump=true,relief=false,keepMap=false,...options}={}) {
  const C = quality === 'low' ? THREE.MeshLambertMaterial : THREE.MeshPhongMaterial;
  const m = new C({...materialOptions(name,quality,map,bump),...options});
  if (quality === 'low') return m;
  return relief ? enhanceSurface(m, name, quality, keepMap) : enhanceProp(m, name, quality);   // vozovka a terén × dekorace a kopce
}
