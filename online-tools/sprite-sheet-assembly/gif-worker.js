'use strict';

// GIF89a. Palette index 0 is transparent. A stationary, ordered mask represents
// fractional opacity without random shimmer or baking the preview mat into the file.
const coverage=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function indexedFrame(rgba,w) {
  const indexed=new Uint8Array(rgba.length/4);
  const palette=new Uint8Array(768);
  const exact=new Map();
  let quantize=false;
  for(let k=0,i=0;i<rgba.length;k++,i+=4) {
    const alpha=rgba[i+3];
    if(!alpha || (alpha<255 && alpha<=16*coverage[(k%w&3)+((Math.floor(k/w)&3)<<2)]+7))continue;
    if(quantize){indexed[k]=1;continue}
    const rgb=(rgba[i]<<16)|(rgba[i+1]<<8)|rgba[i+2];
    let slot=exact.get(rgb);
    if(!slot){
      if(exact.size===255){quantize=true;indexed[k]=1;continue}
      slot=exact.size+1;exact.set(rgb,slot);
      palette[slot*3]=rgba[i];palette[slot*3+1]=rgba[i+1];palette[slot*3+2]=rgba[i+2];
    }
    indexed[k]=slot;
  }
  if(!quantize)return {indexed,palette};

  // Split the most varied population along its widest colour channel.
  const bins=new Map();
  const binAt=i=>((rgba[i]>>3)<<10)|((rgba[i+1]>>3)<<5)|(rgba[i+2]>>3);
  for(let k=0;k<indexed.length;k++){
    if(!indexed[k])continue;
    const i=k*4,id=binAt(i);
    let b=bins.get(id);
    if(!b){b={id,n:0,sum:[0,0,0]};bins.set(id,b)}
    b.n++;b.sum[0]+=rgba[i];b.sum[1]+=rgba[i+1];b.sum[2]+=rgba[i+2];
  }
  const box=items=>{
    let count=0,lo=[255,255,255],hi=[0,0,0];
    for(const item of items){
      count+=item.n;
      for(let j=0;j<3;j++){
        const v=item.sum[j]/item.n;
        lo[j]=Math.min(lo[j],v);hi[j]=Math.max(hi[j],v);
      }
    }
    const ranges=hi.map((v,j)=>v-lo[j]);
    const span=Math.max(...ranges);
    return {items,count,axis:ranges.indexOf(span),score:items.length>1?span*Math.sqrt(count):-1};
  };
  const boxes=[box([...bins.values()])];
  while(boxes.length<255){
    let index=0;
    for(let j=1;j<boxes.length;j++)if(boxes[j].score>boxes[index].score)index=j;
    const {axis,items,count,score}=boxes[index];
    if(score<0)break;
    items.sort((a,b)=>a.sum[axis]/a.n-b.sum[axis]/b.n);
    let at=0,n=0;
    while(at<items.length-1 && n<count/2)n+=items[at++].n;
    boxes[index]=box(items.slice(0,at));boxes.push(box(items.slice(at)));
  }
  const table=new Uint8Array(32768);
  boxes.forEach(({items,count},j)=>{
    const sums=[0,0,0];
    for(const item of items){
      table[item.id]=j+1;
      for(let c=0;c<3;c++)sums[c]+=item.sum[c];
    }
    for(let c=0;c<3;c++)palette[3*(j+1)+c]=Math.round(sums[c]/count);
  });
  for(let k=0;k<indexed.length;k++)if(indexed[k])indexed[k]=table[binAt(k*4)];
  return {indexed,palette};
}

// GIF LZW codes, low bits first, in sub-blocks of at most 255 bytes.
function rasterData(pixels){
  const out=new Uint8Array(pixels.length*2+32);
  const dict=new Map();
  let next=258,bits=9,buffer=0,used=0,pos=0;
  function write(code){
    buffer|=code<<used;
    used+=bits;
    while(used>=8){out[pos++]=buffer&255;buffer>>>=8;used-=8}
  }
  write(256);
  let prefix=pixels[0];
  for(let i=1;i<pixels.length;i++){
    const ch=pixels[i],key=prefix*256+ch;
    const match=dict.get(key);
    if(match!==undefined){prefix=match;continue}
    write(prefix);
    if(next===(1<<bits)&&bits<12)bits++;
    if(next<4096)dict.set(key,next++);
    else{write(256);dict.clear();next=258;bits=9}
    prefix=ch;
  }
  write(prefix);
  if(next===(1<<bits)&&bits<12)bits++;
  write(257);
  if(used)out[pos++]=buffer&255;
  const blocks=new Uint8Array(pos+Math.ceil(pos/255)+2);
  let at=0;blocks[at++]=8;
  for(let i=0;i<pos;i+=255){
    const len=Math.min(255,pos-i);
    blocks[at++]=len;
    blocks.set(out.subarray(i,i+len),at);at+=len;
  }
  return blocks;
}

const bytes = (...values) => Uint8Array.from(values);
let job;

self.onmessage = ({data}) => {
  try {
    if (data.type === 'start') {
      const {width, height, count, delay} = data;
      const canvas = new OffscreenCanvas(width, height);
      const context = canvas.getContext('2d', {willReadFrequently: true});
      if (!context) throw new Error('GIF canvas is unavailable.');
      job = {
        width, height, count, delay, context, index: 0,
        chunks: [
          'GIF89a', bytes(width, width >> 8, height, height >> 8, 0xf0, 0, 0, 0, 0, 0, 0, 0, 0),
          bytes(33, 255, 11), 'NETSCAPE2.0', bytes(3, 1, 0, 0, 0)
        ]
      };
      self.postMessage({index: 0});
      return;
    }

    const {bitmap} = data;
    const {width, height, delay, context, chunks} = job;
    try {
      context.clearRect(0, 0, width, height);
      context.drawImage(bitmap, Math.floor((width - bitmap.width) / 2), Math.floor((height - bitmap.height) / 2));
    } finally {
      bitmap.close();
    }
    const {indexed, palette} = indexedFrame(context.getImageData(0, 0, width, height).data, width);
    // Restore the transparent background after every frame, including wholly transparent frames.
    chunks.push(bytes(33, 249, 4, 9, delay, delay >> 8, 0, 0,
      44, 0, 0, 0, 0, width, width >> 8, height, height >> 8, 0x87), palette, rasterData(indexed));

    job.index++;
    if (job.index < job.count) {
      self.postMessage({index: job.index});
      return;
    }
    chunks.push(bytes(59));
    self.postMessage({blob: new Blob(chunks, {type: 'image/gif'})});
    job = null;
  } catch (error) {
    self.postMessage({error: error.message});
    job = null;
  }
};
