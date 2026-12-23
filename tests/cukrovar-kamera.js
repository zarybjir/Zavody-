// node tests/cukrovar-kamera.js – skutečný skok v simulaci bez WebGL
import assert from 'node:assert/strict';
import { register } from 'node:module';
import base from '../tracks/duhovy-cukrovar.js';
import { longCourse } from '../js/sim/long-course.js';
import { World } from '../js/sim/world.js';
import { TUNE } from '../js/sim/tune.js';
register('./three-loader.js', import.meta.url);
const { ChaseCam } = await import('../js/render/view.js');
const { Vector3 } = await import('three');

for (const def of [base, longCourse(base)]) for (const cls of [0,3]) {
  const w=new World(def,1,TUNE,cls,{}), k=w.karts[0], road=w.track.main;
  const s=road.gap0-60, a=road.at(s,0,{});
  Object.assign(k,{x:a.x,y:a.y,z:a.z,yaw:a.yaw,prog:s,safe:s,vx:30*Math.sin(a.yaw),vz:30*Math.cos(a.yaw)});
  const cameras=[16/9,8/9,32/9,16/9,16/9].map(aspect=>{
    const cc=new ChaseCam();
    cc.cam.aspect=aspect;
    return cc;
  });
  let flew=false, landed=false;
  for(let i=0;i<1200;i++){
    road.at(k.prog+12,0,a);
    const e=Math.atan2(a.x-k.x,a.z-k.z)-k.yaw;
    w.ctl[0].steer=k.glide?0:Math.max(-1,Math.min(1,-3*Math.atan2(Math.sin(e),Math.cos(e))));
    w.ctl[0].gas=1;
    w.step();
    cameras.forEach((cc,j)=>{
      const cam=cc.cam, prev=cam.fov;
      cc.update(k,k,k.yaw,w.track,0,1/120,j===3,j!==4);
      if(i>0) assert.ok(Math.abs(cam.fov-prev)<1.5,'skok zorného úhlu');
      if(j>=3) assert.equal(cc.panorama,0);
      if(j===1) assert.ok(cam.fov<=95);
      if(j===0 && k.glide && !flew) assert.ok(cam.fov>100);
      if(j<3 && k.glide){
        cam.updateMatrixWorld();
        const p=new Vector3(k.x,k.y+1,k.z).project(cam);
        assert.ok(Math.abs(p.x)<.9 && Math.abs(p.y)<.95 && Math.abs(p.z)<1,'auto mimo obraz');
      }
    });
    if(k.glide) flew=true;
    if(flew && k.ground){
      assert.ok(cameras[0].panorama<.01);
      landed=true;
      break;
    }
  }
  assert.ok(landed);
}
console.log('OK – výhled při skoku i doskoku, obě tratě, tři formáty, pohled vzad a pevná kamera');
