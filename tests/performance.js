// node tests/performance.js
import assert from 'node:assert/strict';
import {AdaptiveDetail,detailBudget,selectChanged,frameSummary} from '../js/render/performance-data.js';
const q=new AdaptiveDetail();
assert.equal(q.level,0);
for(let i=0;i<3;i++)q.update(40,.5);
assert.equal(q.level,1);
for(let i=0;i<3;i++)q.update(30,.5);
assert.equal(q.level,2);
for(let i=0;i<15;i++)q.update(60,.5);
assert.equal(q.level,2);
q.update(60,.5);assert.equal(q.level,1);
assert.equal(q.update(30,.5,false),0);
assert.equal(q.update(NaN,.5),0);
assert.equal(detailBudget(0).small,1);
assert.ok(detailBudget(2).small<detailBudget(1).small&&detailBudget(2).house>.5);
assert.ok(!selectChanged({count:2,ids:[1,3]},[1,3],2));
assert.ok(selectChanged({count:2,ids:[1,3]},[1,4],2));
assert.ok(selectChanged({count:2,ids:[1,3]},[1],1));
assert.equal(frameSummary([10,20,30,40]).fps,40);
assert.equal(frameSummary([10,20,30,40]).p95,40);
assert.equal(frameSummary([]).fps,0);
console.log('OK: adaptivní detail, výběr instancí a diagnostika');

const {gridScale}=await import('../js/render/performance-data.js');
assert.equal(gridScale(2,1920*1200),1);
assert.equal(gridScale(4,1280*800),1);
assert.ok(gridScale(4,1920*1200)<.85);
assert.equal(gridScale(3,3840*2160),.8);
