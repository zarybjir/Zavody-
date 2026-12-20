import {machines} from '../js/render/playground.js';
import {advanceDevices} from '../js/sim/playground.js';
import {longCourse} from '../js/sim/long-course.js';
// node --experimental-loader ./tests/three-loader.js tests/render-geometry.js
// Reálné Three.js, CPU konstrukce scén s chybějícími modely. Není to WebGL test.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {racer,trim,tyre,cakeKart,steeringGear,brakeStrip} from '../js/render/racers.js';
import {LOOK,CARS,buildKart,ChaseCam} from '../js/render/view.js';
import {patisserie} from '../js/render/patisserie.js';
import {Track,DECO} from '../js/sim/track.js';
import {Assets,makeSky,setSkyPalette} from '../js/render/assets.js';
import {buildTrack} from '../js/render/trackmesh.js';
import {buildDecor} from '../js/render/decor.js';
import {atmosphereOf} from '../js/render/atmosphere-data.js';
import {disposeVisual} from '../js/render/dispose.js';
import {meadowModels} from '../js/render/meadow.js';
import {sceneryMap} from '../js/render/scenery-maps.js';
// Smrky mají samostatný vzor i při nízké kvalitě.
for(const low of [true,false]){
  const g={},m={};
  meadowModels(g,m,low,'fir');
  assert.equal(m.orchard.map,sceneryMap('fir'));
  const {uv,position,tintK}=g.orchard.attributes;
  assert.equal(uv.count,position.count);
  const coords=new Set();
  for(let i=0;i<uv.count;i++)if(tintK.getX(i))coords.add(uv.getX(i));
  assert.ok(coords.size>10,'chybí souřadnice jehličí');
  for(const geo of Object.values(g))geo.dispose();
}
// Nezávislé výřezy, náhled do driftu, doskok a vypnutí dynamiky.
{
  const road={walls(){},ground(x,y,z,up,out){out.y=0;}};
  const pos=new THREE.Vector3(),a=new ChaseCam(),b=new ChaseCam();
  const k={ground:true,airT:0,vx:0,vz:24,vf:24,boostT:0,drift:1};
  const step=(cam,dynamic=true)=>cam.update(k,pos,0,road,{},1/60,false,dynamic);
  for(let i=0;i<60;i++){step(a);step(b,false);}
  assert.ok(a.sweep>.95 && b.sweep===0);
  assert.ok(a.cam.getWorldDirection(new THREE.Vector3()).x<-.05);
  const height=a.cam.position.y,fov=a.fov;
  Object.assign(k,{ground:false,airT:.45,drift:0,boostT:.4});
  for(let i=0;i<60;i++){step(a);step(b,false);}
  assert.ok(a.cam.position.y>height+.8 && a.fov>fov+8);
  assert.ok(Math.abs(b.fov-70)<.01 && b.lift===0);
  assert.ok(a.cam.projectionMatrix.elements.every(Number.isFinite));
  console.log('Kamera: drift, skok, zrychlení a pevný záběr OK');
}
// Rozměry se vztahují k lokálním souřadnicím před škálováním celé motokáry.
function valid(g) {
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
  assert.ok(g.attributes.position.count>0);
  return g.boundingBox;
}
import {driftSpray,skidMarks,twinJet} from '../js/render/kart-detail.js';
{
  const marks=skidMarks(), side=new THREE.Vector3(1,0,0), point=new THREE.Vector3();
  const stamp=(t,z,active=true)=>marks.userData.update(t,active,point.set(0,0,z),side);
  stamp(0,0); assert.ok(!marks.visible);
  stamp(.05,1); assert.ok(marks.visible);
  const uv=marks.geometry.attributes.uv;
  assert.ok(uv.getY(1)>uv.getY(0) && uv.getX(2)>uv.getX(0));
  const a=marks.geometry.attributes.color;
  assert.ok(a.getW(0)>0 && a.getW(8)===0);
  stamp(.1,2,false); stamp(.2,3); stamp(.3,45);
  assert.equal(a.getW(8),0,'stopa přes skok nebo návrat na trať');
  for(let i=1;i<=140;i++)stamp(.3+i/60,45+i*.55);
  valid(marks.geometry);
  assert.equal(a.count,96*8);
  stamp(6,140,false);assert.ok(!marks.visible);
  disposeVisual(marks);
  for(const simple of [true,false]){
    const spray=driftSpray(simple);
    let count=0;
    for(let i=0;i<4;i++){
      spray.userData.update(2.6,i,0xff8844,-1,1.3);
      valid(spray.geometry);
      assert.ok(spray.geometry.drawRange.count>count);
      count=spray.geometry.drawRange.count;
    }
    assert.equal(count,spray.geometry.attributes.position.count);
    disposeVisual(spray);
    for(let car=0;car<CARS.length;car++){
      const jet=twinJet(car,simple);
      valid(jet.geometry);
      assert.ok(jet.geometry.index.array.every(i=>i<jet.geometry.attributes.position.count));
      disposeVisual(jet);
    }
  }
  console.log('Stopy, čtyři intenzity jisker a výfuky všech aut OK');
}
for(const simple of [true,false]){
  const controls=valid(steeringGear(simple));
  assert.ok(controls.max.x<.32 && controls.min.x>-.32);
  valid(brakeStrip());
  const wheel=valid(tyre(simple));
  assert.ok(wheel.max.y<=.41 && wheel.min.y>=-.41);
  for(const look of LOOK){
    const cake=valid(cakeKart(look.kart,simple));
    assert.ok(cake.min.y>.15 && cake.max.y<1.12 && cake.max.x<.75);
    valid(racer(look,simple,true));
    const rider=valid(racer(look,simple));
    assert.ok(rider.max.y>1 && rider.max.y<1.6);
    for(let i=0;i<CARS.length;i++){
      const body=valid(trim(i,look.kart,simple));
      assert.ok(body.max.x<1.05 && body.min.x> -1.05 && body.min.y>.1);
    }
  }
  for(const v of [0,1]){
    const g=patisserie(v,true,simple),bb=valid(g);
    assert.ok(bb.max.z<=0 && bb.min.z>=-6.01,'cukrárna zasahuje mimo parcelu');
    g.dispose();
  }
}
const ids=['zkusebni','piskotova-louka','cokoladovy-kanon','pernikove-mestecko','bonbonove-mesto','cukrova-vata','cokoladova-sopka','cukrova-hora','karamelove-terasy','malinovy-motyl','cokoladova-spirala'];
const requested=process.argv.slice(2);
Assets.models={};Assets.tex={};
for(const hero of [true,false])for(const look of LOOK)for(let car=0;car<CARS.length;car++){
  const m=buildKart(look,car,hero);
  valid(m.head.geometry);
  valid(m.brakeLight.geometry);
  assert.equal(!!m.lamps,hero);
  if(hero){
    const g=m.lamps.geometry;
    valid(g);
    assert.equal(m.lamps.userData.pairSize*3,g.attributes.position.count);
    const cloth=m.scarf.geometry.attributes.position, end=cloth.count-1;
    const anchor=cloth.getX(0), rest=cloth.getZ(end);
    m.scarf.userData.update(.5,1,-1,true);
    valid(m.scarf.geometry);
    assert.equal(cloth.getX(0),anchor);
    assert.ok(cloth.getZ(end)<rest-.3);
    const left=cloth.getX(end);
    m.scarf.userData.update(.5,1,1,true);
    assert.ok(cloth.getX(end)>left+.25);
  }
  assert.equal(m.head.parent,m.drv);
  assert.equal(m.wheels.length,4);
  const p=m.drv.children[0].geometry.attributes.position,v=new THREE.Vector3();
  for(const sign of [-1,1]){
    m.drv.rotation.set(.08,sign*.10,sign*.2);
    m.drv.updateMatrix();
    for(let j=0;j<p.count;j++)if(p.getY(j)<.10){
      v.fromBufferAttribute(p,j).applyMatrix4(m.drv.matrix);
      assert.ok(Math.abs(v.x)<.4,'jezdec mimo sedadlo');
      if(car===3)assert.ok(Math.hypot(v.x,v.z/1.48)<.39,'jezdec mimo Dortík');
    }
  }
  disposeVisual(m.g);
  disposeVisual(m.shadow);
}
const camera=new THREE.PerspectiveCamera(65,1.6,.3,900),scene=new THREE.Scene(),sky=makeSky(scene);
sky.userData.update(4,.8);assert.equal(sky.material.uniforms.uShower.value,.8);
sky.userData.update(4);assert.equal(sky.material.uniforms.uShower.value,0);
for(const id of ids.filter(id=>!requested.length||requested.includes(id))){
 const {default:def}=await import('../tracks/'+id+'.js');for(const t of [new Track(def),new Track(longCourse(def))]){
 for(const quality of ['low','medium','high']){
  const road=buildTrack(t,quality,{}),decor=buildDecor(t,quality);
  setSkyPalette(sky,atmosphereOf(id,quality));
  camera.position.set(t.main.px[0],t.main.py[0]+4,t.main.pz[0]-7);camera.lookAt(t.main.px[0],t.main.py[0],t.main.pz[0]);camera.updateMatrixWorld();
  road.userData.flow?.(1.7);decor.userData.animate({time:1.7,tick:204,humans:0,karts:[{ground:false}]},[],true);
  decor.userData.cull(camera,0);decor.userData.cull(camera,2);decor.userData.cull(camera,0);
  // Přepnutí tratě musí zrušit noční oblohu i žhavý obzor.
  assert.equal(sky.material.uniforms.uNight.value,id==='bonbonove-mesto');
  assert.equal(sky.material.uniforms.uEmbers.value,id==='cokoladova-sopka');
  if(id==='bonbonove-mesto'){
    const {lane,pool}=road.children.find(o=>o.geometry?.attributes.lane).geometry.attributes;
    assert.equal(pool.count,lane.count);
    assert.ok(road.getObjectByName('lamp'));
    assert.ok(pool.array.some((v,i)=>i%2===0&&v>.95));
    for(let i=0;i<pool.count;i++)if(pool.getX(i)>0)assert.ok(pool.getY(i)>=2);
  }
  if(id==='cokoladova-sopka'){
    const {heat}=road.children.find(o=>o.geometry?.attributes.heat).geometry.attributes;
    assert.equal(heat.count,t.h.length);
    assert.ok(heat.array.includes(0)&&heat.array.includes(1));
    assert.ok(heat.array.every(v=>v>=0&&v<=1));
  }
  for(const [name,active] of [['spark',id==='cokoladova-sopka'],['mist',!!atmosphereOf(id,quality).mist]]){
    const fx=road.getObjectByName(name);
    assert.equal(!!fx,active&&quality!=='low',id+' '+name);
    if(fx){
      assert.equal(fx.material.uniforms.time.value,1.7);
      assert.equal(fx.material.depthWrite,false);
    }
  }
  // Záměna měřítka a semínka šumu dříve kreslila místo hor hladký válec.
  const skyline=decor.getObjectByName('Hřebeny');
  assert.ok(skyline&&skyline.position.equals(camera.position));
  assert.equal(skyline.material.depthWrite,false);
  const pos=skyline.geometry.attributes.position, bands=quality==='low'?5:10;
  let min=Infinity,max=0;
  for(let j=bands;j<pos.count/2;j+=bands+1){
    const y=pos.getY(j);
    min=Math.min(min,y);max=Math.max(max,y);
  }
  assert.ok(max-min>.035,id+' plochý obzor');
  const petals=decor.children.find(o=>o.geometry?.isInstancedBufferGeometry&&o.geometry.attributes.seed);
  if(['cukrova-hora','malinovy-motyl','piskotova-louka','bonbonove-mesto'].includes(id)){
    assert.equal(!!petals,quality!=='low');
    if(petals){
      decor.userData.animate({time:2,tick:240,humans:0,karts:[{ground:false}]},[],true);
      decor.userData.cull(camera,0,{prog:0});
      assert.ok(petals.visible);
      const full=petals.geometry.instanceCount;
      decor.userData.cull(camera,1,{prog:0});
      assert.ok(petals.geometry.instanceCount<=full);
      const tunnel=t.main.deco.indexOf(DECO.tunnel);
      if(tunnel>=0){
        decor.userData.cull(camera,0,{prog:t.main.s[tunnel]+.01});
        assert.ok(!petals.visible,'srážky v tunelu');
      }
      decor.userData.animate({time:2,tick:240,humans:0,karts:[{ground:false}]},[],false);
      decor.userData.cull(camera,0,{prog:0});
      assert.ok(!petals.visible,'vypnuté částice');
      decor.userData.animate({time:2,tick:240,humans:0,karts:[{ground:false}]},[],true);
      decor.userData.cull(camera,2,{prog:0});
      assert.ok(!petals.visible);
    }
  }
  let meshes=0, lanes=0;
  for(const root of [road,decor,sky])root.traverse(n=>{
   if(!n.isMesh)return;meshes++;
   for(const a of Object.values(n.geometry.attributes))assert.ok(a.array.every(Number.isFinite),id+'/'+quality+' neplatný atribut');
   const {position,lane}=n.geometry.attributes;
   if(lane){
    lanes++;
    assert.equal(lane.count,position.count);
    if(n.name!=='silnice zkratek'){assert.ok(lane.array.some((v,i)=>i%3===2 && v===1) || !t.main.surf.includes(0));
    if(id==='cokoladova-spirala')assert.ok(lane.array.some((v,i)=>i%3===2 && v===2));}
   }
   if(n.geometry.index)assert.ok(n.geometry.index.array.every(i=>i>=0&&i<n.geometry.attributes.position.count),id+' index');
   if(n.isInstancedMesh){assert.ok(n.instanceMatrix.array.every(Number.isFinite),id+' instance');if(n.instanceColor)assert.ok(n.instanceColor.array.every(Number.isFinite),id+' barva instance');}
  });
  assert.ok(lanes===1||lanes===2);   // hlavní silnice a silnice zkratekassert.ok(meshes>0);disposeVisual(road);disposeVisual(decor);
  console.log(id,quality,meshes+' sítí OK (bez GLB/WebGL)');
 }
}
}
disposeVisual(sky);

// Všechny arény na všech úrovních detailů. Ověřit i animaci prázdné koruny.
import {buildFactory} from '../js/render/factory.js';
import {buildArena} from '../js/render/arena-build.js';
import {ARENAS,FACTORY,planOf} from '../js/sim/arena.js';
for(const def of ARENAS)for(const quality of ['low','medium','high']){
  const plan=planOf(def),A={mode:'king',owner:-1,plan,crown:plan.crown,gems:[],devices:[]};
  const root=def===FACTORY?buildFactory(plan,quality):buildArena({arena:A,track:{def}},quality);
  root.userData.animate({arena:A,time:3},[]);
  const surfaces=new Set();let meshes=0,tris=0;
  root.traverse(n=>{
    if(!n.isMesh)return;
    meshes++;valid(n.geometry);tris+=(n.geometry.index?n.geometry.index.count:n.geometry.attributes.position.count)/3;
    const m=n.material;
    if(!m.name?.startsWith('dílna/'))return;
    surfaces.add(m.name);
    assert.equal(n.geometry.attributes.uv.count,n.geometry.attributes.position.count);
    assert.equal(!!m.normalMap,quality!=='low');
  });
  assert.ok(surfaces.size>=3,def.id+' povrchy');
  if(def===FACTORY){
    const line=root.getObjectByName('Pralinky'),steam=root.getObjectByName('Pára');
    assert.equal(!!steam,quality!=='low');
    const before=line.instanceMatrix.array.slice();
    root.userData.animate({arena:A,time:3.1},[]);
    const after=line.instanceMatrix.array;
    assert.ok(after.every(Number.isFinite));
    for(let j=0;j<line.count;j++){
      const k=16*j+12,dx=after[k]-before[k],dir=Math.sign(after[k+2]);
      assert.ok(Math.abs((dx*dir+60)%60-.34)<.001);
      assert.ok(Math.abs(after[k])<=30 && after[k+1]>6);
    }
    if(steam)assert.equal(steam.material.uniforms.uTime.value,3.1);
  }
  if(def.id==='zelatinovy-flipr'){
    const devices=plan.devices(),w={devices,arena:A,track:{def},race:{t:1},time:4};
    const parts=machines(w,quality),lights=parts.getObjectByName('Signalizace');
    const bat=parts.getObjectByName('flipper'),p=devices.find(d=>d.kind==='flipper');
    const update=t=>{
      w.race.t=t;w.time=t+3;advanceDevices(devices,t,0);parts.userData.update(w);
      const mat=new THREE.Matrix4();bat.getMatrixAt(0,mat);
      const tip=new THREE.Vector3(p.len,0,0).applyMatrix4(mat);
      assert.ok(Math.abs(tip.y-plan.base(tip.x,tip.z))<.001,'pálka sleduje sklon stolu');
      assert.ok(Math.abs(Math.hypot(tip.x-p.x,tip.z-p.z)-p.len)<.001);
      const c=new THREE.Color();lights.getColorAt(devices.indexOf(p),c);return c.getHex();
    };
    assert.equal(update(1),0x44faff);
    assert.equal(update(p.period-.29),0xffcd46);
    assert.equal(update(p.period+.15),0xfffada);
    const hoops=root.children.filter(n=>n.name==='Odpalovací oblouk');
    assert.equal(hoops.length,8);
    assert.ok(hoops.every(n=>Math.abs(n.position.y-plan.base(67,n.position.z+.44)-1.7)<.001));
    disposeVisual(parts);
  }
  if(def.id==='zmrzlinovy-pohar'){
    const stands=root.getObjectByName('Tribuny poháru');
    assert.ok(stands.material.map);
    const seats=stands.geometry.attributes.position;
    for(let i=0;i<seats.count;i++)
      assert.ok(Math.hypot(seats.getX(i),seats.getZ(i))>plan.limit.r,'tribuna zasahuje do arény');
    const ring=root.getObjectByName('Věnec poháru'),angle=ring.rotation.y;
    root.userData.animate({arena:A,time:4},[]);
    assert.notEqual(angle,ring.rotation.y);
    root.updateMatrixWorld(true);
    const ray=new THREE.Raycaster(new THREE.Vector3(0,plan.base(0,0)+3,0),new THREE.Vector3(0,1,0));
    const hit=ray.intersectObject(root,true)[0];
    assert.ok(hit&&hit.distance>7,'volný prostor nad korunou');
    assert.ok(surfaces.has('dílna/cocoa')&&surfaces.has('dílna/wafer'));
  }
  if(def.id==='dortova-pevnost'){
    // Uprostřed každého průjezdu musí být oblouk a dost místa pro auto i kameru.
    root.updateMatrixWorld(true);
    for(const [x,z] of [[0,75],[75,0],[0,-75],[-75,0],[0,10],[10,0],[0,-10],[-10,0]]){
      const ray=new THREE.Raycaster(new THREE.Vector3(x,plan.base(x,z)+.4,z),new THREE.Vector3(0,1,0));
      const hit=ray.intersectObject(root,true)[0];
      assert.ok(hit&&hit.distance>6&&hit.distance<15,'průjezd pod klenbou '+[x,z]);
    }
  }
  if(def.id==='pernikova-vesnicka'){
    const shops=root.children.filter(n=>n.name==='Výlohy'),lit=root.children.filter(n=>n.name==='Okna');
    assert.equal(shops.length,plan.blocks.filter(p=>p.kind==='houses').length);
    assert.ok(shops.length>0);
    assert.equal(lit.length,shops.length);
    assert.ok(lit.every(m=>m.material.isMeshBasicMaterial&&m.geometry.attributes.position.count>0));
    const drops=root.getObjectByName('Kapky');
    if(quality==='low')assert.equal(drops,undefined);
    else{
      const before=drops.instanceMatrix.array.slice();
      root.userData.animate({arena:A,time:4},[]);
      assert.ok(drops.instanceMatrix.array.every(Number.isFinite));
      assert.notDeepEqual(drops.instanceMatrix.array,before);
    }
  }
  assert.ok(meshes<60,def.id+' sítí '+meshes);
  disposeVisual(root);
  console.log(def.name,quality,meshes+' sítí, '+Math.round(tris/1000)+' tis. trojúhelníků OK');
}
