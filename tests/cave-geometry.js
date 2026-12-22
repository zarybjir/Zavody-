// node --loader ./tests/three-loader.js tests/cave-geometry.js
import assert from 'node:assert/strict';
import * as T from 'three';
import base from '../tracks/pendrekova-jeskyne.js';
import {Track} from '../js/sim/track.js';
import {longCourse} from '../js/sim/long-course.js';
import {buildTrack} from '../js/render/trackmesh.js';
import {introShot,introSpot} from '../js/render/intro.js';
import {disposeVisual} from '../js/render/dispose.js';

for(const def of [base,longCourse(base)])for(const quality of ['low','medium','high']){
  const t=new Track(def), group=buildTrack(t,quality), cam=new T.PerspectiveCamera(67,1.6,.3,900);
  const formations=group.children.filter(o=>o.isInstancedMesh);
  assert.equal(formations.length,8);
  for(let i=0;i<8;i+=2){
    const [near,far]=formations.slice(i,i+2);
    assert.ok(near.geometry.index.count>far.geometry.index.count);
    assert.equal(near.count,0);
    assert.equal(near.instanceMatrix.count,far.count);
  }
  const count=()=>formations.reduce((n,m)=>n+m.count,0), total=count();
  const spot=introSpot(t.main,t.id);
  for(const o of group.children){
    const attrs=o.geometry.attributes, m=o.material;
    for(const attr of Object.values(attrs))assert.ok(attr.array.every(Number.isFinite));
    assert.equal(attrs.uv.count,attrs.position.count,o.name);
    assert.ok(m.map?.isTexture,o.name);
    const pixels=m.map.image.data;
    assert.ok(pixels.some((x,i)=>i%4===0 && Math.abs(x-pixels[0])>12),o.name);
    if(m.isMeshPhongMaterial)assert.equal(!!m.normalMap,quality!=='low',o.name);
    if(o.isInstancedMesh){
      const idx=o.geometry.index;
      for(let j=0;j<idx.count;j+=3){
        const u=[0,1,2].map(k=>attrs.uv.getX(idx.getX(j+k)));
        assert.ok(Math.max(...u)-Math.min(...u)<.35,'šev pendreku');
      }
    }
  }
  for(let i=0;i<30;i++){
    const [x,y,z,tx,ty,tz]=introShot({spot,time:i/10});
    cam.position.set(x,y,z);cam.lookAt(tx,ty,tz);
    group.userData.cullCave(cam);
    for(let j=0;j<8;j+=2)assert.ok(formations[j].count+formations[j+1].count<=formations[j].instanceMatrix.count);
    assert.ok(count()>0 && count()<total);
    for(const m of formations)assert.ok(m.instanceMatrix.array.every(Number.isFinite));
  }
  // Úvodní kamera má záměrně volný výhled nad propastí.
  // Detail zblízka ověřit přímo před překážkou v jízdní stopě.
  const spike=base.spires[0];
  cam.position.set(spike.x,spike.y+3,spike.z+8);
  cam.lookAt(spike.x,spike.y+3,spike.z);
  group.userData.cullCave(cam);
  assert.ok(formations.some((o,j)=>j%2===0 && o.count>0));
  console.log(quality,Math.round(t.len),'m',count(),'/',total);
  disposeVisual(group);
}

// S načtenou horninou musí reliéf používat stejnou kresbu jako barva skály.
const cave=new T.Texture(), amethyst=new T.Texture(), licorice=new T.Texture();
for(const quality of ['low','medium','high']){
  const group=buildTrack(new Track(base),quality,{cave,amethyst,licorice});
  const bed=group.getObjectByName('Skalní podloží');
  const pos=bed.geometry.attributes.position;
  assert.equal(bed.material.map,cave);
  // Každý profil útesu musí pokračovat pod hladinu.
  for(let i=0;i<pos.count;i+=30){
    assert.ok(pos.getY(i+26)<base.terrain.lake);
    assert.ok(pos.getY(i+29)<base.terrain.lake);
  }
  const floor=group.getObjectByName('Ametystové dno jeskyně').material;
  assert.equal(floor.map,amethyst);
  const roadShader={...(quality==='low'?T.ShaderLib.lambert:T.ShaderLib.phong),uniforms:{}};
  floor.onBeforeCompile(roadShader);
  const pool=roadShader.uniforms.pool.value;
  assert.ok(pool.image.data.some(x=>x>0));
  assert.ok(floor.userData.ownedTextures.includes(pool));
  assert.match(roadShader.fragmentShader,/texture2D\(pool/);
  if(quality!=='low'){
    const shader=roadShader;
    assert.match(shader.fragmentShader,/#define SF_GROUND/);
    assert.match(shader.fragmentShader,/#include <map_fragment>/);
    assert.doesNotMatch(shader.fragmentShader,/#if 0\s*#include <map_fragment>/);
  }
  for(const o of group.children.filter(o=>o.isInstancedMesh||o.name==='Pendrekové oko'))
    assert.equal(o.material.map,licorice);
  const m=group.getObjectByName('Klenba a skály').material;
  assert.equal(m.map,cave);
  assert.equal(m.normalMap,null);
  assert.equal(m.bumpMap,quality==='low'?null:cave);
  const rings=group.getObjectByName('Lékořicové spirály');
  assert.equal(rings.material.map,licorice);
  const halos=group.getObjectByName('Záře krystalů');
  assert.equal(halos.material.depthWrite,false);
  assert.equal(halos.geometry.attributes.radius.count,halos.geometry.attributes.position.count);
  const spray=group.getObjectByName('Tyrkysové vodopády').material;
  assert.equal(spray.map.wrapT,T.RepeatWrapping);
  const shader={...T.ShaderLib.basic};
  spray.onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/vec3 stream=/);
  group.userData.flow(1);
  assert.ok(group.getObjectByName('Tyrkysové vodopády').material.map.offset.y>0);
  disposeVisual(group);
}
