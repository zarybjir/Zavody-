// Povrchy Limonádové velryby: silnice z lesklého piškotu s důlky a mosaznou lištou u okrajů, živá tkáň jazyka a hrdla.
// Souřadnice silnice (kit.along v cukrovar/road.js): uv.x = metry po trati, uv.y = vzdálenost od bližšího okraje.
export const BUMP = `vec3 bumpN(vec3 n,vec3 vp,float h,float k){ vec3 px=dFdx(-vp), py=dFdy(-vp), r1=cross(py,n), r2=cross(n,px); float det=dot(px,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*n-k*g+1e-9); }\n`;

// síť zlatých odlesků: rozdíl vzdáleností ke dvěma nejbližším pohyblivým bodům
const NET = `float net(vec2 p){ vec2 i=floor(p), f=fract(p); float a=9., b=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)), c=i+g, o=.5+.42*sin(uTime*.9+6.2832*vec2(h2(c),h2(c+17.))); float d=length(g+o-f); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return 1.-smoothstep(.0,.15,b-a); }\n`;

// Leštěná mosaz: místo jedné barvy odráží okolí – tmavý spodek, zlatý pás obzoru, světlou hladinu a slunce.
export const BRASS_GLSL = `
vec3 brassEnv(vec3 n,vec3 v,vec3 sun,float dusk){ vec3 r=reflect(-v,n); float h=r.y+.10*sin(r.x*5.+vPos.x*.12)+.07*sin(r.z*7.+vPos.z*.17), fr=pow(1.-abs(dot(n,v)),4.);
  vec3 c=mix(vec3(.045,.013,.004),vec3(.26,.085,.010),smoothstep(-.75,-.05,h)); c=mix(c,vec3(.88,.37,.045),smoothstep(-.08,.22,h)); c=mix(c,vec3(.20,.075,.013),smoothstep(.30,.52,h)); c=mix(c,vec3(.95,.52,.13),smoothstep(.62,.86,h));
  c*=1.-.28*dusk; c+=vec3(.02,.22,.32)*fr*.6; c+=vec3(1.4,1.05,.55)*pow(max(0.,dot(r,sun)),26.); return c; }`;
export function dressRoad(kit) {
  // spodek silnic: oplatka s mřížkou, zespodu ohřátá odrazem
  kit.mats.spodek = kit.patch(kit.make({ vertexColors: true, roughness: 0.6 }), 'spodek', { pars: BUMP, color: 'vec2 wq=vec2(vPos.x+vPos.z,vPos.x-vPos.z)*.42; vec2 wf=abs(fract(wq)-.5); float wa=1.-smoothstep(.15,.7,fwidth(wq.x)+fwidth(wq.y)), wl=smoothstep(.36,.47,max(wf.x,wf.y))*wa; diffuseColor.rgb*=mix(vec3(.80,.50,.26),vec3(1.04,.78,.48),wl);', norm: 'normal=bumpN(normal,vViewPosition,wl*.18,1.);' });
  const { mats, make, patch, tex } = kit, bis = tex['c-susenka'] || tex.biscuit || null; kit.along = true;
  mats.road = patch(make({ vertexColors: true, roughness: 0.46, envMapIntensity: 0.8 }), 'piskot', { uniforms: { uBis: { value: bis } }, pars: 'uniform sampler2D uBis;\n' + BUMP + NET, color: `
      vec3 crumb=${bis ? 'texture2D(uBis,vPos.xz/9.).rgb' : 'vec3(.6,.42,.2)'}, wide=${bis ? 'texture2D(uBis,vPos.zx/31.).rgb' : 'vec3(.6,.42,.2)'}; float cl=dot(crumb,vec3(.3,.6,.1))/.36, cw=dot(wide,vec3(.3,.6,.1))/.36;
      // zlatavé těsto, místy víc propečené
      vec3 dough=mix(vec3(.86,.35,.055),vec3(1.,.60,.20),clamp(cl*.34+cw*.34,0.,1.))*mix(1.,cl,.22);
      // důlky v řadách napříč silnicí: propečený okraj, tmavé dno
      vec2 dg=vec2(vTex.x,vTex.y)/1.28; dg.x+=.5*mod(floor(dg.y),2.); vec2 dq=(fract(dg)-.5)*1.28; float fine=1.-smoothstep(.10,.42,fwidth(dg.x)+fwidth(dg.y)), dr=length(dq*vec2(.8,1.)), pit=(1.-smoothstep(.07,.20,dr))*fine, lip=(1.-smoothstep(.16,.42,dr))*fine;
      // Drobky zachytí nízké slunce, okraj u zábradlí zůstává zastíněný.
      float toast=clamp(.65*cl+.35*cw,.18,1.35);
      dough*=mix(vec3(.56,.32,.21),vec3(1.05,1.,.96),smoothstep(.2,1.18,toast));
      dough*=.65+.35*smoothstep(.7,3.8,vTex.y);
      dough*=1.-.48*pit-.13*lip;
      // desky po 10,4 m s jemnou spárou
      float ps=vTex.x/10.4, pf=abs(fract(ps)-.5)*20.8, joint=(1.-smoothstep(.05,.05+.13+fwidth(vTex.x),10.4-pf))*(1.-smoothstep(.3,1.2,fwidth(vTex.x))); dough*=1.-.42*joint;
      // mosazná lišta podél okraje, nýt po 1,7 m
      float bw=fwidth(vTex.y), brass=1.-smoothstep(1.02-bw,1.02+bw,vTex.y), gap=(1.-smoothstep(.0,.16+bw,abs(vTex.y-1.1))); vec2 rq=vec2((fract(vTex.x/1.7)-.5)*1.7,vTex.y-.76); float rd=length(rq), rivet=(1.-smoothstep(.10,.15,rd))*(1.-smoothstep(.1,.5,fwidth(vTex.x))), ring=(1.-smoothstep(.14,.22,rd))*(1.-smoothstep(.1,.5,fwidth(vTex.x)));
      vec3 metal=vec3(.86,.52,.17)*(.80+.28*cl)*(1.-.38*ring*(1.-rivet)+.25*rivet);
      diffuseColor.rgb=mix(dough*(1.-.45*gap),metal,brass)*mix(vec3(1.),vColor.rgb,.30);
      float wet=smoothstep(.72,1.25,cw)*(1.-brass), hgt=mix(-.095*pit-.035*lip+.008*cl-.10*joint,.10*rivet,brass);`,
    surf: 'roughnessFactor=mix(mix(max(roughnessFactor,.62),.46,wet*(1.-pit)),.24,brass); metalnessFactor=mix(metalnessFactor,.72,brass);', norm: 'normal=bumpN(normal,vViewPosition,hgt,1.);',
    // teplé světlo ve stínu, zlaté odlesky vln v tunelu
    glow: 'outgoingLight+=diffuseColor.rgb*vec3(.15,.085,.07); if(vPos.y<0.) { vec2 np=vPos.xz*.40; np+=.22*sin(np.yx*2.3+uTime*.5); float n1=net(np), n2=net(np.yx*1.37+vec2(uTime*.07,3.1)), nw=n1*.62+n2*.62; nw=nw*nw*nw; float patchy=.45+.55*smoothstep(.25,.8,.5+.5*sin(vPos.x*.19+uTime*.2)*sin(vPos.z*.23-uTime*.16)); outgoingLight*=.74-.26*uDusk; { float hp=abs(fract((vTex.x-1.5)/18.)-.5), pool=smoothstep(.26,.5,hp), wv=.5+.5*sin(dot(vPos.xz,vec2(.115,-.10))+vPos.y*.25-uTime*3.2); { float np1=pow(.5+.5*sin(vTex.x*.16-uTime*6.),5.); outgoingLight+=mix(vec3(.05,.85,.95),vec3(1.,.25,.62),.5+.5*sin(vTex.x*.021))*exp(-vTex.y*.75)*uDusk*(.16+.75*np1); } outgoingLight+=diffuseColor.rgb*vec3(1.,.70,.34)*uDusk*(.14+.75*pool*pool*(.45+wv*wv)); } outgoingLight+=vec3(1.,.74,.36)*nw*patchy*(1.35-.25*uDusk)*(1.-smoothstep(45.,120.,distance(vPos,cameraPosition)))*smoothstep(0.,-3.,vPos.y); }' + (kit.low ? '' : `
      { // mokrý povrch: paprsek od kamery se odrazí a protne klenbu tunelu, resp. oblohu
        vec3 ev=cameraPosition-vPos; float eh=max(.4,ev.y), el=length(ev.xz), fr=pow(1.-eh/length(ev),4.)*(1.-pit)*(.55+.45*smoothstep(.5,1.2,cw)), sea=smoothstep(-1.,-4.,vPos.y), day=(1.-sea)*(1.-uIn), sunR=pow(abs(dot(normalize(ev.xz),vec2(.29,-.957))),6.);
        float hit=vTex.x+el*12.4/eh+.5*sin(vPos.x*1.7+vPos.z*1.3), soft=.10+.0016*el, hoop=1.-smoothstep(.05,.05+soft,abs(fract((hit-1.5)/18.)-.5)-.0), mid=smoothstep(2.4,4.6,vTex.y);
        vec3 gold=vec3(1.,.66,.20)*smoothstep(.425,.49,abs(fract((hit-1.5)/18.)-.5))*1.2, lampR=vec3(1.,.86,.55)*(1.-smoothstep(.02,.02+soft,abs(fract((hit-9.)/18.+.5)-.5)))*mid*1.5;
        vec3 up=mix(vec3(1.,.80,.60),mix(vec3(.10,.62,.74),vec3(.01,.16,.30),uDusk)*(.7+.5*sin(hit*.9+uTime)),sea); outgoingLight=mix(outgoingLight,up+(gold+lampR)*sea,fr*mix(.42*(1.-.7*uIn),.74,sea)); outgoingLight=mix(outgoingLight,mix(vec3(dot(outgoingLight,vec3(.3,.55,.15))),outgoingLight,1.22)*vec3(.98,.90,.84),day); outgoingLight+=vec3(1.,.58,.18)*day*(1.-pit)*(.10+.75*smoothstep(.72,1.2,cw))*sunR*pow(1.-eh/length(ev),2.)*.62; outgoingLight+=vec3(1.,.60,.28)*uIn*(1.-sea)*fr*(.25+.9*smoothstep(.30,.5,abs(fract(hit/26.)-.5)))*.6; }`) });
}
// tkáň: hrbolky a vrásky, vlhký lesk; mid = střední rýha jazyka
export const flesh = (kit, key, { mid = false, ridge = 0 } = {}) => kit.patch(kit.make({ roughness: 0.3, envMapIntensity: 0.75, side: kit.T.DoubleSide }), key, { pars: BUMP, color: `
      vec2 jg=vPos.xz*1.55; vec2 jc=fract(jg+vec2(.5*mod(floor(jg.y),2.),0.))-.5; float jf=1.-smoothstep(.3,1.1,fwidth(jg.x)+fwidth(jg.y)), knob=(1.-smoothstep(.12,.46,length(jc)))*jf;
      float fold=${ridge ? `.5+.5*sin(vTex.x*${ridge.toFixed(2)}+1.4*sin(vPos.y*.6)+.8*sin(vPos.x*.5+vPos.z*.4))` : '.5+.5*sin(vTex.x*.55+1.6*sin(vPos.x*.23)+1.1*sin(vPos.z*.31))'}, groove=${mid ? '1.-smoothstep(.0,.55,abs(vTex.y-6.))' : '0.'}, side=${mid ? 'smoothstep(2.2,5.2,abs(vTex.y-6.))' : '0.'};
      diffuseColor.rgb=mix(vec3(.42,.015,.07),vec3(.98,.27,.33),clamp(.22+.40*fold+.38*knob+.22*side,0.,1.))*(1.-.52*groove);
      float hgt=.10*knob+${ridge ? '.42' : '.16'}*fold-.22*groove;`,
  surf: 'roughnessFactor=mix(.42,.16,knob);', norm: 'normal=bumpN(normal,vViewPosition,hgt,1.);', glow: `float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.); outgoingLight+=diffuseColor.rgb*(.05+.30*rim);
      // Pod horní čelistí je přechod od slunce k teplým lampám.
      float throat=vTex.x-${kit.bay.S.tlama.toFixed(2)};
      float shade=smoothstep(-24.,4.,throat)*(1.-smoothstep(8.,40.,throat));
      outgoingLight*=mix(vec3(1.),vec3(.66,.52,.66),shade);
      { vec3 fN=normalize((vec4(normalize(normal),0.)*viewMatrix).xyz), fV=normalize(cameraPosition-vPos), fR=reflect(-fV,fN); float lp=abs(fract((vTex.x-LAMP0)/26.+.5)-.5)*26., pool=exp(-lp*lp/46.), ff=pow(1.-abs(dot(fN,fV)),3.);
        outgoingLight+=uIn*(diffuseColor.rgb*vec3(1.,.62,.30)*pool*.75+vec3(1.,.66,.36)*(.55*pool+.10)*smoothstep(.55,.92,fR.y)*(.35+.65*knob)+vec3(1.,.45,.30)*ff*.28); }`.replace('LAMP0', ((kit.bay?.S?.tlama || 0) + 34).toFixed(1)) });
