const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const repoRoot = path.resolve(__dirname, '..');
const root = path.join(repoRoot, 'styles');
const cssRoots = [root, path.join(repoRoot, 'lab', 'atlas-ui')];
const excludedHtmlDirs = new Set(['.git', '_site', 'node_modules', 'vendor', 'vendors', 'third-party', 'third_party', 'tmp', 'dist', 'build', 'coverage']);
test('supporting controls exclude disabled buttons from interactive states', () => {
  const css = fs.readFileSync(path.join(root, 'framework', 'quiet-controls.css'), 'utf8');
  for (const selector of css.matchAll(/([^{}]+)\{/g)) {
    if (/:(hover|focus-visible|active)\b/.test(selector[1])) {
      assert.match(selector[1], /:not\(:disabled\)/);
    }
  }
});
function files(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? files(file) : file.endsWith('.css') ? [file] : [];
  });
}

function sourceFiles(directory, extension, excludedDirs = new Set()) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return excludedDirs.has(entry.name.toLowerCase()) ? [] : sourceFiles(file, extension, excludedDirs);
    return entry.isFile() && file.toLowerCase().endsWith(extension) ? [file] : [];
  });
}

function normalizeCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\\([\da-f]{1,6})[\t\n\f\r ]?/gi, (_match, code) => {
      const point = parseInt(code, 16);
      return point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff) ? String.fromCodePoint(point) : '\ufffd';
    })
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '');
}

function decodeCssAttribute(value) {
  return value
    .replace(/&excl;/gi, '!')
    .replace(/&#(?:x([\da-f]{1,6})|(\d{1,7}));?/gi, (_match, hex, decimal) => {
      const point = parseInt(hex || decimal, hex ? 16 : 10);
      return point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff) ? String.fromCodePoint(point) : '';
    });
}

function hasImportant(css) {
  return /!\s*important\b/i.test(normalizeCss(css));
}

function inlineCssFromHtml(html) {
  const source = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
  const declarations = [...source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)].map(match => match[1]);
  for (const match of source.matchAll(/\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
    declarations.push(decodeCssAttribute(match[1] ?? match[2] ?? match[3] ?? ''));
  }
  return declarations;
}

test('forced declaration scanner detects stylesheet and inline CSS without text/comment false positives', () => {
  assert.equal(hasImportant('.x{color:red!important}'), true);
  assert.equal(hasImportant('.x{color:red !/**/imp\\6frtant}'), true);
  assert.equal(inlineCssFromHtml('<div style="color:red&#33;important"></div>').some(hasImportant), true);
  assert.equal(hasImportant('.x{content:"!important"}/* !important */'), false);
  assert.equal(inlineCssFromHtml('<style>.x{margin:0 !important}</style>').some(hasImportant), true);
  assert.equal(inlineCssFromHtml('<div style="color:red!important"></div>').some(hasImportant), true);
  assert.equal(inlineCssFromHtml('<div style=color:red!important></div>').some(hasImportant), true);
  assert.equal(inlineCssFromHtml('<script>const s="<style>.x{color:red!important}</style>"</script><!-- <style>.x{color:red!important}</style> -->').some(hasImportant), false);
});

test('project-owned stylesheets contain no forced declarations', () => {
  const files = cssRoots.flatMap(directory => sourceFiles(directory, '.css', new Set(['.git', 'node_modules', 'vendor', 'vendors', 'third-party', 'third_party'])));
  assert.ok(files.length, 'expected project CSS sources');
  for (const file of files) {
    assert.equal(hasImportant(fs.readFileSync(file, 'utf8')), false, path.relative(repoRoot, file));
  }
});

test('authored HTML style blocks and style attributes contain no forced declarations', () => {
  const files = sourceFiles(repoRoot, '.html', excludedHtmlDirs);
  assert.ok(files.length, 'expected authored HTML sources');
  for (const file of files) {
    const violations = inlineCssFromHtml(fs.readFileSync(file, 'utf8')).filter(hasImportant);
    assert.equal(violations.length, 0, path.relative(repoRoot, file));
  }
});
test('visually-hidden heading has one canonical definition', () => {
  const definitions = files(root).filter(file => /\.seo-heading\s*\{/.test(fs.readFileSync(file, 'utf8')));
  assert.deepEqual(definitions, [path.join(root, 'framework', 'accessibility.css')]);
});
test('all page entry points load the canonical navigation tokens', () => {
  function imports(file, seen = new Set()) {
    if (seen.has(file)) return seen;
    seen.add(file);
    const css = fs.readFileSync(file, 'utf8');
    for (const match of css.matchAll(/@import\s+url\(["']([^"']+)["']\)/g)) {
      if (/^https?:/.test(match[1])) continue;
      imports(path.resolve(path.dirname(file), match[1].split('?')[0]), seen);
    }
    return seen;
  }
  const tokens = path.join(root, 'theme', 'navigation-tokens.css');
  for (const entry of ['atlas.css', 'indexes.css', 'projects.css', 'posts.css', 'legacy-posts.css']) {
    assert.ok(imports(path.join(root, entry)).has(tokens), entry);
  }
  const definitions = files(root).filter(file => /--atlas-nav-hover\s*:/.test(fs.readFileSync(file, 'utf8')));
  assert.deepEqual(definitions, [tokens]);
});
