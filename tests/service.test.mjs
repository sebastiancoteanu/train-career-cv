import test from 'node:test';
import assert from 'node:assert/strict';
import {lines,stops} from '../dist/rail.js';
import {tourOrder} from '../dist/content.js';
import {routeGoal} from '../dist/views.js';
import {makeService,service,lap,interval,mod} from '../dist/service.js';

function close(a,b){assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)}
const positionAt=(run,stop)=>run.positions().some(x=>Math.abs(mod(x,lines[stops[stop].l].length)-routeGoal(stop))<1e-6);
function check(run,seconds,direction=1){
 const n=Math.ceil(seconds*60);
 for(let i=0;i<n;i++){
  const before=run.positions();run.tick(seconds/n);
  run.positions().forEach((value,k)=>assert.ok(direction*(value-before[k])>=-1e-8))
 }
}
for(const [l,line] of lines.entries()){
 const {calls,cruise,distances,offset}=service[l];
 test('M'+(l+1)+' completes unbroken laps and dwells at each platform',()=>{
  const run=makeService(l),start=run.positions();
  check(run,lap*5);
  run.positions().forEach((d,i)=>close(d-start[i],5*line.length));
  for(let t=-lap;t<lap;t+=1/60){
   const [a,b]=distances(t);
   const [c,d]=distances(t+interval);
   close(d,a);close(c-line.length,b);
   assert.ok(Math.min(a-b,line.length-a+b)>(l?10:18));
   const next=distances(t+1/60);
   next.forEach((v,i)=>assert.ok(v-[a,b][i]<=cruise/60+1e-8))
  }
  for(const stop of calls){
   for(const t of [stop.arrival,stop.arrival+.55,stop.departure])close(distances(t-offset)[0],routeGoal(stop.i));
   assert.ok(distances(stop.arrival-offset-.25)[0]<stop.d);
   assert.ok(distances(stop.departure-offset+.25)[0]>stop.d)
  }
 });
 test('M'+(l+1)+' allows a manual reverse and resumes at that station',()=>{
  const run=makeService(l);
  for(const c of calls){run.visit(c.i);run.tick(3);assert.ok(positionAt(run,c.i))}
  for(const c of calls.slice(0,-1).reverse()){
   const from=run.positions()[0];
   run.visit(c.i);check(run,3,-1);
   assert.ok(positionAt(run,c.i));assert.ok(run.positions()[0]<from);
  }
  const last=run.positions();run.resume();assert.deepEqual(run.positions(),last);
  check(run,10);assert.ok(run.positions()[0]>last[0]);
  run.visit(calls.at(-1).i,false,true);
  run.visit(calls[0].i);run.tick(.52);
  const here=run.positions();run.resume();assert.deepEqual(run.positions(),here);check(run,28);
 });
}
test('starting the automated tour at any phase always goes forward',()=>{
 for(let delay=0;delay<interval;delay+=.25){
  const trains=[makeService(0),makeService(1)];
  trains.forEach(t=>t.tick(delay));
  trains[1].visit(tourOrder[1],true,false,3);
  for(const i of tourOrder){
   const train=trains[stops[i].l];
   train.visit(i,true);
   trains.forEach(t=>check(t,5.25));
   assert.ok(positionAt(train,i))
  }
  trains.forEach(t=>{t.resume();check(t,3)})
 }
});
test('reduced motion keeps manual navigation instantaneous',()=>{
 const run=makeService(0);
 run.visit(4,false,true);assert.ok(positionAt(run,4));run.resume();
 const start=run.positions();run.tick(12,true);assert.deepEqual(run.positions(),start)
});
