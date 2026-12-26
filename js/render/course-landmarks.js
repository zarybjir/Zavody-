import {piece} from './workshop-surfaces.js';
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
// kilometráž dominanty na prodloužené části, NaN na krátkém okruhu
export const landmarkS=track=>{const e=track.def.extension,l=landmarks[track.id];return e&&l?e.a+l[0]*(e.b-e.a):NaN;};
export function buildCourseLandmarks(root,track,quality){
  const e=track.def.extension;
  if(!e)return;
  const [fraction,kind,paint,accent]=landmarks[track.id],m=track.main;
  const milk=0xffefcf,ink=0x301c45,gold=0xffb833;
  const mesh=shop=>piece(shop,'panel',quality,3.2,.27);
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
    // Hlavice nesmí prorazit klopenou nebo stoupající mostovku: její vrch leží pod nejnižším místem desky v dosahu.
    let low=p.y;const q={};
    for(const ds of [-6.7,-3.4,0,3.4,6.7])for(const dd of [-1,0,1]){const k=m.index(s+ds);m.at(s+ds,dd*Math.min(m.hw[k],6.7),q);if(q.y<low)low=q.y;}
    posts.add(new T.CylinderGeometry(6.7,2,3,10),accent,p.x,low-2.3,p.z);
    if(h>8){
      // Patka a podélná žebra se vejdou pod původní hlavici pilíře.
      posts.add(new T.CylinderGeometry(3.96,4.35,2.4,12),ink,p.x,base+1.2,p.z);
      posts.ring(gold,p.x,base+2.35,p.z,3.76,.22,'y');
      for(let j=0;j<(quality==='low'?4:8);j++){
        const a=j*Math.PI/4*(quality==='low'?2:1);
        const rib=new T.CylinderGeometry(.23,.41,h-6,6).rotateZ(Math.atan2(1.45,h-6)).translate(2.84,0,0).rotateY(a);
        posts.add(rib,milk,p.x,base+h/2-1,p.z);
      }
    }
    posts.ring(milk,p.x,p.y-4,p.z,2.1,.42,'y');count++;
  }
  if(count){const piers=piece(posts,'brick',quality,4,.09);piers.name='Pilíře viaduktu';root.add(piers);}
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
    for(const z of [-1.57,1.57]){
      box(ink,x,hub*.5,z,.87,hub,.22);
      box(gold,x,hub*.5,z*1.1,.3,hub,.13);
    }
    egg(gold,x,hub+1,0,2,2,2);
    if(hub>4){
      for(const d of [-1,1]){
        const z=2.06*d;
        for(let j=0;j<4;j++){
          const y=hub*(j+.5)/5;
          add(new T.BoxGeometry(1.12,1.12,.19).rotateZ(Math.PI/4),ink,x,y,z);
          add(new T.OctahedronGeometry(.52).scale(1,1,.48),accent,x,y,z+d*.14);
        }
      }
      ring(milk,x,hub+.36,0,2.15,.22,'y');
    }
  }
  if(shuttle){
    const train=kind==='train';
    // Koncové stanice se střechou, nástupištěm a nosnými sloupy.
    // Pilíř stanice stojí mimo všechny silnice: hledá se nejbližší volné místo dál po laně.
    frame.updateWorldMatrix(true,false);
    const clear=x=>{const q=frame.localToWorld(new T.Vector3(x,0,0));
      return track.ribs.every(r=>{for(let j=0;j<r.n;j++)if(r.py[j]<p.y+hub+13 && Math.hypot(q.x-r.px[j],q.z-r.pz[j])<r.hw[j]+8.5)return false;return true;});};
    const reach={};
    for(const sign of [-1,1]){let d=47;while(d<95&&!clear(sign*d))d+=3;reach[sign]=d<95?d:47;}
    const span0=(reach[1]-reach[-1])/2,cable=reach[1]+reach[-1]+6;
    for(const sign of [-1,1]){
      const x=sign*reach[sign];
      const q=frame.localToWorld(new T.Vector3(x,0,0));
      const h=Math.max(5,p.y+hub-track.terrainH(q.x,q.z)+2);
      add(new T.CylinderGeometry(3,5,h,10),paint,x,hub-h/2,0);
      box(ink,x,hub-2,0,11,3,10);
      box(milk,x,hub+7,0,12,1,11);
      for(const side of [-1,1]){
        const z=4*side;
        box(accent,x,hub+3,z,9,7,1);
        for(const y of [.5,5.9])box(gold,x,hub+y,z,9.7,.32,1.3);
        for(const j of [-1,0,1]){
          const u=x+2.68*j;
          box(milk,u,hub+3,z*1.13,2.4,3.8,.21);
          box(ink,u,hub+3,z*1.16,2.1,3.55,.18);
          box(0x398aaa,u,hub+3,z*1.19,1.72,3.13,.14);
          box(0xbdefff,u-.27,hub+3.45,z*1.22,.31,1.92,.1,-.38);
          box(milk,u,hub+3.25,z*1.24,2.1,.15,.1);
        }
        for(let j=-4;j<=4;j++)box(j%2?milk:accent,x+j,hub+5.64,z*1.27,1,.56,1.64);
        box(ink,x,hub-1.6,z*1.21,10.4,.51,.4);
      }
      add(new T.ConeGeometry(8,5,8),paint,x,hub+10,0);
      egg(gold,x,hub+13,0,1.4,1.4,1.4);
    }
    for(const z of [-1.6,1.6])box(ink,span0,hub,z,cable,.46,.39);
    if(train){
      box(paint,span0,hub-.7,0,cable,1.45,4.2);
      for(const z of [-2.16,2.16]){
        for(let j=Math.ceil((span0-cable/2+1)/4);j<=(span0+cable/2-1)/4;j++)box(milk,j*4,hub-.78,z,.3,2.12,.25,j%2?.97:-.97);
        for(const y of [0,-1.62])box(gold,span0,hub+y,z,cable,.22,.38);
      }
    }
    for(const i of [-1,0,1]){
      const x=i*(train?9:24),y=train?3.4:-4;
      moving.box(i?paint:accent,x,y,0,8,4.8,4.3);
      moving.box(milk,x,y+2.55,0,8.35,.55,4.6);
      if(!train){
        moving.box(ink,x,-.73,0,.4,1.8,.4);
        for(const z of [-1.6,1.6]){
          moving.box(ink,x,-.1,z*.5,.34,.33,1.7);
          moving.add(new T.CylinderGeometry(.47,.47,.35,12).rotateX(Math.PI/2),gold,x,.15,z);
        }
      }
      moving.box(ink,x,y-2.45,0,7.6,.42,3.9);
      for(const d of [-1,1]){
        moving.box(gold,x+3.91*d,y,0,.32,4.9,4.53);
        moving.box(ink,x+4.03*d,y+.52,0,.2,2.2,3.44);
        moving.box(0x58aaca,x+4.17*d,y+.52,0,.1,1.81,3.04);
        for(const z of [-1.48,1.48])moving.egg(milk,x+4.18*d,y-1.33,z,.18,.35,.35);
      }
      for(const z of [-2.18,2.18]){
        for(let j=-1;j<=1;j++){
          const u=x+j*2.35;
          moving.box(milk,u,y+.48,z,2.23,2.63,.18);
          moving.box(0x163154,u,y+.5,z*1.05,2,2.35,.15);
          moving.box(0x498fa8,u,y+.3,z*1.1,1.73,1.68,.1);
          moving.box(0xd0ffff,u-.17,y+.58,z*1.14,.24,1.7,.085,-.42);
        }
        if(train)for(const d of [-1,1]){
          moving.add(new T.CylinderGeometry(.81,.81,.41,14).rotateX(Math.PI/2),ink,x+2.46*d,y-2.61,z);
          moving.ring(gold,x+2.46*d,y-2.61,z*1.1,.52,.1);
        }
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
      ring(ink,0,hub,-3.22,5.32,.19);
      for(let j=0;j<60;j++)if(j%5)add(new T.BoxGeometry(.14,.46,.25).translate(0,6.99,0).rotateZ(j*Math.PI/30),ink,0,hub,-3.23);
      moving.box(ink,0,2.8,-3.8,.7,6,.45);
      moving.box(accent,-1.95,0,-3.8,4,.85,.45);
    }else{
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3;
        moving.add(new T.BoxGeometry(1,11,.75).translate(0,5.5,0).rotateZ(a),gold,0,0,-2.5);
        for(let k=0;k<4;k++)moving.add(new T.BoxGeometry(3.45,.14,.12).translate(1.63,4.7+k*1.8,-.4).rotateZ(a),ink,0,0,-2.5);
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
