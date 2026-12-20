import {slideWall} from './contact.js';
// Pouze tratě s def.orloj. Deterministický čas simulace, nikdy čas prohlížeče.
const mod=(x,n)=>((x%n)+n)%n;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function compileOrloj(track){
 const d=track.def.orloj;if(!d)return null;
 return {period:d.period,zones:d.zones.map(z=>{
  const r=z.rib==='main'?track.main:track.branches.find(b=>b.name===z.rib);
  if(!r||z.from<0||z.to>r.len||z.from>=z.to)throw Error('Neplatná zóna orloje '+z.id);
  return {...z,ribbon:r};
 })};
}
// Úhel je integrál rychlosti .48 rad/s, včetně náběhu a brzdění.
export function rotorAngle(z,t,period=24){
 const p=mod(t+z.phase,period);
 const F=x=>x<=0?0:x<1?.5*x*x:x<=9?x-.5:x<10?9-.5*(10-x)**2:9;
 return .48*(F(p)-F(p-12));
}
// Společné pro simulaci, AI a vykreslení. Varování před změnou trvá 3 s.
export function mechanismState(z,t,period=24){
 const p=mod(t+z.phase,period);
 if(z.kind==='sluice'){
  const flood=p>=15?Math.min(1,(p-15)/1.2,(24-p)/1.2):0;
  return {phase:p,warning:p>=12&&p<15,amount:flood,speed:1-.73*flood,dir:0,side:0};
 }
 if(z.kind==='belt'){
  const dir=p<11?1:p>=14&&p<22?-1:0;
  return {phase:p,warning:dir===0,amount:Math.abs(dir),speed:dir>0?1.18:dir<0?.45:1,dir,side:0};
 }
 if(z.kind==='rotor'){
  const dir=p<10?1:p>=12&&p<22?-1:0;
  const amount=dir===0?0:Math.min(1,dir>0?Math.min(p,10-p):Math.min(p-12,22-p));
  return {phase:p,warning:dir===0,amount,speed:1,dir,side:0};
 }
 const q=mod(p,12),side=p<12?-1:1,amount=clamp(Math.min((q-4)/.8,(10-q)/.8),0,1);
 return {phase:p,warning:q>=1&&q<4,amount,speed:1-.62*amount,dir:0,side};
}
export function orlojEffect(machine,track,k,time){
 if(!machine||!k.ground||k.resT>0||k.rib<0)return null;
 const Q={};track.ground(k.x,k.y+.35,k.z,.4,Q);
 if(Q.rib<0||Math.abs(Q.y-k.y)>.7)return null;
 for(const z of machine.zones){
  if(Q.rib!==z.ribbon.id||Q.s<z.from||Q.s>z.to)continue;
  const state=mechanismState(z,time,machine.period);
  // Lisy pokrývají jen jednu polovinu široké plošiny; střed zůstává bezpečný.
  if(z.kind==='press'&&(Math.sign(Q.d)!==state.side||Math.abs(Q.d)<3.0))return null;
  const p=z.ribbon.at(Q.s,0,{});
  if(z.kind==='rotor'){
   const ds=Q.s-(z.from+z.to)/2,d=Q.d,rad=Math.hypot(ds,d),radius=(z.to-z.from)/2;
   if(rad>radius)return null;
   const omega=.48*state.dir*state.amount;
   return {speed:1,force:0,tx:p.tx,tz:p.tz,kind:z.kind,ax:omega*(d*p.tx+ds*p.tz)*1.5,az:omega*(d*p.tz-ds*p.tx)*1.5};
  }
  return {speed:state.speed,force:state.dir*7,tx:p.tx,tz:p.tz,kind:z.kind};
 }
 return null;
}
// Tlakové desky lisu (stejné rozměry jako ve vykreslení js/render/orloj.js): na straně state.side od 3 m od středu po
// okraj, 7,8 m po trati, středy po 9 m od z.from + 5. Deska pod výškou auta (amount > PRESS_SOLID) je pevná překážka.
export const PRESS_SOLID = .85;   // spodní hrana desky (4,32 − 3·amount m) pod 1,8 m: auto s jezdcem pod ni nevjede
export function pressHeads(z){const out=[];for(let s=z.from+5;s<z.to;s+=9)out.push(s);return out;}
export function orlojBlock(machine,track,k,time,T){
 if(!machine||k.resT>0)return 0;
 let hit=0;
 for(const z of machine.zones){
  if(z.kind!=='press')continue;
  const state=mechanismState(z,time,machine.period);if(state.amount<PRESS_SOLID)continue;
  const r=z.ribbon,Q={};track.ground(k.x,k.y+.35,k.z,.4,Q);
  if(Q.rib!==r.id||Q.s<z.from-6||Q.s>z.to+6||Math.abs(Q.y-k.y)>1.5)continue;
  const R=T.radius,hw=r.hw[r.index(Q.s)],side=state.side,dd=Q.d*side;   // dd > 0 = na straně lisu
  for(const sh of pressHeads(z)){
   const ds=Q.s-sh,inS=3.9+R-Math.abs(ds),inD=dd-(3-R);
   if(inS<=0||inD<=0||dd>hw+R)continue;
   const A=r.at(Q.s,0,{}),tl=Math.hypot(A.tx,A.tz)||1,tx=A.tx/tl,tz=A.tz/tl,rx=-tz,rz=tx;   // vodorovně vpravo (kladné d)
   let nx,nz,pen;
   if(inD<=inS){nx=-rx*side;nz=-rz*side;pen=inD;}   // ven ke středu vozovky
   else{const g=Math.sign(ds)||-1;nx=tx*g;nz=tz*g;pen=inS;}   // před desku nebo za ni
   k.x+=nx*pen;k.z+=nz*pen;
   const vo=-(k.vx*nx+k.vz*nz);if(vo>0){slideWall(k,nx,nz,vo,T);hit=Math.max(hit,vo);}
  }
 }
 return hit;
}
export function orlojBranchAllowed(machine,r,time,speed,distance){
 if(!machine)return true;
 const z=machine.zones.find(z=>z.ribbon===r);if(!z)return true;
 // Odhad příjezdu a průjezdu, počítá s rezervou na pomalejší nájezd.
 const v=Math.max(9,Math.min(28,speed)),arrival=time+(distance+z.from)/v;
 const exit=arrival+(z.to-z.from)/v;
 if(z.kind==='sluice')return mechanismState(z,arrival,machine.period).amount<.2&&mechanismState(z,(arrival+exit)/2,machine.period).amount<.2&&mechanismState(z,exit,machine.period).amount<.2;
 if(z.kind==='belt')return mechanismState(z,(arrival+exit)/2,machine.period).dir>=0;
 return true;
}
