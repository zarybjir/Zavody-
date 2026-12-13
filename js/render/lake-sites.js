// Výběr vizuálních efektů mimo všechny jízdní pásy. Nemění track.
import {terrainSample} from './lake-data.js';
export function chooseLakeSites(track,limit=3){
 if(track.lakeY===null||track.def?.scenery===false||!track.scenery?.dAt)return [];
 const Y=track.lakeY,half=track.size/2,step=Math.max(4,track.cell),candidates=[],height=(x,z)=>terrainSample(track.h,track.res,(x+half)/track.size,(z+half)/track.size);
 const safe=(x,z)=>Math.abs(x)<half-12&&Math.abs(z)<half-12&&track.scenery.dAt(x,z)>15;
 for(let z=-half+16;z<half-16;z+=step)for(let x=-half+16;x<half-16;x+=step){
  if(!safe(x,z))continue;
  const depth=Y-height(x,z);if(depth<.9||depth>5.5)continue;
  const d=track.scenery.dAt(x,z);if(d>145)continue;
  let best=null;
  for(let k=0;k<8;k++){
   const a=k*Math.PI/4,dx=Math.cos(a),dz=Math.sin(a);
   for(const length of [8,14,20]){
    const X=x+dx*length,Z=z+dz*length;
    if(!safe(X,Z))continue;
    const rise=height(X,Z)-Y;if(rise<.65||rise>16)continue;
    const points=[];let valid=true;
    for(let i=0;i<=10;i++){
     const t=i/10,px=x+dx*length*t,pz=z+dz*length*t,y=height(px,pz);
     if(!safe(px,pz)||track.scenery.items.some(o=>Math.hypot(px-o.x,pz-o.z)<Math.max(o.r,o.k==='cake'?o.s:0)+2.5)){valid=false;break;}
     points.push([px,Math.max(Y+.10,y+.18),pz]);
    }
    if(!valid||points.some((p,i)=>i>0&&p[1]+.65<points[i-1][1]))continue;
    const score=rise*1.6-d*.12-length*.09;
    if(!best||score>best.score)best={x,z,dx,dz,points,score};
   }
  }
  if(best)candidates.push(best);
 }
 const out=[];
 for(const p of candidates.sort((a,b)=>b.score-a.score)){
  if(out.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<55))continue;
  out.push(p);if(out.length>=limit)break;
 }
 return out;
}
