// ---------- Plány arén (stavebnice js/sim/plan.js) ----------
// Každá aréna je rozdělená do zón se smyčkami kolem staveb, aby se dalo utíkat, schovat se a přepadnout soupeře.
// Povrchy: 0 sušenka, 1 poleva (klouže), 2 drobky (brzdí), 3 karamel (lepí), 4 šlehačka.
import { spring, bumper, flipper } from './playground.js';
import { clamp, TAU } from '../core/util.js';

const rot=(a,u,v)=>[u*Math.cos(a)+v*Math.sin(a),-u*Math.sin(a)+v*Math.cos(a)];
const around=(n,r,off,fn)=>{for(let i=0;i<n;i++){const a=off+i*TAU/n;fn(r*Math.sin(a),r*Math.cos(a),a,i);}};

// ---------- Dortová pevnost: kopec s věží uprostřed, čtyři bašty s ochozem, příkop z polevy, zahrady ----------
export function fortHeight(x,z){
  const r=Math.hypot(x,z);
  return 5*clamp((50-r)/13,0,1)+5*clamp((28-r)/12,0,1);
}
export function fortSpec(){
  const decks=[],blocks=[],nodes=[],chains=[],gems0=[];
  for(const a of [-1,1])for(const b of [-1,1])blocks.push({x:a*10,z:b*10,w:4.4,d:4.4,h:40,kind:'pillar'});
  // bašty: věž, ochoz ve 7 m kolem ní a nájezd po obvodu
  around(4,84,TAU/8,(cx,cz,ang)=>{
    const a=ang;   // místní u míří po obvodu, v ven od středu
    const at=(u,v)=>{const [x,z]=rot(a,u,v);return [cx+x,cz+z];};
    const put=(u,v,w,d,y,sx=0)=>{const [x,z]=at(u,v);decks.push({x,z,w,d,y,sx,a});};
    const [tx,tz]=at(0,0);blocks.push({x:tx,z:tz,w:12,d:12,h:24,kind:'tower',a});
    put(0,-11,30,8,7);put(0,11,30,8,7);put(-11,0,8,14,7);put(11,0,8,14,7);
    put(28,0,26,8,3.5,-7/26);   // nájezd z obvodu na ochoz
    const p=(u,v,y)=>{const [x,z]=at(u,v);return [x,z,y];};
    chains.push([p(44,0,0),p(13,0,7),p(11,11,7),p(-11,11,7),p(-11,-11,7),p(11,-11,7),p(13,0,7)]);
    for(const [u,v] of [[0,11],[0,-11]])gems0.push([...p(u,v,7),2]);
  });
  // zahrady mezi baštami: krátké zídky z dortových plátů
  around(4,72,0,(cx,cz,ang)=>{
    const a=ang;
    for(const [u,v] of [[-9,0],[9,6]]){const [x,z]=rot(a,u,v);blocks.push({x:cx+x,z:cz+z,w:10,d:2.6,h:2.4,kind:'slab',a});}
  });
  for(let i=0;i<16;i++){const a=i*TAU/16;nodes.push([96*Math.sin(a),96*Math.cos(a),0],[60*Math.sin(a),60*Math.cos(a),0]);}
  for(let i=0;i<8;i++){const a=i*TAU/8+.2;nodes.push([36*Math.sin(a),36*Math.cos(a),0],[18*Math.sin(a),18*Math.cos(a),0]);}
  return {posts:true,decks,blocks,nodes,chains,base:fortHeight,limit:{r:124},
    zones:[{shape:'ring',r0:101,r1:112,surf:1}],
    crown:{x:0,y:10,z:0},
    spawns:Array.from({length:8},(_,i)=>{const a=i*TAU/8+TAU/16;return [117*Math.sin(a),117*Math.cos(a)];}),   // mezi baštami
    gems(){
      const g=gems0.map(([x,z,y,value])=>({x,z,y,value,wait:0}));
      for(const [n,r,v] of [[12,106,1],[8,62,1],[6,33,1],[1,0,3]])around(n,r,.53,(x,z)=>g.push({x,z,y:fortHeight(x,z),value:v,wait:0}));
      return g;
    },
    devices(){
      const d=[];
      around(4,92,0,(x,z)=>d.push(spring(x,0,z,4)));
      around(6,32,0,(x,z)=>d.push(spring(x,5,z,3.2)));
      around(6,52,TAU/12,(x,z,a,i)=>d.push(bumper(x,0,z,8*Math.cos(a),-8*Math.sin(a),1.2,i,2.6)));
      return d;
    }};
}

// ---------- Želatinový flipper: nakloněný stůl s pálkami, terči, dráhami a odpalovacím kanálem ----------
const TILT=.07, TABLE={w:150,d:230};
export const tableHeight=(x,z)=>TILT*(z+TABLE.d/2);
export function pinballSpec(){
  const decks=[],blocks=[],nodes=[],chains=[];
  // šikmé odrážeče nad pálkami (silný odraz) a vodítka k pálkám
  for(const s of [-1,1]){
    blocks.push({x:s*30,z:-62,w:3.5,d:20,h:2,kind:'sling',a:s*.45,bounce:2.4});
    blocks.push({x:s*52,z:-84,w:3,d:30,h:2,kind:'rail',a:-s*.9});
  }
  // horní dráhy oddělené zídkami
  for(const x of [-36,-12,12,36])blocks.push({x,z:96,w:2.4,d:22,h:2.2,kind:'rail'});
  // odpalovací kanál vpravo: zeď, pás nahoru, pružina dole
  blocks.push({x:58,z:-12,w:2.6,d:176,h:2.5,kind:'rail'});
  // skokánek uprostřed (nájezd zdola nahoru)
  const jy=tableHeight(0,-18);
  decks.push({x:0,z:-18,w:16,d:16,y:jy+2,sz:TILT+3.2/16,surf:0});
  for(const x of [-62,-30,0,30,48])for(const z of [-96,-60,-30,0,30,60,84])nodes.push([x,z,0]);
  nodes.push([67,-100,0],[67,0,0],[67,98,0],[-24,108,0],[0,108,0],[24,108,0]);
  return {decks,blocks,nodes,chains,base:tableHeight,limit:{...TABLE},
    zones:[
      {shape:'rect',x:67,z:-10,w:16,d:190,flow:[0,13]},                // odpalovací kanál
      {shape:'rect',x:0,z:-108,w:24,d:14,warp:[67,-96]},               // jamka mezi pálkami: auto se vynoří v kanálu
      {shape:'rect',x:-38,z:20,w:12,d:70,surf:1,a:.25},                // želé pásy kloužou
      {shape:'rect',x:28,z:40,w:12,d:60,surf:1,a:-.3},
    ],
    crown:{x:0,y:tableHeight(0,40),z:40},
    spawns:[[-48,-40],[30,-40],[-20,-50],[44,10],[-56,10],[20,20],[-30,60],[34,70]],
    gems(){
      const g=[],gem=(x,z,v=1)=>g.push({x,z,y:tableHeight(x,z),value:v,wait:0});
      for(const x of [-24,0,24])gem(x,104,2);
      gem(67,104,3);gem(0,6,2);
      for(const [x,z] of [[-50,-70],[50,-70],[-60,-20],[44,-20],[-40,40],[40,60],[-60,80],[0,74],[-20,-80],[20,-80],[0,-50],[-10,40]])gem(x,z);
      return g;
    },
    devices(){
      const d=[];
      for(const s of [-1,1])d.push({...flipper(s*36,-94,26,s,2.6,s>0?1.3:0),y:tableHeight(s*36,-94)});
      for(const [x,z] of [[0,62],[-18,42],[18,42]])d.push(bumper(x,tableHeight(x,z),z,0,0,0,0,3.2));
      for(const [x,z,dx,ph] of [[-30,0,14,0],[22,-40,12,1.5],[-10,78,18,.7]])d.push(bumper(x,tableHeight(x,z),z,dx,0,1.1,ph,2.4));
      d.push(spring(67,tableHeight(67,-104),-104,3.6));
      for(const [x,z] of [[-60,-40],[40,30],[-48,64]])d.push(spring(x,tableHeight(x,z),z,3.4));
      return d;
    }};
}

// ---------- Perníková vesnička: ulice mezi bloky domů, náměstí s kašnou, hradby s nájezdy ----------
const TOWN=220;
export function villageSpec(){
  const decks=[],blocks=[],nodes=[],chains=[],zones=[];
  const C=[-66,0,66];
  for(const x of C)for(const z of C){
    if(!x&&!z)continue;
    if(x===66&&z===66){   // park: stromy a drobky
      for(const [u,v] of [[-12,-10],[10,-14],[-8,12],[14,8],[0,0]])blocks.push({x:x+u,z:z+v,w:3,d:3,h:9,kind:'tree'});
      zones.push({shape:'rect',x,z,w:44,d:44,surf:2});
      continue;
    }
    if((x===-66&&z===0)||(x===0&&z===-66)){   // blok domů s průjezdem pod střechou
      const along=x===0;   // průjezd ve směru z (sever–jih) nebo x
      for(const s of [-1,1])blocks.push(along?{x:x+s*13.5,z,w:17,d:44,h:9,kind:'houses'}:{x,z:z+s*13.5,w:44,d:17,h:9,kind:'houses'});
      decks.push(along?{x,z,w:10,d:44,y:9.3}:{x,z,w:44,d:10,y:9.3});
      continue;
    }
    blocks.push({x,z,w:44,d:44,h:9,kind:'houses'});
  }
  blocks.push({x:0,z:0,w:9,d:9,h:3.2,kind:'fountain'});
  // hradby po obvodu v 6 m, na každé straně nájezd z ulice
  const H=TOWN/2,RAMPS=[[33,H-18,0],[-33,-H+18,Math.PI],[H-18,-33,Math.PI/2],[-H+18,33,-Math.PI/2]];
  decks.push({x:0,z:H-5,w:TOWN,d:10,y:6},{x:0,z:-H+5,w:TOWN,d:10,y:6},{x:H-5,z:0,w:10,d:TOWN-20,y:6},{x:-H+5,z:0,w:10,d:TOWN-20,y:6});
  for(const [x,z,a] of RAMPS){
    decks.push({x,z,w:10,d:16,y:3,sz:6/16,a});   // v místních osách stoupá ve směru +v (ven k hradbě)
    const [ox,oz]=rot(a,0,-11.5),[tx,tz]=rot(a,0,9);
    chains.push([[x+ox,z+oz,0],[x+tx,z+tz,6]]);
  }
  // řetěz po hradbách
  const ring=[[0,H-5],[H-5,H-5],[H-5,0],[H-5,-H+5],[0,-H+5],[-H+5,-H+5],[-H+5,0],[-H+5,H-5]];
  chains.push([...ring,ring[0]].map(([x,z])=>[x,z,6]));
  // vrchol nájezdu se napojí na dva nejbližší body řetězu po hradbách
  for(const [x,z,a] of RAMPS){
    const [tx,tz]=rot(a,0,9),top=[x+tx,z+tz,6];
    const near=ring.map(q=>[Math.hypot(q[0]-top[0],q[1]-top[1]),q]).sort((p,q)=>p[0]-q[0]).slice(0,2);
    for(const [,q] of near)chains.push([top,[q[0],q[1],6]]);
  }
  zones.push({shape:'rect',x:33,z:0,w:16,d:200,surf:1});   // zimní ulička s polevou
  zones.push({shape:'disc',x:0,z:0,r0:0,r1:15,surf:4});     // šlehačka kolem kašny
  for(const x of [-99,-33,33,99])for(const z of [-99,-33,33,99])nodes.push([x,z,0]);
  for(const v of [-90,0,90])nodes.push([0,v,0],[v,0,0]);
  return {posts:true,decks,blocks,nodes,chains,zones,limit:{w:TOWN,d:TOWN},
    crown:{x:0,y:0,z:-16},
    spawns:[[-99,-99],[99,99],[99,-99],[-99,99],[0,-99],[0,99],[-99,0],[99,0]],
    gems(){
      const g=[],gem=(x,z,y=0,v=1)=>g.push({x,z,y,value:v,wait:0});
      gem(0,16,0,3);
      for(const [x,z] of [[0,H-5],[H-5,0],[0,-H+5],[-H+5,0]])gem(x,z,6,2);
      gem(0,-66,0,2);gem(-66,0,0,2);gem(66,66,0,2);
      for(const x of [-33,33])for(const z of [-99,-33,33,99])gem(x,z);
      for(const z of [-33,33])for(const x of [-99,99])gem(x,z);
      return g;
    },
    devices(){
      const d=[];
      for(const [x,z] of [[-33,66],[33,-66],[-99,-33],[99,33]])d.push(spring(x,0,z,3.4));
      for(const [x,z,dx,dz,ph] of [[0,-33,14,0,0],[0,33,14,0,1.6],[-33,0,0,14,.8],[66,-33,0,10,2.2]])d.push(bumper(x,0,z,dx,dz,1,ph,2.4));
      return d;
    }};
}

// ---------- Zmrzlinový pohár: mísa se stoupajícím okrajem, kopeček uprostřed, oplatkové skokánky ----------
export function bowlHeight(x,z){
  const r=Math.hypot(x,z);
  const wall=r>58?18*Math.pow((r-58)/57,1.6):0;
  const scoop=r<22?6*Math.pow(Math.cos(r/22*Math.PI/2),2):0;
  return wall+scoop;
}
export function bowlSpec(){
  const decks=[],blocks=[],nodes=[],chains=[];
  around(4,32,TAU/8,(x,z,a)=>blocks.push({x,z,w:3,d:3,h:16,kind:'wafer',a}));
  // skokánky na stěně mísy: stoupají směrem ke středu
  around(3,74,0,(cx,cz,ang)=>{
    const a=ang,ri=67,ro=81;   // v místních osách v míří ven od středu
    const yi=bowlHeight(ri*Math.sin(ang),ri*Math.cos(ang))+3.4,yo=bowlHeight(ro*Math.sin(ang),ro*Math.cos(ang))+.05;
    decks.push({x:cx,z:cz,w:9,d:ro-ri,y:(yi+yo)/2,sz:(yo-yi)/(ro-ri),a,kind:'wafer'});
  });
  around(12,96,0,(x,z)=>nodes.push([x,z,0]));around(10,66,.3,(x,z)=>nodes.push([x,z,0]));around(6,44,0,(x,z)=>nodes.push([x,z,0]));
  nodes.push([0,0,0]);
  return {decks,blocks,nodes,chains,base:bowlHeight,limit:{r:115},
    zones:[{shape:'ring',r0:24,r1:42,surf:2},{shape:'ring',r0:96,r1:115,surf:1}],
    crown:{x:0,y:6,z:0},
    spawns:Array.from({length:8},(_,i)=>{const a=i*TAU/8+TAU/16;return [88*Math.sin(a),88*Math.cos(a)];}),
    gems(){
      const g=[];
      g.push({x:0,z:0,y:6,value:3,wait:0});
      around(3,74,TAU/6,(x,z)=>g.push({x,z,y:bowlHeight(x,z),value:1,wait:0}));
      around(8,104,0,(x,z)=>g.push({x,z,y:bowlHeight(x,z),value:2,wait:0}));
      around(6,52,.4,(x,z)=>g.push({x,z,y:0,value:1,wait:0}));
      return g;
    },
    devices(){
      const d=[];
      around(3,62,0,(x,z)=>d.push(spring(x,bowlHeight(x,z),z,3)));   // pod skokánky: vystřelí přes střed
      around(4,50,TAU/8,(x,z,a,i)=>d.push(bumper(x,0,z,9*Math.sin(a),9*Math.cos(a),1,i*1.3,2.4)));
      return d;
    }};
}
