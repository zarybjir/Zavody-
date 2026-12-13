// node tests/landscape-themes.js
import assert from 'node:assert/strict';
import {STYLES,hillData,strataFactor} from '../js/render/landscape-data.js';
import {obstacleIndex} from '../js/render/lake-sites.js';
assert.equal(Object.keys(STYLES).length,10);
for(const [id,s] of Object.entries(STYLES)) for(const seg of [10,22])for(let v=0;v<2;v++){
 const h=hillData(s.type,seg,v),n=h.pos.length/3;
 assert.ok(h.pos.every(Number.isFinite),id);
 assert.ok(h.index.every(i=>Number.isInteger(i)&&i>=0&&i<n),id);
 assert.equal(h.index.length%3,0);assert.equal(h.bands.length,n);assert.equal(h.shades.length,n);
 assert.ok(h.bands.every(i=>i>=0&&i<s.colors.length));
 for(let i=0;i<n;i++){assert.ok(Math.hypot(h.pos[i*3],h.pos[i*3+2])<=1+1e-10);assert.ok(h.pos[i*3+1]>=0&&h.pos[i*3+1]<=1);}
}
assert.notDeepEqual(hillData('cliff').pos,hillData('meadow').pos);
assert.equal(strataFactor('cliff',3,.4,0),0);
assert.ok(strataFactor('cliff',3,.4,.9)>strataFactor('meadow',3,.4,.9));
const items=[{k:'cake',x:-15,z:12,r:7,s:10},{k:'cup',x:7,z:-3,r:2,s:2},{k:'lolly',x:15,z:15,r:.7,s:7}];
const blocked=obstacleIndex(items);
for(let x=-35;x<35;x+=.7)for(let z=-35;z<35;z+=.9)assert.equal(blocked(x,z),items.some(o=>Math.hypot(x-o.x,z-o.z)<Math.max(o.r,o.k==='cake'?o.s:0)+2.5));
console.log('OK: 9 tematických sad, geometrie a prostorový index břehů');
