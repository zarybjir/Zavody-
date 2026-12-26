// ---------- Led a šlehačka na silnicích starších tratí ----------
// Led je průhledný do hloubky: pod hladkou hladinou jsou praskliny ve dvou patrech, zamrzlé bonbony a barevné světlo; hloubku dělá
// posun podle úhlu pohledu. Šlehačka je stříkaná do růžic, mezi nimi teče malinový sirup a navrch je barevný posyp.
// Vzor se počítá ve světových souřadnicích (m), takže funguje na hlavní silnici i na zkratkách bez dalších atributů.
import * as THREE from 'three';
import { ATM } from './atmosphere-data.js';
import { NOISE } from './vzory.js';

const HEAD = `varying vec3 vPole; uniform float plTime; uniform vec3 plHorizon,plZenith,plGlow,plSun;
${NOISE}
// praskliny: x = vzdálenost k hraně kry (v násobku její velikosti), y = náhoda kry
vec2 plCrack(vec2 p){ vec2 c=floor(p), f=p-c, va=vec2(0.), vb=vec2(0.); float a=9., b=9., id=0.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(float(i),float(j)), h=c+g, v=g+.12+.76*vec2(vzR(h),vzR(h+31.7))-f; float d=dot(v,v); if(d<a){ b=a; vb=va; a=d; va=v; id=vzR(h+5.1); } else if(d<b){ b=d; vb=v; } }
  return vec2(.5*(b-a)/sqrt(max(dot(vb-va,vb-va),.001)),id); }
vec3 plSweet(float r){ return r<.2?vec3(.95,.10,.22):r<.4?vec3(1.,.55,.06):r<.6?vec3(.98,.80,.12):r<.8?vec3(.16,.72,.30):vec3(.62,.22,.86); }
`;
const ICE = `
  vec3 eye=cameraPosition-vPole; float el=length(eye), up=max(eye.y/el,.09); vec2 slip=-eye.xz/el/(up+.34);
  float fw=max(fwidth(vPole.x),fwidth(vPole.z)), near=1.-smoothstep(.05,.34,fw), mid=1.-smoothstep(.20,.95,fw);
  // dno: modrá hloubka a pomalu plynoucí pruhy polární záře
  vec2 deep=q+slip*2.6; float n1=vzV(deep*.11), n2=vzV(deep*.27+vec2(4.,plTime*.05)), au=vzV(vec2(deep.x*.055+n1*.8-plTime*.03,deep.y*.05+3.)+n2*.22);
  vec3 col=mix(vec3(.020,.120,.300),vec3(.050,.330,.560),smoothstep(-.6,.7,n1+.4*n2));
  col+=vec3(.05,.46,.36)*smoothstep(.12,.62,au)+vec3(.34,.12,.52)*smoothstep(.10,.60,-au);
  // zamrzlé bonbony: kotoučky s bílou spirálou a menší kuličky
  { vec2 c=(q+slip*1.15)/2.9, id=floor(c), f=(fract(c)-.5)*2.9; float r=vzR(id+2.3); f+=(vec2(vzR(id+7.7),vzR(id+11.1))-.5)*1.3;
    if(r<.55){ float R=.30+.24*vzR(id+19.), d=length(f), a=atan(f.y,f.x), e=max(fw*1.2,.03), disk=1.-smoothstep(R-e,R+e,d), spin=smoothstep(-.25,.25,sin(a*3.+d*13./R*.55+r*40.));
      vec3 k=plSweet(vzR(id+3.9)); k=mix(k,vec3(.95),spin*step(.26,r)*.75); col=mix(col,k*(.50+.30*smoothstep(R,0.,length(f-vec2(-.1,.1)))),disk*.80*mid); col+=k*.10*exp(-max(d-R,0.)*3.5)*mid*(1.-disk); } }
  // spodní patro prasklin a bubliny
  { vec2 e=plCrack((q+slip*.75)/4.6+9.); float d=e.x*4.6; col+=vec3(.10,.24,.30)*(1.-smoothstep(.02,.34,d))*mid; }
  { vec2 c=(q+slip*.45)/.62, id=floor(c), f=(fract(c)-.5)*.62; float r=vzR(id+51.), R=.03+.07*vzR(id+3.); if(r<.30*smoothstep(-.1,.5,vzV(q*.23))) col+=vec3(.30,.42,.46)*(smoothstep(R+.02,R,length(f))-.7*smoothstep(R,R-.03,length(f)))*near; }
  // horní praskliny s bílou hranou, za kterou je vidět lom do hloubky
  vec2 e=plCrack(q/5.4+vec2(vzV(q*.4),vzV(q*.4+8.))*.05); float d=e.x*5.4, line=1.-smoothstep(.02,.05+fw*.8,d), wall=1.-smoothstep(0.,.55,d);
  col*=.90+.22*e.y; col+=vec3(.16,.34,.42)*wall*wall*.55; col=mix(col,vec3(.80,.94,1.),line*.85*mid);
  // jinovatka a škrábance od kol
  float fr=smoothstep(.15,.75,vzV(q*.19+2.)+.45*vzV(q*.7)+.25*vzV(q*2.6)); vec2 t=mat2(.82,.57,-.57,.82)*q; float sc=smoothstep(.93,1.,sin((t.x+.7*vzV(t*.12))*2.6+4.*vzV(vec2(t.y*.05,t.x*.4))))*smoothstep(0.,.5,vzV(t*vec2(.5,.09)));
  col=mix(col,vec3(.66,.86,.96),fr*.42+sc*.22*near);
  K=col*1.75; H=-.020*line*near+.004*fr*vzV(q*7.)*near; G=1.-.55*fr;`;
const CREAM = `
  float fw=max(fwidth(vPole.x),fwidth(vPole.z)), near=1.-smoothstep(.06,.26,fw), mid=1.-smoothstep(.30,1.25,fw);
  // stříkané růžice: spirálové žebro od středu k okraji, mezi růžicemi hluboká spára
  vec2 s=q/2.5; vec2 r2=vec2(1.,1.7320508), hh=r2*.5, A=mod(s,r2)-hh, B=mod(s-hh,r2)-hh, g=dot(A,A)<dot(B,B)?A:B, id=floor((s-g)*2.+.5); float v=vzR(id), rr=length(g)*2., a=atan(g.y,g.x);
  float wob=.05*sin(a*3.+v*30.), body=1.-smoothstep(.55,1.06,rr+wob), arm=a*6.+rr*9.*(v<.5?1.:-1.)+v*6.28, rib=.5+.5*cos(arm), groove=pow(1.-rib,3.)*smoothstep(.10,.32,rr), eye0=1.-smoothstep(.06,.20,rr);
  vec3 cream=mix(vec3(.98,.88,.80),vec3(1.,.70,.76),step(.72,v)*.75+.16*vzV(q*.13)); cream*=1.+.05*vzV(q*.6);
  K=mix(cream*vec3(.93,.80,.80),cream,body); K*=1.-(.30*groove*body+.22*(1.-body)*(1.-smoothstep(.9,1.2,rr)))*mid; K+=.12*pow(rib,4.)*body*mid; K*=1.13;
  H=(.085*body*sqrt(max(0.,1.-rr*rr*.55))+.035*rib*body-.012*eye0)*mid; G=.18;
  // malinový sirup teče ve stužkách přes růžice
  float syr=abs(vzV(q*vec2(.115,.115)+vzV(q*.31)*.35)), wet=1.-smoothstep(.055,.085+fw*.03,syr), rim=smoothstep(.05,.075,syr)*wet;
  K=mix(K,vec3(.58,.018,.090)*(1.+.5*rim),wet*.90); H=mix(H,.030+.35*H,wet); G=mix(G,1.,wet);
  // barevný posyp: krátké tyčinky
  { vec2 c=q/.54, i2=floor(c), f=(fract(c)-.5)*.54; float r=vzR(i2+17.), an=r*40.; f+=(vec2(vzR(i2+1.),vzR(i2+9.))-.5)*.26; f=mat2(cos(an),sin(an),-sin(an),cos(an))*f; float dd=length(vec2(max(abs(f.x)-.070,0.),f.y));
    if(r<.42){ float on=(1.-smoothstep(.024,.030+fw*.6,dd))*near; K=mix(K,plSweet(vzR(i2+23.))*1.05,on); H+=.020*on; K*=1.-.22*near*(1.-on)*(1.-smoothstep(.02,.07,dd)); } }`;

// kind: 'ice' | 'cream'; time = společný čas trati ({ value })
export function dressGlaze(mat, kind, id, quality, time) {
  const A = ATM[id]; if (!A || (kind !== 'ice' && kind !== 'cream')) return mat;
  const low = quality === 'low', ice = kind === 'ice', col = (h) => new THREE.Color(h), compile = mat.onBeforeCompile, key = mat.customProgramCacheKey(), sun = new THREE.Vector3(...(A.direction || [.5, .55, .3])).normalize();
  mat.map = null;
  mat.customProgramCacheKey = () => key + '|poleva-2-' + kind + low;
  mat.onBeforeCompile = function (s, r) {
    compile.call(this, s, r);
    Object.assign(s.uniforms, { plTime: time, plHorizon: { value: col(A.horizon) }, plZenith: { value: col(A.zenith) }, plGlow: { value: col(A.glow) }, plSun: { value: sun } });
    s.vertexShader = 'varying vec3 vPole;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPole=(modelMatrix*vec4(position,1.)).xyz;');
    const body = `float plGloss=0.; { vec2 q=vPole.xz; vec3 K=vec3(1.); float H=0.,G=0.; ${ice ? ICE : CREAM}
      diffuseColor.rgb=K; plGloss=G;
      #if defined(SF_ICE) || defined(SF_CREAM)
        sfSurface.height=H*1.15; sfSurface.spec=mix(.04,.20,G); sfSurface.power=mix(24.,120.,G); sfSurface.coat*=.4; sfSurface.sparkle*=.5;
      #endif
    }`;
    const shine = low ? '' : `{ vec3 N=normalize((vec4(normal,0.)*viewMatrix).xyz), E=normalize(cameraPosition-vPole); if(dot(N,E)<0.) N=-N; vec3 R=reflect(-E,N); float nv=1.-clamp(dot(N,E),0.,1.), fr=.04+.66*nv*nv*nv*nv;
      vec3 sky=mix(plHorizon,plZenith,smoothstep(.02,.62,max(R.y,0.))); sky+=vec3(.22)*smoothstep(.15,.6,vzV(R.xz/max(.12,R.y)*1.3)); sky=mix(sky,plGlow*1.3,.7*pow(max(dot(R,plSun),0.),18.));
      outgoingLight=mix(outgoingLight,sky,clamp(fr*plGloss,0.,.72)); }`;
    s.fragmentShader = HEAD + s.fragmentShader
      .replace('outgoingLight*=sfIceDeep;', '').replace('outgoingLight+=mix(vec3(.035,.075,.16),vec3(.44,.67,.78),sfSkyPatch)*(.17+.52*sfFresnel);', '').replace('outgoingLight+=vec3(.12,.21,.23)*smoothstep(.59,.98,sfPocket);', '')
      .replace('#include <normal_fragment_begin>', body + '\n#include <normal_fragment_begin>').replace('#include <opaque_fragment>', shine + '\n#include <opaque_fragment>');
  };
  return mat;
}
