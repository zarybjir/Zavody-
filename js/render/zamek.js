import * as THREE from 'three';

// Gingerbread Town — the Palace of the Sugar Star.
// All dimensions below are metres in the road's tangent frame.
const PI = Math.PI, TAU = 2 * PI;
const sin = Math.sin, cos = Math.cos;
const mix = (a,b,t) => a + (b-a)*t;
const clamp = (x,a,b) => Math.max(a,Math.min(b,x));

const C = {
  biscuit:0xb5651d, toast:0x8a4a22, honey:0xd9954e, caramel:0xc47a36,
  cocoa:0x6e341e, chocolate:0x482034, shadow:0x30192b, plum:0x542546,
  cream:0xfff1ce, sugar:0xfffcf6, vanilla:0xffda93, gold:0xffb930,
  lemon:0xffe95d, rose:0xf13972, berry:0xb51e50, pink:0xff8caf,
  mint:0x65e6ba, teal:0x168c9b, ice:0x8eeeff, blue:0x4299e6,
  violet:0x9258d9, amber:0xff9c39, red:0xcb2547, wine:0x861b43
};
const SWEETS = [C.rose,C.mint,C.lemon,C.blue,C.pink,C.violet];
const GLASS = [C.ice,C.rose,C.lemon,C.mint,C.pink,C.violet];
const colors = new Map();
function rgb(c) {
  if (!colors.has(c)) colors.set(c,new THREE.Color(c));
  return colors.get(c);
}
function hash(i) {
  let x = Math.imul(i|0,0x45d9f3b);
  x = Math.imul(x^(x>>>16),0x45d9f3b);
  return ((x^(x>>>16))>>>0)/4294967296;
}
const add = (a,b) => [a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul = (a,k) => [a[0]*k,a[1]*k,a[2]*k];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit = a => mul(a,1/(Math.hypot(...a)||1));
const lerp3 = (a,b,t) => add(a,mul(sub(b,a),t));
const Y = [0,1,0];
const UV0 = [0,0];

// Surface IDs: biscuit, hall, luminous sugar, glass, tiles, runner,
// wind cloth, light volume, roof fondant, vaulted ceiling, polished gold.
const EXT=0, HALL=1, LIGHT=2, WINDOW=3, TILE=4, CARPET=5;
const FLAG=6, RAY=7, ROOF=8, VAULT=9, METAL=10;

// A non-indexed triangle writer. Geometry is baked directly into the final
// coordinate system; no temporary Object3Ds or geometry clones per ornament.
class Batch {
  constructor(low=false,kind=0) {
    this.p=[]; this.c=[]; this.d=[]; this.low=low; this.kind=kind;
  }
  vertex(p,c,m,uv=UV0,shade=1) {
    const k=rgb(c);
    if(this.low) {
      if(m===HALL || m===VAULT) {
        shade *= (m===VAULT ? .47 : .61) + .08*sin(p[2]*.62);
      } else if(m===LIGHT || m===WINDOW) shade*=1.14;
    }
    this.p.push(p[0],p[1],p[2]);
    this.c.push(k.r*shade,k.g*shade,k.b*shade);
    this.d.push(m,uv[0],uv[1]);
  }
  tri(a,b,c,col,m=EXT,u=UV0,v=UV0,w=UV0,s=1) {
    this.vertex(a,col,m,u,s); this.vertex(b,col,m,v,s); this.vertex(c,col,m,w,s);
  }
  quad(a,b,c,d,col,m=EXT,uv=null,s=1) {
    const t=uv||[UV0,UV0,UV0,UV0];
    this.tri(a,b,c,col,m,t[0],t[1],t[2],s);
    this.tri(a,c,d,col,m,t[0],t[2],t[3],s);
  }
  geometry() {
    const g=new THREE.BufferGeometry();
    const attr=(key,a)=>g.setAttribute(key,new THREE.Float32BufferAttribute(a,3));
    attr('position',this.p); attr('color',this.c); attr('detail',this.d);
    g.computeVertexNormals(); g.computeBoundingSphere();
    this.p=this.c=this.d=null;
    return g;
  }
}

const vertexShader = `
  varying vec3 vP;
  varying vec3 vN;
  varying vec3 vC;
  varying vec3 vD;
  varying vec3 vEye;
  attribute vec3 detail;
  uniform float clock;
  uniform mat4 worldToCastle;
  #include <fog_pars_vertex>
  void main() {
    vec3 p=position;
    if(abs(detail.x-6.0)<0.25) {
      float u=detail.y;
      float phase=p.x*.31+p.y*.17;
      p.z+=u*(.40*sin(u*7.5-clock*3.6+phase)+.15*sin(u*13.0-clock*5.2));
      p.y+=u*.13*sin(u*6.0-clock*3.6+phase);
    }
    vec4 local=vec4(p,1.0);
    vec3 n=normal;
    #ifdef USE_INSTANCING
      local=instanceMatrix*local;
      mat3 im=mat3(instanceMatrix);
      n=im*(n/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
    #endif
    vec4 wp=modelMatrix*local;
    vP=(worldToCastle*wp).xyz;
    vN=normalize(mat3(modelMatrix)*n);
    vEye=cameraPosition-wp.xyz;
    vC=color;
    vD=detail;
    vec4 mvPosition=viewMatrix*wp;
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }
`;
const fragmentShader = `
  varying vec3 vP;
  varying vec3 vN;
  varying vec3 vC;
  varying vec3 vD;
  varying vec3 vEye;
  uniform float clock;
  uniform vec3 sunDir;
  uniform float wallX;
  uniform float bay;
  uniform float hallHalf;
  uniform mat4 worldToCastle;
  #include <fog_pars_fragment>

  float h21(vec2 p) {
    vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float band(float x,float w,float aa) {
    return 1.0-smoothstep(w,w+aa,abs(x));
  }
  float diamond(vec2 p,float r,float aa) {
    return 1.0-smoothstep(r,r+aa,abs(p.x)+abs(p.y));
  }
  void main() {
    vec3 p=vP, c=vC;
    vec3 N=normalize(vN);
    vec3 E=normalize(vEye);
    if(dot(N,E)<0.0) N=-N;
    vec3 objectN=abs(mat3(worldToCastle)*N);
    float id=vD.x;
    vec2 uv=vD.yz;
    float alpha=1.0;
    float fres=pow(1.0-max(0.0,dot(N,E)),3.0);
    float zbay=abs(mod(p.z+bay*.5,bay)-bay*.5);
    float win=exp(-.022*pow(abs(abs(p.x)-wallX),2.0)-.095*zbay*zbay);
    float lampZ=abs(mod(p.z+hallHalf/3.0,2.0*hallHalf/3.0)-hallHalf/3.0);
    float lamp=exp(-.016*p.x*p.x-.025*lampZ*lampZ-.009*(p.y-12.0)*(p.y-12.0));
    float portal=smoothstep(hallHalf-8.0,hallHalf+1.0,abs(p.z));
    float aa=max(.001,fwidth(p.y)*.65);

    #ifdef SHAFT_PASS
      float edge=smoothstep(0.0,.19,uv.x)*smoothstep(0.0,.19,1.0-uv.x);
      float fade=smoothstep(.0,.10,uv.y)*(1.0-smoothstep(.37,1.0,uv.y));
      float stream=.66+.20*sin(uv.x*35.0+clock*.38)+.14*sin(uv.x*81.0-clock*.23);
      float fleck=pow(max(0.0,sin(p.x*13.0+p.z*6.0+clock*.65)*sin(p.y*16.0-clock*.6)),22.0);
      alpha=edge*fade*(.145*stream+.30*fleck);
      c*=1.35;
    #else
      if(id<.5 || (id>7.5 && id<8.5) || id>9.5 || (id>5.5 && id<6.5)) {
        float sun=max(0.0,dot(N,sunDir));
        vec3 sky=mix(vec3(.48,.32,.38),vec3(.87,.91,1.02),N.y*.5+.5);
        vec3 illumination=sky*.76+vec3(1.0,.88,.73)*sun*.87;
        float baseAO=.68+.32*smoothstep(-1.0,4.0,p.y);
        // Staggered, rounded gingerbread masonry with toasted bevels.
        if(id<.5 && c.r>c.g*1.45 && c.b<c.g*.85) {
          vec2 q=vec2(objectN.x>objectN.z?p.z:p.x,p.y);
          if(objectN.y>.75) q=p.xz;
          q/=vec2(1.54,.78);
          q.x+=.5*mod(floor(q.y),2.0);
          vec2 cell=floor(q), f=fract(q)-.5;
          vec2 fw=max(fwidth(q),vec2(.002));
          vec2 edge=.5-abs(f);
          float grout=min(smoothstep(.014,.042+fw.x,edge.x),smoothstep(.027,.070+fw.y,edge.y));
          float baked=h21(cell);
          float bevel=band(edge.y-.071,.019,fw.y)*sign(f.y);
          float nearDetail=1.0-smoothstep(.18,.60,max(fw.x,fw.y));
          float crumb=h21(floor(p.xz*28.0)+floor(p.y*31.0));
          c*=mix(1.0,(.76+.24*grout)*(.91+.17*baked+.09*bevel),nearDetail);
          c*=1.0+(crumb-.5)*.075*(1.0-smoothstep(.025,.12,aa));
        }
        c*=illumination*baseAO;
        if(id>7.5 && id<8.5) {
          float ripple=sin(p.y*4.1+sin(p.x*.55+p.z*.48));
          c*=.95+.05*ripple;
          c+=vec3(1.0,.83,.69)*(.16*fres+.36*pow(max(0.0,dot(N,normalize(E+sunDir))),25.0));
        }
        if(id>9.5) c+=vec3(1.0,.66,.21)*(.23+.75*pow(max(0.0,dot(N,normalize(E+sunDir))),19.0));
      } else if(id<1.5 || id>8.5) {
        float height=smoothstep(-1.0,13.0,p.y);
        vec3 warm=mix(vec3(.27,.14,.19),vec3(.55,.32,.31),height);
        vec3 pool=vec3(.72,.34,.16)*lamp+vec3(.24,.39,.48)*win;
        float horizon=.72+.28*abs(N.y);
        vec3 light=(warm+pool+portal*vec3(.23,.21,.20))*horizon;
        if(id>8.5) {
          float ribs=abs(mod(p.z+bay*.5,bay)-bay*.5);
          light*=.74+.26*smoothstep(.0,1.0,ribs);
          light+=vec3(.12,.055,.085)*(.5+.5*sin(p.x*1.7));
        }
        c*=light;
        c+=vec3(.048,.012,.019)*fres;
      } else if(id<2.5) {
        c*=1.24+.12*sin(clock*2.0+p.y*.68+p.z*.35);
        c+=vec3(.12,.055,.019);
      } else if(id<3.5) {
        // Individually coloured boiled-sugar panes with moving caustics.
        float a=sin(uv.x*17.0+uv.y*7.0+clock*.8);
        float b=sin(uv.y*23.0-uv.x*9.0-clock*.65);
        float caustic=pow(.5+.5*a*b,3.0);
        vec3 shift=vec3(.10,.11,.12)*sin(vec3(0.0,2.1,4.2)+clock*.82+p.y*.41+p.z*.27);
        c=c*(1.02+caustic*.65)+shift+.11*fres+.055;
        alpha=.83+.12*caustic;
      } else if(id<4.5) {
        vec2 q=p.xz/1.24;
        vec2 f=fract(q);
        float check=mod(floor(q.x)+floor(q.y),2.0);
        c=mix(vec3(.19,.055,.115),vec3(.93,.64,.45),check);
        vec2 e=min(f,1.0-f);
        float joint=smoothstep(.013,.028+fwidth(q.x),min(e.x,e.y));
        c*=.60+.40*joint;
        c*=vec3(.49,.35,.38)+vec3(.62,.40,.24)*lamp+vec3(.24,.47,.64)*win+portal*.22;
        c+=vec3(.12,.11,.15)*fres+vec3(.30,.15,.06)*pow(max(0.0,E.y),7.0);
      } else {
        // UV.x follows the sampled road width; UV.y is track distance.
        float x=abs(uv.x), z=uv.y;
        float w=max(.001,fwidth(x));
        float a=max(.01,fwidth(z)*.12);
        c=mix(vec3(.27,.008,.045),vec3(.71,.018,.086),smoothstep(.0,.94,1.0-x));
        c*=.96+.04*cos(x*54.0);
        float trim=band(x-.88,.013,w)+band(x-.963,.006,w);
        vec2 q=vec2((x-.79)*6.4,fract(z*.31)-.5);
        trim+=diamond(q,.25,a)-diamond(q,.12,a);
        vec2 crest=vec2(uv.x*2.4,(fract((z+2.4)/8.0)-.5)*2.4);
        float emblem=diamond(crest,.45,a)-diamond(crest,.39,a);
        emblem+=diamond(crest.yx*vec2(.65,1.8),.24,a);
        c=mix(c,vec3(1.0,.57,.105),clamp(trim+.57*emblem,0.0,1.0));
        c*=vec3(.75,.49,.49)+vec3(.39,.25,.15)*lamp+portal*.36;
      }
    #endif
    gl_FragColor=vec4(max(c,vec3(0.0)),alpha);
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function buildZamek(root,track,quality='high') {
  const low=quality==='low', high=quality==='high';
  const Q=(a,b,c)=>low?a:high?c:b;
  const road=track.main;
  const at=(s,d=0)=>road.at(s,d,{});
  const hw=s=>road.hw[road.index(s)];
  const origin=at(716), yaw=origin.yaw;
  const sy=sin(yaw), cy=cos(yaw);
  // Local +X is LEFT: the track API's positive lateral coordinate is -X.
  function local(s,d=0,h=0) {
    const a=at(s,d), dx=a.x-origin.x, dz=a.z-origin.z;
    return [cy*dx-sy*dz,a.y-origin.y+h,sy*dx+cy*dz];
  }
  const za=local(690)[2], zb=local(742)[2];
  const mid=(za+zb)*.5, D=(zb-za)*.5;
  const castle=new THREE.Group();
  castle.name='Gingerbread Town • Palace of the Sugar Star';
  castle.position.set(origin.x+sy*mid,origin.y,origin.z+cy*mid);
  castle.rotation.y=yaw;
  root.add(castle);
  castle.updateMatrixWorld(true);
  const inverse=castle.matrixWorld.clone().invert();
  const roadPoint=(s,d,h)=>{const p=local(s,d,h);p[2]-=mid;return p;};
  let envelope=0, crown=-Infinity, bottom=Infinity;
  for(let s=688;s<=744;s+=1) {
    for(const sign of [-1,0,1]) {
      const p=roadPoint(s,sign*(hw(s)+1.2),0);
      envelope=Math.max(envelope,Math.abs(p[0]));
      crown=Math.max(crown,p[1]); bottom=Math.min(bottom,p[1]);
    }
  }
  for(let x=-44;x<=44;x+=2) for(let z=-D-1;z<=D+1;z+=2) {
    const wx=castle.position.x+cy*x+sy*z, wz=castle.position.z-sy*x+cy*z;
    bottom=Math.min(bottom,track.terrainH(wx,wz)-origin.y);
  }
  const F=bottom-3.35, W=Math.max(10.05,envelope+.45);
  const K=Math.max(11.2,crown+10.75);
  const B=W+7.15, L=D-2.25, bay=2*L/5;
  const spring=16.55, rise=10.85, top=32.2;
  const outer=new Batch(low), inner=new Batch(low), glow=new Batch(low);
  const glass=new Batch(low), flags=new Batch(low), rays=new Batch();
  const carpet=new Batch(low), chandelier=new Batch(low);
  const blocks=[];
  const N=Q(10,20,32), smallN=Q(6,10,14);

  // Primitive emitters. All surfaces are double sided, including the reveal
  // surfaces of openings, so the hall never relies on backface culling.
  function box(g,x,y,z,w,h,d,c,m=EXT,angle=0) {
    const u=[cos(angle)*w*.5,0,-sin(angle)*w*.5];
    const v=[sin(angle)*d*.5,0,cos(angle)*d*.5];
    const p=[x,y-h*.5,z];
    const a=sub(sub(p,u),v),b=add(sub(p,v),u),e=add(add(p,u),v),f=add(sub(p,u),v);
    const up=[0,h,0], A=add(a,up),B0=add(b,up),E=add(e,up),H=add(f,up);
    g.quad(a,A,B0,b,c,m);g.quad(b,B0,E,e,c,m);
    g.quad(e,E,H,f,c,m);g.quad(f,H,A,a,c,m);
    g.quad(A,H,E,B0,c,m);g.quad(a,b,e,f,c,m);
  }
  function slab(g,x,z,w,d,y0,y1,c,m=EXT) {
    if(y1>y0) box(g,x,(y0+y1)*.5,z,w,y1-y0,d,c,m);
  }
  function ring(g,x,z,y0,y1,r0,r1,c,m=EXT,n=N,caps=false,phase=0) {
    const p=(a,r,y)=>[x+r*sin(a),y,z+r*cos(a)];
    for(let i=0;i<n;i++) {
      const a=phase+TAU*i/n,b=phase+TAU*(i+1)/n;
      const A=p(a,r0,y0),B0=p(b,r0,y0),D0=p(a,r1,y1),E=p(b,r1,y1);
      if(!r1) g.tri(A,B0,D0,c,m);
      else if(!r0) g.tri(A,E,D0,c,m);
      else g.quad(A,B0,E,D0,c,m);
      if(caps && r0) g.tri([x,y0,z],B0,A,c,m);
      if(caps && r1) g.tri([x,y1,z],D0,E,c,m);
    }
  }
  function lathe(g,x,z,profile,n=N,m=EXT) {
    for(let i=1;i<profile.length;i++) {
      const a=profile[i-1],b=profile[i];
      ring(g,x,z,a[0],b[0],a[1],b[1],b[2],b[3]===undefined?m:b[3],n);
    }
  }
  function ball(g,x,y,z,rx,ry,rz,c,m=EXT,n=smallN,rows=Q(3,5,7)) {
    const p=(a,b)=>[x+rx*cos(b)*sin(a),y+ry*sin(b),z+rz*cos(b)*cos(a)];
    for(let j=0;j<rows;j++) {
      const a=-PI/2+PI*j/rows,b=a+PI/rows;
      for(let i=0;i<n;i++) {
        const u=TAU*i/n,v=u+TAU/n;
        if(j===0) g.tri(p(u,a),p(v,b),p(u,b),c,m);
        else if(j===rows-1) g.tri(p(u,a),p(v,a),p(u,b),c,m);
        else g.quad(p(u,a),p(v,a),p(v,b),p(u,b),c,m);
      }
    }
  }
  function pipe(g,points,r,c,m=EXT,n=Q(4,6,8)) {
    if(points.length<2) return;
    let prev=null,axis=null;
    for(let i=0;i<points.length;i++) {
      const t=unit(sub(points[Math.min(i+1,points.length-1)],points[Math.max(i-1,0)]));
      if(!axis) axis=Math.abs(t[1])<.91?[0,1,0]:[1,0,0];
      const v=unit(cross(t,axis)); axis=unit(cross(v,t));
      const row=[];
      for(let j=0;j<n;j++) {
        const a=TAU*j/n;
        row.push(add(points[i],add(mul(axis,r*cos(a)),mul(v,r*sin(a)))));
      }
      if(prev) for(let j=0;j<n;j++) {
        const k=(j+1)%n;
        g.quad(prev[j],prev[k],row[k],row[j],c,m);
      }
      prev=row;
    }
  }
  function line(g,a,b,r,c,m=EXT,n=Q(4,6,8)) {pipe(g,[a,b],r,c,m,n);}
  function frame(x,z,angle=0) {
    const a=cos(angle),b=sin(angle);
    return (u,y,v=0)=>[x+a*u+b*v,y,z-b*u+a*v];
  }
  function disc(g,P,x,y,r,c,m=EXT,depth=0,n=Q(10,20,32),ry=r) {
    for(let i=0;i<n;i++) {
      const a=TAU*i/n,b=a+TAU/n;
      g.tri(P(x,y,depth),P(x+r*cos(a),y+ry*sin(a),depth),P(x+r*cos(b),y+ry*sin(b),depth),c,m);
    }
  }
  function annulus(g,P,x,y,r0,r1,c,m=EXT,d=0,n=Q(12,24,40)) {
    for(let i=0;i<n;i++) {
      const a=TAU*i/n,b=a+TAU/n;
      const p=(r,t)=>P(x+r*cos(t),y+r*sin(t),d);
      g.quad(p(r0,a),p(r1,a),p(r1,b),p(r0,b),c,m);
    }
  }
  function star(g,P,x,y,r,c,m=LIGHT,d=0,n=5) {
    const point=i=>{
      const a=PI*.5+i*PI/n,rr=r*(i%2?.46:1);
      return P(x+rr*cos(a),y+rr*sin(a),d);
    };
    for(let i=0;i<2*n;i++) g.tri(P(x,y,d),point(i),point(i+1),c,m);
  }
  function crownBlock(x,y,z,w,h,d,a=0) {blocks.push([x,y,z,w,h,d,a]);}
  function archFan(g,P,base,w,h,depth,c,m,n=Q(5,9,14)) {
    const r=w*.5, shoulder=base+h-r;
    g.quad(P(-r,base,depth),P(r,base,depth),P(r,shoulder,depth),P(-r,shoulder,depth),c,m);
    for(let i=0;i<n;i++) {
      const a=PI*i/n,b=PI*(i+1)/n;
      g.tri(P(0,shoulder,depth),P(r*cos(a),shoulder+r*sin(a),depth),P(r*cos(b),shoulder+r*sin(b),depth),c,m);
    }
  }
  function sweetWindow(x,y,z,angle,w,h,seed) {
    const P=frame(x,z,angle);
    archFan(outer,P,y-.18,w+.54,h+.48,.015,C.cream,EXT);
    archFan(outer,P,y-.045,w+.24,h+.17,.055,C.cocoa,EXT);
    archFan(glow,P,y,w,h,.09,seed%3?C.vanilla:C.ice,LIGHT);
    const trim=.095;
    const panel=(u0,u1,v0,v1,c,d)=>outer.quad(P(u0,v0,d),P(u1,v0,d),P(u1,v1,d),P(u0,v1,d),c,EXT);
    panel(-trim*.5,trim*.5,y,y+h-.06,C.toast,.112);
    panel(-w*.5,w*.5,y+h*.53,y+h*.53+trim,C.toast,.115);
    if(!low) {
      const p=P(0,y-.12,.15);
      box(outer,p[0],p[1],p[2],w+.74,.22,.44,C.cream,EXT,angle);
      star(glow,P,0,y+h-.46,.22,C.lemon,LIGHT,.13);
    }
  }
  // Hanging fondant scallops: short tapered drops with rounded tips.
  function drip(x,y,z,r,h,seed=0) {
    if(low) {
      const P=frame(x,z,seed);
      outer.tri(P(-r,y),P(r,y),P(0,y-h),C.cream,EXT);
      return;
    }
    lathe(outer,x,z,[[y-h,0],[y-h+r*.48,r*.72,C.cream],
      [y-h+r*1.1,r*.86,C.sugar],[y,r*1.27,C.cream]],Q(4,5,7),EXT);
  }
  function icingLine(x,z,y,length,angle,seed) {
    const P=frame(x,z,angle),n=Math.max(3,Math.floor(length/Q(1.65,1.12,.82)));
    for(let i=0;i<n;i++) {
      const p=P(length*((i+.5)/n-.5),y);
      const k=hash(seed+i*17);
      drip(p[0],p[1],p[2],.14+.12*k,.35+k*k*.91,angle);
    }
  }
  function pennant(x,y,z,size,seed) {
    const h=size*1.55, sign=seed%2?1:-1;
    ring(outer,x,z,y-.35,y+h,.095,.075,C.gold,METAL,Q(5,8,10),true);
    ball(glow,x,y+h+.05,z,.19,.22,.19,C.lemon,LIGHT,Q(4,6,8),3);
    const n=Q(3,8,12), col=seed%3===0?C.mint:C.rose;
    const point=(u,v)=>[x+sign*u*size*1.49,y+h-.20-size*.73*v+u*.10,z+.07*sin(u*7+seed)];
    for(let i=0;i<n;i++) {
      const a=i/n,b=(i+1)/n;
      const cut=u=>u<.66?0:(u-.66)*.95;
      for(let j=0;j<3;j++) {
        const v=j/3,w=(j+1)/3;
        const f=(u,t)=>mix(cut(u),1-cut(u),t);
        flags.quad(point(a,f(a,v)),point(b,f(b,v)),point(b,f(b,w)),point(a,f(a,w)),
          j===1?C.cream:col,FLAG,[[a,v],[b,v],[b,w],[a,w]]);
      }
    }
  }

  // Whipped conical roofs are continuous turned shells. The helix is a
  // separate raised strand, so its silhouette survives a distant side view.
  function roof(x,z,y,r,h,seed,col,major=true) {
    const n=major?N:Q(8,14,20);
    lathe(outer,x,z,[[y-.36,0],[y-.36,r*.94,C.toast],[y,r*1.04,C.cream],
      [y+.42,r*1.015,C.sugar],[y+.72,r*.94,col,ROOF],
      [y+h*.33,r*.61,col,ROOF],[y+h*.66,r*.27,col,ROOF],
      [y+h*.90,r*.075,col,ROOF],[y+h,0,C.cream]],n,ROOF);
    const count=major?Q(10,17,25):Q(6,10,14);
    for(let i=0;i<count;i++) {
      const a=TAU*(i+.25)/count;
      drip(x+r*.997*sin(a),y+.16,z+r*.997*cos(a),major?.24:.16,
        (major?.57:.36)+hash(i+seed*43)*(major?1.16:.62),a);
    }
    const turns=major?3.2:2.35;
    const path=[],steps=major?Q(23,56,84):Q(14,32,48);
    for(let i=0;i<=steps;i++) {
      const t=.055+.89*i/steps,a=TAU*turns*t+seed;
      const rr=r*(t<.33?mix(1.015,.61,(t-.03)/.30):t<.66?mix(.61,.27,(t-.33)/.33):mix(.27,.025,(t-.66)/.30));
      path.push([x+(rr+.055)*sin(a),y+t*h,z+(rr+.055)*cos(a)]);
    }
    pipe(outer,path,major?Q(.18,.23,.26):.145,C.cream,ROOF,Q(3,5,6));
    if(!low && major) {
      for(let i=0;i<8;i++) {
        const p=path[Math.floor((i+.5)*steps/10)];
        ball(outer,...p,.21,.23,.21,SWEETS[(i+seed)%6],ROOF,7,4);
      }
    }
    ball(outer,x,y+h,z,major?.48:.31,major?.66:.41,major?.48:.31,C.gold,METAL,Q(5,9,12),Q(3,4,5));
    pennant(x,y+h+.23,z,major?2.7:1.72,seed);
  }
  function tower(x,z,r,h,roofH,seed,kind=0) {
    const large=kind===0, n=large?N:Q(9,16,24);
    const base=kind===3?29.7:F;
    const wall=seed%2?C.biscuit:C.caramel;
    const courses=[[base,0],[base,r*.99,C.toast],[base+2.35,r*1.04,C.toast],
      [base+2.83,r, C.honey],[h-5.8,r,wall],[h-5.35,r*1.07,C.toast],
      [h-4.94,r*1.095,C.cream],[h-4.59,r*1.03,C.honey],
      [h-.80,r*1.03,wall],[h-.35,r*1.105,C.toast],[h,r*1.135,C.cream],[h,0,C.honey]];
    lathe(outer,x,z,courses,n);
    const rows=kind===3?[h-4.25]:large?[6.4,15.2,24.4,h-4.20]:[5.5,14.1,h-4.13];
    const windows=large?Q(5,8,10):kind===3?Q(3,4,6):Q(4,6,7);
    for(let j=0;j<rows.length;j++) {
      if(rows[j]<base+1 || (j<rows.length-1 && rows[j]+4.8>h-5.7)) continue;
      for(let i=0;i<windows;i++) {
        const a=TAU*(i+(j%2)*.5)/windows;
        const rr=r*(j===rows.length-1?1.038:1.006);
        const w=large?1.43:kind===3?.94:1.12;
        sweetWindow(x+rr*sin(a),rows[j],z+rr*cos(a),a,w,j===rows.length-1?2.68:large?4.0:3.30,seed+i+j);
      }
    }
    if(kind!==3) {
      const levels=large?[4.7,13.6,22.7]:[4.0,12.6];
      for(const yy of levels) if(yy<h-6) {
        ring(outer,x,z,yy,yy+.27,r*1.008,r*1.049,C.toast,EXT,n);
        ring(outer,x,z,yy+.27,yy+.52,r*1.049,r*1.039,C.cream,EXT,n);
        ring(outer,x,z,yy+.52,yy+.72,r*1.039,r*1.005,C.honey,EXT,n);
      }
    }
    const count=large?Q(9,13,16):Q(6,9,11);
    for(let i=0;i<count;i++) {
      const a=TAU*i/count, rr=r*1.015;
      crownBlock(x+rr*sin(a),h+.58,z+rr*cos(a),r*3.30/count,1.24,r*.22,a);
      if(!low && i%2===0) {
        const rad=.32;
        ball(outer,x+rr*sin(a),h+1.25,z+rr*cos(a),rad,rad*.95,rad,SWEETS[(seed+i)%6],ROOF,7,3);
      }
    }
    const palette=[C.rose,C.teal,C.berry,C.blue,C.violet,C.rose];
    roof(x,z,h+.88,r*1.015,roofH,seed,palette[seed%6],large || kind===1);
  }

  // Four great corner drums, two pairs of gate bastions, and side turrets.
  let serial=0;
  for(const side of [-1,1]) for(const end of [-1,1]) {
    tower(side*(W+20.15),end*(D-9.85),8.05,end<0?34.8:37.7,end<0?13.8:14.5,serial++,0);
    tower(side*(W+5.26),end*(D-5.38),4.76,end<0?28.2:29.8,12.4,serial++,1);
  }
  for(const side of [-1,1]) tower(side*(W+24.1),0,4.65,24.5,10.8,serial++,2);

  // Central keep, with a tiered lantern and four rooftop pepper-pots.
  slab(outer,0,0,2*(B+.85),2*D,28.15,top,C.biscuit);
  slab(outer,0,0,2*(B+1.16),2*D+.4,top-.64,top-.31,C.toast);
  slab(outer,0,0,2*(B+1.31),2*D+.54,top-.31,top+.12,C.cream);
  slab(outer,0,0,2*(B+.4),2*D-.5,top+.12,top+.32,C.honey);
  for(const side of [-1,1]) {
    for(let i=0;i<18;i++) crownBlock(side*(B+.55),top+1.02,mix(-D+1.1,D-1.1,i/17),1.22,1.76,1.67);
    for(let i=0;i<13;i++) crownBlock(mix(-B+.7,B-.7,i/12),top+1.02,side*(D-.44),1.61,1.76,1.18);
  }
  for(const side of [-1,1]) for(const end of [-1,1]) {
    tower(side*(B-2.7),end*11.6,3.24,40.2,9.1,serial++,3);
  }
  const drumR=10.7;
  lathe(outer,0,0,[[31.9,0],[31.9,drumR+1.5,C.toast],[33.2,drumR+1.5,C.honey],
    [33.65,drumR+.74,C.cream],[34.4,drumR,C.toast],[43.55,drumR,C.biscuit],
    [44.1,drumR+.77,C.honey],[44.66,drumR+1.05,C.cream],
    [45.12,drumR+.75,C.gold,METAL],[46.15,drumR+.36,C.toast],[46.15,0,C.cream]],Q(14,26,40));
  for(let i=0;i<Q(8,13,16);i++) {
    const a=TAU*i/Q(8,13,16);
    sweetWindow((drumR+.06)*sin(a),35.6,(drumR+.06)*cos(a),a,2.36,6.7,i);
    const b=a+PI/Q(8,13,16);
    ring(outer,(drumR+.1)*sin(b),(drumR+.1)*cos(b),34.2,43.8,.32,.36,C.honey,EXT,Q(5,7,9));
  }
  roof(0,0,46.3,11.42,20.9,31,C.rose,true);

  // Side curtain walls and the two lower, terraced wings.
  for(const side of [-1,1]) {
    const wx=side*(W+20.4), wingWidth=W+20.4-B;
    slab(outer,side*(B+wingWidth*.5),0,wingWidth,2*(D-6.75),F,15.1,C.caramel);
    slab(outer,side*(B+wingWidth*.5),0,wingWidth+.55,2*(D-6.4),15.1,15.64,C.cream);
    slab(outer,wx,0,1.42,2*(D-7.1),F,16.5,C.toast);
    slab(outer,wx,0,1.89,2*(D-6.9),16.5,16.96,C.cream);
    for(let i=0;i<13;i++) crownBlock(wx,17.61,mix(-D+7.2,D-7.2,i/12),1.43,1.43,1.68);
    for(let i=-2;i<=2;i++) {
      const z=i*6.8;
      sweetWindow(wx+side*.76,5.8,z,side*PI/2,1.95,5.85,i+5);
    }
    icingLine(wx+side*.96,0,16.74,2*(D-7.3),side*PI/2,51+side);
    for(const end of [-1,1]) {
      const z=end*(D-5.35);
      slab(outer,side*(B+4.9),z,10.3,2.65,F,20.35,C.biscuit);
      slab(outer,side*(B+4.9),z,10.76,3.0,19.55,19.95,C.toast);
      slab(outer,side*(B+4.9),z,10.93,3.18,19.95,20.65,C.cream);
      for(let i=0;i<5;i++) crownBlock(side*(B+1.0+i*2.0),21.31,z+end*.9,1.2,1.52,1.23);
      for(let i=0;i<2;i++) sweetWindow(side*(B+2.25+i*3.4),9.6,z+end*1.36,end>0?0:PI,1.68,5.53,i);
    }
  }

  // Hall's real side walls. The east wall has a recessed cake-throne apse.
  for(const side of [-1,1]) {
    const x=side*(B+.56);
    const sections=side===1?[[-L,-bay*.46],[bay*.46,L]]:[[-L,L]];
    for(const [a,b] of sections) {
      slab(outer,x,(a+b)*.5,1.12,b-a,F,28.36,C.biscuit);
      inner.quad([side*B,F,a],[side*B,F,b],[side*B,28.26,b],[side*B,28.26,a],C.toast,HALL);
    }
    if(side===1) {
      // Keep the apse behind the main room but inside the outer curtain.
      const depth=3.12, zz=bay*.46;
      slab(inner,B+depth,0,.5,zz*2,F,16.9,C.plum,HALL);
      for(const e of [-1,1]) slab(inner,B+depth*.5,e*zz,depth,.45,F,16.9,C.toast,HALL);
      slab(inner,B+depth*.5,0,depth,zz*2,16.8,17.12,C.cream,HALL);
      slab(outer,x,0,1.12,zz*2,16.85,28.36,C.biscuit);
      inner.quad([B,16.85,-zz],[B,16.85,zz],[B,28.3,zz],[B,28.3,-zz],C.toast,HALL);
    }
    for(let i=0;i<=5;i++) {
      const z=-L+i*bay;
      slab(outer,side*(B+1.16),z,1.52,1.36,F,30.8,C.honey);
      slab(outer,side*(B+1.21),z,1.83,1.75,15.6,16.38,C.cream);
      slab(outer,side*(B+1.21),z,1.97,1.88,27.3,28.25,C.cream);
      if(i<5) sweetWindow(side*(B+1.15),19.0,z+bay*.5,side*PI/2,3.28,7.25,i);
    }
    for(const yy of [17.1,27.7,30.5]) {
      box(outer,side*(B+1.14),yy,0,.68,.48,2*L,C.cream);
      if(yy===27.7) icingLine(side*(B+1.47),0,yy,2*L,side*PI/2,148);
    }
  }

  // A full-thickness gate arch. The entire soffit is above K, including the
  // suspended teeth; horizontal clearance is derived from the sampled road.
  function gate(end) {
    const face=end*D, back=end*L, direction=end>0?0:PI;
    const P=frame(0,face,direction), archRise=6.68, n=Q(14,26,40);
    const gateW=W+.12;
    const arch=(a,z,extra=0)=>[(gateW+extra)*cos(a),K+(archRise+extra)*sin(a),z];
    for(const side of [-1,1]) {
      const extent=B+.85-gateW;
      slab(outer,side*(gateW+extent*.5),(face+back)*.5,extent,D-L,F,28.19,C.caramel);
      const x=side*gateW;
      inner.quad([x,F,face],[x,F,back],[x,K,back],[x,K,face],C.toast,HALL);
      inner.quad([x,F,back],[side*(B+.85),F,back],[side*(B+.85),28.1,back],[x,28.1,back],C.caramel,HALL);
      slab(outer,side*(gateW+.57),face+end*.26,1.12,.58,F,K+.2,C.honey);
      slab(outer,side*(gateW+.59),face+end*.41,1.33,.77,K-.47,K+.29,C.cream);
    }
    for(let i=0;i<n;i++) {
      const a=PI*i/n,b=PI*(i+1)/n;
      const A=arch(a,face),B0=arch(b,face),U=arch(a,back),V=arch(b,back);
      outer.quad(A,B0,[B0[0],28.2,face],[A[0],28.2,face],C.caramel,EXT);
      inner.quad(U,V,[V[0],28.2,back],[U[0],28.2,back],C.honey,HALL);
      inner.quad(A,B0,V,U,i%2?C.toast:C.honey,HALL);
      const z=face+end*.25;
      outer.quad(arch(a,z),arch(b,z),arch(b,z,1.12),arch(a,z,1.12),i%2?C.cream:C.honey,EXT);
      outer.quad(arch(a,z,1.12),arch(b,z,1.12),arch(b,face,1.12),arch(a,face,1.12),C.toast,EXT);
    }
    const path=[];
    for(let i=0;i<=n;i++) path.push(arch(PI*i/n,face+end*.36,1.15));
    pipe(outer,path,.17,C.cream,ROOF,Q(4,6,8));
    // Raised portcullis: individual golden biscuit bars and dark chocolate tips.
    const gz=face-end*.64;
    for(let i=-8;i<=8;i++) {
      const x=i*gateW/9;
      const ceiling=K+archRise*Math.sqrt(Math.max(0,1-(x/gateW)**2));
      const tip=K+.12+.22*cos(i*.83);
      if(ceiling>tip+.53) {
        slab(inner,x,gz,.19,.23,tip+.46,ceiling+.23,C.gold,HALL);
        ring(inner,x,gz,tip,tip+.54,0,.18,C.cocoa,HALL,4);
      }
    }
    box(inner,0,K+.85,gz,gateW*1.92,.25,.30,C.gold,HALL);
    box(inner,0,K+1.56,gz,gateW*1.77,.24,.30,C.gold,HALL);
    // Giant candy rose, radial tracery, jelly petals, star centre.
    const yy=24.15, r=5.22;
    disc(outer,P,0,yy,r+.36,C.cocoa,EXT,.16);
    annulus(outer,P,0,yy,r-.13,r+.29,C.cream,EXT,.21);
    annulus(outer,P,0,yy,r-.49,r-.18,C.gold,METAL,.24);
    const petals=12;
    for(let i=0;i<petals;i++) {
      const a=TAU*i/petals;
      const radial=(rr,t,d)=>P(rr*cos(a)-t*sin(a),yy+rr*sin(a)+t*cos(a),d);
      const tip=radial(4.60,0,.285),rootP=radial(1.02,0,.285);
      const left=radial(3.16,.81,.285),right=radial(3.16,-.81,.285);
      glow.quad(rootP,left,tip,right,GLASS[(i+2)%6],LIGHT);
      const midP=radial(2.56,0,.30);
      glow.tri(rootP,left,midP,C.vanilla,LIGHT);
      const edge=radial(4.60,0,.34);
      line(outer,radial(1.13,0,.34),edge,.067,C.gold,METAL,Q(3,4,5));
      const pearl=radial(4.89,0,.36);
      if(!low) ball(outer,...pearl,.15,.15,.15,C.sugar,ROOF,6,3);
    }
    disc(outer,P,0,yy,1.49,C.berry,ROOF,.37);
    annulus(outer,P,0,yy,1.33,1.52,C.gold,METAL,.39);
    star(glow,P,0,yy,1.23,C.lemon,LIGHT,.43,6);
    for(const side of [-1,1]) {
      sweetWindow(side*7.64,21.3,face+end*.02,direction,1.42,5.06,side+2);
      const x=side*8.97;
      slab(outer,x,face+end*.2,.46,.45,18.15,30.62,C.honey);
      if(!low) for(let j=0;j<6;j++) {
        ball(outer,x,19.32+j*1.8,face+end*.53,.19,.23,.19,SWEETS[(j+2)%6],ROOF,7,4);
      }
    }
    box(outer,0,30.44,face+end*.26,2*W+.14,.36,.62,C.toast);
    box(outer,0,30.82,face+end*.36,2*W+.48,.44,.79,C.cream);
    icingLine(0,face+end*.79,30.76,2*W,direction,11+end);
    // The smaller glowing interior rose is visible above the exit.
    const I=frame(0,back-end*.055,direction+PI);
    disc(inner,I,0,23.32,4.12,C.plum,HALL,.05);
    for(let i=0;i<10;i++) {
      const a=i*TAU/10,b=(i+1)*TAU/10;
      glow.tri(I(0,23.32,.12),I(3.78*cos(a),23.32+3.78*sin(a),.12),I(3.78*cos(b),23.32+3.78*sin(b),.12),GLASS[i%6],LIGHT);
    }
    annulus(inner,I,0,23.32,3.70,4.13,C.gold,HALL,.15);
    star(glow,I,0,23.32,1.95,C.lemon,LIGHT,.21,6);
  }
  gate(-1);gate(1);

  // The great barrel vault and the transverse vanilla ribs.
  const vn=Q(14,26,40);
  const vaultPoint=(a,z,off=0)=>[(B-off)*cos(a),spring+(rise-off)*sin(a),z];
  for(let j=0;j<5;j++) {
    const za=-L+j*bay,zb=za+bay;
    for(let i=0;i<vn;i++) {
      const a=PI*i/vn,b=PI*(i+1)/vn;
      inner.quad(vaultPoint(a,za),vaultPoint(b,za),vaultPoint(b,zb),vaultPoint(a,zb),
        (i+j)%2?C.plum:C.chocolate,VAULT);
    }
    if(!low) {
      // Two crossed ribs per bay, following the vault instead of chords.
      for(const sign of [-1,1]) {
        const path=[];
        for(let i=0;i<=vn;i++) {
          const t=i/vn;
          path.push(vaultPoint(PI*t,mix(za,zb,sign>0?t:1-t),.17));
        }
        pipe(inner,path,.105,C.vanilla,HALL,Q(3,4,5));
      }
      ball(inner,0,spring+rise-.31,(za+zb)*.5,.57,.38,.57,C.gold,HALL,9,4);
    }
  }
  for(let j=0;j<=5;j++) {
    const z=-L+j*bay;
    for(let i=0;i<vn;i++) {
      const a=PI*i/vn,b=PI*(i+1)/vn;
      inner.quad(vaultPoint(a,z-.24,.32),vaultPoint(b,z-.24,.32),vaultPoint(b,z+.24,.32),vaultPoint(a,z+.24,.32),C.cream,HALL);
      for(const e of [-1,1]) {
        inner.quad(vaultPoint(a,z+e*.24),vaultPoint(b,z+e*.24),vaultPoint(b,z+e*.24,.32),vaultPoint(a,z+e*.24,.32),C.gold,HALL);
      }
    }
  }
  for(const a of [PI*.25,PI*.5,PI*.75]) {
    line(inner,vaultPoint(a,-L,.19),vaultPoint(a,L,.19),.155,C.gold,HALL,Q(4,6,8));
  }

  // Twelve compound columns, with fluted candy shafts and gilded capitals.
  const colX=W+1.78;
  for(const side of [-1,1]) for(let j=0;j<=5;j++) {
    const z=-L+j*bay,x=side*colX;
    const n=Q(8,14,20);
    lathe(inner,x,z,[[F,0],[F,1.38,C.cocoa],[.66,1.38,C.cocoa],[.94,1.53,C.honey],
      [1.25,1.38,C.cream],[1.63,1.05,C.gold],[1.94,.94,C.toast],
      [8.23,.85,C.caramel],[8.53,1.15,C.gold],[8.94,1.35,C.cream],
      [9.28,1.16,C.toast],[9.59,.88,C.gold],[14.34,.83,C.honey],
      [14.70,1.18,C.gold],[15.03,1.46,C.cream],[15.63,1.52,C.honey],[15.63,0,C.cream]],n,HALL);
    if(!low) {
      for(let i=0;i<Q(3,5,7);i++) {
        const a=TAU*i/Q(3,5,7);
        line(inner,[x+.90*sin(a),1.9,z+.90*cos(a)],[x+.81*sin(a),8.25,z+.81*cos(a)],.093,C.vanilla,HALL,5);
      }
      for(let i=0;i<5;i++) {
        const a=TAU*i/5;
        ball(glow,x+1.29*sin(a),14.88,z+1.29*cos(a),.16,.21,.16,GLASS[(i+j)%6],LIGHT,6,3);
      }
    }
    // Flying buttress rising from the capital into the main vault.
    const a=Math.acos(clamp(colX/B,0,1));
    const finish=spring+rise*sin(a)-.27;
    const path=[];
    for(let i=0;i<=Q(4,7,10);i++) {
      const t=i/Q(4,7,10);
      path.push([x+side*.68*sin(t*PI),mix(15.37,finish,t),z]);
    }
    pipe(inner,path,.46,C.cream,HALL,Q(4,6,8));
  }

  // Arcaded galleries run on both sides, with open sight lines beneath.
  for(const side of [-1,1]) {
    const gx=side*(W+4.08), ix=side*(W+.51);
    slab(inner,gx,0,6.98,2*L,8.52,9.05,C.toast,HALL);
    slab(inner,gx,0,7.09,2*L,9.05,9.27,C.cream,HALL);
    box(inner,ix,10.51,0,.27,.23,2*L,C.gold,HALL);
    box(inner,ix,9.56,0,.23,.17,2*L,C.vanilla,HALL);
    const railCount=Q(30,50,70);
    for(let i=0;i<railCount;i++) {
      const z=mix(-L,L,(i+.5)/railCount);
      if(low) box(inner,ix,10.0,z,.16,.96,.16,C.honey,HALL);
      else ring(inner,ix,z,9.5,10.47,.104,.078,C.cream,HALL,5);
    }
    for(let j=0;j<5;j++) {
      const z=-L+(j+.5)*bay;
      const n=Q(7,12,18), r=bay*.5-.73;
      const arch=(a,rr,x)=>[x,10.62+rr*sin(a),z+rr*cos(a)];
      for(let i=0;i<n;i++) {
        const a=PI*i/n,b=PI*(i+1)/n;
        const x=side*(colX-.59);
        inner.quad(arch(a,r,x),arch(b,r,x),arch(b,r+.65,x),arch(a,r+.65,x),i%2?C.cream:C.honey,HALL);
        inner.quad(arch(a,r,x),arch(b,r,x),arch(b,r,x+side*1.16),arch(a,r,x+side*1.16),C.caramel,HALL);
        inner.quad(arch(a,r+.65,x),arch(b,r+.65,x),[x,16.4,z+(r+.65)*cos(b)],[x,16.4,z+(r+.65)*cos(a)],C.toast,HALL);
      }
      // A vertical velvet swallowtail suspended beside each arcade.
      const bx=side*(W+1.02), bz=z-bay*.29;
      const P=frame(bx,bz,PI);
      const width=1.24,h=4.3,yy=14.52;
      const col=(j+(side>0?1:0))%2?C.berry:C.teal;
      const point=(u,v)=>P(u,yy-v,.08*sin(u*5));
      inner.quad(point(-width,0),point(width,0),point(width,h-.69),point(-width,h-.69),col,HALL);
      inner.tri(point(-width,h-.69),point(-width,h+.45),point(0,h-.69),col,HALL);
      inner.tri(point(width,h-.69),point(width,h+.45),point(0,h-.69),col,HALL);
      line(inner,P(-width-.20,yy+.1),P(width+.2,yy+.1),.095,C.gold,HALL,5);
      star(glow,P,0,yy-1.8,.74,C.lemon,LIGHT,.14,6);
    }
  }

  // Leaded candy glass. A dark backing stops daylight leaking through; a
  // thin translucent coloured layer and opaque tracery sit in front of it.
  function lancet(side,z,j) {
    const P=frame(side*(B-.11),z,-side*PI/2);
    const y0=1.83, w=5.38, h=13.46, r=w*.5, shoulder=y0+h-r;
    archFan(inner,P,y0-.38,w+.96,h+.79,.02,C.honey,HALL);
    archFan(inner,P,y0-.14,w+.53,h+.36,.09,C.cream,HALL);
    archFan(inner,P,y0,w,h,.15,C.chocolate,HALL);
    const cols=4,rows=5;
    const uv=(u,y)=>[u/w+.5,(y-y0)/h];
    const pane=(u,y)=>P(u,y,.21);
    for(let i=0;i<cols;i++) for(let k=0;k<rows;k++) {
      const a=mix(-r,r,i/cols)+.061,b=mix(-r,r,(i+1)/cols)-.061;
      const c=mix(y0,shoulder,k/rows)+.065,d=mix(y0,shoulder,(k+1)/rows)-.065;
      const mid=(a+b)*.5,yy=(c+d)*.5;
      const col=GLASS[(i+k*2+j+(side>0?2:0))%6];
      const t=low?glow:glass,m=low?LIGHT:WINDOW;
      t.quad(pane(a,c),pane(b,c),pane(b,d),pane(a,d),col,m,[uv(a,c),uv(b,c),uv(b,d),uv(a,d)]);
      if(!low) {
        const q=(x,y)=>P(x,y,.235);
        t.quad(q(mid,c+.18),q(b-.16,yy),q(mid,d-.18),q(a+.16,yy),GLASS[(i+k+j+3)%6],WINDOW,
          [uv(mid,c),uv(b,yy),uv(mid,d),uv(a,yy)]);
      }
    }
    const n=Q(8,12,16);
    for(let i=0;i<n;i++) {
      const a=PI*i/n+.018,b=PI*(i+1)/n-.018;
      const pt=(a,rr)=>[rr*cos(a),shoulder+rr*sin(a)];
      const a0=pt(a,r-.07),b0=pt(b,r-.07);
      const target=low?glow:glass;
      target.tri(pane(0,shoulder),pane(...a0),pane(...b0),GLASS[(i+j)%6],low?LIGHT:WINDOW,
        uv(0,shoulder),uv(...a0),uv(...b0));
    }
    for(const u of [-r,0,r]) {
      line(inner,P(u,y0,.28),P(u,shoulder,.28),.095,C.gold,HALL,Q(4,5,6));
    }
    annulus(inner,P,0,shoulder-.23,.88,1.10,C.gold,HALL,.30);
    star(glow,P,0,shoulder-.23,.79,C.lemon,LIGHT,.32,6);
    line(inner,P(-r-.38,y0-.25,.25),P(r+.38,y0-.25,.25),.22,C.cream,HALL,Q(4,6,8));
    if(!low) {
      // Camera-facing slanted light sheets. Their lower edge stays above 5 m.
      const color=[C.ice,C.pink,C.lemon,C.mint,C.violet][(j+(side>0?1:0))%5];
      const layers=high?2:1;
      for(let k=0;k<layers;k++) {
        const x0=side*(B-.65),x1=-side*(W*.62+k*1.6);
        const zz=z+.17*k,dy=k*1.05;
        const a=[x0,15.00-dy,zz-1.74],b=[x0,11.32-dy,zz+1.74];
        const c=[x1,5.49+crown,zz+6.82],d=[x1,8.49+crown,zz-4.76];
        rays.quad(a,b,c,d,color,RAY,[[0,0],[1,0],[1,1],[0,1]]);
      }
    }
  }
  for(const side of [-1,1]) for(let j=0;j<5;j++) {
    if(side===1 && j===2) continue;
    lancet(side,-L+(j+.5)*bay,j);
  }

  // Recessed royal confection: stepped sponge, jam, piped edges, crown.
  {
    const x=B+.34;
    for(let i=0;i<3;i++) {
      const w=5.2-i*.8, d=7.48-i*.94;
      slab(inner,x+i*.18,0,w,d,.12+i*.47,.58+i*.47,i===1?C.berry:C.honey,HALL);
      slab(inner,x+i*.18,0,w+.06,d+.08,.58+i*.47,.73+i*.47,C.cream,HALL);
    }
    slab(inner,x+.19,0,3.04,4.54,1.67,2.75,C.caramel,HALL);
    slab(inner,x+.19,0,3.17,4.66,2.75,3.08,C.cream,HALL);
    slab(inner,x-.13,0,2.78,3.93,3.09,3.57,C.rose,HALL);
    const P=frame(B+1.78,0,-PI/2);
    archFan(inner,P,2.85,5.45,6.20,.01,C.gold,HALL);
    archFan(inner,P,3.11,4.91,5.56,.14,C.cream,HALL);
    archFan(inner,P,3.24,4.36,5.05,.22,C.berry,HALL);
    star(glow,P,0,6.63,1.27,C.lemon,LIGHT,.32,6);
    for(const e of [-1,1]) {
      slab(inner,x-.15,e*2.19,.88,.72,2.78,4.81,C.honey,HALL);
      ball(inner,x-.36,4.83,e*2.19,.60,.45,.49,C.cream,HALL,smallN,4);
      ball(glow,x-.36,5.22,e*2.19,.27,.32,.27,C.rose,LIGHT,smallN,4);
    }
    for(let i=-2;i<=2;i++) {
      const y=9.22+.56*(1-Math.abs(i)*.5);
      ring(inner,B+1.63,i*.90,8.12,y,.45,0,C.gold,HALL,6);
      ball(glow,B+1.63,y,i*.90,.19,.24,.19,SWEETS[i+2],LIGHT,6,3);
    }
  }

  // Sample the road itself, including crossfall. The runner is a single
  // thin, offset sheet, never a raised platform. Side tiles stop outside it.
  const step=low?2:1, samples=[];
  for(let s=690;s<=742;s+=step) samples.push(s);
  const strips=low?4:8;
  for(let i=0;i<samples.length-1;i++) {
    const s=samples[i],t=samples[i+1];
    const wp=(ss,u)=>roadPoint(ss,-u*hw(ss)*.925,.036);
    const uv=(ss,u)=>[u,ss-690];
    for(let j=0;j<strips;j++) {
      const a=-1+2*j/strips,b=-1+2*(j+1)/strips;
      carpet.quad(wp(s,a),wp(s,b),wp(t,b),wp(t,a),j===0||j===strips-1?C.wine:C.red,CARPET,
        [uv(s,a),uv(s,b),uv(t,b),uv(t,a)]);
    }
    for(const side of [-1,1]) {
      if(low) {
        for(const u of [.84,.958]) {
          const p=(ss,v)=>roadPoint(ss,-side*v*hw(ss)*.925,.045);
          carpet.quad(p(s,u),p(s,u+.021),p(t,u+.021),p(t,u),C.gold,CARPET);
        }
      }
      const floorPoint=(ss,f)=>{
        const e=roadPoint(ss,-side*(hw(ss)+.08),.018);
        return [mix(e[0],side*(B+.08),f),e[1]-.015*f,e[2]];
      };
      const tileCount=low?6:1;
      for(let j=0;j<tileCount;j++) {
        const a=j/tileCount,b=(j+1)/tileCount;
        inner.quad(floorPoint(s,a),floorPoint(s,b),floorPoint(t,b),floorPoint(t,a),
          (i+j)%2?C.cream:C.plum,TILE);
      }
    }
  }

  // A single chandelier mesh is instanced at three swinging pivots. Local
  // origin is at the suspension point, not the candy wheel's centre.
  {
    const g=chandelier, base=-12.26;
    ring(g,0,0,base+.37,0,.073,.073,C.gold,HALL,Q(5,7,8));
    lathe(g,0,0,[[base-1.13,0],[base-.52,1.28,C.gold],[base-.14,1.54,C.berry],
      [base+.15,1.56,C.cream],[base+.36,1.14,C.gold],[base+.75,.47,C.honey],[base+1.35,0,C.gold]],Q(8,14,20),HALL);
    const loop=[];
    const count=Q(6,8,10),segments=Q(12,24,36);
    for(let i=0;i<=segments;i++) loop.push([3.13*sin(TAU*i/segments),base-.22,3.13*cos(TAU*i/segments)]);
    pipe(g,loop,.13,C.gold,HALL,Q(3,5,6));
    for(let i=0;i<count;i++) {
      const a=TAU*i/count, x=3.10*sin(a),z=3.10*cos(a),y=base-.18;
      line(g,[.78*sin(a),base+.27,.78*cos(a)],[x,y,z],.091,C.gold,HALL,Q(3,4,5));
      line(g,[x,y-.55,z],[x,y+.49,z],.073,C.cream,HALL,Q(3,4,5));
      const P=frame(x,z,PI+a*.27),yy=y+.93;
      disc(g,P,0,yy,.75,C.cream,LIGHT,0,Q(8,14,20));
      const n=Q(9,18,28);
      for(let k=0;k<n;k++) {
        const spiral=(t,off)=>{
          const rr=.085+.605*t+off,angle=t*TAU*1.84;
          return P(rr*cos(angle),yy+rr*sin(angle),.035);
        };
        g.quad(spiral(k/n,-.064),spiral(k/n,.064),spiral((k+1)/n,.064),spiral((k+1)/n,-.064),SWEETS[i%6],LIGHT);
      }
      if(!low) {
        ball(g,x,y-.68,z,.25,.44,.25,GLASS[(i+2)%6],LIGHT,8,4);
        if(i%2===0) line(g,[0,base+3.46,0],[x,y+.12,z],.043,C.gold,HALL,4);
      }
    }
    ball(g,0,base-1.27,0,.64,.85,.64,C.lemon,LIGHT,Q(6,10,14),Q(3,5,6));
  }

  // Material and draw-call assembly. The phone path contains no custom GLSL.
  const time={value:0};
  function shader(extra={}) {
    return new THREE.ShaderMaterial({
      vertexColors:true,side:THREE.DoubleSide,fog:true,
      uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        clock:time,worldToCastle:{value:inverse},
        sunDir:{value:new THREE.Vector3(.53,.69,.28).normalize()},
        wallX:{value:B},bay:{value:bay},hallHalf:{value:L}},
      vertexShader,fragmentShader,...extra
    });
  }
  const lambert=low?new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}):null;
  const basic=low?new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}):null;
  const opaque=low?null:shader();
  const groundMat=low?new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}):shader({
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const stats={drawCalls:0,triangles:0,quality};
  function register(mesh,name,instances=1) {
    mesh.name=name;mesh.castShadow=false;mesh.receiveShadow=false;
    castle.add(mesh);
    const g=mesh.geometry;
    stats.drawCalls++;
    stats.triangles+=(g.index?g.index.count:g.attributes.position.count)/3*instances;
    return mesh;
  }
  function finish(batch,mat,name) {
    if(!batch.p.length) return null;
    return register(new THREE.Mesh(batch.geometry(),mat),name);
  }
  finish(outer,low?lambert:opaque,'Baked gingerbread • keep, towers and icing');
  finish(inner,low?basic:opaque,'Throne hall • vault, galleries and tiled floors');
  finish(glow,low?basic:opaque,'Luminous candy • windows and jewels');
  const flagMesh=finish(flags,low?lambert:opaque,'Sugar pennants');
  const runner=finish(carpet,groundMat,'Road-fitted royal carpet');
  runner.renderOrder=1;
  if(!low) {
    const glassMat=shader({transparent:true,depthWrite:false,forceSinglePass:true});
    const stained=finish(glass,glassMat,'Translucent stained sugar glass');
    stained.renderOrder=3;
    const rayMat=shader({transparent:true,depthWrite:false,forceSinglePass:true,
      blending:THREE.AdditiveBlending,defines:{SHAFT_PASS:1}});
    const shafts=finish(rays,rayMat,'Prismatic window shafts');
    shafts.renderOrder=4;
  }
  // One reusable iced sugar-block geometry for all battlements.
  const cube=new Batch(low);
  box(cube,0,0,0,1,1,1,C.cream,ROOF);
  const cubeMesh=new THREE.InstancedMesh(cube.geometry(),low?lambert:opaque,blocks.length);
  const dummy=new THREE.Object3D();
  blocks.forEach(([x,y,z,w,h,d,a],i)=>{
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,a,0);
    dummy.updateMatrix();cubeMesh.setMatrixAt(i,dummy.matrix);
  });
  cubeMesh.instanceMatrix.needsUpdate=true;
  cubeMesh.computeBoundingSphere();
  register(cubeMesh,'Sugar-cube battlements',blocks.length);
  const chand=new THREE.InstancedMesh(chandelier.geometry(),low?basic:opaque,3);
  chand.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  register(chand,'Three swinging lollipop chandeliers',3);
  const pivotY=spring+rise-.38;
  const flagRest=low?flagMesh.geometry.attributes.position.array.slice():null;
  function animate(t) {
    time.value=t;
    for(let i=0;i<3;i++) {
      dummy.position.set(0,pivotY,(i-1)*2*L/3);
      dummy.scale.setScalar(1);
      dummy.rotation.set(.035*sin(t*.93+i*2.23),.11*sin(t*.51+i),.068*sin(t*1.12+i*1.78));
      dummy.updateMatrix();chand.setMatrixAt(i,dummy.matrix);
    }
    chand.instanceMatrix.needsUpdate=true;
    if(low) {
      const attrs=flagMesh.geometry.attributes, p=attrs.position.array,d=attrs.detail.array;
      for(let i=0;i<p.length;i+=3) {
        const u=d[i+1];
        p[i+2]=flagRest[i+2]+u*.34*sin(u*7.5-t*3.6+flagRest[i]*.31);
        p[i+1]=flagRest[i+1]+u*.10*sin(u*6.0-t*3.6);
      }
      attrs.position.needsUpdate=true;
    }
  }
  animate(0);
  chand.computeBoundingSphere();
  if(chand.boundingSphere) chand.boundingSphere.radius+=2.1;
  if(flagMesh.geometry.boundingSphere) flagMesh.geometry.boundingSphere.radius+=.8;
  castle.userData.zamek={...stats,roadLength:2*D,clearHalfWidth:W,
    archSpring:K,foundation:F,highestPoint:71.91};
  animate.stats=castle.userData.zamek;
  animate.group=castle;
  return animate;
}
