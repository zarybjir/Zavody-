// Příprava grafické karty při nahrávání: vykreslí se úplně všechno a scéna zůstane přesně taková, jaká byla.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { warmUp } from '../js/render/predehrev.js';
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), geo = () => new THREE.BoxGeometry(), mat = new THREE.MeshBasicMaterial();
const far = new THREE.Mesh(geo(), mat); far.position.set(0, 0, 1e4);
const hidden = new THREE.Group(); hidden.visible = false; const inside = new THREE.Mesh(geo(), mat); inside.geometry.clearGroups(); inside.geometry.setDrawRange(6, 12); const lamp = new THREE.PointLight(); hidden.add(inside, lamp);
const crowd = new THREE.InstancedMesh(geo(), mat, 9); crowd.count = 0; crowd.castShadow = true;
const lod = new THREE.LOD(); lod.addLevel(new THREE.Mesh(geo(), mat), 0); lod.addLevel(new THREE.Mesh(geo(), mat), 50); lod.levels[1].object.visible = false;
const ready = new THREE.Group(), old = new THREE.Mesh(geo(), mat); ready.add(old);
const parts = new THREE.Mesh(geo(), mat); Object.assign(parts, { isBatchedMesh: true, _multiDrawStarts: new Int32Array([12, 0]), _multiDrawCounts: new Int32Array([9, 0]), _multiDrawCount: 0 });
scene.add(far, hidden, crowd, lod, ready, parts);
const state = () => { const a = []; scene.traverse((o) => a.push([o.uuid, o.visible, o.frustumCulled, o.count, o.autoUpdate, o.layers.mask, o._multiDrawCount, o._multiDrawStarts && [...o._multiDrawStarts, ...o._multiDrawCounts], o.geometry && { ...o.geometry.drawRange }])); return JSON.stringify(a); };
const before = state(), extra = new THREE.Mesh(geo(), mat), drawn = []; let fail = false;
const own = function (c, s, g, m) { return m; };
const R = { renderBufferDirect: own, setScissorTest() {}, setViewport() {}, setScissor() {}, render(sc) {
  const depth = new THREE.MeshDepthMaterial(), v = depth.version; this.renderBufferDirect(null, null, null, depth); assert(depth.version > v, 'podoba stínového materiálu se hledá pro každý objekt');
  sc.traverseVisible((o) => { if (o.isMesh && o.layers.test(cam.layers)) { drawn.push(o); assert(!o.frustumCulled); if (o.isInstancedMesh) assert.equal(o.count, 1); if (!o.geometry.groups.length) assert.equal(o.geometry.drawRange.count, 3); } });
  assert.deepEqual([parts._multiDrawCount, parts._multiDrawStarts[0], parts._multiDrawCounts[0]], [1, 0, 3]);
  assert(!lamp.visible, 'skryté světlo zůstává skryté'); if (fail) throw new Error('výpadek');
} };
warmUp(R, scene, cam, [extra]);
for (const o of [far, inside, crowd, ...lod.levels.map((l) => l.object), old, extra]) assert(drawn.includes(o));
assert.equal(state(), before, 'scéna je beze změny'); assert.equal(R.renderBufferDirect, own); assert.equal(extra.parent, null);
drawn.length = 0; warmUp(R, scene, cam, [], [ready, undefined]); assert(!drawn.includes(old) && drawn.includes(far)); assert.equal(state(), before);
fail = true; assert.throws(() => warmUp(R, scene, cam, [extra]), /výpadek/); assert.equal(state(), before); assert.equal(R.renderBufferDirect, own); assert.equal(extra.parent, null);
console.log('příprava při nahrávání OK');
