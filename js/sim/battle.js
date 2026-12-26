// Stav patří konkrétnímu zápasu. Plán mapy je sdílený i při restartu.
import { STEP } from '../core/loop.js';
import { clamp } from '../core/util.js';
export const battles={
  smash:['Demolice','Nárazy zvyšují poškození a sílu odhození. Cílem je vytlačit soupeře za červený okraj. Tři životy.'],
  potato:['Horká brambora','Auto s bombou jede o 5 % rychleji. Bomba se předává nárazem, vybuchne za 15 až 12 s. Dva životy.'],
  hill:['Král kopce','Boduje auto nejblíž středu zlaté zóny. Zóna se každých 15 s přesune. Soupeře lze vytlačit ven.'],
  heist:['Loupež','Sladkosti se sbírají a vozí do zlatého trezoru. Tvrdý náraz vyrazí soupeři část nákladu.'],
  last:['Poslední přeživší','Červený okraj se uzavírá. Za okrajem zbývají dvě sekundy na návrat, pak auto spadne do propasti. Jediný život.']
};
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const near=(a,b,r)=>distance(a,b)<r&&Math.abs(a.y-b.y)<3;
export const knockout=m=>['potato','last','smash','balloons'].includes(m);
export function burst(A,p,color=0xff9944,r=4){
  if(A.fx.length>=16)A.fx.shift();
  A.fx.push({x:p.x,y:p.y,z:p.z,r,color,t:0,weapon:p.weapon});   // weapon jen u vln a výbuchů (podle toho se kreslí)
}
export function notice(k,msg){k.msg=msg;k.msgT=.85;}
export function initBattle(w){
  const A=w.arena,P=A.plan,L=P.limit;
  const bank=A.factory?{x:0,z:0,y:0}:P.crown;
  if(A.mode==='heist')A.gems=A.gems.filter(g=>!near(g,bank,8));
  const sites=A.gems.filter(g=>g.value>=2);
  Object.assign(A,{fx:[],sites,bank,zone:sites[0],rx:L.r||L.w/2,rz:L.r||L.d/2,
    ring:1.55,bomb:A.shift%w.karts.length,fuse:15,grace:true,slow:0,round:0,challenged:false});
  if(A.mode==='potato')A.seconds=150;
  for(const k of w.karts)Object.assign(k,{cargo:0,damage:0,exposure:0,dash:0,dodge:0,slowIce:0,msgT:0,
    role:(k.id+A.shift)%4,smashT:0,lives:A.mode==='potato'?2:A.mode==='last'?1:3});
}
export const radius=(A,k)=>Math.hypot(k.x/A.rx,k.z/A.rz);
export function battleTarget(w,k){
  const A=w.arena;
  if(A.mode==='hill'){
    if(w.auto[k.id]&&k.role===0&&A.controller>=0&&A.controller!==k.id&&distance(k,A.zone)<15)return w.karts[A.controller];
    return A.zone;
  }
  if(A.mode==='last'||A.mode==='smash'){
    if(radius(A,k)>A.ring*.73)return {x:0,z:w.track.def.id==='pernikova-vesnicka'?-8:0,y:A.plan.base?.(0,0)||0};
  }
  if(A.mode==='heist'){
    if(k.cargo>=(k.role===1?5:3)||k.cargo&&A.seconds-w.race.t<10)return A.bank;
    if(k.role===3&&w.auto[k.id]){
      const prey=w.karts.find(o=>o!==k&&o.cargo>=2&&distance(k,o)<55);
      if(prey)return prey;
    }
  }
  if(A.mode==='potato'&&A.bomb!==k.id){
    const b=w.karts[A.bomb];
    let best=null,high=-Infinity;
    for(const g of A.gems){
      const d=distance(k,g);
      if(d<10)continue;
      const score=distance(g,b)-.68*d;
      if(score>high){high=score;best=g;}
    }
    return best;
  }
}
function spill(w,k){
  const A=w.arena;
  const n=Math.ceil(k.cargo/2);
  if(!n)return;
  k.cargo-=n;notice(k,'Ztráta −'+n);
  for(let i=0;i<n;i++){
    const a=6.283*i/n+k.yaw,p={x:k.x+5*Math.sin(a),z:k.z+5*Math.cos(a),y:k.y,vx:0,vz:0,value:1,wait:.35,life:10};
    A.plan.walls(p,.6);A.plan.floor(p.x,k.y,p.z,.5,p);A.gems.push(p);
  }
  burst(A,k,0xffdb44);
}
export function battleHit(w,a,b,nx,nz,va,vb){
  const A=w.arena;
  if(va+vb<6)return;
  const [u,v,s]=va+(a.dash?12:0)>vb+(b.dash?12:0)?[a,b,1]:[b,a,-1];
  if(A.mode==='potato'&&A.lock<=0&&(A.bomb===a.id||A.bomb===b.id)){
    A.bomb=A.bomb===a.id?b.id:a.id;A.lock=1.25;
    // Jedno prodloužení na bombu. Dvojice si ji nemůže přehazovat donekonečna.
    if(A.grace&&A.fuse<3){A.fuse=3;A.grace=false;}
    notice(w.karts[A.bomb],'Bomba!');burst(A,v,0xff4545);
  }
  if(v.smashT>0||v.immune>0)return;
  if(A.mode==='heist'&&va+vb>10){spill(w,v);v.smashT=.5;}
  const smash=A.mode==='smash',hard=u.boostT>0||u.dash>0;
  if(!smash&&!hard&&A.mode!=='last'&&A.mode!=='hill')return;
  v.smashT=.5;
  if(smash)v.damage=Math.min(250,v.damage+Math.round((va+vb)*(hard?1:.6)));
  const kick=(hard?16:6)+(smash?v.damage*.36:0);
  v.vx+=s*nx*kick/v.spec.mass;v.vz+=s*nz*kick/v.spec.mass;
  v.recoil=Math.max(v.recoil,smash?.5:.23);v.attacker=u.id;v.struck=w.race.t;
  if(smash){v.ground=false;v.vy=Math.min(15,3+v.damage*.075);}
  burst(A,v,0xffbe53,hard?6:3);
}
export function lose(w,k){
  const A=w.arena;
  if(k.out)return;
  burst(A,k,0xff6327,10);
  if(A.mode!=='potato'&&w.race.t-k.struck<4)w.karts[k.attacker].hits++;
  k.falling=0;k.struck=-10;k.lives--;k.damage=0;k.exposure=0;k.ride=null;
  if(k.lives<=0||A.mode==='smash'){
    k.out=true;k.outTime=w.race.t;k.respawn=1.25;
    if(!k.lives)A.slow=.36;
  }else{k.spinT=.8;k.immune=1.5;}
}
export function objectives(w){
  const A=w.arena,t=w.race.t,K=w.karts;
  for(const f of A.fx)f.t+=STEP;
  while(A.fx[0]?.t>.65)A.fx.shift();
  A.slow=Math.max(0,A.slow-STEP);
  if(A.mode==='hill'){
    const round=Math.floor(t/15);
    if(round!==A.round){
      A.round=round;
      const far=A.sites.filter(g=>distance(g,A.zone)>32);
      A.zone=far[(round+A.shift)%far.length]||A.sites[round%A.sites.length];
    }
    const inside=K.filter(k=>!(k.falling>0)&&near(k,A.zone,12)&&k.ground);
    A.challenged=inside.length>1;
    inside.sort((a,b)=>distance(a,A.zone)-distance(b,A.zone));
    A.controller=inside[0]?.id??-1;
    if(inside.length)inside[0].heldTime+=STEP;
  }
  if(A.mode==='potato'&&(A.fuse-=STEP)<=0){
    const k=K[A.bomb];lose(w,k);
    const live=K.filter(q=>!q.out&&q!==k);
    A.bomb=live[(++A.round+A.shift)%live.length]?.id??k.id;
    A.fuse=Math.max(12,15-A.round*.5);A.grace=true;A.lock=.8;
  }
  if(A.mode==='smash'||A.mode==='last'){
    const smash=A.mode==='smash';
    A.ring=clamp(1.48-t*.069,1,1.48)-(smash?.005:.012)*Math.max(0,t-8);
    for(const k of K)if(!k.out){
      k.exposure=radius(A,k)>A.ring?k.exposure+STEP:0;
      if((k.exposure>(smash?.16:2)||!smash&&radius(A,k)>A.ring+.22)&&!k.immune)lose(w,k);
    }
  }
  if(A.mode==='heist'){
    for(let i=A.gems.length-1;i>=0;i--){
      const g=A.gems[i];
      if(g.life&&(g.life-=STEP)<=0)A.gems.splice(i,1);
    }
    for(const k of K){
      if(k.falling>0)continue;
      if(k.cargo&&near(k,A.bank,8)){
        k.score+=k.cargo;notice(k,'Uloženo +'+k.cargo);k.cargo=0;burst(A,k,0x68ffbb);continue;
      }
      for(const g of A.gems)if(!g.wait&&k.cargo<8&&near(k,g,3.3)&&!near(g,A.bank,8)){
        k.cargo=Math.min(8,k.cargo+g.value);g.wait=7;if(g.life)g.life=.001;
      }
    }
  }
}
