import {chocolateLine,firebox,factoryLight,cocoaArch,steamPlumes} from './chocolate-line.js';
import {Assets} from './assets.js';
import {piece} from './workshop-surfaces.js';
import * as T from 'three';
import {workshop} from './workshop.js';
import {LIMIT} from '../sim/arena.js';
import {crown} from './fort.js';

const dark=0x392136,cocoa=0x763729,copper=0xbf592f,gold=0xffb543,milk=0xffe6af,
  mint=0x36dcca,teal=0x146370,red=0xc33145,glass=0xffd484,tau=Math.PI*2;
export function buildFactory(plan,quality='high'){
  const {blocks,decks}=plan;
  const root=new T.Group(),parts=workshop(true),road=workshop(true),floor=workshop(true);
  const metal=workshop(true),stream=workshop(true),choc=workshop(true),brick=workshop(true),lights=workshop(true);
  const pick=c=>c===gold||c===copper||c===teal?metal:c===cocoa?choc:parts;
  const add=(g,c,...a)=>pick(c).add(g,c,...a),box=(c,...a)=>pick(c).box(c,...a);
  const egg=(c,...a)=>pick(c).egg(c,...a),ring=(c,...a)=>pick(c).ring(c,...a);
  const drum=(x,y,z,r,h,c,n=24)=>add(new T.CylinderGeometry(r,r,h,n),c,x,y,z);
  const pipe=(x,y,z,r,l,c)=>add(new T.CylinderGeometry(r,r,l,12).rotateZ(Math.PI/2),c,x,y,z);
  floor.add(new T.CylinderGeometry(LIMIT,LIMIT,1,128),0xca895e,0,-.5,0);
  for(const r of [12,14,100,101,119])add(new T.TorusGeometry(r,.12,6,128).rotateX(Math.PI/2),r<20?milk:gold,0,0,0);
  for(const s of [-1,1]){
    box(gold,s*9,.012,0,.32,.022,236);
    box(gold,0,.012,s*10,232,.022,.32);
  }
  // Litinové nosníky a pásy. Stejný sklon na hranách, šipkách i vozovce.
  for(const p of decks){
    const {x,y,z,w,d,sx,sz}=p,upper=y>10,c=upper?gold:mint;
    function slab(col,u,v,h,a,b,l,angle=0,base=false){
      const g=b?new T.BoxGeometry(a,b,l):new T.PlaneGeometry(a,l).rotateX(-Math.PI/2);
      g.rotateY(angle).translate(u,h,v);
      const pos=g.attributes.position;
      for(let j=0;j<pos.count;j++)pos.setY(j,pos.getY(j)+sx*pos.getX(j)+sz*pos.getZ(j));
      g.computeVertexNormals();(base?road:parts).add(g,col,x,y,z);
    }
    slab(dark,0,0,-.75,w,1,d);
    // Zlaté linky a přerušované světelné pásy lemují hrany lávek.
    slab(upper?0xfcab50:0x50acb2,0,0,-.14,w,.28,d,0,true);
    const across=w>d||!!sx,l=across?w:d,b=across?d:w;
    for(const s of [-1,1]){
      const u=across?0:s*(b/2-.45),v=across?s*(b/2-.45):0;
      slab(c,u,v,.02,across?l:.86,.05,across?.86:l);
      slab(gold,u*.9,v*.9,.024,across?l:.12,.05,across?.12:l);
      slab(dark,u*.875,v*.875,.024,across?l:.12,.05,across?.12:l);
      slab(copper,u,v,-.72,across?l:1.04,.3,across?1.04:l);
      // Zapuštěné mříže jsou součástí pojezdové plochy.
      const rail=s*(b/2-2.42);
      slab(0x243241,across?0:rail,across?rail:0,.013,across?l:1.75,.024,across?1.75:l);
      for(const edge of [-.83,.83]){
        const v=rail+edge;
        slab(gold,across?0:v,across?v:0,.034,across?l:.095,.02,across?.095:l);
      }
      const step=quality==='low'?1:.58;
      for(let j=step/2;j<l;j+=step){
        const q=j-l/2;
        slab(upper?0xca7540:0x508487,across?q:rail,across?rail:q,.049,across?step*.51:1.52,0,across?1.52:step*.51);
      }
      for(let j=2;j<l;j+=4){
        const q=j-l/2;
        slab(dark,across?q:u,across?v:q,.06,across?1.4:.82,.04,across?.82:1.4,.28);
        slab(milk,across?q:u,across?v:q,.084,across?.78:.19,.021,across?.19:.78,.28);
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
    const mesh=piece(w,'metal',quality,2,.68);mesh.position.set(x,y,z);gears.push(mesh);root.add(mesh);
  }
  // Čtyři temperovací stroje ve výklencích. Jedna síť pro celou halu.
  const source=Assets.models.temper?.getObjectByProperty('isMesh',true);
  const bays=blocks.filter(b=>b.kind==='wall' && Math.abs(b.x)===81);
  let boilers;
  if(source && bays.length){
    const material=source.material.clone();
    // Hala nemá mapu prostředí. Zeslabit kovovost, aby měď nezčernala ve stínu.
    material.metalness=.42;material.roughness=.88;
    material.emissiveMap=material.map;
    material.emissive.setRGB(.27,.23,.19);
    // Odraz vysokých oken v mědi při průjezdu kolem strojů.
    material.customProgramCacheKey=()=>'temper-1';
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 refl=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float angle=atan(refl.x,refl.z);
        float pane=smoothstep(-.15,.88,cos(angle*5.)) *smoothstep(-.12,.08,refl.y)*(1.-smoothstep(.42,.68,refl.y));
        float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
        vec3 copperTint=sqrt(diffuseColor.rgb);
        outgoingLight+=copperTint*(vec3(.26,.17,.10)*pane+vec3(.32,.54,.67)*rim);
        #include <opaque_fragment>`);
    };
    material.side=T.FrontSide;
    boilers=new T.InstancedMesh(source.geometry,material,bays.length);
    boilers.name='Temperovací stroje';boilers.userData.shared=true;
    boilers.receiveShadow=true;boilers.castShadow=quality==='high';
    root.add(boilers);
  }
  for(const block of blocks){
    const {x,z,w,d,h,kind}=block;
    const bay=bays.indexOf(block);
    if(boilers && bay>=0){
      const side=Math.sign(x),a=-side*Math.PI/2;
      const matrix=new T.Matrix4().makeRotationY(a).scale(new T.Vector3(5.8,5.8,5.8));
      boilers.setMatrixAt(bay,matrix.setPosition(x-side*.39,4,z));
      // Zachovat plný obrys zdi, čelo kotle lícuje s její vnitřní hranou.
      brick.box(0xb7563a,x+side*2,h/2,z,1,h,d);
      box(dark,x+side*1.41,4,z,.18,6,6);
      box(teal,x,.54,z,w,1.08,d);
      for(const y of [.22,1.04,6.98])box(gold,x,y,z,w+.14,.14,d+.12);
      // Podsvícená servisní nika a rozvod páry mezi bočními kryty.
      const face=x-side*2.52;
      lights.box(0xffda83,x-side*.55,6.91,z,3.8,.08,5.75);
      for(const t of [-1,1]){
        lights.box(0x66ffec,x+side*1.25,4,z+t*2.58,.15,5.5,.19);
        drum(face,4,z+t*2.89,.19,6,gold,12);
        for(const y of [1.38,4,6.62])drum(face,y,z+t*2.89,.26,.23,teal,12);
        brick.box(0xb7563a,x,4,z+t*5.5,w,5.9,5);
        for(const u of [3,7.7]){
          box(dark,x,4,z+t*u,w+.23,6,.45);
          box(gold,x,4,z+t*u,w+.31,6,.13);
        }
        for(const y of [2.05,5.72]){
          add(new T.CylinderGeometry(.21,.21,4.6,12).rotateX(Math.PI/2),copper,face,y,z+t*5.4);
          for(const d of [3.65,7.15])add(new T.CylinderGeometry(.28,.28,.22,12).rotateX(Math.PI/2),gold,face,y,z+t*d);
        }
        box(teal,face,3.94,z+t*5.4,.17,2.44,3.36);
        for(let j=0;j<5;j++){
          box(dark,face-side*.11,3.14+j*.4,z+t*5.4,.09,.26,2.95);
          box(copper,face-side*.18,3.24+j*.4,z+t*5.4,.2,.08,3.04);
        }
        lights.box(milk,x-side*2.52,6.5,z+t*5.35,.13,.26,3.8);
      }
      continue;
    }
    if(kind==='vat'){
      // Měděné kotle, přívod kakaa a zlaté míchadlo
      box(dark,x,1,z,w,2,d);
      firebox(metal,lights,x,z,quality==='low');
      drum(x,7,z,6.9,11,copper,48);
      // Obruče s nýty a svislé švy tepaného pláště.
      for(let j=0;j<32;j+=quality==='low'?4:1){
        const a=tau*j/32,u=Math.sin(a),v=Math.cos(a);
        for(const y of [4,10.6,12.5])add(new T.OctahedronGeometry(.2),gold,x+7.06*u,y,z+7.06*v);
        if(j%4===0)drum(x+6.84*u,7.3,z+6.84*v,.13,6.35,gold,8);
      }
      for(const y of [3.58,4.4,10.2,11,12.1])drum(x,y,z,6.96,.14,dark,48);
      for(const y of [2.4,4,10.6,12.5])drum(x,y,z,7.05,.48,gold);
      choc.add(new T.CylinderGeometry(6.75,6.75,.6,48),0x642325,x,13.07,z);
      for(let j=0;j<14;j++){
        const a=tau*j/14+.12,l=.35+1.5*Math.pow(Math.sin(j*23),4);
        const u=Math.sin(a),v=Math.cos(a);
        egg(cocoa,x+6.91*u,13.29,z+6.91*v,.74,.34,.74);
        egg(cocoa,x+7.25*u,13.21-l*.5,z+7.25*v,.34,l*.68,.34);
      }
      ring(gold,x,13,z,6.9,.45,'y');
      for(let i=0;i<11;i++)egg(cocoa,x+Math.sin(i*4)*4,13.07,z+Math.cos(i*4)*4,1,.48,1);
      const s=Math.sign(x);
      drum(x+5*s,16,z,1.15,21,teal);
      for(const y of [15,22,25])drum(x+5*s,y,z,1.38,.6,gold);
      pipe(x+2.5*s,26,z,1.12,5,teal);
      egg(teal,x+5*s,26,z,1.17,1.17,1.17);
      drum(x,25,z,1.48,2.4,gold);
      stream.add(new T.CylinderGeometry(1.02,.75,11,32),0x703026,x,18.5,z);
      for(const a of [.6,2.1,4.2])egg(cocoa,x+Math.cos(a),13.56,z+Math.sin(a),.8,.65,.8);
      // Mosazný manometr s ručičkou na vnější straně kotle.
      const gauge=(r,h,c,b)=>pipe(x+s*b,7.2,z,r,h,c);
      gauge(2.3,.44,dark,6.91);gauge(2.1,.42,gold,7.12);gauge(1.8,.36,milk,7.29);
      for(let j=-5;j<=5;j++){
        const a=j*.45;
        add(new T.BoxGeometry(.12,.37,.11).rotateX(a),j>3?red:dark,x+s*7.51,7.2+1.45*Math.cos(a),z+1.45*Math.sin(a));
      }
      add(new T.BoxGeometry(.17,1.61,.14).rotateX(.72),red,x+s*7.57,7.72,z+.46);
      egg(gold,x+s*7.65,7.2,z,.24,.31,.31);
      wheel(x,7,z+Math.sign(z)*7,2.45);
    }else{
      if(kind==='wall'){
        brick.box(0xb7563a,x,h/2,z,w,h,d);
        for(const y of [.5,h-.4])box(gold,x,y,z,w+.14,.26,d+.14);
        const horizontal=w>d;
        for(let i=2;i<(horizontal?w:d);i+=5){
          const a=horizontal?x-w/2+i:x,b=horizontal?z:z-d/2+i;
          box(dark,a,h/2,b,horizontal?.75:w+.26,h,horizontal?d+.26:.75);
          box(gold,a,h/2,b,horizontal?.22:w+.32,h,horizontal?d+.32:.22);
        }
        continue;
      }
      box(teal,x,h/2,z,w,h,d);
      for(const u of [.45,h-.55])box(gold,x,u,z,w+.14,.45,d+.14);
      for(const y of [1.32,h-1.32])box(dark,x,y,z,w+.16,.32,d+.16);
      const wide=w>d;
      for(let i=2;i<(wide?w:d);i+=4){
        const a=wide?x-w/2+i:x,b=wide?z:z-d/2+i;
        box(0x298f93,a,h/2,b,wide?3.5:w+.1,h-2,wide?d+.1:3.5);
        for(const t of [-1,1]){
          const px=wide?a:a+t*w/2,pz=wide?b+t*d/2:b;
          for(let j=0;j<5;j++)box(dark,px,h*.5-1+j*.5,pz,wide?2.54:.23,.23,wide?.23:2.54);
          for(const y of [1.86,h-1.86])box(gold,px,y,pz,.28,.28,.28);
        }
      }
    }
  }
  // Rozvody páry pod středním mostem, žebrované spojky a pásy světel.
  for(const s of [-1,1]){
    for(const z of [5.9,7.25])pipe(0,8.1,s*z,.53,74,copper);
    for(let x=-34;x<=34;x+=4){
      box(dark,x,8.04,s*6.57,.42,1.33,2.85);
      box(gold,x,8.04,s*6.57,.21,1.42,2.92);
      lights.box(milk,x,8.63,s*4,2.9,.25,.58);
    }
    for(const t of [-1,1]){
      const x=s*48,z=t*21;
      for(const j of [-7,-3.5,0,3.5,7])lights.box(0x94ffff,x+j,7.34,z,.98,.21,5.3);
    }
  }
  // Dvojice věžních hodin určuje osu haly. Ciferníky směřují dovnitř.
  for(const s of [-1,1]){
    const z=s*129;
    brick.box(0x8c3d36,0,22,z,28,44,12);
    for(const y of [24,42,44])box(gold,0,y,z,30,1,13);
    for(const x of [-13,13]){
      box(teal,x,33,z,2,21,14);
      egg(gold,x,45,z,1.65,2.4,1.65);
    }
    add(new T.ConeGeometry(20,10,4).rotateY(Math.PI/4).scale(1,1,.6),teal,0,49,z);
    egg(gold,0,54,z,1.4,1.4,1.4);
    const face=z-s*7;
    lights.add(new T.CylinderGeometry(8,8,1,48).rotateX(Math.PI/2),milk,0,33,face);
    ring(gold,0,33,face,8.35,.76);
    ring(copper,0,33,face-s*.5,7.36,.21);
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      box(dark,6.42*Math.sin(a),33+6.42*Math.cos(a),face-s*.66,.53,1.27,.35,-a);
    }
    for(const [a,l] of [[-.95,5.75],[1.08,4.2]]){
      box(dark,l*.5*Math.sin(a),33+l*.5*Math.cos(a),face-s*.95,.68,l,.48,-a);
    }
    egg(red,0,33,face-s*1.25,1,1,.61);
  }
  // Prstencová hala s proskleným patrem, potrubím a komíny
  for(let i=0;i<48;i++){
    const a=tau*i/48,dx=Math.sin(a),dz=Math.cos(a);
    const panel=(c,r,y,w,h,d,offset=0)=>add(new T.BoxGeometry(w,h,d).translate(offset,y,r).rotateY(a),c,0,0,0);
    brick.add(new T.BoxGeometry(16.7,24,3).translate(0,12,126).rotateY(a),0xad503e,0,0,0);
    panel(dark,124,11,15,16,.5);
    for(let j=-1;j<=1;j++){
      lights.add(new T.BoxGeometry(4.1,10,.4).translate(j*4.65,13,123.6).rotateY(a),i%3?glass:milk,0,0,0);
      panel(dark,123.26,13,.13,10,.18,j*4.65);
      for(const y of [11.2,15.2])panel(dark,123.26,y,4.2,.19,.23,j*4.65);
      panel(teal,123.2,5.6,4.1,3,.4,j*4.65);
    }
    panel(teal,124,12,1.45,25,2.7,8);
    panel(gold,124,23,16.6,1,2);
    panel(i%2?red:milk,124.4,1.2,16.4,2.4,1);
    if(i%4===0){
      const h=35+(i%3)*6,x=dx*136,z=dz*136;
      brick.add(new T.CylinderGeometry(5,5,h,24),0xc1654c,x,h/2,z);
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
  const shadeMesh=new T.Mesh(shade.finish(),new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:quality==='high'?.24:.37,depthWrite:false,side:T.FrontSide}));
  const runLine=chocolateLine(root,metal,lights,quality);
  const vats=blocks.filter(p=>p.kind==='vat');
  for(const z of new Set(vats.map(p=>p.z)))cocoaArch(metal,lights,z,quality==='low');
  const steam=steamPlumes(root,vats,quality);
  const glow=new T.Mesh(lights.finish(),new T.MeshBasicMaterial({vertexColors:true}));
  const tiles=piece(floor,'floor',quality,9,0);
  const caramel=Assets.tex.karamel;
  if(caramel){
    const map=caramel.clone();
    map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
    map.needsUpdate=true;
    const m=tiles.material;
    m.userData.ownedTextures=[map];m.map=map;m.normalMap=null;
    if(quality!=='low'){m.bumpMap=map;m.bumpScale=.055;}
    m.shininess=32;m.specular.setScalar(.095);
  }
  tiles.castShadow=false;
  factoryLight(tiles.material);
  // Proud používá vlastní posun textury, sdílená mapa povrchu kotle je pevná.
  const pour=piece(stream,'cocoa',quality,3,.54);
  const mat=pour.material;
  mat.map=mat.map.clone();
  mat.userData.ownedTextures=[mat.map];
  if(mat.normalMap){
    mat.normalMap=mat.normalMap.clone();
    mat.userData.ownedTextures.push(mat.normalMap);
  }
  root.add(pour,tiles,piece(road,'deck',quality,4,.065),piece(parts,'panel',quality,3,.14),
    piece(metal,'metal',quality,3.2,.72),piece(brick,'brick',quality,3.8,0),
    piece(choc,'cocoa',quality,5,.46),glow,shadeMesh);
  // pás kolem budovy: šipky ujíždějí po směru unášení
  const belts=[];
  for(const q of plan.zones||[])if(q.spin){
    const s=workshop(true),n=Math.round(tau*(q.r0+q.r1)/2/9);
    s.add(new T.RingGeometry(q.r0,q.r1,128,1).rotateX(-Math.PI/2),0x5a3328,0,.03,0);
    for(let i=0;i<n;i++)for(const r of [q.r0+4,(q.r0+q.r1)/2,q.r1-4]){
      const a=i*tau/n,g=new T.ConeGeometry(1.1,2.2,3).rotateX(Math.PI/2).scale(1,.12,1).rotateY(a+Math.PI/2);
      s.add(g,0xffd27a,r*Math.sin(a),.12,r*Math.cos(a));
    }
    // Spáry pásu a mosazné svorky se pohybují spolu se šipkami.
    const mid=(q.r0+q.r1)/2;
    for(let i=0;i<2*n;i++){
      const a=(i+.5)*tau/(2*n);
      const tread=(r,w,d,c)=>s.add(new T.BoxGeometry(w,.025,d).translate(0,.054,r).rotateY(a),c,0,0,0);
      tread(mid,.11,q.r1-q.r0,0x231527);
      for(const r of [q.r0+1.3,q.r1-1.3])tread(r,1.08,.46,gold);
    }
    const belt=piece(s,'deck',quality,4,.09);
    belt.castShadow=false;root.add(belt);
    belts.push([belt,q.spin/((q.r0+q.r1)/2)]);
  }
  const prize=crown();root.add(prize);
  root.userData.animate=(w,cars)=>{
    const A=w.arena;
    prize.visible=A.mode==='king';
    if(prize.visible){
      if(A.owner>=0)prize.position.copy(cars[A.owner].g.position).y+=3.5;
      else prize.position.set(0,11.4,0);
      prize.rotation.y=w.time*1.6;
    }
    for(const t of mat.userData.ownedTextures)t.offset.y=w.time*1.24%1;
    runLine(w.time);
    steam?.(w.time);
    gears.forEach((g,i)=>g.rotation.z=w.time*(i%2?.8:-.8));
    for(const [b,om] of belts)b.rotation.y=w.time*om;
  };
  root.userData.cull=()=>{};
  return root;
}
