// Směr impulsu v souřadnicích auta. Krátká odezva přežije i víc kroků mezi snímky.
export function fadeHit(k,dt){
  k.hitV*=Math.max(0,1-7*dt);
  k.kickSide*=Math.max(0,1-10*dt);
  k.kickLong*=Math.max(0,1-10*dt);
  k.contactT=Math.max(0,k.contactT-dt);
}
export function impact(k,nx,nz,v,kind){
  if(v<1.6 || v<k.hitV)return;
  k.hitV=v;
  const s=Math.sin(k.yaw),c=Math.cos(k.yaw),force=Math.min(1,v/14);
  k.kickSide=(nx*c-nz*s)*force;
  k.kickLong=(nx*s+nz*c)*force;
  if(!k.contactT || v>k.lastImpact*1.6){
    k.contactT=.18;k.contactId=(k.contactId||0)+1;
    k.contactKind=kind;k.lastImpact=v;
    k.contactX=-(nx*c-nz*s);k.contactZ=-(nx*s+nz*c);
  }
}

// Impuls působí jen podél spojnice, souběžná jízda nebrzdí.
// Lehký dotyk má malý odraz, vyšší rychlost přidá pružnost plynule.
export function bumpPair(a,b,nx,nz,closing,bounce){
  if(closing<=0)return 0;
  const e=bounce*Math.min(1,closing/12),delta=(1+e)*closing;
  const ma=a.spec.mass,mb=b.spec.mass;
  const ja=delta*mb/(ma+mb),jb=delta*ma/(ma+mb);
  a.vx-=nx*ja;a.vz-=nz*ja;b.vx+=nx*jb;b.vz+=nz*jb;
  impact(a,-nx,-nz,ja,'kart');impact(b,nx,nz,jb,'kart');
  return delta*.5;
}

// Ztráta podél zdi roste s druhou mocninou úhlu dopadu (sin²).
export function slideWall(k,nx,nz,v,T){
  const ratio=Math.min(1,v/(Math.hypot(k.vx,k.vz)||1));
  const keep=1-T.wallFric*ratio*ratio;
  const out=v*T.wallBounce*Math.min(1,v/14);
  k.vx=(k.vx+nx*v)*keep+nx*out;
  k.vz=(k.vz+nz*v)*keep+nz*out;
  if(k.spec){k.touch=true;impact(k,nx,nz,v,'wall');}
}

// V závětří konkrétního auta se připraví výjezd do strany.
// Ztráta kontaktu kvůli skoku, brzdění nebo nárazu turbo nespustí.
export function draft(k,karts,c,dt,sport=false){
  k.draftWait=Math.max(0,k.draftWait-dt);
  if(!k.draftWait && k.ground && k.rib>=0 && (sport ? k.spinT<=0 : !k.spinT) && !k.resT && k.boostT<=0 &&
     k.vf>14 && !c.brake && (c.gas>.5||k.autoGas) && !k.contactT){
    const reach=sport?18:14;
    let best=reach,lead=null;
    for(const o of karts){
      if(o===k||!o.ground||o.resT>0||o.spinT>0||o.vf<14||o.rib!==k.rib||
         Math.abs(k.y-o.y)>2.5||Math.cos(o.yaw-k.yaw)<.93)continue;
      const x=o.x-k.x,z=o.z-k.z,s=Math.sin(o.yaw),f=Math.cos(o.yaw);
      const gap=x*s+z*f,offset=x*f-z*s,side=Math.abs(offset);
      if(gap<2.5||gap>reach)continue;
      // Při prudkém vybočení se předek natočí dřív, než střed auta opustí stopu.
      // Počítáme i boční rychlost, samotné otočení volantu nestačí.
      const outward=-(k.vx*f-k.vz*s)*Math.sign(offset);
      if(k.draftId===o.id && k.draft>=1 && side<3.2 && side+outward*.22>1.65 &&
         outward>1 && k.steer*Math.sign(offset)>.18){
        k.boostT=.52;k.draftWait=2;k.draft=0;k.draftId=-1;
        return;
      }
      if(side<=(sport?2.05:1.65) && gap<best){best=gap;lead=o;}
    }
    if(lead){
      k.draft=Math.min(1,(lead.id===k.draftId?k.draft:0)+dt/.65);
      k.draftId=lead.id;
      if(sport)k.draftGrace=.14;
      return;
    }
    // Krátké vybočení zachová nabití, ale zrychlit lze jen za stejným autem.
    if(sport && k.draftGrace>0){k.draftGrace-=dt;return;}
  }
  k.draft=0;k.draftId=-1;
}

// Čisté předjetí vyžaduje průjezd těsně vedle soupeře a dokončení celým autem.
// Každá dvojice má vlastní stav. Pořadí na trati navíc ověřujeme polohou ve světě.
export function cleanPasses(w,dt){
  const K=w.karts,I=w.race.info;
  for(let i=0;i<K.length;i++){
    const k=K[i];
    k.passT=Math.max(0,k.passT-dt);
    k.passWait=Math.max(0,k.passWait-dt);
    for(let j=0;j<K.length;j++){
      if(i===j)continue;
      const o=K[j],gap=o.dist-k.dist;
      if(k.passWait || w.ctl[i].brake>0 || gap>9 || gap< -5 || I[i].fin || I[j].fin ||
         k.touch || o.touch || k.contactT || o.contactT || k.resT>0 || o.resT>0 ||
         k.spinT>0 || o.spinT>0 || !k.ground || !o.ground || k.rib<0 || k.rib!==o.rib ||
         k.vf<14 || o.vf<10 || Math.abs(k.y-o.y)>1.8 || Math.cos(k.yaw-o.yaw)<.85){
        k.passes[j]=0;continue;
      }
      const dx=o.x-k.x,dz=o.z-k.z,s=Math.sin(o.yaw),c=Math.cos(o.yaw);
      const ahead=dx*s+dz*c,side=Math.abs(dx*c-dz*s);
      if(side>5 || Math.abs(ahead-gap)>3){k.passes[j]=0;continue;}
      if(gap>2.5 && ahead>2.5){k.passes[j]=1;continue;}
      if(!k.passes[j])continue;
      if(Math.abs(ahead)<.5){
        if(side>2*w.T.kartR+.95){k.passes[j]=0;continue;}
        k.passes[j]=2;
      }
      if(k.passes[j]===2 && gap< -2.5 && ahead< -2.5){
        k.passes.fill(0);k.passWait=4;k.passT=.85;
        k.boostT=Math.max(k.boostT,Math.min(.65,Math.max(0,k.boostT)+.28));
      }
    }
  }
}
