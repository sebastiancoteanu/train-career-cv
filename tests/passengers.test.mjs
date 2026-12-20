import test from 'node:test';
import assert from 'node:assert/strict';
import {lines,stops,makeTrain} from '../dist/rail.js';
import {makeService,service,mod,lap,dwell} from '../dist/service.js';
import {aperture,createPassengers,platforms,paths} from '../dist/passengers.js';
import {routeGoal} from '../dist/views.js';

test('both trains serve every platform, only opening while stationary',()=>{
 for(const [l,route] of service.entries()){
  const calls=new Set();
  for(let k=0;k<lap*60;k++){
   const t=k/60;
   const atStop=route.berths(t);
   for(const {run,i,age} of atStop){
    if(aperture(age)===0)continue;
    calls.add(run+'-'+i);
    for(const delta of [-.04,0,.04]){
     const d=mod(route.distances(t+delta)[run],lines[l].length);
     assert.ok(Math.abs(d-routeGoal(i))<1e-5)
    }
   }
  }
  assert.equal(calls.size,route.calls.length*2)
 }
});
test('commuters let others out, cross only through open doors and never overlap',()=>{
 for(const {s,gates,waiting} of platforms){
  assert.ok(waiting.length>gates.length&&gates.some(g=>g.active));
  const moving=gates.filter(g=>g.active);
  for(const g of moving){
   assert.equal(paths(g,0)[0].visible,true);
   assert.equal(paths(g,dwell)[0].visible,false);
   assert.equal(paths(g,0)[1].visible,false);
   assert.equal(paths(g,dwell)[1].visible,true)
  }
  for(let frame=0;frame<=60*dwell;frame++){
   const age=frame/60,people=waiting.map(w=>w.p);
   for(const g of gates){
    const walkers=paths(g,g.active?age:0);
    for(const {visible,x,z} of walkers){
     if(!visible)continue;
     if(x>.68&&x<1.17){
      assert.ok(aperture(age)>.99);
      assert.ok(Math.abs(z)<.14)
     }
     people.push(g.point(x,z))
    }
    if(walkers[0].x<1.25)assert.ok(walkers[1].x>1.8);
   }
   for(let j=0;j<people.length;j++)for(let k=j+1;k<people.length;k++){
    assert.ok(people[j].distanceTo(people[k])>.315*s)
   }
  }
 }
});
test('manual returns, restarts and interrupted stops keep doors aligned with the train',()=>{
 for(const [l,line] of lines.entries()){
  const run=makeService(l),calls=service[l].calls;
  let seed=5;
  for(let n=0;n<23000;n++){
   seed=seed*16807%2147483647;
   if(seed%191===0)run.resume();
   if(seed%101===0)run.visit(calls[(seed>>5)%calls.length].i,seed%5===0);
   run.tick(1/40);
   for(const {i,run:j,age} of run.boarding()){
    assert.equal(stops[i].l,l);
    if(aperture(age)>0)assert.ok(Math.abs(mod(run.positions()[j],line.length)-routeGoal(i))<1e-5)
   }
  }
 }
});
test('passenger and door instances have bounded counts and valid transforms',()=>{
 const trains=lines.map((_,l)=>{
  const t=makeTrain(l,l?3:4);
  return [t,makeTrain(l,l?3:4,null,t)]
 });
 const crowd=createPassengers(trains);
 for(let t=0;t<lap;t+=.21){
  trains.forEach((pair,l)=>pair.forEach((train,j)=>train.move(service[l].distances(t)[j])));
  crowd.update(t,service.flatMap(r=>r.berths(t)));
  for(const mesh of crowd.group.children){
   assert.ok(mesh.count<=mesh.instanceMatrix.count);
   assert.ok(mesh.instanceMatrix.array.subarray(0,mesh.count*16).every(Number.isFinite))
  }
 }
});
