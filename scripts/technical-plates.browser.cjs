const assert = require('node:assert/strict');
const { chromium, firefox, webkit } = require('playwright');

const origin = process.argv[2] || 'http://127.0.0.1:8765';
const name = process.argv[3] || 'edge';
const engine = {edge:chromium, chrome:chromium, chromium, firefox, webkit}[name];
const launchOptions = name === 'edge' ? {channel:'msedge'} : name === 'chrome' ? {channel:'chrome'} : {};
const sizes = [[1440,900], [390,844], [320,640]];
const production = process.argv.includes('--production');
const path = production ? '/#online-tools' : '/lab/atlas-ui/?page=home&clean=1#online-tools';

async function checkPage(browser,width,height){
 const page = await browser.newPage({viewport:{width,height}});
 const errors = [];
 page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(origin+path,{waitUntil:'domcontentloaded'});
  if(production)await page.locator('body[data-runtime-ready="true"]').waitFor();
  const consent=page.locator('[data-analytics-decline]');
  if(production&&new URL(origin).hostname==='www.pavelzosim.com')await consent.click();
  const section = page.locator('#online-tools');
  const bar = section.locator('.browser-tools-nav');
  const counter = bar.locator('output');
  const active = section.locator('.browser-tool-feature:not([hidden]) .technical-plate');
  await active.first().waitFor();
  assert.equal(await bar.getByRole('button').count(),2);
  await page.evaluate(()=>document.fonts.ready);
  await active.waitFor();
  const measure = ()=>section.evaluate(section=>{
   const nav=section.querySelector('.browser-tools-nav');
   const image=section.querySelector('.browser-tool-feature:not([hidden]) .technical-plate');
   return {top:nav.getBoundingClientRect().top-section.getBoundingClientRect().top,
    width:nav.clientWidth,scrollWidth:nav.scrollWidth,frame:image.getBoundingClientRect().height};
  });
  const initial = await measure();
  assert.equal(initial.width,initial.scrollWidth);
  const visited = new Set();
  for(let position=1;position<=8;position++){
   await active.scrollIntoViewIfNeeded();
   await page.waitForFunction(()=>document.querySelectorAll('[data-plate-running]').length===1);
   assert.equal(await counter.textContent(),position+' / 8');
   assert.equal(await active.getAttribute('data-plate-running'),'');
   assert(await active.evaluate(svg=>svg.getAnimations({subtree:true}).some(animation=>animation.playState==='running')));
   visited.add(await active.getAttribute('data-plate-slug'));
   assert.deepEqual(await measure(),initial);
   await bar.locator('[data-home-tools-next]').click();
  }
  assert.equal(visited.size,8);
  assert.equal(await counter.textContent(),'1 / 8');
  assert.match(await bar.locator('.browser-tools-browse').getAttribute('href'),/online-tools|page=index/);
  const thumbs = page.locator('[data-online-tools-shelf] [data-plate-variant="thumbnail"]');
  assert.equal(await thumbs.count(),8);
  assert(await thumbs.evaluateAll(items=>items.every(svg=>!svg.querySelector('text')&&!svg.getAnimations({subtree:true}).length)));
  await active.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelectorAll('[data-plate-running]').length===1);
  await page.evaluate(()=>{
   Object.defineProperty(document,'hidden',{value:true,configurable:true});
   document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await page.locator('[data-plate-running]').count(),0);
  assert(await active.evaluate(svg=>svg.getAnimations({subtree:true}).some(animation=>animation.playState==='paused')));
  await page.evaluate(()=>{
   delete document.hidden;
   document.dispatchEvent(new Event('visibilitychange'));
  });
  await active.evaluate(svg=>Promise.all(svg.getAnimations({subtree:true}).map(animation=>animation.finished)));
  assert(await active.evaluate(svg=>svg.getAnimations({subtree:true}).every(animation=>animation.playState==='finished')));
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.waitForFunction(()=>document.querySelectorAll('[data-plate-running]').length===0);
  await page.emulateMedia({reducedMotion:'reduce'});
  await active.scrollIntoViewIfNeeded();
  assert.equal(await active.getAttribute('data-plate-variant'),'static');
  assert.equal(await page.locator('[data-plate-running]').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS',name,width+'×'+height,JSON.stringify(initial));
 }finally{await page.close();}
}

(async()=>{
 const browser = await engine.launch(launchOptions);
 try{
  for(const [width,height] of sizes)await checkPage(browser,width,height);
  if(!production){
   const page=await browser.newPage({javaScriptEnabled:false});
   await page.goto(origin+'/lab/atlas-ui/technical-plates-static.html');
   assert.equal(await page.locator('svg[data-plate-variant="static"]').count(),8);
   assert(await page.locator('svg').first().isVisible());
   console.log('PASS',name,'static illustrations without JavaScript');
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
