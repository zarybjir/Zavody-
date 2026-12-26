// ---------- Testy jádra: pomocné funkce, smyčka, nastavení, architektura ----------
import fs from 'node:fs';
import path from 'node:path';
import { test, ok, near, ROOT } from './lib.js';
import { clamp, lerp, damp, angDiff, mulberry32 } from '../js/core/util.js';
import { FixedLoop, STEP } from '../js/core/loop.js';
import { Settings, SCHEMA, KEY, defaults } from '../js/core/settings.js';

const memStore = (init = {}) => { const s = { ...init }; return { getItem: (k) => (k in s ? s[k] : null), setItem: (k, v) => { s[k] = String(v); }, dump: s }; };
const walk = (dir) => !fs.existsSync(dir) ? [] : fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith('.js') ? [path.join(dir, e.name)] : []));

test('util: clamp, lerp, damp, angDiff', () => {
  near(clamp(5, 0, 3), 3, 'clamp'); near(lerp(2, 4, 0.5), 3, 'lerp');
  near(angDiff(0.1, -0.1), -0.2, 'angDiff', 1e-12); near(angDiff(3, -3), 2 * Math.PI - 6, 'angDiff přes π', 1e-12);
  // damp nezávisí na dělení kroku: jeden krok 1/30 s = čtyři kroky 1/120 s
  let a = 0; for (let i = 0; i < 4; i++) a = damp(a, 10, 5, 1 / 120);
  near(a, damp(0, 10, 5, 1 / 30), 'damp', 1e-9);
});

test('util: náhoda se stejným seedem dává stejnou řadu', () => {
  const a = mulberry32(42), b = mulberry32(42), c = mulberry32(43);
  let same = true, diff = false;
  for (let i = 0; i < 100; i++) { const x = a(), y = b(), z = c(); ok(x >= 0 && x < 1, 'mimo rozsah 0–1'); if (x !== y) same = false; if (x !== z) diff = true; }
  ok(same, 'stejný seed dal jinou řadu'); ok(diff, 'jiný seed dal stejnou řadu');
});

test('smyčka: počet kroků odpovídá času při 30, 60, 90, 120 i 144 Hz', () => {
  for (const hz of [30, 60, 90, 120, 144]) {
    const l = new FixedLoop(); let n = 0;
    for (let i = 0; i < hz * 10; i++) { n += l.advance(1 / hz); ok(l.alpha >= 0 && l.alpha < 1, 'alpha mimo 0–1'); }
    ok(Math.abs(n - 10 / STEP) <= 1, `${hz} Hz: ${n} kroků za 10 s místo ${10 / STEP}`);
  }
});

test('smyčka: po dlouhém výpadku se čas nedohání', () => {
  const l = new FixedLoop();
  ok(l.advance(5) <= l.maxSteps, 'po 5 s výpadku proběhlo víc kroků, než je strop');
  ok(l.advance(-1) === 0, 'záporný čas přidal krok');
});

test('nastavení: výchozí hodnoty, uložení a načtení', () => {
  const st = memStore();
  Settings.load(st);
  for (const s of SCHEMA) ok(Settings.data[s.key] === s.def, 'výchozí hodnota ' + s.key);
  Settings.set('gfx', 'low'); Settings.set('scale', 0.75);
  Settings.load(memStore(st.dump));
  ok(Settings.data.gfx === 'low' && Settings.data.scale === 0.75, 'hodnoty se po načtení nevrátily');
});

test('nastavení: poškozená a neplatná data se nahradí výchozími', () => {
  Settings.load(memStore({ [KEY]: '{rozbité' }));
  ok(JSON.stringify(Settings.data) === JSON.stringify(defaults()), 'poškozený JSON');
  Settings.load(memStore({ [KEY]: JSON.stringify({ gfx: 'ultra9000', scale: 'x', fps: 1, cizi: 5 }) }));
  ok(JSON.stringify(Settings.data) === JSON.stringify(defaults()), 'neplatné hodnoty: ' + JSON.stringify(Settings.data));
  Settings.load(memStore({ [KEY]: JSON.stringify({ scale: 9 }) }));
  ok(Settings.data.scale === 1, 'hodnota mimo rozsah se neořízla');
  Settings.load({ getItem() { throw new Error('nedostupné'); }, setItem() { throw new Error('nedostupné'); } });
  Settings.set('fps', true);
  ok(Settings.data.fps === true, 'bez úložiště má nastavení platit aspoň do zavření');
});

test('nastavení: schéma je úplné a klíče se neopakují', () => {
  const seen = new Set();
  for (const s of SCHEMA) {
    ok(s.key && s.cat && s.name && s.type, 'neúplný řádek ' + JSON.stringify(s));
    ok(!seen.has(s.key), 'klíč dvakrát: ' + s.key); seen.add(s.key);
    if (s.type === 'pick') ok(s.opts.includes(s.def), s.key + ': výchozí hodnota není mezi volbami');
    if (s.type === 'range') ok(s.def >= s.min && s.def <= s.max && s.step > 0, s.key + ': výchozí hodnota mimo rozsah');
  }
});

test('architektura: js/core a js/sim neznají Three.js, DOM ani Math.random', () => {
  for (const f of [...walk(path.join(ROOT, 'js/core')), ...walk(path.join(ROOT, 'js/sim'))]) {
    const src = fs.readFileSync(f, 'utf8').replace(/\/\/.*$/gm, '');
    const bad = src.match(/from\s+['"]three['"]|\bdocument\.|\bwindow\.|Math\.random|Date\.now|performance\.now/);
    ok(!bad, path.relative(ROOT, f) + ' používá ' + (bad && bad[0]));
  }
});

test('verze: version.json má všechna pole', () => {
  const v = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));
  ok(Number.isInteger(v.build) && v.build > 0, 'build'); ok(/^\d+\.\d+(\.\d+)?$/.test(v.version), 'version');
  ok(/^\d{4}-\d{2}-\d{2}$/.test(v.date), 'date'); ok(Array.isArray(v.notes) && v.notes.length > 0, 'notes');
});

test('zavaděč: průchod importů od js/main.js najde všechny moduly hry', async () => {
  const vm = await import('node:vm');
  const ctx = { globalThis: null }; ctx.globalThis = ctx; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'boot.js'), 'utf8'), ctx);
  const seen = new Set(), go = (f) => { if (seen.has(f)) return; seen.add(f); for (const rel of ctx.zavodyImports(fs.readFileSync(f, 'utf8'))) go(path.resolve(path.dirname(f), rel)); };
  go(path.join(ROOT, 'js/main.js'));
  const all = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? all(path.join(dir, e.name)) : e.name.endsWith('.js') ? [path.join(dir, e.name)] : []));
  const missing = all(path.join(ROOT, 'js')).filter((f) => !seen.has(f)).map((f) => path.relative(ROOT, f));
  ok(missing.length === 0, 'zavaděč by nenačetl s číslem sestavení: ' + missing.join(', '));
  ok([...seen].every((f) => fs.existsSync(f)), 'zavaděč našel import na neexistující soubor');
  ok([...seen].some((f) => f.includes('tracks')), 'data trati mají být mezi moduly');
  ok(/boot\.js\?t=/.test(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')), 'index.html má zavaděč načítat s časem v adrese');
});

test('grafika: změna měřítka nesmaže hotový snímek', async () => {
  const { runInNewContext } = await import('node:vm');
  const src = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');
  const calls = [], dyn = { k: 1, update() { this.k = .75; } };
  const ctx = {
    dyn, DYN:true, Settings:{data:{scale:1,dyn:true}}, quality:'high',
    innerWidth:1920, innerHeight:1200, devicePixelRatio:1,
    renderer:{setDrawingBufferSize(w,h,r){calls.push(w+'x'+h+'@'+r);}},
    view:{resize(){},frame(){calls.push('snímek');}}, loop:{alpha:0}, hud:{frame(){}}, prenos:{speed:1,frame(){}}, menu:{isOpen:false},
    running:true, fast:false, app:{state:'race'}, document:{hidden:false},
    detail:{update(){return 0;}}, dt:.02, elapsed:.02, frameTimes:[], fpsT:.5,
    frameSummary:()=>({fps:40}), diag:{}, diagText:()=>'', devTick:null,
  };
  const setup = src.slice(src.indexOf('let lastWidth'), src.indexOf('// ---------- test zařízení'));
  const draw = src.slice(src.indexOf('  prepareFrame();'),src.indexOf('  if (devTick)'));
  runInNewContext(setup + '\nfunction draw(){' + draw + '} draw(); draw(); draw();', ctx);
  ok(calls.join() === '1920x1200@1,snímek,1920x1200@0.75,snímek,snímek', calls.join());
});

test('nabídka: kříž ovladače otevře všech šest položek i ukončení hry',async()=>{
  const {Menu}=await import('../js/ui/menu.js');
  for(const n of [6,7]){
    const menu=Object.create(Menu.prototype);
    let chosen=-1;
    Object.assign(menu,{id:'start',sel:0,render(){},items:Array.from({length:n},(_,i)=>({act:()=>{chosen=i;}}))});
    for(let i=0;i<n;i++){
      menu.sel=0;
      for(let j=0;j<i;j++)menu.event('down');
      menu.event('ok');ok(chosen===i);
    }
    menu.sel=0;menu.event('up');ok(menu.sel===n-1);
    menu.event('right');ok(menu.sel===0);
    menu.event('left');ok(menu.sel===n-1);
  }
});

test('nabídka: po návratu z podnabídky zůstane vybraný řádek, po zavření nabídky se začíná nahoře',async()=>{
  const {Menu}=await import('../js/ui/menu.js');
  const doc=globalThis.document;globalThis.document={body:{classList:{add(){},remove(){}}}};   // open a close sahají jen na třídu stránky
  try{
    const menu=Object.create(Menu.prototype),rows=(n)=>Array.from({length:n},()=>({act(){}}));
    Object.assign(menu,{id:'',sel:0,mem:{},items:[],render(){},el:{dataset:{},hidden:true},h:{},extra:{},note:{}});
    menu.open('pause','Pauza',rows(5));for(let i=0;i<4;i++)menu.event('down');
    menu.open('settings','Nastavení',rows(6));ok(menu.sel===0,'nová podnabídka začíná nahoře');
    for(let i=0;i<3;i++)menu.event('down');
    menu.open('pad','Ovladač',rows(11));menu.event('down');
    menu.open('settings','Nastavení',rows(6));ok(menu.sel===3,'Zpět z kategorie: řádek Ovladač '+menu.sel);
    menu.open('pause','Pauza',rows(5));ok(menu.sel===4,'Zpět z Nastavení: řádek Nastavení '+menu.sel);
    menu.open('pause','Pauza',rows(3));ok(menu.sel===2,'kratší seznam: poslední řádek');
    menu.close();menu.open('pause','Pauza',rows(5));ok(menu.sel===0,'po zavření (pokračování v jízdě) od začátku');
  }finally{globalThis.document=doc;}
});

test('náhledy: každá trať a každý závod poháru má ilustraci a obě mapy', async()=>{
  const {trackArt,previewRoute}=await import('../js/ui/menu.js');
  const {longCourse}=await import('../js/sim/long-course.js');
  const {CUPS}=await import('../js/sim/cup.js');
  const ids=SCHEMA.find(s=>s.key==='trat').opts;
  ok(fs.existsSync(path.join(ROOT,'assets/ui/trate.webp')));
  ok(new Set(ids.map(trackArt)).size===ids.length);
  for (const id of ids) {
    ok(trackArt(id).includes('track-art'),id);
    if(id==='limonadova-velryba')ok(fs.existsSync(path.join(ROOT,'assets/ui/velryba.webp')));
    if(id==='pulnocni-symfonie')ok(fs.existsSync(path.join(ROOT,'assets/ui/symfonie.webp')));
    if(id==='pendrekova-jeskyne')ok(fs.existsSync(path.join(ROOT,'assets/ui/jeskyne.webp')));
    const def=(await import('../tracks/'+id+'.js')).default;
    const long=longCourse(def);
    for(const track of [def,long]){
      const svg=previewRoute(track);
      ok(svg.includes('<polygon')&&!/NaN|undefined/.test(svg),id);
    }
    if(!def.single)ok(long.extension.length>long.extension.oldLength,id);
  }
  for(const cup of CUPS) ok(cup.tracks.every(id=>ids.includes(id)&&trackArt(id)),cup.name);
});

test('sestava: čtyři hráči vybírají postupně, změny se uloží až po potvrzení',async()=>{
  const {Lineup}=await import('../js/ui/lineup.js');
  const s=new Lineup(null,11), cfg={drv:0,car:3,assist:false};
  for(const dev of ['kb','pad:0','pad:0','pad:1','pad:2','pad:3']) s.join(dev,cfg);
  ok(s.players.length===4 && s.active===0 && !s.done);
  s.cycle(1); ok(s.current.drv===4 && s.current.car===3);
  s.current.assist=true;
  s.confirm(); ok(s.active===1);
  s.current.car=8; s.confirm(); s.confirm(); s.confirm();
  ok(s.done && s.players[1].car===8 && !s.players[1].assist);
  const saved=s.save(), edit=new Lineup(saved,11);
  edit.remove(0); edit.cycle(-1); edit.current.car=2;
  ok(saved.length===4 && saved[1].car===8 && saved[0].assist && !('ready' in saved[0]));
  s.edit(1); ok(!s.done && s.current.dev==='pad:0');
  s.confirm(); ok(s.done);
  s.remove(2); ok(s.players.length===3 && s.done);
  s.join('pad:3',cfg); ok(!s.done && s.active===3);
});

test('přelet: kamera všech tratí míří na vozovku a pak na jezdce',async()=>{
  const {introSpot,introShot,introDuration}=await import('../js/render/intro.js');
  const {Track}=await import('../js/sim/track.js');
  const {longCourse}=await import('../js/sim/long-course.js');
  for(const id of SCHEMA.find(s=>s.key==='trat').opts){
    const base=(await import('../tracks/'+id+'.js')).default;
    for(const def of [base,longCourse(base)]){
      const road=new Track(def).main, spot=introSpot(road), pos=road.at(0,0,{});
      for(const time of [0,2.99,3,introDuration]){
        const shot=introShot({time,spot},pos,pos.yaw);
        ok(shot.every(Number.isFinite) && shot[1]>shot[4] && shot[3]===(time<3?spot.x:pos.x),id);
      }
    }
  }
});

test('rekordy: skutečná kola hráčů, nezávislé třídy a varianty, obnova',async()=>{
  const {Records}=await import('../js/core/records.js');
  const storage=memStore(), r=new Records(storage), cfg={track:'zkusebni',course:'long',cls:1,humans:2};
  const fin=(best,place)=>({fin:true,best,place});
  r.finish(cfg,[fin(34,3),fin(32,2),fin(27,1)]);
  ok(r.get(cfg).medal===2 && r.get(cfg).best===32);
  r.finish(cfg,[fin(38,1),fin(40,2)]);
  const saved=new Records(storage);
  ok(saved.get(cfg).best===32 && saved.get(cfg).medal===3);
  ok(!saved.get({...cfg,cls:0}).best && !saved.get({...cfg,course:'classic'}).best);
  saved.finish({...cfg,cls:0},[fin(25,1)]);
  ok(saved.completed===1 && !saved.get({...cfg,cls:0}).medal);
  const local=new Records({});ok(local.finish(cfg,[fin(23,1)]).includes('zavření'));
});

test('garáž: všech devět původních aut zůstává, odměny za různé tratě',async()=>{
  const {carCount,charmCount,rewards}=await import('../js/core/records.js');
  const {CARSPEC}=await import('../js/sim/cars.js');
  ok(carCount(0)===9 && charmCount(0)===1);
  ok(rewards.every(({tracks})=>carCount(tracks)+charmCount(tracks)===carCount(tracks-1)+charmCount(tracks-1)+1));
  ok(carCount(11)===CARSPEC.length && charmCount(11)===SCHEMA.find(s=>s.key==='charm').names.length);
});
