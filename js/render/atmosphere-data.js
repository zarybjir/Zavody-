import {DX,DZ} from './cukrovar/daylight.js';
// Barevné profily a rozpočet stínů, nezávislé na Three.js.
export const ATM = {
  'pendrekova-jeskyne':{
    horizon:0x101930,zenith:0x150f26,cloudTop:0x603257,cloudBottom:0x251936,
    glow:0x673770,ground:0x3e9eac,fill:0xffddfa,key:0xffdfec,hemi:1.55,sun:1.65,
    near:22,far:185,direction:[.24,.86,.37]
  },
  'pendrekova-propast':{
    horizon:0x123066,zenith:0x0a0a1c,cloudTop:0x3a2a5c,cloudBottom:0x16122a,
    glow:0x6a4a8a,ground:0x2c2a58,fill:0xc6cdf6,key:0xffe6c8,hemi:.95,sun:1.05,
    near:90,far:620,direction:[.3,.84,.25]
  },
  'duhovy-cukrovar':{
    horizon:0xf3ecdc,zenith:0x3f9bee,cloudTop:0xffffff,cloudBottom:0xcfe3f2,
    glow:0xffe9c4,ground:0xf6d9b8,key:0xffedcf,fill:0xf1f2f4,hemi:1.0,sun:3.5,near:150,far:880,direction:[DX,1,DZ]
  },
  'pulnocni-symfonie':{
    horizon:0x3a1a3c,zenith:0x0a0c2a,cloudTop:0x6a4a9a,cloudBottom:0x2a1a4a,
    glow:0xff9ac0,ground:0x5a2a5c,key:0xffdcb8,fill:0x7480e0,hemi:.62,sun:1.75,near:200,far:1300,direction:[.62,.62,.36]
  },
  'limonadova-velryba':{
    horizon:0xf4d9b4,zenith:0x52a0e1,cloudTop:0xfff1dc,cloudBottom:0xd9b9b4,
    glow:0xffd9a0,ground:0xd6b4ae,key:0xffddb1,fill:0xd2e2f4,hemi:1.0,sun:3.65,near:205,far:1000,direction:[.36,.62,-.89]
  },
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
  "karamelove-terasy": {
    twilight:true, direction:[.38,.29,1], key:0xffae6d, fill:0xffdae5,
    horizon:0xffaf68, zenith:0x542a8e, cloudTop:0xffdd9b, cloudBottom:0xba486c,
    glow:0xffaa34, ground:0xa14b57, hemi:1.14, sun:2.22, near:90, far:610
  },
  "zkusebni": {
    "horizon": 0x91ddff, "zenith": 0x1944c9,
    "cloudTop": 0xfff9df, "cloudBottom": 0x949fea, "glow": 0xffdb94,
    "ground": 0xbc91c0, "hemi": 0.96, "sun": 2.45, "near": 70, "far": 510
  },
  "piskotova-louka": {
    mist:0xc6f4ea, direction:[.94,.57,.33], key:0xffe6c1, fill:0xc2ddff,
    "horizon": 16773335,
    "zenith": 4366303,
    "cloudTop": 16776435,
    "cloudBottom": 11848672,
    "glow": 16770477,
    "ground": 0xd69573,
    "hemi": 1.05,
    "sun": 2.85,
    "near": 145,
    "far": 760
  },
  "cokoladovy-kanon": {
    mist:0xffd9ab, horizon:0xffcea8, zenith:0x445abe, cloudTop:0xffefd7, cloudBottom:0xb8839e,
    glow:0xffc762, ground:0xb66150, hemi:1.07, sun:2.18, near:104, far:600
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
    night:true, direction:[.94,.39,.27], key:0xc2cfff, fill:0x9bafff,
    horizon:0x624993, zenith:0x090d37, cloudTop:0x685ab2, cloudBottom:0x23205c,
    glow:0x66ccff, ground:0x79469d, hemi:.93, sun:1.04, near:65, far:490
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
    embers:true, direction:[-.75,.31,.52], key:0xffad73, fill:0xd9a7e4,
    horizon:0xdc5337, zenith:0x230f38, cloudTop:0xb65048, cloudBottom:0x49203c,
    glow:0xff6419, ground:0xed491a, hemi:.88, sun:1.55, near:70, far:470
  },
  "cukrova-hora": {
    mist:0xdbefff,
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
