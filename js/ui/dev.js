// ---------- Vývojový panel (?dev=1): ladění jízdního modelu posuvníky ----------
// Mění hodnoty v objektu TUNE za běhu. Rozladěné hodnoty si pamatuje v localStorage (klíč zavody-tune) a používá
// je jen ve vývojovém režimu. Tlačítko „Kopírovat“ dá změněné hodnoty do schránky – ty se pak přepíší do tune.js.
import { raceTune, TUNE_DEF as schema, SURF } from '../sim/tune.js';
import { mtLevel } from '../sim/kart.js';

// Posuvníky upravují jen aktivní model a při změně světa se znovu navážou.
export function initDev(getWorld) {
  let world, tick;
  function refresh() {
    if (getWorld() !== world) {
      world = getWorld();
      document.getElementById('dev')?.remove();
      tick = panel(world);
    }
    tick();
  }
  refresh();
  return refresh;
}

function panel(world) {
  const TUNE = world.T;
  const KEY = TUNE.sport ? 'zavody-tune-sport' : 'zavody-tune';
  const sport = raceTune('sport');
  const TUNE_DEF = TUNE.sport ? schema.map(([key,,min,max,name]) =>
    [key,sport[key],Math.min(min,sport[key]),max,name]) : schema;
  const changed = () => Object.fromEntries(TUNE_DEF.filter((r) => TUNE[r[0]] !== r[1]).map((r) => [r[0], TUNE[r[0]]]));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(changed())); } catch (e) { /* bez úložiště jen do zavření */ } };

  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const r of TUNE_DEF) if (typeof s[r[0]] === 'number') TUNE[r[0]] = Math.min(r[3], Math.max(r[2], s[r[0]])); } catch (e) { /* výchozí hodnoty */ }
  const el = document.createElement('div'); el.id = 'dev';
  el.innerHTML = '<button id="devT">Ladění</button><div id="devB" hidden><pre id="devS"></pre><div id="devL"></div>'
    + '<button id="devR">Výchozí hodnoty</button> <button id="devC">Kopírovat změny</button><textarea id="devX" readonly rows="3"></textarea></div>';
  document.body.appendChild(el);
  const $ = (id) => el.querySelector('#' + id), list = $('devL'), out = $('devX'), rows = [];
  const show = () => { out.value = JSON.stringify(changed()); };
  for (const [key, def, min, max, name] of TUNE_DEF) {
    const row = document.createElement('label');
    row.innerHTML = `<span>${name}</span><input type="range" min="${min}" max="${max}" step="${(max - min) / 200}"><b></b>`;
    const inp = row.querySelector('input'), val = row.querySelector('b');
    const paint = () => { inp.value = TUNE[key]; val.textContent = +TUNE[key].toFixed(3); row.classList.toggle('ch', TUNE[key] !== def); };
    inp.addEventListener('input', () => { TUNE[key] = +inp.value; paint(); save(); show(); });
    rows.push(paint); paint(); list.appendChild(row);
  }
  $('devT').addEventListener('click', () => { $('devB').hidden = !$('devB').hidden; });
  $('devR').addEventListener('click', () => { for (const r of TUNE_DEF) TUNE[r[0]] = r[1]; rows.forEach((p) => p()); save(); show(); });
  $('devC').addEventListener('click', () => { show(); out.select(); if (navigator.clipboard) navigator.clipboard.writeText(out.value).catch(() => {}); });
  show();
  // průběžné hodnoty auta hráče
  const stat = $('devS');
  return () => {
    if ($('devB').hidden) return;
    const k = world.karts[0];
    stat.textContent = `vpřed ${k.vf.toFixed(1)} m/s  bokem ${k.vr.toFixed(1)} m/s  ${k.ground ? SURF[k.surf].name : 'vzduch ' + k.airT.toFixed(2) + ' s'}\n`
      + `drift ${k.drift} nabití ${k.charge.toFixed(2)} s (úroveň ${mtLevel(k, TUNE)})  zrychlení ${Math.max(0, k.boostT).toFixed(2)} s\n`
      + `trať s = ${k.prog.toFixed(0)} m  odchylka ${k.d.toFixed(1)} m  výška ${k.y.toFixed(1)} m`;
  };
}
