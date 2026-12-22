import {figures,defaults,normalize,TAU} from './figures.js';
import {createRenderer,crtConfig} from './renderer.js?v=review-394';

export function setupGeometryAtlas(block,rail){
 if(!block)return;
 const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href=new URL('./geometry-atlas.css?v=review-396',import.meta.url);
 const stylesReady=new Promise(resolve=>{sheet.onload=sheet.onerror=resolve;});document.head.append(sheet);
 block.classList.add('geometry-atlas');
 const button=block.querySelector('.wire-wrap'),canvas=button.querySelector('canvas'),label=block.querySelector('#shapeName');
 button.removeAttribute('title');button.setAttribute('aria-label','Open Geometry Atlas');button.setAttribute('aria-haspopup','dialog');
 label.setAttribute('aria-live','polite');
 const makeArrow=(delta,name,mark)=>{
  const control=document.createElement('button');control.type='button';control.textContent=mark;
  control.setAttribute('aria-label',name);control.addEventListener('click',()=>cycle(delta));return control;
 };
 label.before(makeArrow(-1,'Previous figure','‹'));label.after(makeArrow(1,'Next figure','›'));
 const mobile=document.createElement('button');mobile.type='button';mobile.className='geometry-atlas-launch';mobile.textContent='Geometry Atlas';
 mobile.setAttribute('aria-haspopup','dialog');rail.querySelector('.rail-title')?.append(mobile);
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const state={index:0,yaw:.52,pitch:.44,axes:true,wire:true,crt:true,auto:true,signal:0,lastRender:0};
 const values=figures.map(defaults);
 const compact=createRenderer(canvas);
 let expanded,opening=false,opener,visible=false,hover=false,pointer=false,velocity=0,rid=0,last=0,transition,disturbance;
 let nextNoise=Infinity,nextFrame=0;
 const stats={compact:[],expanded:[]};
 Object.defineProperty(block,'geometryAtlasMetrics',{value:()=>Object.fromEntries(Object.entries(stats).map(([k,t])=>[k,[...t]]))});
 const figure=()=>figures[state.index];
 const params=()=>values[state.index];
 const active=()=>expanded?.dialog.open;
 const allowed=()=>!document.hidden&&(visible||active());
 const nextInterference=now=>now+crtConfig.interferenceMin+Math.random()*(crtConfig.interferenceMax-crtConfig.interferenceMin);
 function rebuild(){
  label.textContent=figure().name.toUpperCase();
  compact.shape(figure().generateGeometry(params(),0));
  if(active()){
   expanded.renderer.shape(figure().generateGeometry(params(),1));
   if(visible)compact.draw({...state,crt:false},performance.now());
  }
 }
 function switchTo(index){
  state.index=index;rebuild();if(active())expanded.refresh(true);
 }
 function cycle(delta){
  const next=((transition?.index??state.index)+delta+figures.length)%figures.length;
  if(motion.matches||!state.crt){transition=null;switchTo(next);}
  else transition={index:next,start:performance.now(),swapped:false};
  wake();
 }
 function signalAt(t){
  if(t<40)return .35;
  if(t<90)return .65;
  if(t<140)return 1;
  if(t<220)return .6;
  return .3*(1-(t-220)/100);
 }
 function frame(now){
  rid=0;if(!allowed()){last=0;return;}
  const isOpen=active(),animated=!motion.matches;
  const dt=last?Math.min(now-last,80):0;
  if(animated){
   const interval=1000/(isOpen?60:30);
   if(now<nextFrame-2){wake();return;}
   nextFrame=Math.max(now-interval,nextFrame)+interval;
  }
  last=now;
  if(transition){
   const t=now-transition.start;
   if(!transition.swapped&&t>=crtConfig.replaceMs){switchTo(transition.index);transition.swapped=true;}
   if(t>=crtConfig.switchMs)transition=null;
  }
  if(animated&&state.crt){
   if(nextNoise===Infinity)nextNoise=nextInterference(now);
   if(now>=nextNoise){disturbance={start:now,duration:crtConfig.shortMin+Math.random()*(crtConfig.shortMax-crtConfig.shortMin)};nextNoise=nextInterference(now);}
   if(disturbance&&now-disturbance.start>disturbance.duration)disturbance=null;
  }
  const desired=animated&&state.auto&&!pointer&&(isOpen||!hover)?0.32:0;
  velocity=animated?velocity+(desired-velocity)*Math.min(1,dt/160):0;
  const previous=(state.yaw%TAU+TAU)%TAU;
  state.yaw=(previous+velocity*dt/1000)%TAU;
  if(!isOpen&&!transition&&desired>0&&state.yaw<previous)cycle(1);
  state.channel=animated&&state.crt&&transition?now-transition.start:null;
  state.signal=animated&&state.crt?(state.channel!==null?signalAt(state.channel):disturbance?.duration ? .38 : 0):0;
  const samples=isOpen?stats.expanded:stats.compact, start=performance.now();
  (isOpen?expanded.renderer:compact).draw({...state,crt:state.crt&&animated},now);
  samples.push({ms:performance.now()-start,time:now});if(samples.length>180)samples.shift();
  state.lastRender=now;
  if(animated&&(state.auto||state.crt||transition||velocity>.001))wake();
 }
 function wake(){if(!rid&&allowed())rid=requestAnimationFrame(frame);}
 function renderNow(){state.lastRender=0;nextFrame=0;wake();}
 function bindDrag(element){
  let drag,suppressClick=false;
  element.addEventListener('pointerdown',event=>{
   if(event.button!==0||drag)return;
   suppressClick=false;pointer=true;
   drag={id:event.pointerId,x:event.clientX,y:event.clientY,travel:0};
  });
  element.addEventListener('pointermove',event=>{
   if(drag?.id!==event.pointerId)return;
   const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
   drag.x=event.clientX;drag.y=event.clientY;drag.travel+=Math.hypot(dx,dy);
   if(drag.travel<5)return;
   if(!element.hasPointerCapture(event.pointerId))element.setPointerCapture(event.pointerId);
   state.yaw+=dx*.012;state.pitch=Math.max(-Math.PI,Math.min(Math.PI,state.pitch+dy*.012));
   renderNow();
  });
  const end=event=>{
   if(drag?.id!==event.pointerId)return;
   suppressClick=drag.travel>=5||event.type==='pointercancel';drag=null;pointer=false;wake();
  };
  element.addEventListener('pointerup',end);
  element.addEventListener('pointercancel',end);
  return ()=>suppressClick;
 }
 const suppressed=bindDrag(button);
 button.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')hover=true;});
 button.addEventListener('pointerleave',()=>{hover=false;wake();});
 button.addEventListener('click',event=>{if(event.detail===0||!suppressed())open(button);});
 mobile.addEventListener('click',()=>open(mobile));
 block.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight'].includes(event.key)||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  event.preventDefault();cycle(event.key==='ArrowLeft'?-1:1);
 });
 async function open(from){
  if(opening||active())return;
  opener=from;opening=true;
  try{
   if(!expanded){
    const {createExpanded}=await import('./expanded.js?v=review-396');
    await stylesReady;
    expanded=createExpanded({state,figure,params,cycle,bindDrag,resetOrientation:(yaw=.52,pitch=.44)=>{Object.assign(state,{yaw,pitch});renderNow();},
     update:(next,key)=>{values[state.index]=normalize(figure(),next,key);rebuild();expanded.refresh(false);renderNow();},
     reset:()=>{values[state.index]=defaults(figure());rebuild();expanded.refresh(true);renderNow();},
     onClose:()=>{rebuild();renderNow();opener?.focus({preventScroll:true});}});
   }
   expanded.dialog.showModal();expanded.refresh(true);expanded.fitHeight();rebuild();renderNow();
  }catch(error){
   console.error('Geometry Atlas could not open',error);
   label.textContent='VIEWER UNAVAILABLE';
  }finally{opening=false;}
 }
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)renderNow();}).observe(block);
 document.addEventListener('visibilitychange',()=>{last=0;if(!document.hidden)renderNow();});
 motion.addEventListener('change',()=>{if(motion.matches){if(transition)switchTo(transition.index);transition=null;disturbance=null;}if(active())expanded.refresh(false);renderNow();});
 rebuild();
}
