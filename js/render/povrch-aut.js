// Detaily jsou vázané na souřadnice modelu, takže při driftu necestují po povrchu.
// Jemné vzory při oddálení mizí ještě před vznikem moaré.
const common = `
  vec3 eyeDir=normalize(vViewPosition);
  vec3 worldN=inverseTransformDirection(normal,viewMatrix);
  vec3 refl=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
  float edge=1.-clamp(dot(normal,eyeDir),0.,1.);
  float rim=edge*edge*edge;
  vec3 base=diffuseColor.rgb;
  float value=max(base.r,max(base.g,base.b));
  float detail=1.-smoothstep(.006,.021,length(fwidth(vModelPoint)));
  vec3 skyTint=vec3(.75,.86,1.);
  #if NUM_HEMI_LIGHTS > 0
    skyTint=mix(skyTint,clamp(hemisphereLights[0].skyColor,0.,1.),.52);
  #endif
`;

const plush = `
  // Krátká srst po směru pramenů. Tmavé detaily obličeje zůstávají hladké.
  vec3 p=vModelPoint;
  float hair=smoothstep(.018,.12,value);
  float strand=sin(294.*p.x+155.*p.z+6.*sin(21.*p.y+8.*p.z));
  float tuft=sin(94.*p.z-135.*p.x+4.*sin(14.*p.y));
  outgoingLight*=1.+hair*detail*(strand*.068+tuft*.044);
  outgoingLight*=.69+.31*smoothstep(.03,.44,p.y);
  float lightSide=smoothstep(-.55,.65,worldN.y);
  // Světlá srst (králíček, panda) zůstává bílá i ve stínu.
  float pale=smoothstep(.42,.72,min(base.r,min(base.g,base.b)));
  outgoingLight*=mix(mix(vec3(.64,.56,.58),vec3(1.16,1.12,1.10),pale),vec3(1.11,1.04,.98),lightSide);
  outgoingLight+=mix(skyTint,vec3(1.,.77,.49),lightSide)*mix(base,vec3(1.),.30)*rim*(.10+.24*hair)
                 *(.82+.18*strand*detail);
  float catchlight=smoothstep(.975,.998,dot(refl,normalize(vec3(.44,.8,.36))));
  outgoingLight+=(1.-hair)*skyTint*catchlight*.36;
`;

const confection = `
  // Těsto je matnější než glazura. Na ovoci a čokoládě se odráží pás oblohy.
  float baked=smoothstep(.16,.38,base.r-base.b)*smoothstep(.08,.27,base.g-base.b);
  float coat=mix(uPolish,.22,baked);
  float cloud=.32+.68*smoothstep(-.8,.66,refl.x-.35*refl.z);
  float windowBand=cloud*(1.-smoothstep(.015,.21,abs(refl.y-.46)));
  float narrow=1.-smoothstep(.005,.055,abs(refl.y-.21));
  float flake=fract(52.982*fract(dot(floor(vModelPoint*110.),vec3(.067,.119,.053))));
  float under=smoothstep(-.60,.55,worldN.y);
  outgoingLight*=mix(vec3(.46,.39,.48),vec3(1.10,1.03,.96),under);
  outgoingLight*=1.+(flake-.5)*detail*(.036+.22*baked);
  float seat=1.-smoothstep(.22,.58,length(vModelPoint.xz-vec2(0.,uSeat)));
  outgoingLight*=1.-.40*seat*under;
  outgoingLight+=skyTint*coat*mix(base,vec3(1.),.45)*(windowBand*.17+narrow*.042*cloud)*(.42+.58*edge);
  outgoingLight+=coat*rim*mix(vec3(1.,.47,.24),skyTint,under)*.28;
`;

export function finishToy(mat,name,seat){
  if(!mat.isMeshPhongMaterial)return mat;
  const driver=name.startsWith('jezdec-');
  const polish=/visne|karamel|boruvka/.test(name)?1:/rolada|kornout/.test(name) ? .49 : .78;
  const previous=mat.onBeforeCompile, key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+(driver?'|srst':'|cukrovi');
  mat.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    if(!driver){
      shader.uniforms.uPolish={value:polish};
      shader.uniforms.uSeat={value:seat};
    }
    shader.vertexShader='varying vec3 vModelPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nvModelPoint=position;');
    shader.fragmentShader='varying vec3 vModelPoint;\n'+(driver?'':'uniform float uPolish,uSeat;\n')+
      shader.fragmentShader.replace('#include <opaque_fragment>',
        '{'+common+(driver?plush:confection)+'}\n#include <opaque_fragment>');
  };
  return mat;
}
