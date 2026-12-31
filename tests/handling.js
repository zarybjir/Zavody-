import { test, ok, near, flatWorld } from './lib.js';
import { Settings } from '../js/core/settings.js';
import { Records } from '../js/core/records.js';
import { trialKey } from '../js/core/duchove.js';
import { STEP } from '../js/core/loop.js';
import { TUNE, raceTune } from '../js/sim/tune.js';
import { World } from '../js/sim/world.js';
import { draft } from '../js/sim/contact.js';
import { longCourse } from '../js/sim/long-course.js';
import { Track } from '../js/sim/track.js';
import { place } from '../js/sim/kart.js';
import base from '../tracks/zkusebni.js';

test('model: staré nastavení, přepnutí, oddělené rekordy a duchové', () => {
  const data = new Map(), store = {getItem: k => data.get(k), setItem: (k,v) => data.set(k,v)};
  const settings = {...Settings};
  ok(settings.load(store).handling === 'classic');
  settings.set('handling','sport');
  ok(settings.load(store).handling === 'sport');
  const records = new Records(store);
  const a = {track:base.id,course:'long',cls:1,humans:1}, b = {...a,handling:'sport'};
  records.finish(a,[{fin:true,best:92}]);
  records.finish(b,[{fin:true,best:84}]);
  near(records.get({...a,handling:'classic'}).best,92,'původní čas');
  near(records.get(b).best,84,'svižný čas');
  ok(records.completed === 1 && trialKey(a) === 'zkusebni/long/1' && trialKey(a) !== trialKey(b));
  ok(raceTune() === TUNE && !TUNE.sport);
});

function response(model, drift) {
  const w = flatWorld(), k = w.karts[0], c = w.ctl[0];
  w.T = raceTune(model); w.setClass(1);
  let prev = 0;
  for(let i=-960;i<120;i++){
    Object.assign(c,{gas:1,steer:i<0?0:i<60?1:-1,drift:drift && i>=0 && i<60});
    w.step();
    const heading = Math.atan2(k.vx,k.vz);
    if(i===59)ok(!!k.drift===drift && heading<-.25,'auto musí do zatáčky opravdu najet');
    if(i>=60 && heading>prev)return (i-60)*STEP;
    prev=heading;
  }
  throw Error('auto nereaguje na kontrařízení');
}

test('model: skutečný směr pohybu při kontrách a po uvolnění driftu', () => {
  for(const drift of [false,true]){
    const before=response('classic',drift), after=response('sport',drift);
    ok(after>.08 && after<before*.8, JSON.stringify({drift,before,after}));
  }
});

test('model: závětří překlene krátkou ztrátu stopy, brzda ho zruší', () => {
  const k={ground:true,rib:0,x:0,y:0,z:0,vf:24,vx:0,vz:24,yaw:0,spinT:-.001,boostT:0,draft:0,draftWait:0};
  const o={...k,id:1,z:16}, c={gas:1,brake:0};
  const step=()=>draft(k,[k,o],c,STEP,true);
  for(let i=0;i<80;i++)step();
  near(k.draft,1,'nabito');
  o.x=4;
  for(let i=0;i<10;i++)step();
  near(k.draft,1,'krátké vybočení');
  c.brake=1;step();near(k.draft,0,'brzda');
});

test('model: záznam dvou hráčů, soupeři, zásahy a vypnuté dohánění', () => {
  const def=longCourse(base,'sport'), track=new Track(def);
  const make=replay=>new World(def,4,raceTune('sport'),1,{track,ai:2,seed:7,items:2,race:true,catchup:false,record:!replay,replay});
  const a=make();
  for(let i=0;i<1800;i++){
    for(let j=0;j<2;j++)Object.assign(a.ctl[j],{gas:1,steer:Math.sin(i/90+j)*.45,drift:i>600&&i<700});
    a.step();
  }
  const b=make(a.rec);
  while(b.tick<a.tick)b.step();
  for(const k of b.karts)for(const key of ['x','z','yaw','dist','boostT'])near(k[key],a.karts[k.id][key],key);
  near(b.karts[2].spd,1.25*b.ai[2].top,'bez dohánění');
  const k=b.karts[0];
  Object.assign(k,{safeT:0,shield:0,item:0,vx:20});
  ok(b.items.hit(k,b.race));near(k.vx,11,'rychlost po zásahu');near(k.spinT,.7,'délka zásahu');
});

test('model: tři spojky navazují a lze je projet bez záchrany', async () => {
  for(const id of ['zkusebni','piskotova-louka','pernikove-mestecko']){
    const src=(await import('../tracks/'+id+'.js')).default;
    const original=longCourse(src), def=longCourse(src,'sport');
    ok(original!==def && longCourse(src,'classic')===original);
    const track=new Track(def), r=track.branches.find(b=>b.name==='spojka');
    const gain=r.ms1-r.ms0-r.len;
    ok(gain>40 && gain<90,id+' '+gain);
    const w=new World(def,1,raceTune('sport'),1,{track,ai:1,seed:1}), k=w.karts[0];
    w.ai[0].only=['spojka'];
    place(k,track,r.ms0-140,0);k.dist=r.ms0-140;
    let on=0;
    while(w.time<25 && k.prog<r.ms1+65){
      w.step();if(k.rib===r.id)on++;
      ok(k.resT<=0,id+' záchrana');
    }
    ok(on>120 && k.prog>=r.ms1+65,id+' průjezd');
  }
});

test('model: krátký drift nabije první turbo, ťuknutí ani brzdění nestačí', () => {
  function exit(model, ticks, brake=0) {
    const w=flatWorld(), k=w.karts[0], c=w.ctl[0];
    w.T=raceTune(model);w.setClass(1);c.gas=1;
    for(let i=0;i<960;i++)w.step();
    Object.assign(c,{drift:true,steer:.8,brake});
    for(let i=0;i<ticks;i++)w.step();
    Object.assign(c,{drift:false,steer:0,brake:0});w.step();
    return k.boostT;
  }
  ok(exit('sport',66)>0 && exit('classic',66)===0);
  ok(exit('sport',25)===0 && exit('sport',66,1)===0);
});

test('model: střed páčky, jemná korekce a ovladatelnost při turbu', () => {
  function angle(model,steer) {
    const w=flatWorld(), k=w.karts[0], c=w.ctl[0];
    w.T=raceTune(model);w.setClass(1);c.gas=1;k.boostT=12;
    for(let i=0;i<960;i++)w.step();
    c.steer=steer;
    for(let i=0;i<60;i++)w.step();
    return Math.abs(Math.atan2(k.vx,k.vz));
  }
  near(angle('sport',0),0,'rovně');
  const full=angle('sport',1);
  ok(full>angle('classic',1)*1.15 && angle('sport',.12)<full*.17);
});

test('model: esíčko, krátká kontra, přenos náboje a návrat na trať', () => {
  for (const model of ['classic', 'sport']) for (const sign of [-1, 1]) {
    const w=flatWorld({point:{w:120}}), k=w.karts[0], c=w.ctl[0];
    w.T=raceTune(model); w.setClass(1);
    function drive(ticks, steer, drift=true) {
      Object.assign(c, {gas:1, steer:sign*steer, drift});
      for(let i=0;i<ticks;i++)w.step();
    }
    drive(600,0,false);
    drive(95,1);
    ok(k.drift===sign && k.charge>w.T.mt1, 'první oblouk');
    drive(16,-1);
    ok(k.drift===sign, 'krátká kontra nesmí přehodit smyk');
    drive(20,1);
    drive(48,-.65);
    ok(k.drift===sign,'jemná kontra drží původní směr');
    drive(22,-1);
    if(model==='sport'){
      ok(k.drift===-sign && k.charge>0 && k.charge<w.T.mt1, JSON.stringify({d:k.drift,sign,c:k.charge,r:k.rib,x:k.x,t:k.counterT}));
      drive(1,0,false);
      ok(k.boostT<=0, 'za samotnou změnu směru není turbo');
    }else ok(k.drift===sign, 'původní model');
    place(k,w.track,200);
    ok(k.counterT===0 && !k.drift,'návrat na trať');
  }
});

test('model: skutečná změna směru při drženém driftu ve všech třídách', () => {
  for(let cls=0;cls<4;cls++){
    const w=flatWorld(), k=w.karts[0], c=w.ctl[0];
    w.T=raceTune('sport'); w.setClass(cls); c.gas=1;
    for(let i=0;i<960;i++)w.step();
    c.steer=1; c.drift=true;
    for(let i=0;i<60;i++)w.step();
    c.steer=-1;
    let prev=Math.atan2(k.vx,k.vz), first=0;
    for(let i=1;i<=55;i++){
      w.step();
      const direction=Math.atan2(k.vx,k.vz);
      if(!first && direction>prev)first=i;
      prev=direction;
    }
    ok(first>15 && first*STEP<.33 && k.drift===-1,'třída '+cls+' krok '+first);
  }
});

test('model: ovladač ohlásí připravené závětří jen jednou', async () => {
  const {Rumble}=await import('../js/input/rumble.js');
  const pulses=[], pad={index:0,vibrationActuator:{playEffect:(type,opts)=>{pulses.push(opts);}}};
  const k={ground:true,vf:26,surf:0,draft:0}, w={T:raceTune('sport'),auto:[false],karts:[k]};
  const r=new Rumble(), frame=t=>r.frame([pad],[{dev:'pad:0'}],'',w,t);
  frame(0); k.draft=1; frame(16); frame(33); frame(120);
  ok(pulses.length===1 && pulses[0].duration===55,'jeden pulz');
  k.draft=0; frame(160); k.draft=1; frame(920);
  ok(pulses.length===2,'nové nabití');
  w.T=TUNE; r.stop(); frame(1000);
  ok(pulses.length===2,'původní model beze změny');
});

test('model: překlápění driftu se zopakuje i ze záznamu', () => {
  const a=flatWorld({point:{w:120}}), b=flatWorld({point:{w:120}});
  a.T=raceTune('sport'); b.T=raceTune('sport'); a.setClass(1); b.setClass(1);
  a.rec=[]; b.replay=a.rec;
  let flipped=false;
  for(let i=0;i<850;i++){
    Object.assign(a.ctl[0],{gas:1,steer:i<600?0:i<680 ? .9 : -1,drift:i>=600 && i<770});
    a.step();b.step();
    const k=a.karts[0], other=b.karts[0];
    if(k.drift===-1)flipped=true;
    for(const key of ['x','z','yaw','drift','charge','boostT','counterT'])near(k[key],other[key],key);
  }
  ok(flipped,'v záznamu chybí druhý oblouk');
});

test('model: při dohánění zrychlí jen nejbližší pronásledovatel a v cíli pomoc skončí', () => {
  const track=new Track(base);
  const w=new World(base,4,raceTune('sport'),1,{track,ai:2,seed:3,race:true,catchup:true,laps:1});
  const [a,b,c,d]=w.karts;
  a.dist=300;b.dist=80;c.dist=220;d.dist=170;
  ok(w.pursuit(a.dist)===2);
  b.dist=215;ok(w.pursuit(a.dist)===-1,'souboj s druhým hráčem');
  b.dist=300;ok(w.pursuit(a.dist)===-1,'jízda s druhým hráčem');
  b.dist=80;d.dist=310;ok(w.pursuit(a.dist)===-1,'soupeř na dosah');
  d.dist=170;w.catchup=0;ok(w.pursuit(a.dist)===-1,'dohánění vypnuto');
  w.catchup=1;ok(w.pursuit(track.len-190)===-1,'před cílem');
  const normal=w.ai[2].top*1.25*(1+Math.tanh(80/75)*.13);
  w.step();near(c.spd,normal,'bez okamžitého bonusu');
  w.ai[2].chaseT=7;w.step();
  near(c.spd,normal*1.075,'omezená pomoc');
  near(d.spd,w.ai[3].top*1.25*(1+Math.tanh(130/75)*.13),'vzdálenější vůz');
  d.dist=307;w.step();
  near(c.spd,normal,'po návratu do souboje');
  near(w.ai[2].chaseT,0,'reset časovače');
});
