import * as THREE from 'three';

// Sugar Mountain · The Cathedral of the Northern Confectioner
// All construction coordinates are metres in a track-relative, Y-up frame.
// Local X is LEFT of the driver, local Z is forward.

const PI = Math.PI;
const TAU = 2 * PI;
const sin = Math.sin;
const cos = Math.cos;
const abs = Math.abs;
const max = Math.max;
const min = Math.min;
const clamp = (x, a, b) => max(a, min(x, b));
const mix = (a, b, t) => a + (b - a) * t;
const add = (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const mul = (a, s) => [a[0]*s, a[1]*s, a[2]*s];
const lerp3 = (a, b, t) => [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm = a => mul(a, 1 / (Math.hypot(...a) || 1));
const up = [0,1,0];
const white = [1,1,1];

function randomStream(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state,1664525)+1013904223) >>> 0;
    return state / 4294967296;
  };
}

// Palette values are converted from sRGB once, not in the drawing loops.
const palette = new Map();
function colour(hex) {
  if (Array.isArray(hex)) return hex;
  if (!palette.has(hex)) {
    const c = new THREE.Color(hex);
    palette.set(hex,[c.r,c.g,c.b]);
  }
  return palette.get(hex);
}
const tint = (c, s) => mul(colour(c), s);
const blend = (a, b, t) => lerp3(colour(a),colour(b),t);

const ICE = 0;
const SNOW = 1;
const GOLD = 2;
const STONE = 3;
const VAULT = 4;
const PILLAR = 5;
const FIRE = 6;
const MIRROR = 7;
const FALL = 8;
const SWEET = 9;
const NEON = 10;
const WAFER = 11;
const WINDOW = 12;
const GLASS = 13;
const SHAFT = 20;
const AURORA = 21;
const HALO = 22;
const SPARK = 23;

const C = {
  snow:0xf2fcff, cream:0xfff2dc, ice:0x74d9ff, water:0x449dec,
  deep:0x2858a4, night:0x192e69, blue:0x467ac9, cobalt:0x314695,
  mint:0x71ffe8, cyan:0xa1f9ff, pale:0xc8ebff, violet:0x8875ec,
  lilac:0xc5afff, pink:0xff9bda, peach:0xffb675, gold:0xffc453,
  brass:0xb46a30, lemon:0xffefab, warm:0xffcd72, rose:0xff678b,
  biscuit:0xcb854b, ink:0x182b5e, pearl:0xfff9ff
};

// A small, periodic, four-channel texture. R is ice turbulence, G is
// crystalline cells, B is the distance to a cell edge, A is sugar grain.
// No image decoding, canvas or renderer is needed for generation.
function makeSugarTexture(size) {
  const rng = randomStream(0x73554c41);
  const bytes = new Uint8Array(size*size*4);
  const field = new Float32Array(128*128);
  for (let i=0;i<field.length;i++) field[i]=rng();
  const wrap = (v,n) => ((v%n)+n)%n;
  function value(x,y,n) {
    const ix=Math.floor(x), iy=Math.floor(y);
    let u=x-ix, v=y-iy;
    u=u*u*(3-2*u); v=v*v*(3-2*v);
    const at=(a,b)=>field[wrap(b,n)*128+wrap(a,n)];
    return mix(mix(at(ix,iy),at(ix+1,iy),u),mix(at(ix,iy+1),at(ix+1,iy+1),u),v);
  }
  const cells=12;
  const sites=[];
  for(let i=0;i<cells*cells;i++) sites.push([0.12+0.76*rng(),0.12+0.76*rng(),rng()]);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const u=x/size, v=y/size;
    let f=0, a=0.53;
    for(let n=4;n<=128;n*=2) {
      f+=a*value(u*n,v*n,n);
      a*=0.49;
    }
    const sx=u*cells, sy=v*cells;
    const ix=Math.floor(sx), iy=Math.floor(sy);
    let first=100, second=100, id=0;
    for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) {
      const p=sites[wrap(iy+j,cells)*cells+wrap(ix+i,cells)];
      const dx=ix+i+p[0]-sx, dy=iy+j+p[1]-sy;
      const d=dx*dx+dy*dy;
      if(d<first) { second=first; first=d; id=p[2]; }
      else if(d<second) second=d;
    }
    const k=(y*size+x)*4;
    bytes[k]=clamp(f*255,0,255);
    bytes[k+1]=id*255;
    bytes[k+2]=min(255,600*(Math.sqrt(second)-Math.sqrt(first)));
    bytes[k+3]=rng()*255;
  }
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.magFilter=THREE.LinearFilter;
  t.minFilter=THREE.LinearMipmapLinearFilter;
  t.generateMipmaps=true;
  t.needsUpdate=true;
  t.name='Sugar ice · periodic mineral atlas';
  return t;
}

// A non-indexed mesh writer. Every primitive is merged directly into one
// of a handful of material batches. UVs double as effect coordinates.
class Batch {
  constructor(low=false, clip=null) {
    this.low=low;
    this.clip=clip;
    this.p=[]; this.n=[]; this.c=[]; this.k=[]; this.uv=[];
  }
  vert(p,n,c,k,uv) {
    this.p.push(p[0],p[1],p[2]);
    this.c.push(c[0],c[1],c[2]);
    if(!this.low) {
      this.n.push(n[0],n[1],n[2]);
      this.k.push(k);
      this.uv.push(uv[0],uv[1]);
    }
  }
  tri(a,b,c,co,k,ta=[0,0],tb=[1,0],tc=[1,1],smooth=null) {
    if(this.clip && this.clip(a,b,c)) return;
    const cr=cross(sub(b,a),sub(c,a));
    if(dot(cr,cr)<1e-12) return;
    const n=norm(cr);
    let col=colour(co);
    if(this.low) {
      // Baked face variation, including a restrained directional key.
      const sun=abs(dot(n,[0.579,0.754,0.306]));
      let f=0.73+0.29*sun+0.07*abs(n[1]);
      if(k===VAULT) f*=0.66;
      if(k===PILLAR) f*=0.88;
      if(k===FIRE || k===NEON || k===AURORA) f=1.28;
      if(k===GOLD) f*=1.12;
      col=mul(col,f);
    }
    this.vert(a,smooth?smooth[0]:n,col,k,ta);
    this.vert(b,smooth?smooth[1]:n,col,k,tb);
    this.vert(c,smooth?smooth[2]:n,col,k,tc);
  }
  quad(a,b,c,d,co,k,uvs=null,ns=null) {
    const u=uvs||[[0,0],[1,0],[1,1],[0,1]];
    this.tri(a,b,c,co,k,u[0],u[1],u[2],ns?[ns[0],ns[1],ns[2]]:null);
    this.tri(a,c,d,co,k,u[0],u[2],u[3],ns?[ns[0],ns[2],ns[3]]:null);
  }
  geometry() {
    const g=new THREE.BufferGeometry();
    const attr=(name,a,n)=>g.setAttribute(name,new THREE.Float32BufferAttribute(a,n));
    attr('position',this.p,3);
    attr('color',this.c,3);
    if(!this.low) {
      attr('normal',this.n,3);
      attr('kind',this.k,1);
      attr('uv',this.uv,2);
    }
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

function ringPoint(o,r,a,rz=r) {
  return [o[0]+r*cos(a),o[1],o[2]+rz*sin(a)];
}

// Turned sugar, faceted jewels, cornices and tower drums, with arbitrarily
// displaced ring centres. Each successive row is [y,r,colour,kind,dx,dz,rz].
function lathe(B,o,rows,n,rot=0,caps=true) {
  const rings=rows.map(row=>{
    const p=[o[0]+(row[4]||0),o[1]+row[0],o[2]+(row[5]||0)];
    const r=[];
    for(let j=0;j<n;j++) r.push(ringPoint(p,row[1],rot+j*TAU/n,row[6]===undefined?row[1]:row[6]));
    return [p,r];
  });
  for(let i=0;i<rows.length-1;i++) {
    const a=rings[i][1], b=rings[i+1][1];
    const co=rows[i][2], k=rows[i][3];
    for(let j=0;j<n;j++) {
      const h=(j+1)%n;
      const c=(k===ICE||k===PILLAR) ? tint(co,0.88+0.17*(0.5+0.5*cos(j*2.399+i))) : co;
      B.quad(a[j],b[j],b[h],a[h],c,k);
    }
  }
  if(caps) for(const i of [0,rows.length-1]) {
    const r=rings[i][1];
    const row=rows[i===0?0:i-1];
    if(rows[i][1]<0.0001) continue;
    for(let j=0;j<n;j++) B.tri(rings[i][0],r[j],r[(j+1)%n],row[2],row[3]);
  }
}

function drum(B,o,r0,r1,h,n,c,k,rot=0,caps=true) {
  lathe(B,o,[[0,r0,c,k],[h,r1,c,k]],n,rot,caps);
}

function ball(B,o,r,c,k,n=8,m=5) {
  const scale=typeof r==='number'?[r,r,r]:r;
  const rows=[];
  for(let i=0;i<=m;i++) {
    const a=PI*(i/m-0.5), row=[];
    for(let j=0;j<n;j++) {
      const b=TAU*j/n;
      const v=[cos(a)*cos(b),sin(a),cos(a)*sin(b)];
      const p=add(o,[v[0]*scale[0],v[1]*scale[1],v[2]*scale[2]]);
      const normal=norm([v[0]/scale[0],v[1]/scale[1],v[2]/scale[2]]);
      row.push([p,normal]);
    }
    rows.push(row);
  }
  for(let i=0;i<m;i++) for(let j=0;j<n;j++) {
    const h=(j+1)%n;
    const a=rows[i][j], b=rows[i+1][j], d=rows[i][h], e=rows[i+1][h];
    B.quad(a[0],b[0],e[0],d[0],c,k,null,[a[1],b[1],e[1],d[1]]);
  }
}

// Parallel transported polygonal tube; works for arches, gold filigree,
// meridians and hanging chains without a Frenet-frame singularity.
function pipe(B,path,r,c,k,n=5,closed=false) {
  if(path.length<2) return;
  const count=path.length;
  let basis=null;
  const rings=[];
  for(let i=0;i<count;i++) {
    const a=path[i===0?(closed?count-1:0):i-1];
    const b=path[i===count-1?(closed?0:i):i+1];
    const t=norm(sub(b,a));
    if(!basis) basis=abs(t[1])<0.88?up:[1,0,0];
    let u=cross(t,basis);
    if(dot(u,u)<1e-6) u=cross(t,[0,0,1]);
    u=norm(u);
    const v=norm(cross(u,t));
    basis=v;
    const rad=Array.isArray(r)?r[i]:r;
    const row=[];
    for(let j=0;j<n;j++) {
      const a=TAU*j/n;
      row.push(add(path[i],add(mul(u,rad*cos(a)),mul(v,rad*sin(a)))));
    }
    rings.push(row);
  }
  for(let i=0;i<count-(closed?0:1);i++) for(let j=0;j<n;j++) {
    const h=(j+1)%n, b=(i+1)%count;
    B.quad(rings[i][j],rings[b][j],rings[b][h],rings[i][h],c,k);
  }
}

function hoop(B,o,r,t,c,k,n=12,axis=1,sides=4) {
  const path=[];
  for(let i=0;i<n;i++) {
    const a=TAU*i/n;
    const d=axis===1?[r*cos(a),0,r*sin(a)]:axis===2?[r*cos(a),r*sin(a),0]:[0,r*cos(a),r*sin(a)];
    path.push(add(o,d));
  }
  pipe(B,path,t,c,k,sides,true);
}

function spike(B,o,length,r,c,n,dx=0,dz=0) {
  lathe(B,o,[[0,r,c,ICE],[-length*0.32,r*0.78,C.pale,ICE,dx*0.2,dz*0.2],[-length,0,c,ICE,dx,dz]],n,0,false);
}

function polygon(B,pts,c,k) {
  for(let j=1;j<pts.length-1;j++) B.tri(pts[0],pts[j],pts[j+1],c,k);
}

const vertexShader = `
#include <common>
#include <fog_pars_vertex>
attribute float kind;
uniform float uTime;
varying vec3 vP;
varying vec3 vN;
varying vec3 vC;
varying vec3 vEye;
varying vec2 vUv;
varying float vKind;
varying float vPulse;
void main() {
  vec3 p=position;
  vec3 n=normal;
  float pulse=1.0;
  #ifdef PENDANTS
    float phase=instanceMatrix[3].z*0.38;
    float a=0.052*sin(uTime*0.92+phase)+0.013*sin(uTime*1.9-phase);
    float b=0.027*cos(uTime*0.73+phase);
    mat2 rz=mat2(cos(a),sin(a),-sin(a),cos(a));
    mat2 rx=mat2(cos(b),sin(b),-sin(b),cos(b));
    p.xy=rz*p.xy;
    p.yz=rx*p.yz;
    n.xy=rz*n.xy;
    n.yz=rx*n.yz;
    pulse=0.94+0.12*sin(uTime*3.4+phase+position.x*2.0);
  #endif
  #ifdef USING_SPARKLES
    float seed=instanceMatrix[3].x*5.17+instanceMatrix[3].z*2.13;
    float flash=max(0.0,sin(uTime*(1.4+0.7*fract(seed))+seed));
    pulse=0.12+pow(flash,8.0)*1.9;
    vec3 centre=instanceMatrix[3].xyz;
    centre.y+=0.23*sin(uTime*0.8+seed);
    vec4 mvPosition=modelViewMatrix*vec4(centre,1.0);
    mvPosition.xy+=position.xy*length(instanceMatrix[0].xyz)*(0.75+0.28*pulse);
    p=centre;
  #else
    #ifdef USE_INSTANCING
      p=(instanceMatrix*vec4(p,1.0)).xyz;
      n=mat3(instanceMatrix)*n;
    #endif
    #ifdef EFFECTS
      if(kind>20.5 && kind<21.5) {
        p.x+=0.72*sin(p.z*0.21+uTime*0.62+p.y*0.15);
        p.y+=0.39*sin(p.z*0.32-uTime*0.75+p.x*0.27);
      }
    #endif
    vec4 mvPosition=modelViewMatrix*vec4(p,1.0);
  #endif
  vP=p;
  vN=normalize(n);
  vC=color;
  #ifdef USE_INSTANCING_COLOR
    vC*=instanceColor;
  #endif
  vEye=(cameraPosition-(modelMatrix*vec4(p,1.0)).xyz)*mat3(modelMatrix);
  vUv=uv;
  vKind=kind;
  vPulse=pulse;
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}
`;

const fragmentShader = `
#include <common>
#include <fog_pars_fragment>
uniform sampler2D uSugar;
uniform float uTime;
uniform vec3 uSun;
uniform float uWall;
varying vec3 vP;
varying vec3 vN;
varying vec3 vC;
varying vec3 vEye;
varying vec2 vUv;
varying float vKind;
varying float vPulse;

float hash21(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*vec3(0.1031,0.1030,0.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float sat(float x) { return clamp(x,0.0,1.0); }
float square(float x) { return x*x; }
float lineMask(float d,float width,float aa) {
  return 1.0-smoothstep(width,width+aa,abs(d));
}
vec3 perturb(vec3 N,vec3 P,float h) {
  vec3 dx=dFdx(P), dy=dFdy(P);
  vec3 r1=cross(dy,N), r2=cross(N,dx);
  float det=dot(dx,r1);
  vec3 grad=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);
  return normalize(max(abs(det),0.000001)*N-grad);
}
vec3 spectrum(float x) {
  return vec3(0.61,0.74,0.91)+vec3(0.27,0.24,0.09)*cos(vec3(0.0,2.1,4.2)+x);
}
float lamps(vec3 p) {
  float z=mod(p.z+5.0,10.0)-5.0;
  vec3 d=vec3(abs(p.x)-uWall+2.1,p.y-7.4,z);
  return 1.0/(1.0+0.145*dot(d,d));
}
void main() {
  vec3 p=vP;
  vec3 base=vC;
  vec3 E=normalize(vEye);
  vec3 N=normalize(vN);
  if(dot(N,E)<0.0) N=-N;
  float k=floor(vKind+0.5);
  vec3 col=base;
  float alpha=1.0;
  #ifdef USING_SPARKLES
    vec2 q=abs(vUv*2.0-1.0);
    float d=length(q);
    float ray=pow(max(0.0,1.0-q.x),18.0)*pow(max(0.0,1.0-q.y),2.0);
    ray+=pow(max(0.0,1.0-q.y),18.0)*pow(max(0.0,1.0-q.x),2.0);
    alpha=(ray+0.35*exp(-9.0*d*d))*vPulse;
    col=base*1.8;
  #elif defined(EFFECTS)
    vec2 q=vUv;
    if(k<20.5) {
      float f=sin(q.x*36.0+0.32*sin(q.y*7.0+uTime*0.31));
      float feather=smoothstep(0.0,0.28,q.x)*(1.0-smoothstep(0.7,1.0,q.x));
      alpha=feather*(0.045+0.025*f)*(1.0-q.y*q.y);
      col=base*1.5;
    } else if(k<21.5) {
      float bands=0.5+0.5*sin(q.x*78.0+2.1*sin(q.x*18.0+uTime*0.43)+uTime*0.72+q.y*2.0);
      float strands=texture2D(uSugar,vec2(q.x*3.2-uTime*0.018,q.y*0.12)).r;
      float edge=smoothstep(0.0,0.18,q.y)*(1.0-smoothstep(0.48,1.0,q.y));
      float ends=smoothstep(0.0,0.075,q.x)*(1.0-smoothstep(0.925,1.0,q.x));
      vec3 a=vec3(0.10,1.0,0.72), b=vec3(0.47,0.23,1.0);
      col=mix(a,b,0.5+0.5*sin(q.x*11.0+uTime*0.42+q.y*3.2));
      col+=vec3(0.13,0.34,0.5)*bands;
      alpha=edge*ends*(0.19+0.42*strands+0.11*bands);
    } else {
      vec2 r=q*2.0-1.0;
      alpha=0.28*pow(max(0.0,1.0-dot(r,r)),3.0)*(0.94+0.06*sin(uTime*3.0+p.z));
      col=base*1.8;
    }
  #else
    vec3 an=abs(N);
    vec2 uv=an.y>0.72?p.xz:(an.x>an.z?p.zy:p.xy);
    vec2 mineralUV=uv*0.105+vec2(p.y*0.019,p.x*0.014);
    vec4 tex=texture2D(uSugar,mineralUV);
    vec4 fine=texture2D(uSugar,uv*0.79+tex.r*0.026);
    float grain=fine.a-0.5;
    float cells=tex.g-0.5;
    float vein=1.0-smoothstep(0.0,0.18,tex.b);
    float frost=smoothstep(0.43,0.78,tex.r+0.13*fine.r);
    float detail=1.0-smoothstep(42.0,125.0,length(vEye));
    float interior=(1.0-smoothstep(15.7,22.5,abs(p.x)))*(1.0-smoothstep(29.0,32.2,abs(p.z)))*(1.0-smoothstep(32.5,37.0,p.y));
    float h=0.009*grain+0.021*tex.r;
    float grout=0.0;
    float decor=0.0;
    float brick=0.0;
    if(k==3.0 || k==4.0 || k==11.0) {
      vec2 u=uv*(k==4.0?vec2(0.66,0.43):vec2(0.48,0.87));
      u.x+=0.5*mod(floor(u.y),2.0);
      vec2 f=fract(u);
      vec2 e=min(f,1.0-f);
      float dist=min(e.x,e.y);
      float aa=max(0.002,0.55*fwidth(dist));
      grout=1.0-smoothstep(0.013,0.029+aa,dist);
      float bevel=smoothstep(0.008,0.075,dist);
      brick=hash21(floor(u))-0.5;
      h+=0.071*bevel+0.015*brick;
      vec2 r=f-0.5;
      float diamond=abs(r.x)+abs(r.y);
      decor=lineMask(diamond-0.285,0.009,aa)*0.48;
      decor+=lineMask(length(r)-0.072,0.009,aa)*0.62;
      h+=decor*0.022;
      if(k==11.0) {
        float wood=sin(uv.y*53.0+5.0*tex.r+2.5*sin(uv.x*2.3+fine.r));
        h+=0.008*wood;
        base*=0.86+0.12*wood+0.12*fine.r;
      }
    } else if(k==2.0) {
      float brush=sin(uv.y*147.0+tex.r*9.0);
      float scroll=sin(uv.x*9.0+2.4*sin(uv.y*6.0));
      decor=pow(abs(scroll),22.0)*0.22;
      h+=0.0015*brush+0.015*decor;
      base*=0.95+0.045*brush+0.07*fine.r;
    } else if(k==1.0) {
      h+=0.045*fine.r+0.013*grain;
    } else if(k==7.0) {
      h+=0.006*vein+0.003*fine.b;
    } else {
      h+=0.014*vein+0.006*cells;
    }
    vec3 B=perturb(N,p,h*detail);
    float NoV=sat(dot(B,E));
    float rim=pow(1.0-NoV,3.0);
    float sun=max(0.0,dot(B,uSun));
    vec3 R=reflect(-E,B);
    float shine=pow(max(0.0,dot(R,uSun)),52.0);
    vec3 sky=mix(vec3(0.15,0.23,0.48),vec3(0.75,0.93,1.12),sat(R.y*0.5+0.5));
    vec3 ext=vec3(0.49,0.61,0.82)+vec3(1.0,0.8796,0.7305)*sun*0.83;
    float height=smoothstep(-1.2,10.0,p.y);
    float pool=lamps(p);
    vec3 warm=vec3(1.0,0.41,0.09);
    vec3 indoor=vec3(0.25,0.35,0.62)*(0.67+0.38*height)+vec3(0.11,0.23,0.38)*max(0.0,B.y);
    indoor+=warm*pool*1.28;
    vec3 light=mix(ext,indoor,interior);
    if(k==4.0 || k==5.0 || k==12.0) light=indoor;
    col=base*light*(0.88+0.16*tex.r+0.12*fine.r+0.14*brick);
    col*=1.0-0.38*grout;
    col+=base*decor*0.22;
    if(k==0.0 || k==5.0 || k==12.0 || k==13.0) {
      // Offset mineral samples suggest light travelling inside cut sugar.
      vec2 offsetUV=mineralUV+vec2(E.x+E.z,E.y)*0.092;
      vec4 inner=texture2D(uSugar,offsetUV+cells*0.035);
      float caustic=pow(1.0-inner.b,3.0);
      float facet=0.48+0.38*inner.g+0.20*tex.g;
      vec3 aur=spectrum(p.y*0.19+p.z*0.047+inner.r*5.0+uTime*0.075);
      vec3 transmission=base*(0.34+0.69*facet)*aur;
      float glow=k==12.0?0.85:(k==5.0?0.39:0.53);
      col=mix(col,transmission,glow);
      col+=sky*(0.045+0.53*rim)*mix(1.0,0.52,interior);
      col+=vec3(0.28,0.72,1.0)*(0.12*caustic+0.085*vein+0.09*frost);
      col+=shine*vec3(1.0,0.96,0.86)*1.7*(1.0-interior);
      col+=warm*pool*0.18;
      if(k==12.0) {
        float streak=0.5+0.5*sin(p.y*1.56+inner.g*7.0+p.z*0.22);
        col+=vec3(0.08,0.31,0.48)*(0.42+0.35*streak+0.25*inner.r);
        col*=0.76+0.26*height;
      }
      if(k==13.0) {
        alpha=0.085+0.16*rim+0.08*frost+0.10*vein;
        col+=vec3(0.22,0.41,0.49);
      }
      float fleck=smoothstep(0.89,0.99,fine.a)*smoothstep(0.62,0.9,inner.g);
      col+=fleck*detail*pow(max(0.0,sin(3.7*uTime+tex.g*43.0)),8.0)*1.9;
    } else if(k==1.0) {
      col=base*light*(0.88+0.18*fine.r+0.08*grain);
      col+=vec3(0.17,0.27,0.38)*rim;
      col+=smoothstep(0.91,0.99,fine.a)*detail*0.34;
    } else if(k==2.0) {
      float strip=pow(0.5+0.5*sin(R.y*14.0+R.x*3.0+tex.r*0.6),6.0);
      col=base*(light*0.69+0.21+0.48*strip+0.41*rim);
      col+=vec3(1.0,0.78,0.36)*(shine*1.65+0.11*decor+0.16*pool);
    } else if(k==4.0) {
      float sweep=0.5+0.5*cos(p.z*0.6283);
      col+=vec3(0.035,0.093,0.18)*(0.45+0.55*sweep)*height;
      col+=vec3(0.16,0.27,0.42)*decor;
      col+=vec3(0.025,0.065,0.12)*vein;
    } else if(k==6.0 || k==10.0) {
      float pulse=0.96+0.045*sin(uTime*3.1+p.z*0.63+p.y);
      col=base*(k==6.0?1.65:1.24)*pulse*vPulse;
      col+=vec3(0.16,0.13,0.08)*(1.0-rim);
      col*=0.94+0.12*tex.r;
    } else if(k==7.0) {
      // Analytic reflection of the nave's repeated lights, piers and vault.
      vec3 ray=reflect(-E,B);
      float s=p.x<0.0?-1.0:1.0;
      float travel=(s*uWall-p.x)/(s*max(0.13,s*ray.x));
      vec3 hit=p+ray*clamp(travel,0.0,65.0);
      float dz=abs(mod(hit.z+5.0,10.0)-5.0);
      float piers=1.0-smoothstep(0.6,1.45,dz);
      float lamp=1.0/(1.0+0.62*dz*dz+0.09*square(hit.y-7.4));
      vec3 reflected=mix(vec3(0.095,0.29,0.56),vec3(0.35,0.72,0.91),piers);
      reflected+=warm*lamp*1.8;
      reflected+=vec3(0.065,0.23,0.22)*(0.5+0.5*sin(hit.z*0.35+uTime*0.4));
      float snowflake=vein*0.38+(1.0-smoothstep(0.0,0.18,fine.b))*0.25;
      float fern=pow(abs(cos(atan(uv.y-floor(uv.y)-0.5,uv.x-floor(uv.x)-0.5)*3.0)),15.0);
      col=mix(base*vec3(0.34,0.52,0.77),reflected,0.48+0.36*rim);
      col+=vec3(0.46,0.73,0.92)*(snowflake+0.12*fern)*frost*detail;
      col+=vec3(0.035,0.07,0.13)*grain;
    } else if(k==8.0) {
      vec2 q=vec2((p.x+p.z)*0.41,p.y*0.038+uTime*0.009);
      vec4 flow=texture2D(uSugar,q);
      float ribbon=pow(0.5+0.5*sin((p.x+p.z)*12.7+flow.r*4.0),5.0);
      col=base*(0.55+0.58*flow.r)+vec3(0.22,0.42,0.49)*ribbon;
      col+=sky*(0.15+0.40*rim)+shine*0.74;
    } else if(k==9.0) {
      col=base*(0.63+0.32*max(0.0,B.y)+0.13*tex.r);
      col+=vec3(0.11,0.23,0.31)*rim+0.22*pow(max(0.0,dot(R,normalize(vec3(0.2,0.9,0.4)))),28.0);
    }
  #endif
  gl_FragColor=vec4(max(col,vec3(0.0)),alpha);
  #include <fog_fragment>
  #if defined(EFFECTS) || defined(USING_SPARKLES)
    #ifdef USE_FOG
      gl_FragColor.rgb=mix(max(col,vec3(0.0)),vec3(0.0),fogFactor);
    #endif
  #endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function materialFactory(texture,sun,wall,clock) {
  return (name,defines={},transparent=false,additive=false)=>{
    const uniforms=THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
    uniforms.uTime=clock;
    uniforms.uSugar={value:texture};
    uniforms.uSun={value:sun};
    uniforms.uWall={value:wall};
    const m=new THREE.ShaderMaterial({
      name,uniforms,defines,vertexShader,fragmentShader,
      fog:true,vertexColors:true,side:THREE.DoubleSide,
      transparent,depthWrite:!transparent,
      blending:additive?THREE.AdditiveBlending:THREE.NormalBlending
    });
    if(transparent) m.forceSinglePass=true;
    return m;
  };
}

export function buildHall(root,track,quality='high') {
  const low=quality==='low';
  const high=quality==='high';
  const q=(a,b,c)=>low?a:high?c:b;
  const rng=randomStream(0x5eed1ce);
  // Kilometráž paláce (1640–1700 m) platí pro původní trať; dlouhá varianta vkládá prodloužení před palác,
  // proto se převádí funkcí extension.shift (jinak by palác stál o 330 m dál na jiném úseku silnice).
  const S=track.def?.extension?.shift||(s=>s), main=track.main;
  const road={at:(s,d,o)=>main.at(S(s),d,o),index:s=>main.index(S(s)),hw:main.hw};
  const centre=road.at(1670,0,{});
  const yaw=centre.yaw;
  const cy=cos(yaw), sy=sin(yaw);
  const hall=new THREE.Group();
  hall.name='Sugar Mountain · Aurora Crystal Palace';
  hall.position.set(centre.x,centre.y,centre.z);
  hall.rotation.y=yaw;
  root.add(hall);

  function local(p) {
    const x=p.x-centre.x, z=p.z-centre.z;
    return [x*cy-z*sy,p.y-centre.y,x*sy+z*cy];
  }
  const sample=(s,x=0)=>local(road.at(s,-x,{}));
  const frames=[];
  let floorMin=0, roofBase=0, terrainMin=0;
  let maxHW=0;
  for(let i=0;i<=30;i++) {
    const s=1640+2*i;
    const hw=road.hw[road.index(s)];
    const p=sample(s);
    const frame={s,hw,p};
    frames.push(frame);
    maxHW=max(maxHW,hw);
    floorMin=min(floorMin,p[1]);
    roofBase=max(roofBase,p[1]);
    for(const d of [-hw-1,-hw,hw,hw+1]) {
      const a=sample(s,d);
      floorMin=min(floorMin,a[1]); roofBase=max(roofBase,a[1]);
    }
    for(let x=-48;x<=48;x+=4) {
      const w=road.at(s,-x,{});
      const y=track.terrainH(w.x,w.z)-centre.y;
      if(Number.isFinite(y)) terrainMin=min(terrainMin,y);
    }
  }
  const bottom=min(floorMin,terrainMin)-4.5;
  const H=roofBase;
  const wall=maxHW+11.7;
  // At arbitrary loft stations interpolate the actual surveyed centreline.
  function frameAt(z) {
    const f=clamp((z+30)*0.5,0,30);
    const i=min(29,Math.floor(f)), t=f-i;
    const a=frames[i], b=frames[i+1];
    return {s:mix(a.s,b.s,t),hw:mix(a.hw,b.hw,t),p:lerp3(a.p,b.p,t)};
  }
  function at(z,x,y) {
    const a=sample(1670+z,x);
    return [a[0],y,a[2]];
  }
  function sideAt(z,side,offset,y) {
    const f=frameAt(z);
    return at(z,side*(f.hw+offset),y);
  }
  function floorAt(f,side,offset,h) {
    const p=sample(f.s,side*(f.hw+offset));
    return [p[0],p[1]+h,p[2]];
  }

  // Optional branch exclusion. The ribbon's sample count and index function
  // provide a bound even when it does not expose a length member.
  const exclusions=[];
  for(const b of track.branches||[]) {
    if(!b || !b.hw || !b.hw.length || typeof b.at!=='function') continue;
    const count=b.hw.length;
    const explicit=Number.isFinite(b.length)?b.length:(Number.isFinite(b.len)?b.len:null);
    const limit=explicit===null?min(50000,max(64,count*8)):explicit;
    let prev=null, prior=-1, stagnant=0;
    for(let s=0;s<=limit+0.001;s+=2) {
      const idx=b.index(s);
      if(!Number.isFinite(idx)||idx<0||idx>=count) break;
      if(explicit===null && prior>=0 && idx<prior) break;
      const w=b.at(s,0,{});
      if(!w||!Number.isFinite(w.x+w.y+w.z)) break;
      const p=local(w), hw=b.hw[idx];
      if(prev) {
        const d=sub(p,prev.p);
        const length=Math.hypot(d[0],d[2]);
        if(length<0.001) stagnant++; else stagnant=0;
        if(length>0.001 && length<15 && abs(p[0])<66 && abs(p[2])<52) {
          const r=max(hw,prev.hw)+1.25;
          exclusions.push({a:prev.p,b:p,r,dx:d[0]/length,dz:d[2]/length,length,
            lo:min(prev.p[1],p[1])+0.085,hi:max(prev.p[1],p[1])+10.05});
        }
      }
      prev={p,hw}; prior=idx;
      if(explicit===null && (stagnant>3 || (idx===count-1 && count>1))) break;
    }
  }
  const branchClip=exclusions.length?(a,b,c)=>{
    const lo=min(a[1],b[1],c[1]), hi=max(a[1],b[1],c[1]);
    for(const e of exclusions) {
      if(hi<e.lo||lo>e.hi) continue;
      const ax=a[0]-e.a[0], az=a[2]-e.a[2];
      const bx=b[0]-e.a[0], bz=b[2]-e.a[2];
      const cx=c[0]-e.a[0], cz=c[2]-e.a[2];
      const u=ax*e.dx+az*e.dz, v=bx*e.dx+bz*e.dz, w=cx*e.dx+cz*e.dz;
      if(max(u,v,w)<-0.05||min(u,v,w)>e.length+0.05) continue;
      const l=ax*e.dz-az*e.dx, m=bx*e.dz-bz*e.dx, n=cx*e.dz-cz*e.dx;
      if(min(l,m,n)>e.r||max(l,m,n)<-e.r) continue;
      return true;
    }
    return false;
  }:null;

  const shell=new Batch(low,branchClip);
  const nave=new Batch(low,branchClip);
  const trim=new Batch(low,branchClip);
  const floor=new Batch(low,branchClip);
  const glass=new Batch(false,branchClip);
  const fx=new Batch();
  const pendant=new Batch(low);
  const stars=[];
  const star=(p,r,c=C.cyan)=>{if(!low) stars.push({p,r,c});};
  const n=q(6,8,10), tube=q(3,5,6);

  // Continuous, survey-following mirror promenades and caramel kerbs.
  // The kerb spans 0.32..0.99 m outside each road edge. There is no other
  // raised geometry in the clearance strip.
  for(const side of [-1,1]) {
    for(let i=0;i<30;i++) {
      const a=frames[i], b=frames[i+1];
      const strip=(B,x0,h0,x1,h1,c,k)=>B.quad(
        floorAt(a,side,x0,h0),floorAt(b,side,x0,h0),
        floorAt(b,side,x1,h1),floorAt(a,side,x1,h1),c,k);
      const floorBands=low?[[1.23,11.8,C.blue,MIRROR]]:[
        [1.23,1.43,C.gold,GOLD],[1.43,1.74,C.cyan,NEON],
        [1.74,8.65,0x6fbce8,MIRROR],[8.65,8.82,C.gold,GOLD],
        [8.82,11.8,C.blue,MIRROR]
      ];
      for(const [l,r,c,k] of floorBands) strip(floor,l,0.045,r,0.045,c,k);
      const kerb=low?[
        [0.32,-0.16,0.32,0.55,C.cobalt,STONE],
        [0.32,0.55,0.46,0.78,C.gold,GOLD],
        [0.46,0.78,0.98,0.78,C.pale,SNOW],
        [0.98,0.78,0.98,-0.16,C.blue,STONE]
      ]:[
        [0.32,-0.24,0.32,0.14,C.deep,STONE],
        [0.32,0.14,0.32,0.23,C.gold,GOLD],
        [0.32,0.23,0.32,0.53,i%2?C.water:C.violet,ICE],
        [0.32,0.53,0.36,0.62,C.cyan,NEON],
        [0.36,0.62,0.44,0.71,C.gold,GOLD],
        [0.44,0.71,0.54,0.81,C.snow,SNOW],
        [0.54,0.81,0.84,0.81,C.snow,SNOW],
        [0.84,0.81,0.98,0.67,C.pale,SNOW],
        [0.98,0.67,0.98,-0.24,C.blue,STONE]
      ];
      for(const row of kerb) strip(nave,...row);
      if(!low) {
        const mid=frameAt(i*2-29);
        const p=floorAt(mid,side,0.336,0.39);
        const pts=[add(p,[0,0.125,0]),add(p,[0,0,0.36]),add(p,[0,-0.125,0]),add(p,[0,0,-0.36])];
        polygon(nave,pts,C.lemon,NEON);
      }
    }
    for(const f of [frames[0],frames[30]]) {
      const a=floorAt(f,side,0.32,-0.24), b=floorAt(f,side,0.98,-0.24);
      nave.quad(a,b,floorAt(f,side,0.98,0.72),floorAt(f,side,0.32,0.72),C.gold,GOLD);
    }
    for(let i=0;i<=30;i+=low?5:2) {
      const p=floorAt(frames[i],side,0.66,0.77);
      drum(nave,p,0.24,0.19,0.12,6,C.gold,GOLD);
      if(!low) ball(nave,add(p,[0,0.12,0]),[0.16,0.095,0.16],C.cyan,NEON,6,3);
    }
  }

  // Thick composite walls. The inner skin, exterior dressed stone,
  // anti-floating footing, and roof return are separately modelled.
  const vaultY=u=>H+17.1+15.4*Math.pow(max(0,1-abs(u)),0.66);
  const vaultPoint=(z,u,dy=0)=>{
    const f=frameAt(z);
    return at(z,u*(f.hw+11.7),vaultY(u)+dy);
  };
  const vaultSteps=q(8,16,24);
  for(let i=0;i<30;i++) {
    const a=frames[i], b=frames[i+1];
    const za=-30+i*2, zb=za+2;
    for(const side of [-1,1]) {
      const vert=(off,y0,y1,c,k,B)=>B.quad(
        sideAt(za,side,off,y0),sideAt(zb,side,off,y0),
        sideAt(zb,side,off,y1),sideAt(za,side,off,y1),c,k);
      vert(11.7,bottom,H+2.45,C.deep,VAULT,nave);
      vert(11.7,H+2.45,H+15.8,i%5===2?C.ice:C.water,WINDOW,nave);
      vert(11.7,H+15.8,H+17.15,C.cobalt,VAULT,nave);
      const out=15.3+0.48*cos(i*TAU/5);
      const next=15.3+0.48*cos((i+1)*TAU/5);
      const flank=(y0,y1,c,k)=>shell.quad(
        sideAt(za,side,out,y0),sideAt(zb,side,next,y0),
        sideAt(zb,side,next,y1),sideAt(za,side,out,y1),c,k);
      flank(bottom,H+3.3,C.deep,STONE);
      flank(H+3.3,H+27.4,i%5<2?C.water:C.blue,STONE);
      flank(H+27.4,H+35.2,C.violet,ICE);
      shell.quad(sideAt(za,side,out,H+35.2),sideAt(zb,side,next,H+35.2),
        sideAt(zb,side,11.65,H+35.8),sideAt(za,side,11.65,H+35.8),C.snow,SNOW);
      if(!low) {
        for(const [y,th,c,k] of [[2.18,0.26,C.gold,GOLD],[15.53,0.28,C.pale,ICE],[16.1,0.17,C.gold,GOLD]]) {
          vert(11.63,H+y,H+y+th,c,k,nave);
        }
      }
    }
    for(let j=0;j<vaultSteps;j++) {
      const u=j*2/vaultSteps-1, v=(j+1)*2/vaultSteps-1;
      const c=blend(C.night,C.blue,0.23+0.26*(1-abs(u))+0.065*cos(i*PI/2));
      nave.quad(vaultPoint(za,u),vaultPoint(zb,u),vaultPoint(zb,v),vaultPoint(za,v),c,VAULT);
    }
    // A continuous snow-covered exterior roof, independent of the vault.
    const roof=(z,u)=>at(z,u*(frameAt(z).hw+11.7),H+35.8+1.6*(1-abs(u)));
    for(const side of [-1,1]) shell.quad(roof(za,0),roof(zb,0),roof(zb,side),roof(za,side),C.pale,SNOW);
  }

  // Seven transverse arches, fluted columns and icing-carved capitals.
  for(let station=0;station<=6;station++) {
    const z=station*10-30;
    const rib=[];
    for(let j=0;j<=vaultSteps;j++) rib.push(vaultPoint(z,j*2/vaultSteps-1,-0.28));
    pipe(nave,rib,0.53,C.ice,PILLAR,tube);
    if(!low) {
      pipe(trim,rib.map(p=>add(p,[0,-0.33,0])),0.135,C.gold,GOLD,5);
      for(const side of [-1,1]) {
        pipe(trim,rib.map(p=>add(p,[0,-0.02,side*0.41])),0.16,C.cyan,NEON,4);
      }
    }
    for(const side of [-1,1]) {
      const o=sideAt(z,side,10.25,0);
      const base=[o[0],H,o[2]];
      const rows=[
        [bottom-H,2.48,C.deep,STONE],[0.26,2.48,C.pale,SNOW],
        [0.66,2.38,C.gold,GOLD],[0.96,2.13,C.cobalt,STONE],
        [1.69,2.06,C.gold,GOLD],[1.97,1.68,C.ice,PILLAR],
        [3.10,1.49,C.blue,PILLAR],[12.65,1.36,C.ice,PILLAR],
        [14.83,1.69,C.lilac,PILLAR],[15.30,2.1,C.gold,GOLD],
        [15.65,2.26,C.pale,SNOW],[16.55,2.54,C.ice,PILLAR],
        [17.50,2.57,C.ice,PILLAR]
      ];
      lathe(nave,base,rows,n,PI/n);
      if(!low) {
        for(let j=0;j<6;j++) {
          const a=j*TAU/6;
          const dx=cos(a)*1.36, dz=sin(a)*1.36;
          const points=[];
          for(let l=0;l<=5;l++) {
            const t=l/5, b=a+0.24*sin(t*PI);
            points.push(add(base,[1.41*cos(b),2.02+12.84*t,1.41*sin(b)]));
          }
          pipe(trim,points,0.115,j%2?C.cyan:C.pale,j%2?NEON:PILLAR,4);
          const top=add(base,[dx*1.36,15.8,dz*1.36]);
          spike(trim,top,0.65+rng()*1.25,0.18,C.pale,5);
        }
        for(const y of [2.2,3.08,12.76,14.69]) hoop(trim,add(base,[0,y,0]),y<4?1.56:1.49,0.105,C.gold,GOLD,10,1,4);
      }
      // Warm suspended sconces, sitting in front of the ice piers.
      const lamp=add(base,[-side*2.08,7.35,0]);
      pipe(trim,[add(base,[-side*1.18,6.08,0]),add(lamp,[0,-0.88,0]),lamp],0.16,C.gold,GOLD,tube);
      lathe(trim,lamp,[[-1.0,0.08,C.gold,GOLD],[-0.65,0.58,C.gold,GOLD],[-0.48,0.6,C.lemon,FIRE],[0.54,0.51,C.gold,GOLD],[0.73,0.61,C.gold,GOLD],[1.07,0.08,C.gold,GOLD]],6);
      if(!low) {
        for(let j=0;j<6;j++) {
          const a=j*TAU/6;
          pipe(trim,[ringPoint(add(lamp,[0,-0.52,0]),0.59,a),ringPoint(add(lamp,[0,0.6,0]),0.52,a)],0.045,C.brass,GOLD,3);
        }
        const h=add(lamp,[-side*0.34,0,0]);
        fx.quad(add(h,[0,-2.7,-2.7]),add(h,[0,-2.7,2.7]),add(h,[0,2.7,2.7]),add(h,[0,2.7,-2.7]),C.warm,HALO);
        star(add(lamp,[-side*0.4,0.15,0]),0.54,C.lemon);
      }
    }
  }

  // Pointed longitudinal arcades, window tracery and paired diagonal vault ribs.
  for(let bay=0;bay<6;bay++) {
    const z0=-30+bay*10, z1=z0+10, zc=z0+5;
    for(const side of [-1,1]) {
      const arch=[];
      const steps=q(6,12,16);
      for(let j=0;j<=steps;j++) {
        const t=j/steps, u=abs(2*t-1);
        arch.push(sideAt(mix(z0,z1,t),side,9.99,H+12.15+6.83*Math.pow(1-u,0.69)));
      }
      pipe(nave,arch,0.44,C.pale,PILLAR,tube);
      if(!low) {
        pipe(trim,arch.map(p=>add(p,[-side*0.32,-0.11,0])),0.115,C.gold,GOLD,4);
        for(let dir of [-1,1]) {
          const path=[];
          for(let j=0;j<=10;j++) {
            const t=j/10;
            const u=side*(1-t);
            const z=zc+dir*5*(1-t);
            path.push(vaultPoint(z,u,-0.18));
          }
          pipe(trim,path,0.24,C.lilac,PILLAR,5);
        }
        // Stained sugar pane: the creature is behind a thin reflective skin.
        const window=[];
        for(let j=0;j<=12;j++) {
          const t=j/12;
          window.push(sideAt(zc-3.86+7.72*t,side,11.53,H+11.6+3.7*Math.pow(1-abs(2*t-1),0.7)));
        }
        window.unshift(sideAt(zc-3.86,side,11.53,H+2.6));
        window.push(sideAt(zc+3.86,side,11.53,H+2.6));
        pipe(trim,window,0.15,C.gold,GOLD,5,true);
        const w0=sideAt(zc-3.70,side,9.44,H+2.7);
        const w1=sideAt(zc+3.70,side,9.44,H+2.7);
        const w2=sideAt(zc+3.70,side,9.44,H+12.05);
        const w3=sideAt(zc-3.70,side,9.44,H+12.05);
        glass.quad(w0,w1,w2,w3,C.ice,GLASS);
        const top=sideAt(zc,side,11.36,H+13.25);
        hoop(trim,top,1.04,0.095,C.gold,GOLD,10,0,4);
        hoop(trim,top,0.77,0.074,C.cyan,NEON,10,0,4);
        for(let j=0;j<6;j++) {
          const a=j*TAU/6;
          pipe(trim,[top,add(top,[0,0.88*cos(a),0.88*sin(a)])],0.053,C.pale,ICE,3);
        }
        // A little snowflake rosette at the base of each window.
        for(let j=0;j<7;j++) {
          const p=sideAt(zc-3.3+1.1*j,side,10.82,H+2.42);
          ball(trim,p,[0.48,0.29+rng()*0.23,0.75],C.snow,SNOW,6,3);
        }
      }
    }
    if(!low) {
      const keystone=vaultPoint(zc,0,-0.7);
      drum(trim,keystone,1.12,1.42,0.57,10,C.gold,GOLD);
      ball(trim,add(keystone,[0,-0.16,0]),[0.81,0.56,0.81],C.mint,NEON,8,4);
    }
  }

  // Frozen confectionery friends. Local coordinates are depth toward the
  // driver, height and along-window distance. Each is a small 3D sculpture.
  function creature(side,z,type) {
    const origin=sideAt(z,side,10.87,H+6.85);
    const P=(d,y,x)=>add(origin,[-side*d,y,x]);
    const orb=(d,y,x,r,c)=>ball(trim,P(d,y,x),r,c,SWEET,q(5,7,9),q(3,4,5));
    const eye=(y,x)=>{
      orb(0.69,y,x,[0.13,0.235,0.18],C.ink);
      if(!low) orb(0.81,y+0.07,x-0.035,[0.055,0.068,0.053],C.snow);
    };
    const body=type===0?C.water:type===1?C.lilac:C.mint;
    if(type===0) {
      // A blue penguin with a raspberry scarf and sherbet feet.
      orb(0,-0.56,0,[0.62,2.15,1.48],C.blue);
      orb(0.42,-0.86,0,[0.35,1.56,1.09],C.cream);
      orb(0,1.24,0,[0.65,1.47,1.51],body);
      for(const s of [-1,1]) {
        orb(0.39,1.32,s*0.58,[0.31,0.76,0.63],C.snow);
        eye(1.41,s*0.52);
        orb(0,-0.45,s*1.48,[0.34,1.18,0.43],C.blue);
        orb(0.18,-2.41,s*0.76,[0.45,0.34,0.66],C.peach);
      }
      orb(0.75,0.91,0,[0.26,0.25,0.39],C.gold);
      orb(0.24,0.29,0,[0.57,0.3,1.53],C.rose);
      if(!low) orb(0.53,-0.25,0.97,[0.18,0.73,0.27],C.rose);
    } else if(type===1) {
      // Marshmallow hare with long sugar ears.
      for(const s of [-1,1]) {
        orb(0,2.31,s*0.67,[0.44,1.54,0.53],C.lilac);
        orb(0.34,2.39,s*0.67,[0.19,1.03,0.25],C.pink);
        orb(0,-2.01,s*0.83,[0.5,0.52,0.66],C.pale);
      }
      orb(0,-0.83,0,[0.62,1.71,1.29],C.lilac);
      orb(0.43,-0.88,0,[0.27,1.12,0.86],C.cream);
      orb(0,0.89,0,[0.7,1.34,1.57],C.pearl);
      for(const s of [-1,1]) {
        eye(1.02,s*0.57);
        orb(0.59,0.52,s*0.48,[0.18,0.33,0.45],C.cream);
      }
      orb(0.79,0.70,0,[0.115,0.17,0.23],C.rose);
      orb(0.1,-0.04,-1.46,[0.35,0.71,0.37],body);
      orb(0.1,-0.04,1.46,[0.35,0.71,0.37],body);
    } else {
      // A smiling mint whale with a three-bead fountain.
      orb(0,0,0,[0.65,1.68,2.31],C.mint);
      orb(0.44,-0.47,-0.13,[0.31,0.94,1.79],C.cream);
      for(const s of [-1,1]) eye(0.32,s*0.92);
      orb(0,0.46,2.29,[0.35,0.74,0.68],C.ice);
      orb(0,1.17,2.7,[0.29,0.74,0.4],C.water);
      orb(0,-0.87,2.69,[0.29,0.72,0.41],C.water);
      for(let j=-1;j<=1;j++) {
        const f=abs(j);
        orb(0,2.64-0.3*f,j*0.62,[0.23,0.47,0.24],C.ice);
      }
      if(!low) {
        const smile=[];
        for(let j=0;j<=6;j++) {
          const x=j/3-1;
          smile.push(P(0.79,-0.55+0.29*x*x,0.68*x));
        }
        pipe(trim,smile,0.054,C.ink,SWEET,4);
      }
    }
    if(!low) {
      for(let j=0;j<9;j++) {
        const a=rng()*TAU;
        const p=P(0.11,3.0*cos(a),3.07*sin(a));
        const r=0.065+0.12*rng();
        ball(trim,p,r,C.cyan,NEON,5,3);
      }
    }
  }
  for(const side of [-1,1]) for(let bay=0;bay<6;bay++) {
    if(!low||bay%2===(side>0?0:1)) creature(side,-25+bay*10,(bay+(side>0?1:0))%3);
  }

  // Both portals have real tympana. A full-width, high arch leaves a clear
  // view through the palace while the rose window reads from far away.
  for(const end of [-1,1]) {
    const z=end*30;
    const face=(x,y,d=0)=>at(z,x,H+y).map((v,i)=>i===2?v+end*d:v);
    const span=frameAt(z).hw+11.7;
    const archY=u=>14.8+10.8*Math.pow(max(0,1-abs(u)),0.68);
    const arch=[];
    const seg=q(12,24,32);
    for(let j=0;j<=seg;j++) {
      const u=j*2/seg-1;
      arch.push(face(u*span,archY(u),0.42));
      if(j===seg) continue;
      const v=(j+1)*2/seg-1;
      const a=face(u*span,archY(u),0.1), b=face(v*span,archY(v),0.1);
      const d=face(u*span,35.82+1.58*(1-abs(u)),0.1);
      const c=face(v*span,35.82+1.58*(1-abs(v)),0.1);
      shell.quad(a,b,c,d,j%2?C.blue:C.deep,STONE);
      const aa=face(u*span,archY(u),-0.85), bb=face(v*span,archY(v),-0.85);
      nave.quad(aa,bb,face(v*span,35.8,-0.85),face(u*span,35.8,-0.85),C.cobalt,VAULT);
      shell.quad(a,b,bb,aa,C.pale,ICE);
    }
    pipe(shell,arch,0.69,C.pale,ICE,tube);
    pipe(trim,arch.map(p=>add(p,[0,0.13,end*0.51])),0.185,C.gold,GOLD,tube);
    if(!low) pipe(trim,arch.map(p=>add(p,[0,-0.4,end*0.28])),0.12,C.cyan,NEON,5);
    for(const side of [-1,1]) {
      const inner=side*span, outer=side*(frameAt(z).hw+15.78);
      shell.quad(face(inner,bottom-H),face(outer,bottom-H),face(outer,35.3),face(inner,35.8),C.water,STONE);
      const corner=face(side*(span+0.85),0,-1.7);
      lathe(shell,corner,[[bottom-H,2.65,C.deep,STONE],[2.2,2.65,C.gold,GOLD],[2.5,2.4,C.water,ICE],[23.4,2.18,C.pale,SNOW],[24.1,2.45,C.violet,ICE],[33.7,1.15,C.gold,GOLD],[34.2,1.12,C.ice,ICE],[42.5,0,C.ice,ICE]],q(6,8,10),PI/8);
      if(!low) {
        for(let j=0;j<8;j++) {
          const t=(j+0.45)/8;
          const x=side*span*(0.14+0.8*t);
          const y=archY(x/span)-0.24;
          spike(trim,face(x,y,0.52),1.1+rng()*2.6,0.18+rng()*0.22,C.cyan,5);
        }
      }
    }
    const rose=face(0,31.05,0.56);
    const rr=4.58;
    const petals=q(8,12,16);
    for(let j=0;j<petals;j++) {
      const a=j*TAU/petals, b=(j+1)*TAU/petals;
      const p=t=>add(rose,[rr*cos(t),rr*sin(t),0]);
      const mid=add(rose,[2.8*cos((a+b)*0.5),2.8*sin((a+b)*0.5),end*0.25]);
      shell.tri(rose,p(a),mid,j%2?C.mint:C.lilac,NEON);
      shell.tri(rose,mid,p(b),j%2?C.ice:C.violet,WINDOW);
      shell.tri(p(a),p(b),mid,C.water,ICE);
      pipe(trim,[rose,p(a)],0.095,C.gold,GOLD,4);
      if(!low) {
        const loop=[];
        for(let m=0;m<10;m++) {
          const t=m*TAU/10, angle=(a+b)*0.5;
          const r=2.69+1.58*cos(t), v=0.56*sin(t);
          loop.push(add(rose,[r*cos(angle)-v*sin(angle),r*sin(angle)+v*cos(angle),end*0.32]));
        }
        pipe(trim,loop,0.064,C.pale,ICE,4,true);
      }
    }
    hoop(trim,rose,rr,0.27,C.gold,GOLD,petals*2,2,tube);
    hoop(trim,rose,rr+0.48,0.22,C.snow,SNOW,petals*2,2,tube);
    ball(trim,add(rose,[0,0,end*0.32]),[0.97,0.97,0.47],C.lemon,FIRE,n,5);
    star(add(rose,[0,0,end*0.88]),1.25,C.lemon);
  }

  // Exterior crystal growth. A cut jewel is deliberately asymmetric: the
  // waist, termination and crown are not scaled copies of one another.
  function crystal(o,r,h,co,leanX=0,leanZ=0,facets=n,cap=true) {
    const rot=rng()*TAU;
    const rows=[
      [0,r*0.86,C.deep,ICE],
      [h*0.13,r,co,ICE,leanX*0.09,leanZ*0.09],
      [h*0.61,r*0.91,blend(co,C.cyan,0.18),ICE,leanX*0.55,leanZ*0.55],
      [h*0.77,r*0.73,blend(co,C.lilac,0.27),ICE,leanX*0.74,leanZ*0.74],
      [h*0.92,r*0.31,C.pale,ICE,leanX*0.94,leanZ*0.94],
      [h,0,C.pale,ICE,leanX,leanZ]
    ];
    lathe(shell,o,rows,facets,rot,false);
    if(cap) {
      const base=add(o,[leanX*0.61,h*0.655,leanZ*0.61]);
      lathe(shell,base,[[0,r*0.902,C.snow,SNOW],[0.42,r*0.929,C.pale,SNOW],[0.88,r*0.846,C.snow,SNOW]],facets,rot,false);
      if(!low) {
        for(let j=0;j<facets;j+=2) {
          const a=rot+j*TAU/facets;
          const p=ringPoint(add(base,[0,0.05,0]),r*0.89,a);
          spike(trim,p,0.8+rng()*min(3.9,h*0.15),min(0.38,r*0.15),C.pale,5);
        }
      }
    }
    if(!low) {
      const a=rot+TAU/facets;
      const path=rows.slice(1).map(row=>add(o,[(row[4]||0)+row[1]*cos(a),row[0],(row[5]||0)+row[1]*sin(a)]));
      pipe(trim,path,min(0.11,r*0.035),C.cyan,NEON,4);
      star(add(o,[leanX,h,leanZ]),min(1.3,r*0.38),C.cyan);
    }
  }

  // Giant central crown, borne by the closed roof and its raised drum.
  const crown=[0,H+35.2,0];
  lathe(shell,crown,[[0,11.85,C.deep,STONE],[1.15,12.2,C.gold,GOLD],[1.67,11.64,C.blue,ICE],[5.06,9.85,C.pale,SNOW],[5.77,10.2,C.gold,GOLD],[6.01,9.91,C.violet,ICE]],q(8,12,16),PI/12);
  crystal([0,H+38.4,0],7.85,49.2,C.water,1.65,-0.85,q(7,9,11));
  for(let j=0;j<8;j++) {
    const a=j*TAU/8+PI/8;
    const r=10.2;
    crystal([r*cos(a),H+35.6,r*sin(a)],3.35+rng()*1.35,23.8+rng()*12.0,j%2?C.violet:C.ice,2.1*cos(a),2.1*sin(a),q(5,7,8));
  }
  for(const z of [-21.2,21.2]) {
    crystal([0,H+35,z],5.3,25.6,C.ice,0.7,z>0?1.2:-1.2,q(6,8,9));
    for(const side of [-1,1]) crystal([side*9.8,H+34.8,z],3.8,19.3,C.lilac,side*1.9,0,q(5,7,8));
  }

  // Snow-globe lantern domes. Opaque mineral backs give a strong silhouette;
  // a second set of thin meridians picks out the blown-sugar construction.
  function dome(o,r,h) {
    const sides=q(8,12,16), levels=q(4,7,9);
    const rows=[];
    for(let i=0;i<=levels;i++) {
      const a=i/levels*PI*0.5;
      rows.push([h*sin(a),r*cos(a),i%2?C.ice:C.lilac,ICE]);
    }
    lathe(shell,o,rows,sides,0,false);
    hoop(trim,o,r,0.24,C.gold,GOLD,sides,1,tube);
    for(let j=0;j<sides;j+=low?2:1) {
      const a=j*TAU/sides;
      const path=[];
      for(let i=0;i<=levels;i++) {
        const b=i/levels*PI*0.5;
        path.push(add(o,[(r+0.08)*cos(b)*cos(a),(h+0.08)*sin(b),(r+0.08)*cos(b)*sin(a)]));
      }
      pipe(trim,path,0.105,j%2?C.gold:C.cyan,j%2?GOLD:NEON,q(3,4,5));
    }
    const top=add(o,[0,h,0]);
    ball(trim,top,0.78,C.gold,GOLD,n,4);
    crystal(add(top,[0,0.35,0]),0.76,4.85,C.mint,0,0,6,false);
  }

  for(const side of [-1,1]) {
    for(const z of [-21.0,0,21.0]) {
      const middle=z===0;
      const x=side*(middle?28.3:26.4);
      const r=middle?8.8:8.15;
      const h=middle?39.4:32.7;
      const o=[x,H,z];
      const sides=q(8,12,16);
      const rows=[
        [bottom-H,r*1.09,C.deep,STONE],[1.35,r*1.09,C.blue,STONE],
        [2.46,r*1.07,C.gold,GOLD],[2.84,r*1.01,C.water,STONE],
        [h*0.48,r*0.97,C.blue,ICE],[h*0.74,r*0.925,C.violet,STONE],
        [h-2.44,r*0.96,C.pale,SNOW],[h-1.78,r*1.035,C.gold,GOLD],
        [h-1.34,r*1.04,C.ice,ICE],[h-0.52,r*1.04,C.snow,SNOW],
        [h,r*0.97,C.snow,SNOW]
      ];
      lathe(shell,o,rows,sides,PI/sides);
      for(let j=0;j<sides;j++) {
        const a=(j+0.5)*TAU/sides;
        const p=ringPoint(o,r*0.982,a);
        const q0=add(p,[0,3.0,0]), q1=add(p,[0,h-2.1,0]);
        pipe(shell,[q0,q1],0.32,j%3?C.pale:C.gold,j%3?ICE:GOLD,tube);
        if(!low) {
          spike(trim,add(q1,[0,1.65,0]),1.2+rng()*4.4,0.27+rng()*0.27,C.cyan,5);
          const a0=a-0.15, a1=a+0.15;
          const level=H+h*0.55;
          const pp=(t,y)=>ringPoint([x,y,z],r*0.993,t);
          const points=[pp(a0,level-4.3),pp(a1,level-4.3),pp(a1,level+2.7),pp(a,level+4.65),pp(a0,level+2.7)];
          polygon(shell,points,j%2?C.cyan:C.lilac,WINDOW);
          pipe(trim,points,0.106,C.gold,GOLD,4,true);
        }
      }
      if(middle) {
        crystal([x,H+h-0.4,z],6.65,31.7,C.violet,side*1.2,0,q(6,8,10));
        for(const a of [-1,1]) crystal([x+side*4.5,H+h-2,z+a*4.2],2.73,20.5,C.ice,side*1.4,a*1.9,6);
      } else dome([x,H+h,z],r*0.87,8.9);
      // Glaze frozen while spilling over a cornice. The undulating strips
      // have their own moving mineral striations, not a flat blue plane.
      const strips=q(3,6,9);
      for(let j=0;j<strips;j++) {
        const t=(j+0.5)/strips;
        const a=(side>0?0:PI)+(t-0.5)*1.48;
        const width=0.86+0.41*rng();
        const height=h-2.0-rng()*6.5;
        const path=[];
        const steps=q(4,7,10);
        for(let l=0;l<=steps;l++) {
          const u=l/steps;
          const rr=r*(1.03+0.08*u)+0.19*sin(u*9.0+j);
          path.push([x+rr*cos(a),H+h-1.3-height*u,z+rr*sin(a)]);
        }
        for(let l=0;l<steps;l++) {
          const d=[-sin(a)*width*0.5,0,cos(a)*width*0.5];
          shell.quad(sub(path[l],d),add(path[l],d),add(path[l+1],d),sub(path[l+1],d),j%2?C.ice:C.water,FALL);
        }
        if(!low) {
          pipe(trim,path,0.105,C.pale,ICE,4);
          spike(trim,path[steps],1.65+rng()*2.8,0.38,C.ice,6);
        }
      }
    }
    // Outlying crystal teeth break up the snowline, with individually
    // varying heights and a buried foot on all six faces.
    for(let j=0;j<9;j++) {
      const z=-25.6+j*6.4;
      const r=2.45+rng()*2.58;
      const x=side*(37.5+rng()*4.9);
      const h=15.6+rng()*21.8+(j===4?12:0);
      crystal([x,bottom,z],r,h-bottom+H,j%3===0?C.lilac:j%3===1?C.ice:C.water,side*(0.4+rng()*1.7),rng()*1.6-0.8,q(5,6,8));
      if(!low) {
        const offset=side*(2.1+rng()*1.4);
        crystal([x+offset,bottom,z+0.65],1.35+rng()*1.45,11.8+rng()*12.5-bottom+H,C.ice,side*1.1,0,5,false);
      }
    }
  }

  // A second longitudinal ridge and thin illuminated lines draw the eye
  // towards the exit, well above the chase camera's clearance envelope.
  for(const u of low?[0]:[-0.69,-0.35,0,0.35,0.69]) {
    const path=[];
    for(let i=0;i<=30;i++) path.push(vaultPoint(-30+2*i,u,-0.23));
    pipe(trim,path,u===0?0.34:0.115,u===0?C.gold:C.cyan,u===0?GOLD:NEON,tube);
  }

  // One instanced, articulated chandelier mesh, six independently phased
  // installations. Its lowest cut tip is over 18 m above road datum.
  const chainLen=5.7;
  drum(pendant,[0,-chainLen,0],0.105,0.105,chainLen,5,C.gold,GOLD,false,false);
  for(let i=0;i<(low?3:7);i++) {
    const y=-0.53-i*(low?1.58:0.73);
    ball(pendant,[0,y,0],0.18,C.pale,ICE,5,3);
  }
  lathe(pendant,[0,-chainLen,0],[[0,0.18,C.gold,GOLD],[-0.62,1.27,C.pale,ICE],[-1.2,1.67,C.gold,GOLD],[-1.47,1.59,C.lilac,ICE],[-2.36,0.74,C.lemon,FIRE],[-2.85,0.38,C.ice,ICE],[-4.25,0,C.cyan,ICE]],q(6,10,12));
  hoop(pendant,[0,-chainLen-1.21,0],2.38,0.14,C.gold,GOLD,q(8,12,16),1,tube);
  const arms=q(6,10,12);
  for(let j=0;j<arms;j++) {
    const a=j*TAU/arms;
    const end=ringPoint([0,-chainLen-1.22,0],2.38,a);
    const elbow=ringPoint([0,-chainLen-0.53,0],1.77,a);
    pipe(pendant,[[0,-chainLen+0.32,0],elbow,end],0.102,C.gold,GOLD,tube);
    const l=1.2+1.3*(0.5+0.5*cos(j*2.4));
    spike(pendant,end,l,0.31,j%2?C.cyan:C.lilac,6);
    ball(pendant,add(end,[0,0.18,0]),0.245,j%2?C.lemon:C.mint,j%2?FIRE:NEON,6,3);
  }
  const pendantOrigins=[];
  for(let j=0;j<6;j++) {
    const z=-25+10*j;
    const p=vaultPoint(z,0,-0.94);
    pendantOrigins.push(p);
    if(!low) {
      for(let i=0;i<5;i++) {
        const a=TAU*i/5;
        star(add(p,[2.35*cos(a),-7.05,2.35*sin(a)]),0.37,i%2?C.lemon:C.cyan);
      }
    }
  }

  // Multi-layer aurora curtains. Low quality uses a narrow opaque ribbon
  // with baked colours; no alpha blending or custom shader is used there.
  const ribbonCount=q(1,2,3);
  for(let layer=0;layer<ribbonCount;layer++) {
    const steps=q(26,50,76);
    const B=low?trim:fx;
    const point=(t,v)=>{
      const z=-29.6+59.2*t;
      const x=(layer-0.8)*3.45+4.15*sin(t*TAU*1.31+layer*1.52)+1.8*sin(t*TAU*2.4);
      const y=H+24.1+1.45*sin(t*TAU*1.8+layer)+v*(low?0.76:4.25+0.8*sin(t*13.0));
      return at(z,x+v*0.85,y);
    };
    for(let j=0;j<steps;j++) {
      const t=j/steps,u=(j+1)/steps;
      const c=blend(C.mint,C.lilac,0.5+0.5*sin(t*12+layer));
      B.quad(point(t,0),point(u,0),point(u,1),point(t,1),c,AURORA,[[t,0],[u,0],[u,1],[t,1]]);
    }
  }
  if(!low) {
    // Pale shafts run inward from clerestory windows. No volumetric raymarch.
    for(const side of [-1,1]) for(let j=0;j<6;j++) {
      const z=-25+j*10;
      const top=sideAt(z,side,10.8,H+15.7);
      const foot=at(z+1.6,side*10.9,H+1.32);
      const topV=[0,0,1.65], footV=[0,0,3.28];
      fx.quad(sub(top,topV),add(top,topV),add(foot,footV),sub(foot,footV),j%2?C.cyan:C.lilac,SHAFT);
    }
    const count=high?255:125;
    for(let i=0;i<count;i++) {
      const z=-29+rng()*58;
      const x=(rng()*2-1)*17.5;
      const y=H+3.3+rng()*21.4;
      star(at(z,x,y),0.105+rng()*0.24,i%7===0?C.lemon:i%3?C.cyan:C.lilac);
    }
  }

  // Keep all merged vertices inside the end planes of the 64 m parcel.
  // This also trims footings and end-cap mouldings on slightly curved sites.
  const parcelA=sample(1638), parcelB=sample(1702);
  const minZ=min(parcelA[2],parcelB[2])+0.018;
  const maxZ=max(parcelA[2],parcelB[2])-0.018;
  const batches=[shell,nave,trim,floor,glass,fx];
  for(const b of batches) {
    for(let i=0;i<b.p.length;i+=3) {
      b.p[i]=clamp(b.p[i],-49.92,49.92);
      b.p[i+2]=clamp(b.p[i+2],minZ,maxZ);
    }
  }

  const clock={value:0};
  const texture=low?null:makeSugarTexture(high?256:128);
  const sunWorld=new THREE.Vector3(0.53,0.69,0.28).normalize();
  const sun=new THREE.Vector3(sunWorld.x*cy-sunWorld.z*sy,sunWorld.y,sunWorld.x*sy+sunWorld.z*cy);
  const make=materialFactory(texture,sun,wall,clock);
  const basic=name=>new THREE.MeshBasicMaterial({name,vertexColors:true,side:THREE.DoubleSide,fog:true});
  const solid=low?basic('Palace · baked sugar facets'):make('Palace · mineral and confection atlas');
  const paving=low?basic('Palace · baked mirror promenade'):make('Palace · frost mirror');
  paving.polygonOffset=true;
  paving.polygonOffsetFactor=-1;
  paving.polygonOffsetUnits=-1;
  const stats={drawCalls:0,triangles:0,quality};
  function install(mesh,name,order=0) {
    mesh.name=name;
    mesh.castShadow=false;
    mesh.receiveShadow=false;
    mesh.renderOrder=order;
    hall.add(mesh);
    stats.drawCalls++;
    stats.triangles+=mesh.geometry.getAttribute('position').count/3*(mesh.isInstancedMesh?mesh.count:1);
    return mesh;
  }
  function merged(B,m,name,order=0) {
    if(!B.p.length) return null;
    return install(new THREE.Mesh(B.geometry(),m),name,order);
  }
  merged(shell,solid,'01 · Crown, portals, towers and frozen cascades');
  merged(nave,solid,'02 · Vault, structural piers, walls and kerbs');
  merged(trim,solid,'03 · Piping, goldwork, lanterns and candy dioramas');
  merged(floor,paving,'04 · Surveyed frost mirror borders');

  const pendMat=low?solid:make('Palace · articulated lantern glass',{PENDANTS:1});
  const pendMesh=new THREE.InstancedMesh(pendant.geometry(),pendMat,pendantOrigins.length);
  const matrix=new THREE.Matrix4();
  for(let i=0;i<pendantOrigins.length;i++) {
    const p=pendantOrigins[i];
    pendMesh.setMatrixAt(i,matrix.makeTranslation(p[0],p[1],p[2]));
  }
  pendMesh.instanceMatrix.needsUpdate=true;
  pendMesh.computeBoundingSphere();
  if(pendMesh.boundingSphere) pendMesh.boundingSphere.radius+=1.0;
  install(pendMesh,'05 · Six swaying icicle chandeliers');

  if(!low) {
    merged(glass,make('Palace · thin blown sugar',{},true),'06 · Diorama glazing',2);
    merged(fx,make('Palace · aurora and lantern mist',{EFFECTS:1},true,true),'07 · Aurora curtains and blue light shafts',3);
    const B=new Batch();
    B.quad([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],white,SPARK);
    const m=make('Palace · star glints',{USING_SPARKLES:1},true,true);
    const spr=new THREE.InstancedMesh(B.geometry(),m,stars.length);
    const c=new THREE.Color();
    for(let i=0;i<stars.length;i++) {
      const s=stars[i];
      matrix.makeScale(s.r,s.r,s.r);
      matrix.setPosition(s.p[0],s.p[1],clamp(s.p[2],minZ+0.4,maxZ-0.4));
      spr.setMatrixAt(i,matrix);
      const rgb=colour(s.c);
      spr.setColorAt(i,c.setRGB(rgb[0],rgb[1],rgb[2]));
    }
    spr.instanceMatrix.needsUpdate=true;
    if(spr.instanceColor) spr.instanceColor.needsUpdate=true;
    spr.computeBoundingSphere();
    if(spr.boundingSphere) spr.boundingSphere.radius+=1.5;
    install(spr,'08 · Mineral glints and floating sugar dust',4);
  }
  hall.userData.palaceStats=stats;
  hall.userData.palaceSurvey={start:1640,end:1700,centre:1670,maxHalfWidth:maxHW,foundationY:bottom,apexY:H+87.6};

  const rotation=new THREE.Quaternion();
  const euler=new THREE.Euler();
  const position=new THREE.Vector3();
  const unit=new THREE.Vector3(1,1,1);
  function animate(t) {
    clock.value=t;
    // On the inexpensive path the same instancing is retained, but the six
    // small CPU matrix updates replace the custom vertex animation shader.
    if(low) {
      for(let i=0;i<pendantOrigins.length;i++) {
        const p=pendantOrigins[i];
        const phase=p[2]*0.38;
        euler.set(0.027*cos(t*0.73+phase),0,0.052*sin(t*0.92+phase));
        rotation.setFromEuler(euler);
        matrix.compose(position.set(p[0],p[1],p[2]),rotation,unit);
        pendMesh.setMatrixAt(i,matrix);
      }
      pendMesh.instanceMatrix.needsUpdate=true;
    }
  }
  animate(0);
  return animate;
}
