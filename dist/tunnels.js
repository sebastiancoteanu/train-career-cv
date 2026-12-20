import {PI,cos,sin,V,box,at,quad,surface,glow,matte} from './shapes.js';
import {lines} from './rail.js';

const route=lines[1];
// The short woodland tunnel and the longer passage below the upper island.
// Use the same route samples for the retaining walls, lights and terrain cuts.
function bore(from,to){
 const n=Math.ceil((to-from)/.55);
 return Array.from({length:n+1},(_,i)=>route.pose(from+(to-from)*i/n))
}
export const woodlandStart=29.65;
const woodlandEnd=33.42,islandStart=39.35,islandEnd=78.38;
const tunnels=[bore(woodlandStart,woodlandEnd),bore(islandStart,islandEnd)];
const lampColor=0xe6c79c;
function portal({p,yaw},end){
 at(p.x,p.y,p.z,yaw+(end?0:PI),()=>{
  for(let i=0;i<19;i++){
   const a=PI*(i+.5)/19;
   box(cos(a)*1.53,.76+sin(a)*1.53,0,.285,.56,.67,i%2?0xb7a69a:0xc9bdab,matte,0,0,a+PI/2);
   box(cos(a)*1.275,.76+sin(a)*1.275,.351,.23,.087,.08,0x635a59,matte,0,0,a+PI/2)
  }
  for(const q of [-1,1]){
   box(q*1.52,-.65,0,.548,2.911,.864,0xb7a69a);
   box(q*1.533,.676,0,.662,.243,.95,0xffe6bf)
  }
 })
}
export function tunnelsAndPortals(){
 for(const frames of tunnels){
  portal(frames[0],false);portal(frames.at(-1),true);
  const shell=[],lining=[];
  let prev;
  for(const [j,{p,side,yaw}] of frames.entries()){
   const point=(x,y)=>p.clone().addScaledVector(side,x).add(V(0,y,0));
   const section=r=>[
    point(r,-.43),...Array.from({length:17},(_,i)=>point(r*cos(i*PI/16),.76+r*sin(i*PI/16))),point(-r,-.43)
   ];
   const next=[section(1.295),section(1.56)];
   if(prev)for(const [k,vertices] of [lining,shell].entries()){
    for(let i=1;i<next[k].length;i++)quad(vertices,prev[k][i-1],prev[k][i],next[k][i],next[k][i-1])
   }
   if(j%3===1&&j<frames.length-1){
    for(const q of [-1,1]){
     const lamp=point(1.157*q,1.22);
     box(lamp.x,lamp.y,lamp.z,.099,.151,.22,lampColor,glow,yaw)
    }
   }
   prev=next
  }
  surface(lining,0x202236);surface(shell,0x817671)
 }
}

// Cut the cliff faces before batching them. Each cut follows a chord of
// the railway and overlaps the next one slightly at the joints.
// Keep the open stretch under Qualitest clear as well.
const cuts=[...tunnels,bore(woodlandEnd,islandStart)].flatMap(frames=>frames.slice(1).map(({p},i)=>{
 const start=frames[i].p,along=p.clone().sub(start).normalize(),side=V(along.z,0,-along.x);
 const center=start.clone().lerp(p,.5);
 const half=start.distanceTo(p)/2+.13;
 const z=along.dot(center),x=side.dot(center);
 return {center,planes:[
  a=>a.y-route.y-2.16,a=>route.y-.41-a.y,
  ...[1,-1].flatMap(q=>[a=>q*(along.dot(a)-z)-half,a=>q*(side.dot(a)-x)-1.39])
 ]}
}));
function subtract(polygon,planes,output){
 for(const distance of planes){
  const outside=[],inside=[];
  let a=polygon.at(-1),da=distance(a);
  for(const b of polygon){
   const db=distance(b);
   if((da>0)!==(db>0)){
    const cross=a.clone().lerp(b,da/(da-db));
    outside.push(cross);inside.push(cross)
   }
   (db>0?outside:inside).push(b);a=b;da=db
  }
  if(outside.length>=3)output.push(outside);
  if(inside.length<3)return;
  polygon=inside
 }
}
export function cutTerrain(a,b,c,emit){
 if(Math.min(a.y,b.y,c.y)>route.y+2.16||Math.max(a.y,b.y,c.y)<route.y-.41)return emit(a,b,c);
 const x0=Math.min(a.x,b.x,c.x)-1.5,x1=Math.max(a.x,b.x,c.x)+1.5;
 const z0=Math.min(a.z,b.z,c.z)-1.5,z1=Math.max(a.z,b.z,c.z)+1.5;
 let polygons=[[a,b,c]];
 for(const {center,planes} of cuts){
  if(center.x<x0||center.x>x1||center.z<z0||center.z>z1)continue;
  const next=[];
  for(const face of polygons){
   if(planes.some(distance=>face.every(v=>distance(v)>0)))next.push(face);
   else subtract(face,planes,next)
  }
  polygons=next
 }
 for(const face of polygons)for(let i=2;i<face.length;i++)emit(face[0],face[i-1],face[i])
}
