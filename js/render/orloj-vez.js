import * as THREE from 'three';

// Caramel Clockwork — the Orloj
// All architectural coordinates are in metres in the frame of the central station.
// +Z is forward, +X is the driver's LEFT, and Y is relative to the road.
export function buildOrlojTower(root, track, quality) {
  const low = quality === 'low';
  const high = quality === 'high';
  const rich = !low;
  const PI = Math.PI, TAU = PI * 2;
  const sin = Math.sin, cos = Math.cos;
  const road = track.main;
  const station = road.at(1015, 0, {});
  const scene = new THREE.Group();
  scene.name = 'Caramel Orloj | 1015';
  scene.position.set(station.x, station.y, station.z);
  scene.rotation.y = station.yaw;
  root.add(scene);

  const V = THREE.Vector3;
  const M = THREE.Matrix4;
  const C = THREE.Color;
  const vec = (x, y, z) => new V(x, y, z);
  const tr = (x, y, z) => new M().makeTranslation(x, y, z);
  const rx = a => new M().makeRotationX(a);
  const ry = a => new M().makeRotationY(a);
  const rz = a => new M().makeRotationZ(a);
  const frame = (x, y, z, r) => {
    const m = tr(x, y, z);
    if (r) m.multiply(r);
    return m;
  };
  const I = new M();
  let seed = 0x1da72e53;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // Material families, shared by all batches. Colours are converted to linear here.
  const brick = 0, metal = 1, biscuit = 2, icing = 3, enamel = 4;
  const light = 5, dial = 6, stone = 7, glass = 8;
  const swatch = (hex, family) => ({ c: new C(hex), k: family });
  const caramel = swatch(0xd77832, brick);
  const toffee = swatch(0x9d4622, brick);
  const cocoa = swatch(0x57283a, stone);
  const fudge = swatch(0x361e33, stone);
  const wafer = swatch(0xe4a157, biscuit);
  const walnut = swatch(0x77402c, biscuit);
  const brass = swatch(0xf6b64b, metal);
  const paleGold = swatch(0xffdc86, metal);
  const bronze = swatch(0xad592b, metal);
  const copper = swatch(0xd96f41, metal);
  const darkMetal = swatch(0x593447, metal);
  const cream = swatch(0xffe7b0, icing);
  const mint = swatch(0x53d4bd, enamel);
  const darkMint = swatch(0x208992, enamel);
  const berry = swatch(0xd63a64, enamel);
  const marzipan = swatch(0xffb8a0, icing);
  const ink = swatch(0x202443, enamel);
  const honey = swatch(0xffb838, light);
  const candle = swatch(0xffe794, light);
  const ice = swatch(0x75ffe8, light);
  const clockFace = swatch(0xffe0a0, dial);
  const blueGlass = swatch(0x46a69e, glass);

  // Non-indexed triangle writer. Transform objects while building, not at render time.
  // Attribute aKind.y distinguishes baked indoor illumination from exterior sunlight.
  class Batch {
    constructor() {
      this.p = []; this.n = []; this.c = []; this.k = [];
      this.matrix = new M();
      this.indoor = 0;
      this.tint = 1;
    }
    scope(m, fn) {
      const previous = this.matrix;
      this.matrix = previous.clone().multiply(m);
      fn();
      this.matrix = previous;
    }
    room(value, fn) {
      const old = this.indoor;
      this.indoor = value;
      fn();
      this.indoor = old;
    }
    point(a) { return vec(a[0], a[1], a[2]).applyMatrix4(this.matrix); }
    put(p, n, mat, shade) {
      const s = shade * this.tint;
      this.p.push(p.x, p.y, p.z);
      this.n.push(n.x, n.y, n.z);
      this.c.push(mat.c.r * s, mat.c.g * s, mat.c.b * s);
      this.k.push(mat.k, this.indoor);
    }
    tri(a, b, c, mat, shade = 1) {
      const A = this.point(a), B = this.point(b), D = this.point(c);
      const n = B.clone().sub(A).cross(D.clone().sub(A)).normalize();
      this.put(A, n, mat, shade);
      this.put(B, n, mat, shade);
      this.put(D, n, mat, shade);
    }
    quad(a, b, c, d, mat, shade = 1) {
      const A = this.point(a), B = this.point(b), D = this.point(c), E = this.point(d);
      const n = B.clone().sub(A).cross(D.clone().sub(A)).normalize();
      this.put(A, n, mat, shade); this.put(B, n, mat, shade);
      this.put(D, n, mat, shade); this.put(A, n, mat, shade);
      this.put(D, n, mat, shade); this.put(E, n, mat, shade);
    }
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      g.setAttribute('aKind', new THREE.Float32BufferAttribute(this.k, 2));
      g.computeBoundingSphere();
      this.p = this.n = this.c = this.k = null;
      return g;
    }
  }

  const building = new Batch();
  const moving = new Batch();
  let B = building;
  const scope = (m, fn) => B.scope(m, fn);
  const room = fn => B.room(1, fn);
  const q = (...args) => B.quad(...args);
  const tri = (...args) => B.tri(...args);
  const arcN = low ? 12 : high ? 40 : 28;
  const roundN = low ? 8 : high ? 24 : 16;

  function box(x, y, z, w, h, d, mat) {
    const a = x - w / 2, b = x + w / 2;
    const l = y - h / 2, u = y + h / 2;
    const f = z - d / 2, g = z + d / 2;
    q([a,l,g],[b,l,g],[b,u,g],[a,u,g],mat);
    q([b,l,f],[a,l,f],[a,u,f],[b,u,f],mat);
    q([a,l,f],[a,l,g],[a,u,g],[a,u,f],mat,.92);
    q([b,l,g],[b,l,f],[b,u,f],[b,u,g],mat,.92);
    q([a,u,g],[b,u,g],[b,u,f],[a,u,f],mat,1.07);
    q([a,l,f],[b,l,f],[b,l,g],[a,l,g],mat,.72);
  }

  // Surface of revolution around local Y. Profile entries are radius, height.
  function lathe(x, y, z, profile, mat, n = roundN, caps = false) {
    for (let i = 0; i < n; i++) {
      const a = TAU * i / n, b = TAU * (i + 1) / n;
      const p = (r, h, t) => [x + r * cos(t), y + h, z + r * sin(t)];
      for (let j = 1; j < profile.length; j++) {
        const [r0,h0] = profile[j-1], [r1,h1] = profile[j];
        const m = Array.isArray(mat) ? mat[(j-1) % mat.length] : mat;
        if (r1 === 0) tri(p(r0,h0,a),p(0,h1,a),p(r0,h0,b),m);
        else if (r0 === 0) tri(p(0,h0,a),p(r1,h1,a),p(r1,h1,b),m);
        else q(p(r0,h0,a),p(r1,h1,a),p(r1,h1,b),p(r0,h0,b),m);
      }
      if (caps) {
        const first = profile[0], last = profile[profile.length - 1];
        const m = Array.isArray(mat) ? mat[0] : mat;
        if (first[0]) tri(p(0,first[1],a),p(first[0],first[1],a),p(first[0],first[1],b),m);
        if (last[0]) tri(p(0,last[1],a),p(last[0],last[1],b),p(last[0],last[1],a),m);
      }
    }
  }
  function cyl(x, y, z, r, h, mat, n = roundN) {
    lathe(x,y,z,[[r,-h/2],[r,h/2]],mat,n,true);
  }
  function ball(x, y, z, r, mat, n = low ? 5 : 10, sy = 1) {
    const profile = [[0,-r*sy]];
    const steps = low ? 3 : high ? 6 : 4;
    for (let i = 1; i < steps; i++) {
      const a = PI*i/steps;
      profile.push([r*sin(a),-r*cos(a)*sy]);
    }
    profile.push([0,r*sy]);
    lathe(x,y,z,profile,mat,n);
  }
  function rod(a, b, r, mat, n = 6) {
    const v = vec(...b).sub(vec(...a));
    const len = v.length();
    if (len < .00001) return;
    const rot = new THREE.Quaternion().setFromUnitVectors(vec(0,1,0),v.normalize());
    const m = new M().makeRotationFromQuaternion(rot);
    m.setPosition(vec(...a).add(vec(...b)).multiplyScalar(.5));
    scope(m, () => lathe(0,0,0,[[r,-len/2],[r,len/2]],mat,n));
  }
  // Annular extrusions in XY, outward face toward +Z.
  function ring(x, y, z, ri, ro, depth, mat, n = arcN, start = 0, end = TAU) {
    const p = (a,r,h) => [x+r*cos(a),y+r*sin(a),z+h];
    for (let i = 0; i < n; i++) {
      const a = start + (end-start)*i/n, b = start+(end-start)*(i+1)/n;
      const h = depth / 2;
      q(p(a,ri,h),p(a,ro,h),p(b,ro,h),p(b,ri,h),mat);
      if (depth > 0) {
        q(p(b,ri,-h),p(b,ro,-h),p(a,ro,-h),p(a,ri,-h),mat,.82);
        q(p(a,ro,-h),p(b,ro,-h),p(b,ro,h),p(a,ro,h),mat,.93);
        q(p(b,ri,-h),p(a,ri,-h),p(a,ri,h),p(b,ri,h),mat,.71);
      }
    }
  }
  function disc(x, y, z, r, mat, n = arcN) {
    for (let i = 0; i < n; i++) {
      const a = TAU*i/n, b = TAU*(i+1)/n;
      tri([x,y,z],[x+r*cos(a),y+r*sin(a),z],[x+r*cos(b),y+r*sin(b),z],mat);
    }
  }
  function roundBar(x,y,z,r,h,mat,n=roundN) {
    scope(frame(x,y,z,rx(PI/2)),()=>cyl(0,0,0,r,h,mat,n));
  }
  function horizontalRing(x,y,z,ri,ro,d,mat,n=arcN) {
    scope(frame(x,y,z,rx(-PI/2)),()=>ring(0,0,0,ri,ro,d,mat,n));
  }
  function diamond(x,y,z,w,h,mat) {
    q([x,y-h,z],[x+w,y,z],[x,y+h,z],[x-w,y,z],mat);
  }

  // Packed, repeatable microstructure: soft pastry pores, grain and hammered metal.
  function makeGrain() {
    const N = 256, pixels = new Uint8Array(N*N*4);
    const lattice = new Float32Array(N*N);
    for (let i=0;i<lattice.length;i++) lattice[i]=random();
    function noise(x,y,n) {
      x*=n; y*=n;
      const ix=Math.floor(x), iy=Math.floor(y);
      let a=x-ix,b=y-iy;
      a=a*a*(3-2*a); b=b*b*(3-2*b);
      const at=(u,v)=>lattice[((v+n)%n)*N+(u+n)%n];
      return (at(ix,iy)*(1-a)+at(ix+1,iy)*a)*(1-b)
        +(at(ix,iy+1)*(1-a)+at(ix+1,iy+1)*a)*b;
    }
    for(let j=0;j<N;j++) for(let i=0;i<N;i++) {
      const x=i/N,y=j/N,k=(j*N+i)*4;
      const a=noise(x,y,4), b=noise(x,y,16), c=noise(x,y,64);
      pixels[k]=255*(.48*a+.32*b+.2*c);
      pixels[k+1]=128+85*sin(TAU*(y*13+a*2+b*.45))+35*(c-.5);
      pixels[k+2]=255*(.55*c+.45*random());
      pixels[k+3]=255;
    }
    const t=new THREE.DataTexture(pixels,N,N,THREE.RGBAFormat);
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.magFilter=THREE.LinearFilter;
    t.minFilter=THREE.LinearMipmapLinearFilter;
    t.generateMipmaps=true; t.needsUpdate=true;
    return t;
  }

  // Engraving plate. Everything, including the Roman alphabet strokes and twelve
  // constellation medallions, is plotted into a linear mask, without a canvas.
  function makeEngraving() {
    const N=high?1024:512;
    const px=new Uint8Array(N*N*4);
    function plot(x,y,r,channel,value=255) {
      const X=(x*.5+.5)*N, Y=(y*.5+.5)*N, R=Math.max(.65,r*N*.5);
      for(let j=Math.max(0,Math.floor(Y-R-1));j<=Math.min(N-1,Math.ceil(Y+R+1));j++)
        for(let i=Math.max(0,Math.floor(X-R-1));i<=Math.min(N-1,Math.ceil(X+R+1));i++) {
          const d=Math.hypot(i+.5-X,j+.5-Y);
          const a=Math.max(0,Math.min(1,R+.5-d));
          const k=(j*N+i)*4+channel;
          px[k]=Math.max(px[k],Math.round(value*a));
        }
    }
    function line(a,b,w,c) {
      const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*N*.75));
      for(let i=0;i<=n;i++) plot(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,w,c);
    }
    const polar=(a,r)=>[sin(a)*r,cos(a)*r];
    for(let i=0;i<N*N;i++) px[i*4+3]=255;
    for(let i=0;i<120;i++) {
      const a=i*TAU/120;
      line(polar(a,i%10===0?.893:i%5===0?.918:.936),polar(a,.964),i%10===0?.007:.0025,0);
    }
    const roman=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    const glyph={I:[[-1,1,1,1],[0,1,0,-1],[-1,-1,1,-1]],V:[[-1,1,0,-1],[0,-1,1,1]],X:[[-1,1,1,-1],[-1,-1,1,1]]};
    for(let i=0;i<12;i++) {
      const a=i*TAU/12, text=roman[i];
      const local=(x,y)=>[sin(a)*y+cos(a)*x,cos(a)*y-sin(a)*x];
      for(let j=0;j<text.length;j++) {
        const ox=(j-(text.length-1)/2)*.058;
        for(const s of glyph[text[j]])
          line(local(ox+s[0]*.021,.802+s[1]*.06),local(ox+s[2]*.021,.802+s[3]*.06),.006,0);
      }
      const points=[];
      for(let j=0;j<5;j++) {
        const a0=TAU*j/5+i*.31;
        const r=.047+.031*random();
        points.push(local(cos(a0)*r,.573+sin(a0)*r));
      }
      for(let j=0;j<4;j++) line(points[j],points[j+1],.003,1);
      if(i%2===0) line(points[0],points[3],.003,1);
      for(const p of points) plot(p[0],p[1],.011,1);
      line(local(-.003,.46),local(-.003,.68),.0025,2);
      for(let j=0;j<16;j++) {
        const t=TAU*j/16,t1=TAU*(j+1)/16;
        line(local(.092*cos(t),.573+.092*sin(t)),local(.092*cos(t1),.573+.092*sin(t1)),.002,2);
      }
    }
    for(let i=0;i<64;i++) {
      const a=i*TAU/64;
      const r=i%2===0?.425:.35;
      line(polar(a,r),polar(a+TAU/128,.28),.003,2);
      line(polar(a+TAU/128,.28),polar(a+TAU/64,r),.003,2);
    }
    const t=new THREE.DataTexture(px,N,N,THREE.RGBAFormat);
    t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;
    t.generateMipmaps=true;t.needsUpdate=true;
    return t;
  }

  const uniforms=rich?THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {uTime:{value:0},uGrain:{value:null},uPlate:{value:null}}
  ]):null;
  if(rich) { uniforms.uGrain.value=makeGrain(); uniforms.uPlate.value=makeEngraving(); }

  const vertexShader=`
    #include <common>
    #include <fog_pars_vertex>
    attribute vec2 aKind;
    varying vec3 vP;
    varying vec3 vN;
    varying vec3 vWorld;
    varying vec3 vTint;
    varying vec2 vKind;
    void main(){
      vec4 p=vec4(position,1.0);
      vec3 n=normal;
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
        n=mat3(instanceMatrix)*n;
      #endif
      vP=p.xyz;
      vN=normalize(n);
      vTint=color;
      vKind=aKind;
      vec4 world=modelMatrix*p;
      vWorld=world.xyz;
      vec4 mvPosition=viewMatrix*world;
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }
  `;
  const fragmentShader=`
    #include <common>
    #include <fog_pars_fragment>
    uniform sampler2D uGrain;
    uniform sampler2D uPlate;
    uniform float uTime;
    uniform mat4 modelMatrix;
    varying vec3 vP;
    varying vec3 vN;
    varying vec3 vWorld;
    varying vec3 vTint;
    varying vec2 vKind;
    float hash21(vec2 p){
      vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float band(float a,float w,float x){
      float aa=max(fwidth(x),.0001);
      return 1.0-smoothstep(w-aa,w+aa,abs(x-a));
    }
    void main(){
      vec3 N=normalize(vN);
      if(!gl_FrontFacing) N=-N;
      vec3 an=abs(N);
      vec2 uv=an.y>max(an.x,an.z)?vP.xz:(an.x>an.z?vP.zy:vP.xy);
      float k=vKind.x;
      float indoor=vKind.y;
      vec3 base=vTint;
      vec3 grain=texture2D(uGrain,uv*.19).rgb;
      vec3 fine=texture2D(uGrain,uv*vec2(.68,1.52)).rgb;
      float relief=.012*(grain.b-.5);
      float gloss=.18;
      float emission=0.0;
      if(k<.5 || (k>6.5 && k<7.5)) {
        vec2 cells=uv*(k<.5?vec2(.43,.88):vec2(.32,.63));
        cells.x+=.5*mod(floor(cells.y),2.0);
        vec2 id=floor(cells);
        vec2 edge=min(fract(cells),1.0-fract(cells));
        float d=min(edge.x*2.1,edge.y);
        float aa=min(.09,max(.004,fwidth(d)));
        float fill=smoothstep(.022-aa,.073+aa,d);
        float ridge=smoothstep(.025,.13,d);
        float bake=hash21(id);
        base*=mix(.39,1.0,fill)*(.83+.29*bake+.19*(grain.r-.5));
        base+=vec3(.085,.035,.009)*band(.085,.014,d);
        relief+=.058*ridge+.017*grain.r;
        gloss=k<.5?.33:.13;
      } else if(k<1.5) {
        float scratch=texture2D(uGrain,uv*vec2(.075,1.8)).g;
        base*=.86+.16*grain.r+.12*scratch;
        relief+=.003*scratch;
        gloss=.88;
      } else if(k<2.5) {
        float stripe=fract(uv.y*.52+.025*grain.r);
        float groove=smoothstep(.007,.04,min(stripe,1.0-stripe));
        base*=.69+.32*grain.g+.13*fine.b;
        base*=.73+.27*groove;
        relief+=.018*grain.g+.028*groove;
        gloss=.08;
      } else if(k<3.5) {
        float piping=.5+.5*cos(uv.x*13.0+grain.r*2.0);
        base*=.94+.055*piping+.055*grain.r;
        relief+=.016*piping;
        gloss=.31;
      } else if(k<4.5) {
        base*=.88+.2*grain.r+.06*fine.b;
        gloss=.65;
      } else if(k<5.5) {
        emission=1.75+.16*grain.r+.045*sin(uTime*2.5+vP.y);
        base*=.87+.2*grain.g;
      } else if(k<6.5) {
        vec2 face=vec2(abs(vN.z)>.5?vP.x:vP.z,vP.y-50.0);
        if(vN.z<-.5 || vN.x>.5) face.x=-face.x;
        face/=10.0;
        float r=length(face);
        vec3 printMask=texture2D(uPlate,face*.5+.5).rgb;
        float inner=1.0-smoothstep(.685,.7,r);
        base=mix(vec3(.99,.69,.33),vec3(.028,.055,.13),inner);
        base=mix(base,vec3(.015,.16,.20),1.0-smoothstep(.43,.445,r));
        float lines=band(.976,.009,r)+band(.888,.005,r)+band(.703,.009,r)
          +band(.682,.004,r)+band(.445,.009,r)+band(.276,.005,r);
        base=mix(base,vec3(.99,.54,.12),clamp(lines+printMask.b,0.0,1.0));
        base=mix(base,vec3(.084,.026,.047),printMask.r);
        base+=printMask.g*vec3(.7,1.3,1.25);
        relief+=.026*lines-.024*printMask.r;
        base*=.92+.17*grain.r;
        gloss=.43;
      } else {
        float lead=band(.5,.022,fract(uv.x*.6+uv.y*.35))
          +band(.5,.022,fract(uv.x*.6-uv.y*.35));
        base*=.88+.2*grain.r;
        base=mix(base,vec3(.13,.07,.045),clamp(lead,0.0,1.0));
        emission=.52;
        gloss=.5;
      }
      // Screen-space bump gradient, in tower-local space. No tangent buffer.
      vec3 dpdx=dFdx(vP),dpdy=dFdy(vP);
      vec3 r1=cross(dpdy,N),r2=cross(N,dpdx);
      float det=dot(dpdx,r1);
      vec3 gradient=(dFdx(relief)*r1+dFdy(relief)*r2)*sign(det);
      N=normalize(N-gradient/max(abs(det),.00001));
      vec3 wn=normalize(mat3(modelMatrix)*N);
      vec3 eye=normalize(cameraPosition-vWorld);
      vec3 sun=normalize(vec3(.53,.69,.28));
      float ndl=max(0.0,dot(wn,sun));
      float rim=pow(1.0-max(0.0,dot(wn,eye)),3.0);
      vec3 sky=mix(vec3(.31,.19,.23),vec3(.72,.81,.94),wn.y*.5+.5);
      vec3 exterior=base*(sky*.75+vec3(1.0,.88,.73)*ndl*1.08);
      vec3 halfV=normalize(sun+eye);
      float spec=pow(max(0.0,dot(wn,halfV)),mix(15.0,85.0,gloss));
      exterior+=gloss*(spec*vec3(1.1,.91,.62)+rim*vec3(.18,.23,.29));
      // Independent baked hall lighting, deliberately unaffected by scene lights.
      float zdist=abs(mod(vP.z+4.5,9.0)-4.5);
      float dx=abs(abs(vP.x)-18.3);
      float dy=vP.y-8.6;
      float pool=1.0/(1.0+.085*(zdist*zdist+dx*dx+dy*dy));
      float opening=smoothstep(13.0,28.0,abs(vP.z));
      float skylight=1.0/(1.0+.009*dot(vP.xz,vP.xz));
      float occ=.7+.3*smoothstep(0.0,7.0,vP.y);
      vec3 interiorLight=vec3(.22,.125,.15)+vec3(1.03,.47,.125)*pool;
      interiorLight+=vec3(.28,.38,.42)*opening;
      interiorLight+=vec3(.26,.36,.38)*skylight*(.4+.6*max(N.y,0.0));
      vec3 interior=base*interiorLight*occ;
      vec3 localLamp=normalize(vec3((vP.x<0.0?-18.3:18.3)-vP.x,8.6-vP.y,-zdist+.01));
      vec3 reflected=reflect(-eye,wn);
      float glint=pow(max(0.0,dot(reflected,normalize(mat3(modelMatrix)*localLamp))),14.0);
      interior+=gloss*(vec3(.88,.37,.08)*(.14+pool)*glint+rim*vec3(.19,.12,.06));
      vec3 result=mix(exterior,interior,indoor)+base*emission;
      gl_FragColor=vec4(result,1.0);
      #include <fog_fragment>
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;
  const material=low?new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}):
    new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,vertexColors:true,
      side:THREE.DoubleSide,fog:true});

  // A small dynamic batch for rigid articulated subassemblies. The large wheels
  // use native GPU instancing below. No per-frame allocations for vertex updates.
  const motions=[];
  function articulated(base, animation, fn, interior = false) {
    const old=B; B=moving;
    const first=B.p.length/3;
    const previous=B.indoor;
    B.indoor=interior?1:0;
    fn();
    B.indoor=previous;
    motions.push({first,last:B.p.length/3,base,animation,work:new M()});
    B=old;
  }

  // Road-derived levels and massive stepped foundations.
  const cs=cos(station.yaw),sn=sin(station.yaw);
  function localRoad(s,d) {
    const p=road.at(s,d,{}), x=p.x-station.x,z=p.z-station.z;
    return [x*cs-z*sn,p.y-station.y,x*sn+z*cs];
  }
  let bottom=-57;
  for(let x=-28;x<=28;x+=7) for(let z=-30;z<=30;z+=6) {
    const wx=station.x+x*cs+z*sn,wz=station.z-x*sn+z*cs;
    const h=track.terrainH(wx,wz);
    if(Number.isFinite(h)) bottom=Math.min(bottom,h-station.y-5);
  }
  function blockBetween(x,z,w,d,y0,y1,mat) {
    box(x,(y0+y1)/2,z,w,y1-y0,d,mat);
  }
  blockBetween(0,0,50,54,bottom,-2.25,cocoa);
  blockBetween(0,0,51.5,55,bottom,bottom+5,fudge);
  blockBetween(0,0,50.8,54.6,-5.6,-4.6,bronze);
  blockBetween(0,0,50.4,54.4,-3.1,-2.1,wafer);
  for(const side of [-1,1]) {
    for(const z of [-24,-12,0,12,24]) {
      blockBetween(side*24.9,z,3.2,3.5,bottom,-2.35,toffee);
      if(rich) blockBetween(side*25.2,z,3.7,4.1,-8,-6,brass);
    }
    for(let i=0;i<4;i++) {
      const z=-18+i*12;
      scope(frame(side*25.05,-14,z,ry(side*PI/2)),()=>{
        ring(0,0,0,4.1,4.9,.36,bronze,low?6:16,0,PI);
        if(rich) {
          box(-4.5,-7,0,.8,14,.35,bronze);
          box(4.5,-7,0,.8,14,.35,bronze);
        }
      });
    }
  }

  // Shoulder tessellation follows the sampled ribbon. Its inner edge is outside
  // the gameplay shoulder, and no surface is painted over the turntable.
  room(()=>{
    for(const side of [-1,1]) {
      let prev=null;
      const count=low?12:36;
      for(let i=0;i<=count;i++) {
        const s=988+54*i/count;
        const hw=road.hw[road.index(s)];
        const edge=localRoad(s,-side*(hw+1.44));
        const y=edge[1]-.09;
        const row=[0,.15,.28,.56,.7,1].map(f=>[
          edge[0]+(side*20.6-edge[0])*f,y,edge[2]
        ]);
        if(prev) {
          if(low) q(prev[0],prev[5],row[5],row[0],walnut);
          else {
            const mats=[cocoa,brass,walnut,bronze,wafer];
            for(let j=0;j<5;j++) q(prev[j],prev[j+1],row[j+1],row[j],mats[j]);
          }
        }
        prev=row;
      }
    }
  });

  // The side walls are solids. A second inner lining carries the baked material.
  for(const s of [-1,1]) {
    blockBetween(s*22.45,0,4.9,54,-2.2,26.4,caramel);
    blockBetween(s*21.9,0,6.5,54,-2.1,1.1,toffee);
    blockBetween(s*22.8,0,5.1,54,24.7,27.1,cream);
    blockBetween(s*22.8,0,5.4,54.2,25.1,25.7,brass);
    room(()=>{
      box(s*19.94,12.5,0,.18,23,53.8,cocoa);
      box(s*19.72,2.15,0,.55,1.1,53.9,bronze);
      box(s*19.7,18.3,0,.55,.6,53.9,brass);
    });
    for(let i=0;i<7;i++) {
      const z=-27+i*9;
      blockBetween(s*24.65,z,2.1,1.55,-2.1,25.5,toffee);
      blockBetween(s*24.65,z,2.6,2.1,22.8,24.1,brass);
      room(()=>{
        blockBetween(s*19.35,z,1.25,1.3,.2,15.3,wafer);
        blockBetween(s*19.35,z,1.65,1.75,13.7,15.3,brass);
        if(rich) {
          blockBetween(s*19.25,z,1.5,1.65,.2,1.5,bronze);
          box(s*18.63,7.3,z,.16,11.4,.28,paleGold);
        }
      });
    }
  }

  // Barrel vault with an actual clear rectangular shaft at its crown. The upper
  // and lower skins are generated separately; there is no sky-facing hole.
  const vaultY=x=>14+10*Math.sqrt(Math.max(0,1-x*x/(18.7*18.7)));
  const xs=[];
  const vn=low?12:high?40:26;
  for(let i=0;i<=vn;i++) xs.push(-18.7*cos(PI*i/vn));
  xs.push(-10,10); xs.sort((a,b)=>a-b);
  for(let i=0;i<xs.length-1;i++) {
    const a=xs[i],b=xs[i+1],ya=vaultY(a),yb=vaultY(b);
    const spans=a>=-10.001&&b<=10.001?[[-27,-10],[10,27]]:[[-27,27]];
    for(const [u,v] of spans) {
      room(()=>q([a,ya,u],[b,yb,u],[b,yb,v],[a,ya,v],i%3===0?walnut:toffee));
      q([a,27,v],[b,27,v],[b,27,u],[a,27,u],copper);
    }
    for(const z of [-27,27]) {
      q([a,ya,z],[b,yb,z],[b,27,z],[a,27,z],caramel);
    }
    if(a>=-10.001&&b<=10.001) for(const z of [-10,10])
      room(()=>q([a,ya,z],[b,yb,z],[b,27,z],[a,27,z],bronze));
  }
  room(()=>{
    for(const s of [-1,1]) {
      box(s*10.08,24.3,0,.16,4.1,20,bronze);
      box(s*18.75,20.3,0,1.9,12.8,54,walnut);
    }
    for(const z of [-26.35,-18,-10,10,18,26.35]) {
      const n=low?10:24;
      for(let j=0;j<n;j++) {
        const a=PI*j/n,b=PI*(j+1)/n;
        const p=(t,r,d)=>[r*cos(t),14+(r/18.7)*10*sin(t),z+d];
        q(p(a,18.12,-.32),p(b,18.12,-.32),p(b,18.12,.32),p(a,18.12,.32),brass);
        q(p(a,18.12,.32),p(b,18.12,.32),p(b,18.8,.32),p(a,18.8,.32),bronze);
        if(rich) q(p(a,18.8,-.32),p(b,18.8,-.32),p(b,18.12,-.32),p(a,18.12,-.32),paleGold);
      }
      if(rich) for(const s of [-1,1]) {
        box(s*13.1,20.85,z,1.2,.82,1.1,bronze);
        ball(s*13.1,20.35,z,.32,honey,8);
      }
    }
    for(const x of [-15,-10,10,15])
      box(x,vaultY(x)-.15,0,.32,.42,53.8,brass);
  });

  // Portal archivolts, keystones, projecting imposts and scalloped icing.
  for(const side of [-1,1]) scope(frame(0,0,side*27,ry(side<0?PI:0)),()=>{
    for(const s of [-1,1]) {
      blockBetween(s*21.46,.2,5.75,1.65,-2.1,15.1,toffee);
      blockBetween(s*19.28,1.1,1.25,1.35,0,14.1,wafer);
      blockBetween(s*19.28,1.1,1.9,1.65,12.9,14.5,brass);
      blockBetween(s*19.28,1.1,1.8,1.6,-1,1.2,bronze);
      if(rich) {
        box(s*18.72,7.2,1.87,.19,11.5,.24,paleGold);
        box(s*21.45,7.1,1.15,1.1,10.8,.5,cocoa);
      }
    }
    const n=low?14:36;
    const bands=low?[[18.35,19.6,1.44,brass],[19.6,21.2,.92,cream]]:
      [[18.25,18.75,1.7,paleGold],[18.75,19.55,1.48,bronze],
       [19.55,20.7,1.21,wafer],[20.7,21.25,1.4,cream],[21.25,21.7,1.1,brass]];
    for(const [ri,ro,d,mat] of bands) for(let j=0;j<n;j++) {
      const a=PI*j/n,b=PI*(j+1)/n;
      const p=(t,r,h)=>[r*cos(t),14+r*.535*sin(t),h];
      const m=mat===wafer&&j%2===0?caramel:mat;
      q(p(a,ri,d),p(a,ro,d),p(b,ro,d),p(b,ri,d),m);
      if(rich) q(p(a,ri,.05),p(a,ri,d),p(b,ri,d),p(b,ri,.05),bronze);
    }
    box(0,25.1,1.35,2.8,3.1,1.2,brass);
    diamond(0,25.1,2.01,.91,1.25,berry);
    if(rich) for(let i=1;i<18;i++) {
      const a=PI*i/18;
      ball(20.01*cos(a),14+10.7*sin(a),1.38,.19,paleGold,6);
    }
    box(0,27.2,0,49.8,1.15,2.2,walnut);
    box(0,27.85,.2,50.2,.53,2.6,cream);
    for(let j=-5;j<=5;j++) {
      const x=j*4.2+.25*sin(j*7),h=.5+random()*1.45;
      lathe(x,27.65,1.32,[[0,-h],[.36,-h+.28],[.51,-.08],[.55,.14]],cream,low?5:9);
    }
  });

  function window(x,y,z,w,h,inside) {
    const pane=inside?honey:blueGlass;
    box(x,y,z,w,h,.18,pane);
    const bar=inside?bronze:brass;
    box(x-w*.52,y,z+.13,.19,h+.28,.26,bar);
    box(x+w*.52,y,z+.13,.19,h+.28,.26,bar);
    box(x,y-h*.5,z+.17,w+.45,.28,.38,bar);
    box(x,y+h*.5,z+.17,w+.45,.28,.38,bar);
    if(rich) {
      box(x,y,z+.16,.12,h,.17,bar);
      box(x,y+.5,z+.16,w,.13,.17,bar);
      diamond(x,y+.5,z+.27,.42,.76,inside?candle:mint);
      ring(x,y+h*.5,z+.09,w*.47,w*.56,.25,bar,12,0,PI);
      for(let j=0;j<6;j++) {
        const a=PI*j/6,b=PI*(j+1)/6;
        tri([x,y+h*.5,z],[x+w*.47*cos(a),y+h*.5+w*.47*sin(a),z],
          [x+w*.47*cos(b),y+h*.5+w*.47*sin(b),z],pane);
      }
    }
  }
  for(const s of [-1,1]) {
    for(let i=0;i<6;i++) {
      const z=-22.5+9*i;
      if(rich) scope(frame(s*24.95,0,z,ry(s*PI/2)),()=>window(0,12.1,0,4.2,8.8,false));
      room(()=>scope(frame(s*19.79,0,z,ry(-s*PI/2)),()=>{
        if(low) box(0,8.2,0,3.7,8.6,.22,honey);
        else window(0,8.2,0,4.3,8.8,true);
      }));
    }
  }

  // Gallery balconies are outside the clearance envelope, including their posts.
  room(()=>{
    for(const s of [-1,1]) {
      box(s*18.95,11.8,0,2.55,.56,52,walnut);
      box(s*17.72,11.62,0,.3,.62,52,brass);
      box(s*17.78,13.4,0,.22,.18,52,paleGold);
      if(rich) box(s*17.78,12.76,0,.14,.12,52,copper);
      for(let i=0;i<=(low?8:26);i++) {
        const z=-26+52*i/(low?8:26);
        box(s*17.78,12.65,z,.16,1.49,.16,brass);
      }
      for(const z of [-22.5,-13.5,-4.5,4.5,13.5,22.5]) {
        box(s*18.5,9.7,z,.32,2.4,.32,bronze);
        rod([s*18.5,10.7,z],[s*17.75,10.2,z],.14,brass);
        lathe(s*17.85,8.7,z,[[.58,-.87],[.75,-.58],[.68,.7],[.25,.95]],
          [bronze,candle,brass],low?5:10,true);
        if(rich) {
          cyl(s*17.85,8.05,z,.79,.14,brass,10);
          for(const m of [-1,1]) box(s*17.85,8.7,z+m*.67,.12,1.25,.11,bronze);
        }
      }
    }
  });

  // Gear blank: trapezoidal involute-like tooth flanks with tip land and root
  // clearance. Common module .4 m; all centres use the sum of pitch radii.
  const wheelSets=new Map();
  function wheelGeometry(teeth) {
    const old=B; B=new Batch();
    const R=.2*teeth, rootR=R-.235, tip=R+.185, inside=R-.91;
    const depth=low?.22:.33;
    const body=teeth===24?brass:copper;
    const edge=teeth===24?bronze:brass;
    const point=(r,t,z)=>[r*cos(t),r*sin(t),z];
    const profile=low?[[-.5,rootR],[-.22,tip],[.22,tip],[.5,rootR]]:
      [[-.5,rootR],[-.34,rootR],[-.24,R+.05],[-.17,tip],[.17,tip],[.24,R+.05],[.34,rootR],[.5,rootR]];
    for(let i=0;i<teeth;i++) {
      const a=TAU*i/teeth,step=TAU/teeth;
      for(let j=0;j<profile.length-1;j++) {
        const t0=a+profile[j][0]*step,t1=a+profile[j+1][0]*step;
        const r0=profile[j][1],r1=profile[j+1][1];
        q(point(inside,t0,depth),point(r0,t0,depth),point(r1,t1,depth),point(inside,t1,depth),body);
        if(rich) {
          q(point(inside,t1,-depth),point(r1,t1,-depth),point(r0,t0,-depth),point(inside,t0,-depth),body);
          q(point(r0,t0,-depth),point(r1,t1,-depth),point(r1,t1,depth),point(r0,t0,depth),j===3?paleGold:edge);
        }
      }
      if(rich) {
        const t0=a-step*.5,t1=a+step*.5;
        q(point(inside,t1,-depth),point(inside,t0,-depth),point(inside,t0,depth),point(inside,t1,depth),edge);
      }
    }
    const spokes=teeth===24?8:6;
    for(let i=0;i<spokes;i++) scope(rz(TAU*i/spokes),()=>{
      const w=R*.115;
      if(low) q([.42,-w,depth],[inside+.1,-w*.65,depth],[inside+.1,w*.65,depth],[.42,w,depth],body);
      else {
        box(inside*.5+.22,0,0,inside-.23,w*1.28,.49,body);
        box(inside*.5+.22,0,.27,inside-.48,w*.39,.1,paleGold);
        box(inside*.5+.22,0,-.27,inside-.48,w*.39,.1,paleGold);
        roundBar(inside+.32,0,.36,.105,.13,darkMetal,6);
        if(high) roundBar(inside+.32,0,-.36,.105,.13,darkMetal,6);
      }
    });
    if(low) {
      disc(0,0,depth+.015,.93,bronze,10);
      disc(0,0,depth+.025,.46,paleGold,8);
    } else {
      ring(0,0,0,.36,.98,.88,edge,20);
      ring(0,0,.46,.37,.76,.08,paleGold,18);
      ring(0,0,-.46,.37,.76,.08,paleGold,18);
      ring(0,0,.348,inside+.09,inside+.22,0,paleGold,teeth);
      ring(0,0,-.348,inside+.09,inside+.22,0,paleGold,teeth);
      roundBar(0,0,0,.36,1.13,darkMetal,12);
      roundBar(0,0,.57,.24,.12,mint,8);
      roundBar(0,0,-.57,.24,.12,mint,8);
    }
    const g=B.geometry();B=old;
    return g;
  }
  function wheel(teeth,base,speed,phase=0,indoor=true) {
    const key=teeth+(indoor?'i':'o');
    if(!wheelSets.has(key)) wheelSets.set(key,{teeth,indoor,items:[]});
    wheelSets.get(key).items.push({base,speed,phase});
  }
  function train(base,count,firstX,y,speed,indoor=true,reverse=false) {
    for(let i=0;i<count;i++) {
      const big=(i%2===0)!==reverse;
      const teeth=big?24:16;
      const sign=i%2===0?1:-1;
      const phase=i%2===0?0:PI/teeth;
      wheel(teeth,base.clone().multiply(tr(firstX+8*i,y,0)),sign*speed*24/teeth,phase,indoor);
    }
  }
  // Side-on paired trains, then a second countershaft behind the balconies.
  for(const s of [-1,1]) {
    const base=frame(s*18.89,0,0,ry(-s*PI/2));
    train(base,6,-20,6.25,.32*s,true,s<0);
    if(rich) {
      const rear=frame(s*19.15,0,0,ry(-s*PI/2));
      train(rear,6,-20,15.72,-.23*s,true,s>0);
    }
    room(()=>{
      for(let i=0;i<6;i++) {
        const z=-20+i*8;
        rod([s*17.78,6.25,z],[s*20.1,6.25,z],.35,darkMetal,8);
        if(rich) rod([s*17.87,15.72,z],[s*20.2,15.72,z],.31,bronze,8);
      }
    });
  }
  for(const z of [-17.2,16.8]) {
    train(frame(0,0,z),3,-8,17.2,z<0?.285:-.285,true,true);
    room(()=>{
      for(const x of [-8,0,8]) {
        rod([x,17.2,z-1.45],[x,17.2,z+1.45],.4,bronze,8);
        rod([x,17.2,z+.69],[x,22.5,z+.69],.24,brass);
        if(rich) {
          roundBar(x,17.2,z-.8,.72,.32,darkMetal,10);
          roundBar(x,17.2,z-.99,.39,.18,paleGold,8);
        }
      }
      rod([-18,17.2,z+.95],[18,17.2,z+.95],.31,bronze,8);
    });
  }
  // Front and rear exposed clockworks sit proud of the great cornice.
  for(const s of [-1,1]) {
    const f=frame(0,0,s*27.8,ry(s<0?PI:0));
    train(f,4,-12,30.5,.15*s,false);
    scope(f,()=>{
      for(const x of [-12,-4,4,12]) {
        roundBar(x,30.5,-.62,.5,2.4,bronze,8);
        rod([x,30.5,-.8],[x,27,-.8],.42,brass,6);
      }
    });
  }

  // Observatory shaft and oculus. Transparent sectors leave the rotating
  // machinery visible; the outer annulus is opaque stained glass and lead.
  room(()=>{
    for(const s of [-1,1]) {
      box(s*11.55,40.5,0,1.7,29,22.8,fudge);
      box(0,40.5,s*11.55,22.8,29,1.7,fudge);
    }
    box(0,55.3,0,23.8,1.1,23.8,walnut);
    horizontalRing(0,23.15,0,8.6,10.1,.52,brass,low?16:48);
    horizontalRing(0,23.01,0,7.9,8.6,.24,blueGlass,low?16:48);
    horizontalRing(0,22.87,0,7.74,7.99,.23,ice,low?16:48);
    horizontalRing(0,23.1,0,1.1,1.65,.32,brass,low?10:24);
    for(let i=0;i<(low?8:16);i++) {
      const a=TAU*i/(low?8:16);
      rod([1.5*cos(a),23.08,1.5*sin(a)],[9.8*cos(a),23.08,9.8*sin(a)],.105,paleGold,5);
      if(rich) ball(8.94*cos(a),22.8,8.94*sin(a),.24,i%2?ice:honey,6);
    }
    for(const x of [-6,6]) for(const z of [-6,6])
      rod([x,24,z],[x,52,z],.32,bronze,8);
  });
  for(let j=0;j<(low?1:3);j++) {
    const m=frame(0,27.5+j*6.3,0,rx(-PI/2));
    train(m,2,-4,0,.26*(j%2?-1:1));
    if(rich) wheel(16,m.clone().multiply(tr(4,6.4,0)),-.39,PI/16,true);
  }
  if(rich) {
    for(const s of [-1,1]) train(frame(s*9.5,0,0,ry(-s*PI/2)),2,-4,41,.19*s);
  }

  // Long pendulum. At rest its bottom is 11.8 m above the reference station.
  // The positive cosine of a swing only raises the bob from that lowest point.
  room(()=>{
    rod([-11,30.6,6.65],[11,30.6,6.65],.48,brass,10);
    roundBar(0,30.6,6.65,1.25,1.55,bronze,14);
  });
  articulated(frame(0,30.6,6.65),(t,m)=>m.makeRotationZ(.365*sin(t*1.08+.63)),()=>{
    box(0,-8,0,.48,16,.48,brass);
    if(rich) {
      box(-.42,-8,0,.13,15.6,.2,paleGold);
      box(.42,-8,0,.13,15.6,.2,paleGold);
    }
    roundBar(0,-16,0,2.72,.64,bronze,low?14:32);
    ring(0,-16,.36,2.15,2.64,.22,paleGold,low?14:32);
    disc(0,-16,.5,2.15,mint,low?14:32);
    ring(0,-16,-.36,2.15,2.64,.22,paleGold,low?14:32);
    disc(0,-16,-.5,2.15,mint,low?14:32);
    if(rich) for(let i=0;i<8;i++) {
      const a=i*TAU/8;
      ball(1.77*cos(a),-16+1.77*sin(a),.53,.17,cream,6);
    }
    roundBar(0,-16,0,.75,1.32,brass,10);
  },true);

  // Rocking anchor escapement and reciprocating pump rods on both sides.
  if(rich) {
    wheel(16,frame(0,18.2,-8.5),.39,0,true);
    articulated(frame(0,22,-8.5),(t,m)=>m.makeRotationZ(.17*sin(t*6.24)),()=>{
      for(const s of [-1,1]) {
        rod([0,0,0],[s*3.15,-1.65,0],.24,paleGold,8);
        rod([s*3.15,-1.65,0],[s*2.88,-2.46,0],.31,copper,8);
      }
      roundBar(0,0,0,.6,.88,brass,12);
    },true);
  }
  for(const s of [-1,1]) for(const z of (low?[-9,9]:[-18,-9,0,9,18])) {
    room(()=>{
      const x=s*18.18;
      cyl(x,3.45,z,.68,3.95,copper,low?6:12);
      cyl(x,5.3,z,.85,.43,brass,low?6:12);
      if(rich) cyl(x,1.55,z,.91,.48,bronze,12);
    });
    articulated(frame(s*18.18,6.4,z),(t,m)=>m.makeTranslation(0,1.12*sin(t*2.1+z*.25+s),0),()=>{
      cyl(0,0,0,.31,5.1,paleGold,low?6:10);
      cyl(0,2.38,0,.64,.52,bronze,low?6:10);
    },true);
  }

  // Upper tower is a hollow four-sided shell rather than a box filling the shaft.
  for(let face=0;face<4;face++) scope(ry(face*PI/2),()=>{
    box(0,45.8,12.43,25.3,37.6,1.36,caramel);
    box(0,34.2,13.17,26.6,1.4,1.5,walnut);
    box(0,35.05,13.4,26.8,.38,1.3,paleGold);
    box(0,62.5,13.12,26.4,1.65,1.2,bronze);
    box(0,63.65,13.43,27.5,.77,1.68,cream);
    for(const s of [-1,1]) {
      box(s*11.91,47.8,13.24,1.35,26.7,1.05,wafer);
      if(rich) box(s*11.94,48,13.84,.25,25.5,.33,brass);
      if(rich) for(let j=0;j<5;j++) diamond(s*11.9,38.8+j*4.8,14.05,.39,.83,j%2?mint:berry);
    }
    // Four complete astronomical clocks with physically layered bezels.
    roundBar(0,50,13.48,11.51,1.25,walnut,low?20:48);
    ring(0,50,14.15,10.0,11.35,.52,brass,low?24:64);
    ring(0,50,14.49,10.03,10.33,.18,cream,low?24:64);
    disc(0,50,14.49,10.04,low?cream:clockFace,low?24:64);
    if(rich) {
      ring(0,50,14.49,10.74,11.05,.19,copper,64);
      ring(0,50,14.55,11.2,11.46,.21,paleGold,64);
      for(let j=0;j<48;j++) {
        const a=j*TAU/48;
        if(j%2===0 || high) roundBar(10.58*sin(a),50+10.58*cos(a),14.57,.105,.2,paleGold,6);
      }
    }
    for(let j=0;j<12;j++) {
      const a=j*TAU/12;
      scope(frame(9.36*sin(a),50+9.36*cos(a),14.62,rz(-a)),()=>{
        box(0,0,0,j%3===0?.4:.22,j%3===0?1.08:.64,.15,low?ink:bronze);
      });
    }
    if(low) {
      disc(0,50,14.58,6.9,ink,20);
      ring(0,50,14.6,4.3,4.58,0,mint,20);
    }
    roundBar(0,50,15.22,.71,1.7,brass,12);
    if(rich) roundBar(0,50,16.12,.41,.17,berry,10);
  });
  for(let face=0;face<4;face++) {
    const f=ry(face*PI/2);
    for(let j=0;j<2;j++) {
      const base=f.clone().multiply(tr(0,50,14.91+j*.31));
      articulated(base,(t,m)=>m.makeRotationZ((j?-.8:1.65)-t*(j?.085:.007083333)),()=>{
        const len=j?8.68:6.34,w=j?.29:.47;
        q([-w,-1.47,0],[w,-1.47,0],[w*.56,len-.89,0],[-w*.56,len-.89,0],j?darkMint:ink);
        diamond(0,len-.89,0,w*1.69,.98,j?darkMint:ink);
        if(rich) {
          box(0,len*.42,.055,w*.43,len*.88,.09,paleGold);
          roundBar(0,-1.25,0,w*1.5,.2,brass,8);
        }
      });
    }
    articulated(f.clone().multiply(tr(0,50,14.77)),(t,m)=>m.makeRotationZ(.17+t*.052),()=>{
      ring(0,0,0,5.91,6.17,low?0:.14,paleGold,low?20:48);
      for(let j=0;j<(low?4:12);j++) {
        const a=TAU*j/(low?4:12);
        diamond(6.05*cos(a),6.05*sin(a),.1,.28,.38,j%2?mint:berry);
      }
      disc(6.04,0,.2,.64,honey,10);
      disc(-6.04,0,.2,.49,cream,10);
    });
  }

  // Corner oriels, pastry turrets, and open flying buttresses.
  function turret(x,z,r,y0,y1,top,accent) {
    const n=low?8:16;
    lathe(x,0,z,[[r*1.11,y0],[r*1.11,y0+1.2],[r,y0+2],[r,y1-1.4],[r*1.12,y1-.6],[r*1.12,y1]],
      [bronze,wafer,caramel,brass,cream],n,true);
    lathe(x,0,z,[[r*1.29,y1],[r*1.15,y1+1],[r*.65,y1+(top-y1)*.54],[.22,top]],
      [bronze,accent,accent],n,true);
    ball(x,top+.32,z,.58,paleGold,low?5:9);
    if(rich) {
      for(let j=0;j<8;j++) {
        const a=TAU*j/8;
        scope(frame(x+r*cos(a),y1-4.1,z+r*sin(a),ry(PI/2-a)),()=>{
          box(0,0,.08,r*.64,3.5,.2,honey);
          box(0,0,.23,.12,3.5,.15,bronze);
          box(0,-1.85,.16,r*.78,.23,.28,brass);
        });
      }
      horizontalRing(x,y1+1,z,r*.98,r*1.16,.3,cream,n);
      horizontalRing(x,y1-6.3,z,r*.95,r*1.08,.44,brass,n);
    }
  }
  for(const x of [-1,1]) for(const z of [-1,1]) {
    turret(x*22.65,z*22.7,3.5,-2.2,32.7,43.5,x*z>0?berry:darkMint);
    turret(x*12.46,z*12.46,2.01,35.2,62.3,71.4,x*z>0?darkMint:berry);
    const a=[x*22.5,31.2,z*21.4],b=[x*14,43.2,z*13.5];
    rod(a,b,1.05,wafer,low?6:10);
    rod([a[0],a[1]+.92,a[2]],[b[0],b[1]+.92,b[2]],.29,brass,6);
    if(rich) {
      for(let j=1;j<5;j++) {
        const u=j/5;
        const p=a.map((v,i)=>v+(b[i]-v)*u);
        rod([p[0],27.4,p[2]],p,.42,bronze,6);
      }
      rod([x*22,27.7,z*16.7],[x*13,38.2,z*10.5],.79,cream,8);
    }
  }

  // Confectioners' procession: gingerbread and peppermint sentries ride a
  // rotating carousel above the clocks, beneath an immovable copper canopy.
  cyl(0,64.65,0,15.22,1.43,walnut,low?16:36);
  cyl(0,65.36,0,15.53,.45,brass,low?16:36);
  cyl(0,68.7,0,9.8,6.8,cocoa,low?12:24);
  cyl(0,72.35,0,15.46,1.05,cream,low?16:36);
  cyl(0,73,0,15.76,.57,bronze,low?16:36);
  for(let i=0;i<(low?8:16);i++) {
    const a=i*TAU/(low?8:16),x=14.6*cos(a),z=14.6*sin(a);
    cyl(x,69,z,.32,6.95,brass,low?5:8);
    if(rich) {
      ball(x,71.63,z,.56,cream,7);
      ball(x,66.06,z,.44,berry,7);
    }
  }
  articulated(frame(0,65.65,0),(t,m)=>m.makeRotationY(t*.095+.22),()=>{
    const count=low?6:12;
    for(let i=0;i<count;i++) {
      const a=i*TAU/count;
      scope(frame(12.32*sin(a),0,12.32*cos(a),ry(a)),()=>{
        const coat=i%3===0?berry:i%3===1?darkMint:wafer;
        lathe(0,0,0,[[.86,.34],[.91,.69],[.62,2.32],[.43,2.59]],coat,low?6:10,true);
        ball(0,3.12,0,.86,i%2?marzipan:wafer,low?6:10);
        lathe(0,0,0,[[.94,3.61],[.82,3.86],[.15,4.81]],i%2?mint:berry,low?6:10,true);
        ball(0,4.89,0,.23,cream,5);
        if(rich) {
          for(const s of [-1,1]) {
            ball(s*.3,3.19,.799,.106,ink,6);
            rod([s*.58,2.15,0],[s*1.09,1.63,.16],.19,coat,6);
            ball(s*1.09,1.63,.16,.25,cream,6);
            box(s*.41,.23,.12,.56,.46,.79,walnut);
          }
          for(let j=0;j<3;j++) ball(0,1.07+j*.4,.79-j*.065,.11,paleGold,5);
          cyl(0,2.47,0,.78,.18,cream,10);
        }
      });
    }
  });

  // The open belfry has a swinging bell with a flared lip and separate clapper.
  function bell(r) {
    lathe(0,0,0,[[r,-r*1.43],[r*1.02,-r*1.29],[r*.84,-r*1.17],
      [r*.67,-r*.72],[r*.61,-r*.22],[r*.41,0],[r*.16,.08]],
      [paleGold,bronze,brass,brass,copper,brass],low?8:20,true);
    rod([0,-r*.75,0],[0,-r*1.55,0],r*.09,darkMetal,6);
    ball(0,-r*1.65,0,r*.17,bronze,low?5:8);
  }
  cyl(0,74.1,0,12.5,1.65,toffee,low?12:24);
  for(let i=0;i<8;i++) {
    const a=TAU*i/8+PI/8,x=10.85*cos(a),z=10.85*sin(a);
    cyl(x,81.2,z,1.05,14.7,wafer,low?6:12);
    cyl(x,75.5,z,1.42,1.4,brass,low?6:12);
    cyl(x,87.6,z,1.41,1.2,bronze,low?6:12);
    if(rich) {
      cyl(x,86.5,z,1.18,.47,cream,10);
      rod([x,79,z],[x*.76,87,z*.76],.33,copper,6);
    }
  }
  rod([-11,86.9,0],[11,86.9,0],.69,walnut,8);
  articulated(frame(0,86.75,0),(t,m)=>m.makeRotationZ(.3*sin(t*1.47+.65)),()=>bell(5.75));
  for(const s of [-1,1]) {
    articulated(frame(s*13.7,20.8,-.5),(t,m)=>m.makeRotationX(.22*sin(t*1.8+s)),()=>bell(2.36),true);
    room(()=>rod([s*13.7,20.7,-3],[s*13.7,20.7,2.1],.27,brass,6));
  }
  lathe(0,0,0,[[13.2,87.9],[14.1,88.9],[14.2,89.8],[11.9,91.1],
    [8.8,94.3],[6.24,97.7],[3.7,101.4],[2.73,104.7],[1.25,108.4],[.16,112]],
    [walnut,brass,cream,darkMint,mint,darkMint,mint,brass,berry],low?12:32,true);
  for(let j=0;j<(low?6:12);j++) {
    const a=TAU*j/(low?6:12);
    rod([13.92*cos(a),89.94,13.92*sin(a)],[6.25*cos(a),97.65,6.25*sin(a)],.19,brass,5);
    rod([6.25*cos(a),97.65,6.25*sin(a)],[1.3*cos(a),108.4,1.3*sin(a)],.14,paleGold,5);
  }
  ball(0,112.26,0,1.16,paleGold,low?6:12);
  rod([0,112,0],[0,116.7,0],.17,brass,6);
  scope(frame(0,115,0),()=>{
    diamond(0,0,0,1.65,2.08,berry);
    diamond(0,0,.07,.85,1.14,cream);
  });

  // Piped sweet boilers at the four roof shoulders.
  const chimneys=[];
  for(const s of [-1,1]) for(const z of [-1,1]) {
    const x=s*18.1,zz=z*8.8,h=37.7+(s*z>0?2.4:0);
    lathe(x,0,zz,[[1.56,27],[1.56,28.3],[1.05,29.2],[1.05,h-1.38],
      [1.48,h-.87],[1.48,h],[.91,h],[.91,h-.82]],
      [bronze,brass,copper,bronze,cream,darkMetal,fudge],low?8:14);
    if(rich) for(let j=0;j<3;j++) cyl(x,30+j*2.3,zz,1.12,.33,brass,12);
    chimneys.push([x,h,zz]);
  }

  // Upload static shell and animated subassemblies.
  function mesh(g,m,name) {
    const object=new THREE.Mesh(g,m);
    object.name=name;object.castShadow=false;object.receiveShadow=false;
    scene.add(object);return object;
  }
  const architecture=mesh(building.geometry(),material,'Orloj | baked architecture');
  const movingGeometry=moving.geometry();
  const movingMesh=mesh(movingGeometry,material,'Orloj | articulated confectionery');
  const pos=movingGeometry.getAttribute('position'),norm=movingGeometry.getAttribute('normal');
  const originalP=pos.array.slice(),originalN=norm.array.slice();
  pos.setUsage(THREE.DynamicDrawUsage);norm.setUsage(THREE.DynamicDrawUsage);
  movingGeometry.boundingSphere=new THREE.Sphere(vec(0,50,0),77);
  const wheels=[];
  const geometryByTeeth=new Map();
  for(const [key,set] of wheelSets) {
    if(!geometryByTeeth.has(set.teeth)) geometryByTeeth.set(set.teeth,wheelGeometry(set.teeth));
    const g=geometryByTeeth.get(set.teeth).clone();
    const kind=g.getAttribute('aKind');
    for(let i=0;i<kind.count;i++) kind.setY(i,set.indoor?1:0);
    const object=new THREE.InstancedMesh(g,material,set.items.length);
    object.name='Orloj | '+key+' meshing wheels';
    object.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    object.boundingSphere=new THREE.Sphere(vec(0,25,0),53);
    object.castShadow=false;object.receiveShadow=false;
    scene.add(object);wheels.push({object,items:set.items});
  }
  for(const g of geometryByTeeth.values()) g.dispose();

  // Soft-energy batch. The quads share one shader and draw call. Steam uses
  // view-facing offsets; halos and narrow amber light shafts are independently
  // sized. No alpha-blended volumes or full-screen effects.
  if(rich) {
    const p=[],uv=[],params=[],colors=[];
    function glow(x,y,z,w,h,type,phase,color) {
      const c=new C(color);
      for(const corner of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]) {
        p.push(x,y,z);uv.push(...corner);params.push(w,h,type,phase);
        colors.push(c.r,c.g,c.b);
      }
    }
    for(const s of [-1,1]) for(const z of [-22.5,-13.5,-4.5,4.5,13.5,22.5]) {
      glow(s*17.72,8.65,z,2.25,2.45,0,random(),0xffa136);
      if(high || Math.abs(z)<16) glow(s*17.7,7.65,z,1.7,4.55,1,s,0xffa23e);
    }
    for(const [x,y,z] of chimneys) for(let i=0;i<(high?4:3);i++)
      glow(x,y+.2,z,1.9,1.65,2,(i+random()*.18)/(high?4:3),0xffdfbd);
    for(let i=0;i<8;i++) {
      const a=TAU*i/8;
      glow(8.9*cos(a),22.62,8.9*sin(a),1.42,1.42,0,i,0x72efda);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setAttribute('aParams',new THREE.Float32BufferAttribute(params,4));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.boundingSphere=new THREE.Sphere(vec(0,25,0),52);
    const fx=new THREE.ShaderMaterial({
      uniforms,fog:true,vertexColors:true,transparent:true,depthWrite:false,
      blending:THREE.AdditiveBlending,side:THREE.DoubleSide,forceSinglePass:true,
      vertexShader:`
        #include <common>
        #include <fog_pars_vertex>
        uniform float uTime;
        attribute vec4 aParams;
        varying vec2 vUv;
        varying vec3 vColor;
        varying float vPower;
        varying float vType;
        void main(){
          vec3 p=position;
          vec2 size=aParams.xy;
          float kind=aParams.z;
          float phase=aParams.w;
          vPower=1.0; vType=kind; vUv=uv; vColor=color;
          if(kind>1.5){
            float age=fract(uTime*.155+phase);
            p.y+=age*9.8;
            p.x+=age*(1.9+sin(phase*17.0+age*4.0)*1.2);
            p.z+=sin(phase*31.0+age*4.7)*age;
            size*=.58+age*1.42;
            vPower=sin(age*3.14159265)*.24;
          }
          vec4 mvPosition=modelViewMatrix*vec4(p,1.0);
          if(kind>.5 && kind<1.5){
            float u=uv.y*.5+.5;
            vec3 shift=vec3(-phase*(1.0-u)*3.5,uv.y*size.y,0.0);
            mvPosition=modelViewMatrix*vec4(p+shift,1.0);
            mvPosition.x+=uv.x*size.x*(1.45-u*.85);
            vPower=.075;
          } else {
            mvPosition.xy+=uv*size;
            if(kind<.5) vPower=.39;
          }
          gl_Position=projectionMatrix*mvPosition;
          #include <fog_vertex>
        }
      `,
      fragmentShader:`
        #include <common>
        #include <fog_pars_fragment>
        varying vec2 vUv;
        varying vec3 vColor;
        varying float vPower;
        varying float vType;
        void main(){
          float d=dot(vUv,vUv);
          float a=pow(max(0.0,1.0-d),3.0);
          if(vType>.5 && vType<1.5){
            a=pow(max(0.0,1.0-vUv.x*vUv.x),2.0)*max(0.0,1.0-vUv.y*vUv.y);
          }
          if(vType>1.5) a=pow(max(0.0,1.0-d),2.1);
          gl_FragColor=vec4(vColor,a*vPower);
          #include <fog_fragment>
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    const effects=mesh(g,fx,'Orloj | sugar steam and lamplight');
    effects.renderOrder=3;

    // Translucent panes of the oculus: a separate, shallow, low-overdraw pass.
    const old=B;B=new Batch();
    room(()=>{
      for(let i=0;i<16;i++) {
        const a=TAU*i/16+.015,b=TAU*(i+1)/16-.015;
        q([1.65*cos(a),23.17,1.65*sin(a)],[7.74*cos(a),23.17,7.74*sin(a)],
          [7.74*cos(b),23.17,7.74*sin(b)],[1.65*cos(b),23.17,1.65*sin(b)],i%2?mint:ice);
      }
    });
    const panes=B.geometry();B=old;
    const paneMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,
      transparent:true,opacity:.15,depthWrite:false,fog:true,forceSinglePass:true});
    mesh(panes,paneMat,'Orloj | luminous oculus glazing').renderOrder=1;
  }

  const rot=new M(),combined=new M();
  function update(t) {
    if(rich) uniforms.uTime.value=t;
    for(const set of wheels) {
      for(let i=0;i<set.items.length;i++) {
        const it=set.items[i];
        rot.makeRotationZ(it.phase+t*it.speed);
        combined.multiplyMatrices(it.base,rot);
        set.object.setMatrixAt(i,combined);
      }
      set.object.instanceMatrix.needsUpdate=true;
    }
    const pa=pos.array,na=norm.array;
    for(const part of motions) {
      part.animation(t,part.work);
      combined.multiplyMatrices(part.base,part.work);
      const e=combined.elements;
      for(let j=part.first*3,end=part.last*3;j<end;j+=3) {
        const x=originalP[j],y=originalP[j+1],z=originalP[j+2];
        pa[j]=e[0]*x+e[4]*y+e[8]*z+e[12];
        pa[j+1]=e[1]*x+e[5]*y+e[9]*z+e[13];
        pa[j+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
        const a=originalN[j],b=originalN[j+1],c=originalN[j+2];
        na[j]=e[0]*a+e[4]*b+e[8]*c;
        na[j+1]=e[1]*a+e[5]*b+e[9]*c;
        na[j+2]=e[2]*a+e[6]*b+e[10]*c;
      }
    }
    pos.needsUpdate=true;norm.needsUpdate=true;
  }
  update(0);
  // Exact submitted counts, including every instance, available to Node tests.
  let triangles=0,drawCalls=0;
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry;
    const count=g.index?g.index.count:g.getAttribute('position').count;
    triangles+=count/3*(o.isInstancedMesh?o.count:1);
    drawCalls++;
  });
  scene.userData.orloj={quality,triangles,drawCalls,foundationY:bottom,
    station:1015,localHeight:117.08,hallLength:54};
  update.group=scene;
  update.stats=scene.userData.orloj;
  return update;
}
