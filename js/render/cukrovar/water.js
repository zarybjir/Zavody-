// Jediná hladina. Odraz ochozu a prstence počítáme z paprsku nad vodou,
// takže každá kamera vidí jiný výsek bez dalšího vykreslení haly.
const noise=`
float current(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),
             mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);
}
`;
const hall=`
  vec3 ray=reflect(normalize(vPos-cameraPosition),normalize(vec3(.048*ripple,1.,.04*n)));
  float tz=(66.-sign(ray.z)*vPos.z)/max(.001,abs(ray.z));
  vec2 hit=vPos.xy+tz*ray.xy;
  float pillar=min(min(abs(hit.x+62.),abs(hit.x+31.)),min(abs(hit.x-5.),abs(hit.x-39.)));
  float gallery=1.-smoothstep(1.2,3.8,pillar);
  gallery=max(gallery,1.-smoothstep(1.8,3.8,abs(hit.y-23.)));
  gallery*=step(0.,tz)*step(-13.,hit.y)*step(hit.y,26.)*step(abs(hit.x+12.),56.);
  vec3 reflection=mix(vec3(.55,.78,.9),vec3(.99,.88,.68),gallery);
  float tx=-sign(ray.x)*vPos.x/max(.001,abs(ray.x));
  vec2 disk=vPos.yz+tx*ray.yz-vec2(64.,0.);
  float ring=(1.-smoothstep(10.,15.,abs(length(disk)-41.5)))*step(0.,tx);
  float phase=mod((atan(disk.x,-disk.y+.0001)-uTime*.045)*1.90986,3.);
  vec3 candy=phase<1.?vec3(.82,.09,.13):phase<2.?vec3(1.,.56,.04):vec3(.06,.48,.12);
  reflection=mix(reflection,candy,ring*.72);
  // Nejbližší čelní stojan a jeho odraz na hladině.
  float standT=(sign(vPos.x)*27.5-vPos.x)*sign(ray.x)/max(.001,abs(ray.x));
  vec2 foot=vPos.yz+standT*ray.yz;
  float stand=(1.-smoothstep(3.,5.,abs(abs(foot.y)-36.35)))*(1.-smoothstep(9.,13.,foot.x))*step(0.,standT);
  reflection=mix(reflection,mix(vec3(.29,.64,.53),vec3(.88,.81,.65),smoothstep(-11.,-9.,foot.x)),stand);
  float reflected=max(stand,gallery);
  diffuseColor.rgb=mix(diffuseColor.rgb,reflection,(.14+.48*fr+.25*reflected)*near);
`;

export function buildPool(kit,y) {
  const {T,low,patch,make,mesh}=kit;
  const water=patch(make({color:0x409fae,shininess:120,specular:0x9a9a9a}),'hladina',{
    pars:noise+`
      float wv(vec2 p){return sin(p.x*.9+uTime*.8)*sin(p.y*1.1-uTime*.6)+.6*sin(p.x*.37-p.y*.53+uTime*.5);}
    `,
    color:`
      vec2 q=vPos.xz*.16;
      float n=wv(q+vec2(wv(q*.6),wv(q.yx*.7))*.7);
      float near=exp(-distance(vPos,cameraPosition)*.0045);
      float fr=pow(1.-clamp(normalize(cameraPosition-vPos).y,0.,1.),3.);
      float ripple=wv(q.yx*6.3+n)+.55*wv(q*14.+n);
      float detail=1.-smoothstep(.15,.8,length(fwidth(q)));
      ripple*=detail;
      float glint=smoothstep(1.64,2.28,ripple+.28*n+.21*sin(q.x*57.+q.y*26.+uTime));
      float vein=1.-smoothstep(.02,.23,abs(wv(q*2.7+n*.35)+.12*ripple));
      diffuseColor.rgb*=.87+.16*n+.1*ripple;
      diffuseColor.rgb+=vein*near*.12;
      ${low?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.88,.95),fr*.63);':hall}
      vec2 bank=vec2(vPos.x,abs(vPos.z));
      float shade=(1.-smoothstep(54.,64.,abs(bank.x+12.)))*(1.-smoothstep(5.,15.,abs(bank.y-66.)));
      diffuseColor.rgb*=1.-.39*shade;
      float dx=min(abs(bank.x+46.),min(abs(bank.x+13.),abs(bank.x-23.)));
      float radius=length(vec2(dx*.55,bank.y-50.));
      if(radius<16.){
        float splash=current(vPos.xz*1.45+vec2(n,uTime*1.6));
        splash+=.42*(current(vPos.xz*5.+vec2(0.,-uTime*2.7))-.5);
        float r=radius+.44*n+.26*ripple+.62*splash;
        float wave=sin(r*3.1-uTime*4.+n);
        float foam=1.-smoothstep(1.6,6.8,r+wave*.6+3.*(splash-.5));
        float rim=smoothstep(.57,1.,wave)*(1.-smoothstep(3.,13.,radius));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.96,1.),foam*(.53+.47*splash));
        diffuseColor.rgb+=vec3(.53,.67,.7)*rim*splash;
        diffuseColor.rgb+=vec3(.66,.8,.85)*smoothstep(.42,.75,splash)*foam;
      }`,
    glow:`outgoingLight+=near*glint*vec3(1.,.94,.76)*(.32+fr*.61);
      ${low?'':'outgoingLight+=reflection*near*(reflected*.14+.18*fr+.10*ring);'}`
  });
  // Lokální stínová mapa končí uprostřed nádrže. Pro vodu používáme světlo celé haly.
  mesh(new T.PlaneGeometry(2200,1700).rotateX(-Math.PI/2).translate(-60,y,0),water,'Hladina').receiveShadow=false;
}

// Dvě vrstvy tříště u paty kaskády. Rozpadají se vzhůru a prosvítá jimi pozadí.
export function spray(kit,y,falls) {
  const {T,low}=kit, sheets=kit.quads();
  for(const [x,z] of falls) for(let j=0;j<(low?1:2);j++){
    const s=Math.sign(z), w=10+j, h=9-j*3;
    const point=(u,v)=>[x+w*u,y+h*v,z-s*(1.3+2*j+v*3)+u*(j?2:-2)];
    sheets.q(point(-1,0),point(1,0),point(1,1),point(-1,1),0xffffff,[[0,0],[1,0],[1,1],[0,1]]);
  }
  // UV.x od 2 výš značí kapky, každá dvojice celých hodnot určuje jednu fázi.
  for(const [x,z] of falls) for(let j=0;j<(low?22:86);j++){
    const u=2+j*2, r=.055+.052*(j%4)/3;
    const px=x+5.4*Math.sin(j*2.4), pz=z-Math.sign(z)*1.45;
    sheets.q([px-r,y,pz],[px+r,y,pz],[px+r,y+2*r,pz],[px-r,y+2*r,pz],
      0xffffff,[[u,0],[u+1,0],[u+1,1],[u,1]]);
  }
  const mist=kit.patch(new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false}),'spray',{
    vert:`
      if(uv.x>1.5){
        float seed=floor(uv.x*.5);
        float speed=.92+.29*sin(seed);
        float age=fract(uTime*speed+seed*.618+position.z*.11);
        transformed.y+=age*(1.-age)*12./(speed*speed);
        transformed.x+=age*3.2*sin(17.*seed);
        transformed.z-=sign(position.z)*age*(3.8+2.6*cos(9.*seed));
      }`,
    pars:noise,
    color:`
      vec2 p=vTex;
      if(p.x>1.5){
        float r=length(vec2(mod(p.x,2.),p.y)-.5);
        diffuseColor.a=.91*(1.-smoothstep(.15,.5,r));
        diffuseColor.rgb=vec3(.98,.99,1.);
      }else{
      float t=uTime+.06*vPos.x;
      float cloud=current(p*vec2(8.,4.)-vec2(.45*t,1.3*t));
      float mist=current(p*vec2(31.,13.)+vec2(cloud-t,-t*3.));
      float body=1.-smoothstep(.16,1.,length(vec2((p.x-.5)*2.,p.y))+.36*(.5-cloud));
      float fleck=current(p*vec2(110.,55.)-vec2(0.,t*8.));
      diffuseColor.a=body*clamp(.28+.68*cloud+.77*mist-.95*p.y,0.,1.);
      diffuseColor.a=min(1.,diffuseColor.a+smoothstep(.78,.96,fleck)*body);
      diffuseColor.rgb=mix(vec3(.57,.84,.96),vec3(1.,.97,.85),mist+.3*cloud);
      }
    `
  });
  mist.forceSinglePass=true;
  kit.mesh(sheets.geo(),mist,'Vodní tříšť');
}
