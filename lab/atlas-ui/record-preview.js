const technologyNames = new Map([
 ['houdini','Houdini'],
 ['unreal','Unreal Engine'],
 ['unreal engine','Unreal Engine'],
 ['usd','USD'],
 ['unity','Unity'],
 ['vat','VAT'],
 ['hlsl','HLSL'],
 ['niagara','Niagara'],
]);

export function applyShadedHighlight(card,{date,dateTime,footer}={}){
 const image=card.querySelector('img');
 if(image){
  const media=document.createElement('span');
  media.className='shaded-highlight-media';
  image.replaceWith(media);
  media.append(image);
 }
 const meta=card.querySelector('.highlight-meta');
 const copy=document.createElement('span');
 copy.className='shaded-highlight-copy';
 card.dataset.shadedHighlight='';
 for(const child of [...meta.children])if(child!==footer)copy.append(child);
 const category=copy.querySelector('.highlight-kind');
 category.textContent=category.textContent.toUpperCase();
 if(date){
  const line=document.createElement('span');
  const stamp=document.createElement(dateTime?'time':'span');
  line.className='shaded-highlight-meta-line';
  stamp.className='highlight-kind';
  stamp.textContent=date;
  if(dateTime)stamp.dateTime=dateTime;
  category.replaceWith(line);
  line.append(category,stamp);
 }
 meta.prepend(copy);
 if(footer){
  footer.classList.add('shaded-highlight-footer');
  meta.append(footer);
 }
}

export function renderRecordPreviews(target,records,{limit=4,shaded=false,showKind=false}={}){
 target.replaceChildren();
 for(const record of records.filter(r=>r.image).slice(0,limit)){
  const card=document.createElement('a');card.className='highlight-card';card.href=record.localPath||record.publicUrl||record.sourceUrl;
  const image=document.createElement('img');image.src=record.image;image.alt=record.imageAlt||record.title;image.loading='lazy';
  const meta=document.createElement('span');meta.className='highlight-meta';
  const [title,subtitle]=shaded?record.title.split(/(?:: | — )(.+)/u):[record.title,record.tags.slice(0,3).join(' · ')];
  for(const [tag,cls,text] of [['span','highlight-kind',record.group.toUpperCase()],['strong','',title],['small','',subtitle]]){
   if(!text)continue;
   const node=document.createElement(tag);node.className=cls;node.textContent=text;meta.append(node);
  }
  card.append(image,meta);
  if(shaded){
   card.setAttribute('aria-label',record.title);
   const technologies=record.tags.map(tag=>technologyNames.get(tag.toLowerCase())).filter(Boolean);
   const footerLabels=[...new Set(technologies)];
   if(showKind&&record.kind)footerLabels.unshift(record.kind.toUpperCase());
   const footer=footerLabels.length?document.createElement('span'):null;
   if(footer){
    footer.className='highlight-technologies';
    footer.textContent=footerLabels.join(' · ');
   }
   const dateTime=record.datePublished;
   applyShadedHighlight(card,{date:dateTime?.slice(0,7).replace('-','.'),dateTime,footer});
  }
  target.append(card);
 }
}
