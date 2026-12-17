// Ručně tvarované díly v místních souřadnicích. Jeden dílčí model = jedna síť.
import * as T from 'three';
import { mergeParts } from './merge.js';

export function workshop(simple=false) {
  const parts=[], color=new T.Color(), n=simple?8:14;
  function add(geo,tint,x,y,z,k=0) {
    geo.translate(x,y,z);
    if(tint===null&&geo.attributes.color){parts.push({geo,k});return;}   // díl už má barvy (složený model)
    color.set(tint);
    const p=geo.attributes.position, rgb=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++)color.toArray(rgb,3*i);
    geo.setAttribute('color',new T.BufferAttribute(rgb,3));
    parts.push({geo,k});
  }
  function egg(c,x,y,z,w,h,d,angle=0) {
    add(new T.SphereGeometry(1,n,simple?5:9).scale(w,h,d).rotateZ(angle),c,x,y,z);
  }
  function box(c,x,y,z,w,h,d,angle=0) {
    add(new T.BoxGeometry(w,h,d).rotateZ(angle),c,x,y,z);
  }
  function ring(c,x,y,z,r,t,axis='z',stretch=1) {
    const g=new T.TorusGeometry(r,t,simple?5:8,n*2).scale(1,stretch,1);
    if(axis==='x')g.rotateY(Math.PI/2);
    if(axis==='y')g.rotateX(Math.PI/2);
    add(g,c,x,y,z);
  }
  function finish() {
    const g=mergeParts(parts);
    for(const {geo} of parts)geo.dispose();
    return g;
  }
  return {add,egg,box,ring,finish,n};
}
