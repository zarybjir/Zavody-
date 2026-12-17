#!/usr/bin/env node
// ---------- Test v prohlížeči: node tests/browser.js [snímek.png] ----------
// Potřebuje Playwright s Chromiem (není součástí repa; když chybí, test se přeskočí).
// Spustí server.py, načte hru v rozlišení Lenova (závod, pauza, menu, výsledky, záznam; volná jízda s ovladačem,
// driftem a vývojovým panelem) a telefonu (dotyk, pauza) a hlídá chyby v konzoli. S cestou navíc uloží snímek ze závodu.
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
      const pad2 = { ...pad, index: 1, id: 'Druhý testovací ovladač', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
      window.__pad = pad; window.__pads = [pad, pad2]; navigator.getGamepads = () => window.__pads;
    });
    const open = async (args) => { await p.goto('http://127.0.0.1:' + port + '/index.html' + args); await p.waitForFunction(() => window.__app && window.__app.ready, null, { timeout: 60000 }); };
    const now = () => p.evaluate(() => __app.world.time);
    const sim = async (dt) => { const t = (await now()) + dt; await p.waitForFunction((t) => __app.world.time >= t, t, { timeout: 120000, polling: 50 }); };   // počká dt sekund simulace
    const kart = () => p.evaluate(() => { const k = __app.world.karts[0]; return { v: Math.hypot(k.vx, k.vz), drift: k.drift, boost: k.boostT, prog: k.prog, ok: isFinite(k.x + k.y + k.z) }; });
    const btn = (i, on) => p.evaluate(([i, on]) => { __pad.buttons[i].pressed = on; __pad.buttons[i].value = on ? 1 : 0; }, [i, on]);
    const press = async (i) => { await btn(i, true); await p.waitForTimeout(150); await btn(i, false); await p.waitForTimeout(150); };   // stisk tlačítka přes několik snímků
    const ui = () => p.evaluate(() => ({ state: __app.state, menu: __app.menu.id, rows: [...document.querySelectorAll('#menu .row')].map((r) => r.textContent), sel: document.querySelector('#menu .row.sel')?.textContent || '',
      big: document.getElementById('big').textContent, race: document.getElementById('race').textContent, phase: __app.world.race && __app.world.race.phase, n: __app.world.karts.length, tick: __app.world.tick }));

    // ---------- závod ----------
    await open('');
    { const u0 = await p.evaluate(() => ({ menu: __app.menu.id, state: __app.state, rows: [...document.querySelectorAll('#menu .row')].map((r) => r.textContent) }));
      step('hra začíná dlaždicemi režimů', u0.menu === 'start' && u0.state === 'pause' && ['Rychlý závod','Grand Prix','Aréna','Garáž','Hráči','Nastavení'].every((name,i)=>u0.rows[i].startsWith(name)), u0.rows.join(', ')); }
    await p.locator('#menu .row').nth(3).click();
    step('garáž obsahuje výběr a otáčení', (await ui()).menu==='garage' && (await ui()).rows[2].includes('Otočit'));
    await p.locator('#menu .row').last().click();
    await p.locator('#menu .row').nth(2).click();
    { const u=await ui(); step('aréna: Hrát, výběr režimu a mapy', u.menu==='battle' && u.rows[0].startsWith('Hrát') && u.rows[1].startsWith('Režim') && u.rows[2].startsWith('Mapa'), u.rows.slice(0,3).join(', ')); }
    await open('?seed=3&hned=1');
    step(name + ': hra se načetla', true);
    const mods = await p.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).filter((n) => /\/(js|tracks)\/.*\.js/.test(n)));
    step(name + ': moduly se načítají s číslem sestavení', mods.length > 12 && mods.every((n) => /\?v=\d+$/.test(n)), `${mods.length} modulů` + (mods.find((n) => !/\?v=\d+$/.test(n)) || ''));
    let u = await ui(); const x0 = await p.evaluate(() => __app.world.karts.map((k) => k.x).join());
    step(name + ': závod začíná odpočtem s osmi auty', u.phase === 'count' && u.n === 8 && /^[123]$/.test(u.big) && u.race.includes('kolo 1/3'), `hlášení „${u.big}“, ${u.race}`);
    if (mobile) await p.touchscreen.tap(700, 200); else await btn(7, true);   // dotyk má plyn automatický, ovladač plyn na RT
    await p.waitForFunction(() => __app.world.race.t > 3.5, null, { timeout: 180000, polling: 50 });
    u = await ui(); let k = await kart();
    step(name + ': po odpočtu se pole rozjelo', u.phase === 'race' && k.v > 12 && k.ok && x0 !== await p.evaluate(() => __app.world.karts.map((q) => q.x).join()), `rychlost hráče ${k.v.toFixed(1)} m/s, ${u.race}`);
    step(name + ': HUD ukazuje pořadí, kolo a čas', /^[1-8]\.\/ 8kolo 1\/30:0\d\.\d$/.test(u.race), u.race);
    if (mobile) {
      step(name + ': dotykové ovládání se ukázalo', await p.evaluate(() => !document.getElementById('touch').hidden));
      await p.touchscreen.tap(728, 45); await p.waitForTimeout(300); u = await ui();   // dotykové tlačítko pauzy
      step(name + ': tlačítko pauzy otevřelo menu', u.state === 'pause' && u.menu === 'pause' && u.rows[0] === 'Pokračovat', u.rows.join(', '));
      await p.locator('#menu .row').first().tap(); await p.waitForTimeout(300); u = await ui();
      step(name + ': klepnutí na Pokračovat závod obnovilo', u.state === 'race' && u.menu === '');
    } else {
      // pauza tlačítkem START: simulace stojí, menu se ovládá křížem
      await press(9); u = await ui(); const t0 = u.tick; await p.waitForTimeout(400);
      step(name + ': START otevřel pauzu a simulace stojí', u.state === 'pause' && /^Pokračovat,Nový závod,Hlavní nabídka,Hráči: 1,Nastavení(,Ukončit hru)?$/.test(u.rows.join()) && (await ui()).tick === t0, u.rows.join(', '));
      await press(13); await press(13); await press(13); await press(13); await press(0); u = await ui();
      step(name + ': Nastavení má kategorie', u.menu === 'settings' && u.rows.join() === 'Závod,Grafika,Zvuk,Ovladač,Dotyk,Zpět', u.rows.join(', '));
      await press(13); await press(13); await press(13); await press(0); u = await ui();
      step(name + ': nastavení ovladače ukazuje tlačítka', u.menu === 'pad' && u.rows.length === 11 && u.sel.includes('Plyn') && u.sel.includes('RT'), u.sel);
      await press(15); u = await ui(); const mapped = await p.evaluate(() => JSON.parse(localStorage.getItem('zavody')).bGas);
      await press(14); await press(1); await press(0); u = await ui();   // zpět do Nastavení (výběr je znovu na řádku Závod)
      step(name + ': tlačítko plynu jde změnit a vrátit', mapped === 8 && await p.evaluate(() => JSON.parse(localStorage.getItem('zavody')).bGas) === 7, 'plyn dočasně na tlačítku ' + mapped);
      step(name + ': křížem a tlačítkem A se dá dojít do nastavení závodu', u.menu === 'options' && u.rows.length >= 10 && u.sel.includes('Rychlostní třída') && u.sel.includes('střední'), u.sel);
      await press(15); u = await ui();
      step(name + ': kříž doprava změnil třídu a uložil ji', u.sel.includes('rychlá') && await p.evaluate(() => JSON.parse(localStorage.getItem('zavody')).cls) === 'rychla', u.sel);
      await press(14); await press(1); await press(1); u = await ui();
      step(name + ': tlačítko B vrací do pauzy', u.menu === 'pause' && await p.evaluate(() => JSON.parse(localStorage.getItem('zavody')).cls) === 'stredni');
      await press(9); u = await ui();
      step(name + ': START závod obnovil', u.state === 'race' && u.menu === '');
      // předměty: krabice na trati, držený předmět v HUD, použití tlačítkem LB
      const it0 = await p.evaluate(() => { const w = __app.world; w.karts[0].item = 1; return { boxes: w.items.boxes.length, shown: __app.view.items.boxInst ? __app.view.items.boxInst.reduce((a, m) => a + (m ? m.userData.list.length : 0), 0) : __app.view.items.boxes.length }; });
      await p.waitForTimeout(200);
      const slot = await p.evaluate(() => ({ hidden: document.querySelector('.pv .item').hidden, text: document.querySelector('.pv .item').textContent }));
      step(name + ': na trati jsou krabice a HUD ukazuje držený předmět', it0.boxes >= 16 && it0.shown === it0.boxes && !slot.hidden && slot.text === 'bonbónzrychlení', `${it0.boxes} krabic, „${slot.text}“`);
      await press(4); k = await kart();
      const snd = await p.evaluate(() => ({ ...__app.sound.count, state: __app.sound.ctx ? __app.sound.ctx.state : 'není', voices: __app.sound.voices.length }));
      step(name + ': zvuk – odpočet pípl třikrát, start, předmět a zrychlení', snd.beep === 3 && snd.go === 1 && snd.got === 1 && snd.use === 1 && snd.boost >= 1, JSON.stringify(snd));
      step(name + ': tlačítko LB předmět použilo (bonbón zrychlil)', k.boost > 0.5 && await p.evaluate(() => __app.world.karts[0].item === 0 && document.querySelector('.pv .item').hidden), `zrychlení ${k.boost.toFixed(2)} s`);
      if (process.argv[2]) { await p.evaluate(() => { __app.paused = true; }); await p.screenshot({ path: process.argv[2] }); await p.evaluate(() => { __app.paused = false; }); }
      // cíl: hráč těsně před koncem posledního kola → výsledky, záznam, nový závod
      await p.evaluate(() => { const w = __app.world, k = w.karts[0], A = w.track.main.at(k.prog, 0, {}); Object.assign(k, { x: A.x, y: A.y, z: A.z, yaw: A.yaw, vx: 0, vy: 0, vz: 0 }); k.dist = w.race.laps * w.track.len - 3; });   // auto zpět na silnici (bez řízení mohlo skončit o dekoraci)
      await p.waitForFunction(() => __app.state === 'results', null, { timeout: 180000, polling: 50 }); u = await ui();
      const tab = await p.evaluate(() => ({ rows: document.querySelectorAll('#menu table tr').length, me: document.querySelector('#menu tr.me')?.textContent || '' }));
      step(name + ': po dojetí se ukážou výsledky', u.big === '' && u.rows.join() === 'Nový závod,Hlavní nabídka,Přehrát záznam,Hráči: 1,Nastavení' && tab.rows === 9 && /^1\..*hráč/.test(tab.me), tab.me);
      await btn(7, false); await press(13); await press(13); await press(0);
      await p.waitForFunction(() => __app.replay && __app.world.race.t > 1, null, { timeout: 180000, polling: 50 }); u = await ui(); k = await kart();
      step(name + ': záznam se přehrává (auto jede bez vstupu)', u.state === 'race' && u.race.includes('záznam') && k.v > 5, `rychlost ${k.v.toFixed(1)} m/s`);
      await press(9); await p.locator('#menu .row', { hasText: 'Nový závod' }).click(); await p.waitForTimeout(300); u = await ui();
      step(name + ': Nový závod začíná znovu odpočtem', u.state === 'race' && u.phase === 'count' && !await p.evaluate(() => __app.replay) && u.n === 8);

      // ---------- dva hráči na rozdělené obrazovce ----------
      const btn2 = (i, on) => p.evaluate(([i, on]) => { __pads[1].buttons[i].pressed = on; __pads[1].buttons[i].value = on ? 1 : 0; }, [i, on]);
      await press(9); await press(13); await press(13); await press(13); await press(0); u = await ui();
      step(name + ': z pauzy se dá otevřít obrazovka Hráči', u.menu === 'lobby' && u.rows[0] === 'Spustit závod' && u.rows[1].includes('zrzavé kotě') && u.rows[2].includes('Asistence') && u.rows[3] === 'Zpět', u.rows.join(', '));
      await press(0); await btn2(0, true); await p.waitForTimeout(150); await btn2(0, false); await p.waitForTimeout(150);
      const lob = await p.evaluate(() => [...document.querySelectorAll('#menu tr.me')].map((t) => t.textContent));
      step(name + ': dva ovladače se přihlásily tlačítkem A', lob.length === 2 && lob[0].includes('ovladač 1') && lob[1].includes('ovladač 2'), lob.join(' | '));
      await press(14);   // první hráč si vybere jiného jezdce (doleva od zrzavého kotěte je medvídek)
      await press(13);   // a směrem dolů si zapne asistenta
      await press(0);
      await p.waitForFunction(() => __app.state === 'race' && __app.world.humans === 2, null, { timeout: 30000 }); u = await ui();
      const pv = await p.evaluate(() => [...document.querySelectorAll('.pv')].map((e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.width), e.querySelector('.race').textContent]; }));
      step(name + ': závod dvou hráčů má dva výřezy vedle sebe a osm aut', u.n === 8 && pv.length === 2 && pv[0][0] === 0 && pv[1][0] === 960 && pv[1][1] === 960 && pv[1][2].includes('hráč 2') && await p.evaluate(() => __app.world.karts[0].name + ',' + __app.world.karts[1].name) === 'medvídek,mourovaté kotě', JSON.stringify(pv));
      await btn2(7, true); await btn(6, true);   // plyn drží jen druhý hráč; první má asistenta s automatickým plynem, proto drží brzdu
      await p.waitForFunction(() => __app.world.race.t > 2.5, null, { timeout: 180000, polling: 50 });
      const two = await p.evaluate(() => __app.world.karts.slice(0, 2).map((q) => Math.hypot(q.vx, q.vz)));
      step(name + ': asistenta má jen hráč, který si ho zapnul', await p.evaluate(() => __app.world.karts.slice(0, 3).map((q) => q.assist).join()) === 'true,false,false');
      await btn(6, false);
      step(name + ': každý ovladač řídí své auto', two[0] < 9 && two[1] > 20,   // první couvá (drží brzdu), druhý jede naplno
        `rychlosti ${two.map((v) => v.toFixed(1)).join(' a ')} m/s`);
      if (process.argv[3]) { await p.evaluate(() => { __app.paused = true; }); await p.screenshot({ path: process.argv[3] }); await p.evaluate(() => { __app.paused = false; }); }
      const draw = await p.evaluate(() => __app.renderer.info.render.calls);
      await p.evaluate(() => { window.__gone = __pads.pop(); }); await p.waitForTimeout(300); u = await ui();
      const note = await p.evaluate(() => document.querySelector('#menu .note').textContent);
      step(name + ': odpojení ovladače závod pozastaví', u.state === 'pause' && note.includes('hráče 2'), note);
      await p.evaluate(() => { __pads.push(window.__gone); }); await btn2(7, false); await press(0); u = await ui();
      step(name + ': po připojení se dá pokračovat', u.state === 'race' && draw > 0);
      // zpět na jednoho hráče: odhlášení tlačítkem B
      await press(9); await press(13); await press(13); await press(13); await press(0); await press(1);
      await btn2(0, true); await p.waitForTimeout(150); await btn2(0, false);   // přihlášený druhý ovladač potvrdí Spustit závod
      await p.waitForFunction(() => __app.state === 'race' && __app.world.humans === 1 && __app.world.race.phase === 'count', null, { timeout: 30000 });
      step(name + ': po odhlášení ovladače hraje zase jeden hráč', (await p.evaluate(() => document.querySelectorAll('.pv').length)) === 1);

      // ---------- volná jízda (ladění): ovladač, drift, třídy, objekty, vývojový panel ----------
      await open('?volno=1&dev=1');
      await btn(7, true);
      await sim(2.5); k = await kart();
      step(name + ': volná jízda – auto se rozjelo', k.v > 18 && k.ok && (await ui()).n === 1, `rychlost ${k.v.toFixed(1)} m/s`);
      await p.evaluate(() => { __pad.axes[0] = -1; }); await btn(5, true);
      await sim(0.55); k = await kart();
      step(name + ': drift doleva běží', k.drift === -1);
      await p.evaluate(() => { __pad.axes[0] = 0; }); await btn(5, false);
      await sim(0.1); k = await kart();
      step(name + ': po puštění driftu přišlo mini-turbo', k.boost > 0 && k.drift === 0, `zrychlení ${k.boost.toFixed(2)} s`);
      // rychlostní třída: výchozí střední, kříž nahoru přepne na rychlou a uloží ji
      const cls = () => p.evaluate(() => ({ cls: __app.world.cls, hud: document.getElementById('hud').textContent, saved: JSON.parse(localStorage.getItem('zavody') || '{}').cls }));
      let c0 = await cls(); step(name + ': výchozí třída je střední a je vidět', c0.cls === 1 && c0.hud.includes('třída střední'), c0.hud);
      await btn(12, true); await sim(0.2); await btn(12, false); await sim(0.2); c0 = await cls();
      step(name + ': kříž nahoru přepnul na rychlou třídu', c0.cls === 2 && c0.saved === 'rychla' && c0.hud.includes('třída rychlá'), c0.hud);
      const props = await p.evaluate(() => ({ n: __app.world.props.list.length, moving: __app.world.props.list.filter((q) => q.path && Math.hypot(q.vx, q.vz) > 0.01).length }));
      step(name + ': objekty na trati existují a pohyblivé se hýbou', props.n >= 25 && props.moving >= 3, `${props.n} objektů, ${props.moving} v pohybu`);
      await p.click('#devT');
      step(name + ': vývojový panel má posuvníky', await p.evaluate(() => document.querySelectorAll('#devL input').length) > 30);
    }
    const info = await p.evaluate(() => ({ w: __app.renderer.domElement.width, calls: __app.renderer.info.render.calls, tris: __app.renderer.info.render.triangles, hidden: document.getElementById('msg').style.display === 'none' }));
    step(name + ': scéna se kreslí', info.calls > 0 && info.calls < 380 && info.w > 0 && info.hidden, `${info.calls} vykreslení, ${info.tris} trojúhelníků`);
    await ctx.close();
  }
  step('žádné chyby v konzoli', errs.length === 0, errs.slice(0, 3).join(' | '));
} finally {
  await b.close(); srv.kill();
}
console.log(fail ? `\n${fail} kroků selhalo` : '\nTest v prohlížeči prošel');
process.exit(fail ? 1 : 0);
