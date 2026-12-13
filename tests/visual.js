// node tests/visual.js /tmp/louka high [1920x1200]
// Snímky pro porovnání verzí, bez HUD. Vyžaduje Playwright a Chromium.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const [dir, quality='high', size='960x600', trackId='piskotova-louka'] = process.argv.slice(2);
assert(dir && ['low','medium','high'].includes(quality), 'Zadej složku pro snímky a kvalitu');
mkdirSync(dir, {recursive:true});
const [width,height] = size.split('x').map(Number);
const port = 48000 + Math.floor(Math.random()*1000);
const url = 'http://127.0.0.1:' + port;
const server = spawn('python3',['server.py',String(port)], {
  cwd:fileURLToPath(new URL('../',import.meta.url)), env:{...process.env,ZAVODY_NO_UPDATE:'1'}, stdio:'ignore'
});
let browser;
try {
  for (let i=0; i<50; i++) {
    if (server.exitCode !== null) throw Error('Server skončil');
    if (await fetch(url+'/version.json').then(r=>r.ok,()=>false)) break;
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  const page = await browser.newPage({viewport:{width,height},isMobile:quality==='low',hasTouch:quality==='low'});
  const errors = [];
  page.on('pageerror', e=>errors.push(e.message));
  page.on('console', m=>{ if(m.type()==='error') errors.push(m.text()); });
  await page.goto(url+'/?volno=1&seed=5&trat='+encodeURIComponent(trackId)+'&gfx='+quality);
  await page.waitForFunction(()=>window.__app?.ready,null,{timeout:90000});
  await page.evaluate(()=>{window.requestAnimationFrame=()=>0;});
  const shots=trackId==='karamelove-terasy'?[['main',670],['main',710],['main',985],['main',1016],['main',1040],['main',1140],['main',1190],['hraz',78],['stola',85],['sesup',50],['sesup',100],['main',1034,2],['main',1120,4]]:[['main',40],['main',300],['main',670],['main',930],['potok',104],['lesni',43],['drobky',36],['main',250,2],['main',45,4]];
  for (const [route,s,players=1] of shots) {
    const result = await page.evaluate(async ([route,s,n])=>{
      const {world,view,renderer} = window.__app;
      const {place} = await import('/js/sim/kart.js');
      const {Assets} = await import('/js/render/assets.js');
      const {splitRects} = await import('/js/render/layout.js');
      const w = new world.constructor(world.track.def,n);
      w.karts.forEach((k,i)=>{
        k.car=k.look;
        place(k,w.track,s+90*i);
        if (route!=='main') {
          const r=w.track.branches.find(b=>b.name===route), q={};
          r.at(s,0,q);
          k.px=k.x=q.x; k.py=k.y=q.y; k.pz=k.z=q.z; k.pyaw=k.yaw=q.yaw;
        }
      });
      view.bind(w,splitRects(n));
      w.tick=120;
      view.frame(1,.016,n===1);
      const gl=renderer.getContext();
      return {id:w.track.id, quality:view.quality, error:gl.getError(), missing:Assets.missing,
        jpeg:renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1],
        triangles:renderer.info.render.triangles};
    },[route,s,players]);
    assert.equal(result.id,trackId);
    assert.equal(result.quality,quality);
    assert.deepEqual(result.missing,[]);
    assert.equal(result.error,0);
    assert.deepEqual(errors,[]);
    const file=join(dir,[quality,route,s,players].join('-')+'.jpg');
    writeFileSync(file,Buffer.from(result.jpeg,'base64'));
    console.log(file,players===1 ? result.triangles : 'split');
  }
} finally {
  server.kill();
  await browser?.close();
}
