// Duhový cukrovar: stavitel scény. Tvar trati je v tracks/duhovy-cukrovar.js, společné materiály a skládání sítí v cukrovar/kit.js.
import { makeKit } from './cukrovar/kit.js';
import { buildRoad } from './cukrovar/road.js';
import { buildHall } from './cukrovar/hall.js';
import { buildRing } from './cukrovar/ring.js';
import { buildParts } from './cukrovar/parts.js';

export function buildSugarWorks(track, quality, tex = {}, names = false) {
  const kit = makeKit(track, quality, tex, names); kit.root.name = 'Duhový cukrovar';
  const road = buildRoad(kit); buildHall(kit, road); buildRing(kit); buildParts(kit, road);
  return kit.finish();
}
