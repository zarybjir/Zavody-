#!/usr/bin/env node
// ---------- Test v prohlížeči: node tests/browser.js [snímek.png] ----------
// Potřebuje Playwright s Chromiem (není součástí repa; když chybí, test se přeskočí).
// Spustí server.py, načte hru s testovacím ovladačem a hlídá chyby v konzoli. S cestou navíc uloží snímek obrazovky.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch (e) { console.log('Playwright není nainstalovaný – test v prohlížeči přeskočen.'); process.exit(0); }

const port = 47200 + Math.floor(Math.random() * 400);
const srv = spawn('python3', ['server.py', String(port)], { cwd: ROOT, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1200));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = []; let fail = 0;
const step = (name, good, info = '') => { console.log((good ? '  OK    ' : '  CHYBA ') + name + (info ? '  ' + info : '')); if (!good) fail++; };
try {
  for (const [name, viewport, mobile] of [['Lenovo 1920×1200', { width: 1920, height: 1200 }, false], ['telefon na šířku 844×390', { width: 844, height: 390 }, true]]) {
    const ctx = await b.newContext({ viewport, hasTouch: mobile, isMobile: mobile });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
    await p.addInitScript(() => {
      const pad = { index: 0, id: 'Testovací ovladač', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
      window.__pad = pad; navigator.getGamepads = () => [pad];
    });
    await p.goto('http://127.0.0.1:' + port + '/index.html');
    await p.waitForFunction(() => window.__app && window.__app.ready, null, { timeout: 60000 });
    step(name + ': hra se načetla', true);
    await p.evaluate(() => { window.__pad.buttons[0].pressed = true; });
    await p.waitForFunction(() => /Testovací ovladač/.test(document.getElementById('diag').textContent) && /tlačítko 0/.test(document.getElementById('diag').textContent), null, { timeout: 15000 })
      .then(() => step(name + ': ovladač a stisk tlačítka jsou vidět', true), () => step(name + ': ovladač a stisk tlačítka jsou vidět', false));
    const info = await p.evaluate(() => ({ w: __app.renderer.domElement.width, calls: __app.renderer.info.render.calls, hidden: document.getElementById('msg').style.display === 'none' }));
    step(name + ': scéna se kreslí', info.calls > 0 && info.w > 0 && info.hidden, `${info.calls} vykreslení, šířka ${info.w}`);
    if (process.argv[2] && !mobile) await p.screenshot({ path: process.argv[2] });
    await ctx.close();
  }
  step('žádné chyby v konzoli', errs.length === 0, errs.slice(0, 3).join(' | '));
} finally {
  await b.close(); srv.kill();
}
console.log(fail ? `\n${fail} kroků selhalo` : '\nTest v prohlížeči prošel');
process.exit(fail ? 1 : 0);
