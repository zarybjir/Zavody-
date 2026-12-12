#!/usr/bin/env node
// ---------- Snímky ze hry: node tools/shot.js <výstup.png> [časy v sekundách, čárkami] [parametry adresy] ----------
// Spustí server a hru v Chromiu (Playwright), nechá jet počítačového jezdce a v zadaných časech simulace uloží
// snímky; víc časů složí vedle sebe do jednoho archu (potřebuje ffmpeg). Slouží ke kontrole vzhledu před commitem.
// Bez parametrů se jede závod (všechna auta řídí počítač); s volno=1 jede jedno auto, pak jde zadat i místo na trati.
// Příklady: node tools/shot.js arch.png 2,8,14,20 seed=3      node tools/shot.js les.png 0.6 "volno=1&s=930&trida=1"
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] || 'snimek.png', times = (process.argv[3] || '5').split(',').map(Number), extra = process.argv[4] || '';
const [W, H] = (process.env.SIZE || '1280x800').split('x').map(Number);
const { chromium } = createRequire(import.meta.url)('playwright');
const port = 47600 + Math.floor(Math.random() * 300);
const srv = spawn('python3', ['server.py', String(port)], { cwd: ROOT, stdio: 'ignore', env: { ...process.env, ZAVODY_NO_UPDATE: '1' } });
await new Promise((r) => setTimeout(r, 1000));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', (e) => console.log('CHYBA', e.message));
  await p.goto(`http://127.0.0.1:${port}/index.html?auto=1${extra ? '&' + extra : ''}`);
  await p.waitForFunction(() => window.__app && window.__app.ready, null, { timeout: 60000 });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zavody-shot-')), files = [];
  for (const t of times) {
    // čas se měří v simulaci, ne na hodinách – softwarové vykreslování je pomalé
    await p.waitForFunction((t) => window.__app.world.time >= t, t, { timeout: 600000, polling: 100 });
    const f = path.join(dir, files.length + '.png'); await p.screenshot({ path: f }); files.push(f);
    console.log(`t = ${t} s uloženo`);
  }
  if (files.length === 1) fs.copyFileSync(files[0], out);
  else {
    const cols = Math.min(files.length, 2), rows = Math.ceil(files.length / cols);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...files.flatMap((f) => ['-i', f]), '-filter_complex', `${files.map((_, i) => `[${i}:v]scale=${W / 2}:-1[s${i}]`).join(';')};${files.map((_, i) => `[s${i}]`).join('')}xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % cols) * (W / 2)}_${Math.floor(i / cols) * (H / 2)}`).join('|')}`, out]);
  }
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('uloženo: ' + out);
} finally { await b.close(); srv.kill(); }
