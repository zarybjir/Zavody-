// Povrchy Limonádové velryby: silnice z piškotových prken s krémem ve spárách a polevou u okrajů, živá tkáň jazyka a hrdla.
// Souřadnice silnice (kit.along v cukrovar/road.js): uv.x = metry po trati, uv.y = vzdálenost od bližšího okraje.
export const BUMP = `vec3 bumpN(vec3 n,vec3 vp,float h,float k){ vec3 px=dFdx(-vp), py=dFdy(-vp), r1=cross(py,n), r2=cross(n,px); float det=dot(px,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*n-k*g+1e-9); }\n`;

export function dressRoad(kit) {
  const { mats, make, patch, tex } = kit, bis = tex['c-susenka'] || tex.biscuit || null; kit.along = true;
  mats.road = patch(make({ vertexColors: true, roughness: 0.62, envMapIntensity: 0.45 }), 'prkna', { uniforms: { uBis: { value: bis } }, pars: 'uniform sampler2D uBis;\n' + BUMP, color: `
      float ps=vTex.x/2.6, pi=floor(ps), pf=abs(fract(ps)-.5)*2., pw=fwidth(ps), pn=h2(vec2(pi,3.)), far=1.-smoothstep(.12,.42,pw);
      vec3 crumb=${bis ? 'texture2D(uBis,vPos.xz/7.+pn*3.7).rgb' : 'vec3(.6,.42,.2)'}; float cl=dot(crumb,vec3(.3,.6,.1))/.36;
      // každé prkno je jinak propečené, uprostřed světlejší, ke spáře tmavší
      vec3 dough=mix(vec3(.93,.50,.16),vec3(1.,.74,.38),clamp(cl*.5+(pn-.5)*.55*far,0.,1.))*mix(1.,cl,.34); float round=sqrt(max(0.,1.-pow(pf,3.2)));
      dough*=mix(1.,mix(.42,1.08,round),far);
      float seam=smoothstep(.93-pw,.965+pw,pf)*mix(.3,.85,far); vec3 cream=vec3(1.,.90,.74);
      // cukrová poleva stéká od okraje, za ní je tmavší spára
      float dz=vTex.x/1.9, dc=floor(dz), du=abs(fract(dz)-.5)*2., drop=.55+(.35+1.15*h2(vec2(dc,7.)))*sqrt(max(0.,1.-pow(du,2.4))), rim=drop-vTex.y, ice=smoothstep(-.05,.05+fwidth(vTex.y),rim);
      vec3 road=mix(dough,cream,seam*.8)*mix(1.,.72,smoothstep(-.32,-.02,rim)*(1.-ice));
      // posyp v polevě
      vec2 sq=vec2(vTex.x,vTex.y)*2.6, si=floor(sq); float sr=h2(si), sd=length(fract(sq)-vec2(.3+.4*sr,.3+.4*h2(si+9.))), sp=step(.62,sr)*(1.-smoothstep(.13,.2,sd))*(1.-smoothstep(.1,.4,fwidth(sq.x)));
      vec3 sc=sr<.74?vec3(.95,.12,.25):sr<.86?vec3(.10,.62,.86):vec3(1.,.72,.10);
      diffuseColor.rgb=mix(road,mix(vec3(1.,.93,.93),sc,sp),ice)*mix(vec3(1.),vColor.rgb,.35);
      float hgt=mix(.24*round*far+.03*cl,.16*smoothstep(0.,.34,rim)+.05*sp,ice);`,
    surf: 'roughnessFactor=mix(roughnessFactor,.2,ice);', norm: 'normal=bumpN(normal,vViewPosition,hgt,1.);',
    glow: 'outgoingLight+=diffuseColor.rgb*vec3(.17,.085,.10);' });   // teplé světlo ve stínu
}
// tkáň: hrbolky a vrásky, vlhký lesk; mid = střední rýha jazyka
export const flesh = (kit, key, { mid = false, ridge = 0 } = {}) => kit.patch(kit.make({ roughness: 0.3, envMapIntensity: 0.75, side: kit.T.DoubleSide }), key, { pars: BUMP, color: `
      vec2 jg=vPos.xz*1.55; vec2 jc=fract(jg+vec2(.5*mod(floor(jg.y),2.),0.))-.5; float jf=1.-smoothstep(.3,1.1,fwidth(jg.x)+fwidth(jg.y)), knob=(1.-smoothstep(.12,.46,length(jc)))*jf;
      float fold=${ridge ? `.5+.5*sin(vTex.x*${ridge.toFixed(2)}+1.4*sin(vPos.y*.6)+.8*sin(vPos.x*.5+vPos.z*.4))` : '.5+.5*sin(vTex.x*.55+1.6*sin(vPos.x*.23)+1.1*sin(vPos.z*.31))'}, groove=${mid ? '1.-smoothstep(.0,.55,abs(vTex.y-6.))' : '0.'}, side=${mid ? 'smoothstep(2.2,5.2,abs(vTex.y-6.))' : '0.'};
      diffuseColor.rgb=mix(vec3(.80,.13,.25),vec3(1.,.44,.48),clamp(.34+.34*fold+.30*knob+.25*side,0.,1.))*(1.-.42*groove);
      float hgt=.10*knob+${ridge ? '.42' : '.16'}*fold-.22*groove;`,
  surf: 'roughnessFactor=mix(.42,.16,knob);', norm: 'normal=bumpN(normal,vViewPosition,hgt,1.);', glow: 'float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.); outgoingLight+=diffuseColor.rgb*(.13+.35*rim);' });
