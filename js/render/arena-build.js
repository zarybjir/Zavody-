import {courtyard,gardens,keepDetails,vault} from './castle.js';
import {villageLights,fountainFlow} from './village.js';
// ---------- Model arény z plánu stavebnice (js/sim/plan.js) ----------
// Terén, zóny povrchu, desky a rampy, stavby podle druhu, ohrada a dominanty jednotlivých arén.
// Statické díly se slévají do několika sítí podle materiálu (dílna), opakované do instancí.
import * as T from 'three';
import { workshop } from './workshop.js';
import { piece, project, finishMaterial } from './workshop-surfaces.js';
import { crown } from './fort.js';
import { frame, gingerHouse, cakeKeep, cakeWall, candyTree, cakeFountain, waferRoll, turret, parapet, PAL } from './arena-models.js';
import { toLocal, level } from '../sim/plan.js';
import { mulberry32 } from '../core/util.js';

const tau=Math.PI*2;
// barevné ladění arén: podlaha, desky, akcenty, materiály (vzory z workshop-surfaces)
const THEME={
  'dortova-pevnost':{floor:0xffffff,mound:0xffffff,deck:0xf6b56a,trim:0xd8295a,accent:0xffb52b,wall:0x8a4a2a,floorKind:'cobble',deckKind:'ginger',sky:'dortova-pevnost'},
  'zelatinovy-flipr':{floor:0x6f4fc9,mound:0x7a5ad6,deck:0x3ce0ff,trim:0xff2f8f,accent:0xffd23a,wall:0x2b1d55,floorKind:'jelly',deckKind:'panel',sky:'cukrova-vata'},
  'pernikova-vesnicka':{floor:0xe9d2b4,mound:0xe9d2b4,deck:0xc98a52,trim:0xffffff,accent:0xe84a5f,wall:0x9b5a33,floorKind:'cobble',deckKind:'ginger',sky:'pernikova-vesnicka'},
  'zmrzlinovy-pohar':{floor:0xfff1e6,mound:0xffc6dc,deck:0xe7b36a,trim:0xff6fa8,accent:0x7be0d0,wall:0xd9a05b,floorKind:'sponge',deckKind:'wafer',sky:'cukrova-hora'},
};
export const arenaSky=id=>THEME[id]?.sky||'cokoladova-spirala';
const SURF_COL=[null,0x9fe3ff,0xb07a45,0xc9762c,0xfff6ea];

export function buildArena(world,quality){
  const A=world.arena,P=A.plan,id=world.track.def.id,th=THEME[id],low=quality==='low',rnd=mulberry32(91);
  const root=new T.Group();
  const shops={},streets=[];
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
      if(q?.flow||q?.spin)c.multiplyScalar(.72);   // povrchy a jamka mají vlastní hladké plochy (níže)
      if(id==='pernikova-vesnicka'){
        // Zastínění při patách domů a teplá záře z výloh na dlažbě.
        let near=40;
        for(const p of P.blocks)if(p.kind==='houses'){
          near=Math.min(near,Math.hypot(Math.max(0,Math.abs(x-p.x)-p.w/2),Math.max(0,Math.abs(z-p.z)-p.d/2)));
        }
        const light=Math.exp(-.072*(near-2.7)**2)*(.62+.25*Math.cos(x*.57)*Math.cos(z*.57));
        c.multiplyScalar(.57+.32*Math.min(near/7,1));
        c.r+=light*.67;c.g+=light*.25;c.b+=light*.04;
      }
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
    const m=new T.Mesh(project(g,9),finishMaterial(th.floorKind,quality,id==='dortova-pevnost'?0:.12));m.receiveShadow=true;root.add(m);
    if(id==='dortova-pevnost')courtyard(m.material,quality);
    // podstavec pod okrajem, ať aréna nevisí
    if(L.r)shop('base').add(new T.CylinderGeometry(L.r+6,L.r-4,30,96,1,true),th.wall,0,H(L.r-1,0)-15.2,0);
  }
  // ---------- zóny povrchu: hladké plochy těsně nad terénem (poleva lesklá, drobky, šlehačka, jamka) ----------
  for(const q of P.zones){
    const col=q.warp?0x1a0b24:SURF_COL[q.surf||0];if(!col)continue;
    const g=q.shape==='rect'?new T.PlaneGeometry(q.w,q.d,Math.ceil(q.w/3),Math.ceil(q.d/3)).rotateX(-Math.PI/2).rotateY(q.a||0)
      :new T.RingGeometry(q.r0||0.01,q.r1,low?64:160,Math.max(2,Math.ceil((q.r1-(q.r0||0))/4))).rotateX(-Math.PI/2);
    const pos=g.attributes.position;
    for(let i=0;i<pos.count;i++){const x=pos.getX(i)+(q.x||0),z=pos.getZ(i)+(q.z||0);pos.setXYZ(i,x,H(x,z)+.05,z);}
    g.computeVertexNormals();
    const glaze=q.surf===1,m=new T.MeshPhongMaterial({color:col,shininess:glaze?120:12,specular:glaze?0xffffff:0x222222,transparent:glaze,opacity:glaze?.82:1,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:!glaze});
    if(!glaze&&!q.warp){m.map=finishMaterial(q.surf===2?'sponge':'jelly',quality,.1).map;}
    if(glaze&&id==='pernikova-vesnicka'){
      m.opacity=.73;
      m.onBeforeCompile=shader=>{
        shader.fragmentShader='varying vec3 vStreet;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          float u=abs(vStreet.x-33.)/8.;
          float v=vStreet.z;
          float edge=smoothstep(.72,1.,u);
          float seam=1.-smoothstep(.028,.12,abs(fract(v*.18)-.5));
          float reflection=sin(v*3.+sin(v*7.)*.6+u*3.);
          outgoingLight*=vec3(.39,.66,.85)+.12*reflection;
          outgoingLight+=vec3(.91,.42,.13)*pow(u,3.)*(.54+.33*sin(v*.58)+.13*reflection);
          outgoingLight+=vec3(.35,.8,.93)*edge*(seam*.4+.31);
          outgoingLight+=vec3(.58,.8,.9)*(1.-smoothstep(.003,.012,abs(u-.95)));
          #include <opaque_fragment>`);
        shader.vertexShader='varying vec3 vStreet;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvStreet=position;');
      };
    }
    const mesh=new T.Mesh(g,m);mesh.receiveShadow=true;root.add(mesh);
    if(q.shape!=='rect'){   // lem z polevy na okrajích kruhových zón
      for(const r of [q.r0,q.r1])if(r>1)shop('trim').add(new T.TorusGeometry(r,.35,5,low?48:120).rotateX(Math.PI/2),glaze?0xffffff:0xf6d7a3,q.x||0,H((q.x||0)+r,q.z||0)+.1,q.z||0);
    }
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
    // bok desky: pruh krému a stékající poleva po okrajích
    slab(0xfff3e0,0,0,-1.15,p.w+.25,.3,p.d+.25);
    if(!low){
      const drip=(u,v)=>{const lift=p.sx*u+p.sz*v,len=.35+.3*rnd();g.add(new T.SphereGeometry(1,6,4).scale(.32,len,.32),0xfffaf2,u,lift-1.25-len*.3,v);};
      for(const sd of [-1,1]){
        for(let v=-p.d/2+1;v<p.d/2;v+=2.2)drip(sd*(p.w/2+.12),v);
        if(!ramp)for(let u=-p.w/2+1;u<p.w/2;u+=2.2)drip(u,sd*(p.d/2+.12));
      }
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
          g.add(new T.CylinderGeometry(.7,.9,p.y,10),0xfff6ea,uu,-p.y/2-.5,vv);   // sloup jako cukrová hůl
          for(let k=0;k<Math.floor(p.y/1.6);k++)g.add(new T.CylinderGeometry(.74,.78,.55,10).rotateZ(.25),th.trim,uu,-p.y+.5+k*1.6,vv);
          g.add(new T.SphereGeometry(.95,10,6).scale(1,.45,1),th.accent,uu,-1.2,vv);
        }
      }
    }
    const geo=g.finish();geo.rotateY(p.a||0);geo.translate(p.x,p.y,p.z);
    shop('deck').add(geo,null,0,0,0);
  }
  // ---------- stavby podle druhu ----------
  const drum=(s,x,y,z,r,h,c,top=r,n=20)=>s.add(new T.CylinderGeometry(top,r,h,n),c,x,y+h/2,z);
  const local=(p,u,v)=>{const c=Math.cos(p.a||0),s=Math.sin(p.a||0);return [p.x+u*c+v*s,p.z-u*s+v*c];};
  const flags=[];
  for(const p of P.blocks){
    const g0=H(p.x,p.z);
    if(p.kind==='pillar'){
      // sloup jako cukrová hůl: bílé jádro, šikmé červené pruhy, zlatá hlavice a patka
      drum(shop('cake'),p.x,g0-2,p.z,2,22,0xfff6ea,2,16);
      for(let k=0;k<9;k++)shop('trim').add(new T.TorusGeometry(2.02,.32,5,16).rotateX(Math.PI/2+.35).rotateY(k*.7),th.trim,p.x,g0+.6+k*2.05,p.z);
      drum(shop('trim'),p.x,g0-.2,p.z,2.7,1.2,th.accent,2.4,16);drum(shop('trim'),p.x,g0+19,p.z,2.4,1.4,th.accent,2.9,16);
    }else if(p.kind==='tower'){
      const roofColor=keepDetails(shop,p,low);
      cakeKeep(shop,frame(p.x,g0,p.z,p.a),p.w,p.h,low,flags,roofColor);
    }else if(p.kind==='slab'){
      cakeWall(shop,frame(p.x,g0,p.z,p.a),p.w,p.d,p.h,low);
    }else if(p.kind==='sling'||p.kind==='rail'){
      const s=shop('trim'),sling=p.kind==='sling';
      s.add(new T.BoxGeometry(p.w,p.h,p.d).rotateY(p.a),sling?th.trim:th.wall,p.x,g0+p.h/2,p.z);
      s.add(new T.BoxGeometry(p.w+.4,.35,p.d+.4).rotateY(p.a),sling?0xffffff:th.accent,p.x,g0+p.h+.15,p.z);
      if(sling)shop('glow').add(new T.BoxGeometry(p.w+.2,.3,p.d*.8).rotateY(p.a),0x7affff,p.x,g0+p.h*.55,p.z);
    }else if(p.kind==='houses'){
      // Blok má vlastní hranice pro ořez kamery. Drobné části tak
      // nevstupují do průchodu stínů, pokud jsou mimo jeho objem.
      const batch={};
      const facade=k=>batch[k]||(batch[k]=workshop(true));
      streets.push(batch);
      // blok domů po obvodu (uvnitř dvůr); dveře vedou ven z bloku
      const nu=Math.max(1,Math.round(p.w/11)),nv=Math.max(1,Math.round(p.d/11)),du=p.w/nu,dv=p.d/nv;
      for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
        if(nu>2&&nv>2&&i>0&&i<nu-1&&j>0&&j<nv-1)continue;
        const u=-p.w/2+du*(i+.5),v=-p.d/2+dv*(j+.5);
        // natočení domu: dveře směrem k nejbližšímu okraji bloku
        const eu=p.w/2-Math.abs(u),ev=p.d/2-Math.abs(v),side=ev<=eu?(v>0?0:Math.PI):(u>0?Math.PI/2:-Math.PI/2);
        const [x,z]=local(p,u,v),turned=Math.abs(Math.sin(side))>.5;
        const faces=[];
        for(const [k,outer] of [j===nv-1,i===nu-1,j===0,i===0].entries()){
          if(outer)faces.push((k-Math.round(side/(Math.PI/2))+4)%4);
        }
        gingerHouse(facade,frame(x,g0,z,(p.a||0)+side),(turned?dv:du)-1.4,(turned?du:dv)-1.4,p.h-1.5+3*rnd(),faces,rnd,low);
      }
    }else if(p.kind==='tree'){
      candyTree(shop,frame(p.x,g0,p.z,rnd()*tau),p.h-2.5,[0xff6fa8,0x7be08a,0xffc233,0xb48cff][Math.floor(rnd()*4)],low);
    }else if(p.kind==='fountain'){
      cakeFountain(shop,frame(p.x,g0,p.z),p.w/2,low);
    }else if(p.kind==='wafer'){
      waferRoll(shop,frame(p.x,g0-1,p.z),p.w/2,p.h,low);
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
      if(i%3===0)turret(shop,frame(x,y-4,z),4,15,th.trim,th.accent,low,flags);
      else{drum(shop('wall'),x,y-4,z,3.4,9,th.wall,3.2,16);drum(t,x,y+5,z,3.9,1,0xffffff,3.7,16);}
    }
  }else if(id!=='pernikova-vesnicka'){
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
  for(const [x,y,z] of flags)shop('trim').add(new T.CylinderGeometry(.12,.12,4,6),0xffffff,x,y-1,z);   // stožáry vlajek
  if(id==='pernikova-vesnicka'){
    villageLights(P,shop,low);
    const flow=fountainFlow(root,shop,quality);
    if(flow)movers.push(flow);
  }
  // ---------- složení sítí ----------
  const mat={paint:['metal',.14],base:['ginger',.1],deck:[th.deckKind,.18],wall:['brick',.05],trim:['panel',.3],house:['ginger',.08],roof:['wafer',.22],cake:['sponge',.12],fluff:['jelly',.28],wafer:['wafer',.2]};
  // Jednotlivé materiály fasád slučujeme do čtyř vrstev na blok.
  for(const batch of streets){
    const detail=workshop(true);
    for(const key of ['paint','trim','cake']){
      if(!batch[key])continue;
      const g=batch[key].finish();detail.add(g,null,0,0,0);
    }
    const decor=piece(detail,'metal',quality,3,.14);
    decor.name='Výlohy';decor.castShadow=false;root.add(decor);
    const glow=new T.Mesh(batch.glow.finish(),new T.MeshBasicMaterial({vertexColors:true}));
    glow.name='Okna';root.add(glow);
    const shell=piece(batch.house,'ginger',quality,3.5,.07);
    shell.name='Perník';root.add(shell);
    const roof=piece(batch.roof,'wafer',quality,3.5,.22);
    roof.name='Střechy';root.add(roof);
  }
  for(const [k,s] of Object.entries(shops)){
    if(k==='glow'){root.add(new T.Mesh(s.finish(),new T.MeshBasicMaterial({vertexColors:true})));continue;}
    if(k==='water'){root.add(new T.Mesh(s.finish(),new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.72,shininess:90,specular:0xffffff,depthWrite:false})));continue;}
    const [kind,gloss]=mat[k]||['panel',.2];
    root.add(piece(s,kind,quality,k==='deck'?5:3.5,gloss));
  }
  // vlajky: jedna síť pro všechny, vlní se ve vertex datech
  const FW=6,fpos=[],fidx=[],fbase=[];
  flags.forEach(([x,y,z],f)=>{
    const o=fpos.length/3,yaw=f*1.7;
    for(let i=0;i<=FW;i++)for(let j=0;j<2;j++){const u=i/FW*3.2,v=j?.9:-.9;fbase.push(x,y,z,u,v,yaw,f);fpos.push(x+u*Math.cos(yaw),y+v,z-u*Math.sin(yaw));}
    for(let i=0;i<FW;i++){const a=o+i*2;fidx.push(a,a+2,a+1,a+1,a+2,a+3);}
  });
  let flagGeo=null;
  if(flags.length){
    flagGeo=new T.BufferGeometry();flagGeo.setAttribute('position',new T.Float32BufferAttribute(fpos,3));flagGeo.setIndex(fidx);flagGeo.computeVertexNormals();
    const fm=new T.Mesh(flagGeo,new T.MeshLambertMaterial({color:th.trim,side:T.DoubleSide}));fm.frustumCulled=false;root.add(fm);
  }
  const prize=crown();root.add(prize);
  root.userData.animate=(w,cars)=>{
    const t=w.time;
    for(const f of movers)f(t);
    if(flagGeo){
      const p=flagGeo.attributes.position;
      for(let k=0;k<p.count;k++){
        const b=k*7,x=fbase[b],y=fbase[b+1],z=fbase[b+2],u=fbase[b+3],v=fbase[b+4],f=fbase[b+6],yaw=fbase[b+5]+.6*Math.sin(t*.7+f);
        const wave=.35*Math.sin(u*1.6-t*5+f)*u/3.2;
        p.setXYZ(k,x+u*Math.cos(yaw)+wave*Math.sin(yaw),y+v,z-u*Math.sin(yaw)+wave*Math.cos(yaw));
      }
      p.needsUpdate=true;
    }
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
  'dortova-pevnost'({th,shop,drum,flags,quality}){
    const t=shop('trim'),c=shop('cake'),low=quality==='low',n=low?24:48;
    gardens(shop,low);vault(shop,low);
    // oblouky mezi pilíři: krém s růžovým lemem a stékající polevou
    for(let i=0;i<4;i++){
      for(const [r,tt,col] of [[9.6,1,0xfff0d6],[8.5,.3,th.trim]])t.add(new T.TorusGeometry(r,tt,8,24,Math.PI).translate(0,11,10).rotateY(i*Math.PI/2),col,0,0,0);
      t.add(new T.BoxGeometry(22,2.4,2.8).translate(0,21.2,10).rotateY(i*Math.PI/2),0xf3c98a,0,0,0);
      if(!low)for(let k=-4;k<=4;k++)t.add(new T.SphereGeometry(1,6,4).scale(.35,.6+.25*(k&1),.35).translate(k*2.3,19.8,11.45).rotateY(i*Math.PI/2),0xfffaf2,0,0,0);
    }
    // patrový dort: patra s pruhem džemu, krémovým věncem a třešněmi
    const tier=(y,r,h)=>{
      c.add(new T.CylinderGeometry(r,r,h,n),0xf3c98a,0,y+h/2,0);
      t.add(new T.CylinderGeometry(r+.1,r+.1,h*.18,n),0xd8293f,0,y+h*.45,0);
      t.add(new T.TorusGeometry(r-.2,.45,6,n).rotateX(Math.PI/2),0xfffaf2,0,y+h,0);
      const m=Math.round(r*(low?.8:1.6));
      for(let i=0;i<m;i++){const a=i*tau/m;
        t.add(new T.SphereGeometry(1,6,4).scale(.4,.7+.3*((i*7)%3)/3,.4),0xfffaf2,(r+.15)*Math.sin(a),y+h-.6,(r+.15)*Math.cos(a));
        if(i%3===0)t.add(new T.SphereGeometry(.55,8,6),0xd8203a,(r-.6)*Math.sin(a),y+h+.5,(r-.6)*Math.cos(a));}
    };
    tier(22.4,14.4,3);tier(25.4,10.5,4.6);tier(30,7,4.2);
    turret(shop,frame(0,34.2,0),3.6,6,th.trim,0xffd23a,low,flags);
  },
  // zadní deska flipperu: vysoký rám se svítícími obrazci, nad horními drahami
  'zelatinovy-flipr'({P,th,shop,H,quality}){
    const t=shop('trim'),gl=shop('glow'),z=P.limit.d/2+6,y=H(0,P.limit.d/2);
    t.add(new T.BoxGeometry(150,46,4),0x231544,0,y+20,z);
    t.add(new T.BoxGeometry(154,3,6),th.accent,0,y+44,z);t.add(new T.BoxGeometry(154,3,6),th.accent,0,y-2,z);
    for(let i=0;i<7;i++){
      const x=-60+i*20;
      gl.add(new T.CircleGeometry(6.5,24).rotateY(Math.PI),[0xff2f8f,0x3ce0ff,0xffd23a,0x7be08a][i%4],x,y+22+8*Math.sin(i),z-2.1);
      gl.add(new T.RingGeometry(7.2,8,24).rotateY(Math.PI),0xffffff,x,y+22+8*Math.sin(i),z-2.1);
    }
    for(const s of [-1,1])t.add(new T.CylinderGeometry(3,3,52,16),th.trim,s*77,y+20,z);
    const W=P.limit.w,D=P.limit.d,low=quality==='low';
    // chromované zábradlí kolem stolu na sloupcích
    const rail=(x0,z0,x1,z1)=>{const len=Math.hypot(x1-x0,z1-z0),a=Math.atan2(x1-x0,z1-z0),mx=(x0+x1)/2,mz=(z0+z1)/2,
      g=new T.CylinderGeometry(.35,.35,len,8).rotateX(Math.PI/2).rotateY(a);t.add(g,0xdfe6ff,mx,H(mx,mz)+2.6,mz);};
    for(const s of [-1,1]){rail(s*(W/2+.9),-D/2,s*(W/2+.9),D/2);}rail(-W/2,-D/2-.9,W/2,-D/2-.9);
    for(let z=-D/2;z<=D/2;z+=12)for(const s of [-1,1])t.add(new T.CylinderGeometry(.25,.25,2.6,6),0xdfe6ff,s*(W/2+.9),H(0,z)+1.3,z);
    // světelné šipky na desce stolu (ukazují k drahám a ke kanálu)
    for(const [x,z,a,c] of [[-24,40,0,0xff2f8f],[0,52,0,0xffd23a],[24,40,0,0x3ce0ff],[-44,-10,.35,0x7be08a],[44,-10,-.35,0x7be08a],[67,-60,0,0xffd23a],[67,-30,0,0xffd23a],[67,0,0,0xffd23a]]){
      const g=new T.CircleGeometry(2.6,3).rotateZ(Math.PI/2).rotateX(-Math.PI/2).rotateY(a);
      gl.add(g,c,x,H(x,z)+.06,z);
    }
    // světla po obvodu zadní desky a lízátka na ní
    for(let i=0;i<(low?14:30);i++){const x=-72+i*144/((low?14:30)-1);gl.add(new T.SphereGeometry(.7,8,6),[0xffd23a,0xff2f8f,0x3ce0ff][i%3],x,y+42.5,z-2.3);gl.add(new T.SphereGeometry(.7,8,6),[0x3ce0ff,0xffd23a,0xff2f8f][i%3],x,y-.5,z-2.3);}
    for(const [x,r,c] of [[-45,9,0xff6fa8],[45,9,0x7be0d0],[0,12,0xffd23a]]){
      for(let k=0;k<4;k++)gl.add(new T.RingGeometry(r*(k+.3)/4.4,r*(k+.8)/4.4,24).rotateY(Math.PI),k%2?0xffffff:c,x,y+24,z-2.2);
      t.add(new T.BoxGeometry(1.2,14,.4),0xffffff,x,y+24-r-7,z-2.3);
    }
    // zástěra mezi pálkami a kryt kanálu
    t.add(new T.BoxGeometry(W,3,6),0x231544,0,H(0,-D/2)+1,-D/2-2);
    for(const s of [-1,1])t.add(gableish(),0xff2f8f,s*18,H(0,-D/2)+2.6,-D/2-2);
    function gableish(){return new T.ConeGeometry(4,2.4,3).rotateZ(Math.PI/2).rotateY(Math.PI/2);}

  },
  // kostel s věží v parku a brány v hradbách
  'pernikova-vesnicka'({P,shop,drum,th,flags,quality}){
    const low=quality==='low',H2=P.limit.w/2;
    for(const [x,z,a,len] of [[0,H2+.6,0,P.limit.w+2.4],[0,-H2-.6,0,P.limit.w+2.4],[H2+.6,0,Math.PI/2,P.limit.d],[-H2-.6,0,Math.PI/2,P.limit.d]])
      parapet(shop,frame(x,6,z,a),len,low);
    for(const sx of [-1,1])for(const sz of [-1,1])turret(shop,frame(sx*(H2+5.5),0,sz*(H2+5.5)),5.5,19,th.accent,0xffffff,low,flags);   // za ohradou: nepřekáží
    const w=shop('house'),t=shop('trim');
    w.add(new T.BoxGeometry(14,14,22),0xd9a066,-66,7,66+0);
    t.add(new T.ConeGeometry(13,9,4).rotateY(Math.PI/4).scale(1,1,1.5),0x7a3b24,-66,18.5,66);
    w.add(new T.BoxGeometry(8,30,8),0xc98a52,-66,15,52);
    t.add(new T.ConeGeometry(6.5,14,4).rotateY(Math.PI/4),th.accent,-66,37,52);

    t.add(new T.SphereGeometry(1,10,8),0xffd23a,-66,44.5,52);
  },
  // pohár: sklo zvenku, noha, kopeček s třešní, posypka na stěně
  'zmrzlinovy-pohar'({P,th,shop,drum,H,quality}){
    // (stavba z dílny arena-models)
    const t=shop('trim'),gl=shop('glow'),r=P.limit.r;
    t.add(new T.CylinderGeometry(r+12,r+4,36,96,1,true),0xd6f2ff,0,0,0);   // vnější sklo poháru (bez víka)
    t.add(new T.TorusGeometry(r+11,1.6,10,96).rotateX(Math.PI/2),0xffffff,0,18.4,0);
    // šlehačkový věnec na okraji poháru a oplatkové vějíře za ním
    const nq=quality==='low'?40:110;
    for(let i=0;i<nq;i++){const a=i*tau/nq,rr=r+9.5;t.add(new T.ConeGeometry(1.9,2.6,quality==='low'?6:9).translate(0,1.3,0),i%9===0?0xff6fa8:0xfffaf2,rr*Math.sin(a),19.2,rr*Math.cos(a));if(i%9===0)t.add(new T.SphereGeometry(.9,10,8),0xd8203a,rr*Math.sin(a),22.2,rr*Math.cos(a));}
    // tři obří oplatkové trubičky zapíchnuté za okrajem
    for(const a0 of [.6,2.4,4.3]){const x=(r+16)*Math.sin(a0),z=(r+16)*Math.cos(a0);waferRoll(shop,frame(x,4,z),3.2,34,quality==='low');}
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
