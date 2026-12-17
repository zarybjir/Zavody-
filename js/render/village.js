import * as T from 'three';
import {workshop} from './workshop.js';

const gold=0xffbd42,light=0xffedb5,ink=0x47263c,tau=Math.PI*2;

// Girlandy jsou zavěšené mezi protějšími bloky, nikdy nad nájezdem.
export function villageLights(P,shop,low){
  const lamps=shop('glow'),iron=shop('paint');
  for(const a of [0,Math.PI/2])for(const x of [-33,33])for(const z of [-78,-56,-10,10,56,78]){
    const c=Math.cos(a),s=Math.sin(a);
    const point=t=>new T.Vector3((x+t*12)*c+z*s,6.65+t*t*1.63,z*c-(x+t*12)*s);
    const ends=[point(-1),point(1)];
    if(!ends.every(q=>P.blocks.some(b=>b.kind==='houses'&&Math.abs(q.x-b.x)<=b.w/2&&Math.abs(q.z-b.z)<=b.d/2)))continue;
    const curve=new T.CatmullRomCurve3(Array.from({length:7},(_,i)=>point(i/3-1)));
    iron.add(new T.TubeGeometry(curve,12,.046,4,false),ink,0,0,0);
    for(let i=-6;i<=6;i++){
      const p=point(i/7);
      const r=i===0?.34:.17;
      if(!low)iron.box(gold,p.x,p.y-.1,p.z,.12,.25,.12);
      lamps.add(new T.OctahedronGeometry(r).scale(1,1.42,1),i%2?light:0xffac43,p.x,p.y-r-.14,p.z);
    }
  }
  // Čtyři ciferníky na radnici, viditelné i z hradeb.
  for(let i=0;i<4;i++){
    const a=i*tau/4;
    const put=(group,geo,color)=>group.add(geo.rotateY(a),color,-66,24,52);
    put(lamps,new T.CircleGeometry(2.72,24).translate(0,0,4.14),light);
    put(iron,new T.TorusGeometry(2.83,.21,5,24).translate(0,0,4.18),gold);
    for(let j=0;j<12;j++)put(iron,new T.BoxGeometry(.14,.46,.12).translate(0,2.25,4.24).rotateZ(j*tau/12),ink);
    for(const [angle,len] of [[-.95,2],[1,1.52]])put(iron,new T.BoxGeometry(.16,len,.18).translate(0,len/2,4.3).rotateZ(angle),ink);
  }
  for(const y of [19,28,30])iron.box(gold,-66,y,52,8.48,.42,8.48);
}

// Průhledné prameny a kapky padají po stejných parabolách.
export function fountainFlow(root,shop,quality){
  const low=quality==='low',n=low?6:10,drops=workshop(true);
  const path=(a,t)=>{
    const r=1.36+3.03*t;
    return new T.Vector3(Math.sin(a)*r,7.56+4.3*t-10.74*t*t,Math.cos(a)*r);
  };
  for(let i=0;i<n;i++){
    const a=i*tau/n;
    const curve=new T.CatmullRomCurve3(Array.from({length:12},(_,k)=>path(a,k/11)));
    shop('water').add(new T.TubeGeometry(curve,low?10:17,.087,5,false),0x6ae8fe,0,0,0);
    const p=path(a,1);
    shop('glow').add(new T.TorusGeometry(.36,.044,4,10).rotateX(Math.PI/2),0xbefaff,p.x,1.18,p.z);
  }
  if(low)return;
  drops.egg(0xffffff,0,0,0,.115,.152,.115);
  const mesh=new T.InstancedMesh(drops.finish(),new T.MeshBasicMaterial({color:0xc2faff}),n*4);
  mesh.name='Kapky';mesh.frustumCulled=false;root.add(mesh);
  const matrix=new T.Matrix4();
  return time=>{
    for(let j=0;j<n*4;j++){
      const a=Math.floor(j/4)*tau/n,t=(time*.9+j*.263)%1;
      const p=path(a,t);
      mesh.setMatrixAt(j,matrix.makeTranslation(p.x,p.y,p.z));
    }
    mesh.instanceMatrix.needsUpdate=true;
  };
}
