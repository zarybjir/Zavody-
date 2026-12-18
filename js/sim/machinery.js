import { STEP } from '../core/loop.js';
import { clamp } from '../core/util.js';
import { burst,notice } from './battle.js';
export function machinesFor(w){
  const A=w.arena,P=A.plan;
  A.moving=[];
  function add(kind,x,z,width,depth,phase=0){
    const y=P.base?.(x,z)||0;
    A.moving.push({kind,x,y,z,width,depth,phase,y0:y,x0:x,z0:z,cool:0,angle:0});
  }
  for(const s of [-1,1]){
    switch(w.track.def.id){
      case 'cokoladovna':
        add('lift',0,s*55,12,12,s+1);
        add('door',0,s*69,10,3,s+1);
        add('press',s*48,0,14,10,s+1);
        add('lava',s*76,0,22,10,s+1);
        break;
      case 'dortova-pevnost':
        add('wafer',0,s*60,18,3);
        add('bridge',s*64,19,22,10,s+1);
        add('cannon',0,s*94,9,9);
        break;
      case 'zelatinovy-flipr':
        add('ball',0,s*28,9,9,s+1);
        add('gate',s*24,94,19,3);
        break;
      case 'pernikova-vesnicka':
        add('roof',s===1?0:-95,s===1?-95:0,s===1?10:14,s===1?14:10);
        break;
      case 'zmrzlinovy-pohar':
        add('disc',s*43,0,21,21,s);
        add('ice',0,s*46,18,16,s+1);
        add('jet',s*35,s*35,9,9,s+1);
    }
  }
  if(w.track.def.id==='pernikova-vesnicka')
    for(let i=0;i<3;i++)add('train',-100,33,8,5,i);
}
export function advanceMachines(w){
  const t=Math.max(0,w.race.t);
  for(const p of w.arena.moving){
    const u=t+p.phase,cycle=(u%8),wave=Math.sin(u*1.25);
    p.cool=Math.max(0,p.cool-STEP);p.oldY=p.y;p.warn=false;
    switch(p.kind){
      case 'lift':p.y=20*clamp(Math.min(cycle-1,7-cycle)/2,0,1);break;
      case 'press':case 'door':
        p.y=(p.kind==='press'?10:0)+7*clamp((wave+.55)*2,0,1);
        p.warn=wave<.25;break;
      case 'lava':p.y=.06+1.6*clamp((wave+.2)*2,0,1);p.warn=wave>-.5;break;
      case 'bridge':p.angle=clamp(wave+.3,0,1)*1.13;break;
      case 'ball':p.x=41*wave;p.z=p.z0+7*Math.cos(u*2);p.y=w.arena.plan.base(p.x,p.z);break;
      case 'train':{
        const d=(t*18-p.phase*9+432)%432;
        p.x=d<216?d-108:324-d;p.angle=d<216?0:Math.PI;break;
      }
      case 'disc':p.angle=p.phase*t*1.6;p.y=.75;break;
      case 'ice':p.warn=cycle>3&&cycle<5;p.y=cycle>=5?-3:.1;break;
      case 'jet':p.warn=cycle>4&&cycle<7;p.active=cycle>5&&cycle<7;break;
    }
  }
}
// Výšky pohyblivých plošin se počítají po statické podlaze i po kontaktu dvou aut.
export function platform(w,k,y){
  const prev=k.ride;k.ride=null;
  for(const p of w.arena.moving){
    const dx=k.x-p.x,dz=k.z-p.z;
    if(Math.abs(dx)>p.width/2||Math.abs(dz)>p.depth/2)continue;
    let h=p.y;
    if(p.kind==='roof')h=9.3*(.5+(p.x===0?dz:dx)/14);
    else if(p.kind==='bridge'){
      const d=11-Math.abs(k.x)+Math.abs(p.x);
      if(d<0||d>22*Math.cos(p.angle))continue;
      h=d*Math.tan(p.angle);
    }else if(p.kind==='disc'){if(dx*dx+dz*dz>110)continue;}
    else if(p.kind!=='lift')continue;
    if(h<k.y||k.vy>0&&!k.ground)continue;
    if(prev===p||h<=Math.max(y,k.py)+.8){k.y=h;k.ride=p;return;}
  }
}
export function touchMachines(w,k){
  const A=w.arena;
  for(const p of A.moving){
    const dx=k.x-p.x,dz=k.z-p.z;
    if(Math.abs(dx)>p.width/2+1||Math.abs(dz)>p.depth/2+1)continue;
    const ground=k.ground&&Math.abs(k.y-p.y0)<2;
    if(p.kind==='disc'&&k.ride===p){
      k.x-=dz*STEP*p.phase*1.6;k.z+=dx*STEP*p.phase*1.6;
    }
    if(p.kind==='gate'&&ground&&!p.cool){
      p.cool=5;k.boostT=.65;
      if(A.mode==='gems')k.score+=2;
      if(A.mode==='heist')k.cargo=Math.min(8,k.cargo+2);
      notice(k,['gems','heist'].includes(A.mode)?'Brána +2':'Turbo!');burst(A,k,0xffdb55);
    }
    if(p.kind==='jet'&&p.active&&ground||p.kind==='cannon'&&ground&&!k.springT){
      k.ground=false;k.springT=2;k.vy=30;
      if(p.kind==='cannon'){k.vx=0;k.vz=-Math.sign(p.z)*42;k.yaw=p.z>0?Math.PI:0;k.flipT=1.6;}
      burst(A,k,0x88eeff);
    }
    if(k.immune||k.bumpT||k.dodge)continue;
    const hot=p.kind==='lava'&&p.y>.8&&ground;
    const cold=p.kind==='ice'&&p.y<0&&ground;
    if(cold||p.kind==='lava'&&ground&&k.y<.3&&p.y<.12){
      k.hole=p;k.falling=.85;k.vx=k.vy=k.vz=k.vf=k.boostT=0;
      burst(A,k,cold?0x92eaff:0x9b4422,7);
      if(A.mode==='smash')k.damage+=20;
      return;
    }
    if(hot){
      k.bumpT=.75;k.spinT=.38;k.boostT=0;k.hitV=15;
      k.vx=Math.sign(dx||1)*9;k.vz=Math.sign(dz||1)*21;
      k.vy=6;k.ground=false;

      if(A.mode==='smash')k.damage+=22;
      burst(A,k,0xff9745,6);
    }
  }
}

// Pevná část stroje zůstává pevná i při úhybu a ochraně po zásahu.
// Běžné střely používají stejný obrys, ale nerozbíjejí oplatku.
export function machineWalls(w,k,r,T){
  const A=w.arena,P=A.plan;
  for(const p of A.moving){
    const dx=k.x-p.x,dz=k.z-p.z;
    if(Math.abs(dx)>p.width/2+r||Math.abs(dz)>p.depth/2+r)continue;
    const h=T?1.65:1;
    const rect=(x,z,width,depth,base,top)=>{
      if(k.y>=top||k.y+h<=base)return false;
      return P.repel(k,{x,z,w:width,d:depth,a:0},r,T);
    };
    let hit=false;
    switch(p.kind){
      case 'train':
        hit=rect(p.x,p.z,8,5,0,p.phase?3.9:5);
        break;
      case 'ball':{
        const y=Math.max(0,Math.abs(k.y+h/2-p.y-4.5)-h/2);
        if(y>=4.5)break;
        const d=Math.hypot(dx,dz),rr=r+Math.sqrt(4.5**2-y*y);
        if(d>=rr)break;
        const nx=d?dx/d:1,nz=d?dz/d:0;
        k.x=p.x+rr*nx;k.z=p.z+rr*nz;
        const v=Math.min(0,k.vx*nx+k.vz*nz);
        k.vx-=2*v*nx;k.vz-=2*v*nz;
        hit=true;break;
      }
      case 'gate':
        for(const s of [-1,1])rect(p.x+9*s,p.z,.8,.8,p.y-1,p.y+6.6);
        break;
      case 'door':rect(p.x,p.z,10,3,p.y,p.y+7);break;
      case 'wafer':
        if(!p.cool&&k.y<3.9){
          if(T&&(k.boostT||k.dash||Math.abs(k.vf)>24)){
            p.cool=9;burst(A,p,0xffcc78,9);k.vx*=.8;k.vz*=.8;
          }else rect(p.x,p.z,18,3,0,3.9);
        }
        break;
      case 'press':
        hit=rect(p.x,p.z,14,10,p.y,p.y+2);
        rect(p.x,p.z,4.2,4.2,p.y+2,p.y+8);
        break;
      case 'lift':
        if(k.ride!==p&&k.y<p.y-.8&&!(k.py>=p.y&&k.vy<=0))rect(p.x,p.z,12,12,p.y-.84,p.y);
        break;
    }
    if(!hit||!T||k.immune||k.bumpT||k.dodge)continue;
    const d=Math.hypot(k.x-p.x,k.z-p.z)||1;
    k.bumpT=.75;k.spinT=.38;k.boostT=0;k.hitV=15;
    k.vx=(k.x-p.x)*30/d;k.vz=(k.z-p.z)*30/d;
    k.vy=p.kind==='press'?6:12;k.ground=false;
    if(A.mode==='smash')k.damage+=22;
    burst(A,k,0xff9745,6);
  }
}
