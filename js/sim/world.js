// ---------- Svět: trať, auta a objekty na trati, jeden krok simulace ----------
import { STEP } from '../core/loop.js';
import { Track } from './track.js';
import { TUNE, CLASSES } from './tune.js';
import { makeKart, place, stepKart, controls } from './kart.js';
import { Props } from './props.js';

export class World {
  // cls = rychlostní třída (index do CLASSES); výchozí je dětská, se kterou počítají testy jízdního modelu
  constructor(trackDef, count = 1, T = TUNE, cls = 0) {
    this.track = new Track(trackDef); this.T = T; this.tick = 0; this.karts = [];
    const s0 = this.track.main.closed ? 0 : 8 + 6 * ((count - 1) >> 1);   // otevřená trať nemá nic před startem, rošt stojí za ním
    for (let i = 0; i < count; i++) {
      const k = makeKart(i); this.karts.push(k);
      place(k, this.track, s0 - 8 - 6 * (i >> 1), i % 2 ? 2.5 : -2.5);   // startovní rošt po dvojicích
    }
    this.ctl = this.karts.map(controls);   // vstupy pro další krok; plní je ovládání hráčů a počítačoví jezdci
    this.props = new Props(this.track, trackDef.objects);
    this.setClass(cls);
  }
  setClass(i) {
    this.cls = Math.max(0, Math.min(CLASSES.length - 1, i | 0)); const C = CLASSES[this.cls];
    for (const k of this.karts) { k.spd = C.speed; k.acc = C.accel; }
  }
  get time() { return this.tick * STEP; }
  step() {
    for (let i = 0; i < this.karts.length; i++) stepKart(this.karts[i], this.ctl[i], this.track, this.T, STEP);
    this.tick++;
    this.props.step(this.karts, this.T, this.tick * STEP, STEP);
  }
}
