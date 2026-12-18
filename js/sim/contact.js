// Směr impulsu v souřadnicích auta. Krátká odezva přežije i víc kroků mezi snímky.
export function fadeHit(k,dt){
  k.hitV*=Math.max(0,1-7*dt);
  k.kickSide*=Math.max(0,1-10*dt);
  k.kickLong*=Math.max(0,1-10*dt);
  k.contactT=Math.max(0,k.contactT-dt);
}
function impact(k,nx,nz,v,kind){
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
  const e=bounce*Math.min(1,closing/12),j=(1+e)*closing*.5;
  a.vx-=nx*j;a.vz-=nz*j;b.vx+=nx*j;b.vz+=nz*j;
  impact(a,-nx,-nz,j,'kart');impact(b,nx,nz,j,'kart');
  return j;
}

// Ztráta podél zdi roste s druhou mocninou úhlu dopadu (sin²).
export function slideWall(k,nx,nz,v,T){
  const ratio=Math.min(1,v/(Math.hypot(k.vx,k.vz)||1));
  const keep=1-T.wallFric*ratio*ratio;
  const out=v*T.wallBounce*Math.min(1,v/14);
  k.vx=(k.vx+nx*v)*keep+nx*out;
  k.vz=(k.vz+nz*v)*keep+nz*out;
  if(k.yaw!==undefined)impact(k,nx,nz,v,'wall');
}

// V závětří konkrétního auta se připraví výjezd do strany.
// Ztráta kontaktu kvůli skoku, brzdění nebo nárazu turbo nespustí.
export function draft(k,karts,c,dt){
  k.draftWait=Math.max(0,k.draftWait-dt);
  if(!k.draftWait && k.ground && k.rib>=0 && !k.spinT && !k.resT && k.boostT<=0 &&
     k.vf>14 && !c.brake && (c.gas>.5||k.autoGas) && !k.contactT){
    let best=14,lead=null;
    for(const o of karts){
      if(o===k||!o.ground||o.resT>0||o.spinT>0||o.vf<14||o.rib!==k.rib||
         Math.abs(k.y-o.y)>2.5||Math.cos(o.yaw-k.yaw)<.93)continue;
      const x=o.x-k.x,z=o.z-k.z,s=Math.sin(o.yaw),f=Math.cos(o.yaw);
      const gap=x*s+z*f,offset=x*f-z*s,side=Math.abs(offset);
      if(gap<2.5||gap>14)continue;
      // Při prudkém vybočení se předek natočí dřív, než střed auta opustí stopu.
      // Počítáme i boční rychlost, samotné otočení volantu nestačí.
      const outward=-(k.vx*f-k.vz*s)*Math.sign(offset);
      if(k.draftId===o.id && k.draft>=1 && side<3.2 && side+outward*.22>1.65 &&
         outward>1 && k.steer*Math.sign(offset)>.18){
        k.boostT=.52;k.draftWait=2;k.draft=0;k.draftId=-1;
        return;
      }
      if(side<=1.65 && gap<best){best=gap;lead=o;}
    }
    if(lead){
      k.draft=Math.min(1,(lead.id===k.draftId?k.draft:0)+dt/.65);
      k.draftId=lead.id;
      return;
    }
  }
  k.draft=0;k.draftId=-1;
}
