// Hladina zůstává jediným čtyřúhelníkem ve fyzikální výšce.
// Hloubková barva je zapečena do malé textury; animuje se pouze normal mapa.
import * as THREE from 'three';
import { lakePixels, normalPixels } from './lake-data.js';
import { lakeEffects } from './lake-effects.js';
import { makeWater } from './water.js';
import { atmosphereOf } from './atmosphere-data.js';

function texture(data,size,color=false){
  const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;
  t.generateMipmaps=true;t.needsUpdate=true;return t;
}

export function buildLake(group,track,theme,quality){
  if(track.lakeY===null)return;
  const low=quality==='low',hot=track.def?.theme==='sopka';
  const geometry=new THREE.PlaneGeometry(track.size,track.size);
  let material;
  if(!theme.lakeTex){
    // Moře cukrové vaty zůstává světlé, bez čokoládových vln.
    material=new THREE.MeshLambertMaterial({color:theme.lake,emissive:theme.glow});
  }else{
    const size=low?256:512, normalSize=128;
    const map=texture(lakePixels(track,theme.lake,hot,size),size,true);
    map.anisotropy=low?1:4;
    if(low){
      material=new THREE.MeshLambertMaterial({map,emissive:theme.glow});
      material.userData.ownedTextures=[map];
    }else{
      const normalMap=texture(normalPixels(normalSize),normalSize);
      normalMap.wrapS=normalMap.wrapT=THREE.RepeatWrapping;
      normalMap.repeat.set(track.size/28,track.size/28);
      normalMap.anisotropy=4;
      material=new THREE.MeshPhongMaterial({
        map,normalMap,normalScale:new THREE.Vector2(.80,.80),
        emissive:theme.glow,specular:hot?0xffc187:0xd9af8a,shininess:38
      });
      material.userData.ownedTextures=[map,normalMap];
      group.userData.flow=t=>{
        // Jeden posun za snímek, společný pro všechny kamery; při vypnutí animací t=0.
        normalMap.offset.set((t*.052)%1,(t*.031)%1);
      };
    }
  }
  if(!low){
    // Stínovaná hladina (js/render/water.js): hloubka z výškové mapy terénu, barvy z tématu a atmosféry.
    const n=quality==='high'?512:256,depthMax=8,data=new Uint8Array(n*n*4);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=((i+.5)/n-.5)*track.size,z=((j+.5)/n-.5)*track.size,d=track.lakeY-track.terrainH(x,z);
      data[(j*n+i)*4]=Math.max(0,Math.min(255,Math.round(d/depthMax*255)));data[(j*n+i)*4+3]=255;
    }
    const depthMap=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);depthMap.magFilter=depthMap.minFilter=THREE.LinearFilter;depthMap.needsUpdate=true;
    const atm=atmosphereOf(track.id,quality),col=v=>new THREE.Color(v);
    const water=makeWater({size:track.size,level:track.lakeY,depthMap,depthMax,deep:col(theme.lake),shallow:col(theme.shore).lerp(col(theme.lake),.35),foam:col(0xfff4e6),
      skyZenith:col(atm.zenith),skyHorizon:col(atm.horizon),sunColor:col(atm.key??theme.sun),sunDir:new THREE.Vector3(...(atm.direction??[.5,1,.3])).normalize(),
      kind:hot?'lava':theme.lakeTex?'syrup':'cloud',glow:col(hot?0xff5715:theme.glow),quality});
    water.mesh.material.userData.ownedTextures=[depthMap];
    material.dispose();for(const t of material.userData.ownedTextures||[])t.dispose();geometry.dispose();
    group.add(water.mesh);group.userData.flow=t=>water.update(t);
  }else{
  const lake=new THREE.Mesh(geometry,material);
  lake.rotation.x=-Math.PI/2;lake.position.y=track.lakeY;
  group.add(lake);
  }
  if(theme.lakeTex){const old=group.userData.flow,fx=lakeEffects(group,track,theme,quality);group.userData.flow=t=>{old?.(t);fx(t);};}
}
