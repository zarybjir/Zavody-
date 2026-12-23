// ---------- Přepínané cesty (jen tratě s def.ways) ----------
// Trať má několik hlavních pásů stejné délky, které se liší jen mezi točnou a soutokem, a odbočky se závorou.
// Každé auto jede po své variantě trati (k.trk): cesta, která je pro něj zavřená, v ní není, takže její ústí uzavírá běžný
// mantinel a návrat na trať, asistence i soupeři vedou správnou cestou. Variantu auto mění jen mimo přepínaný úsek.
// Vše plyne jen ze stavu simulace, takže záznam závodu se přehraje stejně.
import { Track } from './track.js';

export const MOVE_T = 6;     // s, za jak dlouho se po přepnutí točna i velryba přesunou (jen vykreslení)
export const GATE_IDLE = 6;  // s, když druhé auto nepřijede, světlo závory se vrátí z oranžové na zelenou

const mod = (x, n) => ((x % n) + n) % n;

// Varianty se postaví jednou a drží se u základní trati; masky = které závory jsou zavřené.
export function compileWays(track) {
  const D = track.def.ways; if (!D) return null;
  if (!track.variants) {
    track.way = 0; track.mask = 0;
    const gates = D.gates.map((g) => ({ ...g })), all = new Map([['0:0', track]]);
    D.mains.forEach((main, way) => {
      const own = gates.map((g, i) => i).filter((i) => gates[i].way === undefined || gates[i].way === way);
      for (let mask = 0; mask < 1 << gates.length; mask++) {
        if (gates.some((g, i) => mask >> i & 1 && !own.includes(i))) continue;
        const key = way + ':' + mask; let t = all.get(key);
        if (!t) {
          t = new Track({ ...track.def, main, way, branches: D.branches.filter((b) => (b.way === undefined || b.way === way) && !gates.some((g, i) => g.id === b.id && mask >> i & 1)) });
          t.way = way; t.mask = mask; all.set(key, t);
        }
        if (Math.abs(t.len - track.len) > 0.01) throw new Error('Cesty nejsou stejně dlouhé: ' + t.len + ' a ' + track.len);
      }
    });
    // úsek závory: od rozhodnutí (páka nebo ústí odbočky) za její konec
    gates.forEach((g) => { const w = g.way || 0, b = all.get(w + ':0').branches.find((b) => b.name === g.id); g.from = g.lever ? g.lever.s - 1 : b.ms0 - 4; g.to = b.ms1 + 12; g.ms0 = b.ms0; });
    track.variants = { all, gates, get: (way, mask) => { let m = mask; gates.forEach((g, i) => { if (g.way !== undefined && g.way !== way) m &= ~(1 << i); }); return all.get(way + ':' + m); }, full: (way) => all.get(way + ':0') };
  }
  const V = track.variants;
  // way = otevřená cesta, want = cesta, na kterou se má přepnout, prev a movedAt = pro vykreslení
  return { V, D, len: track.len, way: 0, want: 0, prev: 0, movedAt: -1e9, lap: 0, gates: V.gates.map((g) => ({ ...g, closed: false, count: 0, lastAt: -1e9, closedAt: -1e9, pulledAt: -1e9 })) };
}

// je auto v úseku [a, b] tratě (úsek může přecházet přes cíl)
const inside = (M, s, a, b) => mod(s - a, M.len) < b - a;
export function maskOf(M) { let m = 0; M.gates.forEach((g, i) => { if (g.closed) m |= 1 << i; }); return m; }

// před jízdou auta: mimo přepínané úseky převezme auto současný stav, uvnitř si drží svůj;
// do zdymadla se místo zabírá až sjetím z hlavní silnice, do té chvíle platí stav závory
export function assignWay(M, k) {
  const D = M.D; let way = k.trk ? k.trk.way : M.way, mask = k.trk ? k.trk.mask : 0;
  if (!inside(M, k.prog, D.hold, D.merge)) way = M.way;
  M.gates.forEach((g, i) => { if (!inside(M, k.prog, g.from, g.to) || (g.quota && k.rib === 0 && k.gate !== i)) mask = g.closed ? mask | 1 << i : mask & ~(1 << i); });
  const t = M.V.get(way, mask);
  if (t !== k.trk && (!k.trk || k.rib === 0 || t.way === k.trk.way && k.rib < 0)) k.trk = t;
  return k.trk;
}

// po jízdě auta: spínač trasy, páky a počítání průjezdů zdymadlem; from = ujetá vzdálenost před krokem
export function waysStep(M, k, from, time) {
  if (k.dist <= from || k.dist - from > 30) return;
  const over = (s) => Math.floor((k.dist - s) / M.len) > Math.floor((from - s) / M.len);
  if (over(M.D.sw)) { const n = Math.floor((k.dist - M.D.sw) / M.len) + 1; if (n > M.lap) { M.lap = n; M.want = n % M.D.mains.length; } }
  M.gates.forEach((g, i) => {
    if (g.way !== undefined && k.trk.way !== g.way) return;
    if (g.lever && over(g.lever.s) && k.ground && k.rib === 0 && Math.abs(k.d - g.lever.d) < g.lever.r && time - g.pulledAt > 1) { g.closed = !g.closed; g.pulledAt = time; }
    const rib = k.trk.ribs[k.rib]; if (k.gate === i && !inside(M, k.prog, g.from, g.to)) k.gate = -1;
    if (g.quota && rib && rib.name === g.id && k.gate !== i) { k.gate = i; g.lastAt = time; if (!g.closed && ++g.count >= g.quota) { g.closed = true; g.closedAt = time; } }
  });
}
// světlo závory: 0 zelená, 1 oranžová (zbývá jedno místo), 2 červená
export const gateLight = (g) => (g.closed ? 2 : g.quota && g.count >= g.quota - 1 ? 1 : 0);
// jednou za krok: zavírání a otevírání závor a přesun velryby, až je stará cesta prázdná
export function waysUpdate(M, karts, time) {
  for (const g of M.gates) if (g.quota) {
    if (g.closed && time - g.closedAt >= g.shut) { g.closed = false; g.count = 0; }
    else if (!g.closed && g.count && time - g.lastAt >= GATE_IDLE) g.count = 0;
  }
  if (M.want !== M.way && !karts.some((k) => inside(M, k.prog, M.D.hold, M.D.merge))) { M.prev = M.way; M.way = M.want; M.movedAt = time; for (const g of M.gates) if (g.lever) g.closed = false; }
}
export const trackOf = (track, o) => (o.way ? track.variants.full(o.way) : track);
