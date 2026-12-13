// node tests/atmosphere.js
import assert from 'node:assert/strict';
import {ATM,atmosphereOf,skyWeights,terrainAO,shadowBudget} from '../js/render/atmosphere-data.js';
for(const id of Object.keys(ATM))for(const quality of ['low','medium','high']){
 const p=atmosphereOf(id,quality);
 assert.ok(p.near>0&&p.far>p.near&&p.sun>0&&p.hemi>0);
 for(const k of ['horizon','zenith','cloudTop','cloudBottom','glow','ground'])assert.ok(Number.isInteger(p[k])&&p[k]>=0&&p[k]<=0xffffff);
}
for(const y of [-1,-.05,0,.4,1])for(const dot of [-1,0,.5,1]){
 const p=skyWeights(y,dot);assert.ok(p.sky>=0&&p.sky<=1&&p.glow>=0&&p.glow<=.55);
}
assert.equal(terrainAO(0,[0,0,0,0],5),1);
assert.ok(terrainAO(0,[3,3,3,3],5)<1);
assert.equal(terrainAO(0,[300,300,300,300],5),.8);
assert.equal(terrainAO(3,[0,0,0,0],5),1);
assert.deepEqual([1,2,3,4].map(n=>shadowBudget(n).size),[2048,1536,1024,1024]);
console.log('OK: atmosféra, barevné přechody, okolní zastínění a rozpočet stínů');
