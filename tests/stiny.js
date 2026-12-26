// Výběr kusů do mapy stínů: vpředu jsou kusy v dosahu, barvy zůstanou u svých kusů a hlavní průchod kreslí všechno.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { shadowFrustum, shadowPieces } from '../js/render/stiny.js';
const sun = new THREE.DirectionalLight(); sun.castShadow = true; const c = sun.shadow.camera; c.left = c.bottom = -20; c.right = c.top = 20; c.near = 1; c.far = 200; c.updateProjectionMatrix();
const at = (x) => { sun.target.position.set(x, 0, 0); sun.position.set(x, 80, 0.01); return shadowFrustum(sun); };
const m = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial(), 11), M = new THREE.Matrix4(), C = new THREE.Color();
for (let i = 0; i < 11; i++) { m.setMatrixAt(i, M.makeTranslation(i * 30, 0, 0)); m.setColorAt(i, C.setRGB(i / 16, 0, 0)); }
m.computeBoundingSphere(); const pick = shadowPieces(m);
for (const [x, want] of [[0, [0]], [300, [10]], [135, [4, 5]], [0, [0]]]) {
  pick(at(x)); assert.equal(m.userData.inShadow, want.length); const all = [];
  for (let j = 0; j < 11; j++) { m.getMatrixAt(j, M); m.getColorAt(j, C); const i = Math.round(M.elements[12] / 30); all.push(i); assert(Math.abs(C.r - i / 16) < 1e-6, 'barva patří ke kusu'); }
  assert.deepEqual(all.slice(0, want.length).sort(), want); assert.deepEqual([...all].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  m.onBeforeShadow(); assert.equal(m.count, want.length); m.onAfterShadow(); assert.equal(m.count, 11);
}
const v = m.instanceMatrix.version; pick(at(1)); assert.equal(m.instanceMatrix.version, v, 'beze změny výběru se nic nenahrává');
sun.castShadow = false; assert.equal(shadowFrustum(sun), null); pick(null);
console.log('výběr do stínů OK');
