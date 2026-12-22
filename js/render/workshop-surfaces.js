// Bezešvé vzorky se vytvoří jednou při prvním použití. Barva a reliéf vycházejí
// ze stejné předlohy, takže nýty a spáry souhlasí i při pohybu kamery.
import * as T from 'three';
import {mulberry32} from '../core/util.js';
const cache=new Map(),tau=2*Math.PI;
const fract=x=>x-Math.floor(x),sat=x=>Math.min(1,Math.max(0,x));
const byte=x=>Math.round(255*sat(x));
function texture(data,n){
  const t=new T.DataTexture(data,n,n);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;
  t.needsUpdate=true;return t;
}
function pattern(kind){
  if(cache.has(kind))return cache.get(kind);
  const n=kind==='deck'||kind==='floor'||kind==='cobble'?512:256;
  const rgb=new Uint8Array(n*n*4),relief=new Float32Array(n*n),rand=mulberry32(748);
  const sin=Math.sin,cos=Math.cos,abs=Math.abs;
  for(let j=0;j<n;j++){
    const v=j/n,brush=rand()-.5;
    for(let i=0;i<n;i++){
      const u=i/n,k=i+j*n,grain=rand()-.5;
      const cloud=.5*sin(tau*(u*3+v*2)+sin(tau*v*4))+.3*cos(tau*(u*6-v*5))+.2*sin(tau*(u*16+v*11));
      let h=0,l=1,tint=0;
      if(kind==='sugar'||kind==='mallow'){
        // Drobné krystalky s tmavším okrajem. Na válečku se vzor na švu uzavírá.
        const foam=kind==='mallow',x=fract(u*32+.24*cloud),y=fract(v*(foam?12:32)+.28*cloud);
        const r=Math.abs(x-.5)+Math.abs(y-.5),crystal=sat((.38-r)*7)*sat(cloud*3+.6);
        h=.025*cloud+.038*grain+.07*crystal;
        l=.87+.13*grain+.08*cloud+.23*crystal-.14*sat((.49-r)*11);
        if(foam){
          const t=fract(u*4-v*.96+.14),edge=sat((.23-abs(t-.5))*110)*sat((.41-abs(v-.5))*25);
          const ribbon=edge*(.91+.09*cos(tau*(t-.5)*3));
          h+=.085*ribbon;
          rgb.set([byte(l),byte(l*(1-.76*ribbon)),byte(l*(1-.48*ribbon)),255],4*k);
          relief[k]=h;continue;
        }
      }else if(kind==='licorice'){
        // Vlákna běží po délce pramene. Všechny frekvence se na švu uzavírají.
        const warp=.014*sin(tau*v*2)+.004*cloud;
        const line=sin(tau*13*(u+warp)), thread=sin(tau*36*(u+warp*.45));
        const groove=Math.pow(.5-.5*line,5);
        h=.026*line+.009*thread-.048*groove+.01*grain;
        l=.8+.093*line+.055*thread-.18*groove+.05*cloud+.06*grain;
      }else if(kind==='cavern'){
        // Pásy lékořice v řezu, místy popraskaná cukrová krusta.
        const strata=v*6+.28*cloud+.18*sin(tau*u*2);
        const seam=Math.pow(.5+.5*cos(tau*strata),12);
        const fleck=sat((grain-.41)*14)*sat(cloud+.35);
        const cut=sin(tau*strata*3);
        h=.14*cloud-.11*seam+.013*cut+.028*grain+.04*fleck;
        l=.74+.15*cloud-.27*seam+.042*cut+.08*grain+.31*fleck;
        tint=.12*cloud;
      }else if(kind==='gem'){
        const vein=sin(tau*(u*5-v*3)+cloud*2);
        const facet=Math.pow(.5+.5*vein,14);
        l=.86+.09*cloud+.13*facet+.09*grain;
        h=.022*cloud+.014*facet+.009*grain;
      }else if(kind==='glaze'){
        // Tažený cukr s jemnými linkami a uvězněnými bublinkami.
        const line=sin(tau*(u*3+v*5)+1.4*cloud);
        const r=Math.hypot(fract(11*u+cloud*.3)-.5,fract(11*v+cloud*.3)-.5);
        const bubble=sat((.14-r)*26)*sat(cloud*4);
        h=.042*line+.02*cloud-.10*bubble;
        l=.87+.08*line+.07*cloud+.03*grain-.24*bubble;
      }else if(kind==='cocoa'){
        const swirl=sin(tau*(u*4+v)+3*sin(tau*(u+v))+cloud);
        h=.09*swirl+.04*cloud;l=.81+.11*swirl+.08*cloud+grain*.035;
      }else if(kind==='brick'){
        const row=Math.floor(v*4),x=fract(u*2+row*.5),y=fract(v*4);
        const edge=Math.min(Math.min(x,1-x)*2,Math.min(y,1-y));
        const joint=sat((edge-.018)*19);
        h=joint*.35+cloud*.036;
        l=(.45+.43*joint+.09*sin(row*5+Math.floor(u*2+row*.5)%2*7))+.13*grain+.075*cloud;
      }else if(kind==='wafer'){   // oplatka: mřížka čtverečků s hranami
        const x=fract(u*6),y=fract(v*6),e=Math.min(x,1-x,y,1-y);
        h=sat((e-.06)*9)*.3+.02*cloud;l=.62+.3*sat((e-.05)*8)+.06*grain+.05*cloud;
      }else if(kind==='ginger'){   // perník: pórovitý povrch s polevovými tečkami
        const x=fract(u*5),y=fract(v*5+.5*Math.floor(u*5)),dot=Math.hypot(x-.5,y-.5);
        const pore=sat((.5+.5*sin(tau*(u*23+v*17)+cloud*3))-.82)*3;
        h=.05*cloud-.06*pore+(dot<.09?.25*(1-dot/.09):0);l=.78+.1*cloud-.12*pore+.06*grain+(dot<.09?.28:0);
      }else if(kind==='cobble'){   // dlažba z cukrových kostek
        const row=Math.floor(v*6),x=fract(u*4+row*.37),y=fract(v*6);
        const e=Math.min(Math.min(x,1-x)*1.5,Math.min(y,1-y));
        h=sat((e-.03)*12)*.32+.03*cloud;l=.55+.35*sat((e-.03)*10)+.08*sin(row*7+Math.floor(u*4+row*.37)*3)+.07*grain;
      }else if(kind==='jelly'){   // želé: měkké bubliny a pruhy
        const b1=Math.hypot(fract(u*3+.3*sin(tau*v))-.5,fract(v*3)-.5),b2=Math.hypot(fract(u*7+.5)-.5,fract(v*7+.2*cos(tau*u))-.5);
        h=.12*sat(.35-b1)*3+.05*sat(.22-b2)*4+.02*cloud;l=.82+.12*cloud+.1*sat(.3-b1)*3+.04*grain;
      }else if(kind==='sponge'){   // piškot a krém: drobné póry
        const pore=sat((.5+.5*sin(tau*(u*31+v*13)+2*cloud)*cos(tau*(v*27-u*9)))-.78)*4;
        h=.04*cloud-.08*pore;l=.86+.06*cloud-.16*pore+.05*grain;
      }else if(kind==='floor'){
        const x=fract(4*u),y=fract(4*v),dx=abs(x-.5),dy=abs(y-.5);
        const edge=Math.min(.5-dx,.5-dy,(.855-dx-dy)*.707);
        h=sat((abs(edge)-.008)*22)*.27+.02*cloud;
        const alt=(Math.floor(u*4)+Math.floor(v*4))%2;
        l=(edge<0?.45:alt?.94:.76)*(.5+.5*sat(abs(edge)*34))+.08*cloud+.1*grain;
        if(edge<-.04)tint=.45;
      }else{
        const deck=kind==='deck',metal=kind==='metal',x=abs(u-.5),y=abs(v-.5);
        const edge=.5-Math.max(x,y),join=sat((edge-.002)*100);
        l=.85+.07*grain+.045*cloud+brush*(metal?.105:.045);
        h=.016*cloud+grain*.002;
        if(!metal){
          const bolt=Math.hypot(x-.446,y-.446);
          l*=.31+.69*join;h+=join*.18;
          if(bolt<.022){
            h+=.24*sat(1-bolt/.017);l*=bolt>.015?.33:1.04;
          }
          if(deck){
            const a=fract((u+v)*8)-.5,b=fract((u-v)*8)-.5;
            const ridge=sat((.38-Math.hypot(a,b*3.1))*10)*sat((edge-.065)*80);
            h+=ridge*.065;l+=ridge*.092;
            if(edge>.071&&edge<.08){h-=.05;l*=.65;}
          }
        }else{
          h+=.006*brush;
          l+=.07*cos(tau*(u+v*2))+.037*sin(v*179*tau);
        }
      }
      rgb.set([byte(l),byte(l+tint*.29),byte(l+tint*.55),255],4*k);relief[k]=h;
    }
  }
  const pair={map:texture(rgb,n),normal(){
    if(this.bump)return this.bump;
    const data=new Uint8Array(n*n*4);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const k=x+n*y,dx=relief[y*n+(x+n-1)%n]-relief[y*n+(x+1)%n];
      const dy=relief[x+n*((y+n-1)%n)]-relief[x+n*((y+1)%n)];
      const a=.5/Math.hypot(dx,dy,.11);
      data.set([byte(.5+dx*a),byte(.5+dy*a),byte(.5+.11*a),255],4*k);
    }
    return this.bump=texture(data,n);
  }};
  cache.set(kind,pair);return pair;
}
// Dílna spojuje trojúhelníky bez indexů. Pro každou stěnu zvolíme největší
// průmět, aby se vzor neroztáhl na svislých částech a držel na pohyblivých dílech.
export function project(g,size=4){
  const {position:p,normal:n}=g.attributes,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i+=3){
    const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));
    for(let j=i;j<i+3;j++){
      uv[j*2]=(x>z&&x>y?p.getZ(j):p.getX(j))/size;
      uv[j*2+1]=(y>=x&&y>=z?p.getZ(j):p.getY(j))/size;
    }
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2));return g;
}
export const surfaceMap=kind=>pattern(kind).map;
// zesílení barvy materiálu, které vyrovná průměrný jas vzoru (vzor jen přidá strukturu, barvu nezmění)
const gains=new Map();
export function surfaceGain(kind){
  if(!gains.has(kind)){const d=pattern(kind).map.image.data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];gains.set(kind,255*3*(d.length/4)/s);}
  return gains.get(kind);
}
// přidá materiálu vzor povrchu se zachováním jasu
export function skinMat(mat,kind){mat.map=surfaceMap(kind);mat.color.multiplyScalar(surfaceGain(kind));mat.needsUpdate=true;return mat;}
// UV pro síť bez nich: projekce podle převládajícího směru normály každého vrcholu (i indexovaná síť); size = metry na
// jedno opakování vzoru. Síť s UV se nemění.
export function boxUV(g,size=1){
  if(!g||g.attributes.uv)return g;
  if(!g.attributes.normal)g.computeVertexNormals();
  const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
    const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));
    uv[i*2]=(x>z&&x>y?p.getZ(i):p.getX(i))/size;
    uv[i*2+1]=(y>=x&&y>=z?p.getZ(i):p.getY(i))/size;
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2));return g;
}
export function finishMaterial(kind,quality='high',gloss=.18){
  const t=pattern(kind),low=quality==='low';
  const m=new T.MeshPhongMaterial({map:t.map,normalMap:low?null:t.normal(),vertexColors:true,
    shininess:kind==='cocoa'?88:48,specular:new T.Color().setScalar(.055+.28*gloss),side:T.DoubleSide});
  const strength=kind==='mallow'?.36:kind==='glaze'?.4:kind==='metal'?.19:kind==='cocoa'?.26:kind==='deck'?.65:.8;
  m.normalScale.setScalar(strength);
  m.name='dílna/'+kind;
  if(low||gloss===0)return m;
  // Odraz řady světlíků a teplé oblohy na zaoblených dílech.
  m.customProgramCacheKey=()=>'svetliky-1';
  m.onBeforeCompile=s=>{
    s.uniforms.uPolish={value:gloss};
    s.fragmentShader='uniform float uPolish;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float rim=1.0-clamp(dot(eye,normal),0.,1.);
      float stripe=abs(dot(ray.xz,vec2(.83,.55)));
      float panes=(1.-smoothstep(.045,.23,stripe))*smoothstep(-.4,.15,ray.y);
      float band=1.-smoothstep(.01,.115,abs(ray.y-.23));
      vec3 coat=vec3(1.,.79,.52)*(panes*.85+band*.32)+vec3(.39,.66,1.)*rim*rim*.53;
      outgoingLight+=uPolish*coat*(.34+sqrt(diffuseColor.rgb));
      #include <opaque_fragment>`);
  };
  return m;
}
export function piece(shop,kind,quality,size,gloss){
  const m=new T.Mesh(project(shop.finish(),size),finishMaterial(kind,quality,gloss));
  m.receiveShadow=true;m.castShadow=quality==='high';return m;
}
