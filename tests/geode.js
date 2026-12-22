// node --no-warnings --loader ./tests/three-loader.js tests/geode.js
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from '../lib/GLTFLoader.js';
import {Assets} from '../js/render/assets.js';
import {buildTrack} from '../js/render/trackmesh.js';
import {disposeVisual} from '../js/render/dispose.js';
import {Track} from '../js/sim/track.js';
import base from '../tracks/pendrekova-jeskyne.js';

// V Node ověřujeme vložené JPEG a načtení sítě bez dekodéru prohlížeče.
globalThis.self=globalThis;
globalThis.createImageBitmap=async blob=>{
  const data=new Uint8Array(await blob.arrayBuffer());
  assert.equal(data[0],255);assert.equal(data[1],216);
  return {width:1,height:1};
};
for(const name of ['geoda','masiv','bridlice']){
  const bytes=await readFile(new URL('../assets/models/'+name+'.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
  Assets.models[name]=scene;
  const src=scene.getObjectByProperty('isMesh',true);
  assert.ok(src.geometry.index.count<=60000);
  for(const key of ['map','normalMap','roughnessMap'])assert.ok(src.material[key]?.isTexture);
}
for(const def of [base,base.extend()])for(const quality of ['low','medium','high']){
  const track=new Track(def),group=buildTrack(track,quality);
  for(const [name,label,spacing,radius] of [['geoda','Pendreková geoda',260,4.15],['masiv','Karamelový hřeben',555,4.81],['bridlice','Karamelová břidlice',125,3.1]]){
    const src=Assets.models[name].getObjectByProperty('isMesh',true);
    const formations=group.children.filter(o=>o.name===label);
    assert.ok(formations.length>=2 && formations.length<=Math.ceil(track.len/spacing));
    for(const m of formations){
      assert.equal(m.geometry,src.geometry);
      assert.equal(m.material,formations[0].material);
      assert.equal(!!m.material.normalMap,quality!=='low');
      for(const r of track.ribs)for(let k=0;k<r.n;k++)
        assert.ok(Math.hypot(m.position.x-r.px[k],m.position.z-r.pz[k])>r.hw[k]+radius);
    }
    console.log(name,quality,track.len|0,formations.length);
  }
  disposeVisual(group);
}
