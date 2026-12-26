// Zvuky Půlnoční symfonie: vlastní hudba spuštěná v taktu simulace a nástroje, na které hrají auta. Tóny se berou z právě hraného akordu,
// takže přejetá klávesa vždy ladí. Nahrávky se stahují až při první jízdě na této trati (zdroje v sounds/ZDROJE.md).
import { beltAt, laneState, laneMid, laneWidth } from '../sim/velryba.js';
import { BAR, fanfare, drumPhase } from '../sim/symfonie.js';
export const SONG = 'hudba-symfonie', SONG_LEN = 48;   // délka smyčky (s): 24 taktů
const FILES = [SONG, 'klavesa', 'struna', 'xylofon', 'buben', 'fanfara', 'tik'], V = new URL(import.meta.url).search;
// akordy skladby po taktech, půltóny od c1 (stejné pořadí jako v hudbě)
const Am = [9, 12, 16], F = [9, 12, 17], C = [7, 12, 16], G = [7, 11, 14], Dm = [9, 14, 17], E = [8, 11, 16], Em = [7, 11, 16], G2 = [11, 14, 19], C2 = [12, 16, 19];
export const CHORDS = [Am, F, C, G, Am, F, Dm, E, F, G2, Em, Am, F, G2, C2, C2, Am, F, C2, G2, F, Dm, E, E];
export const chordNote = (time, n) => { const c = CHORDS[Math.floor(time / BAR) % CHORDS.length]; return c[((n % 3) + 3) % 3] + 12 * Math.floor(n / 3); };

export function makeSongSound(S) {
  let asked = false, was = null, check = 0;
  const load = () => { asked = true; for (const f of FILES) fetch(new URL('../../sounds/' + f + '.mp3', import.meta.url).href.split('?')[0] + V).then((r) => (r.ok ? r.arrayBuffer() : null)).then((a) => a && S.ctx.decodeAudioData(a)).then((b) => { if (b) S.buf[f] = b; }).catch(() => {}); };
  const note = (name, semi, vol) => S.sample(name, vol, 2 ** (semi / 12));
  return { frame(w, n, running) {
    const M = w?.song, c = S.ctx; if (!M) { was = null; return; } if (!c || c.state !== 'running') return; if (!asked) load();
    // hudba se drží času simulace: malý rozdíl se dožene rychlostí, velký novým spuštěním
    if (running && S.mus && S.musName === SONG && c.currentTime > check) { check = c.currentTime + 0.5; const e = ((w.time - (c.currentTime - S.mus.at) - S.mus.from) % SONG_LEN + SONG_LEN * 1.5) % SONG_LEN - SONG_LEN / 2;
      if (Math.abs(e) > 0.35) S.music(''); else { S.mus.s.playbackRate.setTargetAtTime(1 + Math.max(-0.02, Math.min(0.02, e * 0.12)), c.currentTime, 0.1); S.mus.from += (S.mus.rate - 1) * (c.currentTime - (S.mus.last ?? c.currentTime)); S.mus.rate = 1 + Math.max(-0.02, Math.min(0.02, e * 0.12)); S.mus.last = c.currentTime; } }
    const t = w.time, K = w.karts.slice(0, n), m = w.track.main, now = { fan: fanfare(t), dr: M.drums.map((d, i) => drumPhase(i, t)), tick: Math.floor(t / 2 + 0.5), k: K.map((k) => {
      const s = k.ms, on = k.ground && k.rib === 0, key = on && (s > M.marks.klavir || s < M.marks.klapky) ? Math.floor(((s - M.marks.klavir + M.len) % M.len) / 2.36) : -1; let lit = false, str = -1; const b = on ? beltAt(M, 0, s) : null;
      if (b) { const hw = m.hw[m.index(s)], st = laneState(b, t); lit = st.on > 0.3 && Math.abs(k.d - laneMid(b, st.lane, hw)) < laneWidth(b, hw) / 2; if (b.id === 'struny') str = Math.floor((s - b.a) / 6.5) * 8 + st.lane; }
      let xyl = -1; if (k.ground && k.rib > 0 && w.track.ribs[k.rib].name === 'xylofon') xyl = Math.floor((Math.abs(k.x) + Math.abs(k.z)) / 4); return { key, lit, str, xyl, fly: k.geyserT, drum: k.drumT }; }) };
    if (was && running && t > was.t) {
      const near = (s, r) => Math.max(0, ...K.map((k) => { let d = Math.abs(k.prog - s); d = Math.min(d, M.len - d); return 1 - d / r; }));
      if (now.fan && !was.fan) { const q = near(M.launch, 120); if (q > 0) S.sample('fanfara', 0.4 * q); }
      now.dr.forEach((p, i) => { if (p < was.dr[i]) { const q = near(M.marks['buben' + i], 90); if (q > 0) S.sample('buben', 0.55 * q, 1 + i * 0.12); } });
      if (now.tick !== was.tick) { const q = near(M.marks.metronom, 80); if (q > 0) S.sample('tik', 0.5 * q, now.tick % 2 ? 1 : 1.18); }
      now.k.forEach((a, i) => { const p = was.k[i]; if (!p) return;
        if (a.key !== p.key && a.key >= 0) note('klavesa', chordNote(t, a.key % 6) - 12, a.lit ? 0.42 : 0.24); if (a.xyl !== p.xyl && a.xyl >= 0) note('xylofon', chordNote(t, a.xyl % 7) - 5, 0.34);
        if (a.str !== p.str && a.str >= 0) note('struna', chordNote(t, a.str % 5) - 7, a.lit ? 0.45 : 0.2); if (a.lit && !p.lit) S.play('pas'); if (a.fly !== p.fly && a.fly > 0) S.sample('fanfara', 0.6); if (a.drum !== p.drum && a.drum > 0) S.sample('buben', 0.8, 1.1); });
    }
    now.t = t; was = now;
  } };
}
