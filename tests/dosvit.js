import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./three-loader.js',import.meta.url);
const {finishFrame}=await import('../js/render/dosvit.js');
let width=960, calls=0, map, disposed=false;
const renderer={
  autoClear:true,
  getRenderTarget:()=>null,
  getDrawingBufferSize:v=>v.set(width,540),
  copyFramebufferToTexture(t){map=t;},
  render(scene){
    assert.equal(this.autoClear,false);
    assert.equal(scene.children[0].material.uniforms.frameMap.value,map);
    calls++;
  }
};
const finish=finishFrame();
finish(renderer);
assert.equal(renderer.autoClear,true);
const first=map;
first.addEventListener('dispose',()=>{disposed=true;});
finish(renderer);
assert.equal(first,map);
width=1024;
finish(renderer);
assert.equal(disposed,true);
assert.equal(map.image.width,1024);
width=8000;
finish(renderer);
width=960;
renderer.getRenderTarget=()=>({});
finish(renderer);
assert.equal(calls,3);
console.log('Dosvit, změna rozlišení a vynechání pomocných cílů OK');
