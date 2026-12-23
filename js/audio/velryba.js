// Zvuky Limonádové velryby: moře, hlubina pod vodou (tlumí i hudbu), hlas velryby, gejzír, vlna, pásy a závora.
// Čte jen stav simulace. Nahrávky se stahují až při první jízdě na této trati (zdroje v sounds/ZDROJE.md).
import { beltAt, laneState, laneMid, laneWidth, waveAt, GEYSER_T } from '../sim/velryba.js';
const FILES = ['velryba', 'gejzir', 'zavora', 'racek', 'hlubina', 'more'], V = new URL(import.meta.url).search;

export function makeBaySound(S) {
  let asked = false, loops = null, lp = null, was = null;
  const load = () => { asked = true; for (const f of FILES) fetch(new URL('../../sounds/' + f + '.mp3', import.meta.url).href.split('?')[0] + V).then((r) => (r.ok ? r.arrayBuffer() : null)).then((a) => a && S.ctx.decodeAudioData(a)).then((b) => { if (b) S.buf[f] = b; }).catch(() => {}); };
  // hudba a efekty procházejí společným filtrem, který se pod vodou přivře
  const setup = () => { const c = S.ctx; lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = 0.4; S.master.disconnect(); S.master.connect(lp); lp.connect(c.destination); };
  const start = () => { const c = S.ctx, one = (name) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = S.buf[name]; s.loop = true; s.loopStart = 0.05; s.loopEnd = s.buffer.duration - 0.05; g.gain.value = 0; s.connect(g); g.connect(S.gFx); s.start(0, 0.05); return { s, g }; }; loops = { more: one('more'), hlubina: one('hlubina'), gejzir: one('gejzir') }; };
  const stop = () => { if (loops) for (const l of Object.values(loops)) l.s.stop(); loops = null; was = null; if (lp) lp.frequency.setTargetAtTime(20000, S.ctx.currentTime, 0.1); };
  return {
    stop,
    frame(w, n, running) {
      const M = w?.bay, c = S.ctx; if (!M) { if (loops) stop(); return; } if (!c || c.state !== 'running') return;
      if (!asked) load(); if (!lp) setup(); if (!loops && S.buf.more && S.buf.hlubina && S.buf.gejzir) start();
      const t = c.currentTime, K = w.karts.slice(0, n), time = w.time, main = w.track.main, near = (s) => Math.max(0, ...K.map((k) => { let d = Math.abs(k.prog - s); d = Math.min(d, M.len - d); return 1 - d / 95; }));
      const deep = K.length && K.every((k) => k.y < -3) ? Math.min(1, (-Math.max(...K.map((k) => k.y)) - 3) / 6) : 0, belly = K.length && K.every((k) => k.trk.way === 0 && k.prog > M.marks.tlama + 30 && k.prog < M.marks.ocas);
      lp.frequency.setTargetAtTime(running ? (deep ? 20000 * (650 / 20000) ** deep : belly ? 4200 : 20000) : 20000, t, 0.18);
      if (loops) { const g = (l, v) => l.g.gain.setTargetAtTime(running ? v : 0, t, 0.25); g(loops.more, belly ? 0.05 : 0.3 * (1 - deep)); g(loops.hlubina, 0.9 * deep); g(loops.gejzir, 0.32 * near(M.geyser) ** 2 * (time % GEYSER_T < 2 ? 1 : 0.45)); }
      const now = { gull: Math.floor(time / 11), moved: w.ways?.movedAt, gates: (w.ways?.gates || []).map((g) => g.closed), k: K.map((k) => {
        const b = k.rib === 0 && k.ground ? beltAt(M, k.trk.way || 0, k.ms) : null; let on = false; if (b) { const hw = k.trk.main.hw[k.trk.main.index(k.ms)], st = laneState(b, time); on = st.on > 0.3 && Math.abs(k.d - laneMid(b, st.lane, hw)) < laneWidth(b, hw) / 2 - 0.3; }
        const q = waveAt(M, time); return { fly: k.geyserT, on, beat: b?.id === 'srdce' ? Math.floor(time / 0.8) : -1, wave: q === q && k.prog < M.wave.b && Math.abs(k.prog - q) < 7, flume: k.rib > 0 && w.track.ribs[k.rib]?.name === M.flume }; }) };
      if (was && running) {
        // hlas velryby: když se zvedne a pluje jinam
        if (now.moved !== was.moved && now.moved > 0) { S.play('velryba'); }
        now.gates.forEach((g, i) => { if (g !== was.gates[i]) S.play('zavora'); });
        now.k.forEach((a, i) => { const p = was.k[i]; if (!p) return;
          if (a.fly !== p.fly && a.fly > 0) S.play('gejzir'); if (a.wave && !p.wave) S.play('vlna'); if (a.flume && !p.flume) S.play('vlna'); if (a.on && !p.on) S.play('pas'); if (a.beat !== p.beat && a.beat >= 0) S.play('srdce'); });
        if (!deep && !belly && near(main.len * 0.03) > 0.1 && now.gull !== was.gull) S.play('racek');
      }
      was = now;
    },
  };
}
