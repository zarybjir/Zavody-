// ---------- Model arény z plánu stavebnice (js/sim/plan.js) ----------
// Terén, zóny povrchu, desky a rampy, stavby podle druhu, ohrada a dominanty jednotlivých arén.
// Statické díly se slévají do několika sítí podle materiálu (dílna), opakované do instancí.
import * as T from 'three';
import { workshop } from './workshop.js';
import { piece, project, finishMaterial } from './workshop-surfaces.js';
import { crown } from './fort.js';
import { toLocal, level } from '../sim/plan.js';
import { mulberry32 } from '../core/util.js';

const tau=Math.PI*2;
// barevné ladění arén: podlaha, desky, akcenty, materiály (vzory z workshop-surfaces)
const THEME={
  'dortova-pevnost':{floor:0xf0c38c,mound:0xffe0b0,deck:0xf6b56a,trim:0xd8295a,accent:0xffb52b,wall:0x8a4a2a,floorKind:'sponge',deckKind:'ginger',sky:'piskotova-louka'},
  'zelatinovy-flipr':{floor:0x6f4fc9,mound:0x7a5ad6,deck:0x3ce0ff,trim:0xff2f8f,accent:0xffd23a,wall:0x2b1d55,floorKind:'jelly',deckKind:'panel',sky:'cukrova-vata'},
  'pernikova-vesnicka':{floor:0xe9d2b4,mound:0xe9d2b4,deck:0xc98a52,trim:0xffffff,accent:0xe84a5f,wall:0x9b5a33,floorKind:'cobble',deckKind:'ginger',sky:'pernikove-mestecko'},
  'zmrzlinovy-pohar':{floor:0xfff1e6,mound:0xffc6dc,deck:0xe7b36a,trim:0xff6fa8,accent:0x7be0d0,wall:0xd9a05b,floorKind:'sponge',deckKind:'wafer',sky:'cukrova-hora'},
};
export const arenaSky=id=>THEME[id]?.sky||'cokoladova-spirala';
const SURF_COL=[null,0x9fe3ff,0xb07a45,0xc9762c,0xfff6ea];

export function buildArena(world,quality){
  const A=world.arena,P=A.plan,id=world.track.def.id,th=THEME[id],low=quality==='low',rnd=mulberry32(91);
  const root=new T.Group();
  const shops={};
  const shop=k=>shops[k]||(shops[k]=workshop(true));
  const H=(x,z)=>P.base?P.base(x,z):0;
  const L=P.limit,R=L.r||Math.hypot(L.w,L.d)/2;

  // ---------- terén: mřížka nad souvislou výškou (nebo deska), obarvená podle zón ----------
  {
    const step=low?5:quality==='high'?1.6:2.5,x0=L.r?-L.r:-L.w/2,x1=-x0,z0=L.r?-L.r:-L.d/2,z1=-z0;
    const nx=Math.ceil((x1-x0)/step),nz=Math.ceil((z1-z0)/step);
    const pos=[],col=[],c=new T.Color(),base=new T.Color(th.floor),hill=new T.Color(th.mound);
    const inArena=(x,z)=>L.r?Math.hypot(x,z)<=L.r+step:true;
    const vert=(x,z)=>{
      const y=H(x,z);pos.push(x,y,z);
      const q=P.zoneAt(x,z);c.copy(base).lerp(hill,Math.min(1,y/10));
      if(q?.surf&&SURF_COL[q.surf])c.lerp(new T.Color(SURF_COL[q.surf]),.75);
      if(q?.flow||q?.spin)c.multiplyScalar(.72);
      if(q?.warp)c.setHex(0x1a0b24);
      col.push(c.r,c.g,c.b);
    };
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const ax=x0+i*step,az=z0+j*step,bx=ax+step,bz=az+step;
      if(!inArena((ax+bx)/2,(az+bz)/2))continue;
      vert(ax,az);vert(ax,bz);vert(bx,az);vert(bx,az);vert(ax,bz);vert(bx,bz);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.computeVertexNormals();
    const m=new T.Mesh(project(g,9),finishMaterial(th.floorKind,quality,.12));m.receiveShadow=true;root.add(m);
    // podstavec pod okrajem, ať aréna nevisí
    if(L.r)shop('base').add(new T.CylinderGeometry(L.r+6,L.r-4,30,96,1,true),th.wall,0,H(L.r-1,0)-15.2,0);
  }
  // ---------- pohyblivé zóny: šipky, které se posouvají; jamka ----------
  const movers=[];
  for(const q of P.zones){
    if(q.spin){
      const s=workshop(true),n=Math.round(tau*(q.r0+q.r1)/2/9);
      for(let i=0;i<n;i++)for(const r of [q.r0+4,(q.r0+q.r1)/2,q.r1-4]){
        const a=i*tau/n;
        const g=new T.ConeGeometry(1.1,2.2,3).rotateX(Math.PI/2).rotateZ(Math.PI/2).scale(1,.12,1);
        g.rotateY(a+(q.spin>0?Math.PI:0));s.add(g,0xfff0c8,r*Math.sin(a),.12,r*Math.cos(a));
      }
      const mesh=new T.Mesh(s.finish(),new T.MeshBasicMaterial({vertexColors:true}));root.add(mesh);
      movers.push(t=>{mesh.rotation.y=t*q.spin/((q.r0+q.r1)/2);});
    }else if(q.flow){
      const s=workshop(true),len=q.d,sp=8,dir=Math.atan2(q.flow[0],q.flow[1]);
      for(let v=-len/2;v<len/2;v+=sp)for(const u of [-q.w/4,q.w/4])s.add(new T.ConeGeometry(1.4,2.6,3).rotateX(Math.PI/2).scale(1,.15,1),th.accent,u,0,v);
      const mesh=new T.Mesh(s.finish(),new T.MeshBasicMaterial({vertexColors:true}));
      const grp=new T.Group();grp.position.set(q.x,0,q.z);grp.rotation.y=dir;grp.add(mesh);root.add(grp);
      // šipky leží na terénu: výška podle středu zóny a sklonu
      const tilt=Math.atan((H(q.x,q.z+1)-H(q.x,q.z-1))/2);grp.rotation.x=-tilt;grp.position.y=H(q.x,q.z)+.15;
      movers.push(t=>{mesh.position.z=(t*Math.hypot(...q.flow))%sp-sp/2;});
    }else if(q.warp){
      const s=shop('trim');
      const y=H(q.x,q.z);
      s.add(new T.TorusGeometry(Math.min(q.w,q.d)/2,.6,8,32).rotateX(Math.PI/2),th.accent,q.x,y+.3,q.z);
    }
  }
  // ---------- desky a rampy ----------
  for(const p of P.decks){
    const g=workshop(true),ramp=!!(p.sx||p.sz);
    const slab=(c,u,v,h,a,b,l,sh=g)=>{
      const geo=new T.BoxGeometry(a,b,l).translate(u,h,v),pos=geo.attributes.position;
      for(let j=0;j<pos.count;j++)pos.setY(j,pos.getY(j)+p.sx*pos.getX(j)+p.sz*pos.getZ(j));
      geo.computeVertexNormals();sh.add(geo,c,0,0,0);
    };
    slab(th.deck,0,0,-.5,p.w,1,p.d);
    for(const s of [-1,1]){   // lemy a obrubníky
      slab(th.trim,s*(p.w/2-.4),0,.15,.8,.5,p.d);
      if(!ramp)slab(th.trim,0,s*(p.d/2-.4),.15,p.w,.5,.8);
    }
    if(ramp){   // šipky nahoru a plný klín pod rampou
      const up=Math.atan2(p.sx,p.sz);
      for(let j=-1;j<=1;j++){const u=Math.sin(up)*j*Math.min(p.w,p.d)/3,v=Math.cos(up)*j*Math.min(p.w,p.d)/3;slab(0xffffff,u,v,.05,2.2,.06,2.2);}
      // klín v místních osách desky (výšky relativně ke středu desky), dole sahá na terén
      const wedge=new T.BoxGeometry(p.w,1,p.d),wp=wedge.attributes.position,c=Math.cos(p.a||0),sn=Math.sin(p.a||0);
      for(let j=0;j<wp.count;j++){
        const u=wp.getX(j),v=wp.getZ(j),top=p.sx*u+p.sz*v-.9,ground=H(p.x+u*c+v*sn,p.z-u*sn+v*c)-p.y-.5;
        wp.setY(j,wp.getY(j)>0?Math.max(ground+.05,top):ground);
      }
      wedge.computeVertexNormals();g.add(wedge,th.wall,0,0,0);
    }else{
      // sloupy pod deskou
      const n=Math.max(1,Math.round(Math.max(p.w,p.d)/14));
      for(let i=0;i<n;i++){
        const t=(i+.5)/n-.5,u=p.w>p.d?t*p.w:0,v=p.w>p.d?0:t*p.d;
        for(const s of [-1,1]){
          const uu=p.w>p.d?u:s*(p.w/2-1.2),vv=p.w>p.d?s*(p.d/2-1.2):v;
          g.add(new T.CylinderGeometry(.7,.9,p.y,10),th.wall,uu,-p.y/2-.5,vv);
        }
      }
    }
    const geo=g.finish();geo.rotateY(p.a||0);geo.translate(p.x,p.y,p.z);
    shop('deck').add(geo,null,0,0,0);
  }
  // ---------- stavby podle druhu ----------
  const drum=(s,x,y,z,r,h,c,top=r,n=20)=>s.add(new T.CylinderGeometry(top,r,h,n),c,x,y+h/2,z);
  const local=(p,u,v)=>{const c=Math.cos(p.a||0),s=Math.sin(p.a||0);return [p.x+u*c+v*s,p.z-u*s+v*c];};
  const houseColors=[0xc98a52,0xb87442,0xd9a066,0xa8653a],roofColors=[0xe84a5f,0x7a3b24,0x5bb8a8,0xf2a541,0x8d5fd3];
  const flags=[];
  for(const p of P.blocks){
    const g0=H(p.x,p.z);
    if(p.kind==='pillar'){
      const s=shop('wall');drum(s,p.x,g0-2,p.z,2,17,th.wall);
      for(const y of [10,11,18])drum(shop('trim'),p.x,y,p.z,2.2,.47,y===11?0x27bbae:th.accent);
    }else if(p.kind==='tower'){
      const s=shop('wall'),t=shop('trim');
      const geo=new T.BoxGeometry(p.w,p.h+6,p.d).translate(0,(p.h+6)/2-6,0).rotateY(p.a);s.add(geo,th.wall,p.x,g0,p.z);
      for(let i=0;i<8;i++){const [x,z]=local(p,(i%4-1.5)*3.4*(i<4?1:0)+(i>=4?(i<6?-1:1)*p.w/2:0),i<4?p.d/2:(i%2-.5)*5);t.add(new T.BoxGeometry(2,2,2).rotateY(p.a),th.trim,x,g0+p.h+1,z);}
      for(const s1 of [-1,1])for(const s2 of [-1,1]){const [x,z]=local(p,s1*p.w/2,s2*p.d/2);drum(t,x,g0,z,1.6,p.h+3,th.trim);drum(t,x,g0+p.h+3,z,2.1,5,th.accent,.15);}
      drum(t,p.x,g0+p.h,p.z,4.2,9,th.trim,.2,24);
      const fx=p.x,fz=p.z,fy=g0+p.h+9;flags.push([fx,fy,fz]);
      for(const side of [[0,p.d/2+.05],[0,-p.d/2-.05]]){const [x,z]=local(p,side[0],side[1]);t.add(new T.CircleGeometry(2.2,20).rotateY(p.a+(side[1]<0?Math.PI:0)),th.accent,x,g0+p.h-6,z);}
    }else if(p.kind==='slab'){
      const s=shop('deck');
      for(const [y,h,c] of [[0,.9,0xf6d7a3],[.9,.4,0xd8295a],[1.3,.8,0xf6d7a3],[2.1,.35,0xffffff]])
        s.add(new T.BoxGeometry(p.w,h,p.d).rotateY(p.a),c,p.x,g0+y+h/2,p.z);
    }else if(p.kind==='sling'||p.kind==='rail'){
      const s=shop('trim'),sling=p.kind==='sling';
      s.add(new T.BoxGeometry(p.w,p.h,p.d).rotateY(p.a),sling?th.trim:th.wall,p.x,g0+p.h/2,p.z);
      s.add(new T.BoxGeometry(p.w+.4,.35,p.d+.4).rotateY(p.a),sling?0xffffff:th.accent,p.x,g0+p.h+.15,p.z);
      if(sling)shop('glow').add(new T.BoxGeometry(p.w+.2,.3,p.d*.8).rotateY(p.a),0x7affff,p.x,g0+p.h*.55,p.z);
    }else if(p.kind==='houses'){
      const nu=Math.max(1,Math.round(p.w/11)),nv=Math.max(1,Math.round(p.d/11)),du=p.w/nu,dv=p.d/nv;
      for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
        if(nu>2&&nv>2&&i>0&&i<nu-1&&j>0&&j<nv-1)continue;   // vnitřek bloku je dvůr
        const u=-p.w/2+du*(i+.5),v=-p.d/2+dv*(j+.5),[x,z]=local(p,u,v);
        house(x,g0,z,du-1.2,dv-1.2,p.h-1+3*rnd(),houseColors[(i*3+j)%4],roofColors[(i+j*2)%5],(i+j)%2?0:Math.PI/2);
      }
    }else if(p.kind==='tree'){
      drum(shop('wall'),p.x,g0,p.z,.5,p.h-3,0xf3e4d0,.4,8);
      shop('trim').add(new T.SphereGeometry(3.6,14,10),[0xff6fa8,0x7be08a,0xffc233][Math.floor(rnd()*3)],p.x,g0+p.h-1,p.z);
    }else if(p.kind==='fountain'){
      const t=shop('trim');
      drum(t,p.x,g0,p.z,p.w/2+1,1.2,0xffffff,p.w/2+1,32);drum(t,p.x,g0+1.2,p.z,p.w/2,.3,0x9fe3ff,p.w/2,32);
      drum(t,p.x,g0,p.z,1.2,5,0xf6d7a3,.9,16);drum(t,p.x,g0+5,p.z,2.8,1,0xffffff,2.8,24);
      shop('glow').add(new T.ConeGeometry(1.4,6,12),0xc9f4ff,p.x,g0+8.5,p.z);
    }else if(p.kind==='wafer'){
      const s=shop('deck');
      s.add(new T.CylinderGeometry(p.w/2,p.w/2,p.h,14).rotateZ(.08),th.deck,p.x,g0+p.h/2-1,p.z);
      shop('trim').add(new T.CylinderGeometry(p.w/2+.1,p.w/2+.1,.8,14),0x6b3a1e,p.x,g0+p.h-1.2,p.z);
    }
  }
  function house(x,y,z,w,d,h,c,roof,rot){
    const s=shop('house'),t=shop('trim'),gl=shop('glow');
    const box=new T.BoxGeometry(w,h,d).rotateY(rot);s.add(box,c,x,y+h/2,z);
    const r=new T.ConeGeometry(Math.max(w,d)*.72,h*.55,4,1).rotateY(Math.PI/4+rot);t.add(r,roof,x,y+h+h*.27,z);
    t.add(new T.BoxGeometry(w+.5,.4,d+.5).rotateY(rot),0xffffff,x,y+h,z);   // poleva na římse
    for(const s1 of [-1,1]){   // okna svítí
      const geo=new T.PlaneGeometry(1.4,1.6);
      for(const [ox,oz,ry] of [[0,s1*(d/2+.03),s1>0?0:Math.PI],[s1*(w/2+.03),0,s1*Math.PI/2]]){
        const g=geo.clone().rotateY(ry+rot);const c2=Math.cos(rot),s2=Math.sin(rot);
        gl.add(g,0xffd27a,x+ox*c2+oz*s2,y+h*.62,z-ox*s2+oz*c2);
      }
    }
  }
  // ---------- ohrada ----------
  if(L.r){
    const t=shop('trim'),n=Math.round(tau*L.r/8);
    for(let i=0;i<n;i++){
      const a=i*tau/n,x=(L.r+.6)*Math.sin(a),z=(L.r+.6)*Math.cos(a),y=H(x*.99,z*.99);
      t.add(new T.BoxGeometry(6.6,1.6,1.2).rotateY(a),i%2?th.trim:0xffffff,x,y+.7,z);
    }
    for(let i=0;i<24;i++){
      const a=i*tau/24,r=L.r+7,x=r*Math.sin(a),z=r*Math.cos(a),y=H(x*.9,z*.9);
      drum(shop('wall'),x,y-4,z,4.6,10,th.wall,4.2,16);drum(t,x,y+6,z,5.2,1,0xffffff,5,16);
      if(i%3===0){drum(t,x,y+7,z,3.6,7,th.trim,3.6,16);drum(t,x,y+14,z,4.2,6,th.accent,.2,16);flags.push([x,y+20,z]);}
    }
  }else{
    const t=shop('trim');
    for(const [ax,az,len,rot] of [[0,L.d/2,L.w,0],[0,-L.d/2,L.w,0],[L.w/2,0,L.d,Math.PI/2],[-L.w/2,0,L.d,Math.PI/2]]){
      const n=Math.round(len/6);
      for(let i=0;i<n;i++){
        const u=-len/2+(i+.5)*len/n,x=ax+(rot?0:u),z=az+(rot?u:0),y=H(x,z);
        t.add(new T.BoxGeometry(5.4,2.2,1.4).rotateY(rot),i%2?th.trim:0xffffff,x,y+1,z);
        if(i%4===0){drum(shop('wall'),x,y,z,1.2,5,th.wall,1,10);shop('glow').add(new T.SphereGeometry(1,10,8),th.accent,x,y+5.6,z);}
      }
    }
  }
  // ---------- dominanty ----------
  const extra=DOMINANT[id];if(extra)extra({P,th,shop,drum,H,root,flags,quality});
  // ---------- složení sítí ----------
  const mat={base:['ginger',.1],deck:[th.deckKind,.18],wall:['brick',.05],trim:['panel',.3],house:['ginger',.08]};
  for(const [k,s] of Object.entries(shops)){
    if(k==='glow'){root.add(new T.Mesh(s.finish(),new T.MeshBasicMaterial({vertexColors:true})));continue;}
    const [kind,gloss]=mat[k]||['panel',.2];
    root.add(piece(s,kind,quality,k==='deck'?5:3.5,gloss));
  }
  // vlajky
  const flagMesh=[];
  for(const [x,y,z] of flags){
    const g=new T.PlaneGeometry(3.2,1.8,6,1).translate(1.6,0,0);
    const m=new T.Mesh(g,new T.MeshLambertMaterial({color:th.trim,side:T.DoubleSide}));m.position.set(x,y,z);root.add(m);flagMesh.push(m);
    const pole=new T.Mesh(new T.CylinderGeometry(.1,.1,4),new T.MeshLambertMaterial({color:0xffffff}));pole.position.set(x,y-1,z);root.add(pole);
  }
  const prize=crown();root.add(prize);
  root.userData.animate=(w,cars)=>{
    const t=w.time;
    for(const f of movers)f(t);
    flagMesh.forEach((m,i)=>{m.rotation.y=.6*Math.sin(t*.7+i);const p=m.geometry.attributes.position;for(let j=0;j<p.count;j++)p.setZ(j,.35*Math.sin(p.getX(j)*1.6-t*5+i));p.needsUpdate=true;});
    prize.visible=w.arena.mode==='king';
    if(prize.visible){
      const m=cars[w.arena.owner];
      if(m)prize.position.copy(m.g.position).y+=3.5;else prize.position.set(A.crown.x,A.crown.y+1.4,A.crown.z);
      prize.rotation.y=t*1.6;
    }
  };
  root.userData.cull=()=>{};
  return root;
}

// ---------- dominanty jednotlivých arén ----------
const DOMINANT={
  // věž na čtyřech pilířích nad kopcem (průjezd pod ní)
  'dortova-pevnost'({th,shop,drum}){
    const t=shop('trim'),w=shop('wall');
    for(let i=0;i<4;i++){
      for(const [r,tt,c] of [[9.55,.88,th.wall],[8.65,.21,th.accent]])t.add(new T.TorusGeometry(r,tt,8,32,Math.PI).translate(0,11,10).rotateY(i*Math.PI/2),c,0,0,0);
      t.add(new T.BoxGeometry(20,3.2,2.4).translate(0,21,10).rotateY(i*Math.PI/2),th.trim,0,0,0);
    }
    drum(w,0,22,0,14.4,2,th.wall);drum(t,0,24,0,10,7,0xfff0c3);drum(t,0,30,0,10.6,1,0x27bbae);drum(t,0,31,0,10.5,9,th.trim,.2);
    t.add(new T.SphereGeometry(2.7,16,12),th.trim,0,40,0);
  },
  // zadní deska flipperu: vysoký rám se svítícími obrazci, nad horními drahami
  'zelatinovy-flipr'({P,th,shop,H}){
    const t=shop('trim'),gl=shop('glow'),z=P.limit.d/2+6,y=H(0,P.limit.d/2);
    t.add(new T.BoxGeometry(150,46,4),0x231544,0,y+20,z);
    t.add(new T.BoxGeometry(154,3,6),th.accent,0,y+44,z);t.add(new T.BoxGeometry(154,3,6),th.accent,0,y-2,z);
    for(let i=0;i<7;i++){
      const x=-60+i*20;
      gl.add(new T.CircleGeometry(6.5,24).rotateY(Math.PI),[0xff2f8f,0x3ce0ff,0xffd23a,0x7be08a][i%4],x,y+22+8*Math.sin(i),z-2.1);
      gl.add(new T.RingGeometry(7.2,8,24).rotateY(Math.PI),0xffffff,x,y+22+8*Math.sin(i),z-2.1);
    }
    for(const s of [-1,1])t.add(new T.CylinderGeometry(3,3,52,16),th.trim,s*77,y+20,z);

  },
  // kostel s věží v parku a brány v hradbách
  'pernikova-vesnicka'({shop,drum,th}){
    const w=shop('house'),t=shop('trim'),gl=shop('glow');
    w.add(new T.BoxGeometry(14,14,22),0xd9a066,-66,7,66+0);
    t.add(new T.ConeGeometry(13,9,4).rotateY(Math.PI/4).scale(1,1,1.5),0x7a3b24,-66,18.5,66);
    w.add(new T.BoxGeometry(8,30,8),0xc98a52,-66,15,52);
    t.add(new T.ConeGeometry(6.5,14,4).rotateY(Math.PI/4),th.accent,-66,37,52);
    gl.add(new T.CircleGeometry(2.6,20),0xfff2c0,-66,24,47.9);
    t.add(new T.SphereGeometry(1,10,8),0xffd23a,-66,44.5,52);
  },
  // pohár: sklo zvenku, noha, kopeček s třešní, posypka na stěně
  'zmrzlinovy-pohar'({P,th,shop,drum,H,quality}){
    const t=shop('trim'),gl=shop('glow'),r=P.limit.r;
    t.add(new T.CylinderGeometry(r+12,r+4,36,96,1,true),0xd6f2ff,0,0,0);   // vnější sklo poháru (bez víka)
    t.add(new T.TorusGeometry(r+11,1.6,10,96).rotateX(Math.PI/2),0xffffff,0,18.4,0);
    drum(t,0,-40,0,18,24,0xd6f2ff,10,32);drum(t,0,-44,0,46,5,0xd6f2ff,46,48);   // noha
    t.add(new T.SphereGeometry(3,16,12),0xd8203a,0,H(0,0)+2.6,0);   // třešeň
    t.add(new T.CylinderGeometry(.25,.25,5).rotateZ(.5),0x3a7a2a,1.4,H(0,0)+5,0);
    const n=quality==='low'?120:420,rnd=mulberry32(5);
    for(let i=0;i<n;i++){   // posypka na stěně mísy
      const a=rnd()*tau,rr=62+rnd()*50,x=rr*Math.sin(a),z=rr*Math.cos(a);
      gl.add(new T.CapsuleGeometry(.18,.9,2,6).rotateZ(rnd()*3).rotateY(rnd()*3),[0xff6fa8,0x7be0d0,0xffd23a,0x9b7bff,0xffffff][i%5],x,H(x,z)+.2,z);
    }
  },
};
