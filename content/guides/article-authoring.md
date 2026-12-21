# Atlas Article Authoring Contract

Status: canonical

Revision: 2026.10

Visual reference: `/blog/style-guide/`

Approved design authority (2026-10-23): `/lab/atlas-ui/?page=components` until explicitly migrated to the public Style Guide. Inspect it before writing or editing an article. Reuse its components and shared styles; do not create article-local variants. Missing elements require user review first, then registration in the Style Guide and shared implementation before use. Legacy public examples do not override the approved catalogue.

Rules index: `/content/guides/README.md`

UI and UX contract: `/content/guides/ui-ux-design-system.md`

SEO and publication contract: `/content/guides/seo-indexing-analytics.md`

Read this document before drafting, converting, or editing a technical article in this repository.

## Purpose

Atlas articles are engineering records: implementation notes, R&D logs, breakdowns, references, and reusable production knowledge. They must read like technical documentation, not product landing pages.

## Required document order

1. Context or problem.
2. Production constraints and assumptions.
3. Technical approach and implementation.
4. Evidence: code, measurements, diagrams, images, or video.
5. Result, limitations, and reusable lessons.
6. References.

Omit a section only when it genuinely does not apply. Do not invent missing information.

## Source and rendering pipeline

- The authoritative article metadata is `/content/posts/index.json`. A published article's `localPath` normally points to `/content/posts/atlas-html/<slug>.html`; preserve its stable `slug`, `publicUrl`, `id`, dates, tags, summary, and state.
- Author and edit the existing HTML source. Do not create an alternate article shell, duplicate article template, page-local stylesheet, or article rendering pipeline.
- The local Atlas review route is `/lab/atlas-ui/?page=article&slug=<slug>`. Inspect the rendered route and approved catalogue when reviewing article presentation. Draft records, when present in the lab registry, remain drafts and are not public records.
- `lab/atlas-ui/article-revisions.json` may select an approved editorial revision source under `lab/atlas-ui/articles/`. Confirm whether a record has an entry before editing its source; keep registry metadata and the selected source consistent.
- The lab's `preview.js` selects the registry record, reads the source through `source-document.js`, extracts the article body with `article-adapter.js`, and composes the approved shell and shared article features. `article-adapter.js` maps supported source structures to shared faces and behavior while preserving content; it does not import legacy article CSS.
- `scripts/build_github_pages.py` prepares public route inputs and a source map, then invokes `scripts/render_canonical_site.cjs` against the same Atlas renderer. The build writes complete static article content at canonical routes; JavaScript enhances interactions. Do not edit `_site/` directly.
- Source HTML contains article content and the structures it needs. Shared code owns the passport, outline/navigation, related records, share controls, and common shell behavior. Follow the owners in `ARCHITECTURE.md`; do not hand-copy generated navigation or metadata blocks into records.
- When an article belongs to an ordered tutorial or research sequence, register an explicit `series` object; do not use the broader topical `group` as a substitute.
- Use local repository paths for media and documents.
- Keep slugs lowercase and hyphen-separated.

### Series metadata

Use this optional registry shape for ordered lessons, chapters, or connected R&D records:

```json
"series": {
  "slug": "from-file-to-pixel",
  "title": "From File to Pixel",
  "order": 1
}
```

- `slug` is the stable machine identifier shared by every entry in the series.
- `title` is the reader-facing group heading on the Blog index.
- `order` is the intended reading sequence, independent of publication date.
- Keep `group` for broad subject classification such as `shaders`, `pipeline`, or `procedural`.
- Omit `series` for standalone records; the index places them under `Independent records`.

## Typography

- JetBrains Mono is the article font.
- One `h1` identifies the document.
- `h2` defines major article sections and populates the left navigation.
- `h3` defines subsections and inherits its section number (01.01, 01.02).
- Write heading titles without manual section numbers. Atlas supplies the numbering. Refer to other sections by name and link to their anchors so the reference survives reordering.
- `h4` is a small local label; do not use it to skip hierarchy.
- Keep short progress notes compact: do not create a numbered section for each paragraph. Use a titled data table for repeated field/value facts and keep explanations of media inside that media's caption. Keep 20 px before a section’s closing rule and 40 px after it. Set regular article prose to 14 px / 1.55 at full inner width with 20 px between paragraphs.
- Keep paragraphs focused. Prefer concrete implementation language over promotional claims.
- Visible article passport metadata is log ID, project/topic and one current date: use dateModified when present, otherwise datePublished. Do not repeat visible author and creation-date fields; retain authorship and dates in the registry and structured metadata.
- Use `.atlas-code-inline` for identifiers, file names, API calls, and short expressions. Align trailing comments at the same four-column tab stop within a snippet.

## Components

| Purpose | Canonical markup |
| --- | --- |
| Article content | `.atlas-container > .content-block` |
| Neutral note | `.atlas-callout.atlas-callout--note` |
| Critical limitation | `.atlas-callout.atlas-callout--important` |
| Caution | `.atlas-callout.atlas-callout--warning` |
| Validated result | `.atlas-callout.atlas-callout--success` |
| Quote/reference point | `.atlas-callout.atlas-callout--quote` |
| Code | `pre.atlas-code-block > code` |
| Formula | `.atlas-math-block` |
| Comparison | `.comparison-matrix > .comp-col` |
| Data table | `.atlas-table-frame > table.atlas-table` |
| Single image/video | `figure.media-frame` |
| Gallery | `.media-frame > .gallery-grid` |
| Image slider | `.media-frame.atlas-image-slider[data-image-slider]` |
| Article header | `#site-passport > .passport-bp` |
| Article passport | `.article-passport`, rendered by `lab/atlas-ui/article-passport.js` |
| Article outline and heading navigation | shared renderer and `lab/atlas-ui/article-navigation.js` |
| Share actions | shared behavior in `lab/atlas-ui/share-controls.js` |
| Related records | `lab/atlas-ui/related-records.js`, selected from registry records |
| Article source boundary | authored `.atlas-eof-divider` where applicable; preserve it as source content |
| Quiet dither action | `.atlas-btn-shadow > .atlas-btn.atlas-btn--quiet` |
| Geometry schematic | `figure.atlas-schematic` with inline accessible SVG and text legend |
| Live interactive embed | `.atlas-interactive-frame` |
| Inline technical parameter | `.atlas-param` |
| Primary action | `.atlas-btn` |
| Secondary action | `.atlas-btn--ghost` or `.atlas-btn--bracket` |
| References | `.atlas-refs > .atlas-ref-list` |
| Major divider | `.atlas-section-break` |
| Document end | `.atlas-eof-divider` |
| Table of contents | `.atlas-toc > .atlas-toc__list` |
| System diagram | `.atlas-uml-diag` |
| Interactive parameter UI | `.atlas-shader-panel` |

### Diagram labels and strokes

Use [Sin, Cos and Tan](https://www.pavelzosim.com/post/sin-cos-tan/) as the reference for article graphs, timelines and system diagrams. Measure rendered CSS pixels after SVG scaling. Labels use 12 px and secondary values use 10 px, both capped at body size. Below 420 px of canvas width, scale both down proportionally. Grids and leaders use 0.75 px, axes and outlines 1 px, primary curves 1.75 px. Keep strokes independent of SVG scale.

Use a direct SVG child with a viewBox in `.atlas-schematic__canvas` or `.atlas-uml-diag`. Use `font-size="10"` for detail, `.atlas-schematic__leader` for guides and `.atlas-schematic__primary` for primary curves. Use shared tokens and setupArticleSchematics. Check clipping and overlaps at mobile and desktop widths.

### Texture memory map

Show the texture total at the right of the legend. Use 25% red over the surface for texture data and 1 px muted cell borders. Hatching marks the rest of each scale, never free memory. On the 720-unit SVG grid, inset the legend 12 units from each edge and 17 from the top. Use 24 × 16 swatches, a divider at y = 49 and a scale group starting at y = 60. Use the shared textureMap renderer in memory-layout-view.js with a unique ID. Fill partial cells proportionally using --schematic-red. Use 16 cells of 2 MiB per row and sum unrounded values before rounding the total. Keep byte-layout density colors separate.

## Navigation and content boundaries

- Place `.atlas-toc` after the article passport only when the record is long enough to require scanning navigation.
- Build TOC entries from unique heading anchors. H2 uses a numbered index, H3 uses `—`, and H4 uses `·`.
- Place `.atlas-section-break` at the end of a completed H2 content block before the next H2. Its `data-index` must name the section that just ended, for example `// § 04`.
- Do not place section breaks between ordinary paragraphs, media belonging to the same section, or H3/H4 subsections.
- Use `.atlas-eof-divider` exactly once after the final content and references to close the complete article. Preserve this boundary in the source; do not rely on an undocumented renderer fallback.
- Place the generated Share and Related/Latest afterword after the authored record and before the shared site footer. Do not copy this markup into individual articles.
- Keep the generated article-end marker between authored content and the afterword. It is the visual boundary between the record and discovery/navigation UI.
- Keep Related/Latest compact: two horizontal cards per row on desktop and one per row on narrow screens.
- Every article and project detail must end with exactly two distinct other-record cards after EOF and Share (where present), outside numbered content. Reuse the approved shared renderer; exclude the current record and fall back to the closest available records instead of omitting this block when exact matches are absent. In branch review the owner is `lab/atlas-ui/related-records.js`.
- Do not hand-author footer link groups or the global command bar inside individual articles.
- Rank related records by shared tags, group, and content kind; use the latest registry records as fallback when the relationship is weak.
- Build social-share URLs from the article's canonical production URL, never from a local or GitHub Pages preview URL.

## CSS contract

- Do not use forced declarations. Resolve conflicts through module order, component scope, and explicit state or modifier classes.
- Article source documents do not own presentation CSS. Reuse the approved component faces in `lab/atlas-ui/components.css` and behavior in the shared lab modules.
- Do not add page-specific CSS or style attributes to article sources. If an existing face needs correction, identify its canonical owner using `ARCHITECTURE.md` and follow the UI/UX contract.
- `/styles/atlas.css` and `/styles/framework/` serve the existing compatibility/style entry points; they are not the canonical article renderer's component source.
- Increase the relevant cache version when a published stylesheet or orchestrator changes.

## Media rules

- Copy media into `/public/media/posts/<slug>/`.
- Use meaningful filenames when practical.
- Every image needs descriptive `alt` text.
- Every evidentiary image or video needs a caption explaining what to inspect.
- Use `object-fit: contain`; do not crop technical evidence.
- Use `loading="lazy"` except for the first important image.
- Set every native `<video>` to `muted` by default; controls may still let the reader opt into sound.
- Prefer WebM/MP4 for video loops and PNG/JPEG/WebP/GIF only when appropriate to the source.
- Never hotlink Wix media in a finished local record.

## Color and geometry

- Beige paper background and low-opacity dotted grid.
- Square corners and one-pixel borders.
- Black/near-black text.
- Use `--atlas-accent` (`#0000AA`) only for interactive UI: buttons, focus, selected navigation, and link hover.
- Use `--atlas-crit` (`#8B0000`) only for errors, breaking changes, production risks, and critical callouts.
- Green for confirmed success, amber for caution.
- Use the spacing rhythm `4 / 8 / 12 / 16 / 22 / 32 / 56` pixels.
- No decorative gradients, glass effects, floating cards, or marketing hero treatments.
- Dithering is allowed only as a deliberate Commander-style interaction shadow/pattern.

## Content integrity

- Do not invent clients, awards, measurements, responsibilities, outcomes, or tools.
- Distinguish personal contribution from team output.
- Preserve confidentiality and label intentionally omitted production details.
- Link primary technical sources when available.
- Remove Wix-only navigation and source-record links after migration.
- Validate every local link and asset before publication.

## Existing source pattern

There is no standalone article-template file. Use an existing source in `content/posts/atlas-html/` as a structural reference, select markup from the approved Atlas catalogue, and preserve the source content boundaries. The canonical renderer adapts supported source markup into the shared article composition. If the available source patterns do not express a needed structure, stop and propose a renderer/component change separately; do not invent a second template or add article-local CSS.

## Publication handoff

Prepare English drafts for the selected channels alongside each article using the [social publishing guide](social-publishing.md). Include the drafts in the publication handoff. Publishing the article does not authorize posting to social accounts.

## Validation checklist

- [ ] The SEO and indexing migration gate passes.
- [ ] Registry entry, title, description, slug, canonical URL, and tags agree.
- [ ] Heading hierarchy is sequential and produces a useful sidebar.
- [ ] All media is local, uncropped, captioned, and accessible.
- [ ] Code is text, not an image.
- [ ] Links point to local indexes or valid external primary sources.
- [ ] Desktop and mobile layouts have been visually checked.
- [ ] GitHub Pages build validation passes.
