// Půlnoční symfonie: povrchy. Jeden materiál kreslí celou trať podle polohy s (metry) a bočního podílu (−1 vlevo až 1 vpravo):
// klaviatura, točící se deska, dno tuby, hmatník se strunami, blány bubnů a mezi nimi notová osnova. Xylofon má vlastní materiál.
import * as T from 'three';
import { BUMP } from '../velryba/povrchy.js';
import { laneState } from '../../sim/velryba.js';
import { drumPhase, SPIN, PULSE_T, PULSE_V, PULSE_R } from '../../sim/symfonie.js';

export const KEYS = 64, KEY = 2.36;   // počet pamatovaných kláves a šířka jedné bílé klávesy (m)
// barva tónu 0–1
const HUE = `vec3 tone(float h){ vec3 c=.5+.5*cos(6.28318*(h+vec3(0.,.36,.64))); return c*c*(1.5-.5*c); }\n`;
// čokoládová deska: drážky, sektorový lesk, vtlačené vzory a barevný duhový odlesk; p = místo vůči středu, a = natočení
export const RECORD = `uniform float uSpin;
  vec3 recordCol(vec2 p,out float rh){ float r=length(p), a=atan(p.y,p.x)-uSpin, lod=1.-smoothstep(.03,.22,fwidth(r)*5.); float groove=sin(r*34.)*lod, track_=smoothstep(.42,.5,abs(fract(r/5.6)-.5)); rh=groove*.0022*(1.-track_);
    vec3 c=mix(vec3(.034,.013,.010),vec3(.078,.032,.020),.5+.5*groove*(1.-track_)); c=mix(c,vec3(.030,.012,.010),track_);
    float wob=sN(vec2(a*9.,r*.8)), shine=pow(.5+.5*cos((atan(p.y,p.x)-.9)*2.),18.)+.5*pow(.5+.5*cos((atan(p.y,p.x)-2.3)*2.),30.); c+=vec3(.42,.24,.15)*shine*(.28+.3*wob)*(1.-track_*.7);
    c+=(.5+.5*cos(6.28*(r*.16+vec3(0.,.33,.67))+a*2.))*shine*.10; float dot_=smoothstep(.55,.40,length(vec2(fract(a*24./6.28318)-.5,(r-46.3)*.9))); c=mix(c,vec3(.95,.62,.20),dot_*.9); return c; }\n`;

export function buildSurfaces(kit, U) {
  const { patch, make, low, tex, mats, track } = kit, D = track.def.symfonie, S = D.marks, m = track.main, f = (x) => (x < 0 ? '(' + x.toFixed(3) + ')' : x.toFixed(3));
  const hw = new Float32Array(1024); for (let i = 0; i < 1024; i++) hw[i] = m.hw[m.index((i + 0.5) / 1024 * m.len)]; const uHw = new T.DataTexture(hw, 1024, 1, T.RedFormat, T.FloatType); uHw.magFilter = uHw.minFilter = T.NearestFilter; uHw.needsUpdate = true;
  // kdy byla která klávesa (řádek 0) a dřevěná deska xylofonu (řádek 1) naposledy stisknutá
  const press = new Float32Array(KEYS * 2).fill(-99), uPress = new T.DataTexture(press, KEYS, 2, T.RedFormat, T.FloatType); uPress.magFilter = uPress.minFilter = T.NearestFilter; uPress.needsUpdate = true;
  const uSpin = { value: 0 }, uLane = { value: [new T.Vector4(), new T.Vector4()] }, uDrum = { value: [0, 0, 0] }, uPulse = { value: 0 }, grain = tex['c-mosaz'] || null, crystal = tex['c-krystal'] || null;
  const detail = `uniform sampler2D uGrain; uniform sampler2D uCrys;\n`, common = { uPress: { value: uPress }, uSpin, uDrum, uPulse, uLane, uGrain: { value: grain }, uCrys: { value: crystal } }, tx = !!grain && !!crystal && !low;
  const B = D.belts, first = m.len - S.klavir;   // klávesy se počítají od začátku klaviatury před startem
  const drums = D.drums.map((d, i) => `dr=length(vPos.xz-vec2(${f(d.x)},${f(d.z)})); if(dr<18.2){ drum=dr; hit=uDrum[${i}]; }`).join(' ');
  const recordAt = `length(vPos.xz-vec2(${f(D.record.x)},${f(D.record.z)}))`;
  mats.road = patch(make({ vertexColors: true, roughness: 0.34, envMapIntensity: 0.34 }), 'cesta', { uniforms: { ...common, uHw: { value: uHw } },
    pars: `uniform sampler2D uHw, uPress; uniform vec4 uLane[2]; uniform float uDrum[3]; uniform float uPulse; float rough=.34, hh=0.; vec3 glowC=vec3(0.);\n${detail}${BUMP}${HUE}${RECORD}
      // pruh právě rozsvíceného pásu: x = pruh, y = další, z = síla, w = varování
      vec2 lit(vec4 L,float d,float hw,float n,out float lane){ float w=(2.*hw-2.4)/n, x=d/w+n*.5; lane=floor(x); float in_=smoothstep(.0,.06,fract(x))*smoothstep(1.,.94,fract(x))*step(0.,x)*step(x,n); return vec2(step(abs(lane-L.x),.4)*L.z*in_,step(abs(lane-L.y),.4)*L.w*in_); }`,
    color: `
      float s=vTex.x, hx=s/${f(m.len)}*1024.-.5, hw=mix(texelFetch(uHw,ivec2(int(mod(floor(hx),1024.)),0),0).r,texelFetch(uHw,ivec2(int(mod(floor(hx)+1.,1024.)),0),0).r,fract(hx)), d=vTex.y*hw, aa=max(.012,fwidth(d)), as=max(.012,fwidth(s)), edge=hw-abs(d); vec3 col; rough=.34;
      float ks=s>${f(S.klavir)}?s-${f(S.klavir)}:s+${f(first)}, keyEnd=${f(first + S.klapky)}; float rec=${recordAt}; float drum=99., hit=0., dr; ${drums} float ln; vec2 L; if(drum<18.2&&s<1.01)edge=9.;   // samotná blána mimo silnici nemá krajnici
      if(drum>18.2&&ks<keyEnd&&(s>${f(S.klavir)}||s<${f(S.klapky)})){ // klaviatura: bílá čokoláda, hořké půltóny, stisknutá klávesa svítí svým tónem
        float k=floor(ks/${f(KEY)}), x=fract(ks/${f(KEY)}), o=mod(k,7.), t=texture2D(uPress,vec2((mod(k,${KEYS}.)+.5)/${KEYS}.,.25)).r, since=uSong-t, on=step(0.,since)*exp(-since*3.2), gap=min(x,1.-x)*${f(KEY)};
        float grainK=sN(vec2(s*9.,d*1.3))*.6+sN(vec2(s*31.,d*4.))*.4; col=vec3(.62,.50,.39)*(.92+.10*grainK)*mix(1.,.94,sN(vec2(k*7.,d*.2))); float line=smoothstep(.028-as,.045+as,gap); hh=-.02*(1.-smoothstep(0.,.13,gap)); col*=mix(.16,1.,line)*(.86+.14*smoothstep(0.,.5,gap)); rough=.20;
        float bk=x<.5?k-1.:k, bo=mod(bk+7.,7.), bx=abs((x<.5?x:x-1.))*${f(KEY)}; bool has=!(bo>1.5&&bo<2.5||bo>5.5); float bw=.66, bt=texture2D(uPress,vec2((mod(bk+1.,${KEYS}.)+.5)/${KEYS}.,.25)).r, black=has?smoothstep(bw+as,bw-as,bx)*smoothstep(1.2+aa,1.2-aa,d):0.;
        float inner=smoothstep(bw-.02,bw-.20,bx)*smoothstep(1.2,.7,d); col*=1.-.55*(has?smoothstep(bw+.45,bw,bx)*smoothstep(1.7,1.2,d)*(1.-black):0.); col=mix(col,mix(vec3(.10,.045,.032),vec3(.040,.017,.014),inner)*(.8+.5*grainK),black); hh+=.03*black*inner; hh*=1.-smoothstep(.012,.045,max(as,aa)); rough=mix(rough,.13,black);
        vec3 tn=tone(k/14.); glowC+=tn*on*(1.-black)*(.62*smoothstep(0.,.5,gap)+.10); L=lit(uLane[0],d,hw,3.,ln); float chev=smoothstep(.36,.46,abs(fract(s/4.7-abs(fract((d+30.*2.)/((2.*hw-2.4)/3.)-.0)-.5)*.55-uSong*4.)-.5));
        glowC+=(L.x*(.30+.75*chev)+L.y*.30*(.5+.5*sin(uSong*25.)))*mix(vec3(1.,.46,.14),vec3(1.,.24,.62),ln*.5)*(1.-.75*black); }
      else if(drum<18.15){ // blána bubnu: napnutá kůže z karamelové oplatky, po úderu se šíří kruh
        float ang=atan(vPos.z,vPos.x); float fib=sN(vPos.xz*2.2)*.5+sN(vPos.xz*7.)*.3+sN(vPos.xz*23.)*.2; col=mix(vec3(.50,.31,.17),vec3(.68,.49,.32),fib)*(1.-.30*smoothstep(11.,18.,drum)); float ring=smoothstep(.16+aa,.10,abs(drum-9.))+smoothstep(.10+aa,.05,abs(drum-9.6)); col=mix(col,vec3(.72,.10,.16),min(1.,ring)); col=mix(col,vec3(.72,.10,.16),smoothstep(3.1+aa,3.1-aa,drum)*(.75+.25*fib)); col=mix(col,vec3(.98,.78,.36),smoothstep(.12+aa,.06,abs(drum-3.3)));
        float w=hit*30., e=exp(-hit*2.6); hh=.05*e*sin((drum-w)*1.4)*smoothstep(7.,0.,abs(drum-w)); glowC+=vec3(1.,.50,.18)*exp(-pow((drum-w)*.42,2.))*e*1.2+vec3(1.,.34,.22)*e*.18; float soon=smoothstep(1.35,2.,hit); glowC+=vec3(1.,.62,.22)*soon*smoothstep(.7,.0,abs(drum-mix(17.,4.,soon)))*.9; rough=.5; }
      else if(s>${f(S.deska - 14)}&&s<${f(S.pryc + 16)}&&rec<47.6){ // gramofonová deska
        col=recordCol(vPos.xz-vec2(${f(D.record.x)},${f(D.record.z)}),hh); rough=.17; float a=atan(vPos.z-${f(D.record.z)},vPos.x-${f(D.record.x)}), out_=smoothstep(36.,46.,rec); glowC+=vec3(1.,.50,.16)*out_*smoothstep(.40,.47,abs(fract(a*7.-uSong*1.9+rec*.10)-.5))*.55*smoothstep(46.4,45.,rec); }
      else if(s>${f(D.tube[0])}&&s<${f(D.tube[1])}){ // dno tuby: leštěná mosaz s prolisy, po ní běží tlaková vlna
        float x=s-${f(D.tube[0])}, br=sN(vec2(s*.9,d*22.))*.6+sN(vec2(s*3.,d*60.))*.4, seam=smoothstep(.06,.02,abs(fract(s/6.)-.5)*6.-2.9+.0); col=vec3(.36,.18,.045)*(.72+.45*br); float plate=smoothstep(.10,.04,abs(fract(s/6.)-.5)*6.); col=mix(col,vec3(.30,.13,.04),plate); vec2 rv=vec2(fract(s/6.)-.62,abs(d)-hw+1.6); rv.x*=6.; float niet=smoothstep(.30+aa+as,.22,length(rv)); col=mix(col,vec3(.72,.42,.13),niet*.7); hh=.04*niet*(1.-smoothstep(.012,.045,max(as,aa))); rough=.24;
        float w=mod(x-uPulse+${f(PULSE_T * PULSE_V)}*.5,${f(PULSE_T * PULSE_V)})-${f(PULSE_T * PULSE_V / 2)}; glowC+=vec3(1.,.55,.14)*(smoothstep(${f(PULSE_R)},0.,abs(w))*1.15+.5*exp(min(0.,w)*.10)*step(w,0.)); }
      else if(s>${f(D.strings[0] - 2)}&&s<${f(D.strings[1] + 12)}){ // hmatník: hořká čokoláda, zlaté pražce a čtyři struny; hrající struna kmitá a svítí
        float wood=sN(vec2(s*.35,d*5.))*.55+sN(vec2(s*1.6,d*19.))*.3+sN(vec2(s*6.,d*52.))*.15; col=mix(vec3(.034,.013,.011),vec3(.100,.042,.026),wood*wood*1.3); rough=.22; float fr=abs(fract((s-${f(D.strings[0])})/9.2)-.5)*9.2; fr=4.6-fr; col=mix(col,vec3(.98,.70,.28),smoothstep(.13+as,.07,fr)*step(1.,edge)); hh=.05*smoothstep(.16,.05,fr);
        float mk=length(vec2(fract((s-${f(D.strings[0])})/18.4)*18.4-4.6,d)); col=mix(col,vec3(.95,.88,.80)*(.8+.2*sN(vPos.xz*3.)),smoothstep(.62+aa,.56,mk)); L=lit(uLane[1],d,hw,4.,ln); float lw=(2.*hw-2.4)/4., c=(ln-1.5)*lw, amp=L.x*.34*sin(uSong*31.)*sin((s-${f(D.strings[0])})*.42), th=.085+.028*(3.-ln), st=smoothstep(th+aa,th-aa*.3,abs(d-c-amp))*step(abs(ln-1.5),1.6);
        col=mix(col,mix(vec3(.96,.80,.50),vec3(.92,.90,.95),ln/3.)*(.7+.3*sin(s*40.)*exp(-as*20.)),st); vec3 sc=tone(.05+ln*.22); glowC+=sc*(L.x*(.42+.42*smoothstep(.36,.46,abs(fract(s/5.-abs(d-c)/lw*.5-uSong*3.6)-.5))+1.2*st)+L.y*.32*(.5+.5*sin(uSong*25.))); }
      else { // notová osnova: půlnoční poleva s jemnou krupicí, pět zlatých linek a noty, které se rozsvěcejí v taktu
        float n1=sN(vPos.xz*.7)*.5+sN(vPos.xz*3.1)*.3+sN(vPos.xz*11.)*.2; col=mix(vec3(.026,.014,.066),vec3(.062,.030,.118),n1); ${tx ? 'float cr=texture2D(uCrys,vPos.xz*.16).r; col*=mix(1.,.62+.62*cr,1.-smoothstep(.02,.10,aa)); hh=.006*cr;' : ''} rough=.30+.25*n1; float sw=.28*sin(s*.09), ld=d-sw*2., li=(ld)/1.75, line=abs(fract(li+.5)-.5)*1.75, inS=step(abs(ld),4.4); float gl=smoothstep(.075+aa,.03,line)*inS; vec3 gold=vec3(1.,.70,.27); col=mix(col,gold*.9,gl); glowC+=gold*gl*(.22+.30*uBeat);
        float bar=abs(mod(s,26.)-13.); bar=smoothstep(.10+as,.05,abs(bar-12.9))*step(abs(ld),3.55); col=mix(col,gold,bar); glowC+=gold*bar*.25;
        float cell=floor(s/6.5), nx=(fract(s/6.5)-.5)*6.5, r1=sH(vec2(cell,3.)), pos=(floor(r1*7.)-3.)*.875+sw*2.; vec2 q=vec2(nx,d-pos); q=vec2(q.x*.94+q.y*.34,-q.x*.34+q.y*.94); float head=smoothstep(1.,1.-6.*aa,length(q/vec2(.95,.66))), stem=smoothstep(.10+as,.05,abs(nx-.82))*step(abs(d-pos-1.7),1.75), flag=sH(vec2(cell,8.))>.5?smoothstep(.16+aa,.08,abs(d-pos-3.4+(nx-.82)*.55))*step(.82,nx)*step(nx,2.):0.; float nt=max(head,max(stem,flag))*step(.14,sH(vec2(cell,5.)));
        float ph=fract(cell*.25-uSong*.5), fl=exp(-ph*3.4); vec3 nc=tone(r1*.9); col=mix(col,vec3(1.,.86,.62),nt); glowC+=nc*nt*(.18+1.35*fl)+nc*fl*.16*exp(-dot(q,q)*.13); }
      { // krajnice: zlatý lem a žárovky, jejichž světlo běží podél trati v rytmu
        float rim=smoothstep(.62+aa,.55,edge); col=mix(col,vec3(.86,.55,.18),rim*.85); float bp=(fract(s/4.)-.5)*4., run_=exp(-fract(s/32.-uSong*.5)*4.); vec3 bc=mix(vec3(1.,.55,.20),vec3(1.,.28,.55),step(.5,fract(s/8.))); float r2=bp*bp+(edge-.25)*(edge-.25); glowC+=bc*(exp(-r2*.42)*(.16+.55*run_)); }
      diffuseColor.rgb=col;`,
    surf: low ? '' : 'roughnessFactor=rough;', norm: 'normal=bumpN(normal,vViewPosition,hh*(1.-smoothstep(.05,.45,fwidth(vPos.x)+fwidth(vPos.z))),1.);',
    glow: `outgoingLight+=glowC; ${low ? '' : `{ vec3 rn=worldN(normal), rv=normalize(cameraPosition-vPos), rr=reflect(-rv,rn); float rf=(.025+.36*pow(1.-max(0.,dot(rv,rn)),4.))*(1.-rough*1.15); rr.y=abs(rr.y); outgoingLight+=(aurora(rr,.35)*.80+skyBase(rr)*.7+vec3(1.,.82,.6)*pow(max(0.,dot(rr,uMoon)),90.)*1.3)*max(0.,rf); }`}` });
  // xylofon: lakované bonbonové desky s kovovým leskem, mezi nimi mezery; přejetá deska se rozsvítí
  mats.xylo = patch(make({ vertexColors: true, roughness: 0.2, envMapIntensity: 0.6 }), 'xylo', { uniforms: common, pars: `uniform sampler2D uPress; float hh=0.; vec3 glowC=vec3(0.);\n${detail}${BUMP}${HUE}`, color: `
      float s=vTex.x, d=vTex.y*4., k=floor(s/2.2), x=fract(s/2.2)*2.2, gap=min(x,2.2-x), as=max(.01,fwidth(s)), t=texture2D(uPress,vec2((mod(k,${KEYS}.)+.5)/${KEYS}.,.75)).r, on=step(0.,uSong-t)*exp(-(uSong-t)*2.); vec3 tn=tone(k/16.); float g=sN(vec2(s*2.,d*14.))*.6+sN(vec2(s*6.,d*46.))*.4;
      vec3 col=mix(tn,vec3(1.),.10)*(.62+.42*g); float bar=smoothstep(.10-as,.16+as,gap); hh=.07*smoothstep(.08,.30,gap); float pin=length(vec2(x-1.1,abs(d)-3.1)); col=mix(col,vec3(1.,.78,.36),smoothstep(.24,.18,pin)); hh+=.05*smoothstep(.24,.10,pin); col=mix(vec3(.025,.012,.030),col,bar); diffuseColor.rgb=col; glowC=tn*bar*(on*1.1+.10+.16*exp(-fract(k*.125-uSong*.5)*4.));`,
    norm: 'normal=bumpN(normal,vViewPosition,hh*(1.-smoothstep(.05,.45,fwidth(vPos.x)+fwidth(vPos.z))),1.);', glow: 'outgoingLight+=glowC;' });
  kit.roadMat = (r) => (r === m ? 'road' : 'xylo'); kit.along = 'd';
  return { uSpin, move(t, world) {
    uSpin.value = t * SPIN; uPulse.value = (t % PULSE_T) * PULSE_V; for (let i = 0; i < 3; i++) uDrum.value[i] = drumPhase(i, t);
    B.forEach((b, i) => { const q = laneState(b, t); uLane.value[i].set(q.lane, q.next, q.on, q.warning ? 1 : 0); });
    let ch = false; for (const k of world?.karts || []) if (k.ground) { const s = k.rib === 0 ? (k.ms > S.klavir ? k.ms - S.klavir : k.ms < S.klapky ? k.ms + first : -1) : -1; if (s >= 0) { press[Math.floor(s / KEY) % KEYS] = t; ch = true; } else if (k.rib > 0 && !track.ribs[k.rib].ramp) { const r = track.ribs[k.rib]; let b = 0, bd = 1e9; for (let i = 0; i < r.n; i++) { const e = (r.px[i] - k.x) ** 2 + (r.pz[i] - k.z) ** 2; if (e < bd) { bd = e; b = i; } } press[KEYS + Math.floor(r.s[b] / 2.2) % KEYS] = t; ch = true; } }
    if (ch) uPress.needsUpdate = true;
  } };
}
