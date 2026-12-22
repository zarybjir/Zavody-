import * as T from 'three';

const tau=2*Math.PI;

// Každý pramen má svůj zakřivený střed a samostatný plášť. Vnější
// podélné drážky se točí s pramenem, nezávisle na textuře.
export function ropeModel(sign,red,quality){
  const [sides,steps]=({far:[7,14],low:[10,24],medium:[18,42],high:[26,58]})[quality];
  const pos=[],uv=[],colors=[],faces=[];
  for(let strand=0;strand<3;strand++){
    const c=new T.Color(red && !strand?0xff0632:strand===1?0x25142f:0x321f40);
    for(let i=0;i<=steps;i++){
      const t=i/steps, taper=1-.992*t**1.55, angle=strand*tau/3+7.7*t;
      const x=.33*t*t+.48*taper*Math.cos(angle),z=.48*taper*Math.sin(angle);
      for(let j=0;j<=sides;j++){
        const a=tau*j/sides, b=angle+a;
        const ridge=.018*Math.cos(5*a)+.008*Math.cos(8*a);
        const r=taper*(.51+ridge+.012*Math.sin(16*t+strand));
        const ao=.36+.74*Math.max(0,Math.cos(a*.5)**2);
        pos.push(x+r*Math.cos(b),t*sign,z+r*Math.sin(b));
        uv.push(j/sides,t*5);
        colors.push(c.r*ao,c.g*ao,c.b*ao);
        if(i && j){
          const q=pos.length/3-1,p=q-sides-1;
          faces.push(p-1,p,q,p-1,q,q-1);
        }
      }
    }
  }
  const geo=new T.BufferGeometry();
  for(const [name,data,width] of [['position',pos,3],['uv',uv,2],['color',colors,3]])
    geo.setAttribute(name,new T.Float32BufferAttribute(data,width));
  geo.setIndex(faces);geo.computeVertexNormals();
  // UV šev má dva vrcholy, odlesk musí zůstat spojitý.
  const normal=geo.attributes.normal,a=new T.Vector3(),b=new T.Vector3();
  for(let i=0;i<normal.count;i+=sides+1){
    a.fromBufferAttribute(normal,i).add(b.fromBufferAttribute(normal,i+sides)).normalize();
    normal.setXYZ(i,a.x,a.y,a.z);normal.setXYZ(i+sides,a.x,a.y,a.z);
  }
  return geo;
}

// Úzké zkosené hrany mezi širokými ploškami. Výška výbrusu se mění
// po obvodu, aby hrot netvořil jednoduchý pravidelný jehlan.
export function cutGem(batch,ring,n,color,turn){
  const face=(a,b,c,d,shade)=>batch.quad(a,b,c,d,color,shade);
  const corners=[];
  for(let i=0;i<n;i++){
    const a=tau*i/n, shoulder=.63+.085*Math.sin(2*a+turn);
    const edge=(t,r)=>[ring(a-.043,t,r),ring(a+.043,t,r)];
    corners.push([edge(0,.132),edge(.18,.15),edge(shoulder,.155),
      edge(shoulder+.035,.148),edge(.93,.05),edge(.985,.019)]);
  }
  const tip=ring(0,1,0);
  for(let i=0;i<n;i++){
    const a=corners[i],b=corners[(i+1)%n],t=tau*i/n+turn;
    const shade=.28+.94*Math.cos(t)**2;
    for(let j=0;j<5;j++){
      const gain=[.44,.88,1.58,1.09,1.52][j];
      face(a[j][1],b[j][0],b[j+1][0],a[j+1][1],gain*shade);
      batch.quad(a[j][0],a[j][1],a[j+1][1],a[j+1][0],0xffedfc,.5+shade*.6);
    }
    batch.quad(a[5][0],a[5][1],b[5][0],tip,0xffffff,1.15);
  }
  // Dceřiné krystaly vyrůstají z těla, i když trs visí ze stropu.
  for(const [angle,size] of [[.7+turn,1],[3.1-turn,.69]]){
    const point=(i,t,r,w)=>{
      const a=i*tau/5;
      return ring(angle+Math.sin(a)*w*size/r,.06+t*size,r+Math.cos(a)*w*size);
    };
    const root=i=>point(i,0,.104,.04),rim=i=>point(i,.24,.187,.041);
    const top=point(0,.35,.216,0);
    for(let i=0;i<5;i++){
      const light=.37+.71*Math.cos(angle+turn+i*tau/5)**2;
      face(root(i),root(i+1),rim(i+1),rim(i),light);
      face(rim(i),rim(i+1),top,top,light+.55);
    }
  }
}
