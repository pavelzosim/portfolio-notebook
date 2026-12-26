const sequence=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const group=(content,attrs='')=>`<g ${attrs}>${content}</g>`;
const at=(x,y,content)=>group(content,`transform="translate(${x} ${y})"`);
const rect=(x,y,w,h,cls='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}"/>`;
const line=(x,y,u,v,cls='')=>`<path d="M${x} ${y}L${u} ${v}" class="${cls}"/>`;
const path=(d,cls='')=>`<path d="${d}" class="${cls}"/>`;
const dot=(x,y,r,cls='')=>`<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`;
const label=(x,y,value,cls='')=>`<text x="${x}" y="${y}" class="${cls}">${value}</text>`;
const arrow=(x,y,u,v,cls='')=>{
 const angle=Math.atan2(v-y,u-x), back=angle+Math.PI;
 const wing=a=>[u+5*Math.cos(a),v+5*Math.sin(a)].map(n=>n.toFixed(2)).join(' ');
 return path(`M${x} ${y}L${u} ${v}M${wing(back-.55)}L${u} ${v}L${wing(back+.55)}`,cls);
};
const dimension=(x,y,width,value)=>line(x,y,x+width,y,'tp-guide')+line(x,y-4,x,y+4,'tp-guide')+
 line(x+width,y-4,x+width,y+4,'tp-guide')+label(x+width/2,y+15,value,'tp-center');
const tile=(x,y,w,h,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" class="tp-tile"/>`;
const mesh=(x,y,n,size,sample)=>{
 const step=size/n;
 return at(x,y,sequence(n*n,i=>tile((i%n)*step,Math.floor(i/n)*step,step+.04,step+.04,sample(i%n,Math.floor(i/n),n)))+rect(0,0,size,size));
};
const gray=v=>`rgb(${[v,v,v].map(x=>Math.round(x)).join(',')})`;
const rgb=(...v)=>`rgb(${v.map(x=>Math.round(x)).join(',')})`;
const active=(content,delay=0)=>group(content,`class="tp-active tp-phase-${delay}"`);
const result=content=>group(content,'class="tp-result"');
const icon=(i,x,y,s)=>at(x,y,group([
 path('M5 12h14M12 5v14'),
 path('M4 12h16M12 4v16M6 6l12 12M18 6L6 18'),
 path('M12 2Q13 10 22 12Q13 13 12 22Q11 13 2 12Q11 10 12 2Z','tp-blue'),
 path('M12 3l8 9-8 9-8-9Z')+dot(12,12,2,'tp-blue')
][i],`transform="scale(${s/24})"`));
const transiting=(content,dx,dy,phase)=>group(content,
 `class="tp-transit tp-phase-${phase}" style="--tp-dx:${dx}px;--tp-dy:${dy}px"`);
function sprites(thumb){
 const s=thumb?42:43, pitch=s+(thumb?8:7), x=thumb?68:27, y=thumb?16:53, out=thumb?208:224;
 const cell=(i,a,b)=>rect(a,b,s,s)+icon(i,a+s*.23,b+s*.23,s*.54);
 const input=sequence(4,i=>cell(i,x+i%2*pitch,y+Math.floor(i/2)*pitch));
 const target=sequence(4,i=>rect(out+i%2*s,y+Math.floor(i/2)*s,s,s));
 const packed=sequence(4,i=>icon(i,out+i%2*s+s*.23,y+Math.floor(i/2)*s+s*.23,s*.54));
 const copies=sequence(4,i=>{
  const a=x+i%2*pitch,b=y+Math.floor(i/2)*pitch;
  const dx=out+i%2*s-a,dy=y+Math.floor(i/2)*s-b;
  // The CSS timeline moves a copy from each source cell to its matching atlas cell.
  return transiting(icon(i,a+s*.23,b+s*.23,s*.54),dx,dy,i);
 });
 return input+target+arrow(x+2*pitch+7,y+s,out-9,y+s,'tp-blue')+
 (thumb?packed:result(packed)+copies+sequence(4,i=>active(rect(x+i%2*pitch,y+Math.floor(i/2)*pitch,s,s,'tp-blue'),i))+
 label(x,33,'SOURCE FRAMES')+label(out,33,'PACKED ATLAS')+dimension(x,y+2*pitch+7,s,'256 px')+
 dimension(out,y+2*pitch+7,2*s,'512 px')+label(x,205,'4 × RGBA  →  2 × 2  /  PNG'));
}

function landscape(x,y,size){
 return at(x,y,group(rect(0,0,100,70,'tp-neutral')+
 path('M0 59L23 37l12 11 23-28 18 16 10-8 14 17M0 62l33-9 28 7 39-9')+
 dot(24,20,7)+rect(0,0,100,70),`transform="scale(${size/100})"`));
}
function compressor(thumb){
 const x=thumb?55:28,y=thumb?22:56,b=thumb?208:217,size=116;
 const scans=rect(x+16,y+21,28,24,'tp-blue tp-scan')+rect(b+16,y+21,28,24,'tp-blue tp-scan');
 return landscape(x,y,size)+landscape(b,y,size)+arrow(x+size+8,y+40,b-8,y+40,'tp-blue')+scans+
 (thumb?'':label(x,35,'SOURCE')+label(b,35,'ENCODED')+dimension(x,150,size,'1024 px')+
 dimension(b,150,size,'1024 px')+label(x,188,'SAME RESOLUTION')+
 result(label(b,187,'800 → 320 kB','tp-blue-text')+label(b,205,'ILLUSTRATIVE')));
}

const lattice=(x,y)=>((Math.imul(x+47,1597334677)^Math.imul(y+61,3812015801))>>>0)%997/996;
const mix=(a,b,t)=>a+(b-a)*t;
function noise(x,y){
 const f=t=>t*t*(3-2*t), i=Math.floor(x),j=Math.floor(y);
 return mix(mix(lattice(i,j),lattice(i+1,j),f(x-i)),mix(lattice(i,j+1),lattice(i+1,j+1),f(x-i)),f(y-j));
}
const field=(x,y)=>.65*noise(2*x,2*y)+.25*noise(4*x,4*y)+.10*noise(8*x,8*y);
const encodeNormal=(dx,dy)=>{
 const norm=Math.hypot(dx,dy,1);
 return rgb(127.5*(1-dx/norm),127.5*(1-dy/norm),127.5*(1+1/norm));
};
const noiseSample=(x,y,n,mode)=>{
 const u=x/(n-1),v=y/(n-1),h=field(u,v),e=.02;
 if(mode===1)return encodeNormal((field(u+e,v)-field(u-e,v))/(2*e),(field(u,v+e)-field(u,v-e))/(2*e));
 if(mode===2)return rgb(76+130*h,65+121*h,48+96*h);
 return gray(255*(mode===3?h*h:h));
};
function noisePlate(thumb){
 const x=thumb?65:23,y=thumb?20:46;
 const layers=sequence(3,i=>{
  const scale=2**(i+1);
  const signal=sequence(27,j=>`${j?'L':'M'}${j*4} ${(19-16*noise(j/26*scale,.37)).toFixed(2)}`);
  return at(x,y+i*30,line(0,20,104,20,'tp-guide')+path(signal)+
  (thumb?'':active(path(signal,'tp-blue'),i)+label(111,17,`${scale}×`)));
 });
 const maps=thumb?mesh(217,15,10,88,noiseSample):sequence(4,i=>{
  const a=216+i%2*62,b=44+Math.floor(i/2)*73;
  return mesh(a,b,9,50,(x,y,n)=>noiseSample(x,y,n,i))+label(a,b+64,['HEIGHT','NORMAL','ALBEDO','SPECULAR'][i]);
 });
 return layers+arrow(x+143,y+44,x+184-(thumb?39:0),y+44,'tp-blue')+(thumb?maps:
  label(x,26,'VALUE NOISE OCTAVES')+label(216,26,'DERIVED MAPS')+result(maps)+
  label(x,169,'2× / 4× / 8×')+label(x,188,'WEIGHTS .65 / .25 / .10'));
}

const masks=(x,y,n)=>{const u=x/(n-1),v=y/(n-1);return [
 255*(.4+.6*Math.min(1,Math.hypot(u-.5,v-.5)*1.4)),
 255*(.2+.8*v), u>.42&&v<.67?255:0
];};
function channels(thumb){
 const x=thumb?35:25,y=thumb?38:64,step=59,size=44,out=thumb?256:265;
 const inputs=sequence(3,i=>mesh(x+i*step,y,6,size,(a,b,n)=>gray(masks(a,b,n)[i])));
 const packed=mesh(out,y-5,6,54,(a,b,n)=>rgb(...masks(a,b,n)));
 const wires=sequence(3,i=>path(`M${x+i*step+22} ${y+44}v${18+i*5}H${out-12}v-${40+i*5}h10`,'tp-guide'));
 const routes=sequence(3,i=>active(path(`M${x+i*step+22} ${y+44}v${18+i*5}H${out-12}v-${40+i*5}h10`,'tp-blue'),i));
 return inputs+wires+(thumb?packed:result(packed)+routes+label(x,31,'GRAYSCALE MASKS')+
 sequence(3,i=>label(x+i*step,y-9,['R / AO','G / RGH','B / MET'][i]))+label(out,31,'ORM')+
 label(x,187,'UNREAL ORM  /  LINEAR RGB'));
}

const vectorEncoding=(x,y,n)=>rgb(128+(y/(n-1)-.5)*204,128-(x/(n-1)-.5)*204,0);
function flow(thumb){
 const cx=thumb?125:113,cy=thumb?61:105,r=thumb?43:65;
 const vectors=sequence(16,i=>{
  const a=i/16*2*Math.PI,rad=i%2?r:r*.65;
  const x=cx+rad*Math.cos(a),y=cy+rad*Math.sin(a);
  return arrow(x-5*Math.sin(a),y+5*Math.cos(a),x+8*Math.sin(a),y-8*Math.cos(a));
 });
 const orbit=dot(cx,cy,r*.78,'tp-guide')+dot(cx,cy,r,'tp-guide');
 const particles=group(sequence(3,i=>{
  const a=i*2*Math.PI/3;
  return dot(cx+r*.78*Math.cos(a),cy-r*.78*Math.sin(a),3,'tp-blue tp-fill-blue');
 }),`class="tp-orbit" style="transform-origin:${cx}px ${cy}px"`);
 const encoded=mesh(thumb?228:237,thumb?25:60,8,thumb?72:86,vectorEncoding);
 const regular=thumb?'':group(sequence(16,i=>{
  const x=cx-45+i%4*25,y=cy-37+Math.floor(i/4)*24;
  return arrow(x,y,x+13,y,'tp-blue');
 }),'class="tp-intro"');
 return regular+(thumb?orbit+vectors+particles:group(orbit+vectors+particles,'class="tp-transformed"'))+arrow(thumb?185:191,cy,thumb?217:224,cy,'tp-blue')+
 (thumb?encoded:result(encoded)+label(26,27,'VORTEX / ADVECTION')+label(237,35,'RG ENCODING')+
 label(29,201,'v(x, y) = (−y, x)')+label(237,167,'128 = NEUTRAL'));
}

const signedDistance=(x,y)=>27-Math.hypot(x-48,y-48);
function sdf(thumb){
 const x=thumb?80:44,y=thumb?60:108;
 const contours=sequence(4,i=>dot(x,y,13+i*10,i===1?'tp-blue':'tp-guide'));
 const shape=dot(x,y,23,'tp-neutral');
 const encoded=mesh(thumb?211:233,thumb?15:57,12,96,(a,b,n)=>gray(Math.max(0,Math.min(255,127.5+signedDistance(a*96/(n-1),b*96/(n-1))*4))));
 return shape+contours+arrow(x+54,y,(thumb?211:233)-12,y,'tp-blue')+
 (thumb?encoded:active(dot(x,y,13,'tp-blue'),0)+active(dot(x,y,33,'tp-blue'),2)+result(encoded)+label(30,28,'BINARY MASK → ISOLINES')+
 label(233,36,'DISTANCE FIELD')+label(28,181,'INSIDE  +   |   EDGE  0')+label(28,201,'OUTSIDE −   |   NO INVERT'));
}

const height=u=>-18*Math.cos((u-.1)*2*Math.PI);
const slope=u=>18*2*Math.PI*Math.sin((u-.1)*2*Math.PI)/133;
function normals(thumb){
 const x=thumb?57:31,y=thumb?83:117,span=133;
 const profile=path(sequence(37,i=>`${i?'L':'M'}${(x+i/36*span).toFixed(2)} ${(y-height(i/36)).toFixed(2)}`));
 const vectors=sequence(5,i=>{
  const u=.12+i*.18,k=slope(u),a=x+u*span,b=y-height(u),length=25/Math.hypot(1,k);
  return arrow(a,b,a-k*length,b-length,'tp-blue');
 });
 const gradient=sequence(5,i=>{
  const u=.12+i*.18,k=slope(u),a=x+u*span,b=y-height(u);
  return line(a-8,b+8*k,a+8,b-8*k,'tp-blue');
 });
 const map=mesh(thumb?226:236,thumb?22:60,10,thumb?78:87,(a,b,n)=>encodeNormal(slope(a/(n-1)),0));
 return line(x,y+28,x+span,y+28,'tp-guide')+profile+arrow(x+span+12,y-5,(thumb?226:236)-12,y-5,'tp-blue')+
 (thumb?vectors+map:group(gradient,'class="tp-intro"')+active(vectors,1)+result(map)+label(x,29,'HEIGHT PROFILE')+
 label(236,35,'NORMAL MAP')+label(x,185,'N = normalize(−dh/dx, −dh/dy, 1)'));
}

const registers=[['A',null,null,null],['B','B','B','B'],['C',null,null,null]];
const compactRegisters=[['B','B','B','B'],['A','C',null,null]];
function registerGrid(x,y,rows,thumb){
 const step=thumb?22:25;
 return at(x,y,rows.map((row,j)=>row.map((v,i)=>{
  const a=i*step,b=j*(step+4);
  return rect(a,b,step,step,v?(v==='B'?'tp-neutral':'tp-fill-blue'):'tp-guide')+
   (v&&!thumb?label(a+step/2,b+17,v,v==='B'?'tp-center':'tp-center tp-paper-text'):'');
 }).join('')).join(''));
}
function memory(thumb){
 const y=thumb?20:50,x=thumb?63:42,b=thumb?219:218;
 const first=registerGrid(x,y,registers,thumb),packed=registerGrid(b,y,compactRegisters,thumb);
 const move=thumb?'':transiting(registerGrid(x,y+29,[registers[1]],false),b-x,-29,0)+
  transiting(rect(x,y,25,25,'tp-fill-blue')+label(x+12.5,y+17,'A','tp-center tp-paper-text'),b-x,29,1)+
  transiting(rect(x,y+58,25,25,'tp-fill-blue')+label(x+12.5,y+75,'C','tp-center tp-paper-text'),b-x+25,-29,2);
 return first+arrow(x+(thumb?99:113),y+34,b-11,y+34,'tp-blue')+
 (thumb?packed:result(packed)+move+active(rect(x,y+29,100,25,'tp-blue'),1)+
 label(x,32,'ORIGINAL ORDER')+label(b,32,'REORDERED')+dimension(x,148,100,'16 B / register')+
 dimension(b,148,100,'16 B / register')+label(x,185,'48 B / 24 B PAD')+
 label(b,185,'32 B / 8 B PAD')+label(x,207,'HLSL CBUFFER  /  −33.3% ALLOCATION','tp-blue-text'));
}

export const plates=Object.freeze({
 'sprite-sheet-assembly': [sprites,'Four 256 pixel frames pack into a 512 pixel RGBA atlas.'],
 'image-compressor': [compressor,'Linked inspection regions compare source and encoded images at identical resolution. File sizes are illustrative.'],
 'noise-generator': [noisePlate,'Three deterministic value noise octaves produce a height field and matching normal, albedo and specular maps.'],
 'pbr-channel-packer': [channels,'Ambient occlusion, roughness and metallic masks are assigned to red, green and blue in Unreal ORM order.'],
 'flow-map-generator': [flow,'Particle paths follow a vortex vector field. Red and green encode signed horizontal and vertical velocity.'],
 'sdf-texture-generator': [sdf,'A binary shape becomes a signed distance field, positive inside and negative outside with zero at the boundary.'],
 'normal-map-generator': [normals,'Normals perpendicular to a height profile are encoded as tangent-space RGB data.'],
 'shader-memory-layout': [memory,'Reordering HLSL constant-buffer fields reduces allocation from 48 to 32 bytes and padding from 24 to 8 bytes.']
});

export function renderTechnicalPlate(slug,variant){
 if(!Object.hasOwn(plates,slug))return '';
 const definition=plates[slug];
 const [draw,description]=definition;
 const thumbnail=variant==='thumbnail';
 const accessibility=thumbnail?'aria-hidden="true"':`role="img" aria-label="${description}"`;
 const artwork=draw(thumbnail);
 return `<svg xmlns="http://www.w3.org/2000/svg" class="technical-plate" data-plate-variant="${variant}" viewBox="0 0 360 ${thumbnail?120:224}" ${accessibility} focusable="false">${artwork}</svg>`;
}
