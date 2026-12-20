import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Matrix4,Triangle,Vector3} from '../dist/three.js';
import {finish} from '../dist/shapes.js';
import {landscape} from '../dist/city.js';
import {carPose,lines} from '../dist/rail.js';

// Check what is actually drawn, including individual rock and foliage instances.
// Use a spatial grid to avoid comparing every face with every train position.
function indexRoute(line,sample,box){
 const cells=new Map();
 const extent=box.max;
 const radius=Math.hypot(extent.x,extent.z);
 for(let d=0;d<line.length;d+=.04){
  const {p,yaw}=sample(d);
  const pose={d,inverse:new Matrix4().makeRotationY(yaw).setPosition(p).invert()};
  for(let x=Math.floor(p.x-radius);x<=Math.floor(p.x+radius);x++){
   for(let z=Math.floor(p.z-radius);z<=Math.floor(p.z+radius);z++){
    const key=x+','+z;
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(pose)
   }
  }
 }
 return cells
}
function assertClear(scene,l,sample,halfWidth,height,halfLength){
 const line=lines[l],s=line.scale;
 const box=new Box3(new Vector3(-halfWidth*s,0,-halfLength*s),new Vector3(halfWidth*s,height*s,halfLength*s));
 const cells=indexRoute(line,sample,box);
 const face=new Triangle(),local=new Triangle(),bounds=new Box3(),matrix=new Matrix4();
 let checked=0;
 for(const mesh of scene.children){
  const {index,attributes:{position}}=mesh.geometry;
  const vertex=j=>index?index.getX(j):j;
  for(let instance=0;instance<(mesh.count??1);instance++){
   if(mesh.isInstancedMesh)mesh.getMatrixAt(instance,matrix);
   for(let j=0;j<(index?.count??position.count);j+=3){
    face.setFromAttributeAndIndices(position,vertex(j),vertex(j+1),vertex(j+2));
    if(mesh.isInstancedMesh){
     face.a.applyMatrix4(matrix);face.b.applyMatrix4(matrix);face.c.applyMatrix4(matrix)
    }
    bounds.makeEmpty().expandByPoint(face.a).expandByPoint(face.b).expandByPoint(face.c);
    const {min,max}=bounds;
    if(max.y<line.y||min.y>line.y+box.max.y)continue;
    for(let x=Math.floor(min.x);x<=Math.floor(max.x);x++){
     for(let z=Math.floor(min.z);z<=Math.floor(max.z);z++){
      const poses=cells.get(x+','+z);
      if(!poses)continue;
      for(const {inverse,d} of poses){
       local.copy(face);
       local.a.applyMatrix4(inverse);local.b.applyMatrix4(inverse);local.c.applyMatrix4(inverse);
       checked++;
       if(box.intersectsTriangle(local))assert.fail('M'+(l+1)+' scenery collision at distance '+d.toFixed(2))
      }
     }
    }
   }
  }
 }
 assert.ok(checked>0)
}
landscape();
const scene=finish(true);
for(const [l,line] of lines.entries()){
 test('M'+(l+1)+' rails and track edges stay clear of scenery',()=>{
  assertClear(scene,l,line.pose,1.26,.24,.14)
 });
 test('M'+(l+1)+' cars clear the landscape over the full circuit, including tunnels',()=>{
  // Each car follows the same chord. This padded box includes the cab,
  // both sets of doors, the roof equipment and the overhang in curves.
  assertClear(scene,l,d=>carPose(l,d,0),1.055,2.24,2.44)
 })
}
