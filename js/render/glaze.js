// Odlesky prostředí na polevě. Směr odrazu je ve světě i při dělené obrazovce.
export function glazeBody(mat) {
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 eye = normalize(vViewPosition);
      vec3 refl = reflect(-eye, normal) * mat3(viewMatrix);
      float rim = 1.0 - clamp(dot(normal, eye),0.,1.);
      float stripe = 1.0 - smoothstep(.045,.15,abs(refl.y-.37));
      vec3 env = mix(vec3(.18,.04,.12),vec3(.39,.73,1.),smoothstep(-.1,.55,refl.y));
      outgoingLight *= mix(.64,.94,smoothstep(-.6,.6,normal.y));
      outgoingLight += vec3(.085,.044,.061)*diffuseColor.rgb;
      outgoingLight += vec3(.36,.125,.036)*rim*rim*smoothstep(-.4,.4,normal.y);
      outgoingLight += env * (.052 + .52*rim*rim*rim);
      outgoingLight += vec3(1.,.88,.75) * stripe * (.055+.22*rim);
      #include <opaque_fragment>`);
  };
  return mat;
}

// Příčná poloha -1 až 1, délka v metrech, varianta úseku. Kreslí se
// přímo do materiálu silnice, takže proužky neblikají ani z dálky.
// Barvy cukrové obruby podle prostředí. Ve středu zůstává volný výhled na předměty.
const glaze={
  'cukrova-hora':[.035,.47,.86],'cokoladova-sopka':[1,.24,.028],
  'piskotova-louka':[.018,.55,.31],'cukrova-vata':[.52,.23,.94],
  'pernikove-mestecko':[.64,.045,.086],'bonbonove-mesto':[.035,.46,.88],
  'cokoladovy-kanon':[.88,.27,.055],'karamelove-terasy':[.72,.085,.29],
  'malinovy-motyl':[.89,.025,.32]
};
export function glazeRoad(mat, id, weather) {
  const city=id==='bonbonove-mesto',sunset=id==='karamelove-terasy';
  const twilight=id==='cokoladova-spirala';
  const trimColor=glaze[id]||[.94,.048,.17];
  const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => key + '|icing-3-' + id;
  mat.onBeforeCompile = function(shader,renderer) {
    compile.call(this,shader,renderer);
    if(weather){
      shader.uniforms.rainTime=weather;
      shader.fragmentShader='uniform float rainTime;\n'+shader.fragmentShader;
    }
    if(city||sunset){
      shader.vertexShader=(city?'attribute vec2 pool; varying float periods;':'')+'varying vec4 wetRoad;\n'+
        shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        wetRoad=vec4(position,${city?'pool.x':'0.'});
        ${city?'periods=pool.y;':''}`);
      shader.fragmentShader=(city?'varying float periods;':'')+'varying vec4 wetRoad;\n'+shader.fragmentShader;
    }
    shader.vertexShader = 'attribute vec3 lane; varying vec3 vLane;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLane=lane;');
    shader.fragmentShader = 'varying vec3 vLane;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
      float sideDist = abs(vLane.x);
      float s = vLane.y;
      float aa = max(.001,fwidth(sideDist));
      float ds = fwidth(s);
      if(vLane.z>.5) {
        bool cave = vLane.z>1.5;
        ${city||sunset?`
        // Směr odrazu podle oka a sklonu vozovky, drobné rozbití mokré stopy.
        vec3 ray=normalize(wetRoad.xyz-cameraPosition);
        vec3 wn=normalize(cross(dFdx(wetRoad.xyz),dFdy(wetRoad.xyz)));
        vec3 mirror=reflect(ray,wn);
        float grazing=pow(1.-clamp(abs(dot(ray,wn)),0.,1.),3.);
        float ripple=sin(s*4.3+vLane.x*7.)*.013*(1.-smoothstep(.2,.8,ds));
        float scatter=pow(max(0.,dot(mirror,normalize(${city?'vec3(.94,.39,.27)':'vec3(.38,.29,1.)'}))),26.);
        ${city?`
        ${weather?`
        // Kroužky mají pevnou polohu ve světě, ve vzdálenosti mizí před vznikem moaré.
        if(rainTime>0. && vLane.z<1.25 && ds<.19){
          vec2 rainP=wetRoad.xz*.87;
          float seedR=fract(sin(dot(floor(rainP),vec2(41.37,17.13)))*1532.7);
          vec2 offsetR=vec2(seedR,fract(seedR*31.))*.56+.22;
          float ageR=fract(rainTime*(.78+seedR*.67)+seedR*12.);
          float rimR=abs(length(fract(rainP)-offsetR)-ageR*.32);
          float drops=(1.-smoothstep(.005,.022+ds*.16,rimR))*(1.-smoothstep(.0,.68,ageR))*smoothstep(.15,.55,seedR)*(1.-smoothstep(.05,.19,ds));
          outgoingLight+=vec3(.17,.34,.54)*drops;
        }
        `:''}
        float phase=(vLane.x*.5+.5)*periods;
        float streak=abs(fract(phase+.5+ripple*1.6)-.5);
        float bulbs=(1.-smoothstep(.009,.17+aa,streak))*wetRoad.w*step(.5,phase)*step(phase,periods-.5);
        outgoingLight*=vec3(.58,.68,.94);
        outgoingLight+=vec3(.035,.075,.19)*grazing;
        outgoingLight+=vec3(.22,.39,.58)*scatter*grazing;
        outgoingLight+=vec3(1.,.49,.12)*(bulbs*(.11+.58*grazing)+.115*wetRoad.w);
        `:`
        outgoingLight+=vec3(1.,.43,.12)*scatter*grazing*(.5+ripple*9.);
        `}
        `:''}
        vec3 trim = cave ? ${twilight?'vec3(.02,1.,1.)':'vec3(1.,.48,.06)'} :
          ${twilight?'vec3(1.,.21,.055)':'vec3('+trimColor.join(',')+')'};
        float edge = smoothstep(.79-aa,.79+aa,sideDist);
        float enamel = smoothstep(.84-aa,.84+aa,sideDist);
        float wave = abs(fract(s/5.-sideDist*.6)-.5);
        float candy = smoothstep(.22-.1*ds,.22+.001+.1*ds,wave);
        vec3 cream = vec3(1.,.82,.54);
        vec3 border = mix(vec3(.105,.022,.053),mix(cream,trim,candy),enamel);
        float pin = 1.-smoothstep(.007,.009+aa,abs(sideDist-.811));
        float blur = 1.-smoothstep(.42,2.4,ds);
        float lamp = 1.-smoothstep(.0,.148,abs(sideDist-.80));
        float bead = abs(fract(s/8.)-.5)*8.+abs(sideDist-.735)*12.;
        float gem = 1.-smoothstep(.27,.29+ds,bead);
        outgoingLight *= 1.-.52*pow(sideDist,4.);
        // Lesklá hrana, stužka z tmavé polevy a drobné zlaté vložky.
        float inset=1.-smoothstep(.006,.009+aa,abs(sideDist-.754));
        float highlight=1.-smoothstep(.006,.02+aa,abs(sideDist-.88));
        float recess=1.-smoothstep(.009,.058+aa,abs(sideDist-.78));
        outgoingLight*=1.-.39*recess*blur;
        outgoingLight=mix(outgoingLight,vec3(.36,.135,.045),inset*blur*.76);
        outgoingLight = mix(outgoingLight,border*(.79+highlight*.32),edge*blur);
        outgoingLight+=vec3(.86,.43,.09)*pin*blur*.45;
        outgoingLight += (lamp*.28 + pin*1.35 + gem*.95)*trim*blur;
        ${twilight ? `
        if(!cave && s>180. && s<1040. && abs(s-952.)>20.) {
          float pool = max(.0,cos((s-185.)*.285599));
          outgoingLight += vec3(.35,.125,.021)*pow(sideDist,3.)*pool*pool*blur;
        }` : ''}
        if(cave) {
          float bounce = .5+.5*cos(s*.68);
          outgoingLight += trim*(.018+.25*sideDist*sideDist)*bounce;
        }
      }
      #include <opaque_fragment>`);
  };
}
