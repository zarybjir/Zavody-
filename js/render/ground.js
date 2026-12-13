import * as THREE from 'three';
import {groundPixels,groundKind} from './ground-data.js';
import {surfaceMaterial} from './materials.js';
// Sdílené textury vznikají při prvním použití druhu a kvality.
const cache=new Map();
export function groundMaterial(track,quality){
 const kind=groundKind(track),size=quality==='low'?256:512,key=kind+':'+size;
 let map=cache.get(key);
 if(!map){
  map=new THREE.DataTexture(groundPixels(size,kind),size,size,THREE.RGBAFormat);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=quality==='low'?1:4;
  map.needsUpdate=true;cache.set(key,map);
 }
 return surfaceMaterial('ground',quality,{vertexColors:true,map,relief:true});
}
