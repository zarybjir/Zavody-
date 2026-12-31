import {starLines, stepStars, forkHints} from './stars.js';
import { CARSPEC } from './cars.js';
import { bumpPair, draft, cleanPasses } from './contact.js';
import {raceDevices,advanceDevices,interact} from './playground.js';
import { enterArena, arenaStep } from './arena.js';
// ---------- Svět: trať, auta, objekty, soupeři a závod; jeden krok simulace ----------
import { STEP } from '../core/loop.js';
import { Track } from './track.js';
import { TUNE, CLASSES } from './tune.js';
import { makeKart, place, stepKart, controls, rescue } from './kart.js';
import { Props } from './props.js';
import { Race } from './race.js';
import { Items } from './items.js';
import { aiDrive, makeDriver, dodge } from './ai.js';
import {compileOrloj,orlojEffect,orlojBlock} from './orloj.js';
import { compileWays, assignWay, waysStep, waysUpdate } from './cesty.js';
import { compileSugar, sugarEffect, sugarStep, ringHit, RING_T } from './cukrovar.js';
import { compileLanes, laneEffect } from './pruhy.js';
import { compileSong, songEffect, songStep } from './symfonie.js';
import { compileBay, bayEffect, bayStep } from './velryba.js';

// Jezdci: prvních osm zvířátek z docs/NAVRH.md (oddíl 13). Zatím se liší jen jménem a barvou.
export const DRIVERS = ['zrzavé kotě', 'mourovaté kotě', 'černobílé kotě', 'štěně', 'králíček', 'liška', 'ježek', 'medvídek', 'mýval', 'panda červená', 'dráček'];

export class World {
  // cls = rychlostní třída (index do CLASSES); výchozí je dětská, se kterou počítají testy jízdního modelu.
  // opts: ai = kolik posledních aut řídí počítač, race = závod s odpočtem a koly, laps, skill 0–1 (obtížnost soupeřů),
  //       catchup = dohánění, seed, track = hotová Track (při novém závodě se nestaví znovu),
  //       record = zaznamenávat vstupy hráčů, replay = záznam k přehrání,
  //       drivers = index jezdce pro každé auto (výchozí: auto i má jezdce i)
  constructor(trackDef, count = 1, T = TUNE, cls = 0, opts = {}) {
    this.track = opts.track || new Track(trackDef); this.T = T; this.tick = 0; this.karts = []; this.opts = opts;
    this.stars = T.sport && !opts.arena ? starLines(this.track) : [];
    this.forks = T.sport && !opts.arena ? forkHints(this.track) : [];
    this.ways = compileWays(this.track);   // přepínané cesty: auto pak jede po své variantě trati (k.trk)
    const s0 = this.track.main.closed ? 0 : 8 + 6 * ((count - 1) >> 1);   // otevřená trať nemá nic před startem, rošt stojí za ním
    for (let i = 0; i < count; i++) {
      const k = makeKart(i);
      k.car=opts.cars?.[i]??0;
      k.spec=CARSPEC[k.car]||CARSPEC[0];
      k.passes=new Uint8Array(count);
      this.karts.push(k); k.look = opts.drivers ? opts.drivers[i] : i % DRIVERS.length; k.name = DRIVERS[k.look]; k.assist = !!(opts.assist && opts.assist[i]); k.autoGas = !!(opts.autoGas && opts.autoGas[i]); k.easyTurn = !!(opts.easyTurn && opts.easyTurn[i]);   // look = index jezdce (jméno, vzhled)
      const slot = opts.race ? count - 1 - i : i;   // v závodě stojí hráč vzadu, soupeři před ním
      const s = s0 - 8 - 6 * (slot >> 1); place(k, this.track, s, slot % 2 ? 2.5 : -2.5); k.dist = s - s0; if (this.ways) assignWay(this.ways, k);   // startovní rošt po dvojicích
    }
    this.ctl = this.karts.map(controls);   // vstupy pro další krok; plní je ovládání hráčů, počítačoví jezdci a přehrávání záznamu
    this.devices=opts.arena?[]:raceDevices(this.track);
    this.orloj=compileOrloj(this.track); this.sugar = compileSugar(this.track); this.bay = compileBay(this.track); this.song = compileSong(this.track); this.lanes = opts.arena ? null : compileLanes(this.track);
    this.props = new Props(this.track, trackDef.objects);
    this.items = new Items(this.track, trackDef.objects, opts.items || 0, opts.seed || 1, !!opts.fish);   // opts.items = četnost předmětů 0–3 (0 = bez předmětů), opts.fish = rybičky
    const nAi = Math.min(count, opts.ai || 0), skill = opts.skill === undefined ? 0.55 : opts.skill;
    this.auto = this.karts.map((k, i) => i >= count - nAi); this.humans = count - nAi;   // prvních `humans` aut řídí hráči
    // soupeři mají obtížnost rozloženou kolem zadané hodnoty, aby se pole roztáhlo
    this.ai = this.karts.map((k, i) => makeDriver((opts.seed || 1) * 97 + i * 13 + 5, Math.max(0, Math.min(1, skill + (nAi > 1 ? ((i - (count - nAi)) / (nAi - 1) - 0.5) * 0.3 : 0)))));
    this.catchup = opts.catchup === undefined ? 1 : +opts.catchup;
    this.rec = opts.record ? [] : null; this.replay = opts.replay || null;
    this.race = opts.race ? new Race(this, opts.laps || 3) : null;
    this.setClass(cls);
    if(opts.arena)enterArena(this,opts.arena);
  }
  setClass(i) {
    this.cls = Math.max(0, Math.min(CLASSES.length - 1, i | 0)); const C = CLASSES[this.cls];
    for (const k of this.karts) { k.spd = C.speed; k.acc = C.accel; }
  }
  get time() { return this.tick * STEP; }

  // Po delší jízdě o samotě se dotahuje jen nejbližší pronásledovatel.
  // V posledních 200 m se už souboj rozhodne bez této pomoci.
  pursuit(ref) {
    if (!this.T.sport || !this.catchup || !this.race || ref < 0 ||
        this.race.laps * this.track.len - ref < 200) return -1;
    let nearest = -1, distance = Infinity, nearbyPlayers = 0;
    for (let i = 0; i < this.karts.length; i++) {
      const gap = ref - this.karts[i].dist;
      if (Math.abs(gap) < 22) {
        if (this.auto[i]) return -1;
        nearbyPlayers++;
        if (nearbyPlayers > 1) return -1;
        continue;
      }
      if (this.auto[i] && gap > 0 && gap < distance) {
        nearest = i;
        distance = gap;
      }
    }
    // Ani při rozdělené obrazovce nepřidávat plyn uprostřed souboje s dalším hráčem.
    if (nearest >= 0 && this.humans > 1) {
      for (let i = 0; i < this.humans; i++) {
        if (!this.auto[i] && Math.abs(this.karts[i].dist - this.karts[nearest].dist) < 22) return -1;
      }
    }
    return nearest;
  }

  step() {
    if(this.arena)return arenaStep(this);
    if(this.devices.length)advanceDevices(this.devices,this.time,STEP);
    const live = !this.race || this.race.phase !== 'count', C = CLASSES[this.cls], n = this.karts.length;
    // dohánění: soupeř daleko za nejlepším hráčem jede o něco rychleji, daleko před ním o něco pomaleji
    let ref = -1e9; for (let i = 0; i < n; i++) if (!this.auto[i]) ref = Math.max(ref, this.karts[i].dist);
    const chaser = this.pursuit(ref);
    for (let i = 0; i < n; i++) {
      const k = this.karts[i], c = this.ctl[i];
      if (this.auto[i]) {
        aiDrive(this, i);
        // Na krátké vzdálenosti rozhoduje stopa. Větší mezery stahujeme pozvolna.
        const gap = ref - k.dist;
        const band = ref <= -1e8 ? 1 : this.T.sport
          ? 1 + Math.tanh(gap / 75) * (gap > 0 ? .13 : .085) * this.catchup
          : 1 + Math.max(-1, Math.min(1, gap / 100)) * 0.06 * this.catchup;
        k.spd = C.speed * this.ai[i].top * band;
        if (this.T.sport) {
          const driver = this.ai[i];
          driver.chaseT = i === chaser ? (driver.chaseT || 0) + STEP : 0;
          if (driver.chaseT > 4 && !c.brake && k.rib === 0 && k.ground) {
            const gain = Math.min(1, (driver.chaseT - 4) / 3, (gap - 22) / 32);
            k.spd *= 1 + .075 * gain * this.catchup;
          }
        }
        k.acc = C.accel * (1 + this.ai[i].expert*.12);
      } else {
        if (this.replay) unpack(this.replay[this.tick * n + i] | 0, c);
        // vstupy hráče se zaokrouhlují, aby je šlo uložit do záznamu a přehrát se stejným výsledkem
        c.steer = Math.round(Math.max(-1, Math.min(1, c.steer)) * 127) / 127; c.gas = Math.round(Math.max(0, Math.min(1, c.gas)) * 15) / 15; c.brake = Math.round(Math.max(0, Math.min(1, c.brake)) * 15) / 15;
      }
      if (this.rec) this.rec.push(this.auto[i] ? 0 : pack(c));
      if (!this.auto[i] && k.autoGas && !(c.brake > 0)) c.gas = 1;   // asistence: automatický plyn (brzda ho přeruší); do záznamu jde vstup hráče, při přehrání se doplní stejně
      if (k.spinT > 0) { c.gas = 0; c.steer = 0; c.drift = false; }   // po zásahu se auto točí: neřídí a nepřidává
      if (!live) { k.px = k.x; k.py = k.y; k.pz = k.z; k.pyaw = k.yaw; continue; }   // při odpočtu auta stojí
      k.touch=false;
      const r0 = k.resT;
      if (k.assist) {   // asistence vede auto kolem objektů, pastí a spuštěného lisu (stejně jako soupeře, viz ai.js dodge)
        k.assistAim = NaN;
        if (k.rib === 0 && k.ground && !this.track.def.arena) {
          const look = Math.max(12, Math.min(35, Math.hypot(k.vx, k.vz) * 1.1)), [d, near] = dodge(k, k.trk || this.track, this.T, this.props, null, look, k.d, this.items.ents, 1, this.orloj, this.time);
          if (near < look) k.assistAim = d;
        }
      }
      const from = k.dist, prev = k.prog, oldD = k.d;
      k.manualDrift = !!this.T.sport && !this.auto[i];
      stepKart(k, c, k.trk || this.track, this.T, STEP,this.bay ? bayEffect(this.bay, k.trk || this.track, k, this.time) : this.song ? songEffect(this.song, k.trk || this.track, k, this.time) : this.sugar ? sugarEffect(this.sugar, this.track, k, this.time) : this.lanes ? laneEffect(this.lanes, this.track, k, this.time) : orlojEffect(this.orloj,this.track,k,this.time));
      if (this.stars.length) stepStars(this.stars,k,prev,oldD,STEP);
      if (this.bay) bayStep(this.bay, k, from, this.time);
      if (this.song) songStep(this.song, k, from, this.time);
      if (this.ways) { waysStep(this.ways, k, from, this.time); assignWay(this.ways, k); }
      if (this.sugar) { ringHit(this.sugar, k); if (k.ringT > RING_T) { k.ringT = 0; rescue(k, k.trk || this.track, this.T); } sugarStep(this.sugar, k, from, this.time); }
      if(this.orloj)orlojBlock(this.orloj,this.track,k,this.time,this.T);   // spuštěný lis je pevný
      if(this.devices.length)interact(this.devices,k,STEP);
      if (k.resT > r0) this.freeSpot(k);
    }
    if (live) {
      if (this.ways) waysUpdate(this.ways, this.karts, this.time);
      this.collideKarts();
      this.items.step(this, STEP);
      if(this.race)for(let i=0;i<n;i++)draft(this.karts[i],this.karts,this.ctl[i],STEP,this.T.sport);
    }
    this.tick++;
    this.props.step(this.karts, this.T, this.tick * STEP, STEP);
    if (this.race) this.race.update(STEP);
    if(live && this.race && n>1)cleanPasses(this,STEP);
  }

  // po návratu na trať: auto se postaví do šířky tam, kde nestojí objekt ani jiné auto
  freeSpot(k) {
    const m = (k.trk || this.track).main, hw = m.hw[m.index(k.prog)] - 1.5, A = {};
    for (const d0 of [0, 2.5, -2.5, 4.5, -4.5]) {
      const d = Math.max(-hw, Math.min(hw, d0)); m.at(k.prog, d, A); let free = true;
      for (const p of this.props.list) if (Math.hypot(p.x - A.x, p.z - A.z) < p.r + 1.6) { free = false; break; }
      for (const o of this.karts) if (o !== k && Math.hypot(o.x - A.x, o.z - A.z) < 2.4) { free = false; break; }
      if (free) { if (d !== 0) { const dist = k.dist, rt = k.resT; place(k, k.trk || this.track, k.prog, d); k.dist = dist; k.resT = rt; } return; }
    }
  }

  // srážky aut: kruhy v půdorysu s kontrolou výšky, stejná hmotnost; auto po návratu na trať je nehmotné
  collideKarts() {
    const K = this.karts, T = this.T, walls = (k) => (k.trk || this.track).walls(k, T), rr = 2 * (T.kartR || T.radius);   // auta se kreslí větší než kolizní kruh pro stěny, mezi sebou proto mají větší poloměr
    for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) {
      const a = K[i], b = K[j]; if (a.resT > 0 || b.resT > 0) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz;
      if (d2 >= rr * rr || Math.abs(a.y - b.y) > 1.2) continue;
      const dist = Math.sqrt(d2) || 1e-6, nx = dist > 1e-5 ? dx / dist : 1, nz = dist > 1e-5 ? dz / dist : 0, pen = (rr - dist) / 2;
      // U zdi zbývající část odsunutí převezme volné auto. Jen první
      // průchod přenáší náraz, korekce polohy už energii nepřidává.
      a.x -= nx * pen; a.z -= nz * pen; b.x += nx * pen; b.z += nz * pen;
      const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
      a.touch=b.touch=true;
      bumpPair(a,b,nx,nz,-vn,T.kartBounce);
      const ax=a.x,az=a.z,bx=b.x,bz=b.z;
      a.hitV=Math.max(a.hitV,walls(a)||0);
      b.hitV=Math.max(b.hitV,walls(b)||0);
      const da=(a.x-ax)*nx+(a.z-az)*nz,db=(bx-b.x)*nx+(bz-b.z)*nz;
      if(da>0){b.x+=nx*da;b.z+=nz*da;walls(b);}
      if(db>0){a.x-=nx*db;a.z-=nz*db;walls(a);}
    }
  }
}

// vstupy jednoho hráče v jednom kroku jako celé číslo (záznam jízdy)
export const pack = (c) => (Math.round(c.steer * 127) + 127) | (Math.round(c.gas * 15) << 8) | (Math.round(c.brake * 15) << 12) | (c.drift ? 1 << 16 : 0) | (c.rescue ? 1 << 17 : 0) | (c.item ? 1 << 18 : 0) | (c.back ? 1 << 19 : 0);
export function unpack(v, c) { c.steer = ((v & 255) - 127) / 127; c.gas = ((v >> 8) & 15) / 15; c.brake = ((v >> 12) & 15) / 15; c.drift = !!(v & (1 << 16)); c.rescue = !!(v & (1 << 17)); c.item = !!(v & (1 << 18)); c.back = !!(v & (1 << 19)); return c; }
