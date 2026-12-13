import * as THREE from 'three';
import { mergeParts } from './merge.js';

const COPPER=0xb36a37, BRASS=0xf2bc62, DARK=0x663d2e, CREAM=0xffe6ad;
const GREEN=0x75dfaa, RED=0xef5640, AMBER=0xffc64d, GOLD=0xffdb77;
const CHOC=0x432333, COCOA=0x784031, CARAMEL=0xd98738, TOFFEE=0xa95028;
const MINT=0x3ab897, BERRY=0xc73252, MILK=0xfff3d0, TEAL=0x236b70;
const LIGHT=0xffe598, AQUA=0x8cffe0, PINK=0xff987b, WHITE=0xfff9df;
const PI=Math.PI, TAU=2*PI, H=PI/2;

// Dílenský přípravek: lokální souřadnice, barevné vrcholy a vnořené rámy.
function builder(low,high){
  const parts=[], color=new THREE.Color();
  const seg=low?12:high?32:24;
  const curve=low?16:high?48:32;
  let frame=new THREE.Matrix4();

  function at(x,y,z,ry,fn){
    const old=frame;
    const m=new THREE.Matrix4().makeRotationY(ry);
    m.setPosition(x,y,z);
    frame=old.clone().multiply(m);
    fn();
    frame=old;
  }

  function add(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    if(rx)g.rotateX(rx);
    if(ry)g.rotateY(ry);
    if(rz)g.rotateZ(rz);
    g.translate(x,y,z);
    g.applyMatrix4(frame);
    color.set(c);
    const a=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<a.length;i+=3)color.toArray(a,i);
    g.setAttribute('color',new THREE.BufferAttribute(a,3));
    parts.push({geo:g,k:0});
  }

  function box(w,h,d,c,x,y,z,rz=0,ry=0,rx=0){
    add(new THREE.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);
  }
  function cyl(rt,rb,h,c,x,y,z,rx=0,rz=0,n=seg){
    add(new THREE.CylinderGeometry(rt,rb,h,n),c,x,y,z,rx,0,rz);
  }
  function cone(r,h,c,x,y,z,n=seg){
    add(new THREE.ConeGeometry(r,h,n),c,x,y,z);
  }
  function ball(r,c,x,y,z,sx=1,sy=1,sz=1){
    const g=new THREE.SphereGeometry(r,low?8:16,low?6:10);
    g.scale(sx,sy,sz);
    add(g,c,x,y,z);
  }
  function torus(r,t,c,x,y,z,rx=0,ry=0,rz=0){
    add(new THREE.TorusGeometry(r,t,low?5:8,curve),c,x,y,z,rx,ry,rz);
  }
  function lathe(profile,c,x,y,z,n=seg){
    const p=profile.map(v=>new THREE.Vector2(v[0],v[1]));
    add(new THREE.LatheGeometry(p,n),c,x,y,z);
  }

  // Uzavřený objem vytažený kolmo z roviny XY.
  function polygon(points,depth,c,x,y,z){
    const shape=new THREE.Shape();
    shape.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++)shape.lineTo(points[i][0],points[i][1]);
    shape.closePath();
    const g=new THREE.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:false});
    add(g,c,x,y,z-depth/2);
  }

  // Eliptická archivolta se skutečnou přední, zadní i vnitřní stěnou.
  function arch(rx,ry,width,depth,c,x,y,z,a=0,b=PI){
    const n=Math.max(2,Math.ceil(curve*(b-a)/PI));
    const p=[];
    for(let i=0;i<=n;i++){
      const t=a+(b-a)*i/n;
      p.push([(rx+width)*Math.cos(t),(ry+width)*Math.sin(t)]);
    }
    for(let i=n;i>=0;i--){
      const t=a+(b-a)*i/n;
      p.push([rx*Math.cos(t),ry*Math.sin(t)]);
    }
    polygon(p,depth,c,x,y,z);
  }

  // Zdivo nad obloukem, nikoliv plná stěna přes otvor.
  function vault(rx,ry,top,depth,c,x,y,z){
    const p=[[-rx,top],[rx,top]];
    for(let i=0;i<=curve;i++){
      const t=PI*i/curve;
      p.push([rx*Math.cos(t),ry*Math.sin(t)]);
    }
    polygon(p,depth,c,x,y,z);
  }

  function geometry(){
    const g=mergeParts(parts,0xffffff);
    for(const p of parts)p.geo.dispose();
    parts.length=0;
    g.computeBoundingSphere();
    return g;
  }
  return {add,at,box,cyl,cone,ball,torus,lathe,polygon,arch,vault,geometry};
}

// Jediný model kola, včetně zubů, loukotí a dvoustupňového náboje.
function gearGeometry(low,high){
  const b=builder(low,high);
  const teeth=low?16:24;
  b.torus(.767,.105,BRASS,0,0,0);
  b.torus(.655,.045,COPPER,0,0,0);
  b.torus(.81,.035,GOLD,0,0,.075);
  b.torus(.81,.035,GOLD,0,0,-.075);
  for(let i=0;i<teeth;i++){
    const a=TAU*i/teeth;
    b.box(.15,low?.17:.112,.23,i%4===0?GOLD:BRASS,
      Math.cos(a)*.909,Math.sin(a)*.909,0,a);
  }
  for(let i=0;i<8;i++){
    const a=i*TAU/8;
    b.box(.57,.093,.142,i%2?COPPER:BRASS,
      .422*Math.cos(a),.422*Math.sin(a),0,a);
    if(!low){
      b.cyl(.027,.027,.195,CREAM,.576*Math.cos(a),.576*Math.sin(a),0,H);
    }
  }
  b.cyl(.236,.236,.26,COPPER,0,0,0,H);
  b.cyl(.165,.165,.32,GOLD,0,0,0,H);
  b.cyl(.083,.083,.37,CHOC,0,0,0,H,0,8);
  b.torus(.16,.026,CREAM,0,0,.165);
  b.torus(.16,.026,CREAM,0,0,-.165);
  return b.geometry();
}

function handGeometry(low,high){
  const b=builder(low,high);
  b.polygon([[-.16,-.22],[.16,-.22],[.12,.68],[.25,.69],[0,1],[-.25,.69],[-.12,.68]],
    .15,CHOC,0,0,0);
  b.box(.085,.73,.035,GOLD,0,.32,.09);
  b.ball(.14,RED,0,-.19,0,1,1,.65);
  b.ball(.105,GOLD,0,.69,.08,1,1,.55);
  return b.geometry();
}

function pistonGeometry(low,high){
  const b=builder(low,high);
  b.cyl(.32,.32,5.8,CREAM,0,0,0);
  b.cyl(.46,.46,1.1,COPPER,0,2.25,0);
  b.cyl(.91,.91,.65,BRASS,0,3.05,0);
  b.cyl(.97,.97,.19,GREEN,0,3.35,0);
  b.cyl(.88,.88,.35,CHOC,0,-2.78,0);
  b.ball(.47,GOLD,0,-3.02,0);
  return b.geometry();
}

function pendulumGeometry(low,high){
  const b=builder(low,high);
  b.cyl(.25,.25,13.7,BRASS,0,-6.85,0);
  b.cyl(.105,.105,13.4,CREAM,0,-6.7,.23);
  for(const y of [-1.1,-3.9,-9.9,-11.5]){
    b.cyl(.43,.43,.27,COPPER,0,y,0);
    b.cyl(.45,.45,.09,GOLD,0,y+.15,0);
  }
  b.cyl(1.12,1.12,1.4,COPPER,0,0,0,H);
  b.cyl(.74,.74,1.6,GOLD,0,0,0,H);
  b.ball(2.28,COPPER,0,-13.7,0,1,1,.43);
  b.cyl(2.07,2.07,1.18,BRASS,0,-13.7,0,H);
  b.torus(2.13,.19,GOLD,0,-13.7,.51);
  b.torus(2.13,.19,GOLD,0,-13.7,-.51);
  for(const side of [-1,1]){
    b.cyl(1.62,1.62,.16,TEAL,0,-13.7,side*.68,H);
    b.torus(1.59,.11,GREEN,0,-13.7,side*.8);
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      b.box(.14,.44,.13,CREAM,1.24*Math.sin(a),-13.7+1.24*Math.cos(a),side*.81,-a);
    }
    b.polygon([[0,1.08],[.32,.31],[1.02,0],[.32,-.31],[0,-1.08],[-.32,-.31],[-1.02,0],[-.32,.31]],
      .14,GOLD,0,-13.7,side*.88);
    b.ball(.34,RED,0,-13.7,side*1.01,1,1,.6);
  }
  return b.geometry();
}

export function buildOrlojTower(root,track,quality){
  const low=quality==='low', high=quality==='high';
  const main=track.main;
  const origin=main.at(1015,0,{});
  const yaw=origin.yaw, cs=Math.cos(yaw), sn=Math.sin(yaw);
  const group=new THREE.Group();
  group.name='Věž Karamelového orloje';
  group.position.set(origin.x,origin.y,origin.z);
  group.rotation.y=yaw;
  root.add(group);

  // Ve zdejších souřadnicích míří +Z po trati a +X doleva.
  const stone=builder(low,high), metal=builder(low,high), glow=builder(low,high);
  const matte=new THREE.MeshLambertMaterial({vertexColors:true});
  const shiny=new THREE.MeshPhongMaterial({vertexColors:true,shininess:46,specular:0x66442b});
  const luminous=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  const gears=[], hands=[], pistons=[], chimneys=[];
  const sides=[-1,1];

  function frame(x,y,z,ry,fn){
    stone.at(x,y,z,ry,()=>metal.at(x,y,z,ry,()=>glow.at(x,y,z,ry,fn)));
  }
  function staticMesh(b,mat,name){
    const m=new THREE.Mesh(b.geometry(),mat);
    m.name=name;
    group.add(m);
    return m;
  }
  function instances(geo,mat,count,name){
    const mesh=new THREE.InstancedMesh(geo,mat,count);
    mesh.name=name;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // Rozsah pohybu je větší než výchozí rozsah geometrie.
    mesh.frustumCulled=false;
    group.add(mesh);
    return mesh;
  }
  function gear(x,y,z,r,ry,speed,phase=0,depth=4.3,rx=0){
    gears.push({x,y,z,r,ry,speed,phase,depth,rx});
  }

  // Celistvý sokl pod náspem. Horní plocha je bezpečně pod vozovkou.
  stone.box(48,47.4,54,COCOA,0,-25.3,0);
  stone.box(50,3.2,55.6,CHOC,0,-47.4,0);
  stone.box(49.4,2.2,55,TOFFEE,0,-3,0);
  stone.box(50,.65,55.4,COPPER,0,-1.95,0);
  for(const y of [-39,-29,-19,-9]){
    stone.box(48.85,.8,54.8,COPPER,0,y,0);
    stone.box(49,.2,55,CARAMEL,0,y+.47,0);
  }
  for(const side of sides){
    for(let z=-24;z<=24;z+=8){
      stone.box(2.2,46,2.7,DARK,side*24,-24.4,z);
      stone.box(2.45,2.4,3,TOFFEE,side*24,-3.1,z);
    }
    for(const x of [-20,-10,0,10,20]){
      stone.box(2.6,45,2,DARK,x,-24.25,side*27);
    }
    // Boční podlahy nepřekrývají trať ani její točnu.
    stone.box(6.4,2.5,53.6,CARAMEL,side*20.8,-.7,0);
    stone.box(6.35,.22,53.5,CREAM,side*20.8,.61,0);
    stone.box(.32,.27,53.5,BRASS,side*17.8,.71,0);
  }

  // Nosná síň s tlustými obvodovými stěnami a vysokou kazetovou klenbou.
  for(const side of sides){
    stone.box(3,31.6,54,CARAMEL,side*22.5,14.8,0);
    stone.box(3.4,1.4,54.4,TOFFEE,side*22.5,1.1,0);
    stone.box(3.65,.46,54.5,CREAM,side*22.5,2.02,0);
    stone.box(3.5,1.1,54.5,COPPER,side*22.5,28.7,0);
  }
  stone.box(48.6,2.2,54.6,COCOA,0,30.65,0);
  stone.box(49.5,.65,55.5,COPPER,0,31.85,0);
  stone.box(50,.48,56,CREAM,0,32.38,0);
  stone.box(48.8,.65,54.8,TOFFEE,0,32.94,0);
  stone.box(46.5,.8,52.4,CARAMEL,0,33.65,0);
  stone.box(44.6,.38,50.6,CREAM,0,34.22,0);

  // Členění stropu, svítící pásy a zlaté kazety.
  for(let z=-24;z<=24;z+=8){
    stone.box(42.2,.85,.83,COPPER,0,29.35,z);
    metal.box(41.8,.19,.91,GOLD,0,28.88,z);
    for(const side of sides){
      stone.box(7.1,.73,.9,TOFFEE,side*17.8,27.29,z,side*.54);
      glow.box(5.6,.12,.44,AMBER,side*17.6,27.04,z,side*.54);
    }
  }
  for(const x of [-13,-6.5,6.5,13]){
    metal.box(.46,.47,52,BRASS,x,29.12,0);
    glow.box(.22,.08,51.8,LIGHT,x,28.84,0);
  }
  if(!low){
    for(let z=-20;z<=20;z+=8){
      for(const x of [-10,10]){
        metal.torus(2.16,.12,BRASS,x,29.43,z,H);
        glow.cyl(1.75,1.75,.13,LIGHT,x,29.42,z);
        metal.cyl(.38,.38,.24,COPPER,x,29.31,z);
      }
    }
  }

  // Okno s barevným sklem, obloukem a příčkami.
  function window(x,y,z,w,h,inside=false){
    const r=w*.5, straight=h-r;
    stone.box(w+.48,straight+.25,.38,inside?COCOA:TOFFEE,x,y+straight*.5,z);
    glow.box(w,straight,.18,inside?AQUA:LIGHT,x,y+straight*.5,z+.22);
    glow.cyl(r,r,.18,inside?LIGHT:AQUA,x,y+straight,z+.22,H);
    metal.arch(r,r,.24,.38,BRASS,x,y+straight,z+.33);
    for(const s of sides){
      metal.box(.24,straight+.2,.39,BRASS,x+s*(r+.12),y+straight*.5,z+.33);
    }
    metal.box(w+.8,.32,.69,COPPER,x,y-.12,z+.24);
    metal.box(.15,h,.19,CREAM,x,y+h*.5,z+.42);
    metal.box(w,.16,.2,CREAM,x,y+straight*.61,z+.43);
    if(!low){
      metal.torus(r*.43,.085,GOLD,x,y+straight,z+.45);
      glow.ball(.21,PINK,x,y+straight,z+.49,1,1,.55);
    }
  }

  function lamp(x,y,z,r=.62){
    metal.cyl(r*.62,r*.77,.27,COPPER,x,y+r*.86,z);
    metal.cyl(r*.81,r*.59,.25,BRASS,x,y-r*.85,z);
    glow.ball(r,LIGHT,x,y,z,1,1.18,1);
    metal.torus(r*.98,.062,COPPER,x,y,z,H);
    if(!low)metal.ball(r*.24,RED,x,y-r*1.28,z);
  }

  // Zvony z profilovaného bronzu s lemem a srdcem.
  function bell(x,y,z,r){
    const profile=[[0,1.42],[.25,1.42],[.43,1.32],[.49,1.18],[.55,.68],[.7,.35],[.92,.15],[1,.1],[1,0],[.91,-.06],[.85,.03],[.65,.24],[.47,.64],[.39,1.1],[.22,1.24],[0,1.24]];
    metal.lathe(profile.map(p=>[p[0]*r,p[1]*r]),BRASS,x,y,z);
    metal.torus(.96*r,.075*r,GOLD,x,y+.04*r,z,H);
    metal.torus(.53*r,.045*r,COPPER,x,y+.87*r,z,H);
    metal.cyl(.065*r,.065*r,.97*r,DARK,x,y+.36*r,z);
    metal.ball(.19*r,COPPER,x,y-.12*r,z);
    metal.torus(.24*r,.065*r,BRASS,x,y+1.53*r,z);
  }

  // Figurky perníkových hodinářů na portálech.
  function figure(x,y,z,i){
    const coat=i%2?RED:MINT;
    metal.cyl(.83,1.02,.36,BRASS,x,y,z);
    stone.cyl(.49,.77,1.37,coat,x,y+.87,z);
    stone.ball(.62,CARAMEL,x,y+1.97,z);
    stone.ball(.49,CREAM,x,y+1.93,z+.28,1,.82,.62);
    stone.cyl(.76,.73,.17,CHOC,x,y+2.41,z);
    stone.cyl(.45,.56,.58,coat,x,y+2.75,z);
    metal.ball(.17,GOLD,x,y+3.1,z);
    for(const s of sides){
      stone.box(.27,1.04,.32,coat,x+s*.72,y+1.19,z,s*.53);
      stone.ball(.22,CREAM,x+s*.96,y+1.61,z);
      stone.ball(.075,CHOC,x+s*.17,y+2.04,z+.57);
    }
    stone.ball(.105,RED,x,y+1.89,z+.59);
    metal.box(.085,1.3,.085,BRASS,x+.99,y+1.97,z);
    metal.ball(.22,GOLD,x+.99,y+2.64,z);
    if(!low){
      for(let k=0;k<3;k++)metal.ball(.075,GOLD,x,y+.61+k*.3,z+.64);
    }
  }

  // Oba portály jsou orientované ven. Světlost mezi pilíři je 36 m.
  for(const end of sides){
    frame(0,0,end*26.05,end<0?PI:0,()=>{
      for(const s of sides){
        stone.box(5.2,31.4,2.4,CARAMEL,s*21.4,14.9,0);
        stone.box(1.1,13.3,3.2,COCOA,s*18.65,6.15,.18);
        metal.box(.35,12.6,3.34,BRASS,s*18.12,6.3,.18);
        stone.box(.68,12.7,3.45,CREAM,s*18.72,6.34,.2);
        stone.box(2.05,1.42,3.8,TOFFEE,s*19.03,.75,.29);
        metal.box(2.25,.58,3.95,GOLD,s*19.03,12.45,.29);
        metal.box(1.95,.31,3.9,COPPER,s*19.03,11.91,.29);
        window(s*21.43,4.3,1.24,2.25,6.1);
        lamp(s*21.38,13.9,1.99,.76);
        if(!low)window(s*21.35,16.3,1.24,2.3,7.3);
      }
      stone.vault(18.8,12.15,18.05,2.4,CARAMEL,0,12.45,0);
      stone.arch(18.05,11.4,.74,3.12,COCOA,0,12.45,.05);
      metal.arch(17.93,11.28,.23,3.35,BRASS,0,12.45,.08);
      stone.arch(18.78,12.13,.82,3.0,CREAM,0,12.45,.2);
      metal.arch(19.58,12.93,.43,2.95,COPPER,0,12.45,.35);
      metal.arch(20.05,13.4,.23,2.84,GOLD,0,12.45,.52);
      if(!low){
        const count=high?27:19;
        for(let i=0;i<count;i++){
          const a=(i+.06)*PI/count, b=(i+.94)*PI/count;
          stone.arch(18.88,12.23,.48,.32,i%2?MILK:AMBER,0,12.45,1.89,a,b);
        }
      }
      metal.polygon([[-1.35,.9],[1.35,.9],[.82,-1.22],[0,-1.68],[-.82,-1.22]],.81,BRASS,0,25.91,1.96);
      glow.ball(.57,AQUA,0,25.85,2.43,1,1,.52);
      for(const s of sides){
        metal.box(4.3,.44,1.65,BRASS,s*8.0,25.48,1.9);
        figure(s*8,25.88,2.06,s<0?0:1);
        if(!low){
          metal.box(3.6,.45,1.55,COPPER,s*13.24,22.62,1.88);
          figure(s*13.24,23.03,2.03,s<0?1:0);
        }
      }
      stone.box(46.2,.75,3.15,TOFFEE,0,30.03,.12);
      metal.box(46.5,.28,3.36,GOLD,0,29.55,.19);
      for(let i=-5;i<=5;i++){
        const x=i*3.83;
        stone.ball(.85,i%2?CREAM:MILK,x,31.27,1.52,2.25,.78,.78);
        if(!low)stone.ball(.28,i%2?RED:GREEN,x,31.85,1.86);
      }
      // Vnitřní strana portálu má vlastní lem a lampy.
      metal.arch(18.12,11.47,.42,.57,GOLD,0,12.45,-1.44);
      for(const s of sides)lamp(s*19.15,11.02,-1.98,.54);
    });
    gear(0,28.34,end*28.3,2.27,end<0?PI:0,end*.35,.1,2.2);
  }

  // Dvě dlouhé fasády, opěráky, okna a boční strojovny.
  for(const side of sides){
    frame(side*24,0,0,side*H,()=>{
      for(let i=-2;i<=2;i++){
        const x=i*9.2;
        window(x,5.4,.09,5.15,12.65);
        if(!low)window(x,20.63,.09,4.4,6.2);
      }
      for(let i=-3;i<=3;i++){
        const x=i*8;
        stone.box(1.25,29.6,1.5,TOFFEE,x,14.42,.58);
        stone.box(1.8,2.35,2.25,COCOA,x,1.34,.83);
        stone.box(1.75,.52,2.35,CREAM,x,2.73,.84);
        stone.box(1.72,.67,2.3,CREAM,x,27.58,.83);
        metal.box(.38,23.8,.42,BRASS,x,15.2,1.47);
        if(i%2===0){
          stone.box(2.55,9.1,3.55,TOFFEE,x,4.64,1.51);
          stone.box(2.55,8.1,2.88,CARAMEL,x,12.61,1.24);
          stone.box(2.68,.63,3.1,CREAM,x,16.88,1.32);
          stone.box(2.6,47.5,3.42,COCOA,x,-24.3,1.42);
          stone.box(2.91,2.2,3.82,COPPER,x,-1.78,1.5);
        }
      }
      metal.box(53.9,.45,.98,BRASS,0,19.33,.57);
      stone.box(54,.55,1.18,CREAM,0,28.74,.55);
      for(let i=-2;i<=2;i++){
        const x=i*9.2;
        metal.cyl(.57,.57,3.85,COPPER,x,15.15,2.12,H);
        metal.cyl(1.12,1.12,.45,BRASS,x,15.15,3.97,H);
      }
    });
    for(let i=-2;i<=2;i++){
      const r=i%2===0?6.01:3.81;
      gear(side*28.15,15.15,-side*i*9.2,r,side*H,(i%2===0?.18:-.285)*side,.12*i,5.8);
    }
    // Opakované vnitřní strojní sloupy a zářící vitráže.
    frame(side*21.02,0,0,-side*H,()=>{
      for(let i=-2;i<=2;i++){
        const x=i*9.4;
        window(x,12.15,.03,5.6,13.95,true);
        window(x,2.35,.04,4.55,6.35,true);
      }
      for(let i=-3;i<=3;i++){
        const x=i*8;
        stone.box(1.15,27.93,1.1,COCOA,x,14.7,.4);
        metal.box(.38,26.6,.36,COPPER,x,14.7,1.03);
        stone.box(1.85,1.25,1.73,TOFFEE,x,1.34,.7);
        metal.box(1.62,.38,1.65,BRASS,x,2.04,.68);
        metal.box(1.73,.4,1.65,GOLD,x,26.9,.68);
        lamp(x,7.33,1.53,.67);
      }
    });

    // Galerie leží celá mimo průjezdný profil.
    stone.box(3.55,.66,50.5,COCOA,side*19.25,10.1,0);
    metal.box(3.7,.22,50.6,BRASS,side*19.25,10.52,0);
    stone.box(.35,.43,50.6,CREAM,side*17.53,10.02,0);
    for(const y of [11.05,11.89])metal.box(.18,.16,50.4,BRASS,side*17.62,y,0);
    const railStep=low?3.12:1.56;
    for(let z=-24.96;z<=25.01;z+=railStep){
      metal.cyl(.101,.125,1.44,COPPER,side*17.62,11.26,z,0,0,8);
      if(!low)metal.ball(.146,GOLD,side*17.62,11.99,z);
    }
    for(let z=-24;z<=24;z+=8){
      stone.box(.89,3.7,.75,TOFFEE,side*19.18,8.6,z,side*.67);
      metal.cyl(.58,.58,.67,BRASS,side*18.96,9.74,z);
      if(!low)lamp(side*17.78,13.01,z,.41);
    }

    // Hlavní podélné hřídele uvnitř galerie.
    for(const y of [4.55,16.8,24.75]){
      metal.cyl(.31,.31,49.3,COPPER,side*19.94,y,0,H);
      for(let z=-24;z<=24;z+=8){
        metal.cyl(.59,.59,.76,BRASS,side*19.94,y,z,H);
        metal.cyl(.64,.64,.19,GREEN,side*19.94,y,z+.3,H);
      }
    }

    // Několik hloubkových vrstev soukolí za zábradlím i nad ním.
    const wallGears=[[-19,18.9,5.6],[-9.2,17.1,4.82],[1.4,19.5,6.55],[13.1,17.8,5.55],[22.1,19.7,3.73]];
    for(let i=0;i<wallGears.length;i++){
      const [z,y,r]=wallGears[i];
      const x=side*(i%2?18.66:19.18);
      gear(x,y,z,r,side*H,side*(i%2?-.28:.206),i*.4,3.7);
      metal.cyl(.43,.43,3.65,COPPER,side*19.48,y,z,0,H);
      metal.cyl(.73,.73,.28,GOLD,side*17.84,y,z,0,H);
    }
    for(let i=0;i<5;i++){
      const z=-20+i*10;
      gear(side*18.74,5.4,z,3.71,side*H,side*(i%2?.37:-.31),i*.38,3.3);
    }
    if(!low){
      for(let i=0;i<4;i++){
        gear(side*17.98,24.3,-15+i*10,3.12,side*H,side*(i%2?-.43:.43),i*.63,2.8);
      }
    }

    // Mosazné válce s pohyblivými ojnicemi.
    for(const z of [-20,-7,7,20]){
      const x=side*18.6;
      metal.cyl(1.13,1.13,3.23,COPPER,x,2.55,z);
      metal.cyl(1.27,1.27,.33,BRASS,x,1.02,z);
      metal.cyl(1.26,1.26,.37,GOLD,x,4.16,z);
      metal.cyl(.81,.81,.3,CHOC,x,4.37,z);
      pistons.push({x,y:5.65,z,phase:z*.34+side*1.6});
    }
  }

  // Velká příčná soukolí nad vozovkou. Nejnižší zub je nad 12 m.
  for(const end of sides){
    const z=end*17.3;
    gear(-6.55,20.53,z,7.35,0,end*.199,.12,6.8);
    gear(6.62,20.26,z,6.86,0,-end*.214,.21,6.8);
    gear(.3,25.77,end*13.52,3.38,0,end*.43,.35,4.7);
    for(const x of [-6.55,6.62]){
      metal.cyl(.45,.45,7.65,COPPER,x,20.45,end*17.3,H);
      for(const q of [-1,1]){
        metal.cyl(.91,.91,.44,BRASS,x,20.45,end*17.3+q*3.59,H);
        metal.box(.68,8.78,.72,COPPER,x,24.83,end*17.3+q*3.59);
        metal.box(1.28,.38,1.04,GOLD,x,28.95,end*17.3+q*3.59);
      }
    }
    // Vodorovné převody pod stropem jsou vidět zespodu.
    for(const s of sides){
      gear(s*10.7,27.06,end*6.95,5.44,0,s*end*.24,.27,4.4,H);
      metal.cyl(.48,.48,3.25,COPPER,s*10.7,27.9,end*6.95);
      metal.cyl(.84,.84,.41,BRASS,s*10.7,26.16,end*6.95);
    }
    for(const s of sides){
      const x=s*13.7;
      metal.box(.35,3.85,.35,COPPER,x,27.28,end*22.3);
      bell(x,21.96,end*22.3,2.16);
    }
  }

  // Příhradový nosník a závěs třináctimetrového kyvadla.
  stone.box(40.7,1.23,1.45,COCOA,0,28.73,0);
  metal.box(40.55,.31,1.64,BRASS,0,28.02,0);
  for(const s of sides){
    metal.box(11.9,.67,1.1,COPPER,s*10.7,26.66,0,s*.31);
    metal.cyl(1.43,1.43,2.15,BRASS,0,28.56,s*.31,H);
  }
  glow.cyl(.58,.58,2.89,AQUA,0,28.56,0,H);

  // Nárožní věžičky s krémovým cimbuřím a malinovou špicí.
  function turret(x,z){
    stone.cyl(3.05,3.53,34.7,TOFFEE,x,16.2,z,0,0,12);
    stone.cyl(3.66,3.72,1.55,COCOA,x,.76,z,0,0,12);
    for(const y of [2.1,10.9,21.4,30.7,33.6]){
      stone.cyl(3.27,3.34,.53,CREAM,x,y,z,0,0,12);
      metal.cyl(3.38,3.38,.18,BRASS,x,y+.33,z,0,0,12);
    }
    stone.cyl(3.25,3.27,4.75,CARAMEL,x,35.95,z,0,0,12);
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      frame(x+Math.sin(a)*3.14,0,z+Math.cos(a)*3.14,a,()=>{
        glow.box(.98,2.51,.18,i%2?AQUA:LIGHT,0,36.01,.07);
        metal.box(1.24,.21,.32,BRASS,0,34.71,.12);
        if(!low){
          metal.arch(.49,.49,.12,.24,BRASS,0,37.26,.15);
          glow.cyl(.49,.49,.16,LIGHT,0,37.26,.1,H);
        }
      });
    }
    stone.cyl(3.73,3.42,.77,CREAM,x,38.52,z,0,0,12);
    metal.cyl(3.82,3.82,.23,GOLD,x,38.99,z,0,0,12);
    stone.lathe([[0,0],[3.77,0],[3.72,.42],[3.01,1.04],[2.44,1.9],[2.13,3.14],[1.27,4.27],[.48,5.51],[0,6.4]],BERRY,x,39.07,z);
    metal.torus(2.49,.12,GOLD,x,40.91,z,H);
    stone.torus(3.32,.24,CREAM,x,39.79,z,H);
    metal.ball(.56,BRASS,x,45.34,z);
    stone.cone(.29,1.61,MINT,x,46.28,z,8);
  }
  for(const sx of sides)for(const sz of sides)turret(sx*22.17,sz*24.13);

  // Komíny z čokoládových trubek s cukrovou párou.
  for(const side of sides){
    for(const end of sides){
      const x=side*17.26,z=end*13.74;
      const h=end<0?10.9:8.4;
      stone.cyl(1.43,1.91,h,COCOA,x,34.03+h*.5,z);
      for(let j=0;j<4;j++){
        const y=35.12+j*(h-1.33)/4;
        stone.cyl(1.79-j*.09,1.84-j*.09,.53,j%2?CREAM:CARAMEL,x,y,z);
      }
      metal.cyl(1.96,1.66,.79,COPPER,x,34.02+h,z);
      stone.cyl(1.97,1.97,.27,CREAM,x,34.54+h,z);
      stone.cyl(1.33,1.33,.16,CHOC,x,34.72+h,z);
      chimneys.push({x,y:34.9+h,z});
    }
  }

  // Tělo hodinové věže a odstupňované římsy.
  stone.box(26.8,24,26.8,TOFFEE,0,45.32,0);
  stone.box(28.6,1.42,28.6,COCOA,0,34.66,0);
  stone.box(29,.64,29,CREAM,0,35.69,0);
  metal.box(28.6,.37,28.6,BRASS,0,36.19,0);
  stone.box(27.8,.87,27.8,CREAM,0,55.77,0);
  metal.box(28.2,.47,28.2,COPPER,0,56.44,0);
  stone.box(29.2,.69,29.2,CARAMEL,0,57.01,0);
  stone.box(30.35,.56,30.35,CREAM,0,57.62,0);
  metal.box(30.55,.23,30.55,GOLD,0,58.01,0);

  // Arkýře jsou zasazené do nároží centrální věže.
  for(const sx of sides)for(const sz of sides){
    const x=sx*12.84,z=sz*12.84;
    stone.cyl(1.84,1.96,19.65,CARAMEL,x,46.02,z,0,0,8);
    stone.cyl(2.23,1.91,1.07,CREAM,x,36.68,z,0,0,8);
    metal.cyl(2.16,2.16,.33,BRASS,x,55.41,z,0,0,8);
    for(const a of [Math.atan2(sx,sz),Math.atan2(sx,sz)+.61,Math.atan2(sx,sz)-.61]){
      frame(x+Math.sin(a)*1.79,0,z+Math.cos(a)*1.79,a,()=>{
        glow.box(.82,11.5,.18,AQUA,0,46,.05);
        metal.box(.97,.23,.29,BRASS,0,40.22,.09);
        metal.box(.97,.23,.29,BRASS,0,51.78,.09);
        if(!low)metal.box(.14,11.5,.24,CREAM,0,46,.11);
      });
    }
  }

  // Čtyři ciferníky: průměr vnějšího prstence přes 20 metrů.
  const clockY=46.12, faceZ=13.59;
  for(let f=0;f<4;f++){
    const a=f*H;
    frame(0,clockY,0,a,()=>{
      stone.box(23.3,18.9,.52,CARAMEL,0,0,13.48);
      stone.cyl(10.09,10.09,.84,COCOA,0,0,faceZ+.31,H);
      metal.cyl(9.78,9.78,.66,BRASS,0,0,faceZ+.74,H);
      stone.cyl(9.07,9.07,.47,CREAM,0,0,faceZ+1.14,H);
      glow.cyl(8.52,8.52,.14,0xffedb5,0,0,faceZ+1.45,H);
      metal.torus(9.54,.35,GOLD,0,0,faceZ+1.04);
      metal.torus(8.72,.24,COPPER,0,0,faceZ+1.54);
      metal.torus(6.57,.13,BRASS,0,0,faceZ+1.57);
      metal.torus(6.18,.075,MINT,0,0,faceZ+1.56);
      const ticks=low?12:60;
      for(let i=0;i<ticks;i++){
        const t=i*TAU/ticks;
        const major=low||i%5===0;
        const r=major?7.76:8.14;
        stone.box(major?.36:.105,major?1.07:.43,.23,major?CHOC:COPPER,
          r*Math.sin(t),r*Math.cos(t),faceZ+1.61,-t);
        if(major){
          metal.ball(.21,i%2?COPPER:RED,6.91*Math.sin(t),6.91*Math.cos(t),faceZ+1.65,1,1,.58);
        }
      }
      // Čtyři římské číslice na světlém poli.
      function stroke(x,y,h,angle=0){
        stone.box(.145,h,.17,CHOC,x,y,faceZ+1.67,angle);
      }
      function romanX(x,y){stroke(x,y,1.27,.49);stroke(x,y,1.27,-.49);}
      function romanV(x,y){stroke(x-.215,y,1.17,.39);stroke(x+.215,y,1.17,-.39);}
      romanX(-.54,5.22);stroke(.36,5.22,1.14);stroke(.77,5.22,1.14);
      for(const x of [4.78,5.21,5.64])stroke(x,0,1.2);
      romanV(-.33,-5.21);stroke(.59,-5.21,1.16);
      stroke(-5.83,0,1.16);romanX(-4.9,0);
      for(let i=0;i<8;i++){
        const t=TAU*i/8;
        metal.box(.13,1.11,.11,BRASS,3.61*Math.sin(t),3.61*Math.cos(t),faceZ+1.58,-t);
      }
      metal.torus(2.83,.12,GOLD,0,0,faceZ+1.63);
      metal.cyl(.89,.89,.92,COPPER,0,0,faceZ+2.01,H);
      metal.cyl(.58,.58,.7,GOLD,0,0,faceZ+2.52,H);
      glow.ball(.3,AQUA,0,0,faceZ+2.96,1,1,.57);
    });
    for(let j=0;j<2;j++){
      const d=faceZ+1.93+j*.36;
      hands.push({x:Math.sin(a)*d,y:clockY,z:Math.cos(a)*d,ry:a,
        length:j?7.32:4.98,width:j?1.37:1.75,speed:j?-.178:-.0148333333333,phase:j?-.57:1.06});
    }
  }

  // Ochoz s balustrádou a lucernami.
  for(let f=0;f<4;f++){
    frame(0,0,0,f*H,()=>{
      for(const y of [58.49,59.42])metal.box(29.75,.16,.2,BRASS,0,y,14.76);
      const count=low?10:20;
      for(let i=0;i<=count;i++){
        const x=-14.7+29.4*i/count;
        metal.cyl(.1,.14,1.42,COPPER,x,58.77,14.76,0,0,8);
        if(!low)metal.ball(.15,GOLD,x,59.52,14.76);
      }
      for(const s of sides)lamp(s*11.12,60.16,14.72,.49);
    });
  }

  // Otevřená zvonice se sloupy a velkým centrálním zvonem.
  stone.cyl(10.9,11.85,1.04,COCOA,0,58.69,0,0,0,12);
  stone.cyl(10.68,10.93,.37,CREAM,0,59.41,0,0,0,12);
  for(let i=0;i<8;i++){
    const a=(i+.5)*TAU/8;
    const x=Math.sin(a)*9.15,z=Math.cos(a)*9.15;
    stone.cyl(.62,.94,7.66,CARAMEL,x,63.19,z,0,0,12);
    metal.cyl(1.07,1.1,.61,BRASS,x,59.95,z,0,0,12);
    stone.cyl(1.16,.77,.75,CREAM,x,66.69,z,0,0,12);
    metal.cyl(.81,.81,.31,COPPER,x,63.11,z,0,0,12);
  }
  for(let i=0;i<8;i++){
    const a=i*TAU/8;
    frame(0,0,0,a,()=>{
      stone.arch(3.08,2.09,.49,.85,CARAMEL,0,64.59,8.45);
      metal.arch(3.01,2.02,.17,.92,BRASS,0,64.59,8.46);
    });
  }
  bell(0,60.38,0,4.02);
  metal.cyl(.42,.42,2.03,COPPER,0,66.61,0);
  for(let i=0;i<4;i++){
    const a=i*H;
    bell(Math.sin(a)*7.52,61.68,Math.cos(a)*7.52,1.49);
  }
  stone.cyl(11.66,10.91,.91,COCOA,0,67.29,0,0,0,16);
  metal.cyl(11.87,11.87,.31,BRASS,0,67.88,0,0,0,16);
  stone.cyl(11.9,11.3,.59,CREAM,0,68.29,0,0,0,16);

  // Silueta šlehačkové kupole a vysoké špice.
  stone.lathe([[0,0],[11.62,0],[11.35,.62],[9.57,1.39],[8.43,2.32],[7.75,3.56],[6.84,4.74],[5.23,5.61],[3.58,6.18],[1.84,6.63],[0,6.96]],MINT,0,68.54,0,low?16:32);
  stone.torus(10.54,.39,CREAM,0,69.53,0,H);
  metal.torus(7.85,.22,GOLD,0,71.94,0,H);
  stone.torus(5.35,.28,CREAM,0,74.05,0,H);
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    stone.ball(.49,i%2?RED:AMBER,Math.sin(a)*10.55,69.67,Math.cos(a)*10.55);
    if(!low){
      const x=Math.sin(a)*6.72,z=Math.cos(a)*6.72;
      metal.ball(.33,GOLD,x,73.23,z);
    }
  }
  metal.cyl(1.65,2.43,.86,BRASS,0,75.16,0,0,0,12);
  stone.cone(1.46,3.62,BERRY,0,77.06,0,12);
  metal.ball(.57,GOLD,0,78.97,0);
  metal.cone(.19,.99,BRASS,0,79.68,0,8);

  // Kresba na vozovce sleduje její skutečnou osu, sklon i příčný profil.
  // Končí před s=1024, takže původní točna zůstane v plném rozsahu viditelná.
  function roadPoint(s,d,lift){
    const p=main.at(s,d,{});
    const dx=p.x-origin.x,dz=p.z-origin.z;
    return [cs*dx-sn*dz,p.y-origin.y+lift,sn*dx+cs*dz];
  }
  function roadPatch(n,m,point,c,lift=.047){
    const pos=[],idx=[];
    for(let j=0;j<=m;j++){
      for(let i=0;i<=n;i++){
        const p=point(i/n,j/m);
        const s=p[0];
        const hw=main.hw[main.index(s)];
        const d=Math.max(-hw+.18,Math.min(hw-.18,p[1]));
        pos.push(...roadPoint(s,d,lift));
      }
    }
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const a=j*(n+1)+i,b=a+1,q=a+n+1;
      idx.push(a,q,b,b,q,q+1);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setIndex(idx);
    g.computeVertexNormals();
    glow.add(g,c);
  }
  function floorRing(r1,r2,c){
    roadPatch(low?48:96,2,(u,v)=>{
      const a=u*TAU,r=r1+(r2-r1)*v;
      return [1011.5+r*Math.cos(a),r*Math.sin(a)];
    },c);
  }
  floorRing(10.68,11.12,0xffcf73);
  floorRing(10.13,10.32,0x82ebc2);
  floorRing(7.97,8.16,0xffde8b);
  floorRing(1.18,1.58,0xffbd5e);
  const marks=low?12:60;
  for(let i=0;i<marks;i++){
    const a=i*TAU/marks,major=low||i%5===0;
    const r0=major?8.48:9.41,r1=9.96,w=major?.39:.105;
    roadPatch(major?3:1,1,(u,v)=>{
      const r=r0+(r1-r0)*u,k=(v-.5)*w;
      return [1011.5+r*Math.cos(a)-k*Math.sin(a),r*Math.sin(a)+k*Math.cos(a)];
    },major?0xffe9a9:0xc68b4c,.052);
  }
  for(const [a,length,w,c] of [[.63,7.49,.37,0xffdf8f],[-1.12,5.63,.54,0x7fe4bc]]){
    roadPatch(9,1,(u,v)=>{
      const r=.52+u*(length-.52),k=(v-.5)*w*(1-u*.43);
      return [1011.5+r*Math.cos(a)-k*Math.sin(a),r*Math.sin(a)+k*Math.cos(a)];
    },c,.058);
  }
  roadPatch(16,1,(u,v)=>[1011.5+.92*v*Math.cos(u*TAU),.92*v*Math.sin(u*TAU)],0xffb65e,.064);

  // Statické díly: přesně tři sloučené sítě bez materiálových skupin.
  staticMesh(stone,matte,'Karamelové zdivo, klenby a věž');
  staticMesh(metal,shiny,'Mosaz, měď a konstrukce hodin');
  staticMesh(glow,luminous,'Vitráže, lucerny a kresba ciferníku');

  // Pohyblivé součásti mají společné geometrie bez ohledu na jejich počet.
  const gearMesh=instances(gearGeometry(low,high),shiny,gears.length,'Soukolí orloje');
  const handMesh=instances(handGeometry(low,high),shiny,hands.length,'Osm hodinových ručiček');
  const pistonMesh=instances(pistonGeometry(low,high),shiny,pistons.length,'Písty a ojnice');
  const pendulum=new THREE.Mesh(pendulumGeometry(low,high),shiny);
  pendulum.name='Velké karamelové kyvadlo';
  pendulum.position.set(0,28.56,0);
  group.add(pendulum);

  // Průsvitná cukrová pára: jedna instancovaná síť.
  const steamCount=low?3:high?7:5;
  const vaporGeo=new THREE.SphereGeometry(1,low?7:12,low?5:8);
  const vaporMat=new THREE.MeshBasicMaterial({color:0xfff3df,transparent:true,opacity:.46,depthWrite:false});
  const vapor=instances(vaporGeo,vaporMat,chimneys.length*steamCount,'Cukrová pára');
  vapor.renderOrder=3;

  // Pomocné transformace se za běhu znovu nealokují.
  const dummy=new THREE.Object3D();
  const baseQ=new THREE.Quaternion(),spinQ=new THREE.Quaternion();
  const axisZ=new THREE.Vector3(0,0,1);
  const euler=new THREE.Euler();
  for(const g of gears){
    g.q=new THREE.Quaternion().setFromEuler(euler.set(g.rx,g.ry,0,'YXZ'));
  }
  for(const h of hands){
    h.q=new THREE.Quaternion().setFromEuler(euler.set(0,h.ry,0,'YXZ'));
  }
  function place(mesh,i,x,y,z,sx,sy,sz,q,angle){
    dummy.position.set(x,y,z);
    dummy.scale.set(sx,sy,sz);
    if(q){
      spinQ.setFromAxisAngle(axisZ,angle);
      dummy.quaternion.copy(baseQ.copy(q)).multiply(spinQ);
    }else dummy.quaternion.identity();
    dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);
  }
  function animate(t){
    for(let i=0;i<gears.length;i++){
      const g=gears[i];
      place(gearMesh,i,g.x,g.y,g.z,g.r,g.r,g.depth,g.q,g.phase+t*g.speed);
    }
    gearMesh.instanceMatrix.needsUpdate=true;
    for(let i=0;i<hands.length;i++){
      const h=hands[i];
      place(handMesh,i,h.x,h.y,h.z,h.width,h.length,1,h.q,h.phase+t*h.speed);
    }
    handMesh.instanceMatrix.needsUpdate=true;
    for(let i=0;i<pistons.length;i++){
      const p=pistons[i];
      place(pistonMesh,i,p.x,p.y+Math.sin(t*2.22+p.phase)*.83,p.z,1,1,1,null,0);
    }
    pistonMesh.instanceMatrix.needsUpdate=true;
    // V dolní úvrati zbývá pod závažím přes 12 metrů.
    pendulum.rotation.z=Math.sin(t*1.19)*.625;
    let index=0;
    for(let i=0;i<chimneys.length;i++){
      const c=chimneys[i];
      for(let j=0;j<steamCount;j++){
        const f=((t*.175+j/steamCount+i*.174)%1+1)%1;
        const r=(.48+f*1.54)*(.42+Math.sin(PI*f)*.67);
        const x=c.x+f*2.12+Math.sin(6.28*f+i*1.7)*.47;
        const z=c.z+Math.sin(5.1*f+i)*.71;
        place(vapor,index++,x,c.y+f*8.94,z,r*1.19,r*.91,r,null,0);
      }
    }
    vapor.instanceMatrix.needsUpdate=true;
  }
  animate(0);
  return animate;
}
