import * as T from 'three';
import {frame} from './arena-models.js';
import {mulberry32} from '../core/util.js';

// Bezešvá textura s krátkými stébly a sedmikráskami, sdílená mezi zápasy.
let mintTexture;
function mintGrass(){
  if(mintTexture)return mintTexture;
  const n=512,data=new Uint8Array(n*n*4),rnd=mulberry32(415);
  const dot=(x,y,r,g,b)=>data.set([r,g,b,255],4*((Math.round(x)&511)+n*(Math.round(y)&511)));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x*Math.PI/256,v=y*Math.PI/256;
    const k=.74+.13*Math.cos(2*u+Math.sin(3*v))+.12*Math.sin(5*v+3*u)+.25*rnd();
    dot(x,y,25*k,118*k,34*k);
  }
  for(let i=0;i<19000;i++){
    const x=rnd()*n,y=rnd()*n,a=rnd()*6.28,k=rnd();
    for(let j=0;j<5;j++)dot(x+j*Math.sin(a),y+j*Math.cos(a),8+k*62,60+k*97+j*4,15+k*34);
  }
  for(let i=0;i<36;i++){
    const x=rnd()*n,y=rnd()*n;
    for(let j=0;j<5;j++){
      const a=j*1.257;
      for(let k=1;k<=4;k++)for(let l=-1;l<=1;l++)dot(x+k*Math.sin(a)+l*Math.cos(a),y+k*Math.cos(a)-l*Math.sin(a),255,i%3?253:132,194);
    }
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)dot(x+j,y+k,255,158,14);
  }
  const m=new T.DataTexture(data,n,n);
  m.generateMipmaps=true;m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;
  m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4;m.needsUpdate=true;
  mintTexture=m;return m;
}


const cream=0xfff0cc,gold=0xffbb39,berry=0xc51e51,brown=0x5c2536;
const colors=[berry,0x117d85,0x7142b9,0xc5581e];
const half=Math.PI/2;

// Cesty jsou součástí terénu. Sledují obě výškové změny bez překrytí povrchů.
export function courtyard(m,quality){
  const texture=mintGrass();
  m.specular.setScalar(.024);
  m.customProgramCacheKey=()=>'nadvori-'+quality;
  m.onBeforeCompile=s=>{
    s.uniforms.sugarGrass={value:texture};
    s.vertexShader='varying vec2 vCourt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCourt=position.xz;');
    s.fragmentShader='varying vec2 vCourt; uniform sampler2D sugarGrass;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=abs(vCourt);
      float r=length(p);
      float road=min(min(p.x,p.y)-6.,abs(p.x-p.y)*.7071-5.);
      float d=min(min(road,abs(r-34.)-5.),min(abs(r-85.)-7.,r-17.));
      d=min(d,99.-r);
      float lawn=smoothstep(.35,.68,d);
      float border=1.-smoothstep(.2,.37,abs(d));
      float shade=smoothstep(0.,6.,length(p-vec2(10.))-2.);
      shade*=.64+.36*smoothstep(8.,20.,length(p-vec2(59.4)));
      vec3 stone=texture2D(map,vMapUv).rgb;
      vec3 mint=texture2D(sugarGrass,vCourt/16.).rgb;
      float shadeTree=length(vec2(abs(p.x-11.6),abs(p.y-75.)));
      shade*=.64+.36*smoothstep(0.,6.,min(shadeTree,length(p.yx-vec2(11.6,75.))));
      vec3 path=mix(stone*vec3(.86,.61,.41),vec3(1.,.75,.28),border);
      diffuseColor.rgb*=mix(path,mint,lawn)*(.49+.51*shade);
    `).replace('#include <normal_fragment_maps>',`
      vec3 originalNormal=normal;
      #include <normal_fragment_maps>
      normal=normalize(mix(normal,originalNormal,lawn*.88));
    `);
  };
}

function cherry(S,F,x,y,z,r){
  F.put(S('fluff'),new T.SphereGeometry(r,10,7),0xe5133b,x,y,z);
  F.put(S('trim'),new T.CylinderGeometry(.075*r,.11*r,1.3*r,6).rotateZ(-.32),brown,x+.19*r,y+1.37*r,z);
  F.put(S('fluff'),new T.SphereGeometry(1,7,4).scale(.76,.27,.39).scale(r,r,r).rotateZ(.33),0x51b63c,x+.9*r,y+1.9*r,z);
  F.put(S('glow'),new T.SphereGeometry(.14*r,6,4),cream,x-.4*r,y+.45*r,z+.79*r);
}

// Konce oblouku leží na zídkách v bodech (-6,72) a (6,78).
export function gardens(S,low){
  const t=S('trim'),leaf=S('fluff');
  for(let i=0;i<4;i++){
    const a=i*half,axis=frame(0,0,0,a),c=colors[i];
    const gate=frame(...axis.p(0,0,75),a-Math.atan(.5)),r=Math.hypot(6,3);
    const arc=(radius,width,depth,col)=>gate.put(t,new T.TorusGeometry(radius,width,6,low?16:32,Math.PI),col,0,6.6,depth);
    arc(r,1,0,c);
    for(const z of [-.67,.67]){
      arc(r+.45,.22,z,gold);
      arc(r-.53,.25,z,cream);
    }
    for(let j=1;j<16;j++){
      const b=j*Math.PI/16;
      gate.put(t,new T.BoxGeometry(2.2,.32,1.93).rotateZ(b),cream,r*Math.cos(b),6.6+r*Math.sin(b),0);
    }
    cherry(S,gate,0,14.4,0,1.51);
    for(const s of [-1,1]){
      const x=s*r;
      gate.put(S('wafer'),new T.CylinderGeometry(.83,1,4.2,12),0xec9e51,x,4.55,0);
      for(const y of [2.91,5.97,6.52])gate.put(t,new T.CylinderGeometry(1.09,1.09,.34,12),y===5.97?c:gold,x,y,0);
      const z=75+3*s,u=11.6*s;
      axis.put(S('house'),new T.CylinderGeometry(.27,.58,6,8),brown,u,5.2,z);
      for(const [dx,y,size] of [[0,8.5,2.52],[-1.42,7.5,1.64],[1.51,7.4,1.7],[.32,10,1.56]]){
        axis.put(leaf,new T.DodecahedronGeometry(size,low?0:1),y>8?0x70bd39:0x288e54,u+dx,y,z);
      }
      for(let j=0;j<7;j++){
        const b=j*2.4;
        axis.put(leaf,new T.SphereGeometry(.44,7,5),0xf32950,u+2.42*Math.cos(b),8+j%3*.55,z+2.42*Math.sin(b));
      }
      for(let j=0;j<6;j++){
        const q=s*(7.5+j*1.14);
        axis.put(leaf,new T.DodecahedronGeometry(.94),j%2?0x65b536:0x26884e,q,3.04,z);
        if(!low)for(const side of [-1,1]){
          for(let k=0;k<5;k++)axis.put(t,new T.SphereGeometry(.218,5,4),j%2?0xff93ad:cream,q+.29*Math.sin(k*1.257),3.29+.29*Math.cos(k*1.257),z+side*.84);
          axis.put(t,new T.SphereGeometry(.2,6,4),gold,q,3.29,z+side*.99);
        }
      }
    }
  }
  // Zadní hradby stojí za hranicí arény a nechávají místo kameře.
  for(let i=0;i<72;i++){
    const a=i*Math.PI/36,F=frame(0,0,0,a);
    F.put(S('wall'),new T.BoxGeometry(12.4,11,3),0xb65842,0,2.5,138);
    F.put(t,new T.BoxGeometry(12.4,.74,3.7),cream,0,8,138);
    for(const x of [-4,0,4])F.put(S('house'),new T.BoxGeometry(2.2,1.94,2.74),0xae4a3b,x,9.3,138);
    if(!low)for(const x of [-3,3])F.put(t,new T.BoxGeometry(.83,3,.32),brown,x,4.78,136.43);
  }
}

export function keepDetails(S,p,low){
  const t=S('trim'),c=colors[Math.round((p.a-Math.PI/4)/half)%4];
  for(let j=0;j<4;j++){
    const F=frame(p.x,0,p.z,p.a+j*half);
    const box=(col,x,y,z,w,h,d)=>F.put(t,new T.BoxGeometry(w,h,d),col,x,y,z);
    for(const [y,x] of [[3.84,0],[12.28,-2.64],[12.28,2.64]]){
      for(const s of [-1,1])box(cream,x+s*.84,y,6.19,.28,2.35,.4);
      box(brown,x,y,6.16,.11,3.36,.14);
      box(brown,x,y+.54,6.16,1.52,.13,.15);
      box(gold,x,y-1.17,6.23,2.26,.27,.61);
    }
    box(gold,0,13.4,6.2,3.27,5.35,.23);
    box(c,0,13.52,6.34,2.94,5.14,.16);
    for(const s of [-1,0,1])box(cream,s*.73,13.25,6.5,.51,s?1.2:1.82,.22);
    box(gold,0,12.49,6.54,2.11,.36,.25);
    // Jeden nárožní sloupek na každou stěnu.
    for(const y of [1,9,18,28]){
      F.put(t,new T.CylinderGeometry(1.98,2.03,.37,12),gold,6,y,6);
    }
    if(!low)for(let k=0;k<4;k++){
      const b=k*half;
      F.put(t,new T.BoxGeometry(.56,2.25,.25).rotateY(b),brown,6+1.89*Math.sin(b),26.2,6+1.89*Math.cos(b));
    }
  }
  return c;
}

// Čela klenby na všech čtyřech stranách střední věže.
export function vault(S,low){
  const t=S('trim');
  for(let i=0;i<4;i++){
    const F=frame(0,0,0,i*half);
    const shape=new T.Shape();
    shape.moveTo(-9.5,0);
    shape.absarc(0,0,9.5,Math.PI,0,true);
    shape.lineTo(9.5,10);shape.lineTo(-9.5,10);shape.closePath();
    F.put(S('wall'),new T.ExtrudeGeometry(shape,{depth:2,bevelEnabled:false,curveSegments:12}),0xcd7541,0,11,9);
    for(let j=0;j<13;j++){
      const a=(j+.5)*Math.PI/13;
      F.put(t,new T.BoxGeometry(1.81,.38,2.22).rotateZ(a),gold,9.55*Math.cos(a),11+9.55*Math.sin(a),10);
    }
    F.put(t,new T.CylinderGeometry(1.82,1.82,.38,18).rotateX(half),gold,0,21.32,11.67);
    cherry(S,F,0,21.1,12,.98);
    for(const s of [-1,1]){
      const x=7.17*s;
      F.put(t,new T.BoxGeometry(2.4,.31,3.8),brown,x,19.86,12.2);
      F.put(t,new T.ConeGeometry(1.04,.89,6),colors[i],x,19.47,13.4);
      F.put(S('glow'),new T.CylinderGeometry(.76,.56,1.69,6),0xffcf65,x,18.22,13.4);
      F.put(t,new T.CylinderGeometry(.71,.34,.45,6),gold,x,17.2,13.4);
      if(!low)for(let k=0;k<6;k++){
        const a=k*Math.PI/3;
        F.put(t,new T.CylinderGeometry(.075,.075,1.8,5),brown,x+.68*Math.sin(a),18.22,13.4+.68*Math.cos(a));
      }
    }
  }
}
