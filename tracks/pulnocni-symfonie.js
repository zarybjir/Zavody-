// Půlnoční symfonie: noční koncert na zrcadlovém jezeře, celá trať hraje a jede v taktu vlastní skladby (120 úderů za minutu).
// Kolo: klaviatura obřího klavíru (start) → točící se čokoládová deska gramofonu → zlatou tubou vzhůru → fanfára a let nad kobylkou
// → struny houslí → tři bubny → varhany → pod kyvadlem metronomu → notová osnova, nebo zkratkou po xylofonu → start.
// Souřadnice: x = východ, z = jih, y = výška; hladina jezera leží v LAKE.
import { polyline, marksOf, carry, strip } from './limonadova-velryba.js';

const v = (x, z, y, r = 0, o = {}) => ({ x, z, y, r, ...o }), W2 = { L: 'wall', R: 'wall' }, OPEN = { L: 'none', R: 'none' };
export const LAKE = -9, RECORD = { x: 125, z: -60, y: 0, r: 36 }, COIL = { x: 60, z: 9, r: 33 }, DRUMS = [32, 69, 106].map((z, i) => ({ x: -165, z, y: 8.6 - i * 2.9, r: 14.5 })), METRO = { x: -235, z: 72, y: 3 };

// tuba: vjezd rovně, jeden celý závit doleva vzhůru a rovný konec s rozevřeným ústím
const coil = Array.from({ length: 33 }, (_, i) => { const u = i / 32, a = Math.PI * 2 * u; return v(COIL.x - Math.sin(a) * COIL.r, COIL.z - Math.cos(a) * COIL.r, 0.8 + 25.4 * u, 0, { bank: -0.12 * Math.min(1, u * 8, (1 - u) * 8), id: i === 0 ? 'zavit' : i === 32 ? 'nahore' : undefined }); });
// buben: silnice se nad kruhovou blánou plynule rozšíří
const drum = ({ x, z, y, r }, k) => Array.from({ length: 13 }, (_, i) => { const o = (i - 6) / 6 * 16.5; return v(x, z + o, y - 2.9 / 37 * o, 0, { w: 13 + 14.4 * Math.cos(Math.PI / 2 * o / 16.6) ** 1.3, id: i === 6 ? 'buben' + k : undefined }); });
const V = carry([
  v(-70, -96, 6, 0, { w: 21, id: 'start' }), v(38, -96, 6, 0, { w: 21, id: 'klapky' }), v(52, -96, 5.6, 0, { w: 18 }), v(100, -96, 0.6, 0, { w: 18 }), v(112, -96, 0, 0, { w: 20, id: 'deska' }),
  v(161, -96, 0, 35.9, { w: 20, flat: true }), v(161, -24, 0, 35.9, { w: 20, flat: true }), v(112, -24, 0, 0, { w: 17, id: 'pryc' }), v(96, -24, 0, 0, { w: 15, id: 'usti' }),
  ...coil, v(44, -24, 27.4), v(33, -24, 28, 0, { w: 17, id: 'hrana', gap: true, ...OPEN }), v(-10, -24, 24, 0, { w: 20, gap: true, ...OPEN }), v(-50, -24, 14, 0, { w: 17, ...W2, id: 'dopad' }),
  v(-128, -24, 11.4, 0, { w: 15, id: 'hlavice' }), v(-165, -24, 10.6, 30, { w: 14 }), v(-165, 13, 10.1, 0, { w: 12.8 }), ...DRUMS.flatMap(drum), v(-165, 124, 1.4, 0, { w: 14 }),
  v(-165, 176, 2, 34.8, { w: 16, id: 'varhany' }), v(-235, 176, 2.4, 34.8, { w: 16 }), v(-235, 98, 3, 0, { w: 17 }), v(METRO.x, METRO.z, 3, 0, { w: 17, id: 'metronom' }), v(-235, 44, 3.4, 0, { w: 17, id: 'rozcesti' }),
  v(-235, 12, 5, 30, { w: 15 }), v(-272, -14, 8, 26, { w: 14, id: 'vyhled' }), v(-272, -96, 7, 32, { w: 15 }), v(-190, -96, 6.2, 0, { w: 19 }), v(-150, -96, 6, 0, { w: 19, id: 'soutok' }), v(-104, -96, 6, 0, { w: 21, id: 'klavir' })]);
const main = { closed: true, points: polyline(V, true) }, S = marksOf(main);
const branches = [{ id: 'xylofon', ai: [0.3, 0.85], points: strip([[-232, 52, 3.3, 8, 0], [-226, 14, 4.4, 8, 30], [-190, -34, 7, 8, 34], [-176, -80, 6.4, 8, 24], [-134, -99, 6, 8, 0]]) }];
const objects = [
  { t: 'fish', s: S.start + 26, n: 6, d: 5 }, { t: 'items', s: S.klapky + 14 }, { t: 'boost', s: S.klapky + 46, w: 7 },
  { t: 'gumball', s: S.deska + 44, d: 3, d1: 8, period: 4 }, { t: 'gumball', s: S.deska + 92, d: 8, d1: 3, period: 4 }, { t: 'fish', s: S.deska + 62, n: 5, d: -6 }, { t: 'items', s: S.pryc + 4 },
  { t: 'fish', s: S.zavit + 60, n: 8, d: 0, gap: 8 }, { t: 'fish', s: S.hrana + 10, n: 7, gap: 9, h: 9, dh: -1.2 },
  { t: 'items', s: S.dopad + 74 }, { t: 'fish', s: S.buben0 - 6, n: 3, d: 0, gap: 6 }, { t: 'items', s: S.varhany - 22 }, { t: 'boost', s: S.varhany + 58, d: -3, w: 5 },
  { t: 'donut', s: S.metronom, d: -6, d1: 6, period: 4, own: true, phase: 0 },
  { t: 'jelly', s: S.vyhled - 24, d: -3.4, d1: 3.4, period: 6 }, { t: 'cube', s: S.vyhled + 14, d: 4 }, { t: 'fish', s: S.vyhled + 26, n: 5, d: -3 }, { t: 'jelly', s: S.vyhled + 74, d: 3.4, d1: -3.4, period: 6 }, { t: 'items', s: S.soutok - 26 },
  { t: 'fish', rib: 'xylofon', s: 40, n: 6 }, { t: 'boost', rib: 'xylofon', s: 78, w: 4 }, { t: 'cube', rib: 'xylofon', s: 112, d: -2.4 }];
export default { id: 'pulnocni-symfonie', name: 'Půlnoční symfonie', laps: 3, single: { name: 'Celá skladba', length: S.len }, scenery: false, goo: false, fence: 9, air: { fall: 15, aid: 20 },
  terrain: { size: 900, res: 90, base: -40, lake: LAKE, amp: 0 }, main, branches, objects, spires: [],
  symfonie: { marks: S, launch: S.hrana - 2, record: RECORD, coil: COIL, drums: DRUMS, metro: METRO, lake: LAKE,
    keys: [S.klavir, S.len + S.klapky], tube: [S.usti, S.hrana], strings: [S.dopad + 4, S.hlavice - 4],
    belts: [{ id: 'klapky', a: S.start + 6, b: S.klapky - 6, n: 3, T: 2 }, { id: 'struny', a: S.dopad + 8, b: S.hlavice - 6, n: 4, T: 2 }] } };
