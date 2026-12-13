// node tests/living.js
import assert from 'node:assert/strict';
import {SHOWS,chooseRides,chooseAir,airPose,fountainPose,flagOffset} from '../js/render/living-data.js';
assert.equal(Object.keys(SHOWS).length,10);
const cake=(x,z,s=10)=>({k:'cake',x,z,y:1,s,hh:6,r:s});
const anchors=[cake(0,0),cake(85,0),cake(5,5),cake(198,0),cake(-100,-100,4)];
const track={id:'zkusebni',size:400,lakeY:null,def:{},scenery:{items:anchors,dAt:()=>48}};
const rides=chooseRides(track,false);
assert.equal(rides.length,2);
assert.ok(Math.hypot(rides[0].x-rides[1].x,rides[0].z-rides[1].z)>=75);
assert.equal(chooseRides(track,true).length,1);
assert.equal(chooseRides({...track,scenery:{...track.scenery,dAt:()=>12}},false).length,0);
assert.equal(chooseRides({...track,def:{scenery:false}},false).length,0);
assert.equal(chooseRides({...track,id:'piskotova-louka',scenery:{...track.scenery,items:[cake(78,105)]}},false).length,0);
const flyers=Array.from({length:35},(_,i)=>({k:'cup',x:(i%7)*24-72,z:Math.floor(i/7)*24-48,y:2}));
assert.ok(chooseAir({...track,scenery:{items:flyers,dAt:()=>48}},true).length<=10);
assert.equal(chooseAir({...track,scenery:{items:flyers,dAt:()=>5}},false).length,0);
assert.equal(chooseAir({...track,lakeY:10,scenery:{items:flyers,dAt:()=>48}},false).length,0);
for(const type of ['butterfly','spark','fluff','ember'])for(let i=0;i<8;i++)for(const t of [0,.5,10000]){
 const p=airPose({x:4,y:2,z:5},i,t,type);
 assert.ok(Object.values(p).every(Number.isFinite)&&Math.hypot(p.x-4,p.z-5)<=2.86&&p.flap>=.3&&p.flap<=1);
}
for(let i=0;i<24;i++)for(const t of [0,1,50]){
 const p=fountainPose(i,24,t);
 assert.ok(Object.values(p).every(Number.isFinite)&&Math.hypot(p.x,p.z)<=1.14&&p.y>=.27&&p.scale>0);
}
assert.equal(flagOffset(0,.3,12,2),0);
console.log('OK: tematické atrakce, bezpečné kotvy a animace');
