import * as T from 'three';
import {workshop} from './workshop.js';
import {blocks,decks} from '../sim/factory.js';
import {LIMIT} from '../sim/arena.js';
import {crown} from './fort.js';

const dark=0x392136,cocoa=0x763729,copper=0xbf592f,gold=0xffb543,milk=0xffe6af,
  mint=0x36dcca,teal=0x146370,red=0xc33145,glass=0xffd484,tau=Math.PI*2;
function solid(parts,texture){
  const g=parts.finish();
  if(texture){
    const pos=g.attributes.position,uv=[];
    for(let i=0;i<pos.count;i++)uv.push(pos.getX(i)/9,pos.getZ(i)/9);
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  }
  const m=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,map:texture||null,shininess:20,side:T.DoubleSide}));
  m.receiveShadow=true;return m;
}
export function buildFactory(texture){
  const root=new T.Group(),parts=workshop(true),road=workshop(true);
  const {box,add,egg,ring}=parts;
  const drum=(x,y,z,r,h,c,n=24)=>add(new T.CylinderGeometry(r,r,h,n),c,x,y,z);
  const pipe=(x,y,z,r,l,c)=>add(new T.CylinderGeometry(r,r,l,12).rotateZ(Math.PI/2),c,x,y,z);
  road.add(new T.CylinderGeometry(LIMIT,LIMIT,1,128),0xc48157,0,-.5,0);
  for(const r of [12,14,100,101,119])add(new T.TorusGeometry(r,.12,6,128).rotateX(Math.PI/2),r<20?milk:gold,0,0,0);
  for(const s of [-1,1]){
    box(gold,s*9,.012,0,.32,.022,236);
    box(gold,0,.012,s*10,232,.022,.32);
  }
  // Litinové nosníky a pásy. Stejný sklon na hranách, šipkách i vozovce.
  for(const p of decks){
    const {x,y,z,w,d,sx,sz}=p,upper=y>10,c=upper?gold:mint;
    function slab(col,u,v,h,a,b,l,angle=0,base=false){
      const g=new T.BoxGeometry(a,b,l).rotateY(angle).translate(u,h,v);
      const pos=g.attributes.position;
      for(let j=0;j<pos.count;j++)pos.setY(j,pos.getY(j)+sx*pos.getX(j)+sz*pos.getZ(j));
      g.computeVertexNormals();(base?road:parts).add(g,col,x,y,z);
    }
    slab(dark,0,0,-.75,w,1,d);
    slab(upper?0xfcab50:0x50acb2,0,0,-.14,w,.28,d,0,true);
    const across=w>d||!!sx,l=across?w:d,b=across?d:w;
    for(const s of [-1,1]){
      const u=across?0:s*(b/2-.45),v=across?s*(b/2-.45):0;
      slab(c,u,v,.02,across?l:.86,.05,across?.86:l);
      slab(copper,u,v,-.72,across?l:1.04,.3,across?1.04:l);
      for(let j=2;j<l;j+=4){
        const q=j-l/2;
        slab(dark,across?q:u,across?v:q,.06,across?1.4:.82,.04,across?.82:1.4,.28);
      }
    }
    if(sx||sz)for(let j=-8;j<=8;j+=8)for(const s of [-1,1]){
      slab(milk,sx?j:s*1.95,sx?s*1.95:j,.045,sx?1:4.9,.05,sx?4.9:1,s*(sx||-sz)>0?-.63:.63);
    }
    if(sz){
      // Plný klín pod nájezdem odpovídá jeho pevné boční stěně.
      const wedge=new T.BoxGeometry(w,1,d),v=wedge.attributes.position;
      for(let j=0;j<v.count;j++)v.setY(j,v.getY(j)>0?Math.max(.01,y+sz*v.getZ(j)-.4):-.1);
      wedge.computeVertexNormals();add(wedge,teal,x,0,z);
    }
  }
  const gears=[];
  function wheel(x,y,z,r){
    const w=workshop(true);
    w.ring(gold,0,0,0,r,.15*r);w.ring(dark,0,0,0,r*.56,.09*r);
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      w.box(gold,Math.cos(a)*r*1.17,Math.sin(a)*r*1.17,0,.36*r,.25*r,.24*r,a);
      if(i<3)w.box(copper,0,0,0,r*2,.18*r,.2*r,a*2);
    }
    w.egg(milk,0,0,0,r*.24,r*.24,r*.28);
    const mesh=solid(w);mesh.position.set(x,y,z);gears.push(mesh);root.add(mesh);
  }
  for(const {x,z,w,d,h,kind} of blocks){
    if(kind==='vat'){
      // Měděné kotle, přívod kakaa a zlaté míchadlo
      box(dark,x,1,z,w,2,d);
      drum(x,7,z,6.9,11,copper);
      for(const y of [2.4,4,10.6,12.5])drum(x,y,z,7.05,.48,gold);
      drum(x,12.9,z,6.7,.45,0x54202a);
      ring(gold,x,13,z,6.9,.45,'y');
      for(let i=0;i<11;i++)egg(cocoa,x+Math.sin(i*4)*4,13.07,z+Math.cos(i*4)*4,1,.48,1);
      const s=Math.sign(x);
      drum(x+5*s,16,z,1.15,21,teal);
      for(const y of [15,22,25])drum(x+5*s,y,z,1.38,.6,gold);
      pipe(x+2.5*s,26,z,1.12,5,teal);
      egg(teal,x+5*s,26,z,1.17,1.17,1.17);
      drum(x,25,z,1.48,2.4,gold);
      drum(x,18.5,z,.92,11,0x59202a);
      wheel(x,7,z+Math.sign(z)*7,2.45);
    }else{
      box(kind==='base'?teal:cocoa,x,h/2,z,w,h,d);
      for(const u of [.45,h-.55])box(gold,x,u,z,w+.14,.45,d+.14);
      const wide=w>d;
      for(let i=2;i<(wide?w:d);i+=4){
        const a=wide?x-w/2+i:x,b=wide?z:z-d/2+i;
        box(kind==='base'?mint:0x98432c,a,h/2,b,wide?3.5:w+.1,h-2,wide?d+.1:3.5);
      }
    }
  }
  // Prstencová hala s proskleným patrem, potrubím a komíny
  for(let i=0;i<48;i++){
    const a=tau*i/48,dx=Math.sin(a),dz=Math.cos(a);
    const panel=(c,r,y,w,h,d,offset=0)=>add(new T.BoxGeometry(w,h,d).translate(offset,y,r).rotateY(a),c,0,0,0);
    panel(i%2?copper:cocoa,126,12,16.7,24,3);
    panel(dark,124,11,15,16,.5);
    for(let j=-1;j<=1;j++){
      panel(i%3?glass:milk,123.6,13,4.1,10,.4,j*4.65);
      panel(teal,123.2,5.6,4.1,3,.4,j*4.65);
    }
    panel(teal,124,12,1.45,25,2.7,8);
    panel(gold,124,23,16.6,1,2);
    panel(i%2?red:milk,124.4,1.2,16.4,2.4,1);
    if(i%4===0){
      const h=35+(i%3)*6,x=dx*136,z=dz*136;
      drum(x,h/2,z,5,h,copper);
      for(const q of [h-10,h-5,h])drum(x,q,z,5.23,2,milk);
      drum(x,h+1,z,5.8,1.8,dark);
    }
  }
  for(const y of [20,21.6])add(new T.TorusGeometry(123,.63,8,96).rotateX(Math.PI/2),y===20?gold:teal,0,y,0);
  // Stálé stíny velkých staveb i s vypnutou stínovou mapou.
  const shade=workshop(true);
  for(const p of [...decks,...blocks]){
    const h=p.h||p.y;
    shade.box(0x341324,p.x+h*.13,.032,p.z+h*.09,p.w+.8,.004,p.d+.8);
  }
  const shadeMesh=new T.Mesh(shade.finish(),new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.37,depthWrite:false,side:T.FrontSide}));
  root.add(solid(road,texture),solid(parts),shadeMesh);
  const prize=crown();root.add(prize);
  root.userData.animate=(w,cars)=>{
    const A=w.arena;
    prize.visible=A.mode==='king';
    if(prize.visible){
      if(A.owner>=0)prize.position.copy(cars[A.owner].g.position).y+=3.5;
      else prize.position.set(0,11.4,0);
      prize.rotation.y=w.time*1.6;
    }
    gears.forEach((g,i)=>g.rotation.z=w.time*(i%2?.8:-.8));
  };
  root.userData.cull=()=>{};
  return root;
}
