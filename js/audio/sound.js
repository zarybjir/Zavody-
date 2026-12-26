// ---------- Zvuk: syntetizovaný motor a efekty (WebAudio), nahrávky ze složky sounds/ ----------
// Motor a základní efekty se tvoří za běhu. Kde je ve složce sounds/ nahrávka (seznam SAMPLES, zdroje v sounds/ZDROJE.md),
// přehraje se místo syntetického zvuku nebo spolu s ním; chybějící nahrávka nevadí. Čte stav světa a z jeho změn pozná události (sebrání krabice,
// zásah, dopad…); do simulace nezapisuje. Motor a smyk má každý hráč vlastní, efekty jsou společné.
// Prohlížeč pustí zvuk až po prvním vstupu hráče (klávesa, dotyk); v kiosku na Lenovu hned.
// count = počty přehraných efektů podle jména (pro testy).
import { makeBaySound } from './velryba.js';
import { laneOn } from '../sim/pruhy.js';
import { makeSongSound, SONG, SONG_LEN } from './symfonie.js';
import { makeMusic, LOOPS } from './hudba.js';
import { makeRivals } from './souperi.js';
const ENG = 0.4, FX = 0.8, MUS = 0.5;
   // základní hlasitost motoru a efektů před nastavením
// efekt → nahrávka, která ho nahrazuje (replace) nebo doplňuje
const SAMPLES = { wall: ['naraz', true], land: ['dopad', true], box: ['krabice', false], hit: ['zasah', true], block: ['stit', true], fish: ['rybicka', true], finish: ['publikum', false], drop: ['slehacka', true],
  velryba: ['velryba', true], gejzir: ['gejzir', true], zavora: ['zavora', true], racek: ['racek', true] };
const FILES = ['naraz', 'dopad', 'krabice', 'zasah', 'stit', 'rybicka', 'publikum', 'slehacka', 'hudba-cil', ...Array.from({ length: 8 }, (x, i) => 'hlas' + i)];
const V = new URL(import.meta.url).search;

export const Sound = {
  ctx: null, count: {}, buf: {},   // buf = načtené nahrávky podle jména
  volMus: 0.5, mus: null, musName: '',   // hudba: právě hrající smyčka
  vol: 0.7, volEng: 1, volFx: 1, voices: [], prev: [], world: null, lastT: 0, on: false,

  init() {
    const wake = () => { this.start(); if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); };
    for (const ev of ['keydown', 'pointerdown', 'touchend']) addEventListener(ev, wake, true);
    wake();
  },
  start() {
    if (this.ctx) return;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.connect(c.destination);
    this.gEng = c.createGain(); this.gEng.connect(this.master); this.gFx = c.createGain(); this.gFx.connect(this.master); this.gMus = c.createGain(); this.gMus.connect(this.master);
    // šum pro smyk a zrychlení: jedna sekunda dokola
    const buf = c.createBuffer(1, c.sampleRate, c.sampleRate), d = buf.getChannelData(0); let s = 12345;
    for (let i = 0; i < d.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = s / 0x3fffffff - 1; }
    this.noise = buf; this.setVolume(); if (this.world) this.bind(this.world, this.n);
    // nahrávky se načítají na pozadí; do té doby hrají syntetické zvuky
    for (const f of FILES) fetch(new URL('../../sounds/' + f + '.mp3', import.meta.url).href.split('?')[0] + V).then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((a) => a && c.decodeAudioData(a)).then((b) => { if (b) this.buf[f] = b; }).catch(() => {});
  },
  // hlasitosti z nastavení (0–1)
  setVolume(vol = this.vol, eng = this.volEng, fx = this.volFx, mus = this.volMus) {
    this.vol = vol; this.volEng = eng; this.volFx = fx; this.volMus = mus; if (!this.ctx) return;
    this.gMus.gain.value = MUS * mus; this.master.gain.value = vol; this.gEng.gain.value = ENG * eng; this.gFx.gain.value = FX * fx;
  },

  // nový závod: motor a smyk pro n hráčů (auta 0…n−1)
  bind(world, n) {
    this.fuseTick=-1;this.world = world; this.n = n; this.prev = world.karts.map(() => null); this.lastT = world.race ? world.race.t : 0; this.first = true;
    if (!this.ctx) return;
    for (const v of this.voices) { for (const o of [v.o1, v.o2, v.ns, v.lfo]) o.stop(); v.out.disconnect(); }
    const c = this.ctx;
    this.voices = Array.from({ length: n }, () => {
      const out = c.createGain(); out.gain.value = 0; out.connect(this.gEng);
      // motor: měkké vrnění hračky – trojúhelník a o oktávu nižší sinus přes dolní propust, jemně rozechvělé (lfo); bez ostrých tónů
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; lp.Q.value = 0.3;
      const trem = c.createGain(); trem.gain.value = 0.8; lp.connect(trem); trem.connect(out);
      const lfo = c.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 9; const gl = c.createGain(); gl.gain.value = 0.2; lfo.connect(gl); gl.connect(trem.gain); lfo.start();
      const o1 = c.createOscillator(); o1.type = 'triangle'; const o2 = c.createOscillator(); o2.type = 'sine';
      const g2 = c.createGain(); g2.gain.value = 0.7; o1.connect(lp); o2.connect(g2); g2.connect(lp); o1.start(); o2.start();
      // smyk a zrychlení: šum přes pásmovou propust
      const ns = c.createBufferSource(); ns.buffer = this.noise; ns.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 1.2;
      const gn = c.createGain(); gn.gain.value = 0; ns.connect(bp); bp.connect(gn); gn.connect(this.gFx); ns.start();
      return { out, lp, o1, o2, ns, bp, gn, lfo };
    });
  },

  // jeden tón: f0 → f1 Hz za dur sekund, se zpožděním at
  tone(f0, f1, dur, type = 'sine', vol = 0.3, at = 0) {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.gFx); o.start(t); o.stop(t + dur + 0.05);
  },
  // šplouchnutí: krátký šum s posouvanou propustí
  swish(dur, f0, f1, vol, pan = 0) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.35); f.frequency.exponentialRampToValueAtTime(f0 * 0.7, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); this.side(g, pan); s.start(t); s.stop(t + dur + 0.05);
  },
  // hudba: smyčka jménem (bez přípony), '' = ticho; přechod mezi skladbami krátkým prolnutím
  music(name) {
    const c = this.ctx; if (!c || c.state !== 'running' || name === this.musName || (name && !this.buf[name])) return;
    const t = c.currentTime;
    if (this.mus) { const { s, g } = this.mus; g.gain.setTargetAtTime(0, t, 0.15); s.stop(t + 0.8); this.mus = null; }
    this.musName = name; if (!name) return;
    const b = this.buf[name], s = c.createBufferSource(), g = c.createGain();
    s.buffer = b; s.loop = true; s.loopStart = 0.05; s.loopEnd = LOOPS[name] ? LOOPS[name] + 0.05 : b.duration - 0.05;   // smyčka leží 0,05 s uvnitř souboru (viz sounds/ZDROJE.md)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.4); s.connect(g); g.connect(this.gMus);
    const from = name === SONG && this.world ? this.world.time % SONG_LEN : 0; s.start(t, 0.05 + from);   // Půlnoční symfonie začíná v taktu simulace
    this.mus = { s, g, at: t, from, rate: 1 }; this.count.music = (this.count.music || 0) + 1;
  },
  // napojí zvuk na efekty; pan = strana −1 vlevo … 1 vpravo
  side(node, pan) { const c = this.ctx; if (!pan || !c.createStereoPanner) return node.connect(this.gFx); const p = c.createStereoPanner(); p.pan.value = pan; node.connect(p); p.connect(this.gFx); },
  // nahrávka jménem (bez přípony); vrací false, když není načtená
  sample(name, vol = 0.6, rate = 1, pan = 0) {
    const c = this.ctx, b = this.buf[name]; if (!c || c.state !== 'running' || !b) return false;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); this.side(g, pan); s.start();
    return true;
  },
  // Další jezdci používají stávající nahrávky s upravenou výškou hlasu.
  voice(look, vol = 0.7, pan = 0) { this.count.voice = (this.count.voice || 0) + 1; this.sample('hlas' + ([5,4,7][look-8]??look), vol, [.83,1.13,.87][look-8]??1, pan); },
  // pojmenovaný efekt
  play(name) {
    this.count[name] = (this.count[name] || 0) + 1;
    const S = SAMPLES[name]; if (S && this.sample(S[0]) && S[1]) return;
    const T = (...a) => this.tone(...a);
    if (name === 'beep') T(440, 440, 0.18, 'square', 0.18);
    else if (name === 'go') T(880, 880, 0.5, 'square', 0.2);
    else if (name === 'box') { for (let i = 0; i < 6; i++) T(500 + i * 120, 500 + i * 120, 0.08, 'triangle', 0.2, i * 0.13); }   // losování
    else if (name === 'got') { T(660, 660, 0.1, 'triangle', 0.25); T(990, 990, 0.22, 'triangle', 0.25, 0.1); }
    else if (name === 'use' || name === 'drop') T(300, 900, 0.18, 'triangle', 0.25);
    else if (name === 'boost') T(200, 700, 0.45, 'sawtooth', 0.14);
    else if (name === 'hit') { T(700, 120, 0.5, 'sawtooth', 0.25); T(500, 90, 0.5, 'square', 0.12, 0.05); }
    else if (name === 'sirup') { T(520, 150, 0.5, 'sine', 0.28); T(300, 90, 0.6, 'triangle', 0.2, 0.08); }
    else if (name === 'block') { T(1200, 1200, 0.08, 'sine', 0.3); T(1600, 800, 0.25, 'sine', 0.25, 0.06); }
    else if (name === 'velryba') { T(110, 240, 1.1, 'sine', 0.35); T(230, 90, 1.6, 'sine', 0.3, 1); }
    else if (name === 'gejzir') T(180, 1100, 0.9, 'sawtooth', 0.1);
    else if (name === 'vlna') this.swish(0.9, 500, 1700, 0.28);
    else if (name === 'pas') { T(784, 1175, 0.11, 'triangle', 0.16); T(1175, 1568, 0.14, 'triangle', 0.13, 0.07); }
    else if (name === 'srdce') { T(74, 42, 0.16, 'sine', 0.4); T(66, 38, 0.18, 'sine', 0.28, 0.2); }
    else if (name === 'zavora') T(260, 130, 0.2, 'square', 0.12);
    else if (name === 'dye') { T(520, 170, 0.28, 'sine', 0.3); T(300, 620, 0.14, 'sine', 0.2, 0.16); }   // šplouchnutí sirupu
    else if (name === 'sorted') { [659, 880, 1319].forEach((f, i) => T(f, f, 0.16, 'triangle', 0.24, i * 0.07)); }
    else if (name === 'bow') { T(1175, 1568, 0.12, 'triangle', 0.2); T(1568, 2093, 0.16, 'triangle', 0.18, 0.1); }
    else if (name === 'fish') T(1300, 1700, 0.09, 'sine', 0.2);
    else if (name === 'land') T(140, 50, 0.16, 'sine', 0.4);
    else if (name === 'bump') { T(156,54,.105,'sine',.42); T(360,125,.05,'triangle',.17); }
    else if (name === 'tap') T(215,92,.07,'triangle',.16);
    else if (name === 'draft') { T(740,880,.09,'sine',.12); T(1109,1320,.11,'sine',.12,.07); }
    else if (name === 'wall') T(180, 60, 0.12, 'square', 0.25);
    else if (name === 'lap') { T(660, 660, 0.12, 'triangle', 0.25); T(880, 880, 0.12, 'triangle', 0.25, 0.12); T(1100, 1100, 0.25, 'triangle', 0.25, 0.24); }
    else if (name === 'finish') { [523, 659, 784, 1047].forEach((f, i) => T(f, f, i === 3 ? 0.6 : 0.16, 'triangle', 0.28, i * 0.16)); }
    else if (name === 'rescue') T(900, 300, 0.3, 'sine', 0.2);
    else if (name === 'move') T(520, 520, 0.04, 'square', 0.08);
    else if (name === 'ok') T(700, 1000, 0.09, 'square', 0.1);
  },

  // jednou za snímek; running = simulace běží (v pauze motory mlčí), scene = co hraje (viz hudba.js)
  frame(running, scene = running ? 'zavod' : 'menu') {
    (this.score ??= makeMusic(this)).frame(this.world, this.n, scene, running);
    const w = this.world; if (!w) return;
    const c = this.ctx, live = !!c && c.state === 'running', R = w.race, T = w.T;
    (this.rivals ??= makeRivals(this)).frame(w, this.n, running); this.on = live; (this.bay ??= makeBaySound(this)).frame(w, this.n, running); (this.song ??= makeSongSound(this)).frame(w, this.n, running);
    if(running&&w.arena&&R.t>0){
      const A=w.arena,left=Math.ceil(A.seconds-R.t);
      if(left>0&&left<=5&&left!==Math.ceil(A.seconds-this.lastT)){
        this.tone(650,920,.14);
        // Hlášky zůstanou v zařízení. Bez českého hlasu běží jen zvukový signál.
        const synth=globalThis.speechSynthesis;
        if(live&&this.vol*this.volFx>0&&synth&&!synth.speaking&&globalThis.SpeechSynthesisUtterance){
          const voice=synth.getVoices().find(v=>v.localService&&/^cs/i.test(v.lang));
          if(voice){
            const line=new SpeechSynthesisUtterance(['','Jedna','Dva','Tři','Čtyři','Pět sekund'][left]);
            line.voice=voice;line.lang=voice.lang;line.rate=1.25;line.volume=this.vol*this.volFx;synth.speak(line);
          }
        }
      }
      if(A.mode==='potato'){
        const tick=Math.ceil(A.fuse*2);
        if(tick!==this.fuseTick&&tick<=8)this.tone(900,1250,.09);
        this.fuseTick=tick;
      }
      if(A.fx?.some(e=>e.r>=5&&R.t-e.t>this.lastT&&e.t<.15)){
        this.tone(128,28,.32,'triangle',.55);this.tone(540,74,.14,'sawtooth',.09);
      }
    }
    // odpočet a start
    if (R) {
      // pípnutí při každé celé sekundě odpočtu (i na jeho začátku) a vyšší tón při startu
      if (running && R.t !== this.lastT) {
        if (R.t < 0 && (this.first || Math.ceil(-R.t) !== Math.ceil(-this.lastT))) this.play('beep');
        if (this.lastT < 0 && R.t >= 0) this.play('go');
        this.first = false;
      }
      this.lastT = R.t;
    }
    for (let i = 0; i < w.karts.length; i++) {
      const k = w.karts[i], me = i < this.n, p = this.prev[i], info = R ? R.info[i] : null;
      const strip = me && w.lanes ? laneOn(w.lanes, w.track, k, w.time) : null;
      const now = { strip: !!strip?.lit && strip.st.on > 0.3, itemT: k.itemT > 0, item: k.item, spin: k.spinT > 0, shield: k.shield > 0, syrup: k.syrupT > 0, fish: k.fish, boost: k.boostT > 0, ground: k.ground, res: k.resT > 0, laps: info ? info.laps : 0, fin: info ? info.fin : false, hitV: k.hitV, pins:k.pins, dye: k.dye, sorted: k.sorted, bow: k.bow, landing:k.landingT>0, contact:k.contactId, ready:k.draft>=1 };
      if (p && me && running) {
        if (now.itemT && !p.itemT) this.play('box');
        if (now.item && !p.item) this.play('got');
        if (!now.item && p.item) this.play(p.item === 2 ? 'drop' : 'use');
        if (now.spin && !p.spin) { this.play('hit'); this.voice(k.look); }
        if (now.syrup && !p.syrup) this.play('sirup');
        if (p.shield && !now.shield && k.safeT > 0) this.play('block');
        if (now.fish > p.fish) this.play('fish');
        if (now.pins > p.pins) {
          const note = [392,494,587,784,988,1175][Math.min(5, now.pins-1)];
          this.tone(note, note, 0.13, 'triangle', 0.21);
          if (now.pins >= 3 && p.pins < 3 || now.pins >= 6 && p.pins < 6)
            this.tone(note*1.5, note*1.5, 0.18, 'triangle', 0.18, 0.08);
        }
        if (now.dye && now.dye !== p.dye) this.play('dye'); if (now.sorted > p.sorted) this.play('sorted'); if (now.bow && !p.bow) this.play('bow');
        if (now.landing && !p.landing) this.tone(740,1480,0.2,'sine',0.17);
        if (now.strip && !p.strip) this.play('pas');
        if (now.boost && !p.boost) this.play('boost');
        if (now.ground && !p.ground && k.landV > 4) this.play('land');
        if (now.ready && !p.ready) this.play('draft');
        if (now.contact!==p.contact && k.contactT>0) this.play(k.lastImpact<4?'tap':k.contactKind==='kart'?'bump':'wall');
        else if (!k.contactT && now.hitV>5 && now.hitV>p.hitV+2) this.play('wall');
        if (now.res && !p.res) this.play('rescue');
        if (now.fin && !p.fin) { this.play('finish'); this.voice(k.look); this.sample('hudba-cil', 0.5); } else if (now.laps > p.laps) this.play('lap');
      }
      this.prev[i] = now;
      const v = this.voices[i]; if (!v || !live) continue;
      // motor: výška podle rychlosti, hlasitost podle plynu; smyk a zrychlení jako šum
      const t = c.currentTime, sp = Math.abs(k.vf) / T.vMax, gas = w.ctl[i].gas, f = 62 + 48 * Math.min(2.2, sp) + (k.boostT > 0 ? 14 : 0) + (k.ground ? 0 : 6);
      v.o1.frequency.setTargetAtTime(f, t, 0.12); v.o2.frequency.setTargetAtTime(f * 0.5, t, 0.12);
      v.lp.frequency.setTargetAtTime(240 + 260 * Math.min(2, sp) + 120 * gas, t, 0.15);
      v.lfo.frequency.setTargetAtTime(8 + 9 * Math.min(2, sp), t, 0.2);
      v.out.gain.setTargetAtTime(running && !(k.resT > 0) ? 0.05 + 0.07 * gas + 0.03 * Math.min(1.5, sp) : 0, t, 0.1);
      const slide = k.drift && k.ground ? 0.09 : Math.min(0.07, Math.abs(k.vr) * 0.008);
      v.bp.frequency.setTargetAtTime(k.boostT > 0 && !k.drift ? 700 : 1800, t, 0.05);
      v.gn.gain.setTargetAtTime(running ? Math.max(slide, k.boostT > 0 ? 0.06 : 0) : 0, t, 0.08);
    }
  },
};
