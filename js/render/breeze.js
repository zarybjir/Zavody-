// Jediná dávka pro déšť, sníh nebo okvětní lístky. Polohy jsou odvozené z času a
// světa, takže se při otáčení kamery neposouvají s výřezem hráče.
import * as T from 'three';
import {mulberry32} from '../core/util.js';
import {DECO} from '../sim/track.js';

// Poryvy sdílejí čas simulace, při pauze a přehrávání se nerozejdou.
export function shower(t){
  const wave=.5+.5*Math.cos(t*.112+.6*Math.sin(t*.047));
  return .07+.78*wave*wave+.15*(.5+.5*Math.sin(t*.51+1.3));
}

export function breeze(root,track,quality){
  const snow=track.id==='cukrova-hora',rain=track.id==='bonbonove-mesto';
  const sparks=track.id==='cokoladova-sopka', sugar=track.id==='cukrova-vata';
  const leaves=['piskotova-louka','malinovy-motyl'].includes(track.id);
  if(quality==='low'||!(snow||rain||leaves||sparks||sugar))return;
  const count=rain?2400:snow?1320:leaves?370:210,rand=mulberry32(329),seeds=new Float32Array(count*4);
  for(let i=0;i<seeds.length;i++)seeds[i]=rand();
  const g=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(2,2);
  g.setIndex(quad.index);g.setAttribute('position',quad.attributes.position);
  g.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));
  g.instanceCount=count;
  const time={value:0},gust={value:0};
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time,gust},defines:{RAIN:rain?1:0,SNOW:snow?1:0,SPARKS:sparks?1:0,SUGAR:sugar?1:0,MEADOW:track.id==='piskotova-louka'?1:0},
    vertexShader:`
    attribute vec4 seed;
    uniform float time,gust;
    varying vec2 uvWing;
    varying float alpha;
    void main(){
      float t=time*(.7+seed.w*.61),a=6.283185*seed.x+t*1.52;
      vec3 cell=vec3(56.,26.,56.);
      vec3 q=seed.xyz*cell+vec3(t*1.15+sin(a),-t*1.67,.43*t+cos(a));
      #if RAIN
        cell=vec3(42.,22.,42.);
        q=seed.xyz*cell+vec3(2.4*time+2.*sin(time*.72),-time*(17.+seed.w*6.),time*.74);
      #elif SPARKS
        q=seed.xyz*cell+vec3(1.7*sin(t*1.6+seed.z),t*3.1,.8*t+cos(a));
      #elif SUGAR
        q=seed.xyz*cell+vec3(.9*t,.55*sin(a)-.36*t,.65*t);
      #elif SNOW
        q.x+=3.*sin(time*.76+seed.z)+2.*sin(time*.27);
        q.z+=1.3*sin(a*.65);
      #endif
      vec3 rel=mod(q-cameraPosition+cell*.5,cell)-cell*.5;
      float d=length(rel);
      alpha=smoothstep(3.,9.,d)*(1.-smoothstep(.59,.98,length(rel*2./cell)));
      #if RAIN || SNOW
        // Každá kapka má vlastní práh. Přeháňka houstne bez skoků v počtu částic.
        alpha*=smoothstep(seed.w*.78,seed.w*.78+.18,gust);
      #endif
      vec4 p=viewMatrix*vec4(cameraPosition+rel,1.);
      uvWing=position.xy;
      #if RAIN
        vec2 axis=(mat3(viewMatrix)*vec3(2.4+1.44*cos(time*.72),-17.-seed.w*6.,.74)).xy;
        axis/=max(.01,length(axis));
        p.xy+=axis*position.y*(.14+.15*seed.y)+vec2(axis.y,-axis.x)*position.x*.017;
        alpha*=.24+.68*gust;
      #elif SNOW
        alpha*=.38+.71*gust;
        p.xy+=position.xy*(.028+.045*seed.y);
      #else
        #if SPARKS || SUGAR
          alpha*=.25+.65*pow(.5+.5*sin(a*2.3),3.);
          p.xy+=position.xy*(.035+.055*seed.y);
        #else
        vec2 leaf=position.xy*vec2(.13,.045+.042*cos(a));
        p.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*leaf;
        #endif
      #endif
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader:`
    varying vec2 uvWing;
    varying float alpha;
    void main(){
      float shape=dot(uvWing,uvWing);
      #if RAIN
        gl_FragColor=vec4(.55,.78,1.,alpha*.67*(1.-abs(uvWing.x))*(1.-smoothstep(.2,1.,abs(uvWing.y))));
      #elif SNOW
        gl_FragColor=vec4(.9,.98,1.,alpha*.87*(1.-smoothstep(.12,1.,shape)));
      #elif SPARKS
        gl_FragColor=vec4(1.,.18+.5*(1.-min(shape,1.)),.025,alpha*(1.-smoothstep(.0,1.,shape)));
      #elif SUGAR
        float crossRay=min(abs(uvWing.x),abs(uvWing.y));
        gl_FragColor=vec4(1.,.91,.99,alpha*(1.-smoothstep(.02,.24,crossRay))*(1.-smoothstep(.1,1.,shape)));
      #elif MEADOW
        gl_FragColor=vec4(1.,.87,.49,alpha*(1.-smoothstep(.6,1.,shape)));
      #else
        gl_FragColor=vec4(1.,.26+.4*shape,.48+.31*shape,alpha*(1.-smoothstep(.6,1.,shape)));
      #endif
      #include <colorspace_fragment>
    }`
  });
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.visible=false;
  mesh.name=rain?'Déšť':snow?'Sněžení':sparks?'Jiskry':sugar?'Krystalky cukru':'Okvětní lístky';root.add(mesh);
  return (t,k,level)=>{
    mesh.visible=t!==null&&level<2&&!!k&&track.main.deco[track.main.index(k.prog)]!==DECO.tunnel
      &&!(track.def.clear||[]).some(([a,b])=>k.prog>=a-8&&k.prog<=b+8);
    if(!mesh.visible)return;
    time.value=t;gust.value=shower(t);
    g.instanceCount=quality==='medium'||level?count/2:count;
  };
}
