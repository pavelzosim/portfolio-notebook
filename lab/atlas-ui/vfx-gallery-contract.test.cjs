const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {test} = require('node:test');
const {records} = require('../../content/vfx/index.json');
const manifest = require('../../scripts/media-manifest.json');
const {records: posts} = require('../../content/posts/index.json');
const {projects} = require('../../content/projects/index.json');

test('Home Draft gallery preserves all existing video and poster pairs and the highlight order', () => {
 const source = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8');
 const figures = [...source.matchAll(/<figure class="vfx-loop"( hidden)?><video ([^>]+)><\/video><figcaption><span>([^<]+)/g)];
 const ordered = [...records].sort((a, b) => a.homepage.rank - b.homepage.rank);
 assert.equal(records.length, 23);
 assert.equal(new Set(records.map(record => record.id)).size, 23);
 assert.equal(new Set(records.map(record => record.homepage.rank)).size, 23);
 assert.equal(records.filter(record => record.homepage.highlight).length, 8);
 assert.deepEqual(ordered.map(record => [record.id, record.video, record.poster, record.homepage.highlight]),
  figures.map(([, hidden, video, id]) => [id, video.match(/data-src="([^"]+)"/)[1], video.match(/poster="([^"]+)"/)[1], !hidden]));
 for (const record of records) {
  assert.equal(record.state, 'published');
  for (const media of [record.video, record.poster]) assert(Object.hasOwn(manifest, media.replace('/public/media/', '')), media);
  assert(record.relatedArticles.every(id => posts.some(post => post.id === id && post.state === 'published' && post.indexable !== false)), record.id);
  assert(record.relatedProjects.every(id => projects.some(project => project.id === id)), record.id);
 }
});
