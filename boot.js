// ---------- Zavaděč: vždy aktuální kód a automatická aktualizace ----------
// Načítá se z index.html s časem v adrese, takže ho prohlížeč nedrží v mezipaměti. Dělá dvě věci:
// 1. Mezipaměť: zjistí číslo sestavení (version.json bez mezipaměti), projde importy od js/main.js a všechny moduly
//    načte s ?v=<sestavení> přes import mapu. Po vydání nové verze se tak nikdy nespustí starý nebo smíchaný kód
//    (GitHub Pages jinak drží soubory v mezipaměti prohlížeče 10 minut).
// 2. Aktualizace: běží-li hra přes místní server.py (zavody.sh na Lenovu), zeptá se na verzi na GitHubu, novější
//    stáhne a hru načte znovu. Na webu to není potřeba.
(function (g) {
  // relativní cesty modulů, které zdrojový text importuje (statické i dynamické importy)
  g.zavodyImports = function (src) {
    const out = [], re = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"](\.{1,2}\/[^'"]+)['"]/g; let m;
    while ((m = re.exec(src))) out.push(m[1]);
    return out;
  };
  if (!g.document) return;   // v Node (testy) jen funkce výše

  const msg = document.getElementById('msg');
  const json = (url, opt) => fetch(url, Object.assign({ cache: 'no-store' }, opt)).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });

  async function start() {
    let build = 0;
    try { build = (await json('version.json')).build | 0; } catch (e) { /* bez čísla sestavení se načte kód tak, jak je */ }
    const v = build ? '?v=' + build : '', main = new URL('js/main.js', location.href).href;
    const imports = { three: new URL('lib/three.module.min.js', location.href).href };
    if (v) {
      const seen = new Set();
      const walk = async (url) => {
        if (seen.has(url)) return; seen.add(url);
        try {
          const r = await fetch(url + v); if (!r.ok) return;
          imports[url] = url + v;
          await Promise.all(g.zavodyImports(await r.text()).map((rel) => walk(new URL(rel, url).href)));
        } catch (e) { /* soubor se načte bez označení verze */ }
      };
      await walk(main);
    }
    const map = document.createElement('script'); map.type = 'importmap'; map.textContent = JSON.stringify({ imports }); document.head.appendChild(map);
    const mod = document.createElement('script'); mod.type = 'module'; mod.src = imports[main] || main; document.body.appendChild(mod);
    update(build);
  }

  // automatická aktualizace přes místní server (jen jeden pokus za spuštění, aby se hra nenačítala dokola)
  async function update(build) {
    try {
      await json('api/version');                         // odpoví jen server.py; na webu tady končíme
      if (sessionStorage.getItem('zavody-update')) return;
      const chk = await json('api/check');
      if (!chk.ok || !(chk.remote.build > build)) return;
      sessionStorage.setItem('zavody-update', '1');
      msg.style.display = ''; msg.textContent = 'Stahuji verzi ' + chk.remote.version + '…';
      const r = await json('api/update', { method: 'POST' });
      if (r.ok && r.to.build > build) { location.reload(); return; }
      msg.textContent = 'Aktualizace se nepodařila: ' + String(r.error || 'verze se nezměnila').slice(0, 160);
      setTimeout(() => { msg.style.display = 'none'; }, 6000);
    } catch (e) { /* bez serveru nebo bez internetu se hraje se staženou verzí */ }
  }

  start();
})(globalThis);
