import * as T from './three.js';
import {PI,TAU,sin,cos,abs,min,max,V,mix,clamp,at,add,box,round,rod,ball,cyl,quad,surface,matte,steel,glass,glow,windows,finish,rand,pick,geometry} from './shapes.js';

const navy=0x202e49, white=0xe6ecf1,iron=0x495567, trim=0x9ca5b1;
export const blue=0x1254ef,green=0x1ca953;
function path(points,y,tint,bulb,scale){
 const curve=new T.CatmullRomCurve3(points.map(([x,z])=>V(x,y,z)),true);
 curve.arcLengthDivisions=1400;
 const length=curve.getLength(),u=d=>((d/length)%1+1)%1;
 const pt=d=>curve.getPointAt(u(d)),dir=d=>curve.getTangentAt(u(d));
 const pose=d=>{const p=pt(d),a=dir(d);return {p,yaw:Math.atan2(a.x,a.z),side:V(a.z,0,-a.x)}};
 const dist=(x,z)=>{
   let best=Infinity,which;
   for(let d=0;d<length;d+=.08){let a=pt(d),s=(a.x-x)**2+(a.z-z)**2;if(s<best){best=s;which=d}}
   return which;
 };
 return {curve,y,tint,bulb,scale,length,pt,dir,pose,dist};
}
export const lines=[
 path([[-29,-2],[-18,-4.5],[-10,-5.7],[-2,-5],[6,-3.3],[11,-1],[13.2,2.4],[13.25,6.8],[10.65,11.4],[4.4,17.4],[1.5,22],[-2,33],[-10,42],[-24,41],[-36,31],[-42,12],[-39,2]],4.86,blue,0x4ab6ff,1),
 path([[-22,10],[-16,11.7],[-11.3,12.65],[-5,12.5],[-1.3,11.32],[1.4,8.35],[2.5,3],[2.7,-6],[-3,-13],[-17,-14],[-26,-9],[-29,1]],1.54,green,0x62ff9c,.71)
];
export const stops=[[-18,-4.5],[-10,-5.7],[-2,-5],[6,-3.3],[10.65,11.4],[-11.3,12.65],[-5,12.5]].map(([x,z],i)=>{
 const l=+(i>=5);return {x,z,l,d:lines[l].dist(x,z)}
});
const loc=({p,side},x,y)=>p.clone().addScaledVector(side,x).add(V(0,y,0));
function strip(cross,coords,color,m,loop=false){
 const v=[];
 for(let i=1;i<cross.length;i++){
   for(let j=0;j<coords.length-1+(loop?1:0);j++){
     const a=coords[j],b=coords[(j+1)%coords.length];
     quad(v,loc(cross[i-1],...a),loc(cross[i],...a),loc(cross[i],...b),loc(cross[i-1],...b));
   }
 }
 surface(v,color,m);
}
// Skip supports within the lower line's swept corridor. Connect the
// surviving supports with a low-profile arch across the full opening.
export function bridgeSpans(line){
 const n=Math.floor(line.length/(4.8*line.scale)),step=line.length/n;
 const piers=[];
 for(let i=0;i<n;i++){
  const d=i*step;
  if(line===lines[0]){
   const p=line.pt(d),below=lines[1],q=below.pt(below.dist(p.x,p.z));
   if(Math.hypot(p.x-q.x,p.z-q.z)<2.65)continue
  }
  piers.push(d)
 }
 return piers.map((d,i)=>{
  const span=(piers[i+1]??(piers[0]+line.length))-d;
  return {d,span,drop:line.scale<1?.59:span>step*1.5?.52:1.88}
 })
}
function bridge(line){
 const {length:L,scale:s,tint,bulb,pose}=line, N=Math.ceil(L/.45);
 const cross=Array.from({length:N+1},(_,i)=>pose(i*L/N));
 function profile(points,c,m,closed=false){strip(cross,points.map(p=>p.map(a=>a*s)),c,m,closed)}
 profile([[-1.16,-.54],[-1.16,-.1],[1.16,-.1],[1.16,-.54]],0xb4a69e,matte,true);
 profile([[-.95,-.10],[-.95,-.045],[.95,-.045],[.95,-.10]],0x625e61);
 for(const sign of [-1,1]){
  const rail=(x,w,top,h,col,m)=>profile([[sign*(x-w),top-h],[sign*(x-w),top],[sign*(x+w),top],[sign*(x+w),top-h]],col,m);
  rail(.5,.041,.085,.097,0xc0c0b9,steel);
  rail(.87,.051,.035,.075,tint);
  rail(.87,.024,.044,.014,bulb,glow);
  rail(1.1,.122,.01,.23,0xe3d6c6);
  rail(1.22,.024,-.158,.136,tint);
  rail(1.25,.012,-.182,.037,bulb,glow);
  rail(1.16,.035,-.446,.07,0xe7d9c8);
  rail(1.12,.025,.32,.034,0xe6dccc,steel);
  rail(1.12,.014,.17,.025,0x87919b);
 }
 for(let d=0;d<L;d+=.39*s){
  const {p,yaw}=pose(d);
  at(p.x,p.y,p.z,yaw,()=>{box(0,-.013,0,1.44,.062,.144,0x423e42)},s)
 }
 for(let d=0;d<L;d+=.93*s){
  const {p,yaw}=pose(d);
  for(const sign of [-1,1])at(p.x,p.y,p.z,yaw,()=>box(1.12*sign,.14,0,.033,.34,.044,0x666374),s)
 }
 for(const {d,span,drop} of bridgeSpans(line)){
  const {p,yaw}=pose(d);
  at(p.x,p.y,p.z,yaw,()=>{
   const height=line.y/s+.1;
   box(0,-height*.5-.4,0,1.74,height,.58,0xb5a69c);
   box(0,-height+.18,0,2.0,.76,.9,0x938686);
   box(0,-height+.58,0,2.1,.14,1.02,0xc2b1a3);
   box(0,-.63,0,2.05,.2,.96,0xab9d96);
   box(0,-.53,0,2.15,.095,1.12,0xe4d2bc);
  },s);
  const a=[],b=[],edge=[];let last;
  for(let j=0;j<=16;j++){
    const t=-cos(j/16*PI)*.5+.5, frame=pose(d+.28*s+(span-.56*s)*t);
    const h=-.71*s-(1-sin(j/16*PI))*drop;
    const points=[loc(frame,-.85*s,-.5*s),loc(frame,-.85*s,h),loc(frame,.85*s,h),loc(frame,.85*s,-.5*s)];
    const rim=[loc(frame,-.88*s,h-.02),loc(frame,-.88*s,h+.13*s),loc(frame,.88*s,h-.02),loc(frame,.88*s,h+.13*s)];
    if(j){
     for(const k of [0,2]){
      quad(a,last.points[k],last.points[k+1],points[k+1],points[k]);
      quad(edge,last.rim[k],last.rim[k+1],rim[k+1],rim[k])
     }
     quad(b,last.points[1],last.points[2],points[2],points[1]);
    }
    last={points,rim}
  }
  surface(a,0xc2b3a5);surface(b,0x887974);surface(edge,0xe6d3bc);
 }
}
export function passenger(x,y,z,s=1){
 const coat=pick([0x324870,0xff784d,0xf5c03c,0x344656,0x78bfc8,0xebe4da,0xac4932]);
 at(x,y,z,rand(0,TAU),()=>{
  for(const q of [-1,1])box(.046*q,.119,q*.026,.057,.238,.068,navy);
  cyl(0,.302,0,.096,.219,coat,6,.86);
  ball(0,.486,0,.072,.088,.072,pick([0xcc8555,0xffcb96]),0);
  ball(0,.519,-.01,.077,.068,.084,0x4b3533,0);
 },s)
}
export function lamp(x,y,z,h=1.18){
 cyl(x,y+h/2,z,.028,h,iron,7,.76);
 cyl(x,y+.086,z,.057,.18,navy,7,.8);
 cyl(x,y+h,z,.069,.17,0xffebad,8,.95,glow);
 cyl(x,y+h+.117,z,.112,.087,navy,8,.21)
}
// The buildings face away from the viewer on six stops. A narrow, uncovered
// boarding deck keeps the train-side doors in sight without moving the city.
function boardingDeck(frames,line){
 const s=line.scale;
 const edge=(profile,color,mat)=>strip(frames,profile.map(([x,y])=>[-x*s,y*s]),color,mat);
 edge([[.976,.307],[2.665,.307],[2.665,.11],[1.08,-.42],[.976,-.42]],0xe4cfb0,matte,true);
 edge([[1,.312],[2.66,.312]],0xffe6c6);
 edge([[1.146,.318],[1.237,.318]],0xf8ac36);
 edge([[2.67,.229],[2.67,.096]],line.tint);
 edge([[2.674,.151],[2.674,.125]],line.bulb,glow);
 edge([[2.571,.568],[2.571,.602],[2.615,.602],[2.615,.568]],0x586776,steel,true);
 edge([[2.59,.441],[2.59,.457]],0x97a4ab,steel);
 for(const [j,{p,yaw}] of frames.entries()){
  at(p.x,p.y,p.z,yaw,()=>{
   if(j%2===0)box(-2.59,.447,0,.033,.29,.037,iron);
   if(j%3===0)box(-1.91,.314,0,1.31,.003,.012,0xcfbfae);
   if(j===0||j===frames.length-1){
    box(-1.82,.198,0,1.69,.219,.045,0xd1bea4);
    box(-1.826,.539,0,1.55,.038,.033,iron);
    for(const x of [1.13,1.86])box(-x,.417,0,.04,.235,.04,iron);
    cyl(-2.565,.635,0,.046,.069,0xffcf7a,8,1,glow);
   }
  },s);
 }
}
function platform({l,d},i){
 const line=lines[l], s=line.scale, length=i===4?8:6.25;
 const frames=Array.from({length:19},(_,k)=>line.pose(d+(k/18-.5)*length*s));
 const surf=(ps,col,m)=>strip(frames,ps.map(([x,y])=>[x*s,y*s]),col,m);
 surf([[1.17,-.53],[1.17,.304],[2.85,.304],[2.85,-.53],[1.17,-.53]],0xc3b6a7);
 surf([[1.17,.307],[2.85,.307]],0xf4ddbd);
 surf([[1.17,.1],[1.17,.245]],line.tint);
 surf([[1.23,.32],[1.33,.32]],0xffbf40);
 if(i!==4)boardingDeck(frames,line);
 else surf([[1.02,.315],[1.235,.315]],0xf4ddbd);
 for(let j=0;j<13;j++){
  const a=frames[Math.floor(rand(1,18))];
  const p=loc(a,rand(1.51,2.55)*s,.321*s);
  const size=rand(.82,1.1)*s;
  if(i!==4&&j<6)passenger(p.x,p.y,p.z,size);
  else {rand();rand();rand()} // Preserve the city layout when moving people to the animated deck.
 }
 for(let j of [1,17]){
   const f=frames[j],p=loc(f,2.5*s,.32*s);
   lamp(p.x,p.y,p.z,1.26*s);
 }
 if(i!==4){
   for(const j of [4,9,14]){
    let f=frames[j],p=loc(f,2.59*s,.82*s);
    cyl(p.x,p.y,p.z,.042*s,1.14*s,iron,8)
   }
   frames.splice(16);frames.splice(0,3);
   surf([[1.52,1.45],[2.15,1.345],[2.96,1.56]],0xece3d6);
   surf([[1.52,1.45],[1.52,1.303]],line.tint);
   surf([[1.51,1.331],[1.51,1.294]],line.bulb,glow)
 }else{
   const tunnel=(frame,th,r=2.05)=>loc(frame,3.48+cos(th)*r,1.38+sin(th)*r);
   frames.forEach((f,j)=>{
    if(j%3===0&&j<=12){
     let a=tunnel(f,0);
     for(let q=1;q<=14;q++){
      let b=tunnel(f,PI*q/14);rod(a,b,.055,0xe9e5e2,steel,7);a=b;
     }
     for(const t of (j===0||j===9?[0,PI]:[0]))rod(tunnel(f,t),loc(f,3.48+cos(t)*2.05,-.28),.062,iron);
    }
    const p=loc(f,4.0,0);
    if(j%4===0)box(p.x,2.34,p.z,2.5,5.64,1.56,0xe9d5bf,matte,f.yaw);
   })
   surf([[2.84,.306],[5.52,.306],[5.52,-.55],[2.84,-.55]],0xe5d5c3);
   frames.splice(13);
   for(let j=0;j<14;j++){
    const a=PI*j/14,b=a+PI/14;
    surf([[3.48+cos(a)*2,1.36+sin(a)*2],[3.48+cos(b)*2,1.36+sin(b)*2]],j%4===1?0xd9e1e3:0x5489a4,glass);
   }
   surf([[1.385,1.42],[1.385,1.18]],blue);
   surf([[1.379,1.22],[1.379,1.17]],0x9cdbff,glow);
 }
}
export function track(){lines.forEach(bridge);stops.forEach(platform)}
// Each individual car follows the chord between its bogies.
const gum=0x17233b;
function carriage(l,cab){
 const tint=lines[l].tint;
 const frost=0xe0e7eb;
 round(0,1.11,0,1.62,1.79,4.31,.27,frost,steel);
 round(0,1.08,0,1.64,.915,4.315,.17,gum,glass);
 round(0,.588,0,1.647,.249,4.301,.123,tint);
 round(0,.351,0,1.6,.184,4.18,.075,0xb7bdca,steel);
 round(0,1.605,0,1.583,.088,4.254,.041,tint);
 round(0,1.994,0,1.22,.108,3.96,.053,trim,steel);
 for(let q of [-1,1]){
  round(0,2.075,q*1.14,.91,.102,1.01,.05,0xbcc4cc,steel);
  for(let j=-3;j<=3;j++)box(0,2.132,q*1.14+j*.087,.77,.01,.036,0x758191);
  round(0,.214,q*1.31,1.254,.29,1.078,.14,0x253049);
  for(const b of [-1,1]){
   cyl(q*.61,.21,b*1.41,.174,.15,0x202638,12,1,steel,0,0,PI/2);
   cyl(q*.69,.21,b*1.41,.081,.017,iron,12,1,steel,0,0,PI/2);
  }
  for(const z of [-1.52,-.42,.42,1.52]){
   const edge=abs(z)>1;
   round(q*.822,1.146,z,.041,.686,edge?.579:.742,.019,edge?0x2d4d70:0x497394,glass);
   box(q*.844,1.413,z,.008,.047,edge?.472:.644,0xffdfa0,glow);
   box(q*.845,.886,z,.008,.123,edge?.523:.706,0x20324b);
   for(let j=0;j<2;j++){
    const b=z+(j-.5)*.24;
    ball(q*.843,1.023,b,.012,.104,.086,j===0?0x21314a:0x273c5b,1);
   }
  }
  for(const z of [-.97,.97]){
   // Recessed vestibule. Its moving leaves are instanced by passengers.js.
   box(q*.831,.965,z,.036,1.307,.46,0x354861);
   box(q*.855,.958,z,.014,1.225,.418,0x29354a);
   box(q*.865,1.119,z,.012,.582,.34,0x435673);
   box(q*.865,.41,z,.01,.123,.414,0x606d7a);
   for(const a of [-1,1])box(q*.872,.938,z+a*.186,.01,1.142,.018,0xffbb4e);
   box(q*.866,1.516,z,.009,.038,.355,0xffdb9c,glow);
   box(q*.863,.339,z,.024,.041,.44,0xdcb875,steel);
  }
  for(let j=-2;j<=2;j++)box(0,1,-2.16+j*.05,1.331,1.49,.033,j%2?iron:navy);
 }
 if(cab){
  round(0,1.275,2.026,1.48,1.148,.489,.206,0x101e37,glass);
  round(0,1.251,2.209,1.294,.829,.127,.059,0x243b59,glass);
  round(0,1.498,2.28,1.149,.276,.022,.011,0x111930);
  round(0,.649,2.106,1.56,.638,.31,.141,frost,steel);
  round(0,.799,2.243,1.49,.233,.097,.046,tint);
  round(0,.396,2.16,1.33,.164,.25,.082,iron);
  for(let q of [-1,1]){
    round(.526*q,.708,2.295,.342,.189,.054,.027,navy);
    round(.526*q,.715,2.321,.241,.096,.027,.013,0xfff8d7,glow);
    round(.526*q,.583,2.262,.18,.036,.023,.011,0xffb345,glow);
    rod(V(q*.13,.912,2.282),V(q*.441,1.228,2.282),.014,gum);
  }
  box(0,.377,2.308,.355,.14,.088,navy);
  box(0,1.853,2.165,.23,.043,.039,0xffffee,glow)
 }else{
   box(0,1,2.15,1.26,1.39,.133,navy);
 }
 const mesh=finish();
 return mesh
}
export function carPose(l,d,index){
 const line=lines[l],s=line.scale,a=d-index*4.44*s;
 const h=line.pt(a+1.86*s),t=line.pt(a-1.86*s),v=h.clone().sub(t);
 return {p:h.lerp(t,.5),yaw:Math.atan2(v.x,v.z)+(index===(l?2:3)?PI:0)}
}
export function makeTrain(l,count,signs,prototype){
 const line=lines[l], s=line.scale;
 const front=prototype?null:carriage(l,true),middle=prototype?null:carriage(l,false);
 const cars=prototype?prototype.group.clone():new T.Group();
 if(!prototype)for(let i=0;i<count;i++){
  const car=(i===0||i===count-1?front:middle).clone();
  if((i===0||i===count-1)&&signs)signs(car,l,i>0);
  car.scale.setScalar(s);cars.add(car)
 }
 function move(d){
  cars.children.forEach((car,i)=>{
    const {p,yaw}=carPose(l,d,i);
    car.position.copy(p);car.rotation.y=yaw;
  })
 }
 return {group:cars,move}
}
