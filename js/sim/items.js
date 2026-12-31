// ---------- Předměty (power-upy): krabice, držený předmět, použití, pasti a střely, zásah ----------
// Návrh v docs/NAVRH.md (oddíl 5). První sada má čtyři předměty, po jednom z každé role:
//   bonbón (zrychlení), šlehačka (past položená za auto), klubíčko (střela vpřed, při pohledu dozadu vzad; drží se
//   silnice a zatáčí za nejbližším autem před sebou), lízátkový štít (v ruce sám zachytí jeden zásah; po použití
//   chrání a prvního soupeře, kterého se auto dotkne, roztočí).
// Auto drží jeden předmět (kart.item = index do ITEM, 0 = nic). Po sebrání krabice se předmět chvíli losuje (itemT).
// Zásah auto na chvíli roztočí (spinT: neřídí a nepřidává) a pak je krátce nezranitelné (safeT).
// Rybičky leží na trati v řadách; každá přidá 1 % nejvyšší rychlosti (nejvýš FISH_MAX), zásah nebo návrat na trať
// tři sebere. Těsně před cílem posledního kola už auto zasáhnout nejde (nedalo by se bránit ani dohnat).
// Vše je deterministické: náhoda jde ze semínka závodu, takže předměty fungují i v záznamu.
import { mulberry32, clamp, lerp, angDiff } from '../core/util.js';
import { trackOf } from './cesty.js';
import { SURF } from './tune.js';

export const ITEM = [null,
  { id: 'bonbon', name: 'bonbón', w: [2, 6], hint: 'zrychlení' },            // w = váha při losování: [v čele, daleko vzadu]
  { id: 'slehacka', name: 'šlehačka', w: [4, 1], hint: 'past za auto' },
  { id: 'klubicko', name: 'klubíčko', w: [1.5, 4], hint: 'samo najde nejbližší auto vpředu' },
  { id: 'stit', name: 'lízátkový štít', w: [4, 1.5], hint: 'chrání i v ruce · po použití zrychlí a srazí soupeře dotykem' },
  { id:'magnet', name:'magnet', w:[1.5,2], hint:'táhne k autu vpředu, sbírá rybičky a krabice' },
  { id:'trojka', name:'trojité turbo', w:[.7,4], hint:'tři samostatná zrychlení' },
  { id:'vlna', name:'cukrová vlna', w:[1.7,2], hint:'odstraní pasti a zasáhne soupeře v okolí' },
  { id:'gumy', name:'želé gumy', w:[1.5,2.4], hint:'plná rychlost i mimo silnici' },
  { id:'sirup', name:'sirupový déšť', w:[-2.6,2.6], hint:'zpomalí všechna auta vpředu' }   // záporná váha: v čele a kousek za ním nepadá
];
export const FREQ = [0, 8, 2, 0.7];   // doba obnovy krabice (s) podle nastavení četnosti: vypnuto, málo, běžně, hodně
export const ROLL = 1, BOOST = 2.2, SHIELD = 8, SPIN = 1, SAFE = 2;   // losování, zrychlení bonbónem, štít, roztočení, nezranitelnost po něm (s)
export const FISH_FADE = 10;   // sebrané rybičky časem mizí: jedna za tolik sekund (je důvod sbírat je pořád)
export const FISH_MAX = 10, FISH_BACK = 8, FINISH_SAFE = 60;   // nejvíc rybiček, obnova rybičky (s), chráněný úsek před cílem (m)
const GAP = 120;          // odstup od prvního (m), od kterého se losuje jako „daleko vzadu“
const BOX_R = 1.7, PUD_R = 2, BALL_R = 1.7, PUD_LIFE = 40, BALL_LIFE = 10, MAX_ENTS = 40;
const BALL_TURN = 2.6, BALL_SEE = 70, BALL_CONE = 1.1, RAM_R = 2.9;   // klubíčko: zatáčení (rad/s), dohled (m), úhel hledání (rad); dosah nárazu štítem (m)
const Q = {}, A0 = {}, A1 = {};
export const PULL_SEE = 40, PULL_NEAR = 8, SLING = 1, PULL_GAIN = 1.1, PULL_DRAG = 0.92;   // magnet: dosah a odstup, při kterém tah končí zrychlením kolem auta (m), jeho doba (s), násobek nejvyšší rychlosti taženého a přitaženého auta
export const SYRUP = 3, SYRUP_DRAG = 0.8, CHARGE = 0.9;   // sirupový déšť: doba (s) a násobek nejvyšší rychlosti; zrychlení při použití štítu (s)

// g = 0 v čele … 1 daleko vzadu; r = náhodné číslo 0–1
const odds = (i, g) => Math.max(0, lerp(ITEM[i].w[0], ITEM[i].w[1], g));
export function pickItem(r, g) {
  let sum = 0; for (let i = 1; i < ITEM.length; i++) sum += odds(i, g);
  let x = r * sum;
  for (let i = 1; i < ITEM.length; i++) { const w = odds(i, g); x -= w; if (w > 0 && x < 0) return i; }
  return 1;
}

// auto, ke kterému magnet táhne: nejbližší před autem; štít (i lízátko v ruce) tahu brání
export function pullTarget(k, karts) {
  let aim = null, best = PULL_SEE;
  for (const o of karts) {
    if (o === k || o.id === k.slung || o.resT > 0 || o.safeT > 0 || o.shield > 0 || o.item === 4 || Math.abs(o.y - k.y) > 4) continue;
    const dx = o.x - k.x, dz = o.z - k.z, d = Math.hypot(dx, dz);
    if (d < best && Math.abs(angDiff(k.yaw, Math.atan2(dx, dz))) < 0.9) { best = d; aim = o; }
  }
  return aim;
}

// auto, na které klubíčko právě míří: nejbližší ve směru letu, nebo null
export function ballTarget(e, karts) {
  let aim = null, best = BALL_SEE; const ang = Math.atan2(e.vx, e.vz);
  for (const o of karts) {
    if (o.id === e.owner || o.resT > 0 || o.safeT > 0 || Math.abs(o.y - e.y) > 3) continue;
    const dx = o.x - e.x, dz = o.z - e.z, d = Math.hypot(dx, dz);
    if (d < best && Math.abs(angDiff(ang, Math.atan2(dx, dz))) < BALL_CONE) { best = d; aim = o; }
  }
  return aim;
}

export class Items {
  // objects = objekty z dat trati; řada krabic: { t: 'items', s, n } (n krabic napříč hlavní tratí, výchozí 4),
  // řada rybiček za sebou: { t: 'fish', s, d, n, gap } (n rybiček po gap metrech, výchozí 5 po 4 m).
  // freq = četnost předmětů 0–3, fish = rybičky zapnuté
  constructor(track, objects, freq = 0, seed = 1, fish = false) {
    this.track = track; this.respawn = FREQ[freq] || 0; this.on = this.respawn > 0; this.rnd = mulberry32(seed * 31 + 7);
    this.boxes = []; this.ents = []; this.fish = []; this.nextId = 1; this.stat = { picked: 0, used: 0, hits: 0, blocked: 0, fish: 0 };
    const A = {};
    // rib = jméno souběžné cesty, h = výška nad pásem, dh = její přírůstek na rybku (stopa skoku přes propast)
    if (fish) for (const o of objects || []) if (o.t === 'fish') { const tr = trackOf(track, o), r = o.rib ? tr.branches.find((b) => b.name === o.rib) : tr.main; for (let i = 0; i < (o.n || 5); i++) { r.at(o.s + i * (o.gap || 4), o.d || 0, A); this.fish.push({ way: o.way, x: A.x, y: A.y + (o.h || 0) + i * (o.dh || 0), z: A.z, t: 0 }); } }
    this.live = this.on || this.fish.length > 0;
    if (!this.on) return;
    for (const o of objects || []) {
      if (o.t !== 'items') continue;
      const m = trackOf(track, o).main, n = o.n || 4, hw = m.hw[m.index(o.s)] - 2.2;
      for (let i = 0; i < n; i++) { m.at(o.s, n > 1 ? lerp(-hw, hw, i / (n - 1)) : 0, A); this.boxes.push({ way: o.way, x: A.x, y: A.y, z: A.z, t: 0 }); }
    }
  }

  // zásah auta pastí nebo střelou; vrací true, když auto roztočil. race = závod (kvůli ochraně před cílem)
  hit(k, race) {
    if (k.safeT > 0) return false;
    if (race) { const left = race.laps * this.track.len - k.dist; if (left > 0 && left < FINISH_SAFE) return false; }
    if (k.shield > 0) { k.shield = 0; k.safeT = 0.6; this.stat.blocked++; return false; }
    if (k.item === 4) { k.item = 0; k.safeT = 0.6; k.blockT = 0.6; this.stat.blocked++; return false; }   // lízátko v ruce zásah zachytí samo
    const T = race?.world?.T, keep = T?.sport ? .55 : .4;
    k.spinT = T?.spinDuration || SPIN; k.safeT = k.spinT + SAFE;
    k.vx *= keep; k.vz *= keep; k.boostT = 0; k.drift = 0; k.charge = 0; k.hits = (k.hits || 0) + 1; this.stat.hits++; k.fish = Math.max(0, k.fish - 3);
    return true;
  }

  // použití drženého předmětu; back = hráč se dívá dozadu (klubíčko letí vzad)
  use(k, back, world) {
    const it = k.item, fx = Math.sin(k.yaw), fz = Math.cos(k.yaw); if (!it) return;
    if (it === 9 && !world.karts.some((o) => o.dist > k.dist)) return;   // v čele není koho zpomalit, sirup zůstane v ruce
    k.item = 0; if (it !== 6 || !(k.charges > 0 && k.charges < 3)) this.stat.used++;   // trojka se počítá jednou, ne za každý náboj
    if (it === 1) k.boostT = Math.max(k.boostT, BOOST);
    else if (it === 4) { k.shield = SHIELD; k.boostT = Math.max(k.boostT, CHARGE); }
    else if (it === 5) { k.magnetT=10; k.slung=-1; }
    else if (it === 6) {
      k.boostT=Math.min(Math.max(k.boostT,0)+1.35,3.2);   // náboje se sčítají: rychlé mačkání nic nepromrhá
      k.charges=(k.charges||3)-1;
      if(k.charges>0){k.item=6;k.itemAge=0;}
    } else if (it === 7) {
      k.waveT=.48;
      const close=o=>Math.abs(k.y-o.y)<3 && Math.hypot(o.x-k.x,o.z-k.z)<12;
      this.ents=this.ents.filter(e=>!close(e));
      for(const o of world.karts)if(o!==k && o.resT<=0 && close(o))this.hit(o,world.race);
    }
    else if (it === 8) k.gripT=8;
    else if (it === 9) this.rain(k, world);
    else {
      const dir = it === 3 && !back ? 1 : -1, sp = Math.hypot(k.vx, k.vz), v = it === 2 ? 0 : dir > 0 ? Math.max(32, sp + 14) : 22;
      const trk = k.trk, e = { id: this.nextId++, trk, s: NaN, d: 0, type: it === 2 ? 'pud' : 'ball', x: k.x + fx * dir * 2.6, y: k.y, z: k.z + fz * dir * 2.6, vx: fx * dir * v, vz: fz * dir * v, sp: v, life: it === 2 ? PUD_LIFE : BALL_LIFE, owner: k.id, arm: 0.6, bounces: 0 };
      (trk || this.track).ground(e.x, e.y + 1, e.z, 0, Q); if (Q.y > e.y - 1.5) e.y = Q.y;
      if (it === 2 && Q.rib === 0) { e.s = Q.s; e.d = Q.d; }   // poloha pasti na hlavní trati (počítačoví jezdci ji objíždějí)
      this.ents.push(e);
      if (this.ents.length > MAX_ENTS) this.ents.splice(this.ents.findIndex((x) => x.type === 'pud'), 1);   // nejstarší past zmizí
    }
  }

  // sirupový déšť: všechna auta vpředu na chvíli zpomalí; štít nebo lízátko v ruce sirup zachytí
  rain(k, world) {
    for (const o of world.karts) {
      if (!(o.dist > k.dist) || o.resT > 0 || o.safeT > 0) continue;
      if (world.race) { const left = world.race.laps * this.track.len - o.dist; if (left < FINISH_SAFE) continue; }
      if (o.shield > 0 || o.item === 4) { if (o.shield > 0) o.shield = 0; else { o.item = 0; o.blockT = 0.6; } o.safeT = 0.6; this.stat.blocked++; continue; }
      o.syrupT = SYRUP; this.stat.rained = (this.stat.rained || 0) + 1;
    }
  }

  step(world, dt) {
    if (!this.live) return;
    const K = world.karts, T = world.T, lake = this.track.lakeY;
    let lead = -1e9; for (const k of K) lead = Math.max(lead, k.dist);
    for (const b of this.boxes) if (b.t > 0) b.t -= dt;
    for (const f of this.fish) if (f.t > 0) f.t -= dt;
    for (let i = 0; i < K.length; i++) {
      const k = K[i], c = world.ctl[i];
      if (k.spinT > 0) k.spinT -= dt; if (k.safeT > 0) k.safeT -= dt; if (k.shield > 0) k.shield -= dt;
      if(k.waveT>0)k.waveT-=dt;
      if(k.gripT>0)k.gripT-=dt;
      if(k.magnetT>0)k.magnetT-=dt;
      if(k.syrupT>0)k.syrupT-=dt;
      k.pull=k.syrupT>0?SYRUP_DRAG:1;k.pullId=-1;
      if (k.itemT > 0 && (k.itemT -= dt) <= 0) { k.item = pickItem(this.rnd(), clamp((lead - k.dist) / GAP, 0, 1)); k.itemAge = 0; }
      if (k.fish > 0) { k.fishT = (k.fishT || 0) + dt; if (k.fishT >= FISH_FADE) { k.fish--; k.fishT = 0; } } else k.fishT = 0;
      if (k.resT > 0) continue;
      if (k.fish < FISH_MAX) for (const f of this.fish) {
        if (f.t > 0 || Math.abs(f.y - k.y) > 2 || Math.hypot(f.x - k.x, f.z - k.z) > (k.magnetT>0?10:1.6)) continue;
        f.t = FISH_BACK; k.fish++; this.stat.fish++; if (k.fish >= FISH_MAX) break;
      }
      // krabice: sebere ji auto, které nic nedrží ani nelosuje
      if (!k.item && !(k.itemT > 0)) for (const b of this.boxes) {
        if (b.t > 0 || Math.abs(b.y - k.y) > 2 || Math.hypot(b.x - k.x, b.z - k.z) > (k.magnetT>0?10:BOX_R)) continue;
        b.t = this.respawn; k.itemT = ROLL; this.stat.picked++; break;
      }
      // použití: hráč stiskem (ne držením), počítač podle pravidel
      const want = world.auto[i] ? aiUse(world, this, i, dt) : !!c.item && !k.useHeld;
      k.useHeld = !!c.item;
      if (want && k.item && !(k.spinT > 0)) this.use(k, !world.auto[i] && !!c.back,world);
    }
    // magnet: táhne k autu vpředu a to trochu brzdí
    for (const k of K) if (k.magnetT > 0 && !(k.resT > 0) && !(k.spinT > 0)) { const o = pullTarget(k, K); if (!o) continue;
      if (Math.hypot(o.x - k.x, o.z - k.z) < PULL_NEAR) { k.slung = o.id; k.boostT = Math.max(k.boostT, SLING); continue; }   // dotažené auto: vystřelení kolem něj a tah k dalšímu
      k.pull *= PULL_GAIN; k.pullId = o.id; o.pull = Math.min(o.pull, PULL_DRAG);
    }
    // aktivní štít: první soupeř, kterého se auto dotkne, se roztočí a štít tím končí
    for (const k of K) {
      if (k.blockT > 0) k.blockT -= dt;
      if (!(k.shield > 0) || k.resT > 0) continue;
      for (const o of K) {
        if (o === k || o.resT > 0 || o.safeT > 0 || o.shield > 0 || Math.abs(o.y - k.y) > 1.5 || Math.hypot(o.x - k.x, o.z - k.z) > RAM_R) continue;
        if (this.hit(o, world.race)) { k.shield = 0; k.safeT = Math.max(k.safeT, 0.6); this.stat.rams = (this.stat.rams || 0) + 1; break; }
      }
    }
    // pasti a střely
    for (let n = this.ents.length - 1; n >= 0; n--) {
      const e = this.ents[n], track = e.trk || this.track; e.life -= dt; if (e.arm > 0) e.arm -= dt;
      let gone = e.life <= 0;
      if (!gone && e.type === 'ball') {
        // cíl: nejbližší auto ve směru letu; bez cíle se klubíčko drží středu hlavní trati
        let tx = 0, tz = 0; const ang = Math.atan2(e.vx, e.vz), aim = ballTarget(e, K);
        if (aim) { tx = aim.x - e.x; tz = aim.z - e.z; }
        else {
          track.ground(e.x, e.y + 0.8, e.z, 0, Q);
          if (Q.rib === 0) { const m = track.main, s0 = Q.s; m.at(s0 + 1, 0, A1); m.at(s0, 0, A0); const sg = ((A1.x - A0.x) * e.vx + (A1.z - A0.z) * e.vz) >= 0 ? 1 : -1; m.at(s0 + sg * 14, 0, A1); tx = A1.x - e.x; tz = A1.z - e.z; }
        }
        if (tx || tz) { const a = ang + clamp(angDiff(ang, Math.atan2(tx, tz)), -BALL_TURN * dt, BALL_TURN * dt); e.vx = Math.sin(a) * e.sp; e.vz = Math.cos(a) * e.sp; }
        e.x += e.vx * dt; e.z += e.vz * dt;
        if (track.walls(e, T) > 0) { e.bounces++; const l = Math.hypot(e.vx, e.vz) || 1; e.vx *= e.sp / l; e.vz *= e.sp / l; }   // odraz bez ztráty rychlosti
        track.ground(e.x, e.y + 0.8, e.z, 0, Q);
        if (Q.y < e.y - 1.2 || (lake !== null && Q.y < lake) || e.bounces > 5) gone = true; else e.y = Q.y;   // spadlo z okraje, do jezera, nebo se dokutálelo
      }
      if (!gone) for (const k of K) {
        if (k.resT > 0 || (e.arm > 0 && k.id === e.owner) || Math.abs(k.y - e.y) > 1.5) continue;
        if (Math.hypot(k.x - e.x, k.z - e.z) < (e.type === 'pud' ? PUD_R : BALL_R)) { this.hit(k, world.race); gone = true; break; }
      }
      if (gone) this.ents.splice(n, 1);
    }
  }
}

// Počítačový jezdec: zrychlení na rovném úseku hlavní trati, past když je někdo těsně za ním, střelu když má cíl
// před sebou, štít když hrozí zásah. Slabší jezdec čeká déle; po delší době předmět použije i bez důvodu.
const bad = (s) => SURF[s].grip < 0.8 || SURF[s].speed < 0.9;
function aiUse(world, items, i, dt) {
  const K = world.karts, k = K[i], D = world.ai[i];
  if (!k.item) return false;
  k.itemAge = (k.itemAge || 0) + dt;
  if (k.itemAge < lerp(2.5, 0.7, D.skill)-D.expert*.42) return false;
  const calm = k.ground && !k.drift && Math.abs(k.steer) < 0.25;
  if(k.item===5)return !(k.magnetT>0)&&(!!pullTarget(k,K)||k.itemAge>6);
  if(k.item===9)return K.some(o=>o!==k&&!(o.resT>0)&&!(o.safeT>0)&&o.dist>k.dist+5);
  if(k.item===8){   // želé gumy: když je pod autem nebo do 40 m před ním kluzký nebo pomalý povrch
    if(k.gripT>0)return false;
    if(bad(k.surf))return true;
    const fx=Math.sin(k.yaw),fz=Math.cos(k.yaw);
    for(let d=10;d<=40;d+=10){items.track.ground(k.x+fx*d,k.y+3,k.z+fz*d,0,Q);if(Q.rib>=0&&bad(Q.surf))return true;}
    return k.itemAge>20;
  }
  if(k.item===7){   // vlna: soupeř bez ochrany na dosah, nebo obrana před střelou či pastí
    const near=o=>Math.abs(o.y-k.y)<3&&Math.hypot(o.x-k.x,o.z-k.z)<11;
    if(K.some(o=>o!==k&&!(o.resT>0)&&!(o.safeT>0)&&!(o.shield>0)&&o.item!==4&&near(o)))return true;
    if(items.ents.some(e=>(e.type==='ball'&&e.owner!==k.id&&near(e))||(e.type==='pud'&&near(e)&&Math.abs(angDiff(k.yaw,Math.atan2(e.x-k.x,e.z-k.z)))<.5)))return true;
    return k.itemAge>25;
  }
  if (k.item === 1 || k.item===6) return calm && k.rib === 0 && k.boostT <= 0;
  if (k.item === 2) { for (const o of K) { const d = k.dist - o.dist; if (o !== k && d > 3 && d < 14) return true; } return k.itemAge > 12; }
  if (k.item === 3) {
    for (const o of K) {
      const d = o.dist - k.dist; if (o === k || d < 6 || d > 45 || Math.abs(o.y - k.y) > 2 || o.resT > 0) continue;
      if (Math.abs(angDiff(k.yaw, Math.atan2(o.x - k.x, o.z - k.z))) < 0.5) return true;
    }
    return k.itemAge > 15 && calm;
  }
  // štít: v ruce chrání sám, proto ho jezdec použije hlavně k nárazu – když je soupeř na dosah
  for (const o of K) if (o !== k && !(o.resT > 0) && Math.abs(o.y - k.y) < 1.5 && Math.hypot(o.x - k.x, o.z - k.z) < 7) return true;
  return k.itemAge > 14;
}
