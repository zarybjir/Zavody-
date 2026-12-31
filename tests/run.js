#!/usr/bin/env node
// ---------- Testy logiky: node tests/run.js [filtr] ----------
// Běží bez prohlížeče a bez npm. Simulace je čistý JavaScript (js/core, js/sim), proto se importuje přímo.
// Testy jsou v souborech podle oblasti; nový soubor se přidá sem.
import { tests } from './lib.js';
import './core.js';
import './sim.js';
import './pruhy.js';
import './casovka.js';
import './hudba.js';
import './souperi.js';
import './input.js';
import './handling.js';
import './stars.js';

const filter = process.argv[2];
let fail = 0, ran = 0;
const t0 = Date.now();
for (const t of tests) {
  if (filter && !t.name.includes(filter)) continue;
  ran++;
  try { await t.fn(); console.log('  OK    ' + t.name); } catch (e) { fail++; console.log('  CHYBA ' + t.name + '\n        ' + (e.stack || e.message).split('\n').slice(0, 3).join('\n        ')); }
}
console.log(`\n${ran - fail} z ${ran} testů prošlo (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
process.exit(fail ? 1 : 0);
