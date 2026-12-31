// Delší varianty okruhů. Každý úsek nahrazuje oblouk mezi dvěma řídicími body.
// Souřadnice jsou v metrech. Za z a typem úseku následuje klopení a šířka.
// lead a tail = přechodové body před úsekem a za ním: napojují ho na okruh plynule (bez vlásenky
// užší než silnice) a nepočítají se do indexů v path (zkratka cut, zrychlovací pásy).
import {Ribbon} from './track.js';

const routes={
  'piskotova-louka':{name:'Mlýnské údolí',from:12,to:14,
    path:[[-164,23,-53],[-179,26,-117],[-145,21,-181],[-71,10,-215],[-12,6,-275],
      [-38,4,-338,'meadow',-.09],[-112,7,-371],[-178,14,-325],[-218,25,-300],
      [-279,36,-343],[-353,43,-330],[-394,45,-271,'meadow',.13],[-372,39,-207],
      [-301,28,-172],[-263,24,-110]],
    cut:[3,8,[-114,13,-249],[-174,21,-266]]},
  'bonbonove-mesto':{name:'Nadzemní expres',from:27,to:37,
    path:[[308,6,-91,'city'],[371,14,-102,'rail'],[421,26,-59,'rail'],[434,40,12,'rail'],
      [394,51,60,'rail'],[330,54,46,'rail'],[301,51,-19,'rail'],[345,46,-101,'rail'],
      [395,34,-191,'rail'],[373,20,-260,'city'],[309,11,-271,'city'],[288,6,-232,'city']],
    tail:[[292,5,-196,'city'],[280,4,-172,'city']]},
  'cokoladova-sopka':{name:'Lávová kaldera',from:1,to:3,
    path:[[12,6,244,'cliff'],[70,18,289,'rail'],[128,32,308,'rail'],[196,41,287,'rail'],
      [261,52,237,'cliff'],[340,63,236,'cliff',.1],[383,71,297,'cliff',.16],
      [360,62,362,'cliff',.13],[295,46,386,'tunnel'],[205,28,370,'tunnel'],[129,20,350,'rail'],
      [45,24,338,'rail'],[-11,27,297,'rail'],[-18,23,240,'rail'],[0,13,214,'rail']]},
  'cokoladova-spirala':{name:'Kakaový vír',from:30,to:35,
    path:[[-226,4,20,'cliff'],[-302,12,10,'cliff'],[-351,22,-55,'cliff'],[-337,32,-125,'cliff'],
      [-277,44,-148,'rail'],[-233,53,-100,'rail'],[-249,57,-31,'rail'],[-318,54,14,'rail'],
      [-394,43,59,'rail'],[-410,33,138,'rail',-.15],[-355,24,202,'cliff'],[-278,13,216,'cliff'],[-214,6,161,'cliff']]},
  'cokoladovy-kanon':{name:'Rokle ozvěn',from:27,to:30,
    path:[[-159,29,-149,'cliff'],[-130,22,-209,'cliff'],[-59,11,-236,'tunnel'],[-9,6,-299,'tunnel'],
      [-42,4,-361,'tunnel'],[-121,9,-370,'cliff'],[-170,16,-320,'cliff'],[-226,26,-281,'rail'],
      [-301,37,-303,'cliff'],[-368,45,-278,'cliff'],[-391,43,-214,'cliff'],[-342,38,-166,'cliff'],
      [-272,31,-191,'rail'],[-222,28,-174,'cliff']],
    tail:[[-212,27,-145,'cliff']]},
  'cukrova-hora':{name:'Ledovcové serpentiny',from:30,to:32,
    path:[[275,5,137,'cliff'],[343,16,169,'cliff'],[385,29,227,'cliff',.14],
      [353,41,278,'cliff',.14],[283,50,268,'ice'],[204,56,215,'ice'],[140,61,231,'rail'],
      [121,66,286,'cliff',-.16],[168,60,326,'cliff'],[244,48,337,'cliff'],[265,39,391,'cliff'],
      [206,28,433,'cliff'],[107,16,410,'tunnel'],[55,9,338,'tunnel'],[79,5,272,'cliff'],[160,3,226,'tunnel'],[184,3,204,'cliff']],
    tail:[[178,3,172,'cliff']]},
  'cukrova-vata':{name:'Nebeské ostrovy',from:18,to:21,
    path:[[267,24,-140,'rail'],[328,39,-114,'rail'],[385,58,-149,'rail'],[403,68,-222,'cream'],
      [352,64,-279,'cream'],[272,51,-260,'rail'],[222,39,-299,'rail'],[198,27,-368,'cream'],
      [132,21,-395,'cream'],[64,19,-347,'rail'],[68,17,-279,'rail'],[146,21,-238,'rail']],
    tail:[[182,22,-239,'rail'],[206,22,-228,'rail'],[214,22,-206,'rail'],[200,23,-186,'rail']]},
  'karamelove-terasy':{name:'Stará lanovka',from:26,to:29,
    path:[[-202,18,-116,'cliff'],[-247,31,-182,'cliff'],[-329,46,-209,'cliff'],[-397,58,-158,'cliff'],
      [-391,60,-75,'rail'],[-331,51,-7,'rail'],[-335,43,72,'rail'],[-400,32,126,'cliff'],
      [-403,25,196,'cliff'],[-346,20,235,'cliff'],[-288,17,197,'cliff'],[-297,15,120,'tunnel'],
      [-317,10,38,'tunnel'],[-305,7,-45,'rail'],[-300,6,-78,'rail']],
    tail:[[-276,6,-96,'rail'],[-251,6,-89,'rail'],[-242,6,-62,'rail']]},
  'malinovy-motyl':{name:'Dvojitá osmička',from:13,to:17,
    path:[[-276,10,105,'cliff'],[-322,13,174,'rail'],[-375,19,238,'rail'],[-369,24,309,'rail'],
      [-308,30,345,'rail'],[-244,36,309,'rail'],[-253,42,242,'rail'],[-323,47,175,'rail'],
      [-394,52,115,'rail'],[-405,56,48,'cliff'],[-345,48,9,'cliff'],[-278,42,37,'rail'],
      [-246,37,120,'rail'],[-214,32,188,'rail'],[-172,28,187,'cliff']]},
  'pernikove-mestecko':{name:'Hodinářská čtvrť',from:65,to:74,
    lead:[[-44,11.5,-108,'city']],
    path:[[-29,12,-146,'city'],[46,14,-172,'city'],[121,13,-173,'city'],[160,10,-218,'city'],
      [132,6,-267,'city'],[52,4,-272,'city'],[-11,7,-301,'city'],[-57,14,-373,'city'],
      [-136,18,-386,'city'],[-195,17,-329,'city'],[-187,14,-250,'tunnel'],[-138,12,-202,'tunnel'],
      [-162,11,-141,'city'],[-150,11,-104,'city']],
    tail:[[-118,10.5,-90,'city']],
    cut:[1,6,[51,12,-207],[34,10,-241]]},
  'zkusebni':{name:'Duhový autodrom',from:24,to:26,
    lead:[[-48,2,-46,'rail'],[-28,3,-58,'rail'],[-22,4,-84,'rail']],
    path:[[-30,6,-114,'rail'],[-60,13,-162,'rail'],[-116,24,-222,'rail'],[-193,34,-235,'cliff'],
      [-234,40,-293,'cliff'],[-205,36,-354,'cliff'],[-124,28,-366,'cliff'],[-42,20,-329,'rail'],
      [32,14,-352,'rail'],[91,8,-328,'rail'],[106,4,-264,'cliff'],[48,3,-223,'cliff'],
      [0,2,-172,'rail'],[14,2,-100,'rail'],[4,1,-45,'rail']],
    cut:[2,7,[-99,22,-263],[-78,21,-298]]}
};

function point([x,y,z,kind='meadow',bank=0,w]){
  const edge=kind==='meadow'?'curb':'wall';
  return {p:[x,y,z],w:w??(kind==='city'?17:kind==='meadow'?24:20),bank,L:edge,R:edge,
    bridge:kind==='rail'||kind==='ice',drop:false,gap:false,deco:kind==='city'?'houses':kind==='tunnel'?'tunnel':'',
    surf:kind==='ice'||kind==='cream'?kind:'cookie'};
}
function distance(r,p){
  let best=Infinity,s=0;
  for(let i=0;i<r.n;i++){
    const d=(r.px[i]-p[0])**2+(r.py[i]-p[1])**2+(r.pz[i]-p[2])**2;
    if(d<best){best=d;s=r.s[i];}
  }
  return s;
}
// Kratší část hlavní trasy k objetí. Vstupy i výjezdy leží na skutečných
// bodech okruhu, aby hráč i AI projížděli stejnou odbočkou.
const sportCuts = {
  zkusebni: [3,6,[-179,33,-291],[-156,31,-333]],
  'piskotova-louka': [4,7,[-62,9,-302],[-126,13,-310]],
  'pernikove-mestecko': [2,5,[112,10,-212],[86,6,-245]]
};
const originalCache=new WeakMap(), sportCache=new WeakMap();
export function longCourse(def, handling){
  const variant = handling === 'sport' && sportCuts[def.id];
  const cache = variant ? sportCache : originalCache;
  if(def.extend){if(!cache.has(def))cache.set(def,def.extend());return cache.get(def);}
  const plan=routes[def.id];
  if(!plan||def.extension)return def;
  if(cache.has(def))return cache.get(def);
  const {from,to,path,cut,name,lead=[],tail=[]}=plan,route=[...lead,...path,...tail];
  const src=def.main.points,points=src.slice(0,from+1);
  // Po návratu obnovit i zděděné vlastnosti původní silnice.
  const resume=Object.assign({bridge:false,drop:false,gap:false,bank:0,deco:'',surf:'cookie',L:'none',R:'none'},...src.slice(0,to+1));
  const section=route.map(point);
  if(def.id==='zkusebni')for(const p of section)p.bridge=false;
  points.push(...section,resume,...src.slice(to+1));
  const main={...def.main,points},old=new Ribbon(def.main,0),m=new Ribbon(main,0);
  const start=distance(old,src[from].p),end=distance(old,src[to].p);
  const a=distance(m,src[from].p),b=distance(m,src[to].p);
  const shift=s=>s<=start?s:s>=end?s+b-end:a+(s-start)*(b-a)/(end-start);
  const objects=def.objects.filter(o=>o.rib || o.s===undefined || o.s<=start || o.s>=end).map(o=>o.rib||o.s===undefined?o:{...o,s:shift(o.s),...(o.s1===undefined?{}:{s1:shift(o.s1)})});
  const branches=[...(def.branches||[])];
  if(cut){
    const [i,j,...via]=variant || cut;
    const join=k=>{const [x,y,z]=path[k];return [x,y-.08,z];};
    branches.push({id:'spojka',ai:[.08,.82],points:[join(i),...via,join(j)].map(p=>({p,w:12,bridge:false,L:'curb',R:'curb'}))});
    if(!variant)objects.push({t:'boost',rib:'spojka',s:26,d:0,w:6});
  }
  for(let s=a+85;s<b-50;s+=225)objects.push({t:'items',s,n:5},{t:'fish',s:s+36,d:3,n:4});
  for(let i=1;i<path.length-1;i+=4)objects.push({t:'boost',s:distance(m,path[i]),d:i%8===1?3:-3,w:4,len:8});
  // Překážky vybíráme podle prostředí. Každá řada má průjezdnou stopu.
  // Podíly u Duhového autodromu, Nebeských ostrovů a Staré lanovky jsou přepočtené na delší napojení,
  // aby překážky zůstaly na stejných místech silnice.
  const at=f=>a+f*(b-a);
  const crossing=(f,count,period)=>objects.push({t:'walker',s:at(f),d:-6,d1:6,n:count,form:'line',gap:4,period,dphase:.09});
  const heap=(f,d,t='mallow')=>objects.push({t,s:at(f),n:6,form:'tri',d,gap:1.75});
  const slalom=(f,t)=>{for(let j=0;j<4;j++)objects.push({t,s:at(f)+j*21,d:j%2?3:-3});};
  switch(def.id){
    case 'piskotova-louka':heap(.17,-4);heap(.66,4);crossing(.85,2,11);break;
    case 'bonbonove-mesto':crossing(.14,3,7);crossing(.78,4,10);break;
    case 'cokoladova-sopka':heap(.32,4,'gumball');heap(.7,-4,'gumball');break;
    case 'cokoladova-spirala':slalom(.18,'jelly');heap(.82,3);break;
    case 'cokoladovy-kanon':slalom(.28,'gumball');heap(.72,-4);break;
    case 'cukrova-hora':heap(.1,4);slalom(.73,'mallow');break;
    case 'cukrova-vata':heap(.364,-3);heap(.546,3);heap(.81,-4);break;
    case 'karamelove-terasy':crossing(.294,2,9);slalom(.597,'jelly');break;
    case 'malinovy-motyl':slalom(.39,'mallow');slalom(.75,'gumball');break;
    case 'pernikove-mestecko':crossing(.15,2,8);crossing(.45,3,7);crossing(.85,3,6);break;
    case 'zkusebni':slalom(.221,'jelly');heap(.54,3);crossing(.792,2,8);break;
  }
  const size=Math.max(def.terrain.size,Math.ceil((Math.max(...route.map(p=>Math.max(Math.abs(p[0]),Math.abs(p[2]))))+58)/20)*40);
  // Na původní silnici zůstávají nájezdy na objekt zachované i po posunu kilometráže.
  const out={...def,main,branches,objects,clear:(def.clear||[]).map(([l,h,r])=>[shift(l),shift(h),r]),
    terrain:{...def.terrain,size,res:Math.round(size/(def.terrain.size/def.terrain.res))},
    extension:{name,a,b,length:m.len,oldLength:old.len,shift}};
  cache.set(def,out);return out;
}
