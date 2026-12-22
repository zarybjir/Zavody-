// node tests/cave.js
import assert from 'node:assert/strict';
import base from '../tracks/pendrekova-jeskyne.js';
import {World} from '../js/sim/world.js';
import {EDGE} from '../js/sim/track.js';
import {longCourse} from '../js/sim/long-course.js';
import {STEP} from '../js/core/loop.js';

for(const def of [base,longCourse(base)])for(const cls of [0,3]){
  const world=new World(def,8,undefined,cls,{race:true,ai:8,laps:1,seed:5});
  const track=world.track, upper=track.branches[0];
  assert.equal(track.onOtherRoad(0,22,160,0),upper);
  assert.ok(Math.max(...upper.py)-22>8 && upper.len>400);
  for(const r of track.ribs)assert.ok(!r.eL.includes(EDGE.curb)&&!r.eR.includes(EDGE.curb));
  for(const r of [track.main,upper]){
    assert.ok(r.gap1-r.gap0>7);
    const p=r.at((r.gap0+r.gap1)/2,0,{}),q={};
    track.ground(p.x,p.y,p.z,.1,q);
    assert.ok(q.y<track.lakeY);
  }
  let gallery=false, airborne=false;
  for(let i=0;i<200/STEP && world.race.phase!=='done';i++){
    world.step();
    for(const k of world.karts){
      if(k.rib===1)gallery=true;
      if(!k.ground && k.prog>track.main.gap0 && k.prog<track.main.gap1)airborne=true;
    }
  }
  assert.ok(gallery && airborne);
  assert.equal(world.race.phase,'done');
  assert.equal(world.karts.reduce((n,k)=>n+(k.rescues||0),0),0);
  console.log(Math.round(track.len),'m, třída',cls,'– 8 jezdců v cíli');
}
