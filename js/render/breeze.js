// Jediná dávka pro sníh nebo okvětní lístky. Polohy jsou odvozené z času a
// světa, takže se při otáčení kamery neposouvají s výřezem hráče.
import * as T from 'three';
import {mulberry32} from '../core/util.js';
import {DECO} from '../sim/track.js';

export function breeze(root,track,quality){
  const snow=track.id==='cukrova-hora';
  if(quality==='low'||(!snow&&!['piskotova-louka','malinovy-motyl'].includes(track.id)))return;
  const count=snow?920:370,rand=mulberry32(329),seeds=new Float32Array(count*4);
  for(let i=0;i<seeds.length;i++)seeds[i]=rand();
  const g=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(2,2);
  g.setIndex(quad.index);g.setAttribute('position',quad.attributes.position);
  g.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));
  g.instanceCount=count;
  const time={value:0};
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time},defines:{SNOW:snow?1:0},
    vertexShader:`
    attribute vec4 seed;
    uniform float time;
    varying vec2 uvWing;
    varying float alpha;
    void main(){
      float t=time*(.7+seed.w*.61),a=6.283185*seed.x+t*1.52;
      vec3 cell=vec3(56.,26.,56.);
      vec3 q=seed.xyz*cell+vec3(t*1.15+sin(a),-t*1.67,.43*t+cos(a));
      vec3 rel=mod(q-cameraPosition+cell*.5,cell)-cell*.5;
      float d=length(rel);
      alpha=smoothstep(3.,9.,d)*(1.-smoothstep(.59,.98,length(rel*2./cell)));
      vec4 p=viewMatrix*vec4(cameraPosition+rel,1.);
      uvWing=position.xy;
      #if SNOW
        p.xy+=position.xy*(.028+.045*seed.y);
      #else
        vec2 leaf=position.xy*vec2(.13,.045+.042*cos(a));
        p.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*leaf;
      #endif
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader:`
    varying vec2 uvWing;
    varying float alpha;
    void main(){
      float shape=dot(uvWing,uvWing);
      #if SNOW
        gl_FragColor=vec4(.9,.98,1.,alpha*.87*(1.-smoothstep(.12,1.,shape)));
      #else
        gl_FragColor=vec4(1.,.26+.4*shape,.48+.31*shape,alpha*(1.-smoothstep(.6,1.,shape)));
      #endif
      #include <colorspace_fragment>
    }`
  });
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.visible=false;
  root.add(mesh);
  return (t,k,level)=>{
    mesh.visible=t!==null&&level<2&&!!k&&track.main.deco[track.main.index(k.prog)]!==DECO.tunnel
      &&!(track.def.clear||[]).some(([a,b])=>k.prog>=a-8&&k.prog<=b+8);
    if(!mesh.visible)return;
    time.value=t;
    g.instanceCount=quality==='medium'||level?count/2:count;
  };
}
