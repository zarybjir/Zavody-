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
  assert.equal(track.branches.filter(r=>r.link).length,2);
  for(const r of track.branches.filter(r=>r.link)){
    assert.ok(r.ms0<r.ms1);
    // Měřit přímo na zdrojové galerii. ground může vrátit samotnou spojku.
    const start=track.nearestMain(r.px[0],r.py[0],r.pz[0],upper);
    assert.ok(Math.abs(r.py[0]-upper.at(start,0,{}).y)<.05,'schod na vjezdu '+r.name);
    for(let s=0;s<r.len;s+=1){
      const p=r.at(s,0,{}),q={};
      track.ground(p.x,p.y+.1,p.z,.5,q);
      assert.ok(Math.abs(q.y-p.y)<.8,'nespojitá spojka '+r.name+' '+s);
    }
  }
  assert.equal(def.spires.length,5);
  for(const o of def.spires){
    const kart={x:o.x+1,z:o.z,y:o.y,vx:-10,vz:0};
    assert.ok(track.bump(kart,world.T)>0);
    assert.ok(kart.x-o.x>=o.r);
  }
  let gallery=false, airborne=false;
  for(let i=0;i<200/STEP && world.race.phase!=='done';i++){
    world.step();
    for(const k of world.karts){
      assert.ok(k.resT<=0,'návrat na trať u '+k.prog);
      if(k.rib===1)gallery=true;
      if(!k.ground && k.prog>track.main.gap0 && k.prog<track.main.gap1)airborne=true;
    }
  }
  assert.ok(gallery && airborne);
  assert.equal(world.race.phase,'done');
  console.log(Math.round(track.len),'m, třída',cls,'– 8 jezdců v cíli');
}

// Vynucená horní cesta musí překonat mezeru i po úrovňovém křížení.
for(const cls of [0,3]){
  const w=new World(base,1,undefined,cls,{race:true,ai:1,laps:1});
  w.ai[0].only=['galerie'];
  let flight=0;
  const k=w.karts[0];
  for(let i=0;i<6000 && k.dist<450;i++){
    w.step();
    if(k.x>93 && k.x<155 && k.z>170 && !k.ground)flight++;
    assert.ok(k.resT<=0);
  }
  assert.ok(flight>12 && k.dist>=450);
}

// Sjezd do laguny musí být průjezdný bez skoku na obou délkách.
for(const def of [base,longCourse(base)])for(const cls of [0,3]){
  const w=new World(def,1,undefined,cls,{race:true,ai:1,laps:1});
  w.ai[0].only=['laguna'];
  const k=w.karts[0];
  let bottom=false;
  for(let i=0;i<200/STEP && w.race.phase!=='done';i++){
    w.step();
    if(k.rib===2 && k.y<9)bottom=true;
    assert.ok(k.resT<=0,'pád při cestě přes lagunu');
  }
  assert.ok(bottom && w.race.phase==='done');
}
