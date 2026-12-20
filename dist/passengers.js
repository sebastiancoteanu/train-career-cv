import * as T from './three.js';
import {V,PI,TAU,sin,cos,mix,clamp,at,box,cyl,ball,finish,matte} from './shapes.js';
import {lines,stops,carPose} from './rail.js';
import {routeGoal} from './views.js';
import {dwell,interval} from './service.js';

const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const range=(t,a,b)=>ease((t-a)/(b-a));
const coats=[0xffad21,0xe34937,0x1c939c,0x424e7e,0xf5ebce,0xe9649c,0x3583d0,0x62a557];
const bodyHeight=.32;
const steel=0x34445e;

// Use the actual car chord, including the offset on the curved campus and
// Cresta platforms. Coordinates below are in car space, not screen space.
export const platforms=stops.map(({l,d},i)=>{
 const s=lines[l].scale,side=i===4?1:-1;
 const doors=i===4?[[2,1,1],[1,-1,1],[1,1,-1],[0,-1,-1]]:[[1,1,1],[0,-1,-1],[0,1,-1]];
 const gates=doors.map(([car,slot,lane],j)=>{
  const {p,yaw}=carPose(l,routeGoal(i),car);
  const x=V(cos(yaw),0,-sin(yaw)).multiplyScalar(s*side);
  const z=V(sin(yaw),0,cos(yaw)).multiplyScalar(s);
  const origin=p.addScaledVector(z,slot*.97);origin.y+=s*bodyHeight;
  const point=(across,along)=>origin.clone().addScaledVector(x,across).addScaledVector(z,along);
  return {car,slot,lane,point,yaw,side,delay:((i*3+j*2)%5)*.047,style:(i*3+j*5)%8,
    active:j!==[2,-1,0,2,0,2,-1][i]}
 });
 // Keep the access lanes clear. These commuters remain on the platform.
 const places=i===4?[[-3.73,2.1],[-2.08,1.88],[-1.85,2.56],[.38,2.43],[2.12,1.72],[2.49,2.36],[3.57,2.84]]:
  [[-2.67,1.71],[-2.49,2.25],[-1.04,1.52],[-.65,2.21],[1.27,1.66],[1.49,2.27],[2.89,2.38]];
 const waiting=places.map(([along,across],j)=>{
  const {p,side:normal,yaw}=lines[l].pose(d+s*(along+.052*sin(j*4+i)));
  across+=.061*sin(i*5+j*3);
  p.addScaledVector(normal,across*s*side);p.y+=s*bodyHeight;
  return {p,yaw:yaw-side*PI/2+sin(25*i+j*4.4)*.97,j}
 });
 return {i,l,s,side,gates,waiting:waiting.filter(w=>w.j!==[3,1,6,0,-1,4,2][i])}
});

export const aperture=age=>range(age,.045,.363)*(1-range(age,dwell-.386,dwell-.056));
// Two paths through each doorway. The person waiting stands to one side
// until the arriving rider has cleared the aisle, then steps over the sill.
export function paths(gate,age){
 const t=age-gate.delay,sign=gate.lane;
 const out=range(t,.38,1.99),inside=range(t,1.06,2.52);
 const turn=range(t,1.81,2.64),lane=range(t,1.43,2.13);
 const incoming={
  x:mix(.64,2.11,out),z:sign*(.47*range(t,1.4,2.08)-.12*sin(PI*out)),
  facing:PI*turn,step:out,visible:t>.38
 };
 const boarding={
  x:mix(2.11,.64,inside),z:sign*.47*(1-lane),
  facing:PI,step:inside,visible:t<2.52
 };
 return [boarding,incoming]
}

function geometry(build){
 build();
 return finish().children[0].geometry
}
function panel(color){
 return geometry(()=>{
  box(0,.965,0,.033,1.279,.215,0xf0f2ef);
  box(0,1.192,0,.038,.523,.155,0x1c3049);
  box(0,1.193,0,.041,.448,.11,0x3e6289);
  box(0,.592,0,.037,.171,.217,color);
  box(0,.365,0,.034,.054,.215,0xa4adba)
 })
}
function head(k){
 const skin=[0xffc293,0xc17a52,0xe3a371,0x945334][k];
 const hair=[0x4c3029,0x23233a,0x82422b,0x202231][k];
 return geometry(()=>{
  ball(0,0,0,.087,.094,.084,skin,1);
  ball(0,.048,-.014,.096,.073,.098,hair,1);
  if(k===1)ball(0,.073,-.089,.061,.061,.063,hair);
  if(k===2){
   cyl(0,.096,0,.098,.061,0xdf3e2d,8,.75);
   box(0,.073,.057,.146,.014,.111,0xef5442)
  }
  if(k===3)ball(0,.017,-.057,.091,.098,.066,hair);
  for(const q of [-1,1])box(.032*q,.005,.079,.011,.017,.007,0x352331)
 })
}
function coat(c,k){
 return geometry(()=>{
  cyl(0,-.004,0,.111,.252,c,8,.94);
  cyl(0,.108,0,.092,.03,k%2?0xffdc87:0xfff5e1,8,.88);
  if(k%3!==1){
   box(0,-.01,-.099,.151,.185,.079,steel);
   box(0,-.046,-.141,.121,.064,.023,0x946749)
  }else box(0,-.016,.099,.026,.188,.014,0xffe6c1)
 })
}

export function createPassengers(trains,{loop=false}={}){
 const group=new T.Group();
 const obj=new T.Object3D();
 // Each template is drawn in a single batch across all seven stations.
 function batch(g,capacity){
  const mesh=new T.InstancedMesh(g,matte,capacity);
  mesh.frustumCulled=false;mesh.receiveShadow=true;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(mesh);
  return (p,yaw,scale,pitch=0,parent=null)=>{
   obj.position.copy(p);obj.rotation.set(pitch,yaw,0,'YXZ');
   obj.scale.setScalar(scale);obj.updateMatrix();
   if(parent)obj.matrix.premultiply(parent);
   mesh.setMatrixAt(mesh.count++,obj.matrix)
  }
 }
 const leaves=lines.map(line=>batch(panel(line.tint),64));
 const sill=batch(geometry(()=>box(0,.305,0,.52,.044,.447,0xadbac1)),24);
 const bodies=coats.map((c,k)=>batch(coat(c,k),48));
 const faces=[0,1,2,3].map(k=>batch(head(k),48));
 const leg=batch(geometry(()=>{
   box(0,-.12,0,.065,.24,.079,0x243450);
   box(0,-.238,.017,.073,.05,.12,0x151f32);
   box(0,-.26,.017,.075,.014,.121,0xd3c2a6)
 }),192);
 const arm=batch(geometry(()=>{
   box(0,-.096,0,.06,.196,.073,0x354763);
   box(0,-.21,0,.055,.061,.067,0xeeb080)
 }),192);
 const shade=batch(geometry(()=>ball(0,0,0,.165,.004,.119,0x93806d,0)),96);
 const offset=V();
 function person(p,yaw,s,style,phase,step=0){
  const moving=sin(PI*step),gait=sin(step*TAU*3)*Math.min(1,moving*4);
  const bounce=.017*gait*gait+.004*sin(phase);
  const size=s*(.983+.071*sin(style*4.03));
  const across=cos(yaw)*size,along=-sin(yaw)*size;
  const atHeight=(h,x=0)=>offset.set(p.x+x*across,p.y+h*size,p.z+x*along);
  shade(atHeight(.006),yaw,size);
  for(const q of [-1,1]){
   leg(atHeight(.268,.05*q),yaw,size,.54*gait*q);
   arm(atHeight(.475+bounce,.115*q),yaw,size,-.56*gait*q+.09*sin(phase+q))
  }
  bodies[style](atHeight(.385+bounce),yaw+.08*gait,size,.09*moving);
  faces[style%4](atHeight(.589+bounce),yaw+.38*sin(phase*.5)*(1-moving),size,.07*cos(phase))
 }
 const styles=platforms.map(({gates})=>gates.map(g=>g.style));
 const seen=platforms.map(()=>false);
 const local=V();
 function update(clock,events){
  for(const mesh of group.children)mesh.count=0;
  const byStop=[];
  for(const event of events)byStop[event.i]=event;
  for(const {l,i,s,side,gates,waiting} of platforms){
   const event=byStop[i],age=event?.age??0;
   // At the next service the person who just stepped off is still there.
   if(seen[i]&&!event&&!loop)styles[i]=styles[i].map((k,j)=>gates[j].active?(k+3)%8:k);
   seen[i]=!!event;
   for(const {p,yaw,j} of waiting){
    const phase=clock*TAU*(2+j%3)/interval+i*21+j*6.86;
    const glance=sin(phase)*.13+range(age,0,.8)*(1-range(age,2.36,dwell))*.29;
    person(p,yaw+glance,s*(.94+.08*cos(4*i+j)),(i+2*j+3)%8,phase)
   }
   for(const [j,g] of gates.entries()){
    const style=styles[i][j],path=paths(g,g.active?age:0);
    for(const [k,walker] of path.entries()){
     if(!walker.visible)continue;
     const {x,z,step,facing}=walker;
     const yaw=g.yaw+side*(PI/2-facing)-g.lane*side*.38*sin(PI*step*2);
     person(g.point(x,z),yaw,s,(style+(k&&!loop?3:0))%8,clock*TAU/4+g.style,step)
    }
   }
  }
  for(const [l,pair] of trains.entries())for(const [run,train] of pair.entries()){
   const event=events.find(e=>e.run===run&&stops[e.i].l===l);
   const stop=event&&platforms[event.i];
   const opening=event?aperture(event.age):0;
   train.group.children.forEach((car,index)=>{
    car.updateMatrix();
    for(const side of [-1,1])for(const slot of [-1,1]){
     const open=opening&&stop.side===side&&stop.gates.some(g=>g.car===index&&g.slot===slot)?opening:0;
     if(open>.001)sill(local.set(side*(.594+.526*open),0,slot*.97),0,1,0,car.matrix);
     for(const q of [-1,1]){
      leaves[l](local.set(side*.891,0,slot*.97+q*(.111+open*.222)),0,1,0,car.matrix)
     }
    }
   })
  }
  for(const mesh of group.children)mesh.instanceMatrix.needsUpdate=true
 }
 return {group,update}
}
