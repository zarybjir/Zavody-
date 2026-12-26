// ---------- Počítačoví jezdci ----------
// autoDrive: základní jízda (střed trati, zpomalení před zatáčkou, objíždění objektů) – používají ji testy a předváděcí
// jízda. aiDrive: soupeř v závodě – navíc vlastní stopa, objíždění aut, zkratky, obtížnost a dohánění.
// Vše je deterministické: náhoda jde ze semínka jezdce.
import { angDiff, clamp, lerp, mulberry32 } from '../core/util.js';
import { TUNE, SURF } from './tune.js';
import { turnRate, driftRate } from './kart.js';
import { sugarLane, atGate } from './cukrovar.js';
import { bayLane } from './velryba.js';
import { songLane } from './symfonie.js';
import { laneAim } from './pruhy.js';
import {orlojBranchAllowed,mechanismState,pressHeads,PRESS_SOLID} from './orloj.js';

const A = {}, B = {}, G = {};
const DRIFT_V = 1.45;  // nejvyšší rychlost, ve které jezdec zatáčku smykem ještě jede (násobek rychlosti dětské třídy); rychlejší přibrzdí
const FADE_K = 0.8;   // rezerva jezdce v zatáčkách, kde zatáčení slábne (šířku trati tam plně nevyužije)

// boční poloha, kterou má auto mířit, aby minulo objekty (a volitelně auta) před sebou; vrací [odchylka, vzdálenost překážky]
// ents = pasti na trati (items.js), see = podíl pastí, kterých si jezdec všimne (podle obtížnosti)
export function dodge(k, track, T, props, karts, look, aim, ents, see = 1, machine = null, time = 0) {
  const m = track.main; let best = 1e9, out = aim;
  const test = (s, d, r) => {
    let ds = s - k.prog; if (m.closed) { if (ds < -m.len / 2) ds += m.len; else if (ds > m.len / 2) ds -= m.len; }
    if (ds < 0.5 || ds > look + 15 || ds >= best) return;
    const need = r + T.radius + 0.9;
    if (Math.abs(d - lerp(k.d, aim, clamp(ds / look, 0, 1))) >= need) return;
    const i = m.index(s), room = m.hw[i] - T.radius - (m.drop[i] ? 3.5 : 0.6); let side = k.d >= d ? 1 : -1;   // u srázu se drží dál od hrany
    if (Math.abs(d + side * (need + 0.4)) > room) side = -side;
    best = ds; out = clamp(d + side * (need + 0.4), -room, room);
  };
  if (props) for (const p of props.list) if (p.s === p.s && (p.way === undefined || p.way === track.way) && !(p.own && !p.path && karts)) test(p.s, p.d, p.r);   // odstrčený objekt (NaN) se neřeší; mezi sloupky bran si soupeř vybírá pruh (sugarLane), hýbe se jim jen asistence
  // past: každý jezdec si jí buď všimne, nebo ne (stálé rozhodnutí podle čísla pasti a auta); vlastní čerstvě položenou neřeší
  if (ents) for (const e of ents) if (e.s === e.s && !(e.trk && e.trk.way !== track.way) && !(e.arm > 0 && e.owner === k.id) && (e.type === 'wall' || ((Math.imul(e.id, 2654435761) + Math.imul(k.id + 1, 40503)) >>> 0) % 1000 < see * 1000)) test(e.s, e.d, e.r || 0.9);   // zeď vidí každý
  // lis orloje: deska, která bude při příjezdu dole nebo právě sjíždí, je překážka na své polovině vozovky
  if (machine) for (const z of machine.zones) if (z.kind === 'press' && z.ribbon === m) {
    const v = Math.max(8, Math.hypot(k.vx, k.vz));
    for (const sh of pressHeads(z)) {
      let ds = sh - k.prog; if (m.closed) { if (ds < -m.len / 2) ds += m.len; else if (ds > m.len / 2) ds -= m.len; }
      if (ds < -4 || ds > look + 15) continue;
      const st = mechanismState(z, time + Math.max(0, ds) / v, machine.period), now = mechanismState(z, time, machine.period);
      for (const S of [st, now]) if (S.amount > PRESS_SOLID * 0.5 || S.warning) { const hw = m.hw[m.index(sh)]; test(sh, S.side * (hw + 3) / 2, (hw - 3) / 2 + 0.6); }
    }
  }
  if (karts) for (const o of karts) if (o !== k && o.rib === 0 && !(o.trk && o.trk.way !== track.way) && o.resT <= 0 && Math.hypot(o.vx, o.vz) < Math.hypot(k.vx, k.vz) - 1) test(o.prog, o.d, T.kartR || T.radius);
  return [out, best];
}

// ---------- trasa jezdce: hlavní trať, nebo odbočka a za jejím koncem dál hlavní trať ----------
// poloha na odbočce (m od jejího začátku; záporná = auto je ještě před ní) podle polohy auta na hlavní trati
function along(track, br, prog) {
  let rel = prog - br.ms0; if (rel < -track.len / 2) rel += track.len; else if (rel > track.len / 2) rel -= track.len;
  return rel / (br.ms1 - br.ms0) * br.len;
}
// bod trasy ve vzdálenosti s (po odbočce br od jejího začátku, bez odbočky po hlavní trati) a boční odchylce d
function pathAt(track, br, s, d, out) {
  if (!br) return track.main.at(s, d, out);
  return s < br.len ? br.at(Math.max(0, s), d, out) : track.main.at(br.ms1 + (s - br.len), d, out);
}
let GRIP_FLOOR = 0;   // želé gumy: jezdec počítá s plnou přilnavostí i na kluzkém povrchu
function pathGrip(track, br, s) {
  const r = br && s < br.len ? br : track.main, ss = r === br ? Math.max(0, s) : br ? br.ms1 + (s - br.len) : s;
  return Math.max(GRIP_FLOOR, SURF[r.surf[r.index(ss)]].grip);
}
// sráz bez okraje: úsek bez obrubníku i zdi, vedle kterého není terén (most, lávka, římsa, násep); mezera pro skok ne
const bare = (r, i) => !r.eL[i] && !r.eR[i] && (r.bridge[i] || r.drop[i]) && !r.gap[i];
const NARROW = 10;   // úzká cesta: polovina šířky menší než tolik metrů
const CARE = 0.85;   // na úzké cestě nad srázem jede jezdec nejvýš na tuto část přilnavosti (na šířku trati nespoléhá)
// úzká cesta nad srázem bez okraje; na kluzkém povrchu (poleva) jezdec zpomaluje už kvůli přilnavosti (pathGrip)
function pathRisky(track, br, s) {
  const r = br && s < br.len ? br : track.main, ss = r === br ? Math.max(0, s) : br ? br.ms1 + (s - br.len) : s, i = r.index(ss);
  return bare(r, i) && r.hw[i] < NARROW && Math.max(GRIP_FLOOR, SURF[r.surf[i]].grip) >= 0.5;
}

// rychlost, kterou snesou zatáčky v brzdné vzdálenosti, přepočtená na teď; grip = jak blízko k mezi jezdec jede;
// base = poloha auta na trase (viz pathAt); care = na úzké cestě nad srázem jet opatrně (soupeři v závodě)
function cornerSpeed(track, br, base, T, sp, grip, drift = 0, care = false) {
  let allow = 1e9;
  for (let ds = 4, reach = sp * sp / (2 * T.brake) + 20; ds < reach; ds += 6) {
    const y0 = pathAt(track, br, base + ds - 5, 0, A).yaw, y1 = pathAt(track, br, base + ds + 5, 0, A).yaw, curv = Math.abs(angDiff(y0, y1)) / 10;
    // šířka trati dovolí širší stopu, než je poloměr středu; na kluzkém povrchu auto zatáčku tak rychle neprojede
    // na úzké cestě nad srázem jede jezdec s rezervou: šířku nevyužije, smyk nejede a zatáčku nedobrzďuje až v ní
    const ex = care && pathRisky(track, br, base + ds), g = ex ? Math.min(grip, CARE) : grip;
    let vc = 1e9;
    if (curv > 1e-3) {
      vc = g * T.turnHigh / curv;
      if (vc > T.vMax) {   // nad rychlostí dětské třídy zatáčení slábne; jezdec, který umí smyk, zatáčku projede rychleji
        vc = Math.pow(g * FADE_K * T.turnHigh * Math.pow(T.vMax, T.turnFade) / curv, 1 / (1 + T.turnFade));
        if (drift > 0 && !ex) vc = Math.max(vc, clamp(T.vMax * Math.pow(drift * T.driftMax / (curv * T.vMax), 1 / (1 + T.driftFade)), T.vMax, T.vMax * DRIFT_V));
      }
      vc *= Math.sqrt(pathGrip(track, br, base + ds));
    }
    allow = Math.min(allow, Math.sqrt(vc * vc + 1.4 * T.brake * (ex ? ds - 2 : ds)));
  }
  return allow;
}

export function autoDrive(k, track, c, T = TUNE, props = null) {
  const m = track.main, sp = Math.hypot(k.vx, k.vz);
  let look = 8 + sp * 0.55, aim = 0;
  if (props) { const [d, near] = dodge(k, track, T, props, null, look, 0); aim = d; if (near < 1e9) look = clamp(near, 6, look); }
  m.at(k.prog + look, aim, A);
  const err = angDiff(k.yaw, Math.atan2(A.x - k.x, A.z - k.z));
  c.steer = clamp(-err * 2.2 * T.turnHigh / Math.min(T.turnHigh, turnRate(T, sp)), -1, 1);
  const allow = cornerSpeed(track, null, k.prog, T, sp, 1.35);
  const slow = sp > allow || (sp > 16 && Math.abs(err) > 0.7);
  c.gas = slow || sp > allow - 1.5 ? 0 : 1; c.brake = sp > allow ? 1 : 0; c.drift = false; c.rescue = false;
  return c;
}

// ---------- soupeř v závodě ----------
// obtížnost z nastavení → skill; jednotliví soupeři se kolem ní rozloží (viz World)
export const SKILL = { lehka: 0.25, stredni: 0.55, tezka: 1 };
// skill 0–1: rychlost v zatáčkách, maximální rychlost, ochota jet zkratkou. lane = oblíbená boční poloha.
export function makeDriver(seed, skill) {
  const rnd = mulberry32(seed);
  // only = jména odboček, které jezdec vždy bere (ostatní nikdy); null = rozhoduje se náhodně podle obtížnosti
  const expert=clamp((skill-.75)*4,0,1);
  return { skill, expert, rnd, lane: (rnd() - 0.5) * 0.7, laneT: 0, branch: null, on: false, decided: -1, only: null, stuckT: 0, offT: 0, top: 0.84 + 0.16 * skill + .095*expert,
    // smyk: drift = směr právě jetého smyku, driftK = jak moc jezdec smyku věří (0 = nedriftuje; slabší jezdci jen brzdí)
    drift: 0, driftT: 0, driftK: skill < 0.35 ? 0 : lerp(0.4, 0.62, skill)+.08*expert };
}

export function aiDrive(world, i) {
  GRIP_FLOOR = world.karts[i].gripT > 0 ? 1 : 0;
  const k = world.karts[i], c = world.ctl[i], D = world.ai[i], track = k.trk || world.track, T = world.T, m = track.main, dt = 1 / 120;
  const sp = Math.hypot(k.vx, k.vz);
  // šířka pro volbu stopy: menší z šířky pod autem a v místě, kam jezdec míří (před zúžením se včas zařadí)
  const hw = Math.min(m.hw[m.index(k.prog)], m.hw[m.index(k.prog + 8 + sp * 0.55)], m.hw[m.index(k.prog + 16 + sp * 1.1)]);
  // stopa se pomalu mění, aby jezdci nejezdili v řadě za sebou
  D.laneT -= dt; if (D.laneT <= 0) { D.laneT = 3 + D.rnd() * 5; D.lane = (D.rnd() - 0.5) * 0.9; }
  // u srázu se jezdec drží dál od hrany (a tím i od zrychlovacích pásů, které na ní leží)
  let look = 8 + sp * 0.55, aim = D.lane * Math.max(0, hw - 2); const edge = Math.max(0, hw - (m.drop[m.index(k.prog + look)] ? 4.5 : 2)); aim = clamp(aim, -edge, edge);
  // souběžné cesty: rozhodnutí jednou za kolo kus před odbočkou; riskantní zkratky berou jen zdatnější jezdci (viz ai v datech trati)
  for (const r of track.branches) {
    if(r.link)continue;
    let ds = r.ms0 - k.prog; if (ds < -m.len / 2) ds += m.len; else if (ds > m.len / 2) ds -= m.len;
    const key = Math.floor(k.dist / m.len) * 16 + r.id;
    if (ds > 0 && ds < 30 + sp * 1.5 && D.decided !== key && !D.branch) {
      D.decided = key; D.on = false;
      // na přípravu nájezdu potřebuje místo: odbočku, která začíná hned za koncem té předchozí, v tom kole vynechá
      if (ds > 12 + sp * 0.5 && (D.only ? D.only.includes(r.name) : D.rnd() < lerp(r.ai[0], r.ai[1], D.skill) && orlojBranchAllowed(world.orloj,r,world.time,sp,ds))) D.branch = r;
    }
  }
  if (D.branch && k.trk && !track.branches.includes(D.branch)) D.branch = track.branches.find((r) => r.name === D.branch.name) || null;   // jiná varianta trati; za zavřenou závoru se nejede
  let br = D.branch, sb = 0, narrow = false;
  if (br) {
    sb = along(track, br, k.prog);
    if (k.ground && k.rib === br.id) D.on = true;
    // konec jízdy po odbočce: projel ji, minul její začátek, nebo z ní spadl (návrat na trať, jízda po hlavní trati)
    // nad srázem: ze silnice vedle cesty se na ni nedá vyjet o schod výš ani přejet přes mezeru (nájezd minul nebo z ní
    // sjel), jezdec pak jede dál po silnici, na které je
    const bi = br.index(clamp(sb, 0, br.len)), ex = sb > 15 && sb < br.len - 10 && bare(br, bi) && k.ground && k.rib !== br.id;
    let off = 1e9, nx = 0, ny = 0, nz = 0;
    for (let o = -12; o <= 12; o += ex ? 2 : 6) { br.at(clamp(sb + o, 0, br.len), 0, B); const e = Math.hypot(k.x - B.x, k.z - B.z); if (e < off) { off = e; nx = B.x; ny = B.y; nz = B.z; } }
    let cut = false;
    if (ex) {
      cut = ny - k.y > T.stepUp;
      if (off > br.hw[bi]) for (let f = 0.1; f < 1 && !cut; f += 0.1) { track.ground(lerp(k.x, nx, f), k.y + 0.5, lerp(k.z, nz, f), T.stepUp, G); cut = G.rib < 0 && G.y < Math.min(k.y, ny) - 1; }
    }
    if (sb > br.len + 5 || cut || (sb > 30 && sb < br.len - 10 && k.ground && k.rib !== br.id && off > br.hw[bi] + 8) || (D.on && k.resT > 0)) br = D.branch = null;
  }
  if (br) {
    // úzká cesta bez zábradlí; za mezerou (let a dojezd po hlavní trati) už ne
    narrow = sb < br.len && br.hw[br.index(Math.max(0, sb))] < 4 && !br.gap[br.index(Math.max(0, sb))];
    if (narrow) look = 5 + sp * 0.3;   // na úzké cestě míří blíž před sebe, aby neřezal zatáčky
    pathAt(track, br, sb + look, 0, A);
  }
  else {
    if(D.expert && k.rib===0 && hw>=8){
      // Na výjezdu ze zatáčky hledej další pás. V oblouku mířit na vnitřní stopu.
      const turn=angDiff(m.at(k.prog+look*.5,0,A).yaw,m.at(k.prog+look*1.6,0,B).yaw);
      let line=clamp(-turn*5,-edge*.48,edge*.48);
      let closest=look+22;
      for(const pad of track.pads){
        if(pad.rib!==0 || Math.abs(pad.d)>edge || k.boostT>.6)continue;
        const ds=(pad.s0+2-k.prog+m.len)%m.len;
        if(ds<closest && Math.abs(turn)<.48){closest=ds;line=pad.d;}
      }
      for(const p of world.devices)if(p.kind==='bumper' && Math.hypot(p.x-k.x,p.z-k.z)<38 && line*p.d>0)line=-Math.sign(p.d);   // buben objede druhou stranou
      aim=lerp(aim,line,D.expert);
    }
    let lane = NaN; if (world.sugar) { lane = sugarLane(world.sugar, k, world.time, D.skill); if (lane === lane) aim = clamp(lane, -hw + 2, hw - 2); }
    if (world.bay) { const q = bayLane(world.bay, track, k, world.time, D.skill); if (q === q) aim = q; }
    if (world.song) { const q = songLane(world.song, track, k, world.time, D.skill); if (q === q) aim = q; }
    if (world.lanes) { const q = laneAim(world.lanes, track, k, world.time, D.skill); if (q === q) aim = q; }
    const [d, near] = dodge(k, track, T, world.props, world.karts, look, aim, world.items.ents, lerp(0.45, 0.97, D.skill), world.orloj, world.time); aim = d; if (near < 1e9) look = clamp(near, 6, look);
    if (lane === lane && atGate(world.sugar, k)) aim = lane;   // mezi sloupky už se nikomu nevyhýbá
    if(track.def.spires)for(const o of track.def.spires){
      const ds=o.s-k.prog;
      if(ds>0 && ds<look+16){
        aim=-Math.sign(o.d)*2.5;
        look=Math.min(look,Math.max(7,ds));
        break;
      }
    }
    m.at(k.prog + look, aim, A);
  }
  // řídí se podle směru pohybu, ne podle natočení auta: na kluzkém povrchu se auto veze bokem a mířit jen přídí nestačí
  const to = Math.atan2(A.x - k.x, A.z - k.z), slip = sp > 6 ? clamp(angDiff(k.yaw, Math.atan2(k.vx, k.vz)), -0.5, 0.5) : 0;
  const err = angDiff(k.yaw, to) - slip;
  // ve vyšší rychlosti auto zatáčí slaběji (T.turnFade), jezdec proto točí volantem o to víc
  const turn = Math.min(T.turnHigh, turnRate(T, sp));
  c.steer = clamp(-err * 2.2 * T.turnHigh / turn, -1, 1);
  // na úzké cestě bez zábradlí jede jezdec opatrněji
  const grip = lerp(0.95, 1.5, D.skill)+D.expert*.08;
  // smykem jezdí jen na pevném povrchu hlavní trati, kde je na něj místo (aspoň 16 m šířky, i kus před autem);
  // na souběžných cestách, při nájezdu na ně a před zúžením (ulička, tunel) jen brzdí
  // a ne se zrychlením z mini-turba (to raději ubrzdí)
  // (výjimka: úsek odbočky se svodidly, který to v datech trati povoluje – br.drift = [od, do] v metrech)
  const slide = br && br.drift && k.rib === br.id && sb > br.drift[0] && sb < br.drift[1];
  const canDrift = D.driftK > 0 && (slide || !br && hw >= 8 && k.rib === 0) && (SURF[k.surf].grip >= 0.8 || k.gripT > 0) && !(k.boostT > 0 && !k.drift);
  let allow = cornerSpeed(track, br, br ? sb : k.prog, T, sp, grip, canDrift ? D.driftK : 0, true) * (narrow ? 0.95 : 1);
  if (br && sb < 15 && sp > 6) {   // nájezd na odbočku: auto se musí stihnout stočit do jejího směru, na kluzké pomaleji
    const need = Math.abs(angDiff(Math.atan2(k.vx, k.vz), pathAt(track, br, 12, 0, B).yaw));
    if (need > 0.05) allow = Math.min(allow, grip * turn * Math.max(12, 12 - sb) / need * Math.sqrt(pathGrip(track, br, 12)) * 0.6);
  }
  if (br && br.gap0 >= 0 && sb < br.gap1) {
    // skok: ve vzduchu se brzdit nedá, takže rychlost pro zatáčky za dopadem musí mít jezdec už při odrazu
    const land = cornerSpeed(track, br, br.gap1, T, sp, grip, 0, true);
    allow = Math.min(allow, Math.sqrt(land * land + 1.4 * T.brake * Math.max(0, br.gap0 - sb)));
  }
  const slow = sp > allow || (sp > 16 && Math.abs(err) > 0.7);
  c.gas = slow || sp > allow - 1.5 + D.expert*1.2 ? 0 : 1; c.brake = sp > allow ? 1 : 0; c.drift = false;
  // smyk: zatáčku, na kterou běžné zatáčení v té rychlosti nestačí, projede jezdec smykem (viz T.turnFade)
  const base = br ? sb : k.prog, la = sp * 0.3;
  const bend = angDiff(pathAt(track, br, base + la - 5, 0, B).yaw, pathAt(track, br, base + la + 5, 0, B).yaw) / 10;   // křivost kus před autem, záporná = doprava
  const need = sp * Math.abs(bend), dir = bend < 0 ? 1 : -1;
  if (D.drift) {
    D.driftT += dt;
    const e = -err * D.drift;   // kladné = auto se má stáčet víc ve směru smyku
    // konec: auto je stočené víc, než zatáčka žádá, zatáčka povolila, nebo se láme na druhou stranu
    const over = e < -0.3 || (need < 0.35 && e < 0.12) || (dir !== D.drift && need > 0.4);
    if (!canDrift || !k.ground || (D.driftT > 0.3 && k.drift !== D.drift) || over) D.drift = 0;
    else {
      const limit = Math.max(T.driftMin + 0.001, driftRate(T, sp, c.brake));
      const w = clamp(need + e * 2.5, T.driftMin, limit);
      c.drift = true; c.steer = D.drift * ((w - T.driftMin) / (limit - T.driftMin) * 2 - 1);
    }
  } else if (canDrift && k.ground && sp > T.driftMinSpeed + 4 && need > 0.5 && need > turn * 0.85 && -err * dir > 0.05) {
    // začátek: volant naplno do zatáčky; smyk se chytí, až je řízení natočené správným směrem
    c.steer = dir; if (k.steer * dir > 0.3) { c.drift = true; D.drift = dir; D.driftT = 0; }
  }
  if (k.glide) c.brake = 0;   // při plachtění brzda znamená strmé klesání: jezdec jen řídí k místu přistání
  // uvíznutí (o překážku, mimo trať): po chvíli se jezdec nechá vrátit na trať
  const racing = !world.race || world.race.phase !== 'count';
  // Auto se může točit po nárazu ve smyčce, i když tachometr ukazuje rychlost.
  if(!racing || k.resT>0 || D.farthest===undefined || k.dist>D.farthest+4){
    D.farthest=k.dist;D.noProgress=0;
  }else D.noProgress+=dt;
  D.stuckT = racing && sp < 2 && k.resT <= 0 ? D.stuckT + dt : 0;
  D.offT = k.ground && k.rib < 0 ? D.offT + dt : 0;
  c.rescue = D.stuckT > 2.5 || D.offT > 4 || D.noProgress>5; if (c.rescue) { D.stuckT = 0; D.offT = 0; }
  return c;
}
