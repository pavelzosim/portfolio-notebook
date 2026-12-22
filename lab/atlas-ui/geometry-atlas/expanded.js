import {figures,defaults} from './figures.js';
import {createRenderer} from './renderer.js?v=review-394';

const mathNS='http://www.w3.org/1998/Math/MathML';
const makeMath=(name,text)=>{const e=document.createElementNS(mathNS,name);if(text)e.textContent=text;return e;};
function equation(lhs,rhs){
 const math=makeMath('math'),row=makeMath('mrow');
 const expression=text=>{
  const part=makeMath('mrow'),source=text.trim();
  let depth=0;
  const terms=[];
  let start=0;
  for(let i=0;i<source.length;i++){
   const symbol=source[i];
   if(symbol==='(')depth++;
   else if(symbol===')')depth--;
   if(!depth&&i>0&&(symbol==='+'||symbol==='−')){
    terms.push(source.slice(start,i),symbol);start=i+1;
   }
  }
  if(terms.length){
   terms.push(source.slice(start));
   terms.forEach((term,i)=>part.append(i%2?makeMath('mo',term):expression(term)));
   return part;
  }
  depth=0;
  for(let i=0;i<source.length;i++){
   if(source[i]==='(')depth++;
   else if(source[i]===')')depth--;
   else if(source[i]==='/'&&!depth){
    const fraction=makeMath('mfrac');
    fraction.append(expression(source.slice(0,i)),expression(source.slice(i+1)));
    part.append(fraction);return part;
   }
  }
  const tokens=source.match(/asinh|cosh|sinh|cos|sin|[0-9]+|[^\s]/gu)||[];
  for(let i=0;i<tokens.length;i++){
   const symbol=tokens[i];
   if(symbol==='√'&&tokens[i+1]==='('){
    let end=i+2,levels=1;
    for(;end<tokens.length;end++){
     if(tokens[end]==='(')levels++;
     if(tokens[end]===')'&&!--levels)break;
    }
    const radical=makeMath('msqrt');
    radical.append(expression(tokens.slice(i+2,end).join(' ')));
    part.append(radical);i=end;
   }else if(symbol==='²'||symbol==='³'){
    const sup=makeMath('msup'),base=part.lastElementChild;
    if(base){sup.append(base,makeMath('mn',symbol==='²'?'2':'3'));part.append(sup);}
   }else if(symbol==='('){
    let end=i+1,levels=1;
    for(;end<tokens.length;end++){
     if(tokens[end]==='(')levels++;
     if(tokens[end]===')'&&!--levels)break;
    }
    if(end<tokens.length){
     const group=makeMath('mrow');group.append(makeMath('mo','('),expression(tokens.slice(i+1,end).join(' ')),makeMath('mo',')'));
     part.append(group);i=end;
    }else part.append(makeMath('mo',symbol));
   }else part.append(makeMath(/^\d+$/.test(symbol)?'mn':/^[=+−/()\[\],]$/.test(symbol)?'mo':'mi',symbol));
  }
  return part;
 };
 row.append(expression(lhs),makeMath('mo','='),expression(rhs));
 math.append(row);return math;
}
// The shared Atlas catalogue defines the token styles. Both shader languages
// use the C-family subset here; snippets are never transformed for copying.
const cTokens=/(?<comment>\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(?<string>"(?:\\.|[^"\\])*")|(?<keyword>\b(?:float[234]?|int[234]?|uint[234]?|bool|void|vector[24]?|const|static|return|if|else|for|foreach|while|break|continue)\b)|(?<number>\b(?:0x[\da-f]+|\d+(?:\.\d*)?(?:e[+-]?\d+)?)[fu]?\b)|(?<function>\b[a-z_]\w*(?=\s*\())/gi;
const pythonTokens=/(?<comment>#[^\n]*)|(?<string>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(?<keyword>\b(?:from|import|def|return|for|in|if|else|print)\b)|(?<number>\b\d+(?:\.\d*)?(?:e[+-]?\d+)?\b)|(?<function>\b[a-z_]\w*(?=\s*\())/gi;

function showSnippet(code,source,language){
 const grammar=language==='python'?pythonTokens:cTokens;
 code.className=language==='math'?'':language==='python'?'language-python':'language-c';
 if(language==='math'){code.textContent=source;return;}
 const nodes=document.createDocumentFragment();
 let end=0;
 for(const match of source.matchAll(grammar)){
  if(match.index>end)nodes.append(source.slice(end,match.index));
  const token=document.createElement('span');
  token.className='token '+Object.keys(match.groups).find(key=>match.groups[key]!==undefined);
  token.textContent=match[0];nodes.append(token);
  end=match.index+match[0].length;
 }
 if(end<source.length)nodes.append(source.slice(end));
 code.replaceChildren(nodes);
}

export function createExpanded({state,figure,params,cycle,bindDrag,resetOrientation,update,reset,onClose}){
 const dialog=document.createElement('dialog');
 dialog.className='geometry-atlas-dialog';
 dialog.setAttribute('aria-labelledby','ga-title');
 dialog.innerHTML=`
  <header class="ga-masthead">
   <div><span class="ga-kicker">GEOMETRY ATLAS</span><h2 id="ga-title"></h2></div>
   <div class="ga-masthead-actions">
    <div class="ga-figure-nav" role="group" aria-label="Figure navigation">
     <button class="button button--quiet" data-cycle="-1" aria-label="Previous figure">‹</button>
     <button class="button button--quiet" data-cycle="1" aria-label="Next figure">›</button>
    </div>
    <form method="dialog"><button class="button button--quiet ga-close" aria-label="Close Geometry Atlas" autofocus>×</button></form>
   </div>
  </header>
  <div class="ga-columns">
   <section class="ga-geometry" aria-label="Geometry viewer">
    <div class="ga-visual">
     <canvas class="ga-model" width="420" height="420" tabindex="0" aria-label="Geometry viewer. Use arrow keys to rotate."></canvas>
    </div>
    <fieldset class="ga-fields" aria-labelledby="ga-parameters-title"><legend><span class="ga-parameters-heading"><span id="ga-parameters-title">Parameters</span><button type="button" class="button button--quiet" data-reset>Reset parameters</button></span></legend><div class="ga-parameters"></div></fieldset>
   </section>
   <section class="ga-reference" aria-label="Mathematical reference">
    <p class="ga-definition"></p>
    <section class="ga-implementation" aria-label="Code examples">
     <div class="ga-code-toolbar">
      <div role="tablist" aria-label="Implementation language"></div>
      <button class="button button--quiet" data-copy>Copy</button>
     </div>
     <div role="tabpanel" id="ga-code-panel">
      <p class="ga-code-note"></p>
      <pre class="atlas-code-block" tabindex="0"><code></code></pre>
      <div class="ga-math" hidden>
       <p class="ga-domain"></p>
       <div class="ga-equations" aria-label="Equations"></div>
       <dl class="ga-properties" aria-label="Calculated values"></dl>
      </div>
     </div>
     <p class="ga-copy-status" role="status"></p>
    </section>
   </section>
  </div>`;
 document.body.append(dialog);
 let root=dialog;
 const q=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
 const canvas=q('.ga-model'),renderer=createRenderer(canvas,true);
 bindDrag(canvas);
 dialog.addEventListener('close',onClose);
 dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
 all('[data-cycle]').forEach(b=>b.addEventListener('click',()=>cycle(Number(b.dataset.cycle))));
 canvas.addEventListener('keydown',event=>{
  const delta={ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[event.key];
  if(!delta)return;event.preventDefault();
  resetOrientation(state.yaw+delta[0],state.pitch+delta[1]);
 });
 q('[data-reset]').addEventListener('click',reset);
 const languages=['math','vex','hlsl','python'];let language='python';
 const copy=q('[data-copy]'),code=q('code');
 const notes={
  math:'Numerical values use model units. Surface areas and volumes use square and cubic units.',
  vex:'Houdini 20.5+. Follow the Wrangle type and input geometry in the example. Remap axes if your scene uses Y up.',
  hlsl:'Unreal Engine 5 Custom Material Expression. Use mesh topology and UVs from the host asset. Coordinates use Z up.',
  python:'Python 3. The surface samples use the standard math module. Coordinates use Z up.'
 };
 const tablist=q('[role="tablist"]');
 for(const lang of languages){
  const tab=document.createElement('button');tab.type='button';tab.className='button button--quiet';tab.textContent=lang.toUpperCase();
  tab.id='ga-tab-'+lang;tab.dataset.lang=lang;tab.setAttribute('role','tab');tab.setAttribute('aria-controls','ga-code-panel');
  tab.addEventListener('click',()=>{language=lang;showCode();});tablist.append(tab);
 }
 tablist.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();
  const next=event.key==='Home'?0:event.key==='End'?languages.length-1:(languages.indexOf(language)+languages.length+(event.key==='ArrowLeft'?-1:1))%languages.length;
  language=languages[next];showCode();q('#ga-tab-'+language).focus();
 });
 function showCode(item=figure(),values=params(),selectedLanguage=language){
  all('[role="tab"]').forEach(tab=>{const selected=tab.dataset.lang===selectedLanguage;tab.tabIndex=selected?0:-1;tab.setAttribute('aria-selected',String(selected));});
  q('#ga-code-panel').setAttribute('aria-labelledby','ga-tab-'+selectedLanguage);
  q('.ga-code-note').textContent=notes[selectedLanguage];
  q('.ga-math').hidden=selectedLanguage!=='math';
  q('.ga-implementation pre').hidden=selectedLanguage==='math';
  const source=selectedLanguage==='math'
   ?[item.domain,...Object.entries(values).map(([k,v])=>k+' = '+v),...item.formulas.map(pair=>pair.join(' = ')),...item.calculateProperties(values).map(pair=>pair.join(': '))].join('\n')
   :item.generateCode(selectedLanguage,values);
  showSnippet(q('code'),source,selectedLanguage);
  q('.ga-copy-status').textContent='';
 }
 copy.addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(code.textContent);q('.ga-copy-status').textContent='Copied';}
  catch{q('.ga-copy-status').textContent='Clipboard unavailable. Select the text to copy it.';}
 });
 function makeParameters(item){
  const container=q('.ga-parameters');container.replaceChildren();
  for(const parameter of item.parameters){
   const row=document.createElement('div');row.className='ga-parameter';
   const title=document.createElement('label');title.textContent=parameter.label;title.htmlFor='ga-'+parameter.key+'-number';
   row.append(title);
   for(const type of ['range','number']){
    const input=document.createElement('input');input.type=type;input.id='ga-'+parameter.key+'-'+type;
    input.dataset.key=parameter.key;input.min=parameter.min;input.max=parameter.max;input.step=parameter.step;
    input.setAttribute('aria-label',parameter.label+(type==='range'?' slider':' value'));
    input.addEventListener(type==='range'?'input':'change',()=>update({...params(),[parameter.key]:input.valueAsNumber},parameter.key));
    if(type==='range'){
     const scale=document.createElement('span');
     scale.className='range-scale';
     scale.append(input);row.append(scale);
    }else row.append(input);
   }
   container.append(row);
  }
 }
 function refresh(changed,item=figure(),values=params()){
  if(changed){
   q('.ga-kicker').textContent='GEOMETRY ATLAS · FIG. '+item.number+' · '+item.category.toUpperCase();
   q('#ga-title').textContent=item.name;q('.ga-definition').textContent=item.definition;q('.ga-domain').textContent=item.domain;
   q('.ga-equations').replaceChildren(...item.formulas.map(pair=>equation(...pair)));
   makeParameters(item);
  }
  all('[data-key]').forEach(input=>{input.value=values[input.dataset.key];});
  const definitions=q('.ga-properties');definitions.replaceChildren();
  for(const [key,value] of item.calculateProperties(values)){
   const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=key;dd.textContent=value;definitions.append(dt,dd);
  }
  showCode(item,values);
 }
 let measuredViewport,resizeFrame;
 function fitHeight(){
  if(!dialog.open)return;
  const viewport=window.innerWidth+'x'+window.innerHeight;
  if(viewport===measuredViewport)return;
  // Measure the real layout without replacing controls in the active modal.
  const sample=dialog.cloneNode(true);
  sample.classList.add('ga-measure');
  sample.inert=true;
  document.body.append(sample);
  let height=0;
  root=sample;
  try{
   for(const item of figures){
    const values=defaults(item);
    refresh(true,item,values);
    for(const lang of languages){
     showCode(item,values,lang);
     height=Math.max(height,sample.getBoundingClientRect().height);
    }
   }
  }finally{
   root=dialog;
   sample.remove();
  }
  dialog.style.setProperty('--ga-dialog-height',Math.ceil(height)+'px');
  measuredViewport=viewport;
 }
 window.addEventListener('resize',()=>{
  cancelAnimationFrame(resizeFrame);
  resizeFrame=requestAnimationFrame(fitHeight);
 });
 document.fonts.ready.then(()=>{measuredViewport=undefined;fitHeight();});
 return {dialog,renderer,refresh,fitHeight};
}
