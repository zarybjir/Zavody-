import assert from 'node:assert/strict';
import {register} from 'node:module';
import {finishToy} from '../js/render/povrch-aut.js';
register('./three-loader.js',import.meta.url);
const T=await import('three');

function compile(name){
  const m=new T.MeshPhongMaterial();
  m.onBeforeCompile=s=>{s.uniforms.tint={value:true};};
  const shader={...T.ShaderLib.phong,uniforms:{}};
  finishToy(m,name,.13).onBeforeCompile(shader);
  assert.ok(shader.uniforms.tint.value);
  assert.ok(shader.fragmentShader.includes('#include <opaque_fragment>'));
  assert.ok(shader.vertexShader.includes('vModelPoint=position'));
  return shader;
}
const fur=compile('jezdec-0');
assert.ok(fur.fragmentShader.includes('strand'));
assert.ok(!fur.uniforms.uPolish);
const cherry=compile('vuz-visne');
assert.equal(cherry.uniforms.uSeat.value,.13);
assert.ok(cherry.uniforms.uPolish.value>compile('vuz-rolada').uniforms.uPolish.value);
const low=new T.MeshLambertMaterial(),old=low.onBeforeCompile;
assert.equal(finishToy(low,'jezdec-0').onBeforeCompile,old);
console.log('Srst, glazura, zachování barvení a levný materiál OK');
