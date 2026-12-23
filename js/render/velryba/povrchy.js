// Povrchy Limonádové velryby: silnice z lesklého piškotu s důlky a mosaznou lištou u okrajů, živá tkáň jazyka a hrdla.
// Souřadnice silnice (kit.along v cukrovar/road.js): uv.x = metry po trati, uv.y = vzdálenost od bližšího okraje.
export const BUMP = `vec3 bumpN(vec3 n,vec3 vp,float h,float k){ vec3 px=dFdx(-vp), py=dFdy(-vp), r1=cross(py,n), r2=cross(n,px); float det=dot(px,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*n-k*g+1e-9); }\n`;

// síť zlatých odlesků: rozdíl vzdáleností ke dvěma nejbližším pohyblivým bodům
const NET = `float net(vec2 p){ vec2 i=floor(p), f=fract(p); float a=9., b=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)), c=i+g, o=.5+.42*sin(uTime*.9+6.2832*vec2(h2(c),h2(c+17.))); float d=length(g+o-f); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return 1.-smoothstep(.0,.15,b-a); }\n`;

export function dressRoad(kit) {
  const { mats, make, patch, tex } = kit, bis = tex['c-susenka'] || tex.biscuit || null; kit.along = true;
  mats.road = patch(make({ vertexColors: true, roughness: 0.46, envMapIntensity: 0.8 }), 'piskot', { uniforms: { uBis: { value: bis } }, pars: 'uniform sampler2D uBis;\n' + BUMP + NET, color: `
      vec3 crumb=${bis ? 'texture2D(uBis,vPos.xz/9.).rgb' : 'vec3(.6,.42,.2)'}, wide=${bis ? 'texture2D(uBis,vPos.zx/31.).rgb' : 'vec3(.6,.42,.2)'}; float cl=dot(crumb,vec3(.3,.6,.1))/.36, cw=dot(wide,vec3(.3,.6,.1))/.36;
      // zlatavé těsto, místy víc propečené
      vec3 dough=mix(vec3(.86,.35,.055),vec3(1.,.60,.20),clamp(cl*.34+cw*.34,0.,1.))*mix(1.,cl,.22);
      // důlky v řadách napříč silnicí: propečený okraj, tmavé dno
      vec2 dg=vec2(vTex.x,vTex.y)/1.28; dg.x+=.5*mod(floor(dg.y),2.); vec2 dq=(fract(dg)-.5)*1.28; float fine=1.-smoothstep(.10,.42,fwidth(dg.x)+fwidth(dg.y)), dr=length(dq*vec2(.8,1.)), pit=(1.-smoothstep(.07,.20,dr))*fine, lip=(1.-smoothstep(.16,.42,dr))*fine;
      dough*=1.-.50*pit-.13*lip;
      // desky po 10,4 m s jemnou spárou
      float ps=vTex.x/10.4, pf=abs(fract(ps)-.5)*20.8, joint=(1.-smoothstep(.05,.05+.13+fwidth(vTex.x),10.4-pf))*(1.-smoothstep(.3,1.2,fwidth(vTex.x))); dough*=1.-.42*joint;
      // mosazná lišta podél okraje, nýt po 1,7 m
      float bw=fwidth(vTex.y), brass=1.-smoothstep(1.02-bw,1.02+bw,vTex.y), gap=(1.-smoothstep(.0,.16+bw,abs(vTex.y-1.1))); vec2 rq=vec2((fract(vTex.x/1.7)-.5)*1.7,vTex.y-.76); float rd=length(rq), rivet=(1.-smoothstep(.10,.15,rd))*(1.-smoothstep(.1,.5,fwidth(vTex.x))), ring=(1.-smoothstep(.14,.22,rd))*(1.-smoothstep(.1,.5,fwidth(vTex.x)));
      vec3 metal=vec3(.86,.52,.17)*(.80+.28*cl)*(1.-.38*ring*(1.-rivet)+.25*rivet);
      diffuseColor.rgb=mix(dough*(1.-.45*gap),metal,brass)*mix(vec3(1.),vColor.rgb,.30);
      float wet=smoothstep(.72,1.25,cw)*(1.-brass), hgt=mix(-.13*pit-.05*lip+.010*cl-.10*joint,.10*rivet,brass);`,
    surf: 'roughnessFactor=mix(mix(roughnessFactor,.16,wet*(1.-pit)),.24,brass); metalnessFactor=mix(metalnessFactor,.72,brass);', norm: 'normal=bumpN(normal,vViewPosition,hgt,1.);',
    // teplé světlo ve stínu, zlaté odlesky vln v tunelu
    glow: 'outgoingLight+=diffuseColor.rgb*vec3(.15,.085,.07); if(vPos.y<0.) { vec2 np=vPos.xz*.40; np+=.22*sin(np.yx*2.3+uTime*.5); float nw=net(np); outgoingLight*=.86; outgoingLight+=vec3(1.,.74,.36)*(nw*nw*.80+.06*nw)*(1.-smoothstep(45.,120.,distance(vPos,cameraPosition)))*smoothstep(0.,-3.,vPos.y); }' });
}
// tkáň: hrbolky a vrásky, vlhký lesk; mid = střední rýha jazyka
export const flesh = (kit, key, { mid = false, ridge = 0 } = {}) => kit.patch(kit.make({ roughness: 0.3, envMapIntensity: 0.75, side: kit.T.DoubleSide }), key, { pars: BUMP, color: `
      vec2 jg=vPos.xz*1.55; vec2 jc=fract(jg+vec2(.5*mod(floor(jg.y),2.),0.))-.5; float jf=1.-smoothstep(.3,1.1,fwidth(jg.x)+fwidth(jg.y)), knob=(1.-smoothstep(.12,.46,length(jc)))*jf;
      float fold=${ridge ? `.5+.5*sin(vTex.x*${ridge.toFixed(2)}+1.4*sin(vPos.y*.6)+.8*sin(vPos.x*.5+vPos.z*.4))` : '.5+.5*sin(vTex.x*.55+1.6*sin(vPos.x*.23)+1.1*sin(vPos.z*.31))'}, groove=${mid ? '1.-smoothstep(.0,.55,abs(vTex.y-6.))' : '0.'}, side=${mid ? 'smoothstep(2.2,5.2,abs(vTex.y-6.))' : '0.'};
      diffuseColor.rgb=mix(vec3(.62,.06,.14),vec3(.97,.34,.38),clamp(.34+.34*fold+.30*knob+.25*side,0.,1.))*(1.-.42*groove);
      float hgt=.10*knob+${ridge ? '.42' : '.16'}*fold-.22*groove;`,
  surf: 'roughnessFactor=mix(.42,.16,knob);', norm: 'normal=bumpN(normal,vViewPosition,hgt,1.);', glow: 'float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.); outgoingLight+=diffuseColor.rgb*(.05+.30*rim);' });
