// node tests/track-graphics.js — skutečná geometrická data všech tratí, bez WebGL
import assert from 'node:assert/strict';
import {Track} from '../js/sim/track.js';
import {chooseLakeSites} from '../js/render/lake-sites.js';
import {chooseRides,chooseAir} from '../js/render/living-data.js';
import {themeOf} from '../js/render/theme.js';
const ids=['zkusebni','piskotova-louka','cokoladovy-kanon','pernikove-mestecko','bonbonove-mesto','cukrova-vata','cokoladova-sopka','cukrova-hora','karamelove-terasy','malinovy-motyl'];
for(const id of ids){
 const {default:def}=await import('../tracks/'+id+'.js');
 const t=new Track(def),theme=themeOf(t);
 const sites=theme.lakeTex?chooseLakeSites(t,4):[];
 const low=theme.lakeTex?chooseLakeSites(t,2):[];
 const rides=chooseRides(t,false),air=chooseAir(t,false);
 assert.ok(sites.every(s=>s.points.every(p=>t.scenery.dAt(p[0],p[2])>15)),id+' kaskády');
 assert.ok(rides.every(o=>t.scenery.dAt(o.x,o.z)>=o.s+25),id+' atrakce');
 assert.ok(air.every(o=>t.scenery.dAt(o.x,o.z)>=15),id+' letící efekty');
 // kaskády u jezera musí vzniknout, pokud je jezero dost daleko od silnic (u Piškotové louky vede od verze 0.40 cesta těsně kolem jezírka)
 const half=t.size/2,room=t.lakeY!==null&&Array.from({length:Math.floor((t.size-32)/4)**2},(_,i)=>{const n=Math.floor((t.size-32)/4),x=-half+16+(i%n)*4,z=-half+16+Math.floor(i/n)*4;return t.terrainH(x,z)<t.lakeY-.9&&t.scenery.dAt(x,z)>15;}).some(Boolean);
 if(theme.lakeTex&&room)assert.ok(sites.length>0&&low.length>0,id+' má čokoládové jezero');
 assert.ok(sites.length<=4&&low.length<=2,id+' rozpočet kaskád');
 assert.equal(rides.length,2,id+' kotvy atrakcí');
 console.log(id,sites.length+'/'+low.length+' kaskád',rides.length+' atrakcí',air.length+' letících efektů');
}
