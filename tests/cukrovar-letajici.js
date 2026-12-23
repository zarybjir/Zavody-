// node tests/cukrovar-letajici.js [dl] – žádný díl scény nesmí viset ve vzduchu: scéna se převede na rastr 0,4 m a hledají se kusy,
// které nesouvisí s ničím, co stojí na zemi. Dlouhá trať se kontroluje s argumentem dl.
import { register } from 'node:module';
import { Track } from '../js/sim/track.js';
import base from '../tracks/duhovy-cukrovar.js';
import { longCourse } from '../js/sim/long-course.js';
register('./three-loader.js', import.meta.url);
const T = await import('three'), { buildSugarWorks } = await import('../js/render/cukrovar.js');
const def = process.argv[2] === 'dl' ? longCourse(base) : base, root = buildSugarWorks(new Track(def), 'medium', {}, true); root.updateMatrixWorld(true);
const G=.4,X0=-420,NX=2050,Y0=-16,NY=385,Z0=-240,NZ=1100, grid=new Uint8Array(NX*NY*NZ), names=[''],D=[-1,0,1].flatMap(a=>[-1,0,1].flatMap(b=>[-1,0,1].map(c=>[a,b,c]))).filter(v=>v.some(Boolean));
const put=(x,y,z,id)=>{ const i=Math.floor((x-X0)/G),j=Math.floor((y-Y0)/G),k=Math.floor((z-Z0)/G); if(i<0||j<0||k<0||i>=NX||j>=NY||k>=NZ) return; const q=(i*NZ+k)*NY+j; if(!grid[q]) grid[q]=id; };
const SKIP=/klenba|Stíny|Hladina|Posyp|Vodní/i;
const a=new T.Vector3,b=new T.Vector3,c=new T.Vector3,m=new T.Matrix4;
root.traverse(o=>{ if(!o.isMesh||!o.name||SKIP.test(o.name)) return; let id=names.indexOf(o.name); if(id<1) id=names.push(o.name)-1;const p=o.geometry.attributes.position,ix=o.geometry.index?.array,N=ix?ix.length:p.count;
 for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){ m.copy(o.matrixWorld); if(o.isInstancedMesh){const q=new T.Matrix4; o.getMatrixAt(k,q); m.multiply(q);} 
  for(let i=0;i<N;i+=3){ const g=j=>ix?ix[i+j]:i+j; a.fromBufferAttribute(p,g(0)).applyMatrix4(m); b.fromBufferAttribute(p,g(1)).applyMatrix4(m).sub(a); c.fromBufferAttribute(p,g(2)).applyMatrix4(m).sub(a);
   const n=Math.max(1,Math.ceil(Math.max(b.length(),c.length(),b.distanceTo(c))/G*1.2)); for(let u=0;u<=n;u++)for(let v=0;v<=n-u;v++){ put(a.x+(b.x*u+c.x*v)/n,a.y+(b.y*u+c.y*v)/n,a.z+(b.z*u+c.z*v)/n,id); }}}});
const comps=[], st=new Int32Array(60e6); let cells=0;
for(let q0=0;q0<grid.length;q0++){ if(!grid[q0]||grid[q0]===255) continue; let sp=0,n=0,lo=1e9,cnt={},s=[0,0,0]; const mark=q=>{cnt[grid[q]]=(cnt[grid[q]]||0)+1; grid[q]=255; st[sp++]=q;}; mark(q0);
 while(sp){ const q=st[--sp]; n++; const j=q%NY,r=(q-j)/NY,k=r%NZ,i=(r-k)/NZ; if(j<lo)lo=j; s[0]+=i;s[1]+=j;s[2]+=k; for(const [di,dj,dk] of D){ const a=i+di,b=j+dj,c=k+dk; if(a<0||b<0||c<0||a>=NX||b>=NY||c>=NZ) continue; const w=(a*NZ+c)*NY+b; if(grid[w]&&grid[w]!==255) mark(w);} }
 cells+=n; comps.push({n,lo:lo*G+Y0,c:[Math.round(s[0]/n*G+X0),Math.round(s[1]/n*G+Y0),Math.round(s[2]/n*G+Z0)],cnt:Object.fromEntries(Object.entries(cnt).map(([a,b])=>[names[a],b]))}); }
comps.sort((p,q)=>q.n-p.n); const z=comps.filter(q=>q.lo>-12), A={}; console.log('buněk',cells,'kusů',comps.length,'nad zemí',z.length); for(const q of z){ const k=Object.keys(q.cnt).join('+'); (A[k]??=[]).push(q); } for(const [k,l] of Object.entries(A)) console.log(k,l.length+'×',l.slice(0,4).map(q=>q.n+' @'+q.c+' od '+q.lo.toFixed(0)).join(' | '));
if (z.length) { console.error('Díly visící ve vzduchu: ' + z.length); process.exit(1); }
console.log('OK – nic nevisí ve vzduchu');
