// node --no-warnings --loader ./tests/three-loader.js tests/cave-clearance.js
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildTrack} from '../js/render/trackmesh.js';
import {Track} from '../js/sim/track.js';
import {disposeVisual} from '../js/render/dispose.js';
import base from '../tracks/pendrekova-jeskyne.js';

// Svislý paprsek stačí porovnat s trojúhelníky ve stejné šestimetrové buňce.
function probe(group){
  const grid=new Map(), key=(x,z)=>Math.floor(x/6)*1000+Math.floor(z/6);
  const road=group.getObjectByName('Ametystové dno jeskyně');
  const solids=['Skalní podloží','Rubíny a tyrkysové krystaly','Klenba a skály'];
  const surfaces=new Set([road,...solids.map(name=>group.getObjectByName(name))]);
  group.updateMatrixWorld(true);
  const creatures=group.children.filter(m=>['Dračí tlama','Medúza z laguny'].includes(m.name));
  assert.equal(creatures.length,4);
  for(const m of creatures)surfaces.add(m);
  for(const m of group.children)if(m.name==="Lékořicové kapradí")surfaces.add(m);
  for(const mesh of group.children){
    assert.ok(mesh.material.map?.isTexture,mesh.name);
    const {index,attributes:{position,uv}}=mesh.geometry;
    for(let i=0;i<(index?.count??position.count);i+=3){
      const ids=[i,i+1,i+2].map(j=>index?index.getX(j):j);
      const [a,b,c]=ids.map(j=>new T.Vector3().fromBufferAttribute(position,j).applyMatrix4(mesh.matrixWorld));
      if(new T.Triangle(a,b,c).getArea()<1e-6)continue;
      const [u,v,w]=ids.map(j=>new T.Vector2().fromBufferAttribute(uv,j));
      assert.ok(Math.abs(v.sub(u).cross(w.sub(u)))>1e-10,'UV '+mesh.name);
      if(!surfaces.has(mesh))continue;
      const triangle={a,b,c,road:mesh===road};
      for(let x=Math.floor(Math.min(a.x,b.x,c.x)/6);x<=Math.max(a.x,b.x,c.x)/6;x++)
        for(let z=Math.floor(Math.min(a.z,b.z,c.z)/6);z<=Math.max(a.z,b.z,c.z)/6;z++){
          const cell=key(x*6,z*6);
          if(!grid.has(cell))grid.set(cell,[]);
          grid.get(cell).push(triangle);
        }
    }
  }
  const ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0)), hit=new T.Vector3();
  return ({x,y,z},road)=>{
    ray.origin.set(x,y+5,z);
    let offset=-Infinity;
    for(const t of grid.get(key(x,z))||[]){
      if(t.road===road && ray.intersectTriangle(t.a,t.b,t.c,false,hit))
        offset=Math.max(offset,hit.y-y);
    }
    return offset;
  };
}

for(const def of [base,base.extend()])for(const quality of ['low','medium','high']){
  const t=new Track(def), group=buildTrack(t,quality), height=probe(group);
  for(const r of t.ribs.filter(r=>!r.ramp)){
    for(let s=0;s<r.len;s++)for(const f of [-.88,-.65,0,.65,.88]){
      const p=r.at(s,r.hw[r.index(s)]*f,{});
      assert.ok(height(p,false)<=.12,'přesah do cesty '+r.id+' na '+s+' m');
    }
  }
  const p=group.getObjectByName('Šipky a startovní čára').geometry.attributes.position;
  for(let i=0;i<p.count;i+=6){
    const corners=[0,1,2,5].map(j=>new T.Vector3().fromBufferAttribute(p,i+j));
    const ys=corners.map(v=>v.y);
    if(Math.max(...ys)-Math.min(...ys)>1)continue; // svislé směrovky na stěnách
    for(const v of corners){
      const dy=height(v,true);
      assert.ok(dy>=-.18 && dy<=-.001,'značení mimo povrch '+i/6);
    }
  }
  disposeVisual(group);
  console.log(quality,Math.round(t.len),'m – UV, průjezd a značení OK');
}
