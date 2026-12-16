export const CUPS=[
  {name:'Jahodový pohár',tracks:['zkusebni','piskotova-louka','malinovy-motyl']},
  {name:'Karamelový pohár',tracks:['pernikove-mestecko','bonbonove-mesto','karamelove-terasy']},
  {name:'Kakaový pohár',tracks:['cokoladovy-kanon','cokoladova-sopka','cokoladova-spirala']},
  {name:'Nebeský pohár',tracks:['cukrova-vata','cukrova-hora','cokoladova-spirala']}
];
export class Cup {
  constructor(index){
    this.def=CUPS[index];this.round=0;this.points=Array(8).fill(0);
    this.order=[];this.scored=false;this.roster=null;
  }
  get track(){return this.def.tracks[this.round];}
  get final(){return this.round===this.def.tracks.length-1;}
  finish(race){
    if(this.scored||race.phase!=='done')return;
    race.order.forEach((id,i)=>this.points[id]+=[15,12,10,8,6,4,2,1][i]);
    // Při rovnosti bodů rozhoduje pořadí posledního závodu.
    this.order=race.order.slice().sort((a,b)=>this.points[b]-this.points[a]);
    this.scored=true;
  }
  next(){
    if(!this.scored||this.final)return false;
    this.round++;this.scored=false;return true;
  }
}
