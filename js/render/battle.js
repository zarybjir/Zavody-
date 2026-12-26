import * as T from 'three';
import { workshop } from './workshop.js';
import { piece } from './workshop-surfaces.js';

const gold=0xffbb29,red=0xe82f45,teal=0x16bfbf,white=0xfff5df,ink=0x342040,ice=0x75eaff;
function model(p,q){
  const w=workshop(q==='low'),{add,egg,ring,box}=w;
  const {kind:k,width:a,depth:b}=p;
  let mat='metal';
  const pipe=(c,x,y,z,r,h)=>add(new T.CylinderGeometry(r,r,h,18),c,x,y,z);
  if(k==='train'){
    box(ink,0,1.1,0,8,1,5);
    for(const s of [-1,1])for(const x of [-2.5,2.5]){
      egg(red,x,1,s*2.35,1,.98,.3);ring(gold,x,1,s*2.61,.72,.13);
      egg(white,x,1,s*2.68,.22,.22,.08);
    }
    if(!p.phase){
      box(teal,-2,3,0,3.8,3.5,4.6);box(red,-2,5,0,4.6,.6,5.3);
      box(ink,-2,3.65,0,2.7,1.7,4.72);
      add(new T.CylinderGeometry(1.48,1.48,4.5,20).rotateZ(Math.PI/2),red,1.95,2.6,0);
      for(const x of [.4,2.3,4.14])ring(gold,x,2.6,0,1.46,.14,'x');
      pipe(ink,2.8,4.6,0,.62,2);pipe(gold,2.8,5.6,0,.85,.4);egg(white,4.3,2.6,0,.32,.6,.6);
    }else{
      box(p.phase===1?teal:red,0,2,0,7.8,1.8,4.8);
      box(gold,0,2.88,0,8,.28,5);
      for(let j=0;j<7;j++)egg([white,gold,red][j%3],(j%3-1)*2,3+(j===6?.9:0),j===6?0:j<3?-1:1,1.12,1.1,1.1);
    }
  }else if(k==='ball'||k==='bomb'){
    const r=k==='ball'?4.5:1;
    egg(k==='ball'?0x9befff:ink,0,r,0,r,r,r);
    ring(k==='ball'?0xffffff:red,0,r,0,r,.09*r,'y');
    egg(white,-.33*r,1.55*r,.76*r,.14*r,.26*r,.09*r);
    if(k==='bomb'){pipe(gold,0,2,0,.4,.4);box(ink,0,2.4,0,.15,.65,.15,-.4);egg(red,.18,2.75,0,.35,.35,.35);}
  }else if(k==='disc'||k==='jet'||k==='cannon'){
    const r=a/2;
    pipe(ink,0,-.25,0,r,.55);
    ring(ice,0,.08,0,r-.25,.25,'y');
    for(let i=0;i<12;i++)add(new T.BoxGeometry(r*.17,.14,r*.35).translate(0,.1,r*.69).rotateY(i*Math.PI/6),i%2?white:teal,0,0,0);
    if(k==='cannon'){
      for(const s of [-1,1]){
        egg(red,3*s,1,0,.5,1.7,1.7);ring(gold,3.4*s,1,0,1.35,.2,'x');
      }
      add(new T.CylinderGeometry(2.35,1.9,5,24).rotateX(-Math.sign(p.z)*.85),ink,0,1.6,0);
      add(new T.TorusGeometry(2.32,.28,8,30).rotateX(Math.sign(p.z)*.72),gold,0,3.25,-Math.sign(p.z)*1.88);
    }
  }else if(k==='gate'){
    for(const x of [-1,1]){box(red,x*9,3,0,.7,6,.8);egg(gold,x*9,6.3,0,1,1,1);}
    box(ink,0,6,0,18,1.2,.65);
    for(let i=-6;i<=6;i+=2)box(i%4?gold:white,i,6,0,1,.8,.8,.35);
  }else if(k==='wafer'){
    mat='wafer';
    for(let i=0;i<3;i++)box(i===1?white:0xe79543,0,.65+i*1.25,0,a-i*.3,1.25,b);
    for(let i=-8;i<=8;i+=2)egg(red,i,4,0,.65,.65,.65);
  }else if(k==='press'||k==='door'){
    const door=k==='door',h=door?7:2;
    box(ink,0,h/2,0,a,h,b);
    if(door){
      for(let i=0;i<6;i++)box(i%2?teal:0x187687,0,1.55+i*.95,0,a-.5,.82,b+.14);
    }else{
      pipe(gold,0,5,0,2.2,7);pipe(ink,0,8,0,2.9,1);
      box(red,0,1.58,0,a+.3,.76,b+.3);
    }
    for(let i=-a/2+1;i<a/2;i+=1.75)box(gold,i,.6,0,.9,1,b+.14,.45);
  }else if(k==='lava'){
    mat='cocoa';box(0x9c492a,0,-.6,0,a,1.22,b);
    for(let j=0;j<15;j++)egg(0xc36133,9*Math.sin(j*5),0,3*Math.cos(j*2),.62,.25,.62);
  }else{
    mat=k==='ice'?'jelly':k==='roof'?'ginger':'deck';
    const color=k==='ice'?ice:k==='roof'?0xb95638:k==='bridge'?0xc57536:teal;
    box(color,0,-.42,0,a,.84,b);
    for(const s of [-1,1]){
      box(white,s*(a/2-.23),.04,0,.45,.12,b);
      box(gold,0,.04,s*(b/2-.23),a,.12,.45);
    }
    if(k==='lift')for(let j=-1;j<=1;j++)for(const s of [-1,1])
      add(new T.BoxGeometry(3,.12,.68).rotateY(s*.57),white,s*1.1,.05,j*2.8);
  }
  return piece(w,mat,q,3,.65);
}
function halo(root,r,c){
  const mesh=new T.Mesh(new T.TorusGeometry(r,.19,6,80).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:c}));
  root.add(mesh);return mesh;
}
// Sdílené instance pro drobky, polevu a rozpadající se okraj.
function instances(root,geo,n,mat=new T.MeshLambertMaterial()){
  const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.setColorAt(0,new T.Color());root.add(m);return m;
}
export function battleView(w,q){
  const A=w.arena,root=new T.Group(),pose=new T.Object3D(),color=new T.Color();
  const machines=A.moving.map(p=>{
    const m=model(p,q);root.add(m);
    if(p.kind==='ice'||p.kind==='lava'){
      const pit=new T.Mesh(new T.BoxGeometry(p.width,.08,p.depth),new T.MeshBasicMaterial({color:p.kind==='ice'?0x1d385d:0x431828}));
      pit.position.set(p.x,.047,p.z);root.add(pit);m.userData.pit=pit;
    }
    if(p.kind==='jet'){
      const jet=new T.Mesh(new T.CylinderGeometry(.7,3,1,12),new T.MeshBasicMaterial({color:ice,transparent:true,opacity:.57,depthWrite:false}));
      m.add(jet);m.userData.jet=jet;
    }
    return m;
  });
  const border=['last','smash'].includes(A.mode)?instances(root,new T.BoxGeometry(),160,new T.MeshBasicMaterial()):null;
  const marker=['heist','hill'].includes(A.mode)?halo(root,A.mode==='hill'?12:8,gold):null;
  const flag=marker?halo(root,1.7,gold):null;
  const bomb=A.mode==='potato'?model({kind:'bomb'},q):null;
  if(bomb)root.add(bomb);
  const debris=instances(root,new T.BoxGeometry(),16*14);
  const cream=instances(root,new T.SphereGeometry(1,8,5),16*8);
  function put(m,x,y,z,a,b,c,hue,angle=0,spin=0){
    pose.position.set(x,y,z);pose.scale.set(a,b,c);pose.rotation.set(spin,angle,spin*.5);pose.updateMatrix();
    m.setColorAt(m.count,color.setHex(hue));m.setMatrixAt(m.count++,pose.matrix);
  }
  let after=0;
  root.userData.update=(dt=0)=>{
    if(w.race.phase==='done')after+=dt*.52;
    const t=w.time;
    machines.forEach((m,i)=>{
      const p=A.moving[i],k=p.kind;
      m.position.set(p.x,p.y,p.z);m.rotation.set(0,p.angle,0);
      m.visible=!(p.cool&&k==='wafer'||k==='lava'&&p.y<.12);
      const gone=A.mode==='last'&&Math.hypot(p.x/A.rx,p.z/A.rz)>A.ring+.22;
      if(gone)m.visible=false;
      if(m.userData.pit)m.userData.pit.visible=!gone;
      m.material.emissive.setHex(p.warn?(Math.sin(10*t)>0?0xa22200:0x410500):p.cool?0x112222:0);
      if(k==='bridge'){
        const s=Math.sign(p.x);
        m.rotation.set(0,0,-s*p.angle);
        m.position.set(s*(75-11*Math.cos(p.angle)),11*Math.sin(p.angle),p.z);
      }
      if(k==='roof'){
        m.position.y=4.65;
        if(!p.x){m.rotation.x=-.586;m.scale.z=1.2;}else{m.rotation.z=.586;m.scale.x=1.2;}
      }
      if(k==='ball')m.rotation.y=t*3;
      if(k==='jet'){
        const jet=m.userData.jet;jet.visible=!!p.active;jet.scale.y=11+Math.sin(22*t);jet.position.y=jet.scale.y/2;
      }
    });
    if(marker){
      const o=A.mode==='hill'?A.zone:A.bank;
      marker.position.set(o.x,o.y+.45,o.z);marker.material.color.setHex(A.challenged?0xff7640:gold);
      flag.position.set(o.x,o.y+5+Math.sin(3*t)*.4,o.z);flag.rotation.set(Math.PI/2,t,0);
    }
    if(bomb){
      const k=w.karts[A.bomb];bomb.position.set(k.x,k.y+5.25,k.z);bomb.scale.setScalar(.76+.08*Math.sin(t*(A.fuse<3?17:6)));
      bomb.material.emissive.setHex(A.fuse<3?0x820912:0x260516);
    }
    if(border){
      border.count=0;
      for(let i=0;i<160;i++){
        const a=i*Math.PI/80,x=A.rx*A.ring*Math.sin(a),z=A.rz*A.ring*Math.cos(a);
        const y=A.plan.base?.(x,z)||0,rot=Math.atan2(A.rz*Math.sin(a),A.rx*Math.cos(a));
        const l=Math.hypot(A.rx*Math.cos(a),A.rz*Math.sin(a))*A.ring*.039;
        put(border,x,y+1,z,l*.94,i%4?1:2.6,.38,i%4?0xff314f:0xffba57,rot);
      }
    }
    debris.count=cream.count=0;
    for(const e of A.fx){
      const u=(e.t+after)/.65;if(u>=1)continue;
      for(let i=0;i<14;i++){
        const a=i*2.4,d=e.r*u*(.55+.45*(i%3)/2),s=(1-u)*.6;
        const x=e.x+Math.sin(a)*d,z=e.z+Math.cos(a)*d,h=e.y+.9+u*(1-u)*(9+i%5);
        put(debris,x,h,z,s,s*.54,s*1.5,i%2?e.color:gold,a,8*u);
        if(i%2)put(cream,x,h-.66,z,s,s*1.7,s,white,a,8*u);
      }
    }
    for(const m of [debris,cream,border])if(m){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
  };
  return root;
}

// V režimu přežití se za varovnou zónou odlamují jednotlivé kusy povrchu.
// Po změně režimu na téže mapě vrať původní materiály včetně jejich shaderů.
export function crumble(decor,A){
  const edge={value:new T.Vector3(A.rx,A.rz,A.ring)},edits=new Map();
  decor.traverse(o=>{
    if(!o.isMesh)return;
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(!m||m.userData.keep||m.isShaderMaterial||edits.has(m))continue;
      const before=m.onBeforeCompile,key=m.customProgramCacheKey,base=key.call(m);
      edits.set(m,{before,key});
      m.customProgramCacheKey=()=>base+'-rozpad';
      m.onBeforeCompile=function(shader,renderer){
        before.call(this,shader,renderer);
        shader.uniforms.uEdge=edge;
        shader.vertexShader='varying vec2 vEdge;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          vec4 edgeLocal=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            edgeLocal=instanceMatrix*edgeLocal;
          #endif
          vEdge=(modelMatrix*edgeLocal).xz;
          #include <project_vertex>`);
        shader.fragmentShader='varying vec2 vEdge;uniform vec3 uEdge;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          float deltaEdge=length(vEdge/uEdge.xy)-uEdge.z;
          if(deltaEdge>0.){
            vec2 tile=floor(vEdge*.27);
            float threshold=.22+.045*fract(sin(dot(tile,vec2(12.1,78.2)))*143.2);
            if(deltaEdge>threshold)discard;
            vec2 joint=abs(fract(vEdge*.27)-.5);
            outgoingLight=mix(outgoingLight,vec3(.76,.044,.018),.28+.5*deltaEdge/threshold);
            if(max(joint.x,joint.y)>.49-.14*deltaEdge)outgoingLight*=.12;
          }
          #include <opaque_fragment>`);
      };
      m.needsUpdate=true;
    }
  });
  return {update(){edge.value.z=A.ring;},restore(){
    for(const [m,e] of edits){m.onBeforeCompile=e.before;m.customProgramCacheKey=e.key;m.needsUpdate=true;}
  }};
}
