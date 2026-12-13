// node tests/landscape.js
import assert from 'node:assert/strict';
import {groundHeight,groundPixels} from '../js/render/ground-data.js';
import {chooseLakeSites} from '../js/render/lake-sites.js';
import {terrainSample} from '../js/render/lake-data.js';
for(const k of ['crumb','cream','crystal']){
 assert.ok(Math.abs(groundHeight(.127,.345,k)-groundHeight(1.127,.345,k))<1e-10);
 assert.ok(Math.abs(groundHeight(.127,.345,k)-groundHeight(.127,1.345,k))<1e-10);
}
const p=groundPixels(64,'crumb');
assert.equal(p.length,16384);assert.ok(p.every((v,i)=>i%4!==3||v===255));
assert.ok(new Set(p.filter((v,i)=>i%4===0)).size>15);
const a=groundPixels(32,'cream'),b=groundPixels(32,'crystal');assert.ok(a.some((v,i)=>v!==b[i]));
const res=24,size=120,h=[];for(let j=0;j<=res;j++)for(let i=0;i<=res;i++)h.push((i-res/2)*.7);
const track={h,res,size,cell:5,lakeY:0,def:{},scenery:{dAt:()=>40,items:[]}};
const sites=chooseLakeSites(track,3);assert.ok(sites.length>0&&sites.length<=3);
assert.ok(sites.every(s=>terrainSample(h,res,(s.x+60)/120,(s.z+60)/120)<-.9));
assert.equal(chooseLakeSites({...track,scenery:{dAt:()=>3,items:[]}}).length,0);
assert.equal(chooseLakeSites({...track,lakeY:null}).length,0);
assert.ok(sites.every((s,i)=>sites.slice(0,i).every(p=>Math.hypot(p.x-s.x,p.z-s.z)>=55)));
console.log('OK: textury krajiny a výběr bezpečných břehů');
