import { slideWall } from './contact.js';
// ---------- Stavebnice arén: patra, rampy, zdi, zóny povrchu a navigace botů ----------
// Jeden plán čte fyzika, navigace botů, minimapa i model. Souřadnice jsou v metrech, y nahoru.
//   deck  { x, z, w, d, y, sx, sz, a, surf }  pojízdná deska w × d se středem ve výšce y. sx, sz = sklon v místních osách
//         (výška = y + sx·u + sz·v), a = natočení kolem svislé osy (rad). Deska se sklonem je rampa: má pevné boky.
//   block { x, z, w, d, h, kind, a, y0, bounce } pevná překážka od y0 (výchozí 0) do výšky h. bounce = síla odrazu (1,22).
//   zone  { shape: 'rect' | 'ring' | 'disc', x, z, w, d, a, r0, r1, surf, flow, spin, y }  plocha na zemi: povrch
//         (index do SURF) a posuv: flow = [vx, vz] (m/s), spin = obvodová rychlost kolem středu (m/s, kladná proti směru hodin).
//   base(x, z)  volitelná souvislá výška terénu (kopec, mísa, nakloněný stůl); desky leží nad ní.
//   limit { r } kruhová ohrada, nebo { w, d } obdélníková se středem v počátku.
//   nodes [[x, z, y], …] a chains [[[x, z, y], …], …]: navigace. Uzly na zemi se doplní samy z rohů překážek,
//         mezi viditelnými uzly na zemi vedou spojnice samy; řetězy popisují cesty po deskách a rampách.
export const toLocal=(p,x,z)=>{
  const dx=x-p.x,dz=z-p.z;
  if(!p.a)return [dx,dz];
  const c=Math.cos(p.a),s=Math.sin(p.a);
  return [dx*c-dz*s,dx*s+dz*c];
};
export const inside=(p,x,z,r=0)=>{const [u,v]=toLocal(p,x,z);return Math.abs(u)<=p.w/2+r&&Math.abs(v)<=p.d/2+r;};
export const level=(p,x,z)=>{const [u,v]=toLocal(p,x,z);return p.y+(p.sx||0)*u+(p.sz||0)*v;};

export function makePlan(spec){
  const P={decks:[],blocks:[],zones:[],gems:[],devices:[],spawns:[],nodes:[],links:[],crown:{x:0,y:0,z:0},
    limit:{r:124},base:null,...spec};
  for(const p of P.decks){p.sx=p.sx||0;p.sz=p.sz||0;p.a=p.a||0;}
  for(const p of P.blocks){p.a=p.a||0;p.y0=p.y0||0;p.kind=p.kind||'wall';}
  const ramps=P.decks.filter(p=>p.sx||p.sz);
  const baseH=(x,z)=>P.base?P.base(x,z):0;

  // Jediný seznam podpěr pro stavbu modelu, fyziku i navigaci. Ulička
  // pod střechou je volná uprostřed, sloup končí pod povrchem ochozu.
  const posts=P.supports=[];
  if(spec.posts)for(const p of P.decks){
    if(p.sx||p.sz)continue;
    const n=Math.max(1,Math.round(Math.max(p.w,p.d)/14)),c=Math.cos(p.a),s=Math.sin(p.a);
    p.posts=[];
    for(let i=0;i<n;i++)for(const side of [-1,1]){
      const t=(i+.5)/n-.5;
      const u=p.w>p.d?t*p.w:side*(p.w/2-1.2),v=p.w>p.d?side*(p.d/2-1.2):t*p.d;
      p.posts.push([u,v]);
      posts.push({x:p.x+u*c+v*s,z:p.z-u*s+v*c,a:0,w:1.6,d:1.6,h:p.y-1});
    }
  }
  const obstacles=[...P.blocks,...ramps,...posts];
  // povrch pod bodem: nejvyšší deska, která není výš než y + up; jinak souvislý terén
  P.floor=function(x,y,z,up,out){
    let h=baseH(x,z),deck=null;
    for(const p of P.decks)if(inside(p,x,z)){
      const v=level(p,x,z);
      if(v>h&&v<=y+up+.001){h=v;deck=p;}
    }
    let nx=0,ny=1,nz=0;
    if(deck){
      if(deck.sx||deck.sz){
        // sklon v místních osách → světové: grad = (∂h/∂x, ∂h/∂z)
        const c=Math.cos(deck.a),s=Math.sin(deck.a),gx=deck.sx*c+deck.sz*s,gz=-deck.sx*s+deck.sz*c;
        const n=1/Math.hypot(gx,1,gz);nx=-gx*n;ny=n;nz=-gz*n;
      }
    }else if(P.base){
      const e=.5,gx=(baseH(x+e,z)-baseH(x-e,z))/(2*e),gz=(baseH(x,z+e)-baseH(x,z-e))/(2*e);
      const n=1/Math.hypot(gx,1,gz);nx=-gx*n;ny=n;nz=-gz*n;
    }
    out.y=h;out.nx=nx;out.ny=ny;out.nz=nz;out.deck=deck?P.decks.indexOf(deck):-1;
    out.surf=deck?deck.surf||0:P.zoneAt(x,z)?.surf||0;
    return out;
  };
  // zóna na zemi (nejpozději přidaná vyhrává)
  P.zoneAt=(x,z)=>{
    for(let i=P.zones.length-1;i>=0;i--){
      const q=P.zones[i];
      if(q.shape==='rect'){if(inside(q,x,z))return q;}
      else{const r=Math.hypot(x-(q.x||0),z-(q.z||0));if(r>=(q.r0||0)&&r<=q.r1)return q;}
    }
    return null;
  };
  // posuv zóny (pás, vír) v bodě; vrací [vx, vz]
  P.flowAt=(x,z)=>{
    const q=P.zoneAt(x,z);if(!q)return null;
    if(q.flow)return q.flow;
    if(q.spin){const dx=x-(q.x||0),dz=z-(q.z||0),r=Math.hypot(dx,dz)||1;return [q.spin*dz/r,-q.spin*dx/r];}
    return null;
  };

  // kruh (auto) proti natočenému obdélníku včetně zaoblených rohů a vytlačení zevnitř
  function reflect(k,nx,nz,bounce,T){
    const v=-(k.vx*nx+k.vz*nz);
    if(v<=0)return;
    // Střely zachovávají původní odrazy, pružinové mantinely flipperu přidávají energii.
    if(T && bounce<=2)slideWall(k,nx,nz,v,T);
    else {
      k.vx+=bounce*v*nx;k.vz+=bounce*v*nz;
      if(v>(k.hitV||0))k.hitV=v;
    }
  }
  function repel(k,p,r,T){
    const [u0,v0]=toLocal(p,k.x,k.z),a=Math.abs(u0)-p.w/2,b=Math.abs(v0)-p.d/2;
    if(a>=r||b>=r)return false;
    const d=Math.hypot(Math.max(0,a),Math.max(0,b));
    if(d>=r)return false;
    let nu=(Math.sign(u0)||1)*(d?Math.max(0,a)/d:+(a>=b)),nv=(Math.sign(v0)||1)*(d?Math.max(0,b)/d:+(b>a));
    const pen=r-(d||Math.max(a,b));
    // místní normála → světová
    const c=Math.cos(p.a),s=Math.sin(p.a),nx=nu*c+nv*s,nz=-nu*s+nv*c;
    k.x+=nx*pen;k.z+=nz*pen;
    reflect(k,nx,nz,p.bounce||1.22,T);
    return true;
  }
  P.repel=repel;
  // Po nárazu do rohu rampy může vůz skončit v sousední zdi.
  // Střely bez nastavení vozu ponecháme u jediného odrazu.
  P.walls=function(k,r,T){
    for(let i=0;i<5;i++){
      const x=k.x,z=k.z;
      resolve(k,r,T);
      if((k.x-x)**2+(k.z-z)**2<1e-8 || !T)break;
    }
  };
  function resolve(k,r,T){
    const L=P.limit;
    if(L.r){
      const d=Math.hypot(k.x,k.z),pen=d+r-L.r;
      if(pen>0){const nx=-k.x/d,nz=-k.z/d;k.x+=nx*pen;k.z+=nz*pen;reflect(k,nx,nz,1.4,T);}
    }else{
      const x=L.w/2-r,z=L.d/2-r;
      if(Math.abs(k.x)>x){const side=Math.sign(k.x);k.x=x*side;reflect(k,-side,0,1.4,T);}
      if(Math.abs(k.z)>z){const side=Math.sign(k.z);k.z=z*side;reflect(k,0,-side,1.4,T);}
    }
    const g=baseH(k.x,k.z);
    for(const p of P.blocks)if(k.y<g+p.h&&k.y+1.6>g+p.y0)repel(k,p,r,T);
    for(const p of posts)if(k.y<p.h&&Math.abs(k.x-p.x)<r+.8&&Math.abs(k.z-p.z)<r+.8)repel(k,p,r,T);
    // Při skoku zdola se auto odrazí od stropu. Přistání shora a
    // průjezd po zemi řeší podlaha, včetně spojů ramp s ochozy.
    if(k.vy>0&&!k.ground)for(const p of P.decks){
      if(!inside(p,k.x,k.z))continue;
      const ceiling=level(p,k.x,k.z)-2.6;
      if(k.py<=ceiling&&k.y>ceiling){
        k.hitV=Math.max(k.hitV||0,k.vy);k.vy*=-.24;k.y=ceiling;
      }
    }
    // Pod spodními nájezdy není průjezd. Boční vjezd nesmí auto přenést nahoru.
    for(const p of ramps)if(inside(p,k.x,k.z,r)&&level(p,k.x,k.z)>k.y+.6&&p.y-Math.abs(p.sx*p.w/2+p.sz*p.d/2)<k.y+2.6)repel(k,p,r,T);
  };

  // ---------- navigace ----------
  const nodes=P.nodes=[],links=[];
  const node=(x,z,y=0)=>{const p={x,z,y,i:nodes.length};nodes.push(p);return p;};
  const yAt=(x,z,y)=>y?y:baseH(x,z);   // uzel bez výšky leží na terénu
  const find=(x,z,y=0)=>{y=yAt(x,z,y);return nodes.find(q=>Math.hypot(q.x-x,q.z-z)<.5&&Math.abs(q.y-y)<.5)||node(x,z,y);};
  const free=(x,z)=>{
    if(P.limit.r?Math.hypot(x,z)>P.limit.r-4:Math.abs(x)>P.limit.w/2-4||Math.abs(z)>P.limit.d/2-4)return false;
    for(const p of P.blocks)if(inside(p,x,z,1.6))return false;
    for(const p of ramps)if(inside(p,x,z,1.6))return false;
    return true;
  };
  for(const [x,z,y] of spec.nodes||[])find(x,z,y||0);
  for(const path of spec.chains||[]){
    const ps=path.map(([x,z,y])=>find(x,z,y||0));
    for(let i=1;i<ps.length;i++)links.push([ps[i-1],ps[i]]);
  }
  // rohy překážek (4,5 m od rohu po úhlopříčce) jsou uzly pro objíždění
  for(const p of [...P.blocks,...ramps]){
    const c=Math.cos(p.a),s=Math.sin(p.a);
    for(const [su,sv] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
      const u=su*(p.w/2+3.2),v=sv*(p.d/2+3.2);
      const x=p.x+u*c+v*s,z=p.z-u*s+v*c;
      if(free(x,z)&&!(P.base&&baseH(x,z)>1.5))find(x,z,0);
    }
  }
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,2*(a.y-b.y));
  // volná přímka po zemi: úsečka nesmí protnout překážku ani rampu (rozšířenou o 1,6 m)
  function clear(a,b,m=1.6){
    for(const p of obstacles){
      if(Math.abs(a.x-p.x)>p.w+p.d+m&&Math.abs(b.x-p.x)>p.w+p.d+m&&(a.x-p.x)*(b.x-p.x)>0)continue;
      const [ua,va]=toLocal(p,a.x,a.z),[ub,vb]=toLocal(p,b.x,b.z);
      let lo=0,hi=1;
      for(const [s0,s1,half] of [[ua,ub,p.w/2+m],[va,vb,p.d/2+m]]){
        const dv=s1-s0||1e-8;
        const t0=(-half-s0)/dv,t1=(half-s0)/dv;
        lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
      }
      if(lo<=hi)return false;
    }
    if(P.limit.r){   // úsečka nesmí vést za ohradu (u kruhu stačí kontrola středu)
      const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;if(Math.hypot(mx,mz)>P.limit.r-2)return false;
    }
    return true;
  }
  P.clear=clear;
  const low=p=>p.y<baseH(p.x,p.z)+1.5;   // uzel na zemi (případně na souvislém terénu)
  let next=null,cost=null;
  function routes(){
    const n=nodes.length;next=nodes.map(()=>new Array(n).fill(null));cost=nodes.map(a=>nodes.map(b=>a===b?0:Infinity));
    const link=(a,b)=>{const c=dist(a,b);if(c<cost[a.i][b.i]){cost[a.i][b.i]=c;next[a.i][b.i]=b;}};
    for(const a of nodes)for(const b of nodes)if(a!==b&&low(a)&&low(b)&&clear(a,b))link(a,b);
    for(const [a,b] of links){link(a,b);link(b,a);}
    for(let k=0;k<n;k++)for(let i=0;i<n;i++){const cik=cost[i][k];if(cik===Infinity)continue;for(let j=0;j<n;j++){
      const c=cik+cost[k][j];if(c<cost[i][j]){cost[i][j]=c;next[i][j]=next[i][k];}
    }}
  }
  function nearest(p,onlyLow){
    let best=Infinity,chosen=null;
    for(const q of nodes){
      const d=dist(p,q);
      if(d<best&&(onlyLow?low(q)&&clear(p,q):true)){best=d;chosen=q;}
    }
    return chosen;
  }
  // kam má bot jet, aby se dostal k cíli end ({x, y, z}); vrací bod (uzel nebo přímo cíl)
  P.waypoint=function(k,end){
    if(!next)routes();
    const dk=k.deck??-1,kLow=dk<0&&k.y<baseH(k.x,k.z)+1.5,eLow=end.y<baseH(end.x,end.z)+1.5;
    if(kLow&&eLow&&clear(k,end))return end;
    const b=eLow?nearest(end,true)||nearest(end):nearest(end);
    if(!b)return end;
    // výchozí uzel: s nejkratší zbývající cestou k cíli. Na zemi jen viditelné uzly na zemi,
    // na desce (rampě) uzly na téže desce nebo u jejích okrajů ve stejné výšce.
    let a=null,best=Infinity;
    const deck=dk>=0?P.decks[dk]:null;
    for(const q of nodes){
      if(kLow?!(low(q)&&clear(k,q)):deck?!(inside(deck,q.x,q.z,3.5)&&Math.abs(q.y-level(deck,q.x,q.z))<1.6):false)continue;
      const c=dist(k,q)+cost[q.i][b.i];if(c<best){best=c;a=q;}
    }
    if(!a&&kLow)for(const q of nodes)if(low(q)&&clear(k,q,.2)){   // auto u zdi: stačí těsnější průjezd
      const c=dist(k,q)+cost[q.i][b.i];if(c<best){best=c;a=q;}
    }
    if(!a)a=nearest(k);
    if(!a)return end;
    if(a===b&&dist(k,a)<4)return end;
    if(dist(k,a)>4)return a;
    return next[a.i][b.i]||end;
  };
  return P;
}
