// Pružiny a pojízdné odrážeče. Polohu v daném kroku čte simulace i kreslení.
export function spring(x,y,z,r=3.6){
  return {x,y,z,r,kind:'spring',pulse:0};
}
export function bumper(x,y,z,dx,dz,rate,phase,r=2.1){
  return {x,y,z,x0:x,z0:z,dx,dz,rate,phase,r,kind:'bumper',pulse:0};
}
export function advanceDevices(list,time,dt){
  for(const p of list){
    p.pulse=Math.max(0,p.pulse-dt);
    if(p.kind==='spring')continue;
    const u=Math.sin(time*p.rate+p.phase);
    p.x=p.x0+p.dx*u;p.z=p.z0+p.dz*u;
  }
}
export function interact(list,k,dt,arena=false){
  k.springT=Math.max(0,(k.springT||0)-dt);
  k.bumpT=Math.max(0,(k.bumpT||0)-dt);
  if(k.out || k.resT>0)return;
  for(const p of list){
    const dx=k.x-p.x,dz=k.z-p.z,d2=dx*dx+dz*dz;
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
// Volitelná stopa po straně rovinky. Odrážeč nikdy nepřejede střed dráhy.
export const PLAY_SECTIONS={
  'piskotova-louka':76,'karamelove-terasy':48,'zkusebni':1440,'bonbonove-mesto':110,
  'pernikove-mestecko':220,'malinovy-motyl':245
};
export function raceDevices(track){
  const at=PLAY_SECTIONS[track.id],m=track.main;
  const s=at && track.def.extension ? track.def.extension.shift(at) : at;
  if(!s)return [];
  const side=m.hw[m.index(s)]*.56,a=m.at(s,side,{}),b=m.at(s+14,m.hw[m.index(s+14)]*.58,{});
  const c=m.at(s+14,m.hw[m.index(s+14)]*.58+1.5,{});
  return [spring(a.x,a.y,a.z,2.25),bumper(b.x,b.y,b.z,c.x-b.x,c.z-b.z,1.8,0,1.48)];
}
