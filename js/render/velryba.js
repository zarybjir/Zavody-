// Limonádová velryba: stavitel scény. Tvar trati je v tracks/limonadova-velryba.js, přepínání cest v js/sim/cesty.js.
// Každá ze tří cest má svou vrstvu; vidět je jen ta, na které leží velryba. Pod hladinou (y < 0) platí jiná mlha, pozadí a světlo.
import { makeKit } from './cukrovar/kit.js';
import { buildRoad } from './cukrovar/road.js';
import { buildMachines } from './velryba/stroje.js';
import { geyserStrong } from '../sim/velryba.js';
import { buildSurroundings } from './velryba/okoli.js';
import { compileWays } from '../sim/cesty.js';
import { SEA_PARS, SEA_GLOW, buildSea } from './velryba/more.js';
import { buildWhale, buildCalf } from './velryba/telo.js';
import { buildTunnel } from './velryba/tunel.js';
import { buildReef } from './velryba/utes.js';
import { buildBelly } from './velryba/bricho.js';
import { buildSwimmer } from './velryba/hlubina.js';
import { dressRoad } from './velryba/povrchy.js';
import { buildHarbour } from './velryba/pristav.js';

export function buildWhaleBay(track, quality, tex = {}, models = {}, names = false) {
  const sun = [0.36, 0.27, -0.89], uWay = { value: 0 }, uBelly = { value: 1 }, uDusk = { value: 0 }, uSun = { value: sun }, uLift = { value: 0 }, uIn = { value: 0 }, kit = makeKit(track, quality, tex, names, { key: 'velryba/', env: 'v-odraz', pars: SEA_PARS(quality === 'low'), glow: SEA_GLOW, uniforms: { uWay, uBelly, uDusk, uSun, uLift, uIn } }), { root } = kit; root.name = 'Limonádová velryba';
  const V = (compileWays(track), track.variants), S = track.def.velryba.marks, from = S.fork - 14, to = S.soutok + 10, inWay = (s) => s >= from && s < to;
  const B = kit.bay = { V, S, from, to, full: [0, 1, 2].map((w) => V.full(w)), way: [], models, legs: [], B0: S.fork + 40, track: track.def.velryba, tongue: { a: S.tlama - 34, b: S.zaludek - 14 }, turn: [S.tocna - 16, S.tocna + 17.5] }, turns = (s) => s >= B.turn[0] && s < B.turn[1];
  B.dusk = uDusk; B.lift = uLift; B.inside = uIn; B.uWay = uWay;   // šero v hlubině 0–1 a zdvih hladiny pod vodou v metrech, společné všem materiálům
  dressRoad(kit); buildRoad(kit, track, (r, s) => r !== track.main || !inWay(s) && !turns(s));
  const deck = kit.layer('Točna'); buildRoad(kit, track, (r, s) => r === track.main && turns(s)); kit.layer();
  for (let w = 0; w < 3; w++) { B.way[w] = kit.layer('Cesta ' + w); buildRoad(kit, B.full[w], (r, s) => (r === B.full[w].main ? inWay(s) && !(w === 0 && s > B.tongue.a + 10 && s < B.tongue.b - 3) : r.name === 'skleny')); }
  kit.layer(); buildSea(kit); const whale = buildWhale(kit), calf = buildCalf(kit); buildTunnel(kit); buildReef(kit); const gear = buildMachines(kit), port = buildHarbour(kit), belly = buildBelly(kit), env = buildSurroundings(kit, whale);
  kit.finish(); const swim = buildSwimmer(kit, calf); const flow = root.userData.flow; let shown = -1;
  root.userData.flow = (t, weather, world) => {
    flow(t, weather, world); const M = world?.ways, u = M ? Math.min(1, Math.max(0, (world.time - M.movedAt) / 6)) : 1, now = M ? (u < 0.5 ? M.prev : M.way) : 0;
    if (now !== shown) { shown = uWay.value = now; B.way.forEach((g, i) => { g.visible = i === now; }); }   // cesty se vymění, když je velryba pod hladinou
    uBelly.value = now === 0 && (u >= 1 || M?.prev === M?.way) ? 1 : 0;   // šťáva jen uvnitř velryby
    const T = world?.time ?? t; whale.move(M ? M.prev : 0, M ? M.way : 0, u, t, world); calf.move(t, geyserStrong(T)); gear.move(T); if (now === 1) swim.move(t, world); if (now === 0) belly.move(t); env.move(t, M ? M.prev : 0, M ? M.way : 0, u); port.move(M, u, t, deck);
  };
  return root;
}
