import {renderTechnicalPlate} from './technical-plate.js?v=review-4';

export const toolRoutes={'sprite-sheet-assembly':'tool','image-compressor':'compressor','noise-generator':'noise','pbr-channel-packer':'packer','normal-map-generator':'material','sdf-texture-generator':'sdf','flow-map-generator':'flow','shader-memory-layout':'memory'};
export function setupToolCatalog(root,records,{prefix='catalog',technicalPlates=false}={}){
 root.querySelectorAll('.tool-catalog-card[data-state=planned]').forEach(card=>card.remove());
 for(const record of records){if([...root.querySelectorAll('a.tool-catalog-card')].some(a=>new URL(a.getAttribute('href'),location.href).pathname.split('/').filter(Boolean).at(-1)===record.slug))continue;const card=document.createElement('a');card.className='tool-catalog-card';card.href=record.publicUrl;const label=document.createElement('p');label.textContent=record.id+' / '+(record.category||'TEXTURE PROCESSING');const title=document.createElement('h3');title.textContent=record.title;const text=document.createElement('p');text.className='tool-catalog-description';text.textContent=record.summary;const foot=document.createElement('div');foot.className='tool-catalog-foot';foot.innerHTML='<span>Local · Free</span><span class="tool-catalog-open">open →</span>';card.append(label,title,text,foot);root.querySelector('.tool-catalog-grid').append(card);}
 const cards=[...root.querySelectorAll('.tool-catalog-card')];
 if(cards.length!==records.length)throw Error('Catalog source and registry have different live-tool counts.');
 for(const card of cards){const url=new URL(card.getAttribute('href'),location.href),slug=url.pathname.split('/').filter(Boolean).at(-1);const record=records.find(r=>r.slug===slug);if(!record)throw Error('Catalog card is missing its registry record.');card.dataset.toolVersion=record.version||'';const title=card.querySelector('h3');const label=card.querySelector('p');if(label)label.textContent=label.textContent.replace(/TOOL-\d+/,record.id);renderCatalogDiagram(card,title,record,technicalPlates);title.id=`${prefix}-${slug}`;card.setAttribute('aria-labelledby',title.id);card.href=`?page=${toolRoutes[slug]}`;}
}

function renderCatalogDiagram(card,title,record,technicalPlates){
 const previous=card.querySelector('.tool-catalog-diagram');
 const markup=technicalPlates?renderTechnicalPlate(record.slug,'thumbnail'):'';
 if(markup){
  const position=previous||title;
  position.insertAdjacentHTML('beforebegin',markup);
  position.previousElementSibling.classList.add('tool-catalog-diagram');
  previous?.remove();
 }else if(record.image){
  const image=document.createElement('img');
  image.className='tool-catalog-diagram';
  image.src=record.image;
  image.alt=record.imageAlt||'';
  image.width=180;
  image.height=40;
  if(previous)previous.replaceWith(image);
  else title.before(image);
 }
}
