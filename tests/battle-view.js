// node --experimental-loader ./tests/three-loader.js tests/battle-view.js
// Čtyři výřezy, všechny mapy a režimy. DOM a kreslení minimapy zastupují jednoduché objekty.
import {Hud} from '../js/ui/hud.js';
import {MODES,ARENAS} from '../js/sim/arena.js';
import {World} from '../js/sim/world.js';
import {battleView} from '../js/render/battle.js';
import {disposeVisual} from '../js/render/dispose.js';
import {TUNE} from '../js/sim/tune.js';
import assert from 'node:assert/strict';
for(const arena of Object.keys(MODES))for(const d of ARENAS){
const hud=Object.create(Hud.prototype);
const panels=Array.from({length:4},()=>({line:{},big:{classList:{add(){},remove(){}}},race:{children:Array.from({length:5},()=>({}))},item:{children:[{style:{}},{},{}]},it:-2}));
const world=new World(d,8,TUNE,1,{race:true,arena,ai:4});
Object.assign(hud,{world,panels,devs:['kb','pad:0','kb','pad:1'],txt:new Map(),resize(){},map:{getContext(){return {drawImage(){},clearRect(){},beginPath(){},arc(){},ellipse(){},fill(){},stroke(){}}}}});
const v=battleView(world,'low');
for(let t=0;t<420;t++){
 world.step();
 if(t%60===0){
   if(arena==='blitz')for(const [i,k] of world.karts.entries())k.item=5+(t/60+i)%6;
   hud.frame(false);v.userData.update();
 }
}
for(const p of panels)assert.ok(p.line.textContent);
v.updateMatrixWorld(true);v.traverse(n=>assert.ok(n.matrixWorld.elements.every(Number.isFinite)));
disposeVisual(v);
console.log(arena,d.id,'OK');
}
