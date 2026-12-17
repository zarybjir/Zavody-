import * as T from 'three';

const pink=0xff268d,ice=0x44faff,gold=0xffcd46,white=0xfffada,ink=0x19112e,steel=0x9286c7;
const tau=Math.PI*2;

// Sklon se aplikuje až po natočení dílu v půdorysu.
function tilt(g,H){
  const pos=g.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)+H(pos.getX(i),pos.getZ(i)));
  g.computeVertexNormals();
  return g;
}

export function railModel(S,p,H){
  const {w,d,x,z,h,a=0}=p,hot=p.kind==='sling',c=hot?pink:d>100?gold:ice;
  function bar(key,col,y,b,height,l=d,v=0){
    const g=new T.BoxGeometry(b,height,l).translate(0,y,v).rotateY(a).translate(x,0,z);
    S(key).add(tilt(g,H),col,0,0,0);
  }
  bar('paint',ink,h*.47,w,h*1.04);
  bar('paint',steel,.21,w+.12,.23);
  bar('glow',c,h*.61,w+.14,.3);
  bar('paint',hot?pink:0x473275,h-.14,w+.21,.4);
  bar('glow',white,h+.09,.23,.08);
  const n=Math.ceil(d/4);
  for(let j=0;j<n;j++){
    const v=((j+.5)/n-.5)*d;
    bar('trim',steel,h*.46,w+.22,h,.26,v);
    bar('glow',c,h+.14,w*.78,.1,.79,v);
  }
}

// Deska s jemnou mřížkou, odlesky zábradlí a světelnými stopami pohyblivých terčů.
export function playfield(mat){
  mat.specular.setScalar(.06);
  mat.customProgramCacheKey=()=>'flipper-1';
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 vTable;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTable=position.xz;');
    s.fragmentShader='varying vec2 vTable;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=vTable;
      vec2 g=abs(fract((p+vec2(4.))/8.)-.5)*8.;
      float w=max(.035,fwidth(p.y)*.45);
      float grid=1.-smoothstep(.0,w+.065,min(g.x,g.y));
      float side=abs(abs(p.x)-74.);
      vec3 neon=mix(vec3(.03,.54,1.),vec3(1.,.04,.28),step(0.,p.x));
      float radius=length(p-vec2(0.,-18.));
      float arc=min(abs(radius-22.),abs(radius-23.4));
      float edge=1.-smoothstep(.0,.28+w,arc);
      float halo=abs(length(vec2(abs(p.x)-18.,p.y-42.))-4.);
      halo=min(halo,abs(length(p-vec2(0.,62.))-4.));
      outgoingLight*=.62;
      outgoingLight+=vec3(.62,.012,.22)/(1.+halo*halo*.65);
      outgoingLight+=neon*.21/(1.+arc*arc);
      outgoingLight+=vec3(.078,.04,.17)*grid+neon*(edge*.53+.29/(1.+side*.55));
      float lane=1.-smoothstep(6.6,7.6,abs(p.x-67.));
      lane*=smoothstep(-106.,-102.,p.y)*(1.-smoothstep(81.,86.,p.y));
      outgoingLight=mix(outgoingLight,vec3(.018,.056,.16)+vec3(.06,.32,.49)*grid,lane*.92);
      #include <opaque_fragment>`);
  };
}

// Bodová matice na zadním panelu, orientovaná do hrací plochy.
const font={
  F:[31,16,16,30,16,16,16],L:[16,16,16,16,16,16,31],
  I:[31,4,4,4,4,4,31],P:[30,17,17,30,16,16,16],
  E:[31,16,16,30,16,16,31],R:[30,17,17,30,20,18,17]
};
export function pinballHall({P,shop,H,root,quality}){
  const low=quality==='low',t=shop('paint'),gl=shop('glow');
  const W=P.limit.w,D=P.limit.d,z=D/2+6,y=H(0,D/2);
  skyline(shop,low);
  t.box(ink,0,y+19,z,155,48,5);
  for(const a of [-1,1]){
    t.box(steel,0,y+19+a*23,z,157,2.7,6);
    gl.box(a>0?pink:ice,0,y+19+a*22,z-3,154,.54,.36);
    t.box(0x592797,0,y+26+a*10.1,z-2.7,104,1.58,.5);
    gl.box(a>0?ice:pink,0,y+26+a*10.1,z-3,102,.39,.2);
    t.box(steel,a*76,y+20,z,3,44,6);
    gl.box(gold,a*76,y+20,z-3,1,44,.3);
    const x=a*62;
    // Hvězdy na smaltovaných medailonech
    t.add(new T.CylinderGeometry(11,11,1.6,32).rotateX(Math.PI/2),0x571984,x,y+22,z-3);
    for(const r of [9.4,10.6])gl.add(new T.TorusGeometry(r,.28,5,32),a>0?ice:pink,x,y+22,z-4);
    const star=new T.Shape();
    for(let i=0;i<=10;i++){
      const b=i*Math.PI/5,r=i%2?3.9:8;
      if(!i)star.moveTo(0,r);else star.lineTo(Math.sin(b)*r,Math.cos(b)*r);
    }
    gl.add(new T.ShapeGeometry(star).rotateY(Math.PI),gold,x,y+22,z-4.1);
    for(let i=0;i<31;i++){
      const x=(i-15)*4.7;
      gl.egg([ice,white,pink][i%3],x,y+19+a*19.5,z-2.7,.76,.76,.35);
    }
  }
  for(const [j,ch] of Array.from('FLIPPER').entries()){
    for(let r=0;r<7;r++)for(let k=0;k<5;k++){
      const lit=font[ch][r]&(16>>k);
      gl.add(new T.CircleGeometry(1.02,low?6:10).rotateY(Math.PI),
        lit?(r<3?white:r<5?gold:pink):0x412957,(3-j)*14.4+(2-k)*2.36,y+26+(3-r)*2.36,z-2.61);
    }
  }

  // Tři brány nad drahami. Podpěry navazují na konce stávajících vodítek.
  for(const x of [-36,-12,12,36]){
    const h=H(x,96);
    t.box(ink,x,h+5,96,2.4,10,3);
    gl.box(ice,x,h+6,94.46,.56,7,.2);
    t.box(steel,x,h+10,96,2.8,1.35,3.3);
  }
  for(const [x,c] of [[-24,pink],[0,gold],[24,ice]]){
    const h=H(x,96);
    for(const [r,b,col,s] of [[12,1.32,ink,t],[12,.64,c,gl],[10.78,.16,white,gl]]){
      const g=new T.TorusGeometry(r,b,6,24,Math.PI).scale(1,.54,1);
      s.add(g,col,x,h+10,96-(s===gl?1.13:0));
    }
    for(let i=-2;i<=2;i++)gl.egg(white,x+i*4,h+10+6.46*Math.sqrt(1-i*i/9),94.16,.33,.33,.33);
  }
  for(const s of [-1,1]){
    const x=s*(W/2+.92);
    for(const [h,b,c] of [[2.3,.47,steel],[2.98,.16,s>0?pink:ice],[.47,.15,gold]]){
      const g=new T.CylinderGeometry(b,b,D,10).rotateX(Math.PI/2).translate(x,h,0);
      (c===steel?t:gl).add(tilt(g,H),c,0,0,0);
    }
    for(let j=-112;j<=112;j+=8)t.box(steel,x,H(x,j)+1.4,j,.65,3,.65);
  }
  // Oblouky podél odpalovacího kanálu nesou postupně rozsvěcené pásky.
  const hoops=[];
  for(let j=0;j<8;j++){
    const v=-88+j*22;
    const g=new T.TorusGeometry(8.43,.48,6,20,Math.PI);
    t.add(g,ink,67,H(67,v)+1.7,v);
    const strip=new T.Mesh(new T.TorusGeometry(8.42,.26,5,20,Math.PI),new T.MeshBasicMaterial({color:ice}));
    strip.position.set(67,H(67,v)+1.7,v-.44);
    strip.name='Odpalovací oblouk';root.add(strip);hoops.push(strip);
  }
  for(const q of P.zones)if(q.flow||q.surf===1){
    for(const s of [-1,1]){
      const g=new T.BoxGeometry(.24,.05,q.d).translate(s*(q.w/2-.23),.1,0).rotateY(q.a||0).translate(q.x,0,q.z);
      gl.add(tilt(g,H),q.flow?gold:ice,0,0,0);
    }
  }
  for(const dev of P.devices())if(dev.kind==='bumper'){
    const {x,z,dx,r}=dev;
    if(dx){
      for(const s of [-1,1]){
        const g=new T.BoxGeometry(dx*2,.03,.17).translate(x,.08,z+s*(r+.7));
        gl.add(tilt(g,H),pink,0,0,0);
      }
    }else{
      for(const radius of [r+1,r+1.6]){
        const g=new T.RingGeometry(radius,radius+.29,36).rotateX(-Math.PI/2).translate(x,.1,z);
        gl.add(tilt(g,H),radius>r+1?pink:white,0,0,0);
      }
    }
  }
  // Svítící rámeček jamky a šipky k odpalovací dráze.
  for(const s of [-1,1]){
    const x=s*19;
    t.box(ink,x,4,-117,14,9,3);
    for(let i=0;i<3;i++)for(const b of [-1,1]){
      gl.box(i===2?gold:pink,s*(15+i*4),4+b*1.27,-115.38,.86,3.38,.29,-s*b*.72);
    }
    if(s>0)for(const r of [7.6,8.35]){
      const arc=new T.RingGeometry(r,r+.27,24,1,0,Math.PI).rotateX(-Math.PI/2).translate(0,.1,-108);
      gl.add(tilt(arc,H),pink,0,0,0);
    }
  }
  for(const x of [-36,36]){
    const g=new T.RingGeometry(26,26.36,36,1,x>0?Math.PI-.5:-.45,.95).rotateX(-Math.PI/2).translate(x,.08,-94);
    gl.add(tilt(g,H),gold,0,0,0);
  }
  return time=>{
    for(const [j,strip] of hoops.entries()){
      const intensity=.6+.4*Math.cos(j*.92-time*3);
      strip.material.color.set(ice).multiplyScalar(intensity);
    }
  };
}

// Vlastní rozměry pálky v metrech. Šířka odpovídá zóně švihu v simulaci.
export function paddle(w,len){
  const {box,add,ring}=w;
  box(ink,len/2,1.04,0,len,1.86,6.1);
  box(pink,len/2,1.25,0,len,.91,6.4);
  box(white,len/2,2.01,0,len,.26,5.75);
  box(0x54388a,len/2,2.19,0,len-.6,.16,4.52);
  for(const x of [0,len]){
    for(const [r,y,h,c] of [[3.06,1.02,1.85,ink],[3.2,1.25,.91,pink],[2.88,2.01,.26,white],[2.34,2.2,.22,ink],[1.61,2.51,.56,gold],[.91,2.85,.29,steel]]){
      add(new T.CylinderGeometry(r,r,h,18),c,x,y,0);
    }
    ring(ice,x,2.36,0,2.07,.12,'y');
    box(ink,x,3,0,1.28,.07,.29);
  }
  for(let j=0;j<5;j++)for(const s of [-1,1]){
    add(new T.BoxGeometry(.61,.12,2.27).rotateY(-s*.55),j%2?ice:white,5+j*4,2.33,s*.9);
  }
}

export function followTable(matrix,slope){
  const e=matrix.elements;
  for(const i of [0,4,8])e[i+1]+=slope*e[i+2];
}

// Jedna dávka světel ve všech režimech. Před švihem se prstenec rozsvítí do žluta.
export function signals(root,count,slope){
  const mesh=new T.InstancedMesh(new T.RingGeometry(.8,1,32).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({side:T.DoubleSide}),count);
  mesh.name='Signalizace';mesh.frustumCulled=false;root.add(mesh);
  const matrix=new T.Matrix4(),color=new T.Color();
  return w=>{
    let n=0;
    for(const p of w.devices){
      const flip=p.kind==='flipper';
      if(!flip&&p.kind!=='bumper'&&p.kind!=='spring')continue;
      const turn=flip?((Math.max(0,w.race.t||0)+p.phase)%p.period):0;
      const soon=flip&&p.period-turn<.5;
      const hit=p.pulse>0;
      const r=flip?2.45:p.r*(hit?1.54-p.pulse:1.04);
      matrix.makeScale(r,1,r);
      matrix.setPosition(p.x,p.y+(flip?2.47:.13),p.z);
      followTable(matrix,slope);
      mesh.setMatrixAt(n,matrix);
      color.set(hit||p.flick?white:soon?gold:flip?ice:p.kind==='spring'?gold:pink);
      mesh.setColorAt(n++,color);
    }
    mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
    if(n)mesh.instanceColor.needsUpdate=true;
  };
}

// Noční panorama leží celé za mantinely, bez zásahu do jízdních ploch.
function skyline(S,low){
  const blocks=S('paint'),lights=S('glow');
  for(const side of [-1,0,1]){
    for(let i=-12;i<=12;i++){
      const a=side*Math.PI/2,h=9+Math.abs(Math.sin(i*12.7+side*7))*23;
      const place=(batch,c,u,y,d,w,b,l)=>batch.add(new T.BoxGeometry(w,b,l).translate(i*14+u,y,d-(side?125:191)).rotateY(a),c,0,0,0);
      place(blocks,i%2?0x221955:0x151347,0,h/2-5,0,13,h+10,11);
      place(lights,i%3?0x6a4fea:0xe832af,0,h,0,13,.4,11);
      for(let j=3;j<h-1;j+=low?6:3){
        const c=(i+j)%3?0x3260b1:0xca5fac;
        place(lights,c,0,j,5.56,9,.7,.1);
      }
    }
  }
  for(let i=0;i<20;i++){
    const v=(i-9.5)/10;
    lights.box(new T.Color(0xff2085).lerp(new T.Color(0xffdd52),i/19),0,59+v*37,-220,74*Math.sqrt(1-v*v),2.1+i*.074,.4);
  }
}
