// Hudba: každá trať má skladbu se souborem, správná volba podle místa, pauza a zrychlení v posledním kole.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test, ok } from './lib.js';
import { ARENA, HASTE, HUSH, LOOPS, MENU, RACE, SONGS, hurry, makeMusic, songOf } from '../js/audio/hudba.js';
const dir = new URL('../sounds/', import.meta.url), world = (id, o = {}) => ({ track: { id }, race: { t: 5, laps: 3, info: [{ laps: 0, fin: false }] }, ...o });

test('hudba: každá trať má vlastní skladbu, soubor i záznam o zdroji', () => {
  const src = readFileSync(new URL('ZDROJE.md', dir), 'utf8');
  for (const f of readdirSync(new URL('../tracks/', import.meta.url))) { const id = f.replace('.js', ''); if (id !== 'zkusebni') ok(SONGS[id], 'chybí skladba pro ' + id); }
  for (const n of [...Object.values(SONGS), ARENA, MENU, RACE]) { ok(existsSync(new URL(n + '.mp3', dir)), n); ok(LOOPS[n] > 25, 'délka ' + n); ok(src.includes(n), 'zdroj ' + n); }
  ok(songOf(world('zkusebni')) === RACE && songOf(world('piskotova-louka', { arena: {} })) === ARENA && songOf(world('piskotova-louka')) === 'hudba-louka', 'výběr');
});
test('hudba: zrychlení až v posledním kole hráče', () => {
  const w = world('x'), q = w.race.info[0]; ok(!hurry(w, 1), 'první kolo'); q.laps = 2; ok(hurry(w, 1), 'poslední kolo'); q.fin = true; ok(!hurry(w, 1), 'po dojetí');
  w.race = { t: 1, laps: 1, info: [{ laps: 0 }] }; ok(!hurry(w, 1), 'závod na jedno kolo'); ok(hurry({ arena: { seconds: 90 }, race: { t: 75 } }, 1) && !hurry({ arena: { seconds: 90 }, race: { t: 50 } }, 1), 'aréna'); ok(!hurry(null, 1), 'bez světa');
});
test('hudba: stažení až při potřebě, ztišení v pauze, náhrada za chybějící soubor', async () => {
  const asked = [], old = globalThis.fetch; let missing = '';
  globalThis.fetch = async (u) => { const n = /sounds\/(.*)\.mp3/.exec(u)[1]; asked.push(n); return { ok: n !== missing, arrayBuffer: async () => n }; };
  try {
    const par = () => ({ v: 1, cancelScheduledValues() {}, setTargetAtTime(v) { this.v = v; } }), S = { buf: {}, musName: '', mus: null, ctx: { state: 'running', currentTime: 0, decodeAudioData: async (a) => a }, music(n) { if (n === this.musName) return; this.musName = n; this.mus = n ? { g: { gain: par() }, s: { playbackRate: par() } } : null; } };
    const M = makeMusic(S), go = async (...a) => { M.frame(...a); await new Promise((r) => setTimeout(r)); M.frame(...a); }, w = world('piskotova-louka');
    await go(w, 1, 'menu', false); ok(S.musName === MENU && asked.join() === MENU, 'v nabídce jen hudba nabídky: ' + asked);
    await go(w, 1, 'zavod', true); ok(S.musName === 'hudba-louka' && asked.length === 2, S.musName);
    await go(w, 1, 'pauza', false); ok(S.musName === 'hudba-louka' && S.mus.g.gain.v === HUSH, 'pauza ztiší stejnou skladbu'); await go(w, 1, 'zavod', true); ok(S.mus.g.gain.v === 1, 'návrat hlasitosti');
    w.race.info[0].laps = 2; await go(w, 1, 'zavod', true); ok(S.mus.s.playbackRate.v === HASTE, 'poslední kolo');
    await go(world('cukrova-hora'), 1, 'zavod', true); ok(S.musName === 'hudba-hora' && S.mus.s.playbackRate.v === 1, 'nová trať'); await go(world('piskotova-louka'), 1, 'zavod', true); ok(!S.buf['hudba-hora'] || Object.keys(S.buf).length <= 3, 'paměť: ' + Object.keys(S.buf));
    missing = 'hudba-mesto'; const m = world('bonbonove-mesto'); await go(m, 1, 'zavod', true); await go(m, 1, 'zavod', true); ok(S.musName === RACE, 'náhradní skladba');
  } finally { globalThis.fetch = old; }
});
