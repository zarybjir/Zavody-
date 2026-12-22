import {Ribbon} from '../js/sim/track.js';

// Všechny police visí nad propastí. Vstupy do výklenků mají shodnou výšku.
const point=([x,y,z,edges='',w=19,gap=false])=>({
  p:[x,y,z],w,gap,bridge:true,drop:true,surf:'cookie',
  L:edges.includes('L')?'wall':'none',R:edges.includes('R')?'wall':'none'
});
function cave(long){
  const east=long?[
    [334,25,120,'LR'],[390,33,155,'R'],[424,40,130,'R'],[438,43,70,'LR',22],
    [401,41,20,'LR',22],[342,36,0,'LR',22],[270,33,12,'L'],[185,29,60,'R'],[119,24,52,'R',24],
    [88,20,0,'R',24],[119,17,-53,'LR',23],[178,16,-66,'LR',23],[245,19,-37,'L'],
    [299,22,-37,'L'],[350,25,-88,'R'],
    [401,24,-133,'R'],[411,20,-202,'LR',22],[351,19,-241,'LR',22],[285,20,-206,'LR']
  ]:[[306,26,70,'R'],[287,28,5,'L'],[247,27,-54,'L'],[259,24,-120,'R']];
  const main={closed:true,points:[
    [-230,22,160,'LR',22],[-178,22,160,'R'],[-137,22,160,'R',17],[-83,22,160,'',17],
    [-39,22,160,'',17],[0,22,160,'',21],[43,22,160,'',17],[103,22,160,'L',17],
    [163,22,160,'L'],[210,22,160,''],[255,22,146,'R'],...east,
    [224,22,-171,'R'],[174,22,-180,'L'],[110,22,-180,'',22],
    [72,22,-180,'',22],[55,22,-180,'',22],[44,22,-180,'',22,true],
    [36,21,-180,'',23],[23,21,-180,'',23],[0,21,-180,'',23],[-53,21,-180,'L'],[-93,23,-176,'LR'],
    [-125,24,-169,'LR'],[-163,30,-123,'L'],[-177,32,-55,'LR',22],[-218,33,-26,'LR',22],
    [-279,31,-43,'LR',22],[-333,26,-18,'LR',22],[-349,23,48,'R'],[-326,22,122,'R'],
    [-288,22,158,'LR',22]
  ].map(point)};
  // Horní římsa je nejprve vlevo. Ve společné síni se úrovně protnou,
  // za ní je vyšší cesta vpravo a nízká police pokračuje rovně.
  const ledge={id:'galerie',ai:[.22,.65],points:[
    [-178,22,160,'',15],[-149,22,148,'',15],[-119,27,141,'',15],
    [-81,32,141,'',15],[-54,27,141,'',15],[-28,22,147,'',15],[0,22,160,'',17],
    [32,22,176,'',16],[64,28,181,'',16],[83,30,181,'',16],
    [96,30,181,'',16,true],[104,29,181,'',17],[118,29,181,'',17],[149,27,181,'',16],
    [183,22,174,'',16],[210,22,160,'',16]
  ].map(point)};
  // Delší bezpečná cesta kolem skoku k hladině podzemního jezera.
  const lagoon={id:'laguna',ai:[.26,.42],points:[
    [174,22,-180,'',18],[140,22,-195,'R'],[106,16,-226,'R',22],
    [64,8,-244,'R',22],[18,5,-236,'R',22],[-13,15,-211,'R',22],
    [-48,21,-184,'',20],[-93,23,-176,'',19]
  ].map(point)};
  const road=new Ribbon(main,0);
  const gap=road.gap0, leap=new Ribbon(ledge,1).gap0;
  const objects=[
    {t:'boost',s:gap-33,w:20},{t:'ramp',s:gap-8,len:8,w:22,h:1.55},
    {t:'boost',rib:'galerie',s:85,w:8},{t:'boost',rib:'galerie',s:leap-29,w:16},
    {t:'ramp',rib:'galerie',atGap:true,s:leap-8,len:8,w:16,h:1.55},
    {t:'ramp',s:gap+59,w:8,len:7,h:1.35},
    ...[.04,.23,.39,.66,.82].map(t=>({t:'items',s:road.len*t})),
    ...[.015,.19,.32,.54,.73,.92].map(t=>({t:'fish',s:road.len*t,n:5,d:2}))
  ];
  return {id:'pendrekova-jeskyne',name:'Pendreková jeskyně',laps:3,scenery:false,
    terrain:{size:1000,res:100,base:-19,lake:-12,amp:0},main,branches:[ledge,lagoon],objects};
}
const base=cave(false);
base.extend=()=>{
  const def=cave(true), length=new Ribbon(def.main,0).len,oldLength=new Ribbon(base.main,0).len;
  def.extension={name:'Rubínový dóm',a:490,b:490+length-oldLength,length,oldLength};
  return def;
};
export default base;
