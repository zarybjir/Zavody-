// Vizuální animace: funkce pouze čte stav simulace.
export function poseTarget(k,prevSpeed,dt,maxSpeed,t,hero=true){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),speed=clamp(Math.abs(k.vf)/Math.max(1,maxSpeed),0,1.3);
 const accel=clamp((k.vf-prevSpeed)/Math.max(.016,dt),-35,35);
 const landing=clamp(k.landV*.019,0,.19),impact=clamp(k.hitV*.008,0,.07);
 const bump=hero&&k.ground?Math.sin(t*21+speed*2)*.012*speed:0;
 const side=k.kickSide||0,long=k.kickLong||0;
 const roll=k.glide?k.steer*.42:k.steer*speed*.105+k.drift*.065+side*.24;
 return {roll:clamp(roll,-.48,.48),pitch:k.glide?0:clamp(-accel*.0028+landing*.18-long*.09,-.115,.115),
  compression:Math.max(landing,impact*.6),bob:-landing*.28+bump,driverLean:clamp(-roll*.65,-.27,.27),
  driverPitch:clamp(accel*.0035+landing*.3+long*.11,-.13,.14),
  driverBob:hero?Math.sin(t*3.1)*.012+Math.abs(bump)*.6:0,
  wheelTravel:clamp(landing*.33+impact,0,.10),speed,accel};
}

export function shadowPixels(size){
 const data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const r=Math.hypot((x+.5)/size*2-1,(y+.5)/size*2-1),a=Math.max(0,1-r*r);
  const i=4*(y*size+x);data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(255*a*a);
 }
 return data;
}
