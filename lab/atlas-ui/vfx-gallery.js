export function renderVfxGallery(vfx, records, posts){
 const grid=vfx.querySelector('.vfx-grid');
 const articles=new Map(posts.filter(post=>post.state==='published'&&post.indexable!==false).map(post=>[post.id,post]));
 const template=grid.querySelector('.vfx-loop');
 const ordered=records.filter(record=>record.state==='published').sort((a,b)=>
  Number(b.homepage.highlight)-Number(a.homepage.highlight)||a.homepage.rank-b.homepage.rank);
 const initialCount=ordered.filter(record=>record.homepage.highlight).length;
 const figures=ordered.map((record,index)=>{
  const figure=template.cloneNode(true);
  figure.hidden=index>=initialCount;
  const video=figure.querySelector('video');
  video.dataset.src=record.video;
  video.poster=record.poster;
  video.setAttribute('aria-label',record.description);
  figure.dataset.vfxRecord=record.id;
  const caption=figure.querySelector('figcaption');
  const stamp=caption.querySelector('span');
  const metadata=document.createElement('span');
  const category=document.createElement('span');
  metadata.className='vfx-record-meta';
  category.textContent=record.category;
  stamp.textContent=record.id;
  caption.prepend(metadata);
  metadata.append(category,stamp);
  caption.querySelector('strong').textContent=record.title;
  caption.querySelector('small').textContent=record.technologies.slice(0,record.homepage.technologyLimit).join(' · ');
  for(const id of record.relatedArticles){
   const post=articles.get(id);
   if(!post)continue;
   const href=window.atlasPostUrl(post);
   if(!href)continue;
   const link=document.createElement('a');
   link.className='vfx-breakdown';
   link.href=href;
   link.textContent='Technical breakdown →';
   link.setAttribute('aria-label','Technical breakdown: '+post.title);
   caption.append(link);
  }
  return figure;
 });
 grid.replaceChildren(...figures);
 return initialCount;
}

export function setupVfxGallery(vfx,{initialCount=8,collapsible=false}={}){
 if(!vfx||vfx.dataset.galleryReady)return;vfx.dataset.galleryReady='true';
 const loops=[...vfx.querySelectorAll('.vfx-loop')],button=vfx.querySelector('[data-vfx-more]'),count=vfx.querySelector('[data-vfx-count]');
 let expanded=false;
 const action=document.createElement('span');
 const inlineCount=document.createElement('span');
 const render=()=>{
  loops.forEach((loop,index)=>{loop.hidden=!expanded&&index>=initialCount;});
  const visibleCount=`${loops.filter(el=>!el.hidden).length} / ${loops.length}`;
  count.textContent=`${visibleCount} loops visible`;
  if(collapsible){
   action.textContent=expanded?'Show fewer works ↑':'Show all works ↓';
   inlineCount.textContent=visibleCount;
   button.setAttribute('aria-expanded',String(expanded));
  }
 };
 const visible=new Set();
 const sync=()=>{for(const loop of loops){const video=loop.querySelector('video');if(visible.has(video)&&!loop.hidden&&!document.hidden){if(!video.getAttribute('src'))video.src=video.dataset.src;video.play().catch(()=>{});}else video.pause();}};
 button.classList.add('button','button--quiet');
 if(collapsible){
  const grid=vfx.querySelector('.vfx-grid');
  grid.id='vfx-works';
  button.setAttribute('aria-controls',grid.id);
  button.hidden=loops.length<=initialCount;
  count.hidden=!button.hidden;
  inlineCount.className='vfx-toggle-count';
  button.replaceChildren(action,inlineCount);
 }
 button.addEventListener('click',()=>{
  expanded=!expanded;
  if(!collapsible)button.hidden=true;
  render();
  sync();
  if(collapsible&&!expanded)button.scrollIntoView({block:'nearest',behavior:'instant'});
 });
 const observer=new IntersectionObserver(entries=>{for(const {target,isIntersecting}of entries){if(isIntersecting)visible.add(target);else visible.delete(target);}sync();},{threshold:.15});
 loops.forEach(loop=>{
  for(const small of loop.querySelectorAll('figcaption small')){small.textContent=small.textContent.split('·').map(part=>part.trim()).filter(part=>!/(?:\b\d{1,2}:\d{2}\b|\.(?:mp4|mov|avi|webm)\b)/i.test(part)).join(' · ');if(!small.textContent)small.remove();}
  const video=loop.querySelector('video');video.controls=false;video.muted=true;video.defaultMuted=true;video.loop=true;video.playsInline=true;video.autoplay=true;video.preload='none';video.removeAttribute('role');video.removeAttribute('aria-pressed');video.removeAttribute('tabindex');
  video.addEventListener('play',()=>{if(document.hidden||!visible.has(video)||loop.hidden)video.pause();});observer.observe(video);
 });document.addEventListener('visibilitychange',sync);render();
}
