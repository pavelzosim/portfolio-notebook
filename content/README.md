# Content repository

This directory owns portfolio content and its registries. The approved canonical presentation is rendered from `lab/atlas-ui/`; `styles/` remains responsible for existing compatibility and specialized stylesheet entry points. See [`ARCHITECTURE.md`](../ARCHITECTURE.md) for the source-to-build map.

## Layout

- `posts/index.json` — article registry and canonical source/route metadata
- `posts/atlas-html/` — published article HTML source documents
- `posts/drafts/` — local draft material, excluded from the production build
- `projects/index.json` — project registry; detail sources are under `../projects/<slug>/`
- `pages/` — long-lived About and Contact copy
- `templates/` — existing content-index and project template inputs; there is no article template here
- `../public/media/` — repository-owned images, video posters, and downloadable files

## Post contract

Published article metadata is owned by `posts/index.json`; article bodies are HTML source documents under `posts/atlas-html/`. Registry fields and publication-state rules are defined in [`guides/seo-indexing-analytics.md`](guides/seo-indexing-analytics.md), and article structure and validation rules are defined in [`guides/article-authoring.md`](guides/article-authoring.md). Draft formats may vary; do not infer public status or route from front matter alone.

## Homepage visibility

`posts/index.json` is the registry for migrated HTML posts. The "Latest ..." record-list in three homepage sections is fully automatic, via `window.atlasRenderRecentList` (`scripts/post-registry.js`): every `published`, indexable record is eligible, sorted by `siteDate` (falling back to `datePublished`) descending, newest five shown. Nothing to add or maintain per post — a new post appears at the top on its own, and the oldest one rolls off.

| Section | List scope |
| --- | --- |
| § 02 Recent notes | every published record |
| § 04 Procedural environments (card strip) | curated: records with `environmentHome.highlight`, ordered by `rank`, up to four with an `image` |
| § 06 Tools and assets ("Latest · in progress") | `resource: true` only |
| § 07 Blog ("Latest · recent notes") | `resource` excluded (keeps it distinct from § 06) |

To feature an article in § 04, add `"environmentHome": { "highlight": true, "rank": 10 }` to its record (lower rank appears first). The `procedural-environments` tag is separate: it powers the "all environment notes" link (`/blog/?tag=procedural-environments`) and the `environments` link in § 08 Technical specialization, so keep it on every environment article.

Only set `siteDate` when a post's `datePublished` is a historical/backdated date (e.g. R&D work written up long after it was made) and you need the post to sort by when it was actually added to the site rather than by that historical date.

**Highlights** (the four-card strips in § 02 and § 06) are still manually curated — add a `homepage` object (or `toolsHome` for § 06) to feature a post there:

```json
"homepage": { "highlight": true, "rank": 10 }
"toolsHome": { "highlight": true, "rank": 10, "highlightKind": "TOOL · PYTHON", "blurb": "Short pitch line" }
```

`toolsHome.actionLabel` is optional too (default `Download →`) — use it for entries that have notes but no download yet, e.g. `"Read notes →"`.

§ 06 links only to posts on this site; Gumroad listings belong to the sidebar shelf (`data-gumroad-shelf`), not the Tools carousel.

- `highlight` places the post in the four-card strip.
- `rank` controls the order within the strip; lower values appear first.
- § 07's own four-card strip and § 03 Selected Projects' "Latest · in progress" list are both still hand-authored directly in `index.html` — § 03 isn't a clean 1:1 mapping onto registry records (it mixes project-status narrative with post links), so it's deliberately left out of this automation.
