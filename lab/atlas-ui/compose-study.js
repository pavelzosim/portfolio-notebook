import {projectCredits} from './project-credits.js';
// Compose a registry-backed article using the B73 section and gallery contract.
import {mediaSlider} from './artwork-gallery.js';
import {videoFrame} from './video-frame.js';
import {projectAfterword,selectRelatedProjects} from './related-records.js?v=review-389';

export function composeStudy(record,article,projects,escape){
 const pad=n=>String(n).padStart(2,'0');
 const video=videoFrame({...record.video,src:article.openingVideo||record.video.src},escape,{id:'opening-video',hideCaption:true});
 const titleBlock=`<header class="document-head article-passport article-passport--publication">
  <div class="publication-band"><strong>PZ / ${escape(record.id)}</strong><span>${escape(record.client)}</span><span>${escape(record.status)}</span></div>
  <div class="plate" data-align="start"><div class="name"><h1 class="passport-heading">${escape(article.title||record.title)}<small>${escape(article.subtitle)}</small></h1>
   <div class="author34"><strong>${escape(article.author)}</strong><span>${escape(record.role)}</span></div></div>
   <div class="project-opening">${video}</div></div>
  <div class="brief34"><div><strong>Abstract</strong><p>${escape(article.abstract)}</p></div>
  <div class="spec40"><dl><dt>Platform</dt><dd>${escape(article.platform)}</dd>
  <dt>Technology</dt><dd>${escape(record.tools.join(' / '))}</dd><dt>Format</dt><dd>${escape(article.format)}</dd></dl></div></div>
 </header>`;
 const passport='<div class="meta-block"><p>[EXPERTISE]</p><dl class="stacked-facts">'+article.expertise.map(([key,value])=>
  `<dt>${escape(key)}</dt><dd>${escape(value)}</dd>`).join('')+'</dl></div>';
 function sightLines(target,cameras=[]){
  if(!target)return '';
  const [cx,cy]=target;
  const views=cameras.map(([x,y])=>{
   const angle=Math.atan2(cy-y,cx-x)*180/Math.PI;
   const length=Math.hypot(cy-y,cx-x);
   return `<g transform="translate(${x} ${y}) rotate(${angle})"><path d="M9 0H${length-4}" stroke-dasharray="3 2"/><path fill="currentColor" stroke="none" d="M-7 -4H3V4H-7ZM4 -2L8 -4V4L4 2Z"/></g>`;
  }).join('');
  return `<g color="#ad392b" stroke="currentColor" aria-hidden="true">
   ${views}
   <g transform="translate(${cx} ${cy})"><circle r="4"/><circle r="1.8" fill="currentColor" stroke="none"/><path d="M-7 0H-3M3 0H7M0 -7V-3M0 3V7"/></g>
  </g>`;
 }
 const illustrations={},figures={};
 function lineDrawing({label,path,axis,target,cameras,description,orbit}){return `<path d="${escape(path)}"/>${axis?'<path stroke-dasharray="5 3" d="'+escape(axis)+'"/>' :''}${orbit?'<path stroke="#ad392b" d="'+escape(orbit)+'"/>':''}${sightLines(target,cameras)}`}
 function splitStudy(id,part,visual,caption,heading,flight=false){
  const copy=[part.text,part.detail].filter(Boolean).flatMap(text=>text.split('\n\n')).map(text=>'<p>'+escape(text)+'</p>').join('');
  return `<div class="illustrated-intro" data-split="${flight?"wide":"narrow"}"><div class="intro-copy">${heading}${copy}</div><figure id="${escape(id)}" ${flight?'class="project-drawing" data-format="animated" data-flight="loop"':'class="project-drawing" data-format="timeline"'}><div class="study-visual${flight?' drawing-field':' timeline-panel'}">${visual}</div><figcaption>${caption}</figcaption></figure></div>`;
 }
 function gallery({group,start=0,count,width,height,captions,id,alias,drawing,legend,markers,example},part,heading){
  const items=record.mediaGalleries[group-1].media.slice(start,start+count)
    .map((m,i)=>({...m,caption:captions[i]||m.caption}));
  if(!items.length)return '';

  if(legend){
   const labels=legend.map(([colour,name],i)=>`<li><button type="button" style="--chip:${escape(colour)}" aria-pressed="${i===example.group}">${escape(name)}</button></li>`).join('');
   const ticks=markers.map(i=>`<i data-group="${i}" style="--chip:${escape(legend[i][0])}"></i>`).join('');
   return splitStudy(id,part,`<img src="${escape(drawing)}" alt="Aircraft in side view" width="560" height="236">
    <div class="timeline-track"><div aria-hidden="true">${ticks}</div><input type="range" min="0" max="${markers.length-1}" value="${example.marker}" aria-label="Flight timeline"></div>
    <ul aria-label="Technology groups">${labels}</ul>`,`<output data-example="${escape(example.title)}">${escape(legend[example.group][1])} → ${escape(example.title)}</output><a href="${escape(items[0].src)}">Original wireframe ↗</a>`,heading);

  }
  const media=items.length===1
   ? `<figure class="journal-figure"><img loading="lazy" width="${width}" height="${height}" src="${escape(drawing||items[0].src)}" alt="${escape(drawing?items[0].caption:items[0].alt)}"><figcaption>${escape(items[0].caption)}${drawing?` <a href="${escape(items[0].src)}">Original wireframe</a>`:""}</figcaption></figure>`
   : mediaSlider(items,escape,{linkImages:false});
  return `<div class="layout49" data-figure-only id="${escape(id)}">${alias?`<span class="legacy-fragment" id="tab-${escape(id)}" aria-hidden="true"></span>`:''}${media}</div>`;
 }
 const sections=article.chapters.map(({id,title,parts,team},i)=>{
  const number=pad(i+1);
  const body=[`<h2 class="index31"><b>${number}</b><span>${escape(title)}</span></h2>`];
  if(team?.length)body.push(projectCredits(team,escape));
  parts.forEach((part,j)=>{
   const heading=part.title?`<h3 id="${escape(part.id)}"><span class="article-section-mark">${number}.${pad(j+1)}</span> ${escape(part.title)}</h3>`:"";
   if(heading&&!part.sideFigure&&!part.diagram&&!part.gallery?.legend)body.push(heading);
   if(part.sideFigure){
    const {src,width,height,alt,label,caption}=part.sideFigure;
    body.push(`<div class="illustrated-intro"><div class="intro-copy">${heading}<p>${escape(part.text)}</p><p>${escape(part.detail)}</p><div class="nia57"><strong>${escape(label)}</strong> — ${escape(caption)}</div></div><figure class="study-media"><div class="study-visual"><img loading="lazy" src="${escape(src)}" width="${width}" height="${height}" alt="${escape(alt)}"></div></figure></div>`);
   }else if(!part.diagram&&!part.gallery?.legend)body.push(`<p>${escape(part.text)}</p>`);
   if(part.diagram){
    const {src,width,height,alt}=part.diagram;
    body.push(splitStudy('flight-route',part,`<img src="${escape(src)}" width="${width}" height="${height}" alt="${escape(alt)}">`,'Takeoff, storm passage, landing and return to the gate.',heading,true));
   }
   if(part.gallery)body.push(gallery(part.gallery,part,heading));
   if(part.detail&&!part.sideFigure&&!part.gallery?.legend)body.push('<p>'+escape(part.detail)+'</p>');
   for(const [key,value,illustration] of part.facts||[]){
    const index=Object.keys(illustrations).length;
    const ref=part.id+'-'+index;
    const [name,detail]=illustration.caption;
    illustrations[ref]={name,detail,view:'0 0 160 104',description:[illustration.label,illustration.description].filter(Boolean).join('. '),paths:lineDrawing(illustration)};
    body.push(`<div class="illustrated-intro" data-media="${index%2?'start':'end'}" data-split="${index%2?'narrow':'wide'}"><div class="intro-copy"><h4>${escape(key)}</h4><p>${escape(value)}</p></div><figure data-illustration="${escape(ref)}"></figure></div>`);
   }
   if(part.still){
    const {src,alt,title,label,caption,width=1920,height=1080}=part.still;
    const key='still-'+id+'-'+j;
    figures[key]={title:title||label||caption,items:[{src,alt,width,height}]};
    body.push(`<figure data-archive="${escape(key)}"></figure>`);
   }
   if(part.afterGallery)body.push('<p>'+escape(part.afterGallery)+'</p>');
  });
  const after=i===article.chapters.length-1
    ? '<div class="atlas-eof-divider"><span class="atlas-eof-divider__line"></span><span class="atlas-eof-divider__meta">// END OF ARTICLE // EOF</span><span class="atlas-eof-divider__line"></span></div>'
    : `<div class="article-section-divider" aria-hidden="true"><span>// ${number}</span></div>`;
  return {id,body,after};
 });
 const cards=selectRelatedProjects(record,projects.filter(p=>!article.excludeRelated.includes(p.id)));
 if(cards.length)sections.push(projectAfterword(cards,escape));
 return {illustrations,figures,titleBlock,passport,sections,coverAnchor:'cover',palettes:[]};
}
