import * as T from './three.js';
import {PI,TAU,sin,cos,min,max,V,mix,clamp,at,add,box,round,rod,ball,cyl,quad,surface,matte,steel,glass,glow,windows,finish,rand,pick,geometry,rgb} from './shapes.js'
import {lines,makeTrain,track,stops} from './rail.js'
import {createPassengers} from './passengers.js';
import {landscape,architecture} from './city.js'

const noise=`
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p) {
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float warp(vec2 p){
 return noise(p)*.56+noise(p*2.35)*.26+noise(p*5.2)*.12+noise(p*10.6)*.06;
}
`;
const skyFragment=`
varying vec3 vWorld;
uniform float night;
`+noise+`
void main(){
 vec3 rd=normalize(vWorld-cameraPosition);
 float h=max(.0,rd.y);
 vec3 lightDir=normalize(vec3(-.41,.039,-1.));
 float d=distance(rd,lightDir);
 float s=pow(1.-smoothstep(.0,.93,d),3.);
 vec3 sky=mix(vec3(1.,.774,.588),vec3(.397,.715,.958),smoothstep(.0,.252,h));
 sky=mix(sky,vec3(1.,.875,.718),s);
 vec3 dark=mix(vec3(.674,.388,.427),vec3(.046,.089,.256),smoothstep(.0,.225,h));
 sky=mix(sky,dark,night);
 vec2 p=rd.xz/(h+.125)*vec2(1.54,4.35);
 float n=warp(p+vec2(0.,2.5*warp(p*.58)));
 float clouds=smoothstep(.528,.837,n)*smoothstep(.012,.13,h);
 sky=mix(sky,mix(vec3(1.,.947,.888),vec3(.354,.321,.467),night),clouds*.82);
 float stars=step(.998,hash(floor(rd.xy*530.)))*smoothstep(.052,.13,h);
 sky+=night*stars*.51;
 sky+=vec3(.39,.27,.15)*exp(-7.*d)*(1.-night);
 sky+=mix(vec3(1.,.9,.61),vec3(.76,.8,1.),night)*(1.-smoothstep(.015,.017,d));
 gl_FragColor=vec4(sky,1.);
}`
const waterFragment=`
varying vec3 vWorld;
uniform sampler2D reflectMap;
uniform mat4 reflection;
uniform float time;
uniform float night;
`+noise+`
void main(){
 vec3 ray=normalize(vWorld-cameraPosition);
 vec2 p=vWorld.xz;
 float t=time*.123;
 float a=warp(p*vec2(.437,3.98)+vec2(t,t*.64));
 float b=warp(p*vec2(1.95,9.33)-vec2(t,t*1.95));
 vec2 offset=vec2((b-.5)*.032,(a-.5)*.146+(b-.5)*.055);
 vec4 proj=reflection*vec4(vWorld,1.);
 vec3 r=texture2D(reflectMap,proj.xy/proj.w*.5+.5+offset).rgb;
 float fresnel=pow(1.-abs(ray.y),2.6);
 vec3 deep=mix(vec3(.045,.449,.62),vec3(.18,.787,.752),clamp(.65-(p.y-12.)*.044+noise(p*.55)*.32,.0,1.));
 deep=mix(deep,vec3(.027,.154,.257),night);
 vec3 col=mix(deep,r,.306+.506*fresnel);
 col+=vec3(.29,.434,.414)*(a+b-1.)*.28;
 float sparkles=smoothstep(.687,.77,a*.59+b*.41);
 col+=sparkles*vec3(1.,.91,.73)*(.45+.44*pow(max(0.,-ray.x),.65))*(1.-night*.74);
 col=mix(col,mix(vec3(1.,.834,.645),vec3(.24,.28,.46),night),smoothstep(44.,130.,distance(cameraPosition,vWorld)));
 gl_FragColor=vec4(col,1.);
}
`
const worldVertex=`varying vec3 vWorld;void main(){vec4 wp=modelMatrix*vec4(position,1.);vWorld=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`
function signTexture(text,l,front=false){
 const el=document.createElement('canvas');
 el.width=512;el.height=128;
 const ctx=el.getContext('2d');
 ctx.fillStyle=front?'#0c182b':l?'#008946':'#0f42be';
 ctx.fillRect(0,0,512,128);
 ctx.font="bold 76px Arial, DejaVu Sans, sans-serif";
 ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle='#ffeed2';
 if(front){
  ctx.fillStyle=l?'#00a050':'#1758ff';ctx.fillRect(13,10,135,108);ctx.fillStyle='white';ctx.fillText('M'+(l+1),81,71);
  ctx.fillStyle='#ffedcd';ctx.fillText(text,323,71,324);
 }else ctx.fillText(text,256,69,450);
 const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 return new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});
}
export function signs(car,l,back){
 const sign=new T.Mesh(new T.PlaneGeometry(1.134,.264),signTexture(l?'Master':'Cresta',l,true));
 sign.position.set(0,1.501,2.294);car.add(sign);
 if(back)return;
 const glowMap=document.createElement('canvas');glowMap.width=glowMap.height=128;const ctx=glowMap.getContext('2d');
 let g=ctx.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'rgba(255,244,198,.98)');g.addColorStop(.24,'rgba(255,206,93,.38)');g.addColorStop(1,'rgba(255,164,45,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
 const mat=new T.SpriteMaterial({map:new T.CanvasTexture(glowMap),blending:T.AdditiveBlending,transparent:true,opacity:.91,depthWrite:false});
 for(let q of [-1,1]){
  const sprite=new T.Sprite(mat);sprite.position.set(.526*q,.715,2.383);sprite.scale.set(1.076,.78,1);car.add(sprite)
 }
}
export function stationSigns(scene){
 stops.forEach(({l,d},i)=>{
  const s=lines[l].scale,{p,yaw,side}=lines[l].pose(d);
  const pos=p.clone().addScaledVector(side,(i===4?1.345:1.482)*s);
  const sign=new T.Mesh(new T.PlaneGeometry(1.97*s,.483*s),signTexture(['Mindit','Arnia','Luxoft','Qualitest','Cresta','Bachelor','Master'][i],l));
  sign.position.copy(pos);sign.position.y+=1.233*s;
  sign.rotation.y=yaw-PI/2;scene.add(sign)
 })
}
function flock(scene){
 const birds=new T.Group();
 const a=[];for(let i=0;i<6;i++){
  const x=(i-3)*1.11,y=rand(-.6,.6)+Math.abs(i-3)*.361,z=rand(0,1.49);
  for(let q of [-1,1])a.push(x,y,z,x+q*.478,y+.173,z-.074,x+q*.129,y+.015,z+.186);
 }
 const mesh=new T.Mesh(geometry(a),new T.MeshBasicMaterial({color:0x493a41,side:T.DoubleSide}));
 birds.add(mesh);scene.add(birds);return birds
}
const compact=()=>Math.min(innerWidth,innerHeight)<650;
export function createWorld(canvas,gl){
 const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 renderer.shadowMap.needsUpdate=true;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.28,275);
 const night={value:0}, time={value:0};
 const sky=new T.Mesh(new T.SphereGeometry(195,40,22),new T.ShaderMaterial({vertexShader:worldVertex,fragmentShader:skyFragment,side:T.BackSide,depthWrite:false,uniforms:{night}}));
 sky.renderOrder=-5;scene.add(sky);
 const key=new T.DirectionalLight(0xffe6be,2.22);
 key.position.set(-32,33,19);
 key.castShadow=true;
 const s=key.shadow;
 const size=compact()?1536:Math.min(3072,renderer.capabilities.maxTextureSize);
 s.mapSize.set(size,size);
 Object.assign(s.camera,{left:-33,right:33,bottom:-29,top:29,near:1,far:110});s.camera.updateProjectionMatrix();
 s.normalBias=.027;s.bias=-.00022;s.radius=2;
 const hemi=new T.HemisphereLight(0xfff8ea,0xa7badc,1.747);
 const rim=new T.DirectionalLight(0xffdba8,.961);rim.position.set(7,8,-22);
 scene.add(key,hemi,rim);
 scene.fog=new T.Fog(0xffddbc,27,118);
 landscape();track();architecture();
 const city=finish(true);scene.add(city);stationSigns(scene);
 const trains=lines.map((_,l)=>{
  const lead=makeTrain(l,l?3:4,signs);
  // Clones share meshes, textures and materials. Only their transforms differ.
  const second=makeTrain(l,l?3:4,signs,lead);
  scene.add(lead.group,second.group);
  return [lead,second]
 });
 const crowd=createPassengers(trains);scene.add(crowd.group);
 const birds=flock(scene);
 const rt=new T.WebGLRenderTarget(480,288,{depthBuffer:true});
 rt.texture.colorSpace=T.NoColorSpace;
 const mirror=new T.PerspectiveCamera(), reflection={value:new T.Matrix4()};
 const pond=new T.Mesh(new T.PlaneGeometry(250,250),new T.ShaderMaterial({
  uniforms:{time,night,reflection,reflectMap:{value:rt.texture}},
  vertexShader:worldVertex,fragmentShader:waterFragment
 }));
 pond.rotation.x=-PI/2;scene.add(pond);
 let dpr=1,dirty=true,lastMirror=-1000,prevLook=9,high=false;
 const mid=V(),above=V(),eye=V();
 function resize(w,h){
   camera.aspect=w/h;
   const pixels=compact()?1.28e6:2.48e6;
   dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(pixels/(w*h)));
   renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);
   dirty=true
 }
 function quality(low){
  if(high===!low)return;
  high=!low;
  renderer.setPixelRatio(dpr*(low?.77:1));
 }
 function look(params,info){
   const {x,y,z,az,el,r,fov,shift=0}=params;
   camera.position.set(x+sin(az)*cos(el)*r,y+sin(el)*r,z+cos(az)*cos(el)*r);
   camera.lookAt(x,y,z);
   camera.fov=fov;camera.updateProjectionMatrix();
   camera.projectionMatrix.elements[8]=shift;
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
   camera.updateMatrixWorld();sky.position.copy(camera.position);
   dirty=true
 }
 function lighting(k){
  if(prevLook===k)return;
  prevLook=night.value=k;
  const col=(t,a,b)=>t.setHex(a).lerp(rgb(b),k);
  col(hemi.color,0xfff9f2,0xa1bdfa);col(hemi.groundColor,0xb5b8df,0x927cdb);
  hemi.intensity=mix(1.598,.586,k);
  col(key.color,0xffe0b5,0xbdd8ff);key.intensity=mix(2.19,.416,k);
  col(rim.color,0xffe0b8,0xffb476);rim.intensity=mix(.94,.611,k);
  col(scene.fog.color,0xffcfb2,0x4a5578);
  windows.color.setScalar(.893+.209*k);
  dirty=true
 }
 function reflect(){
   mirror.copy(camera);
   camera.getWorldDirection(mid);mid.add(camera.position);mid.y*=-1;
   mirror.position.y*=-1;mirror.up.set(0,-1,0);mirror.lookAt(mid);
   mirror.updateMatrixWorld();
   reflection.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
   pond.visible=false;renderer.setRenderTarget(rt);
   renderer.render(scene,mirror);renderer.setRenderTarget(null);pond.visible=true;
 }
 function draw(sec,positions,k,force,events=[]){
   lighting(k);
   time.value=sec;
   birds.position.set(-9+sin(sec*.034)*14,12.2+sin(sec*.52)*.28,-23.8+cos(sec*.041)*2);
   trains.forEach((pair,l)=>pair.forEach((train,i)=>train.move(positions[l][i])));
   crowd.update(sec,events);
   if(force||sec-lastMirror>(dirty?.105:.65)){
    reflect();lastMirror=sec;dirty=false
   }
   renderer.render(scene,camera)
 }
 return {draw,resize,quality,look,camera}
}
