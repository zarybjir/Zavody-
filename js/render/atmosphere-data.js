// Barevné profily a rozpočet stínů, nezávislé na Three.js.
export const ATM = {
  'zmrzlinovy-pohar': {
    horizon:0x9fe5fa,zenith:0x3e70df,cloudTop:0xfff4e3,cloudBottom:0xb1a3e4,
    glow:0xffdfa9,ground:0xde978e,hemi:1.04,sun:1.94,near:104,far:420
  },
  'zelatinovy-flipr': {
    horizon:0x572581,zenith:0x120c44,cloudTop:0x9963ce,cloudBottom:0x342162,
    glow:0xe245b2,ground:0x604294,hemi:1.04,sun:1.64,near:100,far:480
  },
  'dortova-pevnost': {
    horizon:0x9fe0fa,zenith:0x2959c3,cloudTop:0xfff9ec,cloudBottom:0x9fa7e5,
    glow:0xffd883,ground:0xc28478,hemi:1.04,sun:2.08,near:80,far:340
  },
  'pernikova-vesnicka': {
    twilight:true,horizon:0xff9d75,zenith:0x37236d,cloudTop:0xffbc91,cloudBottom:0x8e5985,
    glow:0xffb541,ground:0xa65669,hemi:.91,sun:1.75,near:55,far:355
  },
  'cokoladova-spirala': {
    twilight:true, horizon:0xff916b, zenith:0x241777, cloudTop:0xffbad4, cloudBottom:0x613398,
    glow:0xffb451, ground:0x975bae, hemi:.95, sun:2.48, near:42, far:430
  },
  "malinovy-motyl": {"horizon":16771820,"zenith":11070203,"cloudTop":16777215,"cloudBottom":16764906,"glow":16770021,"ground":16758985,"hemi":1.2,"sun":2.0,"near":140,"far":740},
  "karamelove-terasy": {"horizon":16771016,"zenith":6072264,"cloudTop":16775401,"cloudBottom":14271144,"glow":16764040,"ground":14530964,"hemi":1.17,"sun":2.06,"near":130,"far":720},
  "zkusebni": {
    "horizon": 0x91ddff, "zenith": 0x1944c9,
    "cloudTop": 0xfff9df, "cloudBottom": 0x949fea, "glow": 0xffdb94,
    "ground": 0xbc91c0, "hemi": 0.96, "sun": 2.45, "near": 70, "far": 510
  },
  "piskotova-louka": {
    "horizon": 16773335,
    "zenith": 4366303,
    "cloudTop": 16776435,
    "cloudBottom": 11848672,
    "glow": 16770477,
    "ground": 14799014,
    "hemi": 1.2,
    "sun": 2.12,
    "near": 145,
    "far": 760
  },
  "cokoladovy-kanon": {
    "horizon": 15847859,
    "zenith": 7186897,
    "cloudTop": 16772826,
    "cloudBottom": 12757422,
    "glow": 16763268,
    "ground": 13344896,
    "hemi": 1.13,
    "sun": 2.05,
    "near": 120,
    "far": 680
  },
  "pernikove-mestecko": {
    "horizon": 16770257,
    "zenith": 6730472,
    "cloudTop": 16775921,
    "cloudBottom": 12568287,
    "glow": 16767393,
    "ground": 15122339,
    "hemi": 1.2,
    "sun": 2.02,
    "near": 130,
    "far": 710
  },
  "bonbonove-mesto": {
    "horizon": 16574195,
    "zenith": 7387630,
    "cloudTop": 16775679,
    "cloudBottom": 13024488,
    "glow": 16771006,
    "ground": 15057372,
    "hemi": 1.22,
    "sun": 1.98,
    "near": 140,
    "far": 720
  },
  "cukrova-vata": {
    "horizon": 16770548,
    "zenith": 9484781,
    "cloudTop": 16776191,
    "cloudBottom": 14268394,
    "glow": 16770253,
    "ground": 14992865,
    "hemi": 1.27,
    "sun": 1.85,
    "near": 120,
    "far": 680
  },
  "cokoladova-sopka": {
    "horizon": 16761755,
    "zenith": 10980011,
    "cloudTop": 16768444,
    "cloudBottom": 9858435,
    "glow": 16756831,
    "ground": 12353640,
    "hemi": 1.17,
    "sun": 1.99,
    "near": 105,
    "far": 620
  },
  "cukrova-hora": {
    "horizon": 14543865,
    "zenith": 5672655,
    "cloudTop": 16251903,
    "cloudBottom": 11979241,
    "glow": 16773079,
    "ground": 12440813,
    "hemi": 1.24,
    "sun": 1.95,
    "near": 145,
    "far": 755
  }
};

export function atmosphereOf(id,quality){
 const p=ATM[id]||ATM.zkusebni,low=quality==='low';
 return {...p,hemi:low?p.hemi+.12:p.hemi,sun:low?p.sun*.93:p.sun,near:Math.round(p.near*(low?.78:1)),far:Math.round(p.far*(low?.78:1))};
}

export function skyWeights(y,sunDot){
 const t=Math.max(0,Math.min(1,(y+.035)/.68));
 const sky=t*t*(3-2*t);
 const glow=Math.pow(Math.max(0,Math.min(1,sunDot)),18)*.55;
 return {sky,glow};
}

export function terrainAO(y,neighbors,cell){
 const avg=neighbors.reduce((a,b)=>a+b,0)/Math.max(1,neighbors.length);
 return Math.max(.80,Math.min(1,1-Math.max(0,avg-y)/Math.max(1,cell)*.24));
}

export function shadowBudget(players){
 return players>=3?{size:1024,radius:34}:players===2?{size:1536,radius:36}:{size:2048,radius:38};
}
