const assert = require('node:assert/strict');
const {test} = require('node:test');
const {records} = require('../../content/posts/index.json');
const {projects} = require('../../content/projects/index.json');

test('publication and project disciplines use unique controlled values', async () => {
 const {disciplineTitles} = await import('./editorial-index.js');
 for (const registry of [records, projects]) {
  assert.equal(new Set(registry.map(record => record.id)).size, registry.length);
  for (const record of registry) {
   assert(Array.isArray(record.disciplines), record.id);
   assert.equal(new Set(record.disciplines).size, record.disciplines.length, record.id);
   assert(record.disciplines.every(key => Object.hasOwn(disciplineTitles, key)), record.id);
  }
 }
 assert(records.some(record => record.disciplines.length > 1));
 assert(projects.some(project => project.disciplines.length > 1));
});

test('discipline indexes combine sections and group only eligible series parts', async () => {
 const {editorialIndex} = await import('./editorial-index.js');
 const options = {discipline:'procedural-environments'};
 const rows = editorialIndex(records, null, options);
 assert.deepEqual(rows.map(row => row.id), ['NOTE-018','CASE-001','NOTE-015']);
 assert.deepEqual(rows[0].tags, ['Parts 01–05']);
 assert.equal(rows[0].publicUrl, records.find(record => record.id === 'NOTE-018').publicUrl);
 assert.deepEqual(editorialIndex(records,'articles',options).map(row => row.id), ['NOTE-015']);
 const withoutPart = records.map(record => record.id === 'RND-004' ? {...record,state:'archived'} : record);
 assert.deepEqual(editorialIndex(withoutPart,null,options)[0].tags, ['Parts 01, 03–05']);
});

test('alphabetical Tools & Assets index groups series before taking the first five', async () => {
 const {editorialIndex} = await import('./editorial-index.js');
 const tools = editorialIndex(records, 'tools-assets', {sort:'title'});
 assert.deepEqual(tools.map(record => record.id), ['TOOL-009','TOOL-007','TOOL-002','TOOL-003','TOOL-004']);
 const chapter = (id, order, title) => ({
  id, section:'tools-assets', state:'published', title, datePublished:'2026-01-01',
  series:{slug:'workflow', title:'Assembly Workflow', order},
 });
 const withSeries = editorialIndex([...records, chapter('PART-2', 2, 'AAA chapter'), chapter('PART-1', 1, 'ZZZ chapter')], 'tools-assets', {sort:'title'});
 assert.equal(withSeries[0].title, 'Assembly Workflow');
 assert.equal(withSeries[0].id, 'PART-1');
 assert.deepEqual(withSeries[0].tags, ['Parts 01–02']);
 assert.equal(withSeries.length, 5);
});
