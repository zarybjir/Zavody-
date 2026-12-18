import {paddle,followTable,signals} from './pinball.js';
import {project,finishMaterial} from './workshop-surfaces.js';
import * as T from 'three';
import {workshop} from './workshop.js';

function device(kind,len){
  const w=workshop(true),{add,ring,egg,box,finish}=w;
  const gold=0xffbc28,white=0xfff6d8,ink=0x291949,pink=0xff206b,cyan=0x28ebff;
  const drum=(r,y,h,c)=>add(new T.CylinderGeometry(r,r,h,24),c,0,y,0);
  if(kind==='spring'){
    drum(1,.05,.22,ink);
    ring(cyan,0,.16,0,.94,.055,'y');
    const points=Array.from({length:49},(_,i)=>new T.Vector3(.69*Math.sin(i*Math.PI/8),.16+i*.011,.69*Math.cos(i*Math.PI/8)));
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points),48,.052,5,false),gold,0,0,0);
    drum(.9,.71,.12,cyan);drum(.72,.79,.05,ink);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      add(new T.BoxGeometry(.115,.05,.26).translate(0,.84,.511).rotateY(a),white,0,0,0);
    }
    drum(.31,.83,.07,gold);
    ring(white,0,.86,0,.315,.026,'y');
  }else if(kind==='bumper'){
    drum(.89,1.1,2.2,ink);
    for(const y of [.23,1.78])ring(pink,0,y,0,.87,.13,'y');
    drum(.93,1,.95,pink);
    for(let j=0;j<12;j++)add(new T.BoxGeometry(.22,.82,.075).rotateZ(.45).translate(0,1,.929).rotateY(j*Math.PI/6),white,0,0,0);
    egg(gold,0,2.1,0,.85,.39,.85);
    ring(cyan,0,2.11,0,.85,.055,'y');
  }else if(kind==='flipper'){
    paddle(w,len);
  }else{
    add(new T.OctahedronGeometry(1.13).scale(.85,1.42,.85),cyan,0,0,0);
    ring(gold,0,0,0,1.04,.086,'y');
    box(white,0,.52,.62,.14,.55,.09,.16);
  }
  return finish();
}

// Jedno vykreslení na druh pro celou scénu i při rozdělené obrazovce.
export function machines(world,quality){
  const root=new T.Group(),groups=[],pose=new T.Object3D();
  const table=world.track.def.id==='zelatinovy-flipr';
  const base=table&&world.arena.plan.base,slope=table?base(0,1)-base(0,0):0;
  const light=table?signals(root,world.devices.length,slope):null;
  for(const kind of ['spring','bumper','flipper','gem']){
    const ids=kind==='gem'?Array.from({length:world.arena?world.arena.plan.gems().length+64:0},(_,i)=>i):world.devices.map((o,i)=>o.kind===kind?i:-1).filter(i=>i>=0);
    if(!ids.length)continue;
    const mat=finishMaterial('metal',quality,kind==='gem'?.86:.5);
    // Krystal těsně u kamery nesmí zakrýt auto. Každý výřez má vlastní pohled.
    if(kind==='gem'){
      const polish=mat.onBeforeCompile;
      mat.customProgramCacheKey=()=>'krystal-'+quality;
      mat.onBeforeCompile=(s,r)=>{
        polish.call(mat,s,r);
        s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          vec4 gemCenter=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
          transformed*=smoothstep(1.7,5.6,-gemCenter.z);
        `);
      };
    }
    mat.emissive.set(kind==='gem'?0x0b6978:0x10041a);
    const mesh=new T.InstancedMesh(project(device(kind,kind==='flipper'?world.devices[ids[0]].len:0),1.3),mat,ids.length);
    mesh.name=kind;mesh.frustumCulled=false;root.add(mesh);groups.push({mesh,kind,ids});
  }
  root.userData.update=w=>{
    light?.(w);
    for(const {mesh,kind,ids} of groups){
      mesh.visible=kind!=='gem'||['gems','heist'].includes(w.arena.mode);
      if(!mesh.visible)continue;
      let n=0;
      for(const id of ids){
        const p=kind==='gem'?w.arena.gems[id]:w.devices[id];
        if(!p||p.wait>0)continue;
        if(w.arena?.mode==='last'&&Math.hypot(p.x/w.arena.rx,p.z/w.arena.rz)>w.arena.ring+.22)continue;
        pose.position.set(p.x,p.y,p.z);pose.rotation.set(0,0,0);
        if(kind==='gem'){
          pose.position.y+=2.2+.29*Math.sin(w.time*3+id);
          pose.rotation.y=w.time*2+id;pose.scale.setScalar(p.value===3?1.55:1);
        }else if(kind==='flipper'){
          const dir=-p.side,ax=dir*Math.cos(p.angle),az=Math.sin(p.angle);
          pose.rotation.y=Math.atan2(-az,ax);pose.scale.setScalar(1);
        }else{
          const kick=Math.sin(Math.PI*p.pulse/(kind==='spring'?.4:.34));
          pose.scale.set(p.r,kind==='spring'?.78+kick*1.6:(w.arena?1:.62)*(1-kick*.3),p.r);
          if(kind==='bumper')pose.rotation.y=w.time*2;
        }
        pose.updateMatrix();
        if(table&&kind!=='gem')followTable(pose.matrix,slope);
        mesh.setMatrixAt(n++,pose.matrix);
      }
      mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
    }
  };
  return root;
}
