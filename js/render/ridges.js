// Vzdálená krajina za terénem. Dva pásy průběžných hřbetů s vlastními
// siluetami a nasvícením. Kreslí se po obloze až za neprůhlednou scénou.
import {farLast} from './pozadi.js';
import * as T from 'three';
import {noise,hash} from '../sim/scenery.js';
import {atmosphereOf} from './atmosphere-data.js';

const profiles={
  'cukrova-hora':[.44,0x405ba4,0xb0e5ff,0xfffcf4,17],
  'cokoladova-sopka':[.30,0x562447,0xc45448,0xffb343,11],
  'cokoladovy-kanon':[.24,0x763a60,0xe68860,0xffdfa1,14],
  'karamelove-terasy':[.22,0x722e56,0xd97556,0xffda94,12],
  'cokoladova-spirala':[.22,0x362353,0x913e64,0xffa340,15],
  'malinovy-motyl':[.19,0x934883,0xec92bf,0xffe6d4,9],
  'cukrova-vata':[.25,0x806acc,0xffbbd8,0xfffaff,10],
  'pernikove-mestecko':[.20,0xa35960,0xe6a16c,0xfff0cc,12],
  'bonbonove-mesto':[.18,0x231656,0x514bb5,0x9095f1,11],
  'piskotova-louka':[.22,0x377c8d,0x89ca89,0xffefb7,10],
  'zkusebni':[.18,0x4e77b7,0x83cbbf,0xfff4e3,10]
};

export function ridges(id,quality){
  const [height,base,light,cap,freq]=profiles[id]||profiles.zkusebni;
  const ice=id==='cukrova-hora',sharp=ice||id.includes('cokolad')||id==='karamelove-terasy';
  const low=quality==='low',n=low?240:576,bands=low?5:10;
  const haze=new T.Color(atmosphereOf(id,quality).horizon);
  const pos=[],rgb=[],idx=[],c=new T.Color(),hi=new T.Color(light),snow=new T.Color(cap);
  const tau=Math.PI*2;
  for(let layer=0;layer<2;layer++){
    const seed=13*freq+layer*31,offset=pos.length/3;
    // Jednotlivé štíty mají vlastní výšku a šířku. Zlomy se u úpatí
    // rozbíhají do stran, takže osvětlené stěny netvoří svislé pruhy.
    const count=freq+layer*3;
    const profile=a=>{
      const u=count*(a/tau+1)+.33*layer;
      let top=0;
      for(let j=Math.floor(u)-1;j<=Math.floor(u)+1;j++){
        const key=j%count,peak=.59+.53*hash(key,seed,5);
        const d=Math.abs(u-j-.19*(hash(key,seed,19)-.5));
        const shape=sharp?1-d*(1.17+.38*hash(key,seed,4)):1-d*d*1.17;
        top=Math.max(top,peak*shape);
      }
      const x=Math.sin(a)*freq,z=Math.cos(a)*freq;
      return .06+top*.84+(noise(x*1.8,z*1.8,1,seed+7)-.5)*(sharp?.17:.092);
    };
    for(let i=0;i<n;i++){
      const a=i*tau/n,dx=Math.sin(a),dz=Math.cos(a);
      const top=profile(a);
      for(let j=0;j<=bands;j++){
        const f=j/bands,warp=(1-f)*.094*Math.sin(a*count+seed);
        const t=a+warp;
        const fold=noise(Math.sin(t)*39+f*2,Math.cos(t)*39-f,1,seed+21);
        const slope=(profile(t+.012)-profile(t-.012))*9;
        const face=(.75*dz-.48*dx)*slope;
        const y=(top*f+.055*(fold-.5)*Math.sin(f*Math.PI))*height*(layer?.55:1)*(sharp?1:1.24);
        const r=.68+.12*f+.023*fold;
        pos.push(dx*r,y*r,dz*r);
        const sun=T.MathUtils.clamp(.12+face+.65*fold,0,1);
        c.set(base).lerp(hi,sun*.78);
        // Na zaoblených hřebenech stéká světlá poleva v nepravidelných cípech.
        const line=sharp?.55:.71+.067*Math.sin(t*count*3+fold*3)-.14*Math.pow(.5+.5*Math.cos(t*count*5),3);
        const frost=T.MathUtils.smoothstep(y/height+.24*(fold-.5)+.07*sun,line-.043,line+.043);
        c.lerp(snow,frost*(.31+.69*sun));
        c.lerp(haze,1-(layer?.61:.82)*Math.min(1,f*1.45));
        c.toArray(rgb,rgb.length);
        if(j<bands){
          const k=offset+i*(bands+1)+j,l=offset+((i+1)%n)*(bands+1)+j;
          idx.push(k,l,k+1,l,l+1,k+1);
        }
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(idx);
  const ring=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,depthWrite:false,fog:false}));
  ring.name='Hřebeny';farLast(ring,1001);ring.frustumCulled=false;
  return ring;
}
