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
export function glazeRoad(mat, twilight) {
  const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => key + '|icing-1-' + twilight;
  mat.onBeforeCompile = function(shader,renderer) {
    compile.call(this,shader,renderer);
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
        vec3 trim = cave ? ${twilight?'vec3(.02,1.,1.)':'vec3(1.,.48,.06)'} :
          ${twilight?'vec3(1.,.21,.055)':'vec3(.94,.048,.17)'};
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
        outgoingLight = mix(outgoingLight,border*.84,edge*blur);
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
