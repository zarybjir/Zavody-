// Bezešvé vzory pro koruny a cukrárny. Všechny instance používají stejnou mapu.
import * as T from 'three';
import {project} from './workshop-surfaces.js';

const maps=new Map();
export function sceneryMap(kind){
  if(maps.has(kind))return maps.get(kind);
  const n=256,data=new Uint8Array(n*n*4),leaves=kind==='leaves';
  const fract=x=>x-Math.floor(x),sat=x=>Math.min(1,Math.max(0,x));
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n,row=Math.floor(v*6);
    const x=fract(u*(leaves?5:3)+row*.5)-.5,y=fract(v*6)-.5;
    const grain=fract(Math.sin(i*12.98+j*7.31)*43758)-.5;
    let l;
    if(kind==='fir'){
      // Šest překrývajících se řad větviček se šikmými jehlicemi.
      const a=fract(6*u+row*.5)-.5,b=y+.5-.76*Math.abs(a);
      const needles=Math.cos(31.41593*b);
      l=.78+.12*needles+.09*Math.cos(6.283*b)+.16*sat(1-35*Math.abs(a))+.1*grain;
    }else if(leaves){
      // Překrývající se dvojice listů se světlou střední žilkou.
      l=.62;
      for(let k=1;k>=0;k--){
        const a=k?fract(x+1)-.5:x,b=y-k+.13;
        const t=a*(row%2===k?1:-1)+.32*b;
        const d=1-3.85*t*t-1.6*b*b;
        const vein=sat(1-Math.abs(t)*36);
        const fold=sat(1-Math.abs(fract((b-Math.abs(t)*.77)*4)-.5)*12);
        l+=sat(d*14)*(.72+.18*d-.11*b+.07*Math.sign(t)+.14*vein+.06*fold-l);
      }
    }else{
      // Oblé perníkové cihly s krémovou spárou a tmavší pečenou hranou.
      const d=.105-Math.hypot(Math.max(0,Math.abs(x)-.421)*2,Math.max(0,Math.abs(y)-.34));
      const seed=Math.floor(u*3+row*.5)%3+row*3;
      l=1+sat(d*25)*(-.42+.29*sat(d*11)+.06*Math.sin(seed*48)+.09*grain+.07*y);
    }
    const value=Math.round(255*sat(l+.035*grain));
    data.set([value,value,value,255],4*(j*n+i));
  }
  // Pevné detaily vzorkují bílý roh, aby poleva nezabarvila sklo nebo ovoce.
  data.fill(255,0,8);data.fill(255,4*n,4*n+8);
  const map=new T.DataTexture(data,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
  maps.set(kind,map);return map;
}

// Sloučená geometrie bez indexů. Vybrané plochy ponechají vlastní měřítko vzoru.
export function paintWalls(g,wall){
  const c=new T.Color(wall),{color,uv}=project(g,2.52).attributes;
  for(let i=0;i<color.count;i++){
    if(Math.abs(color.getX(i)-c.r)+Math.abs(color.getY(i)-c.g)+Math.abs(color.getZ(i)-c.b)>.001)
      uv.setXY(i,1/256,1/256);
  }
  return g;
}
