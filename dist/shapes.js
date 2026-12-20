import * as T from './three.js';
import {RoundedBoxGeometry} from './round.js';

export const {PI,sin,cos,min,max,sqrt,abs,pow}=Math, TAU=2*PI;
export const V=(...a)=>new T.Vector3(...a), mix=(a,b,t)=>a+(b-a)*t, clamp=(a,b,c)=>min(c,max(b,a));
let seed=435;
export function rand(a=0,b=1){seed=(1664525*seed+1013904223)>>>0;return a+(b-a)*seed/4294967296}
export const pick=arr=>arr[Math.floor(rand(0,arr.length))];
export const rgb=(c)=>new T.Color(c);
const geo=new Map();
function cache(key,fn){if(!geo.has(key))geo.set(key,fn());return geo.get(key)}
export const matte=new T.MeshPhongMaterial({shininess:12,specular:0x101010,vertexColors:true,side:T.DoubleSide});
export const glass=new T.MeshPhongMaterial({shininess:36,specular:0x75849d,vertexColors:true,side:T.DoubleSide});
export const steel=new T.MeshPhongMaterial({shininess:45,specular:0x686566,vertexColors:true,side:T.DoubleSide});
export const glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
export const windows=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const tint=new T.Color();
let matrix=new T.Matrix4(),parts=new Map();
const temp=new T.Object3D();
export function at(x,y,z,yaw,fn,scale=1,pitch=0,roll=0){
 const was=matrix;
 temp.position.set(x,y,z);temp.rotation.set(pitch,yaw,roll,'YXZ');temp.scale.setScalar(scale);temp.updateMatrix();
 matrix=matrix.clone().multiply(temp.matrix);fn();matrix=was;
}
export function add(g,x,y,z,sx,sy,sz,c,m=matte,yaw=0,rx=0,rz=0){
  if(!parts.has(m))parts.set(m,new Map());
  const group=parts.get(m);
  if(!group.has(g))group.set(g,[]);
  temp.position.set(x,y,z);temp.scale.set(sx,sy,sz);temp.rotation.set(rx,yaw,rz,'YXZ');temp.updateMatrix();
  group.get(g).push([matrix.clone().multiply(temp.matrix),rgb(c)]);
}
export function box(x,y,z,w,h,d,c,m,yaw=0,rx=0,rz=0){
 add(cache('box',()=>new T.BoxGeometry()),x,y,z,w,h,d,c,m,yaw,rx,rz)
}
export function round(x,y,z,w,h,d,r,c,m,yaw=0){
 add(cache('r'+[w,h,d,r],()=>new RoundedBoxGeometry(w,h,d,1,r)),x,y,z,1,1,1,c,m,yaw)
}
export function cyl(x,y,z,r,h,c,n=10,k=1,m,yaw=0,rx=0,rz=0){
 add(cache('c'+[n,k],()=>new T.CylinderGeometry(k,1,1,n)),x,y,z,r,h,r,c,m,yaw,rx,rz)
}
export function ball(x,y,z,w,h,d,c,detail=0,m,yaw=0,rx=0,rz=0){
 add(cache('s'+detail,()=>new T.IcosahedronGeometry(1,detail)),x,y,z,w,h,d,c,m,yaw,rx,rz)
}
export function rod(a,b,r,c,m,n=6){
 let v=b.clone().sub(a),center=a.clone().lerp(b,.5),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),v.clone().normalize()), e=new T.Euler().setFromQuaternion(q,'YXZ');
 cyl(center.x,center.y,center.z,r,v.length(),c,n,1,m,e.y,e.x,e.z)
}
export function geometry(pos,inds,colors){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 if(inds)g.setIndex(inds);
 if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.computeVertexNormals();return g
}
export function tri(arr,a,b,c){arr.push(...a.toArray(),...b.toArray(),...c.toArray())}
export function quad(arr,a,b,c,d){tri(arr,a,b,c);tri(arr,c,d,a)}
export function surface(pos,c,m=matte,colors){
 add(geometry(pos,null,colors),0,0,0,1,1,1,c,m)
}
export function extrude(points,depth,c,m=matte){
 const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
 const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false});g.translate(0,0,-depth/2);
 add(g,0,0,0,1,1,1,c,m);
}
// Batch all of the geometry by surface, instancing repeated trees and architecture.
export function finish(staticScene=false){
 const result=new T.Group();
 for(const [mat,items] of parts){
  const merged=[];
  let count=0,indexCount=0;
  function collect(mesh){
   mesh.castShadow=staticScene && !mat.isMeshBasicMaterial;mesh.receiveShadow=!mat.isMeshBasicMaterial;
   result.add(mesh);
  }
  for(const [g,list] of items){
    if(staticScene&&list.length>=100&&!g.attributes.color){
      if(!g.attributes.color){
       const colorArray=new Float32Array(g.attributes.position.count*3).fill(1);
       if(g.type==='IcosahedronGeometry'||g.type==='CylinderGeometry'){
         for(let j=0;j<g.attributes.position.count;j++){
          let shade=.8+.24*g.attributes.position.getY(j);
          colorArray.fill(shade,j*3,j*3+3)
         }
       }
       g.setAttribute('color',new T.BufferAttribute(colorArray,3));
      }
      const mesh=new T.InstancedMesh(g,mat,list.length);
      list.forEach(([mt,col],i)=>{mesh.setMatrixAt(i,mt);mesh.setColorAt(i,col)});
      collect(mesh);continue;
    }
    const num=g.attributes.position.count;
    count+=num*list.length;
    indexCount+=(g.index?.count||num)*list.length;
    merged.push([g,list])
  }
  if(!count)continue;
  const pos=new Float32Array(count*3),norm=new Float32Array(count*3),colors=new Float32Array(count*3),idx=new Uint32Array(indexCount);
  let p=0,ix=0;const vec=V(),normal=new T.Matrix3();
  for(const [g,list] of merged){
    const {position,normal:n,color}=g.attributes;
    for(const [mt,col] of list){
     normal.getNormalMatrix(mt);
     const start=p;
     for(let j=0;j<position.count;j++){
       vec.fromBufferAttribute(position,j).applyMatrix4(mt).toArray(pos,p*3);
       vec.fromBufferAttribute(n,j).applyNormalMatrix(normal).toArray(norm,p*3);
       if(color)tint.fromBufferAttribute(color,j).multiply(col).toArray(colors,p*3);
       else col.toArray(colors,p*3);
       p++;
     }
     if(g.index){for(let j=0;j<g.index.count;j++)idx[ix++]=start+g.index.getX(j)}
     else{for(let j=start;j<p;j++)idx[ix++]=j}
    }
  }
  let g=new T.BufferGeometry();
  for(const [key,arr] of Object.entries({position:pos,normal:norm,color:colors}))g.setAttribute(key,new T.BufferAttribute(arr,3));
  g.setIndex(new T.BufferAttribute(idx,1));collect(new T.Mesh(g,mat));
 }
 parts=new Map();return result;
}
