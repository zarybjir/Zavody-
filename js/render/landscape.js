import * as THREE from 'three';
import {styleOf,hillData} from './landscape-data.js';
import {surfaceMaterial} from './materials.js';
import {atmosphereOf} from './atmosphere-data.js';
function coloredData(style,segments,variant){
 const d=hillData(style.type,segments,variant),colors=[],c=new THREE.Color();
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
  G[key]=meshGeo(coloredData(style,low?10:22,i));
  MATS[key]=surfaceMaterial(style.type==='jelly'?'jelly':style.type==='crystal'?'ice':'cake',quality,{vertexColors:true});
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
 root.add(new THREE.Mesh(meshGeo(all),new THREE.MeshLambertMaterial({vertexColors:true})));
}
