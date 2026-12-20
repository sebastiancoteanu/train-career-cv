import * as T from '../dist/three.js';
import {finish,matte,steel,glow,glass,windows} from '../dist/shapes.js';
import {track,makeTrain,lines,stops} from '../dist/rail.js';
import {landscape,architecture} from '../dist/city.js';
import {signs,stationSigns} from '../dist/world.js';
import {createPassengers} from '../dist/passengers.js';
import {interval,service,dwell} from '../dist/service.js';
import {camPose,routeGoal,portraitView} from '../dist/views.js';
import {createRequire} from 'node:module';
import {writeFileSync as save} from 'node:fs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(512,128)};
const out='/tmp/model-';
landscape();track();architecture();
const city=finish(true);stationSigns(city);
const rolling=new T.Group();
const trains=lines.map((_,l)=>{
 const count=l?3:4,lead=makeTrain(l,count,signs);
 const pair=[lead,makeTrain(l,count,signs,lead)];
 pair.forEach(t=>rolling.add(t.group));return pair
});
const textures=[];
const readCol=new T.Color(),tmp=new T.Matrix4(),v=new T.Vector3(),col=new T.Color(),c=new T.Color(),norm=new T.Matrix3(),mt=new T.Matrix4();
function dump(group,id){
 group.updateMatrixWorld(true);
 let size=0;
 group.traverse(o=>{if(o.isMesh)size+=(o.geometry.index?.count||o.geometry.attributes.position.count)*(o.count??1)});
 const bytes=new Float32Array(size*12);
 let k=0;
 group.traverse(o=>{
  if(!o.isMesh)return;
  const g=o.geometry,mat=o.material,ind=g.index,count=ind?.count||g.attributes.position.count;
  let m=[matte,steel,glass,glow,windows].indexOf(mat);
  if(m===-1){
    let el=mat.map.image,idx=textures.indexOf(el);
    if(idx===-1){idx=textures.length;textures.push(el);save(out+'tex'+idx,el.getContext('2d').getImageData(0,0,512,128).data)}
    m=10+idx;
  }
  for(let i=0;i<(o.count??1);i++){
   col.setHex(0xffffff);mt.copy(o.matrixWorld);
   if(o.isInstancedMesh){o.getMatrixAt(i,tmp);if(o.instanceColor)o.getColorAt(i,col);mt.multiply(tmp)}
   norm.getNormalMatrix(mt);
   for(let j=0;j<count;j++){
    const a=ind?ind.getX(j):j;
    v.fromBufferAttribute(g.attributes.position,a).applyMatrix4(mt).toArray(bytes,k);
    v.fromBufferAttribute(g.attributes.normal,a).applyNormalMatrix(norm).toArray(bytes,k+3);
    c.copy(col);
    if(g.attributes.color)c.multiply(readCol.fromBufferAttribute(g.attributes.color,a));
    c.toArray(bytes,k+6);
    bytes[k+9]=m;bytes[k+10]=g.attributes.uv?.getX(a)||0;bytes[k+11]=g.attributes.uv?.getY(a)||0;k+=12;
   }
  }
 });
 save(out+id,bytes);
}
dump(city,'city');
const animate=process.argv[2]==='animate',fps=Number(process.argv[3]||24);
const views=[],scene=new T.Group();scene.add(rolling);
const {x,y,z,az,el,r,fov,shift}=portraitView;
save(out+'phone',[x,y,z,az,el,r,fov,shift].join(' '));
function place(i,seconds){
 trains.forEach((pair,l)=>{
  const distances=service[l].distances(seconds);
  if(i>=0&&l===stops[i].l)distances[0]=routeGoal(i);
  pair.forEach((train,j)=>train.move(distances[j]))
 })
}
if(animate){
 const cars=trains.flatMap(pair=>pair[0].group.children);
 for(const [j,car] of cars.entries())dump(car,'car'+j);
 const motion=[];
 for(let frame=0;frame<interval*fps;frame++){
  place(-1,frame/fps);
  for(const t of trains.flat())for(const car of t.group.children)
    motion.push(...car.position.toArray(),Math.cos(car.rotation.y),Math.sin(car.rotation.y));
 }
 save(out+'motion',new Float32Array(motion))
}
for(let i=-1;i<7;i++){
 const index=i+1;
 const {x,y,z,az,el,r,fov,shift}=camPose(i);
 views.push([x,y,z,az,el,r,fov,shift].join(' '));
 const crowd=createPassengers(trains,{loop:i<0});
 scene.add(crowd.group);
 function frame(seconds){
  if(i<0)place(i,seconds);
  const events=i<0?service.flatMap(s=>s.berths(seconds)):[{i,run:0,age:Math.max(0,seconds-.18)}];
  crowd.update(seconds,events);
 }
 place(i,0);
 if(i>=0){
  // The other service is on the far side of the loop during a station view.
  const l=stops[i].l;
  trains[l][1].move(routeGoal(i)-lines[l].length/2);
 }
 frame(i<0?0:Number(process.env.POSE||0));
 dump(scene,'train'+index);
 if(animate){
  if(i>=0)dump(rolling,'body'+index);
  const parts=crowd.group.children;
  if(i<0){
   save(out+'parts',String(parts.length));
   for(const [j,mesh] of parts.entries())dump(new T.Mesh(mesh.geometry,matte),'part'+j)
  }
  // Export the exact same instanced geometry and transforms used by Three.js.
  const matrices=[],lengths=[];
  for(let n=0;n<Math.ceil((i<0?interval:dwell+.5)*fps);n++){
   frame(n/fps);
   for(const [j,mesh] of parts.entries()){
    lengths.push(mesh.count);
    for(let k=0;k<mesh.count;k++){
     mesh.getMatrixAt(k,tmp);
     const m=tmp.elements;
     matrices.push(m[0],m[1],m[2],m[4],m[5],m[6],m[8],m[9],m[10],m[12],m[13],m[14])
    }
   }
  }
  save(out+'mat'+index,new Float32Array(matrices));
  save(out+'num'+index,new Uint32Array(lengths));
 }
 scene.remove(crowd.group)
}
save(out+'cam',views.join('\n'));
save(out+'texcount',textures.length+'');
