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

// Dvojité výfukové plameny jako jeden barevný mesh, bez světel a postprocessingu.
export function twinJet(car,low){
 const parts=[],c=new THREE.Color(),z=[-.90,-.80,-.90,-.88,-.88,-.86,-.90][car]-.215,y=[.42,.42,.36,.40,.36,.34,.39][car];
 const add=(g,col)=>{const a=new Float32Array(g.attributes.position.count*3);c.set(col);for(let i=0;i<a.length;i+=3)c.toArray(a,i);g.setAttribute('color',new THREE.BufferAttribute(a,3));parts.push({geo:g,k:0});};
 for(const x of [-.28,.28]){
  add(new THREE.ConeGeometry(.11,.64,low?7:12).rotateX(-Math.PI/2).translate(x,0,-.32),0xff8a30);
  add(new THREE.ConeGeometry(.066,.43,low?6:9).rotateX(-Math.PI/2).translate(x,0,-.215),0xffe6a3);
 }
 const g=mergeParts(parts,0xffffff);for(const p of parts)p.geo.dispose();
 const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true}));mesh.position.set(0,y,z);mesh.visible=false;return mesh;
}
