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

### Current production UI reference

The currently rendered page at https://www.pavelzosim.com/ is the sole source of truth for the site's current visual and functional state. UI parity reviews compare that live page directly with the draft using the same viewport, browser zoom, and interface state. Repository `index.html`, legacy CSS, unused components, and historical implementations are not evidence of the current production UI. The Atlas Style Guide and its review rules own the implementation constraints for an Atlas candidate; they do not supersede the live production page as the reference for current behavior and appearance.

### Homepage Highlights & Index

For homepage sections with a Highlights and Index pair, inherit the editorial Highlights selection and order from the live production page unless the author approves a change. Show up to four Highlights and up to five eligible Index entries from the section’s existing registry. By default, generate the Index in alphabetical order by displayed title, grouping published, indexable parts of each series in a single entry. Keep section-specific ordering where separately approved. A record may appear in both views. Keep its permanent registry ID and canonical destination, omit empty cards, and link Browse All to the full published catalogue.

Online Tools remains a separate section with its existing catalogue. Preserve the existing Gumroad integration and commercial destinations when updating Tools & Assets.

### Professional disciplines

The publication and project registries own the `disciplines` array. Allowed keys are `technical-art`, `procedural-environments`, and `realtime-vfx`. Use each key at most once per record. An empty array is valid when the record does not demonstrate one of the defined disciplines. Assign keys from the actual material or documented personal contribution. Editorial sections, content types, tags, and series retain their existing responsibilities.

The draft catalogue accepts a `discipline` filter independently of `section` and excludes archived and non-indexable publications. Home indexes use the same publication eligibility and group matching parts by existing series IDs. Future portfolios at `/technical-art/`, `/procedural-environments/`, and `/realtime-vfx/` can select publications and projects from these same registries, retaining canonical destinations and one item per record ID. These routes are reserved for a later phase.

## Article source, adaptation, and rendering

Published article records in `content/posts/index.json` identify their source with `localPath`, their stable route with `publicUrl`, and their metadata with registry fields. The normal source is `content/posts/atlas-html/<slug>.html`. The optional `lab/atlas-ui/article-revisions.json` maps a record to an explicitly maintained editorial revision under `lab/atlas-ui/articles/`; it does not define a second article template.

The lab preview selects a registry record in `lab/atlas-ui/preview.js`, reads its source through `source-document.js`, and builds the Atlas document shell and metadata from the shared lab modules. `article-adapter.js` extracts the source content, adapts supported legacy structures to approved components, and attaches shared code, table, and media behavior. It preserves article content while excluding source shell/style/script nodes and authored inline style attributes. Optional Prism and MathJax enhancement is loaded from the source document's declared scripts.

For production, `scripts/build_github_pages.py` copies the site inputs, materializes canonical routes and shared Atlas assets, and prepares a source map. It invokes `scripts/render_canonical_site.cjs`, which loads the lab renderer against the source documents and writes complete static HTML at the public routes. JavaScript enhances controls; it is not the sole source of article body content. The build then applies path, analytics, indexing, redirect and sitemap transformations and validates the generated site. The lab review harness itself is not published as a public route; approved catalogue assets are copied to `_site/ui/atlas/`.

`content/templates/content-index.html` and `content/templates/project-page.html` are existing non-article template inputs. There is no `content/templates/atlas-post.html`; do not refer to it or create a replacement without an explicitly approved architecture change. The `--legacy` build option is for comparison with the previous design, not the canonical production renderer.

## Styles and components

`lab/atlas-ui/` is the approved canonical component implementation used by both the review harness and production renderer. Its key CSS owners are `tokens.css` (tokens), `shell.css` (workspace shell and layout), and `components.css` (component faces). `fixtures.css` arranges catalogue examples; it is not an additional component owner. Shared behavior lives in the lab's JavaScript modules. The canonical Home route uses the same V3 renderer, registries, and Home-only `lab/atlas-ui/home-draft.css` as Clean Draft. The build links this stylesheet only from the public Home route and retains the public Privacy link.

The `styles/` tree contains the compatibility and existing non-canonical page entry points. `styles/atlas.css` orchestrates the shared Atlas framework and homepage modules. `indexes.css`, `projects.css`, `posts.css`, and `legacy-posts.css` are specialized entry points. `home.css` remains a compatibility shim for existing embeds and cached URLs. Follow each entry point's imports and the current CSS contract tests; do not duplicate a canonical lab component in `styles/` or a page source.

Navigation state colors are owned by `styles/theme/navigation-tokens.css` for stylesheets that consume the legacy/shared style entry points. Canonical lab component tokens are owned by `lab/atlas-ui/tokens.css`. Keep these boundaries intact; changes to compatibility styling do not silently redefine the approved canonical catalogue.

## Content and media

Content and presentation have separate owners. The public article registry is `content/posts/index.json`; project records are in `content/projects/index.json`; online tool metadata is in `content/online-tools/index.json`. Public article source HTML is under `content/posts/atlas-html/`; drafts are under `content/posts/drafts/` and are excluded by the build. The content directories also contain pages and specialized authoring inputs. Use the registry rather than repeating shared record metadata in templates.

Published media belongs under `public/media/posts/<slug>/`, `projects/<slug>/`, `reel/`, or `shared/`, according to ownership. `scripts/media-manifest.json` records media restoration inputs. Use `scripts/media_cdn.py` to restore verified public media for local build/review. Do not move, delete, rename, or upload media without checking source references, the manifest, published paths, and authorization.

## Build, checks, and release

Local preview and production builds use `scripts/build_github_pages.py`; Python, Node.js, and the pinned Playwright renderer/browser are required. `_site/` is generated output. `scripts/validate_site.py` is the single source of commands for local and CI quality gates: it restores verified media, runs source-only `.test.cjs` suites under `scripts/` and `lab/atlas-ui/`, performs one production-like build, then runs generated-output and SEO checks plus browser checks. It prepares production media URLs and repeats the generated-output audit on the final artifact. The artifact audit requires expected build files and includes isolated negative examples for a missing output directory and leaked drafts, `atlas-html`, or `index-json-entry.json`. Run it with `python scripts/validate_site.py --base-path /`.

`.github/workflows/pages.yml` runs validation for pull requests targeting `main` and for manual dispatches from any branch. Only pushes to `main` upload a Pages artifact and deploy it, after successful validation. The deploy job uses the existing `github-pages` environment, is guarded to `push` on `refs/heads/main`, and consumes the same run's artifact without rebuilding. The workflow grants `contents: read` by default and grants `pages: write` plus `id-token: write` only to deploy. Repository branch protection and environment policies remain external settings.

| Event | Branch/ref | Validate | Upload Pages artifact | Deploy |
| --- | --- | --- | --- | --- |
| `pull_request` | PR targeting `main`, any head branch | Yes | No | No |
| `workflow_dispatch` | Any selected branch | Yes | No | No |
| `push` | `main` | Yes | After validation succeeds | After validation succeeds |
| `push` | Other branches | No automatic run; use manual dispatch | No | No |

PR checks, manual checks, and production validation use separate concurrency groups. Optional checks cannot cancel production validation. The production deploy job has its own group with `cancel-in-progress: false`, so another run cannot interrupt an active deployment.

Do not duplicate test suites for the same contract or claim tests were run when they were only inspected. Report exact commands and results for checks that were performed.

### Production recovery

To recover a previous working version, identify the failed production run and last successful source SHA in Actions. Create a branch from current `main`, revert the faulty commit or commits in reverse dependency order, and open a pull request. Do not reset or rewrite `main` history. After review and successful validation, merge the recovery PR; the normal `main` push validates and deploys that same source build. Verify the homepage, affected canonical routes, media, and browser console after deployment. If reverting would discard later valid work, use a focused fix-forward PR. External failures such as a media origin or repository environment setting require repair in their owning system as well as verification of the site.

### Gumroad refresh assessment

Gumroad purchase links are external checkout destinations, but site rendering, article content, product records, and the current homepage shelf do not depend on a live Gumroad API. At committed `HEAD`, the homepage shelf uses `<article class="gumroad-shelf__slide">` records. `scripts/update_gumroad_shelf.py` only parses the former anchor format and exits as not applicable for the current article format. The scheduled refresh therefore currently has no data to update on `main`; its scraper reads public product pages without an API key, and fresh price/sales counts are not required to render the site.

The unchanged `gumroad-refresh.yml` has `contents: write` and pushes directly to the branch checked out by the run, bypassing PR review. A push made with `GITHUB_TOKEN` does not start ordinary `push` workflows, so it is not a dependable trigger for the Pages deployment. PRs created or updated with that token may require a maintainer to approve their workflow run. If a refresh requirement is confirmed later, prefer an update branch and PR; until an automation identity is approved for the required checks, a maintainer can manually dispatch `pages.yml` against that branch. A GitHub App or other token that automatically triggers PR checks needs a separate security review and approval. If live counts are no longer needed, retire the schedule in a separately reviewed change. See [GitHub's `GITHUB_TOKEN` event behavior](https://docs.github.com/en/actions/concepts/security/github_token).

### GitHub settings to verify after approval

- Set the Pages source to GitHub Actions.
- Restrict the existing `github-pages` environment to `main`. Decide whether to require deployment reviewers and whether to prevent self-review.
- Protect `main`: require PRs and the validation status check, block force pushes, and review any bot exception separately.
- Set the repository's default Actions token permissions to read-only and permit the workflow's job-level deploy permissions.
- After a real Actions run, select the stable validation check name as a required status check.
- Review the repository's allowed-actions policy for the actions referenced by `pages.yml`.

These repository and environment settings cannot be verified from local workflow files. GitHub documents [environment deployment protections](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments) and the [workflow permission model](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#permissions).

Production publication is separate from local review and build approval. Preserve the user's branch and working changes. Before any release action, confirm its exact candidate and obtain explicit release authorization. After an authorized release, verify workflow completion and the affected production routes; do not infer release success from a local build.
