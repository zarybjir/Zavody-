// node tests/velryba-pena.js
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { POSES, toWorld } from '../js/render/velryba/tvar.js';
import { waterline } from '../js/render/velryba/pena.js';
register('./three-loader.js', import.meta.url);
const T = await import('three');

for (const low of [false, true]) {
  const { texture, trace } = waterline(T, low);
  const { width, data } = texture.image;
  const panel = new T.PlaneGeometry(36, 90).translate(55, 0, 0);
  trace(panel.clone().translate(0, 100, 0));
  assert.ok(!data.some(Boolean), 'nad hladinou musí maska zůstat prázdná');
  trace(panel);
  const saved = data.slice();
  trace(panel);
  assert.deepEqual(data, saved, 'překrývající se plochy nesčítají pěnu');
  for (const [channel, pose] of POSES.entries()) {
    const [x, , z] = toWorld(pose, [55, -pose.y, 0]);
    const i = Math.floor((x + 130) * width / 640), j = Math.floor((z + 200) * width / 640);
    const pixel = (j * width + i) * 4;
    for (let k = 0; k < 3; k++) {
      if (k === channel) assert.ok(data[pixel + k] > 225);
      else assert.equal(data[pixel + k], 0);
    }
  }
}
console.log('Pěna ve všech polohách a obou kvalitách OK');
