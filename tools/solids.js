// Po změně modelů spusť node --experimental-loader ./tests/three-loader.js tools/solids.js
// Řez pevnými fasádami ve výšce auta. Simulace pak nepotřebuje Three.js ani načtenou scénu.
import * as T from 'three';
import {writeFileSync} from 'node:fs';
import {Track} from '../js/sim/track.js';
import {longCourse} from '../js/sim/long-course.js';
import {buildCourseLandmarks} from '../js/render/course-landmarks.js';
import {buildTerraceDecor} from '../js/render/terrace-decor.js';
import {buildMotylDecor} from '../js/render/motyl-decor.js';
import {buildOrlojTower} from '../js/render/orloj-vez.js';
import {buildZamek} from '../js/render/zamek.js';
import {buildHall as palace} from '../js/render/palac-hora.js';
import {buildHall as temple} from '../js/render/chram-sopka.js';
import {buildHall as pavilion} from '../js/render/pavilon-louka.js';
import {buildHall as factory} from '../js/render/tovarna-kanon.js';
import {buildSpiral} from '../js/render/spirala.js';

const halls={'cokoladova-spirala':buildSpiral,'karamelove-terasy':buildOrlojTower,
  'pernikove-mestecko':buildZamek,'cukrova-hora':palace,'cokoladova-sopka':temple,
  'piskotova-louka':pavilion,'cokoladovy-kanon':factory,'malinovy-motyl':buildMotylDecor};
function sections(track){
  const root=new T.Group(),cells=new Map(),unit=1.25;
  halls[track.id]?.(root,track,'low');
  buildTerraceDecor(root,track);
  buildCourseLandmarks(root,track,'low');
  root.updateMatrixWorld(true);
  function point(x,y,z,top){
    if(Math.max(Math.abs(x),Math.abs(z))>track.size/2-2)return;
    const h=track.terrainH(x,z);
    if(Math.abs(y-h-1)>.65||h<(track.lakeY??-1e4)-1)return;
    const i=Math.round(x/unit),j=Math.round(z/unit),key=i+','+j;
    const height=Math.min(16,Math.max(1,Math.round(top-h)));
    if(!cells.has(key)||cells.get(key)[2]<height)cells.set(key,[i,j,height]);
  }
  // Hrany téměř svislých ploch, včetně dlouhých stěn z pouhých dvou trojúhelníků.
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),normal=new T.Vector3();
  function face(){
    u.subVectors(b,a);v.subVectors(c,a);normal.crossVectors(u,v).normalize();
    if(Math.abs(normal.y)>.48)return;
    const top=Math.max(a.y,b.y,c.y),bottom=Math.min(a.y,b.y,c.y);
    if(top-bottom<.8)return;
    const n=Math.ceil(Math.max(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c))/.86);
    for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++)
      point(a.x+(i*u.x+j*v.x)/n,a.y+(i*u.y+j*v.y)/n,a.z+(i*u.z+j*v.z)/n,top);
  }
  root.traverse(o=>{
    if(!o.isMesh||o.material.transparent||!o.visible)return;
    const g=o.geometry,pos=g.attributes.position,index=g.index;
    const matrix=new T.Matrix4();
    for(let m=0;m<(o.isInstancedMesh?o.count:1);m++){
      if(o.isInstancedMesh){o.getMatrixAt(m,matrix);matrix.premultiply(o.matrixWorld);}
      else matrix.copy(o.matrixWorld);
      const read=(out,i)=>out.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(matrix);
      for(let i=0;i<(index||pos).count;i+=3){read(a,i);read(b,i+1);read(c,i+2);face();}
    }
  });
  // Žádný sloupek nesmí zasáhnout jízdní pás, nájezd ani spodní průjezd.
  for(const r of track.ribs)for(let k=0;k<r.n;k++){
    const x=r.px[k],z=r.pz[k],d=r.hw[k]+1.8;
    for(let i=Math.floor((x-d)/unit);i<=(x+d)/unit;i++)for(let j=Math.floor((z-d)/unit);j<=(z+d)/unit;j++){
      const key=i+','+j,p=cells.get(key);
      if(p&&Math.hypot(i*unit-x,j*unit-z)<d&&track.terrainH(i*unit,j*unit)+p[2]>=r.py[k]-.6)cells.delete(key);
    }
  }
  return [...cells.values()].sort((a,b)=>a[1]-b[1]||a[0]-b[0]).flat();
}
const data=[];
for(const id of [...Object.keys(halls),'bonbonove-mesto','cukrova-vata','zkusebni']){
  const def=(await import('../tracks/'+id+'.js')).default;
  for(const d of [def,longCourse(def)]){
    const t=new Track(d),values=sections(t),key=id+(d.extension?'+':'');
    console.log(key,values.length/3);
    if(values.length)data.push('  '+JSON.stringify(key)+':['+values.join(',')+']');
  }
}
writeFileSync('js/sim/solids-data.js','// Vytvořeno nástrojem tools/solids.js. Trojice x, z v krocích 1,25 m a výška v metrech.\nexport const solids={\n'+data.join(',\n')+'\n};\n');
