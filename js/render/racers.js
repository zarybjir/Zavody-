// Závodní výstroj a karoserie. Lokální +Z je předek vozu.
import * as T from 'three';
import { workshop } from './workshop.js';

const dark=0x291832, gold=0xffb028, milk=0xffefcf, red=0xf42849;
const cache=new Map();
function shared(key,build){
  if(!cache.has(key))cache.set(key,build());
  return cache.get(key);
}

// Jezdec má vlastní síť se středem v sedadle, která se naklání s řízením.
export function racer(look,simple,steering=false) {
  const id=look.id;
  return shared('pilot'+id+simple+steering,()=>{
    const {add,egg,box,ring,finish,n}=workshop(simple);
    const fur=id===2?0x423342:look.head, ear=id===2?dark:look.ear;
    const scarf=[0xe91b3c,0x2279cb,0xe4491e,0x009481,0xe84895,0x197e95,0xf34925,0xf6a312][id];
    const y=.70, z=-.08;
    egg(look.kart,0,.24,z,.284,.34,.25);
    egg(milk,0,.21,.115,.19,.24,.1);
    for(const side of [-1,1]) {
      egg(fur,side*.26,.22,.115,.09,.11,.21);
      if(!steering)egg(milk,side*.246,.235,.301,.104,.10,.10);
      // Kožené popruhy a přezky pilotní kombinézy.
      box(0x592439,side*.13,.243,.195,.054,.295,.042,-side*.24);
      box(gold,side*.128,.225,.224,.068,.061,.022);
    }
    // Silueta podle druhu. Uši, tváře a ostny jsou skutečný objem.
    if(id===6) for(let j=0;j<11;j++){
      const a=j*2.4;
      add(new T.ConeGeometry(.152,.39,7).rotateX(-1.9).rotateZ(a),ear,
        .305*Math.sin(a),y+.24*Math.cos(a),-.365);
    }
    egg(fur,0,y,z,.466,.407,.39);
    for(const side of [-1,1]){
      const x=side*.318;
      if(id===4){
        egg(fur,x*.74,y+.48,z,.116,.34,.117,-side*.22);
        egg(ear,x*.74,y+.49,z+.048,.075,.27,.09,-side*.22);
      }else if(id===3){
        egg(ear,side*.43,y-.018,z,.147,.31,.17,side*.21);
      }else if(id===7||id===6){
        egg(ear,x,y+.256,z,.162,.164,.115);
        egg(0xfc9982,x,y+.256,z+.061,.105,.106,.074);
      }else{
        const h=id===5?.49:.38;
        // Zaoblený trojúhelník se sametovým vnitřkem.
        for(const inner of [false,true]){
          const g=new T.LatheGeometry([[.001,0],[.18,.03],[.15,.14],[.045,h-.03],[.012,h],[0,h]].map(p=>new T.Vector2(...p)),n);
          g.scale(inner?.68:1,inner?.78:1,inner?.28:.65).rotateZ(-side*.36);
          add(g,inner?0xff8e94:ear,side*.235,y+.175,z+(inner?.089:0));
        }
      }
      if(id<2||id===5)for(let j=0;j<2;j++)
        egg(id===1?0x554553:0xb85927,side*(.10+j*.115),y+.264-j*.025,-.329+j*.013,.04,.109,.041,-side*.32);
      if(id===2||id===5||id===6)egg(milk,side*.138,y-.05,.215,.194,.19,.104,-side*.22);
      // Oči se dvěma odlesky a líčka.
      egg(dark,side*.179,y+.015,.276,.067,.093,.045);
      egg(0xffffff,side*.179-.018,y+.055,.318,.023,.027,.014);
      if(!simple)egg(0x87edff,side*.179+.02,y-.021,.317,.011,.012,.008);
      egg(0xff9187,side*.276,y-.079,.207,.066,.032,.024);
      egg(milk,side*.069,y-.097,.284,.103,.08,.08);
    }
    egg(id<3||id===4?0xdc5b66:dark,0,y-.058,.362,.048,.035,.029);
    // Letecké brýle s mosaznými přezkami na čele.
    ring(dark,0,y+.116,z,.431,.046,'y',.86);
    ring(0x935028,0,y+.118,z,.439,.023,'y',.86);
    box(gold,0,y+.117,-.488,.162,.098,.028);
    box(dark,0,y+.117,-.505,.1,.047,.015);
    for(const side of [-1,1]){
      egg(dark,side*.15,y+.218,.206,.158,.144,.086);
      ring(gold,side*.15,y+.218,.263,.114,.023);
      egg(0x19547b,side*.15,y+.218,.27,.107,.107,.041);
      egg(0x92f6ff,side*.15-.027,y+.255,.306,.054,.018,.009,.5);
    }
    ring(scarf,0,.404,z,.282,.088,'y',.9);
    egg(scarf,.183,.42,-.34,.109,.112,.105);
    for(let j=0;j<2;j++){
      const path=new T.CatmullRomCurve3([new T.Vector3(.18,.42,-.34),new T.Vector3(.26,.4,-.39),
        new T.Vector3(.31+j*.04,.45-j*.08,-.46),new T.Vector3(.36+j*.04,.43-j*.09,-.54+j*.05)]);
      add(new T.TubeGeometry(path,9,.044,6,false),scarf,0,0,0);
    }
    return finish();
  });
}

export function tyre(simple) {
  return shared('tyre'+simple,()=>{
    const {add,egg,ring,finish,n}=workshop(simple);
    const profile=[[0,-.157],[.31,-.157],[.368,-.137],[.397,-.092],[.397,.092],[.368,.137],[.31,.157],[0,.157]];
    add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n*2).rotateZ(-Math.PI/2),0x402337,0,0,0);
    for(const s of [-1,1])ring(0x9c5e40,s*.105,0,0,.383,.012,'x');
    ring(gold,.158,0,0,.288,.021,'x');
    ring(0xfa486e,.16,0,0,.22,.052,'x');
    egg(gold,.177,0,0,.043,.117,.117);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      egg(milk,.197,Math.sin(a)*.177,Math.cos(a)*.177,.023,.034,.034);
    }
    if(!simple)for(let j=0;j<16;j++)for(const s of [-1,1]){
      const a=j*Math.PI/8;
      add(new T.BoxGeometry(.115,.014,.042).rotateY(s*.38).rotateX(a),0x69374a,s*.054,.396*Math.cos(a),.396*Math.sin(a));
    }
    return finish();
  });
}

// Každá karoserie má vlastní šířku, výšku a profil spoileru.
export function trim(car,color,simple) {
  return shared('body'+car+color+simple,()=>{
    const {add,egg,ring,box,finish}=workshop(simple);
    const [span,h,tip]=[[.84,.965,.13],[.93,.86,.09],[.78,1.04,.18],[.88,.97,.06],[.77,.86,.14],[.95,.917,.19]][car];
    const rear=[-.90,-.80,-.90,-.88,-.88,-.86][car];
    const z=rear-.065;
    // Dvouvrstvé křídlo s vykrojenou hranou, lakovanými konci a startovními pruhy.
    const path=new T.CatmullRomCurve3([-1,-.8,0,.8,1].map(t=>new T.Vector3(span*t,h+tip*t*t,z+.16*t*t)));
    for(const [dy,c] of [[-.042,dark],[.005,color]]){
      const g=new T.TubeGeometry(path,20,.054,8,false);
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const a=path.getPointAt(Math.floor(i/9)/20);
        p.setZ(i,a.z+(p.getZ(i)-a.z)*2.65);
      }
      g.computeVertexNormals();add(g,c,0,dy,0);
    }
    for(const s of [-1,1]){
      box(gold,s*.36,(h+.5)/2,z+.065,.058,h-.45,.11,-s*.13);
      egg(color,s*span,h+tip,z+.15,.048,.126,.19);
      box(milk,s*.094,h+.066,z,.079,.014,.273);
      egg(dark,s*.36,.608,rear-.025,.176,.099,.09);
      ring(gold,s*.39,.608,rear-.109,.076,.014,'z',.77);
      egg(red,s*.39,.608,rear-.11,.078,.054,.034);
      egg(0xffbb8f,s*.39,.627,rear-.14,.045,.014,.009);
      ring(gold,s*.28,[.42,.42,.36,.4,.36,.34][car],rear-.205,.112,.017);
      egg(dark,s*.28,[.42,.42,.36,.4,.36,.34][car],rear-.202,.1,.1,.018);
    }
    box(dark,0,.295,z,.39,.148,.085);
    for(let i=-2;i<=2;i++)box(gold,i*.069,.297,z-.045,.026,.105,.014);
    return finish();
  });
}

// Dortík má skutečný otvor pro sedadlo. Poloměr profilu se ve směru jízdy protáhne.
export function cakeKart(color,simple) {
  const {add,egg,ring,box,finish,n}=workshop(simple);
  const cocoa=0x702d31, jam=0xcc163e;
  function layer(c,profile) {
    add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n*3).scale(1,1,1.48),c,0,0,0);
  }
  for(const z of [-.6,.6])add(new T.CylinderGeometry(.084,.084,1.43,10).rotateZ(Math.PI/2),gold,0,.4,z);
  layer(dark,[[0,.2],[.52,.2],[.62,.28],[.62,.39],[0,.39]]);
  layer(cocoa,[[.6,.33],[.638,.36],[.646,.49],[.63,.69],[0,.69]]);
  layer(milk,[[.63,.44],[.658,.46],[.658,.55],[.63,.57]]);
  layer(jam,[[.65,.48],[.665,.49],[.665,.52],[.65,.53]]);
  layer(color,[[.625,.64],[.665,.67],[.67,.75],[.65,.8],[.61,.835],[.43,.835],[.385,.78],[.38,.66]]);
  layer(dark,[[.389,.78],[.355,.66],[0,.66]]);
  ring(gold,0,.833,0,.414,.018,'y',1.48);
  egg(dark,0,.78,-.443,.337,.245,.102);
  egg(jam,0,.79,-.374,.287,.196,.06);
  egg(dark,0,.797,.464,.112,.108,.103);
  // Zapuštěný zadní panel a mřížka mezi výfuky.
  box(dark,0,.56,-.965,.445,.182,.087);
  for(let i=-2;i<=2;i++)box(gold,.073*i,.56,-1.014,.024,.122,.017,-.2);
  box(gold,0,.74,-.988,.47,.074,.044);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,x=Math.sin(a),z=Math.cos(a);
    egg(color,.638*x,.68,.95*z,.065,.09+.069*Math.sin(i*7)**2,.077);
    if(!simple)egg(milk,.564*x,.84,.83*z,.067,.048,.067);
  }
  for(const s of [-1,1]){
    egg(cocoa,s*.28,.399,-.863,.139,.138,.222);
    egg(dark,s*.36,.6,-.787,.18,.118,.165);
    egg(gold,s*.279,.53,.835,.154,.135,.099);
    egg(0xffface,s*.279,.53,.884,.121,.102,.072);
    egg(milk,s*.185,.868,.716,.129,.104,.118);
    egg(red,s*.185,.969,.716,.085,.097,.083);
    egg(0xffcaba,s*.185-.03,1.007,.78,.021,.027,.014);
    egg(0x43ac49,s*.225,1.05,.716,.073,.02,.036,.33*s);
    if(!simple)for(let i=0;i<24;i++){
      const a=i*2.4;
      egg(i%2?milk:gold,s*(.53+.066*Math.sin(a)),.862,.41*Math.cos(a),.014,.016,.034,a);
    }
  }
  return finish();
}

// Volant a obě rukavice mají společný střed otáčení.
export function steeringGear(simple) {
  return shared('volant'+simple,()=>{
    const {egg,box,ring,finish}=workshop(simple);
    ring(dark,0,0,0,.22,.031);
    box(gold,0,0,0,.411,.042,.032);
    box(gold,0,-.116,0,.036,.191,.035);
    egg(red,0,0,-.022,.069,.069,.044);
    for(const side of [-1,1]){
      egg(milk,side*.221,0,-.016,.088,.09,.092);
      egg(milk,side*.163,.039,-.055,.046,.039,.045);
      egg(red,side*.228,0,-.098,.041,.043,.015);
    }
    return finish();
  });
}

export function brakeStrip(){
  return shared('brzda',()=>{
    const {box,finish}=workshop(true);
    for(let i=-3;i<=3;i++)box(0xffffff,i*.06,.74,-1.015,.052,.045,.02);
    return finish();
  });
}
