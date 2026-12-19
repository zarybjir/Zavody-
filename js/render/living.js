import { project, finishMaterial } from './workshop-surfaces.js';
// Tematické atrakce na již existujících kopcích, drobné efekty mimo vozovku.
// Každá statická část je jedna sloučená síť. Animace jednou za snímek, ne za kameru.
import * as THREE from 'three';
import {mergeParts} from './merge.js';
import {showOf,chooseAir,airPose,fountainPose,flagOffset} from './living-data.js';
const CREAM=0xffeed6,COCOA=0x875338,GOLD=0xf5c775;
function builder(low){
 const parts=[],color=new THREE.Color(),seg=low?10:20;
 const add=(g,c,x=0,y=0,z=0)=>{g.translate(x,y,z);color.set(c);
  const a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3)color.toArray(a,i);
  g.setAttribute('color',new THREE.BufferAttribute(a,3));parts.push({geo:g,k:0});};
 const box=(w,h,d,c,x,y,z,rz=0)=>add(new THREE.BoxGeometry(w,h,d).rotateZ(rz),c,x,y,z);
 const ball=(sx,sy,sz,c,x,y,z)=>add(new THREE.SphereGeometry(1,seg,low?5:9).scale(sx,sy,sz),c,x,y,z);
 const lathe=(p,c,x=0,y=0,z=0)=>add(new THREE.LatheGeometry(p.map(v=>new THREE.Vector2(...v)),seg),c,x,y,z);
 const ring=(r,w,c,x,y,z,flat=false)=>{const g=new THREE.TorusGeometry(r,w,low?4:6,seg);if(flat)g.rotateX(-Math.PI/2);add(g,c,x,y,z);};
 const rod=(a,b,r,c)=>{const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),dir=q.clone().sub(p);
  const g=new THREE.CylinderGeometry(r,r,dir.length(),6);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()));
  p.add(q).multiplyScalar(.5);add(g,c,p.x,p.y,p.z);};
 const mesh=()=>{const g=mergeParts(parts,0xffffff);for(const p of parts)p.geo.dispose();parts.length=0;
  return new THREE.Mesh(project(g,1.3),finishMaterial('glaze',low?'low':'high',.32));};
 return {add,box,ball,lathe,ring,rod,mesh};
}

function flag(group,x,y,z,color,phase){
 const g=new THREE.PlaneGeometry(.72,.40,7,3);g.translate(.36,-.20,0);
 const p=g.attributes.position;const rest=Float32Array.from(p.array);
 const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));m.position.set(x,y,z);group.add(m);
 return t=>{for(let i=0;i<p.count;i++)p.setZ(i,flagOffset(rest[i*3]/.72,rest[i*3+1]/.40,t,phase));p.needsUpdate=true;};
}

function rideModel(show,low){
 const {ride,colors}=show,[A,B,C]=colors,g=new THREE.Group(),b=builder(low),updates=[];
 // Lehká patka je zapuštěna do koruny původního kopce.
 b.lathe([[0,-.8],[.33,-.8],[.46,-.20],[1.24,-.20],[1.31,-.07],[1.31,.03],[0,.03]],COCOA);
 b.lathe([[1.28,-.13],[1.34,-.08],[1.34,-.01],[1.25,.04]],CREAM);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;b.ball(.095,.10,.095,i%2?A:B,Math.cos(a)*1.24,.06,Math.sin(a)*1.24);}
 for(const side of [-1,1]){
  const x=side*1.03,z=-.45;
  b.rod([x,.03,z],[x,1.05,z],.035,CREAM);b.ball(.07,.07,.07,GOLD,x,1.05,z);
  updates.push(flag(g,x,1.03,z,side>0?A:B,side));
 }
 if(ride==='wheel'){
  const cy=1.48;
  for(const z of [-.22,.22])for(const x of [-.72,.72])b.rod([x,.03,z],[0,cy,z],.09,COCOA);
  b.rod([0,cy,-.36],[0,cy,.36],.105,CREAM);g.add(b.mesh());
  const r=1.01;b.ring(r,.065,A,0,0,.12);b.ring(r,.065,B,0,0,-.12);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;b.rod([0,0,0],[r*Math.cos(a),r*Math.sin(a),0],.035,i%2?B:C);}
  b.ball(.18,.18,.22,GOLD,0,0,0);
  const rotor=b.mesh();rotor.position.y=cy;g.add(rotor);
  // Gondoly zůstávají svislé, mění jen svou polohu. Jedna instancovaná dávka.
  b.lathe([[0,-.18],[.12,-.18],[.178,-.06],[.178,0],[0,0]],A);
  b.ring(.163,.021,GOLD,0,0,0,true);
  for(const x of [-.11,.11])for(const z of [-.09,.09])b.rod([x,0,z],[x,.16,z],.013,CREAM);
  b.ball(.192,.078,.192,B,0,.189,0);
  b.ball(.039,.042,.039,GOLD,0,.27,0);
  const cabin=b.mesh(),cabins=new THREE.InstancedMesh(cabin.geometry,cabin.material,8);g.add(cabins);cabins.frustumCulled=false;
  const dummy=new THREE.Object3D();
  updates.push(t=>{const a=t*.22;rotor.rotation.z=a;
   for(let i=0;i<8;i++){const p=a+i*Math.PI/4;dummy.position.set(r*Math.cos(p),cy+r*Math.sin(p)-.14,0);dummy.updateMatrix();cabins.setMatrixAt(i,dummy.matrix);}
   cabins.instanceMatrix.needsUpdate=true;});
 }else if(ride==='carousel'){
  b.rod([0,0,0],[0,1.7,0],.12,COCOA);g.add(b.mesh());
  b.lathe([[0,.12],[1.12,.12],[1.12,.24],[0,.24]],A);
  b.lathe([[0,1.38],[1.23,1.38],[1.21,1.48],[.40,1.86],[0,1.95]],B);
  b.ring(1.16,.055,CREAM,0,1.43,0,true);b.ball(.13,.13,.13,A,0,2.0,0);
  for(let i=0;i<6;i++){const a=i*Math.PI/3,x=.76*Math.cos(a),z=.76*Math.sin(a);
   b.rod([x,.24,z],[x,1.42,z],.035,GOLD);
   b.ball(.19,.13,.21,i%2?A:C,x,.56,z);b.ball(.12,.17,.13,CREAM,x,.74,z);}
  const rotor=b.mesh();g.add(rotor);updates.push(t=>{rotor.rotation.y=t*.38;});
 }else if(ride==='fountain'){
  b.lathe([[0,.04],[1.12,.04],[1.15,.22],[.92,.28],[0,.28]],B);
  b.lathe([[0,.28],[.28,.28],[.20,.85],[.46,.86],[.48,1.02],[0,1.02]],COCOA);
  b.ring(1.04,.075,CREAM,0,.25,0,true);b.ring(.46,.052,CREAM,0,1.01,0,true);
  b.ball(.15,.16,.15,A,0,1.15,0);g.add(b.mesh());
  const n=low?12:24,m=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,5),new THREE.MeshPhongMaterial({color:A,specular:0xffe7c2,shininess:54}),n);
  m.frustumCulled=false;g.add(m);const dummy=new THREE.Object3D();
  updates.push(t=>{for(let i=0;i<n;i++){const p=fountainPose(i,n,t);dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.scale,p.scale*1.45,p.scale);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);}m.instanceMatrix.needsUpdate=true;});
 }else{
  b.lathe([[0,.04],[.7,.04],[.65,.18],[0,.18]],B);g.add(b.mesh());
  for(let i=0;i<6;i++){const a=i*Math.PI/3,x=.53*Math.cos(a),z=.53*Math.sin(a);
   if(ride==='crystal'){
    const h=.70+(i%3)*.25;b.add(new THREE.CylinderGeometry(.13,.22,h,5),i%2?A:C,x,.22+h/2,z);b.add(new THREE.ConeGeometry(.13,.34,5),B,x,.22+h+.17,z);
   }else{b.ball(.31,.22,.31,i%2?A:B,x,.48,z);b.ball(.19,.21,.19,C,x,.76,z);}
  }
  b.ball(.28,.28,.28,C,0,1.40,0);const rotor=b.mesh();g.add(rotor);
  updates.push(t=>{rotor.rotation.y=t*.29;rotor.position.y=.12+.08*Math.sin(t*1.5);});
 }
 return {group:g,update:t=>{for(const fn of updates)fn(t);}};
}

function airGeometry(type){
 if(type!=='butterfly')return type==='fluff'?new THREE.SphereGeometry(1,6,5):new THREE.OctahedronGeometry(1);
 // Silueta motýla se dvěma páry křídel; měřítko X simuluje mávání.
 const p=[],col=[],c=new THREE.Color();
 for(const side of [-1,1]){
  const a=[0,0,0],b=[side*.87,.10,.43],d=[side*.68,.13,-.45],e=[side*.25,.05,-.65];
  for(const [tri,color] of [[[a,b,d],0xffe6d3],[[a,d,e],0xffb3d0]]){
   c.set(color);for(const q of tri){p.push(...q);col.push(c.r,c.g,c.b);}
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();return g;
}
export function buildLiving(root,track,quality,anchors){
 const low=quality==='low',show=showOf(track.id),updates=[];
 for(const o of anchors){
  const m=rideModel(show,low),scale=o.s*.52;
  m.group.position.set(o.x,o.y+o.hh-.16,o.z);
  m.group.rotation.y=Math.atan2(-o.x,-o.z);m.group.scale.setScalar(scale);root.add(m.group);
  updates.push(m.update);
 }
 const air=chooseAir(track,low);
 if(air.length){
  const mat=new THREE.MeshBasicMaterial({vertexColors:show.air==='butterfly',side:THREE.DoubleSide});
  const m=new THREE.InstancedMesh(airGeometry(show.air),mat,air.length),dummy=new THREE.Object3D(),color=new THREE.Color();
  m.frustumCulled=false;root.add(m);
  for(let i=0;i<air.length;i++)m.setColorAt(i,color.set(show.colors[i%show.colors.length]));
  updates.push(t=>{for(let i=0;i<air.length;i++){
   const p=airPose(air[i],i,t,show.air),y=Math.max(p.y,track.terrainH(p.x,p.z)+.75);
   const s=show.air==='butterfly'?.34:show.air==='fluff'?.26:.15;
   dummy.position.set(p.x,y,p.z);dummy.rotation.set(.20,p.yaw,t*.55+i);dummy.scale.set(s*p.flap,s,s);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);
  }m.instanceMatrix.needsUpdate=true;});
 }
 let last=NaN;const update=t=>{if(last===t)return;last=t;for(const fn of updates)fn(t);};
 update(0);return update;
}
