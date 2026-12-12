// ---------- Počítačoví jezdci ----------
// autoDrive: základní jízda (střed trati, zpomalení před zatáčkou, objíždění objektů) – používají ji testy a předváděcí
// jízda. aiDrive: soupeř v závodě – navíc vlastní stopa, objíždění aut, zkratky, obtížnost a dohánění.
// Vše je deterministické: náhoda jde ze semínka jezdce.
import { angDiff, clamp, lerp, mulberry32 } from '../core/util.js';
import { TUNE, SURF } from './tune.js';

const A = {};

// boční poloha, kterou má auto mířit, aby minulo objekty (a volitelně auta) před sebou; vrací [odchylka, vzdálenost překážky]
function dodge(k, track, T, props, karts, look, aim) {
  const m = track.main; let best = 1e9, out = aim;
  const test = (s, d, r) => {
    let ds = s - k.prog; if (m.closed) { if (ds < -m.len / 2) ds += m.len; else if (ds > m.len / 2) ds -= m.len; }
    if (ds < 0.5 || ds > look + 15 || ds >= best) return;
    const need = r + T.radius + 0.9;
    if (Math.abs(d - lerp(k.d, aim, clamp(ds / look, 0, 1))) >= need) return;
    const room = m.hw[m.index(s)] - T.radius - 0.6; let side = k.d >= d ? 1 : -1;
    if (Math.abs(d + side * (need + 0.4)) > room) side = -side;
    best = ds; out = clamp(d + side * (need + 0.4), -room, room);
  };
  if (props) for (const p of props.list) if (p.s === p.s) test(p.s, p.d, p.r);   // odstrčený objekt (NaN) se neřeší
  if (karts) for (const o of karts) if (o !== k && o.rib === 0 && o.resT <= 0 && Math.hypot(o.vx, o.vz) < Math.hypot(k.vx, k.vz) - 1) test(o.prog, o.d, T.radius);
  return [out, best];
}

// rychlost, kterou snesou zatáčky v brzdné vzdálenosti, přepočtená na teď; grip = jak blízko k mezi jezdec jede
function cornerSpeed(k, track, T, sp, grip) {
  const m = track.main; let allow = 1e9;
  for (let ds = 4, reach = sp * sp / (2 * T.brake) + 20; ds < reach; ds += 6) {
    const y0 = m.at(k.prog + ds - 5, 0, A).yaw, y1 = m.at(k.prog + ds + 5, 0, A).yaw, curv = Math.abs(angDiff(y0, y1)) / 10;
    // šířka trati dovolí širší stopu, než je poloměr středu; na kluzkém povrchu auto zatáčku tak rychle neprojede
    const vc = curv > 1e-3 ? grip * T.turnHigh / curv * Math.sqrt(SURF[m.surf[m.index(k.prog + ds)]].grip) : 1e9;
    allow = Math.min(allow, Math.sqrt(vc * vc + 1.4 * T.brake * ds));
  }
  return allow;
}

export function autoDrive(k, track, c, T = TUNE, props = null) {
  const m = track.main, sp = Math.hypot(k.vx, k.vz);
  let look = 8 + sp * 0.55, aim = 0;
  if (props) { const [d, near] = dodge(k, track, T, props, null, look, 0); aim = d; if (near < 1e9) look = clamp(near, 6, look); }
  m.at(k.prog + look, aim, A);
  const err = angDiff(k.yaw, Math.atan2(A.x - k.x, A.z - k.z));
  c.steer = clamp(-err * 2.2, -1, 1);
  const allow = cornerSpeed(k, track, T, sp, 1.35);
  const slow = sp > allow || (sp > 16 && Math.abs(err) > 0.7);
  c.gas = slow || sp > allow - 1.5 ? 0 : 1; c.brake = sp > allow ? 1 : 0; c.drift = false; c.rescue = false;
  return c;
}

// ---------- soupeř v závodě ----------
// obtížnost z nastavení → skill; jednotliví soupeři se kolem ní rozloží (viz World)
export const SKILL = { lehka: 0.25, stredni: 0.55, tezka: 0.85 };
// skill 0–1: rychlost v zatáčkách, maximální rychlost, ochota jet zkratkou. lane = oblíbená boční poloha.
export function makeDriver(seed, skill) {
  const rnd = mulberry32(seed);
  return { skill, rnd, lane: (rnd() - 0.5) * 0.7, laneT: 0, branch: null, decided: -1, stuckT: 0, offT: 0, top: 0.84 + 0.16 * skill };
}

export function aiDrive(world, i) {
  const k = world.karts[i], c = world.ctl[i], D = world.ai[i], track = world.track, T = world.T, m = track.main, dt = 1 / 120;
  const sp = Math.hypot(k.vx, k.vz), hw = m.hw[m.index(k.prog)];
  // stopa se pomalu mění, aby jezdci nejezdili v řadě za sebou
  D.laneT -= dt; if (D.laneT <= 0) { D.laneT = 3 + D.rnd() * 5; D.lane = (D.rnd() - 0.5) * 0.9; }
  let look = 8 + sp * 0.55, aim = D.lane * Math.max(0, hw - 2);
  // zkratka: rozhodnutí jednou za kolo kus před odbočkou; zdatnější jezdec ji bere častěji
  let br = null;
  for (const r of track.ribs) {
    if (r.kind !== 'branch') continue;
    let ds = r.ms0 - k.prog; if (ds < -m.len / 2) ds += m.len;
    const lap = Math.floor(k.dist / m.len);
    if (ds > 0 && ds < 45 && D.decided !== lap * 16 + r.id) { D.decided = lap * 16 + r.id; D.branch = D.rnd() < D.skill * 0.75 ? r : null; }
    if (D.branch === r) { if (k.prog > r.ms1 % m.len && ds < 0 && k.prog - (r.ms1 % m.len) < 60) D.branch = null; else if (ds < 25 || (k.prog >= r.ms0 && k.prog <= r.ms1)) br = r; }
  }
  if (br) {
    const sb = clamp((k.prog - br.ms0) / (br.ms1 - br.ms0), -0.2, 1) * br.len + look;
    if (sb < br.len) br.at(Math.max(0, sb), 0, A); else m.at(br.ms1 + (sb - br.len), 0, A);
  } else {
    const [d, near] = dodge(k, track, T, world.props, world.karts, look, aim); aim = d; if (near < 1e9) look = clamp(near, 6, look);
    m.at(k.prog + look, aim, A);
  }
  // řídí se podle směru pohybu, ne podle natočení auta: na kluzkém povrchu se auto veze bokem a mířit jen přídí nestačí
  const to = Math.atan2(A.x - k.x, A.z - k.z), slip = sp > 6 ? clamp(angDiff(k.yaw, Math.atan2(k.vx, k.vz)), -0.5, 0.5) : 0;
  const err = angDiff(k.yaw, to) - slip;
  c.steer = clamp(-err * 2.2, -1, 1);
  const allow = cornerSpeed(k, track, T, sp, lerp(0.95, 1.5, D.skill)) * (br ? 0.85 : 1);
  const slow = sp > allow || (sp > 16 && Math.abs(err) > 0.7);
  c.gas = slow || sp > allow - 1.5 ? 0 : 1; c.brake = sp > allow ? 1 : 0; c.drift = false;
  // uvíznutí (o překážku, mimo trať): po chvíli se jezdec nechá vrátit na trať
  const racing = !world.race || world.race.phase !== 'count';
  D.stuckT = racing && sp < 2 && k.resT <= 0 ? D.stuckT + dt : 0;
  D.offT = k.ground && k.rib < 0 ? D.offT + dt : 0;
  c.rescue = D.stuckT > 2.5 || D.offT > 6; if (c.rescue) { D.stuckT = 0; D.offT = 0; }
  return c;
}
