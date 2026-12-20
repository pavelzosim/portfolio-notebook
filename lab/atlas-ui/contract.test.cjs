const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const repositoryRoot=path.resolve(__dirname,'../..');
const readJson=name=>JSON.parse(fs.readFileSync(path.join(repositoryRoot,name),'utf8'));
const duplicates=(rows,key)=>[...new Set(rows.map(row=>row[key]).filter(Boolean).filter((value,index,all)=>all.indexOf(value)!==index))];
const missingFields=(row,fields)=>fields.filter(field=>row[field]===undefined||row[field]===null||row[field]==='');
test('artwork media faces belong to shared components, not fixture overrides',()=>{
 const shared=read('components.css'),fixtures=read('fixtures.css');
 for(const selector of ['.project-media{','.project-media img{','.project-media video{','.project-media figcaption{','.project-slider-nav{']){
  assert(shared.includes(selector),selector);
  assert(!fixtures.includes(selector),'fixture duplicate '+selector);
 }
 assert(read('project.js').includes('artworkGallery(themes,escape)'));
 assert(read('style-guide.js').includes("add('artwork-tabs'"));
});
test('store products derive from the tool registry, not a URL allowlist',()=>{
 const shelf=read('shelf-carousel.js');
 assert(shelf.includes("fetch('/content/posts/index.json')"));
 assert(shelf.includes("r.kind==='tool'&&r.resource&&r.state==='published'"));
 assert(shelf.includes("source.querySelectorAll('.atlas-download-btn[href]')"));
 assert(!shelf.includes('const storeTools=new Set'));
 assert(shelf.includes('shelf.dataset.catalogueLimit'));
});
test('noise catalogue is one shared preview pair, not another tool',()=>{
 const guide=read('style-guide.js'),specimen=read('noise-preview-specimen.js');
 assert(guide.includes("add('noise-preview'"));
 assert(guide.includes("querySelector('.noise-views').cloneNode(true)"));
 assert(specimen.includes("import('/scripts/noise-generator-core.js?v=2')"));
 assert(specimen.includes('window.NoiseMaterialPreview'));
 assert(!specimen.includes('noise-generator-tool.js'));
});
test('article passport and share use the catalogue implementation',()=>{
 const preview=read('preview.js'),guide=read('style-guide.js');
 assert.match(preview,/renderArticlePassport\(head,record\)/);
 assert.match(preview,/createShareSection\(record.publicUrl\|\|record.sourceUrl\)/);
 assert.match(guide,/replaceWith\(createShareSection\(/);
 assert(!preview.includes('const metadata='),'no intermediate passport implementation before the shared renderer');
});
test('Style Guide documents the shared implementation rather than a second stylesheet',()=>{
 const guide=read('components.html'),preview=read('preview.js'),fixtures=read('fixtures.css');
 for(const id of ['contract','tokens','actions','fields','states','panels','extension'])assert(guide.includes(`id="${id}"`),id);
 assert.match(preview,/getComputedStyle\(document.documentElement\)/);
 assert.match(preview,/createControlDisclosure\('Settings'\)/);
 const catalogue=read('style-guide.js');
 assert.match(catalogue,/const order=\['actions','fields','panels'/);
 assert.match(catalogue,/register.replaceWith\(palette\)/);
 for(const id of ['comparison','math','tables','diagram','article-header','article-footer','share','discovery'])assert(catalogue.includes(`add('${id}'`),id);
 assert.match(catalogue,/language-c/);
 assert.match(catalogue,/renderArticlePassport/);
 assert.match(read('components.css'),/accent-color:var\(--blue\)/);
 assert(!preview.includes("patterns=article.querySelector('.guide-document')"),'do not embed an unadapted legacy page');
 assert(!/\[data-template="noise"\] #noise-status\{/.test(fixtures));
 assert(!/\.browser-tools-nav button\{/.test(fixtures));
 assert.equal((read('components.css').match(/\.control-panel--columns\{/g)||[]).length,2,'one base definition and one standalone responsive definition; mobile selector is grouped');
});
test('catalogue examples are components, not duplicate page actions',()=>{
 const html=read('components.html'),guide=read('style-guide.js');
 assert(!html.includes('Validate settings'));
 assert(!guide.includes("add('intro-profile'"));
 assert(!guide.includes("add('slider'"));
 assert(!guide.includes('guide-latest'));
 assert(!guide.includes('— review candidate'));
 assert(guide.includes("add('artwork-tabs'"));
 assert(guide.includes('above the Record rows component'));
 assert.match(html,/new label does not create a new button style/);
});
test('branch site uses registry-selected articles/projects and shared routes',()=>{
 const routes=read('site-routes.js'),preview=read('preview.js');
 assert(routes.includes("'?page=article&slug='"));
 assert(routes.includes("'?page=project&slug='"));
 assert(routes.includes('MutationObserver'));
 assert(preview.includes('site.records.find(r=>r.slug===slug)'));
 assert(preview.includes('layouts[selectedSlug]||{}'));
 assert(preview.includes('site.observe(document.body)'));
 assert(read('article-adapter.js').includes('mediaSlider('));
});
test('preview is noindex, outside deployment allowlist, and loads only candidate CSS',()=>{
 const html=read('index.html');
 assert.match(html,/<meta name="robots" content="noindex,nofollow">/);
 const sheets=[...html.matchAll(/rel="stylesheet" href="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(sheets.map(s=>s.split('?')[0]),['./tokens.css','./shell.css','./components.css','./home-draft.css','./fixtures.css']);
 assert(sheets.every(s=>/\?v=review-\d+$/.test(s)));
 const builder=fs.readFileSync(path.join(__dirname,'../../scripts/build_github_pages.py'),'utf8');
 assert(!builder.match(/SITE_DIRECTORIES\s*=\s*\([^\n]*["']lab["']/));
 assert(!html.includes('analytics'));
});
test('home-draft stylesheet rules are scoped to Home and stay out of public stylesheet links',()=>{
 const css=read('home-draft.css').replace(/\/\*[\s\S]*?\*\//g,'');
 const scope=/^(?:body\[data-clean-home\] |\.overview-draft |body:has\(#overview\.intro-profile\)(?: |$))/;
 const rules=[...css.matchAll(/([^{}]+)\{/g)].map(match=>match[1].trim());
 assert(rules.length>0);
 for(const rule of rules){
  if(/^@media\s/.test(rule))continue;
  for(const selector of rule.split(',').map(value=>value.trim())){
   assert.match(selector,scope,`Unscoped Home Draft selector: ${selector}`);
   assert.doesNotMatch(selector,/[+~]/,`Home Draft selector may target a sibling: ${selector}`);
  }
 }
 const renderer=fs.readFileSync(path.join(__dirname,'../../scripts/render_canonical_site.cjs'),'utf8');
 assert.match(renderer,/for\(const file of \['tokens','shell','components','fixtures'\]\)/);
 assert.doesNotMatch(renderer,/home-draft/);
});
test('candidate modules do not import legacy CSS or force declarations',()=>{
 for(const file of ['tokens.css','shell.css','components.css','home-draft.css','fixtures.css']){
  const css=read(file);assert(!css.includes('!important'),file);
  assert(!/@import(?![^;]*fonts\.googleapis\.com)/.test(css),file);
 }
});
test('shell geometry and interaction faces have separate single owners',()=>{
 const shell=read('shell.css'),components=read('components.css'),fixtures=read('fixtures.css');
 assert.match(shell,/\.workspace\{/);assert.match(components,/\.atlas-btn,\.button\{/);
 assert(!/\.workspace\s*\{|\.shell\s*\{|\.commander\s*\{|\.atlas-btn\s*\{/.test(fixtures));
 assert.match(shell,/prefers-reduced-motion/);
 assert.match(read('tokens.css'),/--left:220px;--right:200px/);
});
test('registry integrity check catches duplicate identities and missing required metadata',()=>{
 assert.deepEqual(duplicates([{id:'same'},{id:'same'}],'id'),['same']);
 assert.deepEqual(missingFields({id:'record'},['id','image']),['image']);

 const posts=readJson('content/posts/index.json').records;
 const projects=readJson('content/projects/index.json').projects;
 const tools=readJson('content/online-tools/index.json').records;
 const publicPosts=posts.filter(row=>row.state==='published'&&row.indexable!==false);
 const publicTools=tools.filter(row=>row.state==='published'&&row.indexable!==false);
 for(const [name,rows]of [['posts',posts],['projects',projects],['tools',tools]]){
  for(const field of ['id','slug'])assert.deepEqual(duplicates(rows,field),[],`${name} duplicate ${field}`);
 }
 const metadataErrors=[];
 for(const [name,rows,fields]of [
  ['posts',publicPosts,['id','title','slug','kind','summary','localPath','publicUrl','image','imageAlt','tags','datePublished','dateModified','state','indexable']],
  ['projects',projects,['id','title','slug','summary','image']],
  ['tools',publicTools,['id','title','slug','kind','summary','localPath','publicUrl','image','imageAlt','tags','datePublished','dateModified','state','indexable']]
 ])for(const row of rows){const missing=missingFields(row,fields);if(missing.length)metadataErrors.push(`${name}/${row.slug}: ${missing.join(', ')}`);}
 assert.deepEqual(metadataErrors,[],'published registry metadata is incomplete');
 const canonicalUrls=[...publicPosts.map(row=>row.publicUrl),...publicTools.map(row=>row.publicUrl),...projects.map(row=>`https://www.pavelzosim.com/projects/${row.slug}/`)];
 assert.deepEqual([...new Set(canonicalUrls.filter((url,index)=>canonicalUrls.indexOf(url)!==index))],[],'duplicate public canonical URL');
});
test('registered article sources and representative media resolve to owned files or the media manifest',()=>{
 const manifest=new Set(Object.keys(readJson('scripts/media-manifest.json')));
 const posts=readJson('content/posts/index.json').records;
 const projects=readJson('content/projects/index.json').projects;
 const tools=readJson('content/online-tools/index.json').records;
 const sourcePath=localPath=>localPath.startsWith('/ui/atlas/')
  ?path.join(repositoryRoot,'lab','atlas-ui',localPath.slice('/ui/atlas/'.length))
  :path.join(repositoryRoot,localPath.replace(/^\//,''));
 const existsInRepository=localPath=>fs.existsSync(sourcePath(localPath));
 for(const row of posts)assert(existsInRepository(row.localPath),`article source missing: ${row.slug}`);
 for(const row of tools)assert(existsInRepository(row.localPath),`tool source missing: ${row.slug}`);
 for(const row of projects)assert(existsInRepository(`/projects/${row.slug}/index.html`),`project source missing: ${row.slug}`);
 for(const row of [...posts,...projects,...tools]){
  if(!row.image)continue;
  if(row.image.startsWith('/'))assert(existsInRepository(row.image),`image missing: ${row.slug} ${row.image}`);
  else if(row.image.startsWith('https://media.pavelzosim.com/'))assert(manifest.has(decodeURIComponent(new URL(row.image).pathname.slice(1))),`media manifest entry missing: ${row.slug} ${row.image}`);
 }
});
test('canonical tokens retain approved Atlas typography and navigation foundation',()=>{
 const tokens=read('tokens.css');
 assert.match(tokens,/--font:'JetBrains Mono','Courier New',monospace/);
 assert.match(tokens,/--body:14px;--ui:12px;--label:11px;--meta:10px/);
 assert.match(tokens,/--blue:#0000aa;--hover:rgba\(0,0,170,\.06\);--selected:rgba\(0,0,170,\.08\)/);
 assert.match(tokens,/--left:220px;--right:200px/);
 assert.match(tokens,/body\{[^}]*font:var\(--body\)\/1\.6 var\(--font\)/);
 assert.match(tokens,/:focus-visible\{outline:2px solid var\(--blue\)/);
});
test('canonical shared buttons retain enabled, disabled, focus, hover and pressed states',()=>{
 const tokens=read('tokens.css'),components=read('components.css');
 assert.match(tokens,/:focus-visible\{outline:2px solid var\(--blue\)/);
 assert.match(components,/\.atlas-btn:where\(:not\(:disabled\)\):hover/);
 assert.match(components,/\.atlas-btn:where\(:not\(:disabled\)\):active/);
 assert.match(components,/\.atlas-btn:disabled/);
 assert.match(components,/\.atlas-btn-shadow[^{}]*:has\(:disabled\)/);
});
