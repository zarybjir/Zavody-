// Použij pouze místní vendored Three.js, žádné npm ani síť.
export async function resolve(specifier,context,nextResolve){
 if(specifier==='three')return {url:new URL('../lib/three.module.min.js',import.meta.url).href,shortCircuit:true};
 return nextResolve(specifier,context);
}
