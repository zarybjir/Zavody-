// node --experimental-loader ./tests/three-loader.js tests/prop-textures.js
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { PropsView } from '../js/render/propsmesh.js';
import { PROP_IDS } from '../js/sim/props.js';

const list=PROP_IDS.map((_,kind)=>({id:kind,kind,nx:0,ny:1,nz:0,x:0,z:0,hs:NaN}));
const maps=new Set();
for(const quality of ['low','medium','high']){
  const view=new PropsView(new THREE.Scene(),{props:{list}},quality);
  for(const part of view.kinds){
    for(const mesh of [part.mesh,part.mesh2].filter(Boolean)){
      const {uv,position}=mesh.geometry.attributes;
      assert.equal(uv.count,position.count);
      assert.ok(uv.array.every(Number.isFinite));
      assert.ok(uv.array.some(x=>x>.1));
      const {map,normalMap}=mesh.material;
      assert.ok(map?.isDataTexture);
      assert.equal(map.wrapS,THREE.RepeatWrapping);
      assert.equal(!!normalMap,quality!=='low');
      maps.add(map);
    }
  }
  const {data,width}=view.shadow.material.map.image;
  assert.equal(data[3],0);
  assert.ok(data[4*((width/2)*width+width/2)+3]>240);
  view.dispose();
}
assert.equal(maps.size,4,'Vzory se mají sdílet napříč úrovněmi detailů.');
console.log('Textury všech překážek a měkký stín OK');

import { ItemsView, itemGeo } from '../js/render/itemsmesh.js';
import { Assets } from '../js/render/assets.js';
Assets.models={};
const scene=new THREE.Scene();
const boxes=Array.from({length:8},(_,i)=>({x:i*2,y:0,z:0,t:0}));
const items=new ItemsView(scene,{items:{boxes,fish:[],ents:[]},tick:0,karts:[{x:0,z:0}],humans:1});
boxes[2].t=1;
items.frame(.016);
assert.equal(items.boxInst.length,4);
assert.equal(items.boxInst.reduce((s,m)=>s+m.count,0),7);
for(const mesh of items.boxInst){
  assert.ok(mesh.material.map&&mesh.material.normalMap);
  const {uv,position}=mesh.geometry.attributes;
  assert.equal(uv.count,position.count);
  assert.ok(uv.array.every(Number.isFinite));
  assert.ok(position.count/3<3500);
}
assert.equal(itemGeo('p-krabice'),itemGeo('p-krabice'));
items.dispose();
assert.equal(scene.children.length,0);
console.log('Texturované dárky bez externích modelů OK');
