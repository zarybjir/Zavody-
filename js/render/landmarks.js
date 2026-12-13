// Tematické kulisy pouze za hranicí terénu. Žádné kolize ani změny tratí.
// Jeden sloučený model na dominantu, bez externích souborů a bez vrhání stínů.
import * as THREE from 'three';
import { mergeParts } from './merge.js';

export const LANDMARKS = {
  zkusebni: 'cake', 'piskotova-louka': 'mill', 'cokoladovy-kanon': 'cascade',
  'pernikove-mestecko': 'castle', 'bonbonove-mesto': 'palace',
  'cukrova-vata': 'island', 'cokoladova-sopka': 'volcano', 'cukrova-hora': 'crystal',
};
const cream=0xffeed9,pink=0xf49cbe,mint=0x75d3b1,gold=0xf5c777,cocoa=0x855033,dark=0x553229;
const sweets=[pink,mint,0x82bce8,gold,0xb6a0e3];

function makeModel(kind, low) {
  const parts=[], color=new THREE.Color(), seg=low?10:18;
  function add(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
    color.set(c);const rgb=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3){rgb[i]=color.r;rgb[i+1]=color.g;rgb[i+2]=color.b;}
    g.setAttribute('color',new THREE.BufferAttribute(rgb,3));parts.push({geo:g,k:0});
  }
  const box=(w,h,d,c,x,y,z,rz=0,ry=0)=>add(new THREE.BoxGeometry(w,h,d),c,x,y,z,0,ry,rz);
  const ball=(sx,sy,sz,c,x,y,z)=>add(new THREE.SphereGeometry(1,seg,low?6:10).scale(sx,sy,sz),c,x,y,z);
  const lathe=(p,c,x=0,y=0,z=0)=>add(new THREE.LatheGeometry(p.map(v=>new THREE.Vector2(...v)),seg),c,x,y,z);
  const tube=(p,r,c)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(v=>new THREE.Vector3(...v))),low?12:24,r,6,false),c);
  function tier(r,h,c,y,x=0,z=0){
    lathe([[0,0],[r*.94,0],[r,.08],[r,h-.12],[r*.94,h],[0,h]],c,x,y,z);
    lathe([[r*.98,h*.40],[r*1.02,h*.45],[r*1.02,h*.55],[r*.98,h*.60]],cream,x,y,z);
    lathe([[r*.96,h-.24],[r*1.04,h-.19],[r*1.04,h-.05],[r*.92,h+.09],[0,h+.1]],pink,x,y,z);
  }
  function lolly(x,y,z,r,c){
    lathe([[.09,0],[.09,y]],cream,x,0,z);
    ball(r,r,r*.32,c,x,y,z);
    const p=[];for(let i=0;i<=32;i++){const t=i/32,a=t*Math.PI*5,r0=r*(.05+t*.72);p.push([x+r0*Math.cos(a),y+r0*Math.sin(a),z+r*.34]);}
    tube(p,r*.055,cream);
  }
  let animated=null;
  if(kind==='castle'||kind==='palace'){
    const city=kind==='palace';
    for(const [x,z,r,h] of [[0,0,1.35,4.7],[-2,-.25,.84,3.1],[2,-.25,.84,3.1]]){
      lathe([[0,0],[r,0],[r,h],[0,h]],city?0xc1a5e5:cocoa,x,0,z);
      for(let y=.8;y<h-.25;y+=1.05){
        lathe([[r,y],[r*1.035,y+.06],[r*1.035,y+.17],[r,y+.23]],cream,x,0,z);
        for(let j=0;j<6;j++){
          const a=j*Math.PI/3,px=x+Math.sin(a)*(r+.04),pz=z+Math.cos(a)*(r+.04);
          box(.39,.55,.09,cream,px,y+.48,pz,0,a);
          box(.27,.40,.10,0x80b9cd,x+Math.sin(a)*(r+.10),y+.48,z+Math.cos(a)*(r+.10),0,a);
        }
      }
      lathe([[r*1.10,h-.06],[r*1.1,h+.14],[r*.88,h+.37],[r*.45,h+1.1],[.08,h+1.6],[0,h+1.6]],city?mint:pink,x,0,z);
      ball(.24,.24,.24,gold,x,h+1.65,z);
    }
    box(2.4,.42,1.8,cream,0,.2,0);
  } else if(kind==='cascade'||kind==='volcano'){
    const hot=kind==='volcano';
    for(let i=0;i<4;i++){
      const r=2.6-i*.43,h=1.1+i*.92;
      lathe([[0,0],[r,0],[r,h-.18],[r*.95,h],[0,h]],i%2?cocoa:dark);
      lathe([[r,h-.42],[r*1.012,h-.36],[r*1.012,h-.20],[r,h-.15]],hot?0xe5a05e:gold);
    }
    const flow=hot?0xe69647:0xab6846;
    for(let j=0;j<3;j++){
      const x=(j-1)*.34;
      tube([[x,3.9,.8],[x,3.65,1.4],[x,2.9,1.78],[x,2.35,2.18],[x,1.4,2.48],[x,.18,2.9]],.20,flow);
    }
    ball(1.7,.16,.85,flow,0,.18,2.9);
    animated={type:'drops',color:hot?0xffc179:0xe9a778};
  } else if(kind==='mill'){
    tier(1.5,2.6,gold,0);
    lathe([[1.55,2.6],[1.55,2.78],[.7,3.6],[0,3.9]],pink);
    ball(.42,.42,.30,cream,0,2.6,1.5);
    animated={type:'mill'};
    lolly(-2.2,2.6,.1,.76,mint);lolly(2.2,3.0,.2,.81,0xe99ab9);
  } else if(kind==='island'){
    lathe([[0,-1.7],[.55,-1.3],[1.7,-.6],[2.5,0],[2.65,.25],[0,.25]],0xc3b7ea);
    for(let i=0;i<9;i++){
      const a=i*Math.PI*2/9;
      ball(.96,.55,.96,sweets[i%5],Math.cos(a)*1.75,.28,Math.sin(a)*1.75);
    }
    tier(1.25,1.3,0xeecce8,.45);tier(.75,.82,0xb8d8f6,1.75);
    ball(.4,.42,.4,gold,0,2.95,0);
    animated={type:'float'};
  } else if(kind==='crystal'){
    lathe([[0,0],[2.4,0],[2.2,.36],[0,.48]],cream);
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7,r=i===0?0:1.55,h=i===0?4.7:2.5+(i%3)*.65,x=Math.cos(a)*r,z=Math.sin(a)*r;
      const g=new THREE.CylinderGeometry(.34,.62,h*.73,5);
      add(g,i%2?0xa9d7f0:0xc9bbf0,x,h*.365,z);
      add(new THREE.ConeGeometry(.34,h*.27,5),0xf5f7ff,x,h*.865,z);
    }
  } else {
    tier(2.45,1.5,gold,0);tier(1.75,1.35,cocoa,1.5);tier(1.1,1.1,gold,2.85);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;ball(.2,.2,.2,sweets[i%5],Math.cos(a)*1.46,2.97,Math.sin(a)*1.46);}
    ball(.45,.45,.45,0xde5978,0,4.42,0);
    lolly(-2.8,3.3,0,.85,mint);lolly(2.8,3.7,0,.9,pink);
  }
  const geometry=mergeParts(parts,0xffffff);
  for(const p of parts)p.geo.dispose();
  const group=new THREE.Group();
  group.add(new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({vertexColors:true})));
  let update=()=>{};
  if(animated?.type==='mill'){
    const rotor=new THREE.Group(), mat=new THREE.MeshLambertMaterial({color:cream});
    rotor.position.set(0,2.6,1.8);
    for(let i=0;i<4;i++){
      const arm=new THREE.Group();arm.rotation.z=i*Math.PI/2;
      const blade=new THREE.Mesh(new THREE.BoxGeometry(.48,1.65,.13),mat);blade.position.y=.99;arm.add(blade);rotor.add(arm);
    }
    group.add(rotor);update=t=>{rotor.rotation.z=.35*t;};
  }else if(animated?.type==='drops'){
    const mesh=new THREE.InstancedMesh(new THREE.SphereGeometry(.10,6,5),new THREE.MeshBasicMaterial({color:animated.color}),low?8:16);
    const o=new THREE.Object3D();mesh.frustumCulled=false;group.add(mesh);
    update=t=>{for(let i=0;i<mesh.count;i++){
      const q=(t*.40+i/mesh.count)%1;
      o.position.set((i%3-1)*.34,3.9*(1-q)+.05,1+1.9*q);o.scale.set(.85,1.5,.85);
      o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
    }mesh.instanceMatrix.needsUpdate=true;};
  }
  return {group,update,floating:animated?.type==='float'};
}

export function buildLandmarks(root,track,low){
  const kind=LANDMARKS[track.id];if(!kind||track.def?.scenery===false)return ()=>{};
  const half=track.size/2, candidates=[];
  // Každá strana: vyber bod nejbližší k hlavní silnici. Celý model stojí vně terénu.
  for(let side=0;side<4;side++){
    let best=null;
    for(const u of [-.65,-.32,0,.32,.65]){
      const x=side%2?u*half:(side===0?1:-1)*(half+54);
      const z=side%2?(side===1?1:-1)*(half+54):u*half;
      let d=Infinity;
      const r=track.main;for(let i=0;i<r.n;i+=8)d=Math.min(d,Math.hypot(x-r.px[i],z-r.pz[i]));
      if(!best||d<best.d)best={x,z,d};
    }
    candidates.push(best);
  }
  const objects=[];
  for(const [i,p] of candidates.sort((a,b)=>a.d-b.d).slice(0,low?2:3).entries()){
    const item=makeModel(kind,low),scale=kind==='island'?11:10+2*i;
    const clamp=v=>Math.max(-half+1,Math.min(half-1,v));
    const ground=track.terrainH(clamp(p.x),clamp(p.z));
    const y=kind==='island'?35+i*12:Math.max(track.lakeY??-10,ground)-1;
    item.group.position.set(p.x,y,p.z);item.group.rotation.y=Math.atan2(-p.x,-p.z);
    item.group.scale.setScalar(scale);root.add(item.group);objects.push({...item,y,i});
  }
  return t=>{for(const o of objects){o.update(t);if(o.floating)o.group.position.y=o.y+2.5*Math.sin(t*.55+o.i);}};
}
