// Modely a efekty bonusů: platná geometrie všech modelů a částice při sebrání krabice, zásahu, štítu a návratu času.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { bonusGeo, bonusMat } from '../js/render/bonus-modely.js';
import { BonusFx, HELD, bonusSamples } from '../js/render/bonusy.js';
import { ITEM } from '../js/sim/items.js';
assert.equal(HELD.length, ITEM.length, 'každý předmět má model');
for (const m of bonusSamples()) { const g = m.geometry; for (const n of ['position', 'normal', 'color']) assert(g.attributes[n].array.every(Number.isFinite), n); assert(g.boundingSphere.radius > 0.3 && g.boundingSphere.radius < 2); assert(g.attributes.position.count / 3 < 13000); }
assert.equal(bonusGeo('magnet'), bonusGeo('magnet')); assert.equal(bonusMat(), bonusMat());
const scene = new THREE.Scene(), kart = (id) => ({ id, x: id * 5, y: 0, z: 0, vx: 0, vz: 12, vf: 12, ground: true, item: 0, itemT: 0, spinT: 0, shield: 0, boostT: 0, waveT: 0, magnetT: 0, gripT: 0, blockT: 0 });
const w = { tick: 0, humans: 1, karts: [kart(0), kart(1)], items: { boxes: [{ x: 1, y: 0, z: 1, t: 0 }], fish: [{ x: 1, y: 0, z: 2, t: 0 }], ents: [] } }, cars = w.karts.map((k) => ({ yaw: 0, g: { position: new THREE.Vector3(k.x, 0, 0) } }));
const fx = new BonusFx(scene, w), step = (t) => { const i = fx.p.i; fx.frame(cars, t, false); return (fx.p.i - i + fx.p.max) % fx.p.max; };
step(1); assert.equal(step(1.02), 0, 'v klidu žádné částice'); assert(!fx.p.mesh.visible);
w.items.boxes[0].t = 2; assert(step(1.04) > 20, 'sebrání krabice'); assert.equal(step(1.06), 0, 'jen jednou'); assert(fx.p.mesh.visible);
w.items.fish[0].t = 8; assert(step(1.08) > 3); w.karts[0].spinT = 1; assert(step(1.1) > 20, 'zásah'); w.karts[0].shield = 8; assert(step(1.12) > 5); w.karts[0].shield = 0; assert(step(1.14) > 20, 'rozbití štítu');
const ball = { type: 'ball', x: 0, y: 0, z: 3, vx: 0, vz: 30 }; w.items.ents.push(ball); step(1.16); for (let i = 1; i < 60; i++) { ball.z += 1; step(1.16 + i * 0.02); } assert(fx.thread.visible && fx.tp.array.every(Number.isFinite), 'vlákno');
w.items.ents.length = 0; for (let i = 0; i < 40; i++) step(2.4 + i * 0.02); assert(!fx.thread.visible && !fx.threads.size, 'vlákno se smotá');
w.karts[1].syrupT = 3; assert(step(3.21) > 10, 'sirup'); w.karts[1].spinT = 1; assert.equal(step(0.5), 0, 'návrat času efekty jen vyčistí'); assert(!fx.p.mesh.visible); fx.dispose(); assert.equal(scene.children.length, 0);
// aréna: každý druh záznamu v arena.fx se projeví jednou, vlny se kreslí jen během svého trvání
const { gear } = await import('../js/sim/weapons.js'), { GEAR, ARENA_ROLL } = await import('../js/render/bonusy.js'); for (const id in gear) assert(bonusGeo(GEAR[id]) && ARENA_ROLL.includes(+id), 'zbraň ' + id);
const AW = { ...w, tick: 0, arena: { fx: [] }, items: { boxes: [], fish: [], ents: [] }, karts: [kart(0), kart(1)] }, ax = new BonusFx(scene, AW), go = (t) => { const i = ax.p.i; ax.frame(cars, t, false); return (ax.p.i - i + ax.p.max) % ax.p.max; };
go(1); let T = 1; for (const weapon of [undefined, 5, 7, 10]) { const e = { x: 0, y: 0, z: 5, r: 14, color: 0xff85bf, t: 0.1, weapon }; AW.arena.fx.push(e); assert(go(T += 0.01) > 15, 'výbuch ' + weapon); assert.equal(go(T += 0.01), 0, 'jen jednou'); assert.equal(ax.waves.filter((m) => m.visible).length, weapon === 5 || weapon === 7 ? 1 : 0); e.t = 1; go(T += 0.01); assert(!ax.waves.some((m) => m.visible)); }
AW.items.ents.push({ type: 'ball', weapon: 6, owner: 1, x: 0, y: 0, z: 9, vx: 0, vz: 40 }); go(T += 0.01); assert(ax.thread.visible, 'lano přísavky'); AW.items.ents.length = 0; go(T += 0.01); go(T += 0.01); assert(!ax.thread.visible); ax.dispose(); assert.equal(scene.children.length, 0);
console.log('modely a efekty bonusů OK');
