// Dortová pevnost. Obě pravidla sdílejí povrch, pevný krok i nárazy.
import { STEP } from '../core/loop.js';
import { angDiff, clamp, TAU } from '../core/util.js';

export const FORT={id:'dortova-pevnost',name:'Dortová pevnost',main:{closed:true,
  points:Array.from({length:16},(_,i)=>({p:[52*Math.sin(i*TAU/16),0,52*Math.cos(i*TAU/16)],w:18}))}};
export const PILLARS=[-1,1].flatMap(a=>[-1,1].map(b=>[a*10,b*10]));
export const LIMIT=60;
export function height(r){
  return 5*clamp((50-r)/13,0,1)+5*clamp((28-r)/12,0,1);
}
function surface(x,y,z,up,out){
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
  for(const [x,z] of PILLARS)push(x,z,2.2,false);
}
function settle(k){
  walls(k,{radius:1.16});
  surface(k.x,0,k.z,0,k);
}
export function enterArena(w,mode){
  const R=w.race;
  w.arena={mode,owner:-1,seconds:mode==='king'?90:120,lock:0};
  w.track.ground=surface;w.track.walls=walls;
  w.karts.forEach((k,i)=>{
    const a=TAU*i/w.karts.length+.17;
    Object.assign(k,{x:54*Math.sin(a),z:54*Math.cos(a),yaw:a+Math.PI,ground:true,
      lives:3,hits:0,heldTime:0,immune:0,recoil:0,reload:0,out:false,outTime:0});
    settle(k); k.px=k.x;k.py=k.y;k.pz=k.z;k.pyaw=k.yaw;
    R.info[i].pos=i+1;
  });
}
function bot(w,k,c){
  const A=w.arena, K=w.karts;
  let x=0,z=0;
  if(A.owner===k.id){
    const a=Math.atan2(k.x,k.z)+.68;
    const r=31+14*Math.sin(w.time*.85);
    x=r*Math.sin(a);z=r*Math.cos(a);
  }else if(A.mode!=='king'||A.owner>=0){
    let best=Infinity;
    for(const o of K){
      if(o===k||o.out||(A.mode==='king'&&o.id!==A.owner))continue;
      const d=Math.hypot(o.x-k.x,o.z-k.z)+(o.immune>0?16:0);
      if(d<best){best=d;x=o.x+o.vx*.21;z=o.z+o.vz*.21;}
    }
  }
  let dir=Math.atan2(x-k.x,z-k.z);
  for(const [px,pz] of PILLARS){
    const d=Math.hypot(px-k.x,pz-k.z),a=Math.atan2(px-k.x,pz-k.z);
    const diff=angDiff(a,dir);
    if(d<13 && Math.abs(diff)<Math.asin(Math.min(1,4.4/d)))dir=a+(diff<0?-1:1)*1.32;
  }
  const err=angDiff(k.yaw,dir);
  c.steer=clamp(-err*2,-1,1);
  c.gas=Math.abs(err)>1.1?.13:.65+.32*(w.opts.skill??.55);
  c.drift=Math.abs(err)>.58;
  c.item=Math.abs(err)<.23 && Math.hypot(x-k.x,z-k.z)<19;
}
function drive(w,k,c){
  if(w.auto[k.id])bot(w,k,c);
  k.px=k.x;k.py=k.y;k.pz=k.z;k.pyaw=k.yaw;k.hitV=0;
  for(const key of ['recoil','reload','immune','boostT','spinT'])k[key]=Math.max(0,k[key]-STEP);
  if(k.out)return;
  if(c.item&&!k.reload&&!k.spinT){k.boostT=.52;k.reload=3;}
  k.steer=c.steer;k.drift=c.drift?Math.sign(c.steer):0;
  k.yaw-=c.steer*STEP*(c.drift?3.75:2.48)*(k.spinT?.2:1);
  const gas=k.autoGas&&!c.brake?1:c.gas;
  const speed=k.recoil?-12:k.spinT?0:k.boostT?35:c.brake?-9:gas*(17+w.cls*2);
  const f=1-Math.exp(-STEP*(k.recoil?2:k.boostT?13:c.drift?3.6:6));
  k.vx+=(Math.sin(k.yaw)*speed-k.vx)*f;k.vz+=(Math.cos(k.yaw)*speed-k.vz)*f;
  k.vf=k.vx*Math.sin(k.yaw)+k.vz*Math.cos(k.yaw);
  k.x+=k.vx*STEP;k.z+=k.vz*STEP;
  settle(k);
}
function contact(w,a,b){
  const A=w.arena,dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
  if(d>=2.65||a.out||b.out)return;
  const nx=d?dx/d:1,nz=d?dz/d:0,p=(2.65-d)*.5;
  a.x-=nx*p;a.z-=nz*p;b.x+=nx*p;b.z+=nz*p;
  const va=nx*a.vx+nz*a.vz,vb=-nx*b.vx-nz*b.vz;
  const impulse=Math.max(0,va+vb)*.86;
  a.vx-=nx*impulse;a.vz-=nz*impulse;b.vx+=nx*impulse;b.vz+=nz*impulse;
  a.hitV=b.hitV=impulse;
  if(impulse>4){a.recoil=b.recoil=.62;a.vx-=nx*8;a.vz-=nz*8;b.vx+=nx*8;b.vz+=nz*8;}
  if(A.mode==='king'){
    if(A.lock<=0 && (A.owner===a.id||A.owner===b.id)){
      A.owner=A.owner===a.id?b.id:a.id;A.lock=1.65;
    }
  }else if(va+vb>5){
    const advantage=va-vb+((a.boostT>0)-(b.boostT>0))*24;
    const [attacker,victim]=advantage>=0?[a,b]:[b,a];
    if(victim.immune||attacker.spinT)return;
    victim.immune=2;victim.spinT=.38;attacker.hits++;
    if(!--victim.lives){victim.out=true;victim.outTime=w.race.t;victim.vx=victim.vz=victim.vf=0;}
  }
}
export function arenaStep(w){
  const R=w.race,A=w.arena,K=w.karts;
  if(R.phase==='done')return;
  w.tick++;R.t=w.time-3;
  if(R.t<=0){if(R.t===0)R.phase='race';return;}
  R.phase='race';A.lock-=STEP;
  for(const k of K)drive(w,k,w.ctl[k.id]);
  for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++)contact(w,K[i],K[j]);
  for(const k of K){
    settle(k);
    if(A.mode==='king'&&A.owner<0&&Math.hypot(k.x,k.z)<3){A.owner=k.id;A.lock=1.65;}
    if(A.owner===k.id)k.heldTime+=STEP;
  }
  R.order.sort((i,j)=>{
    const a=K[i],b=K[j];
    return A.mode==='king'?b.heldTime-a.heldTime:b.lives-a.lives||b.outTime-a.outTime||b.hits-a.hits;
  });
  const done=R.t>=A.seconds||K.filter(k=>!k.out).length<=1;
  R.order.forEach((i,j)=>{
    const r=R.info[i];r.pos=j+1;
    if(done)Object.assign(r,{place:r.pos,fin:true,time:R.t});
  });
  if(done){R.phase='done';R.finished=K.length;}
}
