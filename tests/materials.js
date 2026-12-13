// node tests/materials.js (bez prohlížeče, bez Three.js)
import assert from 'node:assert/strict';
import { PROFILES, SURFACE_PROFILE, DECOR_PROFILE, profileOf, decorProfile, materialOptions } from '../js/render/material-profiles.js';
import { SURF_IDS } from '../js/sim/tune.js';
assert.deepEqual(SURF_IDS.map((x,i)=>[x,SURFACE_PROFILE[i]]),[['cookie','cookie'],['ice','ice'],['crumbs','ground'],['caramel','caramel'],['cream','cream']]);
for(const name of [...SURFACE_PROFILE,...Object.values(DECOR_PROFILE)])assert.ok(PROFILES[name],name);
const map={};
for(const name of Object.keys(PROFILES)){
  assert.deepEqual(materialOptions(name,'low',map),{map});
  assert.equal(materialOptions(name,'medium',map).bumpMap,undefined);
  assert.equal(materialOptions(name,'high',null).bumpMap,undefined);
  assert.equal(materialOptions(name,'high',map,false).bumpMap,undefined);
  if(PROFILES[name].bump>0)assert.equal(materialOptions(name,'high',map).bumpMap,map);
  assert.ok(Number.isFinite(PROFILES[name].shininess));
}
assert.ok(profileOf('ice').shininess>profileOf('cookie').shininess);
assert.ok(profileOf('jelly').shininess>profileOf('cake').shininess);
assert.equal(decorProfile('missing'),'candy');
console.log('OK: materiálové profily, povrchy, fallbacky a režimy kvality');
