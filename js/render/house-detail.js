// Ozdoby na boky a zadní stěny původních GLB. Spojí se s původní sítí,
// takže nevznikají další draw calls pro jednotlivá okna či bonbony.
import * as THREE from 'three';
import { mergeParts } from './merge.js';

export function dressedHouse(parts, name) {
  const list = [...parts], soft = name.startsWith('mdum'), C = new THREE.Color();
  const cream = 0xfff0d7, cocoa = 0x874624, glass = 0x79c4d6, dark = 0x488ba6;
  const candy = [0xff739b, 0x8ddac9, 0xffce65, 0xb69ce8];
  function add(g, color, x,y,z, yaw = 0) {
    g.rotateY(yaw); g.translate(x,y,z);
    C.set(color);
    const rgb = new Float32Array(g.attributes.position.count * 3);
    for(let i=0;i<rgb.length;i+=3){rgb[i]=C.r;rgb[i+1]=C.g;rgb[i+2]=C.b;}
    g.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    list.push({geo:g,k:0});
  }
  // Lokální plocha: u podél stěny, v svisle, offset směrem ven.
  function wall(cx,cz,angle, width) {
    const ax=Math.cos(angle), az=-Math.sin(angle), nx=Math.sin(angle), nz=Math.cos(angle);
    const box=(u,v,w,h,d,o,color)=>add(new THREE.BoxGeometry(w,h,d),color,cx+ax*u+nx*o,v,cz+az*u+nz*o,angle);
    const gem=(u,v,r,color,o=.15)=>add(new THREE.SphereGeometry(r,8,6).scale(1,1,.65),color,cx+ax*u+nx*o,v,cz+az*u+nz*o,angle);
    box(0,.35,width,.26,.18,.06,soft?cream:cocoa);
    box(0,3.0,width,.13,.16,.07,cream);
    for(const u of [-width*.25,width*.25]){
      box(u,1.87,1.46,1.56,.16,.07,cream);
      box(u,1.87,1.14,1.23,.14,.19,dark);
      box(u,1.91,1.02,1.12,.10,.27,glass);
      box(u,1.91,.075,1.15,.09,.34,cream);
      box(u,1.91,1.08,.075,.09,.34,cream);
      box(u,1.14,1.6,.15,.31,.16,soft?0xffb5c5:0xb76e3f);
      box(u-.27,2.25,.23,.12,.07,.35,0xeafaff);
    }
    for(let j=0;j<Math.floor(width/.62);j++){
      const u=-width/2+.38+j*.62;
      gem(u,3.0,.13,candy[j%4]);
    }
    for(const u of [-width*.43,width*.43])for(let j=0;j<4;j++)gem(u,.8+j*.54,.12,cream);
  }
  wall(0,-5.84,Math.PI,6.6);
  wall(-3.85,-2.9,-Math.PI/2,4.9);
  wall(3.85,-2.9,Math.PI/2,4.9);
  const merged=mergeParts(list);
  for(const item of list.slice(parts.length))item.geo.dispose();
  return merged;
}
