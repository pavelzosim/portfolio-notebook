import {projectAfterword} from './related-records.js?v=review-389';
import {projectCredits} from './project-credits.js';
import {renderFigures,connectFigures} from './project-figures.js?v=review-380';
import {renderProjectGalleries,connectProjector} from './projector.js?v=review-366';
import {setupMediaTabs} from './media-tabs.js?v=review-180';
// Opt-in project composition. Static HTML is kept on public hydration.
export async function renderStudy({record,layout,projects,escape,main,left,right,json,publicPage,previewStatic}){
 main.dataset.study=layout.study;
 // Keep the original link available if the embedded player cannot load.
 function fallback(video){
  if(video.nextElementSibling?.classList.contains('media-fallback'))return;
  const link=document.createElement('a');
  link.className='media-fallback';link.href=video.src;
  link.textContent=video.getAttribute('aria-label')+' — Playback unavailable. Open video';
  video.after(link);
 }
 main.addEventListener('error',e=>{if(e.target instanceof HTMLVideoElement)fallback(e.target)},true);
 main.querySelectorAll('video').forEach(v=>{if(v.error)fallback(v)});

 if(!publicPage){
  const sheet=document.createElement('link');
  sheet.rel='stylesheet';sheet.href=new URL('./first-woman.css?v=review-408',import.meta.url);
  await new Promise((resolve,reject)=>{
    sheet.onload=resolve;sheet.onerror=()=>reject(Error('Study stylesheet unavailable'));
    document.head.append(sheet);
  });
  let data;
  if(layout.composition==='registry'){
    const {composeStudy}=await import('./compose-study.js?v=review-411');
    data=composeStudy(record,await json('/content/projects/'+record.slug+'.json'),projects,escape);
  }else{
    data=await json('/content/projects/'+record.slug+'.json');
  }
  const sections=data.sections.map(section=>{
   if(!section.projectIds)return section;
   const records=section.projectIds.map(id=>projects.find(p=>p.id===id)).filter(p=>p&&p.id!==record.id);
   return records.length?projectAfterword(records,escape):section;
  }).filter(s=>s.body.some(html=>html.trim()));
  const chapters=sections.filter(s=>s.id!=='related-records');
  const related=sections.find(s=>s.id==='related-records');
  const block=({id,body,team})=>'<section class="document-section'+(layout.composition==='registry'&&['solutions','recognition'].includes(id)?' study-text':'')+'" id="'+escape(id)+'">' +body.join('\n')+projectCredits(team,escape)+'</section>';
  const pad=n=>String(n).padStart(2,'0');
  const label='COVER / '+pad(sections.length);
  const bar='<nav class="step67" aria-label="Article sections"><button aria-label="Previous section">←</button><output>'+label+'</output><button aria-label="Next section">→</button></nav>';
  const article=chapters.map((s,i)=>{
    const num=pad(i+1);
    const divider='<div class="article-section-divider" aria-hidden="true"><span>// '+num+'</span></div>';
    const end='<div class="atlas-eof-divider"><span class="atlas-eof-divider__line"></span><span class="atlas-eof-divider__meta">// END OF ARTICLE // EOF</span><span class="atlas-eof-divider__line"></span></div>';
    return block(s)+(i===chapters.length-1?end:divider);
  });
  main.innerHTML=data.titleBlock+'<div class="article-body project-body project-body--article-rhythm">'+article.join('')+'</div>'+(related?block(related):'')+'<div class="pages62">'+bar+'</div>';
  if(data.illustrations){
   const {renderDrawings}=await import('./project-drawings.js?v=review-389');
   renderDrawings(main,data.illustrations);
  }
  main.firstElementChild.id=data.coverAnchor;
  if(data.figures)renderFigures(main,{...data.figures,...data.motionFigures});
  renderProjectGalleries(main,data.galleries);
  const links=chapters.map(({id},i)=>{
    const title=document.getElementById(id).querySelector('h2');
    title.querySelector('b').textContent=pad(i+1);
    for(const mark of title.parentNode.querySelectorAll('.article-section-mark')){
      mark.textContent=mark.textContent.replace(/^\d+\./,pad(i+1)+'.');
    }
    return '<a href="#'+id+'">'+pad(i+1)+' '+escape(title.querySelector('span').textContent.trim())+'</a>';
  });
  left.innerHTML='<p class="rail-title">PROJECT.md</p><nav aria-label="Project sections"><a href="/projects/">← Projects index</a>'+links.join('')+'</nav><div id="count26"><span>SECTION</span><b>'+label+'</b></div>';
  right.classList.add('publication-rail');
  right.innerHTML=data.passport;
  if(previewStatic)return;
 }
 const tablet=matchMedia('(min-width:761px) and (max-width:1100px)');
 const mount=right.parentNode;
 function arrange(){(tablet.matches?left:mount).append(right)}
 tablet.addEventListener('change',arrange);arrange();
 main.querySelectorAll('[data-format=timeline]').forEach(connectTimeline);
 main.querySelectorAll('[data-flight]').forEach(flightDiagram);
 navigation(main,left);
 connectFigures(main);
 setupMediaTabs(main);
 main.querySelectorAll('[data-projector]').forEach(connectProjector);
 if(layout.study==='first-woman'){

  demonstrations();
  motionLoops(main);
 }
}

function demonstrations(){

const rad=Math.PI/180,ink='#303236';
for(const panel of document.querySelectorAll('#labA')){
 const canvas=panel.querySelector('canvas'),ctx=canvas.getContext('2d'),inputs=[...panel.querySelectorAll('input')];
 function draw(){
 const [angle,bands]=inputs.map((e,i)=>{const value=e.value+(i?'':'°');panel.querySelector('output[for="'+e.id+'"]').value=value;e.setAttribute('aria-valuetext',value);return +e.value});
 const a=angle*rad,si=Math.sin(a),co=Math.cos(a),W=Math.max(8,canvas.clientWidth),H=Math.max(8,canvas.clientHeight);
 if(canvas.width!==2*W||canvas.height!==2*H){canvas.width=W*2;canvas.height=H*2}
 ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,W,H);
 function dot(x,y,r,c,fill=false){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle=ctx.fillStyle=c;fill?ctx.fill():ctx.stroke()}

 const sample=t=>Math.min(bands-1,Math.floor(t*bands))/(bands-1);
 for(let k=0;k<2;k++){
 const x=W*(.25+.5*k),y=H/2,r=Math.floor(Math.min(H/2-1,W*.22)),N=r*4,img=ctx.createImageData(N,N);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
 const u=(i+.5)*2/N-1,v=(j+.5)*2/N-1,z=1-u*u-v*v;if(z<0)continue;
 let t=Math.max(0,(u*si-v*.55+Math.sqrt(z)*co)/Math.hypot(1,.55));if(k)t=sample(t);
 const p=(j*N+i)*4;img.data[p]=28+193*t;img.data[p+1]=49+181*t;img.data[p+2]=71+161*t;img.data[p+3]=255}
 ctx.putImageData(img,2*(x-r),2*(y-r));dot(x,y,r,ink)}
 let d='M4 79';for(let i=0;i<bands;i++)d+='V'+(79-75*i/(bands-1))+'H'+(4+202*(i+1)/bands);
 panel.querySelector('#steps63').setAttribute('d',d);
 panel.querySelectorAll('[data-band]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.band)===bands));
 }
 panel.querySelectorAll('[data-band]').forEach(b=>b.onclick=()=>{inputs[1].value=b.dataset.band;draw()});
 inputs.forEach(e=>e.oninput=draw);panel.querySelector('button:not([data-band])').onclick=()=>{inputs.forEach(e=>e.value=e.id==="bands53"?"4":e.defaultValue);draw()};
 new ResizeObserver(draw).observe(canvas);document.fonts.ready.then(draw);draw()
}

}
// Cover is outside the cycle. Keep explicit destinations even at a shared end stop.
function navigation(main,outline){
 const wide=matchMedia('(min-width:761px)');
 const shell=document.querySelector('.shell');
 const chapters=[...main.querySelectorAll('.document-section')];
 const pages=[main.firstElementChild,...chapters];
 const links=[...outline.querySelectorAll('a[href^="#"]')];
 const bar=main.querySelector('.pages62'),[prev,next]=bar.querySelectorAll('button');
 const rail=outline.querySelector('#count26 b'),output=bar.querySelector('output');
 const pad=n=>String(n).padStart(2,'0');
 const gate=document.createElement('div');
 gate.id='gate26';gate.setAttribute('aria-hidden','true');gate.innerHTML='<i></i>';document.body.append(gate);
 const scale=gate.firstChild;
 let current=0,pinned=null,frame;
 const root=()=>wide.matches?main:document.scrollingElement;
 const top=()=>wide.matches?main.getBoundingClientRect().top+main.clientTop:shell.getBoundingClientRect().bottom;
 function set(index){
  current=index;
  const label=(index?pad(index):'COVER')+' / '+pad(chapters.length);
  if(output.value!==label)output.value=label;
  if(rail.textContent!==label)rail.textContent=label;
  for(const a of links){
   if(a.hash==='#'+pages[index].id)a.setAttribute('aria-current','location');
   else a.removeAttribute('aria-current');
  }
 }
 function read(){
  frame=0;
  const scroller=root(),limit=scroller.scrollHeight-scroller.clientHeight;
  gate.style.setProperty('--read',100*scroller.scrollTop/Math.max(limit,1)+'%');
  if(pinned!==null)return;
  let i=0;
  chapters.forEach((s,k)=>{if(s.getBoundingClientRect().top<=top()+(wide.matches?65:35))i=k+1});
  if(limit>0&&scroller.scrollTop>=limit-2)i=chapters.length;
  set(i);
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(read)}
 function select(el){
  if(el.matches('.legacy-fragment, [hidden]'))el=el.parentElement;
  const chapter=el.closest('.document-section')||pages[0];
  pinned=el;
  set(pages.indexOf(chapter));
  const y=el===main||el===pages[0]?0:root().scrollTop+el.getBoundingClientRect().top-top();
  root().scrollTo({top:y,behavior:'instant'});
  schedule();
 }
 function follow(){
  let target;
  try{target=document.getElementById(decodeURIComponent(location.hash.slice(1)))}catch{return}
  if(!location.hash||target===main)select(pages[0]);
  else if(target&&main.contains(target))select(target);
 }
 function step(delta){
  const n=chapters.length;
  if(!n)return;
  const target=chapters[current?((current-1+delta+n)%n):(delta>0?0:n-1)];
  history.replaceState(history.state,'','#'+target.id);
  select(target);
 }
 prev.onclick=()=>step(-1);next.onclick=()=>step(1);
 outline.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');
  if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const target=document.getElementById(a.hash.slice(1));
  if(!target)return;
  e.preventDefault();e.stopPropagation();
  if(location.hash!==a.hash)history.pushState(null,'',a.hash);
  target.tabIndex=-1;target.focus({preventScroll:true});select(target);
 },true);
 function release(){pinned=null}
 for(const evt of ['wheel','touchstart','pointerdown'])addEventListener(evt,release,{passive:true,capture:true});
 addEventListener('keydown',e=>{
  if(['Tab','PageDown','PageUp','Home','End','ArrowDown','ArrowUp',' '].includes(e.key))release();
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('button,video,input,dialog,select,textarea,[contenteditable]'))return;
  if(!wide.matches||!['PageDown','PageUp','ArrowDown','ArrowUp'].includes(e.key))return;
  e.preventDefault();
  const dir=['PageDown','ArrowDown'].includes(e.key)?1:-1;
  const distances=pages.map(el=>(el.getBoundingClientRect().top-top())*dir).filter(d=>d>3);
  const distance=e.key.startsWith('Page')?Math.min(.9*main.clientHeight,...distances):48;
  main.scrollBy({top:dir*distance,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 });
 // Measure the *visible* port after the UA's own Tab scrolling, including both sticky bars.
 main.addEventListener('focusin',e=>{
  const el=e.target;
  if(!el.matches(':focus-visible')||el.closest('dialog')||el===main)return;
  requestAnimationFrame(()=>{
   if(document.activeElement!==el)return;
   const r=el.getBoundingClientRect(),inBar=bar.contains(el);
   const hi=top()+7,lo=Math.min(document.querySelector('.commander').getBoundingClientRect().top,
     inBar?innerHeight:bar.getBoundingClientRect().top,wide.matches?main.getBoundingClientRect().bottom:innerHeight)-7;
   const dy=r.bottom>lo?r.bottom-lo:r.top<hi?r.top-hi:0;
   if(dy&&!inBar)root().scrollBy({top:dy,behavior:'instant'});
   if(inBar&&r.bottom>lo&&!wide.matches)window.scrollBy({top:r.bottom-lo,behavior:'instant'});
  });
 });
 function seek(e){
  release();
  const bounds=scale.getBoundingClientRect();
  main.scrollTop=(e.clientY-bounds.top)/bounds.height*(main.scrollHeight-main.clientHeight);
 }
 scale.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  e.preventDefault();scale.setPointerCapture(e.pointerId);seek(e);
 };
 scale.onpointermove=e=>{if(scale.hasPointerCapture(e.pointerId))seek(e)};
 function fit(){
  const r=main.getBoundingClientRect();
  Object.assign(gate.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
  document.documentElement.style.setProperty('--study-bottom',Math.ceil(document.querySelector('.commander').getBoundingClientRect().height)+'px');
  if(pinned!==null)select(pinned);else schedule();
 }
 const resize=new ResizeObserver(fit);
 for(const el of [main,shell,document.querySelector('.commander'),...pages])resize.observe(el);
 main.addEventListener('scroll',schedule,{passive:true});addEventListener('scroll',schedule,{passive:true});
 addEventListener('resize',fit);addEventListener('hashchange',follow);addEventListener('popstate',follow);
 addEventListener('pageshow',e=>{if(e.persisted)follow()});
 if(location.hash)follow();else read();
}

function motionLoops(main){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const visible=new Set();
 let paused=false;
 const toggle=document.createElement('button');
 toggle.type='button';toggle.className='button button--quiet motion-toggle';
 const clips=[...main.querySelectorAll('.loops62 video')];
 function sync(){
  toggle.textContent=paused?'Resume loops':'Pause loops';
  toggle.hidden=reduced.matches;
  for(const v of clips){
   if(!visible.has(v)||document.hidden||paused||reduced.matches)v.pause();
   else v.play().catch(()=>{});
  }
 }
 toggle.onclick=()=>{paused=!paused;sync()};
 main.querySelector('.loops62 .archive-heading').append(toggle);
 const io=new IntersectionObserver(entries=>{
  for(const e of entries){
   if(e.isIntersecting){
    visible.add(e.target);
    if(reduced.matches)e.target.preload='auto';
   }else visible.delete(e.target);
  }
  sync();
 });
 for(const v of clips)io.observe(v);
 reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);sync();
}


// Enhance an illustration while preserving the original illustration without JS.
function connectTimeline(figure){
 const range=figure.querySelector('input'),output=figure.querySelector('output'),image=figure.querySelector('img');
 const ticks=[...figure.querySelectorAll('[data-group]')],buttons=[...figure.querySelectorAll('button')];
 const src=image.getAttribute('src'),example=Number(range.defaultValue),weather=ticks[example].dataset.group;
 function update(){
  const selected=range.valueAsNumber,group=ticks[selected].dataset.group,active=group===weather;
  const caption=buttons[group].textContent+(active?' → '+output.dataset.example:'');
  buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===Number(group))));
  ticks.forEach((tick,i)=>tick.classList.toggle('selected',i===selected));
  output.textContent=caption;
  range.setAttribute('aria-valuetext',(selected+1)+' / '+ticks.length+' · '+caption);
  const next=src+(active?'':'#overview');
  if(image.getAttribute('src')!==next)image.setAttribute('src',next);
  image.alt=active?'In Flight Icing panel linked to the aircraft wing':'Aircraft in side view';
 }
 buttons.forEach((button,i)=>button.onclick=()=>{
  range.value=String(i===Number(weather)?example:ticks.findIndex(t=>Number(t.dataset.group)===i));
  update();
 });
 range.oninput=update;update();
}

function flightDiagram(figure){
 const scene=figure.querySelector('.study-visual');
 scene.innerHTML=`<svg viewBox="0 0 600 360" role="img" aria-label="Takeoff, storm crossing, landing and taxi to the gate" stroke="#293f55" stroke-width="1.6" stroke-linejoin="round" fill="none">
 <defs>
  <pattern id="hatch-flight" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0V9" stroke-width="1.3"/></pattern>
  <path id="jet-shape" d="M36 0 Q32 -4 23 -4 H9 L-10 -31 H-15 L-6 -4 L-24 -2.8 L-31 -12 H-35 L-32 0 L-35 12 H-31 L-24 2.8 L-6 4 L-15 31 H-10 L9 4 H23 Q32 4 36 0Z"/>
  <path id="front-bank" d="M233 83L247 72L270 70L282 60L306 61L323 48L349 49L363 62L383 65L369 78L338 80L319 90L272 92Z"/>
 </defs>
 <g transform="matrix(1 -.29 .85 .32 144 320)">
  <path d="M10 -13V-32Q10 -47 26 -47H278Q294 -47 294 -32V-13M110 -47V-13M205 -47V-13" stroke="#718393" stroke-width="5"/>
  <path d="M38 -50V-109H214V-50Z" fill="#d5dce0"/>
  <path d="M0 -14H304V14H0Z" fill="#607489"/>
  <path d="M20 0H286" stroke="#fffaf0" stroke-dasharray="12 7" stroke-width="3"/>
  <path d="M6 -9H16M6 0H16M6 9H16M288 -9H298M288 0H298M288 9H298" stroke="#fffaf0" stroke-width="4"/>
  <path d="M53 -92V-74H203V-92Z" fill="#91a2b0"/>
  <path d="M53 -92H203V-74H53Z M65 -74V-57H76V-74M111 -74V-57H122V-74M157 -74V-57H168V-74" fill="#fffaf0" stroke-width="2.2"/>
 </g>
 <g transform="translate(40 15)" fill="#fffaf0">
  <path d="M78 260V244L228 200V216Z" fill="#9baebb"/>
  <path d="M78 244L61 238L211 194L228 200Z"/>
  <path d="M61 238V254L78 260V244Z" fill="url(#hatch-flight)"/>
  <path d="M82 250L224 208M82 255L224 213" stroke-width="1"/>
  <path d="M251 211V178H259V211L255 213Z"/>
  <path d="M245 173L248 183L255 186L263 183L266 173Z" fill="#647b90"/>
  <path d="M245 173L255 169L266 173L255 177Z M255 169V161"/>
 </g>
 <path class="arrival" stroke="none" d="M265 285L334 265Q351 260 336 254L319 248Q310 245 300 248Q279 254 294 264Q302 269 291 265L281 261"/>
 <path class="departure" stroke="none" d="M281 261L294 266Q301 269 285 270L261 271L122 301Q109 305 121 310L137 317Q144 320 155 317L265 285"/>
 <path class="track" d="M265 285L440 234C670 167 538 43 300 112S-40 373 144 320Z" stroke-dasharray="5 6"/>
 <path class="trail" stroke="#ad392b" stroke-width="2.4"/>
 <use href="#jet-shape" fill="#293f55" opacity=".17" stroke="none"/>
 <g class="weather"><g stroke-width="1.4">
  <path class="storm" d="M222 79L230 63L249 55L265 54L278 36L295 32L308 19L332 16L350 23L360 37L376 43L383 65L361 76L282 86Z" fill="#e1e6e8"/>
  <path d="M230 68L255 61L274 63L296 46L316 44L335 32L353 33M279 37L299 36L310 29" stroke="#788c9e"/>
  <path d="M248 77L218 128L318 132L360 72Z" stroke="none" fill="url(#hatch-flight)" opacity=".55"/>
 </g>
 <use href="#front-bank" fill="#b3c1cb" fill-opacity=".78"/>
 <use href="#front-bank" fill="url(#hatch-flight)" opacity=".68"/>
 </g><g class="aircraft" stroke-width="2.1">
  <use href="#jet-shape" fill="#fffaf0"/>
  <path d="M-9 -17H-2M-9 17H-2" stroke-width="5"/>
  <path d="M25 -3L28 0L25 3M-18 0H15"/>
  <path fill="#ad392b" d="M-32 0L-23 -2L-17 -11L-22 -12Z"/>
 </g>
 <path class="bolt" opacity="0" fill="#ad392b" stroke="none" d="M303 85L292 103H301L293 121L316 97H306L314 85Z"/>
</svg>`;
 const find=s=>scene.querySelector(s), track=find('.track'),trail=find('.trail');
 const smooth=x=>{const u=Math.min(1,Math.max(0,x));return u*u*(3-2*u)};
 const svg=find('svg'),weather=find('.weather'),mobileRoute=track.getAttribute('d');
 const caption=figure.querySelector('figcaption');
 caption.innerHTML='<span class="drawing-name"></span><span class="drawing-detail"></span>';
 const stages=['Taxi','Takeoff','Storm passage','Approach','Landing','Return to gate'];
 let length,offset,stage=-1;
 const point=t=>track.getPointAtLength(t*length);
 function layout(){
  const wide=scene.clientWidth/scene.clientHeight>1.9;
  offset=wide?170:0;
  svg.setAttribute('viewBox',wide?'46 -4 790 344':'0 0 600 360');
  weather.setAttribute('transform','translate('+offset+' 0)');
  bolt.setAttribute('transform','translate('+offset+' 0)');
  const route=wide?'M265 285L440 234C810 127 798 17 470 112S14 358 144 320Z':mobileRoute;
  track.setAttribute('d',route);trail.setAttribute('d',route);
  length=track.getTotalLength();
  draw(elapsed);
 }
 const shadow=find('svg>use'),plane=find('.aircraft'),bolt=find('.bolt');
 const storm=find('.storm'),bank=find('#front-bank');
 const taxi=selector=>{
  const path=find(selector),distance=path.getTotalLength();
  return t=>path.getPointAtLength(t*distance);
 };
 const arrival=taxi('.arrival'),departure=taxi('.departure');
 function draw(phase){
  const flying=phase<18000, arriving=phase<22000;
  const route=flying?point:arriving?arrival:departure;
  const t=flying?phase/18000:arriving?smooth((phase-18000)/3200):smooth((phase-22000)/6000);
  const p=route(t),a=route(t-.002),b=route(t+.002);
  const heading=Math.atan2((b.y-a.y)*2,b.x-a.x)*180/Math.PI;
  // Back away from the stand before turning onto the taxiway.
  const angle=arriving?heading:t<.12?heading+180*(1-smooth((t-.045)/.075)):heading;
  const h=flying?47*smooth((t-.07)/.19)*smooth((.92-t)/.19):0;
  const pose=' scale(1.22 .61) rotate('+angle+')';
  shadow.setAttribute('transform','translate('+p.x+' '+p.y+')'+pose);
  plane.setAttribute('transform','translate('+p.x+' '+(p.y-h)+')'+pose);
  trail.setAttribute('stroke-dasharray',length*t+' '+length);
  trail.setAttribute('opacity',flying?1-smooth((t-.9)/.1):0);
  const centre=new DOMPoint(p.x-offset,p.y-h);
  const inside=storm.isPointInFill(centre)||bank.isPointInFill(centre);
  bolt.setAttribute('opacity',inside?1:0);
  const next=!flying?(arriving?5:0):inside?2:t<.54?1:t<.83?3:4;
  if(stage!==next){
   stage=next;
   caption.firstElementChild.textContent='0'+(stage+1)+' / 06';
   caption.lastElementChild.textContent=stages[stage];
  }
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let visible=false,paused=reduced.matches,frame=0,last=0,elapsed=reduced.matches?4500:22000;
 function tick(now){
  if(!scene.isConnected)return;
  elapsed=(elapsed+Math.min(80,now-last))%28000;last=now;
  draw(elapsed);frame=requestAnimationFrame(tick);
 }
 function sync(){
  cancelAnimationFrame(frame);
  scene.setAttribute('aria-pressed',String(paused));
  if(visible&&!paused&&!document.hidden){last=performance.now();frame=requestAnimationFrame(tick)}
 }
 scene.setAttribute('role','button');scene.tabIndex=0;
 scene.setAttribute('aria-label','Pause flight animation');
 scene.onclick=()=>{paused=!paused;sync()};
 scene.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();scene.click()}};
 reduced.addEventListener('change',()=>{paused=reduced.matches;sync()});
 document.addEventListener('visibilitychange',sync);
 layout();
 new ResizeObserver(layout).observe(scene);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(scene);
}
