import { sceneryMap } from './scenery-maps.js';
import { project, boxUV, surfaceMap } from './workshop-surfaces.js';
// Jednotkové modely pro existující instance. Kmen zachovává poloměr lízátka 0,1 s.
// Barva instance mění jen korunu, polevu nebo okvětní lístky.
import * as THREE from 'three';
import { mergeParts, tintMat } from './merge.js';

// Dvě zakřivené poloviny listu spojené vystouplou žilkou.
function blade(){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([
    0,-.115,0, -.057,-.043,.014, 0,-.043,.045, .057,-.043,.014,
    -.052,.038,.008, 0,.038,.041, .052,.038,.008, 0,.122,-.012
  ],3));
  g.setIndex([0,2,1,0,3,2,1,2,4,4,2,5,2,3,5,5,3,6,4,5,7,5,6,7]);
  g.computeVertexNormals();return g;
}

export function meadowModels(G, materials, low,kind='fruit') {
  const parts = [], c = new THREE.Color();
  function add(geo, color, tint = 0) {
    const p = geo.attributes.position, rgb = new Float32Array(p.count * 3);
    c.set(color);
    for (let i=0; i<p.count; i++) c.toArray(rgb, i*3);
    geo.setAttribute('color', new THREE.BufferAttribute(rgb,3));
    parts.push({geo, k:tint});
  }
  function finish(name) {
    G[name] = mergeParts(parts);
    const crown=name==='orchard';
    if(crown){
      const {uv,tintK}=project(G[name],.93).attributes;
      for(let i=0;i<uv.count;i++)if(!tintK.getX(i))uv.setXY(i,1/256,1/256);
    }
    if(!crown)boxUV(G[name],name==='hill'?1.2:.3);   // květiny a kopce: jemný vzor povrchu
    materials[name] = tintMat(!low,name==='hill'?'cake':'foliage',crown?sceneryMap(kind==='fir'?'fir':'leaves'):surfaceMap(name==='hill'?'sponge':'sugar'));
    for (const part of parts) part.geo.dispose();
    parts.length = 0;
  }
  const round = (x,y,z,r,h,color,tint=0) =>
    add(new THREE.SphereGeometry(1,low?6:9,low?4:6).scale(r,h,r).translate(x,y,z),color,tint);

  // Šroubovitá patra koruny, čokoládový kmen, převislé plody a lístky.
  add(new THREE.CylinderGeometry(.064,.102,1.15,7).translate(0,.485,0),0x74312e);
  if(!low){
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4;
      add(new THREE.CylinderGeometry(.013,.039,.77,4).rotateZ(-.046)
        .translate(.074,.329,0).rotateY(a),i%2?0x9b5031:0x592634);
    }
  }
  if(kind==='fir'){
    // Převislé sněhové límce kopírují zvlnění větví.
    for(let k=0;k<4;k++){
      const r=.62-k*.108;
      // Rampouchy vyrůstají ze spodní hrany sněhového límce.
      if(!low)for(let j=0;j<5;j++){
        const a=(2*Math.PI*j-2.3*k)/5,d=.99*r,h=.09+.055*Math.sin(j*8+k);
        add(new THREE.ConeGeometry(.035,h,5).rotateX(Math.PI)
          .translate(d*Math.cos(a),.75+k*.295-h/2,d*Math.sin(a)),0xb5ebff);
      }
      for(const snow of [false,true]){
        const cone=new THREE.CylinderGeometry(.025,r*(snow?.94:1),.68,low?10:20,2,false);
        const v=cone.attributes.position;
        for(let i=0;i<v.count;i++){
          const x=v.getX(i),z=v.getZ(i),a=Math.atan2(z,x),t=.5-v.getY(i)/.68;
          const fold=Math.cos(5*a+2.3*k);
          v.setXYZ(i,x*(1+.09*fold),v.getY(i)+.9+k*.295+(snow?.11:0)+t*.069*fold,z*(1+.09*fold));
        }
        cone.computeVertexNormals();add(cone,snow?0xe0f6ff:0xffffff,snow?0:1);
      }
    }
    for(let j=0;j<10;j++){
      const a=j*2.4,r=.52-j*.029;
      add(new THREE.OctahedronGeometry(.064).translate(Math.sin(a)*r,.78+j*.095,Math.cos(a)*r),j%2?0xffbe38:0xfd4664);
    }
  }else if(kind==='bloom'){
    // Rozvětvená koruna z nestejně velkých trsů s prosvětlenými špičkami.
    for(let j=0;j<7;j++){
      const a=j*2.399,r=j===6?0:.39-.021*j,y=j===6?1.77:1.08+j*.091;
      const x=Math.cos(a)*r,z=Math.sin(a)*r;
      add(new THREE.CylinderGeometry(.023,.055,.73,5).rotateZ(-.64).translate(.21,y-.39,0).rotateY(-a),0x823f36);
      const ball=new THREE.IcosahedronGeometry(.354+.04*Math.sin(j),low?0:1);
      const v=ball.attributes.position;
      for(let i=0;i<v.count;i++){
        const u=v.getX(i),h=v.getY(i),w=v.getZ(i);
        const f=1+.088*Math.sin(20*u+6*w)*Math.cos(14*h+10*w);
        v.setXYZ(i,x+u*f,y+h*f*.91,z+w*f);
      }
      ball.computeVertexNormals();
      add(ball,0xffffff,1);
      const colors=ball.attributes.color;
      for(let i=0;i<v.count;i++){
        const t=Math.max(0,Math.min(1,.53+(v.getY(i)-y)*1.3));
        colors.setXYZ(i,.53+.47*t,.36+.64*t,.54+.46*t);
      }
      if(!low)for(let k=0;k<3;k++){
        const angle=a+(k-1)*.52;
        const X=x+.32*Math.cos(angle),Z=z+.32*Math.sin(angle);
        add(new THREE.IcosahedronGeometry(.069).translate(X,y+.03*k,Z),k===1?0xff3559:0xfff6c6);
        add(new THREE.OctahedronGeometry(1).scale(.115,.033,.062).rotateZ(.5).rotateY(-angle).translate(X,y+.125+.03*k,Z),0x429a57);
      }
    }
  }else{
  for(let j=0;j<3;j++){
    const a=j*2.094;
    add(new THREE.CylinderGeometry(.033,.067,.58,5).rotateZ(-.82).translate(.191,.822,0).rotateY(a),0x97433b);
  }
  for(let j=0;j<3;j++){
    const size=[.62,.51,.341][j];
    const geo=new THREE.SphereGeometry(1,low?12:18,low?5:6);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i), a=Math.atan2(z,x);
      const lobe=Math.sin(6*a+j*2+y*1.43)*(1-y*y);
      const r=size*(1+.124*lobe-.31*y);
      p.setXYZ(i,x*r,1.03+j*.31+y*.371+.077*lobe,z*r);
    }
    geo.computeVertexNormals();
    add(geo,[0xa4b6c3,0xeaf0ff,0xffffff][j],1);
  }
  for(let i=0;i<(low?4:9);i++){
    const a=i*2.4,r=i%2?.565:.642,y=i%2?1.27:.973;
    const x=r*Math.cos(a),z=r*Math.sin(a);
    add(new THREE.SphereGeometry(.086,low?6:8,low?4:5).translate(x,y,z),i%3?0xff2e50:0xffb12c);
    if(!low)add(new THREE.OctahedronGeometry(1).scale(.115,.046,.048).rotateZ(.54).translate(r+.035,y+.099,0).rotateY(-a),0x259c61);
  }
  if(!low)for(let j=0;j<3;j++){
    // Zoubkovaný okraj každého patra s dvojicí přeložených lístků.
    const size=[.62,.51,.341][j];
    for(let i=0;i<12;i++){
      const a=Math.PI*i/6-j*.34;
      const r=size*(1+.124*Math.sin(6*a+j*2)+.052);
      for(const side of [-1,1]){
        const leaf=blade()
          .rotateZ(side*.82).translate(-side*.067,.944+j*.31+.035*Math.sin(a*4),r).rotateY(Math.PI/2-a);
        add(leaf,side<0?0xc1e2b9:0xecffca,1);
      }
    }
  }
  round(0,2.014,0,.114,.111,0xe92045);
  }
  finish('orchard');

  // Nízké kopce s vrstvou džemu, zaoblený vrch tvoří pistáciová poleva.
  const band = (points,color,tint) => add(new THREE.LatheGeometry(
    points.map(([r,y])=>new THREE.Vector2(r,y)),low?12:22),color,tint);
  band([[1,0],[.99,.29],[.98,.37]],0xc87b43,0);
  band([[.98,.37],[1,.4],[.99,.48],[.96,.5]],0xffe6aa,0);
  band([[.96,.5],[.98,.55],[.95,.64]],0xde5860,0);
  band([[.95,.64],[1,.65],[1,.73],[.92,.84],[.69,.95],[.42,.99],[0,1]],0xffffff,1);
  finish('hill');

  add(new THREE.CylinderGeometry(.035,.045,.58,5).translate(0,.24,0),0x308852);
  for (let i=0; i<6; i++) {
    const a=i*Math.PI/3;
    add(new THREE.OctahedronGeometry(1).scale(.12,.19,.085).translate(0,.18,0)
      .rotateZ(a).rotateX(-.48).translate(0,.59,0),0xffffff,1);
  }
  add(new THREE.IcosahedronGeometry(.145).translate(0,.63,.08),0xffac20);
  finish('flower');
}
