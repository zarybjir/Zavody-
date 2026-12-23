import {DX,DZ} from './daylight.js';
// Jedna mřížka pro všechny kamery. R = přístup slunce, G = rozptýlené světlo.
// Rozteč 2,5 m. Ostré kontaktní stíny zůstávají na lokální stínové mapě hry.
const X=168, Z=108, Y=64, layer=X*Z;
export function bakeHall(root,T) {
  const block=new Uint8Array(layer*Y);
  const a=new T.Vector3(), b=a.clone(), c=a.clone(), matrix=new T.Matrix4();
  function sample(g,m) {
    const p=g.attributes.position, idx=g.index?.array;
    const count=idx?idx.length:p.count;
    for(let i=0;i<count;i+=3){
      a.fromBufferAttribute(p,idx?idx[i]:i).applyMatrix4(m);
      if(Math.abs(a.x+7)>235 || Math.abs(a.z)>150) continue;
      b.fromBufferAttribute(p,idx?idx[i+1]:i+1).applyMatrix4(m).sub(a);
      c.fromBufferAttribute(p,idx?idx[i+2]:i+2).applyMatrix4(m).sub(a);
      const n=Math.max(1,Math.ceil(Math.sqrt(Math.max(b.lengthSq(),c.lengthSq()))*.65));
      for(let j=0;j<=n;j++) for(let k=0;k<=n-j;k++){
        const x=Math.floor((a.x+(b.x*j+c.x*k)/n+217.5)*.4);
        const z=Math.floor((a.z+(b.z*j+c.z*k)/n+135)*.4);
        const y=Math.floor((a.y+(b.y*j+c.y*k)/n+17.5)*.4);
        if(x>=0&&x<X&&z>=0&&z<Z&&y>=0&&y<Y) block[x+z*X+y*layer]=1;
      }
    }
  }
  root.updateMatrixWorld(true);
  root.traverse(o=>{
    if(!o.isMesh || !o.castShadow || o.material.transparent || o.name==='Posyp') return;
    if(!o.isInstancedMesh) sample(o.geometry,o.matrixWorld);
    else for(let j=0;j<o.count;j++){
      o.getMatrixAt(j,matrix);
      sample(o.geometry,matrix.premultiply(o.matrixWorld));
    }
  });
  const result=new Uint8Array(layer*Y*2).fill(255);
  // Průchod od střechy. Slunce putuje ve směru paprsku, obloha
  // přichází z více stran. V polostínu se započítá i nepřímé světlo.
  for(let y=Y-2;y>=0;y--) for(let z=1;z<Z-1;z++) for(let x=1;x<X-1;x++){
    const i=x+z*X+y*layer, j=i+layer;
    const sun=(1-DZ)*((1-DX)*result[2*j]+DX*result[2*j+2])
        +DZ*((1-DX)*result[2*(j+X)]+DX*result[2*(j+X+1)]);
    const sky=(result[2*j+1]*2+result[2*j+3]+result[2*j-1]+result[2*(j-X)+1]+result[2*(j+X)+1])/6;
    result[2*i]=block[i]?0:Math.round(sun);
    result[2*i+1]=block[i]?18:Math.round(sky+(255-sky)*.062);
  }
  const texture=new T.Data3DTexture(result,X,Z,Y);
  texture.format=T.RGFormat;
  texture.minFilter=texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

export const radiance=(ring)=>`
  vec3 worldN=normal*mat3(viewMatrix);
  vec3 cellPos=(vPos+worldN*${ring?'4.6':'2.7'}+vec3(217.5,17.5,135.))/vec3(420.,160.,270.);
  vec2 lightVolume=texture(uHallLight,cellPos.xzy).rg;
  float indoor=(1.-smoothstep(185.,208.,abs(vPos.x+7.5)))*(1.-smoothstep(118.,134.,abs(vPos.z)));
  vec2 access=mix(vec2(1.),lightVolume,indoor);
  ${ring?'access=mix(vec2(1.),access,.42);':''}
  vec2 projected=(vPos.xz-vPos.y*vec2(${DX},${DZ})+vec2(304.,176.))/vec2(512.,320.);
  float glassSun=mix(1.,texture2D(uRoof,projected).r,indoor*(1.-smoothstep(80.,128.,vPos.y)));
  access.x*=glassSun;
  vec3 direct=reflectedLight.directDiffuse+reflectedLight.directSpecular;
  vec3 indirect=reflectedLight.indirectDiffuse;
  vec3 bounce=mix(vec3(.96,.99,1.06),vec3(1.,.88,.69),smoothstep(-.8,.8,-worldN.y));
  outgoingLight=direct*(.13+.87*access.x)+indirect*bounce*(.4+.58*access.y)*mix(.77,1.,glassSun);
`;

// Odraz prosklené střechy v hladké polevě. V dálce se jednotlivá okna slévají.
export const satin=`
  vec3 rayRoad=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
  float roughness=dot(diffuseColor.rgb,vec3(.3,.57,.13));
  vec3 roofHit=vPos+rayRoad*(134.-vPos.y)/max(.08,rayRoad.y);
  vec2 pane=(roofHit.xz+vec2(205.,0.))/vec2(11.97,13.8);
  float insideRoof=(1.-smoothstep(140.,199.,abs(roofHit.x)))*(1.-smoothstep(82.,122.,abs(roofHit.z)));
  float windows=mix(.7,band(pane.x,.84)*band(pane.y,.8),insideRoof*.54);
  float clearSky=smoothstep(.04,.48,rayRoad.y);
  float sheenRoad=pow(max(0.,rimRoad),3.);
  vec3 skyRoad=mix(vec3(.44,.55,.68),vec3(.96,.88,.72),clearSky);
  outgoingLight+=skyRoad*(.008+.27*sheenRoad)*(.6+.4*roughness)*(.28+.72*windows)*(.18+.82*access.y);
`;

// Měkký odraz od bazénu ve spodních patrech, sluneční opar od oken.
export const fill=`
  float poolBounce=(1.-smoothstep(-9.,36.,vPos.y))*(1.-max(worldN.y,0.));
  float caustic=sin(vPos.z*1.41+vPos.x*.76+uTime*.68)+sin(vPos.y*1.86+vPos.x*1.2+uTime*.73);
  vec3 poolRGB=vec3(.055,.122,.136)*poolBounce*(.84+.43*pow(max(0.,caustic*.5),4.));
  outgoingLight+=diffuseColor.rgb*indoor*(poolRGB+vec3(.104,.082,.062)*(1.-access.x)*access.y);
  vec3 path=vPos-cameraPosition;
  // Okrajový odlesk smaltu je slabší v místech zakrytých ochozy.
  float fresnel=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  vec3 mirrorDir=reflect(normalize(path),worldN);
  float skyLight=smoothstep(-.25,.78,mirrorDir.y)*access.y;
  outgoingLight+=indoor*vec3(.85,.94,1.)*skyLight*(.011+.24*pow(fresnel,4.));
  float rangeFog=length(path);
  float forwardFog=pow(max(0.,dot(path/max(rangeFog,.01),normalize(vec3(${DX},1.,${DZ})))),4.);
  vec3 mid=(cameraPosition+path*.54+vec3(217.5,17.5,135.))/vec3(420.,160.,270.);
  float litAir=texture(uHallLight,mid.xzy).r;
  float haze=indoor*min(.17,rangeFog*.00068)*(.18+.82*litAir)*(.65+1.6*forwardFog);
  outgoingLight=mix(outgoingLight,vec3(1.,.872,.69),haze);
`;

// Každý řádek textury odpovídá jednomu slunečnímu paprsku v řezu klenbou.
// Vrcholy žebra promítneme do roviny y=0. Používáme stejný profil jako buildHall.
export function roofMask(T,hall,nx,na) {
  const {x0,x1,z1,top}=hall, w=1024,h=640;
  const data=new Uint8Array(w*h).fill(255);
  const profile=[];
  for(let i=0;i<=na;i++){
    const a=i*Math.PI/na, y=84+(top-78)*Math.sin(a), z=-z1*Math.cos(a);
    profile.push([z-DZ*y,y]);
  }
  for(const y of [59,35,11,-13]) profile.push([z1-DZ*y,y]);
  const step=(x1-x0)/nx;
  function line(distance,radius,blur){
    const t=Math.max(0,Math.min(1,(radius+blur-distance)/(2*blur)));
    return t*t*(3-2*t);
  }
  for(let j=0;j<h;j++){
    const z=(j+.5)*.5-176;
    // Při tečném dopadu může paprsek protínat více segmentů.
    for(let k=1;k<profile.length;k++){
      const [za,ya]=profile[k-1], [zb,yb]=profile[k];
      const u=(z-za)/(zb-za);
      if(u<0 || u>1) continue;
      const y=ya+u*(yb-ya), blur=.58+.004*y;
      const cross=Math.max(line(Math.abs(z-za),.53,blur),line(Math.abs(z-zb),.53,blur));
      const thin=line(Math.abs(z-(za+zb)*.5),.19,blur)*.51;
      for(let i=0;i<w;i++){
        const x=(i+.5)*.5-304+DX*y;
        if(x<x0 || x>x1) continue;
        const beam=(x-x0)/step, rib=Math.round(beam);
        const major=line(Math.abs(beam-rib)*step,rib%3===0?1.48:.94,blur);
        const muntin=line(Math.abs(beam*3-Math.round(beam*3))*step/3,.23,blur)*.62;
        data[j*w+i]=Math.round(255*(1-.94*Math.max(major,muntin,cross,thin)));
      }
    }
  }
  const map=new T.DataTexture(data,w,h,T.RedFormat);
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}
