// Místní osa x vede podél výlohy, kladné z míří do ulice.
// Přízemí zůstává uvnitř půdorysu bloku, nad průjezdem jsou jen markýzy a štíty.
import * as T from 'three';
const cream=0xffefca,gold=0xffb72e,wood=0x5d2331,ink=0x331931,jam=0xed2f58;
const colors=[0xbf2047,0x087479,0x553784,0x205389,0xc94e25,0x49722e];

export function shopfront(S,F,w,h,seed,low){
  const tone=colors[seed%colors.length],kind=seed%3;
  const put=(mat,geo,c,x,y,z)=>F.put(S(mat),geo,c,x,y,z);
  const box=(c,x,y,z,a,b,d,mat='paint',angle=0)=>put(mat,new T.BoxGeometry(a,b,d).rotateZ(angle),c,x,y,z);
  const disc=(c,x,y,z,r,mat='paint')=>put(mat,new T.CircleGeometry(r,low?10:20),c,x,y,z);
  const front=(c,x,y,z,a,b,mat='paint')=>put(mat,new T.PlaneGeometry(a,b),c,x,y,z);
  const side=seed%2?1:-1,door=side*(w*.5-1.6),bay=-side*1.23,bw=w-3.75;
  box(wood,0,2.1,.07,w,4.2,.15);
  box(tone,0,1.94,.13,w-.24,3.8,.14);
  for(const y of [.35,3.9,h-.35])box(cream,0,y,.19,w,.17,.23);
  for(const x of [-1,1]){
    box(cream,x*(w/2-.19),h*.5,.17,.28,h,.27);
    if(!low)for(let y=.6;y<h;y+=1)box(jam,x*(w/2-.19),y,.175,.305,.32,.29,'paint',.25);
  }
  // Obloukový vchod, mosazné kování a nadsvětlík.
  box(ink,door,1.42,.25,1.95,2.84,.12);
  box(wood,door,1.42,.33,1.58,2.84,.09);
  disc(cream,door,2.68,.37,.87);
  disc(0xffad43,door,2.68,.385,.72,'glow');
  front(wood,door,2.19,.4,1.65,1);
  front(0xffd786,door,2.05,.42,1.21,.97,'glow');
  box(gold,door,2.41,.45,.085,1.8,.085);
  box(gold,door,2.67,.45,1.64,.085,.085);
  for(const s of [-1,1])box(cream,door+s*.88,1.35,.4,.15,2.7,.16);
  disc(gold,door+.54,1.26,.48,.105);
  // Hloubka vitríny je skutečná. Zadní osvětlená stěna, samostatné police a zboží.
  front(ink,bay,2.05,.224,bw+.24,2.79);
  front(0x9c5036,bay,2.03,.236,bw,2.51,'glow');
  front(0xffcb6b,bay,3.06,.25,bw,.51,'glow');
  for(const t of [-1,1]){
    box(gold,bay+t*bw*.5,2.05,.37,.13,2.64,.29);
    box(gold,bay+t*bw*.19,2.05,.55,.084,2.64,.08);
    box(cream,bay,2.05+t*1.33,.43,bw+.26,.12,.43);
  }
  box(wood,bay,2.76,.49,bw,.1,.18);
  for(let j=0;j<2;j++){
    const y=1+j*.87,n=Math.max(2,Math.floor(bw/.92));
    box(cream,bay,y,.395,bw,.096,.32);
    if(low)continue;
    for(let i=0;i<n;i++){
      const x=bay+bw*((i+.5)/n-.5),f=(kind+j)%3;
      if(f===0){
        put('cake',new T.SphereGeometry(1,7,4).scale(.39,.25,.16),0xffb537,x,y+.27,.394);
        for(const a of [-1,1])front(cream,x+.12*a,y+.36,.555,.057,.18);
      }else if(f===1){
        put('paint',new T.TorusGeometry(.23,.095,5,10),i%2?0xff93ad:0xffdb66,x,y+.37,.394);
      }else{
        box(0xe86265,x,y+.2,.39,.61,.3,.28);
        put('paint',new T.ConeGeometry(.33,.4,7).scale(1,1,.48),cream,x,y+.51,.39);
        disc(jam,x,y+.68,.48,.084);
      }
    }
  }
  if(!low)for(const t of [-1,1])box(0xffdf9a,bay+t*bw*.32,2.38,.565,.056,.55,.022,'glow',-.45);
  // Pruhovaná markýza se zvlněným zakončením.
  const width=w-.34,n=low?7:11;
  for(let i=0;i<n;i++){
    const x=width*((i+.5)/n-.5),c=i%2?cream:tone;
    put('paint',new T.BoxGeometry(width/n,.105,1.59).rotateX(.34),c,x,4.22,.91);
    if(!low)disc(c,x,3.94,1.672,width/n*.495);
  }
  // Horní patro s prosvětlenými tabulkami, parapety a okenicemi.
  const nWin=w>8?3:2,y=4.64+(h-4.64)*.47,b=Math.min(2.07,h-5.3);
  for(let i=0;i<nWin;i++){
    const x=w*((i+.5)/nWin-.5);
    // Okenice s lamelami a střídavě osazené truhlíky nad markýzou.
    if(!low){
      for(const sign of [-1,1])for(let j=-2;j<=2;j++)
        front(wood,x+sign*1.065,y+j*b*.17,.246,.29,.052);
      if((i+seed)%2===0&&y-b/2>4.99){
        const sill=y-b/2;
        box(wood,x,sill-.08,.49,1.76,.29,.35,'cake');
        box(gold,x,sill+.04,.49,1.84,.075,.4);
        for(let j=-2;j<=2;j++){
          const u=x+j*.33,v=sill+.23+.06*Math.cos(seed+j*3);
          front(0x398750,u,v-.065,.52,.334,.21);
          put('paint',new T.CircleGeometry(.126,6),j%2?jam:cream,u,v,.57);
          front(gold,u,v,.58,.082,.082);
        }
      }
    }
    front(wood,x,y,.095,1.87,b+.38);
    front((i+seed)%4===0?0xff9a47:0xffdc92,x,y,.118,1.49,b,'glow');
    for(const t of [-1,1]){
      box(tone,x+t*1.04,y,.15,.41,b+.18,.18);
      box(cream,x+t*.78,y,.205,.135,b+.2,.18);
      box(cream,x,y+t*(b/2+.065),.24,1.95,.16,.36);
    }
    box(wood,x,y,.18,.1,b,.1);
    box(wood,x,y+.12,.18,1.6,.1,.11);
    if(!low)front(0xfff5cc,x,y+b/2-.14,.13,1.47,.24,'glow');
  }
  // Závěsný štít s oboustranným znakem cukrárny.
  const x=side*(w*.5-.53);
  box(wood,x,6.52,1.35,.14,.17,2.7);
  box(gold,x,6.08,2.14,.11,.88,.12);
  for(const [c,r,d] of [[gold,.89,.24],[tone,.78,.28]]){
    put('paint',new T.CylinderGeometry(r,r,d,16).rotateZ(Math.PI/2),c,x,5.46,2.14);
  }
  for(const t of [-1,1]){
    const u=x+t*.16;
    if(kind===1)put('paint',new T.TorusGeometry(.38,.115,5,14).rotateY(Math.PI/2),cream,u,5.46,2.14);
    else if(kind===2){
      put('paint',new T.ConeGeometry(.32,.68,8).rotateZ(Math.PI).scale(.19,1,1),gold,u,5.23,2.14);
      put('paint',new T.SphereGeometry(.36,8,5).scale(.22,1,1),cream,u,5.68,2.14);
    }else{
      box(cream,u,5.32,2.14,.09,.43,.82);
      box(jam,u+t*.055,5.32,2.14,.045,.095,.8);
      box(cream,u,5.75,2.14,.09,.43,.1);
    }
  }
}
