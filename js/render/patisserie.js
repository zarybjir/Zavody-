import * as T from 'three';
import { workshop } from './workshop.js';

// Základna 8 × 6 m, z=0 je hrana vozovky. Markýzy i římsy končí za ní.
export function patisserie(variant, city, low) {
  const {add,box,egg,ring,finish}=workshop(true);
  const cream=0xffedc4, jam=variant?0x0f988f:0xd0264e, dark=0x53213d, brass=0xffb538;
  const wall=city?0xffffff:variant?0xc47748:0x9f4b39;
  const top=variant?6.25:5.52;
  add(new T.BoxGeometry(7.76,top+1,5.04),wall,0,(top-1)/2,-3.48,city?1:0);
  // Boční štíty jsou dobře vidět ze startovního roštu.
  for(const side of [-1,1]){
    for(const y of [.48,3.38,top-.24])box(cream,side*3.925,y,-3.48,.105,.139,5.02);
    for(const z of [-2.26,-4.68]){
      box(jam,side*3.91,1.94,z,.082,2.52,1.82);
      box(0x1e3755,side*3.96,1.94,z,.039,2.22,1.57);
      for(const dz of [-.365,.365])for(const dy of [-.51,.51]){
        box(dy<0?0xffab56:0xffe6a3,side*3.983,1.94+dy,z+dz,.02,.924,.629);
      }
    }
    const y=(top+3.38)*.5;
    add(new T.TorusGeometry(.704,.078,5,16).rotateY(Math.PI/2),brass,side*3.917,y,-3.48);
    egg(jam,side*3.932,y,-3.48,.06,.635,.635);
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4;
      add(new T.SphereGeometry(1,6,4).scale(.018,.28,.134).rotateX(a),cream,
        side*3.992,y+.25*Math.cos(a),-3.48+.25*Math.sin(a));
    }
  }
  box(dark,0,.13,-.93,7.99,.64,.26);
  box(cream,0,.48,-.9,7.95,.11,.26);
  for(const x of [-3.76,-.88,.88,3.76]){
    box(dark,x,1.76,-.83,.29,3.54,.35);
    box(brass,x,1.77,-.625,.078,3.51,.08);
    box(cream,x,3.19,-.77,.41,.19,.47);
  }
  box(jam,0,1.5,-.87,1.45,3,.24);
  box(0x243450,0,1.93,-.733,1.18,1.56,.075);
  box(brass,0,1.44,-.68,1.31,.064,.046);
  egg(brass,.48,1.03,-.633,.107,.107,.088);
  for(const x of [-2.32,2.32]){
    // Výlohy s dvojicí polic, dortíky a zlatými příčkami.
    box(0x213451,x,1.86,-.885,2.48,2.69,.2);
    box(0x40788a,x,2.54,-.769,2.39,1.03,.04);
    box(cream,x,1.86,-.59,.065,2.52,.11);
    for(const y of [.68,1.45,2.17]){
      box(brass,x,y,-.645,2.51,.095,.34);
      if(!low && y<2)for(const d of [-.84,-.31,.31,.84]){
        const col=d*y>0?0xf88193:0xffc04b;
        egg(col,x+d,y+.205,-.634,.213,.157,.16);
        egg(cream,x+d,y+.305,-.632,.172,.12,.143);
        if(d>0)egg(jam,x+d,y+.423,-.62,.062,.066,.06);
      }
    }
    // Podkrovní okna s půlkruhovou šambránou.
    const y=top-.94;
    box(dark,x,y-.22,-.91,1.51,1.09,.22);
    egg(dark,x,y+.24,-.91,.754,.74,.112);
    egg(0xffc961,x,y+.24,-.793,.608,.59,.056);
    box(0xffd989,x,y-.22,-.77,1.18,.88,.114);
    box(dark,x,y,-.676,.094,1.39,.082);
    box(dark,x,y+.19,-.67,1.34,.097,.092);
    box(cream,x,y-.758,-.78,1.81,.17,.55);
  }
  for(let i=0;i<15;i++){
    const x=(i-7)*.522,c=i%2?cream:jam;
    add(new T.BoxGeometry(.524,.13,.98).rotateX(.45),c,x,3.48,-.54);
    egg(c,x,3.22,-.123,.262,.248,.104);
  }
  box(cream,0,top,-3,8.04,.24,5.84);
  // Dvě rozdílné střechy. Cukrářský štít s koblihou a věž s makronkou.
  if(!variant){
    for(const s of [-1,1]){
      box(jam,s*1.98,top+.86,-3,4.35,.27,5.91,-s*.397);
      box(cream,s*1.98,top+.86,-.156,4.35,.16,.17,-s*.397);
    }
    const shape=new T.Shape();
    shape.moveTo(-4,0);shape.lineTo(4,0);shape.lineTo(0,1.68);shape.closePath();
    add(new T.ExtrudeGeometry(shape,{depth:5.5,bevelEnabled:false}),wall,0,top,-5.91);
    ring(0xe4a153,0,top+.68,-.395,.602,.29);
    ring(0xff78ad,0,top+.68,-.261,.609,.22);
    box(dark,2.67,top+1.06,-3.95,.72,2,.77);
    box(cream,2.67,top+2.03,-3.95,.91,.26,.91);
  }else{
    box(jam,0,top+.27,-3,7.77,.37,5.48);
    add(new T.CylinderGeometry(1.38,1.47,1.06,12),cream,0,top+.92,-2.62);
    add(new T.ConeGeometry(1.82,1.89,12),jam,0,top+2.28,-2.62);
    egg(brass,0,top+3.26,-2.62,.26,.31,.26);
    for(const dy of [-.24,0,.24])egg(dy?0x7ad493:cream,0,top+.03+dy,-.484,.877,.231,.32);
  }
  return finish();
}
