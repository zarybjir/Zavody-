// Průhled na vlastní auto: soupeř, který se dostane mezi kameru a hráče, se v obraze rastrem zprůhlední.
// Platí jen pro část auta blíž ke kameře než hráč a poblíž osy pohledu; každý výřez má vlastní hodnoty.
const near = { value: { x: 0, y: 0, z: 0 } };   // x = hloubka, před kterou se auta skrývají, y = střed výřezu (px), z = šířka jednoho bodu v hloubce 1 m
const done = new WeakSet();

export function seeThrough(root) {
  root.traverse((o) => { for (const m of [].concat(o.material || [])) patch(m); });
}
export function patch(m) {
  if (done.has(m) || m.transparent || m.isShaderMaterial) return;
  done.add(m);
  const compile = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + '|pruhled';
  m.onBeforeCompile = function (s, r) {
    compile.call(this, s, r);
    s.uniforms.uPruhled = near;
    s.fragmentShader = 'uniform vec3 uPruhled;\n' + s.fragmentShader.replace('void main() {', `void main() {
      if(uPruhled.x>.1){
        float pD=1./gl_FragCoord.w, pX=abs(gl_FragCoord.x-uPruhled.y)*uPruhled.z*pD;
        float pF=(1.-smoothstep(uPruhled.x-1.5,uPruhled.x,pD))*(1.-smoothstep(2.0,3.6,pX))*.90;
        vec2 pP=mod(floor(gl_FragCoord.xy),4.); vec2 pA=mod(pP,2.), pB=floor(pP*.5);
        float pT=(4.*mod(pA.x*2.+pA.y*3.,4.)+mod(pB.x*2.+pB.y*3.,4.)+.5)/16.;
        if(pT<pF)discard;
      }`);
  };
  m.needsUpdate = true;
}
// nastavení před vykreslením výřezu; bez hráče se průhled vypne (menu, přelet trati)
export function aim(cam, pos, x, w, ratio) {
  if (!pos) { near.value.x = 0; return; }
  const e = cam.matrixWorldInverse.elements, depth = -(e[2] * pos.x + e[6] * pos.y + e[10] * pos.z + e[14]);
  near.value.x = depth - 2.7; near.value.y = (x + w / 2) * ratio;
  near.value.z = 2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect / (w * ratio);
}
