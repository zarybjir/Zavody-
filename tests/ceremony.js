// node --loader ./tests/three-loader.js tests/ceremony.js
// Reálný průchod scénou na CPU, bez grafického kontextu.
import assert from 'node:assert/strict';
import { View } from '../js/render/view.js';
import { World } from '../js/sim/world.js';
import { splitRects } from '../js/render/layout.js';
import { introSpot } from '../js/render/intro.js';
import track from '../tracks/bonbonove-mesto.js';

const world=new World(track,4,undefined,1,{race:true,ai:0,laps:3,drivers:[0,1,2,3],cars:[9,10,2,3]});
world.charm=2;
const frames=[];
const renderer={
  compile(){},getPixelRatio:()=>1,
  shadowMap:{},info:{reset(){frames.length=0;}},
  setViewport(...args){this.viewport=args;},setScissorTest(){},setScissor(){},
  render(scene,camera){
    scene.updateMatrixWorld();
    assert.ok(camera.projectionMatrix.elements.every(Number.isFinite));
    frames.push(this.viewport);
  }
};
const view=new View(renderer,world,'medium',splitRects(4));
view.resize(1920,1200);
view.intro={time:1,spot:introSpot(world.track.main)};
view.frame(0,0,true);
assert.deepEqual(frames,[[0,0,1920,1200]]);
view.intro.time=3.2;
view.frame(0,0,true);
assert.equal(frames.length,4);
assert.ok(frames.every(r=>r[2]===960&&r[3]===600));
assert.equal(world.tick,0);
view.intro=null;
view.frame(0,1/60,true);
assert.equal(frames.length,4);
view.show={mode:'podium',list:world.karts.slice(0,3).map(k=>({look:k.look,car:k.car,charm:1})),free:{x:.5,y:0,w:.5,h:1}};
view.frame(0,1/60,true);
assert.equal(view.stage.karts.length,3);
assert.ok(view.stage.conf.instanceMatrix.array.every(Number.isFinite));
for(const {g} of view.stage.karts)g.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
console.log('OK: přelet, čtyři jezdci, obě nová auta, ozdoby a stupně vítězů');
