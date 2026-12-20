// node tests/orloj.js — deterministický stav a účinek ve skutečné trati
import assert from 'node:assert/strict';
import def from '../tracks/karamelove-terasy.js';
import {Track} from '../js/sim/track.js';
import {compileOrloj,mechanismState,orlojEffect,orlojBranchAllowed,rotorAngle,orlojBlock,pressHeads} from '../js/sim/orloj.js';
import {TUNE} from '../js/sim/tune.js';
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
// spuštěná deska lisu je pevná: auto pod ní se vytlačí a náraz ho zastaví; zvednutá deska auto nechá projet
{
 const sh=pressHeads(press)[1],put=(d)=>{const a=press.ribbon.at(sh,d,{});return {...a,vx:a.tx*20,vz:a.tz*20,ground:true,rib:press.ribbon.id,resT:0,y:a.y};};
 let down=0;while(!(mechanismState(press,down).amount>=1&&mechanismState(press,down).side===-1))down+=.125;
 const k=put(-6),x=k.x,z=k.z;orlojBlock(m,t,k,down,TUNE);assert.ok(Math.hypot(k.x-x,k.z-z)>.5,'spuštěná deska má auto vytlačit');
 const a=press.ribbon.at(sh-4.2,-6,{}),f={...a,vx:a.tx*20,vz:a.tz*20,ground:true,rib:press.ribbon.id,resT:0};
 assert.ok(orlojBlock(m,t,f,down,TUNE)>10&&f.vx*a.tx+f.vz*a.tz<5,'čelní náraz do desky auto zastaví');
 const up=put(-6);assert.equal(orlojBlock(m,t,up,down+6,TUNE),0,'zvednutá deska auto nezastaví');
 const mid=put(0);assert.equal(orlojBlock(m,t,mid,down,TUNE),0,'střed vozovky zůstává volný');
}
console.log('OK: cyklus, stavidlo, pás, bezpečný střed lisů, pevné desky, AI');
