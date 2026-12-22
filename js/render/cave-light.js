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
    // Ložné spáry pokračují přes hrany stěn i kamenných mostů.
    float fold=rockPos.y+.7*sin(.29*rockPos.x+.14*rockPos.z)+.49*sin(.45*rockPos.z)+stone.r*.86;
    float band=fract(fold*.69);
    float aa=min(.24,fwidth(fold)*.65);
    float seam=1.-smoothstep(.012,.065+aa,abs(band-.46));
    float lip=1.-smoothstep(.018,.083+aa,abs(band-.58));
    float mask=(1.-w.y)*(1.-smoothstep(.07,.24,aa));
    stone.rgb*=1.+mask*(.44*lip-.64*seam+.18*sin(fold*8.67));
    diffuseColor*=stone;
  `).replace('#include <opaque_fragment>',`
    float mist=1.-smoothstep(-6.,21.,rockPos.y);
    outgoingLight+=vec3(.005,.46,.74)*mist*mist;
    #include <opaque_fragment>`);
}

// Mapa světelných zdrojů pro protáhlé odlesky. Směr odrazu se počítá
// zvlášť pro každou kameru, mapa je společná pro všechny hráče.
export function polish(mat,lights,low){
  const n=low?512:1024, data=new Uint8ClampedArray(n*n*4);
  for(const {p:[x,,z],color,r,gain} of lights){
    if(gain<.1)continue;
    const u=n*(.5+x/1024),v=n*(.5+z/1024);
    const size=Math.max(2.4,Math.min(7,r*.55))*n/1024;
    const c=new T.Color(color);
    for(let i=Math.max(0,Math.floor(u-size));i<Math.min(n,u+size);i++)
      for(let j=Math.max(0,Math.floor(v-size));j<Math.min(n,v+size);j++){
        const w=Math.max(0,1-((u-i-.5)**2+(v-j-.5)**2)/(size*size))**2*245;
        const k=(i+j*n)*4;
        data[k]+=w*c.r;data[k+1]+=w*c.g;data[k+2]+=w*c.b;data[k+3]=255;
      }
  }
  const pool=new T.DataTexture(new Uint8Array(data.buffer),n,n);
  pool.magFilter=pool.minFilter=T.LinearFilter;pool.needsUpdate=true;
  mat.userData.ownedTextures=[pool];
  const base=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-cave-polish';
  mat.onBeforeCompile=function(s,renderer){
    base.call(this,s,renderer);
    s.uniforms.pool={value:pool};
    s.vertexShader='varying vec3 floorP;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfloorP=position;');
    s.fragmentShader='varying vec3 floorP; uniform sampler2D pool;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        diffuseColor.rgb=mix(vec3(.62,.54,.75),diffuseColor.rgb,.28);`)
      .replace('#include <opaque_fragment>',`
        vec2 delta=floorP.xz-cameraPosition.xz;
        float dist=length(delta);
        vec2 axis=delta/max(.01,dist);
        vec2 perp=vec2(-axis.y,axis.x);
        vec2 p=floorP.xz;
        float grain=texture2D(map,p*.31).g-.55;
        float ripple=sin(dist*18.+grain*3.)*.075+grain*.42;
        vec2 origin=p+perp*ripple;
        vec3 reflection=vec3(0.);
        for(int i=0;i<7;i++){
          float stepD=.22+.29*float(i);
          reflection+=texture2D(pool,.5+(origin+delta*stepD)/1024.).rgb;
        }
        float sheen=smoothstep(.3,5.,dist)*(1.-smoothstep(15.,52.,dist));
        vec3 streak=reflection*sheen*(.17+.12*grain);
        outgoingLight+=streak/(1.+streak*.65);
        outgoingLight*=.95;
        outgoingLight+=vec3(.11,.075,.22)*smoothstep(4.,38.,dist);
        outgoingLight/=1.+.62*max(0.,max(outgoingLight.g,min(outgoingLight.r,outgoingLight.b))-.65);
        #include <opaque_fragment>`);
  };
}

// Lesklé prameny mají dvě dlouhé odrazové plochy a chladný obrys.
export function lacquer(s){
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 eye=normalize(vViewPosition);
    vec3 reflected=reflect(-eye,normal);
    float edge=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
    float key=pow(max(0.,dot(reflected,normalize(vec3(.55,.65,.6)))),24.);
    float fill=pow(max(0.,dot(reflected,normalize(vec3(-.84,.12,.43)))),36.);
    outgoingLight+=vec3(1.,.79,.93)*key*.9+vec3(.26,.65,1.)*fill*.65+vec3(.18,.16,.42)*edge;
    #include <opaque_fragment>`);
}
