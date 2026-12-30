import * as T from 'three';

// Kopie hotového obrazu zachovává MSAA, mlhu i vlastní barevnou křivku.
// Barvy už jsou v sRGB. HUD kreslí hra odděleně, zůstává ostrý.
const fragmentShader = /* glsl */ `
uniform sampler2D frameMap;
uniform vec2 pixel;
varying vec2 coord;

float luma(vec3 c){return dot(c,vec3(.24,.65,.11));}
vec3 bright(vec2 offset){
  vec3 c=texture2D(frameMap,coord+offset).rgb;
  return c*c*smoothstep(.72,.97,luma(c));
}
void main(){
  vec3 c=texture2D(frameMap,coord).rgb;
  vec3 n=texture2D(frameMap,coord+vec2(0.,pixel.y)).rgb;
  vec3 s=texture2D(frameMap,coord-vec2(0.,pixel.y)).rgb;
  vec3 e=texture2D(frameMap,coord+vec2(pixel.x,0.)).rgb;
  vec3 w=texture2D(frameMap,coord-vec2(pixel.x,0.)).rgb;
  // U šikmých kontrastních hran mícháme vzorky podél hrany.
  vec2 gradient=vec2(luma(e-w),luma(n-s));
  float contrast=length(gradient);
  vec2 tangent=vec2(-gradient.y,gradient.x)/max(.001,contrast);
  vec2 stepUV=pixel*tangent*.85;
  vec3 aa=.5*(texture2D(frameMap,coord-stepUV).rgb+texture2D(frameMap,coord+stepUV).rgb);
  c=mix(c,aa,.58*smoothstep(.13,.5,contrast));
  // Dva pootočené prstence, poloměr v poměru k výšce obrazu.
  vec2 r=vec2(pixel.x/pixel.y,1.)*.004;
  vec2 a=r*vec2(.92,.38), b=r*vec2(-.38,.92);
  vec2 d=r*vec2(.88,1.96), f=r*vec2(-1.96,.88);
  vec3 glow=(bright(a)+bright(-a)+bright(b)+bright(-b))*.17
           +(bright(d)+bright(-d)+bright(f)+bright(-f))*.08;
  // Zář se projeví hlavně vedle světla. Bílá obloha se dál nezesvětluje.
  c+=glow*(1.-c)*.24;
  vec2 v=coord*(1.-coord);
  float edge=1.-16.*v.x*v.y;
  c*=1.-.085*edge*edge;
  gl_FragColor=vec4(c,1.);
}`;

export function finishFrame(){
  const scene=new T.Scene(), camera=new T.Camera(), size=new T.Vector2();
  const uniforms={frameMap:{value:null},pixel:{value:new T.Vector2()}};
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,blending:T.NoBlending,
    vertexShader:'varying vec2 coord; void main(){coord=position.xy*.5+.5;gl_Position=vec4(position,1.);}',
    fragmentShader
  }));
  mesh.frustumCulled=false;
  scene.add(mesh);
  return renderer=>{
    if(renderer.getRenderTarget())return;
    const {x,y}=renderer.getDrawingBufferSize(size);
    if(!x||!y||x*y>2560*1440)return;
    const previous=uniforms.frameMap.value;
    if(!previous||previous.image.width!==x||previous.image.height!==y){
      previous?.dispose();
      const map=new T.FramebufferTexture(x,y);
      map.minFilter=map.magFilter=T.LinearFilter;
      uniforms.frameMap.value=map;
      uniforms.pixel.value.set(1/x,1/y);
    }
    renderer.copyFramebufferToTexture(uniforms.frameMap.value);
    const clear=renderer.autoClear;
    renderer.autoClear=false;
    try{renderer.render(scene,camera);}finally{renderer.autoClear=clear;}
  };
}
