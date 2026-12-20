(() => {
  const cache = new Map();

  window.atlasFetchRegistry = (url) => {
    const embedded = document.getElementById('site-post-registry');
    if (embedded && url.endsWith('/content/posts/index.json')) {
      if (!cache.has(url)) cache.set(url, Promise.resolve(JSON.parse(embedded.textContent)));
      return cache.get(url);
    }
    if (!cache.has(url)) {
      cache.set(
        url,
        fetch(url, { cache: 'no-store' })
          .then((response) => {
            if (!response.ok) throw new Error(`Registry ${url} returned ${response.status}`);
            return response.json();
          })
          .catch((error) => {
            cache.delete(url);
            throw error;
          })
      );
    }
    return cache.get(url);
  };

  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  };

  const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
  const postUrl = post => {
    if (isLocal && post.slug && post.localPath?.startsWith('/content/posts/atlas-html/')) {
      return '/lab/atlas-ui/?page=article&slug=' + encodeURIComponent(post.slug);
    }
    return post.localPath || post.sourceUrl;
  };
  window.atlasPostUrl = postUrl;
  window.atlasRewriteLocalPostLinks = (root, records) => {
    if (!isLocal) return;
    const targets = new Map();
    for (const post of records) {
      const target = postUrl(post);
      if (!target?.startsWith('/lab/atlas-ui/')) continue;
      for (const path of [post.localPath, post.publicUrl]) {
        if (path) targets.set(new URL(path, location.origin).pathname, target);
      }
    }
    for (const link of root.querySelectorAll('a[href]:not([download])')) {
      if (link.origin !== location.origin) continue;
      const target = targets.get(link.pathname);
      if (target) link.setAttribute('href', target + link.hash);
    }
  };
  const recencyDate = post => post.siteDate || post.datePublished;
  const recencyKey = post => Date.parse(recencyDate(post)) || 0;
  const displayDate = iso => iso ? iso.slice(0, 7).replace('-', '.') : '—';

  // Renders a live "Latest ..." record-list: sorted by siteDate (falling back to
  // datePublished) descending, newest first, capped at `limit`. No per-post
  // homepage flag needed — a new published record appears on its own, the oldest
  // one already showing rolls off. `filter` narrows the eligible records beyond
  // the baseline published+indexable check (e.g. resource-only, or resource-excluded).
  window.atlasRenderRecentList = (target, records, { limit = 5, filter = () => true, preserveOrder = false } = {}) => {
    if (!target) return;
    target.replaceChildren();
    const eligible = records.filter(post => post.state === 'published' && post.indexable !== false && filter(post));
    if (!preserveOrder) eligible.sort((a, b) => recencyKey(b) - recencyKey(a));
    eligible
      .slice(0, limit)
      .forEach(post => {
        const row = make('a');
        row.href = postUrl(post);
        row.setAttribute('role', 'listitem');
        row.append(make('span', 'record-date', displayDate(recencyDate(post))));
        row.append(make('span', 'record-kind', post.kind.toUpperCase()));
        const main = make('span', 'record-main');
        main.append(make('strong', '', post.title));
        main.append(make('span', 'record-tags', post.tags.slice(0, 3).join(' · ')));
        row.append(main, make('span', 'record-arrow', '→'));
        target.append(row);
      });
  };
})();
