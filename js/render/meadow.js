// Jednotkové modely pro existující instance. Kmen zachovává poloměr lízátka 0,1 s.
// Barva instance mění jen korunu, polevu nebo okvětní lístky.
import * as THREE from 'three';
import { mergeParts, tintMat } from './merge.js';

export function meadowModels(G, materials, low) {
  const parts = [], c = new THREE.Color();
  function add(geo, color, tint = 0) {
    const p = geo.attributes.position, rgb = new Float32Array(p.count * 3);
    c.set(color);
    for (let i=0; i<p.count; i++) c.toArray(rgb, i*3);
    geo.setAttribute('color', new THREE.BufferAttribute(rgb,3));
    parts.push({geo, k:tint});
  }
  function finish(name) {
    G[name] = mergeParts(parts);
    materials[name] = tintMat(!low,name==='hill'?'cake':'foliage');
    for (const part of parts) part.geo.dispose();
    parts.length = 0;
  }
  const round = (x,y,z,r,h,color,tint=0) =>
    add(new THREE.SphereGeometry(1,low?6:9,low?4:6).scale(r,h,r).translate(x,y,z),color,tint);

  // Čokoládové větve, tři bochánky šlehané pěny a višně.
  add(new THREE.CylinderGeometry(.075,.105,1.08,7).translate(0,.44,0),0x914529);
  for (const sign of [-1,1]) {
    add(new THREE.CylinderGeometry(.045,.07,.53,5).rotateZ(sign*.85).translate(-sign*.18,.79,0),0xb86233);
    round(sign*.32,1.08+sign*.06,sign*.08,.37,.35,0xd3e5ec,1);
  }
  round(0,1.34,0,.45,.41,0xffffff,1);
  if (!low) for (let i=0; i<7; i++) {
    const a=i*2.4, r=i%2?.38:.44;
    add(new THREE.IcosahedronGeometry(.073).translate(r*Math.cos(a),1.25+.21*Math.sin(i*4),r*Math.sin(a)),0xff3d55);
  }
  finish('orchard');

  // Nízké kopce s vrstvou džemu, zaoblený vrch tvoří pistáciová poleva.
  const band = (points,color,tint) => add(new THREE.LatheGeometry(
    points.map(([r,y])=>new THREE.Vector2(r,y)),low?12:22),color,tint);
  band([[1,0],[.99,.29],[.98,.37]],0xc87b43,0);
  band([[.98,.37],[1,.4],[.99,.48],[.96,.5]],0xffe6aa,0);
  band([[.96,.5],[.98,.55],[.95,.64]],0xde5860,0);
  band([[.95,.64],[1,.65],[1,.73],[.92,.84],[.69,.95],[.42,.99],[0,1]],0xffffff,1);
  finish('hill');

  add(new THREE.CylinderGeometry(.035,.045,.58,5).translate(0,.24,0),0x308852);
  for (let i=0; i<6; i++) {
    const a=i*Math.PI/3;
    add(new THREE.OctahedronGeometry(1).scale(.12,.19,.085).translate(0,.18,0)
      .rotateZ(a).rotateX(-.48).translate(0,.59,0),0xffffff,1);
  }
  add(new THREE.IcosahedronGeometry(.145).translate(0,.63,.08),0xffac20);
  finish('flower');
}
