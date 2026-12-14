const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const articlePath = path.join(__dirname, '../content/posts/atlas-html/frame-budget-and-frame-pacing.html');
const html = fs.readFileSync(articlePath, 'utf8');

test('Frame Budget article keeps an accessible static fallback and unique IDs', () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length, 'article IDs must be unique');
  assert.match(html, /data-rendering-lab="frame-budget"/);
  assert.match(html, /<svg[^>]*data-frame-budget-timeline/);
  assert.match(html, /data-frame-budget-controls disabled/);
  assert.match(html, /data-frame-budget-value="latency"/);
  assert.match(html, /data-frame-budget-value="framesInFlight"/);
  assert.doesNotMatch(html, /<script\b(?![^>]*application\/ld\+json)/i, 'article must not add a page-local script');
  assert.doesNotMatch(html, /<style\b/i, 'article must not add page-local CSS');
});
