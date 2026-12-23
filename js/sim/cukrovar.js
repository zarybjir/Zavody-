// Duhový cukrovar: barvírna, střídavé pásy, balírna a třídička (jen tratě s def.cukrovar). Vše plyne z času simulace a polohy aut,
// vykreslení a počítačoví jezdci čtou stejné funkce. Barva auta k.dye: 0 žádná, 1 červená, 2 žlutá, 3 zelená; k.bow = mašle z balírny.
export const LANE = 7, BELT_T = 7, BELT_WARN = 1.4, LIT_T = 8, LIT_WARN = 1.6, OWN_BOOST = 0.8, LIT_BOOST = 1.7;
const STEP = 1 / 120;
export const RING_T = 4;   // po odrazu od kroužku se auto nejpozději za tolik sekund vrací na trať
const mod = (x, n) => ((x % n) + n) % n;
export const laneOf = (d) => (d < -LANE / 2 ? 1 : d > LANE / 2 ? 3 : 2);
export const laneD = (dye) => (dye - 2) * LANE;

export function compileSugar(track) {
  const S = track.def.cukrovar; if (!S) return null; const m = S.marks;
  return { dye: m.dye - 2, sort: m.gates, wrap: m.sort - 60, belts: [[m.west + 8, m.belt - 34], [m.belt + 8, m.beltEnd - 24], [m.wrap + 22, m.sort - 96]], signs: [m.west + 6, m.belt + 6, (m.belt + m.beltEnd) / 2 - 8, m.wrap + 20], len: track.main.len, ring: { y: S.YC, R: (S.RO + S.RI) / 2, r: (S.RO - S.RI) / 2 },
    heaps: [0, 1, 2, 3].map((i) => ({ s: m.pull + 34 + i * 58, side: i % 2 ? 1 : -1 })).filter((h) => h.s < m.west - 30) };
}
// horní dopravník: side = rychlejší pás (−1 vlevo, 1 vpravo), next = kolik sekund zbývá do vystřídání, on = síla 0–1
export function beltState(t) { const p = mod(t, BELT_T * 2), side = p < BELT_T ? -1 : 1, q = p % BELT_T, next = BELT_T - q; return { side, next, warning: next < BELT_WARN, on: Math.min(1, q / 0.5, next / 0.5) }; }
// třídička: barva, která právě svítí, a varování před změnou
export function litState(t) { const p = mod(t, LIT_T * 3), q = p % LIT_T; return { dye: 1 + Math.floor(p / LIT_T), next: 1 + Math.floor(p / LIT_T + 1) % 3, warning: LIT_T - q < LIT_WARN }; }

// tažírna: hromádky cukru u okraje (elipsa HEAP_L × HEAP_W půlos), dá se jimi projet, ale brzdí
export const HEAP_L = 9, HEAP_W = 3.1;
export const inHeap = (M, track, k) => M.heaps.some((h) => { const ds = (k.ms - h.s) / HEAP_L; if (Math.abs(ds) >= 1) return false; const hw = track.main.hw[track.main.index(h.s)], dd = (k.d - h.side * (hw - 0.6)) / HEAP_W; return ds * ds + dd * dd < 1; });
export function sugarEffect(M, track, k, time) {
  if (!M || k.rib !== 0 || !k.ground || k.resT > 0) return null;
  if (k.ms > M.heaps[0].s - 20 && k.ms < M.heaps.at(-1).s + 20) return inHeap(M, track, k) ? { speed: 0.72, force: 0, tx: 0, tz: 1, kind: 'heap' } : null;
  if (Math.abs(k.d) < 0.4 || !M.belts.some(([a, b]) => k.ms >= a && k.ms <= b)) return null;
  const b = beltState(time); if (Math.sign(k.d) !== b.side) return null; const i = track.main.index(k.ms);
  return { speed: 1 + 0.16 * b.on, force: 7 * b.on, tx: track.main.tx[i], tz: track.main.tz[i], kind: 'belt' };
}
// Vytlačení koule (střed x, y, z, poloměr m) z kroužku; výsledek je normála a hloubka, nebo null. Osa kroužku míří po směru letu, tedy podél x.
export function ringPush({ y: Y, R, r }, x, y, z, m) {
  const dy = y - Y, q = Math.hypot(dy, z); if (q < 1) return null;
  const a = q - R, l = Math.hypot(a, x), gap = r + m - l; if (gap <= 0 || l < 1e-3) return null;
  return { nx: x / l, ny: a / l * dy / q, nz: a / l * z / q, gap };
}
// Kroužek je ve vzduchu pevný: auto, které mine otvor, se odrazí. Počítá se korba i rozložený padák nad ní, aby žádná část neprojela cukrem.
export function ringHit(M, k) {
  if (k.ground || k.resT > 0) { k.ringT = 0; return 0; } let hit = 0; if (k.ringT > 0) k.ringT += STEP;
  for (const [h, m] of k.glide ? [[0.9, 1.7], [3.1, 2.9]] : [[0.9, 1.7]]) {
    const p = ringPush(M.ring, k.x, k.y + h, k.z, m); if (!p) continue;
    const vn = k.vx * p.nx + k.vy * p.ny + k.vz * p.nz; k.x += p.nx * p.gap; k.y += p.ny * p.gap; k.z += p.nz * p.gap;
    if (vn < 0) { const j = -1.45 * vn; k.vx += p.nx * j; k.vy += p.ny * j; k.vz += p.nz * j; k.hitV = Math.max(k.hitV, -vn); hit = Math.max(hit, -vn); }
    k.ringT = k.ringT || STEP;
  }
  return hit;
}
// průjezd clonou, balírnou, brankou a cílem; from = vzdálenost po trati před krokem
export function sugarStep(M, k, from, time) {
  if (!M || k.rib < 0) return; const a = mod(from, M.len), b = a + (k.dist - from), over = (s) => b > a && ((a < s && b >= s) || (a < s + M.len && b >= s + M.len));
  if (b - a > 30) return;   // návrat na trať, ne jízda
  if (over(0)) { k.dye = 0; k.bow = false; }
  if (k.rib !== 0) return;
  if (over(M.dye)) { k.dye = laneOf(k.d); k.dyeT = time; }
  if (over(M.wrap)) k.bow = true;
  if (over(M.sort) && k.dye && laneOf(k.d) === k.dye) { k.boostT = Math.max(k.boostT, litState(time).dye === k.dye ? LIT_BOOST : OWN_BOOST); k.sorted = time; }
}
export const atGate = (M, k) => [M.dye, M.sort].some((s) => mod(s - k.ms, M.len) < 26);
// Počítačový jezdec: kam se zařadit napříč silnicí (NaN = nic zvláštního). skill 0–1: slabší jezdec si rychlejšího pásu nevšímá.
export function sugarLane(M, k, time, skill = 1) {
  if (!M || k.rib !== 0) return NaN; const v = Math.max(9, Math.hypot(k.vx, k.vz)), to = (s) => mod(s - k.ms, M.len);
  // do vybraného pruhu se řadí zdálky; těsně před sloupky už zůstane v tom, ve kterém jede
  const gate = (ds, want) => laneD(ds < 6 + v * 0.55 ? laneOf(k.d) : want), dye = to(M.dye), sort = to(M.sort);
  if (dye < 75) return gate(dye, 1 + (k.id * 7 + Math.floor(k.dist / M.len) * 5 + 1) % 3);
  if (sort < 80 && k.dye) return gate(sort, k.dye);
  const belt = skill > 0.35 && M.belts.find(([a, b]) => k.ms > a - 20 && k.ms < b);
  if (belt) { const b = beltState(time + Math.max(0, belt[0] - k.ms) / v), side = b.next < 0.9 ? -b.side : b.side; return side * 3.6; }
  if (k.ms > M.heaps[0].s - 40 && k.ms < M.heaps.at(-1).s + 12) { const h = M.heaps.find((h) => h.s > k.ms - 10); if (h && h.s - k.ms < 40 && h.side * k.d > 2.5) return h.side * 2; }
  return NaN;
}
