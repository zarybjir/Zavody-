// ---------- Pozadí kreslené nakonec ----------
// Obloha a obzor se kreslí až po pevných tělesech, v nejzazší hloubce a s testem hloubky: výpočet barvy proběhne
// jen v bodech, kde je pozadí opravdu vidět. Průhledné plochy kreslí three.js vždy až po nich.
export const FAR = 'gl_Position.z=gl_Position.w*.999999;';
export function farLast(mesh, order = 1000) {
  const m = mesh.material, before = m.onBeforeCompile;
  m.depthTest = true; m.depthWrite = false; mesh.renderOrder = order;
  m.onBeforeCompile = function (s, r) { before.call(this, s, r); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + FAR); };
  const key = m.customProgramCacheKey; m.customProgramCacheKey = function () { return key.call(this) + '/pozadi'; };
  return mesh;
}
