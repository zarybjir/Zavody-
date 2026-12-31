import { test, ok, near } from './lib.js';
import { STEP } from '../js/core/loop.js';
import { angDiff } from '../js/core/util.js';
import { SCHEMA } from '../js/core/settings.js';
import { World } from '../js/sim/world.js';
import { raceTune } from '../js/sim/tune.js';
import { longCourse } from '../js/sim/long-course.js';
import { place } from '../js/sim/kart.js';
import { resetStars, stepStars, STAR_BOOST, STAR_RADIUS } from '../js/sim/stars.js';

test('hvězdy: pořadí, čas, zásah, záchrana a nezávislé průjezdy',()=>{
  const lines=[[{s:10,d:2},{s:50,d:-2},{s:90,d:1}]];
  function car(){
    const k={ground:true,rib:0,resT:0,spinT:0,vf:30,boostT:0};
    resetStars(k);
    return k;
  }
  function hit(k,i,d=lines[0][i].d){
    k.prog=lines[0][i].s+.1;
    k.d=d;
    stepStars(lines,k,k.prog-.2,d,STEP);
  }
  for(const change of [{resT:1},{spinT:.3},{ground:false},{rib:1},{vf:-12},{starTime:.001}]){
    const k=car(); hit(k,0); Object.assign(k,change); hit(k,1);
    ok(!k.starCount && !k.boostT,'přerušení série');
  }
  const a=car(), b=car();
  hit(a,0);hit(b,0);hit(a,1);hit(b,1,1);
  stepStars(lines,a,a.prog,a.d,STEP);
  ok(a.starCount===2 && !b.starCount,'spoj silnice a minutí druhé hvězdy');
  hit(a,2);hit(b,2);
  near(a.boostT,STAR_BOOST,'odměna');near(b.boostT,0,'vynechaná hvězda');
  a.boostT=2;hit(a,0);hit(a,1);hit(a,2);near(a.boostT,2,'dlouhé turbo zůstalo');
});

// Plyn a řízení podle bodu 0,37 s před autem. Zrychlení i tření počítá běžná simulace.
function drive(track,line,cls,aim){
  const w=new World(track.def,1,raceTune('sport'),cls,{track});
  const k=w.karts[0], c=w.ctl[0], s=line[0].s, spacing=line[1].s-s;
  const start=s-31, speed=w.T.vMax*k.spd;
  place(k,track,start,0); k.dist=0;
  k.vx=speed*Math.sin(k.yaw); k.vz=speed*Math.cos(k.yaw);
  let won=false;
  while(w.time<10 && k.dist<line[2].s+48-start){
    const at=k.prog+Math.hypot(k.vx,k.vz)*.37;
    const i=at<line[1].s?0:1, f=Math.max(0,Math.min(1,(at-line[i].s)/spacing));
    const offset=aim?line[i].d*(1-f)+line[i+1].d*f:0;
    const q=track.main.at(at,offset,{});
    c.gas=1; c.steer=-angDiff(k.yaw,Math.atan2(q.x-k.x,q.z-k.z))*4;
    w.step();
    if(k.starWin>0)won=true;
  }
  return {won,time:w.time};
}

test('hvězdy: každá trojice ve všech třídách, střední třída proti jízdě středem',async()=>{
  for(const id of SCHEMA.find(s=>s.key==='trat').opts){
    const base=(await import('../tracks/'+id+'.js')).default;
    for(const def of new Set([base,longCourse(base,'sport')])){
      const w=new World(def,1,raceTune('sport')), track=w.track;
      const old=new World(def,1,raceTune('classic'),1,{track});
      ok(w.stars.length && !old.stars.length && !old.forks.length,id);
      for(const line of w.stars){
        const tag=id+' '+line[0].s;
        for(const p of line){
          ok(Math.abs(p.d)+STAR_RADIUS<track.main.hw[track.main.index(p.s)],tag+' okraj');
          ok(!track.pads.some(b=>!b.rib && p.s>b.s0-3 && p.s<b.s1+3 && Math.abs(p.d-b.d)<b.hw+STAR_RADIUS),tag+' pás');
        }
        for(let cls=0;cls<4;cls++){
          const run=drive(track,line,cls,true);
          ok(run.won,tag+' třída '+cls);
          if(cls===1){
            const middle=drive(track,line,cls,false);
            ok(!middle.won && run.time<middle.time && middle.time<10,tag+' zisk za přesnost');
          }
        }
      }
    }
  }
});

test('hvězdy: včasná nápověda k odbočce a další hvězdě',async()=>{
  const {roadCue}=await import('../js/sim/stars.js');
  const w={T:raceTune('sport'),forks:[{s:100,side:-1}],stars:[[{s:95,d:2},{s:125,d:2},{s:160,d:-2}]]};
  const k={ground:true,rib:0,vf:32,prog:50,d:0};
  ok(!roadCue(w,k));
  k.prog=65;ok(roadCue(w,k)==='↖ Odbočka');
  k.prog=96;k.starCount=1;k.starLine=0;ok(roadCue(w,k)==='★☆☆ ↗');
  k.rib=1;ok(!roadCue(w,k));
  k.rib=0;w.T=raceTune('classic');ok(!roadCue(w,k));
});
