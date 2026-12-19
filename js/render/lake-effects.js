import * as THREE from 'three';
import {chooseLakeSites} from './lake-sites.js';

export function lakeEffects(group,track,theme,quality){
 const low=quality==='low',hot=track.def?.theme==='sopka';
 const sites=chooseLakeSites(track,low?2:4);
 if(!sites.length)return ()=>{};
 const Y=track.lakeY,flowColor=hot?0xe68c46:0xa3623b;
 // Sloučený pás kaskád s barevnými proužky, skutečný svah.
 const pos=[],rgb=[],c=new THREE.Color();
 for(const s of sites){
  const n=s.points.length;
  const point=(i,j)=>{
   const p=s.points[i],w=1.1*(.8+.2*Math.sin(i*.65));
   const x=p[0]-s.dz*w*j,z=p[2]+s.dx*w*j;
   return [x,Math.max(p[1],track.terrainH(x,z)+.23)+.06*(1-Math.abs(j)),z];
  };
  for(let i=0;i<n-1;i++)for(let j=0;j<4;j++){
   const a=j*.5-1,b=a+.5;
   c.set(flowColor).multiplyScalar(j===1?1.24:j===2?1.10:.82);
   for(const p of [point(i,a),point(i+1,a),point(i+1,b),point(i,a),point(i+1,b),point(i,b)]){
    pos.push(...p);rgb.push(c.r,c.g,c.b);
   }
  }
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));geo.computeVertexNormals();
 const flowMat=low?new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}):new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,specular:0xe4b48b,shininess:48});
 if(hot)flowMat.emissive.set(0xff5d0c);
 const flow=new THREE.Mesh(geo,flowMat);
 group.add(flow);
 const rocks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.76,1,1,6),new THREE.MeshLambertMaterial(),sites.length*6);
 const dummy=new THREE.Object3D();
 let r=0;
 for(const s of sites)for(const side of [-1,1]){
  const x=s.x-s.dz*side*1.75,z=s.z+s.dx*side*1.75;
  for(let j=0;j<3;j++){
   dummy.position.set(x,Y-.24+j*.19,z);dummy.rotation.set(0,side*.37,0);
   dummy.scale.set(.72-j*.12,.19,.61-j*.10);dummy.updateMatrix();
   rocks.setMatrixAt(r,dummy.matrix);rocks.setColorAt(r++,c.set(j%2?0xffdda3:0xbd834b));
  }
 }
 rocks.computeBoundingSphere();group.add(rocks);
 // Kapky i bubliny jsou jedna dávka, kruhy druhá.
 const n=low?3:7,nb=low?2:5;
 const drops=new THREE.InstancedMesh(new THREE.SphereGeometry(1,7,5),new THREE.MeshPhongMaterial({color:hot?0xffbd76:0xc58a5b,specular:0xffe6ce,shininess:75}),sites.length*(n+nb));
 const rings=new THREE.InstancedMesh(new THREE.RingGeometry(.86,1,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:hot?0xffce86:0xd9a36e,transparent:true,opacity:.48,depthWrite:false,side:THREE.DoubleSide}),sites.length*3);
 drops.frustumCulled=rings.frustumCulled=false;group.add(drops,rings);
 let lastTime=NaN;
 const update=t=>{
  if(t===lastTime)return;lastTime=t;
  let d=0,k=0;
  for(const s of sites){
   for(let j=0;j<n;j++){
    const q=(t*.42+j/n)%1,u=(1-q)*(s.points.length-1),i=Math.min(s.points.length-2,Math.floor(u)),a=s.points[i],b=s.points[i+1],w=u-i;
    const lateral=.58*Math.sin(j*2.7),x=a[0]+(b[0]-a[0])*w-s.dz*lateral,z=a[2]+(b[2]-a[2])*w+s.dx*lateral;
    dummy.position.set(x,Math.max(a[1]+(b[1]-a[1])*w,track.terrainH(x,z)+.23)+.14,z);
    dummy.rotation.set(0,0,0);dummy.scale.set(.13,.21,.13);dummy.updateMatrix();drops.setMatrixAt(d++,dummy.matrix);
   }
   for(let j=0;j<nb;j++){
    const q=(t*.5+j/nb)%1,a=j*2.39996,rr=.35+j*.21,r=.055+.20*Math.sin(Math.PI*q);
    dummy.position.set(s.x+Math.cos(a)*rr,Y+r*.28,s.z+Math.sin(a)*rr);
    dummy.scale.set(r,r,r);dummy.updateMatrix();drops.setMatrixAt(d++,dummy.matrix);
   }
   for(let j=0;j<3;j++){
    const q=(t*.35+j/3)%1,r=.28+q*1.7;
    dummy.position.set(s.x-s.dx*q*.65,Y+.045,s.z-s.dz*q*.65);
    dummy.scale.set(r,1,r);dummy.updateMatrix();rings.setMatrixAt(k++,dummy.matrix);
   }
  }
  drops.instanceMatrix.needsUpdate=rings.instanceMatrix.needsUpdate=true;
 };
 update(0);return update;
}
