// ---------- Povrchy silnic starších tratí ----------
// Každá trať má vlastní skládaný povrch: tabulku čokolády, plástev karamelu, linecké koláčky… Vzor se počítá v metrech
// napříč (vAcross) a podél silnice (vLane.y), takže sleduje zatáčky. Zadává výšku (nerovnosti ve světle), odstín a lesk;
// lesklá místa odrážejí oblohu trati. Jemné póry a drobky dodává povrch 'cookie' (surface.js).
import * as THREE from 'three';
import { ATM } from './atmosphere-data.js';

// barvy těsta: [běžný úsek, prodloužený úsek]; fine = podíl drobných pórů, gloss = nejvyšší odraz, pattern = GLSL
// a = vzdálenost od spáry (m), v = náhoda dlaždice; výsledek: H výška (m), J spára 0–1, G lesk 0–1, K násobek barvy, L vlastní světlo
const STYLES = {
  // hořká čokoláda, ve spárách žhne láva
  'cokoladova-sopka': { dough: [0x9a5b41, 0x84463a], fine: .35, gloss: .62, pattern: `
    vec2 c=vec2(2.7,2.1), g=q/c, id=floor(g), f=(fract(g)-.5)*c; float v=vzR(id);
    vec2 e=c*.5-abs(f); float a=min(e.x,e.y);
    H=.050*smoothstep(.02-w,.17+w,a)+.022*smoothstep(.34-w,.44+w,a)-.004*v; J=1.-smoothstep(.05,.05+w+.03,a);
    G=.55+.45*smoothstep(.40,.50,a); K=vec3(1.)*(.90+.16*v);
    float hot=smoothstep(.16,.60,sfN(q*.075+3.7)+.45*sfN(q*.27)), vein=1.-smoothstep(.012,.050+w,abs(a-.02+.035*sfN(q*2.6))); vein*=.07/(.07+w);
    L=(vec3(1.9,.62,.10)*vein*smoothstep(-.5,.5,sfN(q*1.3))+vec3(.75,.11,.01)*(1.-smoothstep(.0,.50,a)))*hot*(.78+.22*sin(vzTime*1.7+q.y*.4+v*3.)); K*=mix(vec3(1.),vec3(.42,.30,.32),J);` },
  // mléčná čokoláda s vlnkou krému
  'cokoladova-spirala': { dough: [0xb56a4c, 0xa9604f], fine: .4, gloss: .55, pattern: `
    vec2 c=vec2(2.3,3.1), g=q/c; g.y+=.5*mod(floor(g.x),2.); vec2 id=floor(g), f=(fract(g)-.5)*c; float v=vzR(id);
    vec2 e=c*.5-abs(f); float a=min(e.x,e.y);
    H=.048*smoothstep(.02-w,.18+w,a)+.014*smoothstep(.0,.05,cos((f.x+f.y)*7.)*.05+.02)*smoothstep(.36-w,.46+w,a)*fade; J=1.-smoothstep(.05,.05+w+.03,a);
    G=.5+.5*smoothstep(.2,.4,a); K=vec3(1.)*(.90+.18*v)*mix(vec3(1.),vec3(.50,.40,.42),J);` },
  // máslové sušenky s děrováním a zoubky
  'cokoladovy-kanon': { dough: [0xe7a65c, 0xdb9560], fine: .8, gloss: .20, pattern: `
    vec2 c=vec2(3.3,2.5), g=q/c; g.x+=.5*mod(floor(g.y),2.); vec2 id=floor(g), f=(fract(g)-.5)*c; float v=vzR(id);
    vec2 e=c*.5-abs(f); float tooth=.045*cos((e.x<e.y?f.y:f.x)*15.7)*fade, a=min(e.x,e.y)-.07+tooth;
    vec2 o=(fract(f/.55)-.5)*.55; float hole=(1.-smoothstep(.035,.060+w,length(o)))*step(.40,min(e.x,e.y))*fade;
    H=.046*smoothstep(-.01-w,.10+w,a)-.020*hole; J=1.-smoothstep(-.02,w+.02,a);
    G=.35+.3*v; K=mix(vec3(1.05,1.02,.98)*(.92+.15*v),vec3(.42,.30,.27),J)*(1.-.55*hole)*(1.-.18*(1.-smoothstep(.0,.42,a))*(1.-J));` },
  // perníkové kostky s cukrovou polevou ve spárách
  'pernikove-mestecko': { dough: [0xd08c4e, 0xc47a4a], fine: .75, gloss: .26, pattern: `
    vec2 c=vec2(1.55,1.12), g=q/c; g.x+=.5*mod(floor(g.y),2.); vec2 id=floor(g), f=(fract(g)-.5)*c; float v=vzR(id);
    vec2 e=abs(f)-c*.5+.27; float a=.21-(length(max(e,0.))+min(max(e.x,e.y),0.));
    H=.060*sqrt(clamp(a/.30,0.,1.)); J=1.-smoothstep(-.01,w+.03,a);
    G=.30+.35*v; K=mix(vec3(1.)*(.80+.36*v)*mix(vec3(1.),vec3(1.06,.95,.88),vzR(id+9.)),vec3(1.32,1.50,1.72),J*.80);` },
  // namrzlé cukrové šestiúhelníky
  'cukrova-hora': { dough: [0xc3cfe6, 0xa3c4ee], fine: .45, gloss: .55, pattern: `
    vec4 x=vzHex(q/1.75); float v=vzR(x.zw), a=x.x*1.75;
    H=.040*smoothstep(.02-w,.15+w,a)+.010*v; J=1.-smoothstep(.035,.035+w+.03,a);
    G=.35+.65*smoothstep(.25,.85,v); K=mix(vec3(.90,.95,1.0)+vec3(.15,.11,.06)*v,vec3(.66,.80,1.02),J);` },
  // prošívané polštáře z cukrové vaty
  'cukrova-vata': { dough: [0xf0bfd8, 0xd3b2f0], fine: .4, gloss: .30, pattern: `
    vec2 g=mat2(.7071,.7071,-.7071,.7071)*q/1.9, id=floor(g), f=fract(g)-.5; float v=vzR(id);
    vec2 e=.5-abs(f); float a=min(e.x,e.y)*1.9, puff=sqrt(clamp(e.x*4.,0.,1.)*clamp(e.y*4.,0.,1.));
    H=.110*puff; J=1.-smoothstep(.02,.02+w+.05,a);
    float knob=1.-smoothstep(.13,.16+w,length(.5-abs(f))*1.9);
    H+=.05*knob; G=.35+.5*puff*v+knob; K=(vec3(.95)+.09*puff)*mix(vec3(1.),vec3(.95,1.02,1.10),step(.5,v))*mix(vec3(1.),vec3(.74,.70,.84),J*(1.-knob)); K=mix(K,vec3(1.25,1.12,.80),knob*fade);` },
  // plástev s nateklým karamelem
  'karamelove-terasy': { dough: [0xe9a04c, 0xdd8d43], fine: .3, gloss: 1., pattern: `
    vec4 x=vzHex(q/1.55); float v=vzR(x.zw), a=x.x*1.55, wall=1.-smoothstep(.07,.13+w,a), full=smoothstep(.30,.75,v);
    H=.055*wall+.010*full*smoothstep(.16-w,.5+w,a); J=0.;
    G=mix(.35+.65*full,.22,wall); K=mix(mix(vec3(.80,.68,.56),vec3(1.12,.82,.40),full)*(.95+.10*v),vec3(1.10,1.09,1.02),wall); K*=1.-.20*(1.-smoothstep(.10,.30,a))*(1.-wall);` },
  // linecké koláčky s malinovou marmeládou
  'malinovy-motyl': { dough: [0xf0bb86, 0xee9f9a], fine: .6, gloss: .75, pattern: `
    vec2 p=q/2.9, r=vec2(1.,1.7320508), h=r*.5, A=mod(p,r)-h, B=mod(p-h,r)-h; bool one=dot(A,A)<dot(B,B); vec2 f=(one?A:B)*2.9, id=floor((p-(one?A:B))*2.+.5); float v=vzR(id);
    float l=length(f), an=atan(f.y,f.x), R=1.30+.055*cos(an*14.)*fade, a=R-l, jam=1.-smoothstep(.43,.46+w,l), ring=1.-smoothstep(.0,.09+w,abs(l-.52));
    H=.050*smoothstep(-.01-w,.13+w,a)-.020*jam+.014*ring*fade+.012*jam*(1.-l*l/.21); J=1.-smoothstep(-.02,.02+w,a);
    G=mix(.18,1.,jam); K=mix((vec3(1.05,1.03,1.02)*(.95+.10*v)),vec3(.80,.62,.60),J); K*=1.-.13*(1.-smoothstep(.0,.35,a))*(1.-J); K=mix(K,vec3(.86,.16,.22),jam); K+=.12*(1.-jam)*(1.-J)*smoothstep(.1,.5,sfN(q*2.3)+.2)*fade;` },
  // šachovnice z vanilkového a kakaového piškotu
  'piskotova-louka': { dough: [0xf0bd6d, 0xf4c878], fine: .9, gloss: .16, pattern: `
    vec2 c=vec2(2.5), g=q/c, id=floor(g), f=(fract(g)-.5)*c; float v=vzR(id), ch=mod(id.x+id.y,2.);
    vec2 e=c*.5-abs(f); float a=min(e.x,e.y);
    H=.040*smoothstep(.01-w,.20+w,a); J=1.-smoothstep(.045,.045+w+.03,a);
    G=.3; K=mix(vec3(1.06,1.03,.98),vec3(.86,.68,.60),ch)*(.95+.10*v); K=mix(K,vec3(1.12,.62,.58),J*.85);` },
  // mokrá dlažba z bonbonů
  'bonbonove-mesto': { dough: [0xd9a49c, 0xe6a3b6], fine: .3, gloss: .90, pattern: `
    vec2 c=vec2(1.15,1.95), g=q/c; g.y+=.5*mod(floor(g.x),2.); vec2 id=floor(g), f=(fract(g)-.5)*c; float v=vzR(id);
    vec2 e=abs(f)-c*.5+.30; float a=.25-(length(max(e,0.))+min(max(e.x,e.y),0.));
    H=.055*sqrt(clamp(a/.32,0.,1.)); J=1.-smoothstep(-.01,w+.03,a);
    G=.45+.55*vzR(id+5.); vec3 candy=v>.955?vec3(.55,1.15,1.35):v>.91?vec3(1.35,.62,.95):v>.87?vec3(1.35,1.10,.55):vec3(1.); K=mix(candy*(.80+.34*vzR(id+2.)),vec3(.44,.40,.56),J);` },
};
export const roadStyle = (id) => STYLES[id] || null;

export const NOISE = `
float vzR(vec2 p){ p=fract(p*vec2(.1031,.1130)+.071); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float vzV(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(vzR(i),vzR(i+vec2(1.,0.)),f.x),mix(vzR(i+vec2(0.,1.)),vzR(i+1.),f.x),f.y)*2.-1.; }
// šestiúhelníky: x = vzdálenost od hrany, zw = číslo buňky
vec4 vzHex(vec2 p){ vec2 r=vec2(1.,1.7320508), h=r*.5, A=mod(p,r)-h, B=mod(p-h,r)-h, g=dot(A,A)<dot(B,B)?A:B, b=abs(g); return vec4(.5-max(b.x,dot(b,vec2(.5,.8660254))),0.,floor((p-g)*2.+.5)); }
`;
const PARS = `varying float vAcross,vRoof; uniform float vzTime; uniform vec3 vzHorizon,vzZenith,vzGlow,vzSun,vzLamp;
${NOISE}#define sfN vzV
`;

// světlo klenby a běžící vlna na silnici v tunelu
const ROOF = `
      if(vRoof>.01){ float rW=exp(-mod(vzTime*34.-vLane.y,72.)*.11);
        outgoingLight+=vRoof*diffuseColor.rgb*vzLamp*(.10+.75*rW)*(1.-.45*abs(vLane.x)); }`;
// uTime = společný čas trati (objekt { value })
// lamp = barva světel v tunelu (atribut roof = 1 pod klenbou)
export function dressRoad(mat, id, quality, time, lamp = 0) {
  const st = STYLES[id]; if (!st) return;
  const low = quality === 'low', A = ATM[id], col = (h) => new THREE.Color(h), compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  const sun = new THREE.Vector3(...(A.direction || [.5, .55, .3])).normalize();
  mat.customProgramCacheKey = () => key + '|vzor-2-' + id;
  mat.onBeforeCompile = function (s, r) {
    compile.call(this, s, r);
    Object.assign(s.uniforms, { vzTime: time, vzHorizon: { value: col(A.horizon) }, vzZenith: { value: col(A.zenith) }, vzGlow: { value: col(A.glow) }, vzSun: { value: sun }, vzLamp: { value: col(lamp) } });
    s.vertexShader = 'attribute float across,roof; varying float vAcross,vRoof;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAcross=across; vRoof=roof;');
    const body = `
      float vzGloss=0.; vec3 vzLight=vec3(0.);
      if(vLane.z>.5){
        vec2 q=vec2(vAcross,vLane.y); float w=max(fwidth(q.x),fwidth(q.y)); w=min(w,.6)*.7;
        float fade=1.-smoothstep(.05,.30,w);   // jemná kresba mizí dřív, než by začala blikat
        float H=0.,J=0.,G=0.; vec3 K=vec3(1.),L=vec3(0.);
        { ${st.pattern} }
        float keep=1.-smoothstep(.16,.50,w); K=mix(vec3(1.),K,keep); L*=keep;
        // vyježděné stopy se lesknou víc, zbytek je místy matný od cukru
        float worn=exp(-pow((abs(vLane.x)-.36)*4.6,2.)), dull=vzV(q*vec2(.21,.085)+7.3);
        vzGloss=mix(.5,G,keep)*(.62+.38*worn+.30*dull); vzLight=L; diffuseColor.rgb*=K;
        #ifdef SF_COOKIE
          sfSurface.height=sfSurface.height*${st.fine.toFixed(2)}+H*1.15*(1.-smoothstep(.07,.30,w)); sfSurface.spec+=.20*vzGloss*${st.gloss.toFixed(2)}; sfSurface.power=mix(sfSurface.power,96.,clamp(vzGloss*${st.gloss.toFixed(2)},0.,1.));
        #endif
      }
`;
    const shine = low ? 'outgoingLight+=vzLight;' : `
      if(vLane.z>.5){
        vec3 vzN=normalize((vec4(normal,0.)*viewMatrix).xyz), vzE=normalize((vec4(normalize(vViewPosition),0.)*viewMatrix).xyz);
        if(dot(vzN,vzE)<0.) vzN=-vzN;
        vec3 vzRf=reflect(-vzE,vzN); float up=max(vzRf.y,0.), nv=1.-clamp(dot(vzN,vzE),0.,1.), fr=.05+.62*nv*nv*nv*nv;
        vec3 sky=mix(vzHorizon,vzZenith,smoothstep(.02,.62,up)); sky=mix(sky,vzGlow*1.25,.55*pow(max(dot(vzRf,vzSun),0.),14.));
        // ve stínu a pod střechou je odraz slabší
        float lit=dot(reflectedLight.directDiffuse,vec3(.3333))/max(.02,dot(diffuseColor.rgb,vec3(.3333)));
        outgoingLight=mix(outgoingLight,sky,clamp(fr*vzGloss*${st.gloss.toFixed(2)}*mix(.42,1.,smoothstep(.02,.26,lit)),0.,.8));
      }
      outgoingLight+=vzLight;` ;
    s.fragmentShader = PARS + s.fragmentShader.replace('#include <normal_fragment_begin>', body + '\n#include <normal_fragment_begin>').replace('#include <opaque_fragment>', shine + ROOF + '\n#include <opaque_fragment>');
  };
}
