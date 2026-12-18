import {burst,distance,notice} from './battle.js';
export const gear={
  5:['Magnet','Stáhne okolní auta k sobě',0xd890ff],
  6:['Přísavka','Přitáhne tě k zasaženému autu',0xff6852],
  7:['Odrazová vlna','Odhodí auta do 14 metrů',0x71ffd5],
  8:['Ledová střela','Zpomalí zasažené auto',0x6edcff],
  9:['Obří kobliha','Proletí skrz víc soupeřů',0xff8eba],
  10:['Časovaná bomba','Za 2 s vybuchne za autem',0xffad33]
};
export const missile=id=>[3,6,8,9].includes(id);
export function trick(w,k,label){
  notice(k,label+' · turbo');k.boostT=Math.max(.6,k.boostT);
}
export function blast(w,e,pop){
  let hits=0;
  const r=e.weapon===5?23:14,k=w.karts[e.owner];
  burst(w.arena,e,gear[e.weapon][2],r);
  for(const v of w.karts){
    const d=distance(e,v)||.01;
    if(v===k||v.out||v.dodge||Math.abs(e.y-v.y)>4||d>r)continue;
    if(!pop(w,k,v,.4))continue;
    const f=(e.weapon===5?-28:35)/d;
    v.vx=(v.x-e.x)*f;v.vz=(v.z-e.z)*f;v.recoil=.6;
    if(++hits===2)trick(w,k,'Dvojzásah');
  }
}
export function projectileHit(w,e,k,pop){
  const u=w.karts[e.owner];
  if(pop(w,u,k,e.type==='pud'?1:.8)){
    if(e.weapon===8)k.slowIce=2.2;
    if(e.weapon===6){
      const f=40/(distance(u,k)||1);
      u.vx=(k.x-u.x)*f;u.vz=(k.z-u.z)*f;u.recoil=.65;
    }
    e.hits=(e.hits||0)+1;
    if(e.hits>1)trick(w,u,'Dvojzásah');
    else if(e.bounces)trick(w,u,'Odraz');
    else if(!u.ground||!k.ground)trick(w,u,'Vzdušný zásah');
  }
}
