// Povrch smaltovaných žeber a sloupů. Žlábky mizí, jakmile jsou menší než pixel.
export function hallFinish(kit) {
  const { mats, make, patch, low, grain }=kit, gr=grain('.09','.4');
  const enamel=()=>make({vertexColors:true,roughness:.42,metalness:.25});
  mats.frame=patch(enamel(),'frame',{ ...gr,
    color:gr.color+`
      vec2 edge=min(vTex,1.-vTex);
      float across=min(edge.x,edge.y);

      float relief=(1.-smoothstep(.055,.18,fwidth(across)));
      float groove=1.-smoothstep(.015,.055,abs(across-.16));
      diffuseColor.rgb*=mix(.72,1.,smoothstep(.0,.08,across));
      diffuseColor.rgb*=1.-.39*groove*relief;`,
    glow:`outgoingLight+=diffuseColor.rgb*(.05+.5*relief*(1.-smoothstep(.01,.06,abs(across-.23))));`
  });
  mats.porcelain=patch(make({vertexColors:true,roughness:.55}),'porcelain',{ ...gr,
    color:gr.color+`
      float joint=min(vTex.y,1.-vTex.y);
      float flute=band(vTex.x*12.,.67);
      float relief=1.-smoothstep(.018,.08,fwidth(vTex.x));
      float shade=1.-smoothstep(.0,.18,joint);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.54,.51,.47),shade);
      diffuseColor.rgb*=1.-.18*relief*(1.-flute);
      float line=band(joint*16.-.42,.19)*(1.-smoothstep(.08,.095,joint));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.29,.105),line*.78);`,
    glow:`outgoingLight+=diffuseColor.rgb*(.025+.08*flute*relief);`
  });
  // Překrývající se řady listů s tmavší polovinou a světlou střední žilkou.
  mats.foliage=patch(make({vertexColors:true,shininess:14,specular:0x344126}),'foliage',{
    pars:`float leaves(vec2 p){
      vec2 id=floor(p), q=fract(p)-.5;
      float seed=h2(id);
      q.x+=q.y*(seed-.5)*.95;
      float leaf=abs(q.x)*2.6+q.y*q.y*4.2;
      float vein=1.-smoothstep(.005,.055,abs(q.x));
      float tone=.55+.65*seed+.24*step(0.,q.x)+.35*vein+.34*q.y;
      return mix(.28,tone,1.-smoothstep(.76,1.,leaf));
    }\n`,
    color:`
      vec2 p=vTex*vec2(23.,12.);
      float fade=1.-smoothstep(.18,.88,max(fwidth(p.x),fwidth(p.y)));
      float tuft=leaves(p);
      ${low?'':'tuft=max(tuft,leaves(p+vec2(.5,.46))*.82);'}
      diffuseColor.rgb*=mix(.88,tuft,fade)*(.44+.78*vTex.y);
      diffuseColor.rgb+=vec3(.075,.067,.007)*pow(vTex.y,4.);`,
    glow:`outgoingLight+=diffuseColor.rgb*.14;`
  });
}
