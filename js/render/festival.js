import { boxUV, skinMat } from './workshop-surfaces.js';
// Jediná síť pro celý pás hor. Vnitřní okraj je až za čtvercem terénu.
import * as THREE from 'three';
import { hash } from '../sim/scenery.js';

export function skyline(root, half, theme, low) {
  const pos = [], colors = [], indices = [], c = new THREE.Color();
  const segments = low ? 16 : 32, count = low ? 25 : 39;
  for (let i = 0; i < count; i++) {
    const a = i * 2 * Math.PI / count, u = Math.cos(a), v = Math.sin(a);
    const r = 42 + hash(i, 2, 91) * 47, h = 26 + hash(i, 4, 91) ** 2 * 80;
    const d = (half + r) / Math.max(Math.abs(u), Math.abs(v));
    const base = theme.hills[i % theme.hills.length];
    // Karamel, světlá náplň, stékající poleva a zakulacený vršek.
    const rings = [[1,-.45,base,.38],[.94,.27,base,.78],[.93,.29,0xffddb4,1],
      [.91,.34,0xffefcd,1],[.9,.36,base,.83],[.68,.72,base,1],
      [.71,.73,0xffd5de,.83],[.72,.77,0xfff6eb,1],[.64,.9,0xfff6eb,1],
      [.39,.97,0xfff6eb,1],[0,1,0xfff6eb,1]];
    for (const [k, [width, height, color, shade]] of rings.entries()) {
      c.set(color).multiplyScalar(shade);
      for (let j = 0; j < segments; j++) {
        const t = j * 2 * Math.PI / segments, p = pos.length / 3;
        const drip = k >= 5 && k <= 7 ? .085 * Math.max(0, Math.sin(5*t+i)) ** 2 : 0;
        const radius = r * width * (.94 + .04 * Math.sin(6*t + i));
        pos.push(d*u + radius*Math.cos(t), h*(height-drip), d*v + radius*Math.sin(t));
        colors.push(c.r, c.g, c.b);
        if (k) {
          const q = j === segments - 1 ? p - j : p + 1;
          indices.push(p-segments, p, q, p-segments, q, q-segments);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices); geo.computeVertexNormals();
  root.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })));
}

// Trsy máty. Barvu listů upravuje instance, kořeny zůstávají na místě.
export function mint(clock) {
  const pos = [], colors = [], c = new THREE.Color();
  const point = (x,y,z,color) => { pos.push(x,y,z); c.set(color); colors.push(c.r,c.g,c.b); };
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, x = Math.cos(a), z = Math.sin(a), h = i % 2 ? .39 : .66;
    const p=(d,w,y,c)=>point(d*x+w*z,y,d*z-w*x,c);
    // Mátový list s hřbetem a zubatou hranou, nikoli jediný trojúhelník.
    for(const side of [-1,1]){
      const root=[0,0,-.04,0x24664d], center=[.25,0,h*.72,0x89e69a], edge1=[.16,side*.13,h*.41,0x36a86b], edge2=[.35,side*.18,h*.73,0x46c982], edge3=[.47,side*.09,h*.89,0x76d993], tip=[.60,0,h,0xc7f6a1];
      for(const tri of [[root,edge1,center],[edge1,edge2,center],[center,edge2,edge3],[center,edge3,tip]])for(const v of tri)p(...v);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
  g.computeVertexNormals(); boxUV(g, .45);
  const mat = skinMat(new THREE.MeshLambertMaterial({ vertexColors:true, side:THREE.DoubleSide }), 'jelly');   // jemná struktura listu
  mat.onBeforeCompile = shader => {
    shader.uniforms.windTime = clock;
    shader.vertexShader = 'uniform float windTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      transformed.x += position.y * position.y * .24 * sin(windTime*2.2 + dot(instanceMatrix[3].xz, vec2(.53,.32)));
    `);
  };
  return { g, mat };
}

// Zrnka cukru zpod zadních kol v souřadnicích světa. Jedna dávka i při hře čtyř hráčů.
export function sugarTrail(root, low) {
  const limit = low ? 40 : 144, dummy = new THREE.Object3D();
  const mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial(), limit);
  mesh.setColorAt(0, new THREE.Color());   // barvy kusů jsou součástí shaderu, proto existují od začátku
  mesh.frustumCulled = false; mesh.count = 0; root.add(mesh);
  const grains = Array.from({length:limit}, () => ({born:-1, color:new THREE.Color()}));
  let cursor = 0, last = -1;
  return (world, cars, enabled) => {
    if (!enabled) { mesh.visible = false; last = -1; return; }
    const t = world.time;
    if (last < 0 || t < last) { last = -1; for (const p of grains) p.born = -1; }
    if (t - last >= (low ? .055 : .03)) {
      last = t;
      for (let i = 0; i < Math.max(1,world.humans); i++) {
        const k = world.karts[i], car = cars[i];
        if (!k.ground || k.resT > 0 || Math.abs(k.vf) < 6 || !(k.boostT > 0 || k.drift || k.surf===2)) continue;
        const x = Math.sin(car.yaw), z = Math.cos(car.yaw);
        for (const side of [-1,1]) {
          const p = grains[cursor], seed = world.tick + cursor;
          cursor = (cursor+1)%limit;
          p.born = t; p.x = car.g.position.x - x + side*.72*z; p.y = car.g.position.y+.22;
          p.z = car.g.position.z - z - side*.72*x;
          p.vx = side*z*1.7 - x*(k.boostT>0?5:2); p.vz = -side*x*1.7 - z*(k.boostT>0?5:2); p.vy = 1.5 + hash(seed,i,9)*2;
          p.life=k.surf===2&&!k.drift&&k.boostT<=0?.56:.4;p.dust=k.surf===2&&!k.drift&&k.boostT<=0;
          p.color.set(p.dust?0xe8c08a:hash(seed,i,7)<.4?0xfff6db:k.boostT>0?0xffac29:0x64edff);
        }
      }
    }
    let n = 0;
    for (const p of grains) {
      const age = t - p.born;
      if (p.born < 0 || age < 0 || age >= p.life) continue;
      dummy.position.set(p.x+p.vx*age,p.y+age*(p.vy-5*age),p.z+p.vz*age);
      dummy.rotation.set(age*9,age*14,0);
      const s = (p.dust?.15:.095)*(1-age/p.life);
      dummy.scale.set(s,1.8*s,s); dummy.updateMatrix();
      mesh.setMatrixAt(n,dummy.matrix); mesh.setColorAt(n++,p.color);
    }
    mesh.visible = n > 0; mesh.count = n;
    if (n) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  };
}
