// Zvuky soupeřů v prostoru: motory nejbližších aut (hlasitost podle vzdálenosti, strana podle polohy, výška podle vzájemné rychlosti),
// zasvištění při předjetí, zásahy a hlasy opodál a varování před klubíčkem. Čte jen stav simulace.
import { threat } from '../sim/hrozba.js';
export const VOICES = 3, HEAR = 40, FAR = 60;   // počet motorů naráz, doslech motoru a zásahu (m)
const SOUND = 90;   // „rychlost zvuku“ pro Dopplerův jev (m/s); nižší než skutečná, aby byl při předjetí slyšet

// poloha auta o vůči posluchači k: vzdálenost, strana (−1 vlevo … 1 vpravo), před autem +, rychlost přibližování (m/s)
export function relative(k, o) {
  const dx = o.x - k.x, dy = (o.y || 0) - (k.y || 0), dz = o.z - k.z, d = Math.hypot(dx, dy * 2, dz), s = Math.sin(k.yaw), c = Math.cos(k.yaw), f = Math.hypot(dx, dz) || 1;
  return { d, side: Math.max(-1, Math.min(1, (dz * s - dx * c) / Math.max(4, f))), ahead: dx * s + dz * c, across: Math.abs(dz * s - dx * c), close: -((o.vx - k.vx) * dx + (o.vz - k.vz) * dz) / f };
}
export const loud = (d, far = HEAR) => Math.max(0, 1 - d / far) ** 2;

export function makeRivals(S) {
  const V = []; let was = [], world = null; const beep = [];
  const voice = (c) => {
    const o1 = c.createOscillator(), o2 = c.createOscillator(), lp = c.createBiquadFilter(), g2 = c.createGain(), out = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain();
    o1.type = 'triangle'; o2.type = 'sine'; lp.type = 'lowpass'; lp.frequency.value = 420; g2.gain.value = 0.6; out.gain.value = 0;
    o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(out); out.connect(pan); pan.connect(S.gEng); o1.start(); o2.start();
    return { o1, o2, lp, out, pan, id: -1, wait: 0 };
  };
  return {
    voices: V,
    frame(w, n, running) {
      const c = S.ctx, live = !!c && c.state === 'running', t = live ? c.currentTime : 0;
      if (w !== world) { world = w; was = []; beep.length = 0; for (const v of V) v.id = -1; }
      const ears = w.karts.slice(0, n).filter((k) => !k.out);
      // každý soupeř se slyší z nejbližšího místního hráče; při dělené obrazovce by strana mátla, proto zní uprostřed
      const near = w.karts.map((o, i) => { if (i < n || o.out || o.resT > 0) return null; let b = null; for (const k of ears) { const r = relative(k, o); if (!b || r.d < b.d) b = r; } if (b && n > 1) b.side = 0; return b; });
      if (running) near.forEach((r, i) => {
        const o = w.karts[i], p = was[i], now = { spin: o.spinT > 0, boost: o.boostT > 0, ahead: r ? r.ahead : 0 }; was[i] = now; if (!r || !p) return;
        const q = loud(r.d, FAR);
        if (now.spin && !p.spin && q > 0.01) { S.count.zasahOpodal = (S.count.zasahOpodal || 0) + 1; S.sample('zasah', 0.55 * q, 1, r.side); S.voice(o.look, 0.6 * q, r.side); }
        if (now.boost && !p.boost && r.d < 25) S.swish(0.4, 260, 700, 0.12 * loud(r.d, 25), r.side);
        if (p.ahead * now.ahead < 0 && r.across < 7 && r.d < 9 && Math.abs(r.close) + r.across > 0 && Math.abs(Math.hypot(o.vx, o.vz) - Math.hypot(ears[0]?.vx || 0, ears[0]?.vz || 0)) > 2.5) { S.count.predjeti = (S.count.predjeti || 0) + 1; S.swish(0.36, 420, 1300, 0.15, r.side); }
      });
      // varování: pípání se zrychluje, jak se klubíčko blíží; se štítem je nižší a tišší
      if (running) for (let i = 0; i < n; i++) {
        const h = w.auto[i] ? null : threat(w, w.karts[i]); if (!h) { beep[i] = 0; continue; }
        if (w.time < (beep[i] || 0)) continue;
        beep[i] = w.time + Math.min(0.5, Math.max(0.11, h.eta * 0.24)); S.count.hrozba = (S.count.hrozba || 0) + 1; S.tone(h.safe ? 620 : 1180, h.safe ? 620 : 1320, 0.07, 'triangle', h.safe ? 0.1 : 0.2);
      }
      if (!live) return;
      while (V.length < Math.min(VOICES, w.karts.length - n)) V.push(voice(c));
      // nejbližší soupeři dostanou hlas; auto, které ho má, si ho drží, dokud není jiné znatelně blíž
      const want = near.map((r, i) => [i, r ? r.d - (V.some((v) => v.id === i) ? 4 : 0) : 1e9]).filter((a) => a[1] < HEAR).sort((a, b) => a[1] - b[1]).slice(0, V.length).map((a) => a[0]);
      for (const v of V) if (v.id >= 0 && !want.includes(v.id)) { v.id = -1; v.wait = t + 0.15; v.out.gain.setTargetAtTime(0, t, 0.04); }
      for (const i of want) if (!V.some((v) => v.id === i)) { const v = V.find((q) => q.id < 0 && t >= q.wait); if (v) v.id = i; }
      for (const v of V) {
        if (v.id < 0) { v.out.gain.setTargetAtTime(0, t, 0.05); continue; }
        const o = w.karts[v.id], r = near[v.id], sp = Math.hypot(o.vx, o.vz) / w.T.vMax, shift = SOUND / (SOUND - Math.max(-30, Math.min(30, r.close))), f = (66 + 50 * Math.min(2.2, sp) + (v.id % 5) * 4 + (o.boostT > 0 ? 14 : 0)) * shift;
        v.o1.frequency.setTargetAtTime(f, t, 0.06); v.o2.frequency.setTargetAtTime(f * 0.5, t, 0.06); v.lp.frequency.setTargetAtTime(300 + 500 * loud(r.d) + 160 * Math.min(2, sp), t, 0.1);
        v.pan.pan?.setTargetAtTime(r.side * 0.8, t, 0.06); v.out.gain.setTargetAtTime(running ? 0.11 * loud(r.d) * (0.55 + 0.45 * Math.min(1.4, sp)) : 0, t, 0.08);
      }
    },
  };
}
