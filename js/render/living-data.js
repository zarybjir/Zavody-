// Pure deterministic visual-only placement and motion. No simulation writes.
export const SHOWS = {
  "malinovy-motyl": {"ride":"fountain","air":"butterfly","colors":[16731535,16753600,16768632]},
  "karamelove-terasy": {"ride":"wheel","air":"butterfly","colors":[15247961,16768164,8636073]},
  "zkusebni": {
    "ride": "carousel",
    "air": "butterfly",
    "colors": [
      16019876,
      16765022,
      7983035
    ]
  },
  "piskotova-louka": {
    "ride": "fountain",
    "air": "butterfly",
    "colors": [
      16751283,
      16770723,
      9297317
    ]
  },
  "cokoladovy-kanon": {
    "ride": "wheel",
    "air": "spark",
    "colors": [
      14721646,
      16765848,
      10183236
    ]
  },
  "pernikove-mestecko": {
    "ride": "carousel",
    "air": "butterfly",
    "colors": [
      14578014,
      16766105,
      9555882
    ]
  },
  "bonbonove-mesto": {
    "ride": "wheel",
    "air": "butterfly",
    "colors": [
      15571930,
      9231071,
      16767603
    ]
  },
  "cukrova-vata": {
    "ride": "cloud",
    "air": "fluff",
    "colors": [
      15644390,
      12641023,
      16773368
    ]
  },
  "cokoladova-sopka": {
    "ride": "fountain",
    "air": "ember",
    "colors": [
      15104832,
      16761454,
      10178089
    ]
  },
  "cukrova-hora": {
    "ride": "crystal",
    "air": "spark",
    "colors": [
      9555944,
      14272503,
      16120831
    ]
  }
};

export function showOf(id){return SHOWS[id]||SHOWS.zkusebni;}

export function chooseRides(track,low){
 if(track.def?.scenery===false||!track.scenery?.dAt)return [];
 const count=low?1:2,half=track.size/2;
 const candidates=track.scenery.items.filter(o=>{
  if(o.k!=='cake'||o.s<7||o.hh<3||Math.abs(o.x)+o.s>half-4||Math.abs(o.z)+o.s>half-4)return false;
  if(track.id==='piskotova-louka'&&[[78,105],[-237,-134]].some(([x,z])=>Math.hypot(o.x-x,o.z-z)<o.s+10))return false;
  const d=track.scenery.dAt(o.x,o.z);
  // Reserve the entire visual footprint away from main, branches and ramps.
  if(d<o.s+25||d>145)return false;
  if(track.lakeY!==null&&o.y<track.lakeY+.6)return false;
  return true;
 }).map(o=>({o,score:Math.abs(track.scenery.dAt(o.x,o.z)-48)-.5*o.s}));
 const out=[];
 for(const {o} of candidates.sort((a,b)=>a.score-b.score)){
  if(out.some(p=>Math.hypot(o.x-p.x,o.z-p.z)<75))continue;
  out.push(o);if(out.length>=count)break;
 }
 return out;
}

export function airPose(anchor,i,t,type){
 const phase=i*2.399963, a=phase+t*(type==='butterfly'?.64:.32),r=2.2+.65*Math.sin(i*1.7+t*.47);
 const y=anchor.y+1.25+.43*Math.sin(t*1.9+phase)+(type==='ember'?1.0*(.5+.5*Math.sin(t*.6+phase)):0);
 const flap=type==='butterfly'?.30+.70*Math.abs(Math.sin(t*11+phase)):1;
 return {x:anchor.x+Math.cos(a)*r,y,z:anchor.z+Math.sin(a)*r,yaw:-a,flap};
}

export function fountainPose(i,n,t){
 const a=i*2.399963, q=(i/n+t*.52)%1, r=.23+q*.91;
 return {x:Math.cos(a)*r,z:Math.sin(a)*r,y:1.04+2.25*q*(1-q)-.77*q,scale:.045+.025*Math.sin(Math.PI*q)};
}

export function flagOffset(u,v,t,phase){if(u===0)return 0;return u*(.10*Math.sin(t*3.4+u*5.2+phase)+.045*Math.sin(t*5.1+v*3+phase));}

export function chooseAir(track,low){
 if(track.def?.scenery===false||!track.scenery?.dAt)return [];
 const limit=low?10:28,half=track.size/2,out=[];
 const candidates=track.scenery.items.filter(o=>o.k==='lolly'||o.k==='mound'||o.k==='cup');
 // Spread over the map deterministically instead of only the first grid row.
 candidates.sort((a,b)=>((Math.sin(a.x*12.98+a.z*78.23)+1)%1)-((Math.sin(b.x*12.98+b.z*78.23)+1)%1));
 for(const o of candidates){
  const d=track.scenery.dAt(o.x,o.z);
  if(d<15||d>67||Math.abs(o.x)>half-8||Math.abs(o.z)>half-8||out.some(p=>Math.hypot(o.x-p.x,o.z-p.z)<20))continue;
  if(track.lakeY!==null&&o.y<track.lakeY+1)continue;
  out.push(o);if(out.length>=limit)break;
 }
 return out;
}
