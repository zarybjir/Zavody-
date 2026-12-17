import * as T from 'three';
import {workshop} from './workshop.js';

// Vzdálenost v nové části, silueta dominanty a dvojice barev pro daný okruh.
const landmarks={
  'piskotova-louka':[.57,'mill',0xe93e57,0xffcb37],
  'bonbonove-mesto':[.22,'train',0x189fc2,0xff4067],
  'pernikove-mestecko':[.38,'clock',0x99492c,0x1bafa0],
  'cokoladova-sopka':[.42,'ring',0x872d34,0xff7127],
  'cokoladova-spirala':[.62,'ring',0x572c56,0xffbe38],
  'cukrova-hora':[.29,'lift',0x1397c5,0xfc4758],
  'cukrova-vata':[.26,'ring',0xd65dab,0x79fafa],
  'karamelove-terasy':[.46,'lift',0x8c3631,0xffb534],
  'cokoladovy-kanon':[.63,'train',0x783c28,0xffac20],
  'malinovy-motyl':[.3,'mill',0xa12a5c,0xff84cb],
  'zkusebni':[.67,'clock',0x215589,0xff4a66]
};
export function buildCourseLandmarks(root,track){
  const e=track.def.extension;
  if(!e)return;
  const [fraction,kind,paint,accent]=landmarks[track.id],m=track.main;
  const milk=0xffefcf,ink=0x301c45,gold=0xffb833;
  const mesh=shop=>new T.Mesh(shop.finish(),new T.MeshPhongMaterial({vertexColors:true,shininess:27,side:T.DoubleSide}));
  // Pilíře viaduktů vynechávají všechny spodní průjezdy.
  const posts=workshop(true);let count=0;
  for(let s=e.a+10;s<e.b;s+=32){
    const i=m.index(s);if(!m.bridge[i])continue;
    const p=m.at(s,0,{}),base=track.terrainH(p.x,p.z)-1,h=p.y-base;
    if(h<5)continue;
    let free=true;
    for(const r of track.ribs)for(let j=0;j<r.n;j+=3){
      if(r.py[j]<p.y-6 && Math.hypot(p.x-r.px[j],p.z-r.pz[j])<r.hw[j]+6){free=false;break;}
    }
    if(!free)continue;
    posts.add(new T.CylinderGeometry(2,3.8,h-1,10),paint,p.x,base+(h-1)/2,p.z);
    posts.add(new T.CylinderGeometry(6.7,2,3,10),accent,p.x,p.y-2.1,p.z);
    posts.ring(milk,p.x,p.y-4,p.z,2.1,.42,'y');count++;
  }
  if(count)root.add(mesh(posts));
  const s=e.a+fraction*(e.b-e.a),p=m.at(s,0,{}),span=m.hw[m.index(s)]+3;
  const frame=new T.Group();frame.position.set(p.x,p.y,p.z);frame.rotation.y=p.yaw;root.add(frame);
  const fixed=workshop(true),moving=workshop(true);
  const {add,box,ring,egg}=fixed;
  const shuttle=kind==='train'||kind==='lift';
  const hub=kind==='ring'?4:shuttle?15:kind==='mill'?17:18;
  for(const sign of [-1,1]){
    const x=sign*span;
    add(new T.CylinderGeometry(1.45,2,hub+4,10),paint,x,hub/2-2,0);
    for(let i=0;i<5;i++)ring(i%2?milk:accent,x,hub*i/5,0,1.8,.29,'y');
    egg(gold,x,hub+1,0,2,2,2);
  }
  if(shuttle){
    const train=kind==='train';
    // Koncové stanice se střechou, nástupištěm a nosnými sloupy.
    for(const sign of [-1,1]){
      const x=sign*47;
      const q=frame.localToWorld(new T.Vector3(x,0,0));
      const h=Math.max(5,p.y+hub-track.terrainH(q.x,q.z)+2);
      add(new T.CylinderGeometry(3,5,h,10),paint,x,hub-h/2,0);
      box(ink,x,hub-2,0,11,3,10);
      box(milk,x,hub+7,0,12,1,11);
      for(const z of [-4,4])box(accent,x,hub+3,z,9,7,1);
      add(new T.ConeGeometry(8,5,8),paint,x,hub+10,0);
      egg(gold,x,hub+13,0,1.4,1.4,1.4);
    }
    for(const z of [-1.6,1.6])box(ink,0,hub,z,100,.46,.39);
    if(train)box(paint,0,hub-.7,0,100,1.45,4.2);
    for(const i of [-1,0,1]){
      const x=i*(train?9:24),y=train?3.4:-4;
      moving.box(i?paint:accent,x,y,0,8,4.8,4.3);
      moving.box(milk,x,y+2.55,0,8.35,.55,4.6);
      if(!train)moving.box(ink,x,-.73,0,.4,1.8,.4);
      for(const z of [-2.18,2.18]){
        for(let j=-1;j<=1;j++)moving.box(0x293f65,x+j*2.35,y+.5,z,1.98,2.1,.15);
        moving.box(gold,x,y-1.1,z,7.9,.32,.2);
      }
    }
  }else if(kind==='ring'){
    ring(ink,0,hub,0,span,1.95);
    ring(paint,0,hub,-1.7,span,1);
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16;
      moving.egg(i%4?accent:milk,span*Math.sin(a),span*Math.cos(a),-2.65,.85,.85,.85);
    }
  }else{
    box(paint,0,hub,0,span*2,4,3);
    box(gold,0,hub-2,0,span*2,.45,3.3);
    const clock=kind==='clock';
    if(clock){
      add(new T.CylinderGeometry(8,8,2,32).rotateX(Math.PI/2),milk,0,hub,-2);
      ring(gold,0,hub,-3,8,.74);
      for(let j=0;j<12;j++)add(new T.BoxGeometry(.52,1.7,.45).translate(0,6.6,0).rotateZ(j*Math.PI/6),paint,0,hub,-3.3);
      moving.box(ink,0,2.8,-3.8,.7,6,.45);
      moving.box(accent,-1.95,0,-3.8,4,.85,.45);
    }else{
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3;
        moving.add(new T.BoxGeometry(1,11,.75).translate(0,5.5,0).rotateZ(a),gold,0,0,-2.5);
        moving.add(new T.BoxGeometry(3.2,7,.6).translate(1.6,7,0).rotateZ(a),j%2?milk:accent,0,0,-2.5);
      }
    }
    moving.egg(gold,0,0,-4,1.8,1.8,1.5);
  }
  const rotor=mesh(moving);rotor.position.y=hub;frame.add(mesh(fixed),rotor);
  const flow=root.userData.flow;
  root.userData.flow=t=>{
    flow?.(t);
    if(shuttle)rotor.position.x=(kind==='train'?34:18)*Math.sin(t*.43);
    else rotor.rotation.z=t*(kind==='clock'?.24:.68);
  };
}
