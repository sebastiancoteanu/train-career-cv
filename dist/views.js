import {lines,stops} from './rail.js'
export function camPose(i,aspect=16/9){
 const phone=aspect<.89;
 if(i<0){
  return {x:0,y:4.75,z:0,az:0,el:Math.atan2(8.55,37),r:Math.hypot(8.55,37),fov:36,shift:0}
 }
 const {x,z,l,d}=stops[i],{p,side}=lines[l].pose(d);
 p.addScaledVector(side,-.26);
 const fov=phone?53:36;
 const shift=phone?0:.18;
 const az=[.33,-.46,.44,-.45,-.328,-.45,.40][i];
 if(i===4)return {x:10.91,y:6.09,z:12.81,az,el:.247,r:14.74,fov,shift}
 return {x:p.x,y:p.y+(l?1.01:1.24),z:p.z,az,el:l?.35:.325,r:l?10.95:13.9,fov,shift}
}
export const routeGoal=(i)=>stops[i].d+(i===4?4.65:stops[i].l?1.01:1.55)

export const portraitView={x:-.75,y:1.94,z:1,az:.18,el:.365,r:42.5,fov:57.5,shift:0};
