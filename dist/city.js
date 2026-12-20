import {IcosahedronGeometry} from './three.js';
import {cutTerrain,tunnelsAndPortals,woodlandStart} from './tunnels.js';
import {PI,TAU,sin,cos,min,max,sqrt,abs,pow,V,mix,clamp,at,add,box,round,rod,ball,cyl,quad,tri,surface,matte,steel,glass,glow,windows,rand,pick,geometry,extrude,rgb} from './shapes.js'
import {passenger,lamp,lines,stops} from './rail.js'
const cream=0xffe6bf,roof=0x465573,mid=0xb99f88,ivory=0xffefda,terra=0xd46f48,iron=0x36465c,ink=0x273350,
 honey=0xffd791,glassColors=[0x476d8a,0x6799ab,0x436482,0x36536c,0x6da0b4],
 foliage=[0x447653,0x95ac41,0x618f38,0x266255,0x649147,0x93aa48,0x689855,0x98b34b],
 bloom=[0xff9b99,0xffb7ac,0xe78191,0xf38f97], pine=[0x205343,0x1d614b,0x246554,0x20564b,0x417646,0x287562];
export function tree(x,y,z,s=1,type=0){
 const conifer=type===1;
 const c=rgb(pick(conifer?pine:type===2?bloom:foliage));
 cyl(x,y+.43*s,z,.076*s,.91*s,0x6f4930,6,.58);
 if(conifer){
  for(let k=0;k<3;k++){
   let size=s*(1-k*.19);
   cyl(x,y+s*(.84+k*.398),z,.474*size,1.22*size,c.clone().multiplyScalar(.81+.21*k),7,.045,matte,rand(0,6))
  }
 }else{
  const crown=s*rand(.78,1.2);
  ball(x,y+1.25*s,z,.619*s,.748*crown,.63*s,c,1,matte,rand(0,6),.21);
  for(let i=0;i<4;i++){
   const a=i*PI/2+rand(-.44,.44),b=rand(.3,.514)*s;
   ball(x+cos(a)*s*.359,y+s*rand(.84,1.49),z+sin(a)*s*.359,b,b*1.1,b,c.clone().multiplyScalar(rand(.79,1.26)),0,matte,a)
  }
 }
}
function hedge(x,y,z,w,c=0x5f882e){round(x,y+.126,z,w,.25,.35,.052,c)}
function facade(width,height,depth,n,floors,c,lit=.35){
 box(0,height/2,0,width,height,depth,c);
 const band=height/floors,bay=width/n;
 for(let f=0;f<floors;f++){
  const y=band*(f+.51);
  box(0,(f+1)*band,0,width+.225,.118,depth+.2,ivory);
  for(let j=0;j<n;j++){
   const x=(j-(n-1)/2)*bay;
   const pane=pick(glassColors),on=rand()<lit;
   box(x,y,depth*.5+.019,bay*.77,band*.772,.054,ink);
   box(x,y,depth*.5+.05,bay*.622,band*.664,.028,on?pick([0xffdf9a,0xffc878,0xffe1b5]):pane,on?windows:glass);
   box(x,y+.143,depth*.5+.069,bay*.671,.03,.046,iron);
   box(x,y-.371*band,depth*.5+.09,bay*.92,.054,.155,cream)
  }
  for(const sign of [-1,1])for(let j=0;j<4;j++){
   box(sign*(width*.5+.02),y,(j-1.5)*depth/4,.061,band*.7,depth*.184,pick(glassColors),glass)
  }
 }
}
function pitch(w,d,h,y,c,trim=true){
 at(0,y,0,0,()=>{
  extrude([[-w/2,0],[0,h],[w/2,0]],d,trim?cream:c);
  const a=Math.atan2(h,w/2),r=Math.hypot(w/2,h);
  for(const q of [-1,1]){
    box(q*w*.25,h*.5,0,r+.18,.121,d+.24,c,matte,0,0,-q*a);
    if(trim)box(q*w*.25,h*.5,d/2+.16,r+.25,.091,.131,ivory,matte,0,0,-q*a)
  }
 })
}
function mindit(){
 at(0,0,-.17,0,()=>{
  facade(5.61,2.7,3.8,8,2,0xc5734b,.49);
  pitch(5.75,3.88,1.01,2.75,roof);
  for(let i=0;i<10;i++)for(let q of [-1,1])box(q*1.414,3.317,(i-4.5)*.406,3.045,.04,.038,0x798098,steel,0,0,-q*.337);
  box(0,3.589,0,2.53,.359,1.89,0x607288);
  box(0,3.811,0,2.64,.121,2.08,0x333e56);
  for(let x of [-1.59,0,1.59]){
   box(x,.624,1.991,1.24,1.28,.162,ink);
   box(x,.581,2.1,1.013,1.044,.181,0x596573);
   for(let j=0;j<6;j++)box(x,j*.145+.17,2.2,1.012,.025,.038,0xb6afb0);
   box(x,1.314,2.099,1.395,.079,.634,roof)
  }
  for(let x of [-2.7,-1.05,1.05,2.7])box(x,1.31,1.99,.18,2.665,.18,0xed9b62)
 });
 cyl(-2.51,2.402,-1.61,.324,4.87,terra,10,.64);
 cyl(-2.51,4.72,-1.61,.244,.191,mid,10)
}
function arnia(){
 for(const [x,z,r,h] of [[-1.94,.04,1.09,2.53],[.22,.55,.909,1.975],[2.075,.26,.79,1.52]]){
  cyl(x,h*.5,z,r,h,0xf3ddc1,22,1,steel);
  cyl(x,h+.17,z,r,.36,0xb3c4c6,22,.207,steel);
  for(let j=0;j<4;j++)cyl(x,.128+j*h*.27,z,r+.023,.064,j===2?0xe46731:0x9a8b7c,22,1,steel);
  for(let j=0;j<2;j++)box(x+.268*j-.134,h*.53,z+r,.04,h*1.061,.05,iron);
  for(let j=0;j<11;j++)box(x,.099+j*h*.094,z+r+.017,.279,.039,.037,iron);
 }
 for(let [x,z,h] of [[-2.51,-1.92,4.32],[-.65,-1.35,6.163],[.44,-1.39,4.838],[1.84,-1.38,3.249],[2.67,-1.43,5.07]]){
  cyl(x,h/2,z,.33,h,0xbb6339,13,.65,steel);
  for(let j=0;j<5;j++){
   const y=h-.63*j-.29;
   cyl(x,y,z,.233+.012*j,.355,j%3?0xeba673:0xffe8cb,13,1,steel);
   cyl(x,y+.193,z,.349,.067,iron,14);
   cyl(x,y+.257,z,.358,.038,honey,14,1,glow)
  }
  for(let q of [-1,1])box(x+q*.339,h*.48,z,.053,h*.936,.058,0xdfb363)
 }
 for(let j=0;j<3;j++){
   const z=1.673+.119*j;
   rod(V(-3,.363+.162*j,z),V(2.346,.363+.162*j,z),.066,0xb26032,steel)
 }
}
function glazed(w,h,d,n,roundness=.095){
 const bh=h/n;
 for(let i=0;i<n;i++){
  const y=i*bh;
  round(0,y+bh*.5,0,w,bh,d,roundness,pick(glassColors),glass);
  round(0,y+.021,0,w+.238,.151,d+.251,.075,ivory);
  for(let k of [-1,1]){
   const count=Math.floor(w/.478);
   for(let j=0;j<count;j++){
    const x=(j-(count-1)/2)*(w-.326)/count;
    box(x,y+bh*.483,k*(d/2+.031),.055,bh,.059,iron);
    if(rand()<.38)box(x+.195,y+bh*.532,k*(d/2+.012),.293,bh*.729,.019,pick([0xffefbe,0xffc36c,0xffdfa7]),windows)
   }
   for(let j=-2;j<=2;j++)box(k*(w/2+.023),y+bh*.5,j*(d-.35)/5,.064,bh,.067,iron)
  }
 }
 round(0,h,0,w+.244,.206,d+.216,.098,ivory);
 box(0,h+.153,0,w*.71,.18,d*.7,0x697983);
 for(let i=0;i<3;i++)box((i-1)*.52,h+.242,0,.389,.24,.619,0xb6b8bf,steel)
}
function luxoft(){
 at(-1.242,0,-.24,0,()=>glazed(3.127,5.28,3.109,4));
 at(1.425,0,.242,0,()=>glazed(2.755,3.478,3.401,3));
 for(let x of [-2.851,-.241,2.839])box(x,1.701,1.957,.164,3.692,.21,ivory);
 box(0,3.502,2,5.881,.242,.53,ivory);
 box(0,1.223,2,5.941,.108,.711,0xc99867)
}
function mast(x,y,z,h){
 at(x,y,z,0,()=>{
  const point=(j,f)=>V(cos(j*TAU/3+.12)*(.746-.62*f),f*5.7,sin(j*TAU/3+.12)*(.746-.62*f));
  for(let i=0;i<3;i++)for(let j=0;j<6;j++){
   let a=point(i,j/6),b=point(i+1,j/6),c=point(i,(j+1)/6),d=point(i+1,(j+1)/6),color=j%2?0xf9ede4:0xd54d31;
   rod(a,c,.066,color);rod(a,b,.042,iron);rod(a,d,.036,color);rod(b,c,.036,color)
  }
  for(let y of [2.67,4.73,5.65]){
   cyl(0,y,0,.103+1.007-y*.12,.079,iron,10);
   for(let j=0;j<3;j++)at(0,y,0,TAU*j/3,()=>box(0,.27,1.039-y*.105,.214,.74,.121,cream));
  }
  cyl(0,6.201,0,.041,1.722,0xe3462f,8,.575);
  ball(0,7.045,0,.102,.107,.101,0xff6133,0,glow)
 },h/7)
}
function quality(){
 at(0,0,.167,0,()=>glazed(5.31,2.92,2.94,2));
 for(let i=-1;i<=1;i++)box(2.245*i,1.453,1.723,.245,2.95,.275,0xc9793c);
 box(0,1.466,1.799,5.34,.174,.389,ivory);
 at(-1.1,3.072,0,.17,()=>{
   cyl(0,.37,0,.161,.74,iron);
   cyl(0,.96,0,1.01,.36,ivory,16,.21,steel,0,-.841);
   rod(V(0,1.12,-.16),V(0,1.69,.75),.057,iron)
 });
 mast(1.726,3.105,-.574,4.67)
}
function university(dome){
 const w=dome?4.83:5.48;
 facade(w,2.673,2.76,dome?7:9,2,0xf4c794,.32);
 box(0,.178,0,w+.188,.349,3.072,mid);
 box(0,2.81,0,w+.297,.139,3.18,cream);
 box(0,2.992,0,w-.166,.296,2.72,roof);
 if(dome){
  cyl(0,3.369,-.33,1.083,.668,cream,20);
  for(let j=0;j<14;j++)at(0,3.39,-.33,j*TAU/14,()=>box(0,0,1.073,.143,.433,.121,0x8e6955));
  cyl(0,3.722,-.33,1.2,.154,ivory,24);
  for(let j=0;j<8;j++){
    const r=1.137*cos(j/8*PI/2),rr=1.137*cos((j+1)/8*PI/2),b=sin(j/8*PI/2),e=sin((j+1)/8*PI/2);
    cyl(0,3.77+(b+e)*.55,-.33,r,(e-b)*1.1,0x538881,24,rr/r,steel)
  }
  cyl(0,5.08,-.33,.142,.528,0xd18c33,8,.422,steel)
 }else pitch(w-.021,2.822,.723,2.927,roof,false);
 at(0,0,1.596,0,()=>{
   for(let q=0;q<5;q++)box(0,.065+.083*q,.584-.078*q,3.344-.107*q,.099,1.22-.113*q,ivory);
   for(let q=-2.5;q<=2.5;q++){
     cyl(q*.475,1.499,.638,.112,2.116,ivory,12,.838);
     for(const y of [.548,2.438])box(q*.475,y,.638,.294,.158,.3,cream)
   }
   box(0,2.592,.353,2.994,.215,1.02,cream);
   box(0,2.757,.353,3.153,.125,1.19,ivory);
   pitch(3.141,1.043,.739,2.826,roof);
   cyl(0,3.092,.916,.188,.055,0xad875c,16,1,steel,0,PI/2)
 })
}
// Keep the full balcony overhang outside the swept area of both end cars.
export const crestaTowers=[[18.94,5.03,2.96,3.32,4],[20.41,5.03,9.224,3.93,3],[16.91,5.03,12.673,2.72,2]];
function cresta(){
 for(const [x,y,z,rad,floors] of crestaTowers){
  for(let j=0;j<floors;j++)at(x+.233*j,y+j*1.61,z,j*.17,()=>{
   cyl(0,.77,0,rad,1.509,0x457799,32,1,glass);
   cyl(0,.064,0,rad+.316,.156,ivory,32,1,steel);
   cyl(0,1.544,0,rad+.254,.172,ivory,32,1,steel);
   cyl(0,1.412,0,rad+.011,.063,0xffd794,32,1,glow);
   for(let k=0;k<32;k++){
    at(0,.786,0,k*TAU/32,()=>{
     box(0,0,rad,.073,1.427,.118,0x263957,steel);
     if(rand()<.34)box(.248,0,rad-.015,.372,1.106,.054,0xffdaa2,windows)
    })
   }
  })
 }
}
// The work and education platforms are offset according to the local track tangent.
export function architecture(){
 const sites=[mindit,arnia,luxoft,quality,cresta,()=>university(false),()=>university(true)];
 stops.forEach(({x,z,d,l},i)=>{
  if(i===4)return cresta();
  const line=lines[l],{side,p,yaw}=line.pose(d);
  const center=p.clone().addScaledVector(side,l?4.415:5.237);
  if(i===6)center.x+=.437;
  if(i===5)center.x-=.524;
  at(center.x,p.y+.087,center.z,yaw-PI/2,()=>{
   const w=l?6.26:7.41;
   box(0,-.372,0,w,.699,5.993,mid);
   box(0,-.029,0,w,.145,6.133,0xe8cda4);
   sites[i]();
   for(let q of [-1,1]){
    lamp(q*(w*.5-.25),.049,2.711);
    box(q*(w*.5-.338),.15,1.573,.585,.19,1.336,0xc79462);
    tree(q*(w*.5-.354),.208,1.509,.792,l?2:0)
   }
   for(let j=0;j<6;j++)passenger(rand(-w*.442,w*.442),.074,rand(2.306,2.937),rand(.764,.986))
  })
 });
 for(let [x,y,z,h] of [[4,7.24,-20.3,4.972],[10.23,7.712,-16.2,6.776],[14.2,6.24,-13,4.2]])mast(x,y,z,h)
}
const rock=[0x978986,0xba9a84,0x7d777c,0xa49688,0x877970,0x6a686c,0xc0ad9b];
// Leave room for the corners of a car as it swings around a bend.
// Move the whole prop (including anything planted on it) together.
const trackSamples=lines.map(line=>Array.from({length:Math.ceil(line.length/.16)},(_,i)=>line.pt(i*.16)));
function setback(x,z,radius,base,top){
 for(const [i,line] of lines.entries()){
  if(top<line.y-.04||base>line.y+line.scale*2.35)continue;
  const margin=radius+line.scale*1.53;
  let nearest,best=margin*margin;
  for(const p of trackSamples[i]){
   const d=(x-p.x)**2+(z-p.z)**2;
   if(d<best){nearest=p;best=d}
  }
  if(nearest){
   if(best<1e-10){
    const side=line.pose(trackSamples[i].indexOf(nearest)*.16).side;
    x+=side.x*(margin+.08);z+=side.z*(margin+.08)
   }else{
    const f=(margin+.08)/Math.sqrt(best);
    x=nearest.x+(x-nearest.x)*f;z=nearest.z+(z-nearest.z)*f
   }
  }
 }
 return [x,z]
}
function plant(x,y,z,s,type){
 const crown=s*(type===1 ? .48 : .89);
 const [px,pz]=setback(x,z,crown,y,y+2.4*s);
 tree(px,y,pz,s,type)
}
function island(x,y,z,w,d,cliff=true){
 const n=53,points=[],color=[];
 const push=(p,q,r,c)=>{tri(points,p,q,r);const hue=rgb(c);for(let i=0;i<3;i++)color.push(hue.r,hue.g,hue.b)}
 const cliffFace=(a,b,c,color)=>cutTerrain(a,b,c,(u,v,w)=>push(u,v,w,color));
 let prev,first;
 for(let j=0;j<=n;j++){
  const t=j*TAU/n,dx=cos(t)*w,dz=sin(t)*d,u=rand(.96,1.04);
  const a=V(x+dx*u*.957,y,z+dz*u*.957),b=V(x+dx*u,y-.37,z+dz*u),c=V(x+dx*u*1.065,-.46,z+dz*u*1.065);
  if(j===0)first=[a,b,c];
  if(j===n){a.copy(first[0]);b.copy(first[1]);c.copy(first[2])}
  if(j>0){
    const grass=pick([0x81a446,0x85a546,0x83a748]);
    push(V(x,y,z),prev[0],a,grass);push(prev[0],prev[1],a,0x7e943f);push(prev[1],b,a,0x879a52);
    cliffFace(prev[1],prev[2],b,pick(rock));cliffFace(prev[2],c,b,pick(rock))
  }
  prev=[a,b,c];
  if(cliff){
   let r=rand(.44,1.155);
   ball(b.x,rand(.011,.27),b.z,r,r*rand(.52,1.157),r*.84,pick(rock),0,matte,t);
   for(let j=0;j<2;j++)ball(c.x+rand(-.61,.62),.041,c.z+rand(-.61,.62),r*.521,r*rand(.161,.623),r*.431,pick(rock),0,matte,t)
  }
 }
 surface(points,0xffffff,matte,color)
}
const terrainVertices=new IcosahedronGeometry(1,2).attributes.position;
function hill(x,y,z,w,h,d,density,carve=false){
 if(carve){
  const pos=terrainVertices,faces=[];
  const point=j=>V(x+w*pos.getX(j),y+h*pos.getY(j),z+d*pos.getZ(j));
  for(let i=0;i<pos.count;i+=3)cutTerrain(point(i),point(i+1),point(i+2),(a,b,c)=>tri(faces,a,b,c));
  surface(faces,0x688147)
 }else ball(x,y,z,w,h,d,0x688147,2,matte);
 for(let i=0;i<density;i++){
  const a=rand(0,TAU),r=sqrt(rand(.0,.939)),b=x+r*w*cos(a),e=z+r*d*sin(a),f=y+h*sqrt(1-r*r)-h*.058;
  if(i%7===0){
   const [px,pz]=setback(b,e,1.37,f-.99,f+.99);
   ball(px,f,pz,1.18,.99,1.37,pick(rock),0,matte,a)
  }else plant(b,f,e,rand(.648,1.36),rand()<.72?1:0)
 }
}
function tunnel(){
 tunnelsAndPortals();
 const line=lines[1];
 for(let j=0;j<42;j++){
  const q=pick([-1,1]),offset=-q*rand(2.84,4.76),d=woodlandStart-rand(-3.23,.061);
  const r=rand(.691,1.221);
  const {p,side}=line.pose(d);
  p.addScaledVector(side,offset);
  ball(p.x,line.y+1.076,p.z,r,r*rand(1.151,1.837),r,pick(rock),0);
  if(j%3===0)tree(p.x,line.y+2.021,p.z,rand(.532,1.332),1)
 }
 for(let j=-2;j<=2;j++){
  const {p,side}=line.pose(woodlandStart+.77);
  p.addScaledVector(side,-j*.7);
  ball(p.x,line.y+2.945,p.z,1.122,.543,1.324,pick(rock),0);
  tree(p.x,line.y+3.257,p.z,rand(.56,1.16),1)
 }
}
function mountains(){
 // The return arc of M1 reaches radius 48 behind the camera.
 const extra=t=>Math.max(0,Math.min(1,(-cos(t)+.35)*3,(-sin(t)+.34)*3));
 for(let row=0;row<3;row++){
  const n=158,radius=46+row*21, base=rand(0,6);
  let prev;
  for(let j=0;j<=n;j++){
   const t=j*TAU/n;
   const h=8+row*3.2+sin(t*12+row)*2.5+sin(t*4)*1.6+cos(t*6+base)*2+rand(-1.88,2.62);
   const p=(r,y)=>V(sin(t)*(r+17*extra(t)),y,-cos(t)*(r+17*extra(t)));
   let points=[p(radius-12,0),p(radius-6,h*.53),p(radius,h*.93),p(radius+4,h)];
   if(prev){
    const c=[0x627088,0x747890,0x9898ae][row];
    let color=rgb(c).multiplyScalar(rand(.74,1.11));
    for(let k=0;k<3;k++){
      let m=[];quad(m,prev[k],prev[k+1],points[k+1],points[k]);
      surface(m,k===2&&row&&h>17?0xffeadb:color)
    }
   }
   prev=points
  }
 }
 for(let i=0;i<51;i++){
  let t=i*TAU/51,r=rand(37,44)+27*extra(t);
  ball(sin(t)*r,0,-cos(t)*r,rand(6,14),rand(5,9),rand(7,11),pick([0x638368,0x516a60,0x576c60]),1,matte,t);
 }
}
export function landscape(){
 mountains();
 island(-8.14,4.708,-13.913,23.614,7.16);
 island(11.9,4.712,-11.89,10.433,9.43);
 island(20.212,4.611,4.88,7.472,12.41);
 island(-8.386,1.47,5.89,12.832,7.119);
 island(1.939,1.319,1.49,7.46,5.442);
 island(-22.342,1.393,2.308,7.623,11.31);
 hill(8.082,4.291,-18.844,10.83,4.793,8.42,155,true);
 hill(-1.984,4.562,-19.064,8.64,3.47,6.831,98,true);
 hill(21.019,1.589,-8.431,6.762,5.426,8.5,116,true);
 hill(-28.63,1.82,-14.327,7.143,5.852,8.142,163,true);
 hill(-18.761,1.241,3.972,5.689,3.579,4.87,72);
 hill(7.741,.427,1.79,4.701,3.074,5.432,55,true);
 hill(-4.171,1.129,.51,5.222,2.99,3.842,59);
 tunnel();
 for(let i=0;i<146;i++){
   let x=rand(-17.451,-.822),z=rand(1.38,5.576);
   if(x>-.61&&z<4)continue;
   plant(x,1.307,z,rand(.599,1.561),pick([0,1,1,0,0,2]))
 }
 for(let i=0;i<157;i++){
   const x=rand(-23,12),z=rand(-18.842,-12.441);
   tree(x,4.451,z,rand(.689,1.593),pick([1,1,0,1]))
 }
 for(let [x,z] of [[-22.67,-9.41],[-14.726,-9.35],[-5.978,-9.817],[3.157,-6.943],[11.434,-6.919],[16.01,-.33],[-15.262,8.543],[-15.631,9.16],[-8.483,8.53],[-2.367,7.245],[-1.848,6.067]]){
  const y=z>5?1.39:4.69;
  for(let i=0;i<8;i++){
   plant(x+rand(-.74,.61),y,z+rand(-2.51,.923),rand(.63,1.409),i%4?1:2)
  }
 }
 for(let i=0;i<29;i++){
   const x=rand(-15,.64),z=rand(10.937,12.121);
   if((x<-14||x>-8.91&&x<-7.443||x>-2.857&&x<-2.065)&&z<10.99)tree(x,1.54,z,rand(.687,1.192),i%3?2:0)
 }
 for(let i=0;i<158;i++){
  const x=rand(-16,-1.34),z=13.496-((x+8.318)**2)*.0274;
  const r=rand(.17,.595);
  ball(x,.986,z,r,.57,r*.731,pick(foliage),0,matte,rand(0,6))
 }
 // Paths and gardens on the upper embankment
 for(let i=0;i<101;i++){
   const x=rand(-15.53,-3.077),z=rand(-4.4,-1.15);
   const s=rand(.36,1.16);
   tree(x,1.41,z,s,rand()<.78?1:0);
   ball(x,.667,z,1.1,1.23,.99,pick(rock),0)
 }
 for(let i=0;i<65;i++){
   const u=rand(3.34,12.671),v=rand(-2.362,-1.535)+(u-7)*.389;
   const [x,z]=setback(u,v,1.234,.22,4.82);
   ball(x,2.1,z,1.234,1.88,.988,pick(rock),0);
   tree(x,3.331,z,rand(.24,.633),1)
 }
 for(let i=0;i<31;i++){
    const x=rand(-14.667,-1.462),z=rand(12.58,13.377)-.017*(x+8)*(x+8);
    ball(x,.511,z,rand(.589,.97),rand(.411,.787),.601,pick(rock),0)
 }
 for(let j=0;j<20;j++){
    const s=lines[0].pose(52+j*.412);
    const p=s.p.addScaledVector(s.side,5.95+rand(-.4,.4));
    ball(p.x,2.318,p.z,1.51,2.842,1.29,pick(rock),0);
    tree(p.x,4.772,p.z,rand(.49,.924),j%3?0:2)
 }
 // A little lighthouse and a marina off the west shore.
 island(-21.55,.91,14.61,2.24,2.162);
 at(-21.522,.898,14.617,0,()=>{
  cyl(0,1.481,0,.852,3.107,0xfff0d7,15,.659);
  cyl(0,1.96,0,.693,.802,0xfb5539,15,.944);
  cyl(0,3.112,0,.877,.192,iron,14);
  cyl(0,3.601,0,.482,.832,0xffe6a1,14,1,glow);
  cyl(0,4.201,0,.792,.524,terra,14,.019)
 });
 for(let i=0;i<3;i++)at(-11.851+i*3.063,0,15.557+i*.661,.31+i*.73,()=>{
  cyl(0,.19,0,.534,.338,0xeddfc1,8,1.176);
  box(0,.342,0,.683,.213,1.72,i===1?terra:ivory);
  cyl(0,1.374,0,.022,2.22,iron);
  const p=[];tri(p,V(0,.613,0),V(0,.613,.917),V(0,2.474,0));
  tri(p,V(0,.572,-.102),V(0,.572,-.629),V(0,2.137,-.102));surface(p,i===1?0xff9933:0xfff5e1)
 },.845)
}
