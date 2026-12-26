// Půlnoční symfonie: stavitel scény. Tvar trati je v tracks/pulnocni-symfonie.js, stroje v rytmu v js/sim/symfonie.js.
// Jezero je zrcadlo: nad kvalitou „nízká“ se pod hladinu vloží převrácené kopie nástrojů a hladina je přes ně poloprůhledná.
import * as T from 'three';
import { makeKit } from './cukrovar/kit.js';
import { buildRoad } from './cukrovar/road.js';
import { PARS, GLOW, makeEnv, makeUniforms, buildSky, buildSpots, beatLight } from './symfonie/svetlo.js';
import { buildSurfaces } from './symfonie/silnice.js';
import { buildFabrics } from './symfonie/latky.js';
import { buildInstruments } from './symfonie/nastroje.js';

const AIMS = [
  { x: -30, z: -96, y: 6, rx: 46, rz: 5, r: 15, k: 0.55, v: 0.5, from: [40, 74, 40] }, { x: 125, z: -60, y: 0, rx: 34, rz: 30, r: 17, k: 0.6, v: 0.42, from: [214, 80, 20] },
  { x: -60, z: -24, y: 12, rx: 42, rz: 16, r: 17, k: 0.6, v: 0.46, from: [-60, 84, 70] }, { x: -165, z: 68, y: 6, rx: 14, rz: 44, r: 16, k: 0.6, v: 0.5, from: [-96, 76, 90] },
  { x: -205, z: 160, y: 2, rx: 40, rz: 22, r: 18, k: 0.55, v: 0.4, from: [-200, 88, 236] }, { x: -262, z: -50, y: 7, rx: 18, rz: 50, r: 17, k: 0.6, v: 0.44, from: [-330, 78, -20] }];

export function buildSymphony(track, quality, tex = {}, names = false) {
  const low = quality === 'low', U = makeUniforms(), env = makeEnv(low), kit = makeKit(track, quality, { ...tex, 's-odraz': env }, names, { key: 'symfonie/', env: 's-odraz', pars: PARS(low), glow: GLOW, uniforms: U }), { root } = kit; root.name = 'Půlnoční symfonie';
  buildFabrics(kit); const surf = buildSurfaces(kit, U); buildRoad(kit, track); const { moving } = buildInstruments(kit, U, surf), spots = buildSpots(kit, U, AIMS), sky = buildSky(kit, U);
  kit.finish(); const flow = root.userData.flow, stat = []; let mirror = null, twins = [];
  if (!low) {   // zrcadlový svět: kopie sdílejí geometrii i materiály, jen jsou převrácené kolem hladiny
    const skip = /^(Obloha|Hladina jezera|Kužel světla|Tónový kruh)$/; mirror = new T.Group(); mirror.name = 'Zrcadlo'; mirror.scale.y = -1; mirror.position.y = 2 * track.def.symfonie.lake;
    root.updateMatrixWorld(true); const all = []; root.traverse((o) => { if (o.isMesh && !skip.test(o.name)) all.push(o); });
    for (const o of all) { const dyn = moving.some((g) => { for (let p = o; p; p = p.parent) if (p === g) return true; return false; }) || o.name === 'Nota', c = o.isInstancedMesh ? new T.InstancedMesh(o.userData.lod?.far || o.geometry, o.material, o.count) : new T.Mesh(o.geometry, o.material); if (o.isInstancedMesh) { c.instanceMatrix = o.instanceMatrix; c.instanceColor = o.instanceColor; } c.name = 'Odraz'; c.matrixAutoUpdate = false; c.matrix.copy(o.matrixWorld); if (dyn) twins.push([c, o]); else stat.push(c); mirror.add(c); }
    root.add(mirror); }
  for (const m of Object.values(kit.mats)) (m.userData.ownedTextures ||= []); kit.mats.road.userData.ownedTextures.push(env);
  root.userData.flow = (t, weather, world) => { const q = world?.time ?? t; beatLight(U, q); surf.move(q, world); flow(t, weather, world); spots.move(q, U.uBeat.value); for (const [c, o] of twins) { o.updateWorldMatrix(true, false); c.matrix.copy(o.matrixWorld); c.matrixWorldNeedsUpdate = true; } };
  root.userData.eye = (cam) => { kit.detail(cam); sky.eye(cam); spots.face(cam); };
  return root;
}
