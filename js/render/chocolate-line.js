import * as T from 'three';
import {workshop} from './workshop.js';
import {project,finishMaterial} from './workshop-surfaces.js';

const iron=0x302138,brass=0xffb445,blue=0x08616d,cream=0xffe6a3;

// Dvě větve podél mostu. Návrat pralinek je schovaný v krytech na pilířích.
export function chocolateLine(root,metal,lights,quality){
  const low=quality==='low',n=low?10:14,box=metal.box;
  for(const s of [-1,1]){
    const z=s*9.4;
    box(iron,0,5.94,z,60,.55,2.4);
    for(const y of [5.72,6.17,8.65])box(brass,0,y,z,60,.12,2.54);
    for(let x=-26;x<=26;x+=2){
      lights.box(cream,x,5.94,z+s*1.21,1.3,.12,.08);
      if(x%4===0){
        box(blue,x,7.37,z-s*1.05,.31,2.53,.28);
        lights.box(0xffc258,x,8.53,z,2.6,.18,.52);
      }
    }
    for(const t of [-1,1]){
      const x=t*30;
      box(blue,x,7.22,z,5,3.8,2.95);
      for(const u of [-2.26,2.26])box(brass,x+u,7.22,z,.23,3.94,3.04);
      for(let j=-2;j<=2;j++)box(iron,x,7.22+.43*j,z+s*1.5,3,.22,.11);
    }
  }
  // Poleva s proužky bílé čokolády a malinou na vrcholu.
  const sweet=workshop(true);
  sweet.add(new T.CylinderGeometry(1.02,.92,.19,16),brass,0,.1,0);
  sweet.add(new T.CylinderGeometry(.76,.97,.86,16),0x6a251d,0,.61,0);
  sweet.egg(0x87331e,0,1.03,0,.77,.25,.77);
  for(const x of [-.42,0,.42]){
    const r=Math.sqrt(.88*.88-x*x);
    sweet.add(new T.TorusGeometry(r,.077,4,10,Math.PI).scale(1,1.29,1).rotateY(Math.PI/2),cream,x,.22,0);
  }
  sweet.egg(0xe31946,0,1.46,0,.32,.32,.32);
  sweet.egg(0xffcdb0,-.12,1.61,.21,.07,.07,.07);
  const items=new T.InstancedMesh(project(sweet.finish(),1.7),finishMaterial('cocoa',quality,.36),2*n);
  items.name='Pralinky';items.frustumCulled=false;root.add(items);
  const m=new T.Matrix4();
  return time=>{
    for(let i=0;i<2*n;i++){
      const s=i<n?1:-1,x=s*((i*60/n+time*3.4)%60-30);
      items.setMatrixAt(i,m.makeTranslation(x,6.24,s*9.4));
    }
    items.instanceMatrix.needsUpdate=true;
  };
}

// Topeniště jsou zasazená do soklu, na čtyřech stranách stejná mříž.
export function firebox(metal,lights,x,z,low){
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    const plate=(w,c,u,y,r,b,h,d)=>w.add(new T.BoxGeometry(b,h,d).translate(u,y,r).rotateY(a),c,x,0,z);
    for(const y of [.14,1.88])plate(metal,brass,0,y,7,14,.14,.12);
    for(const u of [-4.5,0,4.5]){
      plate(metal,blue,u,1,7.04,4.34,1.54,.12);
      plate(metal,iron,u,1,7.11,3.94,1.23,.08);
      plate(lights,0xff5414,u,1,7.16,3.68,.98,.05);
      plate(lights,0xffca4c,u,.82,7.2,3.68,.53,.04);
      for(let j=-3;j<=3;j+=low?2:1)plate(metal,iron,u+j*.48,1,7.25,.17,1.2,.12);
    }
  }
}

// Měkké světlo mříží na dlaždicích a odlesky zářivek pod lávkou.
export function factoryLight(m){
  m.customProgramCacheKey=()=>'topeniste-1';
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 vHall;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHall=position.xz;');
    s.fragmentShader='varying vec2 vHall;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=abs(vHall);
      vec2 d=max(abs(p-vec2(23.,21.))-vec2(6.7),vec2(0.));
      float fire=1.-smoothstep(.0,5.,length(d));
      float hall=(1.-smoothstep(8.,13.,p.y))*(1.-smoothstep(27.,33.,p.x));
      float strip=1.-smoothstep(.0,3.6,abs(p.y-4.));
      outgoingLight*=1.-.38*hall;
      outgoingLight+=(diffuseColor.rgb+vec3(.11))*(vec3(1.,.28,.025)*fire*fire*2.1
        +hall*(vec3(.08,.51,.73)*strip+vec3(.8,.33,.06)*smoothstep(6.,10.,p.y)));
      #include <opaque_fragment>`);
  };
}

// Oblouk napojuje obě výlevky na zásobní potrubí nad kotli.
export function cocoaArch(metal,lights,z,low){
  const pipe=(x,y,r,h,side=false)=>{
    const g=new T.CylinderGeometry(r,r,h,low?10:20);
    if(side)g.rotateZ(Math.PI/2);
    metal.add(g,brass,x,y,z);
  };
  const path=new T.CurvePath();
  const v=(x,y)=>new T.Vector3(x,y,z);
  path.add(new T.LineCurve3(v(-28,26),v(-28,30)));
  path.add(new T.QuadraticBezierCurve3(v(-28,30),v(-28,35),v(-23,35)));
  path.add(new T.LineCurve3(v(-23,35),v(23,35)));
  path.add(new T.QuadraticBezierCurve3(v(23,35),v(28,35),v(28,30)));
  path.add(new T.LineCurve3(v(28,30),v(28,26)));
  metal.add(new T.TubeGeometry(path,low?32:64,1.14,low?8:16,false),0xd76631,0,0,0);
  for(const s of [-1,1]){
    for(const y of [26.8,29.8])pipe(s*28,y,1.46,.56);
    for(const x of [6,14,22])pipe(s*x,35,1.47,.56,true);
    for(const y of [17,20,23]){
      pipe(s*28,y,1.32,.42);
      lights.add(new T.CylinderGeometry(1.24,1.24,.25,16),0x6afff8,s*28,y+.36,z);
    }
    for(const x of [10,18]){
      metal.box(blue,s*x,32.96,z,8,.64,1);
      lights.box(cream,s*x,32.75,z,6,.35,1.1);
      metal.box(iron,s*x,34,z,.47,2,.61);
    }
  }
  // Smaltovaný štít s reliéfem kakaového bobu na obou stranách.
  metal.add(new T.CylinderGeometry(5,5,3,36).rotateX(Math.PI/2),blue,0,34,z);
  for(const s of [-1,1]){
    metal.ring(brass,0,34,z+s*1.52,4.91,.36);
    lights.ring(cream,0,34,z+s*1.53,4.25,.1);
    metal.egg(0x782d20,0,34,z+s*1.58,2.1,3.55,.56,-.52);
    for(const j of [-1,0,1])metal.egg(brass,j*.91,34-j*.51,z+s*2.08,.22,3.14-Math.abs(j)*.68,.17,-.52);
  }
}

// Měkký okraj páry vzniká přímo ve fragmentu. Jedna síť pro všechny kotle.
export function steamPlumes(root,vats,quality){
  if(quality==='low')return;
  const time={value:0};
  const m=new T.ShaderMaterial({
    uniforms:{uTime:time},transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 vUv;
      varying float phase;
      void main(){
        vUv=uv;
        vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        phase=instanceMatrix[3].x+instanceMatrix[3].z;
        center.xy+=position.xy;
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      uniform float uTime;
      varying vec2 vUv;
      varying float phase;
      void main(){
        float y=vUv.y,t=uTime*1.4+phase;
        float x=(vUv.x-.5)*2.+sin(y*8.-t)*.13+sin(y*17.-t*1.7)*.06;
        float w=.24+.57*y+.07*sin(22.*y-t*2.);
        float mist=(1.-smoothstep(.0,w,abs(x)))*smoothstep(.0,.13,y)*(1.-smoothstep(.24,1.,y));
        gl_FragColor=vec4(1.,.86,.68,mist*(.35+.09*sin(y*24.-t*2.)));
        #include <colorspace_fragment>
      }`
  });
  const steam=new T.InstancedMesh(new T.PlaneGeometry(7,9),m,vats.length*2);
  steam.name='Pára';
  const matrix=new T.Matrix4();
  vats.forEach(({x,z},i)=>{
    for(const s of [-1,1])steam.setMatrixAt(2*i+(s+1)/2,matrix.makeTranslation(x+s*2.65,17.74,z+s*2.5));
  });
  root.add(steam);
  return t=>{time.value=t;};
}
