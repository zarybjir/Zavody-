// node tests/kart-visual.js
import assert from 'node:assert/strict';
import {poseTarget,shadowPixels} from '../js/render/kart-motion.js';
const k={vf:20,landV:0,hitV:0,ground:true,steer:.6,drift:1,glide:false};
for(const speed of [-40,0,20,60])for(const dt of [0,.016,.1])for(const landV of [0,20,200]){
 const p=poseTarget({...k,vf:speed,landV},20,dt,26,2);
 assert.ok(Object.values(p).every(Number.isFinite));
 assert.ok(Math.abs(p.roll)<=.48&&Math.abs(p.pitch)<=.115&&p.compression<=.19&&p.wheelTravel<=.10);
}
assert.equal(poseTarget({...k,vf:0,steer:0,drift:0},0,.016,26,0).roll,0);
assert.ok(poseTarget({...k,landV:20},20,.016,26,1).compression>0);
assert.equal(poseTarget({...k,steer:-.6,drift:-1},20,.016,26,1).roll,-poseTarget(k,20,.016,26,1).roll);
const p=shadowPixels(64);assert.equal(p.length,16384);assert.equal(p[3],0);assert.ok(p[(32*64+32)*4+3]>250);
console.log('OK: vizuální animace a kontaktní stín');
