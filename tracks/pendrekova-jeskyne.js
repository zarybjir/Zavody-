import {Ribbon} from '../js/sim/track.js';

// Všechny police visí nad propastí. Vstupy do výklenků mají shodnou výšku.
const point=([x,y,z,edges='',w=19,gap=false])=>({
  p:[x,y,z],w,gap,bridge:true,drop:true,surf:'cookie',
  L:edges.includes('L')?'wall':'none',R:edges.includes('R')?'wall':'none'
});
function cave(long){
  const east=long?[
    [334,25,120,'LR'],[397,33,178,'LR',23],[446,40,148,'LR',23],[462,43,70,'LR',22],
    [401,41,20,'LR',22],[342,36,0,'LR',22],[270,33,12,'L'],[185,29,60,'R'],[119,24,52,'R',24],
    [88,20,0,'LR',24],[119,17,-53,'LR',25],[178,16,-66,'LR',23],[245,19,-37,'L'],
    [299,22,-37,'LR',23],[350,25,-88,'R'],
    [433,24,-133,'R'],[443,20,-226,'LR',22],[351,19,-276,'LR',22],[285,20,-206,'LR']
  ]:[
    // Dvojitá vracečka – stoupání po vnější stěně, potom prudký sjezd.
    [296,25,120,'R',21],[303,29,85,'R',21],[277,34,60,'R',21],
    [211,38,57,'LR',22],[175,38,38,'LR',22],[169,35,6,'LR',22],
    [193,31,-18,'LR',22],[240,24,-26,'L',21],[285,19,-49,'R',21],
    [291,18,-89,'R',21],[258,21,-128,'R']
  ];
  const main={closed:true,points:[
    [-230,22,160,'LR',22],[-178,22,160,'R',25],[-144,22,174,'R',25],[-109,19,201,'R',23],[-76,17,195,'R',23],
    [-39,22,169,'',19],[0,22,160,'',21],[43,22,142,'L',19],[77,27,110,'L',20],
    [111,30,107,'L',20],[145,26,132,'L',20],
    [176,22,157,'L'],[210,22,160,''],[255,22,146,'R'],...east,
    [224,22,-171,'LR',23],[174,22,-180,'L'],[138,22,-165,'L',21],[105,24,-160,'L',21],
    [75,22,-175,'',22],[55,22,-180,'',22],[44,22,-180,'',22,true],
    [36,21,-180,'',23],[23,21,-180,'',23],[0,21,-180,'',23],[-53,21,-180,'L'],[-93,23,-176,'LR'],
    [-132,29,-154,'LR'],[-147,34,-119,'LR',21],[-174,37,-92,'L',22],
    [-214,36,-100,'',22],[-253,30,-137,'R',20],[-299,27,-137,'R',22],
    [-322,23,-104,'R',22],[-305,20,-68,'',24],[-252,18,-43,'LR',22],
    [-229,21,-9,'LR',22],[-244,26,24,'R',21],[-291,31,37,'LR',22],
    [-331,33,58,'R',22],[-343,30,93,'LR',23],[-326,25,131,'LR',22],
    [-288,22,158,'LR',22]
  ].map(point)};
  // Horní římsa je nejprve vlevo. Ve společné síni se úrovně protnou,
  // za ní je vyšší cesta vpravo a druhá cesta stoupá do esíčka.
  const ledge={id:'galerie',ai:[.22,.65],points:[
    [-178,22,160,'',15],[-149,22,148,'',15],[-119,27,141,'',15],
    [-81,32,141,'',15],[-54,27,141,'',15],[-28,22,147,'',15],[0,22,160,'',17],
    [32,22,176,'',16],[64,28,181,'',16],[83,30,181,'',16],
    [96,30,181,'',16,true],[104,29,181,'',17],[118,29,181,'',17],[149,27,181,'',16],
    [183,22,174,'',16],[210,22,160,'',16]
  ].map(point)};
  // Delší bezpečná cesta kolem skoku k hladině podzemního jezera.
  const lagoon={id:'laguna',ai:[.26,.42],points:[
    [174,22,-180,'',18],[140,22,-195,'R'],[106,16,-226,'LR',22],
    [64,8,-244,'LR',22],[18,5,-236,'R',22],[-13,15,-211,'R',22],
    [-48,21,-184,'',20],[-93,23,-176,'',19]
  ].map(point)};
  // Přechody z galerie na hlavní cestu. Obě ústí jsou otevřená.
  const links=[
    {id:'sestup',points:[[-119,27,141],[-104,29,148],[-93,22,171],[-76,17,195]]},
    {id:'prulom',points:[[32,22,176],[52,25,171],[65,26,156],[78,26,139],[95,30,115],[111,30,107]]}
  ].map(({id,points})=>({id,linkFrom:ledge.id,ai:[0,0],points:points.map((p,i)=>point([...p,id==='prulom'&&i===2?'LR':'',14]))}));
  const road=new Ribbon(main,0);
  const gap=road.gap0, leap=new Ribbon(ledge,1).gap0;
  // Pevné pendreky mají společnou pozici pro fyziku, AI i kreslení.
  const spires=[[-132,-154,3],[-174,-92,-3],[-299,-137,2.7],[-252,-43,-2.8],[-291,37,2.8]].map(([x,z,d])=>{
    const i=road.px.findIndex((v,i)=>Math.hypot(v-x,road.pz[i]-z)<1);
    const s=road.s[i],p=road.at(s,d,{});
    return {...p,s,d,r:1.75,top:p.y+9};
  });
  const objects=[
    // Přesná stopa na delších trasách vyváží kratší skoky.
    {t:'boost',s:179,d:-2,w:6},{t:'boost',s:393,d:2,w:6},
    {t:'boost',rib:'laguna',s:110,d:-2,w:7},{t:'boost',rib:'laguna',s:225,d:2,w:7},
    {t:'boost',s:gap-33,w:20},{t:'ramp',s:gap-8,len:8,w:22,h:1.55},
    {t:'boost',rib:'galerie',s:85,w:8},{t:'boost',rib:'galerie',s:leap-29,w:16},
    {t:'ramp',rib:'galerie',atGap:true,s:leap-8,len:8,w:16,h:1.55},
    {t:'ramp',s:gap+59,w:8,len:7,h:1.35},
    ...[.04,.23,.39,.66,.82].map(t=>({t:'items',s:road.len*t})),
    ...[.015,.19,.32,.54,.73,.92].map(t=>({t:'fish',s:road.len*t,n:5,d:2}))
  ];
  return {id:'pendrekova-jeskyne',name:'Pendreková jeskyně',laps:3,scenery:false,
    terrain:{size:1000,res:100,base:-19,lake:-12,amp:0},main,branches:[ledge,lagoon,...links],objects,spires};
}
const base=cave(false);
base.extend=()=>{
  const def=cave(true), length=new Ribbon(def.main,0).len,oldLength=new Ribbon(base.main,0).len;
  def.extension={name:'Rubínový dóm',a:548,b:548+length-oldLength,length,oldLength};
  return def;
};
export default base;
