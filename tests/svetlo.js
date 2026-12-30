// node tests/svetlo.js
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./three-loader.js', import.meta.url);
const {softKartShadow} = await import('../js/render/kart-detail.js');
const {FIT} = await import('../js/render/kart-fit.js');
const {installLook} = await import('../js/render/look.js');
const {ShaderChunk} = await import('three');

for (const {wheels} of Object.values(FIT)) {
  const mesh = softKartShadow(wheels), map = mesh.material.map;
  assert.equal(softKartShadow([...wheels]).material.map, map);
  const {data, width} = map.image;
  const alpha = (x,z) => data[(Math.floor((.5-z/3)*width)*width+Math.floor((.5+x/3)*width))*4+3];
  assert.ok(alpha(0,0) > 180);
  for (const sign of [-1,1]) {
    assert.ok(alpha(sign*wheels[0],wheels[1]) > 245);
    assert.ok(alpha(sign*wheels[2],wheels[3]) > 245);
    assert.equal(alpha(sign*1.48,0),0);
  }
}
installLook(null,'high');
assert.match(ShaderChunk.lights_fragment_end,/candyReflection/);
assert.match(ShaderChunk.fog_fragment,/directionalLights\[ 0 \].direction/);
console.log('Kontaktní stíny všech podvozků a instalace světel OK');
