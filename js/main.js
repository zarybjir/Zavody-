import { Records, medals, rewards, carCount, charmCount } from './core/records.js';
import { introDuration, introSpot } from './render/intro.js';
import { Lineup, playerColors } from './ui/lineup.js';
import { battles } from './sim/battle.js';
import { Rumble } from './input/rumble.js';
import { CARSPEC } from './sim/cars.js';
import { longCourse } from './sim/long-course.js';
import { ARENAS, MODES } from './sim/arena.js';
import { Cup, CUPS } from './sim/cup.js';
// ---------- Start hry ----------
// Závod na kola proti počítačovým soupeřům na zkušebním okruhu, pauza a výsledky; 1–4 hráči na rozdělené obrazovce.
// Parametry adresy: ?dev=1 vývojový panel, ?auto=1 řídí počítač i auto hráče, ?trida=3 rychlostní třída 1–4,
// ?predmety=3 četnost předmětů 0–3, ?seed=5 pevné semínko závodu, ?hraci=3 závod tří hráčů bez přihlašování (klávesnice a první dva ovladače), ?volno=1 volná jízda bez závodu (ladění; s ní ?s=340 start ve vzdálenosti 340 m
// po trati a ?d=2 boční odchylka; třída se přepíná klávesami 1–4 nebo křížem nahoru a dolů).
import * as THREE from 'three';
import { Settings, SCHEMA } from './core/settings.js';
import { FixedLoop, STEP } from './core/loop.js';
import { DynRes } from './core/dynres.js';
import { installLook } from './render/look.js';
import { AdaptiveDetail,frameSummary,gridScale } from './render/performance-data.js';
import { World, DRIVERS } from './sim/world.js';
import { raceTune, CLASSES, classIndex } from './sim/tune.js';
import { place } from './sim/kart.js';
import { autoDrive, SKILL } from './sim/ai.js';
import { Trial, LAPS, MEDALS, OWN } from './sim/casovka.js';
import { Trials } from './core/duchove.js';
import { View } from './render/view.js';
import { Assets } from './render/assets.js';
import { splitRects } from './render/layout.js';
import { Broadcast } from './ui/prenos.js';
import { Input } from './input/input.js';
import { Touch } from './input/touch.js';
import { mapFrom, buttonName } from './input/pad.js';
import { Hud, fmtTime, fmtGap } from './ui/hud.js';
import { Menu, previewRoute, trackArt } from './ui/menu.js';
import { Sound } from './audio/sound.js';
import jeskyne from '../tracks/pendrekova-jeskyne.js';
import propast from '../tracks/pendrekova-propast.js';
import cukrovar from '../tracks/duhovy-cukrovar.js';
import velryba from '../tracks/limonadova-velryba.js';
import symfonie from '../tracks/pulnocni-symfonie.js';
import zkusebni from '../tracks/zkusebni.js';
import hora from '../tracks/cukrova-hora.js';
import terasy from '../tracks/karamelove-terasy.js';
import motyl from '../tracks/malinovy-motyl.js';
import spirala from '../tracks/cokoladova-spirala.js';
import louka from '../tracks/piskotova-louka.js';
import kanon from '../tracks/cokoladovy-kanon.js';
import mestecko from '../tracks/pernikove-mestecko.js';
import bonbony from '../tracks/bonbonove-mesto.js';
import vata from '../tracks/cukrova-vata.js';
import sopka from '../tracks/cokoladova-sopka.js';

const TRACKS = { 'pendrekova-jeskyne':jeskyne, 'pendrekova-propast':propast, 'duhovy-cukrovar':cukrovar, 'limonadova-velryba':velryba, 'pulnocni-symfonie':symfonie, zkusebni, 'cokoladova-spirala': spirala, 'piskotova-louka': louka, 'cokoladovy-kanon': kanon, 'pernikove-mestecko': mestecko, 'bonbonove-mesto': bonbony, 'cukrova-vata': vata, 'cokoladova-sopka': sopka, 'cukrova-hora': hora, 'karamelove-terasy': terasy, 'malinovy-motyl': motyl };   // tratě podle id; výběr v nastavení (trat) nebo parametrem ?trat=<id>

const $ = (id) => document.getElementById(id), msg = $('msg'), diag = $('diag'), canvas = $('gl');
const IS_MOBILE = matchMedia('(pointer: coarse)').matches, ARGS = new URLSearchParams(location.search);
const FREE = ARGS.has('volno'), AUTO = ARGS.has('auto');

Settings.load();   // před 3D enginem: kvalita grafiky platí hned od prvního snímku
const overrideGfx = ARGS.get('gfx');
const quality = ['low', 'medium', 'high'].includes(overrideGfx) ? overrideGfx : Settings.data.gfx === 'auto' ? (IS_MOBILE ? 'low' : 'high') : Settings.data.gfx;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'low', powerPreference: 'high-performance' });
renderer.debug.checkShaderErrors=!!navigator.webdriver||ARGS.has('dev');   // kontrola překladu shaderů zdržuje; zapíná se jen při testech a ladění
installLook(renderer, quality);   // plastičtější světlo, mlha a tónování pro všechny materiály (před první kompilací shaderů)
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); msg.style.display = ''; msg.textContent = 'Grafický kontext byl ztracen. Hra se po jeho obnovení načte znovu.'; });
canvas.addEventListener('webglcontextrestored', () => location.reload());

// ---------- závod ----------
// state: 'race' jede se, 'pause' pauza (simulace stojí), 'results' výsledky (simulace běží dál, dojíždějí ostatní)
const loop = new FixedLoop(), hud = new Hud(), menu = new Menu();
const app = window.__app = { renderer, loop, menu, sound: Sound, world: null, view: null, state: 'race', replay: false, paused: false, ready: false };   // pro testy a nástroje
// hráči = zařízení každého hráče; jeden hráč hraje na všech zařízeních dohromady ('any').
// players platí pro běžící závod, nextPlayers (z obrazovky Hráči) pro příští.
let players = [{ dev: 'any', drv: 0 }], nextPlayers = null, lobby = null;   // nextPlayers = null: jeden hráč s jezdcem z nastavení
if (+ARGS.get('hraci') > 1) nextPlayers = ['kb', 'pad:0', 'pad:1', 'pad:2'].slice(0, Math.min(4, +ARGS.get('hraci'))).map((dev, drv) => ({ dev, drv }));   // ladění: klávesnice a první ovladače
const lost = new Set();
let fieldIndex=0,modeIndex=Object.keys(MODES).indexOf('smash');
let trial=ARGS.has('casovka');   // časovka: jízda bez soupeřů proti duchům (parametr v adrese pro ladění)
let cup=null, arena=null, cupIndex=0, angle=0;
let world = null, view = null, seed = ARGS.has('seed') ? +ARGS.get('seed') || 1 : Date.now() % 1e6, last = null, finT = -1, endHold = 0;

// nový závod podle nastavení, nebo přehrání záznamu posledního závodu
// dynamické rozlišení se nepoužívá při automatickém testu (snímky mají být ostré a opakovatelné)
const dyn=new DynRes(),detail=new AdaptiveDetail(),DYN=!navigator.webdriver;
const records=new Records(),trials=new Trials();
let award='';
const availableCars=()=>carCount(records.completed);
const availableCharms=()=>charmCount(records.completed);
if(Settings.data.car>=availableCars()) Settings.set('car',0);
if(Settings.data.charm>=availableCharms()) Settings.set('charm',0);
const prenos = app.prenos = new Broadcast({ hud: (w) => hud.bind(w, 'záznam', splitRects(1), ['any']), sound: (w) => Sound.bind(w, 1), pause: () => openPause() });   // přehrávání záznamu: kamery, sledované auto, rychlost
const introBanner=document.createElement('button');
introBanner.id='intro'; introBanner.hidden=true;
document.body.appendChild(introBanner);
introBanner.onclick=()=>{app.intro=null;};
function updateIntro(dt) {
  if(app.intro && app.state==='race' && !app.paused && !document.hidden){
    app.intro.time+=dt;
    if(app.intro.time>=introDuration) app.intro=null;
  }
  const visible=!!app.intro && app.state==='race';
  if(introBanner.hidden===visible){
    introBanner.hidden=!visible;
    document.body.classList.toggle('intro',visible);
  }
  view.intro=visible?app.intro:null;
}
function start(replay = false) {
  const S = Settings.data, cls = ARGS.has('trida') ? (+ARGS.get('trida') || 1) - 1 : classIndex(S.cls);
  if (!replay) players = FREE || AUTO || !nextPlayers || trial&&!arena&&!cup ? [{ dev: 'any', drv: S.drv, assist: S.assist, autoGas: S.autoGas, easyTurn: S.easyTurn }] : nextPlayers.map((p) => ({ ...p, autoGas: !!p.assist, easyTurn: !!p.assist }));   // více hráčů: asistent hráče zapíná všechny tři části
  const hum = players.length, picked = players.map((p) => p.drv);
  // Na startu je osm míst. Střídej i jezdce z konce nabídky, pohár si ponechá sestavu.
  const rivals=DRIVERS.map((_,i)=>i).filter(i=>!picked.includes(i));
  const offset=Math.abs(Math.trunc(seed))%rivals.length;
  const drivers = [...picked, ...rivals.slice(offset), ...rivals.slice(0,offset)];   // hráči mají vybrané jezdce, soupeři zbylé
  const cars=drivers.map((d,i)=>{
    if(i===0 && hum===1)return (ARGS.has('vuz') ? +ARGS.get('vuz') || 0 : S.car) % CARSPEC.length;
    if(i<hum && players[i].car!=null)return players[i].car;
    // Mýval, panda a dráček mají v režimu více hráčů a mezi soupeři vlastní dvojice.
    if(d>=8)return d-2;
    return i<hum ? d : (d+1)%6;
  });
  const cfg = replay ? last.cfg : { handling: arena ? 'classic' : S.handling, cls, drivers, cars, items: ARGS.has('predmety') ? +ARGS.get('predmety') : SCHEMA.find((x) => x.key === 'items').opts.indexOf(S.items), fish: S.fish, humans: hum, assist: AUTO ? [] : players.map((p) => !!p.assist), autoGas: AUTO ? [] : players.map((p) => !!p.autoGas), easyTurn: AUTO ? [] : players.map((p) => !!p.easyTurn), split: S.split, n: FREE ? 1 : Math.min(8, hum + S.opp), laps: S.laps, skill: SKILL[S.diff], catchup: S.catchup, seed: seed++ };
  if(cup){
    if(!cup.roster)cup.roster={handling:cfg.handling,drivers:cfg.drivers,cars:cfg.cars,n:cfg.n,cls:cfg.cls,laps:cfg.laps,skill:cfg.skill,items:cfg.items,fish:cfg.fish};
    Object.assign(cfg,cup.roster);
  }
  if(arena){cfg.n=Math.max(2,cfg.n);cfg.items=0;cfg.fish=false;}
  const solo=replay?!!cfg.trial:trial&&!arena&&!cup;
  if(solo&&!replay)Object.assign(cfg,{trial:true,n:1,humans:1,laps:LAPS,items:0,fish:false});
  if(!replay)cfg.course=cup?.course??S.course;
  const baseTrack = arena ? ARENAS[fieldIndex] : cup ? TRACKS[cup.track] : TRACKS[replay ? last.cfg.track : ARGS.get('trat') || S.trat] || zkusebni;
  if(!replay && baseTrack.single)cfg.course='long';   // trať s jedinou délkou má jedny rekordy
  const trackDef = arena || cfg.course==='classic' ? baseTrack : longCourse(baseTrack, cfg.handling);
  const track = world && world.track.def === trackDef ? world.track : undefined;   // stejná trať se staví jen jednou
  world = new World(trackDef, cfg.n, raceTune(cfg.handling), cfg.cls, FREE ? { track, cars: cfg.cars, drivers: cfg.drivers } : { track, cars: cfg.cars, drivers: cfg.drivers, assist: cfg.assist, autoGas: cfg.autoGas, easyTurn: cfg.easyTurn, items: cfg.items, fish: cfg.fish, race: true, laps: cfg.laps, ai: cfg.n - (AUTO ? 0 : cfg.humans), skill: cfg.skill, catchup: cfg.catchup, seed: cfg.seed,
    arena, record: !arena && !cup && !replay, replay: replay ? last.rec : null });
  if(solo){
    const row={handling:cfg.handling,track:trackDef.id,course:cfg.course,cls:cfg.cls};
    if(!replay)cfg.rival={own:trials.own(row,world.track.len),medal:trials.get(row).medal};   // záznam se přehraje proti stejným duchům
    world.trial=new Trial(world,{...cfg.rival,show:S.ghosts});
  }
  if(!replay)cfg.charm=S.charm;
  world.charm=cfg.charm||0;
  if (!replay) { cfg.track = trackDef.id; last = { cfg, rec: world.rec }; }
  if (FREE && ARGS.has('s')) place(world.karts[0], world.track, +ARGS.get('s') || 0, +ARGS.get('d') || 0);   // start jinde na trati (ladění)
  if (AUTO && !FREE && ARGS.has('cesta')) world.ai[0].only = ARGS.get('cesta').split(',');   // ladění: sledovaný jezdec bere jen tyto souběžné cesty
  const rects = splitRects(replay ? 1 : cfg.humans, cfg.split);   // záznam má jednu obrazovku s přenosem
  diag.classList.toggle('split', rects.length > 1);
  if (DYN && S.dyn && view?.rects.length!==rects.length) {
    const ratio=Math.min(devicePixelRatio||1,quality==='low'?1:2)*S.scale;
    dyn.k=gridScale(rects.length,innerWidth*innerHeight*ratio*ratio);
    dyn.good=dyn.hold=0;
    detail.update(0,.5,false);
    if(view)view.detailLevel=0;
  }
  if (view) view.bind(world,rects); else view=new View(renderer,world,quality,rects);
  hud.bind(world, cup ? 'GP '+(cup.round+1)+'/3' : replay ? 'záznam' : solo ? 'časovka' : '', rects, players.map((p) => p.dev));
  Sound.bind(world, replay || !AUTO ? rects.length : 1);
  Touch.off = rects.length > 1 || replay; if (Touch.off) Touch.show(false);
  app.intro = app.world && S.intro && !FREE && !AUTO && !arena && !replay && !ARGS.has('hned') &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches ? {time:0,spot:introSpot(world.track.main,world.track.id)} : null;
  if(app.intro) introBanner.innerHTML=`<strong>${NAMES[trackDef.id] || trackDef.name}</strong><span>A / Enter · Přeskočit</span>`;
  award='';
  lost.clear();
  loop.acc = 0; finT = -1; endHold=0; menu.close();
  Object.assign(app, { world, view, state: 'race', replay });
  if (replay) prenos.start(world, view, cfg.course); else prenos.stop();
}

// ---------- menu ----------
const NAMES = { 'pendrekova-jeskyne':'Pendreková jeskyně', 'pendrekova-propast':'Pendreková propast', 'duhovy-cukrovar':'Duhový cukrovar', 'limonadova-velryba':'Limonádová velryba', 'pulnocni-symfonie':'Půlnoční symfonie', 'cokoladova-spirala': 'Čokoládová spirála', zkusebni: 'Zkušební okruh', 'cukrova-hora': 'Cukrová hora', 'karamelove-terasy': 'Karamelový orloj', 'malinovy-motyl': 'Malinový motýl', 'piskotova-louka': 'Piškotová louka', 'cokoladovy-kanon': 'Čokoládový kaňon', 'bonbonove-mesto': 'Bonbónové město', 'cukrova-vata': 'Obláčky z cukrové vaty', 'cokoladova-sopka': 'Čokoládová sopka', 'pernikove-mestecko': 'Perníkové městečko', off: 'vypnuto', malo: 'málo', bezne: 'běžně', hodne: 'hodně', auto: 'automaticky', low: 'nízká', medium: 'střední', high: 'vysoká', side: 'vedle sebe', stack: 'nad sebou', detska: 'dětská', stredni: 'střední', rychla: 'rychlá', zavodni: 'závodní', lehka: 'lehká', tezka: 'těžká', true: 'zapnuto', false: 'vypnuto' };
// řádek menu pro jednu volbu z nastavení
function option(key) {
  const s = SCHEMA.find((x) => x.key === key);
  return { label: s.name, value: () => { const v = Settings.data[key]; return s.cat === 'pad' && s.names ? buttonName(v, Settings.data.layout, s.names) : s.names ? s.names[v] : v in NAMES ? NAMES[v] : String(v); },
    step: (d, wrap) => {
      const v = Settings.data[key];
      if(key==='car'||key==='charm'){
        const count=key==='car'?availableCars():availableCharms();
        Settings.set(key,(v+d+count)%count);
      } else if (s.type === 'bool') Settings.set(key, !v);
      else if (s.type === 'pick') Settings.set(key, s.opts[(s.opts.indexOf(v) + d + s.opts.length) % s.opts.length]);
      else { const x = v + d * s.step; Settings.set(key, (wrap || s.wrap) && x > s.max + 1e-9 ? s.min : s.wrap && x < s.min - 1e-9 ? s.max : x); }
      applySettings();
    } };
}
// obrazovka nastavení jedné kategorie; řádky se berou ze schématu
const CATS = [['hra', 'Závod', 'options', 'Změny platí od nového závodu.'], ['grafika', 'Grafika', 'gfx', 'Kvalita grafiky se projeví po novém načtení hry. Dynamické rozlišení snižuje ostrost obrazu, když hra neběží plynule.'],
  ['zvuk', 'Zvuk', 'sound', 'Každé prostředí má vlastní hudbu. V posledním kole zrychlí, v pauze se ztiší.'],
  ['pad', 'Ovladač', 'pad', 'Vibrace vyžadují podporu ovladače i prohlížeče. Mapování platí pro všechny hráče. A potvrzuje, B vrací zpět. Nintendo má A vpravo a B dole. Pauza: START / +.'], ['dotyk', 'Dotyk', 'touch', '']];
function openCat(cat, back) {
  const [, title, id, note] = CATS.find((c) => c[0] === cat);
  menu.open(id, 'Nastavení – ' + title, [...SCHEMA.filter((s) => s.cat === cat && !(s.type === 'pick' && s.opts.length < 2)).map((s) => option(s.key)),   // volba s jedinou možností se neukazuje
    { label: 'Zpět', act: back }], '', note);
}
function openSettings(back) {
  const again = () => openSettings(back);
  menu.open('settings', 'Nastavení', [...CATS.map(([cat, title]) => ({ label: title, act: () => openCat(cat, again) })), { label: 'Zpět', act: back }]);
}
// nastavení, která se projeví hned
function applySettings() {
  const S = Settings.data;
  Sound.setVolume(S.vol, S.volEng, S.volFx, S.volMus);
  Input.map = mapFrom(S); Touch.layout({ size: S.tSize, alpha: S.tAlpha, left: S.tLeft });
}
// úvodní obrazovka a výběr závodu: trať, zvířátko, auto, třída; závod na pozadí stojí. Vedle panelu je vidět vybrané auto
// se zvířátkem zepředu (výstavní scéna, viz stageInfo).
const backHome=()=>({label:'Zpět',act:openStart});
function openStart(){
  app.state='pause';cup=null;arena=null;trial=false;
  menu.open('start','Sladké závody',[
    {label:'Rychlý závod',act:quick},
    {label:'Časovka',act:timeTrial},
    {label:'Grand Prix',act:championship},
    {label:'Aréna',act:battle},
    {label:'Garáž',act:garage},
    lobbyRow(openStart),
    {label:'Nastavení',act:()=>openSettings(openStart)},
    ...quitRow()
  ],'','A / Enter   potvrdit');
}
function quick(){
  menu.open('quick','Rychlý závod',[
    {label:'Spustit závod',act:()=>start()},option('trat'),option('course'),option('handling'),option('cls'),option('diff'),option('laps'),
    option('opp'),lobbyRow(quick),assistRow(quick),backHome()
  ]);
  menu.preview=()=>{
    menu.note.textContent = Settings.data.handling === 'sport'
      ? 'Tři hvězdy za sebou dají turbo. Růžové šipky ukazují odbočku. V esíčku drž drift a zatoč naplno na druhou stranu.'
      : '';
    const def=TRACKS[Settings.data.trat],long=longCourse(def, Settings.data.handling),e=long.extension,full=Settings.data.course==='long';
    const id=Settings.data.trat, km=((def.single?def.single.length:full?e.length:e.oldLength)/1000).toFixed(2).replace('.',',');
    const rec=records.get({handling:Settings.data.handling,track:id,course:def.single?'long':Settings.data.course,cls:classIndex(Settings.data.cls)});
    const best=rec.best?`<small>Rekord kola · ${fmtTime(rec.best)} ${medals[rec.medal]}</small>`:'';
    return trackArt(id)+`<div class="track-info"><div><strong>${NAMES[id]}</strong>
      <small>${def.single?def.single.name:full?e.name:'Původní okruh'} · ${km} km</small>${best}</div>${previewRoute(full?long:def)}</div>`;
  };
  menu.render();
}
// časovka: dvě kola bez soupeřů proti duchům medailí a vlastního rekordu
function timeTrial(){
  menu.open('trial','Časovka',[
    {label:'Spustit časovku',act:()=>{trial=true;start();}},option('trat'),option('course'),option('handling'),option('cls'),option('ghosts'),assistRow(timeTrial),backHome()
  ],'','Dvě kola bez soupeřů a předmětů. Medaili získá čas lepší než její duch.');
  menu.preview=()=>{
    const id=Settings.data.trat,def=TRACKS[id],long=longCourse(def, Settings.data.handling),full=def.single||Settings.data.course==='long';
    const row=trials.get({handling:Settings.data.handling,track:id,course:full?'long':'classic',cls:classIndex(Settings.data.cls)});
    return trackArt(id)+`<div class="track-info"><div><strong>${NAMES[id]}</strong>
      <small>${row.time?'Nejlepší čas · '+fmtTime(row.time):'Zatím bez času'}</small>
      <small>${row.medal?'Medaile · '+MEDALS[row.medal-1].name:'Zatím bez medaile'}</small></div>${previewRoute(full?long:def)}</div>`;
  };
  menu.render();
}
// výsledek časovky: vlastní čas mezi časy duchů
function openTrial(){
  const T=world.trial,time=T.run.time;
  const rows=[...T.rivals.map(m=>({name:m.name,time:m.time,color:m.color})),...(T.own?.time?[{name:'Dosavadní rekord',time:T.own.time,color:OWN.color}]:[]),{name:world.karts[0].name+' (hráč)',time,me:true}].sort((a,b)=>a.time-b.time);
  const table='<table><tr><th>#</th><th>Jízda</th><th class="n">Čas</th><th class="n">Rozdíl</th></tr>'+rows.map((r,i)=>
    `<tr${r.me?` class="me" style="--team:${playerColors[0]}"`:''}><td>${i+1}.</td><td>${r.me?face(world.karts[0].look):`<i class="duch" style="background:#${r.color.toString(16).padStart(6,'0')}"></i>`}${r.name}</td><td class="n">${fmtTime(r.time)}</td><td class="n">${r.me?'':fmtGap(r.time-time)}</td></tr>`).join('')+'</table>'
    +'<p class="kola">'+world.race.info[0].lapTimes.map((t,i)=>`${i+1}. kolo ${fmtTime(t)}`).join(' · ')+'</p>';
  menu.open('results',app.replay?'Časovka (záznam)':'Časovka',[{label:'Jet znovu',act:()=>{trial=true;start();}},{label:'Změnit trať',act:()=>{app.state='pause';timeTrial();}},
    {label:'Přehrát záznam',act:()=>start(true)},{label:'Hlavní nabídka',act:openStart}],table,award);
}
function garage(){
  angle=0;
  menu.open('garage','Garáž',[option('drv'),option('car'),
    {label:'Otočit',value:()=>angle===0?'Výchozí':angle+'°',step:(d,reset)=>{angle=reset?0:(angle+d*30+360)%360;}},
    ...(availableCharms()>1?[option('charm')]:[]),backHome()],'','Otočit · ← → po 30° · potvrzením vrátíš pohled');
  const next=rewards.find(r=>r.tracks>records.completed);
  const progress=next?`<div class="join">${next.name} · dokončené tratě ${records.completed}/${next.tracks}</div>`:'';
  menu.preview=()=>portraits(Settings.data.drv)+progress+'<div class="rules">'+CARSPEC[Settings.data.car].note+'</div>';
  menu.render();
}
function championship(){
  menu.open('cup','Grand Prix',[
    {label:'Odstartovat pohár',act:()=>{cup=new Cup(cupIndex);cup.course=Settings.data.course;start();}},
    {label:'Pohár',value:()=>CUPS[cupIndex].name,step:d=>{cupIndex=(cupIndex+d+CUPS.length)%CUPS.length;}},
    option('course'),option('handling'),option('cls'),option('diff'),option('laps'),option('opp'),lobbyRow(championship),backHome()
  ],'','Body za umístění · 15 / 12 / 10 / 8 / 6 / 4 / 2 / 1');
  menu.preview=()=>CUPS[cupIndex].tracks.map((id,i)=>
    `<div class="cup-stop">${trackArt(id)}<div><small>${i+1}. závod</small>${NAMES[id]}</div></div>`).join('');
  menu.render();
}
function battle(){
  const modes=Object.keys(MODES);
  const rules={
    ...Object.fromEntries(Object.entries(battles).map(([m,[,rule]])=>[m,rule])),
    blitz:'Vyhrává nejvíc zásahů za 90 s. Zbraně jsou v dárcích, náraz balónky nebere. Po ztrátě tří balónků se auto za 2 s vrátí.',
    king:'Koruna leží uprostřed, držiteli se bere dotykem. Vyhrává nejdelší držení za 90 s.',
    gems:'Sbírání krystalů po dobu 90 s. Velký uprostřed má cenu tří bodů.',
    balloons:'Každé auto má tři balónky. Zbraně jsou v dárcích, náraz balónky nebere. Vyhrává poslední auto nebo nejvíc balónků po 120 s.'
  };
  const keys=[...new Set((nextPlayers||[{dev:'any'}]).map((p)=>Input.itemKey(p.dev)))].join(' / ');   // tlačítko výpadu podle zařízení hráčů
  menu.open('battle','Arény',[
    {label:'Hrát',act:()=>{arena=modes[modeIndex];start();}},
    {label:'Režim',value:()=>MODES[modes[modeIndex]],step:d=>{modeIndex=(modeIndex+d+modes.length)%modes.length;}},
    {label:'Mapa',value:()=>ARENAS[fieldIndex].name,step:d=>{fieldIndex=(fieldIndex+d+ARENAS.length)%ARENAS.length;}},
    option('opp'),option('diff'),option('cls'),lobbyRow(battle),backHome()
  ],'',keys+' · předmět nebo výpad. S driftem a směrem uděláš boční úhyb. U pálek tímto tlačítkem odpálíš auto.');
  menu.preview=()=>'<div class="rules"><b>'+MODES[modes[modeIndex]]+'</b> · '+rules[modes[modeIndex]]+'<br>'+
    ARENAS[fieldIndex].name+' · '+ARENAS[fieldIndex].info+(modes[modeIndex]==='king'?' Korunu najdeš podle šipky.':'')+' Sólo má alespoň jednoho soupeře.</div>';
  menu.render();
}
// co ukazuje výstavní scéna: při výběru závodu auto a zvířátko z nastavení, u výsledků první tři na stupních vítězů; jinak null.
// Volná část obrazovky je vedle panelu menu (na výšku nad ním).
function stageInfo() {
  const mode = ['start','garage','lobby'].includes(menu.id) ? 'pick' : menu.id === 'results' ? 'podium' : null; if (!mode) return null;
  const b = menu.box.getBoundingClientRect(), W = innerWidth, H = innerHeight, S = Settings.data;
  const free = W > H ? { x: b.right / W, y: 0, w: 1 - b.right / W, h: 1 } : { x: 0, y: 0, w: 1, h: b.top / H };
  const selected = menu.id==='lobby' && lobby.current ? lobby.current : S;
  const list = mode === 'pick' ? [{ look: selected.drv, car: selected.car, charm:S.charm }] : (world.race.phase === 'done' ? (cup?.scored ? cup.order : world.race.order).slice(0, 3) : []).map((i) => ({ look: world.karts[i].look, car: world.karts[i].car, charm:i<world.humans?world.charm:0 }));
  if(mode==='podium' && list.length){
    const winner=(cup?.scored?cup.order:world.race.order)[0];
    const medal=world.trial?.result?.medal;
    const title=world.trial?(medal?'Čas na medaili · '+MEDALS[medal-1].name:'Bez medaile'):(cup?.final?'Vítěz poháru':'Vítěz')+' · '+world.karts[winner].name;
    if(menu.h.dataset.winner!==title){
      menu.h.dataset.winner=title;
      const label=document.createElement('span');
      label.className='champion';label.textContent=title;
      menu.h.appendChild(label);
    }
  }
  return {mode,list,free,angle:menu.id==='garage'?angle:null};
}
// ukončení hry: jen když hra běží přes místní server (zavody.sh na Lenovu); server ukončí spouštěč i prohlížeč
let canQuit = false;
fetch('api/version').then((r) => r.ok && r.json()).then((v) => { canQuit = !!v; if (canQuit && menu.id === 'start') openStart(); }).catch(() => {});
const quitRow = () => (canQuit ? [{ label: 'Ukončit hru', act: () => { fetch('api/quit', { method: 'POST' }).catch(() => {}); setTimeout(() => window.close(), 400); } }] : []);
// asistence (jeden hráč): tři samostatné části; řádek ukazuje, kolik jich je zapnuto
const ASSIST = ['assist', 'autoGas', 'easyTurn'];
function openAssist(back) {
  menu.open('assist', 'Asistence', [...ASSIST.map(option), { label: 'Zpět', act: back }], '', 'Držení na trati nenechá auto vyjet ze silnice, natočit se ke zdi ani proti směru trati, vede ho kolem překážek a z místa, kde uvízne, ho rychle vrátí na trať. Automatický plyn jede sám, brzda ho přeruší. Citlivé zatáčení zatáčí naplno i ve vysoké rychlosti, takže není potřeba driftovat. V aréně držení na trati odkloní auto od zdi a citlivé zatáčení zatočí naplno už při menší výchylce páčky.');
}
const assistRow = (back) => { const n = ASSIST.filter((k) => Settings.data[k]).length; return { label: 'Asistence: ' + (n ? n + ' ze 3' : 'vypnuto'), act: () => openAssist(back) }; };
const lobbyRow = (back) => ({ label: 'Hráči: ' + (nextPlayers ? nextPlayers.length : 1), act: () => openLobby(back) });
// note = důvod pauzy (např. odpojený ovladač)
function openPause(note = '') {
  app.state = 'pause';
  const items = [{ label: 'Pokračovat', act: resume }];
  if(arena||cup)items.push({label:arena?'Restartovat bitvu':'Restartovat tento závod',act:()=>start()},
    {label:'Nastavení',act:()=>openSettings(openPause)},{label:cup?'Opustit pohár':'Hlavní nabídka',act:openStart});
  else if(world.trial)items.push({label:'Jet znovu',act:()=>{trial=true;start();}},{label:'Změnit trať',act:()=>{app.state='pause';timeTrial();}},{label:'Nastavení',act:()=>openSettings(openPause)},{label:'Hlavní nabídka',act:openStart});
  else if (!FREE) items.push({ label: 'Nový závod', act: () => start() }, { label: 'Hlavní nabídka', act: () => openStart() }, lobbyRow(openPause), { label: 'Nastavení', act: () => openSettings(openPause) }, ...quitRow());
  menu.open('pause', app.replay ? 'Pauza (záznam)' : 'Pauza', items, '', typeof note === 'string' ? note : '');
}
function resume() { menu.close(); app.state = 'race'; }
// portrét jezdce před jménem (když je načtený)
const face = (look) => (Assets.ui['j' + look] ? `<img src="${Assets.ui['j' + look]}" alt="">` : '');
function resultsTable() {
  const R = world.race;
  return '<table><tr><th>Pořadí</th><th>Jezdec</th><th class="n">Čas</th><th class="n">Nejlepší kolo</th></tr>' + R.order.map((i) => {
    const r = R.info[i];
    const me = i < Math.max(1, world.humans), who = !me ? '' : world.humans > 1 ? ` (hráč ${i + 1})` : ' (hráč)';
    return `<tr${me ? ` class="me" style="--team:${playerColors[i]}"` : ''}><td><i class="p${r.pos}">${r.pos}.</i></td><td>${face(world.karts[i].look)}${world.karts[i].name}${who}</td><td class="n">${r.fin ? fmtTime(r.time) : 'jede'}</td><td class="n">${r.best ? fmtTime(r.best) : '–'}</td></tr>`;
  }).join('') + '</table>';
}
function openResults() {
  app.state = 'results';
  if(world.trial)return openTrial();
  if(arena||cup){
    const R=world.race;
    cup?.finish(R);   // body poháru se připíšou až po dojetí všech aut; do té doby průběžné pořadí závodu (zbytek se dopočítá skrytě, viz frame)
    const wait=cup&&!cup.scored;
    const order=cup?cup.order:R.order;
    const label=cup?'Body':({hill:'Čas v zóně',heist:'Uloženo',smash:'Životy / vyhození',potato:'Životy',last:'Čas přežití'})[arena]??(arena==='king'?'Čas s korunou':arena==='gems'?'Krystaly':arena==='blitz'?'Zásahy':'Balónky / zásahy');
    const rows=order.map((i,j)=>{
      const k=world.karts[i];
      const score=cup?cup.points[i]:arena==='last'?(k.outTime||world.race.t).toFixed(1)+' s':arena==='potato'?k.lives:['king','hill'].includes(arena)?k.heldTime.toFixed(2)+' s':['heist','gems'].includes(arena)?k.score:arena==='blitz'?k.hits:k.lives+' / '+k.hits;
      return '<tr class="'+(i<world.humans?'me':'')+'" style="--team:'+playerColors[i]+'"><td>'+(cup?j+1:R.info[i].pos)+'.</td><td>'+face(k.look)+k.name+
        (i<world.humans?' · H'+(i+1):'')+'</td><td class="n">'+(cup?R.info[i].pos+'.':'')+'</td><td class="n">'+score+'</td></tr>';
    }).join('');
    const title=cup?(cup.final?cup.def.name:'Grand Prix · '+(cup.round+1)+'/3'):MODES[arena];
    menu.open('results',title,[
      {label:cup?(cup.final?'Nový pohár':'Další závod'):'Odveta',act:()=>{
        if(cup?.final){cup=null;app.state='pause';championship();return;}
        if(cup&&!cup.scored){catchUp(Infinity);cup.finish(world.race);}   // potvrzení před dojetím všech aut: zbytek závodu se dopočítá hned
        if(!cup||cup.next())start();
      } },...(arena?[{label:'Změnit arénu nebo režim',act:()=>{app.state='pause';battle();}}]:[]),{label:'Hlavní nabídka',act:openStart}
    ],wait?resultsTable():'<table><tr><th>#</th><th>Jezdec</th><th>'+(cup?'V cíli':'')+'</th><th>'+label+'</th></tr>'+rows+'</table>',wait?'Body poháru se připíšou po dojetí všech aut.':award);
    return;
  }
  menu.open('results', app.replay ? 'Výsledky (záznam)' : 'Výsledky', [{ label: 'Nový závod', act: () => start() }, { label: 'Hlavní nabídka', act: () => openStart() }, { label: 'Přehrát záznam', act: () => start(true) },
    lobbyRow(openResults), { label: 'Nastavení', act: () => openSettings(openResults) }], resultsTable(), award);
}
// zbytek závodu po dojetí hráčů: zrychlená simulace nejdéle ms milisekund (Infinity = až do konce);
// 300 s po dojetí hráčů se pořadí zbylých aut doplní odhadem
function catchUp(ms) {
  const R = world.race, t0 = performance.now();
  while (R.phase !== 'done' && performance.now() - t0 < ms) { for (let i = 0; i < 60 && R.phase !== 'done'; i++) world.step(); if (R.t - finT > 300) R.forceFinish(); }
}
// ---------- hráči ----------
const carNames = SCHEMA.find(s=>s.key==='car').names;
const padHint = () => Settings.data.layout === 'Nintendo' ? 'A vpravo · B dole' : 'A dole · B vpravo';
function portraits(drv, group=[]) {
  return '<div class="portraits">'+DRIVERS.map((name,i)=>{
    const taken=group.some(p=>p.drv===i && i!==drv);
    return `<button data-look="${i}" aria-label="${name}" aria-pressed="${drv===i}" ${taken?'disabled':''}>${face(i)||name.slice(0,2)}</button>`;
  }).join('')+'</div>';
}
function lineupPreview() {
  const {players,active,current,done}=lobby;
  const seats=players.map((p,i)=>`<button class="seat" data-seat="${i}" style="--team:${playerColors[i]}" aria-pressed="${!done&&active===i}">
    ${face(p.drv)}<b>${i+1} · ${p.ready?'✓ Hotovo':active===i?'Vybírá':'Čeká'}</b>
    <small>${Input.name(p.dev)}</small></button>`).join('');
  const devices=['kb',...Input.pads().map(g=>'pad:'+g.index)].filter(d=>!players.some(p=>p.dev===d));
  const join=players.length<4 ? `<div class="devices">${devices.map(d=>`<button data-join="${d}">＋ ${Input.name(d)}</button>`).join('')}</div>` : '';
  if(!current) return `<div class="invite"><b>Každý hráč se připojí vlastním ovladačem</b>
    <p>Stiskni A na ovladači nebo Enter na klávesnici. Zařízení můžeš vybrat i tady.</p>${join}</div>`;
  return '<div class="seats">'+seats+'</div>'+join+(done?'':portraits(current.drv,players));
}
menu.extra.addEventListener('click', e=>{
  const button=e.target.closest('button');
  if(!button || button.disabled || !['garage','lobby'].includes(menu.id)) return;
  if(button.dataset.join) { lobby.join(button.dataset.join,Settings.data); showLobby(); return; }
  if(button.dataset.seat!==undefined) { lobby.edit(+button.dataset.seat); showLobby(); return; }
  if(button.dataset.look===undefined) return;
  if(menu.id==='lobby' && lobby.current) lobby.current.drv=+button.dataset.look;
  else Settings.set('drv',+button.dataset.look);
  menu.render();
});
function openLobby(back) {
  lobby=new Lineup(nextPlayers,DRIVERS.length);
  lobby.back=back;
  showLobby();
}
function showLobby() {
  const {current:p,back,done}=lobby;
  const direct=back===openPause||back===openResults;
  const finish=()=>{
    nextPlayers=lobby.players.length>1 ? lobby.save() : null;
    if(p && !nextPlayers) {
      Settings.set('drv',p.drv); Settings.set('car',p.car);
      if(p.assistChanged || p.assist!==Settings.data.assist) for(const key of ASSIST) Settings.set(key,p.assist);
    }
    if(direct) start(); else back();
  };
  const submit={label:direct?'Spustit závod':'Potvrdit hráče',act:finish};
  const hint = !p ? padHint() : [
    done ? 'Potvrď sestavu nebo vyber hráče pro úpravu.' : '← → Jezdec · ↑ ↓ Volby · A / Enter potvrdit',
    lobby.players.length<4 ? 'Další ovladač se přidá tlačítkem A.' : ''
  ].filter(Boolean).join(' · ');
  const items=!p ? [{label:'Připojit hráče',act:()=>{lobby.join('kb',Settings.data);showLobby();}},
    {label:'Hrát sólo',act:finish}] :
    done ? [submit,...lobby.players.map((q,i)=>({label:`Upravit · ${i+1}. ${DRIVERS[q.drv]} · ${carNames[q.car]}`,act:()=>{lobby.edit(i);showLobby();}}))] : [
      {label:lobby.players.some(q=>q!==p&&!q.ready)?'Další hráč':'Připraven',act:()=>{lobby.confirm();showLobby();}},
      {label:'Jezdec',value:()=>DRIVERS[p.drv],step:d=>lobby.cycle(d)},
      {label:'Auto',value:()=>carNames[p.car],step:d=>p.car=(p.car+d+availableCars())%availableCars()},
      {label:'Asistent',value:()=>p.assist?'zapnuto':'vypnuto',step:()=>{p.assist=!p.assist;p.assistChanged=true;}},
      {label:'Odhlásit hráče',act:()=>{lobby.remove(lobby.active);showLobby();}}
    ];
  menu.open('lobby',done?'Startovní sestava':p?'Hráč '+(lobby.active+1)+' · '+Input.name(p.dev):'Kdo jede?',
    [...items,{label:'Zpět',act:back}],'',hint);
  menu.sel=0;
  menu.preview=lineupPreview;
  menu.render();
}
function lobbyEvent(ev,dev) {
  const i=lobby.players.findIndex(p=>p.dev===dev);
  if(ev==='pause') return false;
  if(i<0) {
    if(ev==='ok' && dev!=='touch' && (lobby.current || menu.sel===0)) {
      if(lobby.players.length<4){ lobby.join(dev,Settings.data); showLobby(); }
      return true;
    }
    return !!lobby.current;
  }
  if(ev==='back') {
    if(lobby.players[i].ready) lobby.edit(i); else lobby.remove(i);
    showLobby(); return true;
  }
  if(!lobby.done && i!==lobby.active) return true;
  if(!lobby.done && menu.sel===0 && (ev==='left'||ev==='right')) {
    lobby.cycle(ev==='left'?-1:1); menu.render(); return true;
  }
  return false;
}

const rumble=new Rumble();
addEventListener('blur',()=>rumble.stop());
document.addEventListener('visibilitychange',()=>rumble.stop());
Input.init(); Sound.init(); applySettings();
await Assets.load(renderer, quality);   // textury, obloha a modely; co chybí, nahradí tvary a barvy z kódu
// volná jízda: změna rychlostní třídy za jízdy o krok (kříž na ovladači) nebo přímo na číslo (klávesy 1–4)
if (FREE) Input.onClass = (step, abs) => { world.setClass(abs !== undefined ? abs : world.cls + step); Settings.set('cls', CLASSES[world.cls].id); };
if (ARGS.has('arena')) { fieldIndex = Math.max(0, ARENAS.findIndex((d) => d.id === ARGS.get('arena'))); arena = ARGS.get('rezim') || 'gems'; }   // ladění: rovnou aréna (s hned=1)
start();
if (!FREE && !AUTO && !ARGS.has('hned')) openStart();   // hra začíná výběrem závodu (parametr hned=1 ho přeskočí)
const devTick = ARGS.has('dev') ? (await import('./ui/dev.js')).initDev(() => world) : null;


// Změna velikosti maže obsah canvasu. Provádět jen před kreslením, nikdy po něm
// ani z události resize mezi snímky. CSS drží velikost okna nezávisle na rozlišení.
let lastWidth = 0, lastHeight = 0, lastRatio = 0;
function prepareFrame() {
  const width = Math.max(1, innerWidth), height = Math.max(1, innerHeight);
  const ratio = Math.min(devicePixelRatio || 1, quality === 'low' ? 1 : 2)
    * Settings.data.scale * (DYN && Settings.data.dyn ? dyn.k : 1);
  if (width !== lastWidth || height !== lastHeight || ratio !== lastRatio) {
    renderer.setDrawingBufferSize(width, height, ratio);
    lastWidth = width; lastHeight = height; lastRatio = ratio;
  }
  view.resize(width, height);
}

// ---------- test zařízení (po klepnutí na údaj o snímcích nebo klávesou F2) ----------
let version='',fps=0,fpsT=0,full=false,frameTimes=[],timing={ms:0,p95:0};
fetch('version.json', { cache: 'no-store' }).then((r) => r.json()).then((v) => { version = v.version; diag.textContent = diagText(); }).catch(() => {});
const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info'), gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'neznámá';
function toggleDiagnostics() {
  full = !full;
  diag.classList.toggle('expanded', full);
  diag.textContent = diagText();
}
diag.addEventListener('click', toggleDiagnostics);
addEventListener('keydown', (e) => { if (e.code === 'F2' && !e.repeat) toggleDiagnostics(); });
function diagText() {
  const head = `Sladké závody ${version}` + (Settings.data.fps || full ? ` · ${fps} sn./s` : '');
  if (!full) return head;
  const pads = Input.pads().map((p) => `  ${p.index}: ${p.id.slice(0, 48)} [${p.mapping || 'nestandardní'}] osy ${p.axes.map((a) => a.toFixed(1)).join(' ')} tl. ${p.buttons.map((b, i) => (b.pressed ? i : '')).filter((x) => x !== '').join('+') || '–'}`);
  return [head, `grafika: ${quality}, ${canvas.width}×${canvas.height} (měřítko ${Math.round(Settings.data.scale * (DYN && Settings.data.dyn ? dyn.k : 1) * 100)} %), ${renderer.info.render.calls} vykreslení, ${renderer.info.render.triangles} trojúhelníků`,
    'výřezy: '+view.rects.length+' · adaptivní detail: '+view.detailLevel+'/2 · snímek: '+timing.ms.toFixed(1)+' ms · p95: '+timing.p95.toFixed(1)+' ms',
    'GPU zdroje: '+renderer.info.memory.geometries+' geometrií, '+renderer.info.memory.textures+' textur (počty, nikoli MB)',
    'podklady: ' + (Assets.missing.length ? 'chybí ' + Assets.missing.join(', ') : 'OK'), 'karta: ' + gpu, 'simulace: ' + Math.round(1 / STEP) + ' kroků/s', 'dotykový displej: ' + (IS_MOBILE ? 'ano' : 'ne'),
    'ovladače: ' + (pads.length ? '\n' + pads.join('\n') : 'žádný (stiskni tlačítko na ovladači)'), 'poslední vstup: ' + Input.last,
    'ovládání: šipky nebo WASD, mezerník drift, E předmět, C pohled dozadu, R návrat na trať, Esc pauza (na ovladači START)'].join('\n');
}

// ---------- hlavní smyčka ----------
let prev = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const elapsed=Math.max(0,(now-prev)/1000),dt=Math.min(.25,elapsed);prev=now;
  // menu a pauza
  for (const { ev, dev } of Input.menu()) {
    if (app.state === 'race') { if (ev === 'pause') openPause(); else if (app.replay) prenos.event(ev); else if(ev==='ok') app.intro=null; }
    else if (menu.id === 'lobby' && lobbyEvent(ev, dev)) { Sound.play('ok'); continue; }
    else if (ev === 'pause' || ev === 'back') { const it = menu.items[menu.items.length - 1]; if (menu.id === 'pause') resume(); else if(menu.id==='results'){ if(!(cup&&!cup.final))openStart(); } else if (it && it.label === 'Zpět') it.act(); }   // v Grand Prix B výsledky nezavře (pohár by se ztratil)
    else { menu.event(ev); Sound.play(ev === 'ok' ? 'ok' : 'move'); }
  }
  // odpojený ovladač hráče závod pozastaví (jednou; po připojení se dá pokračovat)
  if (app.state === 'race' && !app.replay) players.forEach((d, i) => {
    if (Input.connected(d.dev)) lost.delete(i);
    else if (!lost.has(i)) { lost.add(i); openPause(`Ovladač hráče ${i + 1} je odpojený. Po připojení lze pokračovat.`); }
  });
  updateIntro(dt);
  const running = !app.intro && !(app.state==='results' && (cup||arena) && world.race.phase==='done') && app.state !== 'pause' && !app.paused, k = world.karts[0], c = world.ctl[0];
  let fast = false;   // tento snímek se závod dopočítává zrychleně (bez zvuku)
  if (running) {
    view.backs.forEach((b, i) => {
      const ci = world.ctl[i], live = app.state === 'race' && !world.auto[i] && !world.replay;
      if (live) Input.read(players[i] ? players[i].dev : 'any', ci);
      view.backs[i] = live && !!ci.back;
    });
    for (let i = loop.advance(world.arena?.slow>0?dt*.46:dt*prenos.speed); i > 0; i--) { if (FREE && AUTO) autoDrive(k, world.track, c, world.T, world.props); world.step(); world.trial?.step(); }   // jezdec řídí v každém kroku, jízda pak nezávisí na sn./s
    // po dojetí hráče se za chvíli ukážou výsledky; tabulka se doplňuje, jak dojíždějí ostatní
    const R = world.race;
    if (R && R.info.slice(0, Math.max(1, world.humans)).every((r) => r.fin)) {
      if (finT < 0){
        finT=R.t; endHold=world.arena?.slow>0?.55:0;
        if(!arena && !AUTO && !app.replay && !ARGS.has('dev')){
          const before=records.completed;
          award=records.finish(last.cfg,R.info);
          if(world.trial){
            const k=world.karts[0],res=world.trial.finish(),medal=res.medal>world.trial.before?'Nová medaile: '+MEDALS[res.medal-1].name:'';
            award=[medal,trials.save(last.cfg,world.track.len,res,world.trial.run,k.look,k.car,Date.now()),award].filter(Boolean).join(' · ');
          }
          const gift=rewards.find(r=>r.tracks>before && r.tracks<=records.completed);
          if(gift)award=[award,'Odemčeno: '+gift.name].filter(Boolean).join(' · ');
        }
        world.trial?.finish();
      }
      // všichni hráči jsou v cíli: po chvíli se ukážou výsledky (i v Grand Prix) a zbytek závodu se dopočítá zrychlenou simulací
      // (nejdéle 25 ms na snímek). Dopočítávání není vidět: výsledky zakrývají trať a stupně vítězů se ukážou až s konečným pořadím.
      if(endHold>0)endHold=Math.max(0,endHold-dt);
      else if (app.state === 'race' && (arena||R.t-finT>1.5)) openResults();
      if (app.state === 'results' && R.phase !== 'done') {
        fast = true; catchUp(25);
        if (menu.id === 'results') menu.extra.innerHTML = resultsTable();
      }
      if (cup && !cup.scored && R.phase === 'done' && menu.id === 'results') openResults();   // pohár: po dojetí všech aut body a celkové pořadí
    }
  }
  // pozastavený závod (i s otevřeným nastavením) si nechá svou hudbu
  if (!menu.isOpen || menu.id === 'pause') app.held = menu.isOpen; else if (menu.id !== 'settings' && !CATS.some((q) => q[2] === menu.id)) app.held = false;
  Sound.frame(running && !menu.isOpen && !fast, !menu.isOpen ? 'zavod' : app.held ? (menu.id === 'sound' ? 'zavod' : 'pauza') : 'menu');
  if(Settings.data.rumble && running && !menu.isOpen && !fast && !AUTO && !app.replay && document.hasFocus())
    rumble.frame(Input.pads(),players,Input.last,world,now);
  else rumble.stop();
  view.actionCam=Settings.data.actionCam;
  view.show = stageInfo();
  prepareFrame();
  view.frame(loop.alpha, running ? dt * prenos.speed : 0, Settings.data.ambientFx);
  hud.frame(menu.isOpen || !!app.intro); prenos.frame(menu.isOpen);
  const adaptive=DYN&&Settings.data.dyn;
  if(!adaptive&&(view.detailLevel!==0||dyn.k!==1)){view.detailLevel=detail.update(0,.5,false);dyn.k=1;dyn.good=0;dyn.hold=0;}
  if(document.hidden||elapsed>2){frameTimes=[];fpsT=0;}
  else if(elapsed>0){frameTimes.push(elapsed*1000);fpsT+=elapsed;}
  if(fpsT>=.5){
    timing=frameSummary(frameTimes);fps=timing.fps;
    // Menu a pauza nemají snižovat kvalitu následujícího závodu.
    if(adaptive&&running&&!view.show&&!fast&&app.state==='race'){
      view.detailLevel=detail.update(fps,fpsT);
      dyn.update(fps,fpsT);
    }
    frameTimes=[];fpsT=0;diag.textContent=diagText();
  }
  if (devTick) devTick();
}
msg.style.display = 'none'; app.ready = true;
requestAnimationFrame(frame);
