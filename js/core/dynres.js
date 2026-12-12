// ---------- Dynamické rozlišení ----------
// Podle naměřených snímků za sekundu snižuje nebo vrací měřítko vykreslování (1 = plné). Čistá logika bez DOM.
// Snižuje se hned, vrací se po čtyřech sekundách plynulého běhu; když zvýšení do tří sekund způsobí pokles,
// zůstane nižší měřítko půl minuty, aby obraz nekolísal.
export class DynRes {
  constructor(min = 0.5) { this.min = min; this.k = 1; this.good = 0; this.hold = 0; this.sinceUp = 99; }
  // fps = průměr za posledních dt sekund; vrací měřítko
  update(fps, dt) {
    this.hold = Math.max(0, this.hold - dt); this.sinceUp += dt;
    if (fps < 50) {
      if (this.sinceUp < 3) this.hold = 30;
      this.k = Math.max(this.min, Math.round((this.k - (fps < 35 ? 0.15 : 0.05)) * 100) / 100); this.good = 0;
    } else if (fps >= 57) {
      this.good += dt;
      if (this.good >= 4 && this.hold <= 0 && this.k < 1) { this.k = Math.min(1, Math.round((this.k + 0.05) * 100) / 100); this.good = 0; this.sinceUp = 0; }
    } else this.good = 0;
    return this.k;
  }
}
