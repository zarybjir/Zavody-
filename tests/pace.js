// node tests/pace.js [počet startů na trať] — stejné starty v obou modelech.
// node tests/pace.js --extended — 46 jízd Svižného modelu na devíti tratích.
// Hráčské vstupy generuje aiDrive. Auto má běžný motor hráče, soupeři dohánění.
// Vzdálenost je prostorová, takže i vůz na vedlejší cestě se může počítat.
import { World } from '../js/sim/world.js';
import { aiDrive, makeDriver } from '../js/sim/ai.js';
import { longCourse } from '../js/sim/long-course.js';
import { Track } from '../js/sim/track.js';
import { raceTune } from '../js/sim/tune.js';
import { STEP } from '../js/core/loop.js';

const extended = process.argv[2] === '--extended';
const count = extended ? 6 : Number(process.argv[2] || 6);
const extra = ['karamelove-terasy','cokoladova-spirala','malinovy-motyl','cukrova-hora'];
const tracks = ['zkusebni','piskotova-louka','pernikove-mestecko','bonbonove-mesto','cokoladovy-kanon'];
console.log('trat,model,seed,cas_s,sam_pct,nejdelsi_s,zasahy,misto');
for (const name of extended ? tracks.concat(extra) : tracks) {
  const additional = extra.includes(name);
  const base = (await import('../tracks/' + name + '.js')).default;
  for (const model of extended ? ['sport'] : ['classic','sport']) {
    const def = longCourse(base, model), track = new Track(def);
    for (let seed=additional?7:1; seed<=(additional?10:count); seed++) {
      const rivals = Array.from({length:7}, (_,i)=>1+(i+seed)%10);
      const cars = [0,...rivals.map(d=>d>=8 ? d-2 : (d+1)%6)];
      const w = new World(def,8,raceTune(model),1,{track,cars,ai:7,race:true,laps:3,items:2,fish:true,seed});
      w.ai[0] = makeDriver(seed*97+5,.55);
      const k = w.karts[0], opponents = w.karts.slice(1), result = w.race.info[0];
      let total=0, alone=0, gap=0, longest=0;
      while (!result.fin && w.time<500) {
        aiDrive(w,0);
        w.step();
        if (w.tick%12 || w.time<3) continue;
        total++;
        if (opponents.some(o=>Math.hypot(o.x-k.x,o.y-k.y,o.z-k.z)<20)) gap=0;
        else { alone++; longest=Math.max(longest,++gap); }
      }
      if (!result.fin) throw Error(name+' '+model+' '+seed+' nedojel');
      console.log([name,model,seed,result.time.toFixed(1),Math.round(100*alone/total),
        (longest*12*STEP).toFixed(1),k.hits,result.place].join(','));
    }
  }
}
