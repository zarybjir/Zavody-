import { solids } from './solids-data.js';
import { slideWall } from './contact.js';
// ---------- Trať: pásy silnice, terén, dotazy na povrch ----------
// Svět pro simulaci tvoří analytické vrstvy (viz docs/NAVRH.md, oddíl 2): pásy vzniklé z křivek, výšková mapa
// terénu a jednoduché spouště. Stejná data používá vykreslování, takže hráč vidí to, s čím simulace počítá.
import { clamp, lerp, mulberry32 } from '../core/util.js';
import { surfId } from './tune.js';
import { buildScenery } from './scenery.js';

export const SPACING = 2;            // rozteč vzorků pásu (m)
const CELL = 8;                      // buňka prostorové mřížky (m)
export const EDGE = { none: 0, curb: 1, wall: 2 };
export const DECO = { '': 0, houses: 1, tunnel: 2 };   // podoba stěny: plot, řada domů, tunel (domy a tunel jsou vysoké)
export const HOUSE = 6;              // hloubka řady domů za okrajem silnice (m)
export const SKIP = 120;   // o kolik metrů trati smí auto poskočit mimo silnici (zkrácení přes terén), než ho hra vrátí
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - 3 * c + d - a) * t * t * t);
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const key = (x, z) => (Math.floor(x / CELL) + 2048) * 4096 + Math.floor(z / CELL) + 2048;
const SCN = new WeakMap();           // velké dekorace podle dat trati (stavba je drahá, tratě se v testech staví opakovaně)
const L = { u: 0, ur: 0, d: 0, ys: 0, hw: 0, rhx: 0, rhz: 0, rl: 1 };   // pracovní výsledek Ribbon.locate

// ---------- pás ----------
// Řídicí body { p: [x, y, z], w, bank, surf, L, R, bridge, drop, deco, gap }; vynechaná vlastnost se dědí z předchozího bodu.
// bridge = terén se silnici nepřizpůsobí (most); drop = terén se k silnici nedosypává, takže za okrajem zůstává
// přirozený svah nebo sráz (násep, římsa na úbočí); deco = podoba stěn (viz DECO); gap = mezera: úsek nemá povrch
// (skok přes propast), pás přes něj vede jen myšleně – pro polohu na trati a pro počítačové jezdce.
// Kladná odchylka d a strana R jsou vpravo ve směru jízdy. Kladné klopení sklání pravý okraj dolů.
export class Ribbon {
  constructor(def, id, fit) {
    this.id = id; this.closed = !!def.closed; this.ramp = !!def.ramp; this.glide = !!def.glide; this.kind = def.kind || 'main';
    const P = []; let prev = { w: 12, bank: 0, surf: 'cookie', L: 'none', R: 'none', bridge: false, drop: false, deco: '', gap: false };
    for (const p of def.points) { prev = { ...prev, ...p }; P.push(prev); }
    const n = P.length, at = (k) => (this.closed ? P[(k + n) % n] : P[clamp(k, 0, n - 1)]);
    const px = [], py = [], pz = [], hw = [], bank = [], surf = [], eL = [], eR = [], br = [], dr = [], dc = [], gp = [];
    const segs = this.closed ? n : n - 1;
    for (let k = 0; k < segs; k++) {
      const a = at(k - 1), b = at(k), c = at(k + 1), d = at(k + 2);
      const m = Math.max(1, Math.ceil(Math.hypot(c.p[0] - b.p[0], c.p[1] - b.p[1], c.p[2] - b.p[2]) / SPACING));
      for (let j = 0; j < m + (!this.closed && k === segs - 1 ? 1 : 0); j++) {
        const t = j / m;
        px.push(cr(a.p[0], b.p[0], c.p[0], d.p[0], t)); py.push(cr(a.p[1], b.p[1], c.p[1], d.p[1], t)); pz.push(cr(a.p[2], b.p[2], c.p[2], d.p[2], t));
        hw.push(lerp(b.w, c.w, t) / 2); bank.push(lerp(b.bank, c.bank, t));
        surf.push(surfId(b.surf)); eL.push(EDGE[b.L] || 0); eR.push(EDGE[b.R] || 0); br.push(b.bridge ? 1 : 0); dr.push(b.drop ? 1 : 0); dc.push(DECO[b.deco] || 0); gp.push(b.gap ? 1 : 0);
      }
    }
    if (fit) fit(px, py, pz, hw, bank, gp);   // odbočka: výška srovnaná s hlavní tratí tam, kde se silnice překrývají
    const N = this.n = px.length, F = (a) => Float64Array.from(a);
    for (let i = 0; i < N - (this.closed ? 0 : 1); i++) {   // dva vzorky nad sebou by v dotazech dělily nulou
      const j = (i + 1) % N;
      if (Math.hypot(px[j] - px[i], pz[j] - pz[i]) < 1e-6) throw new Error(`Pás ${def.kind || id}: dva shodné body za sebou (x = ${px[i].toFixed(1)}, z = ${pz[i].toFixed(1)})`);
    }
    this.px = F(px); this.py = F(py); this.pz = F(pz); this.hw = F(hw);
    this.surf = Uint8Array.from(surf); this.eL = Uint8Array.from(eL); this.eR = Uint8Array.from(eR); this.bridge = Uint8Array.from(br);
    this.drop = Uint8Array.from(dr); this.deco = Uint8Array.from(dc); this.gap = Uint8Array.from(gp);
    this.tx = new Float64Array(N); this.ty = new Float64Array(N); this.tz = new Float64Array(N);
    this.rx = new Float64Array(N); this.ry = new Float64Array(N); this.rz = new Float64Array(N);
    this.nx = new Float64Array(N); this.ny = new Float64Array(N); this.nz = new Float64Array(N);
    this.s = new Float64Array(N + 1);
    for (let i = 0; i < N; i++) {
      const a = this.closed ? (i + N - 1) % N : Math.max(0, i - 1), b = this.closed ? (i + 1) % N : Math.min(N - 1, i + 1);
      let tx = px[b] - px[a], ty = py[b] - py[a], tz = pz[b] - pz[a]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      const hl = Math.hypot(tx, tz) || 1, r0x = -tz / hl, r0z = tx / hl;                 // vodorovně vpravo
      const ux = -r0z * ty, uy = r0z * tx - r0x * tz, uz = r0x * ty;                     // r0 × t = nahoru bez klopení
      const cb = Math.cos(bank[i]), sb = Math.sin(bank[i]);
      const rx = r0x * cb - ux * sb, ry = -uy * sb, rz = r0z * cb - uz * sb;
      this.tx[i] = tx; this.ty[i] = ty; this.tz[i] = tz; this.rx[i] = rx; this.ry[i] = ry; this.rz[i] = rz;
      this.nx[i] = ry * tz - rz * ty; this.ny[i] = rz * tx - rx * tz; this.nz[i] = rx * ty - ry * tx;   // r × t
    }
    this.segs = this.closed ? N : N - 1;
    for (let i = 0; i < this.segs; i++) { const j = (i + 1) % N; this.s[i + 1] = this.s[i] + Math.hypot(px[j] - px[i], py[j] - py[i], pz[j] - pz[i]); }
    this.len = this.s[this.segs];
    // první mezera pásu: od gap0 do gap1 metrů od začátku (−1 = pás mezeru nemá)
    this.gap0 = this.gap1 = -1;
    for (let i = 0; i < this.segs; i++) if (this.gap[i]) { if (this.gap0 < 0) this.gap0 = this.s[i]; this.gap1 = this.s[i + 1]; } else if (this.gap0 >= 0) break;
  }

  // poloha bodu (x, z) vůči úseku i: podíl u (ur = neoříznutý), boční odchylka d, výška povrchu ys;
  // false = bod leží víc než 1 m před nebo za úsekem. V přesahu výška pokračuje ve sklonu úseku, aby sousední úseky
  // na svahu dávaly stejnou výšku a povrch nebyl schodovitý.
  locate(i, x, z) {
    const j = i + 1 === this.n ? 0 : i + 1;
    const ax = this.px[i], az = this.pz[i], bx = this.px[j] - ax, bz = this.pz[j] - az, l2 = bx * bx + bz * bz;
    let u = ((x - ax) * bx + (z - az) * bz) / l2;
    const over = u < 0 ? -u : u > 1 ? u - 1 : 0;
    if (over * over * l2 > 1) return false;
    const ur = u; u = clamp(u, 0, 1);
    let rx = lerp(this.rx[i], this.rx[j], u), ry = lerp(this.ry[i], this.ry[j], u), rz = lerp(this.rz[i], this.rz[j], u);
    const r3 = Math.hypot(rx, ry, rz); rx /= r3; ry /= r3; rz /= r3;
    const rl = Math.hypot(rx, rz), rhx = rx / rl, rhz = rz / rl;
    const d = ((x - ax - bx * u) * rhx + (z - az - bz * u) * rhz) / rl;
    L.u = u; L.ur = ur; L.d = d; L.ys = lerp(this.py[i], this.py[j], ur) + ry * d; L.hw = lerp(this.hw[i], this.hw[j], u);
    L.rhx = rhx; L.rhz = rhz; L.rl = rl;
    return true;
  }

  // index úseku pro vzdálenost s (uzavřený pás se přetáčí)
  index(s) {
    if (this.closed) s = ((s % this.len) + this.len) % this.len; else s = clamp(s, 0, this.len);
    let lo = 0, hi = this.segs - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (this.s[mid] <= s) lo = mid; else hi = mid - 1; }
    return lo;
  }

  // bod pásu ve vzdálenosti s a boční odchylce d → out { x, y, z, yaw, tx, ty, tz }
  at(s, d, out) {
    if (this.closed) s = ((s % this.len) + this.len) % this.len; else s = clamp(s, 0, this.len);
    const i = this.index(s), j = i + 1 === this.n ? 0 : i + 1, u = clamp((s - this.s[i]) / (this.s[i + 1] - this.s[i]), 0, 1);
    const rx = lerp(this.rx[i], this.rx[j], u), ry = lerp(this.ry[i], this.ry[j], u), rz = lerp(this.rz[i], this.rz[j], u);
    out.x = lerp(this.px[i], this.px[j], u) + rx * d; out.y = lerp(this.py[i], this.py[j], u) + ry * d; out.z = lerp(this.pz[i], this.pz[j], u) + rz * d;
    out.tx = lerp(this.tx[i], this.tx[j], u); out.ty = lerp(this.ty[i], this.ty[j], u); out.tz = lerp(this.tz[i], this.tz[j], u);
    out.yaw = Math.atan2(out.tx, out.tz);
    return out;
  }
}

// min Σ w_i (y_i − t_i)² + λ Σ (y_{i−1} − 2y_i + y_{i+1})²: pětidiagonální soustava (W + λ DᵀD) y = W t,
// Gaussova eliminace v pásu (matice je symetrická a pozitivně definitní, pivotování není potřeba)
function fair(t, w, lam) {
  const n = t.length, A = new Float64Array(n * 5), b = new Float64Array(n), at = (i, j) => i * 5 + (j - i + 2);   // sloupce i−2 … i+2
  for (let i = 0; i < n; i++) { A[at(i, i)] = w[i]; b[i] = w[i] * t[i]; }
  for (let i = 1; i < n - 1; i++) { const c = [i - 1, i, i + 1], v = [1, -2, 1]; for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) A[at(c[p], c[q])] += lam * v[p] * v[q]; }
  for (let i = 0; i < n; i++) for (let r = i + 1; r <= Math.min(n - 1, i + 2); r++) {
    const f = A[at(r, i)] / A[at(i, i)]; if (!f) continue;
    for (let j = i; j <= Math.min(n - 1, i + 2); j++) A[at(r, j)] -= f * A[at(i, j)];
    b[r] -= f * b[i];
  }
  const y = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) { let v = b[i]; for (let j = i + 1; j <= Math.min(n - 1, i + 2); j++) v -= A[at(i, j)] * y[j]; y[i] = v / A[at(i, i)]; }
  return y;
}

// ---------- trať ----------
export class Track {
  // výška povrchu hlavní trati v nejbližším místě silnice k bodu (x, y, z), na patře nejbližším výškou y: [výška, vzdálenost za okrajem]; daleko od trati null
  mainEdgeY(x, z, y, m=this.main) {
    let bk = 0, bd = Infinity;
    for (let k = 0; k < m.n; k++) { const d = (m.px[k] - x) ** 2 + (m.pz[k] - z) ** 2 + 16 * (m.py[k] - y) ** 2; if (d < bd) { bd = d; bk = k; } }   // patro trati podle výšky
    let best = null;
    for (const k of [bk - 1, bk]) {
      const kk = m.closed ? (k + m.n) % m.n : clamp(k, 0, m.segs - 1);
      if (!m.locate(kk, x, z)) continue;
      const c = lerp(m.py[kk], m.py[kk + 1 === m.n ? 0 : kk + 1], L.ur), out = Math.abs(L.d) - L.hw;
      if (!best || out < best[1]) best = [c + (L.ys - c) * (L.d ? clamp(L.d, -L.hw, L.hw) / L.d : 1), out, L.ys];   // klopení jen po okraj; [2] = rovina silnice prodloužená za okraj
    }
    return best;
  }
  // Kde se odbočka (souběžná cesta) v půdorysu překrývá s hlavní tratí, musí mít povrch stejnou výšku i klopení; jinak jedna
  // silnice visí nad druhou nebo se okraje rozcházejí a auto projíždí povrchem. V překryvu (a 3 m za ním) se střed
  // i okraje odbočky srovnají s povrchem hlavní trati; stoupání nebo klesání odbočky začne až po oddělení silnic.
  // Skutečný nadjezd (víc než 3 m nad tratí, auto pod ním projede) zůstane. Úprava se vyhladí (±4 vzorky).
  fitBranch(px, py, pz, hw, bank, gp, source) {
    const n = px.length, F = new Float64Array(n), ty = new Float64Array(n), tb = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), tl = Math.hypot(px[b] - px[a], pz[b] - pz[a]) || 1;
      const rx = -(pz[b] - pz[a]) / tl, rz = (px[b] - px[a]) / tl;   // vodorovně vpravo (jako v Ribbon)
      // Spojka začíná na galerii a končí na hlavním pásu.
      const support=source && i<n/2 ? source : this.main;
      // body napříč odbočkou, které leží přímo na hlavní silnici (na patře do 3 m od výšky odbočky)
      let n0 = 0, su = 0, sy = 0, suu = 0, suy = 0, umin = 1e9, umax = -1e9;
      for (let t = -1; t <= 1.001; t += 0.25) {
        const u = t * hw[i], E = this.mainEdgeY(px[i] + rx * u, pz[i] + rz * u, py[i], support);
        if (!E || E[1] > 0 || Math.abs(E[0] - py[i]) > 3) continue;
        n0++; su += u; sy += E[0]; suu += u * u; suy += u * E[0]; umin = Math.min(umin, u); umax = Math.max(umax, u);
      }
      if (!n0) continue;
      if (n0 >= 3 && umax - umin > 0.9 * hw[i]) {   // dost bodů: přímka proložená povrchem hlavní silnice
        const sl = (n0 * suy - su * sy) / (n0 * suu - su * su);
        ty[i] = (sy - sl * su) / n0; tb[i] = Math.asin(clamp(-sl, -0.5, 0.5));   // kladné klopení sklání pravý okraj dolů
      } else {   // jen dotyk okrajem: rovina hlavní silnice prodloužená pod celý průřez odbočky
        const um = su / n0, M = this.mainEdgeY(px[i] + rx * um, pz[i] + rz * um, py[i], support) || [sy / n0, 0, sy / n0];
        const Lh = this.mainEdgeY(px[i] - rx * hw[i], pz[i] - rz * hw[i], M[0], support), Rh = this.mainEdgeY(px[i] + rx * hw[i], pz[i] + rz * hw[i], M[0], support);
        const yL = Lh && Math.abs(Lh[2] - M[0]) < 2.5 ? Lh[2] : M[0], yR = Rh && Math.abs(Rh[2] - M[0]) < 2.5 ? Rh[2] : M[0];
        ty[i] = (yL + yR) / 2; tb[i] = Math.asin(clamp(-(yR - yL) / (2 * hw[i]), -0.5, 0.5));
      }
      F[i] = 1;
    }
    // klopení: v překryvu přesně podle hlavní silnice, do původního se vrací plynule během sedmi vzorků za překryvem
    const G = F.map((_, i) => { let mx = 0; for (let k = -3; k <= 3; k++) { const j = i + k; if (j >= 0 && j < n) mx = Math.max(mx, F[j]); } return mx; });
    const T0 = Float64Array.from(py);
    for (let i = 0; i < n; i++) {
      if (F[i] > 0) { T0[i] = ty[i]; bank[i] = tb[i]; continue; }
      let w = 0, sw = 0, bk = 0, yw = 0;
      for (let k = -4; k <= 4; k++) { const j = i + k; if (j < 0 || j >= n) continue; const q = 5 - Math.abs(k); w += G[j] * q; sw += q; if (F[j] > 0) { bk += tb[j] * q; yw += q; } }
      if (w > 0 && yw) bank[i] += (bk / yw - bank[i]) * w / sw;
    }
    // Výška: v překryvu tvrdá podmínka (váha 1e6: povrch odbočky leží přesně v rovině hlavní silnice), jinde původní
    // výška s malou vahou a bez prudkých zlomů sklonu (druhá diference, váha FAIR). Stoupání, které se kvůli překryvu
    // posune za oddělení silnic, se tak rozloží do delšího úseku. Skok (mezera) a jeho okolí si původní výšku drží.
    const wt = new Float64Array(n), FAIR = 1000;
    for (let i = 0; i < n; i++) { let jump = false; for (let k = -3; k <= 3; k++) if (gp[i + k]) jump = true; wt[i] = jump ? 400 : F[i] > 0 ? 1e6 : 0.1; if (jump) T0[i] = py[i]; }
    if (F.some((x) => x > 0)) { const y = fair(T0, wt, FAIR); for (let i = 0; i < n; i++) py[i] = y[i]; }
    return F;
  }



  constructor(def) {
    this.def = def;
    this.def = def; this.id = def.id; this.name = def.name;
    this.ribs = [new Ribbon({ ...def.main, kind: 'main' }, 0)];
    this.main = this.ribs[0]; this.len = this.main.len;
    for (const b of def.branches || []) {
      const src=b.linkFrom ? this.ribs.find(other=>other.name===b.linkFrom) : null;
      let fitted = null;
      const r = new Ribbon({ ...b, kind: 'branch' }, this.ribs.length, (px, py, pz, hw, bank, gp) => { fitted = this.fitBranch(px, py, pz, hw, bank, gp, src); }); this.ribs.push(r);
      r.fitted = fitted;   // váha srovnání s hlavní tratí po vzorcích (pro terén)
      // místo na hlavní trati, kde odbočka začíná a končí: poloha na odbočce se přepočítává na vzdálenost po hlavní trati
      r.ms0 = this.nearestMain(r.px[0], r.py[0], r.pz[0]); r.ms1 = this.nearestMain(r.px[r.n - 1], r.py[r.n - 1], r.pz[r.n - 1]);
      if(b.linkFrom){
        const start=this.nearestMain(r.px[0],r.py[0],r.pz[0],src);
        r.ms0=src.ms0+start/src.len*(src.ms1-src.ms0);
        r.link=true;
      }
      if (this.main.closed && r.ms1 < r.ms0) r.ms1 += this.len;
      // name = jméno z dat trati; ai = [a, b]: s jakou pravděpodobností cestu zvolí nejslabší a nejlepší počítačový jezdec
      // (riskantní zkratka [0, 0.7], bezpečná [0.45, 0.8])
      r.name = b.id; r.ai = b.ai || [0.1, 0.75]; r.drift = b.drift || null;   // drift = úsek [od, do], kde soupeř na odbočce smí smykem (viz ai.js)
      // povrch odbočky v ústí: kde střed úseku leží na hlavní silnici (stejná úroveň), platí povrch hlavní trati,
      // takže se jízdní vlastnosti i vzhled v překryvu shodují a přechod povrchu běží napříč oběma silnicemi
      { const m = this.main; for (let i = 0; i < r.segs; i++) { const j = (i + 1) % r.n, x = (r.px[i] + r.px[j]) / 2, y = (r.py[i] + r.py[j]) / 2, z = (r.pz[i] + r.pz[j]) / 2;
        let bk = -1, bd = Infinity; for (let k = 0; k < m.n; k++) { const dx = m.px[k] - x, dz = m.pz[k] - z, d = dx * dx + dz * dz; if (d < bd && Math.abs(m.py[k] - y) < 1.5) { bd = d; bk = k; } }
        if (bk >= 0 && bd < m.hw[bk] * m.hw[bk] && !m.gap[Math.min(bk, m.segs - 1)]) r.surf[i] = m.surf[Math.min(bk, m.segs - 1)]; } }
    }
    this.branches = this.ribs.filter((r) => r.kind === 'branch');
    this.pads = [];
    const A = {}, B = {};
    for (const o of def.objects || []) {
      if (def.ways && ((o.way !== undefined && o.way !== (def.way || 0)) || (o.rib && !this.branches.some((b) => b.name === o.rib)))) continue;   // objekt jiné z přepínaných cest
      if (o.t === 'boost') {   // zrychlovací pás na hlavní trati, nebo na odbočce (rib = její jméno)
        const r = o.rib ? this.branches.find((b) => b.name === o.rib) : this.main;
        this.pads.push({ rib: r.id, s0: o.s, s1: o.s + (o.len || 6), d: o.d || 0, hw: (o.w || 4) / 2 });
      }
      if (o.t === 'ramp') {   // rampa = krátký rovný pás položený na hlavní trať nebo na odbočku (rib = její jméno); bank = klopení na začátku podle silnice
        // glide = po odrazu z rampy auto plachtí (viz kart.js); taková rampa stojí před větší propastí
        const r = o.rib ? this.branches.find((b) => b.name === o.rib) : this.main;
        const len = o.len || 7, start = o.atGap ? r.gap0 - len : o.s; r.at(start, o.d || 0, A); r.at(start + len, o.d || 0, B);
        this.ribs.push(new Ribbon({ ramp: true, glide: !!o.glide, kind: 'ramp', points: [
          { p: [A.x, A.y - 0.05, A.z], w: o.w || 4, bank: o.bank || 0, L: 'none', R: 'none' }, { p: [B.x, B.y + (o.h || 1.6), B.z], bank: 0 }] }, this.ribs.length));
      }
    }
    this.buildTerrain(def.terrain || {});
    this.buildGrid();
    this.openJunctions();
    this.buildGuards();
    this.buildHouses();
  }

  // nejbližší místo hlavní trati k bodu (celá trať, jen při stavbě)
  nearestMain(x, y, z, m=this.main) {
    let best = Infinity, bs = 0;
    for (let i = 0; i < m.n; i++) { const d = Math.hypot(m.px[i] - x, (m.py[i] - y) * 3, m.pz[i] - z); if (d < best) { best = d; bs = m.s[i]; } }
    return bs;
  }

  // ---------- terén ----------
  buildTerrain(t) {
    const size = this.size = t.size || 600, res = this.res = t.res || 120, n = res + 1, cell = this.cell = size / res;
    const h = this.h = new Float64Array(n * n); this.tsurf = surfId(t.surf || 'crumbs');
    this.lakeY = t.lake === undefined ? null : t.lake;   // hladina (čokoládové jezero); auto, které do něj spadne, se vrací na trať
    // šum: náhodné hodnoty v hrubé mřížce, hladce interpolované
    const amp = t.amp === undefined ? 1.5 : t.amp, sc = t.scale || 60, gn = Math.ceil(size / sc) + 2, rnd = mulberry32(t.seed || 1);
    const g = Float64Array.from({ length: gn * gn }, () => rnd() * 2 - 1);
    for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
      const x = ix * cell - size / 2, z = iz * cell - size / 2, fx = ix * cell / sc, fz = iz * cell / sc;
      const gx = Math.floor(fx), gz = Math.floor(fz), ux = smooth(fx - gx), uz = smooth(fz - gz);
      let y = (t.base || 0) + amp * lerp(lerp(g[gz * gn + gx], g[gz * gn + gx + 1], ux), lerp(g[(gz + 1) * gn + gx], g[(gz + 1) * gn + gx + 1], ux), uz);
      for (const k of t.hills || []) { const dx = x - k.x, dz = z - k.z; y += k.h * Math.exp(-(dx * dx + dz * dz) / (k.r * k.r)); }
      // Volitelné stupňovité terasy: zachovat širokou plošinu a měkkou hranu.
      // Silnice se přizpůsobí až níže, proto neměníme jízdní pásy.
      for(const terrace of t.terraces||[]){
        const d=Math.hypot((x-terrace.x)/(terrace.rx||terrace.r),(z-terrace.z)/(terrace.rz||terrace.r));
        const blend=(1-smooth((d-.55)/.45))*(terrace.strength??1);
        const step=terrace.step,level=Math.floor(y/step),u=y/step-level;
        const stepped=(level+smooth((u-.66)/.26))*step;
        y=lerp(y,stepped,blend);
      }
      h[iz * n + ix] = y;
    }
    // přizpůsobení silnici: terén pod pásem a v jeho okolí se plynule dotáhne těsně pod silnici (mosty se vynechávají)
    const margin = t.margin || 12, w = new Float64Array(n * n), tg = new Float64Array(n * n);
    for (const r of this.ribs) {
      if (r.ramp) continue;
      for (let i = 0; i < r.n; i++) {
        if (r.bridge[i] || r.gap[i]) continue;
        const rl = Math.hypot(r.rx[i], r.rz[i]), rhx = r.rx[i] / rl, rhz = r.rz[i] / rl, hw = r.hw[i], R = hw + margin;
        const x0 = Math.max(0, Math.ceil((r.px[i] - R + size / 2) / cell)), x1 = Math.min(res, Math.floor((r.px[i] + R + size / 2) / cell));
        const z0 = Math.max(0, Math.ceil((r.pz[i] - R + size / 2) / cell)), z1 = Math.min(res, Math.floor((r.pz[i] + R + size / 2) / cell));
        for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
          const dx = ix * cell - size / 2 - r.px[i], dz = iz * cell - size / 2 - r.pz[i];
          const lat = dx * rhx + dz * rhz, along = -dx * rhz + dz * rhx;
          const dd = Math.hypot(Math.max(Math.abs(lat) - hw, 0), Math.max(Math.abs(along) - SPACING, 0));
          const v = iz * n + ix, target = r.py[i] + r.ry[i] * clamp(lat / rl, -hw, hw) - 0.3;
          const mar = r.drop[i] && h[v] < target ? 5 : margin;   // u srázu se terén k silnici nedosypává, jen odkopává
          const wt = 1 - smooth((dd - 1.5) / (mar - 1.5));
          if (wt > w[v] + 1e-9 || (wt > w[v] - 1e-9 && wt > 0 && target < tg[v])) { w[v] = wt; tg[v] = target; }
        }
      }
    }
    for (let v = 0; v < h.length; v++) h[v] = lerp(h[v], tg[v], w[v]);
    // pod úsekem odbočky srovnaným s hlavní tratí (a buňku za jejím okrajem) terén nesmí přečnívat povrch odbočky:
    // vrchol mřížky, kterému dala výšku hlavní trať, by jinak mezi vrcholy vystoupil nad okraj odbočky
    // Totéž pod mostem: u konce mostu na svahu by přirozený terén mezi vrcholy vystoupil nad mostovku.
    for (const r of this.ribs) if (!r.ramp) for (let i = 0; i < r.n; i++) {
      let near = !!r.bridge[i]; if (r.fitted) for (let k = -8; k <= 8 && !near; k++) near = r.fitted[i + k] > 0;   // i přechod těsně za překryvem
      if (!near || r.gap[i]) continue;
      const rl = Math.hypot(r.rx[i], r.rz[i]), rhx = r.rx[i] / rl, rhz = r.rz[i] / rl, hw = r.hw[i], R = hw + cell;
      const x0 = Math.max(0, Math.ceil((r.px[i] - R + size / 2) / cell)), x1 = Math.min(res, Math.floor((r.px[i] + R + size / 2) / cell));
      const z0 = Math.max(0, Math.ceil((r.pz[i] - R + size / 2) / cell)), z1 = Math.min(res, Math.floor((r.pz[i] + R + size / 2) / cell));
      for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
        const dx = ix * cell - size / 2 - r.px[i], dz = iz * cell - size / 2 - r.pz[i], lat = dx * rhx + dz * rhz, along = -dx * rhz + dz * rhx;
        if (Math.abs(lat) > R || Math.abs(along) > SPACING + cell / 2) continue;
        const v = iz * n + ix; h[v] = Math.min(h[v], r.py[i] + r.ry[i] * clamp(lat / rl, -hw, hw) - 0.3);
      }
    }
    let min = Infinity;
    for (let v = 0; v < h.length; v++) if (h[v] < min) min = h[v];
    // Křížení nových viaduktů: terén pod vozovkou nesmí přikrýt spodní patro.
    if(this.def.extension)for(const r of this.ribs){
      if(r.ramp)continue;
      for(let i=0;i<r.segs;i++){
        if(r.gap[i])continue;
        const radius=r.hw[i]+cell,dx0=r.px[i]+size/2,dz0=r.pz[i]+size/2;
        for(let z=Math.ceil((dz0-radius)/cell);z<=(dz0+radius)/cell;z++)
          for(let x=Math.ceil((dx0-radius)/cell);x<=(dx0+radius)/cell;x++){
            const dx=x*cell-dx0,dz=z*cell-dz0;
            if(Math.abs(dx*r.tx[i]+dz*r.tz[i])>2.6 || x<0 || x>res || z<0 || z>res)continue;
            const y=r.py[i]+r.ry[i]*(dx*r.rx[i]+dz*r.rz[i])-.35;
            h[z*n+x]=Math.min(h[z*n+x],y);
          }
      }
    }
    this.killY = min - 30;
  }

  terrainH(x, z) {
    const n = this.res + 1, fx = clamp((x + this.size / 2) / this.cell, 0, this.res - 1e-6), fz = clamp((z + this.size / 2) / this.cell, 0, this.res - 1e-6);
    const ix = Math.floor(fx), iz = Math.floor(fz), ux = fx - ix, uz = fz - iz, h = this.h, v = iz * n + ix;
    return lerp(lerp(h[v], h[v + 1], ux), lerp(h[v + n], h[v + n + 1], ux), uz);
  }

  // ---------- prostorová mřížka úseků ----------
  buildGrid() {
    const lists = new Map();
    for (const r of this.ribs) for (let i = 0; i < r.segs; i++) {
      if (r.gap[i]) continue;   // mezera nemá povrch ani stěny
      const j = (i + 1) % r.n, m = Math.max(r.hw[i], r.hw[j]) + 2 + (r.deco[i] === DECO.houses ? HOUSE : 0);   // řada domů sahá HOUSE metrů za okraj
      const x0 = Math.floor((Math.min(r.px[i], r.px[j]) - m) / CELL), x1 = Math.floor((Math.max(r.px[i], r.px[j]) + m) / CELL);
      const z0 = Math.floor((Math.min(r.pz[i], r.pz[j]) - m) / CELL), z1 = Math.floor((Math.max(r.pz[i], r.pz[j]) + m) / CELL);
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
        const k = (cx + 2048) * 4096 + cz + 2048; let a = lists.get(k); if (!a) lists.set(k, a = []);
        a.push(r.id * 65536 + i);
      }
    }
    this.grid = new Map(); for (const [k, a] of lists) this.grid.set(k, Int32Array.from(a));
  }

  // stěna končí tam, kde by stála na jiném pásu (napojení odbočky, rampa) – autor trati to nemusí hlídat ručně
  openJunctions() {
    for (const r of this.ribs) for (const side of [-1, 1]) {
      const e = side < 0 ? r.eL : r.eR, inside = new Uint8Array(r.n);
      for (let i = 0; i < r.n; i++) {
        if (e[i] !== EDGE.wall) continue;
        const x = r.px[i] + r.rx[i] * r.hw[i] * side, y = r.py[i] + r.ry[i] * r.hw[i] * side, z = r.pz[i] + r.rz[i] * r.hw[i] * side;
        const cell = this.grid.get(key(x, z)); if (!cell) continue;
        for (const code of cell) {
          const o = this.ribs[code >> 16]; if (o === r || o.ramp) continue;
          if (o.locate(code & 65535, x, z) && Math.abs(L.d) < L.hw - 0.3 && Math.abs(L.ys - y) < 1.5) { inside[i] = 1; break; }
        }
      }
      for (let i = 0; i < r.segs; i++) if (inside[i] || inside[(i + 1) % r.n]) e[i] = EDGE.none;
    }
  }

  // Neviditelné zábradlí pro asistenta (k.assist): gL/gR = 1 na úsecích, kde okraj silnice nevede do jiné silnice
  // (křižovatka, odbočka) a kde silnice není mezera ani rampa. Zábradlí drží auto na trati i tam, kde stěna není.
  buildGuards() {
    for (const r of this.ribs) for (const side of [-1, 1]) {
      const g = new Uint8Array(r.n), open = new Uint8Array(r.n); if (side < 0) r.gL = g; else r.gR = g;
      if (r.ramp) continue;
      for (let i = 0; i < r.n; i++) {
        const x = r.px[i] + r.rx[i] * r.hw[i] * side, y = r.py[i] + r.ry[i] * r.hw[i] * side, z = r.pz[i] + r.rz[i] * r.hw[i] * side;
        const cell = this.grid.get(key(x, z)); if (!cell) continue;
        for (const code of cell) {
          const o = this.ribs[code >> 16]; if (o === r) continue;
          if (o.locate(code & 65535, x, z) && Math.abs(L.d) < L.hw && Math.abs(L.ys - y) < 2.5) { open[i] = 1; break; }
        }
      }
      for (let i = 0; i < r.segs; i++) g[i] = (open[i] && open[(i + 1) % r.n]) || r.gap[i] ? 0 : 1;   // v klínu mezi dvěma silnicemi nesmí zůstat díra
    }
  }

  // Řady domů (deco houses): hL/hR = 1 na úsecích, kde dům opravdu stojí. Dům zabírá pruh HOUSE metrů za okrajem silnice;
  // kde by zasahoval do jiné silnice (návrat odbočky, souběžná cesta), nestaví se a zůstává jen plot. Podle téhož pole
  // se domy kreslí a podle něj jsou neprůjezdné i zezadu.
  buildHouses() {
    for (const r of this.ribs) for (const side of [-1, 1]) {
      const h = new Uint8Array(r.n), bad = new Uint8Array(r.n), e = side < 0 ? r.eL : r.eR; if (side < 0) r.hL = h; else r.hR = h;
      for (let i = 0; i < r.n; i++) {
        if (r.deco[i] !== DECO.houses && r.deco[i > 0 ? i - 1 : r.n - 1] !== DECO.houses) continue;
        for (const o of [1.5, 3.5, HOUSE + 0.5]) {
          const w = (r.hw[i] + o) * side, x = r.px[i] + r.rx[i] * w, y = r.py[i] + r.ry[i] * w, z = r.pz[i] + r.rz[i] * w;
          const cell = this.grid.get(key(x, z)); if (!cell) continue;
          for (const code of cell) {
            const q = this.ribs[code >> 16]; if (q === r || q.ramp) continue;
            if (q.locate(code & 65535, x, z) && Math.abs(L.d) < L.hw + 1 && Math.abs(L.ys - y) < 5) { bad[i] = 1; break; }
          }
          if (bad[i]) break;
        }
      }
      for (let i = 0; i < r.segs; i++) h[i] = e[i] === EDGE.wall && r.deco[i] === DECO.houses && !bad[i] && !bad[(i + 1) % r.n] ? 1 : 0;
    }
  }

  // ---------- dotazy ----------
  // Povrch pod bodem: nejvyšší plocha, která není výš než y + stepUp (mosty, tunely a patra).
  // q = { y, nx, ny, nz, surf, rib (−1 = terén), i, s, d, hw, ramp, glide, ms }; ms = vzdálenost po hlavní trati, pokud bod leží
  // na hlavní trati nebo na odbočce (poloha na odbočce se přepočítá na úsek hlavní trati, který odbočka nahrazuje), jinak NaN
  // prefer: pás, který má ve stejné výšce (do 3 cm) přednost – pás, po kterém auto právě jede; jinak hlavní trať
  ground(x, y, z, stepUp, q, rejoin = false, prefer = 0) {
    const top = y + stepUp; let best = -1e9, score = -1e9, bRib = null, bI = 0, bU = 0, bD = 0, bHw = 0;
    const cell = this.grid.get(key(x, z));
    if (cell) for (let c = 0; c < cell.length; c++) {
      const r = this.ribs[cell[c] >> 16], i = cell[c] & 65535;
      // ve stejné výšce (srovnaný překryv, viz fitBranch) má přednost pás prefer
      if (!r.locate(i, x, z) || Math.abs(L.d) > L.hw || L.ys + (r.id === prefer ? 0.03 : 0) <= score) continue;
      // Výjezd z trávy přes nízkou obrubu. Nikdy nezvedat na most nad autem.
      if (L.ys > top && !(rejoin && !r.bridge[i] && !r.ramp && L.ys - y <= 2 &&
          Math.abs(L.d) > L.hw - 1.5 && (!r.deco[i] || (L.d > 0 ? r.eR[i] : r.eL[i]) === EDGE.curb))) continue;
      // povrch končí přesně na hraně mezery a na konci rampy (jinde přesah úseku vyhlazuje napojení)
      if (L.ur < 0 ? (i > 0 ? r.gap[i - 1] : r.ramp) : L.ur > 1 && (i + 1 < r.segs ? r.gap[i + 1] : r.ramp)) continue;
      best = L.ys; score = L.ys + (r.id === prefer ? 0.03 : 0); bRib = r; bI = i; bU = L.u; bD = L.d; bHw = L.hw;
    }
    const th = this.terrainH(x, z);
    if (!bRib || (th <= top && th > best + 0.5)) {
      const e = this.cell * 0.5, gx = this.terrainH(x + e, z) - this.terrainH(x - e, z), gz = this.terrainH(x, z + e) - this.terrainH(x, z - e);
      const l = Math.hypot(gx, 2 * e, gz);
      q.y = th; q.nx = -gx / l; q.ny = 2 * e / l; q.nz = -gz / l; q.surf = this.tsurf; q.rib = -1; q.ramp = false; q.glide = false; q.d = 0; q.hw = 0; q.ms = NaN;
      return q;
    }
    const r = bRib, i = bI, j = i + 1 === r.n ? 0 : i + 1;
    let nx = lerp(r.nx[i], r.nx[j], bU), ny = lerp(r.ny[i], r.ny[j], bU), nz = lerp(r.nz[i], r.nz[j], bU); const l = Math.hypot(nx, ny, nz);
    q.y = best; q.nx = nx / l; q.ny = ny / l; q.nz = nz / l; q.surf = r.surf[i]; q.rib = r.id; q.ramp = r.ramp; q.glide = r.glide; q.i = i;
    q.s = r.s[i] + bU * (r.s[i + 1] - r.s[i]); q.d = bD; q.hw = bHw;
    q.ms = r.id === 0 ? q.s : r.kind === 'branch' ? (r.ms0 + q.s / r.len * (r.ms1 - r.ms0)) % this.len : NaN;
    return q;
  }

  // pás jiný než id, na jehož povrchu leží bod (x, y, z), bez ohledu na přednost v ground (rampy se nepočítají); jinak null
  onOtherRoad(x, y, z, id, margin=0) {
    const cell = this.grid.get(key(x, z)); if (!cell) return null;
    for (let c = 0; c < cell.length; c++) {
      const r = this.ribs[cell[c] >> 16]; if (r.id === id || r.ramp) continue;
      if (r.locate(cell[c] & 65535, x, z) && Math.abs(L.d) < L.hw+margin && Math.abs(L.ys - y) < 2.5+margin) return r;
    }
    return null;
  }

  // Srážka kruhu (auto, střela) se stěnami pásů: posune polohu a upraví rychlost. Vrací rychlost nárazu (0 = bez nárazu)
  // a do k.wtx, k.wtz uloží směr stěny po směru pásu.
  walls(k, T) {
    // Stěna může vůz zatlačit zpět do dekorace nebo do sousední buňky.
    // Opakujeme jen po skutečném posunu a ponecháme tečnu nejsilnějšího nárazu.
    let best=0,tx=k.wtx,tz=k.wtz;
    for(let i=0;i<5;i++){
      const x=k.x,z=k.z,hit=this.resolveContacts(k,T);
      if(hit>best){best=hit;tx=k.wtx;tz=k.wtz;}
      if((k.x-x)**2+(k.z-z)**2<1e-8)break;
    }
    if(best){k.wtx=tx;k.wtz=tz;}
    return best;
  }

  resolveContacts(k,T){
    let hit = this.bump(k, T);
    const cell = this.grid.get(key(k.x, k.z)); if (!cell) return hit;
    for (let c = 0; c < cell.length; c++) {
      const r = this.ribs[cell[c] >> 16], i = cell[c] & 65535;
      if (!r.locate(i, k.x, k.z)) continue;
      const side = L.d >= 0 ? 1 : -1;
      if (r.ramp) {   // rampa je plný klín: najet se na ni dá jen zepředu, boky a zadní čelo jsou pevné
        const dy = k.y - L.ys; if (dy > -0.45 || dy < -3 || L.ur < 0 || L.ur > 1) continue;
        const sideIn = L.hw + T.radius - Math.abs(L.d); if (sideIn <= 0) continue;
        const along = r.s[i] + L.u * (r.s[i + 1] - r.s[i]), backIn = r.len - along + T.radius;
        const tl = Math.hypot(r.tx[i], r.tz[i]) || 1;
        let nx = L.rhx * side, nz = L.rhz * side, pen = sideIn;
        if (backIn < pen && i === r.segs - 1) { nx = r.tx[i] / tl; nz = r.tz[i] / tl; pen = backIn; }
        const push = Math.min(0.3, pen); k.x += nx * push; k.z += nz * push;
        const vo = -(k.vx * nx + k.vz * nz); if (vo > 0) { slideWall(k, nx, nz, vo, T); if (vo > hit) { hit = vo; k.wtx = nz; k.wtz = -nx; } }
        continue;
      }
      const real = (side > 0 ? r.eR[i] : r.eL[i]) === EDGE.wall, solid = (m) => (side > 0 ? r.eR[m] : r.eL[m]) === EDGE.wall || (k.assist && (side > 0 ? r.gR[m] : r.gL[m]) === 1);
      // Virtuální zábradlí drží vůz zevnitř, ale nezablokuje návrat zvenku.
      if (!solid(i)) continue;
      // Po doskoku za nízký plot lze vyjet z terénu zpět. Domy a tunely zůstávají pevné.
      if (Math.abs(L.d) >= L.hw && (!real || (k.ground && k.rib < 0 && !r.deco[i] && !r.bridge[i]))) continue;
      const hs = side > 0 ? r.hR : r.hL;
      if (hs[i] === 1 && Math.abs(L.d) >= L.hw + T.radius && Math.abs(L.d) < L.hw + HOUSE + T.radius && k.y - L.ys >= -1 && k.y - L.ys <= 8) {
        // Auto je v půdorysu domu (přijelo terénem zezadu nebo od konce řady). Řada domů je pevný blok: auto vytlačí
        // nejbližší stěna – zadní, nebo štít na konci řady.
        const j = i + 1 === r.n ? 0 : i + 1, bx = r.px[j] - r.px[i], bz = r.pz[j] - r.pz[i], bl = Math.hypot(bx, bz);
        const pv = i > 0 ? i - 1 : r.closed ? r.segs - 1 : -1, nx = i + 1 < r.segs ? i + 1 : r.closed ? 0 : -1;
        const back = L.hw + HOUSE + T.radius - Math.abs(L.d);
        const c0 = pv < 0 || !hs[pv] ? L.ur * bl + T.radius : L.ur < 0 ? 0 : 1e9, c1 = nx < 0 || !hs[nx] ? (1 - L.ur) * bl + T.radius : L.ur > 1 ? 0 : 1e9;
        let wx = L.rhx * side, wz = L.rhz * side, dep = back;
        if (c0 <= c1 && c0 < dep) { wx = -bx / bl; wz = -bz / bl; dep = c0; } else if (c1 < dep) { wx = bx / bl; wz = bz / bl; dep = c1; }
        if (dep > 0) {
          const push = Math.min(0.15, dep), vo = -(k.vx * wx + k.vz * wz);
          k.x += wx * push; k.z += wz * push;
          if (vo > 0) {
            slideWall(k,wx,wz,vo,T);
            if (vo > hit) { hit = vo; k.wtx = wz; k.wtz = -wx; }
          }
        }
        continue;
      }
      if (L.ur < 0 || L.ur > 1) {   // přesah za konec úseku platí jen tam, kde stěna pokračuje na sousedním úseku
        const m = L.ur < 0 ? (i > 0 ? i - 1 : r.closed ? r.segs - 1 : -1) : (i + 1 < r.segs ? i + 1 : r.closed ? 0 : -1);
        if (m < 0 || !solid(m)) continue;
      }
      const dy = k.y - L.ys, ad = Math.abs(L.d);
      // def.fence = výška, do které okraj drží i auto ve skoku (jen u silnice, ze které vyskočilo; plachtění přes propast ne)
      const own = this.def.fence && !k.ground && !k.glide && k.rib >= 0 && r.id === (this.ribs[k.rib]?.ramp ? 0 : k.rib) && (r.id || k.ms !== k.ms || Math.abs(((r.s[i] - k.ms) % r.len + r.len * 1.5) % r.len - r.len / 2) < 90);
      if (dy < (own ? -3 : -1) || dy > (r.deco[i] ? 8 : own ? this.def.fence : T.wallH)) continue;
      if (Math.abs(ad - L.hw) >= T.radius) continue;
      const inside = ad < L.hw, push = ((inside ? L.hw - T.radius : L.hw + T.radius) - ad) * side * L.rl;
      k.x += L.rhx * push; k.z += L.rhz * push;
      const nrm = inside ? -side : side, wx = L.rhx * nrm, wz = L.rhz * nrm, vo = -(k.vx * wx + k.vz * wz);
      if (vo > 0) {
        // zábradlí asistenta je měkké: auto po něm sklouzne bez odrazu, skoro bez ztráty rychlosti a bez hlášení nárazu
        if(real)slideWall(k,wx,wz,vo,T);
        else {
          const f=1-.02*Math.min(1,vo/(Math.hypot(k.vx,k.vz)||1));
          k.vx=(k.vx+wx*vo)*f;k.vz=(k.vz+wz*vo)*f;
        }
        if (real && vo > hit) { hit = vo; k.wtx = L.rhz; k.wtz = -L.rhx; }
      }
    }
    return hit;
  }

  // Stavby nejsou v seznamu pro vykreslení sladkostí. Sdílejí s nimi
  // prostorovou mřížku, takže náklady dotazu nezávisí na velikosti mapy.
  structures(){
    const out=[...(this.def.spires||[])],m=this.main;
    if(this.def.scenery===false||this.def.arena)return out;
    const data=solids[this.id+(this.def.extension?'+':'')]||[];
    for(let i=0;i<data.length;i+=3){
      const x=data[i]*1.25,z=data[i+1]*1.25,y=this.terrainH(x,z);
      out.push({x,y,z,r:.67,top:y+data[i+2]});
    }
    for(const side of [-1,1]){
      const p=m.at(1.05,side*(m.hw[0]+1.2),{});
      out.push({...p,r:.47,top:p.y+6.2});
      if(this.id!=='zkusebni')continue;
      const a=m.bridge.indexOf(1),b=m.bridge.lastIndexOf(1);
      if(a<0)continue;
      for(const s of [m.s[a]+8,m.s[b]-12]){
        const q=m.at(s,side*(m.hw[m.index(s)]+1.5),{});
        out.push({x:q.x,z:q.z,y:this.terrainH(q.x,q.z),r:1.18,top:q.y+4.6});
      }
    }
    return out;
  }

  // Velké dekorace krajiny (sim/scenery.js); seznam se staví až při prvním použití.
  get scenery() {
    if (!this._scn) {
      let sc = SCN.get(this.def); if (sc) return this._scn = sc;
      sc = this._scn = buildScenery(this); SCN.set(this.def, sc); const g = sc.cells = new Map();
      sc.solid=sc.items.concat(this.structures());
      sc.solid.forEach((o, n) => {
        const m = o.r + 2;
        for (let cx = Math.floor((o.x - m) / CELL); cx <= Math.floor((o.x + m) / CELL); cx++) for (let cz = Math.floor((o.z - m) / CELL); cz <= Math.floor((o.z + m) / CELL); cz++) {
          const q = (cx + 2048) * 4096 + cz + 2048; let a = g.get(q); if (!a) g.set(q, a = []); a.push(n);
        }
      });
    }
    return this._scn;
  }

  // Náraz do velké dekorace: pevný válec, auto (střela, objekt) se odrazí jako od stěny. Vrací rychlost nárazu.
  bump(k, T) {
    const sc = this.scenery, cell = sc.cells.get(key(k.x, k.z)); if (!cell) return 0;
    let hit = 0;
    for (let c = 0; c < cell.length; c++) {
      const o = sc.solid[cell[c]], dx = k.x - o.x, dz = k.z - o.z, rr = o.r + T.radius, d2 = dx * dx + dz * dz;
      if (d2 >= rr * rr || k.y > o.top || k.y < o.y - 3) continue;
      const d=Math.sqrt(d2),speed=d?0:Math.hypot(k.vx,k.vz);
      const wx=d?dx/d:speed?-k.vx/speed:1,wz=d?dz/d:speed?-k.vz/speed:0;
      const vo=-(k.vx*wx+k.vz*wz);
      k.x = o.x + wx * rr; k.z = o.z + wz * rr;
      if (vo > 0) {
        slideWall(k,wx,wz,vo,T);
        if (vo > hit) { hit = vo; k.wtx = wz; k.wtz = -wx; }
      }
    }
    return hit;
  }

  // Vzdálenost po hlavní trati nejblíž bodu (x, z); hledá jen v okolí poslední známé hodnoty, takže se na křížení
  // nepřeskočí na druhé patro. Používá se, když auto nestojí přímo na silnici (vzduch, terén). Počítají se i odbočky
  // (přepočtené na vzdálenost po hlavní trati): auto, které jede terénem vedle souběžné cesty, postupuje podle ní.
  mainS(x, z, hint) {
    const r = this.main, i0 = r.index(hint); let best = Infinity, bs = hint;
    for (let k = -30; k <= 30; k++) {
      if (!r.closed && (i0 + k < 0 || i0 + k >= r.segs)) continue;
      const i = ((i0 + k) % r.n + r.n) % r.n, j = (i + 1) % r.n;
      const bx = r.px[j] - r.px[i], bz = r.pz[j] - r.pz[i], u = clamp(((x - r.px[i]) * bx + (z - r.pz[i]) * bz) / (bx * bx + bz * bz), 0, 1);
      const dx = x - r.px[i] - bx * u, dz = z - r.pz[i] - bz * u, d2 = dx * dx + dz * dz;
      if (d2 < best) { best = d2; bs = r.s[i] + u * (r.s[i + 1] - r.s[i]); }
    }
    for (const b of this.branches) {
      let rel = hint - b.ms0; if (r.closed) { if (rel < -this.len / 2) rel += this.len; else if (rel > this.len / 2) rel -= this.len; }
      const k = (b.ms1 - b.ms0) / b.len;   // metry hlavní trati na metr odbočky
      if (rel < -60 || rel > b.ms1 - b.ms0 + 60) continue;
      for (let i = 0; i < b.segs; i++) {
        if (Math.abs(b.s[i] * k - rel) > 60) continue;
        const bx = b.px[i + 1] - b.px[i], bz = b.pz[i + 1] - b.pz[i], u = clamp(((x - b.px[i]) * bx + (z - b.pz[i]) * bz) / (bx * bx + bz * bz), 0, 1);
        const dx = x - b.px[i] - bx * u, dz = z - b.pz[i] - bz * u, d2 = dx * dx + dz * dz;
        if (d2 < best) { best = d2; bs = (b.ms0 + (b.s[i] + u * (b.s[i + 1] - b.s[i])) * k) % this.len; }
      }
    }
    return bs;
  }

  // zrychlovací pás pod autem? (s, d = poloha na pásu rib)
  onPad(s, d, rib = 0) {
    for (const p of this.pads) if (p.rib === rib && s >= p.s0 && s <= p.s1 && Math.abs(d - p.d) <= p.hw) return true;
    return false;
  }
}
