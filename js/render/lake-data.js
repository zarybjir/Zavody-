// Čistá data hladiny. Bez DOM, WebGL a Three.js; testovatelná v Node.
export function terrainSample(h,res,u,v){
  const n=res+1, x=Math.max(0,Math.min(res,u*res)), z=Math.max(0,Math.min(res,v*res));
  const i=Math.min(res-1,Math.floor(x)),j=Math.min(res-1,Math.floor(z)), a=x-i,b=z-j;
  const h00=h[j*n+i],h10=h[j*n+i+1],h01=h[(j+1)*n+i],h11=h[(j+1)*n+i+1];
  // Stejná úhlopříčka jako trackmesh.js, nikoli bilineární výška simulace.
  return a+b<=1 ? h00+(h10-h00)*a+(h01-h00)*b : h11+(h01-h11)*(1-a)+(h10-h11)*(1-b);
}

function smooth(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}

export function wave(u,v){
  const a=2*Math.PI*u,b=2*Math.PI*v;
  return .48*Math.sin(2*a+b+.85*Math.sin(b-a))+.30*Math.cos(a-3*b+.65*Math.sin(2*a+b))+.15*Math.sin(4*a+3*b)+.07*Math.cos(6*a-5*b+1.2*Math.sin(a+b));
}

export function lakeColor(base,hot,depth,variation){
  const shore=hot?[255,175,84]:[190,122,77];
  const shallow=1-smooth(.10,2.4,depth), deep=smooth(2,12,depth);
  const lip=(1-smooth(.07,.55,depth))*.22;
  const k=.48*shallow+lip, light=(1-.17*deep)*(1+.065*variation);
  return base.map((c,i)=>Math.round(Math.max(0,Math.min(255,(c*(1-k)+shore[i]*k)*light))));
}

export function lakePixels(track,base,hot,size){
  const out=new Uint8Array(size*size*4), rgb=[(base>>16)&255,(base>>8)&255,base&255];
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const u=(i+.5)/size,v=1-(j+.5)/size;
    const depth=track.lakeY-terrainSample(track.h,track.res,u,v);
    const variation=.65*Math.sin(21*u+15*v+Math.sin(17*v))+.35*Math.cos(53*u-34*v);
    const c=lakeColor(rgb,hot,depth,variation), k=4*(j*size+i);
    out[k]=c[0];out[k+1]=c[1];out[k+2]=c[2];out[k+3]=255;
  }
  return out;
}

export function normalPixels(size){
  const out=new Uint8Array(size*size*4),d=1/size;
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const u=(i+.5)*d,v=(j+.5)*d;
    const x=-(wave(u+d,v)-wave(u-d,v))/(2*d)*.012,y=-(wave(u,v+d)-wave(u,v-d))/(2*d)*.012;
    const l=Math.hypot(x,y,1),k=4*(j*size+i);
    out[k]=Math.round(127.5*(1+x/l));out[k+1]=Math.round(127.5*(1+y/l));out[k+2]=Math.round(127.5*(1+1/l));out[k+3]=255;
  }
  return out;
}
