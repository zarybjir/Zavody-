// ---------- Příprava grafické karty při nahrávání ----------
// Sítě, textury a shadery se na kartu nahrávají až při prvním vykreslení. Za jízdy by to znamenalo trhnutí v místě, kde se objekt
// poprvé objeví, proto se tady jednou „vykreslí“ úplně všechno, i skryté a vzdálené věci: z každé sítě jediný trojúhelník do plochy
// 1×1 bod. Data se přitom nahrají celá a shadery se sestaví i pro stíny. Vzhled scény se nemění.
// extra = vzory věcí, které vzniknou až za jízdy; done = skupiny připravené už dřív (další závod na stejné trati)
export function warmUp(renderer, scene, camera, extra = [], done = []) {
  const undo = [], ranges = new Set(), set = (o, k, v) => { if (o[k] !== v) { const old = o[k]; undo.push(() => { o[k] = old; }); o[k] = v; } };
  const visit = (o, shown, ready) => {
    shown = shown && o.visible; ready ||= done.includes(o);
    if (o.isLight) { set(o, 'visible', shown); return; }   // počet světel určuje podobu shaderů, skrytá světla zůstanou skrytá
    set(o, 'visible', true); if (o.isLOD) set(o, 'autoUpdate', false);
    if (o.isMesh || o.isPoints || o.isLine || o.isSprite) {
      if (ready) set(o.layers, 'mask', 0); else set(o, 'frustumCulled', false); const g = o.geometry;
      if (o.isInstancedMesh && o.instanceMatrix.count > 0) set(o, 'count', 1);
      if (o.isBatchedMesh && o._multiDrawCounts?.length) {   // síť kreslená po rozsazích: jeden rozsah o jednom trojúhelníku
        const st = o._multiDrawStarts, cn = o._multiDrawCounts, s0 = st[0], c0 = cn[0]; undo.push(() => { st[0] = s0; cn[0] = c0; }); st[0] = 0; cn[0] = 3; set(o, '_multiDrawCount', 1);
      }
      if (g && !g.groups.length && !ranges.has(g)) { ranges.add(g); const { start, count } = g.drawRange; undo.push(() => g.setDrawRange(start, count)); g.setDrawRange(0, 3); }
    }
    for (const c of o.children) visit(c, shown, ready);
  };
  for (const o of extra) scene.add(o);
  visit(scene, true);
  // Stíny kreslí jeden sdílený materiál a jeho podoba se jinak volí podle předchozího objektu; tady se sestaví všechny podoby.
  const draw = renderer.renderBufferDirect; renderer.renderBufferDirect = function (cam, sc, g, m, ...rest) { if (m.isMeshDepthMaterial) m.needsUpdate = true; return draw.call(this, cam, sc, g, m, ...rest); };
  undo.push(() => { renderer.renderBufferDirect = draw; });
  try { renderer.setScissorTest(true); renderer.setViewport(0, 0, 1, 1); renderer.setScissor(0, 0, 1, 1); renderer.render(scene, camera); }
  finally { for (let i = undo.length - 1; i >= 0; i--) undo[i](); for (const o of extra) scene.remove(o); renderer.setScissorTest(false); }
}
