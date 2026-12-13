// node tests/lake.js
import assert from 'node:assert/strict';
import {terrainSample,wave,lakeColor,lakePixels,normalPixels} from '../js/render/lake-data.js';
const h=[0,2,4,10];
assert.equal(terrainSample(h,1,1,1),10);
assert.equal(terrainSample(h,1,.25,.25),1.5);
assert.equal(terrainSample(h,1,.75,.75),6.5);
assert.equal(terrainSample(h,1,-1,2),4);
assert.ok(Math.abs(wave(.123,.456)-wave(1.123,.456))<1e-12);
assert.ok(Math.abs(wave(.123,.456)-wave(.123,1.456))<1e-12);
const base=[107,63,34],near=lakeColor(base,false,0,0),far=lakeColor(base,false,20,0);
assert.ok(near.every((v,i)=>v>far[i]));
assert.ok(lakeColor(base,true,0,0)[0]>near[0]);
const px=lakePixels({h:[-10,-10,0,0],res:1,lakeY:0},0x6b3f22,false,16);
assert.equal(px.length,1024);
assert.ok(px.every((v,i)=>i%4!==3||v===255));
assert.ok(px[0]>px[px.length-64]); // po rotaci roviny je první řádek na +Z
const nm=normalPixels(32);
assert.equal(nm.length,4096);
assert.ok(nm.every((v,i)=>i%4!==3||v===255));
assert.ok(nm.every((v,i)=>i%4!==2||v>=128));
assert.ok(new Set(nm.filter((v,i)=>i%4===0)).size>8);
console.log('OK: interpolace, břeh, orientace UV, periodické vlny a normálová mapa');
