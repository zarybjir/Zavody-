// ---------- Pevný krok simulace ----------
// Simulace běží vždy po STEP sekundách bez ohledu na obnovovací frekvenci displeje (60/90/120 Hz);
// vykreslování mezi dvěma kroky interpoluje podle `alpha`.
export const STEP = 1 / 120;

export class FixedLoop {
  constructor(step = STEP, maxSteps = 12) { this.step = step; this.maxSteps = maxSteps; this.acc = 0; this.alpha = 0; }
  // vrátí počet kroků, které se mají odsimulovat za uplynulý čas dt (s); po výpadku snímků se čas nedohání donekonečna
  advance(dt) {
    this.acc += Math.min(Math.max(dt, 0), this.step * this.maxSteps);
    let n = 0;
    while (this.acc >= this.step) { this.acc -= this.step; n++; }
    this.alpha = this.acc / this.step;
    return n;
  }
}
