// Tematické tvary; jen data vykreslování, nezávislé na Three.js.
export const STYLES = {
  "malinovy-motyl": {"type":"cake","colors":[16757385,15772377,12704994,16765639,16758985],"trees":[16731535,16753600,16768632],"garden":true,"ratio":0.6},
  "karamelove-terasy": {"type":"cliff","colors":[10051641,13539674,16768416,11365948,10208386],"trees":[15248757,9159835,15844782],"garden":true,"ratio":0.92},
  "zkusebni": {
    "type": "cake",
    "colors": [
      14393706,
      16769187,
      12414532,
      16771531,
      16166347
    ],
    "trees": [
      15246276,
      7917469,
      12640132
    ],
    "garden": true,
    "ratio": 0.55
  },
  "piskotova-louka": {
    "type": "meadow",
    "colors": [
      12091975,
      15319418,
      14051940,
      16311218,
      9819765
    ],
    "trees": [
      16163254,
      6671777,
      11788146
    ],
    "garden": true,
    "ratio": 0.88
  },
  "cokoladovy-kanon": {
    "type": "cliff",
    "colors": [
      6371619,
      10051909,
      13802338,
      6961962,
      11892814
    ],
    "trees": [
      13077592,
      14919536,
      12089678
    ],
    "garden": false,
    "ratio": 0.9
  },
  "pernikove-mestecko": {
    "type": "cake",
    "colors": [
      11365699,
      15248747,
      16769187,
      11365187,
      16771529
    ],
    "trees": [
      7912858,
      15440813,
      15187575
    ],
    "garden": true,
    "ratio": 0.65
  },
  "bonbonove-mesto": {
    "type": "jelly",
    "colors": [
      15311306,
      14066408,
      16042732,
      9623760,
      11658711
    ],
    "trees": [
      16164309,
      9296583,
      11907311
    ],
    "garden": true,
    "ratio": 0.78
  },
  "cukrova-vata": {
    "type": "cloud",
    "colors": [
      15052771,
      16305375,
      14993140,
      12180474,
      16771832
    ],
    "trees": [
      16105953,
      12245503,
      14862586
    ],
    "garden": false,
    "ratio": 0.9
  },
  "cokoladova-sopka": {
    "type": "cliff",
    "colors": [
      5517602,
      8209451,
      14916687,
      6634027,
      12679486
    ],
    "trees": [
      12682322,
      12870455,
      15051616
    ],
    "garden": false,
    "ratio": 0.95
  },
  "cukrova-hora": {
    "type": "crystal",
    "colors": [
      10139865,
      12702959,
      15129076,
      12969966,
      16251647
    ],
    "trees": [
      13230064,
      10276589,
      14138603
    ],
    "garden": false,
    "ratio": 0.95
  }
};

export function styleOf(id){return STYLES[id]||STYLES.zkusebni;}

export function profile(type,variant=0){
  // [height, radius, palette index] — double rings create ledges and filling bands.
  const table={
    meadow:[[0,1,0],[.12,.99,0],[.25,.98,1],[.29,.99,2],[.35,.96,2],[.38,.95,3],[.44,.95,4],[.65,.85,4],[.82,.65,4],[.95,.36,4],[1,.06,4]],
    cake:[[0,1,0],[.15,.99,0],[.22,.96,1],[.25,.98,2],[.30,.98,2],[.34,.93,1],[.56,.90,0],[.60,.92,3],[.66,.84,3],[.69,.84,4],[.86,.68,4],[.96,.28,4],[1,.04,4]],
    cliff:[[0,1,0],[.13,.97,0],[.21,.90,1],[.26,.94,2],[.30,.91,2],[.33,.82,3],[.52,.83,3],[.56,.79,1],[.62,.76,1],[.65,.67,0],[.79,.65,3],[.89,.44,4],[1,.13,4]],
    jelly:[[0,1,0],[.12,.99,0],[.25,.96,1],[.34,.97,2],[.38,.91,3],[.60,.78,3],[.76,.70,4],[.89,.47,4],[.97,.23,4],[1,.03,4]],
    cloud:[[0,.87,0],[.13,1,0],[.26,.91,1],[.40,.98,2],[.56,.83,2],[.69,.89,3],[.81,.61,4],[.92,.49,4],[1,.04,4]],
    crystal:[[0,1,0],[.12,.95,0],[.30,.72,1],[.33,.78,2],[.45,.64,2],[.61,.62,3],[.75,.41,3],[.92,.31,4],[1,.02,4]]
  };
  return (table[type]||table.cake).map(([y,r,c],i)=>[y,Math.max(0,Math.min(1,r*(1-(variant?.12:0)*Math.sin(i*.65)**2))),c]);
}

export function hillData(type,segments=16,variant=0){
 const p=profile(type,variant),pos=[],index=[],bands=[],shades=[];
 for(let i=0;i<p.length;i++){
  const [y,r,band]=p[i];
  for(let j=0;j<segments;j++){
   const a=j*Math.PI*2/segments,cliff=type==='cliff'||type==='crystal';
   const rough=cliff?.18:.08;
   const lobes=1-rough*(.5+.5*Math.sin(a*(cliff?5:3)+variant*1.7+i*.36));
   // Within existing object's maximum horizontal radius.
   // Svislé pukliny v masivu a mělčí, zakulacené záhyby polevy.
   const phase=a*(cliff?7:5)+variant*2.7+.46*Math.sin(5*y+3*a);
   const flute=(.5+.5*Math.cos(phase))**3;
   const rad=r*lobes*(1-(cliff?.105:.047)*flute),dx=.035*Math.sin(y*3+variant)*y,dz=.025*Math.sin(y*5+variant)*y;
   const x=rad*Math.cos(a)+dx,z=rad*Math.sin(a)+dz;
   const scale=Math.max(1,Math.hypot(x,z));
   pos.push(x/scale,y,z/scale);bands.push(band);
   const seam=i>0 && band!==p[i-1][2] ? .84 : 1;
   shades.push(seam*(.78+.22*(.5+.5*Math.sin(a*3+variant+i*.53)))*(1-flute*(cliff?.32:.17)));
   if(i){const at=i*segments+j,next=i*segments+(j+1)%segments;index.push(at-segments,at,next,at-segments,next,next-segments);}
  }
 }
 const cap=pos.length/3;pos.push(.035*Math.sin(3+variant),1,.025*Math.sin(5+variant));bands.push(p[p.length-1][2]);shades.push(1);
 const end=(p.length-1)*segments;
 for(let j=0;j<segments;j++)index.push(end+j,cap,end+(j+1)%segments);
 return {pos,index,bands,shades};
}

export function strataFactor(type,y,variation,slope){
 const cliff=type==='cliff'||type==='crystal';
 const s=Math.max(0,Math.min(1,(slope-.24)/.62));
 const wave=.5+.5*Math.sin((y+variation*3)*(cliff?.83:.55));
 return s*(.14+.24*wave)*(cliff?1:.55);
}
