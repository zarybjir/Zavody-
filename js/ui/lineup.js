// Rozpracovaná sestava je oddělená od právě běžícího závodu.
export const playerColors = ['#b72550','#205abd','#087261','#8436a6'];
export class Lineup {
  constructor(previous, count) {
    this.count = count;
    this.players = (previous || []).map(p => ({...p, car:p.car ?? (p.drv >= 8 ? p.drv-2 : p.drv), ready:false}));
    this.active = 0;
  }
  get current() { return this.players[this.active]; }
  get done() { return this.players.length > 0 && this.players.every(p=>p.ready); }
  join(dev, settings) {
    if (this.players.length >= 4 || this.players.some(p=>p.dev===dev)) return;
    const first = !this.players.length, select = first || this.done;
    const p = {dev, drv:first ? settings.drv : 0, assist:first && settings.assist, ready:false};
    while(this.players.some(other=>other.drv===p.drv)) p.drv=(p.drv+1)%this.count;
    p.car = first ? settings.car : p.drv >= 8 ? p.drv-2 : p.drv;
    if(select) this.active=this.players.length;
    this.players.push(p);
  }
  cycle(d) {
    const p=this.current;
    do p.drv=(p.drv+d+this.count)%this.count;
    while(this.players.some(q=>q!==p && q.drv===p.drv));
  }
  advance() {
    this.active=Math.max(0,this.players.findIndex(p=>!p.ready));
  }
  confirm() { this.current.ready=true; this.advance(); }
  remove(i) { this.players.splice(i,1); this.advance(); }
  edit(i) { this.active=i; this.current.ready=false; }
  save() { return this.players.map(({dev,drv,car,assist})=>({dev,drv,car,assist})); }
}
