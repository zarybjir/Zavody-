// node tests/orloj-jump.js – vynucená odbočka ve všech rychlostních třídách.
import assert from 'node:assert/strict';
import def from '../tracks/karamelove-terasy.js';
import {World} from '../js/sim/world.js';
import {Track} from '../js/sim/track.js';
import {TUNE} from '../js/sim/tune.js';
import {STEP} from '../js/core/loop.js';
const t=new Track(def),b=t.branches.find(r=>r.name==='sesup');
assert.ok(b.gap1-b.gap0>15&&b.gap1-b.gap0<18);
for(const cls of [0,1,2,3]){
 const w=new World(def,1,TUNE,cls,{race:true,laps:2,ai:1,skill:.9,seed:42,items:0,track:t});
 w.ai[0].only=['sesup'];let rt=0,rescues=0,flights=0,landings=0,prevGlide=false,wasAir=false;
 for(let i=0;i<240/STEP&&w.race.phase!=='done';i++){
  w.step();const k=w.karts[0];if(k.resT>rt+.1)rescues++;rt=k.resT;
  if(k.glide&&!prevGlide)flights++;
  if(k.ground&&wasAir&&k.rib===b.id)landings++;
  prevGlide=k.glide;wasAir=!k.ground;
 }
 assert.equal(w.race.phase,'done');assert.equal(rescues,0);assert.equal(flights,2);assert.ok(landings>=2);
}
console.log('OK: skutečný skok ve všech čtyřech třídách');
