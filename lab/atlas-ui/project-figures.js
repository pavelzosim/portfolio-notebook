function add(parent,tag,cls,text){
 const el=document.createElement(tag);
 el.className=cls;
 if(text!==undefined)el.textContent=text;
 parent.append(el);
 return el;
}

export function renderFigures(root,records){
 for(const figure of root.querySelectorAll('figure[data-archive]')){
  const {items,title,media,captionStyle,columns=3}=records[figure.dataset.archive];
  figure.classList.add('archive-figure');
  const group=items.length>1;
  add(figure,'figcaption','archive-heading',title||items[0].title);
  const grid=group?add(figure,'div','archive-grid'):figure;
  if(group && media==='video')grid.dataset.media=media;
  if(group && captionStyle==='ruled')grid.dataset.captions='ruled';
  if(group)grid.dataset.columns=Math.min(5,Math.max(2,columns),items.length);
  for(const item of items){
   const cell=group?add(grid,'figure','archive-cell'):figure;
   const video=media==='video';
   const image=add(cell,video?'video':'img','archive-image');
   if(video){
    image.loop=image.playsInline=image.muted=image.defaultMuted=true;
    image.preload='none';
    image.setAttribute('aria-label',item.alt);
   }else{
    image.alt=item.alt;
    image.loading='lazy';
   }
   image.width=item.width;
   image.height=item.height;
   image.src=item.src;
   if(group){
    const caption=add(cell,'figcaption','archive-item');
    add(caption,'span','archive-index',String(item.number).padStart(2,'0'));
    if(item.title)add(caption,'span','',item.title);
   }
  }
 }
}

// Mark only corners shared by occupied cells above and below the row gap.
export function intersections(boxes,gap,rowGap=gap){
 const corners=new Map();
 for(const {left,right,top,bottom} of boxes){
  for(const x of [left-gap/2,right+gap/2]){
   for(const y of [top-rowGap/2,bottom+rowGap/2]){
    const key=Math.round(x)+','+Math.round(y);
    const point=corners.get(key)||{x,y,above:false,below:false};
    if(y<top)point.below=true;
    else point.above=true;
    corners.set(key,point);
   }
  }
 }
 return [...corners.values()].filter(p=>p.above&&p.below);
}

export function connectFigures(root){
 for(const grid of root.querySelectorAll('.archive-grid')){
  const cells=[...grid.querySelectorAll('.archive-cell')];
  const marks=add(grid,'div','archive-marks');
  marks.setAttribute('aria-hidden','true');
  const observer=new ResizeObserver(()=>{
   const origin=grid.getBoundingClientRect();
   const boxes=cells.map(cell=>{
    const r=cell.getBoundingClientRect();
    return {left:r.left-origin.left,right:r.right-origin.left,top:r.top-origin.top,bottom:r.bottom-origin.top};
   });
   marks.replaceChildren();
   if(!origin.width)return;
   const style=getComputedStyle(grid);
   for(const {x,y} of intersections(boxes,parseFloat(style.columnGap),parseFloat(style.rowGap))){
    const mark=add(marks,'span','archive-cross');
    mark.style.left=x+'px';
    mark.style.top=y+'px';
   }
  });
  cells.forEach(cell=>observer.observe(cell));
  observer.observe(grid);
 }
 for(const img of root.querySelectorAll('img.archive-image')){
  const fallback=()=>{
   const message=document.createElement('span');
   message.className='archive-missing';
   message.style.aspectRatio=img.getAttribute('width')+' / '+img.getAttribute('height');
   message.textContent='Image unavailable';
   message.setAttribute('role','img');
   message.setAttribute('aria-label','Image unavailable — '+img.alt);
   img.replaceWith(message);
  };
  if(img.complete&&!img.naturalWidth)fallback();
  else img.addEventListener('error',fallback,{once:true});
 }
}
