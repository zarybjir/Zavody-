// node tests/terasy.js — celá nová trať a závod, bez WebGL.
import assert from 'node:assert/strict';
import def from '../tracks/karamelove-terasy.js';
import {World} from '../js/sim/world.js';
import {TUNE} from '../js/sim/tune.js';
import {autoDrive} from '../js/sim/ai.js';
import {STEP} from '../js/core/loop.js';
const w=new World(def,1,TUNE,0,{}),t=w.track;
assert.ok(t.len>1750&&t.len<1800);
assert.equal(t.branches.length,3);
for(const b of t.branches)assert.ok(b.ms1-b.ms0>b.len+5,b.name+' zisk');
for(const r of t.ribs)for(let i=0;i<r.n;i++){
 if(r.gap[i])continue;
 const Q={};t.ground(r.px[i],r.py[i]+.5,r.pz[i],.5,Q);
 assert.ok(Number.isFinite(Q.y)&&Q.rib>=0,r.kind+' sjízdný střed');
}
assert.equal(w.props.list.filter(p=>p.path).length,5);
assert.equal(w.orloj.zones.length,4);
let prev=0,rescues=0;
for(let i=0;i<220/STEP&&w.karts[0].dist<t.len*2;i++){
 autoDrive(w.karts[0],t,w.ctl[0],w.T,w.props);w.step();
 const r=w.karts[0].resT;if(r>prev+.1)rescues++;prev=r;
}
assert.ok(w.karts[0].dist>=t.len*2);assert.equal(rescues,0);
const race=new World(def,4,TUNE,1,{race:true,laps:2,ai:4,skill:.8,seed:42,items:2,fish:true,track:t});
const visited=new Set(),last=[0,0,0,0];rescues=0;
for(let i=0;i<220/STEP&&race.race.phase!=='done';i++){
 race.step();race.karts.forEach((k,j)=>{if(k.resT>last[j]+.1)rescues++;last[j]=k.resT;if(k.rib>0&&k.rib<4)visited.add(k.rib);});
}
assert.equal(race.race.phase,'done');assert.ok(race.karts.every(k=>k.dist>=2*t.len-.01));assert.equal(visited.size,3);assert.equal(rescues,0);
console.log('OK: Karamelové terasy, 2 kola automaticky, 4 AI, všechny zkratky');
