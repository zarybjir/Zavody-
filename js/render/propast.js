// Pendreková propast: stavitel scény. Tvar světa určuje shape.js (z dat trati), materiály a světlo kit.js; jednotlivé části
// jsou samostatné moduly build(kit, sh). Kamera a hra s nimi nepracují jinak než přes userData.flow a userData.cullCave.
import { makeKit } from './propast/kit.js';
import { shapeOf } from './propast/shape.js';
import { buildRoad } from './propast/road.js';
import { buildShaft } from './propast/shaft.js';
import { buildTower } from './propast/tower.js';
import { buildCrown } from './propast/crown.js';
import { buildBridge } from './propast/bridge.js';
import { buildTunnels } from './propast/tunnels.js';
import { buildRiver } from './propast/river.js';
import { buildWater } from './propast/water.js';

export function buildAbyss(track, quality, Quads, tex = {}, models = {}) {
  const kit = makeKit(track, quality, tex), sh = shapeOf(track);
  kit.root.name = 'Pendreková propast'; kit.models = models;
  for (const build of [buildRoad, buildShaft, buildTower, buildCrown, buildBridge, buildTunnels, buildRiver, buildWater]) build(kit, sh);
  return kit.finish();
}
