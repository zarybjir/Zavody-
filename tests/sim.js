// ---------- Testy simulace: trať, jízdní model, zkušební okruh ----------
import { test, ok, near, between, flatWorld, run, speed } from './lib.js';
import { STEP } from '../js/core/loop.js';
import { angDiff } from '../js/core/util.js';
import { TUNE as T, TUNE_DEF, SURF, SURF_IDS, CLASSES } from '../js/sim/tune.js';
import { PROP, PROP_IDS, propId } from '../js/sim/props.js';
import { SCHEMA } from '../js/core/settings.js';
import { DynRes } from '../js/core/dynres.js';
import { Items, ITEM, pickItem, FREQ, ROLL, SPIN, SAFE as SAFE_T, SHIELD, FISH_MAX, FISH_BACK, FINISH_SAFE } from '../js/sim/items.js';
import { mulberry32 } from '../js/core/util.js';
import { Track, EDGE, DECO } from '../js/sim/track.js';
import { World, pack, unpack, DRIVERS } from '../js/sim/world.js';
import { COUNTDOWN } from '../js/sim/race.js';
import { splitRects, fitFov } from '../js/render/layout.js';
import { mtLevel, place, rescue, turnRate } from '../js/sim/kart.js';
import { autoDrive } from '../js/sim/ai.js';
import zkusebni from '../tracks/zkusebni.js';

const finite = (k) => isFinite(k.x + k.y + k.z + k.vx + k.vy + k.vz + k.yaw);

// ---------- tabulky ----------
test('ladění: tabulka konstant je úplná a výchozí hodnoty leží v rozsahu posuvníků', () => {
  const seen = new Set();
  for (const [key, def, min, max, name] of TUNE_DEF) {
    ok(!seen.has(key), 'klíč dvakrát: ' + key); seen.add(key);
    ok(def >= min && def <= max && name, key + ': výchozí hodnota mimo rozsah nebo chybí popis');
  }
  ok(SURF.length === SURF_IDS.length, 'povrchy a jejich názvy si neodpovídají');
  ok(T.mt1 < T.mt2 && T.mt2 < T.mt3, 'úrovně mini-turba nejsou vzestupně');
});

// ---------- jízdní model na rovině ----------
test('jízda: rozjezd, maximální rychlost a dojezd bez plynu', () => {
  const w = flatWorld(); let t95 = 0;
  const k = run(w, 8, (k, c) => { c.gas = 1; }, (k, t) => { if (!t95 && speed(k) >= 0.95 * T.vMax) t95 = t; });
  between(t95, 2.5, 5, 'čas na 95 % max. rychlosti (s)');
  between(speed(k), T.vMax * 0.98, T.vMax * 1.001, 'maximální rychlost');
  near(k.x, 0, 'auto na rovině uhnulo do strany', 1e-6);
  run(w, 4, (k, c) => { c.gas = 0; });
  between(speed(k), T.vMax * 0.1, T.vMax * 0.5, 'rychlost po 4 s bez plynu');
});

test('jízda: brzdná dráha a zpátečka', () => {
  const w = flatWorld(); const k = run(w, 8, (k, c) => { c.gas = 1; });
  const z0 = k.z; let stopT = 0, zStop = 0;
  run(w, 3, (k, c) => { c.gas = 0; c.brake = 1; }, (k, t) => { if (!stopT && k.vf <= 0) { stopT = t; zStop = k.z; } });
  between(zStop - z0, 6, 20, 'brzdná dráha z max. rychlosti (m)');
  between(-k.vf, T.vRev * 0.7, T.vRev * 1.001, 'rychlost zpátečky');
});

test('jízda: poloměr zatáčky v plné rychlosti a zachování rychlosti', () => {
  const w = flatWorld({ point: { w: 200 } }); run(w, 8, (k, c) => { c.gas = 1; });
  const k = w.karts[0]; let yaw0 = 0, t0 = 0;
  run(w, 2.5, (k, c) => { c.steer = 1; }, (k, t) => { if (!t0 && t >= 1) { t0 = t; yaw0 = k.yaw; } });
  const om = Math.abs(k.yaw - yaw0) / (2.5 - t0);
  between(speed(k) / om, 14, 32, 'poloměr zatáčky v plné rychlosti (m)');
  between(speed(k), T.vMax * 0.8, T.vMax, 'rychlost v ustálené zatáčce');
  ok(k.yaw < yaw0, 'kladné řízení má zatáčet doprava (yaw klesá)');
  ok(k.x < -1, 'auto má při řízení doprava ujet k zápornému x');
});

test('drift: nabíjení mini-turba, zrychlení po puštění a konec v malé rychlosti', () => {
  const w = flatWorld({point:{w:120}}); run(w, 8, (k, c) => { c.gas = 1; });
  const k = w.karts[0]; let maxSlip = 0;
  run(w, 0.2, (k, c) => { c.steer = 1; });
  run(w, 1.3, (k, c) => { c.steer = 1; c.drift = true; }, (k) => { maxSlip = Math.max(maxSlip, Math.abs(k.vr)); });
  ok(k.drift === 1, 'drift doprava se nespustil');
  ok(mtLevel(k, T) === 2, 'po 1,3 s utaženého driftu má být 2. úroveň, je ' + mtLevel(k, T));
  between(maxSlip, 3, 20, 'boční rychlost v driftu (m/s)');
  run(w, 2 * STEP, (k, c) => { c.steer = 0; c.drift = false; });
  near(k.boostT, T.mtBoost2, 'délka zrychlení po puštění', 0.05); ok(k.drift === 0, 'drift po puštění neskončil');
  let vTop = 0; run(w, 1, (k, c) => { c.steer = 0; }, (k) => { vTop = Math.max(vTop, speed(k)); });
  between(vTop, T.vMax * 1.1, T.vMax * (1 + T.boostSpeed) * 1.001, 'rychlost při mini-turbu');
  // krátký drift nic nedá
  run(w, 3, (k, c) => { c.steer = 0; });
  run(w, 0.3, (k, c) => { c.steer = -1; c.drift = true; }); ok(k.drift === -1, 'drift doleva se nespustil');
  run(w, 2 * STEP, (k, c) => { c.drift = false; }); ok(k.boostT <= 0, 'krátký drift nemá dát zrychlení');
  // v malé rychlosti drift nezačne
  const w2 = flatWorld(); run(w2, 0.4, (k, c) => { c.gas = 1; c.steer = 1; c.drift = true; });
  ok(w2.karts[0].drift === 0, 'drift se spustil v malé rychlosti');
});

test('povrchy: poleva klouže, drobky zpomalují, zrychlení drobky ignoruje', () => {
  const slide = (surf) => {
    const w = flatWorld({ point: { surf } }); run(w, 8, (k, c) => { c.gas = 1; });
    let m = 0; run(w, 1.5, (k, c) => { c.steer = 1; }, (k) => { m = Math.max(m, Math.abs(k.vr)); }); return m;
  };
  const cookie = slide('cookie'), ice = slide('ice');
  ok(ice > cookie * 2, `na polevě má auto klouzat výrazně víc (sušenka ${cookie.toFixed(2)}, poleva ${ice.toFixed(2)} m/s)`);
  const w = flatWorld({ point: { surf: 'crumbs' } }); const k = run(w, 8, (k, c) => { c.gas = 1; });
  near(speed(k), T.vMax * SURF[2].speed, 'max. rychlost na drobcích', 0.3);
  k.boostT = 1; run(w, 0.9, (k, c) => { c.gas = 1; });
  ok(speed(k) > T.vMax, 'zrychlení má na drobcích překonat běžnou max. rychlost');
});

test('zrychlovací pás a rampa: zrychlení, skok, dopad, trik', () => {
  const w = flatWorld({ objects: [{ t: 'boost', s: 300, d: 0 }, { t: 'ramp', s: 500, d: 0, w: 6 }] });
  let padBoost = 0, airT = 0, maxY = 0, takeoff = 0, landZ = 0, ok1 = true;
  const k = run(w, 16, (k, c) => { c.gas = 1; }, (k, t) => {
    if (!finite(k)) ok1 = false;
    if (k.prog > 300 && k.prog < 320) padBoost = Math.max(padBoost, k.boostT);
    if (!k.ground) { airT += STEP; maxY = Math.max(maxY, k.y); if (!takeoff) takeoff = k.z; } else if (takeoff && !landZ) landZ = k.z;
  });
  ok(ok1, 'neplatná poloha nebo rychlost');
  between(padBoost, T.padBoost * 0.8, T.padBoost, 'zrychlení z pásu (s)');
  between(airT, 0.3, 1.6, 'doba letu z rampy (s)'); between(maxY, 1.7, 5, 'výška skoku (m)');
  between(landZ - takeoff, 6, 40, 'délka skoku (m)');
  ok(k.ground && Math.abs(k.y) < 0.01, 'auto po skoku nejede po silnici');
  // trik: stisk driftu těsně před hranou rampy dá po dopadu zrychlení
  const w2 = flatWorld({ objects: [{ t: 'ramp', s: 500, d: 0, w: 6 }] }); let got = 0;
  run(w2, 16, (k, c) => { c.gas = 1; c.drift = k.ramp && k.prog > 505; }, (k) => { if (k.ground && k.prog > 510) got = Math.max(got, k.boostT); });
  between(got, T.trickBoost * 0.8, T.trickBoost, 'zrychlení po triku (s)');
});

test('stěny: škrtnutí stojí málo, čelní náraz zastaví, auto zůstává na trati', () => {
  const hit = (ang) => {
    const w = flatWorld({ point: { w: 20, L: 'wall', R: 'wall' } }); const k = run(w, 8, (k, c) => { c.gas = 1; });
    const v0 = speed(k); k.yaw = ang; k.vx = Math.sin(ang) * v0; k.vz = Math.cos(ang) * v0;
    let maxX = 0, minV = v0; run(w, 1.5, (k, c) => { c.gas = 1; }, (k) => { maxX = Math.max(maxX, Math.abs(k.x)); minV = Math.min(minV, speed(k)); });
    ok(maxX <= 10 - T.radius + 0.01, `auto prošlo stěnou (|x| = ${maxX.toFixed(2)})`);
    return minV / v0;
  };
  between(hit(0.25), 0.7, 1, 'podíl rychlosti po škrtnutí o stěnu');
  // auto opřené šikmo o stěnu se s plynem srovná a zase rozjede (nedře se o ni)
  const w = flatWorld({ point: { w: 20, L: 'wall', R: 'wall' } }); const k = w.karts[0]; k.yaw = 0.6;
  run(w, 4, (k, c) => { c.gas = 1; });
  between(speed(k), T.vMax * 0.85, T.vMax, 'rychlost po 4 s jízdy šikmo do stěny'); ok(Math.abs(k.yaw) < 0.1, 'auto se nesrovnalo podél stěny (yaw ' + k.yaw.toFixed(2) + ')');
  between(hit(Math.PI / 2), 0, 0.45, 'podíl rychlosti po čelním nárazu');
  // po čelním nárazu se auto s plynem samo natočí podél stěny a rozjede po směru trati
  const w3 = flatWorld({ point: { w: 20, L: 'wall', R: 'wall' } }); const k3 = run(w3, 8, (k, c) => { c.gas = 1; });
  k3.yaw = -Math.PI / 2; k3.vx = -speed(k3); k3.vz = 0; const z3 = k3.z;
  run(w3, 4, (k, c) => { c.gas = 1; });
  ok(k3.z > z3 + 20 && speed(k3) > T.vMax * 0.7, `auto po čelním nárazu zůstalo u stěny (ujelo ${(k3.z - z3).toFixed(1)} m, rychlost ${speed(k3).toFixed(1)})`);
});

// ---------- trať ----------
const TR = new Track(zkusebni);

test('trať: zkušební okruh je uzavřený, rovnoměrně vzorkovaný a sjízdný', () => {
  const m = TR.main; between(m.len, 900, 1800, 'délka okruhu (m)');
  let minR = Infinity, maxSlope = 0, maxGap = 0;
  for (let i = 0; i < m.segs; i++) {
    const j = (i + 1) % m.n, ds = m.s[i + 1] - m.s[i]; maxGap = Math.max(maxGap, ds);
    const turn = Math.abs(angDiff(Math.atan2(m.tx[i], m.tz[i]), Math.atan2(m.tx[j], m.tz[j])));
    if (turn > 1e-6) minR = Math.min(minR, ds / turn);
    maxSlope = Math.max(maxSlope, Math.abs(m.ty[i]) / Math.hypot(m.tx[i], m.tz[i]));
  }
  between(maxGap, 0.5, 3, 'největší rozteč vzorků (m)');
  ok(minR >= 10, `příliš ostrá zatáčka: poloměr ${minR.toFixed(1)} m`);
  ok(maxSlope <= 0.25, `příliš prudký sklon: ${(maxSlope * 100).toFixed(0)} %`);
});

test('Piškotová louka: hřeben, spodní cesta lesem a průjezdné svahy', async () => {
  const track = new Track((await import('../tracks/piskotova-louka.js')).default);
  const m = track.main, forest = track.ribs.find(r => r.name === 'lesni');
  between(Math.max(...m.py), 29, 32, 'výška hřebene');
  ok(m.at(670, 0, {}).y - forest.at(85, 0, {}).y > 10, 'lesní cesta vede pod horními esíčky');
  for (let i = 0; i < m.n; i++) {
    ok(Math.abs(m.ty[i]) <= .25 * Math.hypot(m.tx[i], m.tz[i]), 'prudký svah u ' + m.s[i]);
    for (const f of [-.9, 0, .9]) {
      const p = m.at(m.s[i], f * m.hw[i], {});
      ok(track.terrainH(p.x, p.z) <= p.y, 'terén překrývá trať u ' + m.s[i]);
    }
  }
});

test('trať: dotaz na povrch najde silnici, terén i správné patro pod mostem a na mostě', () => {
  const q = {}, A = {};
  for (let s = 0; s < TR.len; s += 37) {
    TR.main.at(s, 0, A); TR.ground(A.x, A.y + 0.2, A.z, T.stepUp, q);
    ok(q.rib >= 0 && Math.abs(q.y - A.y) < 0.15, `střed trati na s = ${s}: povrch ${q.y.toFixed(2)} místo ${A.y.toFixed(2)} (pás ${q.rib})`);
    ok(q.ny > 0.9, 'normála silnice nemíří nahoru');
  }
  // křížení v počátku: spodní patro ve výšce 0, most ve výšce 16
  TR.ground(0, 0.2, 0, T.stepUp, q); ok(q.rib === 0 && Math.abs(q.y) < 0.2, 'pod mostem má být spodní silnice, je ' + q.y.toFixed(2));
  TR.ground(0, 16.2, 0, T.stepUp, q); ok(q.rib === 0 && Math.abs(q.y - 16) < 0.3, 'na mostě má být horní silnice, je ' + q.y.toFixed(2));
  TR.ground(0, 30, 0, 0, q); ok(Math.abs(q.y - 16) < 0.3, 'při pádu shora se má trefit most');
  // mimo silnici je terén těsně pod úrovní silnice
  TR.main.at(1300, 0, A); const d = TR.main.hw[TR.main.index(1300)] + 4; TR.main.at(1300, d, A);
  TR.ground(A.x, A.y + 1, A.z, T.stepUp, q); ok(q.rib === -1 && q.surf === 2, 'vedle silnice mají být drobky');
  between(A.y - q.y, 0, 1.2, 'terén u silnice pod její úrovní (m)');
});

test('trať: terén nikde nevyčnívá nad silnici (kromě mostů)', () => {
  const A = {}; let worst = 0, at = '';
  for (const r of TR.ribs) {
    if (r.ramp) continue;
    for (let i = 0; i < r.n; i++) {
      if (r.bridge[i]) continue;
      for (const f of [-0.9, 0, 0.9]) {
        const x = r.px[i] + r.rx[i] * r.hw[i] * f, y = r.py[i] + r.ry[i] * r.hw[i] * f, z = r.pz[i] + r.rz[i] * r.hw[i] * f;
        const over = TR.terrainH(x, z) - y; if (over > worst) { worst = over; at = `pás ${r.id}, vzorek ${i}`; }
      }
    }
  }
  ok(worst <= 0, `terén je ${worst.toFixed(2)} m nad silnicí (${at})`);
});

test('trať: stěny se u odbočky a rampy samy otevřou, odbočka začíná i končí na hlavní trati', () => {
  const b = TR.ribs.find((r) => r.kind === 'branch'), q = {};
  for (const i of [0, b.n - 1]) {
    TR.ground(b.px[i], b.py[i] + 0.3, b.pz[i], T.stepUp, q);
    ok(q.rib >= 0 && Math.abs(q.y - b.py[i]) < 0.4, 'konec odbočky neleží na silnici (výška ' + q.y.toFixed(2) + ' místo ' + b.py[i].toFixed(2) + ')');
  }
  // střed odbočky kousek za napojením nesmí přetínat stěna hlavní trati
  const k = { x: 0, y: 0, z: 0, vx: 0, vz: 0 }; let blocked = 0;
  for (let i = 2; i < b.n - 2; i++) { Object.assign(k, { x: b.px[i], y: b.py[i], z: b.pz[i], vx: b.tx[i] * 20, vz: b.tz[i] * 20 }); const v0 = Math.hypot(k.vx, k.vz); TR.walls(k, T); if (Math.hypot(k.vx, k.vz) < v0 * 0.99) blocked++; }
  ok(blocked === 0, `odbočku přetíná stěna (${blocked} vzorků)`);
  ok(TR.main.eL.includes(EDGE.wall) && TR.main.eR.includes(EDGE.wall), 'hlavní trať přišla o všechny stěny');
});

// ---------- celý okruh ----------
test('okruh: počítačový jezdec objede dvě kola bez uvíznutí a pokaždé stejně', () => {
  const lap = () => {
    const w = new World(zkusebni, 1), k = w.karts[0]; let dist = 0, prev = k.prog, off = 0, air = 0, n = 0, bad = '', laps = [], lapT = 0;
    for (let i = 0; i < 150 / STEP && laps.length < 2; i++) {
      autoDrive(k, w.track, w.ctl[0]); w.step(); n++;
      let dp = k.prog - prev; if (dp < -w.track.len / 2) { dp += w.track.len; laps.push((i * STEP - lapT)); lapT = i * STEP; } prev = k.prog; dist += dp;
      if (!finite(k)) { bad = 'neplatná poloha v čase ' + (i * STEP).toFixed(1); break; }
      if (k.ground && k.rib < 0) off++; if (!k.ground) air++;
    }
    return { k, laps, off: off / n, air: air / n, bad, key: [k.x, k.y, k.z, k.yaw, k.vx, k.vz].join(',') };
  };
  const a = lap(), b = lap();
  ok(!a.bad, a.bad);
  ok(a.laps.length === 2, `jezdec za 150 s neobjel dvě kola (ujel ${a.laps.length}, poloha s = ${a.k.prog.toFixed(0)})`);
  between(a.laps[1], 55, 95, 'čas letmého kola (s)');
  between(a.off, 0, 0.05, 'podíl času mimo silnici'); between(a.air, 0, 0.15, 'podíl času ve vzduchu');
  ok(a.key === b.key, 'dvě stejné jízdy skončily jinak – simulace není opakovatelná');
});

test('okruh: záchrana vrátí auto na trať', () => {
  const w = new World(zkusebni, 1), k = w.karts[0];
  for (let i = 0; i < 10 / STEP; i++) { autoDrive(k, w.track, w.ctl[0]); w.step(); }
  const s = k.prog; k.y = w.track.killY - 5; k.ground = false; w.step();
  ok(k.ground && k.rib === 0 && Math.abs(k.d) < 0.5, 'auto po pádu nestojí uprostřed silnice');
  ok(Math.abs(k.prog - s) < 5 && speed(k) < 0.01, 'záchrana má vrátit auto na místo, kde bylo, a zastavit ho');
  const m = w.track.main; let top = 0; for (let i = 0; i < m.n; i++) if (m.py[i] > m.py[top]) top = i;
  place(k, w.track, m.s[top]); ok(Math.abs(k.y - m.py[top]) < 0.1, 'postavení na most má skončit na mostě, ne pod ním (y = ' + k.y.toFixed(2) + ')');
});

// ---------- nálezy z kontroly kódu (0.2) ----------
test('okruh: po průjezdu zkratkou sedí poloha na trati i záchrana', () => {
  const w = new World(zkusebni, 1), k = w.karts[0], c = w.ctl[0], TR = w.track, b = TR.ribs.find((r) => r.kind === 'branch');
  Object.assign(k, { x: b.px[2], y: b.py[2], z: b.pz[2], yaw: Math.atan2(b.tx[2], b.tz[2]), vx: 0, vy: 0, vz: 0, ground: true });
  k.prog = TR.mainS(k.x, k.z, 340);
  let i = 2, t = 0;
  for (; t < 30 && i < b.n - 2; t += STEP) {   // po odbočce: míří na vzorek pásu o 10 m dál
    while (i < b.n - 1 && Math.hypot(b.px[i + 1] - k.x, b.pz[i + 1] - k.z) < Math.hypot(b.px[i] - k.x, b.pz[i] - k.z)) i++;
    const j = Math.min(b.n - 1, i + 5);
    c.steer = Math.max(-1, Math.min(1, -2 * angDiff(k.yaw, Math.atan2(b.px[j] - k.x, b.pz[j] - k.z)))); c.gas = 1; w.step();
  }
  ok(i >= b.n - 2, 'auto nedojelo na konec odbočky');
  for (let n = 0; n < 4 / STEP; n++) { autoDrive(k, TR, c); w.step(); }
  ok(k.ground && k.rib === 0, 'auto po zkratce nejede po hlavní trati');
  const m = TR.main, A = m.at(k.prog, k.d, {});
  ok(Math.hypot(A.x - k.x, A.z - k.z) < 2, `poloha na trati neodpovídá místu, kde auto je (s = ${k.prog.toFixed(0)}, chyba ${Math.hypot(A.x - k.x, A.z - k.z).toFixed(0)} m)`);
  const x = k.x, z = k.z; c.rescue = true; w.step(); c.rescue = false;
  ok(Math.hypot(k.x - x, k.z - z) < 8, `záchrana po zkratce vrátila auto o ${Math.hypot(k.x - x, k.z - z).toFixed(0)} m jinam`);
});

test('skok: dopad na stoupající silnici a most auto zachytí', () => {
  const w = new World(zkusebni, 1), k = w.karts[0], TR = w.track, m = TR.main, q = {}; let n = 0, fell = 0, worst = '';
  for (let i = 0; i < m.n; i++) {
    if (m.ty[i] < 0.04 || m.py[i] < 2) continue;
    for (const h of [0.05, 0.2, 0.5, 1]) for (const v of [14, 26, 32]) {
      Object.assign(k, { x: m.px[i], y: m.py[i] + h, z: m.pz[i], yaw: Math.atan2(m.tx[i], m.tz[i]), vx: m.tx[i] * v, vy: 0, vz: m.tz[i] * v, ground: false, airT: 0, prog: m.s[i], drift: 0, boostT: 0 });
      for (let s = 0; s < 0.4 / STEP; s++) w.step();
      TR.ground(k.x, 100, k.z, 0, q); n++;
      if (k.y < q.y - 0.3) { fell++; worst = `s = ${m.s[i].toFixed(0)}, výška ${h}, rychlost ${v}: auto je ${(q.y - k.y).toFixed(1)} m pod silnicí`; }
    }
  }
  ok(n > 100, 'okruh nemá stoupající úsek nad terénem, test nic neověřil');
  ok(fell === 0, `auto propadlo silnicí v ${fell} z ${n} dopadů (${worst})`);
});

test('trať: povrch pro simulaci je na svahu hladký (odpovídá vykreslené silnici)', () => {
  const TR = new Track(zkusebni), A = {}, q = {};
  for (const r of TR.ribs) {
    let worst = 0, at = 0, n = 0;
    for (let s = 1; s < r.len - 1; s += 0.25) {
      r.at(s, 0, A); TR.ground(A.x, A.y + 0.3, A.z, 0.3, q); if (q.rib !== r.id) continue;
      n++; const e = Math.abs(q.y - A.y); if (e > worst) { worst = e; at = s; }
    }
    ok(n > 10, `pás ${r.kind} se nepodařilo ověřit`);
    ok(worst < 0.03, `pás ${r.kind}: povrch se od silnice liší o ${worst.toFixed(3)} m (s = ${at.toFixed(1)})`);
  }
});

test('trať: stěna končí tam, kde končí její úsek', () => {
  const TR = new Track({ id: 't', name: 't', main: { points: [{ p: [0, 0, -200], w: 12, L: 'wall', R: 'wall' }, { p: [0, 0, 0], L: 'none', R: 'none' }, { p: [0, 0, 200] }] },
    terrain: { size: 600, res: 24, amp: 0, base: -0.3, margin: 12 } });
  const hit = (z) => TR.walls({ x: 5.6, y: 0, z, vx: 5, vy: 0, vz: 0 }, T);
  ok(hit(-0.5) > 0 && hit(-30) > 0, 'stěna před koncem má auto zastavit');
  ok(hit(0.5) === 0 && hit(0.9) === 0, 'za koncem stěny už nemá být neviditelná překážka');
});

test('trať: otevřená trať – poloha u startu, rozestavení roštu, shodné body', () => {
  const def = { id: 'u', name: 'u', main: { points: [{ p: [0, 0, 0], w: 12 }, { p: [0, 0, 300] }, { p: [50, 0, 350] }, { p: [100, 0, 300] }, { p: [100, 0, 0] }] },
    terrain: { size: 900, res: 30, amp: 0, base: -0.3, margin: 12 } };
  const TR = new Track(def);
  between(TR.mainS(1, 30, 5), 25, 35, 'poloha u startu otevřené trati');
  between(TR.mainS(99, 1, TR.len - 5), TR.len - 8, TR.len, 'poloha u konce otevřené trati');
  const w = new World(def, 4), zs = w.karts.map((k) => k.z);
  ok(Math.abs(zs[0] - zs[2]) > 4 && zs[0] > zs[2], `řady roštu na otevřené trati stojí na sobě (z = ${zs.map((z) => z.toFixed(1)).join(', ')})`);
  ok(w.karts.every((k) => Math.abs(k.prog - k.z) < 0.5), 'poloha na trati po postavení na rošt neodpovídá');
  let err = '';
  try { new Track({ ...def, main: { points: [{ p: [0, 0, 0], w: 12 }, { p: [0, 0, 100] }, { p: [0, 0, 100] }, { p: [0, 0, 200] }] } }); } catch (e) { err = e.message; }
  ok(/shodn/.test(err), 'dva shodné body za sebou mají skončit srozumitelnou chybou');
});

// ---------- rychlostní třídy ----------
test('třídy: každá je rychlejší, zatáčení zůstává, nastavení zná stejné třídy', () => {
  ok(CLASSES.length === 4 && CLASSES[0].speed === 1 && CLASSES[0].accel === 1, 'dětská třída má být základ bez násobení');
  ok(SCHEMA.find((x) => x.key === 'cls').opts.join() === CLASSES.map((c) => c.id).join(), 'nastavení a tabulka tříd se liší');
  let prevV = 0, prevR = 0;
  CLASSES.forEach((C, i) => {
    const w = new World({ id: 'p', name: 'p', main: { points: [{ p: [0, 0, -1000], w: 400, L: 'none', R: 'none' }, { p: [0, 0, 1000] }] }, terrain: { size: 2400, res: 48, amp: 0, base: -0.3, margin: 12 } }, 1, T, i);
    const k = w.karts[0]; let t90 = 0;
    run(w, 8, (k, c) => { c.gas = 1; }, (k, t) => { if (!t90 && speed(k) >= 0.9 * T.vMax * C.speed) t90 = t; });
    near(speed(k), T.vMax * C.speed, `maximální rychlost třídy ${C.name}`, 0.4);
    between(t90, 1.5, 4.5, `čas na 90 % rychlosti ve třídě ${C.name} (s)`);
    const x0 = k.x, z0 = k.z; let far = 0;
    run(w, 6, (k, c) => { c.gas = 1; c.steer = 1; }, (k) => { far = Math.max(far, Math.hypot(k.x - x0, k.z - z0)); });
    const R = far / 2;   // průměr kruhu = největší vzdálenost od místa, kde zatáčka začala
    ok(speed(k) > prevV + 4 && R > prevR + 3, `třída ${C.name} má být rychlejší a zatáčet širším obloukem než předchozí (${speed(k).toFixed(1)} m/s, R ${R.toFixed(1)} m)`);
    prevV = speed(k); prevR = R;
  });
  const w = new World(zkusebni, 2, T, 2); ok(w.karts.every((k) => k.spd === CLASSES[2].speed), 'třída má platit pro všechna auta');
  w.setClass(9); ok(w.cls === 3, 'neplatná třída se má oříznout');
});

// ---------- objekty na trati ----------
// rovina s objekty; auto stojí na s a jede rychlostí v (objekty bývají 30 m před ním)
const propWorld = (objects, s = 200, v = 22) => { const w = flatWorld({ objects }, s); w.karts[0].vz = v; return w; };
const gap = (k, p) => Math.hypot(k.x - p.x, k.z - p.z) - T.radius - p.r;

test('objekty: tabulka a rozepsání skupin', () => {
  ok(PROP.length === PROP_IDS.length && PROP.every((K) => K.r > 0 && K.h > 0 && K.name), 'tabulka objektů není úplná');
  ok(PROP.every((K) => !K.mass || (K.fric > 0 && K.back > 0)), 'odstrčitelný objekt potřebuje tření a čas návratu');
  const w = propWorld([{ t: 'mallow', s: 300, d: 0, n: 10, form: 'tri' }, { t: 'cube', s: 400, d: 0, n: 3, form: 'row' }, { t: 'walker', s: 500, d: -3, d1: 3, n: 3, form: 'line', gap: 3 }, { t: 'boost', s: 600 }]);
  const L = w.props.list; ok(L.length === 16, `čekal jsem 16 objektů, je jich ${L.length}`);
  let min = 1e9; for (const a of L) for (const b of L) if (a !== b) min = Math.min(min, Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r);
  ok(min > 0, 'objekty ve skupině se překrývají');
  ok(L.filter((p) => p.kind === propId('cube')).map((p) => p.d.toFixed(1)).join() === '-2.3,0.0,2.3', 'řada napříč má být rozmístěná kolem středu');
});

test('objekty: pevná kostka auto nepustí skrz, auto ji objede', () => {
  const w = propWorld([{ t: 'cube', s: 230, d: 0.5 }]), p = w.props.list[0]; let min = 1e9, v0 = 0, slow = 99;
  const k = run(w, 2.2, (k, c) => { c.gas = 1; }, (k) => { min = Math.min(min, gap(k, p)); if (k.z < p.z - 3) v0 = speed(k); else slow = Math.min(slow, speed(k)); });
  ok(p.hits > 0 && min > -0.02, `auto má do kostky narazit a nesmí jí projet (zásahy ${p.hits}, překrytí ${(-min).toFixed(2)} m)`);
  ok(slow < v0 * 0.8, `náraz do kostky má auto zpomalit (${v0.toFixed(1)} → ${slow.toFixed(1)} m/s)`);
  run(w, 3, (k, c) => { c.gas = 1; });
  ok(k.z > p.z + 5 && p.x === p.hx && p.z === p.hz && !p.away, 'auto má kostku objet a kostka zůstat na místě');
});

test('objekty: želé odhodí auto zpět', () => {
  const w = propWorld([{ t: 'jelly', s: 230, d: 0 }]), p = w.props.list[0]; let back = 0;
  run(w, 2.5, (k, c) => { c.gas = k.z < p.z - 8 ? 1 : 0; }, (k) => { back = Math.min(back, k.vz); });
  ok(p.hits > 0 && back < -6, `želé má auto odhodit zpět (nejvyšší rychlost zpět ${(-back).toFixed(1)} m/s)`);
});

test('objekty: marshmallow odletí, auto skoro nezpomalí, objekt se po čase vrátí na místo', () => {
  const w = propWorld([{ t: 'mallow', s: 230, d: 0.2 }]), p = w.props.list[0]; let v0 = 0, top = 0;
  const k = run(w, 2.6, (k, c) => { c.gas = 1; }, (k) => { if (!p.away) v0 = speed(k); top = Math.max(top, p.y); });
  ok(p.away && Math.hypot(p.x - p.hx, p.z - p.hz) > 4 && top > 0.3, 'marshmallow má po nárazu odletět');
  ok(speed(k) > v0 * 0.9, `lehký objekt má auto zpomalit jen málo (${v0.toFixed(1)} → ${speed(k).toFixed(1)} m/s)`);
  run(w, PROP[p.kind].back + 3, (k, c) => { c.gas = 1; });
  ok(!p.away && !p.awake && p.x === p.hx && p.z === p.hz && p.s === p.hs, 'marshmallow se má vrátit na své místo');
  // dokud u místa stojí auto, objekt se nevrací
  const w2 = propWorld([{ t: 'mallow', s: 230, d: 0.2 }], 200, 6), p2 = w2.props.list[0];
  run(w2, 25, (k, c) => { const past = k.z > p2.hz - 1; c.gas = past ? 0 : 0.5; c.brake = past && speed(k) > 0.5 ? 1 : 0; });
  ok(Math.hypot(w2.karts[0].x - p2.hx, w2.karts[0].z - p2.hz) < 12, 'auto mělo zastavit u místa objektu');
  ok(p2.away, 'objekt se nemá vrátit, dokud na jeho místě stojí auto');
});

test('objekty: žvýkačková koule se po nárazu kutálí z kopce a strhne další objekty', () => {
  const def = { id: 'k', name: 'k', main: { points: [{ p: [0, 36, -300], w: 14, L: 'wall', R: 'wall' }, { p: [0, 0, 300] }] },
    terrain: { size: 900, res: 30, amp: 0, base: -5, margin: 12 }, objects: [{ t: 'gumball', s: 60, d: 0 }, { t: 'mallow', s: 100, d: 0, n: 5, form: 'row', gap: 1.5 }] };
  const w = new World(def, 1), g = w.props.list[0], k = w.karts[0];
  place(k, w.track, 40, 0.05);
  ok(!g.awake, 'koule má stát, dokud do ní nic nenarazí');
  run(w, 2, (k, c) => { c.gas = 1; }); ok(g.awake && g.away, 'auto má kouli rozkutálet');
  let vEnd = 0; run(w, 5, (k, c) => { c.brake = speed(k) > 1 ? 1 : 0; c.gas = 0; }, () => { vEnd = Math.hypot(g.vx, g.vz); });
  ok(g.y < g.hy - 3 && vEnd > 2, `koule se má kutálet z kopce dál (klesla o ${(g.hy - g.y).toFixed(1)} m, rychlost ${vEnd.toFixed(1)} m/s)`);
  ok(w.props.list.slice(1).some((p) => p.away), 'koule má cestou srazit marshmallow');
  ok(Math.abs(g.x) < 7 - g.r + 0.05, 'koule má zůstat mezi stěnami');
});

test('objekty: kobliha jezdí po své dráze a autu předá rychlost', () => {
  const w = propWorld([{ t: 'donut', s: 260, d: -5, d1: 5, period: 4 }], 100, 0), p = w.props.list[0]; let lo = 9, hi = -9;
  run(w, 4, null, () => { lo = Math.min(lo, p.d); hi = Math.max(hi, p.d); });
  near(lo, -5, 'krajní poloha koblihy', 0.01); near(hi, 5, 'krajní poloha koblihy', 0.01);
  near(p.d, -5, 'kobliha je po jedné periodě zpět', 0.01);
  const k = w.karts[0]; place(k, w.track, 260, 0); let min = 1e9;
  run(w, 1.5, null, (k) => { min = Math.min(min, gap(k, p)); });
  ok(Math.abs(k.x) > 1 && min > -0.05, `kobliha má stojící auto odstrčit stranou (posun ${Math.abs(k.x).toFixed(1)} m, překrytí ${(-min).toFixed(2)} m)`);
  ok(!p.away && Math.abs(p.d) <= 5.01, 'kobliha se nárazem nemá vychýlit z dráhy');
});

test('objekty: perníček pochoduje po dráze, náraz ho vyhodí a pak se na ni vrátí', () => {
  const w = propWorld([{ t: 'walker', s: 280, d: 0.3, s1: 260, period: 20 }], 230), p = w.props.list[0];
  run(w, 1, null); ok(Math.hypot(p.vx, p.vz) > 0.1 && !p.away, 'perníček má jít po své dráze');
  run(w, 3, (k, c) => { c.gas = 1; }); ok(p.away && p.s !== p.s, 'náraz má perníčka z dráhy vyhodit');
  run(w, PROP[p.kind].back + 2, (k, c) => { c.gas = 1; });
  ok(!p.away && Math.abs(p.d - 0.3) < 0.01 && p.s >= 260 && p.s <= 280, 'perníček se má vrátit na svou dráhu');
});

test('okruh s objekty: všechny leží na silnici, náhodná jízda nedá neplatný stav a je opakovatelná', () => {
  const TR = new Track(zkusebni), m = TR.main;
  const w0 = new World(zkusebni, 1);
  ok(w0.props.list.length >= 25 && PROP_IDS.every((id, i) => w0.props.list.some((p) => p.kind === i)), 'zkušební okruh má mít každý druh objektu');
  for (const p of w0.props.list) {
    if (p.fixed) continue;   // stromy stojí mimo trať, mají vlastní test
    const P = p.path || { d0: p.hd, d1: p.hd, s0: p.hs, s1: p.hs };
    for (const [s, d] of [[P.s0, P.d0], [P.s1, P.d1]]) {
      ok(Math.abs(d) <= m.hw[m.index(s)] - p.r + 0.01, `${p.K.name} na s = ${s} zasahuje mimo silnici`);
      ok(s > 60 && s < m.len - 50, `${p.K.name} na s = ${s} stojí u startu`);
      ok(!TR.onPad(s, d) && !(s > 1125 && s < 1160), `${p.K.name} na s = ${s} stojí na zrychlovacím pásu nebo na rampě`);
    }
  }
  const drive = (seed, cls) => {
    const w = new World(zkusebni, 2, T, cls), rnd = mulberry32(seed); let bad = '';
    for (let i = 0; i < 45 / STEP && !bad; i++) {
      autoDrive(w.karts[0], w.track, w.ctl[0], w.T, w.props);
      if (i % 30 === 0) { const c = w.ctl[1]; c.steer = rnd() * 2 - 1; c.gas = rnd() < 0.85 ? 1 : 0; c.brake = rnd() < 0.08 ? 1 : 0; c.drift = rnd() < 0.3; }
      w.step();
      for (const k of w.karts) if (!finite(k)) bad = `auto ${k.id} má neplatnou polohu v čase ${(i * STEP).toFixed(1)}`;
      for (const p of w.props.list) if (!isFinite(p.x + p.y + p.z + p.vx + p.vy + p.vz)) bad = `${p.K.name} má neplatnou polohu v čase ${(i * STEP).toFixed(1)}`;
    }
    return { bad, key: w.karts.map((k) => [k.x, k.z, k.yaw].join()).join() + w.props.list.map((p) => p.x + p.z).join() };
  };
  for (let cls = 0; cls < CLASSES.length; cls++) { const a = drive(7 + cls, cls); ok(!a.bad, `třída ${CLASSES[cls].name}: ${a.bad}`); if (cls === 2) ok(a.key === drive(7 + cls, cls).key, 'dvě stejné jízdy s objekty skončily jinak'); }
});

test('okruh s objekty: počítačový jezdec objede dvě kola v každé třídě', () => {
  let prevLap = 1e9;
  CLASSES.forEach((C, cls) => {
    const w = new World(zkusebni, 1, T, cls), k = w.karts[0]; let prev = k.prog, laps = [], t0 = 0, still = 0;
    for (let i = 0; i < 200 / STEP && laps.length < 3; i++) {
      autoDrive(k, w.track, w.ctl[0], w.T, w.props); w.step();
      if (k.prog - prev < -w.track.len / 2) { laps.push(i * STEP - t0); t0 = i * STEP; } prev = k.prog;
      if (i > 600 && speed(k) < 3) still += STEP;
    }
    ok(laps.length === 3, `třída ${C.name}: jezdec neobjel dvě kola (s = ${k.prog.toFixed(0)})`);
    ok(still < 4, `třída ${C.name}: jezdec stál ${still.toFixed(1)} s`);
    // jezdec, který jen brzdí (bez smyku), je ve vyšší třídě rychlejší jen na rovinkách: do střední třídy se kolo zřetelně
    // zkracuje, výš už nesmí být znatelně pomalejší
    const lap = Math.min(laps[1], laps[2]); ok(lap < prevLap - (cls < 2 ? 2 : -2), `třída ${C.name}: kolo ${lap.toFixed(1)} s proti ${prevLap.toFixed(1)} s v nižší třídě`); prevLap = lap;
  });
});

// ---------- otevřená trať: terén, pád, logická omezení ----------
test('otevřená trať: stěny jen u uličky a tunelu, šířka se mění, za okrajem náspu je sráz', () => {
  const TR = new Track(zkusebni), m = TR.main, q = {}, A = {}; let walls = 0, plain = 0, lo = 99, hi = 0;
  for (let i = 0; i < m.n; i++) {
    if (m.eL[i] === EDGE.wall || m.eR[i] === EDGE.wall) { walls++; if (!m.deco[i]) plain++; }
    lo = Math.min(lo, m.hw[i] * 2); hi = Math.max(hi, m.hw[i] * 2);
  }
  ok(walls / m.n < 0.2 && walls > 20 && plain === 0, `stěny mají být jen jako domy nebo tunel na menší části trati (${(100 * walls / m.n).toFixed(0)} %, obyčejných ${plain})`);
  ok(lo >= 11.5 && lo <= 14 && hi >= 28, `trať má být široká a šířka se má měnit (teď ${lo.toFixed(1)}–${hi.toFixed(1)} m)`);
  ok(TR.lakeY < -1, 'okruh má mít jezero');
  for (const s of [880, 930, 960]) for (const side of [-1, 1]) {   // násep přes jezero
    m.at(s, side * (m.hw[m.index(s)] + 7), A); TR.ground(A.x, 1e3, A.z, 0, q);
    ok(q.rib < 0 && q.y < A.y - 1.5, `za okrajem náspu na s = ${s} má být sráz (terén ${q.y.toFixed(1)}, silnice ${A.y.toFixed(1)})`);
  }
  const b = TR.ribs.find((r) => r.kind === 'branch');
  ok(b.ms0 > 300 && b.ms0 < 380 && b.ms1 > 490 && b.ms1 < 560, `odbočka má znát svůj začátek a konec na hlavní trati (${b.ms0.toFixed(0)}–${b.ms1.toFixed(0)})`);
});

test('otevřená trať: pád do jezera a pád z mostu vrací auto na trať', () => {
  const w = new World(zkusebni, 1), k = w.karts[0], TR = w.track, m = TR.main, A = {};
  // z náspu na polevě rovnou do jezera
  place(k, TR, 930, 0); m.at(930, m.hw[m.index(930)] + 14, A); const side = Math.atan2(A.x - k.x, A.z - k.z);
  k.yaw = side; let wet = false, t = 0;
  for (; t < 8 && !(wet && k.ground && k.rib === 0); t += STEP) { w.ctl[0].gas = wet ? 0 : 1; w.step(); if (k.y < TR.lakeY) wet = true; }
  ok(wet, 'auto mělo sjet z náspu do jezera');
  ok(k.ground && k.rib === 0 && Math.abs(k.prog - 930) < 40 && speed(k) < 1, `po pádu do jezera má auto stát zpět na trati (s = ${k.prog.toFixed(0)}, povrch ${k.rib})`);
  // z mostu bez zábradlí na spodní patro: to je jiná část okruhu, auto se vrací na most
  let top = 0; for (let i = 0; i < m.n; i++) if (m.py[i] > m.py[top]) top = i;
  place(k, TR, m.s[top], 0); m.at(m.s[top], 30, A); k.yaw = Math.atan2(A.x - k.x, A.z - k.z);
  let fell = false, low = 99;
  for (t = 0; t < 6; t += STEP) { w.ctl[0].gas = 1; w.step(); low = Math.min(low, k.y); if (k.y < m.py[top] - 3) fell = true; if (fell && k.ground && k.rib === 0 && speed(k) < 1) break; }
  ok(fell, 'auto mělo z mostu spadnout (most nemá zábradlí)');
  ok(Math.abs(k.prog - m.s[top]) < 60 && Math.abs(k.y - m.py[top]) < 3, `po pádu z mostu má auto stát zpět na mostě (s = ${k.prog.toFixed(0)}, y = ${k.y.toFixed(1)})`);
});

test('otevřená trať: krátké zkrácení přes terén projde, přeskočení části okruhu vrací zpět', () => {
  const w = new World(zkusebni, 1), k = w.karts[0], TR = w.track, m = TR.main, A = m.at(1450, 0, {});
  const put = (prog) => Object.assign(k, { x: A.x, y: A.y, z: A.z, yaw: A.yaw, vx: 0, vy: 0, vz: 0, ground: true, prog });
  put(1400); w.step(); near(k.prog, 1450, 'zkrácení o 50 m se má uznat', 1);
  put(1200); w.step(); ok(Math.abs(k.prog - 1200) < 2 && Math.hypot(k.x - A.x, k.z - A.z) > 100, `přeskočení 250 m má auto vrátit, kde bylo (s = ${k.prog.toFixed(0)})`);
  put(30); w.step(); ok(Math.abs(k.prog - 30) < 2, 'přeskočení přes cílovou čáru proti směru má auto vrátit');
  place(k, TR, 1535, 2); for (let i = 0; i < 4 / STEP; i++) { autoDrive(k, TR, w.ctl[0], w.T, w.props); w.step(); }
  ok(k.prog > 0 && k.prog < 200 && k.rib === 0, `průjezd cílovou čárou je v pořádku (s = ${k.prog.toFixed(0)})`);
});

test('otevřená trať: strmý svah Cukrové hory auto nevyjede', () => {
  const w = new World(zkusebni, 1), k = w.karts[0], TR = w.track, q = {}, hill = zkusebni.terrain.hills.reduce((a, b) => (b.h > a.h ? b : a));
  let steep = 0; for (let d = 5; d < 60; d += 2) { TR.ground(hill.x + d, 1e3, hill.z, 0, q); steep = Math.max(steep, 1 - q.ny); }
  ok(steep > 0.25, 'hora má mít strmý svah');
  // rozjezd z úpatí přímo k vrcholu
  TR.ground(hill.x + 70, 1e3, hill.z, 0, q);
  Object.assign(k, { x: hill.x + 70, y: q.y, z: hill.z, yaw: -Math.PI / 2, vx: 0, vy: 0, vz: 0, ground: true, prog: TR.mainS(hill.x + 70, hill.z, 200) });
  let high = -99; for (let i = 0; i < 12 / STEP; i++) { w.ctl[0].gas = 1; w.step(); high = Math.max(high, k.y); }
  TR.ground(hill.x, 1e3, hill.z, 0, q);
  ok(high < q.y - 12 && high > 3, `auto má vyjet jen kus svahu (nejvýš ${high.toFixed(1)} m, vrchol ${q.y.toFixed(1)} m)`);
  ok(finite(k), 'jízda po svahu dala neplatnou polohu');
});

test('otevřená trať: stromy nestojí na silnici ani v jezeře a auto jimi neprojede; tunel je vysoký', () => {
  const w = new World(zkusebni, 1), k = w.karts[0], TR = w.track, q = {}, trees = w.props.list.filter((p) => p.fixed);
  ok(trees.length > 200 && trees.length === new World(zkusebni, 1).props.list.filter((p) => p.fixed).length, `les má mít stále stejný počet stromů (${trees.length})`);
  for (const p of trees) {
    for (const [dx, dz] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) { TR.ground(p.x + dx, 1e3, p.z + dz, 0, q); ok(q.rib < 0, `strom stojí na silnici nebo těsně u ní (${p.x.toFixed(0)}, ${p.z.toFixed(0)})`); }
    ok(p.y > TR.lakeY, 'strom stojí v jezeře');
  }
  // náraz do stromu: auto ho neprojede
  const p = trees.find((t) => { TR.ground(t.x, 1e3, t.z - 12, 0, q); return q.rib < 0 && Math.abs(q.y - t.y) < 0.5 && !trees.some((o) => o !== t && Math.hypot(o.x - t.x, o.z - t.z + 6) < 5) && !TR.scenery.items.some((o) => Math.hypot(o.x - t.x, o.z - t.z + 6) < 8 + o.r); });
  ok(p, 'nenašel jsem volně stojící strom pro test');
  Object.assign(k, { x: p.x + 0.1, y: q.y, z: p.z - 12, yaw: 0, vx: 0, vy: 0, vz: 0, ground: true, prog: TR.mainS(p.x, p.z, 0) }); let min = 99;
  for (let i = 0; i < 2.5 / STEP; i++) { w.ctl[0].gas = 1; w.step(); min = Math.min(min, Math.hypot(k.x - p.x, k.z - p.z) - T.radius - p.r); }
  ok(p.hits > 0 && min > -0.02, `auto má do stromu narazit a neprojet jím (zásahy ${p.hits}, překrytí ${(-min).toFixed(2)} m)`);
  // stěna tunelu zastaví i auto ve vzduchu, obyčejný plot by ho v té výšce pustil
  const m = TR.main; let i = 0; while (m.deco[i] !== 2) i++; i += 4;
  const hit = (dy) => TR.walls({ x: m.px[i] + m.rx[i] * (m.hw[i] - 0.3), y: m.py[i] + dy, z: m.pz[i] + m.rz[i] * (m.hw[i] - 0.3), vx: m.rx[i] * 8, vy: 0, vz: m.rz[i] * 8 }, T);
  ok(hit(0) > 0 && hit(3) > 0, 'stěna tunelu má držet i ve výšce 3 m');
});

// ---------- závod ----------
const raceWorld = (n, cls, opts) => new World(zkusebni, n, T, cls, { race: true, ai: n, laps: 3, ...opts });
const runRace = (w, secs) => { for (let i = 0; i < secs / STEP && w.race.phase !== 'done'; i++) w.step(); return w; };

test('závod: při odpočtu auta stojí, hráč startuje vzadu a po odpočtu se pole rozjede', () => {
  const w = raceWorld(8, 1, { ai: 7 }), K = w.karts, x0 = K.map((k) => k.x);
  ok(K.every((k) => k.dist < 0) && K[0].dist === Math.min(...K.map((k) => k.dist)), 'hráč má stát v poslední řadě roštu a všichni před čárou');
  ok(w.auto[0] === false && w.auto.slice(1).every(Boolean), 'auto 0 řídí hráč, ostatní počítač');
  ok(new Set(DRIVERS).size === DRIVERS.length && DRIVERS.length >= 8 && K.every((k, i) => k.name === DRIVERS[i]), 'každé auto má svého jezdce');
  for (let i = 0; i < (COUNTDOWN - 0.1) / STEP; i++) { w.ctl[0].gas = 1; w.step(); }
  ok(w.race.phase === 'count' && K.every((k, i) => k.x === x0[i] && k.vx === 0), 'při odpočtu se auta nesmí hnout');
  ok(w.race.info[0].pos >= 7 && w.race.info[7].pos <= 2, 'pořadí na startu odpovídá roštu');
  for (let i = 0; i < 3 / STEP; i++) { w.ctl[0].gas = 1; w.step(); }
  ok(w.race.phase === 'race' && K.every((k) => Math.hypot(k.vx, k.vz) > 5), 'po odpočtu se všechna auta rozjedou');
  near(w.race.t, 3 - 0.1, 'čas závodu běží od konce odpočtu', 0.02);
});

test('závod: osm počítačových jezdců dojede tři kola ve všech třídách, kola mají rozumné časy', () => {
  const lim = [[56, 72], [44, 62], [37, 58], [32, 56]];
  for (let cls = 0; cls < 4; cls++) {
    const w = runRace(raceWorld(8, cls, { skill: 0.55, seed: cls + 1 }), 400), I = w.race.info;
    ok(w.race.phase === 'done', `třída ${cls}: závod nedojel (v cíli ${w.race.finished} z 8)`);
    ok(I.map((r) => r.place).sort().join('') === '12345678' && I.every((r) => r.pos === r.place), 'umístění v cíli není 1 až 8');
    ok(w.karts.every(finite), 'neplatná poloha auta');
    for (const r of I) {
      ok(r.lapTimes.length === 3 && Math.abs(r.lapTimes.reduce((a, b) => a + b) - r.time) < 1e-6, 'časy kol nedávají celkový čas');
      between(r.best, lim[cls][0], lim[cls][1], `třída ${cls}: nejlepší kolo`);
    }
    const t = I.map((r) => r.time).sort((a, b) => a - b);
    between(t[7] - t[0], 1, 45, `třída ${cls}: rozestup prvního a posledního v cíli`);
  }
});

test('závod: stejné zadání dá stejný výsledek, jiné semínko jiný', () => {
  const sum = (w) => w.karts.map((k) => k.x + k.z * 3 + k.dist * 7).reduce((a, b) => a + b);
  const a = runRace(raceWorld(6, 2, { seed: 4, laps: 1 }), 120), b = runRace(raceWorld(6, 2, { seed: 4, laps: 1 }), 120), c = runRace(raceWorld(6, 2, { seed: 5, laps: 1 }), 120);
  ok(a.tick === b.tick && sum(a) === sum(b), 'dva stejné závody se liší');
  ok(sum(a) !== sum(c), 'jiné semínko má dát jiný závod');
});

test('závod: záznam vstupů hráče se přehraje se stejným výsledkem', () => {
  const a = raceWorld(4, 1, { ai: 3, cars:[1,3,4,5], laps: 1, record: true });
  for (let i = 0; i < 40 / STEP; i++) { const c = a.ctl[0]; autoDrive(a.karts[0], a.track, c, a.T, a.props); c.steer += 0.123 * Math.sin(i * 0.01); c.drift = i % 700 < 60; a.step(); }
  ok(a.rec.length === a.tick * 4 && a.karts[0].dist > 300, 'záznam má mít jeden údaj na auto a krok a hráč má ujet kus trati');
  const b = raceWorld(4, 1, { ai: 3, cars:[1,3,4,5], laps: 1, replay: a.rec });
  for (let i = 0; i < a.tick; i++) b.step();
  ok(a.karts.every((k, i) => k.x === b.karts[i].x && k.z === b.karts[i].z && k.yaw === b.karts[i].yaw && k.dist === b.karts[i].dist), 'přehrání záznamu skončilo jinde než původní jízda');
  const c = { steer: -0.5, gas: 1, brake: 0.2, drift: true, rescue: false }, v = pack({ steer: -64 / 127, gas: 1, brake: 3 / 15, drift: true, rescue: false });
  unpack(v, c); ok(c.steer === -64 / 127 && c.gas === 1 && c.brake === 3 / 15 && c.drift && !c.rescue, 'zabalení vstupů do čísla a zpět');
});

test('závod: kola, cíl a pořadí podle ujeté vzdálenosti; po dojetí řídí počítač', () => {
  const w = raceWorld(2, 1, { ai: 1, laps: 2 }), k = w.karts[0], r = w.race.info[0], len = w.track.len;
  for (let i = 0; i < 4 / STEP; i++) w.step();
  ok(r.lap === 1 && r.laps === 0 && r.pos === 2, 'před prvním průjezdem cílem je hráč v 1. kole a druhý');
  k.dist = len - 5; place(k, w.track, len - 5, 0); const d0 = k.dist = len - 5;
  for (let i = 0; i < 3 / STEP; i++) { w.ctl[0].gas = 1; w.step(); }
  ok(k.dist > d0 && r.laps === 1 && r.lap === 2 && r.lapTimes.length === 1 && r.pos === 1, `průjezd čárou má započítat kolo (kol ${r.laps}, pořadí ${r.pos})`);
  place(k, w.track, len - 5, 0); k.dist = 2 * len - 5;
  for (let i = 0; i < 3 / STEP; i++) { w.ctl[0].gas = 1; w.step(); }
  ok(r.fin && r.place === 1 && r.time > 0 && w.auto[0], 'po druhém kole je hráč v cíli první a auto převezme počítač');
  const t = r.time; for (let i = 0; i < 2 / STEP; i++) w.step();
  ok(r.time === t && r.lapTimes.length === 2 && w.race.phase === 'race', 'čas v cíli se dál nemění a závod běží, dokud nedojedou ostatní');
});

test('závod: jízda v protisměru se hlásí a kola nepřidává', () => {
  const w = raceWorld(1, 1, { ai: 0 }), k = w.karts[0], r = w.race.info[0];
  for (let i = 0; i < COUNTDOWN / STEP + 2; i++) w.step();
  place(k, w.track, 60, 0); k.yaw += Math.PI; const d0 = k.dist;
  for (let i = 0; i < 4 / STEP; i++) { w.ctl[0].gas = 1; w.step(); }
  ok(r.wrong && k.dist < d0 - 20 && r.laps === 0, `protisměr: hlášení ${r.wrong}, ujeto ${(k.dist - d0).toFixed(0)} m`);
  for (let i = 0; i < 6 / STEP; i++) { autoDrive(k, w.track, w.ctl[0], w.T, null); w.step(); }
  ok(!r.wrong, 'po otočení do směru jízdy hlášení zmizí');
});

test('závod: po návratu na trať auto chvíli stojí a ostatní jím projedou', () => {
  const w = raceWorld(2, 1, { ai: 0 }), [a, b] = w.karts;
  for (let i = 0; i < COUNTDOWN / STEP + 2; i++) w.step();
  place(a, w.track, 100, 0); place(b, w.track, 80, 0); rescue(a, w.track, T); const x = a.x;
  ok(a.resT === T.rescueT, 'návrat na trať nastaví dobu stání');
  for (let i = 0; i < (T.rescueT - 0.1) / STEP; i++) { w.ctl[0].gas = 1; w.ctl[1].gas = 1; w.step(); }
  ok(a.x === x && a.vx === 0 && a.vz === 0, 'auto se po návratu na trať nesmí hned rozjet');
  for (let i = 0; i < 2 / STEP; i++) { w.ctl[0].gas = 1; w.step(); }
  ok(Math.hypot(a.vx, a.vz) > 5, 'po uplynutí doby se auto rozjede');
});

test('závod: auta se při srážce nepřekryjí a předají si rychlost', () => {
  const w = raceWorld(2, 1, { ai: 0 }), [a, b] = w.karts;
  for (let i = 0; i < COUNTDOWN / STEP + 2; i++) w.step();
  place(a, w.track, 60, 0); place(b, w.track, 75, 0.3); let min = 9, vb = 0, hit = 0;
  for (let i = 0; i < 3 / STEP; i++) { w.ctl[0].gas = 1; w.ctl[1].gas = 0; w.step(); min = Math.min(min, Math.hypot(a.x - b.x, a.z - b.z)); vb = Math.max(vb, Math.hypot(b.vx, b.vz)); hit = Math.max(hit, a.hitV); }
  ok(min > 2 * T.radius - 0.05, `auta se překryla (nejmenší vzdálenost ${min.toFixed(2)} m)`);
  ok(vb > 4 && hit > 2 && b.prog > 76, `stojící auto má po nárazu odjet dopředu (rychlost ${vb.toFixed(1)} m/s, náraz ${hit.toFixed(1)})`);
  ok(finite(a) && finite(b), 'srážka dala neplatnou polohu');
  // návrat na trať nepostaví auto do jiného auta ani do objektu
  place(a, w.track, 120, 0); place(b, w.track, 120, 0); a.vx = a.vz = b.vx = b.vz = 0; w.ctl[1].rescue = true; w.ctl[0].gas = 0; w.step(); w.ctl[1].rescue = false;
  ok(b.resT > 0 && Math.hypot(a.x - b.x, a.z - b.z) > 2, `auto se má vrátit vedle stojícího auta (vzdálenost ${Math.hypot(a.x - b.x, a.z - b.z).toFixed(1)} m)`);
});

test('závod: zkratka jezdci čas ušetří, ale ne příliš; obtížnost a dohánění mění rychlost soupeřů', () => {
  const lap = (take, skill) => { const w = raceWorld(1, 1, { laps: 2, skill }); w.ai[0].only = take ? ['slehacka'] : []; runRace(w, 200); return w.race.info[0].time; };
  const gain = lap(false, 0.6) - lap(true, 0.6);
  between(gain / 2, 0.5, 7, 'zisk zkratky na kolo (s)');
  const total = (skill) => { const w = raceWorld(1, 1, { laps: 1, skill }); w.ai[0].only = []; runRace(w, 120); ok(w.race.phase === 'done', 'jezdec nedojel'); return w.race.info[0].time; };
  const easy = total(0.25), mid = total(0.55), hard = total(0.85);
  ok(easy > mid && mid > hard, 'těžší soupeř má být rychlejší');
  between(easy - hard, 3, 15, 'rozdíl lehkého a těžkého soupeře na kolo (s)');
  // dohánění: soupeř daleko před hráčem zpomalí, daleko za ním zrychlí
  const w = raceWorld(2, 1, { ai: 1 }); for (let i = 0; i < COUNTDOWN / STEP + 2; i++) w.step();
  w.karts[0].dist = w.karts[1].dist - 300; w.step(); const slow = w.karts[1].spd;
  w.karts[0].dist = w.karts[1].dist + 300; w.step(); const fast = w.karts[1].spd;
  near(fast / slow, 1.06 / 0.94, 'dohánění mění rychlost soupeře o ±6 %', 1e-9);
  const off = raceWorld(2, 1, { ai: 1, catchup: false }); off.karts[0].dist = 1e4; off.step(); near(off.karts[1].spd, CLASSES[1].speed * off.ai[1].top, 'bez dohánění jede soupeř svou rychlostí');
});

// ---------- souběžné cesty: riskantní zkratka s velkým ziskem, nebo bezpečná s malým ----------
const RISKY = ['slehacka', 'prusmyk'], SAFE = ['lavka', 'lesni'];
// čas počítačového jezdce na úseku kolem cesty (60 m před ní až 40 m za ní), jednou po ní a jednou po hlavní trati
function branchRun(name, take, seed, cls = 1) {
  const w = raceWorld(1, cls, { laps: 2, skill: 0.6, seed }), k = w.karts[0], b = w.track.branches.find((r) => r.name === name), len = w.track.len;
  w.ai[0].only = take ? [name] : [];
  let t0 = -1, on = 0, fell = 0, wrong = 0, res = 0;
  for (let i = 0; i < 200 / STEP; i++) {
    w.step(); if (k.resT > res) fell++; res = k.resT;
    if (t0 < 0 && k.dist >= b.ms0 - 60 + len) t0 = w.race.t;
    if (t0 >= 0) { if (k.rib === b.id) on += STEP; if (w.race.info[0].wrong) wrong++; }
    if (k.dist >= b.ms1 + 40 + len) return { t: w.race.t - t0, on, fell, wrong };
  }
  return { t: NaN, on, fell, wrong };
}

test('souběžné cesty: okruh má dvě riskantní a dvě bezpečné, každá navazuje na hlavní trať', () => {
  const TR = new Track(zkusebni), q = {};
  ok(TR.branches.map((b) => b.name).sort().join() === [...RISKY, ...SAFE].sort().join(), 'cesty: ' + TR.branches.map((b) => b.name).join(', '));
  for (const b of TR.branches) {
    const risky = RISKY.includes(b.name), w = 2 * Math.min(...b.hw), wMax = 2 * Math.max(...b.hw);
    ok(risky ? w <= 6 && wMax <= 8 : w >= 9, `${b.name}: šířka ${w} až ${wMax} m neodpovídá riziku`);
    ok(!risky || b.gap.some(Boolean), `${b.name}: riskantní cesta má mít skok přes mezeru`);
    ok(risky ? b.ai[0] === 0 && b.ai[1] <= 0.75 : b.ai[0] >= 0.3, `${b.name}: slabý jezdec nemá brát riskantní cestu, bezpečnou ano`);
    ok(b.ms1 - b.ms0 > b.len + 15, `${b.name}: cesta má být kratší než úsek hlavní trati, který nahrazuje (${b.len.toFixed(0)} m místo ${(b.ms1 - b.ms0).toFixed(0)} m)`);
    // začátek a konec leží na hlavní trati, uprostřed je povrch cesty; vedle riskantní cesty je jezero
    for (const i of [0, b.n - 1]) { TR.ground(b.px[i], b.py[i] + 0.4, b.pz[i], T.stepUp, q); ok(q.rib === 0 || q.rib === b.id, `${b.name}: konec cesty neleží na silnici`); ok(Math.abs(q.y - b.py[i]) < 0.3, `${b.name}: schod na napojení (${(q.y - b.py[i]).toFixed(2)} m)`); }
    let lake = 0;
    for (let i = 8; i < b.n - 8; i++) {
      if (b.gap[i] || b.gap[i - 1]) continue;   // mezera (skok) povrch nemá, viz testy skoků
      TR.ground(b.px[i], b.py[i] + 0.4, b.pz[i], T.stepUp, q); ok(q.rib === b.id || q.rib === 0 || (q.rib > 0 && TR.ribs[q.rib].ramp), `${b.name}: vzorek ${i} neleží na cestě`);
      for (const side of [-1, 1]) { TR.ground(b.px[i] + b.rx[i] * side * (b.hw[i] + 9), 1e3, b.pz[i] + b.rz[i] * side * (b.hw[i] + 9), 0, q); if (q.rib < 0 && q.y < TR.lakeY) lake++; }
    }
    if (risky) ok(lake >= 5, `${b.name}: vedle riskantní cesty má být jezero (${lake} vzorků)`);
  }
});

test('souběžné cesty: riskantní zkratka dá jezdci velký zisk, bezpečná malý; protisměr se na nich nehlásí', () => {
  const gain = {};
  for (const name of [...RISKY, ...SAFE]) {
    let g = 0;
    for (const seed of [1, 2, 3]) {
      const a = branchRun(name, true, seed), b = branchRun(name, false, seed);
      ok(a.t === a.t && b.t === b.t, `${name}: jezdec úsek nedojel`);
      ok(a.on > 1.5 && b.on < 1.6, `${name}: jezdec má jet po cestě, jen když ji zvolí (${a.on.toFixed(1)} s a ${b.on.toFixed(1)} s)`);
      ok(a.fell === 0 && a.wrong === 0, `${name}: jezdec spadl (${a.fell}×) nebo se hlásil protisměr (${a.wrong} kroků)`);
      g += (b.t - a.t) / 3;
    }
    gain[name] = g;
  }
  const txt = Object.entries(gain).map(([n, g]) => `${n} ${g.toFixed(1)} s`).join(', ');
  for (const n of RISKY) between(gain[n], 1.7, 6, `zisk riskantní cesty ${n} (${txt})`);
  for (const n of SAFE) between(gain[n], 0.4, 2.2, `zisk bezpečné cesty ${n} (${txt})`);
  // od verze 0.5.3 (zatáčky nejdou naplno) dává lávka počítačovému jezdci skoro tolik co riskantní cesty; viz docs/PLAN.md
  ok(Math.min(...RISKY.map((n) => gain[n])) > Math.max(...SAFE.map((n) => gain[n])) - 0.25, 'riskantní cesta nemá dát méně než bezpečná: ' + txt);
  const mean = (a) => a.reduce((s, n) => s + gain[n], 0) / a.length;
  ok(mean(RISKY) > mean(SAFE) + 0.5, 'riskantní cesty mají dát v průměru znatelně víc než bezpečné: ' + txt);
});

test('souběžné cesty: pád z průsmyku do jezírka vrací auto na hlavní trať a stojí víc, než zkratka dává', () => {
  const w = raceWorld(1, 1, { ai: 0 }), k = w.karts[0], TR = w.track, b = TR.branches.find((r) => r.name === 'prusmyk'), q = {};
  for (let i = 0; i < COUNTDOWN / STEP + 2; i++) w.step();
  // auto stojí na průsmyku čelem k jezírku a rozjede se z cesty ven
  let i = 0, side = 0;
  for (let j = 10; j < b.n - 10 && !side; j++) for (const sd of [-1, 1]) { TR.ground(b.px[j] + b.rx[j] * sd * (b.hw[j] + 9), 1e3, b.pz[j] + b.rz[j] * sd * (b.hw[j] + 9), 0, q); if (q.y < TR.lakeY) { i = j; side = sd; } }
  ok(side, 'vedle průsmyku nenašel test jezírko');
  const ms = b.ms0 + b.s[i] / b.len * (b.ms1 - b.ms0);
  Object.assign(k, { x: b.px[i], y: b.py[i], z: b.pz[i], yaw: Math.atan2(b.rx[i] * side, b.rz[i] * side), vx: 0, vy: 0, vz: 0, ground: true, prog: ms }); k.dist = ms;
  let t = 0; for (; t < 6 && k.resT <= 0; t += STEP) { w.ctl[0].gas = 1; w.step(); }
  ok(k.resT > 0 && t < 5, 'auto mělo spadnout do jezírka a vrátit se na trať');
  TR.ground(k.x, k.y + 0.5, k.z, T.stepUp, q);
  ok(q.rib === 0 && Math.abs(k.prog - ms) < 25 && Math.abs(k.dist - ms) < 25, `auto se má vrátit na hlavní trať v místě, které průsmyku odpovídá (s = ${k.prog.toFixed(0)}, čekáno ${ms.toFixed(0)})`);
  // mimo silnici vedle souběžné cesty se poloha na trati počítá podle ní
  const j = b.n >> 1, x = b.px[j] + b.rx[j] * (b.hw[j] + 4), z = b.pz[j] + b.rz[j] * (b.hw[j] + 4), mj = b.ms0 + b.s[j] / b.len * (b.ms1 - b.ms0);
  near(TR.mainS(x, z, mj - 10), mj, 'poloha vedle průsmyku', 6);
});

test('souběžné cesty: zrychlovací pás na cestě zrychlí auto, pásy u hrany srázu jsou mimo stopu soupeřů', () => {
  // okruh sám pás na cestě nemá (lávka by pak dávala příliš), zkouší se na okruhu s pásem přidaným na lávku
  const def = { ...zkusebni, objects: [...zkusebni.objects, { t: 'boost', rib: 'lavka', s: 70, d: -1.5, w: 3.4 }] };
  const w = new World(def, 1), k = w.karts[0], TR = w.track, b = TR.branches.find((r) => r.name === 'lavka'), A = {};
  const pads = TR.pads.filter((p) => p.rib === b.id); ok(pads.length === 1, 'přidaný pás má ležet na lávce');
  b.at(pads[0].s0 - 12, pads[0].d, A);
  Object.assign(k, { x: A.x, y: A.y, z: A.z, yaw: A.yaw, vx: A.tx * 20, vz: A.tz * 20, ground: true, prog: b.ms0 + (pads[0].s0 - 12) / b.len * (b.ms1 - b.ms0) });
  let boost = 0; for (let i = 0; i < 1.2 / STEP; i++) { w.ctl[0].gas = 1; w.step(); boost = Math.max(boost, k.boostT); }
  ok(boost > 0.5 && k.rib === b.id, `pás na lávce má dát zrychlení (${boost.toFixed(2)} s, pás ${k.rib})`);
  ok(TR.onPad(pads[0].s0 + 1, pads[0].d, b.id) && !TR.onPad(pads[0].s0 + 1, pads[0].d), 'pás patří lávce, ne hlavní trati');
  const m = TR.main, edge = TR.pads.filter((p) => p.rib === 0 && m.drop[m.index(p.s0)]);
  ok(edge.length >= 2, 'na hlavní trati mají být pásy u hrany srázu');
  for (const p of edge) { const hw = m.hw[m.index(p.s0)]; ok(Math.abs(p.d) + p.hw <= hw && Math.abs(p.d) - p.hw > hw - 4.5 + T.radius, `pás na s = ${p.s0} má ležet u hrany, mimo stopu soupeřů`); }
});

// ---------- skoky na riskantních cestách: mezera v pásu a plachtění přes propast ----------
// auto na cestě name, dist metrů před její rampou, v ose a s rychlostí v
function onBranch(name, dist, v, cls = 1) {
  const w = new World(zkusebni, 1, T, cls), k = w.karts[0], TR = w.track, b = TR.branches.find((r) => r.name === name), A = {};
  const g0 = b.s[b.gap.indexOf(1)], s = g0 - dist;   // rampa končí na hraně mezery
  b.at(s, 0, A);
  Object.assign(k, { x: A.x, y: A.y, z: A.z, yaw: A.yaw, vx: A.tx * v, vz: A.tz * v, vf: v, ground: true, rib: b.id, prog: b.ms0 + s / b.len * (b.ms1 - b.ms0) });
  return { w, k, TR, b, g0 };
}
// jede do dopadu nebo návratu na trať; ctl(k, t) nastaví ovládání. Vrací dolet, dobu letu, největší klesání a zda auto plachtilo.
function jump(o, ctl, secs = 8) {
  const { w, k } = o, c = w.ctl[0]; let x0 = 0, z0 = 0, t0 = -1, air = 0, sink = 0, glide = false, fell = false, far = 0;
  for (let t = 0; t < secs; t += STEP) {
    c.gas = 1; c.brake = 0; c.steer = 0; if (ctl) ctl(c, k, t0 < 0 ? -1 : t - t0);
    const g = k.ground; w.step();
    if (k.resT > 0) { fell = true; break; }
    if (g && !k.ground && t0 < 0) { t0 = t; x0 = k.x; z0 = k.z; }
    if (t0 >= 0 && !k.ground) { air += STEP; far = Math.hypot(k.x - x0, k.z - z0); glide = glide || k.glide; if (air > 1) sink = Math.max(sink, -k.vy / Math.hypot(k.vx, k.vz)); }
    if (t0 >= 0 && k.ground && air > 0.2) break;
  }
  return { far, air, sink, glide, fell };
}

test('skoky: mezera v pásu nemá povrch, rampy stojí na cestách a plachtící rampa je před propastí', () => {
  const TR = new Track(zkusebni), q = {};
  for (const name of RISKY) {
    const b = TR.branches.find((r) => r.name === name), i0 = b.gap.indexOf(1), i1 = Math.min(b.gap.lastIndexOf(1), b.segs - 1), mid = i0 + Math.min(8, (i1 - i0 + 1) >> 1);
    ok(i0 > 0, `${name}: cesta má mít mezeru`);
    TR.ground(b.px[mid], b.py[mid] + 0.4, b.pz[mid], T.stepUp, q);
    ok(q.rib < 0 && q.y < TR.lakeY, `${name}: pod mezerou má být jezero (pás ${q.rib}, výška ${q.y.toFixed(1)})`);
    TR.ground(b.px[i0 - 1], b.py[i0 - 1] + 2.5, b.pz[i0 - 1], T.stepUp, q);
    const ramp = TR.ribs[q.rib];
    ok(ramp && ramp.ramp, `${name}: před mezerou má stát rampa`);
    ok(ramp.glide === (name === 'prusmyk'), `${name}: plachtí se jen z rampy průsmyku`);
    const gapLen = b.s[i1 + 1] - b.s[i0];
    ok(name === 'prusmyk' ? gapLen > 40 : gapLen > 6 && gapLen < 12, `${name}: délka mezery ${gapLen.toFixed(0)} m`);
  }
  ok(TR.ribs.filter((r) => r.ramp && r.glide).length === 1 && TR.ribs.filter((r) => r.ramp).length === 4, 'okruh má mít čtyři rampy, z toho jednu plachtící');
});

test('skoky: mezeru na šlehačce přeskočí jen rozjeté auto, pomalé spadne do jezírka', () => {
  const fast = onBranch('slehacka', 14, 21, 0), a = jump(fast);
  ok(!a.fell && !a.glide && fast.k.ground && fast.k.rib === fast.b.id, `rozjeté auto má mezeru přeskočit a dopadnout na cestu (pás ${fast.k.rib})`);
  between(a.far, 8.5, 16, 'délka skoku v dětské třídě');
  const top = onBranch('slehacka', 14, 38, 3), c = jump(top);
  // dopad do společného úseku na konci cesty (srovnaného s hlavní tratí, pás 0) je také dopad na cestu
  const onPath = (o) => { const b = o.b; for (let i = 0; i < b.n; i++) if (Math.hypot(b.px[i] - o.k.x, b.pz[i] - o.k.z) < b.hw[i]) return true; return false; };
  ok(!c.fell && top.k.ground && (top.k.rib === top.b.id || (top.k.rib === 0 && onPath(top))), `v závodní třídě má auto po skoku dopadnout ještě na cestu (pás ${top.k.rib})`);
  const slow = onBranch('slehacka', 14, 16, 0), b = jump(slow, (c) => { c.gas = 0; });
  ok(b.fell, 'pomalé auto má spadnout do mezery a vrátit se na trať');
  slow.TR.ground(slow.k.x, slow.k.y + 0.5, slow.k.z, T.stepUp, {}); ok(slow.k.rib === 0, 'po pádu stojí auto na hlavní trati');
});

test('plachtění: z rampy průsmyku auto přeletí propast na hlavní trať, dolet nezávisí na třídě', () => {
  const far = [];
  for (const cls of [0, 3]) {
    const o = onBranch('prusmyk', 16, 20 * CLASSES[cls].speed, cls), r = jump(o);
    ok(r.glide && !r.fell, `třída ${cls}: auto má plachtit a propast přeletět`);
    ok(o.k.ground && o.k.rib === 0 && !o.k.glide, `třída ${cls}: přistání na hlavní trati (pás ${o.k.rib})`);
    between(r.sink, 1 / T.glideRatio - 0.01, 1 / T.glideRatio + 0.01, `třída ${cls}: sklon klouzavého letu`);
    far.push(r.far);
  }
  between(far[0], 50, 66, 'dolet plachtění (m)');
  // v dráze letu nestojí stromy
  const o = onBranch('prusmyk', 16, 20), tree = propId('tree');
  for (const p of o.w.props.list) if (p.kind === tree) for (let i = 0; i < o.b.n; i++) if (o.b.gap[i]) ok(Math.hypot(p.x - o.b.px[i], p.z - o.b.pz[i]) > 7, `strom v dráze letu (${p.x.toFixed(0)}, ${p.z.toFixed(0)})`);
  near(far[1], far[0], 'dolet v závodní a dětské třídě', 3);
  // obyčejný skok ze stejné rampy by nestačil: bez plachtění auto spadne do propasti
  const TG = { ...T, glideMin: 1e9 }, w = new World(zkusebni, 1, TG, 1), k = w.karts[0], b = w.track.branches.find((r) => r.name === 'prusmyk'), A = {}, s = b.s[b.gap.indexOf(1)] - 16;
  b.at(s, 0, A); Object.assign(k, { x: A.x, y: A.y, z: A.z, yaw: A.yaw, vx: A.tx * 25, vz: A.tz * 25, vf: 25, ground: true, rib: b.id, prog: b.ms0 + s / b.len * (b.ms1 - b.ms0) });
  const plain = jump({ w, k });
  ok(!plain.glide && plain.fell && plain.far < 40, `bez plachtění má auto spadnout do propasti (dolet ${plain.far.toFixed(0)} m)`);
});

test('plachtění: auto se za letu řídí, brzda znamená strmé klesání, pomalé auto neplachtí', () => {
  // řízení: rychlost se stáčí s autem
  const o = onBranch('prusmyk', 16, 25), h = []; jump(o, (c, k, t) => { if (t >= 0) { c.steer = 1; h.push(Math.atan2(k.vx, k.vz)); } }, 1.6);
  const turned = angDiff(h[h.length - 1], h[10]);
  ok(turned > 0.5, `při řízení doprava se má směr letu stočit doprava (${turned.toFixed(2)} rad)`);
  // brzda: auto klesá strmě a dopadne o hodně dřív (na břeh před hlavní tratí)
  const d = onBranch('prusmyk', 16, 25), r = jump(d, (c, k, t) => { if (t >= 0) c.brake = 1; });
  ok(r.glide && r.far < 45, `s brzdou má auto doletět o hodně blíž (dolet ${r.far.toFixed(0)} m)`);
  between(r.sink, 0.75 * T.glideDive / T.glideRatio, T.glideDive / T.glideRatio + 0.01, 'sklon letu s brzdou');
  // pomalé auto se z rampy jen překulí a spadne pod ni
  const s = onBranch('prusmyk', 3, T.glideMin - 3), q = jump(s);
  ok(!q.glide && q.air > 0 && q.far < 15, `pomalé auto nemá plachtit (dolet ${q.far.toFixed(0)} m)`);
});

test('skoky: počítačoví jezdci zvládnou oba skoky ve všech třídách', () => {
  for (const name of RISKY) for (let cls = 0; cls < CLASSES.length; cls++) {
    const a = branchRun(name, true, 4, cls);
    ok(a.t === a.t && a.fell === 0, `${name}, třída ${cls}: jezdec spadl (${a.fell}×) nebo úsek nedojel`);
  }
});

// ---------- zatáčení ve vyšších třídách: naplno jen smykem nebo s přibrzděním ----------
// poloměr ustáleného oblouku (m) při plném řízení na rovině: bez smyku, nebo smykem
function circleRadius(cls, drift) {
  const w = flatWorld({point:{w:400}}), k = w.karts[0], c = w.ctl[0]; k.spd = CLASSES[cls].speed; k.acc = CLASSES[cls].accel;
  run(w, 6, () => { c.gas = 1; });
  run(w, 0.6, () => { c.gas = 1; c.steer = 1; c.drift = drift; });
  const y0 = k.yaw; let t = 0, dist = 0;
  for (; t < 3; t += STEP) { c.gas = 1; c.steer = 1; c.drift = drift; w.step(); dist += speed(k) * STEP; }
  return dist / Math.abs(k.yaw - y0);
}

test('zatáčení: do rychlosti dětské třídy beze změny, nad ní slábne a oblouk bez smyku se prodlužuje', () => {
  near(turnRate(T, T.vMax), T.turnHigh, 'zatáčení v rychlosti dětské třídy', 1e-9);
  near(turnRate(T, 0), T.turnLow, 'zatáčení v pomalé jízdě', 1e-9);
  let prev = 0;
  for (const [cls, C] of CLASSES.entries()) {
    const plain = circleRadius(cls, false), slide = circleRadius(cls, true);
    between(plain, cls ? prev * 1.3 : 18, cls ? prev * 1.75 : 21, C.name + ' – poloměr bez smyku (m)');
    between(slide / plain, 0.42, 0.8, C.name + ' – poměr poloměrů se smykem a bez něj');
    prev = plain;
  }
});

test('zatáčení: nájezd, práce s páčkou a přibrzdění v závodní třídě', () => {
  function turn(drift, steer = 1, brake = false) {
    const w = flatWorld({point:{w:120}}), k = w.karts[0], C = CLASSES[3];
    k.spd = C.speed; k.acc = C.accel; k.vz = k.vf = T.vMax * k.spd;
    let entry;
    run(w, 1, (_, c, t) => {
      if (entry === undefined && t >= 0.1) entry = -k.yaw;
      c.gas = 1; c.drift = drift; c.steer = t < 0.2 ? 1 : steer;
      c.brake = brake && t >= 0.3 && t < 0.5 ? 1 : 0;
    });
    return {entry, angle: Math.atan2(-k.vx, k.vz) * 180 / Math.PI, v: speed(k), charge: k.charge};
  }
  const plain = turn(false), full = turn(true), soft = turn(true, 0.73), wide = turn(true, -1), brake = turn(true, 1, true);
  between(plain.angle, 29, 36, 'běžná změna směru za sekundu');
  between(full.angle, 45, 52, 'změna směru smykem za sekundu');
  ok(full.entry < plain.entry * 1.45, 'smyk na začátku cukne');
  ok(soft.v > full.v + 1 && soft.charge > full.charge && soft.angle < full.angle, 'plynulá stopa musí šetřit rychlost a lépe nabíjet');
  ok(wide.angle < plain.angle && wide.charge < T.mt1, 'kontra otevře oblouk bez turba');
  ok(brake.angle > full.angle + 3 && brake.v < full.v - 3 && brake.charge < full.charge, 'brzdou lze utáhnout smyk za cenu rychlosti');
});

test('zatáčení: brzda ukončí zrychlení', () => {
  const w = flatWorld(), k = w.karts[0], c = w.ctl[0];
  run(w, 3, () => { c.gas = 1; }); k.boostT = 1; w.step(); ok(k.boostT > 0.9, 'zrychlení běží');
  c.brake = 1; w.step(); ok(k.boostT === 0, 'brzda má zrychlení ukončit');
});

test('návrat na trať: auto se vrací tam, kde naposledy stálo na silnici, ne dopředu', () => {
  const w = raceWorld(1, 1, { ai: 0 }), k = w.karts[0], TR = w.track;
  for (let i = 0; i < COUNTDOWN / STEP + 2; i++) w.step();
  place(k, TR, 500); k.dist = 500; w.step(); near(k.safe, 500, 'poslední místo na silnici', 1);
  k.prog = 560; k.dist = 560;   // auto mezitím doletělo nebo dojelo terénem o 60 m dál
  rescue(k, TR, T); near(k.prog, 500, 'po návratu stojí tam, kde silnici opustilo', 1); near(k.dist, 500, 'ujetá vzdálenost se vrací s ním', 1);
});

// ---------- více hráčů ----------
test('rozdělení obrazovky: výřezy pokrývají okno bez překryvu a zorný úhel se přizpůsobí poměru stran', () => {
  for (const [n, mode, area] of [[1, 'side', 1], [2, 'side', 1], [2, 'stack', 1], [3, 'side', 0.75], [4, 'side', 1]]) {
    const R = splitRects(n, mode); ok(R.length === n, `počet výřezů pro ${n} hráče`);
    near(R.reduce((a, r) => a + r.w * r.h, 0), area, `plocha výřezů pro ${n} hráče (${mode})`, 1e-9);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) ok(R[i].x + R[i].w <= R[j].x + 1e-9 || R[j].x + R[j].w <= R[i].x + 1e-9 || R[i].y + R[i].h <= R[j].y + 1e-9 || R[j].y + R[j].h <= R[i].y + 1e-9, `výřezy ${i} a ${j} se nemají překrývat`);
  }
  near(splitRects(2, 'side')[1].x, 0.5, 'druhý hráč vedle sebe je vpravo'); near(splitRects(2, 'stack')[1].y, 0.5, 'druhý hráč nad sebou je dole');
  near(fitFov(62, 1.6), 62, 'běžný poměr stran úhel nemění', 1e-9);
  ok(fitFov(62, 0.8) > 80 && fitFov(62, 0.8) <= 95, 'úzký výřez má větší svislý úhel'); ok(fitFov(62, 3.2) < 52, 'široký výřez má menší svislý úhel');
});

test('více hráčů: první auta řídí hráči, každý svými vstupy, a záznam závodu dvou hráčů se přehraje stejně', () => {
  const mk = (replay) => new World(zkusebni, 6, T, 1, { race: true, laps: 1, ai: 4, seed: 7, record: !replay, replay });
  const w = mk(null); ok(w.humans === 2, 'počet hráčů'); ok(!w.auto[0] && !w.auto[1] && w.auto[2], 'hráči jsou první dvě auta');
  ok(w.karts[0].dist <= w.karts[1].dist && w.karts[1].dist < w.karts[2].dist, 'hráči stojí na roštu za soupeři');
  const n = Math.round((COUNTDOWN + 6) / STEP);
  for (let i = 0; i < n; i++) { w.ctl[1].gas = 1; w.ctl[1].steer = i % 240 < 120 ? 0.2 : -0.2; w.step(); }
  ok(speed(w.karts[0]) < 0.5, 'hráč bez vstupu stojí'); ok(speed(w.karts[1]) > 10, 'hráč s plynem jede');
  const r = mk(w.rec); for (let i = 0; i < n; i++) r.step();
  for (let i = 0; i < 6; i++) { near(r.karts[i].x, w.karts[i].x, `záznam: poloha x auta ${i}`, 1e-9); near(r.karts[i].z, w.karts[i].z, `záznam: poloha z auta ${i}`, 1e-9); }
});

test('jezdci: hráč má vybraného jezdce, soupeři zbylé; nabídka v nastavení odpovídá jezdcům', () => {
  const w = new World(zkusebni, 8, T, 1, { race: true, ai: 7, drivers: [5, 0, 1, 2, 3, 4, 6, 7] });
  ok(w.karts[0].name === 'liška' && w.karts[0].look === 5, 'hráč jede za lišku'); ok(new Set(w.karts.map((k) => k.look)).size === 8, 'každý jezdec jede jen jednou');
  ok(new World(zkusebni, 3).karts.every((k, i) => k.look === i), 'bez výběru má auto i jezdce i');
  const duo=new World(zkusebni,2,T,2,{drivers:[9,10],cars:[7,8]});
  const [panda,dragon]=duo.karts;
  ok(panda.name==='panda červená' && dragon.name==='dráček','noví jezdci');
  ok(panda.spec.turn>dragon.spec.turn && panda.spec.mass<dragon.spec.mass,'lehčí Pistácie a těžší žralok');
  const gt = new World(zkusebni, 1, T, 2, {drivers:[8], cars:[6]});
  ok(gt.karts[0].name === 'mýval' && gt.karts[0].spec.mass > 1, 'volba mývala a Karamelu GT');
  ok(SCHEMA.find((s) => s.key === 'drv').names.join() === DRIVERS.join(), 'nabídka jezdců v nastavení');
});

test('dynamické rozlišení: při pomalém běhu klesá, při plynulém se vrací a po neúspěšném zvýšení počká', () => {
  const d = new DynRes(); for (let i = 0; i < 20; i++) d.update(60, 0.5); near(d.k, 1, 'plynulý běh měřítko nemění');
  d.update(45, 0.5); near(d.k, 0.95, 'mírný pokles snímků'); d.update(20, 0.5); near(d.k, 0.8, 'velký pokles snímků');
  for (let i = 0; i < 40; i++) d.update(20, 0.5); near(d.k, 0.5, 'měřítko má dolní mez');
  for (let i = 0; i < 7; i++) d.update(60, 0.5); near(d.k, 0.5, 'před uplynutím čtyř sekund se nezvyšuje'); d.update(60, 0.5); near(d.k, 0.55, 'po čtyřech sekundách plynulého běhu se zvýší');
  d.update(40, 0.5); near(d.k, 0.5, 'zvýšení způsobilo pokles');
  for (let i = 0; i < 40; i++) d.update(60, 0.5); near(d.k, 0.5, 'po neúspěšném zvýšení se půl minuty nezvyšuje');
  for (let i = 0; i < 30; i++) d.update(60, 0.5); ok(d.k > 0.5, 'po půl minutě to zkusí znovu');
});

// ---------- předměty ----------
// svět se závodem po odpočtu: n aut, řídí je test (ai = 0), předměty zapnuté
function itemWorld(n = 2, opts = {}) {
  const w = new World(zkusebni, n, T, 1, { race: true, laps: 3, ai: 0, seed: 5, items: 2, ...opts });
  for (let i = 0; i < COUNTDOWN / STEP + 2; i++) w.step();
  return w;
}
const stepN = (w, secs, each) => { for (let i = 0, n = Math.round(secs / STEP); i < n; i++) { if (each) each(i); w.step(); } };

test('předměty: losování dává v čele hlavně obranu, vzadu hlavně zrychlení a střelu', () => {
  const count = (g) => { const c = Array(ITEM.length).fill(0); for (let i = 0; i < 2000; i++) c[pickItem((i + 0.5) / 2000, g)]++; return c; };
  const front = count(0), back = count(1);
  ok(ITEM.length === 10 && front[0] === 0 && back[0] === 0 && front.slice(1,9).every((n,i)=>n>0 && back[i+1]>0) && back[9]>0 && front[9]===0 && count(.4)[9]===0, 'všech devět předmětů lze získat, sirup jen vzadu');
  ok(front[2] + front[4] + front[7] > 1050 && front[1] < 500, 'v čele převažují obranné předměty: ' + front.join(','));
  ok(back[1] + back[3] + back[6] + back[9] > 1150 && back[1] > back[2] * 3, 'vzadu převažují turba, klubíčko a sirup: ' + back.join(','));
  ok(new World(zkusebni, 2).items.boxes.length === 0 && FREQ[0] === 0, 'bez nastavení četnosti na trati krabice nejsou');
});

test('předměty: auto sebere krabici, po losování drží předmět a krabice se obnoví', () => {
  const w = itemWorld(1), k = w.karts[0], I = w.items;
  ok(I.boxes.length === 16, 'čtyři řady po čtyřech krabicích: ' + I.boxes.length);
  const b = I.boxes[1];
  // auto postavené 12 m před krabici jede rovně na ni
  place(k, w.track, 235 - 12, 0); k.x = b.x - Math.sin(k.yaw) * 12; k.z = b.z - Math.cos(k.yaw) * 12;
  let got = -1; stepN(w, 2.5, (i) => { w.ctl[0].gas = 1; if (got < 0 && k.itemT > 0) got = i; });
  ok(got >= 0 && b.t > 0, 'krabice byla sebrána a zmizela'); ok(I.stat.picked === 1, 'sebrána jedna krabice');
  stepN(w, ROLL); ok(k.item >= 1 && k.item < ITEM.length && !(k.itemT > 0), 'po losování auto drží předmět: ' + k.item);
  ok(b.t <= 0, 'krabice se po dvou sekundách obnovila');
  // auto s předmětem další krabici nesebere
  const t0 = I.stat.picked; k.x = b.x; k.z = b.z; k.y = b.y; w.step(); ok(I.stat.picked === t0 && b.t <= 0, 'auto s předmětem krabici nechá');
});

test('předměty: bonbón zrychlí, štít vydrží jeden zásah, použití je na stisk', () => {
  const w = itemWorld(1), k = w.karts[0], c = w.ctl[0];
  k.item = 1; c.item = true; w.step(); ok(k.item === 0 && k.boostT > 1.4, 'bonbón dal zrychlení');
  k.item = 1; w.step(); ok(k.item === 1, 'držené tlačítko druhý předmět nepoužije'); c.item = false; w.step(); c.item = true; w.step(); ok(k.item === 0, 'nový stisk ano');
  c.item = false; w.step(); k.item = 4; c.item = true; w.step(); between(k.shield, SHIELD - 0.1, SHIELD, 'štít běží');
  ok(!w.items.hit(k) && k.shield === 0 && !(k.spinT > 0) && w.items.stat.blocked === 1, 'štít zásah pohltil a zmizel');
  k.safeT = 0; k.vx = 20; ok(w.items.hit(k) && k.spinT > 0 && k.vx < 9, 'bez štítu zásah auto roztočí a zpomalí');
  ok(!w.items.hit(k) && k.hits === 1, 'roztočené auto je nezranitelné');
  c.gas = 1; c.steer = 1; w.step(); ok(c.gas === 0 && c.steer === 0, 'roztočené auto neřídí a nepřidává');
  stepN(w, SPIN + SAFE_T + 0.1); ok(!(k.spinT > 0) && !(k.safeT > 0), 'po chvíli je auto zase zranitelné');
});

test('předměty: šlehačka za autem zastaví pronásledovatele, klubíčko zasáhne auto vpředu a při pohledu dozadu letí vzad', () => {
  // dvě auta za sebou na rovince pod mostem
  const mk = () => { const w = itemWorld(2), [a, b] = w.karts; place(a, w.track, 1420, 0); place(b, w.track, 1400, 0); a.dist = 1420; b.dist = 1400; return w; };
  let w = mk(), [a, b] = w.karts;
  a.item = 2; w.ctl[0].item = true; w.step(); ok(w.items.ents.length === 1 && w.items.ents[0].type === 'pud', 'šlehačka leží na trati');
  const e = w.items.ents[0]; ok(Math.hypot(e.x - a.x, e.z - a.z) > 2 && (e.x - a.x) * Math.sin(a.yaw) + (e.z - a.z) * Math.cos(a.yaw) < 0, 'leží za autem');
  stepN(w, 4, () => { w.ctl[1].gas = 1; }); ok(b.hits === 1 && w.items.ents.length === 0 && a.hits === 0, 'pronásledovatel do ní najel a šlehačka zmizela');
  w = mk(); [a, b] = w.karts;
  b.item = 3; w.ctl[1].item = true; w.step(); const ball = w.items.ents[0]; ok(ball.type === 'ball' && ball.sp >= 28, 'klubíčko letí');
  stepN(w, 1.5); ok(a.hits === 1 && b.hits === 0 && w.items.ents.length === 0, 'klubíčko zasáhlo auto vpředu');
  w = mk(); [a, b] = w.karts;
  a.item = 3; w.ctl[0].item = true; w.ctl[0].back = true; w.step(); stepN(w, 2); ok(b.hits === 1 && a.hits === 0, 'při pohledu dozadu letí klubíčko vzad');
  // klubíčko bez cíle po čase zmizí
  w = mk(); [a, b] = w.karts; a.item = 3; w.ctl[0].item = true; w.step(); stepN(w, 11); ok(w.items.ents.length === 0, 'klubíčko má omezenou životnost');
  // klubíčko zatáčí za autem, které není přímo před ním
  w = mk(); [a, b] = w.karts; place(a, w.track, 1440, 4.5); a.dist = 1440; b.item = 3; w.ctl[1].item = true; w.step(); stepN(w, 2.5); ok(a.hits === 1 && b.hits === 0, 'klubíčko si najde auto stranou');
  // lízátko v ruce zachytí zásah samo; aktivní štít roztočí soupeře, kterého se auto dotkne
  w = mk(); [a, b] = w.karts; a.item = 4; ok(!w.items.hit(a) && a.item === 0 && !(a.spinT > 0), 'lízátko v ruce zásah zachytilo a je pryč');
  w = mk(); [a, b] = w.karts; place(b, w.track, 1418.4, 1); b.item = 4; w.ctl[1].item = true; w.step(); stepN(w, 0.2); ok(a.hits === 1 && b.hits === 0 && b.shield === 0, 'náraz štítem roztočil soupeře a štít skončil');
});

test('předměty: závod s předměty se ze záznamu přehraje stejně', () => {
  const mk = (replay) => new World(zkusebni, 6, T, 1, { race: true, laps: 1, ai: 5, seed: 9, items: 3, record: !replay, replay });
  const w = mk(null), n = Math.round((COUNTDOWN + 40) / STEP);
  for (let i = 0; i < n; i++) { const c = w.ctl[0]; c.gas = 1; c.steer = Math.sin(i / 300) * 0.1; c.item = i % 240 < 20; c.back = i % 1000 < 300; if (i > 600) autoDriveLite(w); w.step(); }
  const r = mk(w.rec); for (let i = 0; i < n; i++) r.step();
  ok(w.items.stat.used > 0, 'v závodě se použil aspoň jeden předmět: ' + JSON.stringify(w.items.stat));
  ok(JSON.stringify(r.items.stat) === JSON.stringify(w.items.stat), 'stejné počty sebrání, použití a zásahů');
  for (let i = 0; i < 6; i++) { near(r.karts[i].x, w.karts[i].x, `poloha x auta ${i}`, 1e-9); ok(r.karts[i].item === w.karts[i].item, `předmět auta ${i}`); }
});
// hráč v testu záznamu jede za bodem před sebou (jednoduché řízení, vstupy se zaznamenávají)
function autoDriveLite(w) {
  const k = w.karts[0], c = w.ctl[0], A = w.track.main.at(k.prog + 14, 0, {});
  c.steer = Math.max(-1, Math.min(1, -angDiff(k.yaw, Math.atan2(A.x - k.x, A.z - k.z)) * 2)); c.gas = 0.7;
}

test('předměty: závody počítačových jezdců s předměty doběhnou a nikdo není bezmocný', () => {
  let used = 0, hits = 0, worst = 0;
  for (let seed = 1; seed <= 2; seed++) {
    const w = new World(zkusebni, 8, T, 1, { race: true, laps: 2, ai: 8, skill: 0.55, seed, items: 2 });
    for (let i = 0; i < 120 * 300 && w.race.phase !== 'done'; i++) w.step();
    ok(w.race.phase === 'done', `závod ${seed} má doběhnout`);
    used += w.items.stat.used; hits += w.items.stat.hits; worst = Math.max(worst, ...w.karts.map((k) => k.hits));
  }
  ok(used >= 25, 'jezdci předměty používají: ' + used); ok(hits >= 2, 'předměty zasahují: ' + hits); ok(worst <= 6, 'nikdo nedostal víc než šest zásahů za závod: ' + worst);
});

test('předměty: počítačový jezdec šlehačku na trati objíždí, zdatnější spolehlivěji', () => {
  // šlehačka uprostřed volného úseku; jezdec k ní jede ve stejné stopě. seen = jezdec o pasti ví (má polohu na trati)
  const hits = (skill, seen) => {
    let n = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const w = new World(zkusebni, 1, T, 1, { race: true, laps: 3, ai: 1, skill, seed, items: 2 });
      for (let i = 0; i < COUNTDOWN / STEP + 2; i++) w.step();
      const k = w.karts[0], A = w.track.main.at(505, 0, {});
      w.items.ents.push({ id: seed * 7, s: seen ? 505 : NaN, d: 0, type: 'pud', x: A.x, y: A.y, z: A.z, vx: 0, vz: 0, sp: 0, life: 40, owner: 99, arm: 0, bounces: 0 });
      place(k, w.track, 440, 0); k.dist = 440; w.ai[0].lane = 0; w.ai[0].laneT = 99;
      for (let i = 0; i < 6 / STEP; i++) w.step();
      n += k.hits;
    }
    return n;
  };
  const blind = hits(0.9, false), good = hits(0.9, true), weak = hits(0.1, true);
  ok(blind >= 8, 'jezdec, který o pasti neví, do ní najede: ' + blind + ' z 10');
  ok(good <= 2, 'zdatný jezdec ji skoro vždy objede: najel ' + good + ' z 10');
  ok(weak > good && weak < blind, 'slabý jezdec si jí všimne jen někdy: najel ' + weak + ' z 10');
});

test('rybičky: každá přidá 1 % rychlosti, nejvýš deset, zásah a návrat na trať tři seberou', () => {
  const w = itemWorld(1, { fish: true }), k = w.karts[0], I = w.items;
  ok(I.fish.length >= 30 && new World(zkusebni, 1, T, 1, { items: 2 }).items.fish.length === 0, 'rybičky jsou na trati jen se zapnutou volbou: ' + I.fish.length);
  const f = I.fish[0]; k.x = f.x; k.y = f.y; k.z = f.z; w.step(); ok(k.fish === 1 && f.t > 0 && I.stat.fish === 1, 'rybička sebrána');
  place(k, w.track, 100, 0); stepN(w, FISH_BACK + 0.1); ok(f.t <= 0, 'rybička se obnovila');
  k.fish = FISH_MAX; k.x = f.x; k.y = f.y; k.z = f.z; w.step(); ok(k.fish === FISH_MAX && f.t <= 0, 'jedenáctou rybičku auto nesebere');
  k.fish = 2; k.fishT = 0; k.x += 50; for (let i = 0; i < 120 * 10 + 2; i++) w.step(); ok(k.fish === 1, 'sebraná rybička po 10 s zmizí: ' + k.fish); k.fish = FISH_MAX;
  I.hit(k); ok(k.fish === FISH_MAX - 3, 'zásah sebere tři rybičky'); k.fish = 2; rescue(k, w.track, T); ok(k.fish === 0, 'návrat na trať také, nejníž na nulu');
  // nejvyšší rychlost na rovině s deseti rybičkami je o desetinu vyšší
  const top = (fish) => { const v = flatWorld(), q = v.karts[0]; q.fish = fish; run(v, 14, (a, c) => { c.gas = 1; }); return speed(q); };
  near(top(10) / top(0), 1.1, 'poměr nejvyšších rychlostí', 0.01);
});

test('předměty: těsně před cílem posledního kola už auto zasáhnout nejde', () => {
  const w = itemWorld(1), k = w.karts[0], R = w.race, end = R.laps * w.track.len;
  k.dist = end - FINISH_SAFE - 5; ok(w.items.hit(k, R) && k.hits === 1, 'kus před chráněným úsekem zásah platí');
  k.safeT = 0; k.spinT = 0; k.dist = end - FINISH_SAFE + 5; ok(!w.items.hit(k, R) && k.hits === 1, 'v chráněném úseku ne');
  k.dist = end - w.track.len - 10; ok(w.items.hit(k, R), 'před koncem dřívějšího kola zásah platí');
});

test('asistence: automatický plyn jede sám a brzda ho přeruší; citlivé zatáčení zatáčí ve vysoké rychlosti víc', () => {
  const a = new World(zkusebni, 1, T, 1, { autoGas: [true] }), ka = a.karts[0]; run(a, 3, () => {});
  ok(speed(ka) > 8, 'auto se bez plynu rozjelo: ' + speed(ka).toFixed(1));
  run(a, 3, (k, c) => { c.brake = 1; }); ok(ka.vf < 1, 'brzda automatický plyn přeruší: ' + ka.vf.toFixed(1));
  const turn = (easy) => { const w = new World(zkusebni, 1, T, 3, { easyTurn: [easy] }), k = w.karts[0]; run(w, 5, (q, c) => { c.gas = 1; }); const y0 = k.yaw; run(w, 0.5, (q, c) => { c.gas = 1; c.steer = 1; }); return Math.abs(k.yaw - y0); };
  const e = turn(true), n = turn(false); ok(e > n * 1.2, `citlivé zatáčení otočí auto víc (${e.toFixed(2)} proti ${n.toFixed(2)} rad za půl sekundy)`);
});
test('asistent: auto se zapnutým asistentem z trati nevyjede, bez něj ano', () => {
  // z několika míst zkušebního okruhu (římsa, most, násep, rovinka) plný plyn a volant střídavě naplno do stran
  const drive = (assist, s0, cls) => {
    const w = new World(zkusebni, 1, T, cls, { assist: [assist] }), k = w.karts[0]; place(k, w.track, s0, 0);
    let off = 0, res0 = k.rescues | 0, far = 0;
    run(w, 25, (k, c, t) => { c.gas = 1; c.steer = Math.floor(t / 2.5) % 2 ? -1 : 1; }, (k) => { if (k.ground && k.rib < 0) off++; far = Math.max(far, k.resT > 0 ? 1 : 0); });
    return { off, res: far };
  };
  let offA = 0, resA = 0, offN = 0;
  for (const cls of [0, 2]) for (const s0 of [20, 190, 620, 880, 1300]) { const a = drive(true, s0, cls), b = drive(false, s0, cls); offA += a.off; resA += a.res; offN += b.off + b.res * 1000; }
  ok(offA === 0 && resA === 0, `s asistentem nemá auto stát mimo silnici ani se vracet na trať (kroků mimo ${offA}, návratů ${resA})`);
  ok(offN > 200, `bez asistenta má auto při stejném řízení z trati vyjet (${offN})`);
});

test('domy: do řady domů nejde vjet ani zezadu a žádný dům nestojí v jiné silnici', () => {
  const w = new World(zkusebni, 1, T, 1, {}), k = w.karts[0], r = w.track.main;
  const lat = (i) => (k.x - r.px[i]) * r.rx[i] + (k.z - r.pz[i]) * r.rz[i];
  let n = 0;
  for (const [h, side] of [[r.hL, -1], [r.hR, 1]]) for (let i = 0; i < r.segs; i++) {
    if (!h[i]) continue; n++;
    if (i % 9) continue;
    // auto stojí uprostřed půdorysu domu a míří k silnici: dům ho má vytlačit za zadní stěnu, ne pustit na silnici
    place(k, w.track, r.s[i] + 1, side * (r.hw[i] + 3)); k.vx = -r.rx[i] * side * 10; k.vz = -r.rz[i] * side * 10;
    run(w, 1.5, (k, c) => { c.gas = 0; });
    ok(Math.abs(lat(i)) > r.hw[i] + 5, `úsek ${i}, strana ${side}: auto má skončit za domem (${lat(i).toFixed(1)} m od osy, půlka šířky ${r.hw[i]})`);
  }
  ok(n > 100, `na zkušebním okruhu má stát řada domů (${n} úseků)`);
  const q = {};
  for (const [h, side] of [[r.hL, -1], [r.hR, 1]]) for (let i = 0; i < r.segs; i++) if (h[i]) for (const o of [1, 3, 5.5]) {
    const m = (r.hw[i] + o) * side; w.track.ground(r.px[i] + r.rx[i] * m, r.py[i] + 1, r.pz[i] + r.rz[i] * m, 0.5, q);
    ok(q.rib < 0, `půdorys domu nemá ležet na silnici (úsek ${i}, strana ${side}, ${o} m za okrajem, pás ${q.rib})`);
  }
});

test('dekorace: košíčky, zmrzliny, lízátka, kopečky a dorty jsou pevné, nestojí u silnice a rozmístění je stálé', () => {
  const w = new World(zkusebni, 1, T, 1, {}), k = w.karts[0], TR = w.track, items = TR.scenery.items, q = {};
  const kinds = {}; for (const o of items) kinds[o.k] = (kinds[o.k] || 0) + 1;
  ok(['cup', 'cone', 'lolly', 'mound', 'cake'].every((n) => kinds[n] > 50), 'v krajině mají stát všechny druhy: ' + JSON.stringify(kinds));
  ok(JSON.stringify(new World(zkusebni, 1, T, 1, {}).track.scenery.items.slice(0, 50)) === JSON.stringify(items.slice(0, 50)), 'rozmístění má být vždy stejné');
  for (const o of items) for (const [dx, dz] of [[0, 0], [o.r, 0], [-o.r, 0], [0, o.r], [0, -o.r]]) { TR.ground(o.x + dx, 1e3, o.z + dz, 0, q); if (q.rib >= 0) ok(false, `${o.k} stojí na silnici (${o.x.toFixed(0)}, ${o.z.toFixed(0)})`); }
  // náraz: auto jede plným plynem na kus každého druhu a neprojede jím
  for (const kind of ['cup', 'cone', 'lolly', 'mound', 'cake']) {
    const o = items.find((o) => o.k === kind && Math.abs(TR.terrainH(o.x, o.z - o.r - 6) - o.y) < 0.6 && !items.some((p) => p !== o && Math.hypot(p.x - o.x, p.z - (o.z - o.r - 3)) < p.r + 3.5) && !w.props.list.some((p) => Math.hypot(p.x - o.x, p.z - (o.z - o.r - 3)) < 5));
    ok(o, `nenašel jsem volně stojící kus druhu ${kind}`);
    Object.assign(k, { x: o.x + 0.05, y: TR.terrainH(o.x, o.z - o.r - 6), z: o.z - o.r - 6, yaw: 0, vx: 0, vy: 0, vz: 0, ground: true, resT: 0, prog: TR.mainS(o.x, o.z, 0) }); let min = 99;
    for (let i = 0; i < 3 / STEP; i++) { w.ctl[0].gas = 1; w.step(); min = Math.min(min, Math.hypot(k.x - o.x, k.z - o.z) - T.radius - o.r); }
    ok(min > -0.02 && min < 0.5, `${kind}: auto má narazit a neprojet (nejmenší odstup ${min.toFixed(2)} m)`);
  }
});

test('Cukrová hora: počítačoví jezdci dojedou, plachtění končí na přistávací dráze, asistent drží auto na trati', async () => {
  const hora = (await import('../tracks/cukrova-hora.js')).default;
  for (const cls of [0, 3]) {
    const w = new World(hora, 8, T, cls, { race: true, ai: 8, laps: 1, seed: 5 }); let glides = 0, was = w.karts.map(() => false);
    for (let i = 0; i < 200 / STEP && w.race.phase !== 'done'; i++) { w.step(); w.karts.forEach((k, j) => { if (k.glide && !was[j]) glides++; was[j] = k.glide; }); }
    const res = w.karts.reduce((a, k) => a + (k.rescues | 0), 0);
    ok(w.race.phase === 'done', `třída ${cls}: všech osm aut má dojet do cíle`);
    ok(glides >= 8, `třída ${cls}: každé auto má z vrcholu plachtit (${glides})`);
  }
  // hráč s asistentem: plný plyn a volant střídavě do stran po celé spirále
  const w = new World(hora, 1, T, 1, { assist: [true] }), k = w.karts[0]; let off = 0, res = 0;
  for (const s0 of [30, 300, 600, 900]) { place(k, w.track, s0, 0); run(w, 12, (k, c, t) => { c.gas = 1; c.steer = Math.floor(t / 2) % 2 ? -1 : 1; }, (k) => { if (k.ground && k.rib < 0) off++; if (k.resT > 0) res = 1; }); }
  ok(off === 0 && res === 0, `s asistentem nemá auto na spirále stát mimo silnici ani se vracet na trať (kroků mimo ${off}, návrat ${res})`);
});

// další tratě: počítačoví jezdci dojedou jedno kolo v nejpomalejší a nejrychlejší třídě, objekty a dekorace neleží v cestě
for (const id of ['piskotova-louka', 'cokoladovy-kanon', 'pernikove-mestecko', 'bonbonove-mesto', 'cukrova-vata', 'cokoladova-sopka', 'cokoladova-spirala']) test(`trať ${id}: počítačoví jezdci dojedou, dekorace nestojí na silnici, asistent drží auto na trati`, async () => {
  const def = (await import(`../tracks/${id}.js`)).default; ok(def.id === id && def.name, 'trať má mít id a jméno');
  for (const cls of [0, 3]) {
    const w = new World(def, 8, T, cls, { race: true, ai: 8, laps: 1, seed: 5 });
    for (let i = 0; i < 200 / STEP && w.race.phase !== 'done'; i++) w.step();
    const res = w.karts.reduce((a, k) => a + (k.rescues | 0), 0);
    ok(w.race.phase === 'done', `třída ${cls}: všech osm aut má dojet do cíle`);
    ok(res <= 4, `třída ${cls}: málo návratů na trať (${res})`);
  }
  const w = new World(def, 1, T, 1, { assist: [true] }), k = w.karts[0], q = {}; let off = 0;
  for (const o of w.track.scenery.items) { w.track.ground(o.x, 1e3, o.z, 0, q); if (q.rib >= 0) ok(false, `${o.k} stojí na silnici`); }
  run(w, 40, (k, c, t) => { c.gas = 1; c.steer = Math.floor(t / 2.5) % 2 ? -1 : 1; }, (k) => { if (k.ground && k.rib < 0) off++; });
  ok(off === 0, `s asistentem nemá auto stát mimo silnici (kroků mimo ${off})`);
});

test('srážka aut: auta se neprolínají (rozestup aspoň dva poloměry kartR)', async () => {
  const def = (await import('../tracks/zkusebni.js')).default, w = new World(def, 2, T, 1, {});
  place(w.karts[0], w.track, 20, 0); place(w.karts[1], w.track, 26, 0);
  let min = 99;
  for (let i = 0; i < 600; i++) { w.ctl[0].gas = 1; w.ctl[1].gas = 0; w.step(); min = Math.min(min, Math.hypot(w.karts[1].x - w.karts[0].x, w.karts[1].z - w.karts[0].z)); }
  ok(min > 2 * T.kartR - 0.25, 'nejmenší rozestup ' + min.toFixed(2) + ' m');
});

test('most: levá stopa přeskočí koblihu, pravá zůstane na zemi', () => {
  for (const d of [-4, 3]) {
    const w = new World(zkusebni, 1), k = w.karts[0], m = w.track.main;
    place(k, w.track, 610, d);
    const a = m.at(610, d, {});
    k.vx = 22*a.tx; k.vz = 22*a.tz; w.ctl[0].gas = 1;
    let height = null, airborne = false;
    for (let i=0; i<5/STEP && k.prog<677; i++) {
      w.step();
      if (!k.ground) airborne = true;
      if (height === null && k.prog >= 655) height = k.y - m.at(k.prog,0,{}).y;
    }
    ok(height !== null && (d < 0 ? height > 2.6 : !airborne), 'stopa ' + d + ', výška ' + height);
    ok(k.prog >= 677 && k.ground && k.rib === 0, 'návrat na most');
  }
});

test('Čokoládová spirála: dvě výškové úrovně, zkratka a tunel', async () => {
  const def = (await import('../tracks/cokoladova-spirala.js')).default;
  const t = new Track(def), m = t.main, q = {};
  for (const [x,z,lo,hi] of [[100,145,7,55],[180,65,19,67]]) {
    for (const y of [lo,hi]) {
      t.ground(x,y+.2,z,T.stepUp,q);
      ok(q.rib === 0 && Math.abs(q.y-y)<.2, 'chybné patro v ' + [x,y,z]);
    }
  }
  const b = t.branches.find(r => r.name === 'oplatka');
  ok(b.ms1-b.ms0 > b.len+40 && t.onPad(74,0,b.id), 'průjezdná zkratka se zrychlením');
  for (const r of [m,b]) for (let i=0;i<r.n;i++) {
    for (const d of [-.9,0,.9]) {
      const p=r.at(r.s[i],r.hw[i]*d,{});
      ok(t.terrainH(p.x,p.z)<p.y && p.y>t.lakeY, 'terén nebo hladina zasahuje do vozovky u '+r.s[i]);
    }
  }
  const entry=m.s[m.deco.indexOf(DECO.tunnel)], exit=m.s[m.deco.lastIndexOf(DECO.tunnel)+1];
  ok(exit-entry>120, 'délka galerie');
  for (let s=entry;s<exit;s+=2) {
    const i=m.index(s);
    ok(m.eL[i]===EDGE.wall && m.eR[i]===EDGE.wall, 'chybí stěna galerie u '+s);
  }
});

import { FORT, LIMIT, PINBALL, ARENAS, VILLAGE, BOWL, planOf } from '../js/sim/arena.js';
import { fortHeight as height } from '../js/sim/arenas.js';
import { Cup, CUPS } from '../js/sim/cup.js';

test('Grand Prix: všechny poháry mají tři tratě, body přibývají jen jednou',async()=>{
  for(let i=0;i<CUPS.length;i++){
    const cup=new Cup(i);
    ok(!cup.next());
    for(let n=0;n<3;n++){
      ok((await import('../tracks/'+cup.track+'.js')).default.id===cup.track);
      const race={phase:'race',order:n===1?[1,0,2]:[0,1,2]};
      cup.finish(race);ok(!cup.scored);
      race.phase='done';cup.finish(race);cup.finish(race);
      ok(cup.points[2]===10*(n+1));
      ok(cup.next()===(n<2));
    }
    ok(cup.final && cup.order[0]===0 && cup.points[0]===42 && cup.points[1]===39);
  }
});
// výstřel klubíčka z a na b (a stojí 30 m za b a míří na něj)
function shot(w,a,b,item=3){
  Object.assign(a,{x:60,z:-30,yaw:0,vx:0,vz:0,item,charges:1,useHeld:false});Object.assign(b,{x:60,z:0,vx:0,vz:0});
  w.ctl[0].item=true;w.step();w.ctl[0].item=false;
  const used=a.item===0&&w.items.ents.some(e=>e.owner===a.id);
  run(w,1.5);return used;
}
test('aréna: odpočet, náraz balónky nebere, střela a past ano, štít chrání',()=>{
  const w=new World(FORT,2,T,1,{race:true,arena:'balloons'});
  const [a,b]=w.karts;
  const x=a.x;w.ctl[0].item=true;
  for(let i=0;i<360;i++)w.step();
  ok(a.x===x && !a.reload,'odpočet');
  w.ctl[0].item=false;w.step();
  Object.assign(a,{x:0,z:0,yaw:0,vz:21,vx:0});Object.assign(b,{x:0,z:2.5,vx:0,vz:0});w.step();
  ok(b.lives===3 && a.hits===0,'náraz nesmí brát balónky');
  b.immune=0;ok(shot(w,a,b),'výstřel');ok(b.lives===2 && a.hits===1,'zásah střelou '+b.lives+' '+a.hits);
  b.immune=0;b.item=4;shot(w,a,b);ok(b.lives===2 && b.item===0,'štít v ruce zásah zachytí');
  b.immune=0;Object.assign(a,{x:60,z:-3,yaw:Math.PI,item:2,useHeld:false});Object.assign(b,{x:60,z:-30});
  w.ctl[0].item=true;w.step();w.ctl[0].item=false;ok(w.items.ents.some(e=>e.type==='pud'),'past');
  Object.assign(a,{x:0,z:-60});Object.assign(b,{x:60,z:.5,vx:0,vz:0});run(w,.3);ok(b.lives===1,'past zasáhla '+b.lives);
  b.immune=0;shot(w,a,b);
  ok(b.out && w.race.phase==='done' && w.race.order[0]===0,'vyřazení');
});
test('aréna: klubíčko není naváděné, jen malé přimíření při výstřelu',()=>{
  const w=new World(FORT,2,T,1,{race:true,arena:'blitz'}),[a,b]=w.karts;
  run(w,3.2);
  const fire=(dx)=>{w.items.ents.length=0;b.immune=0;b.lives=3;Object.assign(a,{x:60,z:-30,yaw:0,vx:0,vz:0,item:3,charges:1,useHeld:false});Object.assign(b,{x:60+dx,z:0,vx:0,vz:0});
    w.ctl[0].item=true;w.step();w.ctl[0].item=false;const e=w.items.ents.find(e=>e.owner===a.id),vx=e?e.vx:NaN;run(w,1.5);return {hit:b.lives<3,straight:!e||true,vx};};
  const near=fire(3);ok(near.hit,'soupeř 6° vedle: přimíření trefí');
  const far=fire(11);ok(!far.hit,'soupeř 20° vedle: bez navádění mine');
  // dráha je přímka: směr se po výstřelu nemění
  w.items.ents.length=0; // předchozí střela se může vracet od podpěry
  Object.assign(a,{x:60,z:-30,yaw:0,vx:0,vz:0,item:3,charges:1,useHeld:false});Object.assign(b,{x:75,z:0,vx:0,vz:0});
  w.ctl[0].item=true;w.step();w.ctl[0].item=false;const e=w.items.ents.find(e=>e.owner===a.id),d0=Math.atan2(e.vx,e.vz);
  run(w,.4);ok(!w.items.ents.includes(e)||Math.abs(Math.atan2(e.vx,e.vz)-d0)<1e-9,'bez zatáčení');
});
test('aréna: dárky – seber, losuj, obnova; s předmětem se dárek nebere',()=>{
  const w=new World(PINBALL,2,T,1,{race:true,arena:'blitz'}),k=w.karts[0],g=w.items.boxes[0];
  ok(w.items.boxes.length>=15,'dárků '+w.items.boxes.length);
  run(w,3);Object.assign(k,{x:g.x,z:g.z,y:g.y,vx:0,vz:0});w.step();
  ok(g.t>0 && k.itemT>0,'sebráno');run(w,.7);ok([2,3,4,5,6,7,8,9,10].includes(k.item),'předmět '+k.item);
  const h=w.items.boxes[1];Object.assign(k,{x:h.x,z:h.z,y:h.y,vx:0,vz:0});w.step();ok(h.t<=0,'s předmětem se další nebere');
  run(w,5.1);ok(g.t<=0,'obnova');
});
test('aréna: převzetí koruny a přesné přidělení času',()=>{
  const w=new World(FORT,2,T,1,{race:true,arena:'king'});
  const [a,b]=w.karts;
  a.x=a.z=0;
  for(let i=0;i<361;i++)w.step();
  ok(w.arena.owner===0 && a.heldTime===STEP);
  b.x=0;b.z=2;w.step();ok(w.arena.owner===0);
  w.arena.lock=0;b.z=2;w.step();ok(w.arena.owner===0,'dotyk bez nárazu korunu nesebere');
  w.arena.lock=0;Object.assign(a,{x:0,z:0,vx:0,vz:0});Object.assign(b,{x:0,z:2.6,vz:-12,vx:0});w.step();ok(w.arena.owner===1,'náraz korunu sebere');
  b.z=30;
  while(w.race.phase!=='done')w.step();
  ok(w.race.order[0]===1 && Math.abs(a.heldTime+b.heldTime-90)<1e-6);
});
test('aréna: 1 až 4 hráči, oba režimy s počítačovými soupeři a tři výšky',()=>{
  ok(height(0,0)===10 && height(32,0)===5 && height(55,0)===0);
  for(const arena of ['balloons','king'])for(let n=1;n<=4;n++){
    const w=new World(FORT,8,T,1,{race:true,arena,ai:8-n});
    for(let i=0;i<n;i++)Object.assign(w.ctl[i],{gas:1,steer:i*.2});
    for(let t=0;t<15000 && w.race.phase!=='done';t++)w.step();
    ok(w.humans===n && w.race.phase==='done' && w.race.info.every(r=>r.fin));
    ok(w.karts.every(k=>Math.hypot(k.x,k.z)<LIMIT && Number.isFinite(k.y)));
    ok(w.karts.some(k=>arena==='king'?k.heldTime>0:k.hits>0));
  }
});

test('návrat z terénu přes oba okraje i po doskoku za nízký plot', () => {
  for (const edge of ['curb', 'wall']) for (const side of [-1, 1]) for (const assist of [false, true]) {
    const w = flatWorld({ point: { w: 20, L: edge, R: edge } }), k = w.karts[0];
    Object.assign(k, { x: 14 * side, yaw: -side * Math.PI / 2, y: 1, ground: false, vy: -2, assist });
    run(w, 1.6, (k, c) => { c.gas = 1; });
    ok(k.rib === 0 && Math.abs(k.x) < 9 && k.resT <= 0, edge + ' návrat ' + k.x);
  }
});
test('obrubník je bez asistence průjezdný oběma směry i z nižší trávy', () => {
  const w = flatWorld({ point: { w: 20, L: 'curb', R: 'curb' } }), tr = w.track;
  for (const side of [-1, 1]) {
    const k = w.karts[0];
    Object.assign(k, { x: side * 9.8, vx: side * 8, assist: false });
    tr.walls(k, T); near(k.vx, side * 8, 'výjezd');
    const q = tr.ground(k.x, -1.2, k.z, T.stepUp, {}, true);
    ok(q.rib === 0, 'nájezd na okraj z trávy');
    k.assist = true; tr.walls(k, T); near(k.vx, 0, 'asistent chrání zevnitř');
  }
});
test('Cukrová hora: ruční návrat z mezery dá prostor na rozjezd', async () => {
  const w = new World((await import('../tracks/cukrova-hora.js')).default, 1), k = w.karts[0], m = w.track.main;
  k.safe = m.gap0 - 1; k.prog = k.dist = m.gap1 - 3;
  rescue(k, w.track, T);
  ok(k.prog <= m.gap0 - 54 && k.rib === 0, 'vozovka před skokem');
  near(k.dist, k.prog, 'ujetá vzdálenost');
});
test('doskok do trávy vedle přistávací dráhy a vlastní návrat bez asistence', async () => {
  for (const id of ['cukrova-hora','malinovy-motyl']) {
    const w = new World((await import('../tracks/' + id + '.js')).default, 1);
    const m = w.track.main, k = w.karts[0];
    const start = m.gap1 > 0 ? m.gap1 : m.s[m.bridge.findIndex((v,i) => !v && m.bridge[i-1])];
    for (const side of [-1,1]) for (const offset of [28,60,95]) {
      const s = start + offset, d = side * (m.hw[m.index(s)] + 3);
      place(k, w.track, s, 0);
      const p = m.at(s,d,{});
      Object.assign(k,{x:p.x,z:p.z,y:w.track.terrainH(p.x,p.z)+1,vy:-3,ground:false,yaw:p.yaw+side*Math.PI/2});
      let outside = false;
      run(w,1.6,(q,c,t) => { c.gas = t > .4 ? 1 : 0; }, q => {
        if (q.ground && q.rib < 0) outside = true;
        ok(q.resT <= 0, id + ' nečekaná záchrana ' + s);
      });
      ok(outside && k.rib === 0, id + ' okraj ' + d + ' na ' + s + ' m');
    }
  }
});

test('široká přistání na lávkách zachytí boční odchylku pět metrů', async () => {
  for (const id of ['cokoladovy-kanon','cukrova-vata','piskotova-louka','cokoladova-sopka']) {
    const tr = new Track((await import('../tracks/' + id + '.js')).default);
    const r = tr.branches.find(b => b.name === (id === 'piskotova-louka' ? 'potok' : 'skok'));
    for (const d of [-5,5]) for (const ds of [1,5,10]) {
      const p = r.at(r.gap1+ds,d,{});
      const q = tr.ground(p.x,p.y+.5,p.z,T.stepUp,{});
      ok(q.rib === r.id, id + ' doskok na ' + d + ', ' + ds);
    }
  }
});

import {PLAY_SECTIONS} from '../js/sim/playground.js';
test('pružiny na závodních tratích skutečně zvednou auto a umožní doskok',async()=>{
  for(const [id,s] of Object.entries(PLAY_SECTIONS))for(const speed of [23,29,39,48]){
    const w=new World((await import('../tracks/'+id+'.js')).default,1,T,1);
    const k=w.karts[0],m=w.track.main;
    place(k,w.track,s,m.hw[m.index(s)]*.56);
    k.vx=Math.sin(k.yaw)*speed;k.vz=Math.cos(k.yaw)*speed;
    w.ctl[0].gas=1;w.step();
    ok(!k.ground && k.vy>10,id+' odraz');
    let apex=0;const y=k.y;
    for(let i=0;i<165&&!k.ground;i++){
      w.step();apex=Math.max(apex,k.y-y);
      ok(!k.bumpT && k.resT<=0,id+' náraz nebo záchrana');
    }
    ok(!k.bumpT && apex>1.8 && k.ground && k.rib===0,id+' doskok '+k.rib+' výška '+apex);
  }
});
test('aréna: pružina vystřelí auto nad buben, dopad a odražení na zemi',()=>{
  const w=new World(FORT,2,T,1,{race:true,arena:'blitz'});
  const k=w.karts[0],p=w.devices.find(o=>o.kind==='spring'&&o.y===0),b=w.devices.find(o=>o.kind==='bumper');
  run(w,3);
  Object.assign(k,{x:p.x,z:p.z,vx:0,vz:21,yaw:0});
  w.ctl[0].gas=1;w.step();
  ok(!k.ground&&k.vy>16&&p.pulse>0);
  run(w,.5);ok(k.y>4);
  const x=b.x,z=b.z;
  run(w,.75);ok(k.ground && Math.hypot(x-b.x,z-b.z)>.1);
  Object.assign(k,{x:b.x+.2,z:b.z,vx:0,vz:0});
  w.step();ok(k.bumpT>0 && k.vx>10 && b.pulse>0);
});
test('aréna: liga pokračuje po vyřazení a vrátí jezdce se třemi balónky',()=>{
  const w=new World(FORT,2,T,1,{race:true,arena:'blitz'});
  const [a,b]=w.karts;
  run(w,3);b.lives=1;shot(w,a,b);
  ok(a.hits===1 && b.out && w.race.phase==='race','vyřazen');
  run(w,1.4);ok(!b.out && b.lives===3 && b.immune>0 && a.hits===1,'návrat '+b.out+' '+b.lives);
});
test('aréna: krystaly mají obnovu, soupeři umí skórovat na obou mapách',()=>{
  for(const def of [FORT,PINBALL]){
    const w=new World(def,4,T,1,{race:true,arena:'gems',ai:3}),k=w.karts[0];
    const g=w.arena.gems.filter(o=>!w.arena.plan.flowAt(o.x,o.z)).sort((a,b)=>b.value-a.value)[0];
    run(w,2.9);Object.assign(k,{x:g.x,z:g.z,y:g.y,vx:0,vz:0});run(w,1.1);ok(k.score>=g.value,def.id+' '+k.score);
    while(w.race.phase!=='done')w.step();
    ok(k.score>=g.value && w.karts.slice(1).every(o=>o.score>0),def.id+' '+k.score);
    ok(w.karts[w.race.order[0]].score===Math.max(...w.karts.map(o=>o.score)));
  }
});

import {longCourse} from '../js/sim/long-course.js';
import {SKILL} from '../js/sim/ai.js';
test('dlouhé tratě: délka, výška terénu, odbočky a zachování původní verze',async()=>{
  for(const id of SCHEMA.find(o=>o.key==='trat').opts){
    const orig=(await import('../tracks/'+id+'.js')).default;
    const before=JSON.stringify(orig),def=longCourse(orig),t=new Track(def),m=t.main;
    // Pendreková propast má schválené délky 2,1 a 2,6 km (dlouhá varianta přidává jen Sirupovou řeku), Duhový cukrovar 2,1 a 2,4 km (přidává Sklad cukru), ostatní aspoň 1,4násobek
    // Limonádová velryba má jednu délku, místo varianty střídá tři cesty
    if(!def.single)ok(m.len>def.extension.oldLength*({'pendrekova-propast':1.2,'duhovy-cukrovar':1.1}[id]||1.4) && m.len>2300,id+' nedostatečná délka');
    ok(before===JSON.stringify(orig)&&longCourse(def)===def,id+' změna originálu');
    for(const r of t.branches)ok(r.ms1>r.ms0 && r.ms1-r.ms0<r.len+350,id+' odbočka '+r.name);
    for(let i=0;i<m.segs;i++){
      if(m.gap[i])continue;
      const p=m.at(m.s[i],0,{});
      ok(t.terrainH(p.x,p.z)<p.y+.15,id+' terén na '+m.s[i]);
      ok(Math.max(Math.abs(p.x),Math.abs(p.z))+m.hw[i]<t.size/2,id+' mimo svět');
    }
    for(const o of def.objects)if(!o.rib&&o.s!==undefined)ok(o.s<m.len,id+' objekt za cílem');
  }
});
import {Ribbon} from '../js/sim/track.js';
// Napojení prodloužení na okruh nesmí tvořit vlásenku: poloměr (kružnice opsaná bodům osy 4 m před a za)
// je aspoň o 3 m větší než polovina šířky, směr se na 20 m nezmění o víc než 60° a okraj silnice se
// nepřekládá (bod okraje postupuje po směru jízdy).
test('dlouhé tratě: žádná vlásenka užší než silnice ani přeložený okraj',async()=>{
  const A={},B={},C={},H={},deg=180/Math.PI,head=(m,s)=>{m.at(s,0,H);return Math.atan2(H.tx,H.tz);};
  for(const id of SCHEMA.find(o=>o.key==='trat').opts){
    const m=new Ribbon({...longCourse((await import('../tracks/'+id+'.js')).default).main,kind:'main'},0);
    for(let i=0;i<m.segs;i++){
      const s=m.s[i],j=(i+1)%m.n;m.at(s-4,0,A);m.at(s,0,B);m.at(s+4,0,C);
      const cr=Math.abs((B.x-A.x)*(C.z-A.z)-(B.z-A.z)*(C.x-A.x));
      const R=cr<1e-9?Infinity:Math.hypot(B.x-A.x,B.z-A.z)*Math.hypot(C.x-B.x,C.z-B.z)*Math.hypot(A.x-C.x,A.z-C.z)/(2*cr);
      ok(R-m.hw[i]>3,`${id}: poloměr ${R.toFixed(1)} m při polovině šířky ${m.hw[i].toFixed(1)} m na s = ${s.toFixed(0)}`);
      let turn=0,h=head(m,s);
      for(let k=1;k<=10;k++){const g=head(m,s+2*k);turn+=angDiff(h,g);h=g;}
      ok(Math.abs(turn)*deg<=60,`${id}: směr se na 20 m od s = ${s.toFixed(0)} mění o ${(Math.abs(turn)*deg).toFixed(0)}°`);
      for(const side of [-1,1]){
        const ex=m.px[j]-m.px[i]+side*(m.hw[j]*m.rx[j]-m.hw[i]*m.rx[i]),ez=m.pz[j]-m.pz[i]+side*(m.hw[j]*m.rz[j]-m.hw[i]*m.rz[i]);
        ok(ex*m.tx[i]+ez*m.tz[i]>0,`${id}: přeložený ${side<0?'levý':'pravý'} okraj na s = ${s.toFixed(0)}`);
      }
    }
  }
});
test('předměty: magnet, trojité turbo, cukrová vlna a želé gumy',()=>{
  const w=itemWorld(3),[a,b,c]=w.karts;
  place(a,w.track,20);place(b,w.track,28);place(c,w.track,49);
  const use=it=>{a.item=it;w.items.use(a,false,w);};
  use(5);w.items.fish.push({x:a.x+7,y:a.y,z:a.z,t:0});w.step();ok(a.fish===1);
  use(6);ok(a.item===6 && a.charges===2);use(6);ok(a.charges===1);use(6);ok(!a.item&&a.boostT>1);
  use(7);ok(b.spinT>0&&!c.spinT&&a.waveT>0);
  use(8);ok(a.gripT===8);stepN(w,11);ok(a.gripT<=0&&a.magnetT<=0&&a.waveT<=0);
});
test('soupeři: nejtěžší nastavení zvládá nové okruhy a zrychluje proti střednímu',async()=>{
  for(const id of ['zkusebni','bonbonove-mesto','piskotova-louka']){
    const def=longCourse((await import('../tracks/'+id+'.js')).default);
    const lap=skill=>{
      const w=new World(def,3,T,1,{race:true,ai:3,laps:1,seed:53,skill,catchup:false});
      for(let i=0;i<160/STEP&&w.race.phase!=='done';i++)w.step();
      ok(w.race.phase==='done',id+' nedokončeno');
      return Math.min(...w.race.info.map(o=>o.time));
    };
    ok(lap(SKILL.tezka)<lap(SKILL.stredni),id+' obtížnost');
  }
});

import { FACTORY } from '../js/sim/arena.js';
test('čokoládovna: podjezd, výjezd, pád a pevná stěna',()=>{
  const w=new World(FACTORY,2,T,1,{race:true,arena:'gems'}),a=w.karts[0];
  const floor=(x,y,z)=>w.track.ground(x,y,z,0,{}).y;
  near(floor(0,0,0),0,'pod mostem');near(floor(0,10,0),10,'ochoz');
  near(floor(0,20,40),20,'horní most');near(floor(48,5,72),5,'rampa');
  Object.assign(a,{x:48,y:0,z:105,yaw:Math.PI,vx:0,vz:0});   // start pod rampou (startovní místa se střídají podle semínka)
  run(w,5.6,(k,c)=>c.gas=1);near(a.y,10,'výjezd');
  Object.assign(a,{x:0,y:10,z:9,yaw:0,vz:20,vx:0});
  run(w,.2);ok(!a.ground&&a.y>7,'pád');run(w,1);near(a.y,0,'dopad');
  Object.assign(a,{x:10,z:64,vz:40,yaw:0});run(w,.25);ok(a.z<66,'zeď');
});
test('čokoládovna: boti dojedou na horní mosty a bojují o korunu',()=>{
  for(const arena of ['gems','king']){
    const w=new World(FACTORY,8,T,1,{race:true,arena,ai:8});
    let max=0;
    run(w,40,null,()=>{for(const k of w.karts)max=Math.max(max,k.y);});
    if(arena==='king')ok(w.arena.owner>=0,'koruna');
    else ok(max>=19.9&&w.karts.some(k=>k.score>=5),'mosty');
  }
});
test('jízda: boční náraz nepohání auto a brzdění vede přes nulu',()=>{
  const w=flatWorld(),a=w.karts[0];
  a.vx=12;w.step();near(a.vz,0,'bez tahu');
  a.vz=.1;w.ctl[0].brake=1;w.step();near(a.vf,0,'zastavení');
  w.step();ok(a.vf<0,'zpátečka');
});
test('srážka u zdi: auto zůstane uvnitř a soupeř ustoupí',()=>{
  const w=flatWorld({point:{w:20,L:'wall',R:'wall'}}),a=w.karts[0];
  a.x=10-T.radius;
  const b={...a,x:a.x-2*T.kartR+.6,vx:12};w.karts.push(b);
  w.collideKarts();ok(a.x<=10-T.radius+.001,'stěna');near(a.x-b.x,2*T.kartR,'odstup',.01);
});
test('čokoládovna: pohyblivý buben neoddělí dvojici soupeřů',()=>{
  for(const cls of [0,3]){
    const w=new World(FACTORY,2,T,cls,{race:true,arena:'blitz',ai:2,skill:1});
    run(w,90);
    ok(w.karts.some(k=>k.hits>0),'souboj bez zásahu');
  }
});

// ---------- opravy 0.56.0 ----------
test('aréna: boti nekrouží – Na vyřazení s 8 boty skončí včas a zásahy nestojí',()=>{
  for(const def of [FORT,PINBALL,FACTORY])for(const seed of [1,2]){
    const w=new World(def,8,T,1,{race:true,arena:'balloons',ai:8,seed});
    let last=0,hits=0,gap=0;
    run(w,121,null,()=>{const h=w.karts.reduce((a,k)=>a+k.hits,0);if(h!==hits){gap=Math.max(gap,w.race.t-last);last=w.race.t;hits=h;}});
    ok(w.race.phase==='done'&&w.race.t<110,def.id+' konec '+w.race.t);
    ok(gap<35,def.id+' mezera '+gap);   // střelba: mezi zásahy se jezdí pro dárky
  }
});
test('aréna: semínko mění start, hráč po vyřazení nemusí čekat',()=>{
  const a=new World(FORT,4,T,1,{race:true,arena:'blitz',ai:3,seed:1}),b=new World(FORT,4,T,1,{race:true,arena:'blitz',ai:3,seed:2});
  ok(Math.hypot(a.karts[0].x-b.karts[0].x,a.karts[0].z-b.karts[0].z)>1,'start');
  const w=new World(FORT,4,T,1,{race:true,arena:'balloons',ai:3});
  run(w,3.5);w.karts[0].out=true;w.step();
  ok(w.race.phase==='done','konec po vyřazení hráče');
  const f=new World(FACTORY,8,T,1,{race:true,arena:'gems',ai:4,seed:3});
  ok(f.karts.every(k=>k.y<1),'Čokoládovna: všichni startují v přízemí');
});
test('předměty: magnet táhne k autu vpředu, štít tahu brání a při použití zrychlí',()=>{
  const run1=(mag,sh)=>{const w=itemWorld(2),[a,b]=w.karts;place(a,w.track,20);place(b,w.track,56);b.item=sh?4:0;for(const c of w.ctl)c.gas=1;for(const k of w.karts){k.vx=Math.sin(k.yaw)*22;k.vz=Math.cos(k.yaw)*22;}stepN(w,.1);if(mag)a.magnetT=10;stepN(w,.1);const id=a.pullId;stepN(w,2.4);return {d:b.prog-a.prog,id};};
  const p=run1(true,false),n=run1(false,false),q=run1(true,true);ok(p.d<n.d-1&&p.id===1,'odstup '+p.d+' bez magnetu '+n.d);ok(Math.abs(q.d-n.d)<.01&&q.id===-1,'štít brání');
  {const w=itemWorld(2),[a,b]=w.karts;place(a,w.track,40);place(b,w.track,46.5);a.magnetT=10;w.step();ok(a.boostT>.9&&a.slung===1,'vystřelení kolem dotaženého auta');}
  const w=itemWorld(1),k=w.karts[0];k.item=4;w.items.use(k,false,w);ok(k.shield===SHIELD&&k.boostT>.8);
});
test('předměty: sirupový déšť zpomalí jen auta vpředu, štít ho zachytí a v čele zůstane v ruce',()=>{
  const w=itemWorld(4),[a,b,c,d]=w.karts;[a,b,c,d].forEach((k,i)=>{place(k,w.track,[40,70,20,100][i]);k.dist=k.prog;});stepN(w,.1);d.item=4;
  a.item=9;w.items.use(a,false,w);ok(!a.item&&!(a.syrupT>0)&&b.syrupT===3&&!(c.syrupT>0),'jen vpředu');ok(!(d.syrupT>0)&&!d.item&&d.blockT>0,'lízátko zachytí');
  stepN(w,.1);ok(Math.abs(b.pull-.8)<1e-9);stepN(w,3.1);ok(!(b.syrupT>0)&&b.pull===1);
  const lead=w.karts.reduce((x,k)=>k.dist>x.dist?k:x);lead.item=9;w.items.use(lead,false,w);ok(lead.item===9,'v čele se nespotřebuje');
});
test('předměty: želé gumy drží rychlost silnice i na drobcích, trojité turbo se sčítá',()=>{
  const it=new Items({ground(){},main:{}},[],0);
  const k={item:6,boostT:0,yaw:0,x:0,z:0,vx:0,vz:0};
  it.use(k,false,null);it.use(k,false,null);
  ok(k.boostT>2.6&&k.item===6&&k.charges===1,'dva náboje '+k.boostT);
  // gumy na terénu (drobky): plná rychlost silnice
  const speedOn=(grip)=>{const w=flatWorld({point:{surf:'crumbs'}});const k=w.karts[0];k.gripT=grip?99:0;run(w,6,(k,c)=>{c.gas=1;k.gripT=grip?99:0;});return Math.hypot(k.vx,k.vz);};
  const a=speedOn(false),b=speedOn(true);
  ok(a<25&&b>a*1.5,'drobky bez gum '+a.toFixed(1)+', s gumami '+b.toFixed(1));
});

test('arény: všech pět map a čtyři režimy skončí, nikdo nepropadne ani se dlouho nezasekne',()=>{
  ok(ARENAS.length===5);
  for(const def of ARENAS)for(const arena of ['balloons','blitz','king','gems']){
    const w=new World(def,8,T,1,{race:true,arena,ai:7,seed:4}),P=w.arena.plan,L=P.limit;
    Object.assign(w.ctl[0],{gas:1,steer:.3});
    const stuck=new Array(8).fill(0);let worst=0;
    run(w,124,null,()=>{   // odpočet 3 s + nejvýš 120 s zápasu
      w.karts.forEach((k,j)=>{
        if(k.out)return;
        const sp=Math.hypot(k.x-k.px,k.z-k.pz)*120;stuck[j]=sp<2&&w.race.phase==='race'&&j>0?stuck[j]+STEP:0;worst=Math.max(worst,stuck[j]);
        ok(Number.isFinite(k.y)&&k.y>(P.base?P.base(k.x,k.z):0)-.5,def.id+' pod podlahou');
        ok(L.r?Math.hypot(k.x,k.z)<L.r:Math.abs(k.x)<L.w/2&&Math.abs(k.z)<L.d/2,def.id+' mimo arénu');
      });
    });
    ok(w.race.phase==='done',def.id+' '+arena+' nekončí');
    ok(worst<6,def.id+' '+arena+' zaseknutí '+worst.toFixed(1)+' s');
  }
});
test('arény: soupeři najdou cestu na patra (rampy, ochozy, hradby)',()=>{
  for(const [def,need] of [[ARENAS[0],9.5],[FORT,6.5],[VILLAGE,5.5],[PINBALL,14],[BOWL,10]]){
    const w=new World(def,8,T,1,{race:true,arena:'gems',ai:8,seed:2});let top=0;
    run(w,60,null,()=>{for(const k of w.karts)top=Math.max(top,k.y);});
    ok(top>=need,def.id+' nejvýš '+top.toFixed(1));
    ok(w.karts.every(k=>k.score>0),def.id+' někdo nic nesebral');
  }
});
test('arény: pás posouvá auto, jamka ve flipperu přenese auto do kanálu, pálka vystřelí',()=>{
  const f=new World(ARENAS[0],2,T,1,{race:true,arena:'gems',ai:0}),k=f.karts[0];
  run(f,3);Object.assign(k,{x:30,z:-108,vx:0,vz:0,yaw:Math.PI/2});const z0=k.z;run(f,1);
  ok(Math.hypot(k.x-30,k.z-z0)>5,'pás '+k.x.toFixed(1)+','+k.z.toFixed(1));
  const p=new World(PINBALL,2,T,1,{race:true,arena:'gems',ai:0}),q=p.karts[0];
  run(p,3);Object.assign(q,{x:0,z:-107,vx:0,vz:0});p.step();
  ok(q.x>60&&q.immune>0,'jamka');
  const fl=p.devices.find(o=>o.kind==='flipper');let up=false;
  for(let i=0;i<400&&!up;i++){const tip=fl.len*.5,dir=-fl.side;Object.assign(q,{x:fl.x+dir*tip*Math.cos(fl.angle),z:fl.z+tip*Math.sin(fl.angle),vx:0,vz:0,ground:true,flipT:0});p.step();up=q.vz>15;}
  ok(up,'pálka');
});

test('brzdění z 26 m/s: plynulý dojezd, síla stisku a zpátečka v aréně i závodě',()=>{
  for(const arena of [false,true])for(const brake of [1,.5]){
    const w=arena?new World(FACTORY,1,T,1,{race:true,arena:'gems'}):flatWorld();
    if(arena)w.tick=Math.ceil(4/STEP);
    const k=w.karts[0];
    Object.assign(k,{x:0,z:arena?-30:k.z,yaw:0,vz:26,vf:26,vx:0,y:0,ground:true,deck:-1,autoGas:true});
    const z=k.z;
    w.ctl[0].brake=brake;
    let n=0;
    while(k.vf>0&&n<3/STEP){
      const prev=k.vf;w.step();n++;
      between(prev-k.vf,0,T.brake*STEP+.00001,'zpomalení za krok');
    }
    near(k.vf,0,'před couváním musí zastavit');
    between(n*STEP,brake===1?1:1.9,brake===1?1.2:2.3,'čas zastavení');
    between(k.z-z,brake===1?13:25,brake===1?15:30,'dráha zastavení');
    w.step();ok(k.vf<0,'zpátečka po zastavení');
  }
});

// ---------- soupeři nad srázem bez okraje ----------
import { aiDrive } from '../js/sim/ai.js';
const lakeFalls = (w, steps, each) => {
  // pád do jezera: návrat na trať z místa pod hladinou (viz stepKart)
  let n = 0; const pre = w.karts.map(() => ({ y: 0, g: true, rib: 0, resT: 0 }));
  for (let i = 0; i < steps && w.race.phase !== 'done'; i++) {
    w.karts.forEach((k, j) => Object.assign(pre[j], { y: k.y, g: k.ground, rib: k.rib, resT: k.resT }));
    w.step(); if (each) each();
    w.karts.forEach((k, j) => { const p = pre[j]; if (k.resT > p.resT + 0.1 && p.y < w.track.lakeY - 0.7 && (!p.g || p.rib < 0)) n++; });
  }
  return n;
};
test('soupeři: zkratky nad srázem bez okraje projede i zkušený jezdec v rychlé třídě bez pádu', async () => {
  const spir = (await import('../tracks/cokoladova-spirala.js')).default; let used = 0, runs = 0;
  for (const [def, name] of [[spir, 'oplatka'], [longCourse(spir), 'oplatka'], [zkusebni, 'lavka'], [zkusebni, 'slehacka']]) for (const cls of [2, 3]) for (const skill of [0.55, 1]) {
    const w = new World(def, 1, T, cls, { race: true, ai: 1, laps: 2, seed: 7, skill }), k = w.karts[0], id = w.track.branches.find((b) => b.name === name).id;
    w.ai[0].only = [name]; let on = 0;
    const falls = lakeFalls(w, 500 / STEP, () => { if (k.rib === id || (w.ai[0].branch?.id === id && w.ai[0].on)) on += STEP; });   // čas na zkratce (s) za obě kola; ve srovnaném překryvu s hlavní tratí je pod autem pás 0
    ok(w.race.phase === 'done', `${def.id} ${name}, třída ${cls}, obtížnost ${skill}: jezdec má dojet`);
    ok(falls === 0, `${def.id} ${name}, třída ${cls}, obtížnost ${skill}: jezdec spadl do jezera ${falls}×`);
    runs++; if (on > 3) used++;
  }
  // nejrychlejší jezdec v závodní třídě přijíždí k oplatce moc rychle (zatáčku hlavní trati před odbočkou nebrzdí)
  // a zkratky se vzdá; jinde ji má projet
  ok(used >= runs - 2, `jezdec má zkratku projet skoro vždy (${used} z ${runs})`);
});
test('soupeři: v závodě na Čokoládové spirále a Zkušebním okruhu skoro nepadají do jezera', async () => {
  const spir = (await import('../tracks/cokoladova-spirala.js')).default;
  for (const def of [spir, longCourse(spir), zkusebni, longCourse(zkusebni)]) {
    const w = new World(def, 8, T, 3, { race: true, ai: 8, laps: 1, items: 2, fish: true, seed: 1, skill: SKILL.tezka });
    const n = lakeFalls(w, 400 / STEP);
    ok(w.race.phase === 'done' && n <= 1, `${def.id}${def.extension ? ' (dlouhá)' : ''}: závodní třída, těžká obtížnost – pádů do jezera ${n}`);
  }
});
test('soupeři: na cestu nad srázem nenajíždějí zespodu ani přes vodu, kde na silnici navazuje, ano', async () => {
  const spir = (await import('../tracks/cokoladova-spirala.js')).default, q = {};
  const at = (def, s, d, br, expect, what) => {
    const w = new World(def, 1, T, 3, { ai: 1 }), k = w.karts[0], m = w.track.main, D = w.ai[0], b = w.track.branches.find((r) => r.name === br);
    place(k, w.track, s, d); m.at(s, d, q); w.track.ground(q.x, q.y + 0.1, q.z, T.stepUp, q); Object.assign(k, { y: q.y, rib: q.rib, ground: true });
    const v = 25; k.vx = Math.sin(k.yaw) * v; k.vz = Math.cos(k.yaw) * v;
    D.branch = b; D.on = true; D.decided = Math.floor(k.dist / m.len) * 16 + b.id; aiDrive(w, 0);
    ok(!!D.branch === expect, `${what}: jezdec má ${expect ? 'zůstat na' : 'opustit'} cestu ${br} (pás pod autem ${k.rib})`);
  };
  at(spir, 1380, -10, 'oplatka', false, 'hlavní trať vedle oplatky, která je přes metr výš');   // v překryvu mají od 0.88.0 stejnou výšku (Track.fitBranch)
  at(spir, 1333, -2, 'oplatka', true, 'hlavní trať na začátku oplatky (stejná výška)');
  at(zkusebni, 828, 10, 'lavka', false, 'násep vedle lávky za vodou');
  at(zkusebni, 806, 5, 'lavka', true, 'násep, kde se k němu lávka přimyká');
});

// ---------- pružina a buben: dvě různé volby ----------
test('pružina a buben stojí na různých stranách silnice, buben nezasahuje do odbočky ani přes střed', async () => {
  for (const id of Object.keys(PLAY_SECTIONS)) for (const long of [false, true]) {
    const orig = (await import('../tracks/' + id + '.js')).default, def = long ? longCourse(orig) : orig;
    const w = new World(def, 1, T, 1), t = w.track, m = t.main, spring = w.devices.find((p) => p.kind === 'spring'), drum = w.devices.find((p) => p.kind === 'bumper'), A = {};
    const name = id + (long ? ' (dlouhá)' : ''), ss = t.mainS(spring.x, spring.z, drum.s);
    const R = m.at(ss, 1, {}); m.at(ss, 0, A); const sd = (spring.x - A.x) * (R.x - A.x) + (spring.z - A.z) * (R.z - A.z);
    ok(drum.d * sd < 0, `${name}: buben (d ${drum.d.toFixed(1)}) má stát na druhé straně než pružina`);
    ok(drum.s - ss > 13.5 && drum.s - ss < 80, `${name}: buben ${(drum.s - ss).toFixed(0)} m za pružinou`);
    const hw = m.hw[m.index(drum.s)];
    ok(Math.abs(drum.d) - 1.5 - drum.r > 1 && Math.abs(drum.d) + 1.5 + drum.r < hw, `${name}: buben se při kmitání nemá dostat přes střed ani za okraj (d ${drum.d.toFixed(1)}, půlka šířky ${hw.toFixed(1)})`);
    for (const r of t.branches) for (let i = 0; i < r.n; i++) ok(Math.hypot(r.px[i] - drum.x, r.pz[i] - drum.z) >= r.hw[i] + 6, `${name}: buben je moc blízko odbočky ${r.name}`);
  }
});
test('buben: hráč, který do něj vjede, ho objede a nezasekne se; kolem pružiny ani bubnu nepadá', async () => {
  for (const id of Object.keys(PLAY_SECTIONS)) {
    const def = (await import('../tracks/' + id + '.js')).default;
    for (const cls of [0, 1, 2, 3]) for (const phase of [0, 0.7, 1.4, 2.1, 2.8]) for (const how of ['buben', 'okraj', 'pruzina']) {
      const w = new World(def, 1, T, cls), k = w.karts[0], m = w.track.main, A = {}, drum = w.devices.find((p) => p.kind === 'bumper');
      const lane = (s) => (how === 'buben' ? drum.d : how === 'okraj' ? Math.sign(drum.d) * (m.hw[m.index(s)] - 1.5) : -Math.sign(drum.d) * m.hw[m.index(s)] * 0.56);
      place(k, w.track, drum.s - 60, lane(drum.s - 60)); w.tick = Math.round(phase / STEP);   // fáze kmitání bubnu
      let hit = -1, t = 0, bT = 0, res = 0;
      for (; t < 12 && k.prog < drum.s + 15; t += STEP) {
        // po odrazu objede buben tou stranou, na které je; na couvání řídí opačně
        let d = lane(k.prog + 10);
        if (hit >= 0) d = Math.abs(k.d) > Math.abs(drum.d) && k.prog < drum.s + 3 ? Math.sign(drum.d) * (m.hw[m.index(k.prog)] - 1.2) : 0;
        m.at(k.prog + 10, d, A); const e = angDiff(k.yaw, Math.atan2(A.x - k.x, A.z - k.z));
        Object.assign(w.ctl[0], { gas: 1, steer: Math.max(-1, Math.min(1, -e * 2.5)) * (k.vf < 0 ? -1 : 1) });
        w.step(); if (k.bumpT > bT + 0.1 && hit < 0) hit = t; bT = k.bumpT; if (k.resT > 0) res++;
      }
      const what = `${id}, třída ${cls}, ${how}, fáze ${phase}`;
      ok(res === 0, `${what}: auto se nemá vracet na trať`);
      ok(k.prog >= drum.s + 15, `${what}: auto má buben minout nebo objet (zůstalo na s ${k.prog.toFixed(0)}, buben na ${drum.s.toFixed(0)})`);
      if (how === 'buben') ok(hit >= 0 && t - hit < 5, `${what}: auto má do bubnu narazit a do 5 s ho objet (${hit < 0 ? 'nenarazilo' : (t - hit).toFixed(1) + ' s'})`);
      if (how === 'pruzina') ok(hit < 0, `${what}: ze stopy pružiny se auto bubnu nemá dotknout`);
    }
  }
});
test('buben: soupeři se o něj v závodě nezaseknou a kolem pružiny a bubnu nepadají', async () => {
  let bumps = 0;
  for (const id of Object.keys(PLAY_SECTIONS)) {
    const def = (await import('../tracks/' + id + '.js')).default, w = new World(def, 8, T, 1, { race: true, ai: 8, laps: 1, seed: 3 });
    const s0 = w.track.mainS(w.devices[0].x, w.devices[0].z, 0), drum = w.devices.find((p) => p.kind === 'bumper');
    const bT = w.karts.map(() => 0), rT = w.karts.map(() => 0); let res = 0;
    for (let i = 0; i < 200 / STEP && w.race.phase !== 'done'; i++) {
      w.step();
      w.karts.forEach((k, j) => {
        if (k.bumpT > bT[j] + 0.1) bumps++; bT[j] = k.bumpT;
        if (k.resT > rT[j] + 0.1 && k.prog > s0 - 20 && k.prog < drum.s + 60) res++; rT[j] = k.resT;
      });
    }
    ok(w.race.phase === 'done', `${id}: všichni soupeři mají dojet`);
    ok(res === 0, `${id}: u pružiny a bubnu se soupeř vrátil na trať ${res}×`);
  }
  ok(bumps > 0, 'aspoň některý soupeř má do bubnu narazit (buben je dosažitelný)');
});

// ---------- aréna: rychlostní třídy a asistence hráče ----------
import { EASY_TURN } from '../js/sim/arena.js';
test('aréna: třídy 24–34 m/s, citlivé zatáčení a asistence odkloní auto od zdi',()=>{
  // rovná plocha se zdí (blok 300 × 2 m) ve středu; druhé auto je vyřazené, aby nepřekáželo
  const ring={closed:true,points:Array.from({length:16},(_,i)=>({p:[52*Math.sin(i*Math.PI/8),0,52*Math.cos(i*Math.PI/8)],w:18}))};
  const DEF={id:'test-zed',name:'zeď',main:ring,arena:true,info:'',spec:()=>({limit:{r:400},spawns:[[0,-100],[30,-300]],gems:()=>[],devices:()=>[],blocks:[{x:0,z:0,w:300,d:2,h:3}]})};
  const make=(cls,o={})=>{const w=new World(DEF,2,T,cls,{race:true,arena:'gems',ai:1,assist:[!!o.assist],easyTurn:[!!o.easy]});w.karts[1].out=true;run(w,3.01);return w;};
  const top=[0,3].map(cls=>{const w=make(cls),k=w.karts[0];Object.assign(k,{x:0,z:-300,yaw:0});let v=0;run(w,3,(k,c)=>{c.gas=1;},k=>{v=Math.max(v,Math.hypot(k.vx,k.vz));});return v;});
  near(top[0],24,'dětská třída',.05);near(top[1],34,'závodní třída',.05);
  const rate=(easy,s)=>{const w=make(1,{easy}),k=w.karts[0];Object.assign(k,{x:0,z:-300,yaw:0});run(w,.5,(k,c)=>{c.gas=1;});const y=k.yaw;run(w,.5,(k,c)=>{c.steer=s;});return (y-k.yaw)/.5;};
  near(rate(true,EASY_TURN),rate(false,1),'citlivé: plné zatočení při menší výchylce',1e-6);
  ok(rate(false,EASY_TURN)<rate(false,1)*.7,'bez citlivého zatáčení slabší');
  // nájezd na zeď pod úhlem 45° a 75° plnou rychlostí bez řízení: s asistencí bez nárazu, vstup hráče se nemění
  for(const deg of [45,75]){
    const hit=assist=>{
      const w=make(3,{assist}),k=w.karts[0],a=deg*Math.PI/180,d=25/Math.sin(a);
      Object.assign(k,{x:-Math.cos(a)*d,z:-2.16-Math.sin(a)*d,yaw:Math.atan2(Math.cos(a),Math.sin(a)),vx:Math.cos(a)*34,vz:Math.sin(a)*34});
      let v=0,pre=0;run(w,4,(k,c)=>{c.gas=1;c.steer=0;pre=k.vz;},k=>{if(k.z>-2.17&&pre>0&&!v)v=pre;});   // rychlost ke zdi těsně před nárazem
      ok(w.ctl[0].steer===0,'vstup hráče zůstal');
      return v;
    };
    ok(hit(false)>15&&hit(true)===0,deg+'° náraz '+hit(false).toFixed(1)+' / s asistencí '+hit(true).toFixed(1));
  }
  // jízda rovně v arénách: s asistencí auto nezůstává opřené o zeď
  for(const def of ARENAS){
    const wall=assist=>{
      const w=new World(def,2,T,1,{race:true,arena:'gems',ai:1,seed:3,assist:[assist]}),k=w.karts[0],P=w.arena.plan;w.karts[1].out=true;
      let t=0;run(w,33,(k,c)=>{c.gas=1;},k=>{const q={x:k.x,y:k.y,z:k.z,vx:0,vz:0};P.walls(q,1.2);if(q.x!==k.x||q.z!==k.z)t+=STEP;});
      return t;
    };
    const a=wall(false),b=wall(true);
    ok(b<a*.5,def.id+' u zdi '+a.toFixed(1)+' s, s asistencí '+b.toFixed(1)+' s');
  }
});

test('kontakt: plynulý přenos rychlosti bez přidané energie a bočního brzdění',async()=>{
  const {bumpPair}=await import('../js/sim/contact.js');
  const pair=v=>{
    const a=flatWorld().karts[0],b={...a};
    a.vx=v;a.vz=b.vz=25;
    bumpPair(a,b,1,0,v,.58);
    near(a.vx+b.vx,v,'přenos hybnosti');
    near(a.vz,25,'souběžná rychlost');
    ok(a.vx**2+b.vx**2<=v*v+.00001,'náraz přidal energii');
    if(v>4)ok(a.kickSide<0 && b.kickSide>0 && a.contactKind==='kart','směr kontaktu');
    return b.vx;
  };
  near(pair(0),0,'souběžná jízda');
  ok(pair(4.66)-pair(4.64)<.03,'skok v síle nárazu');
  ok(pair(20)>pair(10),'silnější náraz');
});

test('kontakt: škrtnutí o zeď zachová drift a stojící auto po ráně z boku uhne',()=>{
  const w=flatWorld({point:{w:20,L:'wall',R:'wall'}}),k=w.karts[0];
  Object.assign(k,{x:10-T.radius-.005,vx:7,vz:25,yaw:.27,drift:1,charge:.6});
  w.ctl[0].drift=true;w.step();
  ok(k.drift && k.charge>.6 && k.vz>24 && k.kickSide<0 && k.contactKind==='wall','škrtnutí o zeď');
  const v=flatWorld(),a=v.karts[0];a.vx=9;
  run(v,.3);between(a.x,.4,1,'boční posun');near(a.vz,0,'bez tahu vpřed');
});

test('závětří: držení za autem a výjezd do strany, brzda i náraz ruší přípravu',async()=>{
  const {flatTrack}=await import('./lib.js');
  for(const stop of ['výjezd','brzda','náraz','jiné patro']){
    const w=new World(flatTrack(),2,T,0,{race:true}),[k,o]=w.karts;
    w.race.phase='race';w.race.t=1;
    place(k,w.track,200);place(o,w.track,209);
    k.vz=o.vz=23;w.ctl[0].gas=w.ctl[1].gas=1;
    run(w,.75);
    ok(k.draft===1 && k.boostT<=0,'připraveno bez automatického turba');
    if(stop==='brzda')w.ctl[0].brake=1;
    if(stop==='náraz')k.contactT=.14;
    if(stop==='jiné patro'){o.y+=8;o.ground=false;}
    w.ctl[0].steer=1;
    run(w,.34);
    if(stop==='výjezd')ok(k.boostT>0 && k.draftWait>1,'výjezd nedal turbo');
    else ok(k.draft<.4 && !(k.boostT>0),stop+' nesmí spustit turbo');
  }
});

test('kontakt: stejný náraz nehraje znovu a karoserie se nakloní podle strany',async()=>{
  const {Sound}=await import('../js/audio/sound.js');
  const {poseTarget}=await import('../js/render/kart-motion.js');
  const {bumpPair,slideWall,fadeHit}=await import('../js/sim/contact.js');
  const w=flatWorld(),a=w.karts[0],b={...a};
  const sound={...Sound,world:w,n:1,count:{},prev:[]};
  sound.frame(true);
  a.vx=12;bumpPair(a,b,1,0,12,T.kartBounce);
  const tilt=k=>poseTarget(k,0,STEP,T.vMax,0).roll;
  ok(tilt(a)*tilt(b)<0,'opačné náklony');
  sound.frame(true);sound.frame(true);
  ok(sound.count.bump===1 && !sound.count.wall,'jeden zvuk nárazníku');
  for(let i=0;i<30;i++)fadeHit(a,STEP);
  a.vx=15;slideWall(a,-1,0,15,T);
  sound.frame(true);
  ok(sound.count.wall===1,'jiný zvuk při nárazu do zdi');
});

test('auta: hmotnost, rozjezd a řízení odpovídají garáži',async()=>{
  const {flatTrack}=await import('./lib.js');
  const {bumpPair}=await import('../js/sim/contact.js');
  const {CARSPEC}=await import('../js/sim/cars.js');
  near(CARSPEC.length,SCHEMA.find(s=>s.key==='car').names.length,'počet aut');
  const w=new World(flatTrack(),2,T,0,{cars:[1,3]}),[a,b]=w.karts;
  a.vx=10;bumpPair(a,b,1,0,10,.3);
  near(a.vx*a.spec.mass+b.vx*b.spec.mass,10*a.spec.mass,'hybnost');
  ok(10-a.vx>b.vx,'lehčí auto víc ustoupí');
  place(a,w.track,50,-7);place(b,w.track,50,7);
  for(const c of w.ctl)c.gas=1;
  run(w,1);ok(a.vf>b.vf,'rozjezd');
  for(const c of w.ctl)c.steer=.5;
  run(w,.25);ok(Math.abs(a.yaw)>Math.abs(b.yaw),'obratnost');
});

test('čisté předjetí: bonus až po dokončení, bez dotyku a bez širokého objetí',async()=>{
  const {flatTrack}=await import('./lib.js');
  for(const [side,brake] of [[2.85,0],[2.1,0],[4.2,0],[2.85,.1]]){
    const w=new World(flatTrack(),2,T,1,{race:true}),[k,o]=w.karts;
    w.race.phase='race';w.race.t=2;
    place(k,w.track,201,side);place(o,w.track,207,0);
    k.dist=201;o.dist=207;k.vz=32;o.vz=16;
    w.ctl[0].gas=1;w.ctl[0].brake=brake;w.ctl[1].gas=.25;
    let earned=false,contact=false;
    run(w,1.3,null,()=>{
      contact ||= k.touch;
      if(k.passT>0 && !earned){
        ok(k.dist-o.dist>2.5 && k.boostT>.25 && !contact,'bonus až po čistém předjetí');
        earned=true;
      }
    });
    ok(earned===(side===2.85 && !brake),'boční rozestup '+side);
    if(side===2.1)ok(contact,'skutečný kontakt');
  }
});

import { battles, battleHit, objectives, lose } from '../js/sim/battle.js';
const arena71=(mode,map=FACTORY,n=2)=>{
  const w=new World(map,n,T,1,{race:true,arena:mode,seed:1});
  run(w,3);return w;
};
test('bitvy: předání bomby bez okamžitého vrácení a odpočet',()=>{
  const w=arena71('potato'),[a,b]=w.karts,A=w.arena;
  ok(A.bomb===1);
  battleHit(w,a,b,1,0,20,0);battleHit(w,a,b,1,0,20,0);
  ok(A.bomb===0);A.fuse=.001;w.step();
  ok(a.lives===1&&b.lives===2&&A.bomb===1);
});
test('bitvy: demolice, silnější odhoz, návrat a poslední život',()=>{
  const w=arena71('smash'),[a,b]=w.karts;
  battleHit(w,a,b,1,0,21,0);const v=b.vx;
  b.smashT=b.vx=0;a.boostT=.3;b.damage=100;
  battleHit(w,a,b,1,0,21,0);ok(b.vx>2*v);
  lose(w,b);run(w,1.4);ok(!b.out&&b.lives===2&&b.damage===0);
  b.lives=1;lose(w,b);w.step();ok(w.race.phase==='done'&&w.race.order[0]===0);
});
test('bitvy: zóna mění polohu a při souboji čas získává nejbližší',()=>{
  const w=arena71('hill'),A=w.arena,[a,b]=w.karts,o=A.zone;
  for(const k of [a,b])Object.assign(k,{x:o.x+k.id*4,y:o.y,z:o.z});
  objectives(w);ok(a.heldTime===STEP&&!b.heldTime);
  w.race.t=15.1;objectives(w);ok(A.zone!==o);
});
test('bitvy: loupež vyžaduje uložení a náraz vysype náklad',()=>{
  const w=arena71('heist'),[a,b]=w.karts,A=w.arena;
  b.cargo=6;const count=A.gems.length;
  battleHit(w,a,b,1,0,22,0);ok(b.cargo===3&&!b.score&&A.gems.length===count+3);
  Object.assign(b,A.bank);objectives(w);ok(!b.cargo&&b.score===3);
});
test('bitvy: nebezpečí po opuštění kruhu, návrat a vyřazení',()=>{
  const w=arena71('last'),k=w.karts[0];w.race.t=60;k.x=54;k.z=0;
  objectives(w);ok(k.exposure>0);
  k.x=k.z=0;objectives(w);ok(!k.exposure);
  k.x=54;for(let i=0;i<241;i++)objectives(w);ok(k.out);
});
test('bitvy: výtah na 20 m, ruční pálka a boční úhyb',()=>{
  const w=arena71('smash'),k=w.karts[0];
  Object.assign(k,{x:0,z:-55,y:0});run(w,3.2);near(k.y,20,'výtah',.02);
  Object.assign(w.ctl[0],{item:true,drift:true,steer:1});w.step();ok(k.dodge&&k.dash&&k.reload);
  const f=arena71('gems',PINBALL);
  Object.assign(f.karts[0],{x:-26,z:-94});f.ctl[0].item=true;f.step();f.step();
  ok(f.devices.some(p=>p.manual&&p.flick));
});
test('bitvy: šest nových předmětů má účinek',()=>{
  for(const item of [5,6,7,8,9,10]){
    const w=arena71('blitz'),[a,b]=w.karts;
    Object.assign(a,{x:0,z:30,yaw:0,item,charges:1});
    Object.assign(b,{x:0,z:38});
    w.ctl[0].item=true;w.step();w.ctl[0].item=false;
    ok(!a.item,'použití '+item);
    if(item===10)ok(b.lives===3);
    run(w,item===10?2.1:.25);
    ok(b.lives===2,'zásah '+item);
    if(item===8)ok(b.slowIce>1);
    if(item===6)ok(a.z>33,'přitažení '+a.z);
  }
});
test('bitvy: pět nových režimů na všech mapách dokončí zápas s osmi boty',()=>{
  for(const arena of Object.keys(battles))for(const d of ARENAS){
    const w=new World(d,8,T,1,{race:true,arena,ai:8,seed:2});
    for(let i=0;i<19000&&w.race.phase!=='done';i++)w.step();
    const K=w.karts,tag=arena+' '+d.id;
    ok(w.race.phase==='done'&&K.every(finite),tag);
    if(arena==='hill')ok(K.some(k=>k.heldTime>1),tag);
    if(arena==='heist')ok(K.some(k=>k.score>0),tag);
    if(arena==='potato'||arena==='last')ok(K.some(k=>k.out),tag);
    if(arena==='smash')ok(K.some(k=>k.lives<3),tag);
  }
});

import {machineWalls} from '../js/sim/machinery.js';
test('oprava 72: čas bomby, krátká ochrana před výbuchem a přesun pěti procent rychlosti',()=>{
  const w=arena71('potato'),A=w.arena,[a,b]=w.karts;
  near(A.fuse,15,'první odpočet');
  for(const [i,k] of [a,b].entries()){
    Object.assign(k,{x:i?12:-12,z:-50,y:0,yaw:0,vx:0,vz:0});
    w.ctl[i].gas=1;
  }
  run(w,.6);near(b.vf/a.vf,1.05,'rychlost držitele',.001);
  A.fuse=.2;b.vx=a.vx=0;
  battleHit(w,a,b,1,0,20,0);
  near(A.fuse,3,'čas na reakci');ok(A.bomb===0);
  for(const k of [a,b])Object.assign(k,{vx:0,vz:0,recoil:0});
  run(w,.5);near(a.vf/b.vf,1.05,'rychlost po předání',.001);
  A.lock=0;A.fuse=.8;battleHit(w,a,b,1,0,20,0);
  near(A.fuse,.8,'bez nekonečného prodlužování');
  A.round=9;A.fuse=.001;w.step();near(A.fuse,12,'nejkratší odpočet');
});
test('oprava 72: podpěra, průjezd pod střechou a skok do stropu',()=>{
  const P=planOf(VILLAGE);
  const k={x:3,z:-66,y:0,vx:20,vz:0};
  P.walls(k,1.16,T);ok(k.vx<=0&&k.x<2,'sloup');
  Object.assign(k,{x:0,vx:0,vz:24});
  P.walls(k,1.16,T);near(k.vz,24,'průjezd středem');
  Object.assign(k,{x:3,y:9.3,vx:22});P.walls(k,1.16,T);near(k.vx,22,'jízda po střeše');
  Object.assign(k,{x:0,y:7.6,py:7.3,vy:16,z:0});planOf(FACTORY).walls(k,1.16,T);
  ok(k.vy<0&&k.y<=7.4,'strop ochozu');
});
test('oprava 72: ochrana před zásahem nedovolí projet strojem',()=>{
  for(const [map,kind] of [[VILLAGE,'train'],[PINBALL,'ball'],[FACTORY,'door'],[FACTORY,'press']]){
    const w=arena71('blitz',map),p=w.arena.moving.find(o=>o.kind===kind);
    const k=w.karts[0];Object.assign(k,{x:p.x,z:p.z+.2,y:p.y,vx:0,vz:-18,immune:1,dodge:.1});
    machineWalls(w,k,1.16,T);ok(Math.hypot(k.x-p.x,k.z-p.z)>1.5,kind);
    ok(!k.spinT&&k.lives===3,'ochrana platí');
  }
});
test('oprava 72: sloupy startovní brány a stěny staveb mají kolize i mimo jízdní pás',async()=>{
  const t=new Track((await import('../tracks/pernikove-mestecko.js')).default);
  const solids=t.structures();ok(solids.length>100);
  for(const o of [solids[0],solids.at(-1)]){
    const k={x:o.x,y:o.y,z:o.z,vx:30,vz:0};
    t.bump(k,T);ok(Math.hypot(k.x-o.x,k.z-o.z)>.8,'vytlačení i ze středu');
  }
  const k=t.main.at(1.05,0,{});k.vx=k.vz=0;
  const {x,z}=k;t.bump(k,T);near(k.x,x,'volný start');near(k.z,z,'volný start');
});

test('akce 74: skok lze usměrnit, načasovaný dopad odmění přesnost a spojí se s trikem', () => {
  function jump(press, steer = 0, trick = false, brake = 0) {
    const w = flatWorld(), k = w.karts[0];
    Object.assign(k, {ground:false, vy:14, vf:25, vz:25, trick});
    run(w, 1.05, (_, c, t) => {
      c.gas = 1; c.brake = brake; c.steer = steer;
      c.drift = press.some(p => t >= p && t < p + 0.04);
    });
    ok(k.ground, 'auto nedopadlo');
    return k;
  }
  const left = jump([], -1), right = jump([], 1), good = jump([0.9]);
  ok(right.x < -1 && left.x > 1, 'páčka nezměnila místo dopadu');
  near(left.x, -right.x, 'symetrie letu', 0.001);
  ok(good.landingT > 0 && good.boostT > 0.3, 'krátký stisk při klesání');
  ok(jump([0.9], 0, true).boostT > T.trickBoost, 'kombinace triku a dopadu');
  for (const k of [jump([]), jump([0.6,0.9]), jump([0.9], 1), jump([0.9], 0, false, 1)])
    ok(!k.landingT && k.boostT <= 0, 'nepřesný dopad dal odměnu');
});

test('akce 74: koule srazí dvě sladkosti, přičte je jezdci a série vyprší', () => {
  const w = propWorld([{t:'gumball', s:205}, {t:'mallow', s:215, d:0.65}, {t:'mallow', s:215, d:-0.65}]);
  const k = w.karts[0];
  run(w, 0.62, (_, c) => { c.gas = 1; });
  ok(w.props.list.slice(1).every(p => p.away && !p.hits), 'sladkosti musí srazit sama koule');
  ok(k.pins === 3 && k.boostT > 0, 'tři kuželky nedaly turbo');
  run(w, 1.5);
  ok(!k.pins && !k.pinT, 'série neskončila');
});

test('akce 74: těžší auto odstrčí kouli snáz, turbo ji pošle dál', () => {
  function shot(mass, boostT) {
    const w = propWorld([{t:'gumball', s:204}]), k = w.karts[0];
    k.spec = {...k.spec, mass}; k.boostT = boostT;
    run(w, 0.15, (_, c) => { c.gas = 1; });
    ok(k.pins === 1, 'jedna koule se započítá jen jednou');
    return {kart:k.vz, ball:w.props.list[0].vz};
  }
  const light = shot(0.82, 0), heavy = shot(1.4, 0), boost = shot(1.4, 1);
  ok(heavy.kart > light.kart && heavy.ball > light.ball && boost.ball > heavy.ball, 'hmotnost a síla úderu');
});

test('sevření: po vytlačení od druhé překážky auto nezůstane v první',()=>{
  const w=flatWorld(),t=w.track,k=w.karts[0],x=k.x,z=k.z;
  const solid=[-1,1].map(d=>({x:x+d,z,y:k.y,top:k.y+3,r:1.6-T.radius}));
  Object.defineProperty(t,'scenery',{value:{solid,cells:{get:()=>[0,1]}}});
  k.z+=.6;t.walls(k,T);
  for(const o of solid)ok(Math.hypot(k.x-o.x,k.z-o.z)>1.599,'překryv po vyřešení kontaktů');
});
test('asistence: dítě, které drží řízení naplno do strany, objede kolo dopředu, nestojí u zdi a neotočí se', () => {
  for (const style of ['vlevo', 'vpravo']) {
    const w = new World(zkusebni, 1, T, 0, { race: true, laps: 1, ai: 0, assist: [true], autoGas: [true], easyTurn: [true], seed: 1 }), k = w.karts[0], c = w.ctl[0], q = {}, A = {};
    let stood = 0, back = 0;
    for (let i = 0; i < 150 / STEP && w.race.phase !== 'done'; i++) {
      c.steer = (Math.floor(i / 240) % 2 ? 1 : -1) * (style === 'vlevo' ? 1 : -1); c.gas = 1; w.step(); if (w.race.t < 1) continue;
      if (Math.hypot(k.vx, k.vz) < 3) stood += STEP;
      w.track.ground(k.x, k.y + 0.3, k.z, 0.4, q); if (q.rib >= 0) { w.track.ribs[q.rib].at(q.s, 0, A); if (Math.abs(angDiff(Math.atan2(A.tx, A.tz), k.yaw)) > Math.PI / 2) back += STEP; }
    }
    ok(w.race.phase === 'done', `${style}: auto má kolo dojet (ujeto ${k.dist.toFixed(0)} m)`);
    ok(stood < 4 && back < 1.5, `${style}: stání ${stood.toFixed(1)} s, proti směru ${back.toFixed(1)} s`);
  }
  // bez asistence se stejné řízení zasekne o zeď
  const w = new World(zkusebni, 1, T, 0, { race: true, laps: 1, ai: 0, autoGas: [true], seed: 1 }), c = w.ctl[0];
  for (let i = 0; i < 60 / STEP; i++) { c.steer = Math.floor(i / 240) % 2 ? 1 : -1; c.gas = 1; w.step(); }
  ok(w.karts[0].dist < 600, 'bez asistence má stejné řízení vázat (ujeto ' + w.karts[0].dist.toFixed(0) + ' m)');
});

test('sevření: záchrana až po delším přidávání plynu, bez ztráty rybiček',()=>{
  const w=flatWorld(),k=w.karts[0];place(k,w.track,200,4);k.fish=5;
  w.track.walls=q=>{q.x=q.px;q.z=q.pz;q.vx=q.vz=0;return 0;};
  run(w,3,(_,c)=>{c.gas=0;});ok(k.resT<=0,'parkování');
  run(w,2,(_,c)=>{c.gas=1;});ok(k.resT<=0,'krátký kontakt');
  run(w,.6);ok(k.resT>0 && Math.abs(k.x)<.01,'návrat na střed');near(k.fish,5,'rybičky');
});
test('sevření: auto v aréně se dostane ze dvou sousedních rohů',async()=>{
  const {makePlan}=await import('../js/sim/plan.js');
  const P=makePlan({blocks:[-1,1].map(d=>({x:2*d,z:0,w:2,d:2,h:4}))});
  const k={x:0,z:1.6,y:0,vx:0,vz:0};
  P.walls(k,1.6,T);
  for(const d of [-1,1])ok(Math.hypot(k.x-d,k.z-1)>1.599,'auto zasahuje do rohu');
});
