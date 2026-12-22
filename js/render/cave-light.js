import * as T from 'three';
import {mulberry32} from '../core/util.js';

// Bezešvý šum. Dvě různě protažené a posunuté vrstvy rozpohybují celou kaskádu.
export function cascadeMap(){
  const size=256, data=new Uint8Array(size*size*4), rand=mulberry32(391);
  const fields=[8,16,32,64,128].map(n=>{
    const values=Float32Array.from({length:n*n},rand);
    const get=(x,y)=>values[(x%n)+(y%n)*n];
    const smooth=x=>x*x*(3-2*x);
    return (u,v)=>{
      const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),t=smooth(x-i);
      const row=k=>get(i,k)*(1-t)+get(i+1,k)*t;
      return T.MathUtils.lerp(row(j),row(j+1),smooth(y-j));
    };
  });
  for(let i=0;i<size*size;i++){
    const u=(i%size)/size,v=Math.floor(i/size)/size;
    const value=fields.reduce((s,f,n)=>s+f(u,v)*.55**n,0);
    data.set([Math.min(255,value*122),fields[0](u,v)*255,fields[2](u,v)*255,255],4*i);
  }
  const map=new T.DataTexture(data,size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

export function fallingWater(shader){
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 p=vMapUv;
    vec3 stream=texture2D(map,p).rgb;
    float lace=texture2D(map,vec2(p.x*3.1+stream.g*.23,p.y*1.52)).r;
    float a=smoothstep(.22,.85,stream.r*.68+.32*lace);
    vec3 flow=mix(vec3(.006,.085,.24),vec3(.035,.76,.95),a);
    diffuseColor.rgb=flow+vec3(.72,.93,1.)*smoothstep(.59,.87,lace*.48+stream.r*.52);
  `);
}

// Měkké světlo krystalů v jednom průchodu, bez dalších bodových světel.
export function halos(sources){
  const n=64, data=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const x=(i%n+.5)/n*2-1,y=(Math.floor(i/n)+.5)/n*2-1;
    const a=Math.max(0,1-Math.hypot(x,y));
    data.set([255*a,255*a,255*a,255*a*a],4*i);
  }
  const map=new T.DataTexture(data,n,n);
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  const mat=new T.MeshBasicMaterial({map,transparent:true,blending:T.AdditiveBlending,
    fog:false,depthWrite:false,vertexColors:true,side:T.DoubleSide});
  mat.forceSinglePass=true;mat.userData.ownedTextures=[map];
  const geo=new T.BufferGeometry(),pos=[],uv=[],colors=[],radius=[];
  for(const {p,r,color,gain} of sources){
    const c=new T.Color(color).multiplyScalar(gain);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      pos.push(...p);uv.push(u,v);colors.push(c.r,c.g,c.b);radius.push(r);
    }
  }
  for(const [name,arr,k] of [['position',pos,3],['uv',uv,2],['color',colors,3],['radius',radius,1]])
    geo.setAttribute(name,new T.Float32BufferAttribute(arr,k));
  mat.onBeforeCompile=s=>{
    s.vertexShader='attribute float radius;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
      float fade=1.-smoothstep(50.,155.,-mvPosition.z);
      mvPosition.xy+=(uv*2.-1.)*radius*fade*smoothstep(1.,6.,-mvPosition.z);
      gl_Position=projectionMatrix*mvPosition;
    `);
  };
  const mesh=new T.Mesh(geo,mat);mesh.name='Záře krystalů';return mesh;
}

// Projekce horniny ze tří os: na hranách se potkají stejné vrstvy.
export function rockLayers(shader){
  shader.vertexShader='varying vec3 rockPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nrockPos=position;');
  shader.fragmentShader='varying vec3 rockPos;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 p=rockPos/22.;
    vec3 w=abs(normalize(cross(dFdx(rockPos),dFdy(rockPos))))+.24;
    w/=dot(w,vec3(1.));
    vec4 stone=texture2D(map,p.zy)*w.x+texture2D(map,p.xz)*w.y+texture2D(map,p.xy)*w.z;
    diffuseColor*=stone;
  `);
}
