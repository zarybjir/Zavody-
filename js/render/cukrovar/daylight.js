// Posun slunečního paprsku na metr výšky. Stejný směr pro všechna patra.
export const DX=.73, DZ=.405;
export const ribsX=11, ribsZ=14;
const CELL=32;

// Průmět horních vozovek na spodní. Výpočet jen jednou při stavbě, bez stínových textur.
export function roadShade(track) {
  const grid=new Map();
  const key=(x,z)=>Math.floor(x/CELL)*65536+Math.floor(z/CELL);
  for(const r of track.ribs) {
    if(r.ramp) continue;
    for(let i=0;i<r.segs;i++){
      if(r.gap[i]) continue;
      const j=(i+1)%r.n;
      const x=r.px[i]-DX*r.py[i], z=r.pz[i]-DZ*r.py[i];
      const dx=r.px[j]-DX*r.py[j]-x, dz=r.pz[j]-DZ*r.py[j]-z;
      const w=(r.hw[i]+r.hw[j])*.5, margin=w+10;
      const seg={x,z,dx,dz,w,y:r.py[i],dy:r.py[j]-r.py[i],len2:dx*dx+dz*dz||1};
      const x0=Math.floor((x+Math.min(dx,0)-margin)/CELL), x1=Math.floor((x+Math.max(dx,0)+margin)/CELL);
      const z0=Math.floor((z+Math.min(dz,0)-margin)/CELL), z1=Math.floor((z+Math.max(dz,0)+margin)/CELL);
      for(let a=x0;a<=x1;a++) for(let b=z0;b<=z1;b++){
        const id=a*65536+b;
        if(!grid.has(id)) grid.set(id,[]);
        grid.get(id).push(seg);
      }
    }
  }
  return (x,y,z)=>{
    x-=DX*y; z-=DZ*y;
    const list=grid.get(key(x,z));
    if(!list) return 0;
    let shade=0;
    for(const s of list){
      const u=x-s.x, v=z-s.z;
      const t=Math.max(0,Math.min(1,(u*s.dx+v*s.dz)/s.len2));
      const height=s.y+t*s.dy-y;
      if(height<5) continue;
      const softness=Math.min(10,2+height*.09);
      const edge=Math.sqrt((u-t*s.dx)**2+(v-t*s.dz)**2)-s.w;
      const f=Math.min(1,Math.max(0,.5-.5*edge/softness));
      shade=Math.max(shade,f*f*(3-2*f)*Math.min(1,(height-5)/6));
    }
    return shade;
  };
}

// Odraz oken podle průsečíku s rovinou střechy nebo boční stěnou.
// Barva prosvítajícího cukru závisí na tloušťce u siluety a směru světla.
export const sugarLight=`
vec3 glaze(vec3 albedo, vec3 N, vec3 V, float ripple, float joint) {
  vec3 ray=reflect(-V,N)*mat3(viewMatrix);
  vec3 n=N*mat3(viewMatrix);
  ray.y+=ripple;
  ray.x+=.55*ripple;
  float ceiling=(134.-vPos.y)/max(.001,ray.y);
  float wall=(124.-sign(ray.z)*vPos.z)/max(.001,abs(ray.z));
  vec3 hit=vPos+min(ceiling,wall)*ray;
  float top=step(ceiling,wall);
  vec2 panePos=vec2((hit.x+205.)/11.97,mix((hit.y+13.)/12.,hit.z/13.8,top));
  float panes=band(panePos.x,.88)*band(panePos.y,.86);
  float sky=smoothstep(-.18,.52,ray.y);
  float fres=1.-clamp(dot(N,V),0.,1.);
  float rim=fres*fres;
  vec3 sun=normalize(vec3(${DX},1.,${DZ}));
  float back=max(0.,dot(-n,sun));
  float light=pow(max(0.,dot(normalize(ray),sun)),48.);
  vec3 scatter=sqrt(max(albedo,vec3(0.)))*vec3(1.,.71,.42)*(.08+.76*back)*(.25+rim);
  vec3 glass=mix(vec3(.74,1.,.93),vec3(.83,.93,1.),top);
  float sheen=pow(max(0.,1.-abs(ray.y-.54)),16.);
  vec3 reflected=glass*(.026+.974*panes)*(.012+.49*rim+sheen*1.5)*(.28+.72*sky);
  // Druhý úzký odlesk řady bočních oken.
  float strip=pow(max(0.,1.-abs(ray.y-.08)),32.);
  reflected+=glass*panes*strip*(.13+.44*rim);
  return scatter+reflected+vec3(1.,.84,.56)*(2.1*light+.12*joint*(.3+sky));
}
`;
