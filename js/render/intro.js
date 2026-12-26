import { DECO } from '../sim/track.js';

export const introDuration = 4.8;

// Výrazný otevřený úsek se hledá jen při startu, včetně prodloužených tratí.
export function introSpot(road,id) {
  if(id==='pendrekova-propast')return {abyss:true};
  if(id==='duhovy-cukrovar')return {ring:true};
  if(id==='pendrekova-jeskyne')return {gallery:true};
  if(id==='pulnocni-symfonie')return {concert:true};
  if(id==='limonadova-velryba')return {whale:true};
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
    // Nejdřív klesavý oblouk nad propastí s věží v záběru, potom nízko ze startovního mostu:
    // závodní pole pod bránou a za ním celá věž.
    if(time<1.8){
      const t=time/1.8, u=t*t*(3-2*t), a=3.95-.9*u, r=118-10*u;
      return [r*Math.cos(a),92-22*u,r*Math.sin(a),50-18*u,36-8*u,-26+18*u,66];
    }
    const u=(time-1.8)/1.2;
    return [-46+6*u,14.6-2.2*u,133-11*u,8,30+4*u,16,74];
  }
  if(time<3 && spot.ring){
    // Zvenku přes sirupovou lagunu k hale, potom skrz obří kroužek dolů ke startu.
    const t=time/3, u=t*t*(3-2*t);
    return [168-150*u,96-30*u,-70+72*u, -40+20*u,52-22*u,10+50*u,62+8*u];
  }
  if(time<3 && spot.concert){
    // Shora nad lampiony: v záběru klavír, housle a tuba, potom klesáním k začátku klaviatury.
    const t=time/3, u=t*t*(3-2*t);
    return [70-206*u,62-36*u,128-186*u, 24-74*u,12,-62-26*u,62];
  }
  if(time<3 && spot.whale){
    // Obloukem kolem tváře velryby s otevřenou tlamou, potom podél mola zpátky ke startu.
    const t=time/3, u=t*t*(3-2*t), a=1.65-.5*u, r=190-42*u;
    return [104-r*Math.sin(a),58-22*u,220+r*Math.cos(a), 104,30-4*u,216,58];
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
