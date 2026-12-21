# Pavel Zosim — Technical Systems Notebook

Technical-art portfolio, blog, and R&D notebook for Pavel Zosim.

The interface follows an engineering/editorial direction: a dotted-paper
document surface, JetBrains Mono typography, terminal-inspired navigation,
project records, technical notes, tools and assets, and direct contact
information.

## Local preview

Run `python scripts/media_cdn.py restore` after cloning to download the public
media from R2. Existing files are checked against `scripts/media-manifest.json`
and never overwritten. No Cloudflare credentials are needed for preview.

Serve the repository root with any static HTTP server, for example:

```sh
python -m http.server 8765
```

Then open `http://127.0.0.1:8765/`.

## Current structure

- `index.html` — homepage content and lightweight interaction
- `lab/atlas-ui/` — approved canonical component owners and review harness; also used by the production renderer
- `styles/atlas.css` — compatibility and existing stylesheet orchestrator
- `styles/framework/` — shared framework modules for the existing style entry points
- `styles/home/` — homepage-specific modules
- `content/posts/atlas-html/` — canonical post sources
- `public/media/` — localized post, project, reel, and shared media
- `home.css` — compatibility entry point for older embeds

YouTube players and external technical references remain remote by design.
See [ARCHITECTURE.md](ARCHITECTURE.md) for module boundaries.

All authoring, UI/UX, SEO, indexing, and analytics rules start at the
[Atlas Rules Index](content/guides/README.md).
The current source ownership and build/render/release pipeline are mapped in
[ARCHITECTURE.md](ARCHITECTURE.md).
