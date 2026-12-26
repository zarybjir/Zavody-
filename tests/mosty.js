// Výzdoba mostů: sloupky stojí mimo všechny silnice a síť je platná. Spuštění: node --experimental-loader ./tests/three-loader.js tests/mosty.js
import assert from 'node:assert/strict';
import { Track } from '../js/sim/track.js';
import { longCourse } from '../js/sim/long-course.js';
import { buildBridges, bridgePosts } from '../js/render/mosty.js';
let total = 0;
for (const id of ['malinovy-motyl', 'cukrova-vata', 'cokoladova-spirala', 'bonbonove-mesto', 'cokoladova-sopka', 'karamelove-terasy']) {
  const def = (await import(`../tracks/${id}.js`)).default;
  for (const d of [def, longCourse(def)]) {
    const t = new Track(d), rows = bridgePosts(t), q = {}; if (d !== def) assert.ok(rows.length, id + ': dlouhý okruh bez výzdoby');
    for (const [side, row] of rows) for (const s of row) {
      const p = t.main.at(s, side * (t.main.hw[t.main.index(s)] + .45), {}); total++;
      for (const h of [0, 1.5, 3, 5]) { t.ground(p.x, p.y + h + .3, p.z, .4, q); assert.ok(q.rib < 0 || Math.abs(q.d) > q.hw || q.y < p.y - 2, `${id}: sloupek u ${s} stojí na silnici`); }
    }
    for (const quality of ['low', 'high']) { const g = buildBridges(t, quality, { value: 0 }); assert.equal(!!g, rows.length > 0); if (!g) continue; const all = []; g.traverse((m) => m.geometry && all.push(m)); for (const m of all) for (const k of ['position', 'normal', 'color', 'pohyb']) assert.ok(m.geometry.attributes[k].array.every(Number.isFinite), id + ': neplatná hodnota ' + k); }
  }
}
console.log('výzdoba mostů: sloupků', total);
