import {PerspectiveCamera,Vector3} from './three.js';
import {makeService,service,mod,interval} from './service.js';
import {camPose,portraitView} from './views.js';
import {lines,stops} from './rail.js';
import {stations,tourOrder} from './content.js';
const $=q=>document.querySelector(q);
const land=$('#land'),canvas=$('#city'),stage=$('#stage'),markers=$('#markers'),dialog=$('#dialog'),modal=$('#modal'),info=$('#info'),show=$('#show');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const compact=matchMedia('(max-width:800px),(max-aspect-ratio:1/1),(max-height:535px)');
const short=matchMedia('(max-height:535px) and (orientation:landscape)');
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),mix=(x,y,k)=>x+(y-x)*k,smooth=t=>t*t*(3-2*t);
const icon=i=>'<svg aria-hidden="true"><use href="#i-'+i+'"/></svg>';
const name=i=>stations[i].name+(i>=5?' · '+stations[i].period:'');
const badge=i=>'<b class="badge">M'+(i>=5?2:1)+'</b>';
const lineTitle=i=>i>=5?'Education':'Experience';
let selected=4,view=-1,touring=false,paused=false,tourIndex=0,advance=0,evening=false,light=0,live=null;
let width,height,ratio,isPhone,focused=false,modelReady=false;
let pose=null,wanted=null,anim=null,clock=0,redraw=true,paintLabels=true,frameTime=0,lastDraw=0,lastActivity=0;
const journey=lines.map((_,l)=>makeService(l));
const trainPositions=()=>journey.map(line=>line.positions());
const exchanges=()=>reduce.matches?[]:journey.flatMap(line=>line.boarding());
const camera=new PerspectiveCamera(36,16/9,.28,275);
const portrait=()=>ratio<.736&&view===-1;
let backImage=$('#first'),video=null,overviewClip=null,stationClip=null,swapId=0;
let imageScale=1,imageX=0,imageY=0,pixelW=0,pixelH=0;
const buttons=stations.map(({name:title,point},i)=>{
 const btn=document.createElement('button');
 btn.innerHTML='<span>'+name(i)+'</span><i></i>';
 btn.className='marker'+(i>=5?' education':'');
 btn.addEventListener('click',()=>select(i));
 btn.setAttribute('aria-label','Visit '+name(i));
 markers.appendChild(btn);return {btn,anchor:new Vector3(...point),i}
});
function setIcon(button,id,label){
 button.querySelector('use').setAttribute('href','#i-'+id);
 if(label){button.title=label;button.setAttribute('aria-label',label)}
}
// Keep the full stage (including navigation and dialogs) in fullscreen.
// Some mobile browsers and embedded views only allow in-page immersion.
const screenButton=$('#fullscreen'),hint=$('#viewHint');
const fullElement=()=>document.fullscreenElement||document.webkitFullscreenElement;
let immersive=false,requesting=false,hintTimer=0;
function showControls(visible){
 stage.classList.toggle('map-only',!visible);
 clearTimeout(hintTimer);hint.textContent='';
 paintLabels=true;redraw=true
}
function fullView(on){
 if(immersive===on)return;
 immersive=on;
 stage.classList.toggle('immersive',on);
 screenButton.setAttribute('aria-pressed',String(on));
 setIcon(screenButton,on?'collapse':'expand',on?'Exit fullscreen':'Enter fullscreen');
 showControls(!on);
 if(on){
  hint.textContent=matchMedia('(pointer:coarse)').matches?'Tap the map for controls':'Click the map for controls';
  hintTimer=setTimeout(()=>{hint.textContent=''},2600)
 }
}
async function toggleScreen(){
 if(requesting)return;
 const request=stage.requestFullscreen||stage.webkitRequestFullscreen;
 const exit=document.exitFullscreen||document.webkitExitFullscreen;
 requesting=true;
 try{
  if(immersive||fullElement()===stage){
   if(fullElement()===stage&&exit)await exit.call(document);
   fullView(false)
  }else{
   if(request&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true)){
    try{await request.call(stage)}catch{/* Use the immersive layout below. */}
   }
   fullView(true)
  }
 }finally{requesting=false}
}
screenButton.onclick=toggleScreen;
for(const name of ['fullscreenchange','webkitfullscreenchange']){
 document.addEventListener(name,()=>fullView(fullElement()===stage))
}
function openInfo(open){
 info.hidden=!open;show.hidden=open;
 paintLabels=true;redraw=true;
}
function stationDetails(){
 const data=stations[selected],edu=selected>=5;
 $('#stationName').textContent=data.name;
 $('#lineTitle').textContent=lineTitle(selected);
 $('#lineId').textContent=edu?'M2':'M1';
 $('#role').textContent=data.role;
 $('#period').textContent=data.period;
 $('#tags').innerHTML=data.skills.map(s=>'<span>'+s+'</span>').join('');
 info.classList.toggle('education',edu);
 show.classList.toggle('education',edu);show.innerHTML=badge(selected)+data.name;
 $('#more span').textContent=compact.matches?'Details':'View '+lineTitle(selected).toLowerCase();
 buttons.forEach(({btn,i})=>{btn.classList.toggle('active',i===selected);btn.setAttribute('aria-pressed',String(i===selected))});
 paintLabels=true;redraw=true;
}
function openDialog(html){
 if(touring)pauseTour();
 modal.innerHTML=html;modal.className=selected>=5?'education':'';
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;$('#dismiss').focus({preventScroll:true});
}
$('#dismiss').onclick=()=>dialog.close();
dialog.addEventListener('click',ev=>{
 const r=dialog.getBoundingClientRect();
 if(ev.target===dialog&&(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom))dialog.close()
});
$('#hide').onclick=()=>openInfo(false);show.onclick=()=>openInfo(true);
$('#more').onclick=()=>{
 const d=stations[selected];
 openDialog('<div class="ticket">'+badge(selected)+lineTitle(selected)+'</div><h2 id="dialogTitle">'+(d.label||d.name)+'</h2><h3>'+d.role+'</h3><div class="date">'+d.period+'</div>'+d.text.map(t=>'<p>'+t+'</p>').join('')+'<button class="jump">Focus on '+d.name+'</button>');
 $('.jump').onclick=()=>{dialog.close();select(selected)}
};
$('#contact').onclick=()=>{
 const mail='sebastiancoteanu@gmail.com';
 openDialog('<h2 id="dialogTitle">Contact</h2><h3>Sebastian Coteanu</h3><div class="date">Bucharest, Romania</div><div class="email"><a href="mailto:'+mail+'">'+mail+'</a><button aria-label="Copy email address" title="Copy email address">'+icon('copy')+'</button></div><div id="copyNote" aria-live="polite"></div><a class="all" href="https://www.linkedin.com/in/coteanu-sebastian/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in a new tab)"><svg viewBox="0 0 24 24" aria-hidden="true" style="fill:#0a66c2;stroke:none"><rect width="24" height="24" rx="4"/><circle cx="5.6" cy="5.7" r="1.9" fill="white"/><path fill="white" d="M4 9h3.2v11H4zm5.4 0h3.1v1.5c1.6-2.9 7.6-2.8 7.6 2.8V20h-3.3v-6c0-3.1-4.1-3.1-4.1.1V20H9.4z"/></svg>LinkedIn <span aria-hidden="true">↗</span></a>');
 $('.email button').onclick=async()=>{
  try{await navigator.clipboard.writeText(mail);$('#copyNote').textContent='Email address copied.'}
  catch{const range=document.createRange();range.selectNodeContents($('.email a'));const s=window.getSelection();s.removeAllRanges();s.addRange(range);$('#copyNote').textContent='Select Copy to save this address.'}
 }
};
function directory(which=-1){
 const group=l=>'<div class="group '+(l?'education':'')+'">'+badge(l?5:0)+lineTitle(l?5:0)+'</div><div class="stopList">'+stations.map((d,i)=>l===+(i>=5)?'<button data-visit="'+i+'" class="'+(selected===i?'current':'')+'">'+d.name+'<small>'+d.period+'</small></button>':'').join('')+'</div>';
 openDialog('<h2 id="dialogTitle">Stations</h2>'+(which!==1?group(0):'')+(which!==0?group(1):'')+(which>=0?'<button class="all">Show both lines</button>':''));
 modal.className='';
 modal.querySelectorAll('[data-visit]').forEach(btn=>btn.onclick=()=>{dialog.close();select(+btn.dataset.visit)});
 const all=$('.all');if(all)all.onclick=()=>directory()
}
document.querySelectorAll('[data-line]').forEach(btn=>btn.onclick=()=>directory(+btn.dataset.line));
$('#map').onclick=()=>directory();
function tourUI(){
 setIcon($('#tour'),touring?'pause':'play');
 $('#tour span').textContent=touring?'Pause tour':paused?'Resume tour':'Guided tour';
}
function pauseTour(resume=true){touring=false;paused=resume;tourUI()}
$('#tour').onclick=()=>{
 if(touring){pauseTour();return}
 if(!paused){
  tourIndex=0;
  // While we head to Mindit, let the campus train approach the first
  // education platform. Both lines approach their first stops forwards.
  journey.forEach(line=>line.resume());
  journey[1].visit(tourOrder[1],true,reduce.matches,3);
  select(tourOrder[0],true)
 }
 paused=false;touring=true;advance=clock+6.65;tourUI()
};
function step(dir){select((selected+dir+stations.length)%stations.length)}
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
function scheduleCamera(to,duration){
 anim={from:{...pose},to:{...to},start:clock,duration:reduce.matches?0:duration};
 wanted={...to};redraw=true;paintLabels=true
}
function frameFor(i){
 const p=camPose(i,ratio);
 if(i===-1){
  if(isPhone){Object.assign(p,portraitView)}
  else if(ratio<1.6){p.fov=Math.min(48,36*1.59/ratio);p.el=.244}
  else if(ratio>1.92)p.fov=Math.max(29,36*1.93/ratio)
 }else if(isPhone){
  p.el+=.099;p.y-=.53;p.r*=1.08;
 }else if(ratio<1.47){p.r*=1.105;p.shift=.14}
 return p
}
function select(i,auto=false){
 if(!auto)pauseTour(false);
 selected=i;view=i;focused=true;stage.classList.add('focused');openInfo(true);stationDetails();
 const l=stops[i].l;
 if(!auto)journey[1-l].resume();
 // A pre-positioned train can still be approaching its first platform.
 const duration=journey[l].visit(i,auto,reduce.matches);
 scheduleCamera(frameFor(i),clamp(duration,1.35,2.52));
 if(!live)displayPlate();
}
function reset(){
 pauseTour(false);
 if(!live&&video&&view>=0){
  const route=service[stops[view].l];
  const call=route.calls.find(c=>c.i===view);
  const elapsed=stationClip.currentTime-.18;
  seekFilm(overviewClip,mod(clamp(call.arrival+elapsed,call.arrival,call.departure)-route.offset,interval))
 }
 view=-1;focused=false;stage.classList.remove('focused');
 // Let the trains leave from their current positions instead of rewinding
 // the rail network when the camera returns to the wide shot.
 journey.forEach(line=>line.resume());
 scheduleCamera(frameFor(-1),1.43);
 if(!live)displayPlate();
}
$('#fit').onclick=reset;
$('#theme').onclick=()=>{
 evening=!evening;
 setIcon($('#theme'),evening?'sun':'moon',evening?'Switch to daylight':'Switch to evening');
 stage.classList.toggle('evening',evening);
 if(!live)displayPlate(false);
 redraw=true
};
// With no hardware context, use camera-matched offline renders and a looping train shot.
function plateDimensions(){
 const desktop=portrait()?clamp(ratio,.456,.54):clamp(ratio,1.54,1.94);
 pixelW=Math.max(width,height*desktop);
 pixelH=Math.max(height,width/desktop);
}
function movePlate(){
 if(live)return;
 let w=pixelW*imageScale,h=pixelH*imageScale;
 imageX=clamp(imageX,(width-w)*.5,(w-width)*.5);
 imageY=clamp(imageY,(height-h)*.5,(h-height)*.5);
 const transform='translate3d('+imageX+'px,'+imageY+'px,0) scale('+imageScale+')';
 for(const item of land.querySelectorAll('img,video')){
   item.style.width=pixelW+'px';item.style.height=pixelH+'px';
   item.style.left=(width-pixelW)*.5+'px';item.style.top=(height-pixelH)*.5+'px';
   item.style.objectFit='fill';item.style.transform=transform
 }
 paintLabels=true;
}
function seekFilm(clip,time){
 clip.onloadedmetadata=null;
 if(clip.readyState>=1)clip.currentTime=time;
 else clip.onloadedmetadata=()=>{clip.onloadedmetadata=null;clip.currentTime=time}
}
function playFilm(){
 if(!video||live)return;
 const clip=video;
 if(reduce.matches||document.hidden){
  clip.pause();
  if(reduce.matches)clip.style.opacity='0';
  return
 }
 // The wide view loops. Hold the last frame at a selected platform, so
 // changing the zoom never sends the same people through the doors again.
 if(clip.ended&&!clip.loop){clip.style.opacity='1';return}
 clip.play().then(()=>{
  if(!live&&clip===video&&!clip.paused)clip.style.opacity='1'
 }).catch(()=>{if(clip===video&&clip.paused)clip.style.opacity='0'})
}
function plateCenter(){
 imageScale=1;imageY=0;
 imageX=!portrait()&&ratio<1.45?(view===-1?-.075:.106)*pixelW:0
}
async function displayPlate(center=true){
 const token=++swapId;
 const target='views/'+(portrait()?'p':view+1)+'-'+Number(evening)+'.webp';
 const wide=view===-1;
 const film=wide?'views/'+(portrait()?'portrait':'metro')+(evening?'-night':'')+'.mp4':
  'views/stop-'+(view+1)+'-'+Number(evening)+'.mp4';
 const clip=wide?overviewClip:stationClip;
 const switchView=video!==clip;
 if(switchView&&video){video.pause();video.style.opacity='0'}
 video=clip;
 if(clip.getAttribute('src')!==film){
  const keep=wide||(!switchView&&clip.dataset.stop===String(view));
  // Seeking exactly to the end can make play() restart the exchange on
  // a theme change. Resume inside the final frame if the train is parked.
  const saved=keep?(clip.ended?Math.max(0,clip.duration-1/48):clip.currentTime):0;
  clip.onloadedmetadata=null;clip.style.opacity='0';
  clip.src=film;clip.dataset.stop=String(view);
  if(saved>0)seekFilm(clip,saved)
 }else if(!wide&&switchView)seekFilm(clip,0);
 plateDimensions();
 matchCamera();
 if(center)plateCenter();
 if(backImage.getAttribute('src')===target){movePlate();playFilm();return}
 const img=new Image();img.alt='';img.src=target;
 try{await img.decode()}catch{return}
 if(token!==swapId||live)return;
 const prev=backImage;
 img.style.opacity='0';
 land.insertBefore(img,overviewClip||canvas);
 backImage=img;movePlate();
 img.getBoundingClientRect();img.style.opacity='1';
 playFilm();
 setTimeout(()=>prev.remove(),650)
}
function startFallback(){
 live=null;modelReady=true;
 land.classList.remove('live');
 if(!overviewClip){
  function clip(loop){
   const el=document.createElement('video');el.muted=true;el.playsInline=true;el.loop=loop;
   el.preload=reduce.matches?'none':'auto';el.style.opacity='0';
   el.setAttribute('playsinline','');land.insertBefore(el,canvas);
   return el
  }
  overviewClip=clip(true);stationClip=clip(false)
 }
 displayPlate();
}
function labelLayout(){
 const used=[];
 const forbidden=[info.hidden?show:info,$('#controls'),$('.brand'),$('header nav'),$('#tools'),$(compact.matches?'#map':'.legend')];
 forbidden.forEach(node=>{const b=node.getBoundingClientRect();if(b.width)used.push(b)});
 const available=(left,top,right,bottom)=>left>=6&&right<=width-6&&top>=4&&bottom<height-5&&!used.some(b=>!(right+5<b.left||left-5>b.right||bottom+5<b.top||top-5>b.bottom));
 const projected=new Vector3();
 const order=[...buttons].sort((a,b)=>Number(b.i===selected)-Number(a.i===selected));
 for(const {btn,anchor,i} of order){
  let x=0,y=0,ok=!focused||!!live;
  if(ok){
   projected.copy(anchor).project(live?live.camera:camera);
   const pW=live?width:pixelW*imageScale,pH=live?height:pixelH*imageScale;
   x=width*.5+projected.x*pW*.5+(live?0:imageX);
   y=height*.5-projected.y*pH*.5+(live?0:imageY);
   ok=projected.z>-1&&projected.z<1&&x>0&&x<width&&y>0&&y<height;
   if(live&&focused&&i!==view&&Math.abs(projected.x)>.91)ok=false;
  }
  if(ok){
    const w=btn.offsetWidth,h=btn.offsetHeight,left=x-w/2;
    const stem=short.matches?10:clamp(height*.034,15,34);
    let shown=false;
    for(const delta of [0,23,46]){
     const top=y-h-stem-delta;
     if(!available(left,top,left+w,top+h+3))continue;
     btn.style.transform='translate3d('+Math.round(left)+'px,'+Math.round(top)+'px,0)';
     btn.style.setProperty('--stem',(stem+delta)+'px');
     used.push({left,top,right:left+w,bottom:top+h});
     shown=true;break
    }
    ok=shown
  }
  btn.classList.toggle('visible',ok);
  btn.tabIndex=ok?0:-1
 }
 $('#minus').disabled=live?wanted.r>=(view<0?56.98:34.98):imageScale<=1;
 $('#plus').disabled=live?wanted.r<=(view<0?22.02:10.42):imageScale>=2.8;
 paintLabels=false;
}
function matchCamera(){
 const p=portrait()?portraitView:camPose(-1);
 camera.aspect=portrait()?390/844:16/9;camera.fov=p.fov;camera.updateProjectionMatrix();
 camera.position.set(p.x+Math.sin(p.az)*Math.cos(p.el)*p.r,p.y+Math.sin(p.el)*p.r,p.z+Math.cos(p.az)*Math.cos(p.el)*p.r);
 camera.lookAt(p.x,p.y,p.z);camera.updateMatrixWorld()
}
function resize(){
 const oldBase=pose&&frameFor(view);
 const oldWidth=pixelW,oldHeight=pixelH,keep=pose&&!anim;
 width=stage.clientWidth;height=stage.clientHeight;ratio=width/height;isPhone=ratio<=1;
 anim=null;
 const next=frameFor(view);
 if(keep){
  next.az+=pose.az-oldBase.az;
  next.el=clamp(next.el+pose.el-oldBase.el,.138,1.35);
  next.r*=pose.r/oldBase.r
 }
 pose=next;wanted={...pose};
 if(live){live.resize(width,height);live.look(pose)}
 else{
  plateDimensions();
  if(keep&&imageScale>1&&oldWidth&&oldHeight){
   imageX*=pixelW/oldWidth;imageY*=pixelH/oldHeight
  }else plateCenter();
  movePlate();matchCamera();if(video)displayPlate(false)
 }
 stationDetails();redraw=true;paintLabels=true
}
function manual(){
 if(touring||paused)pauseTour(false);
 if(anim){anim=null;wanted={...pose}}
 lastActivity=clock;redraw=true;paintLabels=true
}
function zoom(f){
 manual();
 if(live)wanted.r=clamp(wanted.r*f,view<0?22:10.4,view<0?57:35);
 else{
  const prev=imageScale;imageScale=clamp(imageScale/f,1,2.8);
  imageX*=imageScale/prev;imageY*=imageScale/prev;movePlate();playFilm()
 }
}
$('#plus').onclick=()=>zoom(.807);
$('#minus').onclick=()=>zoom(1.245);
land.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*.0017,-.29,.29)))},{passive:false});
const fingers=new Map();
let travel=0;
function pinch(){const [a,b]=fingers.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0}
land.addEventListener('pointerdown',ev=>{
 land.setPointerCapture(ev.pointerId);
 fingers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});travel=0
});
land.addEventListener('pointermove',ev=>{
 const p=fingers.get(ev.pointerId);if(!p)return;
 const dx=ev.clientX-p.x,dy=ev.clientY-p.y;
 const old=pinch();p.x=ev.clientX;p.y=ev.clientY;
 travel+=Math.hypot(dx,dy);
 if(fingers.size>1&&old>0){zoom(old/Math.max(1,pinch()));return}
 if(travel<3)return;manual();
 if(live){
   wanted.az-=dx*3.1/width;
   wanted.el=clamp(wanted.el+dy*1.75/height,view===-1?.138:.217,1.35);
 }else{
   if(imageScale===1&&pixelW<=width+1&&pixelH<=height+1){imageScale=1.14;playFilm()}
   imageX+=dx;imageY+=dy;movePlate()
 }
});
for(const e of ['pointerup','pointercancel','lostpointercapture'])land.addEventListener(e,ev=>fingers.delete(ev.pointerId));
land.addEventListener('click',ev=>{
 if(immersive&&travel<4&&ev.detail<2)showControls(stage.classList.contains('map-only'))
});
land.ondblclick=()=>zoom(.68);
addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||dialog.open)return;
 if(e.key==='Escape'&&immersive){
  e.preventDefault();toggleScreen();
  return
 }
 if(e.key.toLowerCase()==='f'&&!e.repeat){e.preventDefault();toggleScreen();return}
 if(immersive&&e.key==='Tab')showControls(true);
 const actions={ArrowLeft:()=>step(-1),ArrowRight:()=>step(1),Home:reset,Escape:reset,'+':()=>zoom(.824),'=':()=>zoom(.824),'-':()=>zoom(1.22),m:()=>directory()};
 if(actions[e.key]){e.preventDefault();actions[e.key]()}
});
function refresh(ms){
 requestAnimationFrame(refresh);
 if(document.hidden)return;
 const dt=frameTime?Math.min((ms-frameTime)*.001,.13):0;
 frameTime=ms;clock+=dt;
 if(touring&&clock>=advance){
  if(++tourIndex<tourOrder.length){select(tourOrder[tourIndex],true);advance=clock+6.65}
  else reset()
 }
 if(live){
  let changed=false;
  if(anim){
    const k=anim.duration?clamp((clock-anim.start)/anim.duration,0,1):1;
    const frac=smooth(k);
    pose={};
    for(const key of Object.keys(wanted))pose[key]=mix(anim.from[key],wanted[key],frac);
    pose.r+=Math.sin(Math.PI*k)*3.05;pose.el+=Math.sin(Math.PI*k)*.11;
    if(k===1)anim=null;
    changed=true;
  }else{
   const fac=reduce.matches?1:1-Math.exp(-13*dt);
   for(const key of Object.keys(wanted))if(Math.abs(pose[key]-wanted[key])>.0001){
     pose[key]=mix(pose[key],wanted[key],fac);changed=true
   }
  }
  if(changed||redraw){live.look(pose);paintLabels=true}
  let lightStep=clamp(dt*1.95,.001,1);
  if(light!==Number(evening)){
    light=reduce.matches?Number(evening):light+clamp(Number(evening)-light,-lightStep,lightStep);redraw=true
  }
  journey.forEach(line=>line.tick(dt,reduce.matches));
  const shouldUpdate=!reduce.matches||redraw||changed;
  if(shouldUpdate&&(redraw||ms-lastDraw>(changed?13:30))){
    live.draw(reduce.matches?0:clock,trainPositions(),light,redraw,exchanges());lastDraw=ms
  }
 }
 if(paintLabels)labelLayout();
 redraw=false
}
window.addEventListener('resize',resize);
document.fonts.ready.then(()=>{paintLabels=true});
document.addEventListener('visibilitychange',()=>{frameTime=0;playFilm()});
reduce.addEventListener('change',()=>{playFilm();redraw=true});
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();startFallback();resize()});
resize();
requestAnimationFrame(refresh);
async function boot(){
 try{
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
  if(!gl){startFallback();return}
  const {createWorld}=await import('./world.js');
  const world=createWorld(canvas,gl);
  live=world;resize();live.draw(0,trainPositions(),light,true,exchanges());
  land.classList.add('live');modelReady=true
 }catch(err){
  console.warn('Using rendered station views',err);
  startFallback();resize()
 }
}
boot();
