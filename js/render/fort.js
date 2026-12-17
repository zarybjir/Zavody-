// Koruna (Král arény) a balónky na autech (Balónková liga, Na vyřazení).
import * as T from 'three';
import { workshop } from './workshop.js';

const milk=0xfff0c3, cherry=0xd8295a, gold=0xffb52b, mint=0x27bbae, cocoa=0x682640;
const tau=Math.PI*2;
export function crown(){
  const {add,egg,ring,finish}=workshop(true);
  ring(gold,0,0,0,.76,.14,'y');
  add(new T.CylinderGeometry(.85,.76,.42,12),gold,0,.2,0);
  for(let j=0;j<6;j++){
    const a=j*tau/6,x=.81*Math.sin(a),z=.81*Math.cos(a);
    add(new T.ConeGeometry(.43,.88,5),gold,x,.68,z);
    egg(cherry,x,1.08,z,.135,.135,.135);
  }
  return new T.Mesh(finish(),new T.MeshPhongMaterial({vertexColors:true,emissive:0x532604}));
}
export function balloons(m){
  m.balloons=[];
  for(const side of [-1,0,1]){
    const {egg,add,finish}=workshop(true);
    const x=side*.53,y=side?2.16:2.56;
    egg([0xff335b,0xffc42c,0x24dbd8][side+1],x,y,-.55,.26,.34,.26);
    add(new T.CylinderGeometry(.012,.012,y-1,4).rotateZ(-side*.24),0xffeed4,x*.5,(y+.7)/2,-.55);
    const b=new T.Mesh(finish(),new T.MeshPhongMaterial({vertexColors:true,shininess:26}));
    m.g.add(b);m.balloons.push(b);
  }
}
