import * as THREE from 'three';
import { mergeParts } from './merge.js';

// Perníkový zámek – místní +Z je směr jízdy, +X je levá strana.
const CAKE=0xb95329, HONEY=0xe58a38, BISCUIT=0xd97832, CRUST=0x82351f;
const COCOA=0x50223a, CHOC=0x682b29, CREAM=0xffedc8, WHITE=0xfffaf0;
const GOLD=0xffbf32, LEMON=0xffe76a, PINK=0xff568b, ROSE=0xd52060;
const RED=0xe72c48, MINT=0x48e3bb, TEAL=0x159d9e, BLUE=0x56c8ff;
const VIOLET=0x9c54da, PLUM=0x572767, RUBY=0xad163d;
const SWEETS=[PINK,MINT,LEMON,BLUE,0xff8050,0xd58aff];
const GLASS=[0xff719d,0x65f5ed,0xffe26b,0x88caff,0xffa25e,0xe19aff];
const PI=Math.PI, TAU=2*PI;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

function paint(g,c){
  const col=new THREE.Color(c), a=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<a.length;i+=3) col.toArray(a,i);
  g.setAttribute('color',new THREE.BufferAttribute(a,3));
  return g;
}

function builder(low,high){
  const parts=[], seg=low?12:high?28:20;
  const add=(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
    if(rx) g.rotateX(rx);
    if(ry) g.rotateY(ry);
    if(rz) g.rotateZ(rz);
    g.translate(x,y,z);
    parts.push({geo:paint(g,c),k:0});
  };
  const box=(w,h,d,c,x,y,z,rz=0,ry=0)=>add(new THREE.BoxGeometry(w,h,d),c,x,y,z,0,ry,rz);
  const cyl=(rt,rb,h,c,x,y,z,n=seg)=>add(new THREE.CylinderGeometry(rt,rb,h,n),c,x,y,z);
  const cone=(r,h,c,x,y,z,n=seg)=>add(new THREE.ConeGeometry(r,h,n),c,x,y,z);
  const ball=(rx,ry,rz,c,x,y,z)=>add(new THREE.SphereGeometry(1,low?8:14,low?5:9).scale(rx,ry,rz),c,x,y,z);
  const torus=(r,t,c,x,y,z,flat=false)=>add(new THREE.TorusGeometry(r,t,low?5:8,seg),c,x,y,z,flat?PI/2:0);
  const lathe=(profile,c,x,y,z)=>add(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(p[0],p[1])),seg),c,x,y,z);
  const beam=(a,b,r,c,n=low?6:9)=>{
    const v=b.clone().sub(a), len=v.length();
    if(len<1e-5) return;
    const g=new THREE.CylinderGeometry(r,r,len,n);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()));
    const p=a.clone().add(b).multiplyScalar(.5);
    add(g,c,p.x,p.y,p.z);
  };
  const extrude=(shape,depth,c,x,y,z,ry=0)=>{
    const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:low?5:10});
    g.translate(0,0,-depth/2);
    add(g,c,x,y,z,0,ry);
  };
  const polygon=(pts,depth,c,x,y,z,ry=0)=>{
    const s=new THREE.Shape();
    s.moveTo(pts[0][0],pts[0][1]);
    for(let i=1;i<pts.length;i++) s.lineTo(pts[i][0],pts[i][1]);
    s.closePath();
    extrude(s,depth,c,x,y,z,ry);
  };
  const mesh=material=>{
    const g=mergeParts(parts,0xffffff);
    for(const p of parts) p.geo.dispose();
    parts.length=0;
    g.computeBoundingSphere();
    return new THREE.Mesh(g,material);
  };
  return {add,box,cyl,cone,ball,torus,lathe,beam,extrude,polygon,mesh,seg};
}

// Obloukový pás v rovině XY, s plnou tloušťkou ve směru Z.
function archBand(b,x,y,z,rx,ry,w,depth,c,n){
  const pts=[];
  for(let i=0;i<=n;i++){
    const a=PI*i/n;
    pts.push([(rx+w)*Math.cos(a),(ry+w)*Math.sin(a)]);
  }
  for(let i=n;i>=0;i--){
    const a=PI*i/n;
    pts.push([rx*Math.cos(a),ry*Math.sin(a)]);
  }
  b.polygon(pts,depth,c,x,y,z);
}

// Poleva rozdělená do barevných klínů.
function candyArch(b,x,y,z,rx,ry,r,n,c1,c2){
  for(let i=0;i<n;i++){
    const a=PI*i/n, d=PI*(i+1)/n;
    b.beam(V(x+rx*Math.cos(a),y+ry*Math.sin(a),z),
      V(x+rx*Math.cos(d),y+ry*Math.sin(d),z),r,i%2?c1:c2);
  }
}

function instances(parent,geo,material,items){
  if(!items.length){geo.dispose();return null;}
  const m=new THREE.InstancedMesh(geo,material,items.length);
  const o=new THREE.Object3D(), col=new THREE.Color();
  for(let i=0;i<items.length;i++){
    const a=items[i];
    o.position.set(a.x,a.y,a.z);
    o.rotation.set(a.rx||0,a.ry||0,a.rz||0);
    o.scale.set(a.sx,a.sy,a.sz);
    o.updateMatrix();
    m.setMatrixAt(i,o.matrix);
    m.setColorAt(i,col.set(a.c));
  }
  m.instanceMatrix.needsUpdate=true;
  m.instanceColor.needsUpdate=true;
  m.computeBoundingSphere();
  parent.add(m);
  return m;
}

// Špičaté vitráže mají vlastní barevnou výplň a tmavé olověné spáry.
function windowShape(w,h){
  return [[-w/2,0],[w/2,0],[w/2,h*.69],[w*.36,h*.86],[0,h],[-w*.36,h*.86],[-w/2,h*.69]];
}

export function buildZamek(root,track,quality){
  const low=quality==='low', high=quality==='high';
  const main=track.main, center=main.at(725,0,{});
  const hall=new THREE.Group();
  hall.name='Perníkový zámek – trůnní síň';
  hall.position.set(center.x,center.y,center.z);
  hall.rotation.y=center.yaw;
  root.add(hall);

  const sy=Math.sin(center.yaw), cy=Math.cos(center.yaw);
  const local=p=>{
    const dx=p.x-center.x, dz=p.z-center.z;
    return V(dx*cy-dz*sy,p.y-center.y,dx*sy+dz*cy);
  };
  let clear=0, roadTop=0, roadBottom=0;
  for(let i=0;i<=52;i++){
    const s=712+i*.5, hw=main.hw[main.index(s)];
    for(const d of [-hw-1,0,hw+1]){
      const p=local(main.at(s,d,{}));
      clear=Math.max(clear,Math.abs(p.x));
      roadTop=Math.max(roadTop,p.y);
      roadBottom=Math.min(roadBottom,p.y);
    }
  }
  const gate=Math.max(8.35,clear+.65);
  const spring=Math.max(12.1,roadTop+10.8);
  const colX=Math.max(10.65,clear+2.65);
  const wallX=Math.max(16.3,colX+5.1);
  const floorY=roadBottom-.13;
  let foundation=Math.min(-6,floorY-5);
  for(const x of [-43,-30,-16,16,30,43]){
    for(const z of [-10,0,10]){
      const wx=center.x+x*cy+z*sy, wz=center.z-x*sy+z*cy;
      foundation=Math.min(foundation,track.terrainH(wx,wz)-center.y-2.5);
    }
  }

  const stone=builder(low,high), icing=builder(low,high), glow=builder(low,high);
  const cookies=[], cubes=[], flags=[];
  const matte=new THREE.MeshLambertMaterial({vertexColors:true});
  const shiny=new THREE.MeshPhongMaterial({vertexColors:true,shininess:62,specular:0x70504b});
  const lit=new THREE.MeshBasicMaterial({vertexColors:true});
  const instanceMat=new THREE.MeshLambertMaterial({color:0xffffff});
  const cube=(x,y,z,w,h,d,c,ry=0)=>cubes.push({x,y,z,sx:w,sy:h,sz:d,c,ry});
  const block=(x,z,w,d,top,c)=>stone.box(w,top-foundation,d,c,x,(top+foundation)/2,z);
  const n=low?14:high?32:24;

  // Podlaha po stranách trati; pod vozovkou zůstává volný průřez.
  for(const side of [-1,1]){
    const inner=clear+.22, outer=wallX+1;
    block(side*(inner+outer)/2,0,outer-inner,25.7,floorY,CHOC);
    stone.box(outer-inner,.15,25.6,CREAM,side*(inner+outer)/2,floorY+.07,0);
    if(!low){
      for(let j=0;j<12;j++){
        const z=-11.55+j*2.1;
        stone.box(1.38,.035,1.38,j%2?HONEY:CAKE,side*(wallX-2.4),floorY+.16,z,0,PI/4);
      }
    }
  }

  // Koberec kopíruje skutečnou osu i výšku vozovky.
  function strip(from,to,left,right,lift,c){
    const pos=[], idx=[], count=Math.ceil((to-from)/.65);
    for(let i=0;i<=count;i++){
      const s=from+(to-from)*i/count;
      for(const d of [left,right]){
        const p=local(main.at(s,d,{}));
        pos.push(p.x,p.y+lift,p.z);
      }
      if(i<count){
        const k=2*i;
        idx.push(k,k+1,k+2,k+2,k+1,k+3);
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setIndex(idx);g.computeVertexNormals();
    stone.add(g,c);
  }
  const carpet=Math.min(5.75,main.hw[main.index(725)]-.35);
  strip(712.04,737.96,-carpet,carpet,.024,RUBY);
  strip(712.05,737.95,-carpet+.42,carpet-.42,.032,RED);
  for(const side of [-1,1]){
    const a=side*(carpet-.31), b=side*(carpet-.09);
    strip(712.06,737.94,Math.min(a,b),Math.max(a,b),.044,GOLD);
    const d=side*(carpet-.63);
    strip(712.07,737.93,d-.045,d+.045,.045,LEMON);
  }
  if(!low){
    for(let s=713;s<738;s+=2){
      for(const side of [-1,1]){
        const d=side*(carpet-.95), positions=[];
        for(const [ds,dd] of [[-.47,0],[0,.23],[.47,0],[0,-.23]]){
          const p=local(main.at(s+ds,d+dd,{}));
          positions.push(p.x,p.y+.053,p.z);
        }
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
        g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();stone.add(g,GOLD);
      }
    }
  }

  // Boční křídla, stupňovité římsy a hluboké základy.
  for(const side of [-1,1]){
    const x=side*28.4;
    block(x,0,23.4,18.6,23.6,CAKE);
    stone.box(23.7,1.1,19.05,CRUST,x,3.6,0);
    stone.box(23.8,.52,19.2,CREAM,x,4.38,0);
    stone.box(23.9,.72,19.35,HONEY,x,13.2,0);
    icing.box(24,.46,19.5,CREAM,x,13.78,0);
    stone.box(24.1,.88,19.7,CHOC,x,23.35,0);
    icing.box(24.4,.68,19.95,WHITE,x,24.08,0);
    stone.box(22.9,1.35,18.5,HONEY,x,24.83,0);
    for(const face of [-1,1]){
      for(let j=0;j<10;j++) cube(side*(18.15+j*2.28),25.95,face*9.05,1.26,1.6,1.33,j%2?WHITE:CREAM);
      for(let j=0;j<5;j++){
        const wx=side*(19.3+j*4.45);
        for(const y of [6.05,15.35]){
          stone.polygon(windowShape(2.85,6.0),.36,CHOC,wx,y,face*9.42);
          glow.polygon(windowShape(2.22,5.38),.18,GLASS[(j+(y>10?2:0))%6],wx,y+.22,face*9.66);
          stone.box(.16,4.6,.22,GOLD,wx,y+2.5,face*9.82);
          stone.box(2.35,.17,.22,CREAM,wx,y+2.75,face*9.82);
          icing.box(3.1,.36,.6,CREAM,wx,y,face*9.78);
        }
      }
    }
    // Dlouhé boční stěny paláce.
    block(side*(wallX+.75),0,1.5,23.7,32.1,BISCUIT);
    for(const y of [1.2,10.5,15.8,28.5,31.9]){
      stone.box(2.04,.62,23.85,y===15.8?GOLD:CREAM,side*(wallX+.75),y,0);
    }
  }

  // Hlavní hmota nad klenbou a marcipánové podkroví.
  stone.box(2*wallX+2.8,4.9,23.5,CAKE,0,29.7,0);
  stone.box(2*wallX+3.2,.75,24.1,CHOC,0,32.1,0);
  icing.box(2*wallX+3.55,.59,24.35,CREAM,0,32.69,0);
  stone.box(28,1.65,20.5,HONEY,0,33.52,0);
  icing.box(28.6,.58,21.0,WHITE,0,34.56,0);
  for(const face of [-1,1]){
    for(let j=-7;j<=7;j++) cube(j*2.25,33.68,face*11.48,1.32,1.7,1.15,j%2?CREAM:WHITE);
  }

  // Obě průčelí jsou skutečné stěny s vykrojeným obloukem.
  for(const face of [-1,1]){
    const z=face*11.78, outer=wallX+1.52;
    const pts=[[-outer,foundation],[-gate,foundation],[-gate,spring]];
    for(let i=1;i<=n;i++){
      const a=PI-PI*i/n;
      pts.push([gate*Math.cos(a),spring+6.35*Math.sin(a)]);
    }
    pts.push([gate,foundation],[outer,foundation],[outer,32.1],[-outer,32.1]);
    stone.polygon(pts,1.54,BISCUIT,0,0,z);
    for(const s of [-1,1]){
      const x=s*(gate+.67);
      stone.box(1.18,spring-foundation,.36,CHOC,x,(spring+foundation)/2,face*12.61);
      icing.box(.44,spring,.29,CREAM,s*(gate+.29),spring/2,face*12.82);
      stone.box(.67,spring,.35,GOLD,s*(gate+1.17),spring/2,face*12.77);
      for(let j=0;j<6;j++){
        icing.box(.67,.26,.37,j%2?RED:WHITE,s*(gate+.65),1.15+j*1.91,face*12.8);
      }
    }
    archBand(stone,0,spring,face*12.62,gate,6.35,1.36,.48,CHOC,n);
    archBand(icing,0,spring,face*12.83,gate+.09,6.44,.39,.28,CREAM,n);
    candyArch(icing,0,spring,face*12.72,gate+.91,7.26,.255,low?16:30,RED,WHITE);
    archBand(icing,0,spring,face*10.92,gate,6.35,.65,.26,CREAM,n);
    // Vytažená mříž – spodní hroty bezpečně nad kamerou.
    const teeth=low?11:17;
    for(let j=0;j<teeth;j++){
      const x=(j/(teeth-1)-.5)*gate*1.8;
      const top=spring+6.35*Math.sqrt(Math.max(0,1-x*x/(gate*gate)))+.25;
      const bottom=spring+.23;
      stone.box(.17,top-bottom,.22,COCOA,x,(top+bottom)/2,face*11.67);
      icing.add(new THREE.ConeGeometry(.275,.75,6).rotateX(PI),GOLD,x,bottom-.37,face*11.67);
    }
    stone.box(gate*1.95,.3,.28,CHOC,0,spring+.45,face*11.67);
    stone.box(gate*1.67,.27,.28,GOLD,0,spring+2.86,face*11.67);

    // Velká bonbonová rozeta, viditelná z ulice i ze síně.
    const roseY=25.05;
    for(const inside of [false,true]){
      const rz=face*(inside?10.87:12.63), dir=inside?-face:face;
      stone.add(new THREE.CylinderGeometry(5.03,5.03,.22,n).rotateX(PI/2),PLUM,0,roseY,rz);
      icing.torus(4.83,.28,GOLD,0,roseY,rz+dir*.14);
      icing.torus(4.38,.17,CREAM,0,roseY,rz+dir*.2);
      const petals=low?8:12;
      for(let j=0;j<petals;j++){
        const a=TAU*j/petals;
        const g=new THREE.SphereGeometry(1,low?7:12,low?5:8).scale(.68,1.58,.17).rotateZ(-a);
        glow.add(g,GLASS[j%6],2.64*Math.sin(a),roseY+2.64*Math.cos(a),rz+dir*.19);
        if(!low) icing.ball(.22,.22,.17,WHITE,4.09*Math.sin(a),roseY+4.09*Math.cos(a),rz+dir*.25);
      }
      icing.torus(1.0,.21,GOLD,0,roseY,rz+dir*.26);
      glow.ball(.86,.86,.23,LEMON,0,roseY,rz+dir*.31);
    }
    // Arkýře a slavnostní balkon vedle rozety.
    for(const s of [-1,1]){
      const x=s*11.65;
      stone.box(4.65,8.1,1.85,HONEY,x,24.05,face*11.9);
      stone.box(4.98,.63,2.08,CHOC,x,20.05,face*11.88);
      icing.box(4.98,.36,2.1,CREAM,x,20.52,face*11.88);
      for(let j=-1;j<=1;j++){
        const wx=x+j*1.32;
        stone.polygon(windowShape(1.28,5.1),.15,CHOC,wx,21.6,face*12.79);
        glow.polygon(windowShape(.97,4.64),.1,j?0xffcb60:0x9af5ff,wx,21.8,face*12.91);
      }
      stone.box(4.95,.48,2.15,GOLD,x,27.94,face*11.86);
      stone.polygon([[-2.45,0],[0,3.27],[2.45,0]],1.85,ROSE,x,28.17,face*11.83);
      icing.beam(V(x-2.4,28.22,face*12.8),V(x,31.4,face*12.8),.14,WHITE);
      icing.beam(V(x,31.4,face*12.8),V(x+2.4,28.22,face*12.8),.14,WHITE);
      stone.box(5.3,.43,1.55,CREAM,x,19.33,face*12.08);
      for(let j=-3;j<=3;j++) icing.box(.115,1.12,.15,GOLD,x+j*.75,20.04,face*12.8);
      icing.box(5.12,.16,.18,GOLD,x,20.64,face*12.8);
    }
  }

  // Perníkové věže, suknice z polevy a cukrové cimbuří.
  function tower(x,z,r,base,roofTop,roofColor,kind){
    const big=kind==='main', small=kind==='bastion';
    const bottom=big?32.7:foundation;
    const h=base-bottom;
    stone.cyl(r*.965,r,h,HONEY,x,bottom+h/2,z);
    if(!big){
      stone.cyl(r*1.05,r*1.09,3.4,CRUST,x,foundation+1.7,z);
      stone.cyl(r*1.03,r*1.07,1.2,CHOC,x,1.05,z);
      icing.cyl(r*1.04,r*1.04,.42,CREAM,x,1.83,z);
    }
    const bands=big?[base-6.5,base-1.2]:[base*.32,base*.6,base-2.1];
    for(const y of bands){
      if(y<bottom+.6) continue;
      stone.cyl(r*1.03,r*1.015,.7,CAKE,x,y,z);
      icing.cyl(r*1.045,r*1.045,.32,CREAM,x,y+.45,z);
    }
    stone.cyl(r*1.09,r,.95,CHOC,x,base-.54,z);
    icing.cyl(r*1.1,r*1.1,.48,WHITE,x,base+.09,z);
    const count=small?8:low?10:16;
    for(let j=0;j<count;j++){
      const a=TAU*j/count;
      cube(x+Math.sin(a)*r*.93,base+.79,z+Math.cos(a)*r*.93,r*.29,1.15,r*.27,j%2?CREAM:WHITE,a);
    }
    const rows=big?[base-5.85]:small?[base-6.2]:[base-10.15,base-20.2];
    for(const y of rows){
      if(y<bottom+.6) continue;
      const wc=small?6:low?8:12;
      for(let j=0;j<wc;j++){
        const a=TAU*j/wc, dx=Math.sin(a), dz=Math.cos(a);
        const w=r*(small?.43:.32), wh=small?3.6:4.95;
        stone.polygon(windowShape(w+.4,wh+.52),.21,CHOC,x+dx*r*.987,y,z+dz*r*.987,a);
        glow.polygon(windowShape(w,wh),.18,j%3===0?0x8ff7ff:0xffdb76,x+dx*r*1.014,y+.22,z+dz*r*1.014,a);
        if(!low) stone.box(.11,wh*.75,.14,GOLD,x+dx*r*1.039,y+wh*.42,z+dz*r*1.039,0,a);
      }
    }
    if(small){
      icing.cone(r*.83,3.8,roofColor,x,base+2.38,z);
      icing.ball(.48,.55,.48,GOLD,x,base+4.48,z);
      return;
    }
    const roofH=roofTop-base, R=r*1.13;
    // LatheGeometry vytváří zvlněný profil šlehané polevy.
    icing.lathe([[0,0],[R*.91,0],[R,.27],[R,.62],[R*.92,1.08],[R*.79,roofH*.24],[R*.72,roofH*.31],[R*.735,roofH*.335],[R*.64,roofH*.39],[R*.49,roofH*.57],[R*.51,roofH*.59],[R*.41,roofH*.65],[R*.15,roofH*.91],[.06,roofH],[0,roofH]],roofColor,x,base+.55,z);
    for(const [f,rf] of [[.06,.96],[.325,.73],[.58,.49]]){
      icing.torus(R*rf,.17,WHITE,x,base+.55+roofH*f,z,true);
    }
    if(!low){
      const drops=high?22:15;
      for(let j=0;j<drops;j++){
        const a=TAU*j/drops, rr=R*.974;
        icing.ball(.35,.45+(j%3)*.19,.35,CREAM,x+Math.sin(a)*rr,base+.82,z+Math.cos(a)*rr);
      }
      for(let j=0;j<8;j++){
        const a=TAU*j/8;
        icing.beam(V(x+Math.sin(a)*R*.89,base+1.9,z+Math.cos(a)*R*.89),V(x+Math.sin(a)*R*.16,base+.55+roofH*.9,z+Math.cos(a)*R*.16),.075,GOLD);
      }
    }
    icing.ball(.54,.65,.54,GOLD,x,roofTop+.56,z);
    stone.cyl(.085,.12,3.18,GOLD,x,roofTop+2,z,8);
    icing.ball(.19,.19,.19,LEMON,x,roofTop+3.61,z);
    flags.push({x,y:roofTop+3.28,z,size:big?1.16:.92,phase:flags.length*1.79,c:big?RED:flags.length%2?PINK:MINT});
  }

  for(const s of [-1,1]){
    tower(s*23.5,0,7.22,37.7,51.5,s<0?ROSE:TEAL,'wing');
    for(const f of [-1,1]){
      tower(s*38.55,f*6.2,5.12,32.6,44.1,(s===f)?VIOLET:PINK,'outer');
      tower(s*14.12,f*9.39,3.12,17.4,21.5,RED,'bastion');
    }
  }
  tower(0,0,8.05,43.0,55.9,ROSE,'main');

  // Hlavní valená klenba, uvnitř teplá jako upečená sušenka.
  const vaultR=wallX-.03, vaultY=16.05, vaultH=10.9;
  archBand(stone,0,vaultY,0,vaultR,vaultH,.64,22.1,0xb96951,n);
  for(const z of [-10.1,-5.1,0,5.1,10.1]){
    archBand(stone,0,vaultY,z,vaultR-.35,vaultH-.35,.42,.51,CHOC,n);
    candyArch(icing,0,vaultY,z,vaultR-.55,vaultH-.55,.255,low?18:34,WHITE,RED);
    icing.ball(.53,.47,.53,GOLD,0,vaultY+vaultH-.56,z);
  }
  // Podélné a křížové cukrové žebrování.
  for(const a of [PI*.24,PI*.5,PI*.76]){
    const x=(vaultR-.48)*Math.cos(a), y=vaultY+(vaultH-.48)*Math.sin(a);
    icing.beam(V(x,y,-10.8),V(x,y,10.8),.18,GOLD);
  }
  if(!low){
    for(const side of [-1,1]){
      for(const z of [-7.5,-2.5,2.5,7.5]){
        for(const direction of [-1,1]){
          let last=null;
          for(let j=0;j<=10;j++){
            const u=j/10, a=PI*.5*u;
            const p=V(side*(vaultR-.68)*Math.cos(a),vaultY+(vaultH-.68)*Math.sin(a),z+direction*(u-.5)*4.7);
            if(last) icing.beam(last,p,.105,CREAM,6);
            last=p;
          }
        }
      }
    }
  }

  // Vrstvené sušenkové sloupy. Jediná instancovaná síť pro všechny plátky.
  for(const side of [-1,1]){
    const x=side*colX;
    for(const z of [-7.1,0,7.1]){
      stone.cyl(1.75,1.94,1.03,CHOC,x,.48,z);
      icing.cyl(1.66,1.82,.48,CREAM,x,1.19,z);
      const layers=low?8:13, step=12.05/layers;
      for(let j=0;j<layers;j++){
        const y=1.43+j*step;
        const r=1.21+.07*Math.cos(j*1.7);
        cookies.push({x,y:y+step*.33,z,sx:r,sy:step*.66,sz:r,c:j%2?BISCUIT:HONEY,ry:j*.28});
        cookies.push({x,y:y+step*.826,z,sx:r*.965,sy:step*.325,sz:r*.965,c:j%3?CREAM:PINK,ry:j*.28});
        if(!low&&j%2===0){
          for(let k=0;k<6;k++){
            const a=k*TAU/6+j*.21;
            icing.ball(.11,.1,.11,CHOC,x+Math.sin(a)*r,y+step*.35,z+Math.cos(a)*r);
          }
        }
      }
      stone.cyl(1.65,1.29,.92,CAKE,x,13.91,z);
      icing.cyl(1.82,1.62,.46,CREAM,x,14.58,z);
      stone.cyl(1.89,1.86,.66,GOLD,x,15.12,z);
      icing.cyl(1.68,1.89,.49,WHITE,x,15.69,z);
      for(const dz of [-1,1]){
        icing.beam(V(x,15.85,z),V(side*(colX+2.3),18.3,z+dz*1.66),.24,CREAM);
        icing.beam(V(side*(colX+2.3),18.3,z+dz*1.66),V(side*(wallX-1.1),19.15,z+dz*2.4),.22,GOLD);
      }
      // Vysoké příčné oblouky mezi protilehlými hlavicemi.
      if(side===1){
        candyArch(icing,0,15.72,z,colX,9.58,.25,low?18:32,RED,CREAM);
      }
    }
  }

  // Vitráže ze zářících bonbonů po obou stranách průjezdu.
  for(const side of [-1,1]){
    const x=side*(wallX-.13), ry=side*PI/2;
    for(let j=0;j<4;j++){
      const z=-8.1+j*5.4;
      stone.polygon(windowShape(4.95,12.1),.32,PLUM,x,2.05,z,ry);
      glow.polygon(windowShape(4.39,11.54),.18,GLASS[(j+2)%6],x-side*.25,2.3,z,ry);
      const fx=x-side*.45;
      for(let row=0;row<3;row++){
        for(let k=-1;k<=1;k++){
          const y=3.62+row*2.55, zz=z+k*1.29;
          const pts=[[0,-1.14],[.57,0],[0,1.14],[-.57,0]];
          glow.polygon(pts,.085,GLASS[(row+j+k+7)%6],fx,y,zz,ry);
          if(!low){
            for(let q=0;q<4;q++){
              const a=pts[q],b=pts[(q+1)%4];
              stone.beam(V(fx-side*.07,y+a[1],zz+a[0]),V(fx-side*.07,y+b[1],zz+b[0]),.058,COCOA,5);
            }
          }
        }
      }
      for(const dz of [-2.23,-.66,.66,2.23]) stone.box(.27,8.4,.13,COCOA,fx-side*.09,6.5,z+dz);
      for(const y of [2.39,5.0,7.58,10.1]) stone.box(.28,.15,4.52,GOLD,fx-side*.12,y,z);
      glow.ball(.17,1.4,1.18,LEMON,fx-side*.1,11.4,z);
      icing.add(new THREE.TorusGeometry(1.22,.13,6,low?12:22).rotateY(PI/2),GOLD,fx-side*.24,11.4,z);
      icing.box(.87,.42,5.05,CREAM,x-side*.24,1.96,z);
    }
    // Vyložená galerie s čokoládovým zábradlím.
    const gx=side*(wallX-1.86);
    stone.box(3.85,.69,21.43,CHOC,gx,14.67,0);
    icing.box(4.03,.35,21.68,CREAM,gx,15.14,0);
    const rail=side*(wallX-3.72);
    for(let j=0;j<=20;j++){
      const z=-10.2+j*1.02;
      stone.cyl(.11,.15,1.43,HONEY,rail,15.98,z,8);
      if(j%2===0) icing.ball(.2,.2,.2,GOLD,rail,16.71,z);
    }
    icing.box(.29,.23,21.08,GOLD,rail,16.67,0);
    for(const z of [-8.5,-4.25,0,4.25,8.5]){
      stone.beam(V(side*(wallX-.1),11.8,z),V(rail,14.55,z),.28,CAKE);
    }
    // Praporce s dvojitým vykrojením, hvězdou a zlatou tyčí.
    for(const z of [-3.58,3.58]){
      const bx=side*(colX+.25);
      const pts=[[-1.4,0],[1.4,0],[1.4,-5.45],[0,-4.65],[-1.4,-5.45]];
      stone.polygon(pts,.13,side<0?ROSE:TEAL,bx,14.33,z,PI/2);
      icing.beam(V(bx,14.45,z-1.7),V(bx,14.45,z+1.7),.12,GOLD);
      for(const dz of [-1.67,1.67]) icing.ball(.2,.2,.2,GOLD,bx,14.45,z+dz);
      const star=[];
      for(let j=0;j<10;j++){
        const a=TAU*j/10, r=j%2?.41:.88;
        star.push([Math.sin(a)*r,Math.cos(a)*r]);
      }
      icing.polygon(star,.08,LEMON,bx-side*.13,11.94,z,PI/2);
      for(const dz of [-1.29,1.29]) icing.box(.09,5.1,.08,GOLD,bx-side*.11,11.76,z+dz);
    }
  }

  // Dortový trůn v pravé zadní části síně, natočený k přijíždějícím.
  const tx=-13.55, tz=5.23;
  for(let i=0;i<3;i++){
    stone.cyl(2.68-i*.28,2.76-i*.28,.43,i===1?CREAM:ROSE,tx,.23+i*.43,tz);
    icing.torus(2.67-i*.28,.105,GOLD,tx,.41+i*.43,tz,true);
  }
  stone.box(3.6,1.52,2.84,CAKE,tx,2.02,tz);
  icing.box(3.86,.56,3.0,PINK,tx,2.99,tz);
  stone.box(3.75,4.0,.72,CHOC,tx,4.62,tz+1.19);
  icing.box(3.35,3.85,.72,ROSE,tx,4.8,tz+1.08);
  icing.ball(1.68,1.38,.46,ROSE,tx,6.52,tz+1.08);
  for(const s of [-1,1]){
    icing.cyl(.32,.43,2.4,CREAM,tx+s*1.72,3.64,tz-.7);
    icing.box(.65,.56,2.5,GOLD,tx+s*1.72,4.72,tz+.02);
    icing.ball(.42,.42,.42,RED,tx+s*1.72,4.91,tz-1.05);
    icing.cyl(.16,.2,4.92,GOLD,tx+s*1.79,5.11,tz+1.04);
    icing.ball(.36,.38,.36,GOLD,tx+s*1.79,7.64,tz+1.04);
  }
  icing.polygon([[-1.42,0],[-1.7,1.36],[-.61,.77],[0,1.88],[.61,.77],[1.7,1.36],[1.42,0]],.39,GOLD,tx,7.08,tz+.76);
  glow.ball(.39,.54,.24,MINT,tx,7.83,tz+.5);
  if(!low){
    for(let j=0;j<12;j++){
      const a=TAU*j/12;
      icing.ball(.21,.24,.21,j%2?RED:WHITE,tx+2.06*Math.sin(a),1.47,tz+2.06*Math.cos(a));
    }
  }

  // Tři velké statické dávky, bez přidaných světel a stínů.
  const masonry=stone.mesh(matte), sugar=icing.mesh(shiny), windows=glow.mesh(lit);
  masonry.name='Perník, klenby a koberec';
  sugar.name='Poleva, marcipán a zlato';
  windows.name='Zářící okna a vitráže';
  hall.add(masonry,sugar,windows);
  const battlements=instances(hall,new THREE.BoxGeometry(1,1,1),instanceMat,cubes);
  battlements.name='Cukrové cimbuří';
  const biscuitMesh=instances(hall,new THREE.CylinderGeometry(1,1,1,low?10:18),instanceMat,cookies);
  biscuitMesh.name='Vrstvené sušenkové sloupy';

  // Sdílená geometrie obou lustrů – každý má vlastní bod zavěšení.
  const metal=builder(low,high), lamps=builder(low,high);
  metal.cyl(.085,.115,5.6,GOLD,0,-2.8,0,8);
  for(const y of [-1.25,-2.7,-4.12]) metal.ball(.2,.27,.2,CREAM,0,y,0);
  metal.lathe([[0,-6.64],[.31,-6.58],[.53,-6.1],[.31,-5.57],[0,-5.44]],GOLD,0,0,0);
  metal.torus(2.58,.125,GOLD,0,-6.28,0,true);
  metal.torus(1.49,.12,CREAM,0,-7.16,0,true);
  const arms=low?6:10;
  for(let j=0;j<arms;j++){
    const a=TAU*j/arms, dx=Math.sin(a), dz=Math.cos(a);
    metal.beam(V(0,-5.32,0),V(dx*2.58,-6.28,dz*2.58),.095,GOLD);
    metal.beam(V(dx*2.58,-6.28,dz*2.58),V(dx*2.58,-5.57,dz*2.58),.105,CREAM);
    metal.beam(V(dx*1.49,-7.16,dz*1.49),V(dx*2.58,-6.28,dz*2.58),.075,GOLD);
    const disc=new THREE.CylinderGeometry(.53,.53,.2,low?12:20).rotateX(PI/2).rotateY(a);
    lamps.add(disc,GLASS[j%6],dx*2.58,-5.29,dz*2.58);
    metal.add(new THREE.TorusGeometry(.51,.075,5,low?12:20).rotateY(a),CREAM,dx*2.58,-5.29,dz*2.58);
    if(!low){
      for(let q=0;q<4;q++){
        const b=q*PI/2+.44;
        const radial=V(Math.cos(a)*Math.cos(b),Math.sin(b),-Math.sin(a)*Math.cos(b));
        const p=V(dx*2.72,-5.29,dz*2.72);
        metal.beam(p.clone().addScaledVector(radial,.08),p.clone().addScaledVector(radial,.4),.052,WHITE,5);
      }
    }
    metal.beam(V(dx*1.49,-7.16,dz*1.49),V(dx*1.49,-7.87,dz*1.49),.045,GOLD);
    lamps.ball(.24,.4,.24,j%2?LEMON:MINT,dx*1.49,-8.08,dz*1.49);
  }
  lamps.ball(.82,.95,.82,0xffed94,0,-7.12,0);
  metal.torus(.83,.09,GOLD,0,-7.12,0,true);
  lamps.ball(.33,.48,.33,PINK,0,-8.34,0);
  const chandelierMetal=metal.mesh(shiny), chandelierLight=lamps.mesh(lit);
  const swings=[];
  for(const z of [-4.95,4.95]){
    const pivot=new THREE.Group();
    pivot.name='Lízátkový lustr';
    pivot.position.set(0,26.23,z);
    pivot.add(new THREE.Mesh(chandelierMetal.geometry,shiny),new THREE.Mesh(chandelierLight.geometry,lit));
    hall.add(pivot);swings.push(pivot);
  }

  // Vlnitý praporek se dvěma cípy. Všechny věže sdílejí jednu dávku.
  const flagGeo=(()=>{
    const positions=[], indices=[], slices=low?5:10;
    for(let i=0;i<=slices;i++){
      const u=i/slices, x=3.6*u, z=.34*Math.sin(u*PI*2.45)*u;
      const y=.15*Math.sin(u*PI*2.1);
      const notch=Math.max(0,(u-.65)/.35);
      positions.push(x,y,z,x,y-.85,z,x,y-1.7,z);
      if(i===slices){
        const k=positions.length-6;
        positions[k]-=.85*notch;
      }
      if(i<slices){
        const k=i*3;
        indices.push(k,k+3,k+1,k+1,k+3,k+4,k+1,k+4,k+2,k+2,k+4,k+5);
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setIndex(indices);g.computeVertexNormals();return g;
  })();
  const flagMat=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide});
  const pennants=new THREE.InstancedMesh(flagGeo,flagMat,flags.length);
  pennants.name='Vlající královské praporky';
  pennants.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const flagObject=new THREE.Object3D();
  for(let i=0;i<flags.length;i++) pennants.setColorAt(i,new THREE.Color(flags[i].c));
  pennants.instanceColor.needsUpdate=true;
  // Konzervativní mez pro všechny polohy praporků.
  pennants.boundingSphere=new THREE.Sphere(V(0,51,0),49);
  hall.add(pennants);

  function animate(t){
    for(let i=0;i<swings.length;i++){
      const p=swings[i];
      p.rotation.z=.047*Math.sin(t*1.14+i*1.93);
      p.rotation.x=.031*Math.sin(t*.91+i*2.32);
      p.rotation.y=.065*Math.sin(t*.48+i);
    }
    for(let i=0;i<flags.length;i++){
      const f=flags[i], a=t*2.55+f.phase;
      flagObject.position.set(f.x,f.y,f.z);
      flagObject.rotation.set(.04*Math.sin(a*1.37),.12+.21*Math.sin(a)+.085*Math.sin(a*1.81),.064*Math.sin(a*1.23));
      flagObject.scale.set(f.size*(.96+.04*Math.sin(a*1.65)),f.size,f.size);
      flagObject.updateMatrix();
      pennants.setMatrixAt(i,flagObject.matrix);
    }
    pennants.instanceMatrix.needsUpdate=true;
  }
  animate(0);
  return animate;
}
