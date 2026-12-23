// node tests/cukrovar-svetlo.js
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {Track} from '../js/sim/track.js';
import base from '../tracks/duhovy-cukrovar.js';
import {disposeVisual} from '../js/render/dispose.js';
import {bakeHall} from '../js/render/cukrovar/irradiance.js';
import {DX,DZ} from '../js/render/cukrovar/daylight.js';
register('./three-loader.js',import.meta.url);
const T=await import('three');
const {buildSugarWorks}=await import('../js/render/cukrovar.js');

// Ostrůvek ve výšce 40 m musí zakrýt paprsek směrem dolů, nikoli prostor nad ním.
const deck=new T.Mesh(new T.BoxGeometry(28,1,28));
deck.position.y=40;
deck.castShadow=true;
const volume=bakeHall(deck,T);
const {width,height,data}=volume.image;
const at=(x,y,z)=>data[2*(Math.floor((x+217.5)/2.5)+width*(Math.floor((z+135)/2.5)+height*Math.floor((y+17.5)/2.5)))];
assert.ok(at(-30*DX,10,-30*DZ)<40);
assert.equal(at(0,55,0),255);
assert.equal(at(50,10,50),255);
volume.dispose();
disposeVisual(deck);

for(const q of ['low','medium','high']){
  const scene=buildSugarWorks(new Track(base),q,{});
  const owned=new Set();
  scene.traverse(m=>{
    for(const t of m.material?.userData.ownedTextures||[]) owned.add(t);
  });
  assert.equal(owned.size,q==='low'?0:2);
  let released=0;
  for(const t of owned)t.addEventListener('dispose',()=>released++);
  disposeVisual(scene);
  assert.equal(released,owned.size);
}
console.log('OK – průmět světla, sdílení a uvolnění textur ve třech kvalitách');
