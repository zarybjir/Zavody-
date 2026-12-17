import {project,finishMaterial} from './workshop-surfaces.js';
import * as T from 'three';
import { workshop } from './workshop.js';
import { height, PILLARS, LIMIT } from '../sim/arena.js';

const milk=0xfff0c3, cherry=0xd8295a, gold=0xffb52b, mint=0x27bbae, cocoa=0x682640;
const tau=Math.PI*2;
export function crown(){
  const {add,egg,ring,finish}=workshop(true);
  ring(gold,0,0,0,.76,.14,'y');
  add(new T.CylinderGeometry(.85,.76,.42,12),gold,0,.2,0);
  for(let j=0;j<6;j++){
    const a=j*tau/6,x=.81*Math.sin(a),z=.81*Math.cos(a);
    add(new T.ConeGeometry(.43,.88,5),gold,x,.68,z);
    egg(cherry,x,1.08,z,.135,.135,.135);
  }
  return new T.Mesh(finish(),new T.MeshPhongMaterial({vertexColors:true,emissive:0x532604}));
}
export function buildFort(pin,texture,quality){
  const level=pin?()=>0:height;
  const root=new T.Group(), {add,egg,finish}=workshop(true);
  const drum=(x,z,y,h,r,c,t=r,n=24)=>add(new T.CylinderGeometry(t,r,h,n),c,x,y+h/2,z);
  // Korpus a čokoládová hladina pod ochozem.
  drum(0,0,-13,1,230,cocoa,230,96);
  drum(0,0,-12,11.9,LIMIT,0xa85538,LIMIT,96);
  for(const [y,c] of [[-10,milk],[-7,cherry],[-4,milk],[-1,mint]])drum(0,0,y,.76,LIMIT+.3,c,LIMIT+.3,96);
  drum(0,0,-7,6.6,LIMIT+7,cocoa,LIMIT+7,96);
  for(let i=0;i<72;i++){
    const a=tau*i/72;
    egg(i%2?milk:cherry,(LIMIT+6)*Math.sin(a),.3,(LIMIT+6)*Math.cos(a),2.3,1.65,2.3);
  }
  // Pečené prstence a nájezdy kopírují profil používaný fyzikou.
  const bands=[0,3,3.55,14.9,15.4,16,28,28.6,36,37,50,51,58.4,59,76,77,84,85,101,103,121,122,LIMIT];
  const colors=[cherry,gold,0xffd49d,mint,milk,0xb96c47,gold,0xf4b976,cherry,0xbe7755,milk,0xffcc88,cherry,milk,0xec9754,gold,0xffcf83,milk,0xd78b53,mint,0xffc991,cherry,milk];
  const neon=[0xff3f8a,gold,0x443175,0x33faff,0xefe4ff,0x6844af,0xff4190,0x312a64,0x69fcff,0x514f9c,0xffb52b,0x49367a,0x26ffd5,0xf671cd,0x423e8e,0x30e6ff,0x634489,0x26ffd5,0x372b69,0xff458b,0x5b52a7,0x65feff,0xff4cab];
  const floor=workshop(true);
  for(let i=1;i<bands.length;i++){
    const a=bands[i-1],b=bands[i];
    const g=new T.LatheGeometry([new T.Vector2(b,level(b)),new T.Vector2(a,level(a))],128);
    floor.add(g,(pin?neon:colors)[i-1],0,0,0);
  }
  const geo=floor.finish(),pos=geo.attributes.position,uv=[];
  for(let i=0;i<pos.count;i++)uv.push(pos.getX(i)/11,pos.getZ(i)/11);
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const lane=new T.Mesh(geo,new T.MeshPhongMaterial({map:texture||null,vertexColors:true,side:T.DoubleSide,shininess:8}));
  lane.receiveShadow=true;root.add(lane);
  for(let i=0;i<48;i++){
    const a=tau*i/48;
    for(const side of [-1,1]){
      add(new T.BoxGeometry(3,.05,.66).rotateY(-side*.65).translate(0,.03,side*1).translate(0,0,110).rotateY(a),pin?0x7affff:milk,0,0,0);
    }
  }
  if(!pin){
  for(const [a,b] of [[16,28],[37,50]]){
    const slope=(height(a)-height(b))/(b-a);
    for(let i=0;i<48;i++){
      const g=new T.PlaneGeometry(1.35,Math.hypot(b-a,5)).rotateX(-Math.PI/2+Math.atan(slope));
      g.translate(0,(height(a)+height(b))/2+.035,(a+b)/2).rotateY(tau*i/48);
      add(g,i%2?milk:gold,0,0,0);
    }
  }
  // Průjezdná cukrářská věž na čtyřech pilířích.
  for(const [x,z] of PILLARS){
    drum(x,z,8,15,2,cocoa);
    for(const y of [10,11,18,20,22])drum(x,z,y,.47,2.19,y===11?mint:gold);
    drum(x,z,22,3,3,milk);
    drum(x,z,25,7,3.4,cherry,.14);
    egg(gold,x,32,z,.7,.7,.7);
  }
  for(let i=0;i<4;i++){
    for(const [r,t,c] of [[9.55,.88,cocoa],[8.65,.21,gold]]){
      const g=new T.TorusGeometry(r,t,8,32,Math.PI).translate(0,11,10).rotateY(i*Math.PI/2);
      add(g,c,0,0,0);
    }
    const beam=new T.BoxGeometry(20,3.2,2.4).translate(0,21,10).rotateY(i*Math.PI/2);
    add(beam,cherry,0,0,0);
  }
  drum(0,0,22,2,14.4,cocoa);
  drum(0,0,24,7,10,milk);
  drum(0,0,30,1,10.6,mint);
  drum(0,0,31,9,10.5,cherry,.2);
  egg(cherry,0,40,0,2.7,2.6,2.7);
  }
  for(let i=0;i<24;i++){
    const a=i*tau/24,x=Math.sin(a),z=Math.cos(a);
    if(!pin)egg(i%2?milk:gold,x*14,24,z*14,1.3,1.2,1.3);
    if(!pin&&i%2===0)drum(x*9.75,z*9.75,25,4,.85,cocoa);
    const r=LIMIT+8;
    drum(x*r,z*r,-5,9,5,cocoa);
    drum(x*r,z*r,4,1,5.25,milk);
    if(pin){
      drum(x*r,z*r,4,10,3.8,0x413079);
      for(let j=0;j<4;j++)drum(x*r,z*r,5+j*2,.68,4.2,j%2?0x43fafa:cherry);
      egg(i%2?0x60ffff:cherry,x*r,16,z*r,5,5,5);
      add(new T.TorusGeometry(6.6,.38,6,24).rotateX(.9),gold,x*r,16,z*r);
    }else if(i%3===0){
      drum(x*r,z*r,5,8,5,mint);
      drum(x*r,z*r,13,9,5.7,cherry,.25);
      for(const y of [5,12.6])drum(x*r,z*r,y,.45,5.17,gold);
      for(const offset of [-.54,0,.54]){
        const u=Math.sin(a+offset),v=Math.cos(a+offset);
        egg(cocoa,x*r-u*4.86,9,z*r-v*4.86,.94,2.17,.94);
        egg(0xffcd58,x*r-u*5.36,9,z*r-v*5.36,.63,1.67,.63);
      }
      egg(gold,x*r,22,z*r,.87,.87,.87);
    }
    egg(i%2?0xa693e7:0x6abacc,x*184,-6,z*184,26,18+8*(i%4),26);
  }
  for(let i=0;i<96;i++){
    const a=i*tau/96;
    add(new T.BoxGeometry(8.22,1.45,1.2).translate(0,.68,LIMIT+.6).rotateY(a),i%2?cherry:milk,0,0,0);
  }
  add(new T.TorusGeometry(LIMIT+.36,.21,6,128).rotateX(Math.PI/2),gold,0,1.42,0);
  const mesh=new T.Mesh(project(finish(),3.6),finishMaterial(pin?'panel':'cocoa',quality,pin?.34:.24));
  mesh.receiveShadow=true;root.add(mesh);
  const prize=crown();root.add(prize);
  root.userData.animate=(w,cars)=>{
    const A=w.arena;
    prize.visible=A.mode==='king';
    if(prize.visible){
      const m=cars[A.owner];
      if(m)prize.position.copy(m.g.position).y+=3.5;
      else prize.position.set(0,level(0)+1.4,0);
      prize.rotation.y=w.time*1.6;
    }
  };
  root.userData.cull=()=>{};
  return root;
}
export function balloons(m){
  m.balloons=[];
  for(const side of [-1,0,1]){
    const {egg,add,finish}=workshop(true);
    const x=side*.53,y=side?2.16:2.56;
    egg([0xff335b,0xffc42c,0x24dbd8][side+1],x,y,-.55,.26,.34,.26);
    add(new T.CylinderGeometry(.012,.012,y-1,4).rotateZ(-side*.24),0xffeed4,x*.5,(y+.7)/2,-.55);
    const b=new T.Mesh(finish(),new T.MeshPhongMaterial({vertexColors:true,shininess:26}));
    m.g.add(b);m.balloons.push(b);
  }
}
