import { boxUV, surfaceMap, skinMat, surfaceGain } from './workshop-surfaces.js';
import * as THREE from 'three';
import {styleOf,hillData} from './landscape-data.js';
import {surfaceMaterial} from './materials.js';
import {atmosphereOf} from './atmosphere-data.js';
// Vrstva polevy na stejném povrchu jako kopec, bez překrývajících se ploch.
function icing(d,segments,variant,type){
 const jelly=type==='jelly',edge=jelly?4:type==='meadow'?6:8;
 for(let j=0;j<segments;j++){
  const a=j*2*Math.PI/segments;
  const wave=Math.pow(.5+.5*Math.cos(a*6+variant+Math.sin(3*a)),2);
  const lip=(edge*segments+j),above=lip+segments,below=lip-segments;
  const h=d.pos[3*lip+1]-(jelly?.145:type==="meadow"?.068:.084)*wave;
  d.pos[3*lip+1]=h;
  d.pos[3*below+1]=h-.034;
  // Spodní vrstvy ustoupí kapce, aby se sousední pásy neprotnuly.
  const base=3*(below-segments)+1;
  d.pos[base]=Math.min(d.pos[base],h-.07);
  d.shades[below]*=.65;
  d.shades[lip]*=1.19;
  d.shades[above]*=1.05;
  for(const k of [0,2]){
    d.pos[3*lip+k]=.99*d.pos[3*below+k];
    d.pos[3*below+k]*=.966;
  }
 }
}
function coloredData(style,segments,variant){
 const d=hillData(style.type,segments,variant),colors=[],c=new THREE.Color();
 if(['jelly','cake','meadow'].includes(style.type))icing(d,segments,variant,style.type);
 for(let i=0;i<d.bands.length;i++){
  c.set(style.colors[d.bands[i]]).multiplyScalar(d.shades[i]);colors.push(c.r,c.g,c.b);
 }
 return {...d,colors};
}
function meshGeo(d){
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(d.pos,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(d.colors,3));
 g.setIndex(d.index);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function landscapeModels(G,MATS,track,quality){
 const style=styleOf(track.id),low=quality==='low';
 for(let i=0;i<2;i++){
  const key='strata'+i;
  G[key]=meshGeo(coloredData(style,low?14:32,i));
  const {position:p}=G[key].attributes,uv=new Float32Array(p.count*2);
  for(let j=0;j<p.count;j++){
    uv[j*2]=p.getX(j)*.55+.5;uv[j*2+1]=p.getZ(j)*.55+.5;
  }
  G[key].setAttribute('uv',new THREE.BufferAttribute(uv,2));
  const sweet=['jelly','cake','meadow','cloud'].includes(style.type);
  MATS[key]=surfaceMaterial(style.type==='jelly'?'jelly':style.type==='crystal'?'ice':'cake',quality,{vertexColors:true,map:sweet?sprinkles():surfaceMap(style.type==='crystal'?'sugar':'cocoa')});
  if(!sweet)MATS[key].color.multiplyScalar(surfaceGain(style.type==='crystal'?'sugar':'cocoa'));   // vzor nezmění jas skal
 }
 return style;
}
// Dvě hloubkové vrstvy v jedné síti; vždy za hranicí hratelného terénu.
export function themedHorizon(root,half,style,low,trackId){
 const all={pos:[],colors:[],index:[]},seg=low?10:18;
 const fog=new THREE.Color(atmosphereOf(trackId,low?'low':'high').horizon),c=new THREE.Color();
 for(let layer=0;layer<2;layer++){
  const count=layer===0?(low?16:24):(low?10:17);
  for(let i=0;i<count;i++){
   const a=(i+.31*layer)*Math.PI*2/count,u=Math.cos(a),v=Math.sin(a);
   const wob=.5+.5*Math.sin(i*12.9898+layer*7.31),r=(layer===0?37:58)+(layer===0?45:50)*wob;
   const h=(layer===0?22:47)+(style.type==='crystal'?105:65)*(.5+.5*Math.sin(i*4.77+layer))**2;
   const d=(half+r*1.4+layer*95)/Math.max(Math.abs(u),Math.abs(v));
   const data=coloredData(style,seg,i%2),offset=all.pos.length/3;
   const sx=r,sz=r*(.8+.2*wob),yaw=i*1.73,cs=Math.cos(yaw),sn=Math.sin(yaw);
   for(let j=0;j<data.pos.length;j+=3){
    const x=data.pos[j]*sx,z=data.pos[j+2]*sz;
    all.pos.push(d*u+x*cs-z*sn,-20+data.pos[j+1]*(h+20),d*v+x*sn+z*cs);
   }
   for(let j=0;j<data.colors.length;j+=3){c.fromArray(data.colors,j).lerp(fog,layer===0?.08:.27);all.colors.push(c.r,c.g,c.b);}
   for(const q of data.index)all.index.push(q+offset);
  }
 }
 root.add(new THREE.Mesh(boxUV(meshGeo(all),18),skinMat(new THREE.MeshLambertMaterial({vertexColors:true}),style.type==='crystal'?'sugar':'sponge')));   // vzdálené hory: jemná struktura
}

// Posyp z barevných tyčinek. Stín a světlý okraj se vykreslí jednou do společné mapy.
let sugar;
function sprinkles(){
 if(sugar)return sugar;
 const n=512,data=new Uint8Array(n*n*4).fill(255);
 for(let i=0;i<88;i++){
  const a=i*2.399963,r=.428*Math.sqrt((i+.5)/88);
  const x=Math.round(n*(.5+r*Math.cos(a))),y=Math.round(n*(.5+r*Math.sin(a)));
  const u=Math.cos(i*13.47),v=Math.sin(i*13.47);
  const color=[[255,63,94],[255,186,45],[55,189,255],[188,75,232],[60,214,119]][i%5];
  for(let j=-15;j<=15;j++)for(let k=-15;k<=15;k++){
    const dx=Math.max(0,Math.abs(j*u+k*v)-8),dy=k*u-j*v;
    const d=Math.hypot(dx,dy),off=((y+k)*n+x+j)*4;
    if(d>5.5)continue;
    for(let b=0;b<3;b++)data[off+b]=d>4.2?174:Math.min(255,color[b]+(dy< -1.6?65:0));
  }
 }
 sugar=new THREE.DataTexture(data,n,n);
 sugar.magFilter=THREE.LinearFilter;sugar.minFilter=THREE.LinearMipmapLinearFilter;
 sugar.generateMipmaps=true;sugar.needsUpdate=true;
 return sugar;
}
