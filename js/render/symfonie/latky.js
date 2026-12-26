// Půlnoční symfonie: látky nástrojů – čokoládový lak, zlato, houslové dřevo, papír s notami, žárovky.
import * as T from 'three';
import { BUMP } from '../velryba/povrchy.js';
const HUE = `vec3 tone(float h){ vec3 c=.5+.5*cos(6.28318*(h+vec3(0.,.36,.64))); return c*c*(1.5-.5*c); }\n`;
const FADE = '(1.-smoothstep(.05,.5,fwidth(vPos.x)+fwidth(vPos.y)+fwidth(vPos.z)))';
// ostrý odraz oblohy a záře pro leštěné plochy; k = síla
const MIRROR = (k) => `{ vec3 rn=worldN(normal), rv=normalize(cameraPosition-vPos), rr=reflect(-rv,rn); float up=smoothstep(-.12,.10,rr.y), rf=.10+.90*pow(1.-max(0.,dot(rv,rn)),3.5); rr.y=abs(rr.y); outgoingLight+=(aurora(rr,.4)*.9+skyBase(rr)*.9)*mix(.35,1.,up)*rf*${k}; }`;

export function buildFabrics(kit) {
  const { patch, make, low, tex, mats } = kit, g = tex['c-mosaz'] || null, G = g && !low, Gp = G ? 'uniform sampler2D uGrain; float gr3(vec3 p,vec3 n,float s){ n=abs(n); return (n.y>n.x&&n.y>n.z?texture2D(uGrain,p.xz*s):n.x>n.z?texture2D(uGrain,p.zy*s):texture2D(uGrain,p.xy*s)).r; }\n' : 'float gr3(vec3 p,vec3 n,float s){ return .6; }\n', Gu = G ? { uGrain: { value: g } } : {};
  const fN = 'vec3 fN=normalize(cross(dFdx(vPos),dFdy(vPos)));';
  // lak: hořká čokoláda s hlubokým leskem; barva vrcholu ji ladí (piano, metronom, podstavce)
  mats.lak = patch(make({ vertexColors: true, roughness: 0.1, envMapIntensity: 1.15 }), 'lak', { uniforms: Gu, pars: Gp, color: `${fN} float gv=gr3(vPos,fN,.05); diffuseColor.rgb*=.72+.46*gv; float swirl=sN(vPos.xy*.16+vPos.zz*.11)+.5*sN(vPos.zy*.5+vPos.xx*.3); diffuseColor.rgb*=.80+.28*swirl;`, surf: low ? '' : 'roughnessFactor=.07+.10*gv;', glow: low ? '' : MIRROR('.40*(.35+1.1*gv*gv)') });
  mats.zlato = patch(make({ vertexColors: true, metalness: low ? 0 : 1, roughness: 0.24, envMapIntensity: 1.25 }), 'zlato', { uniforms: Gu, pars: Gp, color: `${fN} float gv=gr3(vPos,fN,.09); diffuseColor.rgb*=vec3(1.,.68,.27)*(.74+.42*gv);`, surf: low ? '' : 'roughnessFactor=.14+.30*(1.-gv);', glow: `outgoingLight+=diffuseColor.rgb*vec3(.20,.13,.07); ${low ? '' : MIRROR('.42*vec3(1.,.78,.45)')}` });
  // dřevo: karamelový lak, plamínky javoru napříč a léta podél; uv = (podél, napříč) v metrech
  const WOOD = `float along=vTex.x, ac=vTex.y; float yr=sN(vec2(along*.045+sN(vec2(along*.02,ac*.2))*2.,ac*1.7))*.55+mix(.5,sN(vec2(along*.11,ac*5.2)),1.-smoothstep(.04,.18,fwidth(ac)))*.30+mix(.5,sN(vec2(along*.7,ac*17.)),1.-smoothstep(.01,.05,fwidth(ac)))*.15; float flame=.5+.5*sin(along*1.55+2.2*sN(vec2(along*.22,ac*.33))+.5*sin(ac*.35)); flame*=smoothstep(.2,.8,sN(vec2(along*.10,ac*.12)+4.)+.25);`;
  mats.drevo = patch(make({ vertexColors: true, roughness: 0.2, envMapIntensity: 1 }), 'drevo', { color: `${WOOD} diffuseColor.rgb*=mix(vec3(.42,.105,.022),vec3(.95,.40,.10),yr*.72+flame*.34);`, surf: low ? '' : 'roughnessFactor=.13+.14*yr;', glow: low ? '' : MIRROR('.42') });
  // vrchní deska houslí: totéž dřevo, vykládaný lem u kraje a výřezy ve tvaru f se světlem uvnitř; vObj.z = místo napříč, vTex.y = 1 u kraje
  mats.deska = patch(make({ vertexColors: true, roughness: 0.18, envMapIntensity: 0.55 }), 'deska', { pars: BUMP + 'float hh=0.; vec3 inG=vec3(0.); float open_=0.;\n' + 'float fHole(vec2 p){ float y=clamp(p.y,-7.,7.); float x=1.7*sin(y*.36); float w=.62*(1.-.55*abs(y)/7.); float b=abs(p.x-x)-w; if(abs(p.y)>7.)b=length(p-vec2(x,y))-w; float e=min(length(p-vec2(1.0,8.2))-1.05,length(p-vec2(-1.0,-8.2))-1.3); return min(b,e); }\n', color: `
      float along=vPos.x, ac=vPos.z; float yr=sN(vec2(along*.03,ac*2.1))*.6+sN(vec2(along*.09,ac*6.5))*.28+sN(vec2(along*.6,ac*19.))*.12, flame=sN(vec2(along*.06,ac*.09)+2.); vec3 wood=mix(vec3(.34,.075,.012),vec3(.82,.30,.055),yr*.75+flame*.35);
      float e=vTex.y; wood*=mix(1.,.50,smoothstep(.55,1.,e)*.8); float pur=smoothstep(.006,.002,abs(e-.935))+smoothstep(.006,.002,abs(e-.955)); wood=mix(wood,vec3(.05,.02,.02),min(1.,pur));
      vec2 q=vec2(abs(ac+24.)-12.2,(along+33.)); float f=fHole(vec2(q.x,q.y)), aa=max(.02,fwidth(f)); float hole=smoothstep(aa,-aa,f), lip=smoothstep(.42,.20,f)*(1.-hole); wood=mix(wood,vec3(.98,.66,.26),lip*.75); inG=vec3(1.,.38,.08)*hole*(.28+.75*uBeat)*(.5+.5*smoothstep(-.8,.0,f)); wood=mix(wood,vec3(.03,.01,.01),hole); open_=hole; hh=-.10*hole+yr*.012; diffuseColor.rgb=wood;`,
    norm: `normal=bumpN(normal,vViewPosition,hh*${FADE},1.);`, glow: 'outgoingLight+=inG;' + (low ? '' : MIRROR('.30*(1.-open_)')) });
  // papír: smetanová oplatka s osnovou; noty se rozsvěcují zleva doprava
  mats.papir = patch(make({ vertexColors: true, roughness: 0.7 }), 'papir', { pars: HUE + 'vec3 nG=vec3(0.);\n', color: `
      vec2 u=vTex; float aa=fwidth(u.y)*1.2, row=floor(u.y*7.), y=fract(u.y*7.); vec3 c=vec3(1.,.90,.74)*(.90+.12*sN(u*vec2(60.,90.))); float m=step(.05,u.x)*step(u.x,.95)*step(.5,row)*step(row,5.5); float l=(y-.3)/.4*4.; float ln=smoothstep(.10+aa*70.,.02,abs(fract(l+.5)-.5))*step(-.3,l)*step(l,4.3); c=mix(c,vec3(.20,.08,.10),ln*m*.85);
      float n=floor(u.x*22.), id=sH(vec2(n,row)), px=(fract(u.x*22.)-.5)*2.2, py=l-floor(id*8.)*.5; float hd=smoothstep(1.,.75,length(vec2(px*.9+py*.25,py*1.05-px*.2)/vec2(.62,.50))), st=smoothstep(.12,.05,abs(px-.52))*step(0.,py)*step(py,2.6); float nt=max(hd,st)*m*step(.2,id); c=mix(c,vec3(.13,.05,.08),nt); float ph=fract((u.x+5.-row)*.5-uSong*.125); nG=tone(id)*hd*m*step(.2,id)*exp(-ph*7.)*1.6+vec3(1.,.82,.58)*.20; diffuseColor.rgb*=c;`, glow: 'outgoingLight+=diffuseColor.rgb*nG+nG*.25*step(.4,nG.r);' });
  // cukrové hůlky (zábradlí, píšťaly): šroubovice s perletí; světlo běží podél v rytmu
  mats.cane = patch(make({ vertexColors: true, roughness: 0.16, envMapIntensity: 1 }), 'cane', { color: `float cw=vTex.x*.22+vTex.y, stripe=band(cw,.46)+band(cw+.5,.07)*.8; vec3 base=vec3(.80,.70,.62); diffuseColor.rgb=mix(base,diffuseColor.rgb,min(1.,stripe)); float run_=exp(-fract(vTex.x/32.-uSong*.5)*5.); diffuseColor.rgb*=.92+.08*sin(cw*60.);`, glow: `outgoingLight+=diffuseColor.rgb*(.16+.50*run_); ${low ? '' : MIRROR('.30')}` });
  mats.matte = patch(make({ vertexColors: true, roughness: 0.62, envMapIntensity: 0.6 }), 'matte', { uniforms: Gu, pars: Gp, color: `${fN} float gv=gr3(vPos,fN,.11); diffuseColor.rgb*=.70+.48*gv;`, glow: 'outgoingLight+=diffuseColor.rgb*.05;' });
  mats.spodek = patch(make({ vertexColors: false, roughness: 0.3, envMapIntensity: 0.9 }), 'spodek', { uniforms: Gu, pars: Gp, color: `${fN} float gv=gr3(vPos,fN,.07); diffuseColor.rgb=vec3(.115,.045,.040)*(.6+.7*gv);`, glow: low ? '' : MIRROR('.35') });
  mats.gloss = patch(make({ vertexColors: true, roughness: 0.18, envMapIntensity: 1 }), 'gloss', { uniforms: Gu, pars: Gp, color: `${fN} float gv=gr3(vPos,fN,.13); diffuseColor.rgb*=.78+.34*gv;`, glow: `outgoingLight+=diffuseColor.rgb*.08; ${low ? '' : MIRROR('.30')}` });
  // žárovky a světýlka: svítí barvou, zapínají se v běžící vlně
  mats.svetlo = patch(new T.MeshBasicMaterial({ vertexColors: true }), 'svetlo', { raw: true, color: 'float tw=exp(-fract((vPos.x+vPos.z)*.031-uSong*.5)*3.2); vec3 vv=normalize(cameraPosition-vPos), vn=normalize(cross(dFdx(vPos),dFdy(vPos))); diffuseColor.rgb*=(.75+1.1*tw)*(.72+.5*max(0.,dot(vv,vn)));' });
  for (const [k, m] of Object.entries(mats)) if (!m.name) m.name = 'symfonie/' + k;
  return { HUE, MIRROR, FADE };
}
