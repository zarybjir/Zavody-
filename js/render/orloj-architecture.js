// Průjezdná architektura: souvislé pláště, klenby, potrubí a konstrukční detaily.
// Vše sleduje skutečný Ribbon. Materiálové dávky po cca 25 m kvůli frustum cullingu.
import * as THREE from 'three';
import {orlojMaterials} from './orloj-textures.js';
export const SECTORS=[
 {id:'lisovna',rib:'main',from:680,to:772,kind:'press',wall:6.8,roof:10.2,bay:8},
 {id:'strojovna',rib:'main',from:990,to:1060,kind:'hall',wall:8.5,roof:15,bay:8},
 {id:'galerie',rib:'main',from:1110,to:1236,kind:'bridge',wall:3.0,roof:10.5,bay:9},
 {id:'stavidlo',rib:'hraz',from:50,to:130,kind:'sluice',wall:3.6,roof:7.8,bay:8},
 {id:'stola',rib:'stola',from:35,to:158,kind:'belt',wall:6.6,roof:9.2,bay:7}
];
const TILE=24;
const scale={biscuit:3.8,copper:3.1,brass:2.1,waffle:4.2,enamel:3.0,tread:2.5,cream:3.2,glass:4,light:1};
function width(r,s){return r.hw[r.index(s)];}
function point(r,s,d,h){const p=r.at(s,d,{});return new THREE.Vector3(p.x,p.y+h,p.z);}
export function crossSection(r,s,extra=.9){return width(r,s)+extra;}
function batches(root,mats){
 const all=new Map();
 function add(kind,tile,g,project=false){
  const key=kind+':'+tile;let q=all.get(key);if(!q)all.set(key,q={kind,p:[],n:[],uv:[]});
  const u=g.index?g.toNonIndexed():g,pa=u.attributes.position,na=u.attributes.normal,ua=u.attributes.uv;
  for(let i=0;i<pa.count;i++){
   const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),nx=na.getX(i),ny=na.getY(i),nz=na.getZ(i);
   q.p.push(x,y,z);q.n.push(nx,ny,nz);
   // Světové souřadnice podle dominantní normály. Žádné přetažené UV velkých ploch.
   const k=scale[kind];
   if(project||!ua){if(Math.abs(ny)>.6)q.uv.push(x/k,z/k);else if(Math.abs(nx)>Math.abs(nz))q.uv.push(z/k,y/k);else q.uv.push(x/k,y/k);}
   else q.uv.push(ua.getX(i),ua.getY(i));
  }
  if(u!==g)u.dispose();g.dispose();
 }
 function quad(kind,tile,a,b,c,d,uv){
  const g=new THREE.BufferGeometry(),p=[],u=[];
  for(const i of [0,1,2,0,2,3]){p.push(...[a,b,c,d][i].toArray());u.push(...uv[i]);}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.computeVertexNormals();add(kind,tile,g);
 }
 function beam(kind,tile,a,b,w,depth=w){
  const v=b.clone().sub(a),g=new THREE.BoxGeometry(w,v.length(),depth);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()));g.translate(...a.clone().add(b).multiplyScalar(.5).toArray());add(kind,tile,g,true);
 }
 function pipe(kind,tile,a,b,r,seg=10){
  const v=b.clone().sub(a),g=new THREE.CylinderGeometry(r,r,v.length(),seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()));g.translate(...a.clone().add(b).multiplyScalar(.5).toArray());add(kind,tile,g,true);
 }
 function finish(){
  for(const [key,q] of all){
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(q.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(q.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(q.uv,2));g.computeBoundingBox();g.computeBoundingSphere();
   const m=new THREE.Mesh(g,mats[q.kind]);m.name='orloj:'+key;m.receiveShadow=true;root.add(m);
  }
 }
 return {add,quad,beam,pipe,finish};
}
function panel(b,r,kind,tile,s0,s1,d0,d1,h0,h1){
 const a=point(r,s0,d0,h0),c=point(r,s1,d1,h0),d=point(r,s1,d1,h1),e=point(r,s0,d0,h1),k=scale[kind];
 b.quad(kind,tile,a,c,d,e,[[s0/k,h0/k],[s1/k,h0/k],[s1/k,h1/k],[s0/k,h1/k]]);
}
function arch(b,r,s,hw,wall,roof,tile,low){
 const n=low?8:14;
 for(let i=0;i<n;i++){
  const a=i*Math.PI/n,c=(i+1)*Math.PI/n;
  b.beam('brass',tile,point(r,s,Math.cos(a)*hw,wall+(roof-wall)*Math.sin(a)),point(r,s,Math.cos(c)*hw,wall+(roof-wall)*Math.sin(c)),.40,.56);
 }
}
function roof(b,r,s0,s1,hw0,hw1,wall,height,tile,kind,low){
 const n=low?8:12;
 for(let i=0;i<n;i++){
  const a=i*Math.PI/n,c=(i+1)*Math.PI/n;
  // Centrální pás střešních oken ponechává prosvětlený průhled; boční plochy jsou oplatkové.
  const k=kind==='hall'&&(i===n/2-1||i===n/2)?'glass':kind==='belt'?'copper':'waffle';
  b.quad(k,tile,point(r,s0,Math.cos(a)*hw0,wall+height*Math.sin(a)),point(r,s1,Math.cos(a)*hw1,wall+height*Math.sin(a)),point(r,s1,Math.cos(c)*hw1,wall+height*Math.sin(c)),point(r,s0,Math.cos(c)*hw0,wall+height*Math.sin(c)),[[s0/scale[k],i/2],[s1/scale[k],i/2],[s1/scale[k],(i+1)/2],[s0/scale[k],(i+1)/2]]);
 }
}
export function buildOrlojArchitecture(root,track,quality){
 if(track.id!=='karamelove-terasy'||!track.def.orloj)return ()=>{};
 const low=quality==='low',mats=orlojMaterials(quality,['biscuit','copper','brass','waffle','enamel','tread','cream']),b=batches(root,mats),rotors=[];
 for(const sec of SECTORS){
  const r=sec.rib==='main'?track.main:track.branches.find(x=>x.name===sec.rib);
  if(!r)continue;
  const {from,to,wall,roof:top,bay,kind}=sec;
  const count=Math.ceil((to-from)/bay);
  for(let i=0;i<count;i++){
   const s0=from+(to-from)*i/count,s1=from+(to-from)*(i+1)/count,mid=(s0+s1)/2,tile=sec.id+':'+Math.floor((s0-from)/TILE);
   const a=crossSection(r,s0,1.4),c=crossSection(r,s1,1.4),m=crossSection(r,mid,1.4);
   const roofed=kind!=='bridge'||i%3!==1; // krytá galerie se střídá s otevřenými výhledy
   for(const side of [-1,1]){
    const x=side*a,y=side*c;
    const base=kind==='bridge'?1.45:kind==='sluice'?1.35:2.65;
    panel(b,r,'biscuit',tile,s0,s1,x,y,.10,base);
    panel(b,r,'cream',tile,s0,s1,x,y,base,base+.30);
    // Souvislé stěny jen ve výrobních halách; galerie a stavidlo mají skutečné otevřené okenní otvory.
    if(kind==='hall'||kind==='press'||kind==='belt'){
     const sill=base+.45,head=wall-.75;
     if(head>sill){
      panel(b,r,kind==='belt'?'enamel':'glass',tile,s0+.65,s1-.65,side*crossSection(r,s0+.65,1.4),side*crossSection(r,s1-.65,1.4),sill,head);
      for(const h of [sill,head])b.beam('brass',tile,point(r,s0,side*a,h),point(r,s1,side*c,h),.23,.32);
      for(const s of [s0+.65,mid,s1-.65])b.beam('brass',tile,point(r,s,side*crossSection(r,s,1.30),sill),point(r,s,side*crossSection(r,s,1.30),head),.20,.28);
      panel(b,r,'copper',tile,s0,s1,x,y,head,wall);
     }
    }else{
     // Diagonální příhradovina na otevřených mostech, pohled do kotliny zůstává.
     b.beam('copper',tile,point(r,s0,x,base+.32),point(r,s1,y,wall-.2),.34);
     b.beam('brass',tile,point(r,s0,x,wall-.2),point(r,s1,y,base+.32),.25);
     b.beam('copper',tile,point(r,s0,x,wall),point(r,s1,y,wall),.40);
    }
    // Vnější nosné sloupy a příruby, vrstva mosazných profilů.
    const d=side*(a+.2);
    b.beam('biscuit',tile,point(r,s0,d,-.25),point(r,s0,d,wall+.35),.94,1.02);
    for(const h of [.48,base+.4,wall-.4])b.beam('brass',tile,point(r,s0,d,h-.13),point(r,s0,d,h+.13),1.25,1.3);
    const pipeH=kind==='belt'?4.8:kind==='sluice'?4.7:wall+.55;
    const pipeD=side*(kind==='belt'?a-.35:a+.65),pipeEnd=side*(kind==='belt'?c-.35:c+.65);
    b.pipe('copper',tile,point(r,s0,pipeD,pipeH),point(r,s1,pipeEnd,pipeH),kind==='sluice'?.58:.42,low?8:12);
    b.pipe('brass',tile,point(r,s0,pipeD,pipeH),point(r,s0+.24,pipeD,pipeH),.68,low?8:12);
    // Zapouzdřené teplé osvětlení interiéru. Emisní materiál, nikoli desítky dynamických světel.
    if(roofed){
     const l=point(r,mid,side*(m-.95),wall-.65);
     b.beam('brass',tile,l.clone().add(new THREE.Vector3(0,-.35,0)),l.clone().add(new THREE.Vector3(0,.35,0)),.52);
     const glow=l.clone().add(point(r,mid,-side*.37,0).sub(point(r,mid,0,0)));
     b.beam('light',tile,glow.clone().add(new THREE.Vector3(0,-.22,0)),glow.clone().add(new THREE.Vector3(0,.22,0)),.35);
    }
    if(kind==='hall'||kind==='press'){
     // Vnější vrstvené přístavky: nádrže a přívodní trubky jako součást továrny, ne náhodné dekorace.
     if(i%3===1){
      const offset=side*(m+3.4),h=wall*.70,baseP=point(r,mid,offset,0);
      b.pipe('copper',tile,baseP,baseP.clone().add(new THREE.Vector3(0,h,0)),1.6,low?10:18);
      for(const yy of [.4,h*.58,h-.3])b.pipe('brass',tile,baseP.clone().add(new THREE.Vector3(0,yy,0)),baseP.clone().add(new THREE.Vector3(0,yy+.28,0)),1.78,low?10:18);
      b.pipe('copper',tile,point(r,mid,offset,h),point(r,mid,side*(m+.65),pipeH),.40,low?8:12);
     }
    }
   }
   if(roofed){
    arch(b,r,s0,a,wall,top,tile,low);
    roof(b,r,s0,s1,a,c,wall,top-wall,tile,kind,low);
    // Podélné hřebenové profily a závěsy mimo jízdní prostor.
    b.beam('brass',tile,point(r,s0,0,top),point(r,s1,0,top),.36,.40);
   }
   if(kind==='bridge'){
    for(const side of [-1,1]){
     const d0=side*(width(r,s0)+.35),d1=side*(width(r,s1)+.35);
     b.beam('copper',tile,point(r,s0,d0,-.50),point(r,s1,d1,-.50),.50,.75);
     b.beam('biscuit',tile,point(r,s0,d0,-1.25),point(r,s1,d1,-1.25),.66,.48);
     b.beam('brass',tile,point(r,s0,d0,-.48),point(r,s1,d1,-1.25),.28);
    }
   }
   if(kind==='belt'){
    // Tmavá šlapková podlaha po obou okrajích pásu, se skutečnou UV texturou.
    for(const side of [-1,1]){
     const h0=width(r,s0)-.12,h1=width(r,s1)-.12,k=scale.tread;
     b.quad('tread',tile,point(r,s0,side*h0,.085),point(r,s1,side*h1,.085),point(r,s1,side*(h1-1.0),.085),point(r,s0,side*(h0-1.0),.085),[[s0/k,0],[s1/k,0],[s1/k,.4],[s0/k,.4]]);
    }
   }
  }
  arch(b,r,to,crossSection(r,to,1.4),wall,top,sec.id+':end',low);
  // Zdobené čelní portály, odstupňované pilastry, římsa a medailon se sektorovým názvem.
  for(const s of [from,to]){
   const w=crossSection(r,s,1.5),tile=sec.id+':portal:'+s;
   for(const side of [-1,1]){
    const d=side*(w+.55);
    b.beam('biscuit',tile,point(r,s,d,0),point(r,s,d,wall+1.15),1.25,1.45);
    for(const h of [.3,1.0,wall-.9,wall+.65])b.beam('cream',tile,point(r,s,d,h-.15),point(r,s,d,h+.15),1.65,1.75);
   }
   const n=low?10:18;for(let i=0;i<n;i++){
    const u=i*Math.PI/n,v=(i+1)*Math.PI/n;
    b.beam(i%2?'cream':'brass',tile,point(r,s,Math.cos(u)*w,wall+(top-wall)*Math.sin(u)),point(r,s,Math.cos(v)*w,wall+(top-wall)*Math.sin(v)),.66,.92);
   }
   if(s===from){
    const p=r.at(s,0,{}),g=new THREE.Group();g.position.set(p.x,p.y+top-1.6,p.z);g.rotation.y=p.yaw;root.add(g);
    const plate=new THREE.Mesh(new THREE.BoxGeometry(Math.min(11,w*1.6),1.45,.42),mats.brass);g.add(plate);
    if(typeof document!=='undefined'){
     const canvas=document.createElement('canvas');canvas.width=768;canvas.height=128;
     const c=canvas.getContext('2d');if(c){c.fillStyle='#653a24';c.fillRect(0,0,768,128);c.strokeStyle='#efcf8b';c.lineWidth=7;c.strokeRect(6,6,756,116);c.font='bold 70px serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff0c8';const labels={lisovna:'LISOVNA',strojovna:'KARAMELOVÝ ORLOJ',galerie:'HORNÍ GALERIE',stavidlo:'STAVIDLO',stola:'ŠTOLA'};c.fillText(labels[sec.id],384,64,724);
      const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;const mat=new THREE.MeshBasicMaterial({map});mat.userData.ownedTextures=[map];
      const face=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(10.6,w*1.6-.4),1.16),mat);face.rotation.y=Math.PI;face.position.z=-.22;g.add(face);
     }
    }
   }
  }
  // Rozdílná silueta výrobních prostor: v hale průběžné hřídele a bubny,
  // v lisovně menší převody, ve štole stropní tlakové potrubí.
  if(kind==='hall'||kind==='press'){
   const n=kind==='hall'?3:2;
   for(let j=0;j<n;j++){
    const s=from+(to-from)*(j+1)/(n+1),hw=width(r,s),p=r.at(s,0,{}),tile=sec.id+':drive:'+j;
    const h=kind==='hall'?10.8:8.2,rad=kind==='hall'?1.5:1.0;
    b.pipe('copper',tile,point(r,s,-hw-.8,h),point(r,s,hw+.8,h),.40,low?8:12);
    for(const side of [-1,1]){
     const d=side*(hw+.8);b.beam('biscuit',tile,point(r,s,d,h-.8),point(r,s,d,h+.8),1.30,1.55);
    }
    const group=new THREE.Group();group.position.set(p.x,p.y+h,p.z);group.rotation.y=p.yaw;root.add(group);
    const drum=new THREE.Group();group.add(drum);
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(rad,rad,hw*1.55,low?12:24).rotateZ(Math.PI/2),mats.copper);drum.add(shaft);
    for(const x of [-hw*.8,-hw*.42,0,hw*.42,hw*.8]){
     const flange=new THREE.Mesh(new THREE.CylinderGeometry(rad*1.14,rad*1.14,.24,low?12:24).rotateZ(Math.PI/2),mats.brass);flange.position.x=x;drum.add(flange);
    }
    // Raised spiral bars make rotation legible even with low graphics.
    for(let k=0;k<(low?6:10);k++){
     const a=k*2*Math.PI/(low?6:10),rib=new THREE.Mesh(new THREE.BoxGeometry(hw*1.5,.20,.25),mats.cream);
     rib.position.set(0,Math.cos(a)*rad,Math.sin(a)*rad);rib.rotation.x=a;drum.add(rib);
    }
    rotors.push({drum,speed:(j%2?-1:1)*(kind==='hall'?.66:.43),phase:j*.7});
   }
  }else if(kind==='belt'){
   const n=Math.ceil((to-from)/12);
   for(let j=0;j<n;j++){const s=from+j*(to-from)/n,tile=sec.id+':pipe:'+j,hw=width(r,s);
    b.pipe('copper',tile,point(r,s,-hw-.4,7.15),point(r,s,hw+.4,7.15),.40,low?8:12);
    for(const side of [-1,1])b.pipe('brass',tile,point(r,s,side*(hw-.35),6.2),point(r,s,side*(hw-.35),7.4),.48,low?8:12);
   }
  }
 }
 b.finish();
 // Materiál se může nepoužít (např. při omezeném počtu sektorů); vlastní textury uvolníme.
 const used=new Set();root.traverse(o=>{if(o.isMesh)used.add(o.material);});
 for(const m of Object.values(mats))if(!used.has(m)){for(const t of m.userData.ownedTextures||[])t.dispose();m.dispose();}
 return t=>{for(const r of rotors)r.drum.rotation.x=t*r.speed+r.phase;};
}
