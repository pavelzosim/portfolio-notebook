import {toolRoutes} from './tool-catalog.js?v=review-195';
export async function setupOnlineToolCards(root,{limit=Infinity}={}){
 const sliders=[...root.querySelectorAll('[data-home-tools-slider]')];if(!sliders.length)return;
 const response=await fetch('/content/online-tools/index.json');if(!response.ok)throw Error('Online tool registry unavailable');const records=(await response.json()).records.filter(record=>record.state==='published'&&record.indexable!==false);
 for(const slider of sliders){const viewport=slider.querySelector('.browser-tools-viewport')||slider.querySelector('.browser-tool-feature')?.parentElement;if(!viewport)continue;const template=slider.querySelector('.browser-tool-feature');for(const record of records){const exists=[...slider.querySelectorAll('.browser-tool-link')].some(link=>{const u=new URL(link.getAttribute('href'),location.origin);return u.pathname.split('/').filter(Boolean).at(-1)===record.slug||u.searchParams.get('page')===toolRoutes[record.slug];});if(exists)continue;const card=template.cloneNode(true);card.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));card.hidden=true;const image=card.querySelector('img');image.src=record.image;image.alt=record.imageAlt;const link=card.querySelector('.browser-tool-link');link.href=record.publicUrl;link.textContent=record.title;card.querySelector('.browser-tool-copy>p:not(.browser-tool-state)').textContent=record.summary;const bar=card.querySelector('.browser-tool-bar');bar.children[0].textContent=record.id.replace('TOOL-','TOOL / ');const caption=card.querySelector('figcaption');if(caption){caption.children[0].textContent='Local processing';caption.children[1].textContent=record.exportLabel||'PNG export';}const steps=card.querySelector('.browser-tool-steps');steps.replaceChildren();for(const [i,text]of(record.steps||[]).entries()){const li=document.createElement('li'),num=document.createElement('b'),label=document.createElement('span');num.textContent=String(i+1).padStart(2,'0');label.textContent=text;li.append(num,label);steps.append(li);}viewport.append(card);}for(const card of [...slider.querySelectorAll('.browser-tool-feature')].slice(limit))card.remove();}
 for(const card of root.querySelectorAll('.browser-tool-feature')){card.querySelector('.browser-tool-bar > :nth-child(2)')?.remove();const state=card.querySelector('.browser-tool-state');if(state)state.textContent=state.textContent.replace('BROWSER TOOL','ONLINE TOOL');const link=card.querySelector('.browser-tool-link');if(!link)continue;const u=new URL(link.getAttribute('href'),location.origin),record=records.find(r=>u.pathname.split('/').filter(Boolean).at(-1)===r.slug||u.searchParams.get('page')===toolRoutes[r.slug]);if(record){
  const bar=card.querySelector('.browser-tool-bar');
  if(bar && record.slug==='sprite-sheet-assembly' && record.version){
   const badge=document.createElement('span');
   badge.textContent=' · v'+record.version;
   bar.append(badge);
  }
  const image=card.querySelector('img');image.src=record.image;image.alt=record.imageAlt;}}
 root.querySelectorAll('[data-home-tools-slider]').forEach(slider=>{
  if(slider.dataset.ready)return;slider.dataset.ready='true';
  const cards=[...slider.querySelectorAll('.browser-tool-feature')];let index=0;
  const render=()=>{cards.forEach((card,i)=>{card.hidden=i!==index;card.inert=i!==index;});const output=slider.querySelector('output');output.textContent=`${index+1} / ${cards.length}`;output.setAttribute('aria-live','polite');};
  for(const [selector,step]of [['[data-home-tools-prev]',-1],['[data-home-tools-next]',1]]){const button=slider.querySelector(selector);button.classList.add('button','button--quiet');button.addEventListener('click',()=>{index=(index+step+cards.length)%cards.length;render();});}
  render();
 });
}
