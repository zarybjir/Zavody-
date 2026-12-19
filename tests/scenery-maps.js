// node --experimental-loader ./tests/three-loader.js tests/scenery-maps.js
import assert from 'node:assert/strict';
import { landscapeModels } from '../js/render/landscape.js';
import { meadowModels } from '../js/render/meadow.js';
import { patisserie } from '../js/render/patisserie.js';
import { sceneryMap } from '../js/render/scenery-maps.js';

function checkUV(geo){
  const {uv,position}=geo.attributes;
  assert.equal(uv.count,position.count);
  assert.ok(uv.array.every(Number.isFinite));
  assert.ok(uv.array.some(n=>n>.2));
}
for(const quality of ['low','medium','high']){
  const low=quality==='low';
  for(const id of ['bonbonove-mesto','piskotova-louka','pernikove-mestecko','cukrova-vata']){
    const G={},M={};
    landscapeModels(G,M,{id},quality);
    for(const key of Object.keys(G)){
      checkUV(G[key]);
      assert.ok(M[key].map?.isDataTexture);
      const p=G[key].attributes.position;
      const segments=G[key].index.array[2]-1;
      for(let i=segments;i<p.count-1;i++){
        assert.ok(p.getY(i)>p.getY(i-segments),id+' protnutí vrstev polevy');
        assert.ok(Math.hypot(p.getX(i),p.getZ(i))<=1.00001);
      }
    }
  }
  for(const kind of ['fruit','bloom','fir']){
    const G={},M={};
    meadowModels(G,M,low,kind);
    if(kind==='fir')assert.equal(M.orchard.map,null);
    else{
      checkUV(G.orchard);
      assert.equal(M.orchard.map,sceneryMap('leaves'));
    }
  }
  for(const city of [true,false])for(const v of [0,1]){
    const g=patisserie(v,city,low);
    checkUV(g);
    assert.ok(g.boundingBox.max.z<=0&&g.boundingBox.min.z>=-6.01);
  }
}
console.log('Textury korun a cukráren, průběh vrstev kopců OK');

// Blízká a vzdálená cukrárna musí přepnout společně s obrysem a zachovat UV.
import * as THREE from 'three';
import { buildTrack } from '../js/render/trackmesh.js';
import { Track } from '../js/sim/track.js';
import { Assets } from '../js/render/assets.js';
import def from '../tracks/bonbonove-mesto.js';
Assets.models={};Assets.tex={};
const root=buildTrack(new Track(def),'high');
const batch=root.children.filter(m=>m.isInstancedMesh&&m.material.map===sceneryMap('wall'));
assert.ok(batch.length>=2);
const [near,far]=batch.filter(m=>m.instanceMatrix===batch[0].instanceMatrix);
assert.equal(near.geometry.attributes.uv,far.geometry.attributes.uv);
const camera=new THREE.PerspectiveCamera();
camera.position.copy(near.boundingSphere.center);
root.userData.houseLOD(camera);
assert.ok(near.visible&&!far.visible);
camera.position.x+=1000;
root.userData.houseLOD(camera);
assert.ok(!near.visible&&far.visible);
console.log('Přepínání detailu cukráren OK');
