const KEY='zavody.records.v1';
export const medals=['','Bronz','Stříbro','Zlato'];
// Bez přípony zůstávají čitelné rekordy všech předchozích verzí.
export const recordKey = ({ track, course, cls, handling }) =>
  [track, course, cls].join('/') + (handling === 'sport' ? '/sport' : '');

export class Records {
  constructor(store){
    try{
      this.store=store??globalThis.localStorage;
      this.entries=JSON.parse(this.store.getItem(KEY)||'{}');
    }catch{}
    if(!this.entries || typeof this.entries!=='object' || Array.isArray(this.entries))this.entries={};
  }
  get(cfg){
    const row=this.entries[recordKey(cfg)];
    return {best:Number.isFinite(row?.best)&&row.best>0?row.best:0,
      medal:Number.isInteger(row?.medal)&&medals[row.medal]?row.medal:0};
  }
  finish(cfg,info){
    const before=this.get(cfg), next={...before};
    for(const r of info.slice(0,cfg.humans)){
      if(!r.fin || !(r.best>0) || !Number.isFinite(r.best))continue;
      if(!next.best || r.best<next.best)next.best=r.best;
      if(info.length>1 && r.place>=1 && r.place<=3)next.medal=Math.max(next.medal,4-r.place);
    }
    if(!next.best)return '';
    this.entries[recordKey(cfg)]=next;
    let saved=true;
    try{this.store.setItem(KEY,JSON.stringify(this.entries));}catch{saved=false;}
    return [next.best!==before.best?'Nový rekord kola':'',next.medal>before.medal?medals[next.medal]:'',
      saved?'':'Uloženo jen do zavření hry'].filter(Boolean).join(' · ');
  }
  get completed(){
    return new Set(Object.keys(this.entries).filter(key=>this.entries[key]?.best>0).map(key=>key.split('/')[0])).size;
  }
}

export const rewards=[
  {tracks:1,name:'Vlaječka'},
  {tracks:3,name:'Mátový šíp'},
  {tracks:5,name:'Zlatá hvězda'},
  {tracks:8,name:'Višňový blesk'}
];
export const carCount=n=>9+Number(n>=3)+Number(n>=8);
export const charmCount=n=>1+Number(n>=1)+Number(n>=5);
