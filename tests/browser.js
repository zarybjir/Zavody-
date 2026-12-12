#!/usr/bin/env node
// ---------- Test v prohlížeči: node tests/browser.js [snímek.png] ----------
// Potřebuje Playwright s Chromiem (není součástí repa; když chybí, test se přeskočí).
// Spustí server.py, načte hru v rozlišení Lenova (ovladač, drift, vývojový panel) a telefonu (dotyk) a hlídá chyby
// v konzoli. S cestou navíc uloží snímek obrazovky pořízený během driftu.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch (e) { console.log('Playwright není nainstalovaný – test v prohlížeči přeskočen.'); process.exit(0); }

const port = 47200 + Math.floor(Math.random() * 400);
const srv = spawn('python3', ['server.py', String(port)], { cwd: ROOT, stdio: 'ignore', env: { ...process.env, ZAVODY_NO_UPDATE: '1' } });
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
    await p.goto('http://127.0.0.1:' + port + '/index.html' + (mobile ? '' : '?dev=1'));
    await p.waitForFunction(() => window.__app && window.__app.ready, null, { timeout: 60000 });
    step(name + ': hra se načetla', true);
    const mods = await p.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).filter((n) => /\/(js|tracks)\/.*\.js/.test(n)));
    step(name + ': moduly se načítají s číslem sestavení', mods.length > 10 && mods.every((n) => /\?v=\d+$/.test(n)), `${mods.length} modulů` + (mods.find((n) => !/\?v=\d+$/.test(n)) || ''));
    const now = () => p.evaluate(() => __app.world.time);
    const sim = async (dt) => { const t = (await now()) + dt; await p.waitForFunction((t) => __app.world.time >= t, t, { timeout: 120000, polling: 50 }); };   // počká dt sekund simulace
    const kart = () => p.evaluate(() => { const k = __app.world.karts[0]; return { v: Math.hypot(k.vx, k.vz), drift: k.drift, boost: k.boostT, prog: k.prog, ok: isFinite(k.x + k.y + k.z) }; });
    if (mobile) {
      // dotyk: tah vlevo řídí, plyn je automatický
      await p.touchscreen.tap(700, 200);
      await sim(3); const k = await kart();
      const c1 = await p.evaluate(() => __app.world.cls); await p.touchscreen.tap(728, 45); await sim(0.2);   // dotykové tlačítko TŘÍDA
      step(name + ': tlačítko TŘÍDA přepnulo třídu', await p.evaluate(() => __app.world.cls) === (c1 + 1) % 4);
      step(name + ': dotykové ovládání se ukázalo a auto jede samo', k.v > 10 && await p.evaluate(() => !document.getElementById('touch').hidden), `rychlost ${k.v.toFixed(1)} m/s`);
    } else {
      // ovladač: plyn na RT, pak drift doleva (trať se tam stáčí vlevo) a puštění
      await p.evaluate(() => { __pad.buttons[7].pressed = true; __pad.buttons[7].value = 1; });
      await sim(2.5); let k = await kart();
      step(name + ': ovladač – auto se rozjelo', k.v > 18 && k.ok, `rychlost ${k.v.toFixed(1)} m/s`);
      await p.evaluate(() => { __pad.axes[0] = -1; __pad.buttons[5].pressed = true; __pad.buttons[5].value = 1; });
      await sim(0.55); k = await kart();
      step(name + ': drift doleva běží', k.drift === -1);
      if (process.argv[2]) { await p.evaluate(() => { __app.paused = true; }); await p.screenshot({ path: process.argv[2] }); await p.evaluate(() => { __app.paused = false; }); }
      await p.evaluate(() => { __pad.axes[0] = 0; __pad.buttons[5].pressed = false; __pad.buttons[5].value = 0; });
      await sim(0.1); k = await kart();
      step(name + ': po puštění driftu přišlo mini-turbo', k.boost > 0 && k.drift === 0, `zrychlení ${k.boost.toFixed(2)} s`);
      // rychlostní třída: výchozí střední, kříž nahoru přepne na rychlou a uloží ji
      const cls = () => p.evaluate(() => ({ cls: __app.world.cls, hud: document.getElementById('hud').textContent, saved: JSON.parse(localStorage.getItem('zavody') || '{}').cls }));
      let c0 = await cls(); step(name + ': výchozí třída je střední a je vidět', c0.cls === 1 && c0.hud.includes('třída střední'), c0.hud);
      await p.evaluate(() => { __pad.buttons[12].pressed = true; __pad.buttons[12].value = 1; }); await sim(0.2);
      await p.evaluate(() => { __pad.buttons[12].pressed = false; __pad.buttons[12].value = 0; }); await sim(0.2); c0 = await cls();
      step(name + ': kříž nahoru přepnul na rychlou třídu', c0.cls === 2 && c0.saved === 'rychla' && c0.hud.includes('třída rychlá'), c0.hud);
      const props = await p.evaluate(() => ({ n: __app.world.props.list.length, moving: __app.world.props.list.filter((q) => q.path && Math.hypot(q.vx, q.vz) > 0.01).length }));
      step(name + ': objekty na trati existují a pohyblivé se hýbou', props.n >= 25 && props.moving >= 3, `${props.n} objektů, ${props.moving} v pohybu`);
      await p.click('#devT');
      step(name + ': vývojový panel má posuvníky', await p.evaluate(() => document.querySelectorAll('#devL input').length) > 30);
    }
    const info = await p.evaluate(() => ({ w: __app.renderer.domElement.width, calls: __app.renderer.info.render.calls, tris: __app.renderer.info.render.triangles, hidden: document.getElementById('msg').style.display === 'none' }));
    step(name + ': scéna se kreslí', info.calls > 0 && info.calls < 250 && info.w > 0 && info.hidden, `${info.calls} vykreslení, ${info.tris} trojúhelníků`);
    await ctx.close();
  }
  step('žádné chyby v konzoli', errs.length === 0, errs.slice(0, 3).join(' | '));
} finally {
  await b.close(); srv.kill();
}
console.log(fail ? `\n${fail} kroků selhalo` : '\nTest v prohlížeči prošel');
process.exit(fail ? 1 : 0);
