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
export function halos(sources,clock,main,low){
  const lights=sources.slice();
  // Výška, sklon a druh částice se přenášejí v jednom atributu.
  const rand=mulberry32(461);
  for(let s=8;s<main.len;s+=11){
    const w=main.hw[main.index(s)],side=rand()<.5?-1:1;
    function put(d,h,r,height,color,gain,kind,lean=0){
      const p=main.at(s,d,{});
      lights.push({p:[p.x,p.y+h,p.z],color,r,gain,height,kind,lean});
    }
    if(!low){
      for(let j=0;j<6;j++)
        put((rand()-.5)*w*2,rand()*8,.066,.074,0xffebb2,1.9,1);
      put((rand()-.5)*w*1.7,0,.045,.36,0x84e8ff,1.7,2);
    }
    if(s%55===8){
      put(side*(w+20),-25,35,13,0x1b83ad,.32,0);
      if(!low && s%165===8)for(let k=0;k<4;k++)
        put(side*(w-.9*k),12,k?.48:4.7,17,0x62f5ff,k?.086:.27,3,side*.26);
    }
  }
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
  const geo=new T.BufferGeometry(),pos=[],uv=[],colors=[],radius=[],effects=[];
  for(const {p,r,color,gain,height=r,kind=0,lean=0} of lights){
    const c=new T.Color(color).multiplyScalar(gain);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      pos.push(...p);uv.push(u,v);colors.push(c.r,c.g,c.b);radius.push(r);effects.push(height,kind,lean);
    }
  }
  for(const [name,arr,k] of [['position',pos,3],['uv',uv,2],['color',colors,3],['radius',radius,1],['effect',effects,3]])
    geo.setAttribute(name,new T.Float32BufferAttribute(arr,k));
  mat.onBeforeCompile=s=>{
    s.uniforms.caveTime=clock;
    s.vertexShader='attribute float radius;attribute vec3 effect;uniform float caveTime;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
      float phase=fract(dot(position,vec3(.317,.511,.73)));
      float alpha=1.;
      if(effect.y==1.){
        float t=phase*43.+caveTime*.67;
        mvPosition.xy+=vec2(.65*sin(t),.51*cos(.83*t));
        alpha=.65+.35*sin(t*3.);
      }else if(effect.y==2.){
        float t=fract(caveTime*.54+phase);
        mvPosition.y+=12.*(1.-t*t);
        alpha=smoothstep(.15,.55,t);
      }
      float fade=alpha*(1.-smoothstep(50.,155.,-mvPosition.z));
      vec2 extent=(uv*2.-1.)*vec2(radius,effect.x);
      extent.x+=effect.z*extent.y;
      mvPosition.xy+=extent*fade*smoothstep(1.,effect.y==3.?18.:6.,-mvPosition.z);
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
    float mist=1.-smoothstep(-6.,17.,rockPos.y);
    outgoingLight+=vec3(.003,.052,.11)*mist*mist;
    #include <opaque_fragment>`);
}

// Mapa světelných zdrojů pro protáhlé odlesky. Směr odrazu se počítá
// zvlášť pro každou kameru, mapa je společná pro všechny hráče.
export function polish(mat,lights,low,noise,cave){
  const n=low?512:1024, data=new Uint8ClampedArray(n*n*4);
  for(const {p:[x,,z],color,r,gain} of lights){
    if(gain<.1)continue;
    const u=n*(.5+x/1024),v=n*(.5+z/1024);
    const size=Math.max(1.7,Math.min(4.2,r*.39))*n/1024;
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
    s.uniforms.pool={value:pool};s.uniforms.slate={value:noise};s.uniforms.cliffMap={value:cave};
    s.vertexShader='attribute vec2 margin;varying vec2 border;varying vec3 floorP;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfloorP=position;border=margin;');
    s.fragmentShader='varying vec2 border;uniform sampler2D cliffMap;varying vec3 floorP; uniform sampler2D pool;uniform sampler2D slate;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec2 rockUV=floorP.xz;
        vec3 cells=texture2D(slate,rockUV*.029).rgb;
        float detail=texture2D(slate,rockUV*.17).r;
        float fault=cells.g+.14*cells.b+.063*detail;
        float aa=min(.09,fwidth(fault));
        float seam=abs(fault-.59);
        float crack=(1.-smoothstep(.001,.008+aa,seam))*(1.-smoothstep(.02,.09,aa));
        // Stejná projekce horniny jako na vodorovných plochách útesu.
        vec3 rock=texture2D(cliffMap,rockUV/22.).rgb;
        float width=.65+1.55*cells.g+.52*detail+.65*border.y;
        float edgeStone=1.-smoothstep(.0,width,border.x+.52*(cells.b-.48));
        float damp=smoothstep(.38,.66,cells.r+.22*detail)*(1.-edgeStone);
        diffuseColor.rgb=mix(vec3(.33,.31,.47),diffuseColor.rgb,.52)
            *(.58+.67*cells.r+.36*detail-.38*damp-.46*crack);
        diffuseColor.rgb+=vec3(.62,.31,.095)*crack*smoothstep(.46,.79,cells.b);`)
      .replace('#include <opaque_fragment>',`
        vec2 delta=floorP.xz-cameraPosition.xz;
        float dist=length(delta);
        vec2 axis=delta/max(.01,dist);
        vec2 perp=vec2(-axis.y,axis.x);
        vec2 p=floorP.xz;
        float grain=texture2D(map,p*.31).g-.55;
        // Odraz rozbíjí struktura kamene ve světových souřadnicích.
        float chips=texture2D(slate,p*.73).r-.45;
        float ripple=grain*.65+chips*1.1+(detail-.48)*.57;
        vec2 origin=p+perp*ripple;
        vec3 reflection=vec3(0.);
        for(int i=0;i<7;i++){
          float stepD=.035+.046*float(i*i)+.11*chips;
          reflection+=texture2D(pool,.5+(origin+delta*stepD)/1024.).rgb;
        }
        float sheen=smoothstep(.3,5.,dist)*(1.-smoothstep(15.,52.,dist));
        vec3 streak=reflection*sheen*(.31+.23*grain)*(.46+1.92*damp)*(.36+1.47*smoothstep(-.16,.22,chips+grain*.35));
        outgoingLight+=streak/(1.+streak*.65);
        outgoingLight*=.47+.35*detail+.24*chips;
        vec3 rimLight=mix(vec3(.065,.16,.22),vec3(.043,.021,.063),border.y);
        vec3 mineral=rock*(vec3(.27,.16,.34)+rimLight)+.075*outgoingLight;
        outgoingLight=mix(outgoingLight,mineral,edgeStone);
        outgoingLight*=1.-.72*border.y*(1.-smoothstep(.0,3.8,border.x));
        outgoingLight+=vec3(.009,.058,.081)*(1.-border.y)*exp(-border.x*3.)*(.25+cells.g);
        outgoingLight+=vec3(.052,.038,.115)*smoothstep(4.,38.,dist);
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
