// ---------- Závod: odpočet, kola, pořadí, cíl ----------
// Kola se počítají z ujeté vzdálenosti po trati (kart.dist). Ta roste jen plynulou jízdou po trati: přeskočení části
// okruhu vrací auto zpět (viz SKIP v track.js), takže samostatné kontrolní brány nejsou potřeba.
export const COUNTDOWN = 3;   // s

export class Race {
  constructor(world, laps) {
    this.world = world; this.laps = laps; this.t = -COUNTDOWN; this.phase = 'count';   // count → race → done (všichni v cíli)
    this.finished = 0;
    this.info = world.karts.map((k) => ({ pos: 0, lap: 1, laps: 0, lapStart: 0, lapTimes: [], best: 0, fin: false, time: 0, place: 0, wrongT: 0, wrong: false, d0: k.dist, rate: 0 }));
    this.order = world.karts.map((k, i) => i);
    this.rank();
  }
  // pořadí: kdo je v cíli, podle umístění; ostatní podle ujeté vzdálenosti
  rank() {
    const K = this.world.karts, I = this.info;
    this.order.sort((a, b) => (I[a].fin || I[b].fin ? (I[a].fin ? I[a].place : 99) - (I[b].fin ? I[b].place : 99) : K[b].dist - K[a].dist) || a - b);
    this.order.forEach((i, n) => { I[i].pos = n + 1; });
  }
  update(dt) {
    const w = this.world, len = w.track.len;
    this.t += dt;
    if (this.phase === 'count') { if (this.t >= 0) this.phase = 'race'; return; }
    w.karts.forEach((k, i) => {
      const r = this.info[i]; if (r.fin) return;
      const laps = Math.floor(k.dist / len);
      while (laps > r.laps) {   // dokončené kolo
        const lt = this.t - r.lapStart; r.lapTimes.push(lt); if (!r.best || lt < r.best) r.best = lt;
        r.lapStart = this.t; r.laps++;
      }
      r.lap = Math.min(this.laps, Math.max(1, r.laps + 1));
      if (r.laps >= this.laps) { r.fin = true; r.time = this.t; r.place = ++this.finished; w.auto[i] = true; return; }   // po dojetí řídí počítač
      // jízda v protisměru: poloha na trati déle než sekundu couvá (platí i na odbočkách, které vedou jinudy než hlavní trať)
      r.rate += ((k.dist - r.d0) / dt - r.rate) * Math.min(1, 5 * dt); r.d0 = k.dist;   // vyhlazená rychlost postupu po trati
      r.wrongT = r.rate < -3 && k.resT <= 0 ? r.wrongT + dt : 0; r.wrong = r.wrongT > 1;
    });
    this.rank();
    if (this.finished === w.karts.length) this.phase = 'done';
  }
  // pojistka pro zrychlené dojetí: kdo ještě není v cíli, dostane umístění podle pořadí na trati a odhad času podle zbývající vzdálenosti
  forceFinish() {
    const w = this.world, total = this.laps * w.track.len;
    for (const i of this.order) {
      const r = this.info[i]; if (r.fin) continue;
      r.fin = true; r.time = this.t + Math.max(0, total - w.karts[i].dist) / Math.max(5, w.T.vMax * 0.7); r.place = ++this.finished; w.auto[i] = true;
    }
    this.rank(); this.phase = 'done';
  }
}
