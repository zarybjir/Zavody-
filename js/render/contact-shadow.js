import * as THREE from 'three';
import { shadowPixels } from './kart-motion.js';

// Společná maska pro auta, překážky a kulisy. Měkký okraj i bez stínové mapy.
let mask;
export function contactShadow(opacity){
  if(!mask){
    mask=new THREE.DataTexture(shadowPixels(64),64,64);
    mask.magFilter=mask.minFilter=THREE.LinearFilter;
    mask.needsUpdate=true;
  }
  return new THREE.MeshBasicMaterial({map:mask,color:0x43241a,transparent:true,opacity,
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
}
