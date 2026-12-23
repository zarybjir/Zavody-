// node tests/auta.js – úchyty aut (js/render/kart-fit.js) proti skutečným sítím assets/models/vuz-*.glb:
// světla a kontrolky leží na zádi, kola se nezařezávají do korby ani od ní nestojí daleko, volant je nad kapotou, výfuk u zádi.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {FIT} from '../js/render/kart-fit.js';
import {CARSPEC} from '../js/sim/cars.js';
function mesh(file){
  const d=fs.readFileSync(file), n=d.readUInt32LE(12), j=JSON.parse(d.subarray(20,20+n)), b=d.subarray(28+n), pr=j.meshes[0].primitives[0];
  const acc=(k)=>{const a=j.accessors[k],v=j.bufferViews[a.bufferView];return [a,(v.byteOffset||0)+(a.byteOffset||0)];};
  const [pa,po]=acc(pr.attributes.POSITION),[ia,io]=acc(pr.indices), P=i=>[0,1,2].map(c=>b.readFloatLE(po+i*12+c*4)), tri=[];
  for(let i=0;i<ia.count;i+=3)tri.push([0,1,2].map(k=>P(ia.componentType===5123?b.readUInt16LE(io+(i+k)*2):b.readUInt32LE(io+(i+k)*4))));
  return {tri,min:pa.min,max:pa.max,bytes:d.length};
}
const sub=(a,b)=>a.map((v,i)=>v-b[i]), dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function ray(tri,o,d){ let best=Infinity; for(const [a,b,c] of tri){ const e=sub(b,a),f=sub(c,a),h=cross(d,f),det=dot(e,h); if(Math.abs(det)<1e-12)continue; const s=sub(o,a),u=dot(s,h)/det,q=cross(s,e),v=dot(d,q)/det,t=dot(f,q)/det; if(u>=0&&v>=0&&u+v<=1&&t>0)best=Math.min(best,t); } return best; }
let max=0;
for(let car=1;car<CARSPEC.length;car++){
  const f=FIT[car]; assert.ok(f,'auto '+car+' nemá úchyty');
  const m=mesh(new URL('../assets/models/'+f.model+'.glb',import.meta.url)), at=(x,y)=>-4+ray(m.tri,[x,y,-4],[0,0,1])+f.dz; max=Math.max(max,m.bytes);
  assert.ok(m.tri.length<=4000 && m.bytes<330000, f.model+' je příliš velký');
  assert.ok(Math.abs(m.min[1]-.2)<.01 && m.max[1]<1.45, f.model+' nesedí na podvozku');
  for(const s of [-1,1]){
    const [x,y,z]=f.brake, gap=at(s*x,y)-z; assert.ok(gap<.07 && gap>-.08, `${f.model}: brzdové světlo ${s} mimo záď o ${gap.toFixed(3)} m`);
    f.lamps.slice(1,4).forEach((z,i)=>{ const g=at(s*(f.lamps[4]+i*.103),f.lamps[0])-z; assert.ok(Math.abs(g)<.14, `${f.model}: kontrolka ${s*(i+1)} mimo záď o ${g.toFixed(3)} m`); });
    for(const [x,z] of [f.wheels.slice(0,2),f.wheels.slice(2)]){ const half=4-Math.min(...[.3,.4,.5,.6].map(y=>ray(m.tri,[s*4,y,z-f.dz],[-s,0,0]))), gap=x-.157-half; assert.ok(gap>-.16 && gap<.32, `${f.model}: kolo x ${x} z ${z}, mezera ${gap.toFixed(3)} m`); }
  }
  const top=(x,z)=>5-ray(m.tri,[x,5,z-f.dz],[0,-1,0]), [wy,wz,tilt]=f.wheel, end=[wy-.53*Math.sin(tilt),wz+.53*Math.cos(tilt)];
  assert.ok(wy>top(.013,wz)+.02 && wy<top(.013,wz)+.36, `${f.model}: volant ${wy.toFixed(2)}, kapota ${top(.013,wz).toFixed(2)}`);
  assert.ok(end[0]<top(.013,end[1])-.05, f.model+': konec sloupku volantu trčí z kapoty');
  const [mx,my,mz]=f.mast; assert.ok(top(mx,mz)-my>0 && top(mx,mz)-my<.1, f.model+': pata antény mimo korbu');
  for(const s of [-1,1]){ let near=9; for(const t of m.tri)for(const p of t)near=Math.min(near,Math.hypot(p[0]-s*f.jet[0],p[1]-f.jet[1],p[2]+f.dz-f.jet[2])); assert.ok(near<.16, `${f.model}: plamen ${s} je ${near.toFixed(2)} m od výfuku`); }
  const hole=5-ray(m.tri,[.013,5,f.driver+.1-f.dz],[0,-1,0]); assert.ok(hole<f.seat+.05, f.model+': jezdec nesedí v otvoru');
  assert.ok(Math.abs(f.jet[2]-(m.min[2]+f.dz))<.55 && f.jet[1]>m.min[1] && f.jet[1]<m.max[1], f.model+': výfuk mimo auto');
}
console.log('OK: úchyty deseti aut, největší model '+Math.round(max/1024)+' kB');
