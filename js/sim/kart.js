import { resetStars } from './stars.js';
import { CARSPEC } from './cars.js';
import { fadeHit } from './contact.js';
// ---------- Jízdní model auta ----------
// Auto je bod s natočením (viz docs/NAVRH.md, oddíl 1). Směr vpřed = (sin yaw, 0, cos yaw), kladné řízení = doprava
// (yaw klesá). Naklánění, poskok a kola jsou jen vizuální a odvozují se ze stavu tady.
import { angDiff, clamp, lerp } from '../core/util.js';
import { SURF } from './tune.js';
import { SKIP } from './track.js';

const Q = {};   // pracovní výsledek dotazu na povrch

export function makeKart(id) {
  return {
    id, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0,
    px: 0, py: 0, pz: 0, pyaw: 0,        // stav před posledním krokem (vykreslení mezi kroky interpoluje)
    nx: 0, ny: 1, nz: 0,                 // normála povrchu pod autem
    ground: true, airT: 0, surf: 0, rib: -1, ramp: false, d: 0, ms: NaN,   // ms = vzdálenost po hlavní trati podle povrchu pod autem
    prog: 0,                             // vzdálenost po hlavní trati (m)
    safe: 0,                             // poloha na trati, kde auto naposledy stálo na silnici (sem se vrací po pádu)
    dist: 0,                             // ujetá vzdálenost po trati od startovní čáry včetně celých kol (pro pořadí a kola)
    resT: 0,                             // zbývající stání po návratu na trať (s); auto je po tu dobu nehmotné
    steer: 0, vf: 0, vr: 0,              // vyhlazené řízení, podélná a boční rychlost
    geyserT: -9, geyserUp: false, drumT: -9,   // Limonádová velryba: čas výtrysku gejzíru pod autem a jeho síla
    dye: 0, dyeT: -9, sorted: -9, bow: false,   // Duhový cukrovar: barva z barvírny, čas obarvení a průjezdu vlastní brankou, mašle z balírny
    manualDrift: false, counterT: 0,
    drift: 0, charge: 0, boostT: 0,      // směr driftu (−1/0/1), nabití mini-turba (s), zbývající zrychlení (s)
    pressT: 9, wasDrift: false, trick: false,   // čas od stisku driftu (pro trik na rampě)
    assist: false,                       // asistent: neviditelné zábradlí drží auto na trati (viz Track.buildGuards)
    assistAim: NaN, slowT: 0, roadRib: 0,            // asistent: cíl napříč silnicí (před lisem), doba stání s plynem (viz steerGuide)
    autoGas: false, easyTurn: false,     // asistence: automatický plyn (viz world.js), citlivé zatáčení (zatáčí naplno i ve vysoké rychlosti)
    glide: false, gramp: false,          // plachtění (od odrazu z plachtící rampy do dopadu); gramp = pod autem je plachtící rampa
    hopT: 0, landV: 0, hitV: 0,          // pro vykreslení a zvuk: poskok, tvrdost dopadu, náraz do stěny
    kickSide:0,kickLong:0,contactT:0,contactId:0,contactKind:null,lastImpact:0,contactX:0,contactZ:0,
    spec:CARSPEC[0],passWait:0,passT:0,passes:[],touch:false,
    pins:0, pinT:0, landingT:0, landingPress:-1,
    draft:0,draftWait:0,draftId:-1,draftGrace:0,
    wtx: 0, wtz: 1,                      // směr stěny, o kterou se auto naposledy opřelo (po směru pásu)
    spd: 1, acc: 1,                      // násobek max. rychlosti a zrychlení (rychlostní třída, později i vlastnosti auta)
    magnetT:0,gripT:0,waveT:0,syrupT:0,pull:1,pullId:-1,slung:-1,charges:0,
    item: 0, itemT: 0, itemAge: 0, useHeld: false,   // držený předmět (index do ITEM v items.js), losování (s), jak dlouho ho drží
    fish: 0,                                         // sebrané rybičky (každá přidá 1 % nejvyšší rychlosti; viz items.js)
    shield: 0, spinT: 0, safeT: 0, hits: 0, blockT: 0,          // štít (s), roztočení po zásahu (s), nezranitelnost (s), počet zásahů
  };
}
export const controls = () => ({ steer: 0, gas: 0, brake: 0, drift: false, rescue: false, item: false, back: false });

// největší rychlost zatáčení bez driftu (rad/s) při rychlosti v: do rychlosti dětské třídy klesá z turnLow na turnHigh,
// nad ní slábne s mocninou turnFade – ve vyšších třídách tak zatáčky nejdou projet naplno
export const turnRate = (T, v) => (v <= T.vMax ? lerp(T.turnLow, T.turnHigh, v / T.vMax) : T.turnHigh * Math.pow(T.vMax / v, T.turnFade));

// Při nájezdu vysokou rychlostí potřebuje i smyk prostor. Brzda přenese váhu na předek.
export const driftRate = (T, v, brake = 0) => T.driftMax * Math.pow(T.vMax / Math.max(T.vMax, v), T.driftFade) * (1 + 0.18 * clamp(brake * 2, 0, 1));
const HOP = 0.25;
const driftEntry = (k, T) => clamp((HOP - k.hopT) / (T.sport ? .12 : .18), 0, 1);

// úroveň mini-turba podle nabití (0–3)
export const mtLevel = (k, T) => (k.charge >= T.mt3 ? 3 : k.charge >= T.mt2 ? 2 : k.charge >= T.mt1 ? 1 : 0);

// postaví auto na hlavní trať ve vzdálenosti s a boční odchylce d
export function place(k, track, s, d = 0) {
  track.main.at(s, d, Q);
  Object.assign(k, { x: Q.x, y: Q.y, z: Q.z, yaw: Q.yaw, vx: 0, vy: 0, vz: 0, vf: 0, vr: 0, ground: true, airT: 0, drift: 0, charge: 0, boostT: 0, trick: false, glide: false, gramp: false, steer: 0 });
  resetStars(k);
  k.counterT=0;
  k.trappedT=0;
  k.pins=k.pinT=k.landingT=0;
  k.passes.fill(0);k.passT=0;k.touch=false;
  k.hitV=k.kickSide=k.kickLong=k.contactT=k.draft=k.draftWait=0;k.draftId=-1;k.draftGrace=0;
  k.prog = k.safe = track.main.closed ? ((s % track.len) + track.len) % track.len : clamp(s, 0, track.len);
  track.ground(k.x, k.y + 0.5, k.z, 1, Q); k.y = Q.y; k.nx = Q.nx; k.ny = Q.ny; k.nz = Q.nz; k.surf = Q.surf; k.rib = Q.rib; k.d = Q.d; k.ms = Q.ms;
  k.px = k.x; k.py = k.y; k.pz = k.z; k.pyaw = k.yaw;   // po přemístění se neinterpoluje přes celou trať
}

// návrat na trať: auto se postaví tam, kde naposledy stálo na silnici (ne tam, kam mezitím doletělo nebo dojelo
// terénem – pád se nesmí vyplatit), a chvíli stojí (T.rescueT)
export function rescue(k, track, T) {
  let d = k.safe - k.prog; if (track.main.closed) { if (d > track.len / 2) d -= track.len; else if (d < -track.len / 2) d += track.len; }
  if (d > 0 || d < -SKIP) d = 0;
  // U dlouhého letu je část hlavního pásu jen vodítko pro měření postupu.
  // Před mezerou ponecháme místo na rozjezd včetně zrychlovacího pásu.
  const m=track.main;
  if(m.gap0>=0){
    for(let i=0;i<m.segs;i++){
      if(!m.gap[i] || (i>0 && m.gap[i-1]))continue;
      let end=i+1;
      while(end<m.segs && m.gap[end])end++;
      let from=k.prog+d-m.s[i];
      if(m.closed && from>track.len-55)from-=track.len;
      if(from>=-55 && from<m.s[end]-m.s[i]+1){
        d-=from+55;
        if(!m.closed)d=Math.max(-k.prog,d);
        break;
      }
    }
  }
  k.dist += d; place(k, track, k.prog + d); k.resT = T.rescueT; k.fish = Math.max(0, k.fish - 3);   // návrat na trať stojí tři rybičky
}

// Dětská asistence (k.assist) na závodní trati: zatáčení se omezí tak, aby auto nemířilo do zdi ani se neotočilo proti
// směru trati. Povolená odchylka od směru trati: atan(mezera k okraji, ke kterému auto míří / předhled), nejvýš
// T.assistMaxDev. Řízení od zdi je volné; řízení ke zdi se nad limitem ztlumí, za limitem guide auto samo vrací.
// over > 0: auto je za limitem; při malé rychlosti (řízení nezabírá) se natočí přímo (stepKart).
const GQ = {}, GA = {};
export function steerGuide(k, track, T) {
  const v = Math.hypot(k.vx, k.vz), look = Math.max(8, v * 0.9);
  track.ground(k.x, k.y + 0.3, k.z, 0.4, GQ);
  let dev, max;
  if (k.ground && GQ.rib >= 0 && !track.ribs[GQ.rib].ramp) k.roadRib = GQ.rib;   // poslední silnice pod autem (rampa se nepočítá)
  if (k.ground && GQ.rib >= 0) {   // na silnici: limit podle mezery k okraji, ke kterému auto míří
    track.ribs[GQ.rib].at(GQ.s, 0, GA);
    dev = angDiff(Math.atan2(GA.tx, GA.tz), k.yaw);   // > 0: auto míří vlevo od směru trati (k záporné odchylce d)
    let gap = Math.max(0, dev > 0 ? GQ.hw + GQ.d : GQ.hw - GQ.d) - T.radius - 0.4;
    // auto míří přímo na jinou silnici: na hlavní trať nebo do bezpečné zkratky (riskantní, kam slabý jezdec nejede, ne)
    for (const ahead of [6, 12, 20]) {
      const o = track.onOtherRoad(k.x + Math.sin(k.yaw) * ahead, k.y, k.z + Math.cos(k.yaw) * ahead, GQ.rib);
      if (o && (o.kind === 'main' || (o.ai && o.ai[0] > 0))) { gap = 1e3; break; }
    }
    max = gap >= 1e3 ? 1.35 : Math.min(T.assistMaxDev, Math.atan2(gap, look));   // u vjezdu na jinou silnici ostřejší odbočení
    // cíl napříč silnicí: před spuštěným lisem volný střed (k.assistAim z World.step), po zaseknutí střed silnice
    const aim = Number.isFinite(k.assistAim) ? k.assistAim : k.slowT > 0.6 ? 0 : NaN;
    if (aim === aim) {
      const want = -Math.atan2(clamp(aim - GQ.d, -8, 8), look), stuck = k.slowT > 0.6 && Math.abs(dev - want) > 0.25;
      return { dev: dev - want, over: stuck ? Math.abs(dev - want) : 0, steer: () => clamp((dev - want) * 3, -1, 1) };
    }
  } else if (!k.ground && k.roadRib > 0) return null;   // let ze zkratky (i z rampy na ní): dopad míří na zkratku, ne na hlavní trať
  else {   // ve vzduchu nebo mimo silnici: směr k místu hlavní trati kus před autem
    const m = track.main; m.at(k.prog + look, 0, GA);
    const tx = GA.x - k.x, tz = GA.z - k.z;
    dev = angDiff(Math.atan2(tx, tz), k.yaw);
    max = 0.2;
  }
  const ad = Math.abs(dev), away = Math.sign(dev) || 1;   // away = řízení od okraje (k trati)
  const over = Math.max(0, ad - max) * clamp(1 - v / T.turnMin, 0, 1);
  return { dev, over, steer: (s) => {
    if (s * away < 0) s *= clamp((max - ad) / (0.18 * max + 0.08), 0, 1);   // ke zdi: u limitu se řízení ztlumí až na nulu
    if (ad > max) s = away * Math.max(s * away, Math.min(1, (ad - max) * 3));   // za limitem auto vrací (hráč může vracet víc)
    return s;
  } };
}

export function stepKart(k, c, track, T, dt, mechanism=null) {
  k.px = k.x; k.py = k.y; k.pz = k.z; k.pyaw = k.yaw;
  if (k.resT > 0) { k.resT -= dt; return; }
  const p0 = k.prog;
  // záchrana: na žádost hráče, po pádu ze světa a po pádu do jezera (hladina track.lakeY)
  if (c.rescue || k.y < track.killY || (track.lakeY !== null && k.y < track.lakeY - 0.7 && (!k.ground || k.rib < 0))) { rescue(k, track, T); return; }
  if (!k.ground && track.def.air && lost(k, track, track.def.air)) { rescue(k, track, T); return; }
  if (k.assist) k.slowT = c.gas > 0.5 && k.ground && Math.hypot(k.vx, k.vz) < 3 ? (k.slowT || 0) + dt : Math.max(0, (k.slowT || 0) - 2 * dt);   // auto s plynem stojí
  const guide = k.assist && !track.def.arena ? steerGuide(k, track, T) : null;
  const want = guide ? guide.steer(clamp(c.steer, -1, 1)) : clamp(c.steer, -1, 1);
  // Při kontrách nejdřív rychle srovnat kola. Náběh zůstává mírnější.
  const rate = T.sport && (want - k.steer) * k.steer < 0 ? T.returnRate : T.steerRate;
  k.steer += clamp(want - k.steer, -rate * dt, rate * dt);
  k.pressT = c.drift ? (k.wasDrift ? k.pressT + dt : 0) : 9; k.wasDrift = c.drift;
  if (k.boostT > 0) k.boostT -= dt;
  k.landingT = Math.max(0, k.landingT - dt);
  k.pinT = Math.max(0, k.pinT - dt);
  if (!k.pinT) k.pins = 0;
  if (k.hopT > 0) k.hopT -= dt;
  k.landV *= 1 - Math.min(1, 6 * dt); fadeHit(k,dt);
  if (!k.ground || !k.manualDrift) k.counterT = 0;
  if (k.ground) groundStep(k, c, track, T, dt,mechanism); else airStep(k, c, track, T, dt);
  if (guide && k.ground && guide.over > 0) k.yaw -= Math.sign(guide.dev) * Math.min(guide.over, 1.6 * dt);   // stojící nebo pomalé auto se natočí od zdi
  if(k.resT>0)return; // onCourse už upravilo vzdálenost při záchraně
  const freeX=k.x,freeZ=k.z;
  const hit = track.walls(k, T);
  if (hit > 0) {
    k.hitV = Math.max(k.hitV, hit); if (hit > Math.max(6,Math.abs(k.vf)*.38)) { k.drift = 0; k.charge = 0; }
    // auto se u stěny samo natočí podél ní (po směru trati, pokud nejede zřetelně proti), aby se o ni nedřelo
    // a po čelním nárazu nezůstalo stát
    const dir = Math.sin(k.yaw) * k.wtx + Math.cos(k.yaw) * k.wtz > -0.3 ? 1 : -1;
    k.yaw += angDiff(k.yaw, Math.atan2(dir * k.wtx, dir * k.wtz)) * Math.min(1, T.wallAlign * dt + Math.min(.32,hit*.015));
  }
  // okraj světa
  const lim = track.size / 2 - 3;
  if (Math.abs(k.x) > lim) { k.x = clamp(k.x, -lim, lim); k.vx = 0; }
  if (Math.abs(k.z) > lim) { k.z = clamp(k.z, -lim, lim); k.vz = 0; }
  // Dlouhé tlačení proti překážce. Měříme skutečný posun, rychlost při
  // prokluzu nebo v sevření mezi dvěma objekty může zůstat vysoká.
  if(k.ground && !track.def.arena && c.gas>.55 && !c.brake && k.spinT<=0){
    const blocked=k.rib<0 || (!k.assist && (k.x-freeX)**2+(k.z-freeZ)**2>1e-12) || (k.assist && k.slowT>1);   // asistence: auto s plynem stojí (zaklíněné o objekt u zábradlí)
    if(!k.trappedT || (k.x-k.trappedX)**2+(k.z-k.trappedZ)**2>1){
      k.trappedX=k.x;k.trappedZ=k.z;k.trappedT=0;
    }
    k.trappedT=Math.max(0,k.trappedT+(blocked?dt:-dt*.5));
    if(k.trappedT>=(k.assist && k.rib<0 ? 1.2 : 2.5)){   // s asistencí se auto z terénu vrací rychleji
      const fish=k.fish;
      rescue(k,track,T);
      k.fish=fish;
      return;
    }
  }else k.trappedT=0;
  // poloha na trati: na hlavní trati ji přesně zná dotaz na povrch (i po návratu ze zkratky), jinde se hledá v okolí
  if (!(k.ground && k.ms === k.ms)) k.prog = track.mainS(k.x, k.z, k.prog);
  else k.safe = k.prog;
  let dp = k.prog - p0; if (track.main.closed) { if (dp > track.len / 2) dp -= track.len; else if (dp < -track.len / 2) dp += track.len; }
  k.dist += dp;
}

// Auto stojí na hlavní trati nebo na odbočce ve vzdálenosti ms. Když je to o víc než SKIP metrů jinde, než kde bylo
// naposledy (pád z mostu na spodní patro, zkrácení okruhu přes terén), vrací se tam, odkud trať opustilo.
function onCourse(k, track, ms, T) {
  let d = ms - k.prog; if (track.main.closed) { if (d > track.len / 2) d -= track.len; else if (d < -track.len / 2) d += track.len; }
  if (Math.abs(d) > SKIP) { rescue(k, track, T); return false; }
  k.prog = ms; return true;
}

// Trať nad propastí (def.air = { fall, aid }): pád do prázdna se nečeká až na dno. Auto se vrací, jakmile kleslo o víc než
// fall metrů pod silnici, ze které spadlo (při plachtění 3 m pod místo přistání), a přímo pod ním už žádná silnice není.
const AP = {};
function lost(k, track, air) {
  const m = track.main, limit = k.glide && m.gap1 > 0 ? m.at(m.gap1 + air.aid, 0, AP).y - 3 : m.at(k.safe, 0, AP).y - air.fall;
  return k.y < limit && track.ground(k.x, k.y, k.z, 0, Q).rib < 0;
}
// Pomoc při přeletu: když by auto minulo přistávací plochu (víc než 8 m od osy v místě aid metrů za hranou), mírně ho
// stáčí zpět – řízení naplno ji přetlačí. Vrací nejstrmější klesání, se kterým ještě doletí nad hranu (pro brzdu).
function glideAid(k, track, air, dt) {
  const m = track.main; if (!(m.gap1 > 0)) return Infinity; m.at(m.gap1 + air.aid, 0, AP);
  const tl = Math.hypot(AP.tx, AP.tz) || 1, tx = AP.tx / tl, tz = AP.tz / tl, dx = AP.x - k.x, dz = AP.z - k.z, hx = Math.sin(k.yaw), hz = Math.cos(k.yaw), ht = hx * tx + hz * tz, ahead = dx * tx + dz * tz;
  if (ht < 0.3 || ahead < 4) return Infinity;
  const u = ahead / ht, lat = -(hx * u - dx) * tz + (hz * u - dz) * tx, miss = lat - clamp(lat, -8, 8);   // kladné = doprava od osy
  if (miss) k.yaw += clamp(Math.atan(miss / u) * 3, -0.6, 0.6) * dt;
  return Math.max(0, k.y - AP.y - 1.2) / Math.max(4, u - air.aid);
}

// ---------- na zemi ----------
// První krok přes nulu skončí v klidu. Až další krok může zařadit zpátečku.
export function brakeSpeed(v,pressure,grip,T,dt){
  if(v>0)return Math.max(0,v-T.brake*pressure*dt*clamp(Math.sqrt(grip),.6,1));
  return v>-T.vRev?Math.max(-T.vRev,v-T.accelRev*pressure*dt):v;
}

function groundStep(k, c, track, T, dt,mechanism) {
  if (c.brake > 0.5) k.boostT = 0;   // brzda zrychlení ukončí (před zatáčkou je potřeba umět zpomalit)
  const S0 = SURF[k.surf], S = k.gripT > 0 ? { ...S0, speed: Math.max(1, S0.speed), grip: Math.max(1, S0.grip), charge: Math.min(1, S0.charge) } : S0, boost = k.boostT > 0;   // želé gumy: přilnavost i rychlost silnice na každém povrchu
  // strmý svah (cukrová hora): od sklonu T.steep auto ztrácí tah i přilnavost a klouže dolů; st = 1 běžný povrch, 0 strmý
  const st = clamp((k.ny - T.steep + 0.1) / 0.1, 0, 1);
  // osy auta v rovině povrchu: f vpřed, r vpravo (f × n)
  let fx = Math.sin(k.yaw), fy = 0, fz = Math.cos(k.yaw);
  const fn = fx * k.nx + fz * k.nz; fx -= k.nx * fn; fy = -k.ny * fn; fz -= k.nz * fn;
  const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
  const rx = fy * k.nz - fz * k.ny, ry = fz * k.nx - fx * k.nz, rz = fx * k.ny - fy * k.nx;
  let vf = k.vx * fx + k.vy * fy + k.vz * fz, vr = k.vx * rx + k.vy * ry + k.vz * rz;

  // motor, brzda, zpátečka
  const vmax = T.vMax * k.spd * (1 + 0.01 * k.fish) * (boost ? Math.max(1, S.speed) * (1 + T.boostSpeed) : S.speed) * (mechanism?.speed??1) * (k.pull || 1);   // pull: tah magnetu a sirup (items.js)
  const gas = boost ? 1 : c.gas;
  if (c.brake > 0 && !boost) {
    vf = brakeSpeed(vf,c.brake,S.grip,T,dt);
  } else if (gas > 0) {
    if (vf < vmax) vf += (boost ? T.boostAccel : 1) * T.accel * k.acc * k.spec.launch * st * gas * (1 - vf / vmax) * dt;
  } else vf *= Math.exp(-T.coast * dt);
  if (vf > vmax) vf = vmax + (vf - vmax) * Math.exp(-T.over * dt);
  if (k.assist && !track.def.arena && vf < -T.assistRev) vf = -T.assistRev;   // asistence: dozadu jen pomalu (vyprostit se, ne jezdit pozpátku)
  if(mechanism?.force){const dot=fx*mechanism.tx+fz*mechanism.tz;vf+=mechanism.force*dot*dt;vf=clamp(vf,-T.vRev,Math.max(vmax,Math.abs(k.vf)));}
  // svah
  const sk = lerp(1.6, T.slope, st), gf = -T.gravity * fy * sk, gr = -T.gravity * ry * sk;
  if (gas > 0 || c.brake > 0 || Math.abs(vf) > 0.5 || Math.abs(gf) > 3) { const v0 = vf; vf += gf * dt; if (gf > 0 && vf > vmax) vf = Math.max(v0, vmax); vr += gr * dt; } else { vf = 0; if(Math.abs(vr)<.12)vr = 0; }   // z kopce svah nezrychluje nad největší rychlost auta

  // drift a mini-turbo
  // V esíčku lze podržet drift. Krátká kontra jen otevře stopu.
  // Při překlápění se turbo nespouští a nový oblouk si musí část náboje zasloužit.
  if (k.manualDrift) {
    const reverse = k.drift && c.drift && c.steer*k.drift < -.82 && k.steer*k.drift < -.35 &&
      vf > T.driftMinSpeed && k.rib >= 0 && !c.brake;
    k.counterT = reverse ? k.counterT + dt : 0;
    if (k.counterT >= .13) {
      k.drift = -k.drift;
      k.charge = Math.min(k.charge * .5, T.mt1 * .65);
      k.hopT = HOP;
      k.counterT = 0;
    }
  }
  if (!k.drift) {
    if (c.drift && (!T.sport || c.steer * k.steer > 0) && Math.abs(k.steer) > 0.3 && vf > T.driftMinSpeed) { k.drift = k.steer > 0 ? 1 : -1; k.charge = 0; k.hopT = HOP; }
  } else {
    // Nejlépe nabíjí vedený oblouk. Kontra otevře stopu, ale nenabíjí turbo.
    const input = k.steer * k.drift;
    const gain = 1.35 * clamp(input + 0.25, 0, 1) - 0.4 * Math.max(0, input - 0.75);
    if (c.drift && k.rib >= 0) k.charge += dt * driftEntry(k, T) * gain * S.charge * (1 - c.brake);
    if (vf < T.driftCancel) { k.drift = 0; k.charge = 0; }
    else if (!c.drift) {
      const lv = mtLevel(k, T);
      if (lv) k.boostT = Math.max(k.boostT, T['mtBoost' + lv]);
      k.drift = 0; k.charge = 0;
    }
  }

  // přilnavost: boční rychlost se tlumí, část ztracené rychlosti se vrací do směru jízdy
  const sp0 = Math.hypot(vf, vr);
  const entry = k.drift ? driftEntry(k, T) : 0;
  vr *= Math.exp(-lerp(T.grip, T.driftGrip, entry) * k.spec.grip * (1-.55*Math.abs(k.kickSide)) * S.grip * (k.gripT>0?1.38:1) * lerp(0.1, 1, st) * dt);
  // Boční náraz do stojícího auta nesmí fungovat jako plyn. Při brzdění
  // se energie smyku nevrací do pohonu a auto může opravdu zastavit.
  const roll=clamp(Math.abs(vf)/5,0,1)*(1-clamp(c.brake,0,1));
  vf += Math.sign(vf) * (sp0 - Math.hypot(vf, vr)) * T.keep * roll;
  // Rotující deska působí tangenciálně; po opuštění desky efekt zaniká.
  if(mechanism?.kind==='rotor'){vf+=(mechanism.ax*fx+mechanism.az*fz)*dt;vr+=(mechanism.ax*rx+mechanism.az*rz)*dt;}
  // zatáčení
  const rate = turnRate(T, Math.abs(vf));
  let w = k.steer * (k.easyTurn ? Math.max(rate, T.easyTurn) : rate) * clamp(Math.abs(vf) / T.turnMin, 0, 1) * Math.sign(vf);
  if (k.drift) {
    const input = k.steer * k.drift;
    const limit = driftRate(T, sp0, boost ? 0 : c.brake);
    w = lerp(w, k.drift * lerp(T.driftMin, limit, (input + 1) / 2), entry);
    // Pneumatiky při dlouhém plném rejdu drhnou víc než při jemném vedení smyku.
    vf *= Math.exp(-entry * (0.015 + (T.sport ? .055 : .085) * Math.max(0, input) ** 4) * dt);
  }
  k.yaw -= w * k.spec.turn * dt;

  let vx = fx * vf + rx * vr, vy = fy * vf + ry * vr, vz = fz * vf + rz * vr;
  const x1 = k.x + vx * dt, z1 = k.z + vz * dt;
  track.ground(x1, k.y, z1, T.stepUp, Q, k.rib<0, k.rib > 0 && !track.ribs[k.rib].ramp ? k.rib : 0);   // ve společném úseku zůstává auto na svém pásu
  const yBall = k.y + vy * dt - 0.5 * T.gravity * dt * dt, vn = vx * Q.nx + vy * Q.ny + vz * Q.nz;
  k.x = x1; k.z = z1; k.vf = vf; k.vr = vr;
  if (yBall - Q.y > T.snap || vn > T.launch) {
    // odlepení: hrana rampy, propad terénu nebo ostrý horizont
    k.ground = false; k.airT = 0; k.y += vy * dt; k.vx = vx; k.vy = vy; k.vz = vz;
    k.trick = k.ramp && k.pressT < T.trickWin;
    k.glide = k.ramp && k.gramp && Math.hypot(vx, vz) >= T.glideMin;
    return;
  }
  // zůstává na zemi: rychlost se položí do nové roviny a zachová si velikost
  const sp = Math.hypot(vx, vy, vz);
  vx -= Q.nx * vn; vy -= Q.ny * vn; vz -= Q.nz * vn;
  const sl = Math.hypot(vx, vy, vz);
  if (sl > 1e-6) { const f = sp / sl; vx *= f; vy *= f; vz *= f; }
  k.y = Q.y; k.vx = vx; k.vy = vy; k.vz = vz;
  k.nx = Q.nx; k.ny = Q.ny; k.nz = Q.nz; k.surf = Q.surf; k.rib = Q.rib; k.ramp = Q.ramp; k.gramp = Q.glide; k.d = Q.d; k.ms = Q.ms;
  if (Q.ms === Q.ms && !onCourse(k, track, Q.ms, T)) return;
  if (Q.rib >= 0 && !Q.ramp && track.onPad(Q.s, Q.d, Q.rib)) k.boostT = Math.max(k.boostT, T.padBoost);
}

// ---------- ve vzduchu ----------
// Asistence za letu: dráha se plynule stáčí k silnici, ze které se auto odrazilo (za jejím koncem k hlavní trati), aby dopad
// nevyšel vedle. Před mezerou ve zkratce navíc dorovná příliš pomalý rozjezd.
const GAP_V = 25;
function airGuide(k, track, dt) {
  const sp = Math.hypot(k.vx, k.vz); if (sp < 4) return;
  const look = Math.max(14, sp * 0.8), r = track.ribs[k.roadRib] || track.main; let placed = false;
  if (r !== track.main && !r.ramp) {
    let b = 0, bd = 1e9; for (let i = 0; i < r.n; i++) { const d = (r.px[i] - k.x) ** 2 + (r.pz[i] - k.z) ** 2; if (d < bd) { bd = d; b = i; } }
    if (r.s[b] + look < r.len) { r.at(r.s[b] + look, 0, GA); placed = true; }
    if (k.airT <= dt * 1.5 && sp < GAP_V && r.gap) for (let i = b; i < r.segs && r.s[i] < r.s[b] + 14; i++) if (r.gap[i]) { k.vx *= GAP_V / sp; k.vz *= GAP_V / sp; break; }
  }
  if (!placed) track.main.at(k.prog + look, 0, GA);
  const e = angDiff(Math.atan2(k.vx, k.vz), Math.atan2(GA.x - k.x, GA.z - k.z)); if (Math.abs(e) > 1.7) return;
  const a = clamp(e, -1.3 * dt, 1.3 * dt), v = Math.hypot(k.vx, k.vz), dir = Math.atan2(k.vx, k.vz) + a;
  k.vx = Math.sin(dir) * v; k.vz = Math.cos(dir) * v; k.yaw += clamp(angDiff(k.yaw, dir), -1.6 * dt, 1.6 * dt);
}
function airStep(k, c, track, T, dt) {
  if (k.airT === 0) k.landingPress = -1;
  k.airT += dt;
  // Záleží na prvním stisku při klesání. Tlačítko lze hned zase pustit.
  if (k.vy < 0 && k.pressT === 0 && k.landingPress < 0) k.landingPress = k.airT;
  if (k.airT > 0.3) { k.drift = 0; k.charge = 0; }
  if (k.glide) {
    // plachtění: auto letí tam, kam míří, a sklon dráhy se plynule srovná do klouzavého (brzda = strmé klesání).
    // Sklon se mění s uletěnou vzdáleností, ne s časem, takže dráha letu je ve všech rychlostních třídách stejná.
    k.yaw -= k.steer * T.glideTurn * dt;
    const steep = track.def.air ? glideAid(k, track, track.def.air, dt) : Infinity;
    let sp = Math.hypot(k.vx, k.vz); const top = T.vMax * k.spd * T.glideSpeed, want = -Math.max(1 / T.glideRatio, Math.min(steep, (c.brake > 0 ? T.glideDive : 1) / T.glideRatio));
    if (sp < top) sp = Math.min(top, sp + T.glideAccel * k.acc * c.gas * dt);   // s plynem auto za letu mírně zrychluje
    let dir = Math.atan2(k.vx, k.vz); dir += angDiff(dir, k.yaw) * Math.min(1, 8 * dt);
    const slope = k.vy / sp + (want - k.vy / sp) * Math.min(1, sp * dt / T.glideEase);
    k.vx = Math.sin(dir) * sp; k.vz = Math.cos(dir) * sp; k.vy = slope * sp;
  } else {
    const drag = 1 - T.airDrag * dt;
    k.vx *= drag; k.vz *= drag; k.vy -= T.gravity * dt;
    k.yaw -= k.steer * T.airTurn * dt;
    // Krátká korekce letu, bez přidání energie. Při couvání a po zásahu se neuplatní.
    if (k.airT < 0.8 && k.spinT <= 0 && k.vf > 6 && k.steer) {
      const a = k.steer * T.airTurn * 0.22 * dt, x = k.vx, z = k.vz;
      k.vx = x * Math.cos(a) - z * Math.sin(a);
      k.vz = z * Math.cos(a) + x * Math.sin(a);
    }
  }
  if (k.assist && !track.def.arena && !track.def.air && k.spinT <= 0) airGuide(k, track, dt);
  const x1 = k.x + k.vx * dt, y1 = k.y + k.vy * dt, z1 = k.z + k.vz * dt;
  // stepUp i ve vzduchu: na stoupání může povrch za krok vyrůst nad auto a bez rezervy by ho dotaz přeskočil
  track.ground(x1, Math.max(k.y, y1), z1, T.stepUp, Q);
  k.x = x1; k.z = z1;
  if (y1 > Q.y) { k.y = y1; return; }
  // dopad: složka rychlosti kolmá k povrchu zaniká
  const vn = k.vx * Q.nx + k.vy * Q.ny + k.vz * Q.nz;
  k.vx -= Q.nx * vn; k.vy -= Q.ny * vn; k.vz -= Q.nz * vn;
  k.y = Q.y; k.ground = true; k.glide = false; k.landV = Math.max(k.landV, -vn);
  k.nx = Q.nx; k.ny = Q.ny; k.nz = Q.nz; k.surf = Q.surf; k.rib = Q.rib; k.ramp = Q.ramp; k.gramp = Q.glide; k.d = Q.d; k.ms = Q.ms;
  if (Q.ms === Q.ms && !onCourse(k, track, Q.ms, T)) return;
  // Nový stisk před dopadem. Trik na hraně rampy lze spojit s přesným přistáním.
  const forward = Math.sin(k.yaw) * k.vx + Math.cos(k.yaw) * k.vz;
  if (k.airT >= 0.4 && k.airT - k.landingPress <= 0.16 && c.gas > 0 && !c.brake && k.spinT <= 0 &&
      k.rib >= 0 && forward > 10 && forward > 0.95 * Math.hypot(k.vx, k.vz)) {
    k.landingT = 0.85;
    k.boostT = Math.max(k.boostT, k.trick ? T.trickBoost + 0.3 : 0.45);
  } else if (k.trick) k.boostT = Math.max(k.boostT, T.trickBoost);
  k.trick = false;
}
