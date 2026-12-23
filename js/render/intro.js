import { DECO } from '../sim/track.js';

export const introDuration = 4.8;

// Výrazný otevřený úsek se hledá jen při startu, včetně prodloužených tratí.
export function introSpot(road,id) {
  if(id==='pendrekova-propast')return {abyss:true};
  if(id==='pendrekova-jeskyne')return {gallery:true};
  let best=-Infinity, spot=0;
  for(let i=0;i<road.n;i++){
    if(road.deco[i]===DECO.tunnel || road.gap[i]) continue;
    const score=road.py[i]+8*road.bridge[i]+4*Math.sin(Math.PI*road.s[i]/road.len);
    if(score>best){best=score;spot=road.s[i];}
  }
  return road.at(spot,0,{});
}

// Kamera se pohybuje podle času prezentace, simulace stojí na startu.
export function introShot({time,spot},pos,yaw) {
  if(time<3 && spot.abyss){
    // Od Horní římsy klesavým obloukem nad propastí ke startovnímu mostu, věž zůstává v záběru.
    const t=time/3, u=t*t*(3-2*t), a=(3.95-1.75*u), r=138-34*u;
    return [r*Math.cos(a),86-58*u,r*Math.sin(a),64-40*u,34-14*u,-32+44*u,66];
  }
  if(time<3 && spot.gallery){
    // Pod klenbou podél první galerie, poté pohled na společný výklenek.
    const x=-166+time*44;
    return [x,33+4*Math.sin(time),155,x+41,25,151+time*3,67];
  }
  if(time<3){
    const t=time/3, a=spot.yaw-1.1+.85*t, r=88-40*t;
    return [spot.x-r*Math.sin(a),spot.y+65-36*t,spot.z-r*Math.cos(a),
      spot.x,spot.y+1,spot.z,56];
  }
  const u=(time-3)/(introDuration-3), a=yaw+.78-.62*u, r=5.6-1.4*u;
  return [pos.x+r*Math.sin(a),pos.y+2.35-.8*u,pos.z+r*Math.cos(a),
    pos.x,pos.y+1,pos.z,49];
}
