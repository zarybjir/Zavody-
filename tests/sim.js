// ---------- Testy simulace: trať, jízdní model, zkušební okruh ----------
import { test, ok, near, between, flatWorld, run, speed } from './lib.js';
import { STEP } from '../js/core/loop.js';
import { angDiff } from '../js/core/util.js';
import { TUNE as T, TUNE_DEF, SURF, SURF_IDS } from '../js/sim/tune.js';
import { Track, EDGE } from '../js/sim/track.js';
import { World } from '../js/sim/world.js';
import { mtLevel, place } from '../js/sim/kart.js';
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
  const w = flatWorld(); run(w, 8, (k, c) => { c.gas = 1; });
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

test('trať: dotaz na povrch najde silnici, terén i správné patro pod mostem a na mostě', () => {
  const q = {}, A = {};
  for (let s = 0; s < TR.len; s += 37) {
    TR.main.at(s, 0, A); TR.ground(A.x, A.y + 0.2, A.z, T.stepUp, q);
    ok(q.rib >= 0 && Math.abs(q.y - A.y) < 0.15, `střed trati na s = ${s}: povrch ${q.y.toFixed(2)} místo ${A.y.toFixed(2)} (pás ${q.rib})`);
    ok(q.ny > 0.9, 'normála silnice nemíří nahoru');
  }
  // křížení v počátku: spodní patro ve výšce 0, most ve výšce 9
  TR.ground(0, 0.2, 0, T.stepUp, q); ok(q.rib === 0 && Math.abs(q.y) < 0.2, 'pod mostem má být spodní silnice, je ' + q.y.toFixed(2));
  TR.ground(0, 9.2, 0, T.stepUp, q); ok(q.rib === 0 && Math.abs(q.y - 9) < 0.3, 'na mostě má být horní silnice, je ' + q.y.toFixed(2));
  TR.ground(0, 30, 0, 0, q); ok(Math.abs(q.y - 9) < 0.3, 'při pádu shora se má trefit most');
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
