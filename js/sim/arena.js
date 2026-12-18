import { battles,initBattle,battleTarget,battleHit,objectives,knockout,burst,radius,distance } from './battle.js';
import { machinesFor,advanceMachines,platform,touchMachines,machineWalls } from './machinery.js';
import { blast,projectileHit,missile } from './weapons.js';
import { bumpPair, fadeHit } from './contact.js';
import {brakeSpeed} from './kart.js';
// ---------- Arény: devět režimů nad společnou stavebnicí (js/sim/plan.js) ----------
// Arény sdílejí pevný krok, ovládání a nárazy. Každá má plán: patra, rampy, zdi, zóny povrchu, pásy a navigaci botů.
import { factorySpec } from './factory.js';
import { fortSpec, pinballSpec, villageSpec, bowlSpec } from './arenas.js';
import { makePlan } from './plan.js';
import { advanceDevices,interact } from './playground.js';
import { SURF } from './tune.js';
import { STEP } from '../core/loop.js';
import { angDiff, clamp, TAU, mulberry32 } from '../core/util.js';

// Track potřebuje hlavní pás; aréna ho nepoužívá (jen kvůli startu a minimapě).
const RING={closed:true,points:Array.from({length:16},(_,i)=>({p:[52*Math.sin(i*TAU/16),0,52*Math.cos(i*TAU/16)],w:18}))};
const arena=(id,name,spec,info)=>({id,name,main:RING,arena:true,spec,info});
export const FACTORY=arena('cokoladovna','Čokoládovna',factorySpec,'Výtahem na horní most, pod lisem na ochoz. Pozor na vrata a horkou čokoládu.');
export const FORT=arena('dortova-pevnost','Dortová pevnost',fortSpec,'Proraz oplatky turbem, vyjeď po padacím mostě nebo se vystřel z děla.');
export const PINBALL=arena('zelatinovy-flipr','Želatinový flipper',pinballSpec,'Odpal pálku, vyhni se koulím. Brána dá turbo a v Lovu nebo Loupeži dvě sladkosti.');
export const VILLAGE=arena('pernikova-vesnicka','Perníková vesnička',villageSpec,'Přes střechu nebo průjezdem pod ní. Pozor na vlak u náměstí.');
export const BOWL=arena('zmrzlinovy-pohar','Zmrzlinový pohár',bowlSpec,'Otáčivé plošiny, lámavý led a trysky, které tě vystřelí vysoko nad mísu.');
export const ARENAS=[FACTORY,FORT,PINBALL,VILLAGE,BOWL];
export const LIMIT=124;   // poloměr kruhových arén (minimapa a starší kód)
export const HIT_V=12, IMMUNE=3.5;   // nejmenší rychlost sblížení pro zásah (m/s) a ochrana po zásahu (s)
export const SLOPE_G=26, KING_V=7;   // vliv svahu na rychlost; nejmenší rychlost nárazu, která sebere korunu   // vliv svahu na rychlost (m/s na jednotku sklonu)
export const MODES={blitz:'Balónková liga',king:'Král arény',gems:'Lov krystalů',balloons:'Na vyřazení',...Object.fromEntries(Object.entries(battles).map(([m,[name]])=>[m,name]))};
// Balónkové režimy jsou střelecké: balónek sebere jen střela nebo past z dárku, náraz ne (jen se auta odrazí).
export const SHOOT=m=>m==='blitz'||m==='balloons';
export const GIFT_BACK=5, BALL_V=40, BALL_LIFE=3.4, SHIELD_T=7;   // obnova dárku (s), rychlost a život klubíčka, štít (s)
const GIFT_R=2.7, PUD_LIFE=18, Q={};
export const AIM=.14;   // klubíčko v aréně není naváděné: jen při výstřelu se směr natočí nejvýš o AIM (rad, asi 8°) k soupeři
// oprava směru výstřelu: k místu, kde soupeř bude, až k němu klubíčko doletí (jen soupeř v úzkém kuželu před autem)
export function aimFix(w,k,v){
  let best=null,bd=AIM;   // null = nikdo v kuželu
  for(const o of w.karts){
    if(o===k||o.out||Math.abs(o.y-k.y)>3.5)continue;
    const d=Math.hypot(o.x-k.x,o.z-k.z);if(d<2||d>70)continue;
    const t=d/v,diff=angDiff(k.yaw,Math.atan2(o.x+o.vx*t-k.x,o.z+o.vz*t-k.z));
    if(Math.abs(diff)<bd){bd=Math.abs(diff);best=diff;}
  }
  return best;
}
// los z dárku: klubíčko (1 nebo 3 náboje), šlehačka (past za auto), lízátkový štít
function giftRoll(A){
  const r=A.rnd();
  return r<.26?[3,1]:r<.42?[3,3]:r<.53?[2,1]:r<.64?[4,1]:[5+Math.floor((r-.64)/.06),1];
}
// zásah: ochrana, štít (aktivní i v ruce), jinak balónek dolů
function pop(w,attacker,victim,spin=.32){
  if(victim.out||victim.immune>0)return false;
  if(victim.shield>0){victim.shield=0;victim.immune=.6;return false;}
  if(victim.item===4){victim.item=0;victim.immune=.6;return false;}
  burst(w.arena,victim,0xff85bf,5);
  victim.immune=IMMUNE;victim.spinT=spin;victim.vx*=.35;victim.vz*=.35;
  if(attacker&&attacker!==victim){attacker.hits++;attacker.flash=.65;}
  if(!--victim.lives){if(w.arena.mode==='balloons')w.arena.slow=.36;victim.out=true;victim.respawn=2;victim.outTime=w.race.t;victim.vx=victim.vz=victim.vf=0;victim.item=0;victim.itemT=0;victim.charges=0;victim.shield=0;}
  return true;
}
// použití drženého předmětu
function useItem(w,k){
  const A=w.arena,E=w.items.ents,it=k.item,fx=Math.sin(k.yaw),fz=Math.cos(k.yaw);
  if(!it)return;
  if(it===5||it===7){blast(w,{...k,owner:k.id,weapon:it},pop);k.item=0;}
  else if(it===10){
    E.push({type:'mine',weapon:it,owner:k.id,x:k.x-fx*3,y:k.y,z:k.z-fz*3,life:2});k.item=0;
  }else if(missile(it)){
    const v=BALL_V+Math.max(0,k.vf),a=k.yaw+(aimFix(w,k,v)??0),ax=Math.sin(a),az=Math.cos(a);   // letí rovně, jen malé přimíření
    E.push({id:A.nextId++,type:'ball',weapon:it,x:k.x+ax*2.6,y:k.y,z:k.z+az*2.6,vx:ax*v,vz:az*v,vy:0,sp:v,life:BALL_LIFE,owner:k.id,arm:.3,bounces:0,s:NaN,d:0});
    k.charges=(k.charges||1)-1;if(k.charges<=0){k.item=0;k.charges=0;}
  }else if(it===2){
    E.push({id:A.nextId++,type:'pud',x:k.x-fx*3,y:k.y,z:k.z-fz*3,vx:0,vz:0,vy:0,sp:0,life:PUD_LIFE,owner:k.id,arm:.8,bounces:0,s:NaN,d:0});
    k.item=0;
  }else if(it===4){k.shield=SHIELD_T;k.item=0;}
  k.itemAge=0;
}
// dárky, losování, použití, střely a pasti (každý krok)
function shootStep(w){
  const A=w.arena,K=w.karts,P=A.plan,I=w.items;
  for(const b of I.boxes)if(b.t>0)b.t-=STEP;
  for(const k of K){
    if(k.shield>0)k.shield-=STEP;
    if(k.out||k.falling>0)continue;
    k.itemAge=(k.itemAge||0)+STEP;
    if(k.itemT>0&&(k.itemT-=STEP)<=0){[k.item,k.charges]=giftRoll(A);k.itemAge=0;}
    if(!k.item&&!(k.itemT>0))for(const b of I.boxes){
      if(b.t>0||Math.abs(b.y-k.y)>2.5||Math.hypot(b.x-k.x,b.z-k.z)>GIFT_R)continue;
      b.t=GIFT_BACK;k.itemT=.6;break;
    }
    const c=w.ctl[k.id],want=w.auto[k.id]?k.wantUse:(!!c.item&&!k.useHeld);
    k.useHeld=!!c.item;k.wantUse=false;
    if(want&&k.item&&!(k.spinT>0))useItem(w,k);
  }
  for(let n=I.ents.length-1;n>=0;n--){
    const e=I.ents[n];let gone=(e.life-=STEP)<=0;
    if(e.type==='mine'){if(gone){blast(w,e,pop);I.ents.splice(n,1);}continue;}
    if(e.arm>0)e.arm-=STEP;
    if(!gone&&e.type==='ball'){
      // klubíčko letí rovně (bez navádění), odráží se od zdí
      e.x+=e.vx*STEP;e.z+=e.vz*STEP;
      const vx0=e.vx,vz0=e.vz;machineWalls(w,e,.6);P.walls(e,.6);
      if(Math.abs(vx0-e.vx)+Math.abs(vz0-e.vz)>1){e.bounces++;const l=Math.hypot(e.vx,e.vz)||1;e.vx*=e.sp/l;e.vz*=e.sp/l;}
      P.floor(e.x,e.y+1.1,e.z,0,Q);
      if(Q.y<e.y-1.2){e.vy-=32*STEP;e.y+=e.vy*STEP;if(e.y<=Q.y){e.y=Q.y;e.vy=0;}}   // spadlo z plošiny
      else{e.y=Q.y;e.vy=0;}
      if(e.bounces>4)gone=true;
    }
    if(!gone)for(const k of K){
      if(k.out||k.falling>0||k.dodge||e.pierced?.includes(k.id)||(e.arm>0&&k.id===e.owner)||Math.abs(k.y-e.y)>2.2)continue;
      if(Math.hypot(k.x-e.x,k.z-e.z)<(e.type==='pud'?2.3:e.weapon===9?3.6:2)){
        projectileHit(w,e,k,pop);
        if(e.weapon===9){(e.pierced??=[]).push(k.id);continue;}
        gone=true;break;
      }
    }
    if(gone)I.ents.splice(n,1);
  }
}
const plans=new Map();
export function planOf(def){
  if(!plans.has(def.id))plans.set(def.id,makePlan(def.spec()));
  return plans.get(def.id);
}
// rozměr arény pro minimapu a kameru: [x0, x1, z0, z1]
export function bounds(P){
  const L=P.limit;return L.r?[-L.r,L.r,-L.r,L.r]:[-L.w/2,L.w/2,-L.d/2,L.d/2];
}
function settle(w,k){
  const P=w.arena.plan;
  machineWalls(w,k,1.16,w.T);
  P.walls(k,1.16,w.T);
  const y=k.y;
  P.floor(k.x,k.ground?y:Math.max(k.py,y),k.z,k.ground?.6:0,k);
  platform(w,k,y);
  if(k.ground&&y-k.y>.65&&!k.ride){k.ground=false;k.vy=k.gvy||0;k.y=y;return;}   // sjel z hrany: letí dál rychlostí, kterou stoupal
  if(!k.ground && (y>k.y || k.vy>0)){k.y=y;return;}
  if(!k.ground)k.landV=Math.max(0,-k.vy);
  if(k.ground)k.gvy=clamp((k.y-y)/STEP,-30,30);
  k.ground=true;k.vy=0;
}
function spawn(w,k){
  const P=w.arena.plan,list=P.spawns,slot=list[(k.id+w.arena.shift+(k.lifeN||0)*3)%list.length];
  const [x,z]=slot;
  Object.assign(k,{way:null,blocked:0,backoff:0,x,z,yaw:Math.atan2(-x,-z),ground:true,
    contactT:0,kickSide:0,kickLong:0,hitV:0,lives:3,vx:0,vz:0,vy:0,vf:0,recoil:0,boostT:0,spinT:0,out:false,reload:0,flash:0,retreatT:0,aimT:0,gvy:0,flipT:0});
  P.floor(x,-1e3,z,0,k);k.y=Math.max(k.y,P.base?P.base(x,z):0);
  k.px=k.x;k.py=k.y;k.pz=k.z;k.pyaw=k.yaw;
}
export function enterArena(w,mode){
  const R=w.race,def=w.track.def,P=planOf(def);
  const seed=w.opts.seed||1;
  w.arena={mode,plan:P,factory:def===FACTORY,owner:-1,shift:seed%8,seconds:mode==='balloons'?120:90,lock:0,
    gems:P.gems(),devices:P.devices(),crown:P.crown};
  w.devices=w.arena.devices;
  if(SHOOT(mode)){   // dárky leží na místech krystalů (po celé aréně, i na patrech)
    Object.assign(w.arena,{rnd:mulberry32(seed*977+13),nextId:1});
    Object.assign(w.items,{boxes:P.gems().map(g=>({x:g.x,y:g.y,z:g.z,t:0})),ents:[],fish:[]});
  }
  w.track.isArena=true;w.track.plan=P;
  w.track.ground=(x,y,z,up,out)=>P.floor(x,y,z,up,out);
  w.track.walls=(k,T)=>{P.walls(k,T.radius);return 0;};
  advanceDevices(w.devices,0,0);
  w.karts.forEach((k,i)=>{
    Object.assign(k,{hits:0,heldTime:0,immune:0,reload:0,outTime:0,score:0,respawn:0,flash:0,lifeN:0,item:0,itemT:0,charges:0,shield:0,itemAge:0});
    spawn(w,k);
    R.info[i].pos=i+1;
  });
  initBattle(w);machinesFor(w);advanceMachines(w);
}
export function target(w,k,skip=-1){
  const A=w.arena;
  const goal=battleTarget(w,k);if(goal)return goal;
  if(A.mode==='king')return A.owner===k.id?null:A.owner<0?A.crown:w.karts[A.owner];
  let best=Infinity,chosen=null;
  if(SHOOT(A.mode)&&!k.item&&!(k.shield>0)){   // bez předmětu: nejbližší dárek (při losování nic)
    if(k.itemT>0)return null;
    for(const b of w.items.boxes){
      if(b.t>0)continue;
      const d=Math.hypot(b.x-k.x,b.z-k.z,1.6*(b.y-k.y));
      if(d<best){best=d;chosen=b;}
    }
    return chosen;
  }
  for(const o of ['gems','heist'].includes(A.mode)?A.gems:w.karts){
    if(A.mode==='heist'&&distance(o,A.bank)<8&&Math.abs(o.y-A.bank.y)<3)continue;
    if(o===k||o.out||o.wait>0||(o.id===skip&&o.id!==undefined))continue;
    const d=Math.hypot(o.x-k.x,o.z-k.z,1.6*(o.y-k.y))/(o.value||1)+(o.immune>0?24:0);
    const cost=w.auto[k.id]&&k.role===2&&o.y<k.y-3?d*.72:d;
    if(cost<best){best=cost;chosen=o;}
  }
  return chosen||(A.mode==='heist'?A.bank:null);
}
// Počítačový soupeř: míří na cíl s předstihem; zblízka nekrouží, ale odjede si do odstupu a najede rovně
// s výpadem. Když dlouho nikoho netrefí, zkusí jiného soupeře. Povaha jezdce (w.ai) mění rychlost a předstih.
function bot(w,k,c){
  const A=w.arena,D=w.ai[k.id]||{skill:w.opts.skill??.55,rnd:()=>.5};
  const skill=D.skill??.55;
  k.ignoreT=Math.max(0,(k.ignoreT||0)-STEP);k.retreatT=Math.max(0,(k.retreatT||0)-STEP);
  let x=0,z=0,y=0,o=null;
  if(A.owner===k.id){
    const a=Math.atan2(k.x,k.z)+.68;
    const r=68+28*Math.sin(w.time*.55+k.id);
    x=r*Math.sin(a);z=r*Math.cos(a);
  }else{
    o=target(w,k,k.ignoreT>0?k.ignore:-1);
    if(o){
      // se střelou míří tam, kde soupeř bude, až k němu klubíčko doletí
      const lead=SHOOT(A.mode)&&missile(k.item)&&o.lives!==undefined?Math.hypot(o.x-k.x,o.z-k.z)/(BALL_V+Math.max(0,k.vf)):(k.role===2?.55:.14)+.16*skill;
      y=o.y;x=o.x+(o.vx||0)*lead;z=o.z+(o.vz||0)*lead;
    }
  }
  const duel=o&&o.lives!==undefined&&A.mode!=='gems';
  // pronásledování bez úspěchu: po 7 s (u slabších dřív) cíl na chvíli vynechá
  if(duel){
    if(k.aim!==o.id){k.aim=o.id;k.aimT=0;k.aimHits=k.hits;}
    k.aimT+=STEP;
    if(k.hits!==k.aimHits){k.aimT=0;k.aimHits=k.hits;k.retreatT=Math.max(k.retreatT,1.8+1.4*(1-skill));}   // po zásahu oddech (zápas nemá skončit za pár sekund)
    if(k.aimT>5+3*skill){k.ignore=o.id;k.ignoreT=6;k.aimT=0;}
  }else k.aim=-1;
  const dist=o?Math.hypot(x-k.x,z-k.z):99;
  const shoot=SHOOT(A.mode),armed=shoot&&missile(k.item),ram=!shoot||k.shield>0;
  // zblízka a do strany: odjet do odstupu (cíl je uvnitř zatáčecího kruhu, kroužením se netrefí);
  // se střelou drží odstup vždycky – do soupeře nenajíždí
  if(duel&&!k.retreatT&&(armed?dist<13:dist<9&&Math.abs(angDiff(k.yaw,Math.atan2(x-k.x,z-k.z)))>.75))k.retreatT=.8+.4*D.rnd();
  if(shoot&&k.item){   // rozhodnutí o předmětu
    const fix=missile(k.item)?aimFix(w,k,BALL_V+Math.max(0,k.vf)):null;   // střílí, jen když soupeř je v kuželu přimíření
    if([5,7].includes(k.item)&&(dist<13||k.itemAge>7))k.wantUse=true;
    else if(k.item===10&&(dist<18||k.itemAge>5))k.wantUse=true;
    else if(missile(k.item)&&duel&&!(o.immune>0)&&fix!==null&&dist>5&&dist<50&&Math.abs(o.y-k.y)<3&&k.itemAge>.25)k.wantUse=true;
    else if(k.item===2&&(w.karts.some(q=>q!==k&&!q.out&&Math.hypot(q.x-k.x,q.z-k.z)<22&&Math.abs(angDiff(k.yaw,Math.atan2(q.x-k.x,q.z-k.z)))>2.2)||k.itemAge>6))k.wantUse=true;
    else if(k.item===4&&(w.items.ents.some(e=>e.type==='ball'&&e.owner!==k.id&&Math.hypot(e.x-k.x,e.z-k.z)<20)||k.itemAge>7))k.wantUse=true;
  }
  if(k.retreatT>0&&o){
    const a=Math.atan2(k.x-o.x,k.z-o.z)+(k.id%2?.5:-.5);
    x=o.x+26*Math.sin(a);z=o.z+26*Math.cos(a);y=k.y;
    const B=bounds(A.plan);x=clamp(x,B[0]*.8,B[1]*.8);z=clamp(z,B[2]*.8,B[3]*.8);
  }
  {
    c.brake=0;
    // Když se dvojice točí na místě nebo jezdec tlačí do zdi, získá
    // couvnutím prostor pro nový rozjezd. Různé intervaly rozbijí symetrii.
    k.blocked=Math.hypot(k.vx,k.vz)<2&&!k.spinT?k.blocked+STEP:0;
    if(k.blocked>.65+.07*k.id){k.backoff=.53+.03*k.id;k.blocked=0;}
    if(k.backoff>0){
      k.backoff-=STEP;k.way=null;c.gas=0;c.brake=1;c.item=c.drift=false;
      c.steer=k.id%2?.62:-.62;return;
    }
    if(!k.way||(w.tick+k.id*3)%18===0)k.way=A.plan.waypoint(k,{x,y,z});
    x=k.way.x;z=k.way.z;
  }
  let dir=Math.atan2(x-k.x,z-k.z);
  const err=angDiff(k.yaw,dir);
  c.steer=clamp(-err*2,-1,1);
  c.gas=Math.abs(err)>1.1?.13:.62+.34*skill;
  c.drift=Math.abs(err)>.58;
  if(Math.abs(err)>.58)c.gas=Math.abs(err)>1.2?.08:.46;
  if(A.mode==='hill'&&o&&dist<3&&Math.abs(o.y-k.y)<3&&!A.challenged){c.gas=0;c.brake=k.vf>2?.7:0;c.item=false;return;}
  if(k.role===3&&k.item===2&&A.plan.decks.length&&k.deck>=0&&k.itemAge>1)k.wantUse=true;
  const direct=k.way.i===undefined;   // výpad jen na přímé cestě k cíli (ne cestou k rampě)
  c.item=shoot?(!k.item&&!(k.itemT>0)&&o&&!duel&&direct&&Math.abs(err)<.2&&dist>30)||(ram&&k.shield>0&&duel&&direct&&Math.abs(err)<.3&&dist<20)   // výpad: k dalekému dárku, se štítem do soupeře
    :!k.retreatT&&direct&&Math.abs(err)<.3&&dist<(k.role===0?32:26)&&(duel?dist>5:dist>12);
  if(duel&&direct&&dist<7&&Math.abs(err)>1&&Math.abs(err)<2&&k.role===0&&!shoot){c.drift=true;c.item=true;}
  if(k.role===3&&A.mode==='heist'&&duel&&dist>25&&distance(k,A.bank)<12){c.item=false;c.gas=0;c.brake=k.vf>2?.6:0;}
  if(A.mode==='last'&&radius(A,k)>A.ring*.7)c.item=false;
  if(A.mode==='smash'&&duel&&direct&&dist<24&&Math.abs(err)<.31)c.item=true;

}
// Asistence hráče (držení na trati): hledá zeď, ohradu nebo bok rampy na dráze před autem (1 s jízdy, nejvýš 30 m,
// po metrech; sonda sleduje povrch jako auto) a vrací jemné řízení od ní: čím blíž, tím víc.
const PROBE={x:0,y:0,z:0,vx:0,vz:0,hitV:0},FLOOR={};
export const EASY_TURN=.6;   // citlivé zatáčení: plné zatočení už při této výchylce páčky
function avoid(w,k){
  const P=w.arena.plan,look=Math.min(30,Math.max(k.vf,k.ground&&(w.ctl[k.id].gas>0||k.autoGas)?5:0));
  if(look<2)return 0;
  const fx=Math.sin(k.yaw),fz=Math.cos(k.yaw);
  let y=k.y;
  for(let d=1;d<=look;d++){
    const x=k.x+fx*d,z=k.z+fz*d;
    y=P.floor(x,y,z,1,FLOOR).y;Object.assign(PROBE,{x,y,z,vx:0,vz:0});P.walls(PROBE,1.45);
    const nx=PROBE.x-x,nz=PROBE.z-z;
    if(!nx&&!nz)continue;
    const side=nz*fx-nx*fz;   // > 0: zeď odsouvá sondu doprava (kladné řízení = doprava)
    // V koutě dvě překážky střídají normálu. Při popojíždění dokonči
    // začaté vytočení, aby se řízení mezi nimi nepřeklápělo každý krok.
    if(d<=3&&Math.abs(k.steer)>.4&&!w.ctl[k.id].steer)return Math.sign(k.steer)*.8;
    return (Math.abs(side)>1e-3?Math.sign(side):k.steer>=0?1:-1)*Math.min(.8,.2+.8*(1-d/look));
  }
  return 0;
}
function drive(w,k,c){
  if(k.out){
    if((w.arena.mode==='blitz'||w.arena.mode==='smash'&&k.lives) && (k.respawn-=STEP)<=0){
      const lives=k.lives;k.lifeN++;spawn(w,k);k.immune=2;
      if(w.arena.mode==='smash'){
        const A=w.arena,list=A.gems.filter(g=>radius(A,g)<A.ring*.85);
        const g=list[(k.id+k.lifeN)%list.length]||A.crown;
        k.lives=lives;k.px=k.x=g.x;k.py=k.y=g.y;k.pz=k.z=g.z;k.yaw=k.pyaw=Math.atan2(-g.x,-g.z);
      }
    }
    return;
  }
  if(w.auto[k.id])bot(w,k,c);
  if(k.falling>0){
    k.falling-=STEP;
    if(k.falling<=0){
      const p=k.hole;
      k.x=p.x;k.z=p.z+Math.sign(p.z||1)*(p.depth/2+3);k.y=p.y0;
      k.px=k.x;k.py=k.y;k.pz=k.z;k.ground=true;k.immune=1;k.slowIce=p.kind==='ice'?1.3:0;
    }
    return;
  }
  // asistence hráče: citlivé zatáčení a odklon od zdi (vstup c se nemění, platí pro jeden krok)
  let steer=c.steer;
  if(!w.auto[k.id]){
    if(k.easyTurn)steer=clamp(steer/EASY_TURN,-1,1);
    if(k.assist)steer=clamp(steer+avoid(w,k),-1,1);
  }
  k.px=k.x;k.py=k.y;k.pz=k.z;k.pyaw=k.yaw;fadeHit(k,STEP);
  for(const key of ['dash','dodge','msgT','slowIce','smashT','recoil','reload','immune','flash','boostT','spinT'])k[key]=Math.max(0,k[key]-STEP);
  k.landV*=.95;
  const side=c.item&&c.drift&&Math.abs(c.steer)>.45;
  if(side&&!k.reload&&!k.spinT&&k.ground){
    const v=-Math.sign(c.steer)*26;
    k.vx+=v*Math.cos(k.yaw);k.vz-=v*Math.sin(k.yaw);k.dash=.32;k.dodge=.16;k.reload=1.6;k.recoil=.32;
    if(!w.auto[k.id])k.useHeld=true;
    burst(w.arena,k,0x68eeff);
  }
  if(c.item&&!k.reload&&!k.spinT&&!(SHOOT(w.arena.mode)&&(k.item||k.itemT>0||k.useHeld))){k.boostT=.52;k.reload=2.4;
    const o=target(w,k);
    if(o && Math.hypot(o.x-k.x,o.z-k.z)<30){
      const diff=angDiff(k.yaw,Math.atan2(o.x-k.x,o.z-k.z));
      if(Math.abs(diff)<.4)k.yaw+=diff*.8;
    }}
  if(c.item&&w.track.def.id==='zelatinovy-flipr')for(const p of w.devices){
    if(p.kind==='flipper'&&distance(p,k)<30&&!p.manual&&k.z< -72)p.manual=.48;
  }
  k.steer=steer;k.drift=c.drift?Math.sign(steer):0;
  k.yaw-=steer*k.spec.turn*STEP*(c.drift?3.75:2.48)*(k.spinT?.2:1);
  const gas=(k.autoGas&&!c.brake?1:c.gas)*(k.slowIce?.42:1);
  const S=SURF[k.ground?k.surf||0:0];
  if(c.brake>.5)k.boostT=0;
  const fx=Math.sin(k.yaw),fz=Math.cos(k.yaw),forward=k.vx*fx+k.vz*fz;
  const braking=!k.spinT&&!k.boostT&&c.brake>0;
  const coast=!k.spinT&&!k.boostT&&!braking&&!gas;
  const carrier=w.arena.mode==='potato'&&w.arena.bomb===k.id;
  const speed=(k.spinT?0:k.boostT?48:gas*(24+w.cls*10/3)*(w.arena.owner===k.id?.85:1)*S.speed)*(carrier?1.05:1);   // třída: 24–34 m/s
  const f=1-Math.exp(-STEP*(k.bumpT||k.flipT?1.7:k.recoil?2:k.boostT?13:c.drift?4.6*k.spec.grip:7*k.spec.launch)*(k.ground?Math.max(.3,S.grip):.12));
  // svah: z kopce rychleji, do kopce pomaleji (normála povrchu míří z kopce)
  const gx=k.ground?SLOPE_G*(k.nx||0):0,gz=k.ground?SLOPE_G*(k.nz||0):0;
  // Boční skluz se tlumí samostatně. Brzda ani puštění plynu nesmějí
  // přitáhnout podélnou rychlost během několika snímků ke zpátečce.
  if(braking||coast){
    let next=forward;
    if(k.ground){
      if(braking)next=brakeSpeed(forward,c.brake,S.grip,w.T,STEP);
      else next=Math.abs(forward)<.12?0:forward*Math.exp(-w.T.coast*STEP);
    }
    const lateral=(k.vx*fz-k.vz*fx)*(1-f);
    k.vx=fx*next+fz*lateral+gx*STEP;
    k.vz=fz*next-fx*lateral+gz*STEP;
  }else{
    k.vx+=(fx*speed+gx-k.vx)*f;k.vz+=(fz*speed+gz-k.vz)*f;
  }
  k.vf=k.vx*Math.sin(k.yaw)+k.vz*Math.cos(k.yaw);
  k.x+=k.vx*STEP;k.z+=k.vz*STEP;
  const P=w.arena.plan;
  if(k.ground&&(k.deck??-1)<0){   // zóna na zemi: pás posouvá auto, jamka ho přenese jinam
    const q=P.zoneAt(k.x,k.z);
    if(q?.warp){Object.assign(k,{x:q.warp[0],z:q.warp[1],vx:0,vz:0,way:null});P.floor(k.x,-1e3,k.z,0,k);k.immune=Math.max(k.immune,1.5);k.flash=.5;}
    else{const fl=P.flowAt(k.x,k.z);if(fl){k.x+=fl[0]*STEP;k.z+=fl[1]*STEP;}}
  }
  if(!k.ground){k.vy-=32*STEP;k.y+=k.vy*STEP;}
  settle(w,k);
  interact(w.devices,k,STEP,true);
  touchMachines(w,k);
}
function contact(w,a,b){
  const A=w.arena,dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
  if(d>=2.65||a.falling>0||b.falling>0||a.out||b.out||Math.abs(a.y-b.y)>2.25)return;
  const nx=d?dx/d:1,nz=d?dz/d:0,p=(2.65-d)*.5;
  a.x-=nx*p;a.z-=nz*p;b.x+=nx*p;b.z+=nz*p;
  const va=nx*a.vx+nz*a.vz,vb=-nx*b.vx-nz*b.vz;
  const impulse=bumpPair(a,b,nx,nz,va+vb,.58);
  const duration=Math.min(.22,impulse*.014);
  a.recoil=Math.max(a.recoil,duration);b.recoil=Math.max(b.recoil,duration);
  battleHit(w,a,b,nx,nz,va,vb);
  if(A.mode==='king'){
    if(A.lock<=0 && (A.owner===a.id||A.owner===b.id) && va+vb>KING_V){   // korunu sebere jen opravdový náraz
      A.owner=A.owner===a.id?b.id:a.id;A.lock=2.6;
    }
  }else if(SHOOT(A.mode)){
    // náraz balónky nebere; jen auto s aktivním štítem srazí soupeře, kterého se dotkne
    for(const [x,y] of [[a,b],[b,a]])if(x.shield>0&&!(y.immune>0)){if(pop(w,x,y))x.shield=0;}
  }
}
export function arenaStep(w){
  const R=w.race,A=w.arena,K=w.karts;
  if(R.phase==='done')return;
  w.tick++;R.t=w.time-3;
  if(R.t<=0){if(R.t===0)R.phase='race';return;}
  R.phase='race';A.lock-=STEP;
  advanceDevices(w.devices,R.t,STEP);
  advanceMachines(w);
  if(A.mode==='gems'||A.mode==='heist')for(const o of A.gems)o.wait=Math.max(0,o.wait-STEP);
  for(const k of K)drive(w,k,w.ctl[k.id]);
  for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++)contact(w,K[i],K[j]);
  if(SHOOT(A.mode))shootStep(w);
  for(const k of K){
    if(k.out||k.falling>0)continue;
    settle(w,k);
    if(A.mode==='gems')for(const o of A.gems){
      if(!o.wait && Math.abs(k.y-o.y)<3 && Math.hypot(k.x-o.x,k.z-o.z)<3.3){
        k.score+=o.value;o.wait=o.value===3?12:6;k.flash=.55;
      }
    }
    if(A.mode==='king'&&A.owner<0&&k.ground&&Math.abs(k.y-A.crown.y)<1.5&&Math.hypot(k.x-A.crown.x,k.z-A.crown.z)<4){A.owner=k.id;A.lock=1.65;}
    if(A.owner===k.id)k.heldTime+=STEP;
  }
  objectives(w);
  const cmp=(i,j)=>{
    const a=K[i],b=K[j];
    if(A.mode==='hill')return b.heldTime-a.heldTime;
    if(A.mode==='smash')return b.lives-a.lives||b.hits-a.hits||a.damage-b.damage||b.outTime-a.outTime;
    if(A.mode==='gems'||A.mode==='heist')return b.score-a.score;
    if(A.mode==='blitz')return b.hits-a.hits||b.lives-a.lives;
    return A.mode==='king'?b.heldTime-a.heldTime:b.lives-a.lives||b.outTime-a.outTime||b.hits-a.hits;
  };
  R.order.sort(cmp);
  // Na vyřazení končí posledním autem, nebo když vypadnou všichni hráči (nemusí pak dlouho jen přihlížet).
  const humansOut=w.humans>0&&w.humans<K.length&&K.slice(0,w.humans).every(k=>k.out&&(A.mode!=='smash'||!k.lives));
  const done=R.t>=A.seconds||(knockout(A.mode) && (K.filter(k=>k.lives>0).length<=1||humansOut));
  // při shodě dělené místo (na začátku jsou všichni první, ne předposlední)
  R.order.forEach((i,j)=>{
    const r=R.info[i];r.pos=j&&!cmp(R.order[j-1],i)?R.info[R.order[j-1]].pos:j+1;
    if(done)Object.assign(r,{place:r.pos,fin:true,time:R.t});
  });
  if(done){R.phase='done';R.finished=K.length;}
}
