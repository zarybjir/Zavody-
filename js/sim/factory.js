// Jediný plán pro fyziku, navigaci, minimapu i model. Výška je uprostřed dílu.
import {spring,bumper} from './playground.js';
export const decks=[],blocks=[];
const deck=(x,z,w,d,y,sx=0,sz=0)=>decks.push({x,z,w,d,y,sx,sz});
const block=(x,z,w,d,h,kind='wall')=>blocks.push({x,z,w,d,h,kind});
deck(0,0,76,20,10);
for(const s of [-1,1]){
  deck(s*48,0,20,108,10);
  deck(0,s*40,24,18,20);
  block(0,s*69,32,5,7);
  block(s*81,0,5,42,7);
  for(const t of [-1,1]){
    deck(s*48,t*72,20,36,5,0,-t*10/36);
    deck(s*25,t*40,26,18,15,-s*10/26);
    block(s*48,t*21,20,5,9,'base');
    block(s*23,t*21,14,14,14,'vat');
    block(s*66,t*59,4,27,6);
    block(s*30,t*5,4,9,9,'base');
  }
}
export const inside=(p,x,z,r=0)=>Math.abs(x-p.x)<=p.w/2+r&&Math.abs(z-p.z)<=p.d/2+r;
export const level=(p,x,z)=>p.y+p.sx*(x-p.x)+p.sz*(z-p.z);
export function factoryFloor(x,y,z,up,out){
  let h=0,a=0,b=0;
  for(const p of decks)if(inside(p,x,z)){
    const v=level(p,x,z);
    if(v>h&&v<=y+up+.001){h=v;a=p.sx;b=p.sz;}
  }
  const n=1/Math.hypot(a,1,b);
  out.y=h;out.nx=-a*n;out.ny=n;out.nz=-b*n;out.surf=0;
  return out;
}
// Kruh proti obdélníku včetně zaoblených rohů a vytlačení zevnitř.
function repel(k,p,r){
  const x=k.x-p.x,z=k.z-p.z,a=Math.abs(x)-p.w/2,b=Math.abs(z)-p.d/2;
  if(a>=r||b>=r)return;
  const d=Math.hypot(Math.max(0,a),Math.max(0,b));
  if(d>=r)return;
  const nx=(Math.sign(x)||1)*(d?Math.max(0,a)/d:+(a>=b));
  const nz=(Math.sign(z)||1)*(d?Math.max(0,b)/d:+(b>a));
  const pen=r-(d||Math.max(a,b)),v=Math.min(0,k.vx*nx+k.vz*nz);
  k.x+=nx*pen;k.z+=nz*pen;
  k.vx-=1.22*v*nx;k.vz-=1.22*v*nz;
  if(-v>k.hitV)k.hitV=-v;
}
export function factoryWalls(k,r){
  for(const p of blocks)if(k.y<p.h)repel(k,p,r);
  // Pod spodními nájezdy není průjezd. Boční vjezd nesmí auto přenést nahoru.
  for(const p of decks)if(p.sz&&inside(p,k.x,k.z,r)&&level(p,k.x,k.z)>k.y+.6)repel(k,p,r);
}
export function factoryLayout(){
  const gems=[],devices=[];
  const gem=(x,z,y=0,value=1)=>gems.push({x,z,y,value,wait:0});
  gem(0,0,0,3);
  for(const s of [-1,1]){
    gem(0,40*s,20,3);gem(0,s*92);gem(98*s,0);gem(s*48,0,10,2);
    gem(s*15,0,10,2);gem(s*62,0);
    devices.push(bumper(s*53,10,0,1.4,14,1.1,s,2.1));
    for(const t of [-1,1]){
      gem(s*48,t*40,10,2);gem(s*77,t*42);gem(s*27,t*54);gem(s*48,t*97);
      devices.push(spring(s*18,0,t*44,3.8));
    }
  }
  return {devices,gems};
}
// Viditelné body v přízemí, pevná spojení po rampách. Nejkratší cesty spočítáme jednou.
const nodes=[],links=[];
function node(x,z,y=0){
  const p={x,z,y,i:nodes.length};nodes.push(p);return p;
}
function chain(...path){for(let i=1;i<path.length;i++)links.push([path[i-1],path[i]]);}
const mid=node(0,0,10);
node(0,0);
for(const s of [-1,1]){
  const side=node(s*48,0,10),top=node(0,s*40,20);
  chain(mid,side);
  for(const t of [-1,1]){
    const corner=node(t*48,s*40,10);
    chain(top,node(t*38,s*40,10),corner,node(t*48,s*54,10),node(t*48,s*92));
    for(const [x,z] of [[10,35],[10,56],[26,36],[35,14],[34,52],[28,81],[61,12],[61,35],[73,35],[73,80],[94,20],[94,55]])node(t*x,s*z);
  }
  node(0,s*84);node(0,s*107);node(s*104,0);node(s*46,0);
}
for(const p of nodes)if(p.y===10&&Math.abs(p.x)===48&&Math.abs(p.z)===40)
  chain(p,nodes.find(q=>q.x===p.x&&q.z===0&&q.y===10));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,2*(a.y-b.y));
function clear(a,b){
  for(const p of [...blocks,...ramps]){
    let lo=0,hi=1;
    for(const key of ['x','z']){
      const r=(key==='x'?p.w:p.d)/2+1.6,v=b[key]-a[key]||1e-8,d=p[key]-a[key];
      lo=Math.max(lo,(d-Math.sign(v)*r)/v);hi=Math.min(hi,(d+Math.sign(v)*r)/v);
    }
    if(lo<=hi)return false;
  }
  return true;
}
const ramps=decks.filter(p=>p.sz);
let next,costs;
function routes(){
  next=nodes.map(()=>[]);
  costs=nodes.map(a=>nodes.map(b=>a===b?0:Infinity));
  function link(a,b){costs[a.i][b.i]=dist(a,b);next[a.i][b.i]=b;}
  for(const a of nodes)for(const b of nodes)if(!a.y&&!b.y&&a!==b&&clear(a,b))link(a,b);
  for(const [a,b] of links){link(a,b);link(b,a);}
  for(const {i:k} of nodes)for(const {i} of nodes)for(const {i:j} of nodes){
    const c=costs[i][k]+costs[k][j];
    if(c<costs[i][j]){costs[i][j]=c;next[i][j]=next[i][k];}
  }
}
function nearest(p){
  let best=Infinity,chosen;
  for(const q of nodes){
    const d=dist(p,q);
    if(d<best&&(p.y>1||(!q.y&&clear(p,q)))){best=d;chosen=q;}
  }
  return chosen;
}
export function waypoint(k,end){
  if(!next)routes();
  if(k.y<1&&end.y<1&&clear(k,end))return end;
  const b=nearest(end);
  // V přízemí vede auto k viditelnému uzlu s nejkratší zbývající cestou k cíli (ne k nejbližšímu – ten se
  // při jízdě přepínal a auto kmitalo mezi dvěma uzly).
  let a=null;
  if(k.y<=1&&b){let best=Infinity;for(const q of nodes)if(!q.y&&clear(k,q)){const c=dist(k,q)+costs[q.i][b.i];if(c<best){best=c;a=q;}}}
  if(!a)a=nearest(k);
  if(!a||!b||a===b)return end;
  if(k.y<=1&&dist(k,a)>4&&!a.y)return a;
  let p=next[a.i][b.i]||end;
  if(!a.y&&!p.y&&!clear(k,p))return a;
  if(!a.y&&p.y&&Math.abs(k.x-a.x)>5)return a;
  if(a.y&&dist(k,a)>6&&Math.abs((k.x-a.x)*(p.z-a.z)-(k.z-a.z)*(p.x-a.x))>5*dist(a,p))return a;
  return p;
}
