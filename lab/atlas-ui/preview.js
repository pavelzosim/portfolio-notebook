import {setupMemoryWorkspace} from './memory-workspace.js?v=review-200';
import {setupFlowPanel} from './flow-panel.js';
import {setupSDFPanel} from './sdf-panel.js';
import {setupMaterialPanel} from './material-panel.js?v=review-193';
import {setupPackerPanel} from './packer-panel.js?v=review-187';
import {setupToolSidebar} from './tool-sidebar.js?v=review-191';
/* Canonical site composition shared by public output and the review harness. */
import {readSourceDocument} from './source-document.js?v=review-1';
const publicPage=document.body.dataset.publicPage;
const routeParams=new URLSearchParams(location.search);
if(!publicPage&&routeParams.get('page')==='mathLab'){
 const slugs={'#dot-product':'dot-product-for-lighting','#definite-integral':'definite-integral-with-riemann-sums'};
 routeParams.set('page','article');
 routeParams.set('slug',slugs[location.hash]||'sin-cos-tan');
 history.replaceState(null,'','?'+routeParams);
}
const routeSlug=document.body.dataset.slug||routeParams.get('slug');
import {setupNavigation} from './navigation.js?v=review-28';
import {setupHomeInteractions} from './home.js?v=review-199';
import {renderTools} from './tools.js?v=review-138';
import {renderBlog} from './blog.js?v=review-120';
import {disciplineTitles,editorialIndex,isPublished,publishedSeriesParts} from './editorial-index.js?v=3';
import {renderProject} from './project.js?v=review-181';
import {relatedRecords,selectRelatedArticles} from './related-records.js?v=review-195';
import {setupCompressorPanel} from './compressor-panel.js?v=review-126';
import {setupNoisePanel,setupNoisePresets} from './noise-panel.js?v=review-131';
import {createControlDisclosure} from './control-disclosure.js?v=review-84';
import {setupShelfCarousels} from './shelf-carousel.js?v=review-186';
import {applyShadedHighlight,renderRecordPreviews} from './record-preview.js?v=review-188';
import {setupProductLists} from './product-list.js?v=review-108';
import {setupToolCatalog,toolRoutes} from './tool-catalog.js?v=review-403';
import {renderProjectCards} from './project-card.js?v=review-114';
import {createShareSection} from './share-controls.js?v=review-119';
import {createToolFeedback} from './tool-feedback.js?v=review-128';
import {setupArticleNavigation,createDraftSeriesNavigation,createSeriesNavigation} from './article-navigation.js?v=review-313';
import {renderArticlePassport} from './article-passport.js?v=review-166';
import {completeStyleGuide} from './style-guide.js?v=review-299';
import {createSiteRoutes} from './site-routes.js?v=review-198';
import {adaptArticle,extractArticleBody,enhanceArticle} from './article-adapter.js?v=review-272';
import {renderSiteReview} from './site-review.js?v=review-145';
let site;
async function review(){renderSiteReview({main,left,right,site,heading,section,escape});}
async function notfound(){location.replace('/404.html');}

const pages={home:'/',index:'/online-tools/',tools:'/tools/',projects:'/projects/',blog:'/blog/',article:'/content/posts/atlas-html/procedural-travel-resolution.html',project:'/projects/nasa-first-woman/',tool:'/online-tools/sprite-sheet-assembly/',compressor:'/online-tools/image-compressor/',noise:'/online-tools/noise-generator/',packer:'/online-tools/pbr-channel-packer/',material:'/online-tools/normal-map-generator/',sdf:'/online-tools/sdf-texture-generator/',flow:'/online-tools/flow-map-generator/',memory:'/online-tools/shader-memory-layout/',components:'/blog/style-guide/',privacy:'/privacy/',legal:'/legal/',notfound:'/404.html',review:'/'};
const page=publicPage||(Object.hasOwn(pages,routeParams.get('page'))?routeParams.get('page'):'home');
const main=document.querySelector('#content'),left=document.querySelector('#outline'),right=document.querySelector('#passport');
const publicFallback=publicPage?main.innerHTML:null;
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get=async url=>{const response=await fetch(new URL(url,import.meta.url),{cache:'no-store'});if(!response.ok)throw Error(`${url}: ${response.status}`);return response;};
const doc=readSourceDocument;
const json=async url=>(await get(url)).json();
const heading=(title,context,summary)=>`<header class="document-head"><p class="breadcrumb">${escape(context)}</p><h1>${escape(title)}</h1>${summary?`<p>${escape(summary)}</p>`:''}</header>`;
const section=(id,title,html)=>`<section class="document-section" id="${id}"><header class="section-label"><span>§</span><h2>${escape(title)}</h2></header>${html}</section>`;
const facts=(label,entries)=>`<div class="meta-block"><p>${escape(label)}</p><dl>${entries.map(([k,v])=>`<dt>${escape(k)}</dt><dd>${escape(v)}</dd>`).join('')}</dl></div>`;
const outline=(label,entries,start=0)=>{left.innerHTML=`<p class="rail-title">${escape(label)}</p><nav>${entries.map(([href,title],i)=>`<a href="${href}">${String(i+start).padStart(2,'0')} ${escape(title.replace(/^\d+\s+/,''))}</a>`).join('')}</nav>`;};
const loadScript=src=>new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=new URL(src,import.meta.url).href;el.onload=resolve;el.onerror=()=>reject(Error('Script unavailable: '+src));document.head.append(el);});
function loadTechnicalPlateStyles(){
 if(document.querySelector('[data-technical-plate-styles]'))return;
 const sheet=document.createElement('link');
 sheet.dataset.technicalPlateStyles='';
 sheet.rel='stylesheet';
 sheet.href=new URL('./technical-plate.css?v=review-403',import.meta.url);
 document.head.append(sheet);
}
function clean(element){element.querySelectorAll('script,style,link').forEach(e=>e.remove());element.querySelectorAll('[style]').forEach(e=>e.removeAttribute('style'));return element;}
function sourceRail(source){const rail=source.querySelector('.meta-rail');if(rail)right.replaceChildren(...clean(rail).childNodes);}
function localToolLinks(root){root.querySelectorAll('a[href="/online-tools/sprite-sheet-assembly/"]').forEach(a=>a.href='?page=tool');}
function shelves(options){return setupShelfCarousels(document,options);}
function renderHomeDraftProjects(section, records, {artDirection=false}={}){
 const projectYear = record => record.projectParticipationYear ?? Number(record.projectRelease?.date.slice(0,4) || 0);
 const contributions = {
  'PRJ-001': {
   lines: ['Art Direction · Technical Art', 'UI Design · Motion Graphics'],
   summary: 'Art direction, technical art, UI design and motion graphics for NASA’s interactive XR educational experience.',
  },
  'PRJ-002': {
   lines: ['Real-time VFX · Shader Development'],
   summary: 'Developed real-time visual effects and shaders for the immersive cinema experience.',
  },
  ...(artDirection?{'PRJ-003': {
   summary: 'Designed an interactive airport experience around a continuous flight cycle, coordinating dozens of aviation technologies through timed hotspots, camera navigation and timeline controls.',
  }}:{}),
  'PRJ-004': {
   lines: ['Technical Art · UI Design', 'Motion Graphics · VFX'],
   summary: 'Contributed technical art, UI design, motion graphics and visual effects to the virtual factory experience.',
  },
  'PRJ-005': {
   lines: ['Real-time VFX · Unreal Engine 5'],
   summary: 'Created real-time visual effects in Unreal Engine 5 for the interactive Speed Zone experience.',
  },
 };
 const recognition = {
  'PRJ-001': ['Verified personal credit', 'Webby Winner · 2022', 'People’s Voice Winner · 2022'],
  'PRJ-002': ['Project nominations', 'Emmy Nominee · 2026', 'Webby Nominee · 2026'],
 };
 const setLines = (element, lines) => {
  element.replaceChildren();
  lines.forEach((line, index) => {
   if(index)element.append(document.createElement('br'));
   element.append(line);
  });
 };
 const updateRecognition = (element, id) => {
  if(!element)return;
  if(recognition[id]&&artDirection){
   const [scope,...awards]=recognition[id];
   element.replaceChildren(scope);
   for(const award of awards){
    const result=document.createElement('strong');
    result.textContent=award;
    element.append(document.createElement('br'),result);
   }
  }else if(recognition[id])setLines(element,recognition[id]);
  else if(id==='PRJ-004'||id==='PRJ-005')element.prepend('Project award · ');
 };
 const projectPath = record => '/projects/' + record.slug + '/';
 const byPath = new Map(records.map(record => [projectPath(record), record]));
 const highlights = section.querySelector('.highlight-strip');
 const cards = [...highlights.querySelectorAll('.highlight-card')];
 const selected = cards.filter(card => byPath.has(card.getAttribute('href'))).slice(0, 4);
 selected.forEach(card => {
  const {id} = byPath.get(card.getAttribute('href'));
  if(contributions[id]?.lines)setLines(card.querySelector('small'),contributions[id].lines);
  updateRecognition(card.querySelector('.highlight-award'),id);
 });
 if(artDirection){
  const airport = records.find(record => record.id === 'PRJ-003');
  const speedZoneIndex = selected.findIndex(card => byPath.get(card.getAttribute('href')).id === 'PRJ-005');
  if(airport?.image && speedZoneIndex !== -1){
   const card = selected[speedZoneIndex].cloneNode(true);
   card.href = projectPath(airport);
   const image = card.querySelector('img');
   image.src = airport.image;
   image.alt = '3D render of an aircraft taking off';
   card.querySelector('.highlight-kind').textContent = airport.metaType;
   card.querySelector('strong').textContent = airport.title;
   card.querySelector('small').textContent = airport.role;
   card.querySelector('.highlight-award')?.remove();
   selected[speedZoneIndex] = card;
  }
  const crop = {
   'PRJ-001':'50% 41%',
   'PRJ-002':'50% 63%',
   'PRJ-003':'75% 50%',
   'PRJ-004':'50% 47%',
  };
  for(const card of selected){
   const record=byPath.get(card.getAttribute('href'));
   const {id}=record;
   const award=card.querySelector('.highlight-award');
   card.dataset.projectHighlight='';
   if(crop[id])card.querySelector('img').style.objectPosition=crop[id];
   applyShadedHighlight(card,{date:projectYear(record),footer:award});
   if(award&&(id==='PRJ-004'||recognition[id])){
    const label=document.createElement('span');
    label.className='highlight-award-label';
    label.textContent=id==='PRJ-002'?'Project Nominations':'Project Awards';
    award.firstChild.replaceWith(label);
    if(id==='PRJ-004')label.after(document.createElement('br'));
   }
  }
 }
 highlights.replaceChildren(...selected);

 const index = section.querySelector('.project-records');
 const originalRows = new Map([...index.querySelectorAll('a[href]')].map(row => [row.getAttribute('href'), row]));
 const template = index.firstElementChild;
 const collator = new Intl.Collator('en');
 const yearOrder = (a,b) => projectYear(b)-projectYear(a);
 const ordered = [...records].sort((a,b) => (artDirection?yearOrder(a,b):0) || collator.compare(a.title,b.title) || collator.compare(a.id,b.id));
 const rows = ordered.slice(0, 5).map(record => {
  const path = projectPath(record);
  const original = originalRows.get(path);
  const row = (original || template).cloneNode(true);
  row.setAttribute('href', path);
  row.querySelector('.record-date').textContent = record.id;
  row.querySelector('.record-main strong').textContent = record.title;
  row.querySelector('.record-summary').textContent = contributions[record.id]?.summary || record.summary;
  if(artDirection){
   row.removeAttribute('role');
   row.dataset.projectId=record.id;
   const date=row.querySelector('.record-date');
   const discipline=row.querySelector('.record-state');
   const year=projectYear(record);
   date.textContent=year||'—';
   if(!year)date.setAttribute('aria-label','Project date unconfirmed');
   discipline.textContent=(record.disciplines||[]).map(id=>disciplineTitles[id]).filter(Boolean).join(' · ');
   row.querySelector('.highlight-award')?.remove();
   return row;
  }
  if(original)updateRecognition(row.querySelector('.highlight-award'),record.id);
  if(!original){
   row.querySelector('.record-state').textContent = record.metaType || record.type;
   row.querySelector('.highlight-award')?.remove();
   const awards = record.awards?.map(award => award.label).filter(Boolean).join(' · ');
   if(awards){
    const label = document.createElement('span');
    label.className = 'highlight-award';
    label.textContent = awards;
    row.querySelector('.record-main').append(label);
   }
  }
  return row;
 });
 index.replaceChildren(...rows);
 const sources = section.querySelector('.section-foot > span');
 if(artDirection){
  index.setAttribute('role','group');
  index.setAttribute('aria-label','Project records');
  const action=section.querySelector('.section-foot .atlas-btn');
  action.textContent='Browse all projects →';
  sources.remove();
  return;
 }
 const emmy = records.find(record => record.id === 'PRJ-002')?.awards?.find(award => award.url?.includes('televisionacademy.com'));
 for(const [label, url] of [
  ['NASA · verified Webby credit', records.find(record=>record.id==='PRJ-001')?.recognitionSources?.[0]?.url],
  ['Blumhouse · Television Academy', emmy?.url],
  ['Blumhouse · Webby nomination', records.find(record=>record.id==='PRJ-002')?.recognitionSources?.[0]?.url],
 ]){
  if(!url)continue;
  const link = document.createElement('a');
  link.href = url;
  link.textContent = label;
  sources.append(' · ', link);
 }
}

const homeEditorialSections = [
 {anchor:'notes', key:'rd', title:'Research & Development', nav:'R&D', highlights:['NOTE-018','RND-002','TOOL-005','TOOL-006'],
  description:'Experiments, production techniques and engineering decisions behind procedural systems, real-time graphics and technical art workflows.'},
 {anchor:'blog', key:'articles', title:'Technical Articles', nav:'Articles', highlights:['MATH-001','NOTE-001','REF-001','NOTE-016'],
  description:'Technical guides, interactive explanations and practical references covering mathematics, rendering, shaders and computer graphics.'},
];

function renderEditorialHome(records,{homeDraft}){
 const pageFooter=document.querySelector('.page-footer');
 if(homeDraft&&routeParams.get('clean')==='1')pageFooter?.querySelector('[data-review-footer-note]')?.remove();
 for(const item of homeEditorialSections){
  const section = main.querySelector('#'+item.anchor);
  section.querySelector('h2').textContent = item.title;
  section.querySelector('.section-label em').textContent = 'HIGHLIGHTS';
  const strip = section.querySelector('.highlight-strip');
  strip.setAttribute('aria-label', item.title+' highlights');
  const description = document.createElement('p');
  description.className = 'section-intro';
  description.textContent = item.description;
  strip.before(description);
  const highlights = item.highlights.map(id => records.find(record => record.id === id && isPublished(record))).filter(Boolean);
  renderRecordPreviews(strip,highlights,{limit:4,shaded:homeDraft,showKind:item.key==='articles'});
  section.querySelector('.section-split span').textContent = 'Latest · index';
  window.atlasRenderRecentList(section.querySelector('[data-home-recent],[data-blog-recent]'),editorialIndex(records,item.key),{preserveOrder:homeDraft});
  const footer = section.querySelector('.section-foot');
  footer.firstElementChild.textContent = item.title;
  const browse = footer.querySelector('a');
  browse.textContent = 'Browse all '+(item.key==='rd'?'R&D':'articles')+' →';
  browse.href = '?page=blog&section='+item.key;
  const footerLink=document.createElement('a');
  footerLink.href='#'+item.anchor;
  footerLink.textContent=item.nav;
  if(pageFooter&&!pageFooter.querySelector('a[href="'+footerLink.getAttribute('href')+'"]')){
   if(pageFooter.textContent.trim())pageFooter.append(' · ');
   pageFooter.append(footerLink);
  }
 }
}

function renderProceduralEnvironments(records,{homeDraft}){
 const discipline='procedural-environments';
 const section=main.querySelector('#environment');
 section.querySelector('h2').textContent=disciplineTitles[discipline];
 if(homeDraft)section.querySelector('.section-label em').textContent='HIGHLIGHTS';
 section.querySelector('.section-intro').textContent='Procedural world building, modular architecture, terrain generation and environment systems. From Houdini asset generation to runtime integration in Unreal Engine and Unity.';
 const strip=section.querySelector('[data-env-highlights]');
 const eligible=records.filter(record=>isPublished(record)&&record.disciplines?.includes(discipline));
 const highlights=['NOTE-019','NOTE-015','RND-004','CASE-001']
  .map(id=>eligible.find(record=>record.id===id)).filter(Boolean);
 renderRecordPreviews(strip,highlights,{limit:4,shaded:homeDraft});
 const index=document.createElement('div');
 index.className='home-records';
 index.setAttribute('role','list');
 index.setAttribute('aria-label','Latest procedural environment records');
 strip.after(index);
 window.atlasRenderRecentList(index,editorialIndex(records,null,{discipline}),{preserveOrder:homeDraft});
 const browse=section.querySelector('.section-foot a');
 browse.href='?page=blog&discipline='+discipline;
 browse.textContent='Browse all procedural environments →';
}

async function home(){
 const source=await doc('/');
 main.replaceChildren(...clean(source.querySelector('main')).childNodes);
 const homeDraft=publicPage==='home'||(!publicPage&&!routeParams.has('static'));
 if(homeDraft){
  document.body.dataset.homeArtDirection='';
  main.querySelector('#notes').before(main.querySelector('#projects'));
 }
 if(homeDraft||!publicPage)renderHomeDraftProjects(main.querySelector('#projects'),site.projects,{artDirection:homeDraft});
 const overview=main.querySelector('#overview');
 overview?.classList.add('intro-profile');
 if((homeDraft||!publicPage)&&overview){
  overview.classList.add('overview-draft');
  overview.querySelector('.doc-flags')?.remove();
  overview.querySelector('.title-role').textContent='Technical Artist / Realtime\u00a0VFX';
  overview.querySelector('.tagline-mark').textContent='CODE × ART → AUTOMATE';
  if(homeDraft){
   overview.querySelector('.profile-row .hero-cta').textContent='Write a message →';
  }else{
   const [bio, projects] = overview.querySelectorAll('.hero-text .abstract');
   bio.textContent = 'I build procedural systems, real-time visual effects, shaders and production tools for games and immersive experiences.';
   projects.innerHTML = 'My work includes <a href="?page=project&slug=nasa-first-woman">NASA’s First Woman</a>, <a href="?page=project&slug=meta-blumhouse-xr-experience">Blumhouse Enhanced Cinema</a> with Nexus Studios, and <a href="?page=project&slug=deloitte-virtual-factory">Deloitte’s Virtual Factory</a>.';
   const video=overview.querySelector('.hero-video');
   const message=overview.querySelector('.profile-row .hero-cta');
   const cv=main.querySelector('#about a[download]');
   if(video&&message&&cv){
    const actions=document.createElement('div');
    actions.className='overview-actions';
    const download=cv.cloneNode(true);
    download.className='button button--outline';
    message.className='button';
    message.textContent='Write a message →';
    actions.append(download,message);
    video.append(actions);
   }
   const profileFacts = [
    ['Experience', '18+ yrs CG · 6+ yrs Real-time'],
    ['Core Tools', 'Houdini · Unreal Engine · Unity'],
    ['Location', 'Chișinău, Moldova'],
    ['Availability', 'Open to opportunities'],
   ];
   overview.querySelectorAll('.profile-facts > div').forEach((field, index) => {
    const [label, value] = profileFacts[index];
    field.querySelector('dt').textContent = label;
    const definition = field.querySelector('dd');
    const statusMarker = definition.querySelector('span');
    if (statusMarker) definition.replaceChildren(statusMarker, ' ' + value);
    else definition.textContent = value;
   });
  }
 }
 main.querySelectorAll('.doc-section,.doc-head').forEach(el=>{el.classList.remove('doc-section','doc-head');el.classList.add('document-section');});
 main.querySelectorAll('div.record-list').forEach(el=>{el.classList.remove('record-list');el.classList.add('home-records');});
 if(homeDraft)main.querySelector('#tools > details.home-store')?.remove();
 setupProductLists(main);
 const entries=[...source.querySelectorAll('.rail>ol a')].map(a=>{
  const href=a.getAttribute('href');
  const editorial=!publicPage&&homeEditorialSections.find(item=>'#'+item.anchor===href);
  return [href,editorial?editorial.nav:a.querySelector('b').textContent];
 });
 const homeLabels={overview:'Overview',projects:'Projects',notes:'R&D',environment:'Environments',vfx:'VFX',tools:'Tools & Assets','online-tools':'Online Tools',blog:'Articles',specialization:'Specialization',contacts:'Contacts'};
 const orderedEntries=homeDraft?[...main.querySelectorAll(':scope > section[id]')].map(section=>{
  const href='#'+section.id;
  return [href,homeLabels[section.id]||entries.find(entry=>entry[0]===href)?.[1]||section.id];
 }):entries;
 outline('CONTENTS.md',orderedEntries,1);
 const wire=source.querySelector('.wire-block');if(wire)left.prepend(clean(wire));
 const contacts=source.querySelector('.rail-links');if(contacts)left.append(clean(contacts));
 sourceRail(source);localToolLinks(main);localToolLinks(right);
 if(homeDraft){
  for(const nav of right.querySelectorAll(':is([data-gumroad-shelf],[data-online-tools-shelf]) .gumroad-shelf__nav')){
   nav.classList.add('browser-tools-pagination');
   nav.querySelectorAll('button').forEach(button=>button.classList.add('button'));
  }
 }
 const homeShelves=shelves({homeDraft});
 await loadScript('/scripts/post-registry.js?v=3');
 // Renderers contain content selection only; no legacy styles or shell handlers.
 const ready=type=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error(`${type}: registry render timed out`)),10000);document.addEventListener(type,()=>{clearTimeout(timer);resolve();},{once:true});});
 const rendered=Promise.all([ready('homepage:records-ready'),ready('tools:records-ready')]);
 await loadScript('/scripts/home-content.js?v=9');
 await loadScript('/scripts/tools-content.js?v=8');
 const registry=await window.atlasFetchRegistry('/content/posts/index.json');
 await rendered;
 if(homeDraft){
  const toolsSection=main.querySelector('#tools');
  toolsSection.querySelector('.section-label em').textContent='HIGHLIGHTS';
  const highlightedTools=new Map(registry.records.filter(record=>record.toolsHome?.highlight)
   .map(record=>[record.id,record]));
  toolsSection.querySelectorAll('[data-tools-highlights] .highlight-card').forEach(card=>{
   const dateTime=highlightedTools.get(card.dataset.postId)?.datePublished;
   applyShadedHighlight(card,{date:dateTime?.slice(0,7).replace('-','.'),dateTime});
   card.querySelector('.card-actions').classList.add('shaded-highlight-footer');
  });
  toolsSection.querySelector('.section-intro').textContent='Procedural tools, pipeline automation, and production-ready assets developed to streamline workflows across Houdini, game engines, and digital content creation.';
  toolsSection.querySelector('.section-split span').textContent='Tools & Assets Index';
  window.atlasRenderRecentList(toolsSection.querySelector('[data-tools-recent]'),
   editorialIndex(registry.records,'tools-assets'),{preserveOrder:true});
  toolsSection.querySelector('.section-foot a').textContent='Browse all Tools & Assets →';
 }
 if(homeDraft||!publicPage){
  renderEditorialHome(registry.records,{homeDraft});
  renderProceduralEnvironments(registry.records,{homeDraft});
 }
 else renderRecordPreviews(main.querySelector('[data-home-highlights]'),registry.records
  .filter(record=>record.homepage?.highlight).sort((a,b)=>(a.homepage.rank??0)-(b.homepage.rank??0)));
 if(publicPage==='home'||(homeDraft&&routeParams.get('clean')==='1'&&routeParams.get('geometry')==='1')){
  const {setupGeometryAtlas}=await import('./geometry-atlas/geometry-atlas.js?v=review-398');
  setupGeometryAtlas(left.querySelector('.wire-block'),left);
 }else await loadScript('./wireframe-shape.js?v=review-105');
 let vfxRecords;
 if(homeDraft){
  const vfx=main.querySelector('[data-vfx-section]');
  vfx.querySelector('h2').textContent='VFX, Shaders & Simulations';
  vfx.querySelector('.vfx-intro').textContent='A selection of visual effects, shader experiments, procedural animations and simulations, exploring both real-time and offline techniques.';
  const discipline='realtime-vfx';
  window.atlasRenderRecentList(vfx.querySelector('[data-vfx-recent]'),editorialIndex(registry.records,null,{discipline}),{preserveOrder:true});
  const browse=vfx.querySelector('.section-foot a');
  browse.href='?page=blog&discipline='+discipline;
  browse.textContent='Browse all VFX articles →';
  ({records:vfxRecords}=await json('/content/vfx/index.json'));
  for(const id of ['projects','notes','environment','vfx','tools','blog']){
   const section=main.querySelector('#'+id);
   const index=section.querySelector('.home-records');
   index.classList.add('home-section-index');
   index.setAttribute('role','group');
   for(const row of index.querySelectorAll(':scope > a')){
    row.removeAttribute('role');
    const kind=row.querySelector('.record-kind');
    if(kind)row.querySelector('.record-arrow').before(kind);
   }

   const footer=section.querySelector('.section-foot');
   footer.querySelector(':scope > span:not(.atlas-btn-shadow)')?.remove();
   footer.classList.add('home-browse-action');
  }
  main.querySelectorAll(':scope > section[id] > .section-label > span:first-child').forEach((label,index)=>{
   const heading=label.parentElement.querySelector('h2');
   label.className='section-number';
   label.textContent=String(index+2).padStart(2,'0')+'.';
   if(heading.closest('#projects'))heading.textContent='Selected Projects';
   heading.prepend(label,' ');
  });
 }
 if(homeDraft){
  const cv=main.querySelector('#specialization .author-record-line a[download]');
  const action=document.createElement('span');
  action.className='atlas-btn-shadow';
  cv.replaceWith(action);
  action.append(cv);

  const onlineTools=main.querySelector('#online-tools');
  const nav=onlineTools.querySelector('.browser-tools-nav');
  const footer=onlineTools.querySelector('.section-foot');
  const browse=footer.querySelector('a');
  const previous=nav.querySelector('[data-home-tools-prev]');
  const next=nav.querySelector('[data-home-tools-next]');
  const pagination=document.createElement('div');
  pagination.className='browser-tools-pagination';
  pagination.setAttribute('role','group');
  pagination.setAttribute('aria-label','Online Tools slides');
  previous.textContent='\u2190';
  next.textContent='\u2192';
  pagination.append(previous,nav.querySelector('[data-home-tools-count]'),next);
  browse.className='browser-tools-browse';
  browse.textContent='Browse Online Tools \u2192';
  nav.classList.add('browser-tools-nav--compact');
  nav.replaceChildren(pagination,browse);
  footer.remove();
 }
 await setupHomeInteractions(main,registry.records,{vfxRecords});
 if(homeDraft){
  await homeShelves;
  const mark='/public/media/online-tools/sprite-sheet-assembly-mark.svg';
  const art=new URL('./sprite-sheet-assembly-study.svg?v=2',import.meta.url).href;
  for(const image of document.querySelectorAll('#online-tools img[src="'+mark+'"],#passport [data-online-tools-shelf] img[src="'+mark+'"]')){
   image.src=art;
   image.alt='A stack of frames becomes a four by four atlas of expanding rings.';
   const label=image.closest('figure')?.querySelector('figcaption span');
   if(label)label.textContent='16 frames \u2192 4 \u00d7 4 grid';
  }
  if(publicPage==='home'||(!publicPage&&routeParams.get('clean')==='1'&&routeParams.get('plates')!=='0')){
   loadTechnicalPlateStyles();
   const {mountTechnicalPlates}=await import('./technical-plate-home.js?v=review-4');
   mountTechnicalPlates(main.querySelector('#online-tools'),right.querySelector('[data-online-tools-shelf]'));
  }
 }
 if(homeDraft){
  const search=overview.querySelector('#siteSearch');
  search.placeholder='Search projects, articles, tools…';
  search.setAttribute('aria-keyshortcuts','/');
  document.addEventListener('keydown',event=>{
   if(event.defaultPrevented||event.isComposing||event.ctrlKey||event.metaKey||event.altKey)return;
   if(event.key==='Escape'&&document.activeElement===search){
    event.preventDefault();
    search.value='';
    search.dispatchEvent(new Event('input',{bubbles:true}));
    search.blur();
   }else if(event.key==='/'&&!event.target.closest('input,textarea,select,[contenteditable],dialog[open]')){
    event.preventDefault();
    search.focus();
   }
  });
 }
}
async function index(){
 const [source,registry]=await Promise.all([doc(pages.index),json('/content/online-tools/index.json')]);
 const records=registry.records.filter(record=>record.state==='published'&&record.indexable!==false);
 main.replaceChildren(...clean(source.querySelector('main')).childNodes);
 const technicalPlates=publicPage==='index'||(!publicPage&&routeParams.get('plates')!=='0');
 if(technicalPlates)loadTechnicalPlateStyles();
 setupToolCatalog(main,records,{technicalPlates});
 localToolLinks(main);
 outline('ONLINE_TOOLS.md',[['?page=index','Index'],...records.map(record=>[`?page=${toolRoutes[record.slug]}`,record.title.replace(/ Tool$| for Technical Artists$/g,'')])]);
 const links=[...left.querySelectorAll('nav a')];records.forEach((record,i)=>{links[i+1].textContent=`${record.id.split('-').at(-1).replace(/^0/,'')} ${record.title.replace(/ Tool$| for Technical Artists$/g,'')}`;});
 const homeSource=await doc('/');
 const store=homeSource.querySelector('[data-gumroad-shelf]');
 if(!store)throw new Error('The approved Home Tool Store is unavailable.');
 right.replaceChildren(clean(store));
 right.querySelectorAll('.gumroad-shelf__action').forEach(a=>{a.classList.remove('atlas-btn--quiet');a.classList.add('button--outline');a.textContent='Buy →';});
 shelves();
 main.querySelector('.section-label em').textContent=`${String(records.length).padStart(2,'0')} LIVE TOOLS`;
 main.querySelector('.section-label h2').textContent='Browser tools';
}
async function articleRecord(){const original=site.records.find(r=>r.localPath===pages.article);const revision=(await json('./article-revisions.json'))[original.slug];return {record:{...original,...(revision?{summary:revision.summary,outlineStart:1}: {})},path:revision?.path||pages.article};}
async function article(){const {record,path}=await articleRecord(),source=await doc(path);main.innerHTML=heading(record.title,'blog / '+record.group,record.summary);const body=extractArticleBody(source);adaptArticle(body,escape,{record,groupAdjacentImages:record.slug==='technical-art-compute-shaders-in-unity-introduction'});main.append(body);
 if(body.querySelector('[data-math-controls]')){
  const {setupMathLab}=await import('./math-lab.js?v=review-296');
  setupMathLab(body,{interactive:!routeParams.has('static')});
 }
 if(body.querySelector('[data-coordinate-demo]')&&!routeParams.has('static')){
  const {setupCoordinateDiagrams}=await import('./coordinate-diagrams.js?v=review-14');
  setupCoordinateDiagrams(body);
 }
 const used=new Set();body.querySelectorAll('h2,h3,h4').forEach((h,i)=>{let id=h.id||'section-'+(i+1);while(used.has(id))id+='-'+(i+1);h.id=id;used.add(id);});const entries=[...body.querySelectorAll('h2[id]')].map(h=>['#'+h.id,h.textContent]);outline('ARTICLE.md',entries,1);if(!routeParams.has('static'))void enhanceArticle(source,body);}
async function project(){} // The shared registry renderer below owns all project pages.
async function restoreArticleElements(){
 const registry=await json('/content/posts/index.json');
 const {record}=await articleRecord();
 const related=registry.records.filter(r=>r.id!==record.id&&r.group===record.group&&r.state==='published'&&r.indexable!==false).sort((a,b)=>(Date.parse(b.siteDate||b.datePublished)||0)-(Date.parse(a.siteDate||a.datePublished)||0));
right.innerHTML=`<div class="meta-block article-related"><p>[RELATED / ${escape(record.group.toUpperCase())}]</p><ul>${related.map(r=>`<li><a href="${escape(r.localPath||r.publicUrl||r.sourceUrl)}">${escape(r.title)}</a></li>`).join('')}</ul></div>`;
 const homeSource=await doc('/'),store=homeSource.querySelector('[data-gumroad-shelf]'),online=homeSource.querySelector('[data-online-tools-shelf]');if(store){right.append(clean(store));right.querySelectorAll('.gumroad-shelf__action').forEach(a=>{a.classList.remove('atlas-btn--quiet');a.classList.add('button--outline');a.textContent='Buy →';});}if(online)right.append(clean(online));localToolLinks(right);shelves();
 const head=main.querySelector('.document-head');renderArticlePassport(head,record);
 const draftSeries=createDraftSeriesNavigation(record,site.records);
 if(draftSeries){const body=main.querySelector('.article-body'),eof=body.querySelector('.atlas-eof-divider');if(eof)eof.before(draftSeries);else body.append(draftSeries);}
 if(record.series)main.querySelectorAll('.atlas-series-nav__part').forEach(part=>{
  const order=Number(part.querySelector('.atlas-series-nav__num')?.textContent),entry=registry.records.find(candidate=>candidate.series?.slug===record.series.slug&&candidate.series.order===order&&candidate.state==='published'&&candidate.indexable!==false);
  if(!entry)return;
  const current=entry.id===record.id,status=part.querySelector('.atlas-series-nav__status');
  part.classList.toggle('atlas-series-nav__part--current',current);part.classList.remove('atlas-series-nav__part--soon');
  if(status){status.textContent=current?'CURRENT':'LIVE';status.className='atlas-series-nav__status';}
  if(!current&&!part.querySelector('a')){const link=document.createElement('a');link.href=entry.localPath;link.append(...part.childNodes);part.append(link);}
 });
 if(!publicPage&&isPublished(record)&&record.series){
  const body=main.querySelector('.article-body');
  const parts=publishedSeriesParts(record,registry.records);
  const existing=body.querySelector('.atlas-series-nav');
  const existingOrders=new Set([...existing?.querySelectorAll('.atlas-series-nav__num')||[]].map(node=>Number(node.textContent)));
  if(parts.length>1&&parts.some(part=>!existingOrders.has(part.series.order))){
   const nav=createSeriesNavigation(record,parts);
   if(existing)existing.replaceWith(nav);
   else if(body.querySelector('.atlas-eof-divider'))body.querySelector('.atlas-eof-divider').before(nav);
   else body.append(nav);
  }
 }
 if(record.state!=='draft')main.querySelector('.article-body').append(createShareSection(record.publicUrl||record.sourceUrl));
 const referenceSlugs=[...main.querySelectorAll('.atlas-ref-list a[href]')].map(a=>new URL(a.getAttribute('href'),location.href).pathname.split('/').filter(Boolean).at(-1));
 const suggestions=selectRelatedArticles(record,registry.records,referenceSlugs);
 if(suggestions.length)main.insertAdjacentHTML('beforeend',section('related-records','Related articles',relatedRecords(suggestions,escape,{prefix:'article-related'})));
 main.querySelectorAll('.media-caption a').forEach(a=>{if(a.textContent.trim()==='Watch on YouTube'){const after=a.nextSibling;if(after?.nodeType===Node.TEXT_NODE&&after.textContent.trim()==='.')after.remove();a.remove();}});
 main.querySelectorAll('.article-body>h2').forEach((h,index)=>{
  if(index){
   const previous=h.previousElementSibling;if(previous?.classList.contains('atlas-section-break'))previous.remove();
   const divider=document.createElement('div');divider.className='article-section-divider';divider.setAttribute('aria-hidden','true');divider.innerHTML=`<span>// ${String(index).padStart(2,'0')}</span>`;h.before(divider);
  }
 });
 const lastDivider=document.createElement('div');lastDivider.className='article-section-divider';lastDivider.setAttribute('aria-hidden','true');lastDivider.innerHTML=`<span>// ${String(main.querySelectorAll('.article-body>h2').length).padStart(2,'0')}</span>`;
 const endOfText=main.querySelector('.article-body>.atlas-table-frame:has(.atlas-ref-list)')||main.querySelector('.article-body>.atlas-eof-divider');
 if(endOfText)endOfText.before(lastDivider);
 main.querySelectorAll('.article-body>h4').forEach(h=>{
  const mark=document.createElement('span');mark.className='article-subheading-mark';mark.setAttribute('aria-hidden','true');mark.textContent='+ ';h.prepend(mark);
 });
 setupArticleNavigation(main);
}
async function toolOutline(){const {records}=await json('/content/online-tools/index.json');outline('ONLINE_TOOLS.md',[['?page=index','Index'],...records.filter(r=>r.state==='published'&&r.indexable!==false).map(r=>['?page='+toolRoutes[r.slug],r.title])]);}
async function material(){const source=await doc(pages.material);main.replaceChildren(...clean(source.querySelector('main')).childNodes);sourceRail(source);setupMaterialPanel(main);await toolOutline();}
async function packer(){const source=await doc(pages.packer);main.replaceChildren(...clean(source.querySelector('main')).childNodes);sourceRail(source);setupPackerPanel(main);await toolOutline();}
async function tool(){
 const source=await doc(pages.tool);
 const selector='link[href*="sprite-sheet-assembly/panel.css"]';
 if(!document.head.querySelector(selector))document.head.append(source.querySelector(selector).cloneNode(true));
 main.replaceChildren(source.querySelector('#ssa'));
 right.classList.add('meta-rail');
 right.replaceChildren(source.querySelector('#ssa-guide'));
 document.body.classList.add('online-tools-page');
 await toolOutline();
 await loadScript('/scripts/sprite-sheet-core.js?v=2');
 const {mountSpritePanel}=await import('/scripts/ssa-panel.js?v=review-203');
 mountSpritePanel();
}
async function legal(){
 const source=await doc(pages.legal),content=clean(source.querySelector('main'));
 const header=content.querySelector('header');
 main.innerHTML=heading(header.querySelector('h1').textContent,header.querySelector('.breadcrumb').textContent,header.lastElementChild.textContent);
 header.remove();
 const body=document.createElement('div');body.className='article-body';body.append(...content.childNodes);main.append(body);
 outline('CONTENTS',[...body.querySelectorAll('section[id]')].map(node=>['#'+node.id,node.querySelector('h2').textContent]),1);
 left.querySelector('nav').setAttribute('aria-label','Legal sections');
 right.remove();
}

async function privacy(){
 const source=await doc(pages.privacy),content=clean(source.querySelector('main'));const title=content.querySelector('h1')?.textContent||'Privacy';content.querySelector('h1')?.remove();main.innerHTML=heading(title,'site / privacy','');const body=document.createElement('div');body.className='article-body';body.append(...content.childNodes);main.append(body);outline('PRIVACY.md',[['?page=home','Home']]);right.replaceChildren();
}
async function compressor(){
 const source=await doc(pages.compressor);main.replaceChildren(...clean(source.querySelector('main')).childNodes);
 setupCompressorPanel(main);
 await toolOutline();sourceRail(source);
 renderToolInstructions(['Add up to 10 images.','Choose a preset or set format, quality and dimensions.','Process the batch.','Compare source and output; inspect channels and alpha.','Download the selected image or batch ZIP.']);
 main.querySelector('.tool-workflow')?.remove();main.querySelector('.tool-support')?.remove();
 await loadScript('/scripts/image-compressor-core.js?v=1');await loadScript('/scripts/image-compressor-tool.js?v=3');
}
async function memory(){const source=await doc(pages.memory);main.replaceChildren(...clean(source.querySelector('main')).childNodes);sourceRail(source);setupMemoryWorkspace(main);await toolOutline();}
async function flow(){const source=await doc(pages.flow);main.replaceChildren(...clean(source.querySelector('main')).childNodes);sourceRail(source);setupFlowPanel(main);await toolOutline();}
async function sdf(){const source=await doc(pages.sdf);main.replaceChildren(...clean(source.querySelector('main')).childNodes);sourceRail(source);setupSDFPanel(main);await toolOutline();}
async function noise(){
 const source=await doc(pages.noise);main.replaceChildren(...clean(source.querySelector('main')).childNodes);sourceRail(source);
 setupNoisePanel(main);
 renderToolInstructions(['Choose a surface preset.','Tune the structure and normal settings.','Generate the preview.','Inspect the texture on the sphere or tiled plane; adjust the light.','Choose a resolution and download a PNG or all maps as ZIP.']);
 const explanation=[...main.querySelectorAll('.tool-section>p')].find(p=>p.textContent.startsWith('Choose a preset, tune the structure,'));
 if(explanation)explanation.textContent=explanation.textContent.replace(/^Choose a preset, tune the structure, then inspect it on the sphere or tiled plane\.\s*/,'');
 await toolOutline();
 main.querySelectorAll('.noise-note').forEach(p=>{const note=document.createElement('aside');note.className='atlas-callout atlas-callout--note';p.before(note);note.append(p);});
 await loadScript('/scripts/noise-generator-core.js?v=2');setupNoisePresets(window.NoiseGeneratorCore,main);await loadScript('/scripts/image-compressor-core.js?v=1');await loadScript('/scripts/noise-material-preview.js?v=2');await loadScript('/scripts/noise-generator-tool.js?v=3');
}
function renderToolInstructions(steps){
 const help=document.createElement('div');help.className='meta-block tool-instructions';
 const heading=document.createElement('p');heading.textContent='[HOW TO USE]';const list=document.createElement('ol');
 for(const text of steps){const item=document.createElement('li');item.textContent=text;list.append(item);}help.append(heading,list);right.append(help);
}
async function toolAfterword(){
 setupToolSidebar(right);
 renderToolSupport();
 const records=(await json('/content/online-tools/index.json')).records.filter(r=>r.state==='published'&&r.indexable!==false),current=records.find(r=>r.slug===Object.keys(toolRoutes).find(slug=>toolRoutes[slug]===page));
 const number=current.id.split('-').at(-1);for(const label of main.querySelectorAll('.tool-titlebar>span:first-child,.document-head>.breadcrumb,.tool-meta'))label.textContent=label.textContent.replace(/TOOL\s*\/\s*\d+/,`TOOL / ${number}`);
 const url=encodeURIComponent(current.publicUrl),title=encodeURIComponent(current.title);
 main.insertAdjacentHTML('beforeend',section('share','Share',`<div class="article-share tool-share"><div class="article-share-header">[SHARE]</div><div class="article-share-body"><nav aria-label="Share tool"><a href="https://www.linkedin.com/sharing/share-offsite/?url=${url}" target="_blank" rel="noopener noreferrer">[linkedin]</a><a href="https://www.facebook.com/sharer/sharer.php?u=${url}" target="_blank" rel="noopener noreferrer">[facebook]</a><a href="https://twitter.com/intent/tweet?url=${url}&amp;text=${title}" target="_blank" rel="noopener noreferrer">[twitter]</a></nav></div></div>`));
 main.querySelector('#share>.section-label').remove();
 const feedback=createToolFeedback();feedback.id='tool-feedback';main.querySelector('#share').append(feedback);
 const others=records.filter(r=>r.id!==current.id);
 main.insertAdjacentHTML('beforeend',section('other-tools','Other online tools',relatedRecords(others,escape,{prefix:'tool-related'})));
}
function renderToolSupport(){
 right.querySelectorAll('.meta-block').forEach(block=>{if(block.querySelector('p')?.textContent.trim()==='[SUPPORT]')block.remove();});
 const support=document.createElement('div');support.className='meta-block tool-support-block';
 support.innerHTML='<p>[SUPPORT]</p><a class="button tool-support-button" href="https://www.buymeacoffee.com/pavel.zosim" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">☕</span> Buy me a coffee</a>';
 right.append(support);
}
async function tools(){
 const [registry,source]=await Promise.all([json('/content/posts/index.json'),doc('/')]);
 const store=source.querySelector('[data-gumroad-shelf]');right.replaceChildren(clean(store));
 right.querySelectorAll('.gumroad-shelf__action').forEach(a=>{a.classList.remove('atlas-btn--quiet');a.classList.add('button--outline');a.textContent='Buy →';});shelves();
 await renderTools({main,left,right,registry,escape,heading,editorial:!publicPage});
}
async function projects(){
 const [registry,source]=await Promise.all([json('/content/projects/index.json'),doc('/')]);
 const records=registry.projects;
 main.innerHTML=heading('Projects','projects / production records','Selected technical-art production records.')+section('project-directory','Selected projects','<div class="highlight-strip projects-directory"></div>');
 renderProjectCards(main.querySelector('.projects-directory'),records,{sourceHome:source});
 outline('PROJECTS.md',[['#project-directory','Index'],...records.map(r=>['#project-'+r.slug,r.title])]);
 right.replaceChildren(clean(source.querySelector('[data-gumroad-shelf]')),clean(source.querySelector('[data-online-tools-shelf]')));
 localToolLinks(right);
 right.querySelectorAll('.gumroad-shelf__action').forEach(a=>{a.classList.add('button--outline');a.textContent='Buy →';});shelves();
}
async function blog(){
 const [registry,source]=await Promise.all([json('/content/posts/index.json'),doc('/')]);
 right.replaceChildren(clean(source.querySelector('[data-gumroad-shelf]')),clean(source.querySelector('[data-online-tools-shelf]')));
 right.querySelectorAll('.gumroad-shelf__action').forEach(a=>{a.classList.remove('atlas-btn--quiet');a.classList.add('button--outline');a.textContent='Buy →';});localToolLinks(right);shelves();
 renderBlog({main,left,registry,escape,heading,
  editorialSection:routeParams.get('section'),
  discipline:routeParams.get('discipline')});
}
async function components(){
 await loadScript('/scripts/post-registry.js?v=2');
 const source=await doc('./components.html');main.replaceChildren(...source.querySelector('template').content.cloneNode(true).childNodes);
 outline('STYLE_GUIDE.md',[['#contract','Contract'],['#tokens','Tokens'],['#actions','Actions'],['#fields','Fields'],['#states','States'],['#density','Reading density'],['#panels','Settings panels'],['#extension','Extension & article patterns']]);
 const styles=getComputedStyle(document.documentElement),register=main.querySelector('#token-register');
 for(const name of ['paper','surface','ink','muted','blue','yellow','line','body','ui','meta','space-xs','space-sm','space-md','space-flow','space-group','space-section','left','right']){const term=document.createElement('dt'),value=document.createElement('dd');term.textContent=`--${name}`;value.textContent=styles.getPropertyValue(`--${name}`).trim();register.append(term,value);}
 const disclosure=createControlDisclosure('Settings');const sample=document.createElement('p');sample.textContent='Shared disclosure: keyboard accessible, with an explicit Collapse / Expand label.';disclosure.append(sample);main.querySelector('#disclosure-example').append(disclosure);
 main.querySelector('#article-patterns').innerHTML='<aside class="atlas-callout atlas-callout--note"><p>Article patterns are being migrated individually from the <a href="/blog/style-guide/">existing Style Guide</a>. Legacy markup is not imported into this catalogue.</p></aside>';
 right.innerHTML=facts('[CANON]',[['scope','Approved lab UI'],['buttons','32 px min'],['UI','12 px'],['body','14 px / 1.6'],['flow','16 / 22 / 32 px']]);
 const range=main.querySelector('#detail-range'),value=main.querySelector('#detail-value');range.addEventListener('input',()=>{value.value=range.value;});
 const form=main.querySelector('.control-form');form.addEventListener('submit',event=>event.preventDefault());form.addEventListener('input',()=>{main.querySelector('#demo-result').textContent=form.checkValidity()?'Ready. Settings are valid.':'Check the highlighted field.';});
 outline('STYLE_GUIDE.md',await completeStyleGuide(main),1);
}
try{
 if(!publicPage){
  for(const link of document.querySelectorAll('.shell nav a,.commander a')){
   const label=link.lastChild;
   if(label?.nodeType!==Node.TEXT_NODE)continue;
   const text=label.textContent.trim();
   if(page==='home'&&!routeParams.has('static')&&link.closest('.commander')){
    const destination=new URL(link.href);
    if(routeParams.get('clean')==='1'&&destination.searchParams.get('page')==='home'){
     destination.searchParams.set('clean','1');
     link.href=destination.search+destination.hash;
    }
    continue;
   }
   if(text==='Notes'||text==='Blog'){
    const rd=text==='Notes';
    label.textContent=(label.textContent.startsWith(' ')?' ':'')+(rd?'R&D':'Articles');
    if(!rd)link.href='?page=blog&section=articles';
    else if(routeParams.get('clean')==='1')link.href='?page=home&clean=1#notes';
   }
  }
 }
 if(!publicPage&&page==='home'){
  if(routeParams.get('clean')==='1')document.body.dataset.cleanHome='';
  if(routeParams.get('clean')==='1'&&routeParams.get('analytics-preview')==='1'){
   const sheet=document.createElement('link');
   sheet.rel='stylesheet';
   sheet.href='/styles/framework/11-atlas-consent.css?v=1';
   document.head.append(sheet);
   await loadScript('/scripts/analytics.js?v=3');
  }
  const status=document.querySelector('.system-status');
  if(status){
   const label=status.textContent.trim();
   const updateClock=()=>{
    const utcPlusThree=new Date(Date.now()+3*60*60*1000);
    status.textContent=label+' '+utcPlusThree.toISOString().slice(11,16);
   };
   updateClock();
   setInterval(updateClock,1000);
  }
 }
 document.body.dataset.template=page;document.querySelector('#original')?.setAttribute('href',pages[page]);
 site=await createSiteRoutes();
 const slug=routeSlug;
 if(page==='article'&&slug){const record=site.records.find(r=>r.slug===slug);if(!record)throw Error('Unknown article: '+slug);pages.article=record.localPath;}
 if(page==='project'&&slug)pages.project='/projects/'+slug+'/';
 document.querySelector('#original')?.setAttribute('href',pages[page]);
 if(page==='article'||page==='project'||page==='components'||page==='privacy'||page==='legal'||page==='notfound')document.body.dataset.detail='';
 document.querySelectorAll('.review-bar nav a').forEach(a=>{if(a.search===`?page=${page}`)a.setAttribute('aria-current','page');});
 document.querySelectorAll('[data-section]').forEach(a=>{if(a.dataset.section.split(' ').includes(page))a.setAttribute('aria-current','page');});
 await({home,index,tools,projects,blog,article,project,tool,compressor,noise,packer,material,sdf,flow,memory,components,privacy,legal,review,notfound}[page])();
 if(['compressor','noise','packer','material','sdf','flow','memory'].includes(page))await toolAfterword();
 if(page==='project'){
  const [projectData,postData,layouts]=await Promise.all([json('/content/projects/index.json'),json('/content/posts/index.json'),json('./project-layouts.json')]);
  const selectedSlug=routeSlug||'nasa-first-woman';const selected=projectData.projects.find(r=>r.slug===selectedSlug);if(!selected)throw Error('Unknown project: '+selectedSlug);
  const layout=layouts[selectedSlug];
  if(layout?.study==='nasa-first-woman' && selected.slug===layout.study){
   const {renderStudy}=await import('./first-woman.js?v=review-398');
   await renderStudy({record:selected,layout:{...layout,study:"first-woman"},projects:projectData.projects,escape,main,left,right,json,publicPage,previewStatic:routeParams.has('static')&&!publicPage});
  }else renderProject({record:selected,layout:layouts[selectedSlug]||{},projects:projectData.projects,posts:postData.records,main,left,right,escape,heading,section,facts});
 }
 if(page==='article')await restoreArticleElements();
 const current=left.querySelector(`a[href="?page=${page}"]`);if(current)current.setAttribute('aria-current','page');
 const commandPage=['tool','compressor','noise','packer','material','sdf','flow','memory'].includes(page)?'index':({article:'blog',project:'projects'}[page]||page);
 const release=await json('./tool-release.json');
 if(['tool','compressor','noise','packer','material','sdf','flow','memory'].includes(page)){
  const version=document.createElement('span');version.className='tool-version';version.textContent=`v${release.version}`;main.querySelector('.tool-titlebar')?.append(version);
 }
 main.querySelectorAll('.tool-related-card>img').forEach(img=>{const frame=document.createElement('span');frame.className='tool-related-preview';img.before(frame);frame.append(img);});
main.querySelectorAll('#other-tools .tool-related-card .eyebrow,a.tool-catalog-card>p:first-child').forEach(label=>label.append(` · v${label.closest('[data-tool-version]')?.dataset.toolVersion||release.version}`));
 const commandPath={home:'/',projects:'/projects/',tools:'/tools/',index:'/online-tools/',blog:'/blog/'}[commandPage];
 document.querySelectorAll('.commander a').forEach(a=>{a.removeAttribute('aria-current');if(!a.hash&&(new URLSearchParams(a.search).get('page')===commandPage||(publicPage&&a.pathname===commandPath)))a.setAttribute('aria-current','page');});
 main.querySelectorAll('[role="status"],#status,#noise-status').forEach(el=>el.classList.add('notice'));
 main.querySelectorAll('.browser-tools-nav button').forEach(el=>el.classList.add('button','button--quiet'));
 main.querySelectorAll('video').forEach(video=>{video.defaultMuted=true;video.muted=true;video.setAttribute('muted','');});
 site.observe(document.body);
 main.setAttribute('aria-busy','false');if(!publicPage)document.title=(main.querySelector('h1')?.textContent||'Atlas')+' — branch review';
 setupNavigation(page);
 if(publicPage)document.body.dataset.runtimeReady='true';
 if(location.hash&&!main.hasAttribute('data-study'))document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
}catch(error){if(publicPage){document.body.dataset.runtimeReady='error';main.innerHTML=publicFallback;main.prepend(Object.assign(document.createElement('p'),{className:'notice',textContent:'Interactive controls are unavailable. Reload this page to try again.'}));}else main.replaceChildren(Object.assign(document.createElement('p'),{className:'notice',textContent:`Preview could not load: ${error.message}`}));main.setAttribute('aria-busy','false');console.error(error);}
