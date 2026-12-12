// ---------- Závod: odpočet, kola, pořadí, cíl ----------
// Kola se počítají z ujeté vzdálenosti po trati (kart.dist). Ta roste jen plynulou jízdou po trati: přeskočení části
// okruhu vrací auto zpět (viz SKIP v track.js), takže samostatné kontrolní brány nejsou potřeba.
export const COUNTDOWN = 3;   // s

export class Race {
  constructor(world, laps) {
    this.world = world; this.laps = laps; this.t = -COUNTDOWN; this.phase = 'count';   // count → race → done (všichni v cíli)
    this.finished = 0;
    this.info = world.karts.map(() => ({ pos: 0, lap: 1, laps: 0, lapStart: 0, lapTimes: [], best: 0, fin: false, time: 0, place: 0, wrongT: 0, wrong: false }));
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
    const w = this.world, len = w.track.len, A = {};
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
      // jízda v protisměru: rychlost proti směru trati déle než sekundu
      w.track.main.at(k.prog, 0, A);
      r.wrongT = k.vx * A.tx + k.vz * A.tz < -3 ? r.wrongT + dt : 0; r.wrong = r.wrongT > 1;
    });
    this.rank();
    if (this.finished === w.karts.length) this.phase = 'done';
  }
}
