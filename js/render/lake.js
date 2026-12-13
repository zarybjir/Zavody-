// Hladina zůstává jediným čtyřúhelníkem ve fyzikální výšce.
// Hloubková barva je zapečena do malé textury; animuje se pouze normal mapa.
import * as THREE from 'three';
import { lakePixels, normalPixels } from './lake-data.js';
import { lakeEffects } from './lake-effects.js';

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
  const lake=new THREE.Mesh(geometry,material);
  lake.rotation.x=-Math.PI/2;lake.position.y=track.lakeY;
  lake.receiveShadow=quality==='high';group.add(lake);
  if(theme.lakeTex){const old=group.userData.flow,fx=lakeEffects(group,track,theme,quality);group.userData.flow=t=>{old?.(t);fx(t);};}
}
