import * as T from 'three';

const tau=Math.PI*2, {cos,sin}=Math;

// Jeden společný plášť pro každý výjev. Souřadnice jsou v metrech
// napříč cestou, nad vozovkou a ve směru jízdy.
function sculpt(root,road,s,mat,low,name,anchor){
  const pos=[],uv=[],rgb=[],idx=[],seams=[];
  const p=road.at(s,0,{}),{tx,tz}=p,len=Math.hypot(tx,tz);
  const [x,y,z]=anchor||[p.x,p.y,p.z];
  function skin(rows,cols,color,sample){
    const c=new T.Color(color);
    for(let i=0;i<=rows;i++){
      const first=pos.length/3;
      seams.push([first,first+cols]);
      for(let j=0;j<=cols;j++){
        const [u,h,v,gain=1]=sample(i/rows,tau*j/cols,i);
        pos.push(x+(u*tz+v*tx)/len,y+h,z+(v*tz-u*tx)/len);
        rgb.push(c.r*gain,c.g*gain,c.b*gain);
        uv.push(2*j/cols,2*i/rows);
        const b=first+j,a=b-cols-1;
        if(i&&j)idx.push(a-1,a,b,b,b-1,a-1);
      }
    }
  }
  function oval(color,x,y,z,w,h,d,tilt=0){
    skin(low?7:13,low?12:24,color,(t,a)=>{
      const r=sin(Math.PI*t),u=w*r*cos(a),v=h*cos(Math.PI*t);
      return [x+u*cos(tilt)-v*sin(tilt),y+v*cos(tilt)+u*sin(tilt),z+d*r*sin(a)];
    });
  }
  function curl(color,points){
    const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)));
    const n=(points.length-1)*(low?3:6), frames=curve.computeFrenetFrames(n,false);
    const path=curve.getSpacedPoints(n);
    skin(n,low?7:12,color,(t,a,i)=>{
      const u=t*(points.length-1),k=Math.min(points.length-2,Math.floor(u));
      const r=T.MathUtils.lerp(points[k][3],points[k+1][3],u-k);
      return path[i].clone().addScaledVector(frames.normals[i],r*cos(a))
        .addScaledVector(frames.binormals[i],r*sin(a)).toArray();
    });
  }
  function finish(){
    const geo=new T.BufferGeometry();
    for(const [key,data,n] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])
      geo.setAttribute(key,new T.Float32BufferAttribute(data,n));
    geo.setIndex(idx);geo.computeVertexNormals();
    const normals=geo.attributes.normal,v=new T.Vector3(),w=new T.Vector3();
    for(const [a,b] of seams){
      v.fromBufferAttribute(normals,a).add(w.fromBufferAttribute(normals,b)).normalize();
      for(const i of [a,b])normals.setXYZ(i,v.x,v.y,v.z);
    }
    const mesh=new T.Mesh(geo,mat);
    mesh.name=name;root.add(mesh);return mesh;
  }
  return {skin,oval,curl,finish};
}

export function beasts(root,gallery,lagoon,gloss,crystal,low){
  const plum=0x45124a,berry=0xdd1046,cream=0xffdf98,ink=0x140d26;
  const {oval,curl,finish}=sculpt(root,gallery,135,gloss,low,'Dračí tlama');
  oval(plum,0,13,1,9.9,5.4,5.7);
  oval(berry,0,10,-4,6.6,2.1,3);
  for(const k of [-1,1]){
    const strand=(color,p)=>curl(color,p.map(([x,...rest])=>[k*x,...rest]));
    strand(plum,[[11,-5,2,3],[11,4,0,2.4],[9,10,0,3.2],[6,14,1,3]]);
    // Čelist, kly, rohy a rozevřený límec.
    strand(berry,[[10,-2,-2,1.3],[9.6,6,-3,1],[7,9,-4,1.4],[2,9,-5,1.2]]);
    strand(cream,[[7.9,10,-4,1.1],[7.8,7,-4.7,.74],[7.3,5.3,-4.3,.03]]);
    strand(cream,[[6,15,1,2],[9,18,1,1.45],[11,19,0,.92],[13,23,1,.02]]);
    for(let j=0;j<4;j++){
      const h=14-j*2;
      strand(j%2?plum:berry,[[7,h,1,2],[11,h+1,1,1.46],[15-j*.58,h+3-j*.9,2,.02]]);
    }
    oval(ink,k*5.2,13,-4,3.4,2.45,1.3,k*.28);
    oval(0xffad16,k*5.2,13,-5,2.43,1.63,.88,k*.28);
    oval(ink,k*5.1,13,-5.85,.44,1.52,.23);
    oval(0xffffff,k*5.1-.35,13.55,-6.09,.29,.29,.14);
    strand(berry,[[1,13,-5,.18],[4,14.4,-5.6,.79],[7,15.4,-5,.86],[10,17,-4,.04]]);
    oval(plum,k*2,10.6,-6.65,1.04,.64,.53,k*.28);
    oval(ink,k*2,10.6,-7.07,.62,.35,.19,k*.28);
    strand(cream,[[3,10,-6,.43],[8,10,-7,.33],[13,8,-6,.2],[16,10,-4,.08],[15,11,-4,.01]]);
    for(let j=0;j<3;j++){
      const x=1+j*2;
      strand(cream,[[x,9,-5.4,.85],[x,7.9,-5.5,.51],[x-.2,7-.32*j,-5.1,.01]]);
    }
  }
  for(let i=0;i<3;i++)oval(cream,0,14+i*1.35,-4.8+i*.54,.47+i*.18,.47+i*.18,.4,.78);
  finish();

  // Zvlněný lem, podélná žebra a nestejně dlouhá spirálová vlákna.
  const bells=[];
  for(const [s,h,r,hue] of [[85,12,4.7,0x24eeff],[135,13,5.8,0xff51aa],[193,12,4,0x47ffde]]){
    const m=sculpt(root,lagoon,s,crystal,low,'Medúza z laguny');
    m.skin(low?10:20,low?40:80,hue,(t,a)=>{
      const rib=cos(10*a),w=r*sin(t*1.88)*(1+.054*rib);
      return [w*cos(a),h+r*(.79*cos(1.88*t)+.09*rib*t**5),w*sin(a),.84+.48*rib+.52*t];
    });
    m.oval(0xffc7ec,0,h-.6,0,r*.73,r*.32,r*.73);
    for(let j=0;j<10;j++){
      const a=j*tau/10,points=[];
      for(let i=0;i<=6;i++){
        const t=i/6,b=a+.8*t,w=r*(.73+.16*sin(8*t+a)-.45*t);
        points.push([w*cos(b),h-.6-(3.4+1.6*cos(a*3))*t,w*sin(b),(.26-.24*t)*(j%2?.54:1)]);
      }
      m.curl(j%2?0xffdfeb:hue,points);
      m.oval(0xffffff,r*.96*cos(a),h-r*.17,r*.96*sin(a),.21,.29,.21);
    }
    const mesh=m.finish(),p=lagoon.at(s,0,{});
    mesh.geometry.translate(-p.x,-p.y-h,-p.z);
    mesh.position.set(p.x,p.y+h,p.z);
    bells.push({mesh,y:p.y+h});
  }
  return time=>{
    for(const [i,{mesh,y}] of bells.entries()){
      const a=time*(1.55+i*.13)+i*2.1, pulse=.5+.5*cos(a);
      mesh.position.y=y+.42*sin(a);
      mesh.scale.set(1-.14*pulse,1+.07*pulse,1-.14*pulse);
    }
  };
}

// Rozvíjející se lékořicové kapradí na ostrůvcích. Každý výhon
// se stáčí do vlastní spirály v rovině natočené k přijíždějícímu jezdci.
export function fern(root,road,s,anchor,gloss,low,height,side){
  const m=sculpt(root,road,s,gloss,low,'Lékořicové kapradí',anchor);
  for(const k of [-1,0,1]){
    const h=height*(k?.38+.09*k*side:.8), sign=k||side;
    const r=k?1.32:2.44, x=k*2.35;
    const stem=[[k*.6,-1,0,k?.89:1.55],[k*1.1,h*.34,-k,.95],[x-sign*r,h*.68,-k,.74]];
    for(let i=0;i<=16;i++){
      const t=i/16,a=7.6*t,w=r*(1-.89*t);
      stem.push([x-sign*w*cos(a),h+w*sin(a),-k+t*.65,(k?.54:.84)*(1-.9*t)]);
    }
    m.curl(k?0x501746:0xb40e48,stem);
    const stripe=stem.map(([x,y,z,w])=>[x,y,z-.91*w,.23*w]);
    m.curl(k?0xff367d:0xffbd73,stripe);
    for(let j=0;j<3;j++){
      const u=x-sign*r,v=h*(.68+.095*j);
      m.curl(0x631943,[[u,v,-k,.2],[u+sign*.7,v+.25,-k,.37],[u+sign*1.25,v+.95,-k,.01]]);
    }
  }
  m.finish();
}
