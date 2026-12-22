import {sectionRock,layerLight,stoneBridge} from './cave-stone.js';
import {beasts,fern} from './cave-creatures.js';
// Jediným zdrojem okrajů, stěn a mezer je fyzikální pás. Bez plotů a obrub.
import * as T from 'three';
import {finishMaterial,project,surfaceGain,surfaceMap} from './workshop-surfaces.js';
import {surfaceMaterial} from './materials.js';
import {cascadeMap,fallingWater,halos,rockLayers,polish,lacquer} from './cave-light.js';
import {ropeModel,cutGem} from './licorice-models.js';
import {EDGE} from '../sim/track.js';
import {mulberry32} from '../core/util.js';

export function buildCavern(track,quality,Quads,tex={},geode,massif,ledge){
  const root=new T.Group(), low=quality==='low', rand=mulberry32(712);
  const road=new Quads(),rock=new Quads(),spires=new Map(),light=new Quads(),crystals=new Quads();
  const tau=Math.PI*2;
  function surface(kind,strength,specular,shine){
    const mat=finishMaterial(kind,quality,0);
    mat.normalScale.setScalar(strength);
    mat.color.setScalar(surfaceGain(kind));
    mat.specular.set(specular);
    mat.shininess=shine;
    return mat;
  }
  const gloss=surface('licorice',.33,0xf1c5ee,62);
  gloss.onBeforeCompile=lacquer;
  if(tex.licorice){
    gloss.map=tex.licorice;gloss.normalMap=null;gloss.color.setScalar(1.32);
    if(!low){gloss.bumpMap=tex.licorice;gloss.bumpScale=.035;}
  }
  const point=(r,s,d=0,h=0)=>{
    const p=r.at(s,d,{});
    return [p.x,p.y+h,p.z];
  };
  const top=(p,h)=>[p[0],p[1]+h,p[2]];
  const panel=(batch,r,s,t,a,b,c,h=.06)=>batch.quad(point(r,s,a,h),point(r,s,b,h),point(r,t,b,h),point(r,t,a,h),c);
  // Zkroucený třípramenný pendrek, dole zakončený úzkou špičkou.
  function twist(x,y,z,height,radius,red){
    const sign=Math.sign(height), key=sign*(red?2:1);
    if(!spires.has(key))spires.set(key,{sign,red,items:[]});
    const matrix=new T.Matrix4().makeScale(radius,Math.abs(height),radius).setPosition(x,y,z);
    const sphere=new T.Sphere(new T.Vector3(x,y+height*.5,z),Math.hypot(height*.5,radius*1.4));
    spires.get(key).items.push({matrix,sphere,radius,y,end:y+height});
  }
  const glows=[], cut=mulberry32(639);
  function gem([x,y,z],h,col,lean){
    const spread=.65+cut()*.58, turn=cut()*tau, tilt=(cut()-.5)*Math.min(Math.abs(h)*.27,1.3);
    if(Math.abs(h)>3.6 && (Math.abs(h)<15 || cut()<.35)){
      glows.push({p:[x+lean*.73,y+h*.73,z+tilt*.73],color:col,
        r:Math.min(13,Math.abs(h)*1.45),gain:h<0?.085:.32});
    }
    const n=low?5:7;
    const ring=(a,t,r)=>[x+lean*t+Math.cos(a+turn)*h*r*spread,y+h*t,z+tilt*t+Math.sin(a+turn)*h*r*spread];
    if(!low && Math.abs(h)>=3.4 && Math.abs(h)<15){
      cutGem(crystals,ring,n,col,turn);
      return;
    }
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n;
      const shade=.23+1.15*Math.cos(a+turn)**2;
      const facet=(t,r,v,w,tint,gain)=>crystals.quad(ring(a,t,r),ring(b,t,r),ring(b,v,w),ring(a,v,w),tint,gain);
      facet(0,.14,.67,.155,col,shade);
      if(!low)facet(.67,.155,.71,.147,i%3?col:0xf5ebff,1.3);
      facet(low?.67:.71,low?.155:.147,.96,.035,i%3?col:0xffeaff,shade+.38);
      facet(.96,.035,1,0,0xfffaff,1.1);
    }
  }
  // Souvislé skalní podloží. Stejný profil sdílejí sousední řezy,
  // včetně posledního a prvního vzorku uzavřeného okruhu.
  const strata=new Quads();
  const floor=track.lakeY-3;
  function cliff(r,k,side,lip){
    const u=r.s[k],w=r.hw[k],phase=side*1.7+r.id;
    const fault=Math.sin(u*.39+phase)+.44*Math.sin(u*1.43-phase);
    const depth=lip[1]-floor;
    const p=(d,h)=>[lip[0]+side*d*r.rx[k],lip[1]-h,lip[2]+side*d*r.rz[k]];
    const joint=track.onOtherRoad(...lip,r.id,.25);
    // Ve sdíleném výklenku zapustit hranu pod obě cesty.
    return [joint?p(0,.15):lip,p(.2+.17*fault,joint?.53:.38),
      p(.65+.38*fault,joint?2.1:1.75+.48*fault),p(-.4+.68*fault,depth*.37),
      p(1.7+1.1*fault,depth*.71),p(Math.min(w*.7,4.7+fault),depth)];
  }
  function face(A,B){
    const colors=[0xbd89ca,0x96619c,0x5c3c75,0x543b82,0x42779c];
    for(let n=0;n<colors.length;n++)strata.quad(A[n],B[n],B[n+1],A[n+1],colors[n]);
  }
  // Rozlámané skalní bloky u paty stěn a na ostrůvcích v jezeře.
  const noise=mulberry32(1326);
  function outcrop([x,y,z],width,height){
    const ring=(radius,h,turn)=>Array.from({length:7},(_,i)=>{
      const a=i*tau/7+turn,d=radius*width*(.82+.24*noise());
      return [x+Math.cos(a)*d,y+height*(h+.17*noise()),z+Math.sin(a)*d];
    });
    const base=ring(1,-.28,0), shoulder=ring(.91,.42,.16), peak=ring(.54,.84,.38);
    // Lomy uvnitř původního obrysu, bez posunu kamenů do jízdní stopy.
    const seam=(lo,hi,t,depth)=>lo.map((p,i)=>{
      const u=t+.084*Math.sin(i*2+x+z), inset=depth*(.72+.28*Math.sin(z+i*4));
      return p.map((v,k)=>{
        const m=v+(hi[i][k]-v)*u;
        return k===1?m:m+((k?z:x)-m)*inset;
      });
    });
    const layers=low?[base,shoulder,peak]:[
      base,seam(base,shoulder,.48,.02),seam(base,shoulder,.54,.146),
      seam(base,shoulder,.59,.034),shoulder,seam(shoulder,peak,.21,.096),
      seam(shoulder,peak,.26,.012),seam(shoulder,peak,.82,.004),peak];
    const colors=low?[0x83579d,0xb081c7]:
      [0x73518b,0xb085b9,0x462e62,0x996caa,0xb386bd,0x574075,0xa27bb6,0xc799cf];
    for(let l=0;l<colors.length;l++){
      const a=layers[l],b=layers[l+1];
      for(let i=0;i<7;i++){
        const j=(i+1)%7;
        rock.quad(a[i],a[j],b[j],b[i],colors[l],low?1:.9+.18*Math.cos(x+i*7+l*.42));
      }
    }
    for(let i=1;i<6;i++)rock.quad(peak[0],peak[i],peak[i+1],peak[0],0xd5a2cf);
  }
  const jointColors=[],edgeShade=[];
  for(const r of track.ribs){
    const upper=r.kind==='branch', lift=r.link ? .06 : upper ? .035 : 0;
    for(let i=0;i<r.segs;i++){
      if(r.gap[i])continue;
      const j=(i+1)%r.n;
      const at=(k,f,h=0)=>[r.px[k]+r.rx[k]*r.hw[k]*f,r.py[k]+r.ry[k]*r.hw[k]*f+lift+h,r.pz[k]+r.rz[k]*r.hw[k]*f];
      const fade=k=>{
        if(!upper)return 0;
        const end=Math.min(r.s[k],r.len-r.s[k]);
        return r.link?1:Math.max(0,1-end/33);
      };
      jointColors.push(fade(i),fade(j));
      const shade=k=>[r.eL[k]===EDGE.wall,r.eR[k]===EDGE.wall];
      edgeShade.push(shade(i),shade(j));
      const glow=.94;
      const base=r.ramp?0xa33475:upper?0xdc86c4:0xad81d5;
      for(let n=0;n<6;n++){
        const a=n/3-1,b=(n+1)/3-1;
        road.quad(at(i,a),at(i,b),at(j,b),at(j,a),base,glow);
      }
      for(const side of [-1,1]){
        const a=at(i,side), b=at(j,side);
        if(r.ramp){
          rock.quad(a,b,top(b,-2),top(a,-2),0x642e62);
          continue;
        }
        face(cliff(r,i,side,a),cliff(r,j,side,b));
        if((side<0?r.eL:r.eR)[i]!==EDGE.wall)continue;
        // Vnitřní a vnější obrys každé poloviny masivu. Na ose se klenby spojí.
        const wall=k=>(side<0?r.eL:r.eR)[k]===EDGE.wall;
        const tunnel=k=>wall(k) && (side<0?r.eR:r.eL)[k]===EDGE.wall;
        const vault=tunnel(i);
        function section(k){
          const u=r.s[k], ripple=Math.sin(u*.32+side)+.46*Math.cos(u*.81);
          const crown=17+2.7*Math.cos(u*.14)+1.4*Math.sin(u*.43);
          const v=(f,h)=>at(k,side*(r.link && f>1?1+(f-1)*.34:f),h);
          const inner=sectionRock(v,u,side,vault,ripple);
          const outer=[v(2.2,-43),v(2.55,0),v(2.7,7),v(2.5+.13*ripple,18),
            v(2.16,26+2*ripple),v(vault?1.18:1.94,32+ripple),v(vault?0:1.62,vault?34+3*Math.sin(u*.19):crown)];
          return {inner,outer};
        }
        const A=section(i),B=section(j),prev=(i+r.segs-1)%r.segs;
        const exposed=k=>!wall(k)||vault!==tunnel(k);
        const hue=r.name==='laguna'?0x518fd5:side>0?0x8651af:0xb54b96;
        const gain=.87+.19*Math.sin(r.s[i]*.23+side);
        for(let l=0;l<layerLight.length;l++)
          rock.quad(A.inner[l],B.inner[l],B.inner[l+1],A.inner[l+1],hue,gain*layerLight[l]);
        for(let l=0;l<6;l++)
          rock.quad(A.outer[l],B.outer[l],B.outer[l+1],A.outer[l+1],0x684390);
        function cap({inner,outer}){
          const bands=[0,1,6,9,11,12,13];
          for(let l=0;l<6;l++){
            for(let k=bands[l];k<bands[l+1];k++)
              rock.quad(inner[k],inner[k+1],outer[l],inner[k],0x9b699d);
            rock.quad(inner[bands[l+1]],outer[l+1],outer[l],inner[bands[l+1]],0x945f9e);
          }
        }
        if(exposed(prev))cap(A);
        if(exposed(j))cap(B);
        if(vault && side===1 && i%4===0){
          const [x,y,z]=at(i,(rand()-.5)*1.25,18);
          twist(x,y,z,-6-rand()*3,1.3+rand(),rand()<.45);
        }
        if(i%(low?6:3)===0){
          const foot=at(i,side*(1+1.55/r.hw[i]),-.25);
          if(!track.onOtherRoad(...foot,r.id,4))outcrop(foot,1.5+noise()*.78,1.2+noise()*3);
        }
        if(i%7===0)for(let n=-1;n<=1;n++){
          const p=at(i,side*(r.link?1.26:1.04),-.35);
          p[0]+=n*r.rz[i]*1.3;p[2]-=n*r.rx[i]*1.3;
          const hue=side>0?[0x0befff,0x00baff,0x44fff8]:[0xff013e,0xff1244,0xff0066];
          const h=(n?2:4)+rand()*2;
          gem(p,h,hue[Math.abs(Math.floor(i/21)+n)%3],n*1.2);
        }
      }
      // Útesy na odrazu i na doskoku, prostor mezi nimi zůstává volný.
      if(!r.ramp){
        const prev=(i+r.segs-1)%r.segs;
        for(const k of [r.gap[prev]?i:-1,r.gap[j]?j:-1])if(k>=0)
          face(cliff(r,k,-1,at(k,-1)),cliff(r,k,1,at(k,1)));
      }
    }
    if(r.ramp){
      for(const d of [-.54,0,.54])for(const side of [-1,1])for(let s=1;s+1.8<r.len;s+=2.35){
        const x=d*r.hw[0],y=x+side*r.hw[0]*.23;
        light.quad(point(r,s,y,.055),point(r,s+1,x,.055),point(r,s+1.75,x,.055),point(r,s+.75,y,.055),0xffda49);
      }
    }
  }
  const main=track.main;
  for(const [x,z,seed] of [[239,153,2],[269,-42,5],[-200,-98,8],[-274,-52,11]]){
    const s=track.nearestMain(x,25,z);
    stoneBridge(rock,main,s,point,floor,seed);
  }
  for(const p of track.def.spires){
    twist(p.x,p.y-.3,p.z,9.3,p.r*1.35,true);
    // Prstenec kopíruje sklon i zakřivení vozovky pod krápníkem.
    const foot=(n,r)=>point(main,p.s+r*Math.cos(n*tau/16),p.d+r*Math.sin(n*tau/16),.065);
    for(let i=0;i<16;i++){
      light.quad(foot(i,1.8),foot(i,2.4),foot(i+1,2.4),foot(i+1,1.8),i%4<2?0xff315c:0xffe399);
    }
  }
  for(let i=0;i<12;i++)for(let row=0;row<2;row++)
    panel(light,main,row*.92,(row+1)*.92,(i/6-1)*11,((i+1)/6-1)*11,(i+row)%2?0xffffff:0x150d23);
  // Na vnější stěně ostrých oblouků sledují šipky směr jízdy.
  let lastArrow=-Infinity;
  for(let i=0;i<main.segs;i++){
    const s=main.s[i];
    if(s-lastArrow<36)continue;
    const a=main.at(s-10,0,{}),b=main.at(s+10,0,{});
    const turn=a.tx*b.tz-a.tz*b.tx;
    if(Math.abs(turn)<.45)continue;
    const side=turn>0?-1:1, edges=side<0?main.eL:main.eR;
    if(edges[i]!==EDGE.wall || edges[i-2]!==EDGE.wall || edges[i+2]!==EDGE.wall)continue;
    for(const offset of [-3,0,3]){
      const mark=(ds,h)=>point(main,s+offset+ds,side*(main.hw[i]-.55),2.3+h);
      for(const sign of [-1,1])
        light.quad(mark(-1,sign*1.1),mark(-.24,sign*1.1),mark(1,0),mark(.24,0),0xffce52);
    }
    lastArrow=s;
  }
  for(const pad of track.pads){
    const r=track.ribs[pad.rib];
    const half=Math.min(pad.hw,r.hw[r.index(pad.s0)]-Math.abs(pad.d)-.24,
      r.hw[r.index(pad.s1)]-Math.abs(pad.d)-.24);
    for(let i=0;i<3;i++)panel(light,r,pad.s0+i*2,pad.s0+i*2+1.3,pad.d-half,pad.d+half,0x24e6e8,.095);
  }
  // Společný barevný klíč na rozcestích: rubín ke skoku, tyrkys k objížďce.
  const lagoon=track.branches.find(r=>r.name==='laguna');
  const gallery=track.branches.find(r=>r.name==='galerie');
  function trail(r,s,color,offset=0){
    for(let n=0;n<3;n++){
      const mark=(ds,d)=>point(r,s+3*n+ds,d+offset,r.id ? .13 : .09);
      for(const side of [-1,1])
        light.quad(mark(0,side*1.7),mark(.65,side*1.7),mark(1.8,0),mark(1.15,0),color);
    }
  }
  for(const [fork,side] of [[gallery,-1],[lagoon,1]]){
    const color=side<0?0xff427a:0x4fffff;
    trail(main,fork.ms0-22,color,side*4);
    trail(main,fork.ms0-22,side<0?0x4fffff:0xff427a,-side*4);
  }
  trail(gallery,28,0xff427a);
  trail(main,gallery.ms0+28,0x4fffff);
  trail(lagoon,31,0x4fffff);
  trail(main,lagoon.ms0+31,0xff427a);
  for(const link of track.branches.filter(r=>r.link))trail(link,link.len*.45,0x4fffff);

  // V laguně se pod klenbou střídají řady broušených krystalů.
  // Každá řada má jiný profil, průjezd i kamera mají přes 9 m místa.
  for(let row=0;row<5;row++){
    const s=92+row*15;
    for(let j=-4;j<=4;j++){
      const length=8+2.6*Math.cos(row*1.4+j*.85)+Math.abs(j)*.42;
      gem(point(lagoon,s,2*j,22),-length,Math.abs(j)===row?0xff609c:0x42ebff,.35*j);
    }
  }
  // Hrubá klenba celé síně. Proti obloze je uzavřená i při pohledu ze skoku.
  const ceiling=(x,z)=>[x,78+5*Math.sin(x*.056)*Math.cos(z*.084),z];
  for(let x=-540;x<540;x+=36)for(let z=-360;z<360;z+=36)
    rock.quad(ceiling(x,z),ceiling(x+36,z),ceiling(x+36,z+36),ceiling(x,z+36),0x37214c,.7+rand()*.45);
  for(let i=0;i<4;i++){
    const corners=[[-540,-360],[540,-360],[540,360],[-540,360]], [x,z]=corners[i],[u,v]=corners[(i+1)%4];
    rock.quad([x,-20,z],[u,-20,v],[u,90,v],[x,90,z],0x281936);
  }
  // Každý visící pramen končí aspoň 13 m nad nejvyšší vozovkou v okolí.
  // V blízkosti jiné police nesmí ze dna vyrůst sloup.
  const roads=track.ribs.filter(r=>!r.ramp);
  // Mezi otevřenými okraji a vzdálenou klenbou stojí sloupy s krystaly.
  // Ponechat prostor i nad mezerami, kterými prolétají auta.
  for(let s=0;s<main.len;s+=low?40:27)for(const side of [-1,1]){
    const [x,y,z]=point(main,s,side*(36+rand()*19));
    if(roads.some(r=>r.px.some((px,i)=>(px-x)**2+(r.pz[i]-z)**2<(r.hw[i]+14)**2)))continue;
    const h=y+rand()*17;
    outcrop([x,floor,z],12,h+5);
    twist(x,85,z,-62-rand()*12,7+rand()*4,rand()<.44);
    twist(x,-14,z,h+13,8+rand()*4,rand()<.4);
    for(let n=-1;n<=1;n++){
      const a=s+n*3, t=side*(21+rand()*5);
      const [cx,cy,cz]=point(main,a,t);
      if(roads.some(r=>r.px.some((px,i)=>(px-cx)**2+(r.pz[i]-cz)**2<(r.hw[i]+10)**2)))continue;
      gem([cx,floor,cz],cy-floor+rand()*12,n===0?0xff3262:0x21cde8,n*3);
    }
  }
  for(let s=0;s<main.len;s+=low?18:12){
    const side=rand()<.5?-1:1, d=side*(4+rand()*25);
    const [x,y,z]=point(main,s,d);
    let clear=true, highest=y;
    for(const r of roads)for(let i=0;i<r.n;i++){
      const dx=x-r.px[i],dz=z-r.pz[i],rad=r.hw[i]+8;
      if(dx*dx+dz*dz<rad*rad){clear=false;highest=Math.max(highest,r.py[i]);}
    }
    const tip=highest+13+rand()*10;
    twist(x,85,z,tip-85,2+rand()*3,rand()<.36);
    if(clear){
      twist(x,-15,z,y+13+rand()*10,3+rand()*3,rand()<.3);
      for(let j=-1;j<=1;j++)gem([x+j*2,-12,z+3],y*.85+rand()*8,j===0?0xf62470:0x1de6fc,j*1.6);
    }
  }
  // Nad otevřenými římsami visí nižší skalní žebra. Tlusté pendreky
  // a drúzy mají vlastní skalní patku mimo průjezdný profil obou cest.
  // Jedna sdílená síť a materiál pro všechny výskyty geody.
  const source=geode?.getObjectByProperty('isMesh',true);
  const geodeMat=source?.material.clone();
  if(geodeMat){
    geodeMat.emissiveMap=geodeMat.map;
    geodeMat.emissive.setScalar(.52);
    geodeMat.metalness=.14;
    if(low)geodeMat.normalMap=geodeMat.roughnessMap=geodeMat.metalnessMap=null;
  }
  const geodes=[];
  let lastGeode=-Infinity;
  function geodeAt(r,s,x,y,z,side){
    const p=r.at(s-19,0,{}),angle=Math.atan2(p.x-x,p.z-z);
    const mesh=new T.Mesh(source.geometry,geodeMat);
    mesh.name='Pendreková geoda';mesh.userData.shared=true;
    mesh.rotation.y=angle;
    mesh.scale.set(8.3,9.3+Math.sin(s),6.4);
    mesh.position.set(x,y+mesh.scale.y*.44,z);
    root.add(mesh);
    geodes.push(mesh);lastGeode=s;
    const col=side<0?0xff064b:0x18efff;
    const at=(u,h,d)=>[x+u*Math.cos(angle)+d*Math.sin(angle),y+h,z-u*Math.sin(angle)+d*Math.cos(angle)];
    for(let i=-1;i<=1;i++)gem(at(i*.91,1.3,1.4),i?2.45:4.15,col,i*.51);
    glows.push({p:at(0,3.8,2.4),color:col,r:6,gain:.39});
  }
  const crest=massif?.getObjectByProperty('isMesh',true);
  const peaks=[],stone=crest?.material.clone();
  if(stone){
    stone.emissiveMap=stone.map;
    stone.emissive.setScalar(.42);
    stone.metalness=.12;
    if(low)stone.normalMap=stone.roughnessMap=stone.metalnessMap=null;
  }
  let nextPeak=480;
  function peakAt(s,x,y,z){
    const p=main.at(s-24,0,{}),angle=Math.atan2(p.x-x,p.z-z);
    const mesh=new T.Mesh(crest.geometry,stone);
    mesh.name='Karamelový hřeben';mesh.userData.shared=true;
    mesh.rotation.y=angle;
    mesh.scale.set(11.6,15.4+1.5*Math.sin(s),8.1);
    mesh.position.set(x,y+mesh.scale.y*.44,z);
    root.add(mesh);peaks.push(mesh);
    nextPeak=s+555;
    glows.push({p:[x-2.6*Math.cos(angle),y+8,z+2.6*Math.sin(angle)],color:0x29ffe5,r:9,gain:.36});
  }
  const slabs=[],slate=ledge?.getObjectByProperty('isMesh',true);
  const wet=slate?.material.clone();
  if(wet){
    wet.emissiveMap=wet.map;
    wet.emissive.setScalar(.29);
    wet.metalness=.08;
    if(low)wet.normalMap=wet.roughnessMap=wet.metalnessMap=null;
  }
  function ledgeAt(r,s,side){
    const d=side*(r.hw[r.index(s)]+3.65);
    const [x,y,z]=point(r,s,d);
    if(!vacant(x,z,3.38))return;
    const p=r.at(s-6,0,{}),mesh=new T.Mesh(slate.geometry,wet);
    mesh.name='Karamelová břidlice';mesh.userData.shared=true;
    mesh.rotation.y=Math.atan2(p.x-x,p.z-z);
    mesh.scale.set(5.2+.45*Math.sin(s),4.4+.68*Math.cos(s),3.7);
    mesh.position.set(x,y+.48,z);
    root.add(mesh);slabs.push(mesh);
  }
  const layout=mulberry32(741);
  function vacant(x,z,margin){
    for(const r of roads)for(let k=0;k<r.n;k+=2)
      if((x-r.px[k])**2+(z-r.pz[k])**2<(r.hw[k]+margin)**2)return false;
    return true;
  }
  for(const r of roads){
    if(r.link)continue;
    for(let s=12;s<r.len-8;s+=19+layout()*12){
      const i=r.index(s);
      if(r.gap[i])continue;
      for(const side of [-1,1]){
        if((side<0?r.eL:r.eR)[i]===EDGE.wall)continue;
        const [x,y,z]=point(r,s,side*(r.hw[i]+5.6));
        if(!vacant(x,z,4.7))continue;
        const red=layout()<.52;
        outcrop([x,y-6,z],5.4,6.8);
        outcrop([x,floor,z],4.7,y-floor+1);
        const height=10+layout()*9, before=geodes.length+peaks.length;
        if(red && r===main && Math.sin(s*.042)>-.25)fern(root,r,s,[x,y,z],gloss,low,height,side);
        else if(source && r===main && !red && s-lastGeode>260 && s<main.len-100 &&
          side===(geodes.length%2?1:-1) && vacant(x,z,5.25))
          geodeAt(r,s,x,y,z,side);
        else if(crest && r===main && side===1 && s>=nextPeak && vacant(x,z,5.25))
          peakAt(s,x,y,z);
        else twist(x,y-1.6,z,height,3.8,red);
        const landmark=before<geodes.length+peaks.length;
        const approach=crest && r===main && side===1 && Math.abs(s-nextPeak)<28;
        if(landmark && slate)ledgeAt(r,s-2.6,side);
        for(let j=0;j<6;j++){
          const [a,b,c]=point(r,s+3+j*.98,side*(r.hw[i]+2.5+layout()));
          if(!vacant(a,c,2.4))continue;
          outcrop([a,b-2,c],2.65,2.3);
          gem([a,b-.45,c],(2+layout()*4)*(landmark || approach ? .32 : 1),red?0xff053f:0x0bedff,(layout()-.5)*1.6);
        }
      }
    }
  }
  for(let s=18;s<main.len;s+=41){
    const i=main.index(s);
    if(main.eL[i]===EDGE.wall && main.eR[i]===EDGE.wall)continue;
    const [x,y,z]=point(main,s);
    let roof=y+20;
    for(const r of roads)for(let k=0;k<r.n;k+=3)
      if((x-r.px[k])**2+(z-r.pz[k])**2<34**2)roof=Math.max(roof,r.py[k]+19);
    outcrop([x,89,z],23,-(86-roof));
    for(let j=-2;j<=2;j++){
      const [a,,c]=point(main,s+layout()*6,j*4);
      const len=14+layout()*5;
      twist(a,roof+11,c,-len,2.8+layout()*2,j===1||j===-2);
    }
  }
  // Rubínový dóm dlouhé varianty: devět příčných žeber s broušenými
  // klíny nad cestou. Jejich poloha sleduje zatáčku i stoupání tunelu.
  if(track.def.extension){
    const from=track.nearestMain(334,25,120),to=track.nearestMain(342,36,0);
    for(let i=0;i<9;i++){
      const s=from+16+(to-from-32)*i/8;
      const section=(a,r,d)=>point(main,s+d,(main.hw[main.index(s)]+.65)*Math.cos(a)*r,3+10.2*Math.sin(a)*r);
      for(let j=0;j<20;j++){
        const a=j*Math.PI/20,b=(j+1)*Math.PI/20;
        const col=j%2?0xa80937:0xff194b;
        crystals.quad(section(a,1,-1.2),section(b,1,-1.2),section(b,.92,0),section(a,.92,0),col);
        crystals.quad(section(a,.92,0),section(b,.92,0),section(b,1,1.2),section(a,1,1.2),0x740832);
        crystals.quad(section(a,1,-1.2),section(b,1,-1.2),section(b,1.36,-.65),section(a,1.36,-.65),col,.62);
        crystals.quad(section(a,1.36,-.65),section(b,1.36,-.65),section(b,1,1.2),section(a,1,1.2),0x7e0930);
      }
      for(const side of [-1,1]){
        gem(point(main,s,side*(main.hw[main.index(s)]+.7),-1),6,0xff0844,0);
        glows.push({p:point(main,s-1,side*7.8,8),color:0xff1048,r:7,gain:.65});
      }
      gem(point(main,s,0,13),-4.1,0xffac27,0);
      glows.push({p:point(main,s-1,0,10),color:0xff9a27,r:5,gain:.54});
    }
  }
  // Vzdálené pilíře mezi římsami a obvodem jeskyně. Jejich silueta
  // zůstává čitelná v mlze i při pohledu z horní galerie do propasti.
  const ridge=mulberry32(521);
  for(let x=-500;x<520;x+=43)for(let z=-330;z<340;z+=43){
    const cx=x+ridge()*23,cz=z+ridge()*23;
    let dist=Infinity;
    for(const r of roads)for(let i=0;i<r.n;i+=4)
      dist=Math.min(dist,(cx-r.px[i])**2+(cz-r.pz[i])**2);
    if(dist<42**2 || dist>154**2)continue;
    if((cx-195)**2+(cz-215)**2<32**2 || (cx+26)**2+(cz-103)**2<32**2)continue;
    const h=32+ridge()*46;
    outcrop([cx,floor,cz],17+ridge()*10,h);
    outcrop([cx,87,cz],19+ridge()*8,-(28+ridge()*26));
    const col=ridge()>.45?0x36dfff:0xff488e;
    for(let i=-1;i<=1;i++)gem([cx+5*i,floor+h*.56,cz],h*(.35+ridge()*.32),col,i*9);
    glows.push({p:[cx,floor+h,cz],r:23,color:col,gain:.62});
  }
  // Prameny vytékají ze skalní římsy a mizí v jezeře.
  const falls=new Quads(), arch=new Quads();
  for(const [x,z,angle] of [[-72,109,.42],[117,229,-.5],[21,-112,-.35],[-381,64,1.52]]){
    const lip=(d,y,r=0)=>[x+d*Math.cos(angle)-r*Math.sin(angle),y,z+d*Math.sin(angle)+r*Math.cos(angle)];
    const crest=d=>53+2*Math.cos(d*.37);
    for(let n=-20;n<20;n++){
      const d=n,e=n+1;
      rock.quad(lip(d,crest(d),-1),lip(e,crest(e),-1),lip(e,88,-6),lip(d,88,-6),0x9264ab);
      // Oddělené proudy se při pádu rozšiřují a na úpatí mizí v pěně.
      const sheet=(u,t)=>lip(u*(1+.12*t),crest(u)*(1-t)-14*t,
        .9+1.75*Math.sin(u*.77)+4*Math.sqrt(t)+.8*Math.sin(10*t+u));
      for(let j=0;j<12;j++){
        const a=j/12,b=(j+1)/12;
        falls.quad(sheet(d,a),sheet(e,a),sheet(e,b),sheet(d,b),0xffffff);
      }
      if(n%5===0){
        outcrop(lip(d,-13,4),5,7+ridge()*9);
        glows.push({p:lip(d,-7,7),r:15,color:0x79ffff,gain:.8});
        glows.push({p:lip(d,crest(d)-2,3),r:9,color:0x79ffff,gain:.36});
      }
    }
    for(const d of [-22,22])twist(...lip(d,-14),83,10,false);
  }
  // Obří smotané pendreky vystupují z horniny na protější straně průrvy.
  // Každý závit má vlastní průřez a souřadnice podél vlákna.
  const coils=new Quads(), coilUV=[];
  for(const [x,y,z,angle,col] of [[-26,36,103,.48,0xff2862],[195,40,215,-.42,0xff873d]]){
    const place=(u,v,d)=>[x+Math.sin(angle)*u-Math.cos(angle)*d,y+v,z+Math.cos(angle)*u+Math.sin(angle)*d];
    outcrop([x,floor,z],18,y-floor-6);
    outcrop([x+9,floor,z],13,y-floor+12);
    let last;
    for(let i=0;i<=144;i++){
      const a=i*tau/44,r=2.2+i*.096,ring=[];
      for(let j=0;j<12;j++){
        const b=tau*j/12, dist=r+2.18*Math.cos(b);
        ring.push(place(dist*Math.cos(a),dist*Math.sin(a),2.6*Math.sin(b)+.03*i));
      }
      if(last)for(let j=0;j<12;j++){
        const k=(j+1)%12;
        coils.quad(last[j],last[k],ring[k],ring[j],j===3||j===4?col:0x43213f,1.3);
        const u=j/6,v=i/12;
        coilUV.push(u,v,u+1/6,v,u+1/6,v+1/12,u,v,u+1/6,v+1/12,u,v+1/12);
      }
      last=ring;
    }
    glows.push({p:place(0,0,6),color:col,r:22,gain:.62});
    for(let i=-2;i<=2;i++)gem(place(i*6,-20,7),7+Math.abs(i)*3,col,i*1.6);
  }
  // Tři propletené prameny tvoří obří oko nad doskokem.
  for(let strand=0;strand<3;strand++){
    let last;
    for(let i=0;i<=48;i++){
      const a=i*Math.PI/48, spin=a*6+strand*tau/3, ring=[];
      for(let j=0;j<8;j++){
        const b=tau*j/8, radius=17+1.6*Math.cos(spin)+1.55*Math.cos(b);
        ring.push(point(main,main.gap1+12+1.6*Math.sin(spin)+1.55*Math.sin(b),
          radius*Math.cos(a),radius*Math.sin(a)-1));
      }
      if(last)for(let j=0;j<8;j++){
        const k=(j+1)%8;
        arch.quad(last[j],last[k],ring[k],ring[j],strand?0x422651:0xff174a,1.6);
      }
      last=ring;
    }
  }
  const material={vertexColors:true,side:T.DoubleSide};
  function add(batch,mat,name){
    const mesh=batch.mesh(mat);mesh.name=name;mesh.receiveShadow=true;root.add(mesh);return mesh;
  }
  const spray=cascadeMap();
  const water=add(falls,new T.MeshBasicMaterial({...material,map:spray}),'Tyrkysové vodopády');
  water.material.userData.ownedTextures=[spray];
  water.material.onBeforeCompile=fallingWater;
  const uv=water.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++){
    const q=Math.floor(i/6),corner=i%6;
    uv.setXY(i,(Math.floor(q/12)+Number([1,2,4].includes(corner)))/13,
      -(q%12+Number([2,4,5].includes(corner)))/5.2);
  }
  const clock={value:0};
  root.add(halos(glows,clock,main,low));
  const rolls=add(coils,gloss,'Lékořicové spirály');
  rolls.geometry.setAttribute('uv',new T.Float32BufferAttribute(coilUV,2));
  const braid=add(arch,gloss,'Pendrekové oko');
  // Podélná vlákna sledují každý z pramenů po celém oblouku.
  const braidUV=braid.geometry.attributes.uv;
  for(let i=0;i<braidUV.count;i++){
    const q=Math.floor(i/6),corner=i%6;
    braidUV.setXY(i,((q%8)+Number([1,2,4].includes(corner)))/4,
      (Math.floor(q/8)%48+Number([2,4,5].includes(corner)))/8);
  }
  const icing=tex.amethyst?surfaceMaterial('ground',quality,{...material,relief:true,keepMap:true,bump:false,map:tex.amethyst}):
    surface('glaze',.095,0x72597f,27);
  polish(icing,glows,low,spray);
  const path=add(road,icing,'Ametystové dno jeskyně');
  const {color:colors,position:vertices,uv:floorUV}=path.geometry.attributes;
  for(let i=0;i<colors.count;i++){
    const lane=Math.floor(i/6)%6+([1,2,4].includes(i%6)?1:0);
    const x=vertices.getX(i),z=vertices.getZ(i);
    const mix=jointColors[Math.floor(i/36)*2+Number([2,4,5].includes(i%6))];
    const end=Math.floor(i/36)*2+Number([2,4,5].includes(i%6));
    const contact=edgeShade[end][lane<3?0:1]?.56:1;
    let shadow=1;
    if(lane<=1 || lane>=5)for(const {position:p} of slabs){
      const d2=(p.x-x)**2+(p.z-z)**2+(p.y-vertices.getY(i))**2;
      if(d2<81)shadow=Math.min(shadow,.23+.77*d2/81);
    }
    const shade=shadow*(1-(1-contact)*Math.pow((lane-3)/3,6))*(1-.31*(1-mix)*Math.pow((lane-3)/3,4))*(.95+.07*Math.sin(x*.13+z*.09));
    colors.setXYZ(i,colors.getX(i)*shade,colors.getY(i)*shade,colors.getZ(i)*shade);
    floorUV.setXY(i,x/16+.14*Math.sin(z*.12),z/16+.13*Math.cos(x*.17));
  }
  // Odrazy přilehlých krystalů na dně počítáme jednou při stavbě.
  const bins=new Map(),cell=x=>Math.floor(x/12);
  for(const source of glows){
    if(source.r>10)continue;
    const [x,,z]=source.p,tint=new T.Color(source.color);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const key=(cell(x)+i)*1024+cell(z)+j;
      if(!bins.has(key))bins.set(key,[]);
      bins.get(key).push({p:source.p,tint});
    }
  }
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
    const nearby=bins.get(cell(x)*1024+cell(z));
    if(!nearby)continue;
    for(const {p,tint} of nearby){
      const f=.72*Math.max(0,1-((x-p[0])**2+(z-p[2])**2+(y-p[1])**2)/144)**3;
      if(f)colors.setXYZ(i,colors.getX(i)+tint.r*f,colors.getY(i)+tint.g*f,colors.getZ(i)+tint.b*f);
    }
  }
  const wall=add(rock,surface('cavern',.7,0x4c3658,19),'Klenba a skály');
  project(wall.geometry,24);
  if(tex.cave){
    const m=wall.material;
    m.map=tex.cave;m.color.setScalar(1.34);m.normalMap=null;
    if(!low){m.bumpMap=tex.cave;m.bumpScale=.14;m.onBeforeCompile=rockLayers;}
  }
  const bed=add(strata,wall.material,'Skalní podloží');
  project(bed.geometry,16);
  // Tyrkysové světlo vystupuje ze dna trhlin a mizí na úrovni vozovky.
  const rim=bed.geometry.attributes.color;
  for(let i=0;i<rim.count;i++){
    const layer=Math.floor(i/6)%5+Number([2,4,5].includes(i%6));
    const a=[0,.03,.19,.68,1.8,3][layer];
    rim.setXYZ(i,rim.getX(i),rim.getY(i)+a*.75,rim.getZ(i)+a);
  }
  // Sdílené modely místo statisíců kopií vrcholů. Každý výřez dostane jen
  // krápníky uvnitř záběru a před koncem mlhy.
  for(const entry of spires.values()){
    entry.levels=[quality,'far'].map((level,i)=>{
      const mesh=new T.InstancedMesh(ropeModel(entry.sign,entry.red,level),gloss,entry.items.length);
      mesh.name='Krápníky z lékořice';mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      if(i)entry.items.forEach((item,k)=>mesh.setMatrixAt(k,item.matrix));
      else mesh.count=0;
      root.add(mesh);
      return mesh;
    });
  }
  const frustum=new T.Frustum(), vp=new T.Matrix4();
  root.userData.cullCave=cam=>{
    cam.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    const eye=cam.position;
    for(const mesh of slabs)mesh.visible=mesh.position.distanceToSquared(eye)<135*135;
    for(const mesh of peaks)mesh.visible=mesh.position.distanceToSquared(eye)<155*155;
    for(const mesh of geodes)mesh.visible=mesh.position.distanceToSquared(eye)<155*155;
    for(const {levels,items} of spires.values()){
      for(const m of levels)m.count=0;
      for(const {matrix,sphere,radius,y,end} of items){
        if(!frustum.intersectsSphere(sphere))continue;
        // Vzdálenost od osy kužele, ne od středu několik pater vysoké skály.
        const dy=Math.max(0,Math.min(y,end)-eye.y,eye.y-Math.max(y,end));
        const d2=(eye.x-sphere.center.x)**2+dy*dy+(eye.z-sphere.center.z)**2;
        if(d2>(145+radius*1.4)**2)continue;
        const reach=Math.min(low?26:56,14+radius*6);
        const m=levels[d2<reach*reach?0:1];
        m.setMatrixAt(m.count++,matrix);
      }
      for(const m of levels)if(m.count)m.instanceMatrix.needsUpdate=true;
    }
  };
  const crystal=surface('gem',.22,0xc0fbff,70);
  crystal.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=vColor.rgb*(.1+.73*edge*edge);
      #include <opaque_fragment>`);
  };
  if(tex.amethyst)crystal.map=tex.amethyst;
  const swim=beasts(root,gallery,lagoon,gloss,crystal,low);
  const gems=add(crystals,crystal,'Rubíny a tyrkysové krystaly');
  project(gems.geometry,3.8);
  add(light,new T.MeshBasicMaterial({...material,map:surfaceMap('sugar')}),'Šipky a startovní čára');
  const pit=new T.Mesh(new T.PlaneGeometry(1080,720),new T.MeshBasicMaterial({color:0x1af1ff,map:tex.zele||surfaceMap('cocoa')}));
  const coords=pit.geometry.attributes.uv;
  for(let i=0;i<coords.count;i++)coords.setXY(i,coords.getX(i)*27,coords.getY(i)*18);
  pit.name='Podzemní jezero';
  pit.rotation.x=-Math.PI/2;pit.position.y=track.lakeY;root.add(pit);
  const gain=surfaceGain('gem');
  root.userData.flow=t=>{clock.value=t;swim(t);spray.offset.y=t*.26;gems.material.color.setScalar(gain*(1+.09*Math.sin(t*2)));};
  return root;
}
