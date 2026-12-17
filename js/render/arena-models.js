// ---------- Modely staveb v arénách ----------
// Každý model se skládá do dílen podle materiálu (shop(k) → workshop), takže celá aréna má jen několik sítí.
// Díly se kreslí v místních osách stavby (u doprava, v dopředu, y nahoru) a frame() je převede do světa.
import * as T from 'three';

const tau=Math.PI*2;
export const PAL={
  ginger:[0xc98a52,0xb87442,0xd9a066,0xa8653a,0xc47d4a],
  roof:[0xe84a5f,0x7a3b24,0x3fb6a8,0xf2a541,0x8d5fd3,0xff7fae],
  candy:[0xff4f7b,0x7be0d0,0xffd23a,0x9b7bff,0x6fd3ff,0xff9a3c],
  icing:0xfffaf2,cream:0xfff0d6,jam:0xd8293f,sponge:0xf3c98a,choco:0x5a2a1a,gold:0xffb52b,glow:0xffd27a,
};
// Místní souřadnice stavby: posun a natočení kolem svislé osy.
export function frame(x,y,z,a=0){
  const c=Math.cos(a),s=Math.sin(a);
  return {x,y,z,a,
    p:(u,h,v)=>[x+u*c+v*s,y+h,z-u*s+v*c],
    // vloží geometrii zadanou v místních osách
    put(shop,geo,color,u=0,h=0,v=0){geo.rotateY(a);const [px,py,pz]=this.p(u,h,v);shop.add(geo,color,px,py,pz);}};
}
// trojboký hranol střechy: délka podél v, šířka podél u, výška h (hřeben ve středu)
export function gable(w,d,h){
  const g=new T.BufferGeometry(),x=w/2,z=d/2;
  const P=[[-x,0,-z],[x,0,-z],[0,h,-z],[-x,0,z],[x,0,z],[0,h,z]];
  const tri=[[0,2,1],[3,4,5],[0,3,5],[0,5,2],[1,2,5],[1,5,4],[0,1,4],[0,4,3]];
  const pos=[];for(const t of tri)for(const i of t)pos.push(...P[i]);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g;
}
const cyl=(r,h,n=12,top=r)=>new T.CylinderGeometry(top,r,h,n);
const egg=(rx,ry,rz,n=8)=>new T.SphereGeometry(1,n,Math.max(4,n>>1)).scale(rx,ry,rz);

// ---------- perníkový domek ----------
// w × d půdorys (u × v), h výška zdí, door = strana s dveřmi (+1 přední v>0, −1 zadní), rnd = náhoda (0–1)
export function gingerHouse(S,F,w,d,h,door,rnd,low){
  const wall=PAL.ginger[Math.floor(rnd()*PAL.ginger.length)],roofC=PAL.roof[Math.floor(rnd()*PAL.roof.length)];
  const along=d>=w;   // hřeben podél delší strany
  const R=Math.min(w,d)*(.42+.12*rnd());
  F.put(S('house'),new T.BoxGeometry(w,h,d),wall,0,h/2,0);
  F.put(S('trim'),new T.BoxGeometry(w+.5,.6,d+.5),0x7a4428,0,.3,0);   // sokl
  // střecha s přesahem a polevou na okapech
  const ov=.7,rw=(along?w:d)+2*ov,rd=(along?d:w)+2*ov;
  const roof=gable(rw,rd,R);if(!along)roof.rotateY(Math.PI/2);
  F.put(S('roof'),roof,roofC,0,h,0);
  const eave=(len,u,v,rot)=>{
    const g=cyl(.22,len,low?5:8).rotateZ(Math.PI/2);if(rot)g.rotateY(Math.PI/2);
    F.put(S('trim'),g,PAL.icing,u,h+.05,v);
    const n=Math.floor(len/1.6);
    for(let i=0;i<n;i++){const t=(i+.5)/n-.5,du=rot?0:t*len,dv=rot?t*len:0;F.put(S('trim'),egg(.2,.34+.25*((i*7)%3)/3,.2,low?5:6),PAL.icing,u+du,h-.25,v+dv);}
  };
  if(along){for(const s of [-1,1])eave(rd,s*rw/2,0,true);}else{for(const s of [-1,1])eave(rd,0,s*rw/2,false);}
  // hřeben: želé bonbony
  const nr=low?2:4;
  for(let i=0;i<nr;i++){const t=(i+.5)/nr-.5,L=(along?d:w)*.8;F.put(S('trim'),egg(.45,.4,.45,low?6:8),PAL.candy[(i+Math.floor(rnd()*6))%6],along?0:t*L,h+R+.1,along?t*L:0);}
  // štíty s kulatým okénkem
  for(const s of [-1,1]){
    const [gu,gv]=along?[0,s*(d/2+.06)]:[s*(w/2+.06),0];
    const g=new T.CircleGeometry(R*.28,low?10:16);g.rotateY(along?(s>0?0:Math.PI):s*Math.PI/2);
    F.put(S('glow'),g,PAL.glow,gu,h+R*.38,gv);
    const ring=new T.TorusGeometry(R*.3,.12,5,low?10:16);ring.rotateY(along?0:Math.PI/2);F.put(S('trim'),ring,PAL.icing,gu,h+R*.38,gv);
  }
  // okna: rám, sklo, příčky, okenice; na každé straně podle délky
  const win=(u,v,face)=>{   // face = úhel normály stěny
    const g=new T.PlaneGeometry(1.25,1.55);g.rotateY(face);F.put(S('glow'),g,PAL.glow,u,h*.6,v);
    const fr=new T.BoxGeometry(1.6,1.9,.16);fr.rotateY(face);F.put(S('trim'),fr,PAL.icing,u-Math.sin(face)*.02,h*.6,v-Math.cos(face)*.02);
    if(!low){
      const a=new T.BoxGeometry(.11,1.55,.2);a.rotateY(face);F.put(S('trim'),a,PAL.icing,u+Math.sin(face)*.05,h*.6,v+Math.cos(face)*.05);
      const b=new T.BoxGeometry(1.25,.11,.2);b.rotateY(face);F.put(S('trim'),b,PAL.icing,u+Math.sin(face)*.05,h*.6,v+Math.cos(face)*.05);
      for(const s of [-1,1]){const sh=new T.BoxGeometry(.55,1.7,.12);sh.rotateY(face);const ox=Math.cos(face)*s*1.12,oz=-Math.sin(face)*s*1.12;F.put(S('trim'),sh,roofC,u+ox,h*.6,v+oz);}
    }
    // poleva pod oknem
    const sill=new T.BoxGeometry(1.9,.22,.45);sill.rotateY(face);F.put(S('trim'),sill,PAL.icing,u+Math.sin(face)*.1,h*.6-1.05,v+Math.cos(face)*.1);
  };
  for(const s of [-1,1]){
    const face=s>0?0:Math.PI;   // stěny v = ±d/2
    const n=Math.max(1,Math.floor(w/4.2));
    for(let i=0;i<n;i++){const u=(i+.5)/n*w-w/2;if(s===door&&n>1&&i===Math.floor(n/2))continue;win(u,s*(d/2+.09),face);}
    const m=Math.max(1,Math.floor(d/4.6));
    for(let i=0;i<m;i++){const v=(i+.5)/m*d-d/2;win(s*(w/2+.09),v,s*Math.PI/2);}
  }
  // dveře s obloukem, rámem z polevy a sloupky z cukrové hole
  {
    const face=door>0?0:Math.PI,v=door*(d/2+.08),du=0;
    const dg=new T.BoxGeometry(1.5,2.4,.2);dg.rotateY(face);F.put(S('roof'),dg,PAL.choco,du,1.2+.3,v);
    const arch=new T.CylinderGeometry(.75,.75,.2,low?8:14,1,false,0,Math.PI);arch.rotateX(Math.PI/2).rotateZ(Math.PI/2).rotateY(face+Math.PI/2);
    F.put(S('roof'),arch,PAL.choco,du,2.7,v);
    const fr=new T.TorusGeometry(.85,.13,5,low?8:14,Math.PI);fr.rotateY(face);F.put(S('trim'),fr,PAL.icing,du,2.7,v+door*.05);
    for(const s of [-1,1]){
      F.put(S('trim'),cyl(.16,2.7,low?6:8),PAL.icing,du+s*1.05,1.35+.3,v+door*.25);
      if(!low)for(let k=0;k<4;k++)F.put(S('trim'),cyl(.18,.22,8),PAL.jam,du+s*1.05,.55+k*.62,v+door*.25);
    }
    F.put(S('trim'),egg(.16,.16,.16,6),PAL.gold,du+.45,1.4,v+door*.15);
  }
  // komín
  if(rnd()>.35){
    const cu=(along?w*.22:0)*(rnd()>.5?1:-1),cv=(along?0:d*.22);
    F.put(S('house'),new T.BoxGeometry(1.3,R+1.6,1.3),0x9b5a33,cu,h+R*.45+.8,cv);
    F.put(S('trim'),new T.BoxGeometry(1.7,.4,1.7),PAL.icing,cu,h+R*.45+R/2+1.6,cv);
  }
}

// ---------- dortová bašta ----------
// čtvercová věž w × w, výška h; pruhy piškotu, krému a džemu, cimbuří, nárožní věžičky s kužely, okna
export function cakeKeep(S,F,w,h,low,flags){
  const bands=[[0,h*.3,PAL.sponge],[h*.3,.7,PAL.jam],[h*.3+.7,.6,PAL.cream],[h*.3+1.3,h*.32,PAL.sponge],[h*.62+1.3,.7,PAL.jam],[h*.62+2,.6,PAL.cream],[h*.62+2.6,h-(h*.62+2.6),PAL.sponge]];
  for(const [y,bh,c] of bands)F.put(S(c===PAL.sponge?'cake':'trim'),new T.BoxGeometry(w+(c===PAL.sponge?0:.3),bh,w+(c===PAL.sponge?0:.3)),c,0,y+bh/2,0);
  F.put(S('trim'),new T.BoxGeometry(w+1.6,1.2,w+1.6),PAL.cream,0,h+.6,0);   // ochozová římsa
  // stékající poleva pod římsou
  const n=low?5:9;
  for(const s of [-1,1])for(let i=0;i<n;i++){
    const t=(i+.5)/n*w-w/2,len=.6+((i*5+3)%4)*.35;
    F.put(S('trim'),egg(.38,len,.38,low?5:7),PAL.icing,t,h-len*.4,s*(w/2+.75));
    F.put(S('trim'),egg(.38,len,.38,low?5:7),PAL.icing,s*(w/2+.75),h-len*.4,t);
  }
  // cimbuří
  const m=low?4:6;
  for(const s of [-1,1])for(let i=0;i<m;i++){
    const t=(i+.5)/m*(w+1.2)-(w+1.2)/2;
    F.put(S('cake'),new T.BoxGeometry(1.2,1.4,1),PAL.sponge,t,h+1.9,s*(w/2+.3));
    F.put(S('cake'),new T.BoxGeometry(1,1.4,1.2),PAL.sponge,s*(w/2+.3),h+1.9,t);
    if(!low&&i%2===0){F.put(S('trim'),egg(.5,.35,.5,8),PAL.icing,t,h+2.75,s*(w/2+.3));F.put(S('trim'),egg(.5,.35,.5,8),PAL.icing,s*(w/2+.3),h+2.75,t);}
  }
  // nárožní věžičky
  for(const su of [-1,1])for(const sv of [-1,1]){
    const u=su*w/2,v=sv*w/2,th=h+5;
    F.put(S('cake'),cyl(1.9,th,low?10:16),PAL.sponge,u,th/2,v);
    for(const y of [h*.3+.35,h*.62+1.65,th-.4])F.put(S('trim'),cyl(2.05,.7,low?10:16),y>th-1?PAL.cream:PAL.jam,u,y,v);
    F.put(S('roof'),cyl(2.4,5.5,low?10:16,.12),0xff6f9e,u,th+2.75,v);
    F.put(S('trim'),cyl(2.5,.35,low?10:16),PAL.icing,u,th+.1,v);
    F.put(S('trim'),egg(.45,.45,.45,8),PAL.gold,u,th+5.7,v);
    flags.push(F.p(u,th+6,v));
  }
  // okna s obloukem na každé straně ve dvou patrech
  for(let f=0;f<4;f++){
    const face=f*Math.PI/2,nx=Math.sin(face),nz=Math.cos(face);
    for(const [y,k] of [[h*.16,1],[h*.47+1,2]])for(const off of k===1?[0]:[-w*.22,w*.22]){
      const u=off*Math.cos(face)+nx*(w/2+.06),v=-off*Math.sin(face)+nz*(w/2+.06);
      const g=new T.PlaneGeometry(1.4,2.2);g.rotateY(face);F.put(S('glow'),g,PAL.glow,u,y,v);
      const a=new T.CircleGeometry(.7,10,0,Math.PI);a.rotateY(face);F.put(S('glow'),a,PAL.glow,u,y+1.1,v);
      const fr=new T.TorusGeometry(.85,.14,5,10,Math.PI);fr.rotateY(face);F.put(S('trim'),fr,PAL.icing,u+nx*.05,y+1.1,v+nz*.05);
    }
    // znak s třešní
    const u=nx*(w/2+.12),v=nz*(w/2+.12);
    const disc=new T.CylinderGeometry(1.6,1.6,.25,low?12:20);disc.rotateX(Math.PI/2).rotateY(face);F.put(S('trim'),disc,PAL.gold,u,h*.86,v);
    F.put(S('trim'),egg(.8,.8,.8,10),PAL.jam,u+nx*.3,h*.86,v+nz*.3);
  }
}

// ---------- zídka z dortového plátu ----------
export function cakeWall(S,F,w,d,h,low){
  const layers=[[.0,.35,PAL.choco],[.35,.55,PAL.sponge],[.9,.18,PAL.jam],[1.08,.5,PAL.sponge],[1.58,.16,PAL.cream],[1.74,h-1.74,PAL.sponge]];
  for(const [y,lh,c] of layers)F.put(S(c===PAL.sponge?'cake':'trim'),new T.BoxGeometry(w,lh,d),c,0,y+lh/2,0);
  F.put(S('trim'),new T.BoxGeometry(w+.2,.25,d+.2),PAL.icing,0,h+.12,0);
  const n=Math.max(2,Math.floor(w/(low?2.4:1.25)));
  for(let i=0;i<n;i++){
    const u=(i+.5)/n*w-w/2;
    F.put(S('trim'),cyl(.42,.5,low?6:9,.05),PAL.icing,u,h+.5,0);   // šlehačkové kopečky
    if(i%3===1)F.put(S('trim'),egg(.32,.42,.32,7),PAL.jam,u,h+.9,0);   // jahoda
  }
}

// ---------- strom z cukrové vaty na proužkované tyčce ----------
export function candyTree(S,F,h,c,low){
  F.put(S('trim'),cyl(.35,h,low?6:8,.28),PAL.icing,0,h/2,0);
  if(!low)for(let k=0;k<5;k++)F.put(S('trim'),cyl(.38,.3,8),PAL.jam,0,1+k*(h-2)/5,0);
  for(const [u,y,v,r] of [[0,h,0,2.6],[1.4,h-.9,.6,1.8],[-1.3,h-.7,-.8,1.9],[.3,h+1.2,-.9,1.6]])F.put(S('fluff'),egg(r,r*.9,r,low?7:12),c,u,y,v);
}

// ---------- kašna: patrový dort s vodou ----------
export function cakeFountain(S,F,r,low){
  const n=low?16:32;
  F.put(S('cake'),cyl(r+1,1.2,n),PAL.sponge,0,.6,0);
  F.put(S('trim'),new T.TorusGeometry(r+1,.35,6,n).rotateX(Math.PI/2),PAL.icing,0,1.2,0);
  F.put(S('water'),cyl(r+.4,.2,n),0x9fe3ff,0,1.05,0);
  for(const [y,rr,hh] of [[1.2,1.4,3],[4.2,2.6,.8],[5,1,2.2],[7.2,1.6,.6]]){
    F.put(S(hh>1?'cake':'trim'),cyl(rr,hh,n),hh>1?PAL.sponge:PAL.cream,0,y+hh/2,0);
  }
  F.put(S('trim'),new T.TorusGeometry(2.6,.3,6,n).rotateX(Math.PI/2),PAL.icing,0,5,0);
  F.put(S('trim'),egg(.7,.7,.7,10),PAL.jam,0,8.2,0);
  F.put(S('water'),cyl(.25,2.6,8,1.8),0xc9f4ff,0,6.8,0);
  if(!low)for(let i=0;i<8;i++){const a=i*tau/8;F.put(S('trim'),egg(.3,.3,.3,6),PAL.candy[i%6],2.6*Math.sin(a),5.3,2.6*Math.cos(a));}
}

// ---------- oplatková trubička se spirálou ----------
export function waferRoll(S,F,r,h,low){
  F.put(S('wafer'),cyl(r,h,low?10:16),0xe7b36a,0,h/2,0);
  const n=low?4:10;
  for(let k=0;k<n;k++)F.put(S('trim'),new T.TorusGeometry(r+.02,.07,4,low?10:16).rotateX(Math.PI/2+.25),0x7a3b24,0,(k+.5)*h/n,0);
  F.put(S('trim'),cyl(r+.15,.5,low?10:16),PAL.choco,0,h-.25,0);
}

// ---------- věžička: válec s pruhy, římsa s polevou, kuželová střecha ----------
export function turret(S,F,r,h,roofC,bandC,low,flags){
  const n=low?10:18;
  F.put(S('cake'),cyl(r,h,n),PAL.sponge,0,h/2,0);
  for(const y of [h*.35,h*.7])F.put(S('trim'),cyl(r+.12,.6,n),bandC,0,y,0);
  F.put(S('trim'),cyl(r+.6,.8,n),PAL.cream,0,h+.4,0);
  const m=low?5:9;
  for(let i=0;i<m;i++){const a=i*tau/m;F.put(S('trim'),egg(.3,.55,.3,6),PAL.icing,(r+.62)*Math.sin(a),h-.1,(r+.62)*Math.cos(a));}
  F.put(S('roof'),cyl(r+.9,r*2.4,n,.1),roofC,0,h+.8+r*1.2,0);
  F.put(S('trim'),egg(.45,.45,.45,8),PAL.gold,0,h+.9+r*2.4,0);
  for(let i=0;i<3;i++){const a=i*tau/3+.4,g=new T.PlaneGeometry(1,1.5);g.rotateY(a);F.put(S('glow'),g,PAL.glow,(r+.03)*Math.sin(a),h*.55,(r+.03)*Math.cos(a));}
  if(flags)flags.push(F.p(0,h+1.2+r*2.4,0));
}
// ---------- cimbuří po délce: zuby z perníku s polevou ----------
export function parapet(S,F,len,low){
  const n=Math.floor(len/2.6);
  F.put(S('house'),new T.BoxGeometry(len,1.1,1.2),0xb87442,0,.55,0);
  for(let i=0;i<n;i++){
    if(i%2)continue;
    const u=(i+.5)/n*len-len/2;
    F.put(S('house'),new T.BoxGeometry(2.4,1.3,1.2),0xc98a52,u,1.75,0);
    if(!low)F.put(S('trim'),new T.BoxGeometry(2.6,.25,1.4),PAL.icing,u,2.45,0);
  }
}
