import { roadCue } from '../sim/stars.js';
import {playerColors} from './lineup.js';
import {gear} from '../sim/weapons.js';
import { target, bounds, SHOOT } from '../sim/arena.js';
import { toLocal } from '../sim/plan.js';
// nápověda k předmětům v aréně (střelecké režimy)
const ARENA_HINT={2:'past za auto',3:'střela letí rovně, bez navádění',4:'chrání i v ruce · po použití srazí soupeře dotykem'};
// ---------- HUD: pořadí, kolo, čas, minimapa, hlášení uprostřed obrazovky, stavový řádek ----------
// Při hře více hráčů má každý výřez obrazovky vlastní panel; minimapa je společná.
// Čte stav světa a závodu, nic do nich nezapisuje. Texty se do stránky zapisují jen při změně.
import { CLASSES, SURF } from '../sim/tune.js';
import { mtLevel } from '../sim/kart.js';
import { LOOK } from '../render/view.js';
import { ITEM, SHIELD, SYRUP } from '../sim/items.js';
import { threat } from '../sim/hrozba.js';
import { ITEM_COL } from '../render/itemsmesh.js';
import { ARENA_ROLL, GEAR } from '../render/bonusy.js';
import { Assets } from '../render/assets.js';
import { Input } from '../input/input.js';

export const fmtTime = (t) => { const m = Math.floor(t / 60); return m + ':' + (t - m * 60).toFixed(1).padStart(4, '0'); };
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

export const fmtGap = (v) => (Math.abs(v) < 0.05 ? '' : v < 0 ? '−' : '+') + Math.abs(v).toFixed(1) + ' s';
const GHOST = {};

export class Hud {
  constructor() {
    const old = document.getElementById('hud'); if (old) old.remove();
    this.root = document.createElement('div'); this.root.id = 'huds'; document.body.appendChild(this.root);
    this.map = document.createElement('canvas'); this.map.id = 'map'; document.body.appendChild(this.map);
    this.txt = new Map(); this.base = document.createElement('canvas'); this.tag = ''; this.panels = []; this.rects = [];
  }
  set(e, s) { if (this.txt.get(e) !== s) { this.txt.set(e, s); e.textContent = s; } }

  // nový závod: panel pro každý výřez obrazovky (panel i patří autu i) a přepočet minimapy;
  // tag = poznámka za časem (např. „záznam“), devs = zařízení hráče každého výřezu (nápověda tlačítka výpadu)
  bind(world, tag = '', rects = [{ x: 0, y: 0, w: 1, h: 1 }], devs = []) {
    this.world = world; this.tag = tag; this.rects = rects; this.devs = devs; this.txt.clear();
    const n = rects.length, pc = (v) => (v * 100).toFixed(2) + '%';
    this.root.innerHTML = rects.map((r, i) => `<div class="pv${n > 1 ? ' multi' : ''}" style="left:${pc(r.x)};top:${pc(r.y)};width:${pc(r.w)};height:${pc(r.h)};--u:${r.h}vh">`
      + `<div class="race"${i ? '' : ' id="race"'}><b class="rPos"></b><span class="rOf"></span><span class="rLap"></span><span class="rTime"></span><span class="rTag"></span></div>${world.trial && !i ? '<div class="duchove">' + world.trial.ghosts.map((g) => `<p style="--duch:${hex(g.color)}"><i></i><span>${g.name}</span><b></b></p>`).join('') + '</div>' : ''}`
      + `<div class="item" hidden><i></i><span></span><small></small></div><div class="ucinky"><b hidden style="--ucinek:#ff5fa2"><i></i></b><b hidden style="--ucinek:#ff3d58"><i></i></b><b hidden style="--ucinek:#3fdc6c"><i></i></b><b hidden style="--ucinek:#ffa51a"><i></i></b></div><div class="hrozba" hidden><i></i><span></span></div><div class="big"${i ? '' : ' id="big"'}></div><div class="line"${i ? '' : ' id="hud"'}></div></div>`).join('');
    this.panels = [...this.root.children].map((p, i) => {
      const race = p.children[0]; race.hidden = !world.race;
      if (n > 1) p.style.setProperty('--team',playerColors[i]);
      const kid = (c) => p.querySelector('.' + c);
      return { race, item: kid('item'), ucinky: kid('ucinky'), big: kid('big'), hrozba: kid('hrozba'), line: kid('line'), it: -2 };
    });
    // minimapa: jeden hráč vlevo nahoře; dva hráči na dělicí čáře (vedle sebe dole, nad sebou vlevo), kde nepřekrývá údaje;
    // čtyři hráči uprostřed obrazovky, tři ve volné čtvrtině
    this.map.className = n === 1 ? '' : n === 3 ? 'mid q4' : n === 2 ? (rects[1].x > 0 ? 'midb' : 'midl') : 'mid';
    const m = world.track.main; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const r of world.ways ? [0, 1, 2].map((i) => world.ways.V.full(i).main) : world.track.ribs) if (r === m || world.ways || r.kind === 'branch') for (let i = 0; i < r.n; i++) { x0 = Math.min(x0, r.px[i]); x1 = Math.max(x1, r.px[i]); z0 = Math.min(z0, r.pz[i]); z1 = Math.max(z1, r.pz[i]); }
    this.box = world.arena?bounds(world.arena.plan):[x0, x1, z0, z1]; this.size = 0; this.resize();
  }
  // velikost minimapy podle okna; podklad (trať) se kreslí jednou do zvláštního plátna
  resize() {
    if (!this.world) return;
    const n = this.rects.length, k = n === 3 ? 0.4 : n > 1 ? 0.2 : 0.27;
    const css = Math.round(Math.max(n > 1 ? 70 : 110, Math.min(n === 3 ? 420 : 220, Math.min(innerWidth, innerHeight) * k))), px = Math.round(css * Math.min(2, devicePixelRatio || 1));
    if (px === this.size) return;
    this.size = px; this.map.style.width = this.map.style.height = css + 'px';
    for (const c of [this.map, this.base]) { c.width = c.height = px; }
    const [x0, x1, z0, z1] = this.box, pad = px * 0.08, sc = (px - 2 * pad) / Math.max(x1 - x0, z1 - z0);
    this.sc = sc; this.ox = px / 2 - (x0 + x1) / 2 * sc; this.oz = px / 2 - (z0 + z1) / 2 * sc;   // pohled shora: x doprava, z dolů
    const g = this.base.getContext('2d'), ways = this.world.ways, track = ways ? ways.V.full(ways.way) : this.world.track, m = track.main; this.way = ways?.way;   // přepínané cesty: jen ta otevřená
    g.clearRect(0, 0, px, px); g.lineJoin = g.lineCap = 'round';
    if(this.world.arena){
      this.dot=px*.035;
      const P=this.world.arena.plan,L=P.limit;
      // podklad: ohrada, zóny, desky (světlejší výš), překážky
      g.fillStyle='#3a2147e6';g.beginPath();if(L.r)g.arc(this.ox,this.oz,L.r*sc,0,Math.PI*2);else g.rect(this.ox-L.w/2*sc,this.oz-L.d/2*sc,L.w*sc,L.d*sc);g.fill();
      g.strokeStyle='#ffedcd';g.lineWidth=px*.012;g.stroke();
      const rect=(p,color)=>{g.save();g.translate(this.ox+p.x*sc,this.oz+p.z*sc);g.rotate(-(p.a||0));g.fillStyle=color;g.fillRect(-p.w/2*sc,-p.d/2*sc,p.w*sc,p.d*sc);g.restore();};
      for(const q of P.zones){
        const color=q.warp?'#120818':q.flow||q.spin?'#5b3d7a':q.surf===1?'#8fd8ff88':q.surf===2?'#b98a5588':q.surf===4?'#fff3e088':'#ffffff22';
        if(q.shape==='rect')rect(q,color);
        else{g.beginPath();g.arc(this.ox+(q.x||0)*sc,this.oz+(q.z||0)*sc,q.r1*sc,0,Math.PI*2);if(q.r0)g.arc(this.ox+(q.x||0)*sc,this.oz+(q.z||0)*sc,q.r0*sc,0,Math.PI*2,true);g.fillStyle=color;g.fill('evenodd');}
      }
      for(const p of P.decks)rect(p,p.sx||p.sz?'#99efe8':p.y>12?'#ffba3d':'#13a1a9');
      for(const p of P.blocks)rect(p,p.kind==='tree'?'#5fbf6a':p.kind==='sling'?'#ff4f9a':'#bb634a');
      return;
    }
    // mezera v pásu (skok) se nekreslí
    const path = (r) => { g.beginPath(); for (let i = 0; i < r.n; i++) g[i > 0 && r.gap[i - 1] ? 'moveTo' : 'lineTo'](r.px[i] * sc + this.ox, r.pz[i] * sc + this.oz); if (r.closed) g.closePath(); };
    for (const [w, col] of [[px * 0.075, 'rgba(27,16,32,.7)'], [px * 0.04, '#fff']]) {
      for (const r of track.ribs) if (r.kind === 'branch') { path(r); g.lineWidth = w * 0.7; g.strokeStyle = col === '#fff' ? '#ffd9e8' : col; g.stroke(); }
      path(m); g.lineWidth = w; g.strokeStyle = col; g.stroke();
    }
    // startovní čára
    const a = px * 0.035; g.strokeStyle = '#ff4f8d'; g.lineWidth = px * 0.02; g.beginPath();
    g.moveTo((m.px[0] + m.rx[0] * 12) * sc + this.ox, (m.pz[0] + m.rz[0] * 12) * sc + this.oz); g.lineTo((m.px[0] - m.rx[0] * 12) * sc + this.ox, (m.pz[0] - m.rz[0] * 12) * sc + this.oz); g.stroke();
    this.dot = a;
  }

  // menu = je otevřené menu (hlášení uprostřed se schová)
  frame(menu) {
    const w = this.world, R = w.race, n = w.karts.length, np = this.panels.length;
    this.panels.forEach((P, i) => {
      const k = w.karts[i], lv = mtLevel(k, w.T);
      if (!w.arena) {
        const status = [];
        if (!R) status.push(Math.round(Math.hypot(k.vx,k.vy,k.vz)*3.6)+' km/h');
        const cue=roadCue(w,k);
        if(cue)status.push(cue);
        if (k.drift) status.push('drift '+'●'.repeat(lv)+'○'.repeat(3-lv));
        if (w.T.sport && k.draft>=1) status.push('Vyboč pro turbo');
        else if (w.T.sport && k.draft>.15) status.push('Závětří');
        if (k.pins) status.push('Kuželky ' + k.pins + (k.pins >= 6 ? ' ★★' : k.pins >= 3 ? '/6 ★' : '/3'));
        if (k.dye) status.push('barva '+['♥','★','●'][k.dye-1]);
        if (w.time-k.sorted<1.5) status.push('Správná branka');
        if (k.landingT>0) status.push('Přesný dopad');
        else if (k.passT>0) status.push('Čisté předjetí');
        else if (k.boostT>0 && !(k.starWin>0)) status.push('zrychlení');
        if (k.glide) status.push('plachtění · brzda = klesání');
        if (k.fish) status.push('rybičky '+k.fish);
        if (k.ground && k.surf) status.push(SURF[k.surf].name);
        if (!R) status.push('třída '+CLASSES[w.cls].name);
        this.set(P.line,status.join(' · '));
      }
      // trvající účinky: ikona s ubývajícím kruhem (štít, magnet, želé gumy, sirup)
      if (P.ucinky) [[k.shield, SHIELD, 4], [k.magnetT, 10, 5], [k.gripT, 8, 8], w.arena ? [k.slowIce, 2.2, 'led'] : [k.syrupT, SYRUP, 9]].forEach(([v, full, id], j) => {
        const e = P.ucinky.children[j], on = v > 0 && !k.out, st = P.uc ||= [-1, -1, -1, -1], q = on ? Math.max(1, Math.round(Math.min(1, v / full) * 60)) : 0; if (st[j] === q) return;
        if (!(st[j] > 0) !== !on || st[j] < 0) { e.hidden = !on; const src = Assets.ui[ITEM[id]?.id || id]; if (on && src) e.firstChild.style.backgroundImage = `url("${src}")`; }
        st[j] = q; e.style.setProperty('--zbyva', q * 6 + 'deg'); e.classList.toggle('konec', on && v < 1.5 && full > 3);
      });
      let big = '';
      if (R) {
        const r = R.info[i], c = P.race.children;
        this.set(c[0], w.trial ? '' : r.pos + '.'); this.set(c[1], n > 1 ? '/ ' + n : '');
        this.set(c[2], 'kolo ' + r.lap + '/' + R.laps); this.set(c[3], fmtTime(r.fin ? r.time : Math.max(0, R.t))); this.set(c[4], (np > 1 ? 'hráč ' + (i + 1) + ' ' : '') + this.tag);
        if (R.phase === 'count') big = String(Math.ceil(-R.t));
        else if (r.fin) big = n > 1 ? `Cíl · ${r.place}. místo` : 'Cíl';
        else if (R.t < 1) big = 'Start';
        else if (r.wrong) big = 'Protisměr';
        else if (R.laps > 1 && r.lap === R.laps && R.t - r.lapStart < 2.5) big = 'Poslední kolo';
      }
      if(w.arena){
        const A=w.arena,c=P.race.children,king=A.mode==='king';
        const gems=A.mode==='gems',o0=target(w,k);
        const status={
          heist:[k.score+' ♦','Náklad '+k.cargo+'/8'+(o0===A.bank?' · Trezor':'')],
          potato:[k.lives+' ♥',(A.bomb===i?'Bomba · +5 % · ':'Únik · ')+A.fuse.toFixed(1)+' s'],
          smash:[k.lives+' ♥',k.damage+' % · '+k.hits+' KO'],
          last:[k.lives+' ♥','Přežij'],
          hill:[k.heldTime.toFixed(1)+' s',(A.controller===i?'Zóna obsazena':A.challenged?'Boj o zónu':'Zóna')+' · '+Math.ceil(15-Math.max(0,R.t)%15)+' s']
        }[A.mode];
        // v Čokoládovně ukazuje šipka cestu (rampy, mosty), ne vzdušnou čarou
        const o=o0&&Math.abs(o0.y-k.y)>3?A.plan.waypoint(k,o0):o0;
        const dir=o?Math.round((Math.atan2(o.x-k.x,o.z-k.z)-k.yaw)*4/Math.PI):0;
        const lift=k.y-(A.plan.base?A.plan.base(k.x,k.z):0),floor=A.plan.decks.length?(k.y>15&&lift>3?'2. patro · ':lift>3?'1. patro · ':'Přízemí · '):'';
        const arrow=o?['↑','↖','←','↙','↓','↘','→','↗'][(dir+16)%8]+' '+Math.round(Math.hypot(o0.x-k.x,o0.z-k.z))+' m'+(o!==o0?(o0.y>k.y?' · rampa nahoru':' · dolů'):''):'';
        this.set(c[2],status?status[0]:king?k.heldTime.toFixed(1)+' s':gems?k.score+' ♦':k.lives+' 🎈');
        this.set(c[3],Math.ceil(A.seconds-Math.max(0,R.t))+' s');
        this.set(c[4],(np>1?'H'+(i+1)+' ':'')+(status?status[1]:king?(A.owner===i?'Koruna!':A.owner<0?'Střed':w.karts[A.owner].name):gems?'Lov krystalů':'Zásahy '+k.hits));
        const key=Input.itemKey(this.devs[i]||'any');
        const act=SHOOT(A.mode)?(k.shield>0?'Štít '+Math.ceil(k.shield)+' s · srazí dotykem':k.item?'Použití: '+key:k.itemT>0?'Losování…':'Dárek'):(k.reload?'Výpad za '+k.reload.toFixed(1)+' s':'Výpad · '+key);
        this.set(P.line,k.out?(k.respawn>0&&(A.mode==='blitz'||k.lives)?'Nový start':'Pohled na vedoucí auto'):floor+arrow+'  '+act);
        if(k.out)big=(A.mode==='blitz'||k.lives)?'Návrat za '+Math.ceil(k.respawn):'Vyřazen';
        else if(k.falling>0)big='Propad!';
        else if(k.exposure>0)big=A.mode==='last'?'Návrat do zóny '+(2-k.exposure).toFixed(1):'Za hranou!';
        else if(k.msgT>0)big=k.msg;
        else if(A.mode==='potato'&&A.bomb===i&&A.fuse<3)big='Bomba '+A.fuse.toFixed(1);
        else if(k.spinT>0)big='Zásah!';
        else if(k.slowIce>0)big='Led!';
        else if(k.flash>0)big=gems?'Krystal!':'+1 zásah';
      }
      // klubíčko, které letí na hráče: štítek u spodního okraje na straně, odkud přilétá
      const h = menu || !P.hrozba || w.auto[i] ? null : threat(w, k); if (P.hrozba) P.hrozba.hidden = !h;
      if (h) {
        this.set(P.hrozba.children[1], (h.safe ? 'Štít zachytí klubíčko' : h.back ? 'Klubíčko zezadu' : 'Klubíčko zepředu') + ' · ' + Math.ceil(h.d) + ' m');
        P.hrozba.className = 'hrozba' + (h.safe ? ' kryto' : h.eta < 1 ? ' blizko' : ''); P.hrozba.style.left = Math.round(50 + h.side * 16) + '%';
        const icon = Assets.ui.klubicko, st = P.hrozba.children[0].style; if (icon && !st.backgroundImage) st.background = `center / contain no-repeat url("${icon}")`;
      }
      const pulse=!menu && !w.arena && (big==='Start'||w.race?.phase==='count');
      if(pulse && P.big.textContent!==big) {
        P.big.classList.remove('launch');
        void P.big.offsetWidth;
        P.big.classList.add('launch');
      } else if(!pulse) P.big.classList.remove('launch');
      this.set(P.big, menu ? '' : big);
      // držený předmět (při losování se střídají barvy)
      const it = k.itemT > 0 ? -1 : k.item, roll = it < 0 ? w.arena ? ARENA_ROLL[(w.tick >> 3) % ARENA_ROLL.length] : 1 + (w.tick >> 3) % (ITEM.length-1) : 0;
      if (it !== P.it || roll || it===6 || (w.arena && P.ch!==k.charges)) {
        const extra=w.arena&&gear[it];
        P.ch=k.charges;
        if (P.item.classList) { P.item.classList.toggle('losuje', it < 0); if (it > 0 && P.it !== it) { P.item.classList.remove('novy'); void P.item.offsetWidth; P.item.classList.add('novy'); } }
        P.it = it; P.item.hidden = !it; this.set(P.item.children[1], extra?extra[0]:it > 0 ? ITEM[it].name+(it===6?' ×'+(k.charges||3):w.arena&&k.charges>1?' ×'+k.charges:'') : ''); this.set(P.item.children[2], extra?extra[1]:it > 0 ? (w.arena?ARENA_HINT[it]:ITEM[it].hint) : '');
        // ikona předmětu, když je načtená; jinak (a při losování) barevné kolečko
        const now = it > 0 ? it : roll, icon = now ? Assets.ui[w.arena && GEAR[now] || ITEM[now].id] : null, st = P.item.children[0].style;
        if (it) { st.background = icon ? `center / 84% no-repeat url("${icon}")` : hex(extra?extra[2]:ITEM_COL[it > 0 ? it : roll]); }
      }
    });
    // časovka: náskok a ztráta na duchy (dvakrát za sekundu, ať se číslo dá přečíst)
    if (w.trial && (w.tick % 60 < 3 || w.race.info[0].fin || !this.gapT || Math.abs(w.tick - this.gapT) > 60)) {
      this.gapT = w.tick;
      const rows = this.root.querySelectorAll('.duchove p');
      w.trial.ghosts.forEach((g, j) => { const v = w.trial.gap(g), b = rows[j]?.children[2]; if (b) { this.set(b, v === null ? '' : fmtGap(v)); b.className = v === null || Math.abs(v) < 0.05 ? '' : v < 0 ? 'vpredu' : 'vzadu'; } });
    }
    // minimapa: soupeři malé tečky, hráči větší s bílým okrajem a nahoře
    this.resize();
    const g = this.map.getContext('2d'), px = this.size; g.clearRect(0, 0, px, px); if (this.world.ways && this.world.ways.way !== this.way) { this.size = 0; this.resize(); }
    g.drawImage(this.base, 0, 0);
    if(w.arena){
      const A=w.arena,goal=A.mode==='hill'?A.zone:A.mode==='heist'?A.bank:null;
      if(goal){
        g.beginPath();g.arc(this.ox+goal.x*this.sc,this.oz+goal.z*this.sc,this.sc*(A.mode==='hill'?12:8),0,Math.PI*2);
        g.strokeStyle='#ffda44';g.lineWidth=3;g.stroke();
      }
      if(A.mode==='last'||A.mode==='smash'){
        g.beginPath();g.ellipse(this.ox,this.oz,A.rx*A.ring*this.sc,A.rz*A.ring*this.sc,0,0,Math.PI*2);
        g.lineWidth=2;g.strokeStyle='#ff3049';g.stroke();
      }
      const dots=['gems','heist'].includes(A.mode)?w.arena.gems:SHOOT(w.arena.mode)?w.items.boxes.filter(b=>b.t<=0):w.devices;
      for(const p of dots){
        if(p.wait>0)continue;
        g.fillStyle=p.t!==undefined?'#ff9ecb':p.kind==='bumper'?'#ff5588':p.value===3?'#ffe046':'#44ffff';   // dárky růžově
        g.beginPath();g.arc(this.ox+p.x*this.sc,this.oz+p.z*this.sc,px*.014,0,Math.PI*2);g.fill();
      }
    }
    if (w.trial) for (const q of w.trial.ghosts) { const o = q.run.pose(Math.max(0, R.t), GHOST); if (!o || q.time && R.t > q.time) continue; g.beginPath(); g.arc(o.x * this.sc + this.ox, o.z * this.sc + this.oz, this.dot * 1.05, 0, 6.2832); g.fillStyle = hex(q.color); g.fill(); g.lineWidth = px * 0.01; g.strokeStyle = 'rgba(27,16,32,.9)'; g.stroke(); }
    for (let i = w.karts.length - 1; i >= 0; i--) {
      if(w.karts[i].out)continue;
      const o = w.karts[i], me = i < np, x = o.x * this.sc + this.ox, y = o.z * this.sc + this.oz, rad = this.dot * (me ? 1.5 : 1);
      if(w.arena?.mode==='potato'&&w.arena.bomb===i){g.beginPath();g.arc(x,y,rad*2,0,Math.PI*2);g.fillStyle='#ff2637';g.fill();}
      if(w.arena?.owner===i){g.beginPath();g.arc(x,y,rad*1.72,0,Math.PI*2);g.fillStyle='#ffda28';g.fill();}
      g.beginPath(); g.arc(x, y, rad, 0, 6.2832); g.fillStyle = hex(LOOK[o.look].kart); g.fill(); g.lineWidth = px * (me ? 0.016 : 0.008); g.strokeStyle = me ? '#fff' : 'rgba(27,16,32,.9)'; g.stroke();
    }
  }
}
