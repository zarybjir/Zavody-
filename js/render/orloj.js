// Závodní mechanismy: stav z téhož kódu jako fyzika, i při vypnutých ambientních efektech.
import * as THREE from 'three';
import {compileOrloj,mechanismState,rotorAngle} from '../sim/orloj.js';
import {mergeParts} from './merge.js';
import {orlojMaterials} from './orloj-textures.js';
const COPPER=0xb36a37,BRASS=0xf2bc62,DARK=0x663d2e,CREAM=0xffe6ad,GREEN=0x75dfaa,RED=0xef5640,AMBER=0xffc64d;
function builder(low){
 const parts=[],color=new THREE.Color(),seg=low?12:24;
 const add=(g,c,x=0,y=0,z=0)=>{g.translate(x,y,z);color.set(c);
  const a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3)color.toArray(a,i);g.setAttribute('color',new THREE.BufferAttribute(a,3));parts.push({geo:g,k:0});};
 const box=(w,h,d,c,x,y,z,rz=0)=>add(new THREE.BoxGeometry(w,h,d).rotateZ(rz),c,x,y,z);
 const cyl=(r1,r2,h,c,x,y,z)=>add(new THREE.CylinderGeometry(r1,r2,h,seg),c,x,y,z);
 const torus=(r,t,c,x,y,z)=>add(new THREE.TorusGeometry(r,t,low?5:8,seg),c,x,y,z);
 const mesh=()=>{const g=mergeParts(parts,0xffffff);for(const p of parts)p.geo.dispose();parts.length=0;return new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}));};
 return {add,box,cyl,torus,mesh};
}
function strip(r,from,to,left,right,lift){
 const pos=[],idx=[],uv=[],n=Math.ceil((to-from)/2);
 for(let i=0;i<=n;i++){
  const s=from+(to-from)*i/n,hw=r.hw[r.index(s)];
  for(const d of [left(hw),right(hw)]){const p=r.at(s,d,{});pos.push(p.x,p.y+lift,p.z);uv.push(s/3,d/3);}
  if(i){const a=i*2;idx.push(a-2,a,a-1,a-1,a,a+1);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
function frameAt(root,r,s){
 const p=r.at(s,0,{}),g=new THREE.Group();g.position.set(p.x,p.y,p.z);g.rotation.y=p.yaw;root.add(g);return g;
}
function statusLamp(parent,x,y,z){
 const m=new THREE.Mesh(new THREE.SphereGeometry(.55,10,7),new THREE.MeshBasicMaterial({color:GREEN}));m.position.set(x,y,z);parent.add(m);return m;
}
function gantry(root,r,s,low){
 const g=frameAt(root,r,s),b=builder(low),hw=r.hw[r.index(s)]+.7;
 for(const x of [-hw,hw]){b.box(.65,5.6,.65,COPPER,x,2.8,0);b.box(1.05,.48,1.05,BRASS,x,.28,0);}
 b.box(2*hw+1.4,.62,.9,DARK,0,5.6,0);b.box(4.5,.85,.85,BRASS,0,5.9,0);
 g.add(b.mesh());return statusLamp(g,0,5.9,-.54);
}
function gear(low,r,teeth){
 const b=builder(low);b.torus(r*.78,r*.11,BRASS,0,0,0);
 for(let i=0;i<teeth;i++){const a=i*2*Math.PI/teeth;b.box(r*.32,r*.19,r*.18,i%2?COPPER:BRASS,Math.cos(a)*r*.9,Math.sin(a)*r*.9,0,a);}
 for(let i=0;i<6;i++){const a=i*Math.PI/3;b.box(r*1.6,r*.11,r*.12,DARK,0,0,0,a);}
 b.add(new THREE.CylinderGeometry(r*.24,r*.24,r*.34,low?12:20).rotateX(Math.PI/2),BRASS);
 return b.mesh();
}
function centralMachine(root,track,z,low){
 const toward=z.ribbon.at((z.from+z.to)/2,0,{});
 // V nové víceúrovňové síti nesmí strojovna stát v horním průjezdu.
 const options=[[102,37],[112,32],[105,10],[120,43],[85,0],[125,12]].map(([x,z])=>({x,z,d:track.scenery.dAt(x,z)}));
 const p=options.sort((a,b)=>b.d-a.d)[0];
 const g=new THREE.Group();g.position.set(p.x,Math.max(track.lakeY??-10,track.terrainH(p.x,p.z))-1,p.z);g.rotation.y=Math.atan2(toward.x-p.x,toward.z-p.z);root.add(g);
 const b=builder(low);
 // Strojovna jako vysoká silueta nad nádrží, viditelná ze spodní i horní trasy.
 b.cyl(10,12,3,DARK,0,1.5,0);b.cyl(8.6,9.3,5,COPPER,0,5.5,0);
 b.cyl(7.5,8.5,11,CREAM,0,13.4,0);b.cyl(9,8.5,1.5,BRASS,0,19.5,0);
 b.cyl(4,7.6,6,COPPER,0,23,0);b.cyl(.7,4,4,DARK,0,28,0);b.cyl(5.5,5.5,1.3,BRASS,0,25.8,0);
 for(let j=0;j<12;j++){const a=j*Math.PI/6;b.box(.58,8,.65,DARK,8.35*Math.cos(a),13,8.35*Math.sin(a),0);}
 b.torus(5.3,.32,BRASS,0,22,6.1);
 for(const x of [-7,7]){b.cyl(1.3,1.6,20,DARK,x,10,-3);b.cyl(1.8,1.8,1.2,BRASS,x,19,-3);b.cyl(1.2,1.5,4,COPPER,x,22,-3);}
 for(let j=0;j<4;j++)b.box(1.8,.42,1.3,DARK,0,9+j*2.7,8);
 b.add(new THREE.CylinderGeometry(.8,.8,17,12).rotateZ(Math.PI/2),COPPER,0,7,9);
 g.add(b.mesh());
 const large=gear(low,8.1,18),small=gear(low,4.0,12);large.position.set(-2.2,19,8.8);small.position.set(8.8,12,7.8);g.add(large,small);
 const clock=statusLamp(g,0,29.8,0);clock.scale.setScalar(2.5);
 const face=builder(low);face.add(new THREE.CylinderGeometry(4.5,4.5,.4,low?24:48).rotateX(Math.PI/2),CREAM,0,0,0);
 face.torus(4.55,.18,DARK,0,0,.24);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;face.box(.18,i%3===0?.85:.48,.16,DARK,Math.sin(a)*3.95,Math.cos(a)*3.95,.28,-a);}
 const dial=face.mesh();dial.position.set(0,24,7.8);g.add(dial);
 const needle=builder(low);needle.box(.27,3.8,.22,RED,0,1.6,0);needle.cyl(.36,.36,.25,BRASS,0,0,0);
 const hand=needle.mesh();hand.position.set(0,24,8.25);g.add(hand);
 return {update:t=>{large.rotation.z=t*Math.PI/12;small.rotation.z=-t*Math.PI/6;hand.rotation.z=-t*Math.PI/12;const state=mechanismState(z,t);clock.material.color.set(state.warning?AMBER:state.amount>.05?RED:GREEN);},group:g};
}
export function buildOrloj(root,track,quality){
 const machine=compileOrloj(track);if(!machine)return ()=>{};
 const low=quality==='low',updates=[],first=root.children.length,mats=orlojMaterials(quality,['detail','caramel','tread']);
 mats.detail.vertexColors=true;mats.detail.color.set(0xffffff);
 mats.caramel.transparent=true;mats.caramel.opacity=.8;mats.caramel.depthWrite=false;mats.caramel.polygonOffset=true;mats.caramel.polygonOffsetFactor=-2;
 mats.tread.polygonOffset=true;mats.tread.polygonOffsetFactor=-2;
 for(const z of machine.zones){
  const r=z.ribbon;
  const entry=gantry(root,r,z.from-5,low);
  const approach=z.rib==='main'?null:gantry(root,track.main,r.ms0-28,low);
  const signal=state=>{const color=state.warning?AMBER:(z.kind==='belt'?state.dir<0:state.amount>.05)?RED:GREEN;entry.material.color.set(color);approach?.material.color.set(color);};
  if(z.kind==='sluice'){
   const water=new THREE.Mesh(strip(r,z.from,z.to,h=>-h+.18,h=>h-.18,.13),mats.caramel);
   water.renderOrder=2;root.add(water);
   const machinery=centralMachine(root,track,z,low);
   // Viditelná stavidla mimo jízdní pás, pohyb shodný s množstvím karamelu.
   const gates=[];
   for(const s of [z.from+8,z.to-8]){
    const g=frameAt(root,r,s),b=builder(low),hw=r.hw[r.index(s)]+1.6;
    for(const x of [-hw,hw]){b.box(1.5,5,1.8,COPPER,x,2.5,0);b.box(2,.6,2,BRASS,x,5,0);}
    b.box(2*hw+1,1.1,1.2,DARK,0,6.1,0);g.add(b.mesh());
    const valve=new THREE.Mesh(new THREE.BoxGeometry(2.6,1.5,.8),new THREE.MeshLambertMaterial({color:BRASS}));valve.position.set(-hw,3,0);g.add(valve);gates.push(valve);
   }
   updates.push(t=>{const state=mechanismState(z,t,machine.period);signal(state);water.visible=state.amount>.015;water.material.opacity=.35+.55*state.amount;water.material.map.offset.set(t*.035,t*.08);for(const m of gates)m.position.y=3+2*state.amount;machinery.update(t);});
  }else if(z.kind==='belt'){
   const deck=new THREE.Mesh(strip(r,z.from,z.to,h=>-h+.2,h=>h-.2,.065),mats.tread);root.add(deck);
   const n=Math.ceil((z.to-z.from)/6),arrows=new THREE.InstancedMesh(new THREE.ConeGeometry(.65,1.65,3).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:GREEN}),n*3);
   arrows.frustumCulled=false;root.add(arrows);const dummy=new THREE.Object3D();
   // Posun symbolů vyjadřuje skutečný směr pásu; při změně směru se na výstrahu zastaví.
   updates.push(t=>{const state=mechanismState(z,t,machine.period);signal(state);arrows.material.color.set(state.dir>0?GREEN:state.dir<0?RED:AMBER);
    const length=z.to-z.from,offset=state.dir===0?0:((t*3*state.dir)%6+6)%6;let i=0;
    for(let j=0;j<n;j++){const s=z.from+((j*length/n+offset)%length);
     for(const d of [-2.7,0,2.7]){const p=r.at(s,d,{});dummy.position.set(p.x,p.y+.13,p.z);dummy.rotation.set(0,p.yaw+(state.dir<0?Math.PI:0),0);dummy.scale.set(1,.12,1);dummy.updateMatrix();arrows.setMatrixAt(i++,dummy.matrix);}}
    arrows.instanceMatrix.needsUpdate=true;
   });
  }else if(z.kind==='rotor'){
   const mid=(z.from+z.to)/2,radius=(z.to-z.from)/2,segments=low?32:64,positions=[],colors=[],indices=[],polar=[];
   // Rotační deska sleduje skutečný povrch pásu (klopení a výška). Otáčí se kresba
   // i směrová síla, nikoli výška vozovky. Okraj zůstává bezpečně průjezdný.
   const c=new THREE.Color();
   for(let i=0;i<segments;i++){
    const a=2*Math.PI*i/segments,b=2*Math.PI*(i+1)/segments;
    for(const [rad,ang] of [[0,a],[radius,a],[radius,b]]){
     polar.push([rad,ang]);positions.push(0,0,0);c.set(i%4<2?0xa86638:0xe9b86c);colors.push(c.r,c.g,c.b);
    }
   }
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
   const texUV=[];for(const [rad,a] of polar)texUV.push(rad*Math.cos(a)/3,rad*Math.sin(a)/3);
   geo.setAttribute('uv',new THREE.Float32BufferAttribute(texUV,2));
   const diskMat=mats.detail.clone();diskMat.userData.ownedTextures=mats.detail.userData.ownedTextures;diskMat.polygonOffset=true;diskMat.polygonOffsetFactor=-3;
   const disk=new THREE.Mesh(geo,diskMat);disk.frustumCulled=false;root.add(disk);
   const p=r.at(mid,0,{}),arch=frameAt(root,r,mid,low),b=builder(low),hw=r.hw[r.index(mid)]+1.6;
   // Dvě masivní věže po stranách a rozměrný orloj přes závodní koridor.
   for(const x of [-hw,hw]){
    b.box(2.5,12,4.2,DARK,x,6,0);b.box(3.2,1.2,5.0,BRASS,x,11.5,0);
    b.cyl(1.35,1.65,4,COPPER,x,14,0);b.cyl(.15,1.7,3,BRASS,x,17,0);
    for(const y of [2,5,8])b.box(2.7,.35,4.4,BRASS,x,y,0);
   }
   b.box(2*hw+2.5,1.5,3.0,COPPER,0,11,0);b.box(2*hw+2.8,.35,3.4,BRASS,0,12,0);
   for(let i=-4;i<=4;i++)b.box(2.6,.6,2.1,BRASS,i*3,12.4,0);
   arch.add(b.mesh());
   const wheel=gear(low,5.8,20);wheel.position.set(0,15,2);arch.add(wheel);
   const wheel2=gear(low,4.0,14);wheel2.position.set(8.7,13,2);arch.add(wheel2);
   const lamp=statusLamp(arch,0,9.7,-1.7);
   updates.push(t=>{const state=mechanismState(z,t,machine.period),angle=rotorAngle(z,t,machine.period);signal(state);
    lamp.material.color.set(state.warning?AMBER:state.dir>0?GREEN:RED);wheel.rotation.z=angle;wheel2.rotation.z=-angle*1.45;
    const attr=geo.attributes.position;
    for(let i=0;i<polar.length;i++){const [rad,a]=polar[i],q=r.at(mid+rad*Math.cos(a-angle),rad*Math.sin(a-angle),{});attr.setXYZ(i,q.x,q.y+.12,q.z);}
    attr.needsUpdate=true;geo.computeVertexNormals();
   });
  }else{
   const sides=[];
   for(const side of [-1,1]){
    const floor=new THREE.Mesh(strip(r,z.from,z.to,h=>side<0?-h+.25:3,h=>side<0?-3:h-.25,.07),new THREE.MeshLambertMaterial({color:0xe9b46b,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));root.add(floor);
    const heads=[],b=builder(low);
    for(let s=z.from+5;s<z.to;s+=9){
     const g=frameAt(root,r,s),hw=r.hw[r.index(s)],x=-side*(hw+1.2),cx=-side*(hw+3)/2,w=hw-3;
     b.box(.65,6,.9,COPPER,x,3,0);b.box(Math.abs(x-cx)+w*.6,.65,1.25,DARK,(x+cx)/2,5.85,0);g.add(b.mesh());
     const head=new THREE.Mesh(new THREE.BoxGeometry(w,1.0,7.8),new THREE.MeshLambertMaterial({color:BRASS}));head.position.set(cx,4.7,0);g.add(head);heads.push(head);
    }
    sides.push({side,floor,heads});
   }
   updates.push(t=>{const state=mechanismState(z,t,machine.period);signal(state);for(const s of sides){const down=s.side===state.side?state.amount:0;s.floor.material.color.set(down>.05?RED:state.warning&&s.side===state.side?AMBER:CREAM);for(const h of s.heads){h.position.y=4.7-3.0*down;h.material.color.set(down>.05?RED:BRASS);}}});
  }
 }
 // Původní barevné složené mechanismy získají UV a detail nýtovaných plátů.
 for(const node of root.children.slice(first))node.traverse(n=>{
  if(!n.isMesh||!n.material.vertexColors||n.geometry.attributes.uv||n.isInstancedMesh)return;
  const p=n.geometry.attributes.position,normal=n.geometry.attributes.normal,uv=[];
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
   if(Math.abs(ny)>.6)uv.push(x/2.5,z/2.5);else if(Math.abs(nx)>Math.abs(nz))uv.push(z/2.5,y/2.5);else uv.push(x/2.5,y/2.5);
  }
  n.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));n.material.dispose();n.material=mats.detail;
 });
 const used=new Set();for(const node of root.children.slice(first))node.traverse(n=>{if(n.isMesh)used.add(n.material);});
 for(const m of Object.values(mats))if(!used.has(m)){for(const t of m.userData.ownedTextures||[])if(![...used].some(x=>x.userData.ownedTextures?.includes(t)))t.dispose();m.dispose();}
 let last=NaN;const update=t=>{if(t===last)return;last=t;for(const fn of updates)fn(t);};update(0);return update;
}
