// Krátké pulzy. Herní smyčka nečeká na ovladač a při ztrátě spojení pokračuje.
export class Rumble {
  constructor(){this.active=new Map();}
  stop(){
    for(const state of this.active.values())this.reset(state);
    this.active.clear();
  }
  reset(state){
    if(state.until>0)try{state.motor.reset?.()?.catch?.(()=>{});}catch{}
    state.until=0;
  }
  frame(pads,players,last,world,now){
    for(const state of this.active.values())state.keep=false;
    for(let i=0;i<players.length;i++){
      const k=world.karts[i],dev=players[i].dev;
      if(!k || k.out || world.auto[i] || k.resT>0)continue;
      const gp=pads.find(p=>p.connected!==false && (dev==='any'?last==='ovladač '+p.index:dev==='pad:'+p.index));
      const motor=gp?.vibrationActuator;
      if(!motor?.playEffect)continue;
      let s=this.active.get(gp.index);
      if(!s || s.k!==k){
        if(s)this.reset(s);
        s={k,motor,until:0,contact:0,ground:k.ground,failed:false};
        this.active.set(gp.index,s);
      }
      s.motor=motor;s.keep=true;
      if(s.failed)continue;
      const hit=k.contactT>0 && s.contact!==k.contactId;
      const land=k.ground && !s.ground && k.landV>4;
      const ready=world.T?.sport && k.draft>=1;
      const cue=ready && !s.ready;
      s.ready=ready;
      s.contact=k.contactId;s.ground=k.ground;
      if(!hit && !land && !cue && now<s.until)continue;
      const speed=Math.min(1,Math.abs(k.vf)/24);
      let strong=0,weak=0,ms=75;
      if(hit || land){
        strong=Math.min(.92,(hit?k.lastImpact:k.landV)/19);
        weak=hit?.42:.18;ms=65+Math.round(strong*95);
      }else if(cue){
        strong=.32;weak=.52;ms=55;
      }else if(k.ground && speed>.22){
        weak=Math.max(k.drift?.31:0,[0,.06,.24,.14,.10][k.surf]||0)*speed;
        strong=(k.boostT>0?.24:k.surf===3?.16:0)*speed;
      }
      if(!weak && !strong)continue;
      s.until=now+ms;
      try{
        motor.playEffect('dual-rumble',{duration:ms,startDelay:0,weakMagnitude:weak,strongMagnitude:strong})
          ?.catch?.(()=>{s.failed=true;});
      }catch{s.failed=true;}
    }
    for(const [id,s] of this.active)if(!s.keep){this.reset(s);this.active.delete(id);}
  }
}
