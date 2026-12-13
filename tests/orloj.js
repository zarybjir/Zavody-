// node tests/orloj.js — deterministický stav a účinek ve skutečné trati
import assert from 'node:assert/strict';
import def from '../tracks/karamelove-terasy.js';
import {Track} from '../js/sim/track.js';
import {compileOrloj,mechanismState,orlojEffect,orlojBranchAllowed,rotorAngle} from '../js/sim/orloj.js';
const t=new Track(def),m=compileOrloj(t),[sluice,belt,press,rotor]=m.zones;
assert.equal(compileOrloj({def:{}}),null);
const kart=(z,d=0)=>({...z.ribbon.at((z.from+z.to)/2,d,{}),ground:true,rib:z.ribbon.id,resT:0});
assert.equal(orlojEffect(m,t,kart(sluice),0).speed,1);
assert.ok(orlojEffect(m,t,kart(sluice),19).speed<.3);
assert.equal(mechanismState(sluice,13).warning,true);
assert.equal(orlojEffect(m,t,kart(belt),0).force,7);
assert.equal(orlojEffect(m,t,kart(belt),12).force,-7);
assert.equal(orlojEffect(m,t,kart(press),5),null);
assert.ok(orlojEffect(m,t,kart(press,-5),5).speed<.4);
assert.ok(orlojEffect(m,t,kart(press,5),16).speed<.4);
assert.equal(orlojEffect(m,t,{...kart(sluice),ground:false},19),null);
for(const z of m.zones)for(let s=0;s<24;s+=.125){
 const a=mechanismState(z,s),b=mechanismState(z,s+24);assert.deepEqual(a,b);assert.ok(a.speed>=.26&&a.speed<=1.18);
}
const spinA=orlojEffect(m,t,kart(rotor,5),2),spinB=orlojEffect(m,t,kart(rotor,5),14);
assert.ok(spinA&&spinB&&spinA.ax*spinB.ax+spinA.az*spinB.az<0);
assert.ok(Math.abs(rotorAngle(rotor,0)-rotorAngle(rotor,24))<1e-8);
assert.ok([0,5,10,15,20].some(t0=>orlojBranchAllowed(m,sluice.ribbon,t0,25,40)));
assert.ok([0,5,10,15,20].some(t0=>!orlojBranchAllowed(m,sluice.ribbon,t0,25,40)));
console.log('OK: cyklus, stavidlo, pás, bezpečný střed lisů, AI');
