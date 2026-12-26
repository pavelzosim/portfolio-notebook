import {renderTechnicalPlate} from './technical-plate.js?v=review-4';
import {toolRoutes} from './tool-catalog.js';

const labSlugs=new Map(Object.entries(toolRoutes).map(([slug,page])=>[page,slug]));

export function mountTechnicalPlates(section,shelf){
 const slugFor=link=>{
  const url=new URL(link.href);
  return labSlugs.get(url.searchParams.get('page'))||url.pathname.split('/').filter(Boolean).at(-1);
 };
 const cards=[...section.querySelectorAll('.browser-tool-feature')];
 const illustrations=[];
 for(const card of cards){
  const image=card.querySelector('.browser-tool-preview img');
  const slug=slugFor(card.querySelector('.browser-tool-link'));
  const markup=renderTechnicalPlate(slug,'static');
  if(!markup)continue;
  image.insertAdjacentHTML('afterend',markup);
  const svg=image.nextElementSibling;
  svg.dataset.plateSlug=slug;
  illustrations.push(svg);
  image.remove();
 }
 for(const slide of shelf?.querySelectorAll('.gumroad-shelf__slide')??[]){
  const image=slide.querySelector('img');
  const markup=renderTechnicalPlate(slugFor(slide),'thumbnail');
  if(!markup)continue;
  image.insertAdjacentHTML('afterend',markup);
  image.remove();
 }
 if(!illustrations.length)return;

 const count=section.querySelector('[data-home-tools-count]');
 const scope=new AbortController();
 const listener={signal:scope.signal};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const intersecting=new Set();
 function refresh(){
  for(const svg of illustrations){
   const selected=!svg.closest('[hidden]');
   const animated=selected&&!reduced.matches;
   const running=animated&&!document.hidden&&intersecting.has(svg);
   svg.dataset.plateVariant=animated?'animated':'static';
   if(!animated)svg.removeAttribute('data-plate-started');
   else if(running)svg.setAttribute('data-plate-started','');
   svg.toggleAttribute('data-plate-running',running);
  }
 }
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(entry.isIntersecting&&entry.intersectionRatio>=.35)intersecting.add(entry.target);
   else intersecting.delete(entry.target);
  }
  refresh();
 },{threshold:.35});
 illustrations.forEach(svg=>observer.observe(svg));
 const selection=new MutationObserver(refresh);
 selection.observe(count,{childList:true});
 reduced.addEventListener('change',refresh,listener);
 document.addEventListener('visibilitychange',refresh,listener);
 window.addEventListener('pagehide',event=>{
  if(event.persisted)return;
  scope.abort();
  observer.disconnect();
  selection.disconnect();
 },listener);
 refresh();
}
