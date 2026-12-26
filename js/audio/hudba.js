// Hudba: výběr skladby podle tratě, stahování až při první potřebě, pauza a poslední kolo.
// Smyčka leží 0,05 s uvnitř souboru, takže sedí i při posunu dekodéru (zdroje a úpravy v sounds/ZDROJE.md).
import { SONG, SONG_LEN } from './symfonie.js';

export const MENU = 'hudba-menu', RACE = 'hudba-zavod';
// skladba → délka smyčky (s)
export const LOOPS = { [RACE]: 56.888889, [MENU]: 38.4, [SONG]: SONG_LEN,
  'hudba-louka': 44.444444, 'hudba-mesto': 66.666667, 'hudba-hora': 58.181814, 'hudba-vata': 59.627324, 'hudba-kanon': 33.898299, 'hudba-sopka': 74.074082, 'hudba-tovarna': 80.0, 'hudba-velryba': 61.714286, 'hudba-jeskyne': 58.181814, 'hudba-pernik': 32.542381, 'hudba-arena': 84.905669 };
// trať → skladba; trať bez záznamu hraje společnou závodní smyčku
export const SONGS = {
  'pulnocni-symfonie': SONG, 'limonadova-velryba': 'hudba-velryba', 'piskotova-louka': 'hudba-louka', 'bonbonove-mesto': 'hudba-mesto', 'cukrova-hora': 'hudba-hora',
  'cukrova-vata': 'hudba-vata', 'malinovy-motyl': 'hudba-vata', 'cokoladovy-kanon': 'hudba-kanon', 'cokoladova-spirala': 'hudba-kanon', 'cokoladova-sopka': 'hudba-sopka',
  'duhovy-cukrovar': 'hudba-tovarna', 'karamelove-terasy': 'hudba-tovarna', 'pendrekova-jeskyne': 'hudba-jeskyne', 'pendrekova-propast': 'hudba-jeskyne', 'pernikove-mestecko': 'hudba-pernik',
};
export const ARENA = 'hudba-arena';
export const HASTE = 1.06, HUSH = 0.3;   // rychlost v posledním kole a hlasitost v pauze
const V = new URL(import.meta.url).search;

export const songOf = (w) => (w?.arena ? ARENA : SONGS[w?.track?.id] || RACE);
// poslední kolo prvního z místních hráčů, v aréně posledních 20 sekund
export function hurry(w, n) {
  const R = w?.race; if (!R || !(R.t > 0)) return false;
  if (w.arena) return w.arena.seconds - R.t < 20;
  return R.info.slice(0, n).some((q) => !q.fin && q.laps >= R.laps - 1) && R.laps > 1;
}

export function makeMusic(S) {
  const asked = {}, failed = {};   // stažené a chybějící skladby
  const load = (name) => {
    if (asked[name] || S.buf[name]) return; asked[name] = true;
    fetch(new URL('../../sounds/' + name + '.mp3', import.meta.url).href.split('?')[0] + V).then((r) => { if (!r.ok) throw new Error(); return r.arrayBuffer(); })
      .then((a) => S.ctx.decodeAudioData(a)).then((b) => { S.buf[name] = b; }).catch(() => { failed[name] = true; asked[name] = false; });
  };
  let last = null, level = 1, pace = 1;
  return {
    // scene: 'menu' nabídky a výsledky, 'zavod' úvod a jízda, 'pauza' pozastavený závod
    frame(w, n, scene, running) {
      const c = S.ctx; if (!c || c.state !== 'running') return;
      let song = scene === 'menu' || !w ? MENU : songOf(w); if (failed[song] && song !== MENU) song = RACE;
      if (scene !== 'menu' && w !== last) { last = w; for (const k of Object.keys(LOOPS)) if (k !== song && k !== MENU && k !== S.musName && S.buf[k]) { delete S.buf[k]; asked[k] = false; } }   // rozbalená skladba zabírá 20–40 MB, drží se jen jedna
      if (!failed[song]) load(song);
      // skladba symfonie začíná až se simulací, protože se drží jejího času
      if (song === SONG && !running && S.musName !== SONG) song = scene === 'pauza' ? SONG : '';
      S.music(S.buf[song] ? song : scene === 'menu' ? S.musName : '');
      if (!S.mus) { level = pace = 1; return; }
      const t = c.currentTime, L = scene === 'pauza' ? HUSH : 1, P = S.musName !== SONG && scene === 'zavod' && hurry(w, n) ? HASTE : 1;
      if (S.mus !== this.mus) { this.mus = S.mus; level = pace = 1; }
      if (L !== level) { level = L; S.mus.g.gain.cancelScheduledValues(t); S.mus.g.gain.setTargetAtTime(L, t, 0.15); }
      if (P !== pace) { pace = P; S.mus.s.playbackRate.setTargetAtTime(P, t, 0.4); }
    },
  };
}
