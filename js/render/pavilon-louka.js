import * as THREE from 'three';

// Sponge-cake Meadow — The Royal Afternoon Tea Conservatory
// Dimensions in metres. Pavilion-local +X is LEFT, +Z is down the track.
// Geometry is accumulated directly into indexed, material-sorted vertex buffers.
export function buildHall(root, track, quality) {
  const low = quality === 'low';
  const high = quality === 'high';
  const Q = (a,b,c) => low ? a : high ? c : b;
  const PI = Math.PI, TAU = PI * 2;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs;
  const V = THREE.Vector3;
  const main = track.main;
  const origin = main.at(409,0,{});
  const cy = cos(origin.yaw), sy = sin(origin.yaw);
  const hall = new THREE.Group();
  hall.name = 'Royal Afternoon Tea • Sponge-cake Meadow';
  hall.position.set(origin.x,origin.y,origin.z);
  hall.rotation.y = origin.yaw;
  root.add(hall);

  const local = p => {
    const x = p.x-origin.x, z = p.z-origin.z;
    return [cy*x-sy*z,p.y-origin.y,sy*x+cy*z];
  };
  const at = (s,d) => local(main.at(s,d,{}));
  const half = s => main.hw[main.index(s)];
  const rows = [];
  let minGround = 0, maximumHW = 0, ceilingBase = 0;
  for (let s=383;s<=435;s+=2) {
    const p = main.at(s,0,{}), h = half(s);
    const a = local(p), angle = p.yaw-origin.yaw;
    const row = {s,h,x:a[0],y:a[1],z:a[2],c:cos(angle),sn:sin(angle)};
    rows.push(row);
    maximumHW = Math.max(maximumHW,h);
    ceilingBase = Math.max(ceilingBase,a[1]);
    for (let d=-50;d<=50;d+=5) {
      const v = main.at(s,d,{});
      const y = track.terrainH(v.x,v.z)-origin.y;
      if (Number.isFinite(y)) minGround = Math.min(minGround,y);
    }
  }
  const bottom = minGround-2.8;
  const H = ceilingBase;
  const wallD = Math.max(19.65,maximumHW+8.55);
  const spring = H+11.65;
  const roofRise = 13.2;
  const wallAt = (i,side,offset=0) => {
    const r=rows[i];
    const d=side*(wallD+offset);
    return [r.x+r.c*d,r.y,r.z-r.sn*d];
  };
  let seed = 918273;
  function random() {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const colors = new Map();
  function rgb(c) {
    if (typeof c !== 'number') return c;
    if (!colors.has(c)) {
      const v=new THREE.Color(c);
      colors.set(c,[v.r,v.g,v.b]);
    }
    return colors.get(c);
  }
  const cream=0xfff0cb, white=0xfff9e9, butter=0xffd270;
  const gold=0xe6a236, bronze=0x9c5021, blue=0x81cbed;
  const china=0xd9f4ff, cobalt=0x2562ad, navy=0x224776;
  const cherry=0xef3956, jam=0xb81742, pink=0xff98b0;
  const mint=0x77d7b6, leaf=0x399762, lime=0xbadb62;
  const lemon=0xffdf50, biscuit=0xd89148, honey=0xeeb866;
  const cocoa=0x824126, violet=0xb695e0, tea=0xe98830;
  const sweets=[cherry,lemon,mint,pink,blue,violet];
  const PLAIN=0, FLORAL=1, METAL=2, COOKIE=3, CHECK=4;
  const WICKER=5, TILE=6, JELLY=7, LIGHT=8, GLASS=9;
  const POUR=10, STEAM=11, FLAG=12, CAUSTIC=13, BERRY=14;
  const LEAF=15, PAVER=16, ICING=17;
  const clock={value:0};

  // The branch API has no required length property. Walk its indexed samples
  // up to its end/wrap. Spatial bins allow conservative triangle rejection.
  const forbidden = new Map();
  const binSize=2;
  const key=(x,z)=>(x+1000)*4096+z+1000;
  function exclude(x,y,z,r) {
    const n=binSize;
    for(let i=Math.floor((x-r)/n);i<=Math.floor((x+r)/n);i++) {
      for(let j=Math.floor((z-r)/n);j<=Math.floor((z+r)/n);j++) {
        const dx=Math.max(i*n-x,0,x-(i+1)*n);
        const dz=Math.max(j*n-z,0,z-(j+1)*n);
        if(dx*dx+dz*dz>r*r) continue;
        const k=key(i,j), old=forbidden.get(k);
        if(old) { old[0]=Math.min(old[0],y+0.075); old[1]=Math.max(old[1],y+10.15); }
        else forbidden.set(k,[y+0.075,y+10.15]);
      }
    }
  }
  for(const b of (track.branches||[])) {
    if(!b || !b.hw || !b.hw.length) continue;
    let last=-1, same=0, previous=null;
    const cap=Math.min(200000,Math.max(4096,b.hw.length*64));
    for(let s=0;s<=cap;s+=2) {
      const i=b.index(s);
      if(!Number.isFinite(i)||i<0||i>=b.hw.length||i<last) break;
      const p=b.at(s,0,{});
      if(!p || !Number.isFinite(p.x+p.y+p.z)) break;
      if(previous && Math.hypot(p.x-previous.x,p.z-previous.z)<0.00001) same++;
      else same=0;
      if(same>2) break;
      const a=local(p), r=b.hw[i]+2.35;
      if(abs(a[0])<55+r && abs(a[2])<30+r) exclude(a[0],a[1],a[2],r);
      previous={x:p.x,z:p.z};
      last=i;
      if(i===b.hw.length-1 && s>0) {
        for(let k=1;k<=8;k++) {
          const q=b.at(s+k*2,0,{});
          if(!q || !Number.isFinite(q.x+q.y+q.z)) break;
          const v=local(q);
          if(abs(v[0])<55+r && abs(v[2])<30+r) exclude(v[0],v[1],v[2],r);
        }
        break;
      }
    }
  }
  function blocked(x0,y0,z0,x1,y1,z1) {
    if(!forbidden.size) return false;
    for(let i=Math.floor(x0/binSize);i<=Math.floor(x1/binSize);i++) {
      for(let j=Math.floor(z0/binSize);j<=Math.floor(z1/binSize);j++) {
        const v=forbidden.get(key(i,j));
        if(v && y1>=v[0] && y0<=v[1]) return true;
      }
    }
    return false;
  }

  class Batch {
    constructor(name) {
      this.name=name;
      this.p=[]; this.c=[]; this.a=[]; this.i=[]; this.seams=[];
    }
    vertex(p,c,u,v,k,ao=1) {
      const id=this.p.length/3, col=rgb(c);
      this.p.push(p[0],p[1],p[2]);
      const b=low ? ao : 1;
      this.c.push(col[0]*b,col[1]*b,col[2]*b);
      this.a.push(u,v,k,ao);
      return id;
    }
    tri(a,b,c) { this.i.push(a,b,c); }
    quad(a,b,c,d) { this.i.push(a,b,d,b,c,d); }
    grid(n,m,fn,col,k=0,wrap=false) {
      const start=this.p.length/3;
      for(let j=0;j<=m;j++) {
        for(let i=0;i<=n;i++) {
          const u=i/n,v=j/m,p=fn(u,v,i,j);
          this.vertex(p,typeof col==='function'?col(u,v,i,j):col,
            p[3]===undefined?u:p[3],p[4]===undefined?v:p[4],k,p[5]===undefined?1:p[5]);
          if(i&&j) {
            const d=start+j*(n+1)+i;
            this.quad(d-n-2,d-n-1,d,d-1);
          }
        }
        if(wrap) this.seams.push(start+j*(n+1),start+j*(n+1)+n);
      }
    }
    geometry(check=true) {
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
      if(!low) g.setAttribute('detail',new THREE.Float32BufferAttribute(this.a,4));
      let idx=this.i;
      if(check && forbidden.size) {
        const out=[],p=this.p;
        for(let j=0;j<idx.length;j+=3) {
          const a=3*idx[j],b=3*idx[j+1],c=3*idx[j+2];
          if(!blocked(Math.min(p[a],p[b],p[c]),Math.min(p[a+1],p[b+1],p[c+1]),
            Math.min(p[a+2],p[b+2],p[c+2]),Math.max(p[a],p[b],p[c]),
            Math.max(p[a+1],p[b+1],p[c+1]),Math.max(p[a+2],p[b+2],p[c+2]))) {
            out.push(idx[j],idx[j+1],idx[j+2]);
          }
        }
        idx=out;
      }
      g.setIndex(idx);
      g.computeVertexNormals();
      const normal=g.getAttribute('normal');
      const v=new V(),w=new V();
      for(let j=0;j<this.seams.length;j+=2) {
        const a=this.seams[j],b=this.seams[j+1];
        v.fromBufferAttribute(normal,a); w.fromBufferAttribute(normal,b);
        v.add(w).normalize();
        normal.setXYZ(a,v.x,v.y,v.z); normal.setXYZ(b,v.x,v.y,v.z);
      }
      g.computeBoundingSphere();
      g.computeBoundingBox();
      this.p=this.c=this.a=this.i=this.seams=null;
      return g;
    }
  }
  const building=new Batch('Basket • ironwork • patisserie');
  const porcelain=new Batch('Royal porcelain towers');
  const glass=new Batch('Jelly glass conservatory');
  const decals=new Batch('Gingham promenade');
  const patches=new Batch('Stained glass light pools');
  const moving=new Batch('Tea • steam • pennants');
  const lamps=new Batch('Sugar lights');
  const halos=[];
  const A=building, B=porcelain;

  // Profiles are [radius, height, optional ambient occlusion].
  function lathe(b,x,y,z,profile,col,k=0,n=Q(16,28,40),repeats=6,phase=0) {
    const last=profile.length-1;
    const y0=profile[0][1],dy=profile[last][1]-y0;
    b.grid(n,last,(u,v,i,j)=>{
      const p=profile[j],a=u*TAU+phase;
      return [x+p[0]*cos(a),y+p[1],z-p[0]*sin(a),u*repeats,
        abs(dy)>0.001?(p[1]-y0)/dy:v,p[2]===undefined?1:p[2]];
    },col,k,true);
  }
  function ball(b,x,y,z,rx,ry,rz,col,k=0,n=Q(8,12,16),m=Q(5,7,9)) {
    b.grid(n,m,(u,v)=>{
      const a=TAU*u,t=PI*(v-0.5),r=cos(t);
      return [x+rx*r*cos(a),y+ry*sin(t),z-rz*r*sin(a),u*4,v,0.82+0.18*v];
    },col,k,true);
  }
  function ring(b,x,y,z,r,t,col,k=METAL,n=Q(16,28,40),m=Q(4,6,8)) {
    b.grid(n,m,(u,v)=>{
      const a=u*TAU,w=v*TAU,rr=r+t*cos(w);
      return [x+rr*cos(a),y+t*sin(w),z-rr*sin(a),u*r,v,0.93+0.07*sin(w)];
    },col,k,true);
  }
  function cylinder(b,x,y,z,r,h,col,k=0,n=Q(10,18,24)) {
    lathe(b,x,y,z,[[0,0],[r,0,0.76],[r,h],[0,h]],col,k,n);
  }
  function box(b,x,y,z,sx,sy,sz,col,k=0,angle=0) {
    const c=cos(angle),s=sin(angle);
    function f(a,d,e) {
      return [x+c*a+s*e,y+d,z-s*a+c*e];
    }
    const h=sx/2,v=sy/2,w=sz/2;
    const p=[f(-h,-v,-w),f(h,-v,-w),f(h,v,-w),f(-h,v,-w),
             f(-h,-v,w),f(h,-v,w),f(h,v,w),f(-h,v,w)];
    const faces=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]];
    for(let j=0;j<6;j++) {
      const q=faces[j],start=b.p.length/3;
      const U=j<2?sx:j<4?sz:sx,W=j<4?sy:sz;
      for(let i=0;i<4;i++) b.vertex(p[q[i]],col,i===1||i===2?U:0,i>=2?W:0,k,j===5?0.73:j===4?1:0.92);
      b.quad(start,start+1,start+2,start+3);
    }
  }
  function tube(b,path,radius,col,k=0,sides=Q(5,7,9),closed=false) {
    const n=path.length-1;
    const points=path.map(p=>new V(p[0],p[1],p[2]));
    const frames=[],lengths=[0];
    let previous=null;
    for(let j=0;j<=n;j++) {
      const p=points[j===0?(closed?n-1:0):j-1];
      const q=points[j===n?(closed?1:n):j+1];
      const t=q.clone().sub(p).normalize();
      let a;
      if(previous) a=previous.clone().addScaledVector(t,-previous.dot(t)).normalize();
      else a=new V().crossVectors(t,abs(t.y)<0.9?new V(0,1,0):new V(1,0,0)).normalize();
      if(a.lengthSq()<0.1) a=new V().crossVectors(t,new V(0,0,1)).normalize();
      const d=new V().crossVectors(t,a).normalize();
      frames.push([a,d]); previous=a;
      if(j) lengths.push(lengths[j-1]+points[j].distanceTo(points[j-1]));
    }
    if(closed) frames[n]=frames[0];
    b.grid(sides,n,(u,v,i,j)=>{
      const f=frames[j],p=points[j],a=u*TAU;
      const r=typeof radius==='function'?radius(v,j):radius;
      const c=r*cos(a),s=r*sin(a);
      return [p.x+c*f[0].x+s*f[1].x,p.y+c*f[0].y+s*f[1].y,
        p.z+c*f[0].z+s*f[1].z,u*2,lengths[j],0.94+0.06*cos(a)];
    },col,k,true);
  }
  function curve(b,fn,segments,r,col,k=0,sides=Q(5,7,9),closed=false) {
    const pts=[];
    for(let i=0;i<=segments;i++) pts.push(fn(i/segments));
    tube(b,pts,r,col,k,sides,closed);
  }
  function line(b,p,q,r,col,k=0,n=Q(5,7,9)) { tube(b,[p,q],r,col,k,n); }
  function bez(p,q,r,s,t) {
    const a=1-t;
    return p.map((v,i)=>a*a*a*v+3*a*a*t*q[i]+3*a*t*t*r[i]+t*t*t*s[i]);
  }
  function loop(b,x,y,z,rx,ry,r,col,k=METAL,angle=0,n=Q(14,22,32)) {
    curve(b,t=>[x+rx*cos(TAU*t)*cos(angle),y+ry*sin(TAU*t),z+rx*cos(TAU*t)*sin(angle)],
      n,r,col,k,Q(5,7,8),true);
  }
  function glow(x,y,z,r,c) { if(!low) halos.push([x,y,z,r,c]); }

  // Continuous edge markers. Every longitudinal vertex uses the ribbon,
  // including its lateral surface elevation, rather than a planar projection.
  for(const side of [-1,1]) {
    const curb=[[0.31,0.01],[0.31,0.53],[0.39,0.69],[0.45,0.79],
                [0.83,0.79],[0.98,0.62],[0.98,-0.18],[0.31,-0.18],[0.31,0.01]];
    const edgeRows=rows.slice(1,-1);
    A.grid(curb.length-1,edgeRows.length-1,(u,v,i,j)=>{
      const row=edgeRows[j],p=curb[i];
      const a=at(row.s,-side*(row.h+p[0]));
      return [a[0],a[1]+p[1],a[2],(row.s-385)*0.56,u*2,0.84+0.16*Math.min(1,p[1]+0.2)];
    },(u,v,i,j)=>i===3||i===4?cream:i===2?gold:(j%2?cherry:0xff7389),TILE);
    for(const offset of [0.41,0.87]) {
      const pts=edgeRows.map(r=>{
        const p=at(r.s,-side*(r.h+offset));
        p[1]+=0.745; return p;
      });
      tube(A,pts,0.047,gold,METAL,Q(3,5,6));
    }
    const widths=[-1.45,-1.27,-0.13,0.08,1.08,1.31,3.8,6.75,8.1];
    for(let w=0;w<widths.length-1;w++) {
      const l=widths[w],r=widths[w+1];
      const col=[gold,cream,cherry,cream,gold,0xffdfa7,cream,0xe4af6a][w];
      const kind=w===1||w===5?CHECK:w===6?PAVER:TILE;
      decals.grid(1,edgeRows.length-1,(u,v,i,j)=>{
        const row=edgeRows[j],d=l+(r-l)*u;
        const p=at(row.s,-side*(row.h+d));
        return [p[0],p[1]+0.032,p[2],d,(row.s-385),0.95];
      },col,kind);
    }
    // A substantial apron beneath the patterned promenade.
    A.grid(3,edgeRows.length-1,(u,v,i,j)=>{
      const a=edgeRows[j],d=[1.22,1.22,8.4,8.4][i];
      const p=at(a.s,-side*(a.h+d));
      return [p[0],i===0||i===3?bottom:p[1]-0.075,p[2],d,(a.s-385),0.8];
    },biscuit,COOKIE);
  }
  // Translucent pools on the road are deliberately separate from the apron.
  for(let j=0;j<6;j++) {
    const s0=385+j*8;
    for(const side of [-1,1]) {
      const d=side*(3.3+1.4*sin(j*1.7));
      patches.grid(4,4,(u,v)=>{
        const s=s0+v*8;
        const p=at(s,d+(u-0.5)*8.4+1.3*(v-0.5));
        return [p[0],p[1]+0.047,p[2],u,v,1];
      },sweets[(j+(side>0?1:3))%6],CAUSTIC);
    }
  }

  // Two basket cheeks, woven from convex horizontal splints and uprights.
  // Alternating open bays hold jewel-like jars in front of recessed windows.
  for(const side of [-1,1]) {
    for(let j=1;j<25;j+=2) {
      const p=wallAt(j,side),q=wallAt(j+2,side);
      const x=(p[0]+q[0])/2,z=(p[2]+q[2])/2;
      const yaw=Math.atan2(q[0]-p[0],q[2]-p[2]);
      const len=Math.hypot(q[0]-p[0],q[2]-p[2])+0.06;
      box(A,x,(bottom+1.25+H)/2,z,1.65,1.25+H-bottom,len,biscuit,COOKIE,yaw);
      box(A,x,H+1.41,z,1.82,0.35,len,honey,METAL,yaw);
      box(A,x,H+10.65,z,1.6,2.08,len,honey,WICKER,yaw);
      box(A,x,H+9.61,z,1.85,0.29,len,cream,ICING,yaw);
      box(A,x,H+11.66,z,1.95,0.32,len,gold,METAL,yaw);
      if(((j-1)/2)%2===0) {
        box(A,x,H+5.53,z,1.02,8.1,len,biscuit,WICKER,yaw);
        const courses=Q(5,8,10);
        for(let m=0;m<courses;m++) {
          const y=H+1.61+(m+0.5)*7.91/courses;
          const h=7.91/courses*0.48;
          A.grid(Q(4,8,12),2,(u,v)=>{
            const d=side*(0.58+0.13*cos(u*TAU*2+m*PI)+0.11*sin(v*PI));
            return [p[0]+(q[0]-p[0])*u+d*cos(yaw),y+(v-0.5)*2*h,
              p[2]+(q[2]-p[2])*u-d*sin(yaw),u*4,v,0.78+0.22*sin(v*PI)];
          },m%2?honey:0xe4a158,WICKER);
        }
      } else {
        box(glass,x+side*0.62,H+5.56,z,0.12,8.0,len,0x95e9ef,GLASS,yaw);
        line(A,[x,H+1.55,z],[x,H+9.58,z],0.105,cream,ICING);
        line(A,[p[0],H+6.85,p[2]],[q[0],H+6.85,q[2]],0.12,cream,ICING);
      }
    }
    for(let j=1;j<=25;j+=2) {
      const p=wallAt(j,side);
      const x=p[0],z=p[2];
      cylinder(A,x,bottom,z,0.64,H+11.75-bottom,cream,ICING,Q(6,9,12));
      for(const y of [1.5,9.5,11.4]) cylinder(A,x,H+y-0.2,z,0.87,0.38,gold,METAL,Q(7,10,12));
      if(!low) {
        for(const d of [-1,1]) {
          curve(A,t=>[x+0.66*cos(t*TAU*3+d*PI*0.5),H+1.72+t*7.65,
            z+0.66*sin(t*TAU*3+d*PI*0.5)],24,0.085,d===1?pink:white,ICING,5);
        }
      }
    }
    // Preserves in tall glass bell jars with cloth caps and gold necks.
    for(let j=0;j<6;j++) {
      const p=wallAt(4+j*4,side,0.1);
      const x=p[0],z=p[2],y=H+1.58;
      const colour=[cherry,tea,0xa9438d,0xf94b66,0xf3a537,0xdf3365][j];
      const h=4.45+0.48*sin(j*2.3),r=1.42;
      lathe(A,x,y,z,[[0,0],[1.15,0,0.65],[r,0.27],[r,h-0.65],[1.28,h-0.28],[1.06,h],[0,h]],colour,JELLY,Q(10,18,24));
      ring(A,x,y+0.19,z,1.32,0.13,cream,ICING,Q(10,16,20),Q(3,5,6));
      lathe(A,x,y+h,z,[[1.04,-0.2],[1.31,0],[1.42,0.34],[1.23,0.52],[0,0.54]],
        j%2?pink:lemon,CHECK,Q(10,16,20));
      ring(A,x,y+h+0.04,z,1.3,0.115,gold,METAL,Q(10,16,20),Q(3,4,5));
      ball(lamps,x-side*1.38,y+h*0.53,z,0.11,0.92,0.86,cream,LIGHT,Q(6,10,12),Q(4,6,8));
      if(!low) {
        ball(A,x-side*1.49,y+h*0.53,z,0.065,0.5,0.42,colour,BERRY,10,6);
        curve(A,t=>[x-side*1.29,y+0.6+t*(h-1.6),z+0.62],5,0.045,white,LIGHT,5);
      }
      glow(x-side*1.45,y+h*0.7,z,3.5,colour);
    }
  }

  // Barrel vault. Elliptical ribs, raised leadwork, alternating jelly panes.
  const arch=(a,z,extra=0)=>[(wallD+extra)*cos(a),spring+(roofRise+extra)*sin(a),z];
  const bays=8, panes=Q(10,16,20), ribs=Q(16,26,36);
  for(let j=0;j<bays;j++) {
    const z=-24+j*6;
    for(let i=0;i<panes;i++) {
      const col=[0xb2ebf3,0xffc4cf,0xffed9b,0x99e9cf,0xaddfff,0xe2c8fa][(i+2*j)%6];
      glass.grid(Q(1,2,2),1,(u,v)=>{
        const a=PI*(i+u)/panes,p=arch(a,z+v*6,0.11);
        return [p[0],p[1],p[2],u,v,0.95];
      },col,GLASS);
    }
  }
  for(let j=0;j<=bays;j++) {
    const z=-24+6*j,outer=j===0||j===bays;
    curve(A,t=>arch(PI*t,z),ribs,outer?0.68:0.36,white,ICING,Q(6,9,12));
    curve(A,t=>arch(PI*t,z,outer?0.79:0.42),ribs,outer?0.21:0.105,gold,METAL,Q(4,6,8));
    if(outer || !low) {
      curve(A,t=>arch(PI*t,z,-0.73),ribs,0.14,cream,ICING,Q(4,6,8));
      const loops=outer?16:12;
      curve(A,t=>{
        const a=PI*t;
        return arch(a,z,-0.72-0.87*abs(sin(t*loops*PI)));
      },loops*Q(3,5,6),outer?0.135:0.088,white,ICING,Q(4,5,6));
    }
    if(!low) {
      for(let d=1;d<12;d++) {
        const a=PI*d/12,p=arch(a,z,-0.72);
        const r=d%3===0?0.34:0.2;
        ball(A,p[0],p[1],p[2],r,r,r,gold,METAL,7,4);
      }
    }
  }
  for(let i=0;i<=panes;i++) {
    if(low && i%2) continue;
    const p=arch(PI*i/panes,-24,0.16),q=arch(PI*i/panes,24,0.16);
    line(A,p,q,i===panes/2?0.34:0.115,i%2?gold:cream,i%2?METAL:ICING,Q(4,6,8));
  }
  // Basket portals: a deep double hoop with a braided outer band.
  for(const end of [-1,1]) {
    const z=end*24;
    for(const a of [0,1]) {
      curve(A,t=>arch(PI*t,z+end*(0.35+a*0.96),1.08),ribs,0.72,honey,WICKER,Q(6,10,12));
    }
    A.grid(ribs,3,(u,v)=>{
      const p=arch(PI*u,z+end*(0.16+1.46*v),1.65+0.16*sin(v*PI));
      return [p[0],p[1],p[2],u*48,v,0.9];
    },biscuit,WICKER);
    for(const d of [-1,1]) {
      curve(A,t=>arch(PI*t,z+end*1.45,1.1+0.44*sin(PI*30*t+d*PI*0.5)),
        Q(44,80,110),0.16,d===1?cream:gold,d===1?ICING:METAL,Q(4,5,7));
    }
    for(const side of [-1,1]) {
      const x=side*wallD;
      box(A,x,(bottom+spring)/2,z,2.0,spring-bottom,2.45,honey,WICKER);
      for(const dx of [-0.52,0.52]) {
        line(A,[x+dx,bottom,z+end*1.03],[x+dx,spring+0.4,z+end*1.03],0.32,cream,ICING);
      }
      ball(A,x,spring+0.48,z,1.55,1.35,1.45,cherry,JELLY,Q(8,14,18),Q(5,8,10));
      ring(A,x,spring+0.45,z,1.48,0.15,gold,METAL,Q(10,18,24));
    }
    // Central medallion and a three-dimensional icing bow.
    const y=spring+roofRise+0.65;
    ball(A,0,y,z+end*0.7,2.32,2.32,0.77,cobalt,FLORAL,Q(12,20,26),Q(7,10,14));
    loop(A,0,y,z+end*1.35,2.12,2.12,0.22,gold,METAL);
    for(const side of [-1,1]) {
      curve(A,t=>[side*(0.45+3.75*sin(t*PI)),y+1.6*sin(t*TAU),z+end*(1.12+0.25*sin(t*PI))],
        Q(10,18,24),0.6,cherry,JELLY,Q(5,8,10));
    }
    ball(A,0,y,z+end*1.55,0.92,0.88,0.4,lemon,LIGHT);
    glow(0,y,z+end*1.7,3.2,butter);
  }

  // Garland strings, hanging gardens and cream-puff lanterns.
  for(let j=0;j<5;j++) {
    const z=-20+j*10;
    const string=t=>[(t-0.5)*35.5,H+16.85-3.25*sin(t*PI),z+0.38*sin(t*TAU)];
    curve(A,string,Q(14,22,30),0.064,gold,METAL,Q(3,5,6));
    const count=Q(12,17,19);
    for(let i=0;i<count;i++) {
      const l=(i+0.07)/count,r=(i+0.93)/count;
      const a=string(l),b=string(r);
      moving.grid(Q(1,2,3),Q(1,2,3),(u,v)=>{
        const t=0.5+(u-0.5)*(1-v*0.996);
        return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-v*(1.14+0.28*sin(i)),
          a[2]+(b[2]-a[2])*t+0.18*v*sin(i*4),u,v,1];
      },sweets[(i+j*2)%6],FLAG);
    }
  }
  for(const side of [-1,1]) {
    for(let j=0;j<4;j++) {
      const x=side*14.9,z=-18+j*12,y=H+12.0+0.35*(j%2);
      const top=spring+roofRise*Math.sqrt(1-(x/wallD)**2);
      for(const d of [-1,1]) line(A,[x+d*1.04,y+0.82,z],[x,top,z],0.055,gold,METAL,Q(3,5,6));
      lathe(A,x,y,z,[[0,0],[0.64,0.08],[1.13,0.81],[1.21,1.04],[0,1.04]],honey,WICKER,Q(8,14,18));
      ring(A,x,y+0.99,z,1.15,0.11,cream,ICING,Q(8,14,18),Q(3,4,6));
      const count=Q(4,7,9);
      for(let i=0;i<count;i++) {
        const a=i*TAU/count;
        const X=x+cos(a)*0.92,Z=z+sin(a)*0.92;
        ball(A,X,y+1.17,Z,0.52,0.42,0.5,i%2?leaf:lime,LEAF,Q(5,7,9),Q(3,4,5));
        ball(A,X,y+1.49,Z,0.34,0.32,0.34,sweets[(i+j)%6],JELLY,Q(5,7,9),Q(3,4,5));
        if(!low && i%2===0) {
          curve(A,t=>[X+0.18*sin(t*8),y+1.1-t*1.75,Z+0.21*cos(t*8)],7,0.065,leaf,LEAF,4);
        }
      }
    }
  }
  for(let j=0;j<4;j++) {
    const z=-18+j*12;
    for(const side of [-1,1]) {
      const x=side*7.45,y=H+14.05+0.65*(j%2);
      const top=spring+roofRise*Math.sqrt(1-(x/wallD)**2);
      line(A,[x,y+1.2,z],[x,top,z],0.084,gold,METAL,Q(4,6,7));
      ball(lamps,x,y,z,1.25,1.35,1.25,butter,LIGHT,Q(8,13,18),Q(5,8,10));
      lathe(A,x,y,z,[[0.23,-1.36],[0.7,-1.12],[1.13,-0.78],[1.29,-0.43]],gold,METAL,Q(8,14,18));
      for(let i=0;i<Q(4,7,8);i++) {
        const a=i*TAU/Q(4,7,8);
        ball(A,x+0.79*cos(a),y+0.55,z+0.79*sin(a),0.57,0.62,0.57,white,ICING,Q(5,8,10),Q(3,5,6));
      }
      ball(A,x,y+1.13,z,0.41,0.5,0.41,cherry,JELLY,Q(6,9,12),Q(4,5,7));
      glow(x,y,z,3.8,0xffb848);
    }
  }

  // Cake, porcelain and silverware use a second solid batch to keep bounds
  // meaningful for cameras entering the greenhouse.
  const N=Q(20,36,52), M=Q(14,25,36);
  function plinth(x,z,r,h,col) {
    lathe(B,x,0,z,[[0,bottom],[r,bottom],[r,H+0.5],[r*0.98,H+1.25],
      [r*0.89,H+1.65],[r*0.89,H+h-1.1],[r*0.96,H+h-0.65],[r*0.97,H+h],[0,H+h]],col,COOKIE,N,12);
    for(const y of [1.15,h-0.66,h]) ring(B,x,H+y,z,r*(y===1.15?0.98:0.96),0.27,cream,ICING,N,Q(4,5,7));
  }
  function dish(x,y,z,r,col) {
    lathe(B,x,y,z,[[0,-0.72],[r*0.55,-0.67],[r*0.83,-0.34],[r*0.97,0.1],
      [r,0.49],[r*0.99,0.76],[r*0.88,0.49],[r*0.67,0.18],[0,0.18]],col,FLORAL,N,12);
    ring(B,x,y+0.68,z,r*0.994,0.18,gold,METAL,N,Q(4,6,8));
    ring(B,x,y-0.29,z,r*0.84,0.12,cobalt,PLAIN,N,Q(3,5,6));
  }
  function cup(x,y,z,r,h,col,handleAngle,liquid=true) {
    const profile=[[0,0],[r*0.49,0],[r*0.54,h*0.09],[r*0.51,h*0.15],
      [r*0.68,h*0.23],[r*0.84,h*0.44],[r*0.96,h*0.73],[r,h*0.97],
      [r*0.995,h],[r*0.935,h],[r*0.9,h*0.74],[r*0.79,h*0.44],[r*0.55,h*0.26],[0,h*0.24]];
    lathe(B,x,y,z,profile,col,FLORAL,N,9);
    ring(B,x,y+h,z,r*0.967,0.19,gold,METAL,N,Q(4,6,8));
    ring(B,x,y+h*0.89,z,r*0.989,0.095,cobalt,PLAIN,N,Q(3,4,6));
    ring(B,x,y+h*0.105,z,r*0.53,0.16,gold,METAL,M,Q(3,5,6));
    const c=cos(handleAngle),s=sin(handleAngle);
    curve(B,t=>{
      const a=PI*(t-0.5),d=r*(0.78+0.68*cos(a));
      return [x+c*d,y+h*(0.56+0.32*sin(a)),z+s*d];
    },Q(10,18,25),r*0.081,col,FLORAL,Q(6,9,12));
    if(liquid) {
      lathe(B,x,y,z,[[0,h*0.89],[r*0.935,h*0.89],[r*0.93,h*0.91],[0,h*0.91]],0xc8792d,JELLY,M);
      if(!low) ring(B,x,y+h*0.914,z,r*0.64,0.044,0xffbe58,LIGHT,M,4);
    }
  }

  // The Queen's teapot. Its spout goes diagonally over the receiving cup.
  const tx=34,tz=-5;
  plinth(tx,tz,13.4,19.2,0xe1a158);
  lathe(B,tx,0,tz,[[12.0,H+3.1],[12.05,H+3.5],[12.05,H+16.65],[12.0,H+17.1]],cream,CHECK,N,14);
  for(let j=0;j<12;j++) {
    const a=j*TAU/12,x=tx+12.1*cos(a),z=tz+12.1*sin(a);
    const p=[x,H+3.3,z],q=[x,H+16.9,z];
    line(B,p,q,0.22,j%2?cream:gold,j%2?ICING:METAL,Q(4,6,8));
    if(!low) {
      ball(B,x,H+10.1,z,0.52,2.4,0.52,j%2?blue:cherry,JELLY,10,7);
    }
  }
  dish(tx,H+19.3,tz,14.1,china);
  lathe(B,tx,H,tz,[[0,19.6],[6.3,19.6],[7.2,20.1],[7.35,20.9],[6.9,21.5],
    [8.8,22.4],[10.3,24.0],[12.3,27.4],[13.22,31.0],[13.58,34.3],
    [13.15,38.2],[11.86,41.65],[10.15,44.1],[8.35,45.7],[7.7,46.42],
    [7.78,47.05],[0,47.05]],china,FLORAL,Q(24,44,64),14);
  for(const [y,r,t,c] of [[20.7,7.2,0.25,gold],[23.75,10.15,0.23,cobalt],
    [24.3,10.55,0.12,gold],[43.95,10.37,0.23,cobalt],[46.92,7.8,0.29,gold]]) {
    ring(B,tx,H+y,tz,r,t,c,c===gold?METAL:PLAIN,N,Q(4,6,8));
  }
  // Scalloped strawberry-glaze shoulder and the lid's turned finial.
  B.grid(Q(32,64,96),3,(u,v)=>{
    const a=u*TAU,y=43.6+v*2.43-(1-v)*0.87*(0.5+0.5*cos(16*a));
    const r=10.68-(y-43.6)*0.96;
    return [tx+r*cos(a),H+y,tz-r*sin(a),u*16,v,0.96];
  },blue,FLORAL,true);
  lathe(B,tx,H,tz,[[0,47],[8.17,47],[8.56,47.6],[8.1,48.23],[7.3,48.9],
    [5.5,49.95],[3.62,50.62],[1.64,50.88],[0,50.9]],blue,FLORAL,N,10);
  ring(B,tx,H+47.56,tz,8.44,0.27,gold,METAL,N,Q(4,6,8));
  cylinder(B,tx,H+50.5,tz,1.23,1.5,gold,METAL,M);
  ball(B,tx,H+53.16,tz,2.65,2.5,2.65,cherry,JELLY,M,Q(7,12,16));
  ball(B,tx,H+55.29,tz,1.02,0.63,1.02,gold,METAL,Q(8,14,20),Q(5,7,9));
  curve(B,t=>bez([tx+1.5,H+42.5,tz-8.2],[tx+7,H+50.3,tz-20.0],
    [tx+8.1,H+23.4,tz-22.6],[tx+2.8,H+25.4,tz-9.1],t),
    Q(17,30,42),t=>1.62+0.45*sin(PI*t),blue,FLORAL,Q(8,12,16));
  curve(B,t=>bez([tx+1.5,H+42.5,tz-8.2],[tx+7,H+50.3,tz-20.0],
    [tx+8.1,H+23.4,tz-22.6],[tx+2.8,H+25.4,tz-9.1],t).map((v,i)=>i===0?v+1.72:v),
    Q(17,30,42),0.19,gold,METAL,Q(4,6,8));
  const spout=t=>bez([30.7,H+30.6,4.7],[28.0,H+30.8,12.7],
    [30.2,H+46.3,12.0],[26.8,H+46.3,16.2],t);
  curve(B,spout,Q(14,26,36),t=>3.44-2.56*t+0.52*Math.pow(t,9),china,FLORAL,Q(9,14,19));
  const lip=spout(1),near=spout(0.975);
  line(B,near,lip,1.51,gold,METAL,Q(10,16,22));
  const endSpout=spout(1.024);
  line(B,lip,endSpout,1.21,bronze,PLAIN,Q(10,16,22));
  plinth(28,16.3,8.24,19.9,0xf1b867);
  dish(28,H+20.05,16.3,8.7,white);
  cup(28,H+20.42,16.3,7.97,8.93,blue,0.12,true);
  curve(moving,t=>[26.53-0.77*t+0.37*sin(t*PI),H+46.28-17.84*t,
    16.49+1.32*t+0.46*sin(t*PI)],Q(12,26,38),
    t=>0.64+0.27*Math.pow(1-t,5)+0.09*sin(13*t),tea,POUR,Q(7,11,15));
  for(let j=0;j<Q(2,3,4);j++) {
    curve(moving,t=>[28.0+1.32*cos(t*8+j*2.1)+j*0.62,H+28.78+t*(8.4+j*1.3),
      17.7+1.34*sin(t*8+j*2.1)],Q(11,21,31),t=>0.11+0.26*sin(t*PI),
      white,STEAM,Q(4,6,8));
  }

  // Three-level cake stand and the precariously stacked breakfast china.
  const cx=-34,cz=6;
  plinth(cx,cz,12.65,7.1,0xe0a053);
  lathe(B,cx,H,cz,[[0,6.9],[5.3,6.9],[4.1,8.1],[2.2,9.6],[1.47,12.5],
    [1.2,23.7],[2.7,25.2],[0,25.25]],cream,FLORAL,M,7);
  const tiers=[[7.4,14.05],[15.75,11.65],[23.35,9.55]];
  for(let t=0;t<tiers.length;t++) {
    const [y,r]=tiers[t];
    dish(cx,H+y,cz,r,t===1?blue:china);
    lathe(B,cx,H+y,cz,[[0,0.31],[r*0.83,0.31],[r*0.86,0.66],[r*0.86,2.57],
      [r*0.81,2.87],[0,2.87]],t===1?0xef9b9c:0xf0bd72,COOKIE,N,12);
    B.grid(Q(36,64,96),3,(u,v)=>{
      const a=TAU*u,R=r*(0.853+0.023*sin(v*PI));
      return [cx+R*cos(a),H+y+2.91-(1-v)*(0.52+0.47*(0.5+0.5*cos(a*18))),
        cz-R*sin(a),u*18,v,0.91];
    },white,ICING,true);
    ring(B,cx,H+y+1.34,cz,r*0.863,0.17,t===1?cream:cherry,JELLY,N,Q(3,5,6));
  }
  cup(cx,H+26.15,cz,8.3,8.43,china,PI*0.91,false);
  dish(cx,H+34.54,cz,9.12,blue);
  cup(cx+0.5,H+35.2,cz-0.33,7.55,8.16,0xffe6ec,0.15,false);
  dish(cx+0.5,H+43.23,cz-0.33,8.12,china);
  cup(cx-0.22,H+43.9,cz+0.1,6.97,8.24,blue,PI*0.8,true);
  for(let j=0;j<2;j++) {
    curve(moving,t=>[cx-0.6+j*2+1.03*sin(t*8+j),H+51.5+t*(6.2+j*1.9),
      cz+0.7*cos(t*8+j)],Q(10,19,28),t=>0.16+0.22*sin(PI*t),white,STEAM,Q(4,6,8));
  }

  // Shared fruit and macarons are real instanced meshes, not cloned groups.
  const fruit=new Batch('Strawberry orchard');
  const mac=new Batch('Macaron carousel');
  const fruitMatrices=[],macMatrices=[];
  lathe(fruit,0,0,0,[[0,0.03],[0.46,0.3],[0.88,0.92],[1.02,1.52],
    [0.86,1.99],[0.5,2.18],[0,2.12]],cherry,BERRY,Q(7,12,16),5);
  for(let j=0;j<Q(3,5,6);j++) {
    const a=j*TAU/Q(3,5,6);
    fruit.grid(2,2,(u,v)=>{
      const d=0.07+v*0.91,w=(u-0.5)*0.64*sin(PI*v);
      return [d*cos(a)-w*sin(a),2.11+0.28*sin(v*PI)-0.11*v,d*sin(a)+w*cos(a),u,v,1];
    },j%2?leaf:lime,LEAF);
  }
  lathe(mac,0,0,0,[[0,0],[0.98,0.08],[1.2,0.3],[1.21,0.57],[1.05,0.7],[0,0.7]],pink,COOKIE,Q(8,13,18));
  cylinder(mac,0,0.61,0,1.1,0.36,cream,ICING,Q(8,13,18));
  lathe(mac,0,0,0,[[0,0.91],[1.18,0.91],[1.23,1.18],[1.06,1.49],[0.7,1.64],[0,1.66]],pink,COOKIE,Q(8,13,18));
  function place(list,x,y,z,s,angle=0) {
    if(blocked(x-1.4*s,y,z-1.4*s,x+1.4*s,y+2.5*s,z+1.4*s)) return;
    const q=new THREE.Quaternion().setFromAxisAngle(new V(0,1,0),angle);
    list.push(new THREE.Matrix4().compose(new V(x,y,z),q,new V(s,s,s)));
  }
  for(let j=0;j<2;j++) {
    const [y,r]=tiers[j],count=Q(8,12,14);
    for(let i=0;i<count;i++) {
      const a=TAU*(i+0.3*j)/count;
      const x=cx+r*0.69*cos(a),z=cz+r*0.69*sin(a);
      place(i%2?fruitMatrices:macMatrices,x,H+y+2.87,z,1.32+0.27*random(),a);
    }
  }
  // Front garden tart, beneath two giant silver sugar tongs.
  plinth(-31,-15.1,8.25,4.8,0xe6a95a);
  dish(-31,H+4.99,-15.1,8.65,china);
  lathe(B,-31,H,-15.1,[[0,5.3],[6.22,5.3],[7.35,7],[7.2,7.65],[0,7.65]],biscuit,COOKIE,M,12);
  lathe(B,-31,H,-15.1,[[0,7.61],[6.85,7.61],[6.63,7.97],[0,7.97]],cherry,JELLY,M);
  for(let j=0;j<Q(6,9,11);j++) {
    const a=j*TAU/Q(6,9,11);
    place(fruitMatrices,-31+5.04*cos(a),H+7.96,-15.1+5.04*sin(a),1.48,a);
  }
  place(fruitMatrices,-31,H+7.97,-15.1,2.28);
  for(const d of [-1,1]) {
    curve(B,t=>bez([-31+d*3.6,H+9,-15.2],[-31+d*4.4,H+15.2,-16.7],
      [-28+d*2.2,H+23.4,-17.8],[-28,H+25.4,-18],t),Q(10,18,24),
      t=>0.38+0.16*cos(t*PI),0xd5e6ed,METAL,Q(6,9,12));
    ball(B,-31+d*3.6,H+9.6,-15.2,1.1,2.02,0.72,0xd5e6ed,METAL,Q(8,12,16),Q(5,8,10));
  }
  loop(B,-28,H+25.1,-18,1.6,1.88,0.43,gold,METAL);
  // Tall gilded teaspoons buttressing the outer gateway.
  for(const end of [-1,1]) {
    for(const side of [-1,1]) {
      const x=side*23.1,z=end*21.62;
      const p=[x+side*3.1,bottom,z],q=[x,H+16.9,z];
      line(B,p,q,0.48,0xe3eff0,METAL,Q(7,10,14));
      line(B,[x+side*2.89,H+0.4,z],[x,H+16.9,z],0.21,gold,METAL,Q(5,7,9));
      const y=H+19.05;
      B.grid(Q(10,16,22),Q(4,7,9),(u,v)=>{
        const a=TAU*u,r=v;
        return [x+2.23*cos(a)*r-side*0.43*sin(a)*r,y+3.28*sin(a)*r,
          z+end*(0.85*r*r-0.35),u*4,v,0.89+0.11*v];
      },0xd5e6ed,METAL,true);
      curve(B,t=>[x+2.23*cos(TAU*t)-side*0.43*sin(TAU*t),y+3.28*sin(TAU*t),z+end*0.5],
        Q(12,22,30),0.14,gold,METAL,Q(4,6,8),true);
    }
  }

  // Material system. All calculations use linear RGB. Pattern coordinates are
  // local to each moulding, avoiding precision loss far from the world origin.
  const vertexShader=`
    attribute vec4 detail;
    uniform float uTime;
    varying vec3 vP;
    varying vec3 vN;
    varying vec3 vEye;
    varying vec3 vCol;
    varying vec4 vD;
    #include <fog_pars_vertex>
    void main(){
      vec3 p=position;
      vec3 n=normal;
      #ifdef USE_INSTANCING
        p=(instanceMatrix*vec4(p,1.0)).xyz;
        n=normalize(mat3(instanceMatrix)*n);
      #endif
      float k=detail.z;
      if(k>11.5 && k<12.5){
        float w=detail.y;
        p.z+=w*(0.34*sin(2.8*uTime+p.x*0.91+p.z*0.3)+0.15*sin(p.x*2.7-uTime*4.0));
        p.y+=0.11*w*sin(p.x*1.7+uTime*2.2);
      }else if(k>10.5 && k<11.5){
        p.x+=0.44*sin(p.y*0.63-uTime*0.85+p.z*0.21);
        p.z+=0.29*cos(p.y*0.74-uTime*0.72);
      }else if(k>9.5 && k<10.5){
        p.x+=0.085*sin(p.y*1.71+uTime*3.0);
        p.z+=0.08*cos(p.y*1.44+uTime*3.2);
      }
      vP=p; vN=n; vCol=color; vD=detail;
      vec4 mvPosition=modelViewMatrix*vec4(p,1.0);
      vEye=(-mvPosition.xyz)*mat3(modelViewMatrix);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }
  `;
  const fragmentShader=`
    uniform float uTime;
    uniform vec3 sunDir;
    varying vec3 vP;
    varying vec3 vN;
    varying vec3 vEye;
    varying vec3 vCol;
    varying vec4 vD;
    #include <common>
    #include <fog_pars_fragment>
    float hash21(vec2 p){
      vec3 p3=fract(vec3(p.xyx)*vec3(0.1031,0.1030,0.0973));
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float noise2(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.0-2.0*f);
      return mix(mix(hash21(i),hash21(i+vec2(1.0,0.0)),f.x),
        mix(hash21(i+vec2(0.0,1.0)),hash21(i+vec2(1.0)),f.x),f.y);
    }
    float aa(float edge,float x){
      float w=max(fwidth(x)*0.72,0.0002);
      return smoothstep(edge-w,edge+w,x);
    }
    float band(float x,float width){
      float a=abs(fract(x+0.5)-0.5);
      return 1.0-aa(width,a);
    }
    float bloomFlower(vec2 q,float petals){
      float a=atan(q.y,q.x+0.00001),r=length(q);
      float border=0.25+0.081*cos(petals*a);
      return 1.0-aa(0.0,r-border);
    }
    void main(){
      vec2 uv=vD.xy;
      float k=vD.z;
      vec3 C=vCol;
      float rough=0.49,metal=0.0,relief=0.0,emit=0.0,alpha=1.0;
      vec3 E=normalize(vEye);
      vec3 N=normalize(vN+vec3(0.000001));
      if(dot(N,E)<0.0) N=-N;
      vec3 P=vP;
      float detailFade=1.0-smoothstep(65.0,170.0,length(vEye));
      float grain=noise2(P.xz*3.1+P.y*vec2(0.8,2.1));
      if(k<0.5){
        C*=0.95+0.07*grain;
        relief=0.008*grain;
      }else if(k<1.5){
        // Hand-painted cobalt cornflowers, curling stems and gold pinstripes.
        vec2 q=vec2(fract(uv.x)-0.5,(uv.y-0.54)*2.9);
        q.y+=0.12*sin(uv.x*3.14159265);
        float flower=bloomFlower(q,6.0);
        float heart=1.0-aa(0.079,length(q));
        float veins=band(atan(q.y,q.x+0.00001)*0.95493,0.035)*flower;
        float stem=1.0-aa(0.021,abs(q.y+0.35-0.105*sin(uv.x*6.2831853)));
        vec2 l=vec2((abs(q.x)-0.29)*1.6,(q.y+0.36)*3.4);
        l.y+=0.7*l.x;
        float leaves=1.0-aa(0.19,length(l));
        float paint=max(flower,max(stem,leaves));
        vec3 ink=mix(vec3(0.022,0.12,0.39),vec3(0.064,0.33,0.68),grain);
        C=mix(C,ink,paint*0.92);
        C=mix(C,vec3(0.75,0.9,1.0),veins*0.55);
        C=mix(C,vec3(1.0,0.61,0.11),heart);
        float trim=max(band(uv.y*1.0-0.13,0.009),band(uv.y-0.9,0.011));
        C=mix(C,ink,trim*0.82);
        C*=0.97+0.045*grain;
        relief=0.012*paint+0.006*grain;
        rough=0.23;
      }else if(k<2.5){
        float brush=noise2(vec2(uv.x*5.0,uv.y*95.0));
        float cut=band(uv.x*2.0+0.08*sin(uv.y*12.0),0.035);
        C*=0.88+0.2*brush-0.12*cut;
        relief=(0.008*brush-0.012*cut)*detailFade;
        rough=0.21; metal=0.84;
      }else if(k<3.5){
        vec2 q=vec2(uv.x*2.4,uv.y*9.0);
        float n=noise2(q*0.75);
        float layers=sin(q.y*5.0+n*7.0+sin(q.x*2.0));
        float pores=smoothstep(0.72,0.95,noise2(q*5.5));
        C*=0.87+0.15*n+0.055*layers-0.27*pores;
        relief=0.033*n+0.013*layers-0.026*pores;
        rough=0.76;
      }else if(k<4.5 || (k>11.5 && k<12.5)){
        vec2 q=uv*(k>11.5?vec2(4.0,4.0):vec2(1.38));
        vec2 f=abs(fract(q*0.5)-0.5);
        vec2 w=max(fwidth(q)*0.38,vec2(0.001));
        vec2 check=smoothstep(vec2(0.25)-w,vec2(0.25)+w,f);
        float amount=0.5*(check.x+check.y);
        vec3 dye=k>11.5?C:vec3(0.88,0.075,0.12);
        C=mix(k>11.5?mix(C,vec3(1.0),0.31):C,dye,amount*0.86);
        float thread=sin(q.x*69.0)*sin(q.y*69.0);
        C*=1.0+0.035*thread*detailFade;
        relief=0.008*thread*detailFade; rough=0.71;
      }else if(k<5.5){
        vec2 q=uv*vec2(1.45,1.6);
        float stripe=0.5+0.5*cos(q.y*6.2831853);
        float over=sin(q.x*3.14159265)*sin(q.y*3.14159265);
        float fibre=noise2(vec2(q.x*2.0,q.y*38.0));
        C*=0.79+0.16*stripe+0.13*fibre+0.09*over;
        relief=0.052*stripe+0.049*over+0.011*fibre;
        rough=0.58;
      }else if(k<6.5 || (k>15.5 && k<16.5)){
        vec2 q=uv*(k>15.5?0.71:1.0);
        if(k>15.5) q.x+=0.5*mod(floor(q.y),2.0);
        vec2 edge=abs(fract(q)-0.5);
        float bevel=1.0-smoothstep(0.42,0.495,max(edge.x,edge.y));
        float variance=hash21(floor(q));
        C*=0.82+0.14*variance+0.11*bevel;
        C=mix(C,vec3(0.55,0.29,0.16),0.38*(1.0-bevel));
        relief=0.031*bevel; rough=0.38;
      }else if(k<7.5){
        float pulp=noise2(vec2(uv.x*7.0,uv.y*24.0));
        float sheen=pow(1.0-max(0.0,dot(N,E)),2.0);
        C*=0.87+0.22*pulp;
        C+=vec3(0.12,0.035,0.012)*pulp;
        emit=0.24+0.53*sheen; rough=0.16;
        relief=0.012*pulp;
      }else if(k<8.5){
        emit=0.88+0.14*grain; rough=0.27;
      }else if(k<9.5){
        vec2 q=uv-0.5;
        float diamond=abs(q.x)+abs(q.y);
        float lead=1.0-aa(0.014,abs(diamond-0.35));
        float edge=max(band(uv.x,0.016),band(uv.y,0.013));
        float rose=bloomFlower(q*1.8,5.0);
        C=mix(C,vec3(1.0,0.8,0.31),0.42*rose);
        C=mix(C,vec3(0.12,0.26,0.29),0.7*max(lead,edge));
        alpha=0.27+0.18*rose+0.43*max(lead,edge);
        emit=0.34; rough=0.17;
      }else if(k<10.5){
        float bands=0.5+0.5*sin(uv.x*19.0+uv.y*2.2+uTime*4.3);
        float flow=noise2(vec2(uv.x*7.0,uv.y*0.96+uTime*1.8));
        C=mix(C,vec3(1.0,0.61,0.12),0.28*bands+0.22*flow);
        relief=0.034*flow; rough=0.13; emit=0.21;
      }else if(k<11.5){
        C=mix(C,vec3(0.75,0.92,1.0),0.32);
        emit=0.43; rough=0.84;
      }else if(k>12.5 && k<13.5){
        vec2 q=(uv-0.5)*2.0;
        float d=length(q);
        float petal=0.8+0.14*cos(atan(q.y,q.x+0.00001)*5.0);
        float mask=1.0-smoothstep(petal-0.42,petal+0.12,d);
        float bevel=1.0-smoothstep(0.0,0.075,abs(abs(q.x)+abs(q.y)-0.56));
        alpha=mask*(0.26+0.12*bevel);
        C=mix(C,vec3(1.0,0.87,0.61),0.27); emit=0.66;
      }else if(k>13.5 && k<14.5){
        vec2 q=uv*vec2(2.4,6.0);
        q.x+=0.5*mod(floor(q.y),2.0);
        vec2 f=fract(q)-0.5;
        float d=length(f*vec2(1.5,0.95));
        float seed=1.0-aa(0.107,d);
        C=mix(C*(0.86+0.21*grain),vec3(1.0,0.72,0.25),seed);
        relief=-0.036*(1.0-smoothstep(0.08,0.25,d))+0.02*seed;
        rough=0.29;
      }else if(k>14.5 && k<15.5){
        float vein=band(uv.x-0.5,0.035);
        C*=0.79+0.24*grain+0.14*vein;
        relief=0.025*vein;
      }else if(k>16.5){
        float piping=0.5+0.5*cos(uv.x*18.84956+uv.y*0.75);
        C*=0.93+0.073*piping+0.025*grain;
        relief=0.015*piping; rough=0.35;
      }
      // Screen-space surface gradient: works across arbitrary swept surfaces.
      vec3 dx=dFdx(P),dy=dFdy(P);
      vec3 r1=cross(dy,N),r2=cross(N,dx);
      float det=dot(dx,r1);
      vec3 grad=sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2);
      N=normalize(N-grad*(detailFade/max(abs(det),0.00001)));
      float ndv=clamp(dot(N,E),0.0,1.0);
      float sun=max(dot(N,sunDir),0.0);
      float sky=0.5+0.5*N.y;
      vec3 ambient=mix(vec3(0.48,0.35,0.28),vec3(0.74,0.84,0.98),sky);
      vec3 sunlight=vec3(1.0,0.8796,0.7305);
      float lateral=1.0-smoothstep(18.4,21.6,abs(P.x));
      float longitudinal=1.0-smoothstep(20.6,25.2,abs(P.z));
      float roof=1.0-smoothstep(13.0,26.0,P.y);
      float inside=lateral*longitudinal*roof;
      float highLight=smoothstep(0.0,18.0,P.y);
      float cells=0.5+0.5*cos(P.z*0.5235988);
      float pool=exp(-0.055*pow(abs(P.x)-7.45,2.0))*(1.0-cells);
      vec3 hallLight=mix(vec3(0.53,0.31,0.21),vec3(0.8,0.72,0.61),highLight);
      hallLight+=vec3(0.33,0.17,0.055)*pool;
      hallLight+=vec3(0.11,0.04,0.03)*cells*abs(N.x);
      vec3 light=mix(ambient+sunlight*sun*0.76,hallLight+sunlight*sun*0.23,inside);
      float ao=vD.w*(0.84+0.16*smoothstep(-0.45,3.3,P.y));
      vec3 halfV=normalize(E+sunDir+vec3(0.00001));
      float spec=pow(max(dot(N,halfV),0.0),mix(100.0,8.0,rough));
      float rim=pow(1.0-ndv,3.0);
      vec3 shine=mix(vec3(0.95,0.95,1.0),C,metal);
      vec3 result=C*light*ao;
      result+=shine*(spec*(0.12+0.92*(1.0-rough))*(1.0-inside*0.48));
      result+=shine*rim*(0.05+0.22*(1.0-rough));
      result+=metal*C*(0.18+0.31*sky);
      result+=C*emit;
      gl_FragColor=vec4(max(result,vec3(0.0)),alpha);
      #include <fog_fragment>
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;
  const sun=new V(0.53,0.69,0.28).normalize().applyAxisAngle(new V(0,1,0),-origin.yaw);
  function shader(options={}) {
    const uniforms=THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{sunDir:{value:sun}}]);
    uniforms.uTime=clock;
    const m=new THREE.ShaderMaterial({
      uniforms,vertexShader,fragmentShader,vertexColors:true,fog:true,
      side:THREE.DoubleSide,...options
    });
    m.forceSinglePass=true;
    return m;
  }
  function cheap(basic=false,options={}) {
    const Type=basic?THREE.MeshBasicMaterial:THREE.MeshLambertMaterial;
    const m=new Type({vertexColors:true,side:THREE.DoubleSide,fog:true,...options});
    m.forceSinglePass=true;
    return m;
  }
  const solid=low?cheap():shader();
  const lampMat=low?cheap(true):solid;
  const glassMat=low?cheap(true,{transparent:true,opacity:0.31,depthWrite:false}):
    shader({transparent:true,depthWrite:false});
  const offset={polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2};
  const floorMat=low?cheap(false,offset):shader(offset);
  const patchMat=low?cheap(true,{...offset,transparent:true,opacity:0.16,depthWrite:false}):
    shader({...offset,transparent:true,depthWrite:false});
  const statistics={quality:low?'low':high?'high':'medium',drawCalls:0,triangles:0,batches:{}};
  function addMesh(mesh,name,count=1) {
    mesh.name=name;
    mesh.castShadow=false; mesh.receiveShadow=false;
    const triangles=mesh.geometry.index.count/3*count;
    statistics.drawCalls++;
    statistics.triangles+=triangles;
    statistics.batches[name]={triangles,instances:count};
    hall.add(mesh);
    return mesh;
  }
  function submit(b,material,order=0) {
    const g=b.geometry();
    if(!g.index.count) { g.dispose(); return null; }
    const mesh=addMesh(new THREE.Mesh(g,material),b.name);
    mesh.renderOrder=order;
    return mesh;
  }
  function instances(b,list) {
    if(!list.length) return;
    const mesh=new THREE.InstancedMesh(b.geometry(false),solid,list.length);
    list.forEach((m,i)=>mesh.setMatrixAt(i,m));
    mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere();
    addMesh(mesh,b.name,list.length);
  }
  submit(building,solid);
  submit(porcelain,solid);
  submit(decals,floorMat,1);
  submit(lamps,lampMat);
  const animated=submit(moving,solid);
  if(animated) animated.geometry.boundingSphere.radius+=1.2;
  instances(fruit,fruitMatrices);
  instances(mac,macMatrices);
  submit(glass,glassMat,3);
  submit(patches,patchMat,2);

  // One instanced camera-facing halo pass. Soft derivative-free radial falloff.
  if(!low && halos.length) {
    const g=new THREE.PlaneGeometry(2,2);
    const col=[],radius=[];
    const uniforms=THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
    uniforms.uTime=clock;
    const mat=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,depthTest:true,fog:true,
      blending:THREE.AdditiveBlending,uniforms,
      vertexShader:`
        attribute vec3 haloColor;
        attribute float haloRadius;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vTint;
        #include <fog_pars_vertex>
        void main(){
          vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(0.0,0.0,0.0,1.0);
          float pulse=1.0+0.025*sin(uTime*1.8+mvPosition.x);
          mvPosition.xy+=position.xy*haloRadius*pulse;
          vUv=position.xy;
          vTint=haloColor;
          gl_Position=projectionMatrix*mvPosition;
          #include <fog_vertex>
        }
      `,
      fragmentShader:`
        varying vec2 vUv;
        varying vec3 vTint;
        #include <common>
        #include <fog_pars_fragment>
        void main(){
          float r=dot(vUv,vUv);
          float a=max(0.0,1.0-r);
          a=a*a*a*0.19;
          gl_FragColor=vec4(vTint,a);
          #include <fog_fragment>
          #ifdef USE_FOG
            gl_FragColor.a*=1.0-fogFactor;
          #endif
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    const mesh=new THREE.InstancedMesh(g,mat,halos.length);
    halos.forEach((p,i)=>{
      mesh.setMatrixAt(i,new THREE.Matrix4().makeTranslation(p[0],p[1],p[2]));
      radius.push(p[3]); col.push(...rgb(p[4]));
    });
    g.setAttribute('haloColor',new THREE.InstancedBufferAttribute(new Float32Array(col),3));
    g.setAttribute('haloRadius',new THREE.InstancedBufferAttribute(new Float32Array(radius),1));
    mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere(); mesh.boundingSphere.radius+=4;
    mesh.renderOrder=4;
    addMesh(mesh,'Lantern bloom',halos.length);
  }
  hall.userData.hallStats=statistics;
  hall.userData.section=[385,433];
  hall.userData.clearWidth=2*(wallD-1.5);
  // The low tier deliberately leaves its silhouettes frozen rather than
  // introducing a per-frame CPU vertex upload on mobile devices.
  return function updateTeaParty(t) {
    clock.value=Number.isFinite(t)?t:0;
  };
}
