const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {test}=require('node:test');
const assert=require('node:assert/strict');

const registry=JSON.parse(readFileSync(resolve(__dirname,'../../content/online-tools/index.json'),'utf8'));
const published=registry.records.filter(r=>r.state==='published'&&r.indexable!==false);

test('each published Online Tool has one shared plate definition for three variants',async()=>{
 const {plates,renderTechnicalPlate}=await import('./technical-plate.js');
 assert.equal(published.length,8);
 assert.deepEqual(Object.keys(plates).sort(),published.map(row=>row.slug).sort());
 const drawings=new Set();
 for(const {slug} of published){
  const animated=renderTechnicalPlate(slug,'animated');
  const full=renderTechnicalPlate(slug,'static');
  const compact=renderTechnicalPlate(slug,'thumbnail');
  assert.equal(animated.replace('="animated"','="static"'),full,slug);
  assert.match(full,/viewBox="0 0 360 224" role="img" aria-label="[^"]+"/,slug);
  assert.match(compact,/viewBox="0 0 360 120" aria-hidden="true"/,slug);
  assert.doesNotMatch(compact,/<text|tp-transit/);
  assert.doesNotMatch(full+compact,/\sid=|<script|<image|url\(#/);
  assert.doesNotMatch(full+compact,/data-plate-running/);
  drawings.add(full.replace(/aria-label="[^"]+"/,''));
 }
 assert.equal(drawings.size,8);
 assert.equal(renderTechnicalPlate('not-a-tool','static'),'');
});

test('static reference is regenerated from the same complete set and requires no JavaScript',async()=>{
 const {staticPlateDocument}=await import('../../scripts/render-technical-plates.mjs');
 const saved=readFileSync(resolve(__dirname,'technical-plates-static.html'),'utf8');
 assert.equal(saved,staticPlateDocument(registry.records));
 assert.equal((saved.match(/data-plate-variant="static"/g)||[]).length,8);
 assert.doesNotMatch(saved,/<script|data-plate-running/);
});

test('representative plates document the exact encoding and example totals',async()=>{
 const {renderTechnicalPlate}=await import('./technical-plate.js');
 const full=slug=>renderTechnicalPlate(slug,'static');
 assert.match(full('image-compressor'),/SAME RESOLUTION[\s\S]*ILLUSTRATIVE/);
 assert.match(full('pbr-channel-packer'),/R \/ AO[\s\S]*G \/ RGH[\s\S]*B \/ MET/);
 assert.match(full('sdf-texture-generator'),/INSIDE  \+[\s\S]*OUTSIDE −/);
 assert.match(full('shader-memory-layout'),/48 B \/ 24 B PAD[\s\S]*32 B \/ 8 B PAD[\s\S]*33\.3%/);
});
