// Zdroje vlastněné scénou uvolnit jednou. GLB a dlouhodobé cache označené shared/keep ponechat.
export function disposeVisual(root){
 if(!root)return;
 const geometries=new Set(),shared=new Set(),materials=new Set(),textures=new Set(),instances=new Set();
 root.removeFromParent();
 root.traverse(n=>{
  if(!n.isMesh)return;
  if(n.isInstancedMesh&&!instances.has(n)){instances.add(n);n.dispose();}
  if(n.geometry)(n.userData.shared?shared:geometries).add(n.geometry);
  for(const m of (Array.isArray(n.material)?n.material:[n.material])){
   if(!m||m.userData.keep)continue;
   materials.add(m);
   for(const t of m.userData.ownedTextures||[])textures.add(t);
  }
 });
 for(const t of textures)t.dispose();
 for(const g of geometries)if(!shared.has(g))g.dispose();
 for(const m of materials)m.dispose();
}
