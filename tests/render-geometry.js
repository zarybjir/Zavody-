// node --experimental-loader ./tests/three-loader.js tests/render-geometry.js
// Reálné Three.js, CPU konstrukce scén s chybějícími modely. Není to WebGL test.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Track} from '../js/sim/track.js';
import {Assets,makeSky,setSkyPalette} from '../js/render/assets.js';
import {buildTrack} from '../js/render/trackmesh.js';
import {buildDecor} from '../js/render/decor.js';
import {atmosphereOf} from '../js/render/atmosphere-data.js';
import {disposeVisual} from '../js/render/dispose.js';
const ids=['zkusebni','piskotova-louka','cokoladovy-kanon','pernikove-mestecko','bonbonove-mesto','cukrova-vata','cokoladova-sopka','cukrova-hora','karamelove-terasy','malinovy-motyl','cokoladova-spirala'];
const requested=process.argv.slice(2);
Assets.models={};Assets.tex={};
const camera=new THREE.PerspectiveCamera(65,1.6,.3,900),scene=new THREE.Scene(),sky=makeSky(scene);
for(const id of ids.filter(id=>!requested.length||requested.includes(id))){
 const {default:def}=await import('../tracks/'+id+'.js'),t=new Track(def);
 for(const quality of ['low','medium','high']){
  const road=buildTrack(t,quality,{}),decor=buildDecor(t,quality);
  setSkyPalette(sky,atmosphereOf(id,quality));
  camera.position.set(t.main.px[0],t.main.py[0]+4,t.main.pz[0]-7);camera.lookAt(t.main.px[0],t.main.py[0],t.main.pz[0]);camera.updateMatrixWorld();
  road.userData.flow?.(1.7);decor.userData.animate({time:1.7,tick:204,humans:0,karts:[{ground:false}]},[],true);
  decor.userData.cull(camera,0);decor.userData.cull(camera,2);decor.userData.cull(camera,0);
  let meshes=0, lanes=0;
  for(const root of [road,decor,sky])root.traverse(n=>{
   if(!n.isMesh)return;meshes++;
   for(const a of Object.values(n.geometry.attributes))assert.ok(a.array.every(Number.isFinite),id+'/'+quality+' neplatný atribut');
   const {position,lane}=n.geometry.attributes;
   if(lane){
    lanes++;
    assert.equal(lane.count,position.count);
    assert.ok(lane.array.some((v,i)=>i%3===2 && v===1) || !t.main.surf.includes(0));
    if(id==='cokoladova-spirala')assert.ok(lane.array.some((v,i)=>i%3===2 && v===2));
   }
   if(n.geometry.index)assert.ok(n.geometry.index.array.every(i=>i>=0&&i<n.geometry.attributes.position.count),id+' index');
   if(n.isInstancedMesh){assert.ok(n.instanceMatrix.array.every(Number.isFinite),id+' instance');if(n.instanceColor)assert.ok(n.instanceColor.array.every(Number.isFinite),id+' barva instance');}
  });
  assert.equal(lanes,1);assert.ok(meshes>0);disposeVisual(road);disposeVisual(decor);
  console.log(id,quality,meshes+' sítí OK (bez GLB/WebGL)');
 }
}
disposeVisual(sky);
