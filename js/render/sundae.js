import * as T from 'three';
import {mulberry32} from '../core/util.js';
import {frame,waferRoll} from './arena-models.js';
import {workshop} from './workshop.js';
import {piece} from './workshop-surfaces.js';

const tau=2*Math.PI,cream=0xfff1cc,choc=0x5b2030,pink=0xf83776;
const flavours=[0xff86ac,0x68e3bf,0xffcb57,0xbe92ff];

// Mramorování je v souřadnicích mísy. Hranice kluzké a drobkové vrstvy určuje plán.
export function sundaeSurface(m,type){
  const original=m.onBeforeCompile;
  m.customProgramCacheKey=()=>'pohar-'+type;
  m.onBeforeCompile=(s,r)=>{
    original.call(m,s,r);
    s.vertexShader='varying vec2 vBowl;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBowl=position.xz;');
    const effect=type==='ice'?`
      float frost=sin(radius*1.35+sin(a*14.)*.8);
      float streak=pow(max(0.,sin(a*48.+radius*.16)),10.);
      outgoingLight*=vec3(.38,.75,.98)+.09*frost;
      outgoingLight+=vec3(.14,.28,.36)*streak+.17*smoothstep(.86,1.,sin(a*9.+radius*.28));`
    :type==='crumb'?`
      vec2 uv=mat2(.91,.42,-.42,.91)*p*1.58;
      uv+=.39*sin(uv.yx*1.21);
      vec2 cell=floor(uv);
      vec2 noise=fract(sin(vec2(dot(cell,vec2(12.,53.)),dot(cell,vec2(82.,31.))))*1471.);
      float bite=length(fract(uv)-.18-.64*noise);
      float grain=1.-smoothstep(.06,.2,bite);
      outgoingLight*=.83+.09*noise.x;
      outgoingLight+=grain*vec3(.53,.22,.059)*noise.y*noise.y;`
    :`
      float ribbon=a*6.+radius*.126+sin(a*3.+radius*.14)*.72;
      float berry=smoothstep(.32,.94,sin(ribbon));
      float ripple=sin(radius*1.2+sin(a*16.)*.71);
      vec3 swirl=mix(vec3(1.,.82,.57),vec3(1.,.23,.38),berry);
      float sauce=smoothstep(.72,.93,cos(ribbon*2.+.55));
      swirl=mix(swirl,vec3(.93,.09,.19),sauce*.38);
      outgoingLight*=mix(vec3(1.,.78,.66),swirl,smoothstep(.5,11.,radius))*(.94+.045*ripple);
      outgoingLight*=.8+.2*smoothstep(0.,6.,length(abs(p)-vec2(22.627)));`;
    s.fragmentShader='varying vec2 vBowl;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=vBowl;
      float radius=length(p);
      float a=atan(p.y,p.x+.0001);
      ${effect}
      #include <opaque_fragment>`);
  };
}

function cherry(S,x,y,z,r){
  const fruit=S('fluff');
  fruit.add(new T.SphereGeometry(r,16,10).scale(1,.93,1),0xe20d34,x,y,z);
  S('glow').egg(0xffddd2,x-r*.45,y+r*.48,z+r*.67,.15*r,.22*r,.15*r);
  const pts=[[0,.8,0],[.09,1.52,0],[.48,2.1,0]].map(p=>new T.Vector3(...p).multiplyScalar(r));
  S('trim').add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),8,.065*r,6,false),0x603329,x,y,z);
  fruit.egg(0x5cac31,x-.39*r,y+1.66*r,z,.72*r,.22*r,.32*r,-.42);
}

// Horní okraj kopečku je zvlněný, čokoláda má proměnlivou délku stékání.
function scoop(S,x,y,z,r,color,low,seed){
  const n=low?14:28;
  const ball=new T.SphereGeometry(r,n,low?8:16),pos=ball.attributes.position;
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)/r,v=pos.getY(i)/r,w=pos.getZ(i)/r;
    const k=1+.031*Math.sin(9*u+seed)*Math.cos(11*w+v*5)+.03*Math.sin(v*14+w*3);
    pos.setXYZ(i,u*k*r,v*k*r*.91,w*k*r);
  }
  ball.computeVertexNormals();S('cake').add(ball,color,x,y,z);
  const syrup=new T.SphereGeometry(r*1.055,n*2,7,0,tau,0,1.1),p=syrup.attributes.position;
  for(let i=0;i<p.count;i++){
    const a=Math.atan2(p.getZ(i),p.getX(i)),t=1-syrup.attributes.uv.getY(i);
    const b=t*(.84+.08*Math.sin(5*a+seed))+.55*t**4*Math.pow(.5+.5*Math.cos(a*11+seed),4);
    const d=r*1.056*Math.sin(b);
    p.setXYZ(i,d*Math.cos(a),r*.968*Math.cos(b),d*Math.sin(a));
  }
  syrup.computeVertexNormals();S('cocoa').add(syrup,choc,x,y,z);
  for(let j=0;j<10;j++){
    const a=tau*j/10;
    S('cake').egg(color,x+.79*r*Math.sin(a),y-.44*r,z+.79*r*Math.cos(a),.28*r,.24*r,.28*r);
  }
  cherry(S,x,y+1.18*r,z,.269*r);
}

export function sundae({P,shop,H,root,quality}){
  const low=quality==='low',t=shop('trim'),r=P.limit.r,rnd=mulberry32(65);
  t.add(new T.CylinderGeometry(r+12,r+4,36,96,1,true),0xd6f2ff,0,0,0);
  t.add(new T.TorusGeometry(r+11,1.6,8,96).rotateX(Math.PI/2),cream,0,18.4,0);
  // Šest sektorů za mantinelem. Poloměr nejbližšího stupně je větší než limit mísy.
  const stands=workshop(true);
  for(let i=0;i<6;i++){
    const a=i*tau/6,F=frame((r+4)*Math.sin(a),18,(r+4)*Math.cos(a),a);
    const team=flavours[i%4],wood=0x663042;
    const beam=(x,y,z,w,h,d,c)=>F.put(stands,new T.BoxGeometry(w,h,d),c,x,y,z);
    for(let row=0;row<3;row++){
      const y=1.35+row*1.6,z=row*1.82;
      beam(0,y/2-.3,z,21,y+.6,1.88,wood);
      beam(0,y,z,21.2,.26,1.96,cream);
      beam(0,y-.45,z-.95,21,.39,.12,team);
      // Barevní diváci s čokoládovými oušky a šálami v klubových barvách.
      for(let j=-5;j<=5;j++){
        if(j===0||(!row&&j===3))continue;
        const x=j*1.78,h=y+.91+.12*Math.sin(i+j*8+row);
        const tint=flavours[(j+row+8+i)%4];
        F.put(stands,new T.SphereGeometry(.65,low?6:9,low?4:6),tint,x,h,z);
        beam(x,y+.28,z,1.03,.38,.84,team);
        if(!low)for(const d of [-1,1]){
          F.put(stands,new T.IcosahedronGeometry(.205),choc,x+d*.43,h+.48,z);
          F.put(stands,new T.OctahedronGeometry(.095),0x24102f,x+d*.224,h+.07,z-.61);
        }
      }
    }
    for(const d of [-1,1]){
      beam(d*10,3.8,3.8,.4,8,.4,wood);
      beam(d*10,7.48,1.56,.36,.33,5.6,wood);
    }
    for(let j=-7;j<=7;j++){
      const c=j%2?team:cream;
      F.put(stands,new T.BoxGeometry(1.48,.29,6.6).rotateX(-.13),c,j*1.47,8.05,1.7);
      beam(j*1.47,7.4,-1.56,1.47,.54,.23,c);
    }
  }
  const standMesh=piece(stands,'sponge',quality,2,.08);
  standMesh.name='Tribuny poháru';standMesh.castShadow=false;root.add(standMesh);
  // Mezi kornouty se střídají makronky s krémovou náplní a šlehačka.
  for(let i=0;i<36;i++){
    const a=i*tau/36,x=(r+12)*Math.sin(a),z=(r+12)*Math.cos(a);
    const F=frame(x,i%6===0?26.4:19,z,a);
    if(i%6===0){
      F.put(shop("wafer"),new T.CylinderGeometry(3.9,3.8,8.5,16),0xf5ab51,0,-3.65,0);
      F.put(t,new T.CylinderGeometry(4.5,4.2,.56,16),cream,0,.39,0);
    }
    if(i%3===0){
      const color=flavours[(1+i/3)%4];
      for(const s of [-1,1]){
        F.put(shop('cake'),new T.SphereGeometry(1,low?10:16,8).scale(6.7,2.52,6.7),color,0,4.4+1.79*s,0);
        F.put(t,new T.CylinderGeometry(6.73,6.73,.63,18),color,0,4.4+1.17*s,0);
      }
      F.put(t,new T.CylinderGeometry(6.44,6.44,1.9,18),cream,0,4.4,0);
    }else{
      const path=[];
      for(let j=0;j<=32;j++){
        const q=j/32,b=q*tau*2.35;
        path.push(new T.Vector3((1-q)*4.4*Math.cos(b),q*6.6,(1-q)*4.4*Math.sin(b)));
      }
      F.put(t,new T.TubeGeometry(new T.CatmullRomCurve3(path),low?18:32,1.83,6,false),cream);
      if(i%3===1)cherry(shop,x,27.5,z,1.69);
    }
  }
  for(let j=0;j<12;j++){
    const a=tau*(j+.5)/12,x=(r+27)*Math.sin(a),z=(r+27)*Math.cos(a);
    const y=34+(j%3)*4;
    shop('wafer').add(new T.CylinderGeometry(11,2,y,18),0xf5ab51,x,y/2,z);
    for(const dy of [-3,-1])t.add(new T.CylinderGeometry(11.45,11.38,.83,18),cream,x,y+dy,z);
    scoop(shop,x,y+5,z,12,flavours[j%4],low,j);
    if(j%2===0)waferRoll(shop,frame(x+11*Math.cos(a),15,z-11*Math.sin(a)),2,36,low);
  }
  // Oblouky jsou kotvené přímo do čtveřice pevných trubiček.
  for(const a of [Math.PI/4,-Math.PI/4]){
    const path=new T.CatmullRomCurve3([[-32,15],[-29,25],[-19,31],[0,33],[19,31],[29,25],[32,15]].map(([u,y])=>new T.Vector3(u,y,0)));
    for(const [dy,radius,c] of [[0,1.1,choc],[1.1,.48,cream],[1.78,.31,pink]]){
      const g=new T.TubeGeometry(path,low?22:44,radius,8,false).rotateY(a);
      t.add(g,c,0,dy,0);
    }
    for(let i=1;i<12;i++){
      const p=path.getPointAt(i/12).applyAxisAngle(new T.Vector3(0,1,0),a);
      t.egg(flavours[i%4],p.x,p.y+2.55,p.z,.86,.92,.86);
    }
  }
  cherry(shop,0,22,0,5);
  t.add(new T.CylinderGeometry(3.2,2.87,1.6,18),choc,0,32.87,0);
  // Barevný věnec obíhá kolem třešně, nad prostorem pro průjezd a sběr koruny.
  const orbit=workshop(true);
  orbit.add(new T.TorusGeometry(7.5,.105,5,48).rotateX(Math.PI/2),0xffc42b,0,0,0);
  for(let i=0;i<12;i++)orbit.egg(flavours[i%4],7.5*Math.sin(i*tau/12),0,7.5*Math.cos(i*tau/12),.52,.52,.52);
  const ring=piece(orbit,'jelly',quality,2,.48);
  ring.name='Věnec poháru';ring.position.y=22;ring.rotation.order='ZYX';ring.rotation.z=.31;root.add(ring);
  const n=low?100:320;
  for(let i=0;i<n;i++){
    const a=rnd()*tau,rr=59+rnd()*36,x=rr*Math.sin(a),z=rr*Math.cos(a);
    const g=new T.CylinderGeometry(.155,.155,1.23,5).rotateZ(Math.PI/2).rotateY(rnd()*tau);
    const p=g.attributes.position;
    for(let k=0;k<p.count;k++)p.setY(k,p.getY(k)+H(x+p.getX(k),z+p.getZ(k)));
    g.computeVertexNormals();
    t.add(g,flavours[i%4],x,.1,z);
  }
  // Nízké úlomky čokolády označují zpomalující prstenec.
  for(let i=0;i<(low?90:280);i++){
    const a=rnd()*tau,d=25+rnd()*16;
    shop('cocoa').add(new T.DodecahedronGeometry(.17+rnd()*.31).scale(1,.64,1),i%3?choc:0xc6773b,d*Math.sin(a),.11,d*Math.cos(a));
  }
  for(const d of P.decks){
    const F=frame(d.x,d.y,d.z,d.a);
    for(const u of [-1,1])for(const v of [-4,0,4]){
      const g=new T.BoxGeometry(3.84,.095,.73).rotateY(-u*.46);
      const p=g.attributes.position;
      for(let j=0;j<p.count;j++)p.setY(j,p.getY(j)+p.getZ(j)*d.sz);
      g.computeVertexNormals();
      F.put(shop('glow'),g,cream,u*1.62,v*d.sz+.16,v);
    }
  }
  return time=>{ring.rotation.y=time*.48;};
}
