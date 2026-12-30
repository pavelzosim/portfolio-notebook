// Opt-in project composition. Static HTML is kept on public hydration.
export async function renderStudy({record,main,left,right,json,publicPage,previewStatic}){
 const data=publicPage?null:await json('/content/projects/'+record.slug+'.json');
 main.dataset.study='first-woman';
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
  sheet.rel='stylesheet';sheet.href=new URL('./first-woman.css',import.meta.url);
  await new Promise((resolve,reject)=>{
    sheet.onload=resolve;sheet.onerror=()=>reject(Error('Study stylesheet unavailable'));
    document.head.append(sheet);
  });
  const blocks=data.sections.map(({id,body,after})=>
    '<section class="document-section" id="'+id+'">'+body.join('\n')+'</section>'+(after||''));
  const related=blocks.pop();
  main.innerHTML=data.titleBlock+'<div class="article-body project-body project-body--article-rhythm">'+blocks.join('')+'</div>'+related+'<div class="pages62">'+data.bar+'</div>'+data.uiViewer;
  main.firstElementChild.id=data.coverAnchor;
  main.dataset.palettes=JSON.stringify(data.palettes);
  const links=data.sections.slice(0,-1).map(({id})=>{
    const title=document.getElementById(id).querySelector('h2');
    return '<a href="#'+id+'">'+title.textContent.slice(0,2)+' '+title.textContent.slice(2).trim()+'</a>';
  });
  left.innerHTML='<p class="rail-title">PROJECT.md</p><nav aria-label="Project sections"><a href="/projects/">← Projects index</a>'+links.join('')+'</nav><div id="count26"><span>SECTION</span><b>COVER / 08</b></div>';
  right.classList.add('publication-rail');
  right.innerHTML=data.passport;
  main.querySelector('.pages62').append(document.querySelector('.page-footer'));
  if(previewStatic)return;
 }
 const tablet=matchMedia('(min-width:761px) and (max-width:1100px)');
 const mount=right.parentNode;
 function arrange(){(tablet.matches?left:mount).append(right)}
 tablet.addEventListener('change',arrange);arrange();
 navigation(main,left);
 galleries(main,JSON.parse(main.dataset.palettes));
 artworkViewer();
 demonstrations();
 motionLoops(main);
}

function galleries(main,colors){
const dlg=document.createElement('dialog');dlg.id='zoom51';dlg.setAttribute('aria-label','Frame viewer');dlg.innerHTML='<img alt=""><div><span></span></div>';main.append(dlg);
const icons={prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',play:'M7 4l12 8-12 8z',pause:'M8 5v14m8-14v14',close:'M5 5l14 14M19 5L5 19'};
const icon=k=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
function add(parent,key,label,fn,cls='ctl51'){let b=document.createElement('button');b.type='button';b.className=cls;b.setAttribute('aria-label',label);b.title=label;b.innerHTML=icon(key);b.onclick=fn;parent.append(b);return b}
let current,halt=()=>{};
const bar=dlg.querySelector('div');
add(bar,'prev','Previous frame',()=>current(-1));add(bar,'next','Next frame',()=>current(1));add(bar,'close','Close',()=>dlg.close());
dlg.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();e.stopPropagation();current(e.key==='ArrowLeft'?-1:1)}};
let trigger;
dlg.onclose=()=>{current=null;if(trigger?.closest('.project-media'))trigger=trigger.closest('.project-slider').querySelector('.project-media:not([inert]) a');
 trigger?.focus({preventScroll:true})};
const pad=n=>String(n).padStart(2,'0');
let paletteStart=0;
document.querySelectorAll('#artwork .project-slider').forEach((s,k)=>{
 s.setAttribute('aria-label','Project images '+(k+1));
 const v=s.querySelector('.project-slider-viewport'),nav=s.querySelector('.project-slider-nav'),slides=[...s.querySelectorAll('.project-media')],n=slides.length;
 const tag=document.createElement('span'),film=document.createElement('div');tag.className='tag51';v.append(tag);film.className='film51';film.style.setProperty('--n',n);nav.before(film);
 let idx=0,timer;
 function stop(){clearInterval(timer);timer=null;play.innerHTML=icon('play');play.title='Play slideshow';play.setAttribute('aria-label',play.title)}

 const chips=s.closest('.layout49').querySelector('.colors49'),offset=paletteStart;
 paletteStart+=n;
 const track=s.querySelector('.project-slider-track'),meta=nav.querySelector('output');
 function change(i,manual=true){
  if(manual)halt();
  idx=(i+n)%n;
  const focused=slides.some(slide=>slide.contains(document.activeElement));
  const active=slides[idx];
  active.inert=false;
  active.setAttribute('aria-hidden','false');
  if(focused)active.querySelector('a').focus({preventScroll:true});
  v.scrollLeft=0;
  for(const slide of slides)if(slide!==active){
   slide.inert=true;slide.setAttribute('aria-hidden','true');
  }
  track.style.transform='translateX('+(-100*idx)+'%)';
  nav.querySelector('.project-slider-caption').textContent=active.dataset.caption;
  meta.textContent=(idx+1)+' / '+n;
  chips.replaceChildren(...colors[offset+idx].map(hex=>{
   const chip=document.createElement('span');chip.textContent=hex;chip.style.setProperty('--chip',hex);return chip;
  }));
  refresh();
 }
 function move(d){change(idx+d)}
 s.addEventListener('keydown',e=>{
  if(e.target.closest('dialog'))return;
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const target={ArrowLeft:idx-1,ArrowRight:idx+1,Home:0,End:n-1}[e.key];
  if(target!==undefined){e.preventDefault();e.stopPropagation();change(target)}
 });
 function refresh(){idx=slides.findIndex(a=>a.getAttribute('aria-hidden')==='false');if(idx<0)return;
 tag.textContent='FIG. '+pad(k+2)+'　'+pad(idx+1)+' / '+pad(n);
 thumbs.forEach((b,i)=>b.setAttribute('aria-current',i===idx));
 if(current===move){const img=dlg.querySelector('img');img.src=slides[idx].querySelector('img').src;img.alt=slides[idx].dataset.caption;bar.querySelector('span').textContent=pad(idx+1)+' / '+pad(n)+' — '+img.alt}}
 const thumbs=slides.map((a,i)=>{const b=document.createElement('button'),im=new Image();im.src=a.querySelector('img').src;im.alt='';b.type='button';b.title=a.dataset.caption;b.setAttribute('aria-label',pad(i+1)+' '+b.title);b.append(im,pad(i+1));film.append(b);b.onclick=()=>{change(i)};return b});
 add(v,'prev','Previous frame',()=>move(-1),'float51');add(v,'next','Next frame',()=>move(1),'float51 right51');
 function expand(){trigger=document.activeElement;halt();current=move;refresh();dlg.showModal()}
 add(v,'expand','Enlarge frame',expand,'float51 expand51');
 v.querySelectorAll('a').forEach(a=>a.onclick=e=>{if(!e.ctrlKey&&!e.metaKey){e.preventDefault();expand()}});
 nav.querySelectorAll('button').forEach(b=>b.remove());
 add(nav,'prev','Previous frame',()=>move(-1)).dataset.prev='';
 const play=add(nav,'play','Play slideshow',()=>{if(timer)return stop();halt();halt=stop;timer=setInterval(()=>change(idx+1,false),4000);play.innerHTML=icon('pause');play.title='Pause slideshow';play.setAttribute('aria-label',play.title)});
 add(nav,'next','Next frame',()=>move(1)).dataset.next='';
 let start,swiped=false;
 v.addEventListener('pointerdown',e=>{
  swiped=false;
  if(e.isPrimary&&e.pointerType!=='mouse')start=e.clientX;
 });
 v.addEventListener('pointerup',e=>{
  if(start!=null&&Math.abs(start-e.clientX)>42){
   swiped=true;move(start>e.clientX?1:-1);
  }
  start=null;
 });
 v.addEventListener('pointercancel',()=>start=null);
 v.addEventListener('click',e=>{if(swiped){e.preventDefault();swiped=false}},true);
 new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)stop()}).observe(s);
 change(0);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)halt()});
main.addEventListener('play',()=>halt(),true);
main.addEventListener('study:dialog',()=>halt());
}
function artworkViewer(){
const frames=[...document.querySelectorAll('#interfaces .frame52')],d=document.querySelector('#view52'),[prev,next,close]=d.querySelectorAll('button'),img=d.querySelector('img');let idx;
function show(n){idx=(n+frames.length)%frames.length;const f=frames[idx];img.src=f.firstChild.src;img.alt=f.firstChild.alt;d.querySelector('span').textContent=f.textContent;d.querySelector('a').href=f.href}
frames.forEach((f,n)=>f.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();show(n);d.dispatchEvent(new Event('study:dialog',{bubbles:true}));d.showModal()});
prev.onclick=()=>show(idx-1);next.onclick=()=>show(idx+1);close.onclick=()=>d.close();
d.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.stopPropagation();e.preventDefault();show(idx+(e.key==='ArrowRight'?1:-1))}}

}
function demonstrations(){

const rad=Math.PI/180,ink='#303236',red='#ad392b',blue='#285a9d',grey='#99948e';
for(const panel of document.querySelectorAll('.lab53')){
 const canvas=panel.querySelector('canvas'),ctx=canvas.getContext('2d'),inputs=[...panel.querySelectorAll('input')],shader=panel.id==='labA';
 function draw(){
 const [angle,bands]=inputs.map((e,i)=>{const value=e.value+(i?'':'°');panel.querySelector('output[for="'+e.id+'"]').value=value;e.setAttribute('aria-valuetext',value);return +e.value});
 const a=angle*rad,si=Math.sin(a),co=Math.cos(a),small=!shader&&canvas.clientWidth<440,W=shader?Math.max(280,Math.round(canvas.clientWidth)):small?360:720,H=shader?182:small?414:232;
 if(canvas.width!==2*W){canvas.width=W*2;canvas.height=H*2}
 ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,W,H);
 function line(x,y,u,v,c=grey,d=[]){ctx.strokeStyle=c;ctx.lineWidth=1;ctx.setLineDash(d);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();ctx.setLineDash([])}
 function text(s,x,y,c=ink,size=12){ctx.font=((size===11?10:12)*W/Math.max(1,canvas.clientWidth))+'px '+getComputedStyle(canvas).getPropertyValue("--font");ctx.fillStyle=c;ctx.textAlign='center';ctx.fillText(s,x,y)}
 function dot(x,y,r,c,fill=false){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle=ctx.fillStyle=c;fill?ctx.fill():ctx.stroke()}
 if(!shader)for(let x=12;x<W;x+=16)for(let y=12;y<H;y+=16){ctx.fillStyle='#bfb7ae';ctx.fillRect(x,y,1,1)}
 if(!shader&&small)line(8,200,352,200,'#c5bdb4');else if(!shader)line(264,14,264,H-14,'#c5bdb4');
 if(shader){
 const sample=t=>Math.min(bands-1,Math.floor(t*bands))/(bands-1);
 for(let k=0;k<2;k++){
 const x=small?90+180*k:W*(.25+.5*k),y=76,r=Math.min(65,Math.floor(W/5)),N=r*4,img=ctx.createImageData(N,N);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
 const u=(i+.5)*2/N-1,v=(j+.5)*2/N-1,z=1-u*u-v*v;if(z<0)continue;
 let t=Math.max(0,(u*si-v*.55+Math.sqrt(z)*co)/Math.hypot(1,.55));if(k)t=sample(t);
 const p=(j*N+i)*4;img.data[p]=28+193*t;img.data[p+1]=49+181*t;img.data[p+2]=71+161*t;img.data[p+3]=255}
 ctx.putImageData(img,2*(x-r),2*(y-r));dot(x,y,r,ink);text(k?'QUANTIZED':'CONTINUOUS',x,y+r+26)}
 let d='M4 79';for(let i=0;i<bands;i++)d+='V'+(79-75*i/(bands-1))+'H'+(4+202*(i+1)/bands);
 panel.querySelector('#steps63').setAttribute('d',d);
 panel.querySelectorAll('[data-band]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.band)===bands));
 }else{
 const x=small?180:132,y=small?98:112,r=small?63:76,cx=x+r*si,cy=y+r*co;
 dot(x,y,r,grey);line(x-r-12,y,x+r+12,y,grey,[3,4]);line(x,y-r-12,x,y+r+12,grey,[3,4]);line(x,y,cx,cy,blue,[4,3]);
 line(x-28,y,x+28,y,grey);line(x-27*co,y+27*si,x+27*co,y-27*si,red);dot(x,y,4,red,true);dot(cx,cy,6,blue,true);text('CAM',cx,cy+(co>0?16:-11),blue,11);
 const mid=small?180:490,base=small?320:130;
 text('CAMERA VIEW',mid,base-88);if(!small)text('WORLD SPACE',132,222);
 for(let k=0;k<2;k++){let xx=mid+(k?1:-1)*(small?83:105),ratio=k?1:co;
 line(xx,base-12,xx,base+30,ink);dot(xx,base+30,4,red,true);
 ctx.save();ctx.translate(xx,base-24);ctx.scale(Math.abs(ratio)<.012?.012:ratio,1);ctx.fillStyle=k?blue:ink;ctx.fillRect(-61,-18,122,36);text('01 / HABITAT',0,4,'white',12);ctx.restore();
 text(k?'BILLBOARD':'FIXED',xx,base+62,k?blue:ink)}
 }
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
  pinned=pages.indexOf(chapter);
  set(pinned);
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
  if(pinned!==null)select(pages[pinned]);else schedule();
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
 main.querySelector('.loops62').before(toggle);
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
