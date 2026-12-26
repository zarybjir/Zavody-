// Koruna (Král arény) a balónky na autech (Balónková liga, Na vyřazení).
import * as T from 'three';
import { bonusGeo, bonusMat } from './bonus-modely.js';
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
  for(let i=0;i<3;i++){const b=new T.Mesh(bonusGeo('balonek'+i),bonusMat());b.userData.shared=true;m.g.add(b);m.balloons.push(b);}
}
