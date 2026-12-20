// Pouze Karamelové terasy: čitelné rozcestníky a karamelové pilíře pod lávkou.
// Kolizní data statických modelů generuje tools/solids.js.
import {surfaceMap} from './workshop-surfaces.js';
import * as THREE from 'three';
const ROUTES={hraz:{label:'STAVIDLO',color:0xc38a39},stola:{label:'PÁS',color:0x5c9b8c},sesup:{label:'SKOK',color:0xa66594}};
function signTexture(label,right){
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192;
 const c=canvas.getContext('2d');if(!c)return null;
 c.fillStyle='#fff0ce';c.fillRect(0,0,512,192);
 c.strokeStyle='#754629';c.lineWidth=12;c.strokeRect(8,8,496,176);
 c.fillStyle='#583321';c.font='bold 56px sans-serif';c.textAlign='center';c.textBaseline='middle';
 c.fillText(label, right?205:307,96);
 const x=right?410:102,d=right?1:-1;c.beginPath();c.moveTo(x-40*d,79);c.lineTo(x,79);c.lineTo(x,47);c.lineTo(x+65*d,96);c.lineTo(x,145);c.lineTo(x,113);c.lineTo(x-40*d,113);c.closePath();c.fill();
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;return map;
}
export function buildTerraceDecor(root,track){
 if(track.id!=='karamelove-terasy')return;
 const main=track.main;
 for(const r of track.branches){
  const route=ROUTES[r.name];if(!route)continue;
  const A=main.at(r.ms0+18,0,{}),B=r.at(18,0,{}),C=main.at(r.ms0-19,0,{});
  const right=(B.x-A.x)*(-Math.cos(A.yaw))+(B.z-A.z)*Math.sin(A.yaw)>0;
  let p=null;
  for(const back of [19,26,34])for(const extra of [4,7,10]){
   if(p)break;
   const s=r.ms0-back,i=main.index(s),q=main.at(s,(right?1:-1)*(main.hw[i]+extra),{});
   const ground={};track.ground(q.x,1e4,q.z,0,ground);
   if(ground.rib<0&&ground.ny>.72&&(track.lakeY===null||ground.y>track.lakeY+.5)&&track.scenery.dAt(q.x,q.z)>3)p={...q,y:ground.y};
  }
  if(!p)continue;
  const g=new THREE.Group();g.position.set(p.x,p.y,p.z);g.rotation.y=C.yaw+Math.PI;root.add(g);
  const postMat=new THREE.MeshLambertMaterial({map:surfaceMap('deck'),color:0x9b6036}),postGeo=new THREE.CylinderGeometry(.15,.19,4.0,8);
  for(const x of [-1.6,1.6]){const post=new THREE.Mesh(postGeo,postMat);post.position.set(x,2,0);g.add(post);}
  const panel=new THREE.Mesh(new THREE.BoxGeometry(4.5,1.65,.24),new THREE.MeshLambertMaterial({map:surfaceMap('panel'),color:route.color}));panel.position.y=3.45;g.add(panel);
  const map=signTexture(route.label,right);
  if(map){const mat=new THREE.MeshBasicMaterial({map});mat.userData.ownedTextures=[map];const m=new THREE.Mesh(new THREE.PlaneGeometry(4.25,1.44),mat);m.position.set(0,3.45,.13);g.add(m);}
  else {const m=new THREE.Mesh(new THREE.ConeGeometry(.42,.85,3),new THREE.MeshBasicMaterial({color:0xfff0ce}));m.rotation.z=right?-Math.PI/2:Math.PI/2;m.position.set(0,3.45,.25);g.add(m);}
 }
 // Pilíře sahají zespodu desky až do dna nádrže. Jen pod existující mostní plochou.
 const placements=[];
 // Horní viadukt: dvojice pilířů na okrajích. Podpěra nesmí stát v nižším jízdním pásu.
 for(const r of [track.main,...track.branches]){
  for(let s=12;s<r.len-12;s+=14){
   const i=r.index(s);if(!r.bridge[i]||r.gap[i])continue;
   for(const d of r===track.main?[-r.hw[i]+1.0,r.hw[i]-1.0]:[0]){
    const p=r.at(s,d,{}),bottom=track.terrainH(p.x,p.z)-.4,top=p.y-.65;
    // pod mostem může vést jiný pás i tatáž trať o patro níž: pilíř nesmí stát ve vozovce ani těsně u ní
    let blocked=false;
    for(const [ox,oz] of [[0,0],[3,0],[-3,0],[0,3],[0,-3]]){const below={};track.ground(p.x+ox,top-1.5,p.z+oz,0,below);if(below.rib>=0&&below.y<top-2)blocked=true;}
    if(blocked)continue;
    if(top-bottom>1)placements.push({p,bottom,top});
   }
  }
 }
 if(!placements.length)return;
 const dummy=new THREE.Object3D();
 // Soustružená patka a hlavice zůstávají uvnitř původního půdorysu.
 const profile=[[.95,-.5],[.95,-.43],[.91,-.412],[.89,-.39],[.82,-.37],
   [.72,.35],[.78,.38],[.81,.42],[.94,.45],[.94,.5]];
 const shaft=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),16);
 const uv=shaft.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*3,shaft.attributes.position.getY(i)+.5);
 const pillars=new THREE.InstancedMesh(shaft,new THREE.MeshLambertMaterial({map:surfaceMap('brick'),color:0xda9358}),placements.length);
 const collar=new THREE.LatheGeometry([[.68,-.5],[.89,-.5],[.935,-.31],[.935,.31],[.89,.5],[.68,.5]].map(([r,y])=>new THREE.Vector2(r,y)),16);
 const rings=new THREE.InstancedMesh(collar,new THREE.MeshLambertMaterial({map:surfaceMap('metal'),color:0xffda8c}),placements.length*3);
 pillars.name='Karamelové pilíře';
 // Rozteč spár podle výšky instance, jedna textura i pro velmi vysoké mosty.
 pillars.material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   #if defined(USE_INSTANCING) && defined(USE_MAP)
    vMapUv.y *= length(instanceMatrix[1].xyz) / 1.68;
   #endif
  `);
 };
 let j=0;
 placements.forEach(({p,bottom,top},i)=>{
  dummy.position.set(p.x,(top+bottom)/2,p.z);dummy.scale.set(1,top-bottom,1);dummy.updateMatrix();pillars.setMatrixAt(i,dummy.matrix);
  for(const t of [.18,.52,.86]){dummy.position.set(p.x,bottom+(top-bottom)*t,p.z);dummy.scale.set(1,Math.min(.38,(top-bottom)*.24),1);dummy.updateMatrix();rings.setMatrixAt(j++,dummy.matrix);}
 });
 pillars.computeBoundingSphere();rings.computeBoundingSphere();root.add(pillars,rings);
 // Světelná hrana odrazu a dopadová brána. Plochy nekryjí samotnou mezeru.
 const jump=track.branches.find(b=>b.name==='sesup');
 if(jump&&jump.gap0>=0){
  const marks=[];
  for(const s of [jump.gap0-11,jump.gap0-9,jump.gap1+2,jump.gap1+5,jump.gap1+8]){
   const hw=jump.hw[jump.index(s)];
   for(let d=-hw+1;d<hw-1;d+=2.0)marks.push({p:jump.at(s,d,{}),land:s>jump.gap1});
  }
  const mg=new THREE.BoxGeometry(1.7,.06,.65),mm=new THREE.MeshBasicMaterial({color:0xffffff});
  const mi=new THREE.InstancedMesh(mg,mm,marks.length),c=new THREE.Color();
  marks.forEach(({p,land},i)=>{dummy.position.set(p.x,p.y+.065,p.z);dummy.rotation.set(0,p.yaw,0);dummy.scale.set(1,1,1);dummy.updateMatrix();mi.setMatrixAt(i,dummy.matrix);mi.setColorAt(i,c.set(land?0x75dfaa:i%2?0xffd067:0xfff0ce));});
  mi.computeBoundingSphere();root.add(mi);
  const p=jump.at(jump.gap1+12,0,{}),hw=jump.hw[jump.index(jump.gap1+12)];
  const g=new THREE.Group();g.position.set(p.x,p.y,p.z);g.rotation.y=p.yaw;root.add(g);
  const mat=new THREE.MeshLambertMaterial({map:surfaceMap('deck'),color:0x9b6036}),geo=new THREE.CylinderGeometry(.42,.55,5,10);
  for(const x of [-hw-.8,hw+.8]){
   const post=new THREE.Mesh(geo,mat);post.position.set(x,2.5,0);g.add(post);
   const lamp=new THREE.Mesh(new THREE.SphereGeometry(.55,10,7),new THREE.MeshBasicMaterial({color:0x75dfaa}));lamp.position.set(x,5.25,0);g.add(lamp);
  }
 }
 const m=track.main,posts=[];
 for(let s=0;s<m.len;s+=5){const i=m.index(s);if(!m.bridge[i])continue;for(const side of [-1,1]){const p=m.at(s,side*(m.hw[i]+.3),{});if(!track.onOtherRoad(p.x,p.y,p.z,0))posts.push(p);}}   // v ústí odbočky sloupek nestojí
 if(posts.length){const arches=new THREE.InstancedMesh(new THREE.BoxGeometry(.4,2.1,.55),new THREE.MeshLambertMaterial({map:surfaceMap('wafer'),color:0xb87742}),posts.length);
 posts.forEach((p,i)=>{dummy.position.set(p.x,p.y+1.05,p.z);dummy.rotation.set(0,p.yaw,0);dummy.scale.set(1,1,1);dummy.updateMatrix();arches.setMatrixAt(i,dummy.matrix);});
 arches.computeBoundingSphere();root.add(arches);}

}
