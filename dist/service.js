// One clock per line. Each carriage samples its own arc length on the closed rail.
// A second service, half a lap behind, enters as the first rounds the far side.
import {lines,stops} from './rail.js';
import {routeGoal} from './views.js';

export const interval=32;
export const lap=interval*2;
export const dwell=3.1;
const ramp=.9;
const firstFrame=[63.68,19.577];
export const mod=(a,n)=>a-Math.floor(a/n)*n;

function timetable({length},l){
 const calls=stops.flatMap((s,i)=>s.l===l?[{i,d:routeGoal(i)}]:[]);
 const cruise=length/(lap-calls.length*(ramp+dwell));
 for(const [index,c] of calls.entries()){
  c.arrival=c.d/cruise+index*(ramp+dwell)+ramp/2;
  c.departure=c.arrival+dwell;
 }
 function position(seconds){
  // Keep the result unwrapped across lap boundaries. The rail itself wraps.
  const laps=Math.floor(seconds/lap),t=mod(seconds,lap);
  let lost=0;
  for(const stop of calls){
   if(t<stop.arrival-ramp)break;
   if(t<stop.arrival)return laps*length+stop.d-cruise*(stop.arrival-t)**2/(2*ramp);
   if(t<=stop.departure)return laps*length+stop.d;
   if(t<stop.departure+ramp)return laps*length+stop.d+cruise*(t-stop.departure)**2/(2*ramp);
   lost+=ramp+dwell;
  }
  return laps*length+(t-lost)*cruise
 }
 // Match the opening view to the original composition, including the green
 // train as it accelerates out of the campus station.
 let lo=0,hi=lap;
 for(let j=0;j<52;j++){
  const t=(lo+hi)/2;
  if(position(t)<firstFrame[l])lo=t;else hi=t;
 }
 const offset=(lo+hi)/2;
 const distances=seconds=>[position(seconds+offset),position(seconds+offset-interval)];
 // A call belongs to exactly one of the two trains, even across a lap boundary.
 function berths(seconds){
  const events=[];
  for(const stop of calls){
   const elapsed=seconds+offset-stop.arrival;
   const age=mod(elapsed,interval);
   if(age<dwell-1e-8)events.push({i:stop.i,run:mod(Math.floor(elapsed/interval),2),age});
  }
  return events
 }
 return {calls,cruise,offset,distances,berths}
}
export const service=lines.map(timetable);

// Camera controls and train direction are independent. In the overview the
// schedule never reverses. A manual selection can retrace the same train's route.
export function makeService(l){
 const {calls,distances,offset,berths}=service[l];
 let time=0, trip=null, parked=null, reversing=null;
 // Fast travel skips intermediate stops. At the destination the platform
 // animation runs on the regular clock, even when arriving in reverse.
 const boarding=()=>trip?(trip.wait>0?trip.clearing:[]):reversing?[reversing]:berths(time);
 function visit(i,automatic=false,instant=false,lead=0){
  const stop=calls.find(c=>c.i===i);
  if(parked?.stop===stop)return trip?trip.wait+trip.duration-trip.elapsed:0;
  const phase=stop.departure-offset;
  let target;
  if(automatic){
   const wait=mod(phase-time,interval);
   target=time+(wait>interval-1e-8?0:wait);
  }else if(parked){
   target=parked.target+stop.departure-parked.stop.departure;
  }else{
   target=phase+Math.round((time-phase)/interval)*interval;
  }
  const span=Math.abs(target-time);
  const atPlatform=target>=time-1e-7&&target-time<=dwell+1e-7;
  const travel=automatic?Math.min(3.2,1.22+span*.23):Math.min(2.8,1.22+span*.137);
  const duration=instant||atPlatform?0:travel+lead;
  // Finish any exchange under way before releasing the train. If the
  // visitor taps quickly, accelerate that exchange rather than cutting it.
  const clearing=boarding();
  const remaining=Math.max(0,...clearing.map(b=>dwell-b.age));
  const wait=duration?remaining/4:0;
  const reverse=target<time;
  trip=duration?{from:time,target:reverse?target:target-dwell,reverse,duration:duration-wait,wait,clearing,elapsed:0}:null;
  if(instant||duration)reversing=null;
  if(instant)time=target;
  parked={stop,target};
  return duration
 }
 function tick(dt,still=false){
  if(still){if(parked)time=parked.target;trip=null;reversing=null;return}
  if(trip){
   if(trip.wait>0){
    const used=Math.min(dt,trip.wait);
    trip.wait-=used;dt-=used;
    for(const call of trip.clearing)call.age+=used*4;
    if(trip.wait>0)return
   }
   trip.elapsed+=dt;
   const k=Math.min(1,trip.elapsed/trip.duration);
   const edge=.12,denominator=2*edge*(1-edge);
   const eased=k<edge?k*k/denominator:k>1-edge?1-(1-k)**2/denominator:(k-edge/2)/(1-edge);
   time=trip.from+(trip.target-trip.from)*eased;
   if(k===1){
    const extra=trip.elapsed-trip.duration;
    time=trip.target;
    if(trip.reverse){
     // The return journey meets the departure end of a stationary
     // interval first. Let people walk forwards in their own time.
     const call=berths(time-dwell/2).find(c=>c.i===parked.stop.i);
     reversing=extra<dwell?{...call,age:extra}:null
    }else time=Math.min(parked.target,time+extra);
    trip=null
   }
  }else if(reversing){
   reversing.age+=dt;if(reversing.age>=dwell)reversing=null;
  }else if(parked)time=Math.min(parked.target,time+dt);
  else time+=dt
 }
 function resume(){
  if(trip?.wait>0){
   const here=berths(time)[0];
   if(here)time+=trip.clearing[0].age-here.age;
   else reversing=trip.clearing[0]
  }
  trip=null;parked=null
 }
 return {visit,tick,resume,positions:()=>distances(time),boarding}
}
