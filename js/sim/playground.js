// Pružiny a pojízdné odrážeče. Polohu v daném kroku čte simulace i kreslení.
export function spring(x,y,z,r=3.6){
  return {x,y,z,r,kind:'spring',pulse:0};
}
export function bumper(x,y,z,dx,dz,rate,phase,r=2.1){
  return {x,y,z,x0:x,z0:z,dx,dz,rate,phase,r,kind:'bumper',pulse:0};
}
// Pálka flipperu: tyč délky len z čepu (x, z) směrem do středu stolu (side = −1 vlevo, 1 vpravo).
// Každých period sekund se švihne nahoru; kdo na ní v tu chvíli stojí, odletí do stolu.
export function flipper(x,z,len,side,period,phase){
  return {x,y:0,z,x0:x,z0:z,len,side,period,phase,r:len/2,kind:'flipper',pulse:0,angle:0,flick:0};
}
export function advanceDevices(list,time,dt){
  for(const p of list){
    p.pulse=Math.max(0,p.pulse-dt);
    if(p.kind==='spring')continue;
    if(p.kind==='flipper'){
      p.manual=Math.max(0,(p.manual||0)-dt);
      const u=p.manual?.48-p.manual:((time+p.phase)%p.period+p.period)%p.period;
      p.flick=u<.28?1:0;   // švih trvá 0,28 s
      const lift=u<.12?u/.12:u<.28?1:u<.6?1-(u-.28)/.32:0;
      p.angle=-.5+lift*.95;   // klid: konec dolů ke středu, švih: konec nahoru
      continue;
    }
    const u=Math.sin(time*p.rate+p.phase);
    p.x=p.x0+p.dx*u;p.z=p.z0+p.dz*u;
  }
}
export function interact(list,k,dt,arena=false){
  k.springT=Math.max(0,(k.springT||0)-dt);
  k.bumpT=Math.max(0,(k.bumpT||0)-dt);
  k.flipT=Math.max(0,(k.flipT||0)-dt);
  if(k.out || k.resT>0)return;
  for(const p of list){
    const dx=k.x-p.x,dz=k.z-p.z,d2=dx*dx+dz*dz;
    if(p.kind==='flipper'){
      if(!p.flick||!k.ground||k.flipT>0)continue;
      // místní souřadnice tyče: u podél tyče od čepu ke středu stolu, v kolmo
      const dir=-p.side,ca=Math.cos(p.angle),sa=Math.sin(p.angle);
      const ax=dir*ca,az=sa,u=dx*ax+dz*az,v=-dx*az+dz*ax;
      if(u<-1||u>p.len+1||Math.abs(v)>3.2)continue;
      k.vz+=26+8*u/p.len;k.vx+=-dir*6;k.vy=9;k.ground=false;k.flipT=.8;k.boostT=Math.max(k.boostT||0,.4);p.pulse=.3;k.hitV=12;
      continue;
    }
    if(p.kind==='spring'){
      if(!k.ground || k.springT || d2>p.r*p.r || Math.abs(k.y-p.y)>1.45 || Math.abs(k.vf)<3)continue;
      k.vy=arena?18:14;k.ground=false;k.airT=0;k.glide=false;k.trick=false;
      k.springT=1.6;k.boostT=Math.max(k.boostT,arena?.65:.42);p.pulse=.4;
    }else{
      const radius=p.r+1.15;
      if(d2>=radius*radius || k.y<p.y-1.6 || k.y>p.y+(arena?2.45:1.55))continue;
      const d=Math.sqrt(d2),nx=d?dx/d:1,nz=d?dz/d:0;
      k.x=p.x+nx*radius;k.z=p.z+nz*radius;
      const speed=k.vx*nx+k.vz*nz;
      const f=Math.max(0,(k.bumpT?0:arena?21:8)-speed);
      k.vx+=f*nx;k.vz+=f*nz;
      if(!k.bumpT){k.hitV=9;k.bumpT=.36;p.pulse=.34;}
    }
  }
}
// Volitelné stopy po stranách rovinky: vpravo pružina, vlevo buben. Jsou to dvě různé volby – buben ve stejné stopě
// za pružinou by auto přeletělo. Odrážeč nikdy nepřejede střed dráhy.
export const PLAY_SECTIONS={
  'piskotova-louka':76,'karamelove-terasy':48,'zkusebni':1440,'bonbonove-mesto':110,
  'pernikove-mestecko':220,'malinovy-motyl':245
};
// buben stojí aspoň 14 m za pružinou, ale až tam, kde do jeho okolí nezasahuje odbočka (auto ho musí mít čím objet)
function drumS(track,s){
  const m=track.main,P={};
  for(let t=s+14;t<s+80;t+=2){
    m.at(t,-m.hw[m.index(t)]*.58,P);
    if(!track.branches.some(r=>{for(let i=0;i<r.n;i++)if(Math.hypot(r.px[i]-P.x,r.pz[i]-P.z)<r.hw[i]+6)return true;return false;}))return t;
  }
  return s+14;
}
export function raceDevices(track){
  const at=PLAY_SECTIONS[track.id],m=track.main;
  const s=at && track.def.extension ? track.def.extension.shift(at) : at;
  if(!s)return [];
  const side=m.hw[m.index(s)]*.56,a=m.at(s,side,{}),t=drumS(track,s),d=-m.hw[m.index(t)]*.58,b=m.at(t,d,{}),c=m.at(t,d-1.5,{});
  return [spring(a.x,a.y,a.z,2.25),Object.assign(bumper(b.x,b.y,b.z,c.x-b.x,c.z-b.z,1.8,0,1.48),{s:t,d})];
}
