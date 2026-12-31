// Trojice na širokých úsecích. Vzdálenost první hvězdy, rozestup a tři boční polohy.
// Druhá tabulka na každém řádku platí jen pro delší variantu okruhu.
const routes = {
  zkusebni: [[[1410,36,-2.5,2,-1]], [[1458,28,2,-.8,2.2]]],
  'bonbonove-mesto': [[[96,40,-2,2,-1],[997,40,2,-2,1]], [[96,40,-2,2,-1],[970,40,2,-2,1],[1815,37,-2,2,-1]]],
  'piskotova-louka': [[[145,36,2,-2,1]], [[145,36,2,-2,1],[1903,36,-2.6,1.5,1]]],
  'cokoladovy-kanon': [[[1365,31,2,-1.3,1]], [[2345,31,2,-1.3,1]]],
  'pernikove-mestecko': [[[117,35,2,-2,1],[719,38,-2,2,-1]]],
  'cokoladova-spirala': [[[76,39,-2,2,-1],[856,48,2.65,-2,1]], [[76,39,-2,2,-1],[856,48,2.65,-2,1],[2160,41,-2.6,2,-1]]],
  'malinovy-motyl': [[[70,46,-2,2,-1],[1050,49,2,-2,1]], [[70,46,-2,2,-1],[1250,43,-2,2,-1],[2075,50,2,-2,1]]],
  'cukrova-hora': [[[297,36,2,-1.7,-.5],[1220,44,2,-2,1]]],
  'karamelove-terasy': [[[900,48,2,-2,1]], [[900,48,2,-2,1],[2380,54,-2,2,-1]]],
  'cukrova-vata': [[[61,35,2,-2,1]]],
  'cokoladova-sopka': [[[156,35,2,-1.3,2.3]], [[721,39,-2,.1,-2.2],[1870,37,-2,2,-1]]],
  'pendrekova-propast': [[[1995,43,-2,2,-1]], [[2517,43,-2,2,-1]]],
  'pendrekova-jeskyne': [[[528,34,2,-.5,2.65]], [[930,55,2,-2,1]]],
  'duhovy-cukrovar': [[[38,37,2,-2,1]]],
  'limonadova-velryba': [[[1652,34,2,-2,1]]],
  'pulnocni-symfonie': [[[34,37,-2,2,-1]]]
};

export function starLines(track) {
  const routesForTrack = routes[track.id];
  if (!routesForTrack) return [];
  const rows = track.def.extension && routesForTrack[1] || routesForTrack[0];
  return rows.map(([s, step, ...offsets]) => offsets.map((d,i)=>({s:s+i*step,d})));
}

// Toleranci má i ovládání tlačítky. Samotný střed silnice na trojici nestačí.
export const STAR_RADIUS = 1.85;
export const STAR_BOOST = .85;

export function resetStars(k) {
  k.starLine = -1;
  k.starCount = 0;
  k.starTime = 0;
  k.starWin = 0;
}

// Kontrolujeme projetí středem značky, ne počet kroků strávených na ní.
// Všichni jezdci mají vlastní stav. Soupeř ti hvězdu nesebere.
export function stepStars(lines,k,prev,oldD,dt) {
  k.starWin = Math.max(0,k.starWin-dt);
  const delta = k.prog-prev;
  if (!k.ground || k.rib!==0 || k.resT>0 || k.spinT>0 || k.vf<10 ||
      delta < -3 || delta>3 || (k.starCount && (k.starTime-=dt)<=0)) {
    resetStars(k);
    return;
  }
  if(delta<=0)return;
  for(let i=0;i<lines.length;i++){
    const line=lines[i];
    if(k.prog<line[0].s || prev>=line[2].s)continue;
    for(let j=0;j<3;j++){
      const target=line[j];
      if(prev>=target.s || k.prog<target.s)continue;
      if(k.starLine===i && k.starCount>j)return;
      const d=oldD+(k.d-oldD)*(target.s-prev)/delta;
      if(Math.abs(d-target.d)>STAR_RADIUS || (j && (k.starLine!==i || k.starCount!==j))){
        resetStars(k);
        return;
      }
      if(j===2){
        resetStars(k);
        k.starWin=1;
        k.boostT=Math.max(k.boostT,STAR_BOOST);
      }else{
        k.starLine=i;
        k.starCount=j+1;
        k.starTime=4;
      }
      return;
    }
  }
}

// Směr rozvětvení podle polohy obou cest po 24 metrech.
// Vynechat proměnlivé závory, navazující větve a téměř rovnoběžné cesty.
export function forkHints(track) {
  if(track.def.ways || track.def.orloj)return [];
  const hints=[];
  for(const r of track.branches){
    if(r.link || r.len<30 || r.ms1-r.ms0-r.len<12)continue;
    const a=track.main.at(r.ms0+24,0,{}), b=r.at(24,0,{});
    const side=(b.z-a.z)*a.tx-(b.x-a.x)*a.tz;
    if(Math.abs(side)>4)hints.push({s:r.ms0,side:Math.sign(side)});
  }
  return hints;
}

// Jedna nápověda pro dané auto. Rozjetá série má přednost, pak odbočka.
export function roadCue(world,k) {
  if(!world.T.sport || !k.ground || k.rib!==0 || k.vf<10 || k.spinT>0 || k.resT>0)return '';
  if(k.starWin>0)return '★★★ Turbo';
  const arrow=d=>Math.abs(d)<1?'↑':d<0?'↖':'↗';
  if(k.starCount>0){
    const target=world.stars[k.starLine][k.starCount];
    return '★'.repeat(k.starCount)+'☆'.repeat(3-k.starCount)+' '+arrow(target.d-k.d);
  }
  if(k.draft>=1 || k.drift)return '';
  const ahead=Math.min(68,k.vf*1.35);
  for(const fork of world.forks){
    const dist=fork.s-k.prog;
    if(dist>3 && dist<ahead)return fork.side>0?'Odbočka ↗':'↖ Odbočka';
  }
  for(const [first] of world.stars){
    const dist=first.s-k.prog;
    if(dist>0 && dist<ahead)return '☆☆☆ '+arrow(first.d-k.d);
  }
  return '';
}
