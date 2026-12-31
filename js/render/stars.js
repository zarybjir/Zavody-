import * as THREE from 'three';
import { STAR_RADIUS } from '../sim/stars.js';

// Jedna geometrie pro celý okruh. Vrcholy kopírují výšku i klopení vozovky.
export function roadStars(world) {
  if(!world.stars.length && !world.forks.length)return null;
  const xyz=[], rgb=[], main=world.track.main;
  function point(s,d,h){
    const p=main.at(s,d,{});
    return [p.x,p.y+h,p.z];
  }
  function triangle(a,b,c,ink){
    xyz.push(...a,...b,...c);
    const color=new THREE.Color(ink);
    for(let i=0;i<3;i++)rgb.push(color.r,color.g,color.b);
  }
  for(const line of world.stars)for(const {s,d} of line){
    // Tyrkysový lem, tmavý střed a zlatá hvězda pro světlé i tmavé povrchy.
    function badge(radius,h,n,ink,star=false){
      const center=point(s,d,h);
      const rim=i=>{
        const angle=i*2*Math.PI/n, r=radius*(star && i%2 ? .46 : 1);
        return point(s+1.55*r*Math.cos(angle),d+r*Math.sin(angle),h);
      };
      for(let i=0;i<n;i++)triangle(center,rim(i),rim(i+1),ink);
    }
    badge(STAR_RADIUS,.065,24,0x24ffeb);
    badge(STAR_RADIUS-.2,.09,24,0x073954);
    badge(1.39,.115,10,0xffdb43,true);
  }
  // Dvojitá šipka na straně odbočky, odlišná od oranžových zrychlovacích pásů.
  for(const {s,side} of world.forks){
    for(const back of [18,13]){
      const at=s-back, d=side*Math.min(4,main.hw[main.index(at)]-2);
      const tip=(x,y)=>point(at+y,d+x*side,.09);
      for(const sign of [-1,1]){
        const a=tip(1.45,0),b=tip(.35,0),c=tip(-1.45,sign*1.95),e=tip(-.35,sign*1.95);
        triangle(a,b,c,0xff68da);triangle(a,c,e,0xff68da);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  return new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
}
