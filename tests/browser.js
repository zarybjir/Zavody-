#!/usr/bin/env node
// ---------- Test v prohlížeči: node tests/browser.js [snímek.png] ----------
// Potřebuje Playwright s Chromiem (není součástí repa; když chybí, test se přeskočí).
// Spustí server.py, načte hru v rozlišení Lenova (závod, pauza, menu, výsledky, záznam; aréna a konec závodu Grand Prix; volná jízda s ovladačem,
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
    const frames = () => p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    const press = async (i) => { await btn(i, true); await frames(); await btn(i, false); await frames(); };   // stisk tlačítka přes několik snímků
    const ui = () => p.evaluate(() => ({ state: __app.state, menu: __app.menu.id, rows: [...document.querySelectorAll('#menu .row')].map((r) => r.textContent), sel: document.querySelector('#menu .row.sel')?.textContent || '',
      big: document.getElementById('big').textContent, race: document.getElementById('race').textContent, phase: __app.world.race && __app.world.race.phase, n: __app.world.karts.length, tick: __app.world.tick }));

    // ---------- závod ----------
    await open('');
    { const u0 = await p.evaluate(() => ({ menu: __app.menu.id, state: __app.state, rows: [...document.querySelectorAll('#menu .row')].map((r) => r.textContent) }));
      step('hra začíná nabídkou režimů', u0.menu === 'start' && u0.state === 'pause' && ['Rychlý závod','Časovka','Grand Prix','Aréna','Garáž','Hráči','Nastavení'].every((name,i)=>u0.rows[i].startsWith(name)), u0.rows.join(', ')); }
    await p.locator('#menu .row').nth(4).click();
    step('garáž obsahuje výběr a otáčení', (await ui()).menu==='garage' && (await ui()).rows[2].includes('Otočit'));
    await p.locator('#menu .row').last().click();
    await p.locator('#menu .row').nth(1).click(); await p.locator('#menu .row').first().click();
    { const u=await p.evaluate(()=>({n:__app.world.karts.length,laps:__app.world.race.laps,g:__app.world.trial?.ghosts.length,view:__app.view.ghosts.length,hud:document.querySelectorAll('.duchove p').length})); step('časovka: hráč sám proti duchu', u.n===1&&u.laps===2&&u.g===1&&u.view===1&&u.hud===1, JSON.stringify(u)); }
    await open('');
    await p.locator('#menu .row').nth(3).click();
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
    step(name + ': závod bez rychloměru', await p.evaluate(() => [...document.querySelectorAll('.pv .line')].every(e => !e.textContent.includes('km/h') && (e.textContent || getComputedStyle(e).display==='none'))));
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
      await press(13); await press(13); await press(13); await press(0); await press(13); u = await ui();   // první řádek je rozložení tlačítek, druhý plyn
      step(name + ': nastavení ovladače ukazuje tlačítka', u.menu === 'pad' && u.rows.length === 13 && u.rows.some(s=>s.includes("Vibrace")) && u.sel.includes('Plyn') && u.sel.includes('RT'), u.sel);
      await press(15); u = await ui(); const mapped = await p.evaluate(() => JSON.parse(localStorage.getItem('zavody')).bGas);
      await press(14); await press(1); u = await ui();   // zpět do Nastavení: výběr zůstal na řádku Ovladač
      step(name + ': po návratu z podnabídky zůstane vybraný řádek', u.menu === 'settings' && u.sel === 'Ovladač', u.sel);
      await press(12); await press(12); await press(12); await press(0); u = await ui();
      step(name + ': tlačítko plynu jde změnit a vrátit', mapped === 8 && await p.evaluate(() => JSON.parse(localStorage.getItem('zavody')).bGas) === 7, 'plyn dočasně na tlačítku ' + mapped);
      step(name + ': křížem a tlačítkem A se dá dojít do nastavení závodu', u.menu === 'options' && u.rows.length >= 10 && u.sel.includes('Rychlostní třída') && u.sel.includes('střední'), u.sel);
      await press(15); u = await ui();
      step(name + ': kříž doprava změnil třídu a uložil ji', u.sel.includes('rychlá') && await p.evaluate(() => JSON.parse(localStorage.getItem('zavody')).cls) === 'rychla', u.sel);
      await press(14); await press(1); await press(1); u = await ui();
      step(name + ': tlačítko B vrací do pauzy (na řádek Nastavení)', u.menu === 'pause' && u.sel === 'Nastavení' && await p.evaluate(() => JSON.parse(localStorage.getItem('zavody')).cls) === 'stredni', u.sel);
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
      // přenos: sledované auto (doprava), kamera (A), rychlost (kříž dolů) a sbalení při pauze
      const tv = () => p.evaluate(() => ({ focus: __app.view.focus, mode: __app.view.director.mode, speed: __app.prenos.speed, bar: document.querySelector('#prenos').innerText.replace(/\s+/g, ' '), hidden: document.querySelector('#prenos').hidden, first: __app.view.director.data !== null }));
      const tv0 = await tv(); await press(15); await press(0); await press(13); const tv1 = await tv();
      step(name + ': přenos záznamu – jiné auto, kamera a zpomalení', !tv0.hidden && tv0.first && tv0.focus === 0 && tv0.speed === 1 && tv1.focus !== 0 && tv1.mode === 1 && tv1.speed === 0.5 && tv1.bar.includes('Za autem') && tv1.bar.includes('poloviční'), tv1.bar);
      await press(9); await p.locator('#menu .row', { hasText: 'Nový závod' }).click(); await p.waitForTimeout(300); u = await ui();
      step(name + ': Nový závod začíná znovu odpočtem', u.state === 'race' && u.phase === 'count' && !await p.evaluate(() => __app.replay) && u.n === 8);

      // ---------- dva hráči na rozdělené obrazovce ----------
      const btn2 = (i, on) => p.evaluate(([i, on]) => { __pads[1].buttons[i].pressed = on; __pads[1].buttons[i].value = on ? 1 : 0; }, [i, on]);
      await press(9); await p.locator('#menu .row', {hasText:'Hráči:'}).click(); u = await ui();
      step(name + ': z pauzy se dá otevřít obrazovka Hráči', u.menu === 'lobby' && u.rows.join('|') === 'Připojit hráče|Hrát sólo|Zpět' && await p.locator('[data-join]').count() === 3, u.rows.join(', '));
      await press(0); await btn2(0, true); await frames(); await btn2(0, false); await p.waitForTimeout(150);
      const lob = await p.evaluate(() => [...document.querySelectorAll('#menu .seat')].map((t) => t.textContent));
      step(name + ': dva ovladače se přihlásily tlačítkem A', lob.length === 2 && lob[0].includes('ovladač 1') && lob[1].includes('ovladač 2'), lob.join(' | '));
      await press(14);   // první hráč si vybere jiného jezdce (doleva od zrzavého kotěte je dráček)
      await press(13); await press(13); await press(14); // auto 0 → 8
      await press(13); await press(15); // asistent
      await press(12); await press(12); await press(12); await press(0);
      await btn2(0,true); await frames(); await btn2(0,false); await frames();
      await press(0); // všichni připraveni
      await p.waitForFunction(() => __app.state === 'race' && __app.world.humans === 2, null, { timeout: 30000 }); u = await ui();
      const pv = await p.evaluate(() => [...document.querySelectorAll('.pv')].map((e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.width), e.querySelector('.race').textContent]; }));
      step(name + ': závod dvou hráčů má dva výřezy vedle sebe a osm aut', u.n === 8 && pv.length === 2 && pv[0][0] === 0 && pv[1][0] === 960 && pv[1][1] === 960 && pv[1][2].includes('hráč 2') && await p.evaluate(() => __app.world.karts[0].name + ',' + __app.world.karts[1].name) === 'dráček,mourovaté kotě' && await p.evaluate(() => __app.world.karts[0].car === 8), JSON.stringify(pv));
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
      await press(9); await p.locator('#menu .row', {hasText:'Hráči:'}).click(); await press(1);
      await btn2(0,true); await frames(); await btn2(0,false); await frames();
      await btn2(0, true); await frames(); await btn2(0, false);   // přihlášený druhý ovladač potvrdí Spustit závod
      await p.waitForFunction(() => __app.state === 'race' && __app.world.humans === 1 && __app.world.race.phase === 'count', null, { timeout: 30000 });
      step(name + ': po odhlášení ovladače hraje zase jeden hráč', (await p.evaluate(() => document.querySelectorAll('.pv').length)) === 1);

      // ---------- aréna: nápověda výpadu podle zařízení, Nastavení v pauze ----------
      await open('?hned=1&arena=dortova-pevnost&rezim=gems');
      await p.waitForFunction(() => __app.world.race.t > 0.3, null, { timeout: 180000, polling: 50 });
      const hud = () => p.evaluate(() => document.getElementById('hud').textContent);
      await btn(7, true); await p.waitForTimeout(300); const hPad = await hud(); await btn(7, false);
      await p.keyboard.down('ArrowUp'); await p.waitForTimeout(300); await p.keyboard.up('ArrowUp'); await p.waitForTimeout(100); const hKb = await hud();
      step(name + ': aréna – nápověda výpadu podle použitého zařízení', hPad.endsWith('Výpad · LB') && hKb.endsWith('Výpad · E'), hPad + ' | ' + hKb);
      await press(9); u = await ui(); const arenaRows = u.rows.join();
      await press(13); await press(13); await press(0); const inSet = (await ui()).menu; await press(1); u = await ui();
      step(name + ': pauza v aréně má Nastavení a návrat do pauzy', arenaRows === 'Pokračovat,Restartovat bitvu,Nastavení,Hlavní nabídka' && inSet === 'settings' && u.menu === 'pause' && u.sel === 'Nastavení', arenaRows);

      // ---------- Grand Prix: po dojetí hráče hned výsledky, zbytek závodu se dopočítá skrytě, body až po dojetí všech ----------
      await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('zavody') || '{}'); s.laps = 1; localStorage.setItem('zavody', JSON.stringify(s)); });
      await open(''); await press(15); await press(15); await press(0); await press(0);   // Grand Prix → Odstartovat pohár
      await p.waitForFunction(() => __app.state === 'race' && __app.world.race.t > 0.5, null, { timeout: 180000, polling: 50 });
      await press(9); u = await ui(); await press(9);
      step(name + ': pauza v Grand Prix má Nastavení', u.rows.join() === 'Pokračovat,Restartovat tento závod,Nastavení,Opustit pohár', u.rows.join(', '));
      await p.evaluate(() => {
        // každý snímek po dojetí hráče: jak dlouho (v čase závodu) je ještě vidět trať a největší skok času mezi snímky s tratí; stav při otevření výsledků
        window.__gp = { jump: 0, vis: 0, open: null }; let t0 = null;
        const f = () => { const R = __app.world.race, vis = !__app.view.show;
          if (R.info[0].fin && vis) { if (t0 !== null) __gp.jump = Math.max(__gp.jump, R.t - t0); t0 = R.t; __gp.vis = R.t - R.info[0].time; } else t0 = null;
          if (__app.state === 'results' && !__gp.open) __gp.open = { phase: R.phase, th: document.querySelector('#menu th:last-child')?.textContent, note: document.querySelector('#menu .note').textContent };
          if (R.phase !== 'done') requestAnimationFrame(f); };
        requestAnimationFrame(f);
        const w = __app.world, k = w.karts[0], A = w.track.main.at(k.prog, 0, {}); Object.assign(k, { x: A.x, y: A.y, z: A.z, yaw: A.yaw, vx: 0, vy: 0, vz: 0 }); k.dist = w.race.laps * w.track.len - 3;
      });
      await btn(7, true);
      await p.waitForFunction(() => __app.world.race.phase === 'done' && __app.menu.id === 'results', null, { timeout: 300000, polling: 50 }); await btn(7, false); await p.waitForTimeout(300);
      const gp = await p.evaluate(() => ({ ...__gp, th: document.querySelector('#menu th:last-child')?.textContent, sum: [...document.querySelectorAll('#menu tr td:last-child')].reduce((a, td) => a + +td.textContent, 0), rows: [...document.querySelectorAll('#menu .row')].map((r) => r.textContent).join() }));
      step(name + ': Grand Prix – výsledky hned po dojetí, závod se nepřehrává', gp.open && gp.vis < 2 && gp.open.phase !== 'done' && gp.open.th === 'Nejlepší kolo' && gp.open.note.includes('Body') && gp.jump < 0.3, JSON.stringify(gp.open) + `, trať vidět ${gp.vis.toFixed(2)} s po dojetí, skok ${gp.jump.toFixed(2)} s`);
      step(name + ': Grand Prix – body až po dojetí všech aut', gp.th === 'Body' && gp.sum === 58 && gp.rows === 'Další závod,Hlavní nabídka', `součet ${gp.sum}`);
      await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('zavody')); s.laps = 3; localStorage.setItem('zavody', JSON.stringify(s)); });

      // ---------- volná jízda (ladění): ovladač, drift, třídy, objekty, vývojový panel ----------
      await open('?volno=1&dev=1');
      await btn(7, true);
      await sim(2.5); k = await kart();
      step(name + ': volná jízda – auto se rozjelo', k.v > 18 && k.ok && (await ui()).n === 1, `rychlost ${k.v.toFixed(1)} m/s`);
      await p.evaluate(() => { __pad.axes[0] = -1; }); await btn(5, true);
      await p.waitForFunction(() => __app.world.karts[0].charge >= __app.world.T.mt1, null, {timeout: 30000}); k = await kart();
      step(name + ': drift doleva běží', k.drift === -1);
      // zrychlení trvá jen pár desetin sekundy: sleduje se po snímcích, aby ho pomalé kreslení nepřeskočilo
      await p.evaluate(() => { window.__mt = 0; const f = () => { __mt = Math.max(__mt, __app.world.karts[0].boostT); requestAnimationFrame(f); }; requestAnimationFrame(f); __pad.axes[0] = 0; }); await btn(5, false);
      await sim(0.1); k = await kart(); k.boost = await p.evaluate(() => __mt);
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
