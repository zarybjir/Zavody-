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
