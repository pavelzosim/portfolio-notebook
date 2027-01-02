// Static figures are rendered at build time. Hydration only attaches controls.
const pad=n=>String(n).padStart(2,'0');
const labels={palette:'Frame palette',technical:'Technical data',notes:'Design notes',luminance:'Luminance'};
function add(parent,tag,cls,text){
 const el=document.createElement(tag);
 el.className=cls;
 if(text!=null)el.textContent=text;
 parent.append(el);
 return el;
}
function button(parent,cls,label,text){
 const b=add(parent,'button',cls,text);
 b.type='button';
 b.setAttribute('aria-label',label);
 return b;
}
function panel(frame,mode,host){
 const data=frame[mode];
 if(mode==='palette' && data?.length){
  const colors=add(host,'div','pg-colors');
  for(const hex of data.slice(0,5)){
   const chip=button(colors,'pg-chip','Colour '+hex);
   chip.title=hex;
   chip.style.setProperty('--chip',hex);
  }
  add(host,'div','pg-readout','DOMINANT '+data[0]);
 }else if(mode==='luminance' && Array.isArray(data) && data.length){
  const chart=add(host,'div','pg-histogram');
  const max=Math.max(1,...data);
  chart.setAttribute('role','img');
  chart.setAttribute('aria-label','Luminance distribution from dark to light: '+data.join(', '));
  for(const value of data)add(chart,'span','pg-bin').style.height=100*value/max+'%';
 }else if(mode==='notes' && data){
  add(host,'div','pg-notes',Array.isArray(data)?data.slice(0,3).join('\n'):data);
 }else if(data && Object.keys(data).length){
  for(const [key,value] of Object.entries(data).slice(0,3)){
   const row=add(host,'div','pg-row');
   add(row,'span','',key);
   add(row,'span','',value);
  }
 }else add(host,'span','','Unavailable');
}
// Registry articles and thematic tabs provide the same ordered image records.
export function renderProjectGalleries(main,galleries={}){
 for(const root of main.querySelectorAll('[data-projector]'))renderProjector(root,galleries[root.dataset.projector]);
 main.querySelectorAll('.project-slider:has(.project-media)').forEach((source,i)=>{
  const figure=pad(i+1);
  const frames=Array.from(source.querySelectorAll('.project-media'),item=>{
   const img=item.querySelector('img');
   return {src:img.getAttribute('src'),alt:img.alt,caption:item.dataset.caption||img.alt};
  });
  const tab=source.closest('[role=tabpanel]')?.getAttribute('aria-labelledby');
  const title=tab&&document.getElementById(tab)?.textContent||'Figure '+figure+' — '+frames[0].caption;
  const root=document.createElement('div');
  root.dataset.projector=figure;
  renderProjector(root,{frames,figure,title});
  source.replaceWith(root);
 });
}

// Balance the last two sets so the final one never contains a single slide.
export function magazineSize(count){
 return Math.ceil(count/Math.ceil(count/10));
}
export function renderProjector(root,config){
 const {frames,figure,title,film='soft',split=70,gridOpacity=.22}=config;
 const count=frames.length;
 if(count<2)throw RangeError('Expected at least two slides');
 const mode=count>=3 && count<=5 && Object.hasOwn(labels,config.panel) && frames.some(f=>f[config.panel]!=null)?config.panel:'none';
 root.classList.add('projector');
 root.setAttribute('role','region');
 root.setAttribute('aria-roledescription','carousel');
 root.setAttribute('aria-label',title);
 root.dataset.panel=mode;
 root.dataset.film=film;
 root.style.setProperty('--pg-data',(100-([65,70,75].includes(split)?split:70))+'%');
 root.style.setProperty('--pg-grid',gridOpacity);
 root.innerHTML=['M24 12H12V24','M0 12H12V24','M6 12H18M12 6V18','M0 12H12V0'].map((path,i)=>
  '<svg aria-hidden="true" class="pg-mark" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width=".5" d="'+path+'"/>'+(i===1?'<rect x="10" y="10" width="4" height="4"/>':'')+'</svg>').join('');
 const gate=add(root,'div','pg-gate');
 const align=add(gate,'div','pg-alignment');
 align.setAttribute('aria-hidden','true');
 align.innerHTML='<svg viewBox="0 0 1600 900" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="80" y="75" width="1440" height="750"/><path d="M800 0V900M0 450H1600"/><circle cx="800" cy="450" r="65"/></svg>';
 const strip=add(root,'div','pg-strip');
 const magazine=add(strip,'div','pg-mag');
 add(magazine,'div','pg-label','Slide magazine');
 const slots=add(magazine,'div','pg-slots');
 slots.style.setProperty('--pg-capacity',mode==='none'?10:5);
 let data;
 if(mode!=='none'){
  const info=add(strip,'div','pg-info');
  add(info,'div','pg-label',labels[mode]);
  data=add(info,'div','pg-stack');
 }
 const footer=add(root,'div','pg-footer');
 const id='FIG. '+figure;
 add(footer,'span','pg-id',id);
 const captions=add(footer,'div','pg-stack');
 const status=add(footer,'span','pg-status');
 status.setAttribute('role','status');
 status.setAttribute('aria-atomic','true');
 button(footer,'pg-prev','Previous frame','←');
 button(footer,'pg-next','Next frame','→');
 frames.forEach((frame,i)=>{
  const num=pad(i+1);
  const slide=add(gate,'div','pg-frame');
  const img=add(slide,'img','pg-image');
  img.alt=frame.alt;
  img.src=frame.src;
  const counter=add(slide,'span','pg-count',id+'  '+num+' / '+pad(count));
  counter.setAttribute('aria-hidden','true');
  const b=button(slots,'pg-slide',num+' '+frame.caption);
  add(b,'span','pg-stamp','PZ / FIG.'+figure);
  const thumb=add(b,'img','pg-thumb');
  thumb.alt=frame.alt;
  thumb.src=frame.src;
  add(b,'span','pg-num',num);
  add(captions,'span','pg-caption',frame.caption);
  if(data)panel(frame,mode,add(data,'div','pg-values'));
 });
 select(root,0);
}
function select(root,index){
 const buttons=root.querySelectorAll('.pg-slide');
 const size=magazineSize(buttons.length),start=Math.floor(index/size)*size;
 const focused=[...buttons].includes(document.activeElement);
 buttons.forEach((b,i)=>{
  b.hidden=i<start||i>=start+size;
  b.setAttribute('aria-pressed',i===index);
 });
 if(buttons.length>size){
  root.querySelector('.pg-mag .pg-label').textContent='Slide magazine · '+pad(start+1)+'–'+pad(Math.min(start+size,buttons.length));
  if(focused)buttons[index].focus({preventScroll:true});
 }
 for(const selector of ['.pg-frame','.pg-caption','.pg-values']){
  root.querySelectorAll(selector).forEach((el,i)=>el.setAttribute('aria-hidden',i!==index));
 }
 root.querySelector('.pg-status').textContent=(index+1)+' / '+buttons.length+' — '+buttons[index].getAttribute('aria-label').slice(3);
}
export function connectProjector(root){
 const buttons=[...root.querySelectorAll('.pg-slide')],n=buttons.length;
 const slides=[...root.querySelectorAll('.pg-frame')];
 const gate=root.querySelector('.pg-gate');
 const alignment=root.querySelector('.pg-alignment');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 for(const chip of root.querySelectorAll('.pg-chip')){
  const readout=chip.closest('.pg-values').querySelector('.pg-readout');
  const original=readout.textContent;
  chip.onmouseenter=chip.onfocus=chip.onclick=()=>readout.textContent=chip.title;
  chip.onmouseleave=chip.onblur=()=>readout.textContent=original;
 }
 let current=0,target=0,running=false;
 function missing(img){
  img.hidden=true;
  if(img.classList.contains('pg-thumb'))return;
  img.removeAttribute('src');
  add(img.parentNode,'span','pg-missing','Image unavailable — '+img.alt);
 }
 for(const img of root.querySelectorAll('img')){
  if(img.complete&&!img.naturalWidth)missing(img);
  else img.addEventListener('error',()=>missing(img),{once:true});
 }
 async function go(index,dir=Math.sign(index-current)){
  target=(index+n)%n;
  if(running||target===current)return;
  if(motion.matches){select(root,current=target);return}
  running=true;
  gate.classList.add('pg-changing');
  const move=(from,to,duration)=>slides[current].animate(
   [from,to].map(y=>({transform:'translateY('+y*dir+'%)'})),
   {duration,easing:'ease-in-out',fill:'both'});
  const opacity=getComputedStyle(alignment).opacity;
  alignment.animate([{opacity:0},{opacity}],{duration:150});
  const exit=move(0,-105,150);
  await exit.finished;
  await new Promise(resolve=>setTimeout(resolve,100));
  select(root,current=target);
  exit.cancel();
  alignment.animate([{opacity},{opacity:0}],{duration:200});
  const enter=move(105,0,200);
  await enter.finished;
  enter.cancel();
  gate.classList.remove('pg-changing');
  running=false;
  if(current!==target)go(target);
 }
 buttons.forEach((b,i)=>b.onclick=()=>go(i));
 root.querySelector('.pg-next').onclick=()=>go(target+1,1);
 root.querySelector('.pg-prev').onclick=()=>go(target-1,-1);
 root.onkeydown=e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  const dir={ArrowRight:1,ArrowLeft:-1}[e.key];
  if(!dir)return;
  e.preventDefault();
  go(target+dir,dir);
  if(buttons.includes(e.target)||e.target.closest('.pg-chip'))buttons[target].focus({preventScroll:true});
 };
 let start;
 gate.onpointerdown=e=>{if(e.isPrimary)start=[e.clientX,e.clientY]};
 gate.onpointercancel=()=>{start=null};
 gate.onpointerup=e=>{
  if(!start||!e.isPrimary)return;
  const dx=start[0]-e.clientX,dy=start[1]-e.clientY;
  start=null;
  if(Math.abs(dx)>Math.max(32,Math.abs(dy)))go(target+Math.sign(dx),Math.sign(dx));
 };
}
