// Předpočítá místa kamer přenosu pro js/render/kamery-data.js. Spuštění: node tools/kamery.mjs trat [trat…]
// (vypíše JSON; potřebuje Playwright a Chromium). Ze sítí tratě a dekorací udělá mřížku obsazených krychlí a zjistí, odkud je auto vidět.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), root = new URL('..', import.meta.url).pathname, port = 20000 + Math.floor(Math.random() * 9000);
const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 900));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  for (const id of process.argv.slice(2)) for (const course of ['classic', 'long']) {
    const p = await b.newPage({ viewport: { width: 160, height: 90 } }); p.on('pageerror', (e) => console.error(id, e.message));
    await p.addInitScript((c) => localStorage.setItem('zavody', JSON.stringify({ course: c })), course);
    await p.goto(`http://127.0.0.1:${port}/index.html?hned=1&auto=1&trat=${id}`); await p.waitForFunction(() => window.__app?.ready, null, { timeout: 120000 });
    const out = await p.evaluate(async (course) => {
      __app.paused = true; window.requestAnimationFrame = () => 0;
      const { RIDES, STATION, CODE } = await import('./js/render/rezie.js'), { track } = __app.world, view = __app.view, m = track.main, L = m.len, C = 0.6, G = 0.36;
      if (track.def.single && course === 'classic') return null;
      // bitová mřížka kolem silnice: krychle o hraně C, na výšku od nejnižšího místa trati −30 m po nejvyšší +60 m
      const lim = track.size / 2 + 60, N = Math.ceil(2 * lim / C), Y0 = Math.min(...m.py) - 30, H = Math.ceil((Math.max(...m.py) + 60 - Y0) / C), grid = new Uint32Array(Math.ceil(N * N * H / 32));
      const key = (x, y, z) => { const i = Math.floor((x + lim) / C), j = Math.floor((z + lim) / C), k = Math.floor((y - Y0) / C); return i < 0 || j < 0 || k < 0 || i >= N || j >= N || k >= H ? -1 : (k * N + j) * N + i; };
      const put = (x, y, z) => { const k = key(x, y, z); if (k >= 0) grid[Math.floor(k / 32)] |= 1 << (k % 32); };
      const V = view.cams[0].cam.position.constructor, a = new V(), q = new V(), c = new V(), M = view.scene.matrixWorld.clone(), T = view.scene.matrixWorld.clone();
      view.scene.updateMatrixWorld(true);
      const shown = (o) => { for (; o; o = o.parent) if (o === view.trackMesh || o === view.decor || o === view.cover?.group) return true; return false; };
      // počítá se jen okolí silnice (hrubá mřížka po 8 m, dosah 90 m); vzdálené malé kusy se přeskočí celé
      const E = 8, K = Math.ceil(2 * lim / E), close = new Uint8Array(K * K), near = (x, z, r) => { const i = Math.floor((x + lim) / E), j = Math.floor((z + lim) / E); return r > 16 || (i >= 0 && j >= 0 && i < K && j < K && close[j * K + i] > 0); };
      for (let s = 0; s < L; s += 6) { const Z = {}; m.at(s, 0, Z); const i = Math.floor((Z.x + lim) / E), j = Math.floor((Z.z + lim) / E); for (let u = -11; u <= 11; u++) for (let v = -11; v <= 11; v++) if (i + u >= 0 && j + v >= 0 && i + u < K && j + v < K) close[(j + v) * K + i + u] = 1; }
      const tri = (g, W) => {
        const P = g.attributes.position, I = g.index, n = Math.min(I ? I.count : P.count, g.drawRange.start + g.drawRange.count);
        for (let i = g.drawRange.start; i < n; i += 3) {
          const [x, y, z] = [0, 1, 2].map((j) => (I ? I.getX(i + j) : i + j)); a.fromBufferAttribute(P, x).applyMatrix4(W); q.fromBufferAttribute(P, y).applyMatrix4(W); c.fromBufferAttribute(P, z).applyMatrix4(W);
          if (Math.min(Math.abs(a.x), Math.abs(q.x), Math.abs(c.x)) > lim || Math.min(Math.abs(a.z), Math.abs(q.z), Math.abs(c.z)) > lim || Math.max(a.y, q.y, c.y) < Y0 || Math.min(a.y, q.y, c.y) > Y0 + H * C) continue;
          if (!near(a.x, a.z, Math.abs(a.x - q.x) + Math.abs(a.z - q.z) + Math.abs(a.x - c.x) + Math.abs(a.z - c.z))) continue;
          const u = Math.max(a.distanceTo(q), a.distanceTo(c)), k = Math.max(1, Math.min(400, Math.ceil(u / G)));
          for (let s = 0; s <= k; s++) for (let t = 0; t <= k - s; t++) { const f = s / k, h = t / k, e = 1 - f - h; put(a.x * e + q.x * f + c.x * h, a.y * e + q.y * f + c.y * h, a.z * e + q.z * f + c.z * h); }
        }
      };
      view.scene.traverse((o) => {
        if (!o.isMesh || !o.geometry?.attributes.position || o.name === 'nebe' || !shown(o)) return;
        const mat = Array.isArray(o.material) ? o.material[0] : o.material; if (!mat || (mat.transparent && mat.opacity < 0.95) || (mat.transparent && mat.isShaderMaterial) || !mat.depthWrite) return;
        const g = o.geometry; g.computeBoundingSphere(); if (g.boundingSphere.radius > 1500) return;
        const list = o.isInstancedMesh ? Array.from({ length: o.instanceMatrix.count }, (_, i) => i) : [0];
        for (const i of list) { if (o.isInstancedMesh) { const q = o.instanceMatrix; if (q.isInterleavedBufferAttribute) T.fromArray(q.data.array, i * q.data.stride + q.offset); else o.getMatrixAt(i, T);   // tratě s vlastní stavebnicí mají matice prokládané s barvou
          M.multiplyMatrices(o.matrixWorld, T); } else M.copy(o.matrixWorld); const r = g.boundingSphere.radius * M.getMaxScaleOnAxis(); a.copy(g.boundingSphere.center).applyMatrix4(M); if (r < 0.45 || !near(a.x, a.z, r)) continue; tri(g, M); }
      });
      const A = {}, at = (s, d) => { m.at(((s % L) + L) % L, d, A); return A; }, hit = (x, y, z) => { const k = key(x, y, z); return k >= 0 && (grid[Math.floor(k / 32)] >>> (k % 32) & 1) === 1; };
      // volný výhled z kamery na auto; poslední 2 m u auta se nepočítají (silnice, sousední auta)
      const see = (x, y, z, tx, ty, tz) => { const dx = tx - x, dy = ty - y, dz = tz - z, d = Math.hypot(dx, dy, dz), n = Math.ceil((d - 2) / 0.3); for (let i = 0; i <= n; i++) { const t = i * 0.3 / d; if (hit(x + dx * t, y + dy * t, z + dz * t)) return false; } return true; };
      const room = (x, y, z, r) => { for (const e of [-r, 0, r]) for (const f of [-r, 0, r]) for (const g of [-0.6, 0, 0.6]) if (hit(x + e, y + g, z + f)) return false; return y > track.terrainH(x, z) + 0.7; };
      const cams = [];
      for (let s = 0; s < L; s += 12) for (const side of [-1, 1]) for (const [out, h] of [[2, 1.5], [2.5, 3.2], [6, 2.2], [7, 5.5], [13, 4], [14, 9], [-3, 8.5]]) {
        const hw = m.hw[m.index(s)], P = at(s, side * (hw + out)), x = P.x, z = P.z, R = at(s, 0), y = Math.max(R.y, out > 0 ? track.terrainH(x, z) : -99) + h; if (y > R.y + 16 || !room(x, y, z, 0.9)) continue;
        // souvislý úsek kolem kamery, odkud je auto vidět (střed i oba okraje silnice)
        const ok = (e) => { const f = at(e, 0); if (Math.hypot(f.x - x, f.z - z) > 85 || Math.hypot(f.x - x, f.y - y, f.z - z) < 4) return false; const X = f.x, Y = f.y, Z = f.z; if (!see(x, y, z, X, Y + 1.1, Z)) return false; for (const d of [-0.5, 0.5]) { const g = at(e, d * hw); if (!see(x, y, z, g.x, g.y + 1.2, g.z)) return false; } return true; };
        if (!ok(s)) continue; let i = s, j = s; while (s - i < 95 && ok(i - 4)) i -= 4; while (j - s < 70 && ok(j + 4)) j += 4;
        if (j - i < 64 || s - i < 30) continue; cams.push({ s, side, i, j, x, y, z, q: Math.min(j - i, 120) + 14 * Math.random() * 0 - Math.abs(out - 5) * 1.5 - (h > 8 ? 6 : 0) + (h < 2.5 ? 8 : 0) });
      }
      const pick = []; for (const c of cams.sort((u, v) => v.q - u.q)) { const near = pick.filter((o) => { const d = Math.abs(o.s - c.s); return Math.min(d, L - d) < 34; }); if (near.some((o) => o.side === c.side) || near.length > 1) continue; pick.push(c); }
      const wrap = (s) => Math.round(((s % L) + L) % L) % Math.round(L), r1 = (v) => Math.round(v * 10) / 10;
      let ride = ''; for (let s = 0; s < L; s += STATION) {
        let bits = 0; RIDES.forEach(([f, l, u, , ,], n) => {
          for (const d of [-0.45, 0, 0.45]) for (const da of [0, 5]) { const P = at(s + da, d * m.hw[m.index(Math.min(s + da, L - 1))]), X = P.x, Y = P.y, Z = P.z, si = Math.sin(P.yaw), co = Math.cos(P.yaw), x = X + si * f + co * l, y = Y + u, z = Z + co * f - si * l; if (!room(x, y, z, 0.6) || !see(x, y, z, X, Y + 1.1, Z)) return; }
          bits |= 1 << n;
        }); ride += CODE[bits];
      }
      return { id: track.id + (course === 'long' ? '+' : ''), len: Math.round(L), trat: pick.sort((u, v) => u.s - v.s).map((c) => [wrap(c.i), wrap(c.j), r1(c.x), r1(c.y), r1(c.z)]), jizda: ride };
    }, course);
    if (out) console.log(JSON.stringify(out)); await p.close();
  }
} finally { await b.close(); srv.kill(); }
