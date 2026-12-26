// ---------- Výběr kusů do mapy stínů ----------
// Mapa stínů sahá jen kousek kolem auta, instancovaná síť by se do ní ale kreslila vždycky celá. Kusy v dosahu stínů se proto
// drží na začátku seznamu a do stínů se pošle jen jejich počet. Na obraz to nemá vliv, vynechané kusy leží mimo mapu.
import * as THREE from 'three';

// omezí počet kusů ve stínovém průchodu na mesh.userData.inShadow
export function limitShadow(mesh) {
  let full = 0;
  mesh.onBeforeShadow = () => { full = mesh.count; mesh.count = Math.min(full, mesh.userData.inShadow ?? full); };
  mesh.onAfterShadow = () => { mesh.count = full; };
}
// obalové koule jednotlivých kusů
export function pieceSpheres(mesh, reserve = 0) {
  const g = mesh.geometry, M = new THREE.Matrix4(); if (!g.boundingSphere) g.computeBoundingSphere();
  return Array.from({ length: mesh.count }, (_, i) => { mesh.getMatrixAt(i, M); const s = g.boundingSphere.clone().applyMatrix4(M); s.radius += reserve; return s; });
}
// Pevná instancovaná síť (domy, ploty). Vrátí funkci (záběr stínů), která přerovná kusy, jen když se výběr změní.
export function shadowPieces(mesh) {
  const n = mesh.count, spheres = pieceSpheres(mesh), order = Uint32Array.from({ length: n }, (_, i) => i), next = new Uint32Array(n);
  const M = mesh.instanceMatrix, K = mesh.instanceColor, m0 = M.array.slice(), c0 = K?.array.slice(); limitShadow(mesh);
  return (light) => {
    if (!light || !mesh.visible || !light.intersectsSphere(mesh.boundingSphere)) return;
    let a = 0, b = n; for (let i = 0; i < n; i++) if (light.intersectsSphere(spheres[i])) next[a++] = i; else next[--b] = i;
    mesh.userData.inShadow = a; let same = true; for (let i = 0; i < n && same; i++) same = order[i] === next[i]; if (same) return;
    for (let j = 0; j < n; j++) { const i = order[j] = next[j]; for (let q = 0; q < 16; q++) M.array[j * 16 + q] = m0[i * 16 + q]; if (K) for (let q = 0; q < 3; q++) K.array[j * 3 + q] = c0[i * 3 + q]; }
    M.needsUpdate = true; if (K) K.needsUpdate = true;
  };
}
// záběr mapy stínů pro současnou polohu slunce (stejný, jaký použije three.js)
export function shadowFrustum(sun) {
  if (!sun.castShadow) return null;
  sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); sun.shadow.updateMatrices(sun); return sun.shadow.getFrustum();
}
