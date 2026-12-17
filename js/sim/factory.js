// Čokoládovna: plán stavebnice (js/sim/plan.js) pro fyziku, navigaci, minimapu i model.
// Budova ve tvaru H: ochoz a boční lávky v 10 m, horní mosty ve 20 m, kotle a zdi. Vnější okruh je pás,
// který auta unáší proti směru hodin; zdi mají uprostřed průjezd, v rozích jsou zídky skladů.
import {spring,bumper} from './playground.js';

export function factorySpec(){
  const decks=[],blocks=[];
  const deck=(x,z,w,d,y,sx=0,sz=0)=>decks.push({x,z,w,d,y,sx,sz});
  const block=(x,z,w,d,h,kind='wall')=>blocks.push({x,z,w,d,h,kind});
  deck(0,0,76,20,10);
  for(const s of [-1,1]){
    deck(s*48,0,20,108,10);
    deck(0,s*40,24,18,20);
    // zdi s průjezdem 10 m uprostřed
    for(const t of [-1,1]){block(t*10.5,s*69,11,5,7);block(s*81,t*13,5,16,7);}
    for(const t of [-1,1]){
      deck(s*48,t*72,20,36,5,0,-t*10/36);
      deck(s*25,t*40,26,18,15,-s*10/26);
      block(s*48,t*21,20,5,9,'base');
      block(s*23,t*21,14,14,14,'vat');
      block(s*66,t*59,4,27,6);
      block(s*30,t*5,4,9,9,'base');
      // sklady v rozích: zídky, za které se dá schovat
      block(s*90,t*66,16,4,4);block(s*80,t*78,4,14,4);
    }
  }
  const nodes=[],chains=[];
  nodes.push([0,0,10],[0,0,0]);
  for(const s of [-1,1]){
    chains.push([[0,0,10],[s*48,0,10]]);
    for(const t of [-1,1]){
      chains.push([[0,s*40,20],[t*13,s*40,20],[t*38,s*40,10],[t*48,s*40,10],[t*48,s*54,10],[t*48,s*92,0]]);
      chains.push([[t*48,s*40,10],[t*48,0,10]]);
      for(const [x,z] of [[10,35],[10,56],[26,36],[35,14],[34,52],[28,81],[61,12],[61,35],[73,35],[73,80],[94,20],[94,55],[0,84],[0,107],[0,62],[81,0],[104,0],[46,0],[110,40]])nodes.push([t*x,s*z,0]);
    }
  }
  return {decks,blocks,nodes,chains,
    zones:[{shape:'ring',r0:100,r1:124,spin:7}],
    limit:{r:124},crown:{x:0,y:10,z:0},
    spawns:[[48,105],[-102,30],[-48,-105],[102,-30],[-48,105],[102,30],[48,-105],[-102,-30]],
    gems(){
      const gems=[],gem=(x,z,y=0,value=1)=>gems.push({x,z,y,value,wait:0});
      gem(0,0,0,3);
      for(const s of [-1,1]){
        gem(0,40*s,20,3);gem(0,s*92);gem(98*s,0);gem(s*48,0,10,2);
        gem(s*15,0,10,2);gem(s*62,0);gem(0,s*69);
        for(const t of [-1,1]){gem(s*48,t*40,10,2);gem(s*77,t*42);gem(s*27,t*54);gem(s*48,t*97);gem(s*100,t*55);}
      }
      return gems;
    },
    devices(){
      const devices=[];
      for(const s of [-1,1]){
        devices.push(bumper(s*53,10,0,1.4,14,1.1,s,2.1));
        devices.push(bumper(0,0,s*112,12,0,.9,s,2.1));
        for(const t of [-1,1]){
          devices.push(spring(s*18,0,t*44,3.8));
          devices.push(spring(s*48,0,t*108,3.4));
        }
      }
      return devices;
    }};
}
