# Repository architecture

## Source-of-truth map

| Responsibility | Authoritative owner |
| --- | --- |
| Agent entry point and repository-wide work rules | `AGENTS.md` |
| Current architecture, file ownership, build and release path | `ARCHITECTURE.md` |
| Contract routing | `content/guides/README.md` |
| Approved Atlas visual decisions and review rules | `lab/atlas-ui/REVIEW-RULES.md` and the rendered `/lab/atlas-ui/?page=components` catalogue |
| Atlas design tokens, shell and component faces | `lab/atlas-ui/tokens.css`, `shell.css`, `components.css` |
| Shared component behavior and article adaptation | Modules in `lab/atlas-ui/`; see the relevant module and imports |
| Article authoring and acceptance | `content/guides/article-authoring.md` |
| Public metadata, routes, indexing and analytics | `content/guides/seo-indexing-analytics.md` |
| Article metadata and canonical source paths | `content/posts/index.json` |
| Published article source documents | `content/posts/atlas-html/<slug>.html` |
| Project metadata and detail source documents | `content/projects/index.json` and `projects/<slug>/index.html` |
| Media source organization and restoration | `public/media/`, `scripts/media-manifest.json`, `scripts/media_cdn.py` |
| Production build and static-site transformations | `scripts/build_github_pages.py` |
| Canonical Atlas page rendering | `scripts/render_canonical_site.cjs` using `lab/atlas-ui/` |
| Generated output | `_site/` (never edit directly) |
| Quality-check definitions | `scripts/`, `lab/atlas-ui/*.test.cjs`, and `.github/workflows/pages.yml` |
| Built-site SEO/link and canonical-browser audits | `scripts/audit_site.py` and `scripts/audit_canonical_browser.cjs` |
| Production release workflow | `.github/workflows/pages.yml` |

When a responsibility changes, update its existing owner and links from this map. Do not create a parallel registry, renderer, component library, stylesheet, or contract for the same responsibility.

## Article source, adaptation, and rendering

Published article records in `content/posts/index.json` identify their source with `localPath`, their stable route with `publicUrl`, and their metadata with registry fields. The normal source is `content/posts/atlas-html/<slug>.html`. The optional `lab/atlas-ui/article-revisions.json` maps a record to an explicitly maintained editorial revision under `lab/atlas-ui/articles/`; it does not define a second article template.

The lab preview selects a registry record in `lab/atlas-ui/preview.js`, reads its source through `source-document.js`, and builds the Atlas document shell and metadata from the shared lab modules. `article-adapter.js` extracts the source content, adapts supported legacy structures to approved components, and attaches shared code, table, and media behavior. It preserves article content while excluding source shell/style/script nodes and authored inline style attributes. Optional Prism and MathJax enhancement is loaded from the source document's declared scripts.

For production, `scripts/build_github_pages.py` copies the site inputs, materializes canonical routes and shared Atlas assets, and prepares a source map. It invokes `scripts/render_canonical_site.cjs`, which loads the lab renderer against the source documents and writes complete static HTML at the public routes. JavaScript enhances controls; it is not the sole source of article body content. The build then applies path, analytics, indexing, redirect and sitemap transformations and validates the generated site. The lab review harness itself is not published as a public route; approved catalogue assets are copied to `_site/ui/atlas/`.

`content/templates/content-index.html` and `content/templates/project-page.html` are existing non-article template inputs. There is no `content/templates/atlas-post.html`; do not refer to it or create a replacement without an explicitly approved architecture change. The `--legacy` build option is for comparison with the previous design, not the canonical production renderer.

## Styles and components

`lab/atlas-ui/` is the approved canonical component implementation used by both the review harness and production renderer. Its key CSS owners are `tokens.css` (tokens), `shell.css` (workspace shell and layout), and `components.css` (component faces). `fixtures.css` arranges catalogue examples; it is not an additional component owner. Shared behavior lives in the lab's JavaScript modules.

The `styles/` tree contains the compatibility and existing non-canonical page entry points. `styles/atlas.css` orchestrates the shared Atlas framework and homepage modules. `indexes.css`, `projects.css`, `posts.css`, and `legacy-posts.css` are specialized entry points. `home.css` remains a compatibility shim for existing embeds and cached URLs. Follow each entry point's imports and the current CSS contract tests; do not duplicate a canonical lab component in `styles/` or a page source.

Navigation state colors are owned by `styles/theme/navigation-tokens.css` for stylesheets that consume the legacy/shared style entry points. Canonical lab component tokens are owned by `lab/atlas-ui/tokens.css`. Keep these boundaries intact; changes to compatibility styling do not silently redefine the approved canonical catalogue.

## Content and media

Content and presentation have separate owners. The public article registry is `content/posts/index.json`; project records are in `content/projects/index.json`; online tool metadata is in `content/online-tools/index.json`. Public article source HTML is under `content/posts/atlas-html/`; drafts are under `content/posts/drafts/` and are excluded by the build. The content directories also contain pages and specialized authoring inputs. Use the registry rather than repeating shared record metadata in templates.

Published media belongs under `public/media/posts/<slug>/`, `projects/<slug>/`, `reel/`, or `shared/`, according to ownership. `scripts/media-manifest.json` records media restoration inputs. Use `scripts/media_cdn.py` to restore verified public media for local build/review. Do not move, delete, rename, or upload media without checking source references, the manifest, published paths, and authorization.

## Build, checks, and release

Local preview and production builds use `scripts/build_github_pages.py`; Python, Node.js, and the pinned Playwright renderer/browser are required. `_site/` is generated output. Production build and audit steps are defined in `.github/workflows/pages.yml`; the workflow deploys after the build job succeeds. It runs on pushes to `main` and also supports `workflow_dispatch`. Verify repository/environment settings before relying on a branch restriction for manual dispatch; the workflow file itself does not add one.

Existing checks are the quality gate foundation: CSS/navigation contracts, Atlas component and registry tests, tool algorithm tests, SEO/link audit, and canonical browser/tool audits. Run the applicable existing checks for implementation work and report exact results. Do not duplicate test suites for the same contract or claim tests were run when they were only inspected.

Production publication is separate from local review and build approval. Preserve the user's branch and working changes. Before any release action, confirm its exact candidate and obtain explicit release authorization. After an authorized release, verify workflow completion and the affected production routes; do not infer release success from a local build.
