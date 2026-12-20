import test from 'node:test';
import assert from 'node:assert/strict';
import {crestaTowers} from '../dist/city.js';
import {carPose,lines,bridgeSpans} from '../dist/rail.js';

// Distance in plan from a point to the car's oriented footprint. This
// includes both cab bumpers, side doors and the overhang outside the bogies.
function clearance(pose,point,scale){
 const {p,yaw}=pose;
 const x=point.x-p.x,z=point.z-p.z;
 const u=Math.abs(x*Math.cos(yaw)-z*Math.sin(yaw));
 const v=Math.abs(x*Math.sin(yaw)+z*Math.cos(yaw));
 return Math.hypot(Math.max(0,u-.93*scale),Math.max(0,v-2.34*scale))
}
test('each M1 car clears the full projecting balconies at Cresta',()=>{
 let closest=Infinity;
 for(let d=0;d<lines[0].length;d+=.015){
  // Every car follows the same chord. The last car has its cab reversed.
  for(const idx of [0,1,2,3]){
   const pose=carPose(0,d,idx);
   for(const [x,y,z,rad,floors] of crestaTowers){
    for(let n=0;n<floors;n++){
     const margin=clearance(pose,{x:x+.233*n,z},1)-rad-.316;
     closest=Math.min(closest,margin)
    }
   }
  }
 }
 assert.ok(closest>.5,'car-to-building clearance '+closest)
});
test('M2 clears M1 bridge supports and the underside of every arch',()=>{
 const [blue,green]=lines;
 const spans=bridgeSpans(blue);
 const piers=spans.map(({d})=>blue.pt(d));
 const ceiling=[];
 const roof=green.y+green.scale*2.15;
 let minGap=Infinity;
 for(const {d,span,drop} of spans){
  for(let k=0;k<=64;k++){
   const t=k/64;
   const low=blue.y-.73-drop*(1-Math.sqrt(1-(2*t-1)**2));
   if(low>roof+.35)continue;
   ceiling.push(blue.pt(d+.28+(span-.56)*t));
  }
 }
 for(let d=0;d<green.length;d+=.015){
  const pose=carPose(1,d,0);
  for(const p of piers){
   if(pose.p.distanceToSquared(p)>64)continue;
   minGap=Math.min(minGap,clearance(pose,p,green.scale)-1.22)
  }
  for(const p of ceiling){
   if(pose.p.distanceToSquared(p)>36)continue;
   minGap=Math.min(minGap,clearance(pose,p,green.scale)-.89)
  }
 }
 assert.ok(minGap>.2,'car-to-structure clearance '+minGap)
});
