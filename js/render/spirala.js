// Čokoládová spirála. Všechna pevná tělesa tvoří jednu síť, proudy druhou.
// Animace běží na GPU ze stejného času jako okolní dekorace.
import * as THREE from 'three';
import { mergeParts } from './merge.js';

const dark = 0x4c1932, cocoa = 0x81342e, fudge = 0xac5035, cream = 0xffefd0;
const gold = 0xffbd3c, raspberry = 0xd51b55, mint = 0x26c4af;
const tau = 2*Math.PI;

export function buildSpiral(root, track, quality) {
  const low = quality === 'low', n = low ? 12 : 24;
  const solid = [], streams = [], color = new THREE.Color();
  let origin = new THREE.Vector3(100,0,65), yaw = 0;
  function add(geo, tint, x,y,z, flowing = false) {
    geo.translate(x,y,z).rotateY(yaw).translate(origin.x,origin.y,origin.z);
    const rgb = new Float32Array(geo.attributes.position.count*3);
    color.set(tint);
    for (let i=0; i<rgb.length; i+=3) color.toArray(rgb,i);
    geo.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    (flowing ? streams : solid).push({geo,k:0});
  }
  function drum(x,z,lo,hi,r,c,top=r,seg=n) {
    add(new THREE.CylinderGeometry(top,r,hi-lo,seg),c,x,(lo+hi)/2,z);
  }
  function pearl(x,y,z,r,c,h=r) {
    add(new THREE.SphereGeometry(1,low?8:12,low?5:8).scale(r,h,r),c,x,y,z);
  }
  function band(x,y,z,r,t,c) {
    add(new THREE.TorusGeometry(r,t,low?5:8,n*2).rotateX(Math.PI/2),c,x,y,z);
  }
  function fall(x,z,lo,hi,r) {
    add(new THREE.CylinderGeometry(r*1.1,r,hi-lo,low?10:18),0x8c3424,x,(hi+lo)/2,z,true);
    for (let i=0;i<7;i++) {
      const a=i*tau/7;
      pearl(x+r*Math.sin(a),lo+.2,z+r*Math.cos(a),r*.62,i%2?fudge:cocoa);
    }
  }
  // Tři patra Sachrova dortu, ganache stéká po obvodu z horních mís.
  for (let tier=0;tier<3;tier++) {
    const y = tier*27, r = 43-tier*8, seg = n*2;
    drum(0,0,y-4,y+24,r,cocoa,r,seg);
    for (const [h,c] of [[4,gold],[7,cream],[14,raspberry],[16,cream],[22,dark]]) {
      drum(0,0,y+h,y+h+1.6,r+.35,c,r+.35,seg);
    }
    drum(0,0,y+23,y+27,r+2,dark,r+2,seg);
    band(0,y+26,0,r+2,1.3,gold);
    for (let i=0;i<24;i++) {
      const a = i*tau/24, x = r*Math.sin(a), z = r*Math.cos(a);
      pearl(x,y+23,z,2.4,dark,3+i%4);
      if (i%4===0) fall(x*1.12,z*1.12,tier?y:y-2,y+26,3.8);
      else pearl(x,y+28,z,2.1,i%2?cream:raspberry);
    }
  }
  drum(0,0,81,91,14,cream,6);
  pearl(0,95,0,10,raspberry);
  add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0,101,0), new THREE.Vector3(-3,115,0), new THREE.Vector3(12,117,0)
  ),12,1,6,false),dark,0,0,0);
  // Pilíře spodního závitu. V horním patře stojí na okrajích dvě věže stavidla.
  origin.set(0,0,0);
  for (const s of [188,235,291,343,419,488,550,606,652,1015]) {
    const p=track.main.at(s,0,{});
    drum(p.x,p.z,-5,p.y-2,3.5,dark,2.4);
    drum(p.x,p.z,p.y-4,p.y-.5,3,gold,7);
    band(p.x,p.y-4,p.z,3,.55,cream);
  }
  // Arkády nesou horní závit a nechávají celou šířku spodní vozovky volnou.
  for (const s of [737,792,850]) {
    const p = track.main.at(s,0,{});
    origin.set(p.x,p.y,p.z);
    yaw = p.yaw;
    for (const x of [-16,16]) {
      drum(x,0,-p.y-5,-5,2.6,cocoa,2);
      for (const y of [-43,-23,-7]) {
        drum(x,0,y-1,y+1,2.8,gold);
        band(x,y,0,2.8,.4,cream);
      }
    }
    add(new THREE.TorusGeometry(16,2,8,n,Math.PI),dark,0,-22,0);
    add(new THREE.TorusGeometry(16,2.1,8,n,Math.PI),gold,0,-22,.3);
    add(new THREE.BoxGeometry(36,3,5),dark,0,-6,0);
    drum(0,0,-5,-.5,6,gold,2.2);
  }
  // Monumentální průjezd nad místem, kde se odděluje horní a dolní cesta.
  const gate = track.main.at(952,0,{});
  origin.set(gate.x,gate.y,gate.z); yaw=gate.yaw;
  for (const side of [-1,1]) {
    const x=side*24;
    drum(x,0,-68,26,9.5,cocoa,9);
    for (const y of [-36,-18,-2,7,17,25]) {
      drum(x,0,y-1,y+1,9.7,dark);
      band(x,y+1,0,9.5,.65,gold);
    }
    drum(x,0,26,30,11,cream,11);
    drum(x,0,30,47,11,raspberry,.6);
    band(x,31,0,10.4,.74,mint);
    pearl(x,47,0,2,gold);
    for (let i=0;i<10;i++) {
      const a=tau*i/10;
      drum(x+9*Math.sin(a),9*Math.cos(a),26,32,1.2,cream);
    }
    for (const z of [-10,10]) {
      drum(x,z,16,19,6,gold);
      drum(x,z,19,20,6,dark);
      fall(x,z,-62,19.5,5);
    }
  }
  // Zlacená žebra a řada zářících oken na líci průjezdu.
  for (const z of [-5,5]) {
    add(new THREE.TorusGeometry(15,1.15,8,n,Math.PI),gold,0,2,z);
    for (let j=1;j<12;j++) {
      const a=Math.PI*j/12;
      pearl(15*Math.cos(a),2+15*Math.sin(a),z,1.32,j%2?cream:mint);
    }
  }
  add(new THREE.BoxGeometry(40,8,9),dark,0,20,0);
  for(const y of [16.5,23.5]) add(new THREE.BoxGeometry(39,.8,10),gold,0,y,0);
  for(let i=-4;i<=4;i++) {
    add(new THREE.BoxGeometry(1.7,3.4,9.4),i%2?mint:cream,i*3.5,20,0);
  }
  for(const z of [-6,6]) {
    add(new THREE.TorusGeometry(4.2,1.5,8,n),raspberry,0,23,z);
    add(new THREE.TorusGeometry(3,.38,6,n),gold,0,23,z+Math.sign(z)*1.1);
  }
  const time = { value:0 };
  const syrup = new THREE.MeshPhongMaterial({vertexColors:true,shininess:38,specular:0xffbe87});
  syrup.onBeforeCompile = shader => {
    shader.uniforms.flowTime = time;
    shader.vertexShader = 'varying vec3 streamPoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nstreamPoint = position;');
    shader.fragmentShader = 'varying vec3 streamPoint; uniform float flowTime;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      float p = streamPoint.x*1.8 + streamPoint.z*2.7;
      float v = streamPoint.y*.52 + flowTime*6.;
      float ribbon = sin(p + .38*sin(v*.65 + p*.2));
      float sheen = max(0.,sin(v + ribbon*1.8 + p*.42));
      diffuseColor.rgb *= .93 + .22*ribbon;
      diffuseColor.rgb += vec3(.24,.105,.04)*pow(sheen,8.)*(.54+.46*ribbon);`);
  };
  for (const [parts,mat] of [[solid,new THREE.MeshPhongMaterial({vertexColors:true,shininess:24})],[streams,syrup]]) {
    const mesh = new THREE.Mesh(mergeParts(parts),mat);
    root.add(mesh);
    for (const {geo} of parts) geo.dispose();
  }
  return t => { time.value=t; };
}
