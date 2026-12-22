// Vrstevnice obou stěn se sbíhají na stejné ose klenby.
// Na vnitřní hraně zůstává volný celý jízdní profil až do výšky 6 m.
export function sectionRock(v,s,side,vault,ripple){
  const fold=Math.sin(.117*s+side*1.9),split=Math.cos(.46*s-side);
  const ledge=2.5+fold+.38*ripple, seam=6.9+.52*split+.42*fold;
  const roof=17+2.7*Math.cos(s*.14)+1.4*Math.sin(s*.43);
  const fault=.5+.5*Math.sin(.28*s+side*2);
  const nose=1.04+.08*fold+.04*split;
  return [v(1,-43),v(1,0),v(1.05+.06*fault,ledge*.58),
    v(1.16+.15*fault,ledge),v(1.18+.17*fault,ledge+.21+.26*fault),
    v(1.03+.09*fault,ledge+.74),v(1.04+.12*fault,seam-.36),
    v(1.2+.22*fault,seam),v(1.24+.24*fault,seam+.35+.35*fault),
    v(nose,seam+1.35),v(vault?.72+.19*fold:1.15+.16*fold,9.8+split),
    v(vault?.57+.11*split:1.43,roof*.77),v(vault?.33:1.55,roof-1.6+fold),
    v(vault?0:1.62,roof)];
}

export const layerLight=[.65,.85,1.27,.25,.49,1.05,1.38,.22,.52,.73,.96,.58,.72];

// Příčný skalní most. Každý řez je uzavřený, hloubka náběhů
// a tloušťka převisu se mění nezávisle na výšce podjezdu.
export function stoneBridge(rock,main,s,point,floor,seed){
  const w=main.hw[main.index(s)],skew=Math.sin(seed)*.29;
  const n=32;
  function cut(i){
    const t=i/16-1,u=Math.abs(t),gap=Math.min(1,u*1.52);
    const wave=Math.sin(i*1.4+seed),grain=Math.cos(i*3.4+seed);
    const d=t*(w+10), bend=skew*d+1.5*Math.sin(5*t);
    const depth=4+3*u+.83*wave;
    const h=(12+seed%3)*(1-.35*gap**3)+.77*grain+1.2*t;
    const bottom=u>.68?floor-main.at(s,0,{}).y:h;
    const top=18+3*wave+7*u+4*Math.cos(4*t+seed);
    const p=(z,y)=>point(main,s+bend+depth*z,d,y);
    const shelf=h+2.2+.67*wave;
    return [p(-.66,bottom),p(-1.04,shelf),p(-1.24,shelf+.74),
      p(-.82,shelf+1.23),p(-.87,shelf+1.62),p(-1.12,shelf+2.1),
      p(-.83,Math.max(shelf+3,top)),p(.56,Math.max(shelf+3.4,top+grain)),
      p(1.13,shelf+1),p(.68,bottom+.36)];
  }
  const shade=[.61,.91,1.33,.23,.49,1.12,1.25,.84,.59,.36];
  let a=cut(0);
  for(let i=1;i<=n;i++){
    const b=cut(i);
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length;
      rock.quad(a[j],b[j],b[k],a[k],seed%2?0xa65984:0x7355a4,
        shade[j]*(.91+.22*Math.sin(1.6*i+seed)));
    }
    if(i===1||i===n){
      const edge=i===1?a:b;
      for(let j=1;j<edge.length-1;j++)rock.quad(edge[0],edge[j],edge[j+1],edge[0],0x754685);
    }
    a=b;
  }
}
