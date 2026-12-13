// Autorské dlaždicové textury orloje. Bez externích souborů a bez DOM.
import * as THREE from 'three';
const clamp=x=>Math.max(0,Math.min(1,x)),fract=x=>x-Math.floor(x);
const hash=(x,y)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
function noise(u,v,n){const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),a=fract(x),b=fract(y),s=a*a*(3-2*a),t=b*b*(3-2*b),h=(x,y)=>hash((x%n+n)%n,(y%n+n)%n);return (h(i,j)*(1-s)+h(i+1,j)*s)*(1-t)+(h(i,j+1)*(1-s)+h(i+1,j+1)*s)*t;}
const PALETTE={
 biscuit:[[107,56,31],[220,151,84]],
 copper:[[77,42,30],[200,118,64]],
 brass:[[107,68,31],[244,191,90]],
 waffle:[[94,48,25],[224,163,91]],
 enamel:[[25,66,61],[112,180,158]],
 tread:[[48,26,23],[144,85,51]],
 cream:[[138,88,45],[255,227,170]],
 detail:[[154,145,131],[255,251,238]],
 caramel:[[105,43,16],[221,137,53]]
};
export function orlojPixels(kind,size){
 const [dark,light]=PALETTE[kind],data=new Uint8Array(size*size*4),relief=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)/size,v=(y+.5)/size,n=noise(u,v,8),fine=noise(u,v,64),grain=hash(x,y);
  let h=.55,col=.62;
  if(kind==='biscuit'){
   const row=Math.floor(v*4),a=fract(u*2+(row%2)*.5),b=fract(v*4),edge=Math.min(a,1-a,b,1-b),joint=clamp(edge/.075);
   h=.19+.63*joint+.10*fine;col=.20+.58*joint+.12*n-.12*Math.max(0,(.24-grain)/.24)*joint;
  }else if(kind==='copper'||kind==='enamel'||kind==='brass'){
   const a=fract(u*2),b=fract(v*2),edge=Math.min(a,1-a,b,1-b),plate=clamp(edge/.025);
   const pin=Math.hypot(Math.min(Math.abs(a-.075),Math.abs(a-.925)),Math.min(Math.abs(b-.075),Math.abs(b-.925)));
   const rivet=clamp(1-pin/.043),brush=noise(u,v,32)*.09+.035*Math.sin(u*Math.PI*180+v*1.5);
   h=.24+.36*plate+.36*rivet;col=.25+.42*plate+.25*rivet+.10*n+brush;
   if(kind==='enamel')col=.18+.54*plate+.28*rivet+.10*n;
  }else if(kind==='waffle'){
   const a=Math.abs(fract(u*8)-.5),b=Math.abs(fract(v*8)-.5),ridge=clamp((Math.max(a,b)-.29)/.19);
   h=.19+.61*ridge+.08*fine;col=.22+.53*ridge+.11*n+.07*grain;
  }else if(kind==='tread'){
   const a=fract(v*8),b=fract(u*4+(Math.floor(v*8)%2)*.5),bar=clamp((.15-Math.abs(a-.5))/.08)*clamp((.43-Math.abs(b-.5))/.08);
   h=.28+.53*bar;col=.28+.45*bar+.10*fine;
   }else if(kind==='detail'){const a=fract(u*2),b=fract(v*2),edge=Math.min(a,1-a,b,1-b),joint=clamp(edge/.024);h=.40+.23*joint+.10*fine;col=.57+.31*joint+.08*n;}
  else if(kind==='caramel'){const wave=.5+.5*Math.sin(2*Math.PI*(u*3+v*2+.38*Math.sin(v*Math.PI*2)));h=.48+.16*wave+.15*n;col=.43+.36*wave+.17*n;}
  else{h=.58+.16*n+.08*fine;col=.74+.15*n+.05*fine;}
  const i=4*(y*size+x);
  for(let k=0;k<3;k++){data[i+k]=Math.round(dark[k]+(light[k]-dark[k])*clamp(col));relief[i+k]=Math.round(255*clamp(h));}
  data[i+3]=relief[i+3]=255;
 }
 return {data,relief};
}
export function orlojMaterials(quality,kinds=Object.keys(PALETTE)){
 const low=quality==='low',size=low?128:256,materials={};
 function texture(pixels,color){
  const t=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=low?1:4;
  if(color)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;
 }
 for(const kind of kinds){
  const p=orlojPixels(kind,size),map=texture(p.data,true),owned=[map],opts={map,side:THREE.DoubleSide};
  let m;if(low)m=new THREE.MeshLambertMaterial(opts);else{
   const metallic=['copper','brass','enamel','detail','caramel'].includes(kind);
   Object.assign(opts,{shininess:metallic?54:15,specular:metallic?0xc6a37a:0x493021});
   if(quality==='high'){opts.bumpMap=texture(p.relief,false);opts.bumpScale=kind==='biscuit'||kind==='waffle'?.09:.035;owned.push(opts.bumpMap);}
   m=new THREE.MeshPhongMaterial(opts);
  }
  m.userData.ownedTextures=owned;materials[kind]=m;
 }
 materials.glass=new THREE.MeshPhongMaterial({color:0x659c9d,emissive:0x214542,emissiveIntensity:.42,shininess:95,specular:0xf2e5ad,side:THREE.DoubleSide});
 materials.light=new THREE.MeshBasicMaterial({color:0xffe6a3});
 return materials;
}
