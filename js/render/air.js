import * as T from 'three';
import { atmosphereOf } from './atmosphere-data.js';
import { mulberry32 } from '../core/util.js';

// Jedna dávka měkkých částic. Rozměry jsou v metrech, natočení se počítá pro každý výřez.
function batch(root,points,tint,kind){
  if(!points.length)return;
  const geo=new T.BufferGeometry(),pos=[],uv=[],sizes=[],idx=[];
  for(const [x,y,z,w,h,seed] of points){
    const i=pos.length/3;
    for(let j=0;j<4;j++){pos.push(x,y,z);uv.push(j%2,j>>1);sizes.push(w,h,seed);}
    idx.push(i,i+1,i+2,i+1,i+3,i+2);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('extent',new T.Float32BufferAttribute(sizes,3));
  geo.setIndex(idx);
  const time={value:0},mist=kind==='mist',spark=kind==='spark';
  const mat=new T.ShaderMaterial({
    uniforms:{time,tint:{value:new T.Color(tint)}},transparent:true,depthWrite:false,
    blending:mist?T.NormalBlending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 extent;
      uniform float time;
      varying vec2 offset;
      varying float strength;
      void main(){
        vec3 p=position;
        offset=uv*2.-1.;
        float seed=extent.z;
        strength=1.;
        ${spark?`
          float t=fract(seed+time*(.13+.09*seed));
          p.y+=t*8.;
          p.x+=sin(t*5.+seed*40.)*1.25;
          strength=sin(t*3.14159);
        `:mist?`p.x+=6.*sin(.073*time+seed*21.);`:''}
        vec4 eye=modelViewMatrix*vec4(p,1.);
        ${mist?`strength=.29*smoothstep(42.,105.,-eye.z)*(1.-smoothstep(230.,400.,-eye.z));`:
        `strength*=smoothstep(1.,5.,-eye.z)*(1.-smoothstep(75.,165.,-eye.z));`}
        if(strength<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        eye.xy+=offset*extent.xy;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform vec3 tint;
      varying vec2 offset;
      varying float strength;
      void main(){
        float r=dot(offset,offset);
        float a=max(0.,1.-r);
        gl_FragColor=vec4(tint,strength*a*a*${mist?'1.':spark?'1.':'(.34+exp(-26.*r))'});
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,mat);
  mesh.name=kind;mesh.frustumCulled=false;root.add(mesh);
  const prev=root.userData.flow;
  root.userData.flow=t=>{prev?.(t);time.value=t;};
}

export function airEffects(root,track,quality,lamps){
  const atm=atmosphereOf(track.id,quality),rand=mulberry32(811);
  if(atm.night)batch(root,lamps,0xffbb52,'lamp');
  if(quality==='low')return;
  const points=[],half=track.size/2;
  if(atm.mist){
    for(let x=-half+30;x<half;x+=58)for(let z=-half+30;z<half;z+=58){
      const X=x+rand()*26,Z=z+rand()*26,y=track.terrainH(X,Z);
      if(y<9)points.push([X,Math.max(y,track.lakeY??y)+2,Z,46+rand()*26,5+rand()*6,rand()]);
    }
    batch(root,points,atm.mist,'mist');
  }
  if(atm.embers&&track.lakeY!==null){
    for(let i=0;i<track.h.length;i++){
      if(track.h[i]>=track.lakeY)continue;
      const x=(i%(track.res+1))*track.cell-half,z=Math.floor(i/(track.res+1))*track.cell-half;
      for(let j=0;j<4;j++)points.push([x+rand()*4-2,track.lakeY,z+rand()*4-2,.09+rand()*.12,.25+rand()*.2,rand()]);
    }
    batch(root,points,0xff862e,'spark');
  }
}
