// node --experimental-loader ./tests/three-loader.js tests/orloj-architecture.js
// Reálné Three.js a skutečná trať, bez WebGL: UV, textury, pohyblivé díly a volný jízdní profil.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import def from '../tracks/karamelove-terasy.js';
import {Track} from '../js/sim/track.js';
import {buildOrlojArchitecture,SECTORS} from '../js/render/orloj-architecture.js';
import {buildOrloj} from '../js/render/orloj.js';
import {disposeVisual} from '../js/render/dispose.js';
const t=new Track(def),v=new THREE.Vector3();
assert.equal(SECTORS.length,5);
for(const q of ['low','medium','high']){
 const root=new THREE.Group(),update=buildOrloj(root,t,q),arch=new THREE.Group();root.add(arch);const animate=buildOrlojArchitecture(arch,t,q);
 const maps=new Set();let meshes=0,triangles=0,samples=0;
 for(const tm of [0,5,12,16,19,24]){
  update(tm);animate(tm);root.updateMatrixWorld(true);
  root.traverse(n=>{
   if(!n.isMesh)return;
   const a=n.geometry.attributes.position,uv=n.geometry.attributes.uv;
   assert.ok(a.array.every(Number.isFinite));
   if(n.material.map){assert.ok(uv&&uv.count===a.count&&uv.array.every(Number.isFinite));maps.add(n.material.map);}
   if(n.isInstancedMesh)assert.ok(n.instanceMatrix.array.every(Number.isFinite));
  });
 }
 root.traverse(n=>{if(n.isMesh){meshes++;triangles+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3*(n.isInstancedMesh?n.count:1);}});
 arch.traverse(n=>{
  if(!n.isMesh||n.name.includes('tread'))return;
  const a=n.geometry.attributes.position,idx=n.geometry.index;
  for(let i=0;i<(idx?.count??a.count);i+=3){
   const j=idx?idx.getX(i):i,k=idx?idx.getX(i+1):i+1,l=idx?idx.getX(i+2):i+2;
   v.set((a.getX(j)+a.getX(k)+a.getX(l))/3,(a.getY(j)+a.getY(k)+a.getY(l))/3,(a.getZ(j)+a.getZ(k)+a.getZ(l))/3).applyMatrix4(n.matrixWorld);
   const G={};t.ground(v.x,v.y,v.z,.05,G);samples++;
   assert.ok(!(G.rib>=0&&v.y-G.y>.15&&v.y-G.y<3.2&&Math.abs(G.d)<G.hw-.5),'Volný profil: '+n.name);
  }
 });
 assert.ok(maps.size>=10);assert.ok(meshes<320&&triangles<75000);
 console.log(q,meshes+' sítí',triangles+' trojúhelníků',samples+' vzorků volného profilu');
 disposeVisual(root);
}
