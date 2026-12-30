/* One behavior owner for the candidate shell. No production navigation hooks. */
function setupCompactCommander(nav){
 const links=[...nav.querySelectorAll(':scope > a')];
 const commands=links.map(link=>[link,link.querySelector('kbd').textContent]);
 const mobile=matchMedia('(max-width:768px)');
 const wide=matchMedia('(min-width:601px)');
 const primary=new Set(['F3','F6','F8']);
 const tablet=new Set(['F4','F9']);
 const toggle=document.createElement('button');
 toggle.type='button';
 toggle.className='commander-more';
 toggle.textContent='More';
 toggle.setAttribute('aria-controls','commander-extra');
 const panel=document.createElement('div');
 panel.className='commander-extra';
 panel.id='commander-extra';
 const setOpen=open=>{
  panel.hidden=!open;
  toggle.setAttribute('aria-expanded',String(open));
 };
 const layout=()=>{
  const focused=document.activeElement;
  setOpen(false);
  if(!mobile.matches){
   delete nav.dataset.compact;
   nav.replaceChildren(...links);
  }else{
   const direct=[],extra=[];
   for(const [link,key] of commands){
    (primary.has(key)||(wide.matches&&tablet.has(key))?direct:extra).push(link);
   }
   nav.dataset.compact=wide.matches?'wide':'narrow';
   panel.replaceChildren(...extra);
   nav.replaceChildren(...direct,toggle,panel);
  }
  if(links.includes(focused)){
   if(!panel.contains(focused))focused.focus({preventScroll:true});
   else toggle.focus({preventScroll:true});
  }else if(focused===toggle&&!mobile.matches){
   nav.querySelector('a').focus({preventScroll:true});
  }
 };
 toggle.addEventListener('click',()=>setOpen(panel.hidden));
 panel.addEventListener('click',event=>{
  if(event.target.closest('a')){
   toggle.focus({preventScroll:true});
   setOpen(false);
  }
 });
 document.addEventListener('pointerdown',event=>{
  if(!panel.hidden&&!nav.contains(event.target))setOpen(false);
 });
 nav.addEventListener('focusout',event=>{
  if(event.relatedTarget&&!nav.contains(event.relatedTarget))setOpen(false);
 });
 nav.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!panel.hidden){
   event.preventDefault();
   setOpen(false);
   toggle.focus({preventScroll:true});
  }
 });
 mobile.addEventListener('change',layout);
 wide.addEventListener('change',layout);
 layout();
}

export function setupNavigation(page){
 const commander=document.querySelector('.commander');
 if(page==='home'&&commander&&(document.body.dataset.publicPage==='home'||document.body.hasAttribute('data-clean-home'))){
  setupCompactCommander(commander);
 }
 const shell=document.querySelector('.shell');
 const readOutline=()=>document.querySelector('#content[data-study]')?[]:[...document.querySelectorAll('#outline nav a[href^="#"]')]
  .map(link=>({link,target:document.getElementById(decodeURIComponent(link.hash.slice(1)))})).filter(item=>item.target);
 let outline=readOutline();
 let frame=0;
 const select=()=>{
  frame=0;outline=readOutline();if(!outline.length)return;
  const edge=shell.getBoundingClientRect().height+48;
  let active=outline[0];
  for(const item of outline)if(item.target.getBoundingClientRect().top<=edge)active=item;
  const main=document.querySelector('main').getBoundingClientRect();
  if(main.bottom<=innerHeight-64){
   // A requested heading near the top can still be visible when scrolling reaches its limit.
   const anchor=page==='home'&&document.body.hasAttribute('data-home-art-direction')
    ?outline.find(item=>item.link.hash===location.hash)
    :null;
   const bounds=anchor?.target.getBoundingClientRect();
   active=bounds&&bounds.top<=edge+64&&bounds.bottom>edge?anchor:outline.at(-1);
  }
  for(const item of outline){if(item===active)item.link.setAttribute('aria-current','location');else item.link.removeAttribute('aria-current');}
  if(page==='home'){
   const draftPages={projects:'projects',tools:'tools','online-tools':'index',blog:'blog',overview:'home'};
   const isArtDirection=document.body.hasAttribute('data-home-art-direction');
   const matches=a=>a.hash==='#'+active.target.id||(isArtDirection&&!a.hash&&new URLSearchParams(a.search).get('page')===draftPages[active.target.id]);
   if(isArtDirection)for(const a of shell.querySelectorAll('nav a')){
    if(matches(a))a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
   }
   const matching=[...document.querySelectorAll('.commander a')].find(matches);
   const fallback=document.querySelector('.commander a[href="?page=home"],.commander a[href="?page=home&clean=1"],.commander a[href="/"]');
   for(const a of document.querySelectorAll('.commander a')){a.removeAttribute('aria-current');if(a===(matching||fallback))a.setAttribute('aria-current','location');}
  }
 };
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(select);};
 const measure=()=>{document.documentElement.style.setProperty('--anchor-offset',`${Math.ceil(shell.getBoundingClientRect().height)+16}px`);schedule();};
 new ResizeObserver(measure).observe(shell);
 // Content/media can resize after initial parsing; selection must not assume fixed heights.
 new ResizeObserver(schedule).observe(document.querySelector('main'));
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',measure,{passive:true});
 document.addEventListener('atlas:content-updated',schedule);
 document.querySelector('#outline nav')?.addEventListener('click',event=>{
  const link=event.target.closest('a[href^="#"]');if(!link)return;
  const target=document.getElementById(decodeURIComponent(link.hash.slice(1)));if(!target)return;
  if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
  event.preventDefault();history.pushState(null,'',link.hash);
  if(!target.hasAttribute('tabindex'))target.tabIndex=-1;
  target.focus({preventScroll:true});target.scrollIntoView({block:'start'});schedule();
 });
 document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||event.target.closest('input,select,textarea,[contenteditable],dialog[open]'))return;
  const a=[...document.querySelectorAll('.commander a')].find(a=>a.querySelector('kbd').textContent===event.key);
  if(a){event.preventDefault();location.assign(a.href);}
 });
 measure();select();
}
