export function createDraftSeriesNavigation(record,records){
 if(record.state!=='draft'||!record.series)return null;
 const entries=records.filter(entry=>entry.state==='draft'&&entry.indexable===false&&entry.series?.slug===record.series.slug).sort((a,b)=>a.series.order-b.series.order);
 return createSeriesNavigation(record,entries,{draft:true});
}

export function createSeriesNavigation(record,entries,{draft=false}={}){
 const index=entries.findIndex(entry=>entry.id===record.id);if(index<0)return null;
 const element=(tag,className,text)=>{const node=document.createElement(tag);node.className=className;if(text!==undefined)node.textContent=text;return node;};
 const title=entry=>entry.title.replace(/^Technical Art Foundations · \d+: /,'');
 const href=entry=>'?page=article&slug='+encodeURIComponent(entry.slug)+(draft?'&draft=1':'');
 const nav=element('nav','atlas-series-nav');nav.setAttribute('aria-label',record.series.title+' reading order');
 const list=element('ul','atlas-series-nav__parts');
 for(const entry of entries){
  const current=entry.id===record.id,part=element('li','atlas-series-nav__part'+(current?' atlas-series-nav__part--current':'')),link=element('a','');link.href=href(entry);
  if(current)link.setAttribute('aria-current','page');
  link.append(element('span','atlas-series-nav__num',String(entry.series.order).padStart(2,'0')),element('span','atlas-series-nav__title',title(entry)),element('span','atlas-series-nav__status',current?'CURRENT':draft?'DRAFT':'LIVE'));
  part.append(link);list.append(part);
 }
 const adjacent=element('div','atlas-part-nav');
 for(const [entry,direction]of [[entries[index-1],'prev'],[entries[index+1],'next']]){
  if(!entry){adjacent.append(document.createElement('div'));continue;}
  const link=element('a','atlas-part-nav__btn atlas-part-nav__btn--'+direction);link.href=href(entry);
  link.append(element('span','atlas-part-nav__direction',direction==='prev'?'← PREVIOUS':'NEXT →'),element('span','atlas-part-nav__label',title(entry)),element('span','atlas-part-nav__sub',(draft?'DRAFT / ':'')+'PART '+String(entry.series.order).padStart(2,'0')));adjacent.append(link);
 }
 nav.append(list,adjacent);return nav;
}

const measuredSchematics = new WeakSet();

export function centerSchematic(svg){
 const content=svg.querySelector(':scope>[data-schematic-center]');
 if(!content)return;
 const bounds=content.getBBox(), box=svg.viewBox.baseVal;
 const offset=box.x+(box.width-bounds.width)/2-bounds.x;
 content.setAttribute('transform',`translate(${offset} 0)`);
}

export function setupArticleSchematics(root){
 const diagrams=[...root.querySelectorAll('.atlas-schematic__canvas>svg[viewBox],.atlas-uml-diag>svg[viewBox]')].filter(svg=>!measuredSchematics.has(svg));
 if(!diagrams.length)return;
 const resize=new ResizeObserver(entries=>{
  for(const {target:svg,contentRect:{width,height}} of entries){
   const box=svg.viewBox.baseVal;
   if(!width||!height||!box.width||!box.height)continue;
   const scale=Math.min(width/box.width,height/box.height);
   // Convert rendered CSS pixels to each SVG’s coordinate system.
   const body=svg.closest('.article-body') || root;
   const font=parseFloat(getComputedStyle(body).fontSize);
   const label=parseFloat(getComputedStyle(svg).getPropertyValue('--schematic-label-size'));
   svg.style.setProperty('--schematic-scale',Math.min(1,width/420,font/label)/scale);
   svg.dataset.schematicScale='';
   centerSchematic(svg);
  }
 });
 for(const svg of diagrams){
  measuredSchematics.add(svg);
  resize.observe(svg);
 }
}

export function setupArticleNavigation(root){
 setupArticleSchematics(root);
 const bodies=[...root.querySelectorAll('.article-body')];
 if(root.matches('.article-body'))bodies.unshift(root);
 for(const body of bodies){
  let section=0,subsection=0;
  for(const heading of body.querySelectorAll(':scope>h2,:scope>h3')){
   const major=heading.tagName==='H2';
   if(major){section++;subsection=0;}
   else if(!section)continue;
   const name=major?'article-section-mark':'article-subheading-mark';
   let marker=heading.querySelector(':scope>.'+name);
   if(!marker){
    marker=heading.ownerDocument.createElement('span');
    marker.className=name;
    marker.setAttribute('aria-hidden','true');
    heading.prepend(marker);
   }
   const number=String(section).padStart(2,'0');
   marker.textContent=(major?number:number+'.'+String(++subsection).padStart(2,'0'))+' ';
  }
 }
 root.querySelectorAll('.atlas-refs').forEach(frame=>{
  const list=frame.querySelector(':scope>.atlas-ref-list');if(!list)return;
  frame.classList.add('atlas-table-frame','atlas-table-frame--solid');
  if(!frame.querySelector(':scope>.atlas-table-header-solid')){const title=document.createElement('div');title.className='atlas-table-header-solid';title.textContent='[ REFERENCES // EXTERNAL SOURCES ]';frame.prepend(title);}
  const body=document.createElement('div');body.className='atlas-table-body';list.before(body);body.append(list);
 });
 root.querySelectorAll('.atlas-toc').forEach(toc=>{
  if(!toc.querySelector('.toc-title')){const title=document.createElement('p');title.className='toc-title';title.textContent='[ TABLE_OF_CONTENTS // NAVIGATION ]';toc.prepend(title);}
  if(toc.dataset.ready)return;toc.dataset.ready='true';
  toc.addEventListener('click',event=>{const link=event.target.closest('a');if(!link||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;const target=root.querySelector('#'+CSS.escape(link.hash.slice(1)));if(!target)return;event.preventDefault();history.pushState(null,'',link.hash);target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'start'});});
 });
 root.querySelectorAll('.atlas-ref-item').forEach(row=>{
  const link=row.querySelector('.atlas-ref-link');if(!link||link.classList.contains('atlas-ref-row-link'))return;
  const text=document.createElement('span');text.textContent=link.textContent;link.replaceWith(text);link.classList.add('atlas-ref-row-link');link.replaceChildren(...row.childNodes);row.append(link);
 });
}
