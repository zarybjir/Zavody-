// Závodní výstroj a karoserie. Lokální +Z je předek vozu.
import * as T from 'three';
import { workshop } from './workshop.js';

const dark=0x291832, gold=0xffb028, milk=0xffefcf, red=0xf42849;
const cache=new Map();
function shared(key,build){
  if(!cache.has(key))cache.set(key,build());
  return cache.get(key);
}

const SCARVES=[0xe91b3c,0x2279cb,0xe4491e,0x009481,0xe84895,0x197e95,0xf34925,0xf6a312,0x00cbc7,0xf7284e,0xff9634];
const WINGS=[[.84,.965,.13],[.93,.86,.09],[.78,1.04,.18],[.88,.97,.06],[.77,.86,.14],[.95,.917,.19],[.89,.94,.085],[.84,.93,.125],[.92,1.02,.16]];
const REAR=[-.90,-.80,-.90,-.88,-.88,-.86,-.90,-.91,-.92];

// Pořadí dvojic od středu umožní rozsvítit celý ukazatel jediným vykreslením.
export function turboLights(car,at=null){   // at = [výška, hloubky dvojic od středu, x první dvojice] na zádi modelu, jinak pod křídlem
  const {box,finish}=workshop(true);
  for(let i=0;i<3;i++)for(const s of [-1,1])
    box(milk,s*((at?.[4]??.055)+i*.103),at?at[0]:WINGS[car][1]-.008,at?at[1+i]:REAR[car]-.232,.084,.061,.019);
  const g=finish(), mesh=new T.Mesh(g,new T.MeshBasicMaterial());
  mesh.userData.pairSize=(g.index||g.attributes.position).count/3;
  mesh.visible=false;
  return mesh;
}

// Dva cípy šály mají společný uzel, vlastní fázi vlny a kratší dosah v klidu.
export function scarfRibbon(id){
  const g=new T.BufferGeometry(), steps=14, indices=[], colors=[];
  const pos=new T.BufferAttribute(new Float32Array(2*(steps+1)*2*3),3);
  pos.setUsage(T.DynamicDrawUsage);
  for(let j=0;j<2;j++)for(let i=0;i<=steps;i++){
    const a=2*(j*(steps+1)+i), col=new T.Color(i===10||i===12?milk:SCARVES[id]);
    colors.push(col.r,col.g,col.b,col.r,col.g,col.b);
    if(i<steps)indices.push(a,a+1,a+2,a+2,a+1,a+3);
  }
  g.setIndex(indices);
  g.setAttribute('position',pos);
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh.frustumCulled=false;
  mesh.userData.update=(time,speed,turn,boost)=>{
    const wind=Math.min(1.3,speed+(boost?.35:0));
    for(let j=0;j<2;j++)for(let i=0;i<=steps;i++){
      const u=i/steps, phase=time*15-u*8+j*1.6;
      const x=.18+u*(.31+j*.122+wind*(.19*turn+.054*Math.cos(phase)));
      const y=.42+u*(.094-j*.094+wind*(.143+.068*Math.sin(phase)));
      const z=-.34-u*(.41-j*.075+.476*wind);
      const a=2*(j*(steps+1)+i), w=.066-.018*u;
      pos.setXYZ(a,x-.026,y+w,z);
      pos.setXYZ(a+1,x+.026,y-w,z);
    }
    pos.needsUpdate=true;
    g.computeVertexNormals();
  };
  mesh.userData.update(0,0,0,false);
  return mesh;
}

// Jezdec má vlastní síť se středem v sedadle, která se naklání s řízením.
export function racer(look,simple,steering=false,part='all') {
  const id=look.id;
  return shared('pilot'+id+simple+steering+part,()=>{
    const {add,egg,box,ring,finish,n}=workshop(simple);
    const fur=id===2?0x423342:look.head, ear=id===2?dark:look.ear;
    const scarf=SCARVES[id];
    const y=.70, z=-.08;
    if(part!=='head'){
      egg(look.kart,0,.24,z,.284,.34,.25);
      egg(milk,0,.21,.115,.19,.24,.1);
      for(const side of [-1,1]) {
        egg(fur,side*.26,.22,.115,.09,.11,.21);
        if(!steering)egg(milk,side*.246,.235,.301,.104,.10,.10);
        // Kožené popruhy a přezky pilotní kombinézy.
        box(0x592439,side*.13,.243,.195,.054,.295,.042,-side*.24);
        box(gold,side*.128,.225,.224,.068,.061,.022);
      }
      ring(scarf,0,.404,z,.282,.088,'y',.9);
      egg(scarf,.183,.42,-.34,.109,.112,.105);
      if(simple||part==='all')for(let j=0;j<2;j++){
        const path=new T.CatmullRomCurve3([new T.Vector3(.18,.42,-.34),new T.Vector3(.26,.4,-.39),
          new T.Vector3(.31+j*.04,.45-j*.08,-.46),new T.Vector3(.36+j*.04,.43-j*.09,-.54+j*.05)]);
        add(new T.TubeGeometry(path,9,.044,6,false),scarf,0,0,0);
      }
      // Lem šály a kožená manžeta pod rukavicí.
      ring(milk,0,.438,z,.308,.013,'y',.9);
      for(const side of [-1,1])egg(scarf,side*.25,.22,.238,.101,.105,.055);
    }
    if(part==='body')return finish();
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
      if(id===9)egg(milk,side*.243,y-.043,.196,.181,.113,.1,side*.24);
      if(id===10)add(new T.ConeGeometry(.097,.315,10).rotateZ(-side*.28),gold,side*.20,y+.354,z);
      if(id===8)egg(dark,side*.213,y+.022,.218,.2,.125,.061,side*.21);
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
    // Proužky na řemínku a vousky na lících.
    if(!simple)for(const side of [-1,1]){
      for(let j=0;j<3;j++)box(milk,side*(.119+j*.044),y+.116,-.452+j*.015,.017,.036,.021);
      if(id<3||id===4||id===5)for(const a of [-.16,.19]){
        add(new T.CylinderGeometry(.004,.008,.244,5).rotateZ(Math.PI/2+a*side),0x6a3645,side*.252,y-.112,.292);
      }
    }
    const geo=finish();
    if(part==='head'){
      geo.translate(0,-.45,.08);
      geo.computeBoundingBox();geo.computeBoundingSphere();
    }
    return geo;
  });
}

// Osou kola je X. Zaoblené rameno a dvě drážky jsou součástí gumy.
export function tyre(simple,color=0xe93868,car=0) {
  return shared('tyre:'+simple+':'+color+':'+car,()=>{
    const {add,ring,finish}=workshop(true),n=simple?18:32;
    const profile=[[0,-.157],[.31,-.157],[.368,-.137],[.397,-.092]];
    if(!simple)profile.push([.397,-.055],[.384,-.048],[.384,-.033],[.397,-.026],[.397,.026],[.384,.033],[.384,.048],[.397,.055]);
    profile.push([.397,.092],[.368,.137],[.31,.157],[0,.157]);
    add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n).rotateZ(-Math.PI/2),0x20182c,0,0,0);
    const hub=(r,x,h,c)=>add(new T.CylinderGeometry(r,r,h,n).rotateZ(-Math.PI/2),c,x,0,0);
    hub(.262,.16,.016,0x443c5c);
    ring(color,.157,0,0,.302,.015,'x');
    ring(0xffdf96,.169,0,0,.256,.018,'x');
    const spokes=[6,5,7,5,6,8,5,7,4][car];
    for(let j=0;j<spokes;j++){
      const a=j*2*Math.PI/spokes;
      add(new T.BoxGeometry(.046,.18,.056).rotateX(.23).translate(.183,.165,0).rotateX(a),color,0,0,0);
      if(!simple)add(new T.CylinderGeometry(.015,.015,.025,6).rotateZ(-Math.PI/2),milk,.226,.083*Math.cos(a),.083*Math.sin(a));
    }
    hub(.113,.195,.04,0xc57731);hub(.061,.219,.03,gold);
    if(!simple)for(let j=0;j<20;j++){
      const a=j*Math.PI/10;
      for(const s of [-1,1])add(new T.BoxGeometry(.084,.014,.052).rotateY(s*.38).rotateX(a),0x392c41,s*.077,.396*Math.cos(a),.396*Math.sin(a));
      if(j%5<3)add(new T.BoxGeometry(.008,.025,.048).translate(.151,.336,0).rotateX(a),milk,0,0,0);
    }
    return finish();
  });
}

// Každá karoserie má vlastní šířku, výšku a profil spoileru.
export function trim(car,color,simple) {
  return shared('body'+car+color+simple,()=>{
    const {add,egg,ring,box,finish}=workshop(simple);
    const [span,h,tip]=WINGS[car];
    const rear=REAR[car];
    const z=rear-.065;
    box(dark,0,h-.008,z-.144,.65,.092,.035);
    if(car>=7){
      const pastry=car===7, accent=pastry?0x99cc32:0x26cbe2, enamel=pastry?0xb95d21:0x29227d;
      egg(dark,0,.316,0,.56,.117,.975);
      egg(0x563444,0,.62,-.13,.37,.13,.43);
      egg(0x442342,0,.757,-.45,.35,.32,.11);
      egg(enamel,0,.45,-.715,.503,.21,.312);
      // Zaoblený přední nárazník. Barevná lišta navazuje na boky.
      for(const [dy,r,c] of [[0,.065,dark],[.065,.038,accent],[.109,.015,milk]]){
        const points=[-1,-.84,-.56,0,.56,.84,1].map(u=>
          new T.Vector3(.535*u,.232+dy+.047*u*u,1.023-.29*u*u));
        add(new T.TubeGeometry(new T.CatmullRomCurve3(points),16,r,8,false),c,0,0,0);
      }
      for(const s of [-1,1]){
        add(new T.CylinderGeometry(.076,.076,1.45,10).rotateZ(Math.PI/2),dark,0,.4,s*.6);
        egg(enamel,s*.427,.439,0,.167,.18,.81);
        egg(accent,s*.494,.49,.015,.11,.105,.63);
        egg(milk,s*.542,.519,0,.066,.029,.48);
        egg(enamel,s*.39,.555,-.877,.15,.117,.143);
        if(pastry){
          egg(dark,s*.369,.515,.886,.119,.113,.108);
          ring(gold,s*.369,.515,.972,.091,.018);
          egg(milk,s*.369,.515,.974,.08,.08,.05);
        }else{
          // Tři šikmé žábry po stranách kokpitu.
          for(let j=0;j<3;j++)
            add(new T.BoxGeometry(.033,.144,.045).rotateX(-.38),dark,s*.605,.475,.06+j*.093);
        }
      }
    }
    if(car===6){
      // Jednomístný kokpit a nápravy místo pevných kol z původního modelu.
      box(dark,0,.365,0,1.04,.19,1.69);
      egg(0x9a4025,0,.586,-.21,.425,.17,.442);
      egg(0x6a2c20,0,.75,-.473,.36,.33,.13);
      for(const s of [-1,1]){
        egg(0xcf561c,s*.428,.547,-.085,.14,.212,.707);
        egg(gold,s*.441,.696,-.085,.106,.064,.58);
        add(new T.CylinderGeometry(.076,.076,1.45,10).rotateZ(Math.PI/2),dark,0,.4,s*.6);
        ring(gold,s*.278,.568,.845,.087,.024);
        egg(milk,s*.278,.568,.854,.081,.081,.063);
      }
    }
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
      const y=[.42,.42,.36,.4,.36,.34,.39,.39,.4][car];
      // Koncovka s keramickým vnitřkem, objímkami a zapuštěným ústím.
      add(new T.CylinderGeometry(.124,.116,.274,16).rotateX(Math.PI/2),0x57405b,s*.28,y,rear-.088);
      for(const dz of [.12,.205])ring(0xffd489,s*.28,y,rear-dz,.121,.014);
      add(new T.CircleGeometry(.098,18).rotateY(Math.PI),0x180e24,s*.28,y,rear-.226);
      ring(0xcf4625,s*.28,y,rear-.228,.071,.008);
      if(!simple){
        // Koncové štítky a šikmé pruhy křídla.
        for(let i=0;i<3;i++){
          const u=.62+i*.076;
          add(new T.BoxGeometry(.045,.018,.245).rotateY(s*.25).rotateZ(s*tip*u*2),i===1?gold:milk,s*u*span,h+tip*u*u+.058,z+.16*u*u);
        }
        egg(gold,s*(span+.044),h+tip,z+.15,.012,.066,.108);
        egg(0x612445,s*(span+.054),h+tip,z+.15,.009,.041,.08);
      }
    }
    // Nízký difuzor mezi koncovkami.
    box(dark,0,.209,z-.035,.94,.06,.22);
    for(const x of [-.43,-.14,.14,.43])box(0x54314a,x,.229,z-.083,.025,.106,.236);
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

export function brakeStrip(car=3){
  return shared('brzda'+car,()=>{
    const {box,finish}=workshop(true);
    const rear=REAR[car];
    if(car===3)for(let i=-3;i<=3;i++)box(0xffffff,i*.06,.74,-1.015,.052,.045,.02);
    for(const side of [-1,1])for(const i of [-1,0,1])box(0xffffff,side*.39+i*.037,.604,rear-.145,.029,.045,.014);
    return finish();
  });
}

// Dvě závodní karoserie na podvozku dortíku. Všechny díly mají společnou geometrii.
export function prizeKart(mint,simple){
  const {box,egg,ring,finish}=workshop(simple);
  const paint=mint?0x25d9b4:0xc01848, stripe=mint?milk:gold;
  box(dark,0,.37,0,1.14,.28,1.77);
  box(paint,0,.55,0,1.21,.23,1.82);
  egg(paint,0,.64,.65,.6,.18,.49);
  egg(dark,0,.66,-.08,.44,.07,.5);
  egg(dark,0,.76,-.47,.36,.25,.13);
  for(const s of [-1,1]){
    egg(paint,s*.52,.625,0,.16,.22,.85);
    box(stripe,s*.64,.6,0,.04,.08,1.12);
    egg(milk,s*.34,.63,.94,.13,.09,.08);
    box(dark,s*.32,.8,-.81,.062,.5,.08);
    if(mint){
      box(stripe,s*.13,.812,.73,.083,.025,.51);
      box(paint,s*.69,1.08,-.83,.07,.23,.37);
    }else{
      egg(0xfc2858,s*.22,.8,.68,.14,.145,.14);
      box(0x397635,s*.18,.98,.68,.026,.23,.026,-s*.44);
      egg(stripe,s*.61,.97,-.8,.12,.32,.21,-s*.35);
    }
    ring(stripe,s*.31,.43,-.93,.11,.027);
  }
  box(stripe,0,1.05,-.86,1.42,.09,.29);
  return finish();
}

export function antenna(kind){
  return shared('antenna'+kind,()=>{
    const {box,egg,finish}=workshop(true);
    box(dark,.49,1.22,-.7,.026,1.21,.026);
    if(kind===1){
      for(let x=0;x<4;x++)for(let y=0;y<3;y++)
        box((x+y)%2?milk:dark,.54+x*.1,1.76-y*.1,-.7,.101,.101,.022);
    }else{
      egg(gold,.49,1.77,-.7,.15,.15,.085);
      for(let i=0;i<5;i++){
        const a=i*Math.PI*.4;
        box(gold,.49-.13*Math.sin(a),1.77+.13*Math.cos(a),-.7,.105,.18,.064,a);
      }
    }
    return finish();
  });
}
