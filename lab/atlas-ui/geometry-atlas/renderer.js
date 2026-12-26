import {TAU} from './figures.js';

export const crtConfig=Object.freeze({
 barrel:.009,scanlines:.028,noise:.014,brightness:.007,vignette:.04,persistence:45,
 interferenceMin:8000,interferenceMax:25000,shortMin:40,shortMax:120,switchMs:320,replaceMs:120,
 lineShift:2,channelShift:10,channelNoise:.14,
});

export function createRenderer(canvas,expanded=false){
 const ctx=canvas.getContext('2d');
 const unit=expanded?420:180, center=unit/2, radius=unit*.44;
 const css=getComputedStyle(canvas);
 const ink=css.getPropertyValue('--ink').trim()||'#202020';
 const accent=css.getPropertyValue('--ga-accent').trim()||'#923f38';
 const paper=css.getPropertyValue('--document-paper').trim()||css.getPropertyValue('--surface').trim();
 const size=Math.min(devicePixelRatio||1,2);
 canvas.width=Math.round(unit*size);canvas.height=canvas.width;
 const ratio=canvas.width/unit;
 ctx.setTransform(ratio,0,0,ratio,0,0);
 const grain=document.createElement('canvas');grain.width=64;grain.height=64;
 const noise=grain.getContext('2d'),pixels=noise.createImageData(64,64);
 for(let i=0;i<pixels.data.length;i+=4){const g=Math.random()>.5?0:255;pixels.data.set([g,g,g,Math.floor(Math.random()*255)],i);}
 noise.putImageData(pixels,0,0);
 const texture=ctx.createPattern(grain,'repeat');
 const shade=ctx.createRadialGradient(center,center,radius*.62,center,center,radius);
 shade.addColorStop(0,'transparent');shade.addColorStop(1,`rgba(0,0,0,${crtConfig.vignette})`);
 let model,coords,prior,extent,back;
 function shape(value){
  model=value;coords=new Float64Array(value.points.length*3);prior=null;
  extent=Math.max(...value.points.map(p=>Math.hypot(...p)));
  back=new Uint8Array(value.edges.length);
 }
 function line(x1,y1,x2,y2){ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);}
 function draw(state,now){
  if(!model)return;
  const {yaw,pitch,axes,wire,crt,signal,channel}=state;
  const cx=Math.cos(yaw),sx=Math.sin(yaw),cy=Math.cos(pitch),sy=Math.sin(pitch);
  const factor=unit*.315/extent;
  const project=(p,out,i)=>{
   const x=p[0]*cx-p[1]*sx,y=p[0]*sx+p[1]*cx,z=p[2];
   const v=z*cy-y*sy,depth=y*cy+z*sy;
   const warp=crt?1+crtConfig.barrel*((x*factor/radius)**2+(v*factor/radius)**2):1;
   const yy=center-v*factor*warp;
   const switching=channel!==null&&channel!==undefined;
   const lineNoise=Math.sin(Math.floor(yy/3)*1.7+now/12);
   const tear=channel>=40&&channel<140?Math.sign(Math.sin(Math.floor(yy/8)*1.4+now/20)):0;
   const shift=crt&&signal>0?signal*(lineNoise*crtConfig.lineShift+(switching?tear*crtConfig.channelShift:0)):0;
   out[i]=center+x*factor*warp+shift;out[i+1]=yy;out[i+2]=depth;
  };
  for(let i=0;i<model.points.length;i++)project(model.points[i],coords,i*3);
  ctx.clearRect(0,0,unit,unit);
  ctx.save();ctx.beginPath();ctx.arc(center,center,radius-3,0,TAU);ctx.clip();
  if(!expanded){ctx.fillStyle=paper;ctx.globalAlpha=.12;ctx.fillRect(0,0,unit,unit);ctx.globalAlpha=1;}
  ctx.strokeStyle=ink;ctx.lineWidth=.6;ctx.globalAlpha=.13;
  ctx.beginPath();ctx.ellipse(center,center,radius*.76,radius*.26,0,0,TAU);ctx.ellipse(center,center,radius*.77,radius*.25,Math.PI/2,0,TAU);ctx.stroke();
  if(axes){
   const axis=new Float64Array(6);
   [[1,0,0],[0,1,0],[0,0,1]].forEach((v,i)=>{
    project(v.map(x=>-x*extent*1.12),axis,0);project(v.map(x=>x*extent*1.12),axis,3);
    ctx.beginPath();line(axis[0],axis[1],axis[3],axis[4]);ctx.stroke();
    if(expanded){ctx.globalAlpha=.65;ctx.fillStyle=ink;ctx.font='12px monospace';ctx.fillText('XYZ'[i],axis[3]+4,axis[4]-3);ctx.globalAlpha=.13;}
   });
  }
  if(model.faces){
   back.fill(1);
   for(const face of model.faces){
    const [a,b,c]=face.map(i=>i*3);
    const front=(coords[b]-coords[a])*(coords[c+1]-coords[a+1])-(coords[b+1]-coords[a+1])*(coords[c]-coords[a])>0;
    if(!front)continue;
    model.edges.forEach(([u,v],i)=>{if(face.includes(u)&&face.includes(v))back[i]=0;});
    ctx.save();ctx.beginPath();ctx.moveTo(coords[a],coords[a+1]);ctx.lineTo(coords[b],coords[b+1]);ctx.lineTo(coords[c],coords[c+1]);ctx.closePath();ctx.clip();
    ctx.beginPath();for(let i=-unit;i<unit;i+=expanded?6:7)line(i,unit,i+unit,0);
    ctx.globalAlpha=.085;ctx.stroke();ctx.restore();
   }
  }
  const edges=(position,hidden)=>{
   ctx.beginPath();
   for(let i=0;i<model.edges.length;i++){
    const [a,b]=model.edges[i],x=a*3,y=b*3;
    const rear=model.faces?Boolean(back[i]):!model.curve&&position[x+2]+position[y+2]<0;
    if(rear!==hidden)continue;
    if(!wire&&!model.curve&&!model.faces&&i%5!==0)continue;
    line(position[x],position[x+1],position[y],position[y+1]);
   }
   ctx.stroke();
  };
  ctx.strokeStyle=ink;
  if(crt&&prior){ctx.globalAlpha=.07;edges(prior,false);}
  ctx.globalAlpha=model.faces?0.41:0.5;ctx.setLineDash(model.faces?[2,2]:[]);ctx.lineWidth=.65;edges(coords,true);
  ctx.setLineDash([]);ctx.globalAlpha=model.curve?0.82:wire?(model.faces?0.84:0.68):0.55;ctx.lineWidth=model.faces?1.15:.72;edges(coords,false);
  if(crt){
   const tuning=channel!==null&&channel!==undefined;
   ctx.fillStyle=texture;ctx.globalAlpha=(expanded?0:crtConfig.noise)+signal*(tuning?crtConfig.channelNoise:.045);
   ctx.save();ctx.translate(Math.floor(now/53)%17,Math.floor(now/41)%13);ctx.fillRect(-20,-20,unit+20,unit+20);ctx.restore();
   if(tuning&&channel>=90&&channel<220){
    const stripe=(channel-90)/130*unit;
    ctx.fillStyle=texture;ctx.globalAlpha=signal*.24;ctx.fillRect(0,stripe-7,unit,14);
    ctx.fillStyle=ink;ctx.globalAlpha=signal*.12;ctx.fillRect(0,stripe,unit,1);
   }
   ctx.fillStyle=ink;ctx.globalAlpha=expanded?signal*crtConfig.scanlines:crtConfig.scanlines;
   for(let y=1;y<unit;y+=3)ctx.fillRect(0,y,unit,1);
   if(!expanded){
    ctx.globalAlpha=1;ctx.fillStyle=shade;ctx.fillRect(0,0,unit,unit);
    ctx.fillStyle=ink;ctx.globalAlpha=(.5+.5*Math.sin(now/410))*crtConfig.brightness;ctx.fillRect(0,0,unit,unit);
   }
   if(!prior)prior=new Float64Array(coords.length);
   if(Math.floor(now/crtConfig.persistence)!==Math.floor((state.lastRender||0)/crtConfig.persistence))prior.set(coords);
  }else prior=null;
  ctx.restore();
  ctx.strokeStyle=ink;ctx.globalAlpha=.55;ctx.lineWidth=.65;
  ctx.beginPath();ctx.arc(center,center,radius,0,TAU);ctx.stroke();
  const ticks=expanded?180:36;
  for(let i=0;i<ticks;i++){
   const a=i*TAU/ticks-Math.PI/2,major=i%(ticks/12)===0,cardinal=i%(ticks/4)===0,len=cardinal?8:major?5:2;
   ctx.globalAlpha=cardinal?.78:major?.52:.25;ctx.beginPath();
   line(center+Math.cos(a)*(radius-len),center+Math.sin(a)*(radius-len),center+Math.cos(a)*radius,center+Math.sin(a)*radius);ctx.stroke();
  }
  const angle=(yaw%TAU+TAU)%TAU,a=angle-Math.PI/2;
  ctx.strokeStyle=accent;ctx.globalAlpha=.83;ctx.lineWidth=expanded?1.1:.9;
  ctx.beginPath();ctx.arc(center,center,radius-1,-Math.PI/2,a);ctx.stroke();
  ctx.beginPath();line(center+Math.cos(a)*(radius-8),center+Math.sin(a)*(radius-8),center+Math.cos(a)*(radius+2),center+Math.sin(a)*(radius+2));ctx.stroke();
  ctx.globalAlpha=1;
  if(expanded){ctx.fillStyle=accent;ctx.font='12px monospace';ctx.textAlign='center';ctx.fillText(Math.round(angle*180/Math.PI)+'°',center,unit-6);ctx.textAlign='start';}
 }
 return {shape,draw};
}
