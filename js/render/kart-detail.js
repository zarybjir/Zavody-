import * as THREE from 'three';
import { mergeParts } from './merge.js';
import { shadowPixels } from './kart-motion.js';

// Náhradní korby jsou odlišné sladkosti, ne kvádr. Jedna síť na korbu.
const fallbackCache=new Map();
export function fallbackKartGeo(car,color){
 const key=car+':'+color;
 if(fallbackCache.has(key))return fallbackCache.get(key);
 const parts=[],c=new THREE.Color();
 const add=(g,col)=>{const a=new Float32Array(g.attributes.position.count*3);c.set(col);for(let i=0;i<a.length;i+=3)c.toArray(a,i);g.setAttribute('color',new THREE.BufferAttribute(a,3));parts.push({geo:g,k:0});};
 const ell=(x,y,z,sx,sy,sz,col)=>add(new THREE.SphereGeometry(1,14,9).scale(sx,sy,sz).translate(x,y,z),col);
 const box=(x,y,z,w,h,d,col)=>add(new THREE.BoxGeometry(w,h,d).translate(x,y,z),col);
 const ring=(x,y,z,r,t,col,axis='y',sz=1)=>{const g=new THREE.TorusGeometry(r,t,7,24);if(axis==='y')g.rotateX(-Math.PI/2);g.scale(1,1,sz).translate(x,y,z);add(g,col);};
 const lathe=(p,col,sz=1)=>add(new THREE.LatheGeometry(p.map(([r,y])=>new THREE.Vector2(r,y)),20).scale(1,1,sz),col);
 const cream=0xffebce,biscuit=0xe7ad68,cocoa=0x663821;
 if(car===0){lathe([[.01,.19],[.42,.19],[.60,.70],[.01,.70]],biscuit,1.3);ell(0,.75,0,.67,.19,.87,biscuit);ell(0,.87,0,.66,.19,.85,color);}
 else if(car===1){ring(0,.50,0,.39,.27,biscuit,'y',1.25);ring(0,.64,0,.39,.24,color,'y',1.25);}
 else if(car===2){add(new THREE.CylinderGeometry(.47,.47,1.5,16).rotateX(Math.PI/2).translate(0,.58,0),biscuit);for(const z of [-.77,.77]){ring(0,.58,z,.29,.06,cream,'z');ell(0,.58,z,.13,.13,.05,color);}ell(0,.86,0,.36,.19,.72,color);}
 else if(car===3){for(const [y,h,col] of [[.33,.26,biscuit],[.51,.10,cream],[.68,.22,biscuit],[.84,.12,color]])ell(0,y,-.04,.60,h,.82,col);}
 else if(car===4){ell(0,.37,0,.64,.20,.82,color);ell(0,.57,0,.63,.11,.80,cream);ell(0,.78,0,.64,.22,.82,color);}
 else if(car>=7){
   ell(0,.52,0,.55,.278,.98,car===7?biscuit:0x393289);
   ell(0,.681,0,.51,.152,.923,car===7?0xa9d83c:0x4882bb);
   if(car===8)add(new THREE.ConeGeometry(.176,.37,4).translate(0,.9,-.64),0x4337a5);
 }
 else if(car===6){
   ell(0,.554,.605,.335,.288,.464,0xdf5016);
   ell(0,.56,-.625,.46,.294,.335,0xdf5016);
   for(const side of [-1,1])ell(side*.081,.596,.609,.043,.249,.46,cream);
 }
 else {add(new THREE.ConeGeometry(.46,1.5,14).rotateX(-Math.PI/2).translate(0,.56,-.1),biscuit);ell(0,.66,.48,.52,.45,.53,color);ell(0,.94,.30,.34,.30,.36,cream);}
 ell(0,.78,-.19,.33,.15,.37,cocoa);
 for(const side of [-1,1]){
  ell(side*.28,.56,.78,.12,.10,.10,0xfff6b9);
  ell(side*.30,.56,-.81,.10,.09,.08,0xf14e52);
  add(new THREE.CylinderGeometry(.105,.105,.28,10).rotateX(Math.PI/2).translate(side*.28,.38,-.86),cocoa);
  ell(side*.28,.38,-1.01,.077,.077,.025,0xf6c56a);
 }
 for(let i=0;i<6;i++)box(-.34+i*.136,.32,.86,.137,.10,.10,i%2?cream:0xe75e76);
 const g=mergeParts(parts,0xffffff);for(const p of parts)p.geo.dispose();
 fallbackCache.set(key,g);return g;
}

let shadowMap;
export function softKartShadow(){
 if(!shadowMap){shadowMap=new THREE.DataTexture(shadowPixels(64),64,64,THREE.RGBAFormat);
 shadowMap.magFilter=THREE.LinearFilter;shadowMap.minFilter=THREE.LinearFilter;shadowMap.needsUpdate=true;}
 return new THREE.Mesh(new THREE.CircleGeometry(1.40,24),new THREE.MeshBasicMaterial({map:shadowMap,color:0x43241a,transparent:true,opacity:.43,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
}

// Plamen přechází z horkého jádra do průsvitné špičky.
export function twinJet(car,low){
 const g=new THREE.BufferGeometry(),pos=[],colors=[],idx=[],n=low?7:12;
 const profile=[[0,.089,0xfffcdd,1],[.14,.122,0xffeb73,.98],[.37,.092,0xff8c20,.83],[.64,.053,0xff4526,.57],[.99,.001,0xff234e,0]];
 for(const x of [-.28,.28]){
  for(const [d,r,hex,alpha] of profile){
   const c=new THREE.Color(hex);
   for(let j=0;j<n;j++){
    const a=2*Math.PI*j/n, k=pos.length/3, next=j===n-1?k-j:k+1;
    pos.push(x+Math.cos(a)*r,Math.sin(a)*r+d*d*.115,-d);
    colors.push(c.r,c.g,c.b,alpha);
    if(d)idx.push(k-n,k,next,next,next-n,k-n);
   }
  }
 }
 g.setIndex(idx);g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
 const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
 mesh.material.forceSinglePass=true;
 mesh.position.set(0,[.42,.42,.36,.4,.36,.34,.39,.39,.4][car],[-.90,-.80,-.90,-.88,-.88,-.86,-.90,-.91,-.92][car]-.229);
 mesh.visible=false;return mesh;
}

// Jediná síť pro oba vějíře. Každá jiskra je zkřížená dvojice klínků.
export function driftSpray(simple){
 const n=simple?5:13, g=new THREE.BufferGeometry();
 const p=new THREE.BufferAttribute(new Float32Array(2*n*6*3),3).setUsage(THREE.DynamicDrawUsage);
 const rgb=new THREE.BufferAttribute(new Float32Array(p.array.length),3);
 g.setAttribute('position',p);g.setAttribute('color',rgb);
 const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true}));
 mesh.visible=false;mesh.frustumCulled=false;
 const tint=new THREE.Color();
 let previous=-1;
 mesh.userData.update=(time,level,color,turn,speed)=>{
  const count=Math.round(n*(.46+.18*level));
  g.setDrawRange(0,count*12);
  if(previous!==color){
   tint.setHex(color);
   for(let i=0;i<rgb.count;i++){
    const white=i%3!==2;
    rgb.setXYZ(i,white?1:tint.r,white?1:tint.g,white?1:tint.b);
   }
   rgb.needsUpdate=true;previous=color;
  }
  for(let i=0;i<count*2;i++){
   const side=i%2?1:-1, u=(time*(3.1+(i%5)*.24)+.618034*i)%1;
   const fan=.16+.5*((i*17%23)/23);
   const x=side*(.74+fan*u)+turn*.18*u;
   const y=.054+u*(1-u)*(.32+(i*7%11)*.121);
   const z=-.72-u*(.48+.65*speed+.105*level);
   const w=.026*(1-.82*u), j=i*6;
   p.setXYZ(j,x-w,y,z);p.setXYZ(j+1,x+w,y,z);
   p.setXYZ(j+3,x,y-w,z);p.setXYZ(j+4,x,y+w,z);
   for(let a=j+2;a<=j+5;a+=3)p.setXYZ(a,x+side*fan*.21,y+(.5-u)*.13,z-.13-.13*speed);
  }
  p.needsUpdate=true;
 };
 return mesh;
}

// Dvě drážky po obvodu pneumatiky, otisk šikmých bloků a měkká ramena.
let tread;
function rubberPrint(){
 if(tread)return tread;
 const pixels=new Uint8Array(64*64*4);
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const u=Math.abs((x+.5)/32-1), shoulder=Math.min(1,(1-u)*7);
  const groove=Math.min(1,Math.abs(u-.36)*13);
  const block=(y+u*19)%32<11?1:.64;
  const grain=.92+.08*Math.sin(x*12.1+y*7.9);
  const i=4*(64*y+x);
  pixels[i]=pixels[i+1]=pixels[i+2]=255;
  pixels[i+3]=Math.round(255*shoulder*groove*block*grain);
 }
 tread=new THREE.DataTexture(pixels,64,64,THREE.RGBAFormat);
 tread.wrapT=THREE.RepeatWrapping;tread.generateMipmaps=true;
 tread.minFilter=THREE.LinearMipmapLinearFilter;tread.magFilter=THREE.LinearFilter;
 tread.needsUpdate=true;
 return tread;
}

// Stopy v souřadnicích trati. Jeden kruhový zásobník na hráče, bez alokací za jízdy.
export function skidMarks(){
 const cap=96, life=2.2, g=new THREE.BufferGeometry(), indices=[];
 const p=new THREE.BufferAttribute(new Float32Array(cap*8*3),3).setUsage(THREE.DynamicDrawUsage);
 const rgba=new THREE.BufferAttribute(new Float32Array(cap*8*4),4).setUsage(THREE.DynamicDrawUsage);
 const uv=new THREE.BufferAttribute(new Float32Array(cap*8*2),2).setUsage(THREE.DynamicDrawUsage);
 g.setAttribute('uv',uv);
 const born=new Float64Array(cap).fill(-Infinity);
 for(let i=0;i<cap*8;i+=4)indices.push(i,i+1,i+2,i+1,i+3,i+2);
 g.setIndex(indices);g.setAttribute('position',p);g.setAttribute('color',rgba);
 const mat=new THREE.MeshBasicMaterial({map:rubberPrint(),color:0x321f39,vertexColors:true,transparent:true,depthWrite:false,
  side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 const mesh=new THREE.Mesh(g,mat);
 mesh.visible=false;mesh.frustumCulled=false;
 const last=new THREE.Vector3(), edge=new THREE.Vector3(), prevSide=new THREE.Vector3();
 let slot=0, phase=0, linked=false, newest=-Infinity;
 mesh.userData.update=(time,active,point,side)=>{
  if(active){
   const distance=point.distanceTo(last);
   if(!linked||distance>.32){
    if(linked&&distance<4.5&&side.dot(prevSide)>.7){
     let a=slot*8;
     const end=phase+distance/.324;
     for(let i=0;i<4;i++){
      const offset=(i<2?-.96:.96)+(i%2?.135:-.135);
      uv.setXY(a,i%2,phase);uv.setXY(a+1,i%2,end);
      edge.copy(last).addScaledVector(prevSide,offset);p.setXYZ(a++,edge.x,edge.y,edge.z);
      edge.copy(point).addScaledVector(side,offset);p.setXYZ(a++,edge.x,edge.y,edge.z);
     }
     phase=end%1;uv.needsUpdate=true;
     born[slot]=newest=time;slot=(slot+1)%cap;p.needsUpdate=true;
    }
    last.copy(point);prevSide.copy(side);
   }
  }
  linked=active;
  mesh.visible=time-newest<life;
  if(!mesh.visible)return;
  for(let i=0;i<cap;i++){
   const fade=Math.max(0,1-(time-born[i])/life);
   for(let j=0;j<8;j++)rgba.setXYZW(i*8+j,1,1,1,.48*fade*fade);
  }
  rgba.needsUpdate=true;
 };
 return mesh;
}
