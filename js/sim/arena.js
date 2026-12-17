import {factoryLayout,factoryFloor,factoryWalls,waypoint} from './factory.js';
// Čtyři režimy arén sdílejí pevný krok, ovládání a nárazy.
import { spring,bumper,advanceDevices,interact } from './playground.js';
import { STEP } from '../core/loop.js';
import { angDiff, clamp, TAU } from '../core/util.js';

export const FORT={id:'dortova-pevnost',name:'Dortová pevnost',main:{closed:true,
  points:Array.from({length:16},(_,i)=>({p:[52*Math.sin(i*TAU/16),0,52*Math.cos(i*TAU/16)],w:18}))}};
export const PILLARS=[-1,1].flatMap(a=>[-1,1].map(b=>[a*10,b*10]));
export const LIMIT=124;
export const HIT_V=12, IMMUNE=3.5;   // nejmenší rychlost sblížení pro zásah (m/s) a ochrana po zásahu (s)
export const PINBALL={...FORT,id:'zelatinovy-flipr',name:'Želatinový flipper',pinball:true};
export const FACTORY={...FORT,id:'cokoladovna',name:'Čokoládovna',factory:true};
export const ARENAS=[FACTORY,FORT,PINBALL];
export const MODES={blitz:'Balónková liga',king:'Král arény',gems:'Lov krystalů',balloons:'Na vyřazení'};
export function layout(pin){
  const devices=[],gems=[];
  const ring=(n,r,offset,fn)=>{
    for(let i=0;i<n;i++){
      const a=i*TAU/n+offset;
      fn(r*Math.sin(a),r*Math.cos(a),a,i);
    }
  };
  ring(pin?8:6,80,.22,(x,z)=>devices.push(spring(x,0,z,4.4)));
  ring(pin?4:6,32,0,(x,z)=>devices.push(spring(x,pin?0:5,z,3.2)));
  ring(pin?10:6,59,0,(x,z,a,i)=>devices.push(bumper(x,0,z,11*Math.cos(a),-11*Math.sin(a),1.25,i,3)));
  if(pin)ring(5,19,.4,(x,z,a,i)=>devices.push(bumper(x,0,z,7*Math.cos(a),-7*Math.sin(a),1.6,i,2.4)));
  for(const [n,r] of [[12,99],[10,70],[6,33],[1,0]])ring(n,r,.53,(x,z)=>gems.push({x,z,y:pin?0:height(r),value:r?1:3,wait:0}));
  return {devices,gems};
}
export function height(r){
  return 5*clamp((50-r)/13,0,1)+5*clamp((28-r)/12,0,1);
}
function surface(x,y,z,up,out){
  if(this.pinball)return Object.assign(out,{y:0,nx:0,ny:1,nz:0,surf:0});
  const r=Math.hypot(x,z), slope=(height(r-.1)-height(r+.1))*5;
  const ny=1/Math.hypot(1,slope), scale=slope*ny/(r||1);
  Object.assign(out,{y:height(r),nx:x*scale,ny,nz:z*scale,surf:0});
  return out;
}
function walls(k,T){
  function push(x,z,r,inside){
    const dx=k.x-x,dz=k.z-z,d=Math.hypot(dx,dz),sign=inside?-1:1;
    const pen=(r-d)*sign+T.radius;
    if(pen<=0)return;
    const nx=d?sign*dx/d:1,nz=d?sign*dz/d:0;
    k.x+=nx*pen;k.z+=nz*pen;
    const v=Math.min(0,k.vx*nx+k.vz*nz);
    k.vx-=1.4*v*nx;k.vz-=1.4*v*nz;
  }
  push(0,0,LIMIT,true);
  if(this.def.factory)factoryWalls(k,T.radius);
  else if(!this.pinball)for(const [x,z] of PILLARS)push(x,z,2.2,false);
}
function settle(w,k){
  w.track.walls(k,{radius:1.16});
  const y=k.y;
  if(w.arena.factory){
    w.track.ground(k.x,k.ground?y:Math.max(k.py,y),k.z,k.ground?.6:0,k);
    if(k.ground&&y-k.y>.65){k.ground=false;k.vy=0;}
  }else w.track.ground(k.x,0,k.z,0,k);
  if(!k.ground && (y>k.y || k.vy>0)){k.y=y;return;}
  if(!k.ground)k.landV=Math.max(0,-k.vy);
  k.ground=true;k.vy=0;
}
const FACTORY_SPAWN=[[48,105],[-102,30],[-48,-105],[102,-30],[-48,105],[102,30],[48,-105],[-102,-30]];
function spawn(w,k,a){
  const r=w.arena.factory?109:w.arena.pin?105:94;
  Object.assign(k,{y:0,way:null,blocked:0,backoff:0,x:r*Math.sin(a),z:r*Math.cos(a),yaw:a+Math.PI,ground:true,
    lives:3,vx:0,vz:0,vy:0,vf:0,recoil:0,boostT:0,spinT:0,out:false,reload:0,flash:0,retreatT:0,aimT:0});
  if(w.arena.factory){
    // Všichni startují v přízemí: čtyři rohy u stěn a čtyři boční výklenky. Místo se střídá podle semínka.
    const slot=FACTORY_SPAWN[(k.id+w.arena.shift)%FACTORY_SPAWN.length];
    Object.assign(k,{x:slot[0],z:slot[1],y:0,yaw:Math.atan2(-slot[0],-slot[1])});
  }
  settle(w,k);k.px=k.x;k.py=k.y;k.pz=k.z;k.pyaw=k.yaw;
}
export function enterArena(w,mode){
  const R=w.race;
  const pin=!!w.track.def.pinball,factory=!!w.track.def.factory;
  const seed=w.opts.seed||1;
  w.arena={mode,pin,factory,owner:-1,shift:seed%8,turn:(seed*.618034%1)*TAU,seconds:mode==='balloons'?120:90,lock:0,...(factory?factoryLayout():layout(pin))};
  w.devices=w.arena.devices;
  w.track.pinball=pin;w.track.isArena=true;
  w.track.ground=factory?factoryFloor:surface;w.track.walls=walls;
  advanceDevices(w.devices,0,0);
  w.karts.forEach((k,i)=>{
    Object.assign(k,{hits:0,heldTime:0,immune:0,reload:0,outTime:0,score:0,respawn:0,flash:0});
    spawn(w,k,TAU*i/w.karts.length+.17+w.arena.turn);
    R.info[i].pos=i+1;
  });
}
export function target(w,k,skip=-1){
  const A=w.arena;
  if(A.mode==='king')return A.owner===k.id?null:A.owner<0?{x:0,y:A.factory?10:0,z:0}:w.karts[A.owner];
  let best=Infinity,chosen=null;
  for(const o of A.mode==='gems'?A.gems:w.karts){
    if(o===k||o.out||o.wait>0||(o.id===skip&&o.id!==undefined))continue;
    const d=Math.hypot(o.x-k.x,o.z-k.z,A.factory?1.6*(o.y-k.y):0)/(o.value||1)+(o.immune>0?24:0);
    if(d<best){best=d;chosen=o;}
  }
  return chosen;
}
// Počítačový soupeř: míří na cíl s předstihem; zblízka nekrouží, ale odjede si do odstupu a najede rovně
// s výpadem. Když dlouho nikoho netrefí, zkusí jiného soupeře. Povaha jezdce (w.ai) mění rychlost a předstih.
function bot(w,k,c){
  const A=w.arena,D=w.ai[k.id]||{skill:w.opts.skill??.55,rnd:()=>.5};
  const skill=D.skill??.55;
  k.ignoreT=Math.max(0,(k.ignoreT||0)-STEP);k.retreatT=Math.max(0,(k.retreatT||0)-STEP);
  let x=0,z=0,y=0,o=null;
  if(A.owner===k.id){
    const a=Math.atan2(k.x,k.z)+.68;
    const r=68+28*Math.sin(w.time*.55+k.id);
    x=r*Math.sin(a);z=r*Math.cos(a);
  }else{
    o=target(w,k,k.ignoreT>0?k.ignore:-1);
    if(o){
      const lead=.16+.16*skill;
      y=o.y;x=o.x+(o.vx||0)*lead;z=o.z+(o.vz||0)*lead;
    }
  }
  const duel=o&&o.lives!==undefined&&A.mode!=='gems';
  // pronásledování bez úspěchu: po 7 s (u slabších dřív) cíl na chvíli vynechá
  if(duel){
    if(k.aim!==o.id){k.aim=o.id;k.aimT=0;k.aimHits=k.hits;}
    k.aimT+=STEP;
    if(k.hits!==k.aimHits){k.aimT=0;k.aimHits=k.hits;k.retreatT=Math.max(k.retreatT,1.8+1.4*(1-skill));}   // po zásahu oddech (zápas nemá skončit za pár sekund)
    if(k.aimT>5+3*skill){k.ignore=o.id;k.ignoreT=6;k.aimT=0;}
  }else k.aim=-1;
  const dist=o?Math.hypot(x-k.x,z-k.z):99;
  // zblízka a do strany: odjet do odstupu (cíl je uvnitř zatáčecího kruhu, kroužením se netrefí)
  if(duel&&!k.retreatT&&dist<9&&Math.abs(angDiff(k.yaw,Math.atan2(x-k.x,z-k.z)))>.75)k.retreatT=.8+.4*D.rnd();
  if(k.retreatT>0&&o){
    const a=Math.atan2(k.x-o.x,k.z-o.z)+(k.id%2?.5:-.5);
    x=o.x+26*Math.sin(a);z=o.z+26*Math.cos(a);y=k.y;
    if(Math.hypot(x,z)>LIMIT-14){x*=.6;z*=.6;}
  }
  if(A.factory){
    c.brake=0;
    // Když se dvojice točí na místě nebo jezdec tlačí do zdi, získá
    // couvnutím prostor pro nový rozjezd. Různé intervaly rozbijí symetrii.
    k.blocked=Math.hypot(k.vx,k.vz)<2&&!k.spinT?k.blocked+STEP:0;
    if(k.blocked>.65+.07*k.id){k.backoff=.53+.03*k.id;k.blocked=0;}
    if(k.backoff>0){
      k.backoff-=STEP;k.way=null;c.gas=0;c.brake=1;c.item=c.drift=false;
      c.steer=k.id%2?.62:-.62;return;
    }
    if(!k.way||(w.tick+k.id*3)%18===0)k.way=waypoint(k,{x,y,z});
    x=k.way.x;z=k.way.z;
  }
  let dir=Math.atan2(x-k.x,z-k.z);
  if(!A.pin&&!A.factory)for(const [px,pz] of PILLARS){
    const d=Math.hypot(px-k.x,pz-k.z),a=Math.atan2(px-k.x,pz-k.z);
    const diff=angDiff(a,dir);
    if(d<13 && Math.abs(diff)<Math.asin(Math.min(1,4.4/d)))dir=a+(diff<0?-1:1)*1.32;
  }
  const err=angDiff(k.yaw,dir);
  c.steer=clamp(-err*2,-1,1);
  c.gas=Math.abs(err)>1.1?.13:.62+.34*skill;
  c.drift=Math.abs(err)>.58;
  if(A.factory&&Math.abs(err)>.58)c.gas=Math.abs(err)>1.2?0:.46;
  const direct=!A.factory||k.way.i===undefined;   // v Čokoládovně jen na přímé cestě (ne k rampě)
  c.item=!k.retreatT&&direct&&Math.abs(err)<.3&&dist<26&&(duel?dist>5:true);
}
function drive(w,k,c){
  if(k.out){
    if(w.arena.mode==='blitz' && (k.respawn-=STEP)<=0){
      spawn(w,k,k.id*2.39+k.outTime);k.immune=2;
    }
    return;
  }
  if(w.auto[k.id])bot(w,k,c);
  k.px=k.x;k.py=k.y;k.pz=k.z;k.pyaw=k.yaw;k.hitV=0;
  for(const key of ['recoil','reload','immune','flash','boostT','spinT'])k[key]=Math.max(0,k[key]-STEP);
  k.landV*=.95;
  if(c.item&&!k.reload&&!k.spinT){k.boostT=.52;k.reload=2.4;
    const o=target(w,k);
    if(o && Math.hypot(o.x-k.x,o.z-k.z)<30){
      const diff=angDiff(k.yaw,Math.atan2(o.x-k.x,o.z-k.z));
      if(Math.abs(diff)<.4)k.yaw+=diff*.8;
    }}
  k.steer=c.steer;k.drift=c.drift?Math.sign(c.steer):0;
  k.yaw-=c.steer*STEP*(c.drift?3.75:2.48)*(k.spinT?.2:1);
  const gas=k.autoGas&&!c.brake?1:c.gas;
  const speed=k.spinT?0:k.boostT?48:c.brake>.1?-14*c.brake:gas*(26+w.cls*2)*(w.arena.owner===k.id?.85:1);
  const f=1-Math.exp(-STEP*(k.bumpT?1.7:k.recoil?2:k.boostT?13:c.drift?4.6:7));
  k.vx+=(Math.sin(k.yaw)*speed-k.vx)*f;k.vz+=(Math.cos(k.yaw)*speed-k.vz)*f;
  k.vf=k.vx*Math.sin(k.yaw)+k.vz*Math.cos(k.yaw);
  k.x+=k.vx*STEP;k.z+=k.vz*STEP;
  if(!k.ground){k.vy-=32*STEP;k.y+=k.vy*STEP;}
  settle(w,k);
  interact(w.devices,k,STEP,true);
}
function contact(w,a,b){
  const A=w.arena,dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
  if(d>=2.65||a.out||b.out||Math.abs(a.y-b.y)>2.25)return;
  const nx=d?dx/d:1,nz=d?dz/d:0,p=(2.65-d)*.5;
  a.x-=nx*p;a.z-=nz*p;b.x+=nx*p;b.z+=nz*p;
  const va=nx*a.vx+nz*a.vz,vb=-nx*b.vx-nz*b.vz;
  const impulse=Math.max(0,va+vb)*.86;
  a.vx-=nx*impulse;a.vz-=nz*impulse;b.vx+=nx*impulse;b.vz+=nz*impulse;
  a.hitV=b.hitV=impulse;
  if(impulse>4){a.recoil=b.recoil=.27;a.vx-=nx*8;a.vz-=nz*8;b.vx+=nx*8;b.vz+=nz*8;}
  if(A.mode==='king'){
    if(A.lock<=0 && (A.owner===a.id||A.owner===b.id)){
      A.owner=A.owner===a.id?b.id:a.id;A.lock=1.65;
    }
  }else if(A.mode!=='gems' && va+vb>HIT_V){
    const advantage=va-vb+((a.boostT>0)-(b.boostT>0))*24;
    const [attacker,victim]=advantage>=0?[a,b]:[b,a];
    if(victim.immune||attacker.spinT)return;
    victim.immune=IMMUNE;victim.spinT=.32;attacker.hits++;attacker.flash=.65;
    if(!--victim.lives){victim.out=true;victim.respawn=2;victim.outTime=w.race.t;victim.vx=victim.vz=victim.vf=0;}
  }
}
export function arenaStep(w){
  const R=w.race,A=w.arena,K=w.karts;
  if(R.phase==='done')return;
  w.tick++;R.t=w.time-3;
  if(R.t<=0){if(R.t===0)R.phase='race';return;}
  R.phase='race';A.lock-=STEP;
  advanceDevices(w.devices,R.t,STEP);
  if(A.mode==='gems')for(const o of A.gems)o.wait=Math.max(0,o.wait-STEP);
  for(const k of K)drive(w,k,w.ctl[k.id]);
  for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++)contact(w,K[i],K[j]);
  for(const k of K){
    if(k.out)continue;
    settle(w,k);
    if(A.mode==='gems')for(const o of A.gems){
      if(!o.wait && Math.abs(k.y-o.y)<3 && Math.hypot(k.x-o.x,k.z-o.z)<3.3){
        k.score+=o.value;o.wait=o.value===3?12:6;k.flash=.55;
      }
    }
    if(A.mode==='king'&&A.owner<0&&k.ground&&(!A.factory||Math.abs(k.y-10)<1)&&Math.hypot(k.x,k.z)<4){A.owner=k.id;A.lock=1.65;}
    if(A.owner===k.id)k.heldTime+=STEP;
  }
  R.order.sort((i,j)=>{
    const a=K[i],b=K[j];
    if(A.mode==='gems')return b.score-a.score;
    if(A.mode==='blitz')return b.hits-a.hits||b.lives-a.lives;
    return A.mode==='king'?b.heldTime-a.heldTime:b.lives-a.lives||b.outTime-a.outTime||b.hits-a.hits;
  });
  // Na vyřazení končí posledním autem, nebo když vypadnou všichni hráči (nemusí pak dlouho jen přihlížet).
  const humansOut=w.humans>0&&w.humans<K.length&&K.slice(0,w.humans).every(k=>k.out);
  const done=R.t>=A.seconds||(A.mode==='balloons' && (K.filter(k=>!k.out).length<=1||humansOut));
  R.order.forEach((i,j)=>{
    const r=R.info[i];r.pos=j+1;
    if(done)Object.assign(r,{place:r.pos,fin:true,time:R.t});
  });
  if(done){R.phase='done';R.finished=K.length;}
}
