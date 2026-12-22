// Jediným zdrojem okrajů, stěn a mezer je fyzikální pás. Bez plotů a obrub.
import * as T from 'three';
import {finishMaterial,project,surfaceGain,surfaceMap} from './workshop-surfaces.js';
import {EDGE} from '../sim/track.js';
import {mulberry32} from '../core/util.js';

export function buildCavern(track,quality,Quads){
  const root=new T.Group(), low=quality==='low', rand=mulberry32(712);
  const road=new Quads(),rock=new Quads(),spires=new Map(),light=new Quads(),crystals=new Quads();
  const tau=Math.PI*2;
  function surface(kind,strength,specular,shine){
    const mat=finishMaterial(kind,quality,0);
    mat.normalScale.setScalar(strength);
    mat.color.setScalar(surfaceGain(kind));
    mat.specular.set(specular);
    mat.shininess=shine;
    return mat;
  }
  const gloss=surface('licorice',.46,0xca94c8,44);
  const point=(r,s,d=0,h=0)=>{
    const p=r.at(s,d,{});
    return [p.x,p.y+h,p.z];
  };
  const top=(p,h)=>[p[0],p[1]+h,p[2]];
  const panel=(batch,r,s,t,a,b,c,h=.06)=>batch.quad(point(r,s,a,h),point(r,s,b,h),point(r,t,b,h),point(r,t,a,h),c);
  // Zkroucený třípramenný pendrek, dole zakončený úzkou špičkou.
  function twist(x,y,z,height,radius,red){
    const sign=Math.sign(height), key=sign*(red?2:1);
    if(!spires.has(key))spires.set(key,{geo:strand(sign,red),items:[]});
    const matrix=new T.Matrix4().makeScale(radius,Math.abs(height),radius).setPosition(x,y,z);
    const sphere=new T.Sphere(new T.Vector3(x,y+height*.5,z),Math.hypot(height*.5,radius*1.4));
    spires.get(key).items.push({matrix,sphere});
  }
  function strand(sign,red){
    const sweets=new Quads(), n=low?9:12,steps=low?7:12;
    const uv=[];
    let last;
    for(let j=0;j<=steps;j++){
      const u=j/steps, ring=[];
      for(let k=0;k<n;k++){
        const a=tau*k/n, angle=a+u*4.6;
        const r=(1-.98*u**1.55)*(.85+.15*Math.cos(3*a));
        ring.push([r*Math.cos(angle)+.33*u*u,sign*u,r*Math.sin(angle)]);
      }
      if(last)for(let k=0;k<n;k++){
        const l=(k+1)%n, stripe=red && k<n/3;
        // Souřadnice sledují spirálu a na zadním švu se nezrcadlí.
        const a=k*3/n,b=(k+1)*3/n,c=(j-1)*4/steps,d=j*4/steps;
        uv.push(a,c,b,c,b,d,a,c,b,d,a,d);
        sweets.quad(last[k],last[l],ring[l],ring[k],stripe?0xe22155:0x241733,.72+.29*Math.cos(tau*3*k/n));
      }
      last=ring;
    }
    const geo=sweets.mesh(gloss).geometry;
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    return geo;
  }
  function gem([x,y,z],h,col,lean){
    const p=a=>[x+Math.cos(a)*h*.16,y,z+Math.sin(a)*h*.16];
    const tip=[x+lean,y+h,z], mid=a=>[p(a)[0]+lean*.7,y+h*.68,p(a)[2]];
    for(let i=0;i<5;i++){
      const a=i*tau/5,b=(i+1)*tau/5;
      crystals.quad(p(a),p(b),mid(b),mid(a),col,.38+.15*i);
      crystals.quad(mid(a),mid(b),tip,tip,i%2?col:0xfffaff,.93);
    }
  }
  for(const r of track.ribs){
    const upper=r.kind==='branch', lift=upper?.035:0;
    for(let i=0;i<r.segs;i++){
      if(r.gap[i])continue;
      const j=(i+1)%r.n;
      const at=(k,f,h=0)=>[r.px[k]+r.rx[k]*r.hw[k]*f,r.py[k]+lift+h,r.pz[k]+r.rz[k]*r.hw[k]*f];
      const glow=.88+.09*Math.sin(r.s[i]*.15)+.045*Math.sin(r.s[i]*.7);
      const base=r.ramp?0xa33475:upper?0xc078b6:0x9284bf;
      for(let n=0;n<6;n++){
        const a=n/3-1,b=(n+1)/3-1;
        const tint=(n===0||n===5)?(upper?0xbf74b1:0x8987c3):base;
        road.quad(at(i,a),at(i,b),at(j,b),at(j,a),r.ramp?base:tint,glow*(n%2?.985:1));
      }
      for(const side of [-1,1]){
        const a=at(i,side), b=at(j,side);
        if(r.ramp){
          rock.quad(a,b,top(b,-2),top(a,-2),0x642e62);
          continue;
        }
        // Na styku dvou pater nekreslit svislý řez přes druhou silnici.
        if(!track.onOtherRoad(a[0],a[1],a[2],r.id)){
          const depth=upper?1.8:4.5;
          rock.quad(a,b,at(j,side*.93,-depth),at(i,side*.93,-depth),0x563466,.7+.3*rand());
        }
        if((side<0?r.eL:r.eR)[i]!==EDGE.wall)continue;
        const ledge=k=>at(k,side*(1.12+.05*Math.sin(k*1.9)),6+1.5*Math.sin(k*.75));
        rock.quad(a,b,ledge(j),ledge(i),0x52345f,.68+.48*rand());
        rock.quad(ledge(i),ledge(j),at(j,side*1.48,24),at(i,side*1.48,24),0x36234d,.75+.42*rand());
        if(i%8===0){
          const p=at(i,side*1.08,1.3);
          gem(p,2+rand()*2,side>0?0x36efff:0xff3378,side*.48);
        }
      }
      if(!r.ramp && r.gap[j])rock.quad(at(j,-1),at(j,1),at(j,1,-2),at(j,-1,-2),0x472558);
    }
    if(r.ramp){
      for(const d of [-.54,0,.54])for(const side of [-1,1])for(let s=1;s+1.8<r.len;s+=2.35){
        const x=d*r.hw[0],y=x+side*r.hw[0]*.23;
        light.quad(point(r,s,y,.055),point(r,s+1,x,.055),point(r,s+1.75,x,.055),point(r,s+.75,y,.055),0xffda49);
      }
    }
  }
  const main=track.main;
  for(let i=0;i<12;i++)for(let row=0;row<2;row++)
    panel(light,main,row*.92,(row+1)*.92,(i/6-1)*11,((i+1)/6-1)*11,(i+row)%2?0xffffff:0x150d23);
  for(const pad of track.pads){
    const r=track.ribs[pad.rib];
    for(let i=0;i<3;i++)panel(light,r,pad.s0+i*2,pad.s0+i*2+1.3,pad.d-pad.hw,pad.d+pad.hw,0x24e6e8,.095);
  }
  // Hrubá klenba celé síně. Proti obloze je uzavřená i při pohledu ze skoku.
  const ceiling=(x,z)=>[x,78+5*Math.sin(x*.056)*Math.cos(z*.084),z];
  for(let x=-540;x<540;x+=36)for(let z=-360;z<360;z+=36)
    rock.quad(ceiling(x,z),ceiling(x+36,z),ceiling(x+36,z+36),ceiling(x,z+36),0x37214c,.7+rand()*.45);
  for(let i=0;i<4;i++){
    const corners=[[-540,-360],[540,-360],[540,360],[-540,360]], [x,z]=corners[i],[u,v]=corners[(i+1)%4];
    rock.quad([x,-20,z],[u,-20,v],[u,90,v],[x,90,z],0x281936);
  }
  // Každý visící pramen končí aspoň 13 m nad nejvyšší vozovkou v okolí.
  // V blízkosti jiné police nesmí ze dna vyrůst sloup.
  const roads=track.ribs.filter(r=>!r.ramp);
  // Mezi otevřenými okraji a vzdálenou klenbou stojí sloupy s krystaly.
  // Ponechat prostor i nad mezerami, kterými prolétají auta.
  for(let s=0;s<main.len;s+=low?40:27)for(const side of [-1,1]){
    const [x,y,z]=point(main,s,side*(36+rand()*19));
    if(roads.some(r=>r.px.some((px,i)=>(px-x)**2+(r.pz[i]-z)**2<(r.hw[i]+14)**2)))continue;
    const h=y+rand()*17;
    twist(x,85,z,-62-rand()*12,7+rand()*4,rand()<.44);
    twist(x,-14,z,h+13,8+rand()*4,rand()<.4);
    for(let n=-1;n<=1;n++){
      const a=s+n*3, t=side*(21+rand()*5);
      const [cx,cy,cz]=point(main,a,t);
      if(roads.some(r=>r.px.some((px,i)=>(px-cx)**2+(r.pz[i]-cz)**2<(r.hw[i]+10)**2)))continue;
      gem([cx,cy-16,cz],15+rand()*12,n===0?0xff3262:0x21cde8,n*3);
    }
  }
  for(let s=0;s<main.len;s+=low?18:12){
    const side=rand()<.5?-1:1, d=side*(4+rand()*25);
    const [x,y,z]=point(main,s,d);
    let clear=true, highest=y;
    for(const r of roads)for(let i=0;i<r.n;i++){
      const dx=x-r.px[i],dz=z-r.pz[i],rad=r.hw[i]+8;
      if(dx*dx+dz*dz<rad*rad){clear=false;highest=Math.max(highest,r.py[i]);}
    }
    const tip=highest+13+rand()*10;
    twist(x,85,z,tip-85,2+rand()*3,rand()<.36);
    if(clear){
      twist(x,-15,z,y+13+rand()*10,3+rand()*3,rand()<.3);
      for(let j=-1;j<=1;j++)gem([x+j*2,-12,z+3],y*.85+rand()*8,j===0?0xf62470:0x1de6fc,j*1.6);
    }
  }
  // Průjezd pod nízkými skalními žebry, včetně kratších pendreků v dohledu.
  for(let i=0;i<main.segs;i+=3){
    if(main.eL[i]!==EDGE.wall || main.eR[i]!==EDGE.wall) continue;
    const s=main.s[i], t=main.s[Math.min(i+3,main.segs)], w=main.hw[i]+6;
    rock.quad(point(main,s,-w,17),point(main,s,w,17),point(main,t,w,17),point(main,t,-w,17),0x41224e);
    const [x,y,z]=point(main,s+2,(rand()-.5)*w*1.5,17.2);
    twist(x,y,z,-4-rand()*3,1.35,i%2===0);
  }
  const material={vertexColors:true,side:T.DoubleSide};
  function add(batch,mat,name){
    const mesh=batch.mesh(mat);mesh.name=name;mesh.receiveShadow=true;root.add(mesh);return mesh;
  }
  const icing=surface('glaze',.34,0x72597f,27);
  // Široké odrazy krystalů v polevě bez dalších světel pro každý výřez.
  if(!low) icing.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 cavePos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncavePos=position;');
    shader.fragmentShader='varying vec3 cavePos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 uvC=cavePos.xz;
      float gleam=sin(dot(uvC,vec2(.078,.127))+.58*sin(uvC.y*.67)+.07*sin(uvC.x*3.));
      float wash=pow(abs(gleam),6.);
      vec3 hue=mix(vec3(.015,.38,.54),vec3(.69,.018,.23),step(0.,gleam));
      outgoingLight+=hue*wash*(.18+.65*(1.-abs(dot(normal,normalize(vViewPosition)))));
      #include <opaque_fragment>`);
  };
  add(road,icing,'Pendrekové police');
  const wall=add(rock,surface('cavern',.7,0x4c3658,19),'Klenba a skály');
  project(wall.geometry,11);
  // Sdílené modely místo statisíců kopií vrcholů. Každý výřez dostane jen
  // krápníky uvnitř záběru a před koncem mlhy.
  for(const entry of spires.values()){
    const mesh=entry.mesh=new T.InstancedMesh(entry.geo,gloss,entry.items.length);
    mesh.name='Krápníky z lékořice';mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    entry.items.forEach((item,i)=>mesh.setMatrixAt(i,item.matrix));
    root.add(mesh);
  }
  const frustum=new T.Frustum(), vp=new T.Matrix4();
  root.userData.cullCave=cam=>{
    cam.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    for(const {mesh,items} of spires.values()){
      let count=0;
      for(const {matrix,sphere} of items){
        if(cam.position.distanceToSquared(sphere.center)>(185+sphere.radius)**2)continue;
        if(frustum.intersectsSphere(sphere))mesh.setMatrixAt(count++,matrix);
      }
      mesh.count=count;
      if(count)mesh.instanceMatrix.needsUpdate=true;
    }
  };
  const crystal=surface('gem',.22,0xc0fbff,70);
  crystal.emissive.set(0x190f25);
  const gems=add(crystals,crystal,'Rubíny a tyrkysové krystaly');
  project(gems.geometry,3.8);
  add(light,new T.MeshBasicMaterial({...material,map:surfaceMap('sugar')}),'Šipky a startovní čára');
  const pit=new T.Mesh(new T.PlaneGeometry(1080,720),new T.MeshBasicMaterial({color:0x147b99,map:surfaceMap('cocoa')}));
  const coords=pit.geometry.attributes.uv;
  for(let i=0;i<coords.count;i++)coords.setXY(i,coords.getX(i)*27,coords.getY(i)*18);
  pit.name='Podzemní jezero';
  pit.rotation.x=-Math.PI/2;pit.position.y=track.lakeY;root.add(pit);
  const gain=surfaceGain('gem');
  root.userData.flow=t=>{gems.material.color.setScalar(gain*(1+.09*Math.sin(t*2)));};
  return root;
}
