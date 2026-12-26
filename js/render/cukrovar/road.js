import { roadShade } from './daylight.js';
// Vozovka cukrovaru: sušenka s připečenými kraji, krémové boky, okraje z cukrové hůlky, šipky zrychlovacích pásů, start a rampa.
import { EDGE } from '../../sim/track.js';
import { PAL, smooth } from './kit.js';

// sel(r, s) = které úseky pásu se kreslí (přepínané cesty); bez něj celá trať
export function buildRoad(kit, track = kit.track, sel = null) {
  const { T, put, low } = kit, skip = (r, i) => !!sel && !sel(r, r.s[i]), main = track.main, U = {}, up = (p, h) => [p[0], p[1] + h, p[2]], lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const edge = (r, i, side, o = 0) => { const w = side * (r.hw[i] + o); return [r.px[i] + r.rx[i] * w, r.py[i] + r.ry[i] * w, r.pz[i] + r.rz[i] * w]; }, at = (r, s, d, h = 0) => { const a = r.at(s, d, {}); return [a.x, a.y + h, a.z]; };
  const other = (r, p, m = 0) => !!track.onOtherRoad(p[0], p[1], p[2], r.id, m);
  const cross = (r, p, q, op) => { let lo = 0, hi = 1; for (let k = 0; k < 12; k++) { const t = (lo + hi) / 2; if (other(r, lerp(p, q, t)) === op) lo = t; else hi = t; } return lerp(p, q, lo); };
  const ribs = track.ribs.filter((r) => !r.ramp), over = new Map(ribs.map((r) => [r, [-1, 1].map((sd) => Uint8Array.from({ length: r.n }, (_, i) => other(r, edge(r, i, sd))))]));
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t).getHex(), warm = Array.from({ length: 9 }, (_, k) => mix(PAL.biscuit, PAL.baked, k / 8)), H = 1.5;
  const cols = low ? (kit.along ? [0, 0.09, 0.5, 0.91, 1] : [0, 0.09, 0.91, 1]) : [0, 0.038, 0.16, 0.5, 0.84, 0.962, 1], tone = cols.map((u) => { const e = Math.min(u, 1 - u); return Math.round(8 * (1 - smooth(0, 0.085, e))); });
  // Ztmavení ve spáře s bočnicí, bez tmavého pruhu u otevřených hran.
  warm[8]=0xb69274;
  const TINT = { zlab: 0xbfeedd, skluz: 0xffb9a4 }, B = new Map(), batch = (k) => { let b = B.get(k); if (!b) B.set(k, b = [kit.quads(), kit.quads()]); return b; };

  for (const r of ribs) for (let i = 0; i < r.segs; i++) {
    if (r.gap[i] || skip(r, i)) continue; const j = (i + 1) % r.n, a = edge(r, i, -1), b = edge(r, i, 1), c = edge(r, j, 1), d = edge(r, j, -1), O = over.get(r), isB = r !== main, [top, body] = batch(r.id + ':' + Math.floor(r.s[i] / 90));
    if (isB && O[0][i] && O[1][i] && O[0][j] && O[1][j]) continue;
    const lap = isB && (O[0][i] || O[1][i] || O[0][j] || O[1][j]), sink = (p) => { if (!isB) return p; if (lap) { track.ground(p[0], p[1], p[2], 0, U); if (U.rib >= 0 && U.rib !== r.id && Math.abs(p[1] - U.y) < 0.2) return [p[0], U.y - 0.03 - 0.06 * smooth(0, 1.6, U.hw - Math.abs(U.d)), p[2]]; } return up(p, -0.02); };
    const tint = isB && r.surf[i] ? TINT[r.name] : 0;   // kluzký žlab a drobkový skluz mají vlastní barvu
    for (let k = 0; k < cols.length - 1; k++) { const P = [lerp(a, b, cols[k]), lerp(a, b, cols[k + 1]), lerp(d, c, cols[k + 1]), lerp(d, c, cols[k])].map(sink), w = [k,k+1,k+1,k].map(u => {
        const open=(u===0 && r.eL[i]===EDGE.none)||(u===cols.length-1 && r.eR[i]===EDGE.none);
        return tint || warm[open?3:tone[u]];
      }); top.q(...P, w, kit.along ? [[r.s[i], k, i], [r.s[i], k + 1, i], [r.s[i + 1], k + 1, j], [r.s[i + 1], k, j]].map(([s, c, n]) => [s, kit.along === 'd' ? cols[c] * 2 - 1 : 2 * r.hw[n] * Math.min(cols[c], 1 - cols[c])]) : P.map((p) => [(p[0] + p[1] * 0.3) / 13, (p[2] + p[1] * 0.3) / 13])); }
    for (const [p0, q0, sd] of [[a, d, -1], [b, c, 1]]) { let p = p0, q = q0; const m = sd < 0 ? 0 : 1; if (O[m][i] && O[m][j]) continue; if (O[m][i] !== O[m][j]) { const x = cross(r, p, q, !!O[m][i]); if (O[m][i]) p = x; else q = x; }
      const y = up(p, -0.42), z = up(q, -0.42), y1 = up(p, -H), z1 = up(q, -H); if (sd < 0) { body.q(p, q, z, y, PAL.baked); body.q(y, z, z1, y1, PAL.cream); } else { body.q(q, p, y, z, PAL.baked); body.q(z, y, y1, z1, PAL.cream); } }
    body.q(up(a, -H), up(d, -H), up(c, -H), up(b, -H), PAL.cream2);
    const e0 = r.gap[(i + r.segs - 1) % r.segs], e1 = r.gap[(i + 1) % r.segs]; if (e0) body.q(b, a, up(a, -H), up(b, -H), PAL.cream); if (e1) body.q(d, c, up(c, -H), up(d, -H), PAL.cream);   // čela u mezery
  }
  const shade=low?roadShade(track):null;
  for (const [k, [t, b]] of B) {
    if (!t.empty) {
      const surface=t.geo(), {position:p,color:c}=surface.attributes;
      if(shade) for(let i=0;i<p.count;i++){
        const a=shade(p.getX(i),p.getY(i),p.getZ(i));
        c.setXYZ(i,c.getX(i)*(1-.43*a),c.getY(i)*(1-.39*a),c.getZ(i)*(1-.29*a));
      }
      put(kit.roadMat?.(track.ribs[parseInt(k)]) || 'road',surface,{key:k,name:'Vozovka',shadow:true});
    }
    if (!b.empty) put(kit.mats.spodek ? 'spodek' : 'matte', b.geo(), { key: k, name: 'Boky silnice' }); }

  // ---------- okraje ----------
  const runs = []; for (const r of ribs) for (const side of [-1, 1]) { const E = side < 0 ? r.eL : r.eR, O = over.get(r)[side < 0 ? 0 : 1], kind = (i) => r.gap[i] || skip(r, i) ? '' : E[i] === EDGE.wall ? 'zed' : 'volny'; let cur = null, start = 0;
    if (r.closed) while (start < r.segs && kind(start) === kind((start + r.segs - 1) % r.segs) && !O[start]) start++;
    for (let c = 0; c < r.segs; c++) { const i = (start + c) % r.segs, j = (i + 1) % r.n, k = kind(i), op = !!O[i], oq = !!O[j]; if (!k || (op && oq)) { cur = null; continue; } let p = edge(r, i, side), q = edge(r, j, side); if (op !== oq) { const x = cross(r, p, q, op); if (op) p = x; else q = x; }
      if (!cur || cur.kind !== k || op) runs.push(cur = { r, side, kind: k, pts: [p], i0: i }); cur.pts.push(q); if (oq) cur = null; } }
  const knob = kit.inst('Kuličky okrajů', new T.SphereGeometry(1, low ? 10 : 14, low ? 7 : 9), 'gloss'), joints = [];
  for (const R of runs) { let l = 0; for (let k = 1; k < R.pts.length; k++) l += Math.hypot(R.pts[k][0] - R.pts[k - 1][0], R.pts[k][2] - R.pts[k - 1][2]); if (l < 1.2) continue; const n = R.pts.length, wall = R.kind === 'zed', d = wall ? 0.22 : -0.25, h = wall ? 0.34 : 0.08, rad = wall ? 0.56 : 0.2;
    const P = R.pts.map((p, k) => { const a = R.pts[Math.max(0, k - 1)], b = R.pts[Math.min(n - 1, k + 1)], m = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, w = d * R.side; return [p[0] - (b[2] - a[2]) / m * w, p[1] + h, p[2] + (b[0] - a[0]) / m * w]; });
    const U = [0]; for (let k = 1; k < n; k++) U.push(U[k - 1] + Math.hypot(...[0, 1, 2].map((q) => P[k][q] - P[k - 1][q])));
    for (let k = 0, step = 45; k < n - 1; k += step) put('cane', kit.tube(P.slice(k, Math.min(n, k + step + 1)), rad, { sides: low ? 6 : 8, u0: U[k], prev: P[k - 1], next: P[k + step + 1] }), { color: wall ? PAL.red : PAL.yellow, key: 'o' + R.r.id + ':' + Math.floor((R.i0 + k) / 55), name: 'Okraj' });
    for (const e of [0, n - 1]) { const p = P[e], J = joints.find((q) => Math.hypot(q.p[0] - p[0], q.p[1] - p[1], q.p[2] - p[2]) < 1.8); if (J) { J.r = Math.max(J.r, rad); J.p = lerp(J.p, p, 0.5); } else joints.push({ p, r: rad }); } }
  for (const J of joints) knob({ p: J.p, s: J.r * 1.18, color: J.r > 0.4 ? 0xffffff : PAL.red });

  // ---------- značení ----------
  const mark = kit.quads(), strip = (r, s0, s1, d0, d1, col, h = 0.035) => { const n = Math.max(1, Math.ceil((s1 - s0) / 2)); for (let k = 0; k < n; k++) { const a = s0 + (s1 - s0) * k / n, b = s0 + (s1 - s0) * (k + 1) / n; mark.q(at(r, a, d0, h), at(r, a, d1, h), at(r, b, d1, h), at(r, b, d0, h), col); } };
  const chevron = (r, s, d, w, col, h) => { const t = w * 0.2, run = w * 0.34; mark.q(at(r, s + run, d, h), at(r, s, d + w / 2, h), at(r, s + t, d + w / 2, h), at(r, s + run + t, d, h), col); mark.q(at(r, s, d - w / 2, h), at(r, s + run, d, h), at(r, s + run + t, d, h), at(r, s + t, d - w / 2, h), col); };
  for (const p of track.pads) { if (sel && !sel(track.ribs[p.rib], p.s0)) continue; const r = track.ribs[p.rib], w = p.hw * 2, len = p.s1 - p.s0; strip(r, p.s0, p.s1, p.d - w / 2, p.d + w / 2, 0xff8d1f, 0.03); for (let k = 0; k < 2; k++) chevron(r, p.s0 + 0.25 + k * len * 0.42, p.d, Math.min(w * 0.86, len * 1.05), 0xfff3b0, 0.055); }
  const hw = main.hw[0]; if (!sel || sel(main, 0)) for (let row = 0; row < 2; row++) for (let k = 0; k < 16; k++) strip(main, row * 1.4, (row + 1) * 1.4, -hw + k * hw / 8, -hw + (k + 1) * hw / 8, (row + k) % 2 ? PAL.red : 0xffffff, 0.04);
  const jumps = track.def.objects.filter((o) => o.t === 'ramp' && (o.way === undefined || o.way === (track.def.way || 0))); let jump = 0;
  for (const r of track.ribs) if (r.ramp) { const O = jumps[jump++]; if (sel && !sel(main, O.s)) continue; const wide = !!O.glide, n = r.n - 1, w = wide ? main.hw[main.index(main.gap0 - 1)] : r.hw[0], e = (i, x) => [r.px[i] + r.rx[i] * x, r.py[i] + r.ry[i] * x, r.pz[i] + r.rz[i] * x], y0 = at(main, main.gap0 - 0.01, 0)[1] - 0.05, fl = (p) => [p[0], wide ? y0 : at(main, O.s + O.len, O.d || 0)[1] - 0.5, p[2]], g = kit.quads(), f = kit.quads(), N = 12;
    for (let k = 0; k < N; k++) { const x0 = -w + 2 * w * k / N, x1 = x0 + 2 * w / N, a = e(0, x0), b = e(0, x1), c = e(n, x1), d = e(n, x0); (wide ? g : f).q(a, b, c, d, wide ? PAL.biscuit : 0xe8447a, [a, b, c, d].map((p) => [p[0] / 13, p[2] / 13])); f.q(d, c, fl(c), fl(d), k % 2 ? 0xffffff : PAL.red); }
    for (const sd of [-1, 1]) { const a = e(0, sd * w), d = e(n, sd * w), a0 = wide ? fl(a) : up(a, -0.4); sd < 0 ? f.q(a, d, fl(d), a0, PAL.red) : f.q(d, a, a0, fl(d), PAL.red); }
    if (!g.empty) put('road', g.geo(), { key: 'rampa', name: 'Rampa' }); put('gloss', f.geo(), { key: 'rampa', name: 'Rampa' }); for (let k = 0; k < 2; k++) chevron(r, 1 + k * 3, 0, wide ? 8 : w * 1.3, wide ? (k ? 0xffffff : 0xfff3b0) : 0xffd23a, 0.06); }
  if (!mark.empty) put('gloss', mark.geo(), { key: 'znaceni', name: 'Značení', shadow: false });
  return { at, edge, other };
}
