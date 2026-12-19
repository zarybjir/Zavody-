import * as T from 'three';
import {EDGE} from '../sim/track.js';
import {workshop} from './workshop.js';
import {piece} from './workshop-surfaces.js';

// Výzdoba využívá pouze existující fasády a pevné boky ledových mostů.
export function routeLights(root,track,quality,bulbs=[],road){
  const ice=track.id==='cukrova-hora',town=['pernikove-mestecko','bonbonove-mesto'].includes(track.id);
  if(!ice&&!town)return;
  const m=track.main,metal=workshop(true),glass=workshop(true);
  const gold=0xffb837,navy=0x203661;
  const spans=[];
  let count=0,last=-100;
  for(let i=1;i<m.segs;i++){
    const s=m.s[i],w=m.hw[i];
    if(m.gap[i]||s-last<(ice?16:33)||s<22)continue;
    if(ice){
      if(m.surf[i]!==1||m.deco[i]||m.eL[i]!==EDGE.wall||m.eR[i]!==EDGE.wall)continue;
      for(const d of [-1,1]){
        const {x,y,z}=m.at(s,d*(w+.29),{});
        metal.add(new T.CylinderGeometry(.17,.24,1.52,8),navy,x,y+1.75,z);
        for(const h of [1.46,2.38,3.54])metal.add(new T.CylinderGeometry(.36,.36,.15,8),gold,x,y+h,z);
        glass.add(new T.OctahedronGeometry(1).scale(.53,.87,.53),0x92fbff,x,y+3,z);
        metal.add(new T.ConeGeometry(.46,.51,8),navy,x,y+3.83,z);
        glass.egg(0xffe6aa,x,y+4.14,z,.11,.14,.11);
      }
    }else{
      if(!m.hL[i]||!m.hR[i]||w>21)continue;
      spans.push({s,periods:Math.ceil(w/2)});
      const at=t=>{
        const q=m.at(s,(2*t-1)*(w+.12),{});
        return new T.Vector3(q.x,q.y+7.7-5.8*t*(1-t),q.z);
      };
      const path=Array.from({length:9},(_,j)=>at(j/8));
      metal.add(new T.TubeGeometry(new T.CatmullRomCurve3(path),12,.049,4,false),navy,0,0,0);
      for(const p of [path[0],path[8]])metal.add(new T.CylinderGeometry(.081,.1,3.45,6),gold,p.x,p.y-1.6,p.z);
      const n=2*Math.ceil(w/2);
      for(let j=1;j<n;j++){
        const p=at(j/n),a=at((j-.31)/n),b=at((j+.31)/n);
        if(j%2){
          const cloth=new T.BufferGeometry().setFromPoints([a,b,p.clone().add(new T.Vector3(.12,-1.03,.15))]);
          cloth.computeVertexNormals();
          metal.add(cloth,[0xff4261,0x33daca,0xffac20,0xfff3d9][((j-1)/2+count)%4],0,0,0);
        }else{
          metal.add(new T.CylinderGeometry(.1,.14,.37,6),gold,p.x,p.y-.15,p.z);
          bulbs.push([p.x,p.y-.51,p.z,1.35,1.35,0]);
          glass.egg(0xffeea6,p.x,p.y-.51,p.z,.18,.245,.18);
        }
      }
    }
    last=s;count++;
  }
  if(track.id==='bonbonove-mesto'&&road){
    const lane=road.attributes.lane,dist=new Float32Array(lane.count*2);
    let next=0;
    for(let i=0;i<lane.count;i++){
      if(!lane.getZ(i))continue;
      const s=lane.getY(i);
      while(next>0&&spans[next-1].s>s)next--;
      while(next<spans.length&&spans[next].s<s)next++;
      const left=spans[next-1],right=spans[next];
      const row=!right||(left&&s-left.s<right.s-s)?left:right;
      if(!row)continue;
      // Šířka ulice určuje rozteč světel. Na půli cesty mezi dvěma řadami odlesk mizí.
      const d=Math.abs(row.s-s);
      dist[2*i]=Math.exp(-d*d/62)*Math.min(1,Math.max(0,(15-d)/5));
      dist[2*i+1]=row.periods;
    }
    road.setAttribute('pool',new T.BufferAttribute(dist,2));
  }
  if(!count)return;
  const frame=piece(metal,ice?'metal':'panel',quality,1.7,.3);
  const lamps=new T.Mesh(glass.finish(),new T.MeshPhongMaterial({vertexColors:true,emissive:ice?0x2698bd:0xff9a22,shininess:85}));
  root.add(frame,lamps);
}
