// Čistá logika adaptivního detailu a měření; bez zápisu do simulace.
export function detailBudget(level){return [{small:1,outline:1,house:1},{small:.78,outline:.74,house:.88},{small:.55,outline:.48,house:.72}][Math.max(0,Math.min(2,level|0))];}

export class AdaptiveDetail {
 constructor(){this.level=0;this.bad=0;this.good=0;}
 update(fps,dt,active=true){
  if(!active){this.level=this.bad=this.good=0;return 0;}
  if(!Number.isFinite(fps)||!Number.isFinite(dt)||dt<=0)return this.level;
  dt=Math.min(dt,1);
  if(fps<48){this.bad+=dt;this.good=0;if(this.bad>=1.5){this.level=Math.min(2,this.level+1);this.bad=0;}}
  else if(fps>=57){this.good+=dt;this.bad=0;if(this.good>=8){this.level=Math.max(0,this.level-1);this.good=0;}}
  else{this.bad=0;this.good=0;}
  return this.level;
 }
}

export function selectChanged(previous,selected,count){
 if(previous.count!==count)return true;
 for(let i=0;i<count;i++)if(previous.ids[i]!==selected[i])return true;
 return false;
}

export function frameSummary(samples){
 if(!samples.length)return {fps:0,p95:0,ms:0};
 const sorted=Array.from(samples).sort((a,b)=>a-b),ms=sorted.reduce((a,b)=>a+b,0)/sorted.length;
 return {fps:ms>0?Math.round(1000/ms):0,ms,p95:sorted[Math.max(0,Math.ceil(sorted.length*.95)-1)]};
}

// Rezerva při prvním snímku děleného obrazu. Po startu přebírá řízení DynRes.
export function gridScale(players,pixels){
  if(players<3 || pixels<=1500000)return 1;
  return Math.max(.8,Math.sqrt(1500000/pixels));
}
