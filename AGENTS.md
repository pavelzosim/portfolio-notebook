# Canonical design system

The currently rendered production site at https://www.pavelzosim.com/ is the sole reference for the site's current visual and functional state. For parity reviews, compare that live page directly with the draft at the same viewport, browser zoom, and interface state. Do not infer current production behavior or appearance from the repository's `index.html`, legacy CSS, unused components, or historical implementations. The Atlas Style Guide governs how the isolated Atlas candidate is implemented; it does not replace the live production page as the current-state reference.

The user approved the Atlas Style Guide on 2026-10-23 as the single source of truth for approved Atlas candidate components and article styling.

- Before UI work or article authoring, read `lab/atlas-ui/REVIEW-RULES.md` and inspect `/lab/atlas-ui/?page=components`.
- Reuse approved components and shared implementations. Do not create page-specific visual variants or duplicate style definitions.
- The Style Guide is a compact visual register, not a duplicate website: use one example per unique component, or two to demonstrate spacing and variation. Keep meaningful interactive states, but never copy entire content lists. Limit only catalogue fixture data, not real page data.
- A new visual element must first be reviewed by the user. After approval, add its example and rules to the Style Guide and its implementation to the shared owner, then use it on pages.
- Articles must follow `content/guides/article-authoring.md` and the approved catalogue. Do not invent article-local CSS.
- Shared owners: `lab/atlas-ui/tokens.css` for tokens, `shell.css` for shell, `components.css` for component faces, shared JS modules for behaviour. Existing rules in `fixtures.css` must be consolidated, not extended with override layers.
- Public `/blog/style-guide/` is the eventual public entry point. Until migration is authorized, the approved lab catalogue takes precedence over legacy public styles. Never import legacy CSS into it.
- Catalogue approval does not authorize production migration, commits or pushes. Apply it to subsequent in-scope work without changing unrelated approved layouts.

# Repository work rules

- Before making changes, inspect `git status` and the relevant diff. Preserve existing user changes and keep work within the requested scope; do not reset, discard, or overwrite unrelated work.
- Use `ARCHITECTURE.md` for implementation ownership and `content/guides/README.md` to route work to the applicable contract. These documents describe the current repository pipeline; update the owning document when verified architecture changes.
- For article authoring, follow `content/guides/article-authoring.md`. The registry and source records are inputs to the Atlas renderer; do not create an alternate article template or authoring pipeline.
- Keep generated output under `_site/` disposable and regenerate it from source. Do not edit generated output directly.
- Do not add dependencies, move or delete assets, or change public URLs without establishing usage and impact first. Preserve published paths and use the existing media manifest and restoration tooling.
- Production publication is a separate, explicitly authorized action. Do not commit, push, merge, or deploy based on approval of a draft, preview, or documentation change alone.
- Report only checks actually performed. Do not claim a build, test, browser, accessibility, or performance result without running the applicable check.
