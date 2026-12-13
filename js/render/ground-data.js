// Bezešvý vícefrekvenční detail, neutrální barva; paleta zůstává ve vrcholech.
function hash(x,y,s){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s,2147483647);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}

function noise(u,v,n,seed){const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,A=a*a*(3-2*a),B=b*b*(3-2*b),wrap=k=>((k%n)+n)%n;const h=(p,q)=>hash(wrap(p),wrap(q),seed);return (h(i,j)*(1-A)+h(i+1,j)*A)*(1-B)+(h(i,j+1)*(1-A)+h(i+1,j+1)*A)*B;}

export function groundHeight(u,v,kind){
 const coarse=noise(u,v,6,71),mid=noise(u,v,23,14),fine=noise(u,v,73,53),grit=noise(u,v,157,92);
 if(kind==='crystal')return .47+.23*coarse+.16*mid+.14*Math.abs(2*fine-1)-.10*Math.max(0,grit-.6);
 if(kind==='cream')return .49+.22*coarse+.17*mid+.09*fine+.03*grit;
 return .40+.19*coarse+.21*mid+.13*fine+.07*grit-.22*Math.max(0,(.43-fine)/.43)**2;
}

export function groundPixels(size,kind){
 const out=new Uint8Array(size*size*4),d=1/size;
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const u=(i+.5)*d,v=(j+.5)*d,h=groundHeight(u,v,kind);
  const relief=groundHeight(u+d,v+d,kind)-groundHeight(u-d,v-d,kind);
  const g=Math.round(Math.max(0,Math.min(255,230+(h-.60)*(kind==='cream'?105:185)+relief*86)));
  const k=4*(j*size+i);out[k]=g;out[k+1]=g;out[k+2]=g;out[k+3]=255;
 }
 return out;
}

export function groundKind(track){return track.id==='cukrova-hora'?'crystal':track.def?.theme==='vata'||track.def?.theme==='mesto'?'cream':'crumb';}
